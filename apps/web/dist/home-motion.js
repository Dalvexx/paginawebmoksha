const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
const experienceImages=document.querySelectorAll('.home-experience-showcase img[data-src],.home-experience-scroll img[data-src]');
const experienceObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{
  if(!entry.isIntersecting)return;
  const img=entry.target;
  img.src=img.dataset.src;
  delete img.dataset.src;
  experienceObserver.unobserve(img);
}),{rootMargin:'500px'});
experienceImages.forEach(img=>experienceObserver.observe(img));

const backgroundSections=document.querySelectorAll('.home-recognition,.home-orientation,.home-methodology,.home-process,.home-trajectory,.home-video-testimonials,.home-meditate,.home-meditate-surface');
const backgroundObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{
  if(!entry.isIntersecting)return;
  entry.target.classList.add('is-near');
  backgroundObserver.unobserve(entry.target);
}),{rootMargin:'500px 0px'});
backgroundSections.forEach(section=>backgroundObserver.observe(section));
const animatedSections=document.querySelectorAll('.moksha-hero,.home-meditate,.home-stories-loop,.home-trust');
const motionVisibility=new WeakMap();
const motionObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{
  motionVisibility.set(entry.target,entry.isIntersecting);
  entry.target.classList.toggle('motion-idle',!entry.isIntersecting);
}),{rootMargin:'120px'});
animatedSections.forEach(section=>motionObserver.observe(section));
document.body.classList.toggle('motion-hidden',document.hidden);
document.addEventListener('visibilitychange',()=>{
 document.body.classList.toggle('motion-hidden',document.hidden);
 animatedSections.forEach(section=>section.classList.toggle('motion-idle',!motionVisibility.get(section)));
});

document.querySelectorAll('[data-marquee]').forEach((marquee,laneIndex)=>{
  const track=marquee.querySelector('.home-marquee-track');
  const firstGroup=track?.querySelector('.home-marquee-group');
  if(!track||!firstGroup)return;
  if(reduceMotion){marquee.classList.add('is-static');return;}

  const baseSpeed=Math.max(12,Number(marquee.dataset.speed)||32);
  const direction=marquee.dataset.direction==='reverse'?-1:1;
  let width=firstGroup.getBoundingClientRect().width;
  let offset=direction<0?width*.55:(width*.12*laneIndex);
  let velocity=baseSpeed;
  let target=baseSpeed;
  let previous=performance.now();
  let visible=false;
  let frameId=0;

  const setSlow=slow=>{target=baseSpeed*(slow?.16:1);};
  marquee.addEventListener('pointerenter',()=>setSlow(true));
  marquee.addEventListener('pointerleave',()=>setSlow(false));
  marquee.addEventListener('focusin',()=>setSlow(true));
  marquee.addEventListener('focusout',()=>setSlow(false));

  new ResizeObserver(()=>{
    width=firstGroup.getBoundingClientRect().width;
    if(width)offset=((offset%width)+width)%width;
  }).observe(firstGroup);
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    previous=performance.now();
    if(visible&&!document.hidden&&!frameId)frameId=requestAnimationFrame(frame);
    if(!visible&&frameId){cancelAnimationFrame(frameId);frameId=0;}
  },{rootMargin:'140px'}).observe(marquee);
  document.addEventListener('visibilitychange',()=>{
    previous=performance.now();
    if(document.hidden&&frameId){cancelAnimationFrame(frameId);frameId=0;}
    else if(visible&&!frameId)frameId=requestAnimationFrame(frame);
  });

  const frame=now=>{
    frameId=0;
    const elapsed=Math.min(48,now-previous)/1000;
    previous=now;
    velocity+=(target-velocity)*(1-Math.exp(-elapsed*3.6));
    if(visible&&width){
      offset+=direction*velocity*elapsed;
      offset=((offset%width)+width)%width;
      track.style.transform=`translate3d(${-offset}px,0,0)`;
    }
    if(visible&&!document.hidden)frameId=requestAnimationFrame(frame);
  };
});

const methodologySection=document.querySelector('.home-methodology');
if(methodologySection){
  const methodologyPoints=[...methodologySection.querySelectorAll('.home-methodology-track i')];
  const methodologySteps=[...methodologySection.querySelectorAll('.home-methodology-steps article')];
  const methodologyStepsRail=methodologySection.querySelector('.home-methodology-steps');
  const nodePositions=[.05,.5,.95];
  let methodologyFrame=0;
  const updateMethodology=()=>{
    methodologyFrame=0;
    const rect=methodologySection.getBoundingClientRect();
    const viewport=window.innerHeight||document.documentElement.clientHeight;
    const mobile=window.matchMedia('(max-width:700px)').matches;
    const railRect=methodologyStepsRail?.getBoundingClientRect();
    const rawProgress=mobile&&railRect
      ?(viewport*.62-railRect.top)/Math.max(railRect.height,1)
      :(viewport*.88-rect.top)/Math.max(viewport*.72,1);
    const progress=reduceMotion?1:Math.max(0,Math.min(1,rawProgress));
    methodologySection.style.setProperty('--method-progress',progress.toFixed(4));
    const activePositions=mobile&&methodologyStepsRail
      ?methodologySteps.map(step=>step.offsetTop/Math.max(methodologyStepsRail.offsetHeight,1))
      :nodePositions;
    activePositions.forEach((position,index)=>{
      const intensity=Math.max(0,Math.min(1,(progress-(position-.18))/.18));
      methodologyPoints[index]?.style.setProperty('--node-light',intensity.toFixed(4));
      methodologySteps[index]?.style.setProperty('--node-light',intensity.toFixed(4));
    });
  };
  const requestMethodologyUpdate=()=>{
    if(methodologyFrame)return;
    methodologyFrame=requestAnimationFrame(updateMethodology);
  };
  window.addEventListener('scroll',requestMethodologyUpdate,{passive:true});
  window.addEventListener('resize',requestMethodologyUpdate,{passive:true});
  updateMethodology();
}

const testimonialCarousel=document.querySelector('[data-testimonial-carousel]');
if(testimonialCarousel){
  const cards=[...testimonialCarousel.querySelectorAll('[data-testimonial-card]')];
  const videos=cards.map(card=>card.querySelector('video')).filter(Boolean);
  new IntersectionObserver(([entry],observer)=>{
    if(!entry.isIntersecting)return;
    videos.forEach(video=>{video.poster=video.dataset.poster;delete video.dataset.poster;});
    observer.disconnect();
  },{rootMargin:'400px'}).observe(testimonialCarousel);
  cards.forEach(card=>card.querySelector('.home-video-play')?.addEventListener('click',event=>{
    const video=card.querySelector('video');
    if(!video.src){video.src=video.dataset.src;delete video.dataset.src;}
    video.controls=true;
    card.querySelector('.home-video-testimonial-media').classList.add('is-playing');
    video.play();
    event.stopPropagation();
  }));
  const currentLabel=testimonialCarousel.querySelector('[data-testimonial-current]');
  let active=0;
  let locked=false;
  const pauseAll=except=>videos.forEach(video=>{if(video!==except&&!video.paused)video.pause();});
  videos.forEach(video=>video.addEventListener('play',()=>pauseAll(video)));
  const paint=()=>{
    cards.forEach((card,index)=>{
      const relative=(index-active+cards.length)%cards.length;
      card.classList.toggle('is-active',relative===0);
      card.classList.toggle('is-next',relative===1);
      card.classList.toggle('is-prev',relative===cards.length-1);
      card.setAttribute('aria-current',relative===0?'true':'false');
      card.querySelector('video').tabIndex=relative===0?0:-1;
      card.querySelector('.home-video-play').tabIndex=relative===0?0:-1;
    });
    currentLabel.textContent=String(active+1).padStart(2,'0');
  };
  const move=direction=>{
    if(locked)return;
    locked=true;
    pauseAll();
    active=(active+direction+cards.length)%cards.length;
    paint();
    window.setTimeout(()=>{locked=false;},reduceMotion?0:680);
  };
  testimonialCarousel.querySelector('[data-testimonial-prev]')?.addEventListener('click',()=>move(-1));
  testimonialCarousel.querySelector('[data-testimonial-next]')?.addEventListener('click',()=>move(1));
  cards.forEach((card,index)=>card.addEventListener('click',event=>{
    if(index===active||event.target.closest('video'))return;
    move((index-active+cards.length)%cards.length===1?1:-1);
  }));
  testimonialCarousel.addEventListener('keydown',event=>{
    if(event.key==='ArrowLeft')move(-1);
    if(event.key==='ArrowRight')move(1);
  });
  paint();
}

const photoRibbon=document.querySelector('.home-photo-ribbon');
if(photoRibbon){
  const images=photoRibbon.querySelectorAll('img[data-src]');
  const imageObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{
    if(!entry.isIntersecting)return;
    const img=entry.target;
    img.src=img.dataset.src;
    delete img.dataset.src;
    imageObserver.unobserve(img);
  }),{root:photoRibbon,rootMargin:'0px'});
  images.forEach(img=>imageObserver.observe(img));
  new IntersectionObserver(([entry])=>{
    photoRibbon.classList.toggle('is-outside',!entry.isIntersecting);
  },{rootMargin:'140px'}).observe(photoRibbon);
  document.addEventListener('visibilitychange',()=>photoRibbon.classList.toggle('is-hidden',document.hidden));
}
photoRibbon?.querySelector('.home-photo-toggle')?.addEventListener('click',event=>{
 const paused=photoRibbon.classList.toggle('is-paused');
 const button=event.currentTarget;
 button.setAttribute('aria-pressed',String(paused));
 button.setAttribute('aria-label',paused?'Reanudar carrusel de fotos':'Pausar carrusel de fotos');
 button.textContent=paused?'▶':'Ⅱ';
});

const specialCarousel=document.querySelector('[data-special-carousel]');
if(specialCarousel){
  const track=specialCarousel.querySelector('[data-special-track]');
  let shifting=false;
  const desktop=matchMedia('(min-width:701px)');
  const slideDesktop=direction=>{
    const card=track.querySelector('.home-event-card');
    const gap=parseFloat(getComputedStyle(track).gap)||0;
    const distance=card.getBoundingClientRect().width+gap;
    const duplicate=(direction>0?track.firstElementChild:track.lastElementChild).cloneNode(true);
    duplicate.setAttribute('aria-hidden','true');
    duplicate.inert=true;
    shifting=true;
    track.style.transition='none';
    if(direction>0){
      track.append(duplicate);
      track.style.transform='translate3d(0,0,0)';
    }else{
      track.prepend(duplicate);
      track.style.transform=`translate3d(${-distance}px,0,0)`;
    }
    // Commit the initial position before starting the horizontal transition.
    track.getBoundingClientRect();
    let finished=false;
    let fallback;
    const finish=()=>{
      if(finished)return;
      finished=true;
      clearTimeout(fallback);
      track.removeEventListener('transitionend',onEnd);
      track.style.transition='none';
      if(direction>0)track.append(track.firstElementChild);
      else track.prepend(track.lastElementChild);
      duplicate.remove();
      track.style.transform='translate3d(0,0,0)';
      track.getBoundingClientRect();
      track.style.removeProperty('transition');
      track.style.removeProperty('transform');
      shifting=false;
    };
    const onEnd=event=>{if(event.target===track&&event.propertyName==='transform')finish();};
    track.addEventListener('transitionend',onEnd);
    requestAnimationFrame(()=>{
      track.style.transition='transform .62s cubic-bezier(.22,1,.36,1)';
      track.style.transform=direction>0?`translate3d(${-distance}px,0,0)`:'translate3d(0,0,0)';
      fallback=setTimeout(finish,800);
    });
  };
  const move=direction=>{
    if(!track||shifting||track.querySelectorAll('.home-event-card').length<2)return;
    if(desktop.matches){
      if(reduceMotion){
        if(direction>0)track.append(track.firstElementChild);
        else track.prepend(track.lastElementChild);
      }else slideDesktop(direction);
      return;
    }
    const maximum=track.scrollWidth-track.clientWidth;
    const card=track.querySelector('.home-event-card');
    const gap=parseFloat(getComputedStyle(track).gap)||0;
    const distance=(card?.getBoundingClientRect().width||track.clientWidth)+gap;
    const next=track.scrollLeft+direction*distance;
    track.scrollTo({left:next<0?maximum:next>maximum+2?0:next,behavior:reduceMotion?'instant':'smooth'});
  };
  specialCarousel.querySelector('[data-special-prev]')?.addEventListener('click',()=>move(-1));
  specialCarousel.querySelector('[data-special-next]')?.addEventListener('click',()=>move(1));
}

// The header stays available while scrolling; the meditation section alone
// receives a card-like entrance and exit without taking control of scrolling.
const homeHeader=document.querySelector('.site-header');
const meditaSection=document.querySelector('#medita-con-moksha-home');
const meditaSurface=meditaSection?.querySelector('.home-meditate-surface');
if(homeHeader){
  let motionFrame=0;
  const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
  const updateHomeScroll=()=>{
    motionFrame=0;
    if(!meditaSection||!meditaSurface)return;
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){
      meditaSurface.style.removeProperty('--medita-slide-y');
      meditaSurface.style.removeProperty('--medita-card-scale');
      meditaSurface.style.removeProperty('--medita-card-radius');
      return;
    }
    const rect=meditaSection.getBoundingClientRect();
    const height=innerHeight;
    if(rect.top>height*1.2||rect.bottom<height*-.2)return;
    const enter=clamp((height-rect.top)/(height*.9),0,1);
    const leave=clamp((height*.82-rect.bottom)/(height*.82),0,1);
    const edge=Math.max(1-enter,leave);
    const lift=Math.min(108,height*.14);
    meditaSurface.style.setProperty('--medita-slide-y',`${((1-enter)*lift-leave*lift).toFixed(1)}px`);
    meditaSurface.style.setProperty('--medita-card-scale',(1-edge*.045).toFixed(4));
    meditaSurface.style.setProperty('--medita-card-radius',`${(edge*28).toFixed(1)}px`);
  };
  const scheduleHomeScroll=()=>{if(!motionFrame)motionFrame=requestAnimationFrame(updateHomeScroll);};
  addEventListener('scroll',scheduleHomeScroll,{passive:true});
  addEventListener('resize',scheduleHomeScroll,{passive:true});
  updateHomeScroll();
}

// Move only the background; keep the text and layout stable during scroll.
document.querySelectorAll('.moksha-hero,.home-trajectory').forEach(parallaxHero=>{
 const preference=matchMedia('(prefers-reduced-motion: reduce)');
 let frame=0,current=0,target=0,lastTime=0;
 const animate=now=>{
  const elapsed=Math.min(64,lastTime?now-lastTime:16);lastTime=now;
  current+=(target-current)*(1-Math.exp(-elapsed/110));
  if(Math.abs(target-current)<.05)current=target;
  parallaxHero.style.setProperty('--hero-parallax-y',`${current.toFixed(2)}px`);
  if(current!==target)frame=requestAnimationFrame(animate);else{frame=0;lastTime=0;}
 };
 const update=()=>{
  if(preference.matches){cancelAnimationFrame(frame);frame=0;current=target=lastTime=0;parallaxHero.style.removeProperty('--hero-parallax-y');return;}
  const top=parallaxHero.getBoundingClientRect().top;
  target=Math.max(-70,Math.min(70,-top*.14));
  if(!frame)frame=requestAnimationFrame(animate);
 };
 addEventListener('scroll',update,{passive:true});
 addEventListener('resize',update,{passive:true});
 preference.addEventListener('change',update);
 update();
});
