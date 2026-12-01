import {migrateTicketAttendance,attendanceTicket,attachAvailableTicket,upgradeServices,enrichedState,ticketEligible,useTicket,eventService,putDocument,pairInfo} from './services.mjs';
import {catalogAllowed} from './catalog.mjs';
import {connectDatabase} from './storage/database.mjs';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import {ensureAudit} from './audit.mjs';
import {upgradeFinance,METHODS,responsible,row,totalPaid,active,priceData,enrollmentHistory} from './finance.mjs';
import {upgradeAccounting,accountingState} from './accounting.mjs';
import {upgradeProgramming,programmingState,CATEGORIES} from './programming.mjs';

export function openDatabase(path) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = connectDatabase(path);
  db.exec(`PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS clients(id INTEGER PRIMARY KEY, name TEXT NOT NULL, cedula TEXT DEFAULT '', phone TEXT DEFAULT '', email TEXT DEFAULT '', birth_date TEXT DEFAULT '', occupation TEXT DEFAULT '', first_contact_date TEXT DEFAULT '', interests TEXT DEFAULT '', observations TEXT DEFAULT '', created_at TEXT DEFAULT CURRENT_TIMESTAMP);
    CREATE UNIQUE INDEX IF NOT EXISTS client_cedula ON clients(cedula) WHERE cedula<>'';
    CREATE UNIQUE INDEX IF NOT EXISTS client_email ON clients(email COLLATE NOCASE) WHERE email<>'';
    CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY, title TEXT NOT NULL, category TEXT NOT NULL, activity_type TEXT DEFAULT '', start_time TEXT NOT NULL, end_time TEXT NOT NULL, location TEXT DEFAULT '', address TEXT DEFAULT '', price INTEGER DEFAULT 0 CHECK(price>=0), reservation INTEGER DEFAULT 0 CHECK(reservation>=0), capacity INTEGER NOT NULL CHECK(capacity>0), status TEXT DEFAULT 'Confirmado', notes TEXT DEFAULT '', google_event_id TEXT, legacy_post_id INTEGER);
    CREATE TABLE IF NOT EXISTS tickets(id INTEGER PRIMARY KEY, client_id INTEGER NOT NULL REFERENCES clients(id), activity_type TEXT NOT NULL, total_classes INTEGER NOT NULL, remaining_classes INTEGER NOT NULL, start_date TEXT NOT NULL, expiry_date TEXT NOT NULL, status TEXT DEFAULT 'active');
    CREATE TABLE IF NOT EXISTS enrollments(id INTEGER PRIMARY KEY, event_id INTEGER NOT NULL REFERENCES events(id), client_id INTEGER NOT NULL REFERENCES clients(id), price INTEGER NOT NULL CHECK(price>=0), attended INTEGER DEFAULT 0, attended_at TEXT, notes TEXT DEFAULT '', contacted INTEGER DEFAULT 0, ticket_id INTEGER REFERENCES tickets(id), UNIQUE(event_id,client_id));
    CREATE TABLE IF NOT EXISTS payments(id INTEGER PRIMARY KEY, enrollment_id INTEGER NOT NULL REFERENCES enrollments(id), amount INTEGER NOT NULL CHECK(amount>0), date TEXT NOT NULL, method TEXT NOT NULL, note TEXT DEFAULT '');
    CREATE TABLE IF NOT EXISTS participations(id INTEGER PRIMARY KEY, client_id INTEGER REFERENCES clients(id), event_date TEXT, activity_type TEXT, event_name TEXT, notes TEXT);
    CREATE TABLE IF NOT EXISTS reminders(id INTEGER PRIMARY KEY, client_id INTEGER REFERENCES clients(id), reminder_date TEXT NOT NULL, message TEXT NOT NULL, status TEXT DEFAULT 'pending');
    CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS legacy_archive(id INTEGER PRIMARY KEY, imported_at TEXT DEFAULT CURRENT_TIMESTAMP, payload TEXT NOT NULL);
    INSERT OR IGNORE INTO settings VALUES('brandColor','#FFC700');
    INSERT OR IGNORE INTO settings VALUES('businessName','Moksha');`);
  ensureAudit(db);
  upgradeFinance(db);
  upgradeProgramming(db);
  upgradeAccounting(db);
  upgradeServices(db);
  migrateTicketAttendance(db);
  return db;
}
let savepointSequence=0;
export function transaction(db, fn) {
  const nested=db.isTransaction,point='moksha_'+(++savepointSequence);
  db.exec(nested?`SAVEPOINT ${point}`:'BEGIN IMMEDIATE');
  try { const result = fn(); db.exec(nested?`RELEASE SAVEPOINT ${point}`:'COMMIT'); return result; }
  catch (err) { db.exec(nested?`ROLLBACK TO SAVEPOINT ${point}`:'ROLLBACK');if(nested)db.exec(`RELEASE SAVEPOINT ${point}`);throw err; }
}
export function fail(message, status=400) { throw Object.assign(new Error(message), { status }); }
export function required(value, label) { if (typeof value !== 'string' || !value.trim()) fail(`${label} es obligatorio.`); return value.trim(); }
export function amount(value, label='Valor') { const n = Number(value); if (!Number.isSafeInteger(n) || n<0) fail(`${label} debe ser un número entero de pesos, mayor o igual a cero.`); return n; }
function exists(db, table, id) { const row=db.prepare(`SELECT * FROM ${table} WHERE id=?`).get(Number(id)); if(!row) fail('No se encontró el registro.',404); return row; }
export function getState(db) {
  const all = table => db.prepare(`SELECT * FROM ${table}`).all();
  return enrichedState(db,{ ...accountingState(db),...programmingState(db),clients:all('clients'), events:all('events'), enrollments:all('enrollments'), payments:all('payments'), payment_revisions:all('payment_revisions'), enrollment_history:all('enrollment_history'), tickets:all('tickets'), participations:all('participations'), reminders:all('reminders'), settings:Object.fromEntries(all('settings').map(r=>[r.key,r.value])) });
}
export function saveClient(db, body, id) {
  const name=required(body.name,'Nombre');
  const fields=['cedula','phone','email','birth_date','occupation','first_contact_date','interests','observations'];
  const values=fields.map(k=>String(body[k]??'').trim());
  if(body.interests_selection!==undefined){if(!Array.isArray(body.interests_selection)||body.interests_selection.some(x=>!catalogAllowed(db,x,'category',id?String(db.prepare('SELECT interests FROM clients WHERE id=?').get(Number(id))?.interests||'').split(',').map(v=>v.trim()):[])))fail('Selecciona los intereses entre las categorías de Moksha.');values[6]=[...new Set(body.interests_selection)].join(', ');}
  if(values[2] && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values[2])) fail('Revisa el correo electrónico.');
  if(id) { exists(db,'clients',id); db.prepare(`UPDATE clients SET name=?,${fields.map(k=>`${k}=?`).join(',')} WHERE id=?`).run(name,...values,Number(id)); return Number(id); }
  return Number(db.prepare(`INSERT INTO clients(name,${fields.join(',')}) VALUES(${Array(9).fill('?').join(',')})`).run(name,...values).lastInsertRowid);
}
export function saveEvent(db, b, id) {
  const title=required(b.title,'Nombre del evento'), category=required(b.category,'Categoría');
  const start=required(b.start_time,'Inicio'), end=required(b.end_time,'Fin');
  const validDate=v=>/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v) && Number.isFinite(Date.parse(v));
  if(!validDate(start)||!validDate(end)||end<=start) fail('La fecha y hora de fin deben ser posteriores al inicio.');
  const price=amount(b.price,'Precio'), reservation=amount(b.reservation,'Reserva'), capacity=amount(b.capacity,'Cupos');
  if(!capacity || capacity>100000) fail('Indica una capacidad entre 1 y 100.000.');
  if(reservation>price) fail('La reserva no puede superar el precio del evento.');
  if(!['Confirmado','Tentativo','Cancelado','Finalizado'].includes(b.status)) fail('Estado del evento no válido.');
  if(id) { exists(db,'events',id); const occupied=db.prepare("SELECT COUNT(*) AS n FROM enrollments WHERE event_id=? AND status='active'").get(Number(id)).n; if(capacity<occupied) fail('No puedes reducir los cupos por debajo de los inscritos.'); }
  const keys=['title','category','activity_type','start_time','end_time','location','address','price','reservation','capacity','status','notes'];
  const vals=[title,category,String(b.activity_type||category),start,end,String(b.location||''),String(b.address||''),price,reservation,capacity,b.status,String(b.notes||'')];
  if(id){ db.prepare(`UPDATE events SET ${keys.map(k=>`${k}=?`).join(',')} WHERE id=?`).run(...vals,Number(id)); db.prepare('UPDATE enrollments SET base_price=? WHERE event_id=?').run(price,Number(id));for(const en of db.prepare('SELECT id FROM enrollments WHERE event_id=?').all(Number(id)))if(pairInfo(db,en.id)?.payer_id)db.prepare('UPDATE enrollments SET base_price=0 WHERE id=?').run(en.id); return Number(id); }
  return Number(db.prepare(`INSERT INTO events(${keys.join(',')}) VALUES(${keys.map(()=>'?').join(',')})`).run(...vals).lastInsertRowid);
}
export function enroll(db, b, actor={}) {
  return transaction(db,()=>{
    const event=exists(db,'events',b.event_id); exists(db,'clients',b.client_id);
    if(['Cancelado','Finalizado'].includes(event.status)) fail('Este evento no admite nuevas inscripciones.');
    if(db.prepare('SELECT id FROM enrollments WHERE event_id=? AND client_id=?').get(event.id,Number(b.client_id))) fail('Esta persona ya está inscrita en el evento.');
    if(db.prepare("SELECT COUNT(*) AS n FROM enrollments WHERE event_id=? AND status='active'").get(event.id).n>=event.capacity) fail('El evento ya no tiene cupos disponibles.');
    let ticket=null;
    if(b.ticket_id){
      ticket=exists(db,'tickets',b.ticket_id);
      const normalized=v=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
      const meditation=['meditacion','sesiones de meditacion','tecnicas de respiracion','breathwork','bano de gong'];
      const compatible=ticketEligible(db,ticket,event)??(normalized(ticket.activity_type)===normalized(event.activity_type) || (meditation.includes(normalized(ticket.activity_type))&&meditation.includes(normalized(event.activity_type))));
      if(ticket.client_id!==Number(b.client_id)||ticket.status!=='active'||ticket.remaining_classes===0||ticket.start_date>event.start_time.slice(0,10)||ticket.expiry_date<event.start_time.slice(0,10)||!compatible) fail('La tiquetera no es válida para esta persona, actividad o fecha.');

    }
    const price=ticket?0:amount(b.price??event.price,'Precio acordado');
    const who=b.price_responsible?responsible(b.price_responsible):price!==event.price&&!ticket?responsible(b.price_responsible):'';
    const reason=price!==event.price&&!ticket?required(b.price_reason,'Motivo del ajuste o descuento'):String(b.price_reason||'');
    const id=Number(db.prepare('INSERT INTO enrollments(event_id,client_id,price,notes,ticket_id,base_price,price_responsible,price_reason) VALUES(?,?,?,?,?,?,?,?)').run(event.id,Number(b.client_id),price,String(b.notes||''),ticket?.id??null,event.price,who,reason).lastInsertRowid);

    putDocument(db,'enrollmentOffer:'+id,eventService(db,event.id));
    enrollmentHistory(db,{event_id:event.id,price:event.price},row(db,'enrollments',id),'enroll',b,actor);return id;
  });
}
export function addPayment(db,b,actor={}){
  return transaction(db,()=>{
    const e=exists(db,'enrollments',b.enrollment_id), n=amount(b.amount,'Abono');
    active(e);
    const paid=totalPaid(db,e.id);
    if(!n) fail('El abono debe ser mayor que cero.');
    if(paid+n>e.price) fail('El abono supera el saldo pendiente.');
    if(!/^\d{4}-\d{2}-\d{2}$/.test(b.date)||!Number.isFinite(Date.parse(b.date))) fail('Fecha del abono no válida.');
    if(!METHODS.includes(b.method)) fail('Selecciona un medio de pago válido.');
    return Number(db.prepare('INSERT INTO payments(enrollment_id,amount,date,method,note,responsible,recorded_by,recorded_key,event_id_at_payment) VALUES(?,?,?,?,?,?,?,?,?)').run(e.id,n,b.date,b.method,String(b.note||''),responsible(b.responsible),actor.name||'Sin identificar',actor.audit_key||'',e.event_id).lastInsertRowid);
  });
}
export function updateEnrollment(db,b,id,actor={}){return transaction(db,()=>{
  let e=exists(db,'enrollments',id);active(e);attachAvailableTicket(db,e,actor);e=exists(db,'enrollments',id);const data=priceData(db,e,b),attended=b.attended===undefined?e.attended:(b.attended?1:0);
  db.prepare('UPDATE enrollments SET price=?,base_price=?,price_responsible=?,price_reason=?,attended=?,attended_at=?,notes=?,contacted=? WHERE id=?').run(data.price,data.base_price,data.price_responsible,data.price_reason,attended,attended?(e.attended_at||new Date().toISOString()):null,String(b.notes??e.notes),b.contacted===undefined?e.contacted:(b.contacted?1:0),e.id);
  if(b.attended!==undefined)attendanceTicket(db,e,attended);
  if(b.attended!==undefined)db.prepare('UPDATE enrollments SET attendance_status=?,settlement=? WHERE id=?').run(attended?'attended':'registered',attended?'':e.settlement,e.id);
  if(data.price!==e.price)enrollmentHistory(db,e,row(db,'enrollments',id),'price',b,actor);
});
}
export function saveTicket(db,b){
  exists(db,'clients',b.client_id); const total=amount(b.total_classes,'Clases');
  if(total<1) fail('La tiquetera debe tener al menos una clase.');
  if(!/^\d{4}-\d{2}-\d{2}$/.test(b.start_date)||!/^\d{4}-\d{2}-\d{2}$/.test(b.expiry_date)||b.expiry_date<b.start_date) fail('Revisa las fechas de la tiquetera.');
  return Number(db.prepare('INSERT INTO tickets(client_id,activity_type,total_classes,remaining_classes,start_date,expiry_date) VALUES(?,?,?,?,?,?)').run(Number(b.client_id),required(b.activity_type,'Actividad'),total,total,b.start_date,b.expiry_date).lastInsertRowid);
}
export function seedDemo(db){
  if(db.prepare('SELECT COUNT(*) AS n FROM clients').get().n) return;
  const base=new Date(new Date().toLocaleString('en-US',{timeZone:'America/Bogota'}));
  const day=offset=>{const d=new Date(base);d.setDate(d.getDate()+offset);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};
  const names=['Valentina Ríos','Santiago Pérez','Camila Torres','Daniel Moreno','Isabella Ruiz','Nicolás Vega','Mariana Castro','Andrés Salazar','Lucía Herrera','Sebastián Luna','Gabriela Ortiz','Mateo Vargas'];
  names.forEach((name,i)=>saveClient(db,{name,cedula:`DEMO-${i+1}`,phone:`300000${String(i+1).padStart(4,'0')}`,email:`persona${i+1}@example.com`,first_contact_date:day(-30-i),interests:['Yoga','Meditación','Breathwork'][i%3],occupation:'Datos de demostración',observations:'Perfil ficticio para explorar el CRM.'}));
  const specs=[['Yoga · Volver al cuerpo','Yoga',0,'08:00','09:30',65000,14],['Respira y transforma','Breathwork',1,'18:00','20:00',95000,12],['Baño de gong · Pausa interior','Meditación',3,'19:00','20:30',80000,18],['Inmersión en hielo','Inmersión en Hielo',5,'09:00','11:00',120000,10],['Ceremonia · Un nuevo comienzo','Ceremonia',8,'16:00','21:00',320000,16],['Círculo de meditación','Meditación',11,'08:00','09:30',55000,20],['Taller de respiración consciente','Taller',14,'10:00','12:00',90000,12],['Yoga al atardecer','Yoga',-4,'17:00','18:30',65000,14]];
  specs.forEach((s,index)=>{const id=saveEvent(db,{title:s[0],category:s[1],activity_type:s[1],start_time:`${day(s[2])}T${s[3]}`,end_time:`${day(s[2])}T${s[4]}`,price:s[5],reservation:Math.round(s[5]/2),capacity:s[6],location:'Moksha · Espacio principal',address:'Ubicación de demostración',status:index===7?'Finalizado':'Confirmado',notes:'Una experiencia para conectar contigo. Evento de demostración.'});
    const count=[8,5,7,4,6,3,2,5][index];
    for(let j=0;j<count;j++){const client_id=(j+index)%12+1;
      // Demo histórico se inserta explícitamente para ilustrar actividad pasada.
      const en=Number(db.prepare('INSERT INTO enrollments(event_id,client_id,price,attended) VALUES(?,?,?,?)').run(id,client_id,s[5],index===7?1:0).lastInsertRowid);
      db.prepare('UPDATE enrollments SET base_price=?,price_responsible=? WHERE id=?').run(s[5],['Jose David Guarin','Maria Teresa Calvo','Tomas Guarin Calvo'][j%3],en);
      db.prepare('INSERT INTO payments(enrollment_id,amount,date,method,note,responsible,recorded_by,event_id_at_payment) VALUES(?,?,?,?,?,?,?,?)').run(en,j%3===0?s[5]:Math.round(s[5]/2),day(-j),METHODS[j%4],'Abono de demostración',['Jose David Guarin','Maria Teresa Calvo','Tomas Guarin Calvo'][j%3],'Ejemplo de demostración',id);
    }
  });
  saveTicket(db,{client_id:1,activity_type:'Yoga',total_classes:8,start_date:day(-5),expiry_date:day(60)});
  db.prepare('INSERT INTO reminders(client_id,reminder_date,message) VALUES(?,?,?)').run(2,`${day(1)}T10:00`,'Confirmar reserva para la próxima sesión de breathwork.');
}
