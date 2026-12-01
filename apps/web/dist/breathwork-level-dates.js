import {upcomingEvents} from './breathwork-events.js';
import {dateLabel,modalityName} from './repository.js';
import {formatCOP} from './weekly-booking.js';

export function mountBreathworkLevelDates(page){
  const dialog=page.querySelector('[data-bw-level-dates]');
  if(!dialog)return;
  const list=dialog.querySelector('[data-bw-level-list]');
  const status=dialog.querySelector('[data-bw-level-status]');
  const template=dialog.querySelector('[data-bw-level-date-template]');
  const consult=dialog.querySelector('[data-bw-level-consult]');
  const hours=new Intl.DateTimeFormat('es-CO',{timeZone:'America/Bogota',hour:'numeric',minute:'2-digit',hour12:true});
  let level,trigger,request=0;

  function dateCard(event){
    const fragment=template.content.cloneNode(true);
    const set=(selector,value)=>{fragment.querySelector(selector).textContent=value;};
    const start=new Date(event.starts_at),end=event.ends_at?new Date(event.ends_at):null;
    const minutes=end?Math.round((end-start)/60000):0;
    const duration=minutes>0?[Math.floor(minutes/60)?Math.floor(minutes/60)+' horas':'',minutes%60?minutes%60+' minutos':''].filter(Boolean).join(' y '):'';
    fragment.querySelector('time').dateTime=event.starts_at;
    set('[data-day]',dateLabel(event.starts_at,{day:'2-digit'}));
    set('[data-month]',dateLabel(event.starts_at,{month:'short'}));
    set('h3',event.title);
    set('[data-date-label]',dateLabel(event.starts_at,{weekday:'long',day:'numeric',month:'long',year:'numeric'}));
    set('[data-time]',(end?hours.formatRange(start,end):hours.format(start))+(duration?' · '+duration:''));
    set('[data-location]',[modalityName(event.modality),event.location].filter(Boolean).join(' · '));
    set('[data-price]',Number.isFinite(event.price_cop)?formatCOP(event.price_cop):'Valor por confirmar');
    const link=fragment.querySelector('[data-reserve]');
    link.href='/eventos/'+encodeURIComponent(event.slug);
    link.setAttribute('aria-label','Ver detalles y reservar '+event.title+' · '+dateLabel(event.starts_at));
    if(event.status==='agotado')link.firstChild.textContent='Ver detalles ';
    set('[data-status]',event.status==='agotado'?'Cupos agotados':'Disponibilidad por confirmar');
    return fragment;
  }

  async function refresh(){
    const ticket=++request,selected=level;
    try{
      const events=await upcomingEvents(selected);
      if(!dialog.open||request!==ticket||selected!==level)return;
      list.replaceChildren(...events.map(dateCard));
      status.textContent=events.length?'':'Por ahora no hay próximas fechas publicadas para este nivel. Escríbenos para conocer las próximas experiencias.';
    }catch{
      if(dialog.open&&request===ticket)status.textContent='No pudimos cargar las fechas. Puedes cerrar y volver a intentarlo o consultar con nuestro equipo.';
    }
  }

  page.addEventListener('click',event=>{
    const button=event.target.closest('[data-bw-level]');
    if(!button)return;
    const selected=Number(button.dataset.bwLevel);
    if(![2,3].includes(selected))return;
    event.preventDefault();
    level=selected;trigger=button;
    dialog.dataset.level=String(level);
    dialog.querySelector('[data-bw-level-label]').textContent='Nivel '+level;
    dialog.querySelector('h2').textContent=level===2?'Profundiza en Personal Breathwork.':'Tu taller de liberación somática.';
    dialog.querySelector('[data-bw-level-description]').textContent='Próximas fechas de nivel '+level+'. Elige la que mejor se adapte a ti.';
    const url=new URL(consult.href);
    url.searchParams.set('text','Hola, equipo Moksha. Quiero conocer las próximas fechas de Personal Breathwork · Nivel '+level+' y resolver una pregunta antes de reservar.');
    consult.href=url.toString();
    list.replaceChildren();status.textContent='Consultando fechas del calendario…';
    dialog.showModal();dialog.scrollTop=0;
    document.documentElement.classList.add('bw-level-dates-open');
    refresh();
  });
  dialog.querySelector('[data-bw-level-close]').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',event=>{
    if(event.target!==dialog)return;
    const rect=dialog.getBoundingClientRect();
    if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)dialog.close();
  });
  dialog.addEventListener('close',()=>{
    request++;
    document.documentElement.classList.remove('bw-level-dates-open');
    trigger?.focus({preventScroll:true});
  });
  dialog.addEventListener('keydown',event=>{
    if(event.key!=='Tab')return;
    const controls=[...dialog.querySelectorAll('button,a[href]')];
    const first=controls[0],last=controls.at(-1);
    if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
    else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
  });
  window.setInterval(()=>{if(dialog.open&&!document.hidden)refresh();},30000);
  document.addEventListener('visibilitychange',()=>{if(dialog.open&&!document.hidden)refresh();});
}
