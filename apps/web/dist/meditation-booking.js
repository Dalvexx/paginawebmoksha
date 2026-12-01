import {weeklyClasses} from './data/weekly.js';
import {upcomingClassDates,upcomingSessions,prettyClassDate,reservationMessage,personalizedMessage,whatsappHref,classPrice,classTotal,formatCOP} from './weekly-booking.js';
import {practiceIcon,benefitIcon} from './meditation-booking-icons.js';

const root=document.querySelector('[data-meditation-booking]');
if(root){
  const page=root.closest('.meditation-page');
  new IntersectionObserver(([entry])=>page.classList.toggle('meditation-booking-in-view',entry.isIntersecting),{threshold:0}).observe(root);
  const $=selector=>root.querySelector(selector);
  const $$=selector=>[...root.querySelectorAll(selector)];
  const month=new Intl.DateTimeFormat('es-CO',{month:'short',timeZone:'UTC'});
  const longMonth=new Intl.DateTimeFormat('es-CO',{month:'long',year:'numeric',timeZone:'UTC'});
  const shortDate=new Intl.DateTimeFormat('es-CO',{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'});
  const sessions=upcomingSessions(weeklyClasses);
  const options=$('.meditation-booking-options');
  sessions.forEach(({item,next})=>{
    const button=options.querySelector('[data-mb-class="'+item.id+'"]');
    button.querySelector('[data-mb-next-session]').textContent='Próxima: '+shortDate.format(new Date(next.iso+'T12:00:00Z'));
    options.append(button);
  });
  // Mover nodos conserva el anclaje de desplazamiento del navegador; reinicia el carrusel.
  options.scrollLeft=0;
  const carouselControls=$$('[data-mb-carousel]');
  function updateCarouselControls(){
    const max=options.scrollWidth-options.clientWidth;
    carouselControls.forEach(button=>{button.disabled=max<2||(button.dataset.mbCarousel==='prev'?options.scrollLeft<=3:options.scrollLeft>=max-3);});
  }
  options.addEventListener('scroll',updateCarouselControls,{passive:true});
  window.addEventListener('resize',updateCarouselControls);
  new ResizeObserver(updateCarouselControls).observe(options);
  let selected=sessions[0].item;
  let slot=0;
  let date=null;
  let quantity=1;
  let datePage=0;
  let filter='all';

  function duration(label){
    const match=label.match(/(\d{1,2}):(\d{2})\s*[–-]\s*(\d{1,2}):(\d{2})\s*([ap])\.\s*m\./i);
    if(!match)return label;
    const period=match[5].toLowerCase();
    const toMinutes=(hour,minute)=>((Number(hour)%12)+(period==='p'?12:0))*60+Number(minute);
    const minutes=toMinutes(match[3],match[4])-toMinutes(match[1],match[2]);
    if(minutes<=0)return label;
    const hours=Math.floor(minutes/60),remaining=minutes%60;
    return [hours?hours+' '+(hours===1?'hora':'horas'):null,remaining?remaining+' minutos':null].filter(Boolean).join(' y ');
  }

  function drawDates(){
    const all=upcomingClassDates(selected,slot);
    const dates=all.slice(datePage*4,datePage*4+4);
    $('[data-mb-dates]').innerHTML=dates.map(iso=>'<button type="button" data-mb-date="'+iso+'" aria-pressed="'+(iso===date)+'" aria-label="'+prettyClassDate(iso)+'"><strong>'+Number(iso.slice(8))+'</strong><span>'+month.format(new Date(iso+'T12:00:00Z'))+'</span></button>').join('');
    const first=dates[0],last=dates.at(-1);
    $('[data-mb-date-range]').textContent=first&&last?(first.slice(0,7)===last.slice(0,7)?longMonth.format(new Date(first+'T12:00:00Z')):month.format(new Date(first+'T12:00:00Z'))+' – '+month.format(new Date(last+'T12:00:00Z'))+' '+last.slice(0,4)):'';
    $('[data-mb-prev]').disabled=datePage===0;
    $('[data-mb-next]').disabled=all.length<=(datePage+1)*4;
  }

  function draw(){
    $$('[data-mb-filter]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.mbFilter===filter)));
    $$('[data-mb-class]').forEach(button=>{
      const item=weeklyClasses.find(entry=>entry.id===button.dataset.mbClass);
      button.hidden=filter!=='all'&&item.category!==filter;
    });
    $('[data-mb-title]').textContent=selected.title;
    $('[data-mb-day]').textContent=selected.day;
    const selectedImage=$('[data-mb-image]');
    if(selectedImage.dataset.src)selectedImage.dataset.src=selected.image;
    else selectedImage.src=selected.image;
    $('[data-mb-image]').alt=selected.title+' en Moksha';
    $('[data-mb-selected-benefit]').textContent=selected.benefit;
    $('[data-mb-description]').textContent=selected.description;
    $('[data-mb-practice-icon]').innerHTML=practiceIcon(selected.id);
    $('[data-mb-highlights]').replaceChildren(...selected.highlights.map((label,index)=>{const card=document.createElement('span');card.className='meditation-booking-highlights__card';card.innerHTML=benefitIcon(selected.id,index);const copy=document.createElement('span');copy.textContent=label;card.append(copy);return card;}));
    $('[data-mb-hours]').innerHTML=selected.hours.map((hour,index)=>'<button type="button" data-mb-slot="'+index+'" aria-pressed="'+(index===slot)+'"><svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg><span>'+hour+'<small>'+formatCOP(classPrice(selected,index))+(selected.promotions?.[index]==='2x1'?' · 2×1':'')+'</small></span></button>').join('');
    $('[data-mb-duration]').textContent=duration(selected.hours[slot]);
    const offer=selected.promotions?.[slot]==='2x1';
    $('[data-mb-value]').textContent=formatCOP(classPrice(selected,slot))+(offer?' · 2×1':' por persona');
    $('[data-mb-total]').textContent=formatCOP(classTotal(selected,slot,quantity));
    $('[data-mb-offer-note]').textContent=offer?(quantity===1?'Si vienes solo, el valor sigue siendo $30.000.':'2×1 aplicado: una tarifa por cada pareja o persona sin pareja.'):quantity+' '+(quantity===1?'asistente':'asistentes');
    drawDates();
    $('[data-mb-summary]').textContent=date?prettyClassDate(date)+' · '+selected.hours[slot]:'Selecciona una de las fechas anteriores.';
    $('[data-mb-quantity]').textContent=quantity;
    $('[data-mb-decrease]').disabled=quantity===1;
    $('[data-mb-increase]').disabled=quantity===99;
    const reserve=$('[data-mb-reserve]');
    if(date){reserve.href=whatsappHref(reservationMessage(selected,slot,date,quantity));reserve.setAttribute('aria-disabled','false');}
    else{reserve.removeAttribute('href');reserve.setAttribute('aria-disabled','true');}
    $('[data-mb-personalized]').href=whatsappHref(personalizedMessage(selected,quantity));
  }

  function goTo(step){
    const fromPlans=root.dataset.mbStep==='plans';
    root.dataset.mbStep=step;
    if(step==='choose')requestAnimationFrame(()=>{if(!fromPlans)options.scrollLeft=0;updateCarouselControls();});
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const focusTarget=step==='plans'?$('[data-mb-plans-back]'):step==='details'?$('[data-mb-back]'):fromPlans?$('[data-mb-plans]'):$('#meditation-booking-title');
    focusTarget.focus({preventScroll:true});
    root.scrollIntoView({behavior:reduced?'auto':'smooth',block:'start'});
  }

  page.addEventListener('click',event=>{
    if(!event.target.closest('[data-mb-plans]'))return;
    event.preventDefault();
    goTo('plans');
  });

  root.addEventListener('click',event=>{
    if(event.target.closest('[data-mb-plans-back]')){goTo('choose');return;}
    const filterButton=event.target.closest('[data-mb-filter]');
    if(filterButton){filter=filterButton.dataset.mbFilter;draw();options.scrollTo({left:0,behavior:'instant'});requestAnimationFrame(updateCarouselControls);return;}
    const carouselButton=event.target.closest('[data-mb-carousel]');
    if(carouselButton){
      const card=options.querySelector('.meditation-booking-option:not([hidden])');
      if(card)options.scrollBy({left:(carouselButton.dataset.mbCarousel==='next'?1:-1)*(card.getBoundingClientRect().width+14),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
      return;
    }
    const classButton=event.target.closest('[data-mb-class]');
    if(classButton){selected=weeklyClasses.find(item=>item.id===classButton.dataset.mbClass);slot=0;date=null;datePage=0;draw();goTo('details');return;}
    if(event.target.closest('[data-mb-back]')){date=null;datePage=0;draw();goTo('choose');return;}
    const slotButton=event.target.closest('[data-mb-slot]');
    if(slotButton){slot=Number(slotButton.dataset.mbSlot);date=null;datePage=0;draw();return;}
    const dateButton=event.target.closest('[data-mb-date]');
    if(dateButton){date=dateButton.dataset.mbDate;draw();return;}
    if(event.target.closest('[data-mb-prev]')){datePage=Math.max(0,datePage-1);draw();return;}
    if(event.target.closest('[data-mb-next]')){datePage+=1;draw();return;}
    if(event.target.closest('[data-mb-decrease]')){quantity=Math.max(1,quantity-1);draw();return;}
    if(event.target.closest('[data-mb-increase]')){quantity=Math.min(99,quantity+1);draw();}
  });
  $('[data-mb-reserve]').addEventListener('click',event=>{if(!date)event.preventDefault();});
  draw();
  requestAnimationFrame(()=>{options.scrollLeft=0;updateCarouselControls();});
}
