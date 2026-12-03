// Bot de WhatsApp de Moksha: recibe el webhook de Evolution, conversa con DeepSeek y usa el CMR.
import http from 'node:http';
import {config,missingConfig} from './config.mjs';
import {openStore} from './store.mjs';
import {parseIncoming,evolutionClient} from './evolution.mjs';
import {cmrClient} from './cmr.mjs';
import {runTurn,teamText} from './agent.mjs';

const log=(event,data={})=>console.log(JSON.stringify({t:new Date().toISOString(),event,...data}));

export function createBot({config,store,evolution,cmr,llm,now=()=>new Date(),wait=ms=>new Promise(r=>setTimeout(r,ms))}){
  const buffers=new Map(),chains=new Map(),turns=new Map(),silenced=new Set();

  function describe(msg){
    if(msg.kind==='audio')return '[La persona envió un audio que no puedes escuchar]';
    if(msg.kind==='image')return '[La persona envió una imagen; puede ser un comprobante de pago]'+(msg.text?' '+msg.text:'');
    if(msg.kind==='document')return '[La persona envió un documento; puede ser un comprobante de pago]'+(msg.text?' '+msg.text:'');
    if(msg.kind==='video')return '[La persona envió un video]'+(msg.text?' '+msg.text:'');
    if(msg.kind==='other')return '[La persona envió un tipo de mensaje que no se puede leer]';
    return msg.text;
  }

  async function notifyTeam(who,kind,detail){
    const text=teamText(kind,who,detail,config.crmPublicUrl);
    await Promise.all(config.team.map(n=>evolution.sendText(n,text).catch(e=>log('aviso_equipo_fallo',{error:e.message}))));
    log('aviso_equipo',{kind,phone:who.phone});
  }

  async function processChat(phone){
    const pending=buffers.get(phone);buffers.delete(phone);
    if(!pending?.parts.length)return;
    const who={phone,name:pending.name,lid:pending.lid};
    const to=pending.to;
    const userText=pending.parts.join('\n');
    if(/^\/reiniciar\b/i.test(userText.trim())){store.reset(phone);turns.delete(phone);await evolution.sendText(to,'Conversación reiniciada para pruebas ✅');return;}
    // Freno anti-bucle (p. ej. otro bot contestando): máximo de turnos por contacto por hora.
    const hourAgo=now().getTime()-36e5,recent=(turns.get(phone)||[]).filter(t=>t>hourAgo);
    if(recent.length>=config.maxTurnsPerHour){
      if(!silenced.has(phone)){silenced.add(phone);log('freno_bucle',{phone});await notifyTeam(who,'otro',`El bot dejó de responder a este contacto: superó ${config.maxTurnsPerHour} respuestas en una hora (posible bucle con otro bot). Se reactiva solo cuando pase la hora.`).catch(()=>{});}
      return;
    }
    silenced.delete(phone);recent.push(now().getTime());turns.set(phone,recent);
    try{
      await evolution.typing(to,2000);
      const contact=who.lid?null:await cmr.client(phone).catch(()=>null);
      const {replies,entries}=await runTurn({config,cmr,history:store.history(phone,config.historyLimit),userText,contact,who,llm,now:now(),notifyTeam:(kind,detail)=>notifyTeam(who,kind,detail),log});
      for(const e of entries)store.append(phone,e);
      for(const [i,text] of replies.entries()){if(i){await evolution.typing(to,1200);await wait(1200);}await evolution.sendText(to,text);}
      log('respondido',{phone,mensajes:replies.length});
    }catch(error){
      log('error_turno',{phone,error:error.message});
      await evolution.sendText(to,'En este momento tengo un inconveniente para responderte. Alguien del equipo te escribe pronto 🌿').catch(()=>{});
      await notifyTeam(who,'error',`Mensaje: ${userText.slice(0,300)}\nError: ${error.message.slice(0,200)}`).catch(()=>{});
    }
  }

  // Varios mensajes seguidos se responden juntos; cada contacto se atiende en orden, uno a la vez.
  function enqueue(msg){
    const current=buffers.get(msg.phone)||{parts:[],name:msg.name,to:msg.lid?msg.jid:msg.phone,lid:Boolean(msg.lid),timer:null};
    current.parts.push(describe(msg));current.name=msg.name||current.name;
    clearTimeout(current.timer);
    current.timer=setTimeout(()=>{
      const prev=chains.get(msg.phone)||Promise.resolve();
      const next=prev.then(()=>processChat(msg.phone)).catch(e=>log('error_cola',{error:e.message})).finally(()=>{if(chains.get(msg.phone)===next)chains.delete(msg.phone);});
      chains.set(msg.phone,next);
    },config.debounceMs);
    buffers.set(msg.phone,current);
  }

  function handle(body){
    const msg=parseIncoming(body);
    if(!msg)return 'ignorado';
    // Con LID (ID privado de WhatsApp) no llega el número: se atiende igual usando el ID y se le responde al jid.
    if(!msg.phone){msg.phone=msg.jid.replace(/\D/g,'');msg.lid=true;}
    if(!msg.phone)return 'sin_numero';
    if(config.allowed.length&&!config.allowed.includes(msg.phone))return log('fuera_de_prueba',msg.lid?{lid:msg.phone}:{id:msg.phone.slice(-4)}),'fuera_de_prueba';
    if(!store.claim(msg.id))return 'duplicado';
    store.touchContact(msg.phone,msg.name);
    enqueue(msg);
    return 'encolado';
  }

  // Para pruebas y apagado ordenado: espera a que no queden mensajes por responder.
  async function idle(){while(buffers.size||chains.size){await new Promise(r=>setTimeout(r,20));await Promise.all([...chains.values()]);}}
  return {handle,idle};
}

function start(){
  const missing=missingConfig(config);
  if(missing.length){console.error('Faltan variables: '+missing.join(', '));process.exit(1);}
  const store=openStore(config.dataDir);
  const bot=createBot({config,store,evolution:evolutionClient(config.evolution),cmr:cmrClient(config.cmr)});
  setInterval(()=>store.prune(),864e5).unref();
  const server=http.createServer(async(req,res)=>{
    const url=new URL(req.url,'http://bot');
    if(url.pathname==='/health'){res.writeHead(200,{'Content-Type':'application/json'});return res.end(JSON.stringify({service:'moksha-bot',ok:true,pruebas:config.allowed.length>0}));}
    if(url.pathname!=='/webhook/evolution'||req.method!=='POST'){res.writeHead(404);return res.end();}
    if(url.searchParams.get('token')!==config.webhookToken){res.writeHead(401);return res.end();}
    let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>5e6){res.writeHead(413);return res.end();}}
    let body;try{body=JSON.parse(raw||'{}');}catch{res.writeHead(400);return res.end();}
    let result='error';try{result=bot.handle(body);}catch(e){log('error_webhook',{error:e.message});}
    res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify({ok:true,result}));
  });
  server.listen(config.port,config.host,()=>log('inicio',{port:config.port,instancia:config.evolution.instance,modelo:config.llm.model,pruebas:config.allowed.length}));
}

if(import.meta.url===`file://${process.argv[1]}`||process.argv[1]?.endsWith('server.mjs'))start();
