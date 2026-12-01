import {events as demoEvents,profiles,articles} from './data/demo.js';
import {experiences,organizations,techniques} from './data/content.js';
import {config} from './config.js';
export {demoEvents,profiles,articles,experiences,organizations,techniques};
import {eventFromCmr} from './cmr-data.js';
export const events=[];
if(typeof window!=='undefined'){
 try{const r=await fetch('/api/v1/events',{cache:'no-store'});if(r.ok)events.push(...((await r.json()).data||[]).map(eventFromCmr));}catch{}
}
export function setEvents(items){events.splice(0,events.length,...items.map(eventFromCmr));}
export const byId=(rows,id)=>rows.find(x=>x.id===id);
export const techniqueName=id=>byId(techniques,id)?.name||id;
export const modalityName=id=>({presencial:'Presencial',virtual:'Virtual',hibrida:'Híbrida'}[id]||'Por confirmar');
export const formatName=id=>({sesion:'Sesión',taller:'Taller',retiro:'Retiro',seminario:'Seminario',otro:'Otro'}[id]||id);
export const dateLabel=(iso,opts={day:'numeric',month:'long',year:'numeric'})=>iso?new Intl.DateTimeFormat('es-CO',{...opts,timeZone:config.timezone}).format(new Date(iso)):'Fecha por confirmar';
export const timeLabel=iso=>iso?new Intl.DateTimeFormat('es-CO',{hour:'2-digit',minute:'2-digit',hour12:false,timeZone:config.timezone}).format(new Date(iso)):'Por confirmar';
export const localDate=iso=>iso?new Date(new Date(iso).getTime()-5*60*60*1000).toISOString().slice(0,10):null;
export function filterEvents(filters={},rows=events){return rows.filter(e=>{
 if(filters.technique&&e.techniqueId!==filters.technique&&!e.secondaryTechniqueIds.includes(filters.technique))return false;
 if(filters.modality&&e.modality!==filters.modality)return false;
 if(filters.format&&e.format!==filters.format)return false;
 if(filters.facilitator&&e.mainProfileId!==filters.facilitator&&!e.additionalProfileIds.includes(filters.facilitator))return false;
 if(filters.organization&&e.organizationId!==filters.organization)return false;
 if(filters.location&&!e.location?.toLocaleLowerCase('es').includes(filters.location.toLocaleLowerCase('es')))return false;
 if(filters.date&&localDate(e.startsAt)!==filters.date)return false;
 if(filters.from&&(!e.startsAt||localDate(e.startsAt)<filters.from))return false;
 if(filters.to&&(!e.startsAt||localDate(e.startsAt)>filters.to))return false;
 if(filters.status&&e.status!==filters.status)return false;
 return true;
 }).sort((a,b)=>(a.startsAt||'9999').localeCompare(b.startsAt||'9999')||a.id.localeCompare(b.id));}
export const relatedEvents=expId=>filterEvents({},events.filter(e=>e.experienceId===expId));
export const canReserve=e=>!e.demo&&e.published&&e.status==='programado'&&!!e.startsAt&&new Date(e.startsAt)>new Date()&&!byId(experiences,e.experienceId)?.informational;
export function eventMessage(e,intent='information',quantity=1){
 const detail=[e.startsAt?`del ${dateLabel(e.startsAt)} a las ${timeLabel(e.startsAt)} (America/Bogota, UTC−5)`:null,`en modalidad ${modalityName(e.modality).toLowerCase()}`,e.location].filter(Boolean).join(', ');
 if(intent==='reserve'){
  const count=Math.max(1,Number(quantity)||1);
  const total=e.priceCOP?new Intl.NumberFormat('es-CO',{style:'currency',currency:'COP',maximumFractionDigits:0}).format(e.priceCOP*count):null;
  return `Hola, equipo Moksha 🌿. Quiero solicitar una reserva.\n\nEvento: ${e.title}\nFecha: ${e.startsAt?dateLabel(e.startsAt,{weekday:'long',day:'numeric',month:'long',year:'numeric'}):'Por confirmar'}\nHora: ${e.startsAt?`${timeLabel(e.startsAt)} · UTC−5`:'Por confirmar'}\nCantidad de cupos: ${count}${total?`\nTotal estimado: ${total}`:''}\n\n¿Me ayudan a confirmar disponibilidad y continuar con la reserva?`;
 }
 return `Hola, equipo Moksha 🌿. Me interesa ${e.title}${detail?', '+detail:''}. Antes de decidir, quisiera conocer cómo se desarrolla y qué debo tener en cuenta para participar. ¿Me orientan?`;
}
export function eventWhatsApp(e,intent,quantity=1){if(e.demo||(intent==='reserve'&&!canReserve(e)))return null;return `https://wa.me/${config.whatsapp}?text=${encodeURIComponent(eventMessage(e,intent,quantity))}`;}
export function experienceWhatsApp(e){if(e.informational)return null;return `https://wa.me/${config.whatsapp}?text=${encodeURIComponent(`Hola, equipo Moksha 🌿. Estuve explorando la experiencia de ${e.name} y me gustaría conocer cómo participar. ¿Podrían orientarme sobre las próximas fechas y las condiciones de participación?`)}`;}
export const publicEvents=()=>events.filter(e=>e.published&&!e.demo);
