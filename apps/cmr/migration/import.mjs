import { readFileSync, existsSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDatabase, transaction, saveClient, saveEvent, amount } from '../db.mjs';

function normalizeDate(value){return String(value||'').replace(' ','T').slice(0,16);}
function text(value){return typeof value==='string'?value:'';}
// Old plugin versions saved {"abono1":20000,"abono2":0,...}: amounts without date or method.
function jsonArray(value){if(Array.isArray(value))return value;if(!value)return [];let parsed;try{parsed=JSON.parse(value);}catch{throw new Error('Hay un campo abonos que no es JSON válido.');}
  if(Array.isArray(parsed))return parsed;if(parsed&&typeof parsed==='object')return Object.values(parsed).map(v=>({amount:Number(v),method:'Otro',note:'Abono en formato anterior, sin fecha'}));throw new Error('Hay un campo abonos con un formato no reconocido.');}
// WordPress used capacity 0 for "sin límite": treated as undefined, like an empty value.
const capacityOf=value=>Number(value)>0?Number(value):0;
// omitOrphans: skip records whose client or event no longer exists in the export (deleted in WordPress)
// and list them in the report. By default the import aborts, as before.
export function importWordPress(db,payload,{omitOrphans=false}={}){
  if(payload.format!=='moksha-wordpress-v1')throw new Error('Formato de exportación de WordPress no reconocido.');
  if(db.prepare('SELECT COUNT(*) AS n FROM clients').get().n||db.prepare('SELECT COUNT(*) AS n FROM events').get().n)throw new Error('Importa en una base vacía para conservar los IDs y evitar sobrescribir información.');
  const tables=payload.tables||{}, reports=[],sourceClients=new Set((tables.clients||[]).map(c=>Number(c.id))),sourceEvents=new Set((tables.events||[]).map(e=>Number(e.id))),
    orphan=(table,id,motivo)=>{if(!omitOrphans)return false;reports.push({type:'huerfano_omitido',tabla:table,id,motivo,action:'Conservado en legacy_archive; no se importó.'});return true;},eventMap=new Map(),postMap=new Map(),clientMap=new Map(),ticketMap=new Map();
  const report=transaction(db,()=>{
    db.prepare('INSERT INTO legacy_archive(payload) VALUES(?)').run(JSON.stringify(payload));
    for(const c of tables.clients||[]){
      const id=saveClient(db,{...c,name:text(c.name),first_contact_date:c.first_contact_date==='0000-00-00'?'':c.first_contact_date});clientMap.set(Number(c.id),id);
    }
    const cpt=(payload.posts||[]).filter(p=>p.type==='moksha_evento'&&p.status!=='trash');
    const makeEvent=(e,p)=>{
      const m=p?.meta||{};const start=m._fecha_exacta?`${m._fecha_exacta}T${m._hora_inicio||'09:00'}`:normalizeDate(e?.start_time);
      const end=m._fecha_exacta?`${m._fecha_fin||m._fecha_exacta}T${m._hora_fin||'11:00'}`:normalizeDate(e?.end_time);
      if(!start||!end||end<=start){reports.push({type:'evento_sin_fecha_valida',crm_id:e?.id,post_id:p?.id,title:p?.title||e?.title,action:'Conservado en legacy_archive. Asignar fechas y crear el evento antes de migrar sus inscritos.'});return null;}
      const category=p?.categories?.[0]||e?.activity_type||'Taller';
      const id=saveEvent(db,{title:p?.title||e.title,category,activity_type:e?.activity_type||category,start_time:start,end_time:end,location:text(m._nombre_lugar)||p?.locations?.[0]||'',address:text(m._direccion),price:amount(m._precio_total||0),reservation:amount(m._valor_reserva||0),capacity:capacityOf(m._cupos_totales)||capacityOf(e?.max_capacity)||1000,status:['Confirmado','Tentativo','Cancelado','Finalizado'].includes(m._evento_estado)?m._evento_estado:'Confirmado',notes:[e?.notes,p?.content].filter(Boolean).join('\n\n')});
      db.prepare('UPDATE events SET google_event_id=?,legacy_post_id=? WHERE id=?').run(e?.google_event_id||m._google_calendar_event_id||null,p?.id||null,id);
      if(!capacityOf(m._cupos_totales)&&!capacityOf(e?.max_capacity))reports.push({type:'capacidad_no_definida',event_id:id,title:p?.title||e.title,action:'Capacidad provisional 1000; revisarla antes de operar.'});
      return id;
    };
    for(const e of tables.events||[]){
      const matches=cpt.filter(p=>Number(e.cpt_post_id)===Number(p.id)||Number(p.meta?._crm_event_id)===Number(e.id)||(e.google_event_id&&p.meta?._google_calendar_event_id===e.google_event_id));
      if(matches.length>1)throw new Error(`El evento ${e.id} coincide con varias publicaciones. Resolver el vínculo antes de importar.`);
      const p=matches[0];
      if(p&&postMap.has(p.id)){eventMap.set(Number(e.id),postMap.get(p.id));reports.push({type:'duplicado_unificado',crm_id:e.id,post_id:p.id});continue;}
      const id=makeEvent(e,p);if(id){eventMap.set(Number(e.id),id);if(p)postMap.set(p.id,id);}
    }
    for(const p of cpt){if(!postMap.has(p.id)){const id=makeEvent(null,p);if(id)postMap.set(p.id,id);}}
    for(const t of tables.tickets||[]){const client_id=clientMap.get(Number(t.client_id));if(!client_id&&!sourceClients.has(Number(t.client_id))&&orphan('tickets',t.id,'cliente '+t.client_id+' inexistente'))continue;if(!client_id)throw new Error(`Tiquetera ${t.id}: cliente inexistente.`);
      const id=Number(db.prepare('INSERT INTO tickets(client_id,activity_type,total_classes,remaining_classes,start_date,expiry_date,status) VALUES(?,?,?,?,?,?,?)').run(client_id,text(t.activity_type),Number(t.total_classes),Number(t.remaining_classes),t.start_date,t.expiry_date,t.status||'active').lastInsertRowid);ticketMap.set(Number(t.id),id);
    }
    for(const a of tables.event_attendees||[]){
      const event_id=eventMap.get(Number(a.event_id)),client_id=clientMap.get(Number(a.client_id));
      if(!sourceEvents.has(Number(a.event_id))&&orphan('event_attendees',a.id,'evento '+a.event_id+' inexistente'))continue;
      if(!client_id&&!sourceClients.has(Number(a.client_id))&&orphan('event_attendees',a.id,'persona '+a.client_id+' inexistente'))continue;
      if(!event_id)throw new Error(`Inscripción ${a.id}: el evento ${a.event_id} no tiene fechas válidas. Corrige el origen; no se omitirá su historial.`);
      if(!client_id)throw new Error(`Inscripción ${a.id}: no existe la persona ${a.client_id}.`);
      const abonos=jsonArray(a.abonos).filter(x=>Number(x.amount)>0);const sum=abonos.reduce((s,x)=>s+amount(x.amount),0),legacyTotal=amount(a.total_abono||0);
      if(!abonos.length&&legacyTotal>0){reports.push({type:'abono_sin_desglose',attendee_id:a.id,total:legacyTotal,action:'Pago único importado como Otro, fechado al inicio del evento. Revisar fecha real.'});abonos.push({amount:legacyTotal,date:db.prepare('SELECT start_time FROM events WHERE id=?').get(event_id).start_time.slice(0,10),method:'Otro',note:'Total anterior sin desglose; fecha provisional del evento.'});}
      else if(legacyTotal!==sum)reports.push({type:'total_abonos_discrepante',attendee_id:a.id,total_anterior:legacyTotal,suma_desglose:sum,action:'Se utiliza el desglose; revisar antes de operar.'});
      const previous=db.prepare('SELECT id FROM enrollments WHERE event_id=? AND client_id=?').get(event_id,client_id);
      if(previous)throw new Error(`Dos inscripciones para la misma persona tras unificar el evento ${a.event_id}. Resolver sus abonos antes de importar.`);
      const id=Number(db.prepare('INSERT INTO enrollments(event_id,client_id,price,attended,attended_at,notes,contacted) VALUES(?,?,?,?,?,?,?)').run(event_id,client_id,amount(a.price_paid||0),Number(a.attended)?1:0,a.attended_at||null,text(a.notes)||text(a.additional_interest),Number(a.contacted)?1:0).lastInsertRowid);
      for(const pay of abonos){let date=String(pay.date||'').slice(0,10);if(!/^\d{4}-\d{2}-\d{2}$/.test(date)){date=db.prepare('SELECT start_time FROM events WHERE id=?').get(event_id).start_time.slice(0,10);reports.push({type:'fecha_abono_provisional',attendee_id:a.id,date});}
        db.prepare('INSERT INTO payments(enrollment_id,amount,date,method,note) VALUES(?,?,?,?,?)').run(id,amount(pay.amount),date,text(pay.method)||'Otro',text(pay.note)||'Importado desde WordPress');
      }
      if(abonos.reduce((s,p)=>s+Number(p.amount),0)>Number(a.price_paid||0))reports.push({type:'abonos_superan_precio',attendee_id:a.id,action:'Valores históricos preservados. Revisar acuerdo antes de operar.'});
    }
    let duplicatedHistory=0;
    for(const p of tables.participations||[]){const client_id=clientMap.get(Number(p.client_id));if(!client_id&&!sourceClients.has(Number(p.client_id))&&orphan('participations',p.id,'persona '+p.client_id+' inexistente'))continue;if(!client_id)throw new Error(`Participación ${p.id}: cliente inexistente.`);
      const same=db.prepare('SELECT e.title,e.activity_type,e.start_time FROM enrollments a JOIN events e ON e.id=a.event_id WHERE a.client_id=? AND a.attended=1').all(client_id).some(e=>e.start_time.slice(0,10)===p.event_date&&e.title===p.event_name&&e.activity_type===p.activity_type);
      if(same){duplicatedHistory++;continue;}
      db.prepare('INSERT INTO participations(client_id,event_date,activity_type,event_name,notes) VALUES(?,?,?,?,?)').run(client_id,p.event_date,text(p.activity_type),text(p.event_name),text(p.notes));
    }
    for(const r of tables.reminders||[]){const client_id=clientMap.get(Number(r.client_id));if(!client_id&&Number(r.client_id))throw new Error(`Recordatorio ${r.id}: cliente inexistente.`);db.prepare('INSERT INTO reminders(client_id,reminder_date,message,status) VALUES(?,?,?,?)').run(client_id||null,normalizeDate(r.reminder_date),text(r.message),r.status==='completed'?'completed':'pending');}
    db.exec('UPDATE enrollments SET base_price=(SELECT price FROM events WHERE id=event_id) WHERE base_price IS NULL; UPDATE payments SET event_id_at_payment=(SELECT event_id FROM enrollments WHERE id=enrollment_id) WHERE event_id_at_payment IS NULL;');
    return {imported_at:new Date().toISOString(),clients:clientMap.size,events:db.prepare('SELECT COUNT(*) AS n FROM events').get().n,enrollments:db.prepare('SELECT COUNT(*) AS n FROM enrollments').get().n,payments:db.prepare('SELECT COUNT(*) AS n FROM payments').get().n,history_already_linked:duplicatedHistory,event_id_map:Object.fromEntries(eventMap),post_id_map:Object.fromEntries(postMap),client_id_map:Object.fromEntries(clientMap),ticket_id_map:Object.fromEntries(ticketMap),review:reports,archive:'La exportación completa permanece en legacy_archive; incluye metadatos, borradores, plantillas y campos no portados a la interfaz.'};
  });return report;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const [source,destination]=process.argv.slice(2).filter(a=>!a.startsWith('--')),omitOrphans=process.argv.includes('--omitir-huerfanos');
  if(!source||!destination){console.error('Uso: node migration/import.mjs exportacion.json nueva-base.sqlite [--omitir-huerfanos]');process.exit(1);}
  if(existsSync(destination)){console.error('El destino ya existe. Usa un archivo nuevo para conservar la base actual.');process.exit(1);}
  const db=openDatabase(resolve(destination));
  try{const report=importWordPress(db,JSON.parse(readFileSync(source,'utf8')),{omitOrphans});writeFileSync(destination+'.informe.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));}
  catch(err){console.error('Importación revertida: '+err.message);process.exitCode=1;}finally{db.close();}
}
