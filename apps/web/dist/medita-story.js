// Scroll selects a continuous pose, rather than triggering a replacement animation.
const clamp=value=>Math.max(0,Math.min(1,value));
const smooth=value=>{const t=clamp(value);return t*t*(3-2*t);};
export function storySceneAt(progress){return Math.min(6,Math.floor(clamp(progress)*7));}
export function storyScenePose(progress){
 const phase=clamp(progress)*7,scene=storySceneAt(progress),local=phase-scene;
 const entering=scene>0&&local<.22,leaving=scene<6&&local>.78;
 const amount=entering?1-smooth(local/.22):leaving?smooth((local-.78)/.22):0;
 return {scene,opacity:1-amount,y:(entering?1:-1)*amount*18,scale:1-amount*.025};
}
export function easeStoryProgress(current,target,elapsed){
 const next=current+(target-current)*(1-Math.exp(-Math.min(64,Math.max(0,elapsed))/140));
 return Math.abs(next-target)<.00005?target:next;
}
export function initMeditaStory(){
 const story=document.querySelector('.mc-app-story');if(!story)return;
 const steps=[...story.querySelectorAll('[data-story-step]')],frames=[...story.querySelectorAll('[data-story-frame]')],dots=[...story.querySelectorAll('.mc-story-progress li')];
 const visual=story.querySelector('.mc-story-visual'),track=story.querySelector('.mc-story-track'),stage=story.querySelector('.mc-story-stage'),intro=story.querySelector('.mc-story-intro');
 const meter=story.querySelector('progress'),percent=story.querySelector('[data-story-percent]'),position=story.querySelector('[data-story-position]');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),compact=matchMedia('(max-width: 359px), (max-width: 700px) and (max-height: 680px)');
 let raf=0,running=false,layoutWidth=0,stepDistance=0,displayProgress=null,lastTime=0;
 for(const src of new Set([...story.querySelectorAll('img')].map(img=>img.src))){const image=new Image();image.src=src;image.decode?.().catch(()=>{});}
 function poseElement(el,active,pose){
  el.style.setProperty('--scene-opacity',String(active?pose.opacity:0));
  el.style.setProperty('--scene-y',(active?pose.y:0)+'px');
  el.style.setProperty('--scene-scale',String(active?pose.scale:1));
  el.style.visibility=active&&pose.opacity>0?'visible':'hidden';
  el.classList.toggle('is-active',active);el.setAttribute('aria-hidden',String(!active));
 }
 function update(time){
  raf=0;if(!running)return;
  const offset=parseFloat(getComputedStyle(stage).top)||0;
  const target=clamp((offset-track.getBoundingClientRect().top)/(stepDistance*7));
  // Ease wheel/trackpad bursts without queuing scenes or changing the page's native scroll.
  displayProgress=displayProgress===null?target:easeStoryProgress(displayProgress,target,lastTime?time-lastTime:16);
  lastTime=time;
  const pose=storyScenePose(displayProgress),scene=pose.scene,next=scene-1;
  story.style.setProperty('--story-progress',String(displayProgress));story.style.setProperty('--story-tone',String(displayProgress));
  meter.value=displayProgress*100;percent.textContent=Math.round(displayProgress*100)+' %';
  [intro,...steps].forEach((el,i)=>poseElement(el,i===scene,pose));
  frames.forEach((el,i)=>{
   // Introduction and Inicio share the same artwork, so it stays still between those texts.
   const keepStart=i===0&&scene<2&&(scene===0||displayProgress*7<=1.78);
   poseElement(el,i===Math.max(0,next),keepStart?{opacity:1,y:0,scale:1}:pose);
  });
  dots.forEach((dot,i)=>{if(i===next)dot.setAttribute('aria-current','step');else dot.removeAttribute('aria-current');});position.textContent=next<0?'':String(next+1).padStart(2,'0');position.parentElement.style.visibility=next<0?'hidden':'';
  if(displayProgress!==target)queue();else lastTime=0;
 }
 function queue(){if(!raf)raf=requestAnimationFrame(update);}
 function measure(){
  // Measure the actual grid cell, including room for artwork, reflection and indicators.
  const mobile=innerWidth<=700;
  const height=Math.max(100,Math.min(mobile?300:560,(visual.clientHeight-(mobile?46:72))/(mobile?1.12:1.16),(visual.clientWidth-32)/.93));
  story.style.setProperty('--story-phone-scale',String(height/520));
  if(!stepDistance||layoutWidth!==innerWidth){layoutWidth=innerWidth;stepDistance=Math.max(400,Math.min(560,innerHeight*.65));}
  track.style.height=running?(stage.offsetHeight+stepDistance*7)+'px':'';queue();
 }
 function configure(){
  running=!reduced.matches&&!compact.matches;displayProgress=null;lastTime=0;story.classList.toggle('is-story-enhanced',running);
  if(!running)[intro,...steps].forEach(el=>{el.removeAttribute('aria-hidden');el.style.removeProperty('visibility');});
  measure();
 }
 addEventListener('scroll',queue,{passive:true});addEventListener('resize',()=>{if(layoutWidth!==innerWidth)measure();},{passive:true});
 new ResizeObserver(measure).observe(visual);
 reduced.addEventListener('change',configure);compact.addEventListener('change',configure);document.fonts?.ready.then(measure);configure();
}
