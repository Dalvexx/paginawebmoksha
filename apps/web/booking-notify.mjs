// Aviso por WhatsApp (Evolution API) cuando llega una solicitud de reserva desde la web.
// Se configura solo por variables de entorno; si faltan, no hace nada (la solicitud igual queda en el CMR).
//   MOKSHA_WHATSAPP_API       p. ej. http://127.0.0.1:9000
//   MOKSHA_WHATSAPP_KEY       apikey de Evolution
//   MOKSHA_WHATSAPP_INSTANCE  instancia que envía
//   MOKSHA_BOOKING_NOTIFY     números que reciben el aviso, separados por coma (573001234567)
const api=(process.env.MOKSHA_WHATSAPP_API||'').replace(/\/+$/,'');
const key=process.env.MOKSHA_WHATSAPP_KEY||'';
const instance=process.env.MOKSHA_WHATSAPP_INSTANCE||'';
const recipients=(process.env.MOKSHA_BOOKING_NOTIFY||'').split(',').map(x=>x.replace(/\D/g,'')).filter(x=>x.length>=10);
const crmUrl=process.env.MOKSHA_CRM_PUBLIC_URL||'https://crm.mokshauniversal.com';

export const bookingNotifyEnabled=()=>Boolean(api&&key&&instance&&recipients.length);

function when(value){
  const d=new Date(String(value||'').length<=16?value+':00-05:00':value);
  if(Number.isNaN(d.getTime()))return String(value||'');
  return d.toLocaleString('es-CO',{timeZone:'America/Bogota',weekday:'long',day:'numeric',month:'long',hour:'numeric',minute:'2-digit'});
}

export function bookingMessage(n){
  return ['*Nueva solicitud de reserva · Moksha*','',
    `*Evento:* ${n.event_title||'—'}`,`*Fecha:* ${when(n.start_time)}`,'',
    `*Nombre:* ${n.name||'—'}`,`*Celular:* ${n.phone||'—'}`,`*Correo:* ${n.email||'—'}`,
    `*Tipo:* ${n.existing_client?'Ya es cliente (reconocido en el CMR)':'Persona nueva'}`,'',
    `Confírmala o recházala en el CMR → Web y publicaciones: ${crmUrl}`].join('\n');
}

export async function notifyBooking(notice,send=fetch){
  if(!notice||!bookingNotifyEnabled())return {sent:0};
  const text=bookingMessage(notice);let sent=0;
  await Promise.all(recipients.map(async number=>{
    try{
      const r=await send(`${api}/message/sendText/${encodeURIComponent(instance)}`,{method:'POST',headers:{'Content-Type':'application/json',apikey:key},body:JSON.stringify({number,text}),signal:AbortSignal.timeout(10000)});
      if(r.ok)sent++;else console.error('Aviso WhatsApp de reserva falló:',r.status);
    }catch(error){console.error('Aviso WhatsApp de reserva falló:',error.message);}
  }));
  return {sent};
}
