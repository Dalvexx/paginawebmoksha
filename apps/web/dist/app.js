const menuTrigger=document.querySelector('.menu');
const siteMenu=document.querySelector('#site-menu');
const sharedHeader=document.querySelector('.site-header');
if(sharedHeader){
 let headerFrame=0;
 const updateHeader=()=>{
  headerFrame=0;
  const scrolled=sharedHeader.classList.contains('is-scrolled');
  sharedHeader.classList.toggle('is-scrolled',scrolled?window.scrollY>24:window.scrollY>96);
 };
 const scheduleHeader=()=>{if(!headerFrame)headerFrame=requestAnimationFrame(updateHeader);};
 addEventListener('scroll',scheduleHeader,{passive:true});
 addEventListener('resize',scheduleHeader,{passive:true});
 updateHeader();
}
// Navigate between sections without reloading the current page.
document.addEventListener('click',event=>{
 if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
 const link=event.target.closest('a[href]');
 if(!link||link.hasAttribute('download')||(link.target&&link.target!=='_self'))return;
 const url=new URL(link.href,location.href);
 if(url.origin!==location.origin||url.pathname!==location.pathname||!url.hash||(url.search&&url.search!==location.search))return;
 let target;try{target=document.getElementById(decodeURIComponent(url.hash.slice(1)));}catch{return;}
 if(!target)return;
 event.preventDefault();
 const navigate=()=>{
  const header=document.querySelector('.site-header, .j-header');
  const fixed=header&&['fixed','sticky'].includes(getComputedStyle(header).position);
  const offset=fixed?header.getBoundingClientRect().height+20:20;
  const top=Math.max(0,target.getBoundingClientRect().top+window.scrollY-offset);
  if(location.hash!==url.hash)history.pushState(null,'',location.pathname+location.search+url.hash);
  const temporaryFocus=!target.hasAttribute('tabindex');
  if(temporaryFocus)target.setAttribute('tabindex','-1');
  target.focus({preventScroll:true});
  if(temporaryFocus)target.addEventListener('blur',()=>target.removeAttribute('tabindex'),{once:true});
  window.scrollTo({top,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
 };
 if(siteMenu?.open){siteMenu.addEventListener('close',()=>requestAnimationFrame(navigate),{once:true});closeSiteMenu();}
 else navigate();
});
const menuMotion = matchMedia('(prefers-reduced-motion: no-preference)');
let drawerAnimation;
let drawerClosing = false;
function openSiteMenu() {
 if (!siteMenu || siteMenu.open) return;
 drawerClosing = false;
 siteMenu.classList.remove('is-closing');
 document.documentElement.classList.add('menu-is-open');
 document.body.classList.add('menu-is-open');
 siteMenu.showModal();
 menuTrigger.setAttribute('aria-expanded','true');
 if (!menuMotion.matches) return;
 drawerAnimation = siteMenu.animate([
  {opacity:0,transform:'translateX(-24px) scale(.985)'},
  {opacity:1,transform:'none'}
 ],{duration:450,easing:'cubic-bezier(.22,1,.36,1)'});
 const items = siteMenu.querySelectorAll('.drawer-top, #menu-title, .drawer-links > *, .drawer-bottom, .caption');
 items.forEach((item,i)=>item.animate([
  {opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}
 ],{duration:400,delay:45+Math.min(i,10)*30,fill:'backwards',easing:'cubic-bezier(.22,1,.36,1)'}));
}
function closeSiteMenu() {
 if (!siteMenu?.open || drawerClosing) return;
 drawerClosing = true;
 const current = getComputedStyle(siteMenu);
 const from = {opacity:current.opacity,transform:current.transform};
 drawerAnimation?.cancel();
 if (!menuMotion.matches) {siteMenu.close();return;}
 siteMenu.classList.add('is-closing');
 drawerAnimation = siteMenu.animate([from,{opacity:0,transform:'translateX(-16px) scale(.99)'}],
  {duration:260,easing:'cubic-bezier(.22,1,.36,1)'});
 drawerAnimation.onfinish=()=>siteMenu.close();
}
menuTrigger?.addEventListener('click',openSiteMenu);
siteMenu?.querySelector('.drawer-close')?.addEventListener('click',closeSiteMenu);
siteMenu?.addEventListener('cancel',event=>{event.preventDefault();closeSiteMenu();});
siteMenu?.addEventListener('click',event=>{
 if(event.target!==siteMenu)return;
 const r=siteMenu.getBoundingClientRect();
 if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)closeSiteMenu();
});
siteMenu?.addEventListener('close',()=>{
 drawerAnimation?.cancel();
 drawerClosing=false;
 siteMenu.classList.remove('is-closing');
 menuTrigger?.setAttribute('aria-expanded','false');
 document.body.classList.remove('menu-is-open');
 document.documentElement.classList.remove('menu-is-open');
 menuTrigger?.focus();
});
const homeMethod=document.querySelector('.home-method');
if(homeMethod){
 if(!('IntersectionObserver' in window)||matchMedia('(prefers-reduced-motion: reduce)').matches)homeMethod.classList.add('is-visible');
 else{const methodObserver=new IntersectionObserver(entries=>{if(entries[0].isIntersecting){homeMethod.classList.add('is-visible');methodObserver.disconnect();}},{threshold:.24});methodObserver.observe(homeMethod);}
}
import {events,articles,filterEvents,eventMessage} from './repository.js';
import {agendaEventList,calendarGrid,articleCard} from './pages.js';
import {agendaClassList} from './agenda-view.js';
import {config} from './config.js';
import {todayInBogota} from './weekly-booking.js';
import {weeklyClasses} from './data/weekly.js';
const agendaForm=document.querySelector('#agenda-filters');
if(agendaForm)import('./agenda-weekly-carousel.js').then(({setupWeeklyCarousel})=>setupWeeklyCarousel(document.querySelector('.agenda-feature-weekly')));
const [agendaYear,agendaMonth]=todayInBogota().split('-').map(Number);
let year=agendaYear,month=agendaMonth-1,view='list',agendaType='all';
function updateAgenda(){
 if(!agendaForm)return;
 const formValues=Object.fromEntries(new FormData(agendaForm));
 const selectedMonth=formValues.month;
 const filters={...formValues};delete filters.month;
 const rows=filterEvents(filters).filter(event=>!selectedMonth||event.startsAt?.slice(0,7)===selectedMonth);
 const showingClasses=agendaType!=='events';
 const showingEvents=agendaType!=='classes';
 const calendarVisible=view==='calendar'&&showingEvents;
 const eventGroup=`<section class="agenda-list-group agenda-list-events" aria-labelledby="agenda-events-title"><div class="agenda-list-heading"><div><p class="eyebrow">Experiencias puntuales</p><h2 id="agenda-events-title">Eventos especiales</h2></div></div><div class="agenda-event-rows">${agendaEventList(rows)}</div></section>`;
 const results=document.querySelector('#agenda-results');
 results.innerHTML=(showingEvents&&!calendarVisible?eventGroup:'')+(showingClasses?agendaClassList():'');
 results.hidden=calendarVisible&&!showingClasses;
 const publishedCount=rows.filter(event=>event.published&&!event.demo).length;
 const eventCount=[`${publishedCount} eventos publicados`,rows.some(event=>event.demo)?`${rows.filter(event=>event.demo).length} de demostración`:null].filter(Boolean).join(' · ');
 document.querySelector('#agenda-count').textContent=[showingEvents?eventCount:null,showingClasses?`${weeklyClasses.length} clases semanales`:null].filter(Boolean).join(' · ');
 document.querySelector('#calendar-title').textContent=new Intl.DateTimeFormat('es-CO',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(Date.UTC(year,month,1)));
 document.querySelector('#calendar-grid').innerHTML=calendarGrid(rows,year,month);
 document.querySelector('#undated-events').innerHTML=rows.some(event=>!event.startsAt)?'<h3 style="margin-top:25px">Sin fecha confirmada</h3>'+agendaEventList(rows.filter(event=>!event.startsAt)):'';
 document.querySelector('#calendar-view').hidden=!calendarVisible;
 document.querySelectorAll('[data-agenda-type]').forEach(button=>button.setAttribute('aria-selected',String(button.dataset.agendaType===agendaType)));
 document.querySelectorAll('[data-view]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.view===view)));
 document.querySelector('[data-view="calendar"]').hidden=agendaType==='classes';
 const params=new URLSearchParams();
 for(const [key,value] of Object.entries(formValues))if(value)params.set(key,value);
 if(agendaType!=='all')params.set('type',agendaType);
 if(view==='calendar'){
  params.set('view','calendar');
  params.set('calendarMonth',`${year}-${String(month+1).padStart(2,'0')}`);
 }
 history.replaceState(null,'',location.pathname+(params.size?'?'+params:'')+location.hash);
}
if(agendaForm){const params=new URLSearchParams(location.search);for(const el of agendaForm.elements){if(el.name&&params.has(el.name))el.value=params.get(el.name);}const m=params.get('calendarMonth')||params.get('month');if(m&&/^\d{4}-(0[1-9]|1[0-2])$/.test(m)){[year,month]=m.split('-').map(Number);month--;}
 if(params.get('view')==='calendar')view='calendar';
 agendaType=['all','classes','events'].includes(params.get('type'))?params.get('type'):'all';
 if(agendaType==='classes')view='list';
 agendaForm.addEventListener('submit',e=>e.preventDefault());agendaForm.addEventListener('input',()=>{const selected=agendaForm.elements.month.value||agendaForm.elements.date.value.slice(0,7);if(selected){[year,month]=selected.split('-').map(Number);month--;}updateAgenda();});agendaForm.addEventListener('reset',()=>setTimeout(updateAgenda,0));
 document.querySelectorAll('[data-agenda-type]').forEach(button=>button.addEventListener('click',()=>{agendaType=button.dataset.agendaType;if(agendaType==='classes')view='list';updateAgenda();}));
 document.querySelectorAll('[data-agenda-select]').forEach(link=>link.addEventListener('click',()=>{agendaType=link.dataset.agendaSelect;view='list';updateAgenda();}));
 document.querySelectorAll('[data-view]').forEach(button=>button.addEventListener('click',()=>{view=button.dataset.view;updateAgenda();}));
 const stepCalendar=direction=>{month+=direction;if(month<0){year--;month=11;}if(month>11){year++;month=0;}const key=`${year}-${String(month+1).padStart(2,'0')}`;agendaForm.elements.month.value=[...agendaForm.elements.month.options].some(option=>option.value===key)?key:'';updateAgenda();};
 document.querySelector('#month-prev').addEventListener('click',()=>stepCalendar(-1));document.querySelector('#month-next').addEventListener('click',()=>stepCalendar(1));updateAgenda();
}
document.addEventListener('click',e=>{const reset=e.target.closest('[data-reset-filters]');if(reset){if(agendaForm)agendaForm.reset();else location.href='/agenda';}const preview=e.target.closest('[data-preview-event]');if(preview){const event=events.find(x=>x.id===preview.dataset.previewEvent);if(!event)return;document.querySelector('#message-preview').textContent=eventMessage(event,preview.dataset.intent);document.querySelector('#message-dialog').showModal();}});
document.querySelectorAll('#message-dialog .close, #message-dialog .close-dialog').forEach(b=>b.addEventListener('click',()=>document.querySelector('#message-dialog').close()));
const bookingQuantityControl=document.querySelector('[data-booking-quantity-control]');
const eventMobileBooking=document.querySelector('#event-mobile-booking');
const desktopBookingPanel=document.querySelector('.event-booking-panel');
if(eventMobileBooking&&desktopBookingPanel){
 const mobilePanel=desktopBookingPanel.cloneNode(true);
 mobilePanel.classList.add('event-mobile-booking-card');
 mobilePanel.querySelector('#metodos-pago')?.removeAttribute('id');
 mobilePanel.insertAdjacentHTML('afterbegin','<button class="event-mobile-booking-close" type="button" aria-label="Cerrar resumen de reserva">×</button>');
 eventMobileBooking.querySelector('[data-mobile-booking-content]').append(mobilePanel);
}
let bookingQuantity=1;
const formatCOP=value=>new Intl.NumberFormat('es-CO',{style:'currency',currency:'COP',maximumFractionDigits:0}).format(value);
function updateBookingQuantity(next){
 if(!bookingQuantityControl)return;
 const max=Math.max(1,Number(bookingQuantityControl.dataset.maxQuantity)||1);
 bookingQuantity=Math.max(1,Math.min(max,next));
 const unitPrice=Number(bookingQuantityControl.dataset.unitPrice);
 const unitDeposit=bookingQuantityControl.dataset.unitDeposit===''?NaN:Number(bookingQuantityControl.dataset.unitDeposit);
 document.querySelectorAll('[data-booking-quantity]').forEach(output=>output.textContent=String(bookingQuantity));
 document.querySelectorAll('[data-quantity-change]').forEach(button=>{const change=Number(button.dataset.quantityChange);button.disabled=(change<0&&bookingQuantity===1)||(change>0&&bookingQuantity===max);});
 const mobileAmount=document.querySelector('[data-mobile-reserve-amount]');
 document.querySelectorAll('[data-booking-total]').forEach(total=>total.textContent=Number.isFinite(unitPrice)&&unitPrice>0?formatCOP(unitPrice*bookingQuantity):unitPrice===0?'Entrada libre':'Por confirmar');
 document.querySelectorAll('[data-booking-deposit]').forEach(deposit=>deposit.textContent=Number.isFinite(unitDeposit)&&unitDeposit>0?formatCOP(unitDeposit*bookingQuantity):unitDeposit===0?'Sin anticipo':'Por confirmar');
 if(mobileAmount)mobileAmount.textContent=Number.isFinite(unitDeposit)&&unitDeposit>0?`${formatCOP(unitDeposit*bookingQuantity)} para ${bookingQuantity} ${bookingQuantity===1?'cupo':'cupos'}`:'Consulta la reserva';
}
if(bookingQuantityControl)updateBookingQuantity(1);
document.addEventListener('click',e=>{
 const quantityButton=e.target.closest('[data-quantity-change]');
 if(quantityButton){updateBookingQuantity(bookingQuantity+Number(quantityButton.dataset.quantityChange));return;}
 if(e.target.closest('.event-mobile-booking-close')){eventMobileBooking?.close();return;}
 const reserve=e.target.closest('[data-reserve-event]');
 if(!reserve)return;
 e.preventDefault();
 if(eventMobileBooking&&matchMedia('(max-width:800px)').matches&&!reserve.closest('#event-mobile-booking')){eventMobileBooking.showModal();return;}
 const event=events.find(item=>item.id===reserve.dataset.reserveEvent);
 if(!event)return;
 const message=eventMessage(event,'reserve',bookingQuantity);
 location.href=`https://wa.me/${config.whatsapp}?text=${encodeURIComponent(message)}`;
});
eventMobileBooking?.addEventListener('click',e=>{if(e.target===eventMobileBooking)eventMobileBooking.close();});
const eventGalleryTriggers=[...document.querySelectorAll('.event-gallery-trigger')];
const eventLightbox=document.querySelector('#event-lightbox');
const eventLightboxImage=eventLightbox?.querySelector('.event-lightbox-stage img');
const eventLightboxCount=eventLightbox?.querySelector('.event-lightbox-count');
let eventGalleryIndex=0;
function showEventPhoto(index,direction){
 if(!eventLightbox||!eventLightboxImage||!eventGalleryTriggers.length)return;
 eventGalleryIndex=(index+eventGalleryTriggers.length)%eventGalleryTriggers.length;
 const source=eventGalleryTriggers[eventGalleryIndex].querySelector('img');
 eventLightboxImage.classList.remove('slide-next','slide-prev');
 eventLightboxImage.src=source.currentSrc||source.src;
 eventLightboxImage.alt=source.alt;
 if(direction){void eventLightboxImage.offsetWidth;eventLightboxImage.classList.add(direction>0?'slide-next':'slide-prev');}
 eventLightboxCount.textContent=`${eventGalleryIndex+1} / ${eventGalleryTriggers.length}`;
}
eventGalleryTriggers.forEach((trigger,index)=>trigger.addEventListener('click',()=>{showEventPhoto(index,0);eventLightbox.showModal();}));
eventLightbox?.querySelector('.event-lightbox-close')?.addEventListener('click',()=>eventLightbox.close());
eventLightbox?.querySelector('.event-lightbox-prev')?.addEventListener('click',()=>showEventPhoto(eventGalleryIndex-1,-1));
eventLightbox?.querySelector('.event-lightbox-next')?.addEventListener('click',()=>showEventPhoto(eventGalleryIndex+1,1));
eventLightbox?.addEventListener('click',e=>{if(e.target===eventLightbox)eventLightbox.close();});
document.addEventListener('keydown',e=>{if(!eventLightbox?.open)return;if(e.key==='ArrowLeft')showEventPhoto(eventGalleryIndex-1,-1);if(e.key==='ArrowRight')showEventPhoto(eventGalleryIndex+1,1);});
const followForm=document.querySelector('#follow-form');
followForm?.addEventListener('submit',async e=>{
 e.preventDefault();if(!followForm.reportValidity())return;
 const button=followForm.querySelector('button'),status=document.querySelector('#follow-status'),data=new FormData(followForm);
 button.disabled=true;status.classList.remove('is-error');status.textContent='Registrando tu correo…';
 try{
  const response=await fetch('/api/newsletter',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:data.get('email'),consent:data.get('consent')==='on',website:data.get('website')})});
  const result=await response.json();
  if(!response.ok)throw new Error(result.message||'No pudimos completar el registro.');
  status.textContent=result.status==='existing'?'Este correo ya estaba registrado. Seguirás recibiendo nuestras novedades.':'Listo. Tu correo quedó registrado para recibir novedades de Moksha.';
  followForm.reset();
 }catch(error){status.classList.add('is-error');status.textContent=error.message||'No pudimos completar el registro. Inténtalo de nuevo.';}
 finally{button.disabled=false;}
});
const blogForm=document.querySelector('#blog-filters');
const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('es');
function updateBlog(){const data=Object.fromEntries(new FormData(blogForm));const query=normalize(data.search||'');const filtered=articles.filter(a=>(!data.category||a.category===data.category)&&normalize(a.title+' '+a.summary+' '+a.sections.flat().join(' ')).includes(query));document.querySelector('#blog-count').textContent=`${filtered.length} borrador${filtered.length===1?'':'es'}`;document.querySelector('#blog-results').innerHTML=filtered.length?filtered.map(articleCard).join(''):'<div class="empty" style="grid-column:1/-1"><h3>No encontramos artículos.</h3><p>Prueba con otra palabra o categoría.</p><button class="btn" id="reset-blog">Restablecer búsqueda</button></div>';document.querySelector('#reset-blog')?.addEventListener('click',()=>{blogForm.reset();updateBlog();});}
blogForm?.addEventListener('input',updateBlog);blogForm?.addEventListener('submit',e=>e.preventDefault());

import './account.js';
