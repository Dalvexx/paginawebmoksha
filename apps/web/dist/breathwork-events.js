import {dateLabel,modalityName} from './repository.js';
import {formatCOP,todayInBogota} from './weekly-booking.js';

const maximumEvents=6;
const refreshInterval=30_000;
const cardMedia={
  'breathwork-nivel-1':{label:'Nivel 1',title:'Sesión semanal',image:'/assets/breathwork/banner-respiracion-iridiscente.lossless.webp',level:1},
  'breathwork-nivel-2':{label:'Nivel 2',title:'Experiencia de profundización',image:'/assets/breathwork/nivel-2-experiencia.webp',level:2,prismatic:true},
  'breathwork-nivel-3':{label:'Nivel 3',title:'Taller de liberación somática',image:'/assets/breathwork/nivel-3-experiencia.webp',level:3,prismatic:true,premium:true}
};
const hours=new Intl.DateTimeFormat('es-CO',{hour:'numeric',minute:'2-digit',hour12:true,timeZone:'America/Bogota'});

export function eventBreathworkLevel(event){
  return cardMedia[event.slug]?.level||Number((event.title+' '+event.slug).match(/\bnivel[\s-]*([123])\b/i)?.[1])||null;
}

export async function upcomingEvents(level=null){
  const now=new Date();
  const query=new URLSearchParams({
    organization:'moksha',
    technique:'breathwork',
    from:todayInBogota(now),
    sort:'starts_at',
    page_size:'20'
  });
  const upcoming=[];
  let page=1;
  let totalPages;
  do {
    query.set('page',String(page));
    const response=await fetch('/api/v1/events?'+query,{cache:'no-store'});
    if(!response.ok)throw new Error('No se pudo consultar la agenda.');
    const {data,meta}=await response.json();
    for(const event of data){
      if(event.demo||!event.slug||!(new Date(event.starts_at)>now))continue;
      if(event.technique_id!=='breathwork'&&event.experience_id!=='exp-breathwork')continue;
      if(event.status!=='programado'&&event.status!=='agotado')continue;
      if(level&&eventBreathworkLevel(event)!==level)continue;
      upcoming.push(event);
    }
    totalPages=meta.total_pages;
    page+=1;
  }while(upcoming.length<maximumEvents&&page<=totalPages);

  return upcoming.sort((a,b)=>new Date(a.starts_at)-new Date(b.starts_at)).slice(0,maximumEvents);
}

function eventCard(template,event){
  const card=template.content.cloneNode(true);
  const set=(selector,text)=>{card.querySelector(selector).textContent=text;};
  const available=event.status==='programado';
  const level=eventBreathworkLevel(event);
  const media=cardMedia[event.slug]||cardMedia['breathwork-nivel-'+level];
  if(media?.level)card.firstElementChild.classList.add('bw-upcoming-event--level-'+media.level);
  if(media?.premium)card.firstElementChild.classList.add('bw-upcoming-event--premium');
  if(media?.prismatic)card.firstElementChild.classList.add('bw-upcoming-event--prismatic');
  card.querySelector('img').src=media?.image||'/assets/breathwork/session.lossless.webp';
  set('.bw-upcoming-event__label',media?.label||modalityName(event.modality));
  const date=card.querySelector('time');
  date.dateTime=event.starts_at;
  date.textContent=dateLabel(event.starts_at,{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  set('.bw-upcoming-event__status',available?'Disponibilidad por confirmar':'Cupos agotados');
  set('h3',media?.title||event.title);
  set('.bw-upcoming-event__summary',event.summary||'');
  set('.bw-upcoming-event__location',[modalityName(event.modality),event.location].filter(Boolean).join(' · '));
  const start=new Date(event.starts_at);
  set('.bw-upcoming-event__time',event.ends_at?hours.formatRange(start,new Date(event.ends_at)):hours.format(start));
  set('.bw-upcoming-event__price',Number.isFinite(event.price_cop)?formatCOP(event.price_cop):'Valor por confirmar');
  const link=card.querySelector('a');
  link.href=level===1?'/clases?clase=respiracion':'/eventos/'+encodeURIComponent(event.slug);
  const action=available?'Ver detalles y reservar':'Ver detalles';
  set('[data-bw-event-action]',action);
  link.setAttribute('aria-label',action+' para '+event.title+' · '+date.textContent);
  return card;
}

export function mountBreathworkEvents(section){
  const list=section.querySelector('[data-bw-events-list]');
  const status=section.querySelector('[data-bw-events-status]');
  const template=section.querySelector('[data-bw-event-card]');
  let rendered;
  let loading=false;

  async function refresh(){
    if(loading||document.hidden)return;
    loading=true;
    if(rendered===undefined)status.textContent='Consultando próximas fechas…';
    try{
      const events=await upcomingEvents();
      const signature=JSON.stringify(events);
      if(signature===rendered)return;
      rendered=signature;
      list.replaceChildren(...events.map(event=>eventCard(template,event)));
      status.textContent=events.length?'':'Pronto anunciaremos nuevas experiencias de Personal Breathwork. Consulta con nuestro equipo las próximas fechas y modalidades disponibles.';
    }catch{
      if(rendered===undefined)status.textContent='No pudimos cargar las fechas en este momento. Puedes consultar la agenda o escribirnos por WhatsApp.';
    }finally{
      loading=false;
    }
  }

  refresh();
  window.setInterval(refresh,refreshInterval);
  document.addEventListener('visibilitychange',refresh);
  window.addEventListener('focus',refresh);
}
