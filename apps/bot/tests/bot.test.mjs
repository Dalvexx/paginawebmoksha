import test from 'node:test';
import assert from 'node:assert/strict';
import {parseIncoming} from '../evolution.mjs';
import {buildAgenda,splitMessages,teamText} from '../agent.mjs';
import {openStore} from '../store.mjs';
import {createBot} from '../server.mjs';

const upsert=(over={},message={conversation:'Hola, info'})=>({event:'messages.upsert',instance:'finabotnumber',data:{key:{remoteJid:'573187440021@s.whatsapp.net',fromMe:false,id:'A'+Math.random(),...over},pushName:'Jhon',message}});

test('lee mensajes de Evolution e ignora grupos, propios y reacciones',()=>{
  assert.deepEqual({...parseIncoming(upsert({id:'X1'})),id:'X1'},{id:'X1',jid:'573187440021@s.whatsapp.net',phone:'573187440021',name:'Jhon',text:'Hola, info',kind:'text'});
  assert.equal(parseIncoming(upsert({remoteJid:'12345@lid',remoteJidAlt:'573214373957@s.whatsapp.net'})).phone,'573214373957');
  assert.equal(parseIncoming(upsert({fromMe:true})),null);
  assert.equal(parseIncoming(upsert({remoteJid:'123@g.us'})),null);
  assert.equal(parseIncoming(upsert({},{reactionMessage:{text:'👍'}})),null);
  assert.equal(parseIncoming(upsert({},{imageMessage:{caption:'pago'}})).kind,'image');
  assert.equal(parseIncoming(upsert({},{audioMessage:{}})).kind,'audio');
  assert.equal(parseIncoming({event:'connection.update',data:{}}),null);
});

const weekly=[{title:'Sonoterapia',category:'Sonido',promotion:'',dates:[
  {id:10,start_time:'2030-01-02T18:30',end_time:'2030-01-02T21:30',price:35000,available:12,location:'Sede',address:'Calle 18',status:'Confirmado'},
  {id:11,start_time:'2030-03-02T18:30',end_time:'2030-03-02T21:30',price:35000,available:12,location:'Sede',address:'Calle 18',status:'Confirmado'}]},
 {title:'Mindfulness',category:'Meditación',promotion:'2x1',dates:[{id:20,start_time:'2030-01-03T18:30',end_time:'2030-01-03T21:30',price:30000,available:0,location:'Sede',status:'Confirmado'}]}];

test('la agenda une semanales y eventos, filtra por práctica y rango, y da precios en pesos',()=>{
  const now=new Date('2030-01-01T12:00:00-05:00');
  const all=buildAgenda(weekly,[{id:30,title:'Taller de breathwork',category:'Breathwork',start_time:'2030-01-05T09:00',end_time:'2030-01-05T13:00',price:120000,available:8,location:'Finca'}],{now});
  assert.deepEqual(all.map(s=>s.id),[10,20,30]);
  assert.equal(all[0].aporte,'$35.000');
  assert.match(all[0].dia,/miércoles/);
  assert.equal(all[1].promocion,'2x1');
  assert.deepEqual(buildAgenda(weekly,[],{now,practica:'sonoterápia'}).map(s=>s.id),[10]);
  assert.deepEqual(buildAgenda(weekly,[],{now,dias:90}).map(s=>s.id),[10,20]);
  assert.deepEqual(buildAgenda(weekly,[],{now:new Date('2030-02-20T12:00:00-05:00'),dias:45}).map(s=>s.id),[11]);
});

test('separa mensajes y arma el aviso del equipo',()=>{
  assert.deepEqual(splitMessages('Hola 😊\n---\nMétodos de pago'),['Hola 😊','Métodos de pago']);
  assert.match(teamText('prerreserva',{phone:'573187440021',name:'Jhon'},'Sesión: X','https://crm'),/Nueva prerreserva[\s\S]*\+573187440021 \(Jhon\)[\s\S]*https:\/\/crm/);
});

function harness({allowed=['573187440021'],llmScript}){
  const sent=[],reserved=[];
  const config={allowed,team:['573000000009'],debounceMs:5,historyLimit:40,maxTurnsPerHour:3,crmPublicUrl:'https://crm',llm:{}};
  const evolution={sendText:async(to,text)=>{sent.push([to,text]);},typing:async()=>{}};
  const cmr={weekly:async()=>weekly,events:async()=>[],client:async()=>null,reserve:async(id,people)=>{reserved.push([id,people]);return {status:201,data:{event:{id,title:'Sonoterapia',start_time:'2030-01-02T18:30',price:35000,available:10},requests:people.map((p,i)=>({id:i+1,name:p.name,existing:false,duplicate:false}))}};}};
  let turn=0;const seen=[];
  const llm=async(_c,messages)=>{seen.push(messages);return {message:llmScript(turn++,messages),usage:{}};};
  const store=openStore(':memory:');
  const bot=createBot({config,store,evolution,cmr,llm,now:()=>new Date('2030-01-01T12:00:00-05:00'),wait:async()=>{}});
  return {bot,sent,reserved,seen,store};
}

test('conversación con prerreserva: agrupa mensajes, usa herramientas, avisa al equipo y guarda historial',async()=>{
  const h=harness({llmScript:(n,messages)=>{
    if(n===0)return {content:'',tool_calls:[{id:'c1',type:'function',function:{name:'registrar_prereserva',arguments:JSON.stringify({sesion_id:10,participantes:[{nombre:'Ana Pérez',cedula:'123456',telefono:'3001112233'}]})}}]};
    assert.match(messages.at(-1).content,/"registrada":true/);
    return {content:'Ya tengo tus datos 😊\n---\nMétodos de pago disponibles:'};
  }});
  h.bot.handle(upsert({id:'m1'},{conversation:'Quiero ir el miércoles'}));
  h.bot.handle(upsert({id:'m2'},{conversation:'Ana Pérez 123456 3001112233'}));
  h.bot.handle(upsert({id:'m2'},{conversation:'Ana Pérez 123456 3001112233'}));
  await h.bot.idle();
  assert.equal(h.seen[0].filter(m=>m.role==='user').at(-1).content,'Quiero ir el miércoles\nAna Pérez 123456 3001112233');
  assert.deepEqual(h.reserved,[[10,[{name:'Ana Pérez',cedula:'123456',phone:'3001112233'}]]]);
  assert.deepEqual(h.sent.map(([to])=>to),['573000000009','573187440021','573187440021']);
  assert.match(h.sent[0][1],/Nueva prerreserva[\s\S]*Ana Pérez \(nuevo\)/);
  assert.deepEqual(h.sent.slice(1).map(x=>x[1]),['Ya tengo tus datos 😊','Métodos de pago disponibles:']);
  assert.deepEqual(h.store.history('573187440021').map(e=>e.role),['user','assistant','tool','assistant']);
});

test('modo pruebas: ignora números fuera de la lista; /reiniciar borra el historial; un error avisa al equipo',async()=>{
  const h=harness({llmScript:()=>{throw new Error('caído');}});
  assert.equal(h.bot.handle(upsert({remoteJid:'573009999999@s.whatsapp.net'})),'fuera_de_prueba');
  h.store.append('573187440021',{role:'user',content:'viejo'});
  h.bot.handle(upsert({id:'r1'},{conversation:'/reiniciar'}));
  await h.bot.idle();
  assert.deepEqual(h.store.history('573187440021'),[]);
  h.bot.handle(upsert({id:'e1'},{conversation:'hola'}));
  await h.bot.idle();
  assert.match(h.sent.at(-2)[1],/inconveniente/);
  assert.match(h.sent.at(-1)[1],/El bot no pudo responder/);
});

test('freno anti-bucle: tras el máximo de respuestas por hora deja de contestar y avisa una sola vez',async()=>{
  const h=harness({llmScript:()=>({content:'ok'})});
  for(let i=0;i<5;i++){h.bot.handle(upsert({id:'b'+i},{conversation:'hola '+i}));await h.bot.idle();}
  const toUser=h.sent.filter(([to])=>to==='573187440021').length;
  const alerts=h.sent.filter(([to,t])=>to==='573000000009'&&/dejó de responder/.test(t)).length;
  assert.equal(toUser,3);
  assert.equal(alerts,1);
});

test('contactos con LID (sin número visible): se atienden y se responde al jid',async()=>{
  const h=harness({allowed:['257088169209952'],llmScript:()=>({content:'¡Hola! 😊'})});
  assert.equal(h.bot.handle(upsert({remoteJid:'999000111222333@lid',id:'l0'})),'fuera_de_prueba');
  assert.equal(h.bot.handle(upsert({remoteJid:'257088169209952@lid',id:'l1'})),'encolado');
  await h.bot.idle();
  assert.deepEqual(h.sent,[['257088169209952@lid','¡Hola! 😊']]);
  assert.match(teamText('humano',{phone:'257088169209952',name:'Ana',lid:true},'x','u'),/sin número visible \(ID de WhatsApp 257088169209952\) \(Ana\)/);
});
