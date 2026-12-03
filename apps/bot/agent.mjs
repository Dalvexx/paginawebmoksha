// Cerebro del bot: arma el contexto, llama a DeepSeek con herramientas y ejecuta las acciones en el CMR.
import {systemPrompt,TOOLS,MESSAGE_SEPARATOR} from './knowledge.mjs';

const TZ='America/Bogota';
const plain=value=>String(value||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
const at=local=>new Date(String(local).length<=16?local+':00-05:00':local);
const money=n=>'$'+Number(n||0).toLocaleString('es-CO');
const day=d=>d.toLocaleDateString('es-CO',{timeZone:TZ,weekday:'long',day:'numeric',month:'long'});
const hour=d=>d.toLocaleTimeString('es-CO',{timeZone:TZ,hour:'numeric',minute:'2-digit'});
export const nowText=(d=new Date())=>d.toLocaleString('es-CO',{timeZone:TZ,weekday:'long',day:'numeric',month:'long',year:'numeric',hour:'numeric',minute:'2-digit'});

// Une clases semanales y eventos especiales en una lista compacta y ordenada para el modelo.
export function buildAgenda(weekly,events,{dias=14,practica='',now=new Date()}={}){
  const days=Math.min(45,Math.max(1,Number(dias)||14));
  const until=new Date(now.getTime()+days*864e5);
  const rows=[];
  for(const series of weekly||[])for(const d of series.dates||[])rows.push({tipo:'semanal',id:d.id,practica:series.title,categoria:series.category,promocion:series.promotion||'',start:d.start_time,end:d.end_time,price:d.price,available:d.available,lugar:d.location||'',direccion:d.address||'',status:d.status});
  for(const e of events||[])rows.push({tipo:'evento especial',id:e.id,practica:e.title,categoria:e.category||'',promocion:'',start:e.start_time,end:e.end_time,price:e.price,available:e.available,lugar:e.location||'',direccion:e.address||'',status:e.status||'Confirmado'});
  const filter=plain(practica).trim();
  return rows
    .filter(r=>r.status==='Confirmado'&&at(r.start)>now&&at(r.start)<=until)
    .filter(r=>!filter||plain(r.practica+' '+r.categoria).includes(filter)||filter.split(/\s+/).some(w=>w.length>3&&plain(r.practica+' '+r.categoria).includes(w)))
    .sort((a,b)=>at(a.start)-at(b.start))
    .slice(0,30)
    .map(r=>({id:r.id,tipo:r.tipo,practica:r.practica,dia:day(at(r.start)),inicio:hour(at(r.start)),fin:hour(at(r.end)),aporte:money(r.price),cupos_disponibles:r.available,...(r.promocion?{promocion:r.promocion}:{}),lugar:r.lugar,...(r.direccion?{direccion:r.direccion}:{})}));
}

export function splitMessages(text){
  return String(text||'').split(new RegExp('^\\s*'+MESSAGE_SEPARATOR+'\\s*$','m')).map(x=>x.trim()).filter(Boolean);
}

export function teamText(kind,{phone,name,lid},detail,crmUrl){
  const head={prerreserva:'Nueva prerreserva por WhatsApp',comprobante:'Comprobante de pago recibido',humano:'Piden hablar con una persona',salud:'Consulta de salud para revisar',empresas:'Consulta de empresas',personalizado:'Sesión personalizada',queja:'Queja o reclamo','cambio de fecha':'Cambio de fecha',error:'El bot no pudo responder',otro:'Revisión del equipo'}[kind]||'Revisión del equipo';
  return `*Moksha bot · ${head}*\n\nContacto: ${lid?`sin número visible (ID de WhatsApp ${phone})`:'+'+phone}${name?` (${name})`:''}\n${detail}\n\n${kind==='prerreserva'?`Confírmala o recházala en el CMR → Web y publicaciones: ${crmUrl}`:'Continúa la conversación desde el WhatsApp del bot.'}`;
}

export async function llmChat({url,key,model},messages,send=fetch){
  const r=await send(url+'/chat/completions',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},body:JSON.stringify({model,messages,tools:TOOLS,tool_choice:'auto',temperature:0.5,max_tokens:900}),signal:AbortSignal.timeout(90000)});
  const data=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error('DeepSeek '+r.status+': '+JSON.stringify(data).slice(0,300));
  const msg=data.choices?.[0]?.message;
  if(!msg)throw new Error('DeepSeek sin respuesta');
  return {message:msg,usage:data.usage||{}};
}

// Ejecuta un turno completo. Devuelve los textos a enviar y las entradas nuevas del historial.
export async function runTurn({config,cmr,notifyTeam,history,userText,contact,who,llm=llmChat,now=new Date(),log=()=>{}}){
  const fresh=[{role:'user',content:userText}];
  const messages=[{role:'system',content:systemPrompt({now:nowText(now),contact})},...history,...fresh];
  for(let round=0;round<6;round++){
    const {message,usage}=await llm(config.llm,messages);
    log('llm',{round,tokens:usage.total_tokens,tools:(message.tool_calls||[]).map(t=>t.function?.name)});
    const entry={role:'assistant',content:message.content||'',...(message.tool_calls?.length?{tool_calls:message.tool_calls}:{})};
    messages.push(entry);fresh.push(entry);
    if(!message.tool_calls?.length)return {replies:splitMessages(message.content),entries:fresh};
    for(const call of message.tool_calls){
      let args={};try{args=JSON.parse(call.function.arguments||'{}');}catch{}
      let result;
      try{result=await runTool(call.function.name,args,{config,cmr,notifyTeam,who,now});}
      catch(error){result={error:'No se pudo completar: '+error.message};}
      const toolEntry={role:'tool',tool_call_id:call.id,content:JSON.stringify(result).slice(0,12000)};
      messages.push(toolEntry);fresh.push(toolEntry);
    }
  }
  throw new Error('Demasiadas llamadas a herramientas en un turno');
}

async function runTool(name,args,{config,cmr,notifyTeam,who,now}){
  if(name==='consultar_agenda'){
    const [weekly,events]=await Promise.all([cmr.weekly(),cmr.events()]);
    const sesiones=buildAgenda(weekly,events,{dias:args.dias,practica:args.practica,now});
    return sesiones.length?{sesiones}:{sesiones:[],nota:'No hay sesiones con ese filtro en ese rango. Prueba sin filtro o con más días.'};
  }
  if(name==='registrar_prereserva'){
    const participants=(args.participantes||[]).map(p=>({name:p.nombre,cedula:p.cedula,phone:p.telefono}));
    const r=await cmr.reserve(args.sesion_id,participants);
    if(r.status!==201)return {registrada:false,error:r.data?.error||'El CMR no aceptó la prerreserva.'};
    const ev=r.data.event,people=r.data.requests;
    const when=`${day(at(ev.start_time))} a las ${hour(at(ev.start_time))}`;
    const detail=`Sesión: ${ev.title} · ${when} · ${money(ev.price)} por persona\nParticipantes:\n${people.map(p=>`• ${p.name}${p.existing?' (ya es cliente)':' (nuevo)'}${p.duplicate?' · ya tenía solicitud pendiente':''}`).join('\n')}\nCupos que quedan: ${ev.available}`;
    await notifyTeam('prerreserva',detail);
    return {registrada:true,sesion:ev.title,dia:day(at(ev.start_time)),inicio:hour(at(ev.start_time)),aporte:money(ev.price),participantes:people.map(p=>({nombre:p.name,ya_era_cliente:p.existing,ya_tenia_solicitud:p.duplicate})),siguiente_paso:'Explicar el abono de $10.000 por persona y enviar los métodos de pago en un mensaje aparte.'};
  }
  if(name==='avisar_equipo'){
    await notifyTeam(String(args.motivo||'otro'),String(args.resumen||'').slice(0,1500));
    return {avisado:true};
  }
  return {error:'Herramienta desconocida'};
}
