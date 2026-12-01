const page=document.querySelector('.founder-page');
if(page){
  page.classList.add('founder-motion-ready');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const reveal=[...page.querySelectorAll('[data-reveal]')];
  const counters=[...page.querySelectorAll('[data-counter]')];
  const count=el=>{if(el.dataset.counted)return;el.dataset.counted='true';const target=Number(el.dataset.counter);if(reduced){el.textContent=target.toLocaleString('es-CO');return;}const start=performance.now(),duration=1300;const tick=now=>{const p=Math.min(1,(now-start)/duration);const eased=1-Math.pow(1-p,3);el.textContent=Math.round(target*eased).toLocaleString('es-CO');if(p<1)requestAnimationFrame(tick);};requestAnimationFrame(tick);};
  if(reduced){reveal.forEach(el=>el.classList.add('is-visible'));counters.forEach(count);}else{
    const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('is-visible');entry.target.querySelectorAll?.('[data-counter]').forEach(count);observer.unobserve(entry.target);}}),{threshold:.14,rootMargin:'0px 0px -7%'});
    reveal.forEach(el=>observer.observe(el));
  }
  if(!reduced){let ticking=false;const parallax=[...page.querySelectorAll('[data-parallax]')];const update=()=>{const mid=innerHeight/2;parallax.forEach(el=>{const r=el.getBoundingClientRect();if(r.bottom>0&&r.top<innerHeight){const amount=Math.max(-12,Math.min(12,(r.top+r.height/2-mid)*-.025));el.style.setProperty('--parallax-y',amount.toFixed(1)+'px');}});ticking=false;};addEventListener('scroll',()=>{if(!ticking){requestAnimationFrame(update);ticking=true;}},{passive:true});update();}
}
