// Natural document scroll only: no wheel/touch interception or scroll position writes.
export function initMeditaStory(){
 const story=document.querySelector('.mc-app-story');if(!story)return;
 const steps=[...story.querySelectorAll('[data-story-step]')],frames=[...story.querySelectorAll('[data-story-frame]')],dots=[...story.querySelectorAll('.mc-story-progress li')],position=story.querySelector('[data-story-position]'),visual=story.querySelector('.mc-story-visual');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),compact=matchMedia('(max-width: 359px), (max-width: 700px) and (max-height: 680px)');
 let active=-1,raf=0,tops=[],running=false;
 // The existing screens use local images. Warm every unique image before its transition.
 const resources=new Set([...story.querySelectorAll('img')].map(img=>img.src));
 for(const src of resources){const image=new Image();image.src=src;image.decode?.().catch(()=>{});}
 function update(){raf=0;if(!running)return;const mobile=innerWidth<=700,focus=scrollY+innerHeight*(mobile?.78:.52);let next=0;for(let i=1;i<tops.length;i++)if(focus>=tops[i])next=i;
  if(next===active)return;active=next;story.style.setProperty('--story-tone',String(next/5));
  steps.forEach((step,i)=>step.classList.toggle('is-active',i===next));frames.forEach((frame,i)=>{frame.classList.toggle('is-active',i===next);frame.setAttribute('aria-hidden',String(i!==next));});dots.forEach((dot,i)=>{if(i===next)dot.setAttribute('aria-current','step');else dot.removeAttribute('aria-current');});position.textContent=String(next+1).padStart(2,'0');
 }
 function queue(){if(!raf)raf=requestAnimationFrame(update);}
 function measure(){const mobile=innerWidth<=700;const height=Math.max(150,(mobile?Math.min(innerHeight*.43,340):innerHeight-220));const scale=Math.min(mobile?.65:1.25,height/520,(visual.clientWidth-32)/252);story.style.setProperty('--story-phone-scale',String(scale));tops=steps.map(step=>step.getBoundingClientRect().top+scrollY);active=-1;queue();}
 function configure(){running=!reduced.matches&&!compact.matches;story.classList.toggle('is-story-enhanced',running);measure();}
 addEventListener('scroll',queue,{passive:true});addEventListener('resize',measure,{passive:true});reduced.addEventListener('change',configure);compact.addEventListener('change',configure);
 document.fonts?.ready.then(measure);story.querySelectorAll('img').forEach(img=>img.addEventListener('load',measure,{once:true}));configure();
}
