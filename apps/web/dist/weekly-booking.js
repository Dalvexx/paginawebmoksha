import {config} from './config.js';

const bogotaNow=(now=new Date())=>{
  const parts=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:config.timezone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now).filter(part=>part.type!=='literal').map(part=>[part.type,part.value]));
  return {date:`${parts.year}-${parts.month}-${parts.day}`,minutes:Number(parts.hour)*60+Number(parts.minute)};
};
export const todayInBogota=(now=new Date())=>bogotaNow(now).date;
const utcDate=iso=>new Date(`${iso}T12:00:00Z`);
const isoDate=date=>date.toISOString().slice(0,10);
export const weekdayForDate=iso=>utcDate(iso).getUTCDay();
export const weekDate=(weekday,weekOffset=0,now=new Date())=>{
  const local=bogotaNow(now);
  const date=utcDate(local.date);
  const mondayOffset=(date.getUTCDay()+6)%7;
  date.setUTCDate(date.getUTCDate()-mondayOffset+weekday-1+weekOffset*7);
  return isoDate(date);
};
export const isValidClassDate=(item,slotIndex,iso,now=new Date())=>{
  if(item.sessions)return item.sessions[slotIndex]?.some(e=>e.start_time.slice(0,10)===iso&&e.available!==0&&new Date(e.start_time+'-05:00')>now)||false;
  if(!/^\d{4}-\d{2}-\d{2}$/.test(iso)||!Number.isInteger(slotIndex)||slotIndex<0||slotIndex>=item.startTimes.length)return false;
  const parsed=utcDate(iso);
  if(Number.isNaN(parsed.getTime())||isoDate(parsed)!==iso||weekdayForDate(iso)!==item.weekday)return false;
  const local=bogotaNow(now);
  if(iso<local.date)return false;
  if(iso>local.date)return true;
  const [hours,minutes]=item.startTimes[slotIndex].split(':').map(Number);
  return hours*60+minutes>local.minutes;
};
export const classDateForWeek=(item,slotIndex,weekOffset=0,now=new Date())=>{
  const iso=weekDate(item.weekday,weekOffset,now);
  return isValidClassDate(item,slotIndex,iso,now)?iso:null;
};
export const nextClassDate=(item,slotIndex,now=new Date())=>item.sessions?item.sessions[slotIndex]?.find(e=>e.available!==0&&new Date(e.start_time+'-05:00')>now)?.start_time.slice(0,10):classDateForWeek(item,slotIndex,0,now)||classDateForWeek(item,slotIndex,1,now);
export const upcomingSessions=(items,now=new Date())=>items.map(item=>{
  const next=item.startTimes.map((time,slot)=>({iso:nextClassDate(item,slot,now),time,slot})).filter(entry=>entry.iso).sort((a,b)=>(a.iso+a.time).localeCompare(b.iso+b.time))[0];
  return {item,next};
}).filter(entry=>entry.next).sort((a,b)=>(a.next.iso+a.next.time).localeCompare(b.next.iso+b.next.time));
export const upcomingClassDates=(item,slotIndex,now=new Date(),weeks=52)=>item.sessions?(item.sessions[slotIndex]||[]).filter(e=>e.available!==0&&new Date(e.start_time+'-05:00')>now).map(e=>e.start_time.slice(0,10)):Array.from({length:weeks},(_,offset)=>classDateForWeek(item,slotIndex,offset,now)).filter(Boolean);
export const prettyClassDate=iso=>new Intl.DateTimeFormat('es-CO',{timeZone:'UTC',weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(utcDate(iso));
export const formatCOP=value=>Number.isFinite(value)?`$${new Intl.NumberFormat('es-CO').format(value)}`:'Por confirmar';
export const classPrice=(item,slotIndex)=>item.prices?.[slotIndex]??null;
export const classTotal=(item,slotIndex,quantity)=>{
  const price=classPrice(item,slotIndex);
  if(!Number.isFinite(price))return null;
  return price*(item.promotions?.[slotIndex]==='2x1'?Math.ceil(quantity/2):quantity);
};
export const reservationMessage=(item,slotIndex,iso,quantity,paymentMethod='')=>{
  const price=classPrice(item,slotIndex);
  const offer=item.promotions?.[slotIndex]==='2x1';
  return `Hola, equipo Moksha 🌿. Quiero solicitar una reserva para una clase semanal.\n\nPráctica: ${item.title}\nFecha: ${prettyClassDate(iso)}\nHorario: ${item.hours[slotIndex]} (hora de Colombia)\nCupos solicitados: ${quantity}\n${Number.isFinite(price)?`Tarifa: ${formatCOP(price)}${offer?' por cada pareja o persona sola (2x1)':' por persona'}\nTotal estimado: ${formatCOP(classTotal(item,slotIndex,quantity))}\n`:''}Modalidad: presencial · Villavicencio${paymentMethod?`\nMétodo de pago preferido: ${paymentMethod}`:''}\n\n¿Me confirman disponibilidad y cómo continuar con la reserva?`;
};
export const personalizedMessage=(item,quantity)=>`Hola, equipo Moksha 🌿. Quiero una experiencia personalizada.\n\nPráctica que me interesa: ${item.title}\nPersonas: ${quantity}\n\nMe gustaría conversar sobre una sesión adaptada a mis necesidades, posibles fechas y valor. ¿Podrían orientarme?`;
export const whatsappHref=message=>`https://wa.me/${config.whatsapp}?text=${encodeURIComponent(message)}`;
