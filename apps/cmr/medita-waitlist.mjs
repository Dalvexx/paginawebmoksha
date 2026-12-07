import {meditaCountries} from '../web/dist/medita-countries.js';
import {randomBytes,createHash} from 'node:crypto';
import {transaction} from './db.mjs';
const hash=value=>createHash('sha256').update(value).digest('hex');
const clean=(value,max=150)=>String(value??'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,max);
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status});};
export const meditaConsentVersion='medita-2026-12-07-v1';
export const meditaContactTag='medita-con-moksha';
export const meditaContactLabel='Medita con Moksha · Lista de espera';
const missingDetails=row=>({name:!row.name,phone:!row.phone});
const registrationStatus=row=>row.name&&row.phone?'completed':row.name||row.phone?'incomplete':'email_registered';
export function initMeditaWaitlist(db){
 db.exec(`CREATE TABLE IF NOT EXISTS medita_moksha_waitlist(
 id INTEGER PRIMARY KEY, email TEXT NOT NULL UNIQUE COLLATE NOCASE, name TEXT DEFAULT '', country TEXT DEFAULT '', phone_country_code TEXT DEFAULT '', phone TEXT DEFAULT '',
 email_consent INTEGER NOT NULL, whatsapp_consent INTEGER NOT NULL DEFAULT 0, consent_timestamp TEXT NOT NULL, whatsapp_consent_timestamp TEXT DEFAULT '', privacy_policy_version TEXT NOT NULL,
 created_at TEXT NOT NULL, updated_at TEXT NOT NULL, source TEXT NOT NULL, referrer TEXT DEFAULT '', utm_source TEXT DEFAULT '', utm_medium TEXT DEFAULT '', utm_campaign TEXT DEFAULT '', utm_content TEXT DEFAULT '', utm_term TEXT DEFAULT '',
 registration_status TEXT NOT NULL DEFAULT 'email_registered', detail_token_hash TEXT DEFAULT '', detail_token_expires TEXT DEFAULT '', contact_tag TEXT NOT NULL DEFAULT 'medita-con-moksha'
 )`);
 if(!db.prepare('PRAGMA table_info(medita_moksha_waitlist)').all().some(c=>c.name==='contact_tag'))db.exec("ALTER TABLE medita_moksha_waitlist ADD COLUMN contact_tag TEXT NOT NULL DEFAULT 'medita-con-moksha'");
 db.exec("UPDATE medita_moksha_waitlist SET registration_status=CASE WHEN COALESCE(name,'')<>'' AND COALESCE(phone,'')<>'' THEN 'completed' WHEN COALESCE(name,'')<>'' OR COALESCE(phone,'')<>'' THEN 'incomplete' ELSE 'email_registered' END");
}
export function registerMedita(db,input){
 const email=String(input.email??'').trim().toLowerCase();
 if(email.length>254||!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/u.test(email))fail('Escribe un correo electrónico válido.');
 if(input.email_consent!==true)fail('Autoriza el tratamiento de tus datos y las novedades de Medita con Moksha.');
 const token=randomBytes(32).toString('hex'),now=new Date().toISOString();
 // INSERT OR IGNORE plus a UNIQUE index handles concurrent registrations without overwriting consent or personal details.
 db.prepare(`INSERT OR IGNORE INTO medita_moksha_waitlist(email,email_consent,consent_timestamp,privacy_policy_version,created_at,updated_at,source,referrer,utm_source,utm_medium,utm_campaign,utm_content,utm_term,detail_token_hash,detail_token_expires) VALUES(?,1,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(email,now,meditaConsentVersion,now,now,['hero','final'].includes(input.source)?input.source:'landing',clean(input.referrer,250),...['utm_source','utm_medium','utm_campaign','utm_content','utm_term'].map(k=>clean(input[k])),hash(token),new Date(Date.now()+30*60000).toISOString());
 const row=db.prepare('SELECT id,name,phone,detail_token_hash FROM medita_moksha_waitlist WHERE email=?').get(email),missing=missingDetails(row);
 // MySQL may count a duplicate no-op as an affected row; only the persisted token identifies a new signup.
 if(row.detail_token_hash===hash(token))return {status:'created',token,missing};
 if(!missing.name&&!missing.phone)return {status:'existing'};
 // Returning visitors may only fill empty fields; stored contact data is never exposed or overwritten.
 const renewed=db.prepare("UPDATE medita_moksha_waitlist SET detail_token_hash=?,detail_token_expires=? WHERE id=? AND (COALESCE(name,'')='' OR COALESCE(phone,'')='')").run(hash(token),new Date(Date.now()+30*60000).toISOString(),row.id);
 return renewed.changes?{status:'existing',token,missing}:{status:'existing'};
}
export function completeMedita(db,input){
 if(typeof input.token!=='string'||!/^[a-f0-9]{64}$/.test(input.token))fail('El registro ya está guardado. Vuelve a registrarte si necesitas ayuda.',401);
 const row=db.prepare('SELECT id,name,phone,detail_token_expires FROM medita_moksha_waitlist WHERE detail_token_hash=?').get(hash(input.token));
 if(!row||row.detail_token_expires<new Date().toISOString())fail('Este paso ha vencido. Tu correo sigue en la lista de espera.',401);
 const name=row.name?'':clean(input.name,100),country=clean(input.country,2).toUpperCase(),dial=clean(input.phone_country_code,5),raw=row.phone?'':String(input.phone??'').trim();
 const region=meditaCountries.find(c=>c.iso===country&&c.dial===dial);
 if(country&&!/^[A-Z]{2}$/.test(country))fail('Selecciona un país válido.');
 if(raw&&!/^\+?[\d\s().-]+$/.test(raw))fail('Revisa tu número de teléfono.');
 let phone='';
 if(raw){if(!region)fail('Selecciona un país y un indicativo válidos.');if(!/^\+\d{1,4}$/.test(dial))fail('Selecciona el indicativo del país.');let national=raw.replace(/\D/g,'');if(!raw.startsWith('+')&&region.prefix==='0'&&national.startsWith('0'))national=national.slice(1);phone=raw.startsWith('+')?'+'+national:dial+national;if(!phone.startsWith(dial))fail('El número internacional no coincide con el país seleccionado.');if(!/^\+[1-9]\d{7,14}$/.test(phone))fail('Introduce un teléfono internacional válido.');if(input.whatsapp_consent!==true)fail('Autoriza las comunicaciones por WhatsApp o deja el teléfono vacío.');}
 const now=new Date().toISOString();
 return transaction(db,()=>{
  const saved=db.prepare(`UPDATE medita_moksha_waitlist SET name=CASE WHEN COALESCE(name,'')='' THEN ? ELSE name END,
   country=CASE WHEN COALESCE(phone,'')='' AND ?<>'' THEN ? ELSE country END,
   phone_country_code=CASE WHEN COALESCE(phone,'')='' AND ?<>'' THEN ? ELSE phone_country_code END,
   whatsapp_consent=CASE WHEN COALESCE(phone,'')='' AND ?<>'' THEN 1 ELSE whatsapp_consent END,
   whatsapp_consent_timestamp=CASE WHEN COALESCE(phone,'')='' AND ?<>'' THEN ? ELSE whatsapp_consent_timestamp END,
   phone=CASE WHEN COALESCE(phone,'')='' THEN ? ELSE phone END,updated_at=?,detail_token_hash='',detail_token_expires=''
   WHERE id=? AND detail_token_hash=? AND detail_token_expires>=?`).run(name,phone,country,phone,dial,phone,phone,now,phone,now,row.id,hash(input.token),now);
  if(!saved.changes)fail('Este paso ha vencido. Tu correo sigue en la lista de espera.',401);
  const contact=db.prepare('SELECT name,phone FROM medita_moksha_waitlist WHERE id=?').get(row.id);
  db.prepare('UPDATE medita_moksha_waitlist SET registration_status=? WHERE id=?').run(registrationStatus(contact),row.id);
  return {status:'completed',name,missing:missingDetails(contact)};
 });
}
// This private CMR listing deliberately never includes completion tokens or event customers.
export function listMeditaWaitlist(db,query={}){
 const q=clean(query.q,120).toLowerCase(),status=['incomplete','completed'].includes(query.status)?query.status:'',limit=30;
 const conditions=['contact_tag=?'],args=[meditaContactTag];
 if(q){conditions.push('(LOWER(email) LIKE ? OR LOWER(name) LIKE ? OR phone LIKE ?)');args.push(...Array(3).fill('%'+q+'%'));}
 if(status)conditions.push(status==='completed'?"registration_status='completed'":"registration_status<>'completed'");
 const where=' WHERE '+conditions.join(' AND '),total=db.prepare('SELECT COUNT(*) n FROM medita_moksha_waitlist'+where).get(...args).n;
 const page=Math.min(Math.max(1,Math.floor(Number(query.page)||1)),Math.max(1,Math.ceil(total/limit)));
 const items=db.prepare('SELECT id,email,name,country,phone,contact_tag,registration_status,email_consent,whatsapp_consent,consent_timestamp,whatsapp_consent_timestamp,privacy_policy_version,created_at,updated_at,source FROM medita_moksha_waitlist'+where+' ORDER BY created_at DESC,id DESC LIMIT ? OFFSET ?').all(...args,limit,(page-1)*limit);
 return {items,total,page,limit,tag:meditaContactTag,label:meditaContactLabel};
}
