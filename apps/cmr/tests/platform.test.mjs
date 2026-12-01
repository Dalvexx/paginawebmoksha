import test from 'node:test';
import assert from 'node:assert/strict';
import {openAuth,createUser} from '../auth.mjs';
import {openDatabase,saveEvent} from '../db.mjs';
import {initPlatform,createEditor,setGrants,hasCrmAccess,loginSite,siteSession,logoutSite,setPublication,listPublicEvents,submitRequest,listRequests,decideRequest,saveContent,getContent,publishContent} from '../platform.mjs';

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
    const id=saveEvent(real,{title:'Encuentro real',category:'Meditación',start_time:'2030-05-20T09:00',end_time:'2030-05-20T12:00',price:80000,reservation:0,capacity:2,status:'Confirmado'});
    assert.equal(listPublicEvents(real).length,0);
    assert.throws(()=>setPublication(real,id,true,editor),/administrador/);
    setPublication(real,id,true,admin);
    assert.equal(listPublicEvents(real).length,1);
    const request=submitRequest(real,id,{name:'Participante',phone:'3001234567',consent:true},'127.0.0.1','local-secret');
    assert.equal(listPublicEvents(real)[0].available,2);
    assert.equal(listRequests(real).length,1);
    assert.throws(()=>submitRequest(real,id,{name:'Participante',phone:'3001234567',consent:true},'127.0.0.1','local-secret'),/pendiente/);
    const approved=decideRequest(real,request.id,'approved',admin);
    assert.equal(approved.state,'approved');
    assert.equal(listPublicEvents(real)[0].available,1);
    assert.equal(listRequests(real).length,0);
    logoutSite(auth,siteSession(auth,login.token));
    assert.equal(siteSession(auth,login.token),null);
  }finally{real.close();auth.close();}
});
