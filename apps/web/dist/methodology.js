const page=document.querySelector('.methodology-page');
if(page&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&'IntersectionObserver' in window){
  page.classList.add('mp-motion');
  const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
    if(entry.isIntersecting){entry.target.classList.add('is-visible');observer.unobserve(entry.target);}
  }),{threshold:.06});
  page.querySelectorAll('[data-mp-reveal]').forEach(el=>observer.observe(el));
}
