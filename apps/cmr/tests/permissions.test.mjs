import test from 'node:test';
import assert from 'node:assert/strict';
import {openAuth,createUser,editUser} from '../auth.mjs';
import {openDatabase} from '../db.mjs';
import {initPlatform,setGrants,getContent,siteGrants,hasCrmAccess} from '../platform.mjs';
import {initEditorial,editorialSave,editorialAction,profileSave} from '../editorial.mjs';
import {saveAccess,describeAccess,verifySongs,crmUser,checkRoute} from '../permissions.mjs';

test('la verificación exige ficha, compositor y autor original, incluso si otra persona publica',async t=>{
 const db=openDatabase(':memory:'),auth=openAuth(':memory:');
 t.after(()=>{db.close();auth.close();});
 initPlatform(auth,db);initEditorial(db);
 const password='clave-solo-de-prueba';
 const admin=await createUser(auth,{name:'Administrador',username:'director',password},null,true);
 setGrants(auth,admin.id,['site.admin'],admin);
 const profile=profileSave(db,auth,admin,{name:'Artista de prueba'});
 const access={crm:false,permissions:[],grants:['music.edit'],authorProfile:profile.id};
 const data={name:'Autor',username:'compositor',role:'operator',password};
 const configure=user=>saveAccess(auth,db,admin,user,access);
 const author=await createUser(auth,data,admin,false,false,configure);
 assert.equal(hasCrmAccess(auth,author),false);
 assert.deepEqual(siteGrants(auth,author.id),['music.edit']);
 assert.equal(describeAccess(auth,author).authorProfile,profile.id);
 await assert.rejects(createUser(auth,{...data,username:'duplicado'},admin,false,false,configure),/otra cuenta/);
 assert.equal(auth.prepare('SELECT count(*) n FROM users').get().n,2);
 const song=(slug)=>verifySongs(db,auth,[getContent(db,'music',slug)])[0].payload;
 for(const [owner,role,slug] of [[author,'composer','propia'],[admin,'composer','ajena'],[author,'performer','version']]){
   const payload={title:slug,chart:'Canto',credits:[{role,profileId:profile.id}],verifiedAuthor:{name:'Falso'}};
   const item=editorialSave(db,auth,owner,'music',slug,{payload,revision:0});
   assert.equal(item.payload.verifiedAuthor,undefined);
   editorialAction(db,auth,admin,'music',slug,'publish',{revision:item.revision,confirm:true});
   assert.equal(song(slug).verifiedAuthor?.name,slug==='propia'?profile.name:undefined);
 }
 access.authorProfile='';access.crm=true;access.permissions=['clients','profileCreate'];
 await editUser(auth,author.id,{...data,password:'',active:true},admin,configure);
 assert.equal(song('propia').verifiedAuthor,undefined);
 assert.equal(hasCrmAccess(auth,author),true);
 setGrants(auth,author.id,['blog.edit'],admin);
 const user=crmUser(auth,author);
 checkRoute(user,'/api/clients','POST',db);
 for(const path of ['/api/clients/1','/api/series','/api/events','/api/platform/events/1/publish','/api/users'])
   assert.throws(()=>checkRoute(user,path,'PUT',db),e=>e.status===403);
});
