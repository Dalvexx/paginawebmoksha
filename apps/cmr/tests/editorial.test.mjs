import test from 'node:test';
import assert from 'node:assert/strict';
import {openAuth,createUser} from '../auth.mjs';
import {openDatabase} from '../db.mjs';
import {initPlatform,createEditor,setGrants,getContent} from '../platform.mjs';
import {initEditorial,editorialSave,editorialGet,editorialList,editorialAction,editorialHistory,profileSave,profileList,publicMedia,privateMedia} from '../editorial.mjs';
import {validateDocument,renderDocument,remapAnchors,importChart,chartFromLyrics,suggestKey} from '../../web/dist/editorial-document.js';
const doc=text=>({type:'doc',content:[{type:'heading',attrs:{level:2},content:[{type:'text',text:'Una idea'}]},{type:'paragraph',content:[{type:'text',text,marks:[{type:'bold'},{type:'link',attrs:{href:'https://mokshauniversal.com'}}]}]}]});
test('editores propios/asignados, conflicto, revisión, aprobación explícita e historial',async t=>{
 const db=openDatabase(':memory:'),auth=openAuth(':memory:');t.after(()=>{db.close();auth.close();});initPlatform(auth,db);initEditorial(db);
 const admin=await createUser(auth,{name:'Admin',username:'admin-ed',password:'Clave-de-pruebas-2026',role:'admin'},null,true);setGrants(auth,admin.id,['site.admin'],admin);
 const writer=await createEditor(auth,{name:'Editor uno',username:'writer-one',password:'Clave-de-pruebas-2026',grants:['blog.edit']},admin);
 const other=await createEditor(auth,{name:'Editor dos',username:'writer-two',password:'Clave-de-pruebas-2026',grants:['blog.edit']},admin);
 let item=editorialSave(db,auth,writer,'blog','una-idea',{revision:0,payload:{title:'Una idea',document:doc('Versión inicial')}});
 assert.equal(editorialList(db,auth,writer,'blog').data.length,1);assert.equal(editorialList(db,auth,other,'blog').data.length,0);
 assert.throws(()=>editorialGet(db,auth,other,'blog','una-idea'),e=>e.status===403);
 assert.throws(()=>editorialSave(db,auth,writer,'blog','una-idea',{revision:0,payload:item.payload}),e=>e.status===409);
 item=editorialAction(db,auth,admin,'blog','una-idea','assign',{revision:item.revision,users:[other.id]});assert.equal(editorialList(db,auth,other,'blog').data.length,1);
 item=editorialAction(db,auth,writer,'blog','una-idea','submit',{revision:item.revision});
 assert.throws(()=>editorialAction(db,auth,writer,'blog','una-idea','publish',{revision:item.revision,confirm:true}),e=>e.status===403);
 assert.throws(()=>editorialAction(db,auth,admin,'blog','una-idea','publish',{revision:item.revision}),e=>e.status===403);
 item=editorialAction(db,auth,admin,'blog','una-idea','publish',{revision:item.revision,confirm:true});assert.equal(getContent(db,'blog','una-idea').payload.title,'Una idea');
 item=editorialSave(db,auth,other,'blog','una-idea',{revision:item.revision,payload:{...item.payload,title:'Cambio pendiente',document:doc('Versión revisada')}});assert.equal(getContent(db,'blog','una-idea').payload.title,'Una idea');assert.equal(item.hasPending,true);
 item=editorialAction(db,auth,admin,'blog','una-idea','return',{revision:item.revision,note:'Revisa el cierre.'});assert.equal(item.review_state,'returned');
 item=editorialAction(db,auth,admin,'blog','una-idea','publish',{revision:item.revision,confirm:true});assert.equal(getContent(db,'blog','una-idea').payload.title,'Cambio pendiente');
 const versions=editorialHistory(db,auth,admin,'blog','una-idea').data;assert.equal(versions.length,2);
 item=editorialAction(db,auth,writer,'blog','una-idea','restore',{revision:item.revision,versionId:versions.at(-1).id});assert.equal(item.payload.title,'Una idea');assert.equal(getContent(db,'blog','una-idea').payload.title,'Cambio pendiente');
 assert.throws(()=>editorialList(db,auth,writer,'music'),e=>e.status===403);
 const profile=profileSave(db,auth,admin,{name:'Artista de prueba'});assert.equal(profileSave(db,auth,admin,{name:'Artista de prueba'}).id,profile.id);assert.equal(profileList(db,'Artista')[0].count,0);
});
test('documentos validan formatos, enlaces, columnas y medios sin HTML arbitrario',()=>{
 const d=doc('<script>contenido</script>');assert.match(renderDocument(d),/&lt;script&gt;/);assert.match(renderDocument(d),/<strong>/);assert.throws(()=>validateDocument({type:'doc',content:[{type:'text',text:'x',marks:[{type:'link',attrs:{href:'javascript:alert(1)'}}]}]}));
 const column={type:'columns',content:[{type:'column',content:[{type:'paragraph'}]},{type:'column',content:[{type:'paragraph'}]}]};assert.doesNotThrow(()=>validateDocument({type:'doc',content:[column]}));assert.throws(()=>validateDocument({type:'doc',content:[{...column,content:[{type:'column',content:[column]},column.content[1]]}]}));
});
test('acordes mantienen anclas ante inserción, división y eliminación; importación conserva original',()=>{
 const before='Canto al sol',anchors=[{id:'1',offset:9,length:3,chord:'C',orphaned:false}];assert.equal(remapAnchors(before,'Hoy '+before,anchors)[0].offset,13);assert.equal(remapAnchors(before,'Canto al\nsol',anchors)[0].offset,9);assert.equal(remapAnchors(before,'Canto al ',anchors)[0].orphaned,true);
 const chart='Am       G\nCanto al sol';const imported=importChart(chart);assert.equal(imported.original,chart);assert.equal(imported.anchors.length,2);assert.match(chartFromLyrics(imported),/Am/);assert.equal(suggestKey([]),null);
});
