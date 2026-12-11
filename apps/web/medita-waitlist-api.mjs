import {isIP} from 'node:net';
import {platform,apiJson,validOrigin} from './platform-client.mjs';
const attempts=new Map();
export function createMeditaWaitlistHandler({send=platform,now=Date.now}={}){
 return async function handle(req,res){
  if(req.method!=='POST'){res.setHeader('Allow','POST');return apiJson(res,405,{error:'Método no permitido.'});}
  if(!validOrigin(req)||req.headers['sec-fetch-site']==='cross-site')return apiJson(res,403,{error:'Origen no autorizado.'});
  const forwarded=String(req.headers['x-real-ip']||'');
  const key=process.env.MOKSHA_TRUST_PROXY==='1'&&isIP(forwarded)?forwarded:req.socket.remoteAddress||'unknown',time=now();
  for(const [address,entry] of attempts)if(time-entry.start>600000)attempts.delete(address);
  const entry=attempts.get(key)||{start:time,count:0};attempts.set(key,entry);
  if(++entry.count>12){res.setHeader('Retry-After','600');return apiJson(res,429,{error:'Has realizado varios intentos. Espera unos minutos antes de volver a intentar.'});}
  try{
   let raw='';for await(const chunk of req){raw+=chunk;if(Buffer.byteLength(raw)>8192)return apiJson(res,413,{error:'La solicitud es demasiado grande.'});}
   let b;try{b=JSON.parse(raw);}catch{return apiJson(res,400,{error:'No pudimos leer la solicitud.'});}
   if(!b||typeof b!=='object'||Array.isArray(b))return apiJson(res,400,{error:'Solicitud inválida.'});
   if(b.website)return apiJson(res,400,{error:'No pudimos procesar la solicitud.'});
   const action=b.action==='details'?'details':'register';
   const allowed=action==='details'?['token','name','country','phone_country_code','phone','whatsapp_consent']:['email','email_consent','source','referrer','utm_source','utm_medium','utm_campaign','utm_content','utm_term'];
   const result=await send('medita-waitlist/'+action,'POST',Object.fromEntries(allowed.map(k=>[k,b[k]])));
   return apiJson(res,result.status,result.body);
  }catch{return apiJson(res,503,{error:'No pudimos guardar tus datos. Inténtalo de nuevo en unos momentos.'});}
 };
}
export const handleMeditaWaitlist=createMeditaWaitlistHandler();
