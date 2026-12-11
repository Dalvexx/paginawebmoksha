// Keep adjacent scenes visible long enough to finish their reveal, even on a fast trackpad gesture.
export function nextStoryScene(active,target,elapsed){
 if(active<-1)return target;
 if(active===target||elapsed<800)return active;
 return active+Math.sign(target-active);
}
// Natural document scroll only: no wheel/touch interception or scroll position writes.
export function initMeditaStory(){
 const story=document.querySelector('.mc-app-story');if(!story)return;
 const steps=[...story.querySelectorAll('[data-story-step]')],frames=[...story.querySelectorAll('[data-story-frame]')],dots=[...story.querySelectorAll('.mc-story-progress li')],position=story.querySelector('[data-story-position]'),visual=story.querySelector('.mc-story-visual');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),compact=matchMedia('(max-width: 359px), (max-width: 700px) and (max-height: 680px)');
 const track=story.querySelector('.mc-story-track'),stage=story.querySelector('.mc-story-stage'),intro=story.querySelector('.mc-story-intro');
 const meter=story.querySelector('.mc-story-scroll-meter progress'),percent=story.querySelector('[data-story-percent]');
 let active=-2,raf=0,trackTop=0,distance=1,running=false,lastChange=-Infinity,wake=0,layoutWidth=0,stepDistance=0;
 // The existing screens use local images. Warm every unique image before its transition.
 const resources=new Set([...story.querySelectorAll('img')].map(img=>img.src));
 for(const src of resources){const image=new Image();image.src=src;image.decode?.().catch(()=>{});}
 function update(){raf=0;if(!running)return;
  const progress=Math.max(0,Math.min(1,(scrollY-trackTop)/distance));
  const target=Math.min(5,Math.floor(progress*7)-1);
  const now=performance.now(),next=nextStoryScene(active,target,now-lastChange);
  clearTimeout(wake);wake=0;
  if(next!==target)wake=setTimeout(queue,Math.max(16,800-(now-lastChange)));
  story.style.setProperty('--story-progress',String(progress));
  meter.value=progress*100;percent.textContent=Math.round(progress*100)+' %';
  if(next===active)return;story.classList.toggle('is-story-reversing',active>=-1&&next<active);active=next;lastChange=now;story.style.setProperty('--story-tone',String(Math.max(0,next)/5));
  intro.classList.toggle('is-active',next<0);
  steps.forEach((step,i)=>step.classList.toggle('is-active',i===next));
  frames.forEach((frame,i)=>{const selected=i===Math.max(0,next);frame.classList.toggle('is-active',selected);frame.setAttribute('aria-hidden',String(!selected));});
  dots.forEach((dot,i)=>{if(i===next)dot.setAttribute('aria-current','step');else dot.removeAttribute('aria-current');});position.textContent=next<0?'':String(next+1).padStart(2,'0');
 }
 function queue(){if(!raf)raf=requestAnimationFrame(update);}
 function measure(){const mobile=innerWidth<=700;const height=Math.max(150,(mobile?Math.min(visual.clientHeight-40,340):innerHeight-220));const scale=Math.min(mobile?.65:1.25,height/520,(visual.clientWidth-32)/252);story.style.setProperty('--story-phone-scale',String(scale));if(!stepDistance||layoutWidth!==innerWidth){layoutWidth=innerWidth;stepDistance=Math.max(380,Math.min(580,innerHeight*.62));}track.style.height=running?(stage.offsetHeight+stepDistance*7)+'px':'';trackTop=track.getBoundingClientRect().top+scrollY-(parseFloat(getComputedStyle(stage).top)||0);distance=running?stepDistance*7:1;queue();}
 function configure(){running=!reduced.matches&&!compact.matches;story.classList.toggle('is-story-enhanced',running);measure();}
 addEventListener('scroll',queue,{passive:true});addEventListener('resize',()=>{if(layoutWidth!==innerWidth)measure();},{passive:true});reduced.addEventListener('change',configure);compact.addEventListener('change',configure);
 document.fonts?.ready.then(measure);configure();
}
