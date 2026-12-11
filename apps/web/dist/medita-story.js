// Equal scroll intervals choose the scene; entrance motion never advances the story.
export function storySceneAt(progress){
 return Math.min(6,Math.floor(Math.max(0,Math.min(1,progress))*7));
}
export function initMeditaStory(){
 const story=document.querySelector('.mc-app-story');if(!story)return;
 const steps=[...story.querySelectorAll('[data-story-step]')],frames=[...story.querySelectorAll('[data-story-frame]')],dots=[...story.querySelectorAll('.mc-story-progress li')];
 const visual=story.querySelector('.mc-story-visual'),track=story.querySelector('.mc-story-track'),stage=story.querySelector('.mc-story-stage'),intro=story.querySelector('.mc-story-intro');
 const meter=story.querySelector('progress'),percent=story.querySelector('[data-story-percent]'),position=story.querySelector('[data-story-position]');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),compact=matchMedia('(max-width: 359px), (max-width: 700px) and (max-height: 680px)');
 let raf=0,running=false,layoutWidth=0,stepDistance=0,activeScene=-1;
 for(const src of new Set([...story.querySelectorAll('img')].map(img=>img.src))){const image=new Image();image.src=src;image.decode?.().catch(()=>{});}
 function update(){
  raf=0;if(!running)return;
  // Read the current track position, so images/fonts above it cannot stale a cached offset.
  const offset=parseFloat(getComputedStyle(stage).top)||0;
  const progress=Math.max(0,Math.min(1,(offset-track.getBoundingClientRect().top)/(stepDistance*7)));
  const scene=storySceneAt(progress),next=scene-1;
  story.style.setProperty('--story-progress',String(progress));story.style.setProperty('--story-tone',String(progress));
  meter.value=progress*100;percent.textContent=Math.round(progress*100)+' %';
  if(scene===activeScene)return;
  story.classList.toggle('is-story-reversing',activeScene>=0&&scene<activeScene);activeScene=scene;
  // Switch visibility atomically: complete artwork and readable copy, never two translucent phones.
  [intro,...steps].forEach((el,i)=>{el.classList.toggle('is-active',i===scene);el.setAttribute('aria-hidden',String(i!==scene));});
  frames.forEach((el,i)=>{const active=i===Math.max(0,next);el.classList.toggle('is-active',active);el.setAttribute('aria-hidden',String(!active));});
  dots.forEach((dot,i)=>{if(i===next)dot.setAttribute('aria-current','step');else dot.removeAttribute('aria-current');});position.textContent=next<0?'':String(next+1).padStart(2,'0');
 }
 function queue(){if(!raf)raf=requestAnimationFrame(update);}
 function measure(){
  const mobile=innerWidth<=700,height=Math.max(150,mobile?Math.min(visual.clientHeight-40,340):innerHeight-220);
  story.style.setProperty('--story-phone-scale',String(Math.min(mobile?.65:1.25,height/520,(visual.clientWidth-32)/252)));
  if(!stepDistance||layoutWidth!==innerWidth){layoutWidth=innerWidth;stepDistance=Math.max(400,Math.min(560,innerHeight*.65));}
  track.style.height=running?(stage.offsetHeight+stepDistance*7)+'px':'';queue();
 }
 function configure(){
  running=!reduced.matches&&!compact.matches;activeScene=-1;story.classList.toggle('is-story-enhanced',running);
  if(!running)[intro,...steps].forEach(el=>el.removeAttribute('aria-hidden'));
  measure();
 }
 addEventListener('scroll',queue,{passive:true});addEventListener('resize',()=>{if(layoutWidth!==innerWidth)measure();},{passive:true});
 reduced.addEventListener('change',configure);compact.addEventListener('change',configure);document.fonts?.ready.then(measure);configure();
}
