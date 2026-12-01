const dayNames=['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
const clock=value=>{const [h,m]=value.split(':').map(Number);return `${h%12||12}:${String(m).padStart(2,'0')} ${h>=12?'p. m.':'a. m.'}`;};
export function weeklyFromCmr(rows){
  const groups=new Map();
  for(const series of rows){
    const first=series.dates[0];if(!first)continue;
    const weekday=new Date(first.start_time.slice(0,10)+'T12:00:00Z').getUTCDay();
    let id=series.web_class_id||'serie-'+series.id;
    if(groups.has(id)&&groups.get(id).title!==series.title)id+='-'+series.id;
    if(!groups.has(id))groups.set(id,{id,weekday,day:dayNames[weekday],short:dayNames[weekday].slice(0,3).toUpperCase(),title:series.title,category:/sonoterapia/i.test(series.title)?'sonoterapia':/respira/i.test(series.title)?'respiracion':'meditacion',slug:/respira/i.test(series.title)?'breathwork':'meditacion-presencial',image:series.image||'/assets/experiencias/meditacion.lossless.webp',benefit:series.benefit||series.title,summary:series.description,description:series.description,highlights:[],hours:[],startTimes:[],prices:[],promotions:[],sessions:[],seriesIds:[]});
    const item=groups.get(id);
    item.hours.push(`${clock(first.start_time.slice(11))} – ${clock(first.end_time.slice(11))}`);item.startTimes.push(first.start_time.slice(11));item.prices.push(first.price);item.promotions.push(series.promotion||null);item.sessions.push(series.dates);item.seriesIds.push(series.id);
  }
  return [...groups.values()].sort((a,b)=>a.weekday-b.weekday);
}
export function eventFromCmr(e){
  const techniqueId=/hielo/i.test(e.category)?'inmersion-hielo':/breathwork|respira/i.test(e.category)?'breathwork':'meditacion';
  return {...e,id:String(e.id),slug:String(e.id),startsAt:e.start_time+'-05:00',endsAt:e.end_time+'-05:00',summary:e.description||'',priceCOP:e.price,depositCOP:e.reservation,modality:e.modality==='Virtual'?'virtual':'presencial',techniqueId,secondaryTechniqueIds:[],mainProfileId:String(e.facilitators?.[0]?.id||''),additionalProfileIds:[],organizationId:'moksha',experienceId:techniqueId==='inmersion-hielo'?'exp-hielo':techniqueId==='breathwork'?'exp-breathwork':'exp-meditacion',format:e.kind==='session'?'sesion':'taller',status:'programado',demo:false,published:true};
}
