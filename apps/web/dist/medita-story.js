// A deterministic scroll timeline: no timers, scene queue or scroll position writes.
export function storySceneWeights(progress){
 const phase=Math.max(0,Math.min(1,progress))*7;
 const current=Math.min(6,Math.floor(phase));
 const blend=current===6?0:Math.max(0,Math.min(1,(phase-current-.68)/.32));
 const eased=blend*blend*(3-2*blend);
 return Array.from({length:7},(_,i)=>i===current?1-eased:i===current+1?eased:0);
}
export function initMeditaStory(){
 const story=document.querySelector('.mc-app-story');if(!story)return;
 const steps=[...story.querySelectorAll('[data-story-step]')],frames=[...story.querySelectorAll('[data-story-frame]')],dots=[...story.querySelectorAll('.mc-story-progress li')];
 const visual=story.querySelector('.mc-story-visual'),track=story.querySelector('.mc-story-track'),stage=story.querySelector('.mc-story-stage'),intro=story.querySelector('.mc-story-intro');
 const meter=story.querySelector('progress'),percent=story.querySelector('[data-story-percent]'),position=story.querySelector('[data-story-position]');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),compact=matchMedia('(max-width: 359px), (max-width: 700px) and (max-height: 680px)');
 let raf=0,running=false,layoutWidth=0,stepDistance=0;
 for(const src of new Set([...story.querySelectorAll('img')].map(img=>img.src))){const image=new Image();image.src=src;image.decode?.().catch(()=>{});}
 function update(){
  raf=0;if(!running)return;
  // Read the current track position, so images/fonts above it cannot stale a cached offset.
  const offset=parseFloat(getComputedStyle(stage).top)||0;
  const progress=Math.max(0,Math.min(1,(offset-track.getBoundingClientRect().top)/(stepDistance*7)));
  const weights=storySceneWeights(progress),scene=weights.indexOf(Math.max(...weights)),next=scene-1;
  story.style.setProperty('--story-progress',String(progress));story.style.setProperty('--story-tone',String(progress));
  meter.value=progress*100;percent.textContent=Math.round(progress*100)+' %';
  [intro,...steps].forEach((el,i)=>{el.style.setProperty('--scene-opacity',String(weights[i]));el.classList.toggle('is-active',i===scene);});
  frames.forEach((el,i)=>{const weight=i===0?weights[0]+weights[1]:weights[i+1];el.style.setProperty('--scene-opacity',String(weight));el.classList.toggle('is-active',i===Math.max(0,next));el.setAttribute('aria-hidden',String(i!==Math.max(0,next)));});
  dots.forEach((dot,i)=>{if(i===next)dot.setAttribute('aria-current','step');else dot.removeAttribute('aria-current');});position.textContent=next<0?'':String(next+1).padStart(2,'0');
 }
 function queue(){if(!raf)raf=requestAnimationFrame(update);}
 function measure(){
  const mobile=innerWidth<=700,height=Math.max(150,mobile?Math.min(visual.clientHeight-40,340):innerHeight-220);
  story.style.setProperty('--story-phone-scale',String(Math.min(mobile?.65:1.25,height/520,(visual.clientWidth-32)/252)));
  if(!stepDistance||layoutWidth!==innerWidth){layoutWidth=innerWidth;stepDistance=Math.max(400,Math.min(560,innerHeight*.65));}
  track.style.height=running?(stage.offsetHeight+stepDistance*7)+'px':'';queue();
 }
 function configure(){running=!reduced.matches&&!compact.matches;story.classList.toggle('is-story-enhanced',running);measure();}
 addEventListener('scroll',queue,{passive:true});addEventListener('resize',()=>{if(layoutWidth!==innerWidth)measure();},{passive:true});
 reduced.addEventListener('change',configure);compact.addEventListener('change',configure);document.fonts?.ready.then(measure);configure();
}
