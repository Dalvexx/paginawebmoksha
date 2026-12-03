import test from 'node:test';
import assert from 'node:assert/strict';
import {openAuth,createUser} from '../auth.mjs';
import {openDatabase,saveEvent,saveClient} from '../db.mjs';
import {botClient,botReservation,initPlatform,createEditor,setGrants,hasCrmAccess,loginSite,siteSession,logoutSite,setPublication,listPublicEvents,submitRequest,listRequests,decideRequest,saveContent,getContent,publishContent} from '../platform.mjs';

test('permisos separados, publicación real, solicitud pendiente y revisión editorial',async()=>{
  const auth=openAuth(':memory:'),real=openDatabase(':memory:');
  try{
    initPlatform(auth,real);
    const admin=await createUser(auth,{name:'Admin',username:'admin-platform',password:'un-secreto-largo-2026',role:'admin'},null,true);
    const editor=await createEditor(auth,{name:'Editora',username:'editora-platform',password:'otra-clave-larga-2026',grants:['blog.edit']},admin);
    assert.equal(hasCrmAccess(auth,editor),false);
    assert.equal(hasCrmAccess(auth,admin),true);
    const login=await loginSite(auth,{username:'editora-platform',password:'otra-clave-larga-2026'},'127.0.0.1');
    assert.equal(siteSession(auth,login.token).user.id,editor.id);
    assert.throws(()=>saveContent(real,auth,'music','prueba',{title:'Prueba'},editor),/permiso/);
    saveContent(real,auth,'blog','lectura',{title:'Lectura inicial',summary:'Borrador'},editor);
    assert.throws(()=>getContent(real,'blog','lectura'),/no encontrado/);
    assert.throws(()=>publishContent(real,auth,'blog','lectura',true,editor),/permiso/);
    setGrants(auth,admin.id,['site.admin'],admin);
    assert.equal(siteSession(auth,login.token).user.id,editor.id);
    publishContent(real,auth,'blog','lectura',true,admin);
    saveContent(real,auth,'blog','lectura',{title:'Cambio sin aprobar',summary:'Pendiente'},editor);
    assert.equal(getContent(real,'blog','lectura').payload.title,'Lectura inicial');
    assert.equal(getContent(real,'blog','lectura',false).payload.title,'Cambio sin aprobar');
    publishContent(real,auth,'blog','lectura',true,admin);
    assert.equal(getContent(real,'blog','lectura').payload.title,'Cambio sin aprobar');
    const id=saveEvent(real,{title:'Encuentro real',category:'Meditación',start_time:'2030-05-20T09:00',end_time:'2030-05-20T12:00',price:80000,reservation:0,capacity:5,status:'Confirmado'});
    assert.equal(listPublicEvents(real).length,0);
    assert.throws(()=>setPublication(real,id,true,editor),/administrador/);
    setPublication(real,id,true,admin);
    assert.equal(listPublicEvents(real).length,1);
    const request=submitRequest(real,id,{name:'Participante',phone:'3001234567',consent:true},'127.0.0.1','local-secret');
    assert.equal(listPublicEvents(real)[0].available,5);
    assert.equal(listRequests(real).length,1);
    assert.throws(()=>submitRequest(real,id,{name:'Participante',phone:'3001234567',consent:true},'127.0.0.1','local-secret'),/pendiente/);
    const approved=decideRequest(real,request.id,'approved',admin);
    assert.equal(approved.state,'approved');
    assert.equal(listPublicEvents(real)[0].available,4);
    assert.equal(listRequests(real).length,0);
    // "Ya soy cliente": se reconoce por celular o cédula sin pedir los datos otra vez.
    const known=saveClient(real,{name:'Clienta Conocida',cedula:'1.121.000.111',phone:'+57 310 555 1234',email:'conocida@example.com'});
    assert.throws(()=>submitRequest(real,id,{existingClient:true,identifier:'3109999999',consent:true},'10.0.0.9','local-secret'),/No encontramos/);
    const byPhone=submitRequest(real,id,{existingClient:true,identifier:'310 555 1234',consent:true},'10.0.0.9','local-secret');
    assert.equal(byPhone.notice.existing_client,true);
    assert.equal(byPhone.notice.name,'Clienta Conocida');
    assert.equal(listRequests(real)[0].client_id,known);
    assert.throws(()=>submitRequest(real,id,{existingClient:true,identifier:'1121000111',consent:true},'10.0.0.9','local-secret'),/pendiente/);
    assert.equal(decideRequest(real,byPhone.id,'approved',admin).client_id,known);
    for(let i=0;i<5;i++)assert.throws(()=>submitRequest(real,id,{existingClient:true,identifier:'3000000'+i+'99',consent:true},'10.0.0.8','local-secret'));
    assert.throws(()=>submitRequest(real,id,{existingClient:true,identifier:'1121000111',consent:true},'10.0.0.8','local-secret'),/Demasiados/);
    // Bot de WhatsApp: prerreserva de dos personas (una ya es cliente), sin duplicar fichas.
    assert.equal(botClient(real,'+57 310-555-1234').name,'Clienta Conocida');
    assert.equal(botClient(real,'3999999999'),null);
    const before=real.prepare('SELECT COUNT(*) n FROM clients').get().n;
    const bot=botReservation(real,id,{participants:[{name:'Clienta Conocida',cedula:'1121000111',phone:'3105551234'},{name:'Hermana Nueva',cedula:'40.111.222',phone:'3201112233'}]});
    assert.deepEqual(bot.requests.map(r=>[r.existing,r.duplicate]),[[true,false],[false,false]]);
    assert.equal(real.prepare('SELECT COUNT(*) n FROM clients').get().n,before+1);
    assert.equal(real.prepare("SELECT cedula FROM clients WHERE name='Hermana Nueva'").get().cedula,'40.111.222');
    assert.equal(listRequests(real).find(r=>r.name==='Hermana Nueva').source,'whatsapp');
    assert.equal(botReservation(real,id,{participants:[{name:'Hermana Nueva',cedula:'40111222',phone:'3201112233'}]}).requests[0].duplicate,true);
    assert.throws(()=>botReservation(real,id,{participants:[{name:'Sin datos',cedula:'',phone:''}]}),/cédula/);
    assert.throws(()=>botReservation(real,id,{participants:Array.from({length:6},(_,i)=>({name:'Persona '+i,cedula:'9900'+i+'11',phone:'30000000'+i+'1'}))}),/cupos/);
    logoutSite(auth,siteSession(auth,login.token));
    assert.equal(siteSession(auth,login.token),null);
  }finally{real.close();auth.close();}
});
