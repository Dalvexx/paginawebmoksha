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
 assert.doesNotMatch(story,/role="tab|<button/);
 for(const name of ['inicio','biblioteca','reproductor','progreso','diario','programas'])assert.match(story,new RegExp('Vista conceptual de la aplicación: '+name));
 assert.match(story,/Quiero ser de los primeros/);assert.match(story,/Aplicación en desarrollo/);
 const js=await readFile(new URL('../dist/medita-story.js',import.meta.url),'utf8');
 assert.doesNotMatch(js,/preventDefault\(|scrollTo\(|scrollBy\(/);
 assert.match(js,/prefers-reduced-motion/);assert.match(js,/image.decode/);
});
test('el recorrido depende solo del scroll y no continúa después de detenerse',async()=>{
 const {storySceneWeights}=await import('../dist/medita-story.js');
 for(let i=0;i<7;i++){
  const progress=(i+.3)/7,weights=storySceneWeights(progress);
  assert.equal(weights[i],1);assert.equal(weights.reduce((a,b)=>a+b,0),1);
  assert.deepEqual(storySceneWeights(progress),weights);
 }
 const middle=storySceneWeights(3.84/7);assert.ok(Math.abs(middle[3]-.5)<.00001);assert.ok(Math.abs(middle[4]-.5)<.00001);
 assert.equal(storySceneWeights(-1)[0],1);assert.equal(storySceneWeights(2)[6],1);
 const js=await readFile(new URL('../dist/medita-story.js',import.meta.url),'utf8');assert.doesNotMatch(js,/setTimeout|setInterval|preventDefault\(|scrollTo\(/);
});
