import {meditaCountries} from '../web/dist/medita-countries.js';
import {randomBytes,createHash} from 'node:crypto';
const hash=value=>createHash('sha256').update(value).digest('hex');
const clean=(value,max=150)=>String(value??'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,max);
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status});};
export const meditaConsentVersion='medita-2026-12-07-v1';
export function initMeditaWaitlist(db){
 db.exec(`CREATE TABLE IF NOT EXISTS medita_moksha_waitlist(
 id INTEGER PRIMARY KEY, email TEXT NOT NULL UNIQUE COLLATE NOCASE, name TEXT DEFAULT '', country TEXT DEFAULT '', phone_country_code TEXT DEFAULT '', phone TEXT DEFAULT '',
 email_consent INTEGER NOT NULL, whatsapp_consent INTEGER NOT NULL DEFAULT 0, consent_timestamp TEXT NOT NULL, whatsapp_consent_timestamp TEXT DEFAULT '', privacy_policy_version TEXT NOT NULL,
 created_at TEXT NOT NULL, updated_at TEXT NOT NULL, source TEXT NOT NULL, referrer TEXT DEFAULT '', utm_source TEXT DEFAULT '', utm_medium TEXT DEFAULT '', utm_campaign TEXT DEFAULT '', utm_content TEXT DEFAULT '', utm_term TEXT DEFAULT '',
 registration_status TEXT NOT NULL DEFAULT 'email_registered', detail_token_hash TEXT DEFAULT '', detail_token_expires TEXT DEFAULT ''
 )`);
}
export function registerMedita(db,input){
 const email=String(input.email??'').trim().toLowerCase();
 if(email.length>254||!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/u.test(email))fail('Escribe un correo electrónico válido.');
 if(input.email_consent!==true)fail('Autoriza el tratamiento de tus datos y las novedades de Medita con Moksha.');
 const token=randomBytes(32).toString('hex'),now=new Date().toISOString();
 // INSERT OR IGNORE plus a UNIQUE index handles concurrent registrations without overwriting consent or personal details.
 const result=db.prepare(`INSERT OR IGNORE INTO medita_moksha_waitlist(email,email_consent,consent_timestamp,privacy_policy_version,created_at,updated_at,source,referrer,utm_source,utm_medium,utm_campaign,utm_content,utm_term,detail_token_hash,detail_token_expires) VALUES(?,1,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(email,now,meditaConsentVersion,now,now,['hero','final'].includes(input.source)?input.source:'landing',clean(input.referrer,250),...['utm_source','utm_medium','utm_campaign','utm_content','utm_term'].map(k=>clean(input[k])),hash(token),new Date(Date.now()+30*60000).toISOString());
 return result.changes?{status:'created',token}:{status:'existing'};
}
export function completeMedita(db,input){
 if(typeof input.token!=='string'||!/^[a-f0-9]{64}$/.test(input.token))fail('El registro ya está guardado. Vuelve a registrarte si necesitas ayuda.',401);
 const row=db.prepare('SELECT id,detail_token_expires FROM medita_moksha_waitlist WHERE detail_token_hash=?').get(hash(input.token));
 if(!row||row.detail_token_expires<new Date().toISOString())fail('Este paso ha vencido. Tu correo sigue en la lista de espera.',401);
 const name=clean(input.name,100),country=clean(input.country,2).toUpperCase(),dial=clean(input.phone_country_code,5),raw=String(input.phone??'').trim();
 const region=meditaCountries.find(c=>c.iso===country&&c.dial===dial);
 if(country&&!/^[A-Z]{2}$/.test(country))fail('Selecciona un país válido.');
 if(raw&&!/^\+?[\d\s().-]+$/.test(raw))fail('Revisa tu número de teléfono.');
 let phone='';
 if(raw){if(!region)fail('Selecciona un país y un indicativo válidos.');if(!/^\+\d{1,4}$/.test(dial))fail('Selecciona el indicativo del país.');let national=raw.replace(/\D/g,'');if(!raw.startsWith('+')&&region.prefix==='0'&&national.startsWith('0'))national=national.slice(1);phone=raw.startsWith('+')?'+'+national:dial+national;if(!phone.startsWith(dial))fail('El número internacional no coincide con el país seleccionado.');if(!/^\+[1-9]\d{7,14}$/.test(phone))fail('Introduce un teléfono internacional válido.');if(input.whatsapp_consent!==true)fail('Autoriza las comunicaciones por WhatsApp o deja el teléfono vacío.');}
 const now=new Date().toISOString();
 db.prepare(`UPDATE medita_moksha_waitlist SET name=?,country=?,phone_country_code=?,phone=?,whatsapp_consent=?,whatsapp_consent_timestamp=?,updated_at=?,registration_status='completed',detail_token_hash='',detail_token_expires='' WHERE id=?`).run(name,country,phone?dial:'',phone,phone?1:0,phone?now:'',now,row.id);
 return {status:'completed',name};
}
