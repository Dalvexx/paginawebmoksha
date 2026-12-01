import {mountBreathworkEvents} from './breathwork-events.js';
import {mountBreathworkStories} from './breathwork-stories.js';
import {mountBreathworkLevelDates} from './breathwork-level-dates.js';

const page=document.querySelector('.bw-page');
if(page){
  const deferredImages=page.querySelectorAll('.meditation-plan img[data-src],.meditation-booking-option img[data-src],.meditation-booking-selected img[data-src]');
  const imageObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{
    if(!entry.isIntersecting)return;
    const img=entry.target;
    img.src=img.dataset.src;
    delete img.dataset.src;
    imageObserver.unobserve(img);
  }),{rootMargin:'350px'});
  deferredImages.forEach(img=>imageObserver.observe(img));
  const heavyBackgrounds=page.querySelectorAll('#niveles-breathwork,.bw-five,.meditation-benefits,.meditation-method');
  const backgroundObserver=new IntersectionObserver(entries=>entries.forEach(entry=>{
    if(!entry.isIntersecting)return;
    entry.target.classList.add('is-near');
    backgroundObserver.unobserve(entry.target);
  }),{rootMargin:'450px 0px'});
  heavyBackgrounds.forEach(section=>backgroundObserver.observe(section));
  mountBreathworkLevelDates(page);
  const events=page.querySelector('[data-bw-events]');
  if(events)mountBreathworkEvents(events);
  const stories=page.querySelector('[data-bw-stories]');
  if(stories)mountBreathworkStories(stories);
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
    page.classList.add('bw-motion-ready');
    const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
      if(entry.isIntersecting){entry.target.classList.add('is-visible');observer.unobserve(entry.target)}
    }),{threshold:.08,rootMargin:'0px 0px -8%'});
    page.querySelectorAll('.bw-reveal').forEach(el=>observer.observe(el));
  }

  const booking=page.querySelector('[data-booking]');
  booking?.querySelectorAll('[data-date]').forEach(button=>button.addEventListener('click',()=>{
    booking.querySelectorAll('[data-date]').forEach(item=>{item.classList.remove('is-selected');item.setAttribute('aria-selected','false')});
    button.classList.add('is-selected');button.setAttribute('aria-selected','true');
    const date=button.dataset.date;
    booking.querySelector('[data-selected-date]').textContent=date;
    const link=booking.querySelector('[data-booking-link]');
    const url=new URL(link.href);
    url.searchParams.set('text',`Hola, equipo Moksha 🌿. Quisiera consultar disponibilidad para la sesión de Breathwork del ${date} en Villavicencio. ¿Podrían orientarme sobre la valoración y la reserva?`);
    link.href=url.toString();
  }));

  const modal=page.querySelector('[data-video-modal]');
  page.querySelector('[data-video-open]')?.addEventListener('click',()=>modal?.showModal());
  page.querySelector('[data-video-close]')?.addEventListener('click',()=>modal?.close());
  modal?.addEventListener('click',event=>{if(event.target===modal)modal.close()});
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&modal?.open)modal.close()});

  const personalModal=page.querySelector('[data-personal-modal]');
  const personalTrigger=page.querySelector('[data-personal-open]');
  personalTrigger?.addEventListener('click',()=>{
    personalModal.showModal();
    document.documentElement.classList.add('bw-personal-modal-open');
    personalModal.scrollTop=0;
    personalModal.querySelector('img').loading='eager';
  });
  personalModal?.querySelector('[data-personal-close]').addEventListener('click',()=>personalModal.close());
  personalModal?.addEventListener('click',event=>{
    if(event.target!==personalModal)return;
    const rect=personalModal.getBoundingClientRect();
    if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)personalModal.close();
  });
  personalModal?.addEventListener('close',()=>{
    document.documentElement.classList.remove('bw-personal-modal-open');
    personalTrigger?.focus({preventScroll:true});
  });
  personalModal?.addEventListener('keydown',event=>{
    if(event.key!=='Tab')return;
    const controls=[...personalModal.querySelectorAll('button:not(:disabled),a[href]')];
    const first=controls[0],last=controls.at(-1);
    if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
    else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
  });

  const sticky=page.querySelector('.bw-mobile-sticky');
  const hero=page.querySelector('.bw-hero');
  if(sticky&&hero){
    const eventSection=events?.closest('.bw-booking');
    let heroVisible=true;
    let eventsVisible=false;
    let storiesVisible=false;
    let faqVisible=false;
    const updateSticky=()=>{
      const active=!heroVisible&&!eventsVisible&&!storiesVisible&&!faqVisible;
      sticky.classList.toggle('is-active',active);
      sticky.inert=!active;
    };
    updateSticky();
    new IntersectionObserver(([entry])=>{
      heroVisible=entry.isIntersecting;
      updateSticky();
    },{threshold:.08}).observe(hero);
    if(eventSection){
      new IntersectionObserver(([entry])=>{
        eventsVisible=entry.isIntersecting;
        updateSticky();
      }).observe(eventSection);
    }
    if(stories){
      new IntersectionObserver(([entry])=>{
        storiesVisible=entry.isIntersecting;
        updateSticky();
      }).observe(stories);
    }
    const faq=page.querySelector('#preguntas-breathwork');
    if(faq){
      new IntersectionObserver(([entry])=>{
        faqVisible=entry.isIntersecting;
        updateSticky();
      }).observe(faq);
    }
  }
}
