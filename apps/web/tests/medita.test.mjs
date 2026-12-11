import test from 'node:test';import assert from 'node:assert/strict';import {Readable} from 'node:stream';import {access,readFile} from 'node:fs/promises';
import {render,shell} from '../dist/render.js';import {createMeditaWaitlistHandler} from '../medita-waitlist-api.mjs';
const call=async(handler,body={},headers={},method='POST',address='test-'+Math.random())=>{const req=Readable.from([JSON.stringify(body)]);Object.assign(req,{headers:{host:'localhost:4174',origin:'http://localhost:4174',...headers},method,socket:{remoteAddress:address}});let status,data;const res={setHeader(){},writeHead(s){status=s;},end(value){data=JSON.parse(value);}};await handler(req,res);return {status,data};};
test('landing con diez secciones, SEO de prelanzamiento, recursos reales y tres formularios compartidos',async()=>{
 const p=render('/medita-con-moksha'),html=shell('/medita-con-moksha',p);assert.equal(p.title,'Medita con Moksha | Aplicación de meditación y bienestar en español');assert.equal((p.html.match(/<section\b/g)||[]).length,10);assert.equal((p.html.match(/<h1\b/g)||[]).length,1);assert.equal((p.html.match(/data-mc-signup /g)||[]).length,3);assert.equal((p.html.match(/data-story-frame=/g)||[]).length,6);assert.equal((p.html.match(/<details>/g)||[]).length,15);assert.match(html,/name="robots" content="index,follow"/);assert.match(html,/<link rel="canonical" href="https:\/\/mokshauniversal.com\/medita-con-moksha"/);assert.match(html,/twitter:card/);assert.match(html,/site-header medita-site-header/);assert.match(html,/id="site-menu"/);assert.match(html,/data-brand="medita"/);assert.match(html,/src="\/home-intro.js"/);assert.match(html,/medita-home-intro-v1/);assert.doesNotMatch(html,/"@type":"SoftwareApplication"|aggregateRating|itunes.apple|play.google.com/);
 for(const [,src] of p.html.matchAll(/src="(\/[^"?]+)"/g))await access(new URL('../dist'+src,import.meta.url));
 assert.match(p.html,/Meditar gratis en YouTube/);assert.match(p.html,/app de pago/);assert.match(p.html,/id="mc-story-diario"/);
});
test('API rechaza origen ajeno, robots, métodos y solicitudes excesivas sin contactar almacenamiento',async()=>{
 let count=0;const handler=createMeditaWaitlistHandler({send:async()=>{count++;return {status:200,body:{status:'created'}};}});
 assert.equal((await call(handler,{}, {origin:'https://otro.example'})).status,403);assert.equal((await call(handler,{}, {},'GET')).status,405);assert.equal((await call(handler,{website:'robot'})).status,400);assert.equal((await call(handler,{email:'x'.repeat(9000)})).status,413);assert.equal(count,0);
 for(let i=0;i<12;i++)assert.equal((await call(handler,{}, {},'POST','rate-test')).status,200);assert.equal((await call(handler,{}, {},'POST','rate-test')).status,429);
});
test('API mantiene errores reales, limita campos y no publica registros ni credenciales',async()=>{
 let forwarded;const handler=createMeditaWaitlistHandler({send:async(path,method,body)=>{forwarded={path,method,body};return {status:503,body:{error:'Almacenamiento no disponible.'}};}});const r=await call(handler,{email:'qa@example.invalid',email_consent:true,password:'secreto',source:'hero'});assert.equal(r.status,503);assert.equal(r.data.status,undefined);assert.equal(forwarded.path,'medita-waitlist/register');assert.equal(forwarded.body.password,undefined);
 const broken=createMeditaWaitlistHandler({send:async()=>{throw Error('private database path');}});assert.equal((await call(broken)).status,503);
});
test('presentación de app conserva seis interfaces y narrativa accesible sin selectores',async()=>{
 const html=render('/medita-con-moksha').html;
 const story=html.match(/<section class="mc-section mc-product mc-app-story"[\s\S]*?<\/section>/)[0];
 assert.equal((story.match(/data-story-step=/g)||[]).length,6);
 assert.equal((story.match(/data-story-frame=/g)||[]).length,6);
 assert.doesNotMatch(story,/role="tab/);
 assert.equal((story.match(/class="mc-btn mc-story-cta" type="button" data-mc-download/g)||[]).length,7);
 for(const name of ['inicio','biblioteca','reproductor','progreso','diario','programas'])assert.match(story,new RegExp('Vista conceptual de la aplicación: '+name));
 assert.match(story,/Quiero ser de los primeros/);assert.match(story,/Aplicación en desarrollo/);
 const js=await readFile(new URL('../dist/medita-story.js',import.meta.url),'utf8');
 assert.doesNotMatch(js,/preventDefault\(|scrollTo\(|scrollBy\(/);
 assert.match(js,/prefers-reduced-motion/);assert.match(js,/image.decode/);
});
test('las siete etapas tienen igual distancia y se recorren en ambos sentidos sin mezclarse',async()=>{
 const {storySceneAt}=await import('../dist/medita-story.js');
 for(let i=0;i<7;i++){
  for(const part of [.001,.25,.5,.75,.999])assert.equal(storySceneAt((i+part)/7),i);
 }
 const forward=Array.from({length:701},(_,i)=>storySceneAt(i/700));
 assert.deepEqual([...forward].reverse(),Array.from({length:701},(_,i)=>storySceneAt((700-i)/700)));
 for(let i=1;i<forward.length;i++)assert.ok(forward[i]-forward[i-1]>=0&&forward[i]-forward[i-1]<=1);
 assert.equal(storySceneAt(-1),0);assert.equal(storySceneAt(2),6);
 const js=await readFile(new URL('../dist/medita-story.js',import.meta.url),'utf8');
 assert.doesNotMatch(js,/setTimeout|setInterval|preventDefault\(|scrollTo\(/);
});

test('las transiciones son continuas, completas y amortiguan los impulsos del scroll',async()=>{
 const {storyScenePose,easeStoryProgress}=await import('../dist/medita-story.js');
 // Fade out the complete outgoing scene before revealing the complete incoming one.
 for(let i=1;i<7;i++){
  const before=storyScenePose((i-.000001)/7),after=storyScenePose((i+.000001)/7);
  assert.ok(before.opacity<.000001);assert.ok(after.opacity<.000001);
  assert.equal(before.scene,i-1);assert.equal(after.scene,i);
  assert.equal(storyScenePose((i+.5)/7).opacity,1);
 }
 assert.equal(storyScenePose(0).opacity,1);assert.equal(storyScenePose(1).opacity,1);
 let current=.3;
 const samples=[];
 for(let i=0;i<180;i++){const previous=current;current=easeStoryProgress(current,.6,16.67);assert.ok(current>=previous&&current<=.6);samples.push(current);}
 assert.ok(samples[0]<.34);assert.equal(current,.6);
 for(let i=0;i<180;i++){const previous=current;current=easeStoryProgress(current,.3,16.67);assert.ok(current<=previous&&current>=.3);}
 assert.equal(current,.3);
 const css=(await readFile(new URL('../dist/medita.css',import.meta.url),'utf8')).split('/* App presentation:')[1];
 assert.doesNotMatch(css.split('/* A slow atmospheric light field')[0],/clip-path|@keyframes/);
});

test('los tres formularios envían el correo y avanzan a datos sin referencias rotas',async()=>{
 const {runInNewContext}=await import('node:vm');
 const js=await readFile(new URL('../dist/medita.js',import.meta.url),'utf8');
 const start=js.indexOf("form.addEventListener('submit',async e=>{")+"form.addEventListener('submit',".length;
 const end=js.indexOf('\n  });',start);
 for(const source of ['header','hero','closing']){
  const trigger={},sent=[],opened=[];
  const context={pending:false,registeredEmail:'',lastTrigger:trigger,form:{dataset:{source},reportValidity:()=>true,elements:{email:{value:'test@example.invalid'},email_consent:{checked:true},website:{value:''}}},$:()=>trigger,setBusy(){},message(){},track(){},location:{search:''},document:{referrer:''},URLSearchParams,URL,send:async body=>{sent.push(body);return {status:'created',token:'test-token'};},openDetails:result=>opened.push(result),confirm(){throw Error('Debe abrir primero los datos');}};
  await runInNewContext('('+js.slice(start,end)+ '})',context)({preventDefault(){}});
  assert.equal(sent.length,1,source);assert.equal(sent[0].source,source);assert.equal(opened[0].token,'test-token');assert.equal(context.pending,false);assert.equal(context.lastTrigger,trigger);
 }
});

test('enviar los datos solo abre la revisión y confirmar es una acción independiente',async()=>{
 const {runInNewContext}=await import('node:vm');const js=await readFile(new URL('../dist/medita.js',import.meta.url),'utf8');
 const start=js.indexOf("details.addEventListener('submit',")+"details.addEventListener('submit',".length,end=js.indexOf('\n });',start);let reviewed=false;
 const context={pending:false,details:{reportValidity:()=>true,elements:{phone:{value:''},whatsapp_consent:{checked:false}}},countries:[{iso:'CO',dial:'+57'}],country:{value:'CO'},message(){},showReview:()=>{reviewed=true;},send(){throw Error('No debe guardar antes de confirmar');}};
 await runInNewContext('('+js.slice(start,end)+ '})',context)({preventDefault(){}});
 assert.equal(reviewed,true);assert.equal(context.pending,false);
 const html=render('/medita-con-moksha').html;
 assert.match(html,/type="button" data-mc-confirm-details/);assert.match(html,/data-mc-edit-details/);assert.match(html,/data-mc-review-phone/);
});
