import test from 'node:test';
import assert from 'node:assert/strict';
import {startHomeIntro} from '../dist/home-intro.js';

function scene({seen=false,reduced=false,broken=false,failedAnimation=false,brand='moksha'}={}){
  const classes=new Set(['home-intro-pending']),calls=[],timers=new Set();
  const classList={add:(...values)=>values.forEach(v=>classes.add(v)),remove:(...values)=>values.forEach(v=>classes.delete(v))};
  const element=name=>({name,naturalWidth:132,complete:true,classList:{add(){},remove(){}},decode:async()=>{},getBoundingClientRect:()=>({left:name==='target'?600:500,top:name==='target'?20:300,width:name==='target'?54:132}),animate(frames,options){calls.push({name,frames,options});return {finished:failedAnimation?Promise.reject(Error('animation')):Promise.resolve(),cancel(){}};}});
  const logo=element('logo'),target=element('target'),veil=element('veil');
  const intro={dataset:{brand},removed:false,querySelector:s=>s.includes('logo')?logo:veil,classList:{add(){}},remove(){this.removed=true;}};
  const hero=element('hero');hero.querySelector=()=>({...element('wordmark'),getAttribute:()=>'/assets/medita/lago-amanecer-1536.webp'});hero.querySelectorAll=()=>['title','tagline','description','actions'].map(element);
  const fallbacks=new Set();hero.classList={add:v=>fallbacks.add(v),remove:v=>fallbacks.delete(v)};
  const doc={documentElement:{classList},fonts:{load:async()=>[]},querySelector:s=>s==='[data-home-intro]'?intro:s===(brand==='medita'?'.mc-hero':'.moksha-hero')?hero:s==='.home-photo-ribbon'?element('ribbon'):target};
  let stored=seen?'seen':null,storedKey=null;
  const win={scrollY:0,location:{hash:''},matchMedia:()=>({matches:reduced,addEventListener(){},removeEventListener(){}}),sessionStorage:{getItem:()=>stored,setItem:(key,value)=>{storedKey=key;stored=value;}},Image:class {naturalWidth=broken?0:1920;decode(){return broken?Promise.reject(Error('image')):Promise.resolve();}},setTimeout(fn,ms){const timer=setTimeout(fn,ms);timers.add(timer);return timer;},clearTimeout(timer){clearTimeout(timer);timers.delete(timer);},requestAnimationFrame:callback=>queueMicrotask(callback),addEventListener(){},removeEventListener(){}};
  return {doc,win,intro,classes,calls,timers,fallbacks,stored:()=>stored,storedKey:()=>storedKey};
}

test('apertura entrega el logo a la cabecera y libera el contenido al terminar',async()=>{
  const s=scene();await startHomeIntro({document:s.doc,window:s.win});
  assert(s.intro.removed);assert(!s.classes.has('home-intro-pending'));assert(!s.classes.has('home-intro-revealing'));assert.equal(s.stored(),'seen');assert.equal(s.timers.size,0);
  const logo=s.calls.find(c=>c.name==='logo');assert.equal(logo.frames.at(-1).opacity,1);assert.match(logo.frames.at(-1).transform,/translate3d/);
  assert.equal(s.calls.filter(c=>['title','tagline','description','actions','ribbon'].includes(c.name)).length,5);
  assert(s.calls.every(c=>c.options.duration<=900));
});
test('recursos fallidos, movimiento reducido y visitas repetidas nunca bloquean Inicio',async()=>{
  for(const options of [{broken:true},{failedAnimation:true},{reduced:true},{seen:true}]){
    const s=scene(options);await startHomeIntro({document:s.doc,window:s.win});
    assert(s.intro.removed);assert(!s.classes.has('home-intro-pending'));assert.equal(s.timers.size,0);
    if(options.broken)assert(s.fallbacks.has('hero-fallback'));
    if(options.reduced||options.seen)assert.equal(s.calls.length,0);
  }
});

test('Medita reutiliza la entrega del logo con una visita independiente y salida segura',async()=>{
 for(const options of [{},{broken:true},{failedAnimation:true},{reduced:true},{seen:true}]){
  const s=scene({...options,brand:'medita'});await startHomeIntro({document:s.doc,window:s.win});
  assert(s.intro.removed);assert(!s.classes.has('home-intro-pending'));assert.equal(s.storedKey(),'medita-home-intro-v1');assert.equal(s.timers.size,0);
  if(!options.reduced&&!options.seen)assert.ok(s.calls.some(c=>c.name==='logo'));
  else assert.equal(s.calls.length,0);
 }
 const moksha=scene();await startHomeIntro({document:moksha.doc,window:moksha.win});assert.equal(moksha.storedKey(),'moksha-home-intro-v1');
});
