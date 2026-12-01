const section=document.querySelector('[data-ice-events]');
if(section){
  const list=section.querySelector('[data-ice-events-list]');
  const status=section.querySelector('[data-ice-events-status]');
  const dateLabel=new Intl.DateTimeFormat('es-CO',{weekday:'long',day:'numeric',month:'long',year:'numeric',hour:'numeric',minute:'2-digit',timeZone:'America/Bogota'});
  const dateParts=Object.fromEntries(new Intl.DateTimeFormat('en-US',{year:'numeric',month:'2-digit',day:'2-digit',timeZone:'America/Bogota'}).formatToParts(new Date()).map(part=>[part.type,part.value]));
  const today=`${dateParts.year}-${dateParts.month}-${dateParts.day}`;
  async function load(){try{
    const query=new URLSearchParams({organization:'moksha',technique:'hielo',from:today,sort:'starts_at',page_size:'20'});
    const events=[];let page=1,total=1;
    while(page<=total&&events.length<6){query.set('page',String(page++));const response=await fetch('/api/v1/events?'+query,{cache:'no-store'});if(!response.ok)throw new Error('agenda');const payload=await response.json();total=payload.meta?.total_pages||1;events.push(...(payload.data||[]).filter(event=>!event.demo&&event.slug&&event.starts_at&&new Date(event.starts_at)>new Date()&&(event.technique_id==='hielo'||event.experience_id==='exp-hielo')&&['programado','agotado'].includes(event.status)));}
    events.sort((a,b)=>new Date(a.starts_at)-new Date(b.starts_at));
    if(!events.length){
      status.textContent='Por ahora no hay próximas fechas publicadas. Escríbenos para conocer el siguiente encuentro.';
      return;
    }
    list.replaceChildren();
    status.textContent='';
    for(const event of events.slice(0,6)){
      const card=document.createElement('article');card.className='ice-event';
      const time=document.createElement('time');time.dateTime=event.starts_at;time.textContent=dateLabel.format(new Date(event.starts_at));
      const title=document.createElement('h3');title.textContent=event.title;
      const detail=document.createElement('p');detail.textContent=[event.location,event.summary].filter(Boolean).join(' · ');
      const link=document.createElement('a');link.href='/eventos/'+encodeURIComponent(event.slug);link.textContent=event.status==='agotado'?'Ver encuentro · Cupos agotados ↗':'Ver detalles y reservar ↗';
      card.append(time,title,detail,link);list.append(card);
    }
  }catch{status.textContent='No pudimos consultar las fechas ahora. Puedes escribirnos y te orientamos sobre el próximo encuentro.';}}
  load();
}
