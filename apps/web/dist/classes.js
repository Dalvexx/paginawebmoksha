import {weeklyClasses} from './data/weekly.js';
import {classDateForWeek,nextClassDate,upcomingClassDates,isValidClassDate,prettyClassDate,reservationMessage,personalizedMessage,whatsappHref,classPrice,formatCOP} from './weekly-booking.js';

const root=document.querySelector('.weekly-booking-page');
if(root&&weeklyClasses.length){
  const $=selector=>root.querySelector(selector);
  const $$=selector=>[...root.querySelectorAll(selector)];
  const query=new URLSearchParams(location.search);
  const picker=$('[data-weekly-picker]');
  const pageSize=4;
  const monthYear=new Intl.DateTimeFormat('es-CO',{timeZone:'UTC',month:'long',year:'numeric'});
  const shortMonth=new Intl.DateTimeFormat('es-CO',{timeZone:'UTC',month:'short'});
  const isoDate=iso=>new Date(`${iso}T12:00:00Z`);
  let selected=weeklyClasses.find(item=>item.id===query.get('clase'))||weeklyClasses[0];
  let slot=Number(query.get('turno'));
  if(!Number.isInteger(slot)||slot<0||slot>=selected.hours.length)slot=0;
  let date=nextClassDate(selected,slot);
  let datePage=0;
  let quantity=1;
  let paymentMethod='';
  let filter='all';

  function drawDates(){
    const dates=upcomingClassDates(selected,slot);
    const lastPage=Math.max(0,Math.ceil(dates.length/pageSize)-1);
    datePage=Math.min(datePage,lastPage);
    const visible=dates.slice(datePage*pageSize,(datePage+1)*pageSize);
    const thisWeek=classDateForWeek(selected,slot,0);
    const nextWeek=classDateForWeek(selected,slot,1);
    $('[data-weekly-dates]').innerHTML=visible.map(iso=>{
      const badge=iso===thisWeek?'Esta semana':iso===nextWeek?'Próxima semana':'';
      return `<button type="button" class="weekly-date-option" data-weekly-choice="${iso}" aria-pressed="${iso===date}" aria-label="${prettyClassDate(iso)}"><span>${badge}</span><strong>${iso.slice(8)}</strong><span>${shortMonth.format(isoDate(iso))}</span></button>`;
    }).join('');
    const first=visible[0],last=visible.at(-1);
    $('[data-date-range]').textContent=first&&last?(monthYear.format(isoDate(first))===monthYear.format(isoDate(last))?monthYear.format(isoDate(first)):`${shortMonth.format(isoDate(first))} – ${shortMonth.format(isoDate(last))} ${last.slice(0,4)}`):'';
    $('[data-date-page="-1"]').disabled=datePage===0;
    $('[data-date-page="1"]').disabled=datePage===lastPage;
  }

  function draw(){
    let request=root.querySelector('[data-weekly-request]');
    if(!request){request=document.createElement('a');request.className='btn yellow';request.dataset.weeklyRequest='';request.textContent='Solicitar cupo en Moksha ↗';$('[data-weekly-reserve]').before(request);}
    const occurrence=selected.sessions?.[slot]?.find(e=>e.start_time.slice(0,10)===date);
    if(occurrence)selected.prices[slot]=occurrence.price;
    request.hidden=!occurrence;if(occurrence)request.href='/eventos/'+occurrence.id;

    $$('.weekly-option').forEach(button=>{
      const item=weeklyClasses.find(entry=>entry.id===button.dataset.weeklyId);
      button.hidden=filter!=='all'&&item.category!==filter;
      button.setAttribute('aria-pressed',String(item===selected));
    });
    $$('[data-weekly-filter]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.weeklyFilter===filter)));
    $('[data-selected-image]').src=selected.image;
    $('[data-selected-title]').textContent=selected.title;
    $('[data-selected-day]').textContent=selected.day;
    $('[data-selected-benefit]').textContent=selected.benefit;
    $('[data-selected-description]').textContent=selected.description;
    $('[data-weekly-slots]').innerHTML=selected.hours.map((hour,index)=>`<button type="button" data-weekly-slot="${index}" aria-pressed="${index===slot}">${hour} · ${formatCOP(classPrice(selected,index))}${selected.promotions?.[index]==='2x1'?' · 2×1':''}</button>`).join('');
    drawDates();
    $('[data-weekly-date-label]').textContent=date&&isValidClassDate(selected,slot,date)?`Sesión elegida: ${prettyClassDate(date)} · ${selected.hours[slot]}`:'Selecciona una fecha para continuar.';
    $('[data-weekly-quantity-value]').textContent=quantity;
    $('[data-weekly-quantity="-1"]').disabled=quantity===1;
    $('[data-weekly-quantity="1"]').disabled=quantity===99;
    $$('[data-weekly-payment]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.weeklyPayment===paymentMethod)));
    const reserve=$('[data-weekly-reserve]');
    if(date&&isValidClassDate(selected,slot,date)){reserve.href=whatsappHref(reservationMessage(selected,slot,date,quantity,paymentMethod));reserve.removeAttribute('aria-disabled');}
    else{reserve.removeAttribute('href');reserve.setAttribute('aria-disabled','true');}
    $('[data-weekly-personalized]').href=whatsappHref(personalizedMessage(selected,quantity));
  }

  function updateQuery(){
    const url=new URL(location.href);
    url.searchParams.set('clase',selected.id);
    url.searchParams.set('turno',String(slot));
    history.replaceState(null,'',url);
  }

  root.addEventListener('click',event=>{
    if(event.target===picker){picker.close();return;}
    if(event.target.closest('[data-weekly-open-picker]')){picker.showModal();return;}
    if(event.target.closest('[data-weekly-close-picker]')){picker.close();return;}
    const option=event.target.closest('[data-weekly-id]');
    if(option){
      selected=weeklyClasses.find(item=>item.id===option.dataset.weeklyId);
      slot=0;
      date=nextClassDate(selected,slot);
      datePage=0;
      updateQuery();draw();
      if(picker.open)picker.close();
      return;
    }
    const filterButton=event.target.closest('[data-weekly-filter]');
    if(filterButton){
      filter=filterButton.dataset.weeklyFilter;
      if(filter!=='all'&&!weeklyClasses.some(item=>item.category===filter)){filter='all';draw();return;}
      if(filter!=='all'&&selected.category!==filter){selected=weeklyClasses.find(item=>item.category===filter);slot=0;date=nextClassDate(selected,slot);datePage=0;updateQuery();}
      draw();return;
    }
    const slotButton=event.target.closest('[data-weekly-slot]');
    if(slotButton){slot=Number(slotButton.dataset.weeklySlot);date=nextClassDate(selected,slot);datePage=0;updateQuery();draw();return;}
    const dateButton=event.target.closest('[data-weekly-choice]');
    if(dateButton){date=dateButton.dataset.weeklyChoice;draw();return;}
    const pageButton=event.target.closest('[data-date-page]');
    if(pageButton){datePage=Math.max(0,datePage+Number(pageButton.dataset.datePage));draw();return;}
    const quantityButton=event.target.closest('[data-weekly-quantity]');
    if(quantityButton){quantity=Math.max(1,Math.min(99,quantity+Number(quantityButton.dataset.weeklyQuantity)));draw();return;}
    const paymentButton=event.target.closest('[data-weekly-payment]');
    if(paymentButton){paymentMethod=paymentMethod===paymentButton.dataset.weeklyPayment?'':paymentButton.dataset.weeklyPayment;draw();}
  });
  $('[data-weekly-reserve]').addEventListener('click',event=>{
    if(!date||!isValidClassDate(selected,slot,date))event.preventDefault();
  });
  draw();
}
