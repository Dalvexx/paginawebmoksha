import {musicProfileResolver} from './music-profile-sync.mjs';
import {randomBytes,createHash,scrypt,timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';
import {createUser,requireAdmin} from './auth.mjs';
import {audit} from './audit.mjs';
import {fail,transaction,saveClient,enroll} from './db.mjs';
import {publicExperience} from './public-preview.mjs';

const derive=promisify(scrypt);
const costs={N:65536,r:8,p:1,maxmem:128*1024*1024};
const hash=value=>createHash('sha256').update(value).digest('hex');
const digits=value=>String(value||'').replace(/\D/g,'');
const lookupFailures=new Map();
// Busca un cliente por cédula o celular (se comparan solo los dígitos; el celular por sus últimos 10).
export function findClientByIdentifier(real,identifier){const id=digits(identifier);if(id.length<6||id.length>15)return null;const tail=id.slice(-10);let found=null;for(const c of real.prepare('SELECT id,name,cedula,phone,email FROM clients ORDER BY id DESC').all()){const ced=digits(c.cedula),tel=digits(c.phone);if(ced&&ced===id||tel.length>=7&&tail.length>=7&&tel.slice(-10)===tail){found=c;break;}}return found;}
// Limita los intentos fallidos por origen para que no sirva para averiguar quién es cliente.
function noteLookupFailure(addressHash){const cutoff=Date.now()-3600000,list=(lookupFailures.get(addressHash)||[]).filter(t=>t>cutoff);list.push(Date.now());lookupFailures.set(addressHash,list);if(lookupFailures.size>5000)for(const [k,v] of lookupFailures)if(!v.some(t=>t>cutoff))lookupFailures.delete(k);return list.length;}
function lookupBlocked(addressHash){const cutoff=Date.now()-3600000;return (lookupFailures.get(addressHash)||[]).filter(t=>t>cutoff).length>=5;}
const scopes=new Set(['site.admin','blog.edit','blog.publish','music.edit','music.publish']);
const editorScopes={blog:['site.admin','blog.edit','blog.publish'],music:['site.admin','music.edit','music.publish']};
const publishScopes={blog:['site.admin','blog.publish'],music:['site.admin','music.publish']};
const now=()=>new Date().toISOString();
const localMoment=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Bogota',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date()).replace(' ','T');

export function initPlatform(authDB,real){
  authDB.exec(`CREATE TABLE IF NOT EXISTS site_permissions(user_id INTEGER NOT NULL REFERENCES users(id),scope TEXT NOT NULL,PRIMARY KEY(user_id,scope));
    CREATE TABLE IF NOT EXISTS site_only(user_id INTEGER PRIMARY KEY REFERENCES users(id));
    CREATE TABLE IF NOT EXISTS site_sessions(token_hash TEXT PRIMARY KEY,user_id INTEGER NOT NULL REFERENCES users(id),csrf TEXT NOT NULL,created_at INTEGER NOT NULL,last_seen INTEGER NOT NULL,expires_at INTEGER NOT NULL);`);
  if(!authDB.prepare('PRAGMA table_info(site_sessions)').all().some(c=>c.name==='remembered'))
    authDB.exec('ALTER TABLE site_sessions ADD COLUMN remembered INTEGER NOT NULL DEFAULT 0');
  real.exec(`CREATE TABLE IF NOT EXISTS event_publications(event_id INTEGER PRIMARY KEY REFERENCES events(id),published_at TEXT NOT NULL,published_by INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS registration_requests(id INTEGER PRIMARY KEY,event_id INTEGER NOT NULL REFERENCES events(id),name TEXT NOT NULL,phone TEXT NOT NULL DEFAULT '',email TEXT NOT NULL DEFAULT '',consent_at TEXT NOT NULL,marketing_consent INTEGER NOT NULL DEFAULT 0,state TEXT NOT NULL DEFAULT 'pending',created_at TEXT NOT NULL,reviewed_at TEXT,reviewer_id INTEGER,client_id INTEGER,enrollment_id INTEGER,address_hash TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS registration_event ON registration_requests(event_id,state);
    CREATE TABLE IF NOT EXISTS content_items(id INTEGER PRIMARY KEY,kind TEXT NOT NULL,slug TEXT NOT NULL,payload TEXT NOT NULL,draft_payload TEXT,status TEXT NOT NULL DEFAULT 'draft',updated_at TEXT NOT NULL,published_at TEXT,updated_by INTEGER,UNIQUE(kind,slug));`);
}
export function seedPlatformContent(real,seed){
  for(const kind of ['blog','music'])for(const item of seed[kind]||[]){
    if(real.prepare('SELECT id FROM content_items WHERE kind=? AND slug=?').get(kind,item.slug))continue;
    const status=kind==='music'?'published':'draft';
    real.prepare('INSERT INTO content_items(kind,slug,payload,status,updated_at,published_at,updated_by) VALUES(?,?,?,?,?,?,?)').run(kind,item.slug,JSON.stringify(item),status,now(),status==='published'?now():null,null);
  }
}
export function siteGrants(authDB,userId){return authDB.prepare('SELECT scope FROM site_permissions WHERE user_id=?').all(Number(userId)).map(x=>x.scope).filter(x=>scopes.has(x));}
export function hasCrmAccess(authDB,user){return Boolean(user)&&!authDB.prepare('SELECT user_id FROM site_only WHERE user_id=?').get(user.id);}
export function requireScope(authDB,user,allowed){if(!user||!allowed.some(scope=>siteGrants(authDB,user.id).includes(scope)))fail('No tienes permiso para esta función.',403);}
export function listPlatformUsers(authDB){return authDB.prepare('SELECT id,name,username,role,active FROM users ORDER BY name').all().map(u=>({...u,crm:hasCrmAccess(authDB,u),grants:siteGrants(authDB,u.id)}));}
export async function createEditor(authDB,body,actor){requireAdmin(actor);const selected=Array.isArray(body.grants)?body.grants:[];if(selected.some(x=>!scopes.has(x)))fail('Permiso no válido.');const user=await createUser(authDB,{...body,role:'operator'},actor,false,true);for(const scope of selected)authDB.prepare('INSERT INTO site_permissions(user_id,scope) VALUES(?,?)').run(user.id,scope);audit(authDB,actor,'create_site_user','user',user.id,'Creó una cuenta editorial',{grants:selected});return user;}
export function setGrants(authDB,userId,selected,actor){requireAdmin(actor);if(!Array.isArray(selected)||selected.some(x=>!scopes.has(x)))fail('Permisos no válidos.');const user=authDB.prepare('SELECT id FROM users WHERE id=?').get(Number(userId));if(!user)fail('Usuario no encontrado.',404);return transaction(authDB,()=>{authDB.prepare("DELETE FROM site_permissions WHERE user_id=? AND scope NOT LIKE 'crm.%'").run(user.id);for(const scope of [...new Set(selected)])authDB.prepare('INSERT INTO site_permissions(user_id,scope) VALUES(?,?)').run(user.id,scope);authDB.prepare('DELETE FROM site_sessions WHERE user_id=?').run(user.id);audit(authDB,actor,'set_site_grants','user',user.id,'Actualizó permisos editoriales',{grants:selected});return siteGrants(authDB,user.id);});}

export async function loginSite(authDB,body,address){
  const username=String(body.username||'').trim().toLowerCase().slice(0,64),password=typeof body.password==='string'?body.password:'';
  const time=Date.now();authDB.prepare('DELETE FROM login_attempts WHERE created_at<?').run(time-900000);
  if(authDB.prepare('SELECT COUNT(*) n FROM login_attempts WHERE username=?').get(username).n>=5||authDB.prepare('SELECT COUNT(*) n FROM login_attempts WHERE address=?').get(address).n>=25)fail('Demasiados intentos. Espera 15 minutos.',429);
  const user=authDB.prepare('SELECT * FROM users WHERE username=?').get(username);
  const salt=user?.password_salt||'9f2b5c0e34a810d1de8e11cc71f0bc42';
  const expected=Buffer.from(user?.password_hash||'00'.repeat(64),'hex');
  const candidate=await derive(password.slice(0,129),salt,64,costs);
  const valid=Boolean(user?.active)&&password.length<=128&&timingSafeEqual(candidate,expected)&&siteGrants(authDB,user.id).length>0;
  if(!valid){authDB.prepare('INSERT INTO login_attempts(username,address,created_at) VALUES(?,?,?)').run(username,address,time);audit(authDB,null,'site_login_failed','access','','Intento fallido de acceso editorial',{username});fail('Usuario o contraseña incorrectos.',401);}
  authDB.prepare('DELETE FROM login_attempts WHERE username=?').run(username);
  const token=randomBytes(32).toString('base64url'),csrf=randomBytes(24).toString('base64url');
  const remembered=body.remember===true;
  const maxAge=remembered?7*86400:8*3600;
  authDB.prepare('DELETE FROM site_sessions WHERE expires_at<=? OR (remembered=0 AND last_seen<=?)').run(time,time-1800000);
  authDB.prepare('INSERT INTO site_sessions(token_hash,user_id,csrf,created_at,last_seen,expires_at,remembered) VALUES(?,?,?,?,?,?,?)').run(hash(token),user.id,csrf,time,time,time+maxAge*1000,Number(remembered));
  audit(authDB,user,'site_login','access',user.id,'Ingresó al panel editorial');
  return {token,csrf,maxAge,user:{id:user.id,name:user.name,username:user.username,grants:siteGrants(authDB,user.id)}};
}
export function siteSession(authDB,token){if(!/^[A-Za-z0-9_-]{43}$/.test(token||''))return null;const s=authDB.prepare('SELECT * FROM site_sessions WHERE token_hash=?').get(hash(token));if(!s)return null;const user=authDB.prepare('SELECT id,name,username,active FROM users WHERE id=?').get(s.user_id);const time=Date.now();if(!user?.active||s.expires_at<=time||(!s.remembered&&s.last_seen<=time-1800000)){authDB.prepare('DELETE FROM site_sessions WHERE token_hash=?').run(s.token_hash);return null;}if(time-s.last_seen>60000)authDB.prepare('UPDATE site_sessions SET last_seen=? WHERE token_hash=?').run(time,s.token_hash);return {expiresAt:s.expires_at,remembered:!!s.remembered,user:{...user,grants:siteGrants(authDB,user.id)},csrf:s.csrf,token_hash:s.token_hash};}
export function updateSiteAccount(db,s,body){
  if(body.action==='logoutOthers'){
    db.prepare('DELETE FROM site_sessions WHERE user_id=? AND token_hash<>?').run(s.user.id,s.token_hash);
    return {ok:true};
  }
  const name=typeof body.name==='string'?body.name.trim():'';
  if(!name||name.length>80||/[\x00-\x1f<>]/.test(name))fail('Revisa tu nombre (máximo 80 caracteres).');
  return transaction(db,()=>{
    db.prepare('UPDATE users SET name=? WHERE id=?').run(name,s.user.id);
    audit(db,s.user,'site_profile','user',s.user.id,'Actualizó su nombre');
    return {name};
  });
}
export function logoutSite(authDB,s){authDB.prepare('DELETE FROM site_sessions WHERE token_hash=?').run(s.token_hash);}

function publicFields(real,id){const event=publicExperience(real,id);event.upcoming=event.upcoming.filter(e=>event.series_id?real.prepare('SELECT active FROM session_series WHERE id=?').get(event.series_id)?.active:real.prepare('SELECT event_id FROM event_publications WHERE event_id=?').get(e.id));return event;}
export function listPublicEvents(real){return real.prepare("SELECT e.id FROM events e JOIN event_publications p ON p.event_id=e.id WHERE e.series_id IS NULL AND e.status='Confirmado' AND e.start_time>=? ORDER BY e.start_time").all(localMoment()).map(x=>publicFields(real,x.id));}
export function listPublicWeekly(real){
  const moment=localMoment();
  return real.prepare('SELECT id,title,config_json FROM session_series WHERE active=1 ORDER BY id').all().map(series=>{
    const config=JSON.parse(series.config_json);
    const dates=real.prepare("SELECT id,start_time,end_time,price,reservation,capacity,location,address,description,status FROM events WHERE series_id=? AND status='Confirmado' AND start_time>=? ORDER BY start_time LIMIT 52").all(series.id,moment).map(date=>({...date,available:Math.max(0,date.capacity-real.prepare("SELECT COUNT(*) n FROM enrollments WHERE event_id=? AND status='active'").get(date.id).n)}));
    if(!dates.length)return null;
    return {id:series.id,title:series.title,category:config.category,modality:config.modality,description:config.description||'',includes:config.includes||'',preparation:config.preparation||'',recommendations:config.recommendations||'',bring:config.bring||'',image:config.web_image||'',benefit:config.web_benefit||'',web_class_id:config.web_class_id||'',promotion:publicExperience(real,dates[0].id).people===2?'2x1':'',dates};
  }).filter(Boolean);
}
export function publicEvent(real,id){const event=real.prepare('SELECT status,start_time,series_id FROM events WHERE id=?').get(Number(id));if(event?.status!=='Confirmado'||event.start_time<localMoment())fail('Evento no disponible.',404);if(event.series_id){if(!real.prepare('SELECT active FROM session_series WHERE id=?').get(event.series_id)?.active)fail('Evento no encontrado.',404);}else if(!real.prepare('SELECT event_id FROM event_publications WHERE event_id=?').get(Number(id)))fail('Evento no encontrado.',404);return publicFields(real,id);}
export function setPublication(real,id,publish,actor){if(!actor.permissions?.includes('publish'))requireAdmin(actor);const event=real.prepare('SELECT id,title,status,start_time,description FROM events WHERE id=?').get(Number(id));if(!event)fail('Evento no encontrado.',404);if(publish){if(event.status!=='Confirmado')fail('Confirma el evento antes de publicarlo.');if(event.start_time<localMoment())fail('La fecha ya pasó.');if(!real.prepare('SELECT event_id FROM event_publications WHERE event_id=?').get(event.id))real.prepare('INSERT INTO event_publications(event_id,published_at,published_by) VALUES(?,?,?)').run(event.id,now(),actor.id);}else real.prepare('DELETE FROM event_publications WHERE event_id=?').run(event.id);audit(real,actor,publish?'publish_event':'unpublish_event','event',event.id,(publish?'Publicó':'Retiró')+' el evento '+event.title,{mode:'real'});return {published:publish};}

export function submitRequest(real,id,body,address,secret){const event=publicEvent(real,id);if(event.available<1)fail('Este evento ya no tiene cupos.',409);if(body.website)fail('Solicitud no válida.',400);const addressHash=hash(secret+address);let client=null;if(body.existingClient===true){if(body.consent!==true)fail('Acepta el tratamiento de datos necesario para gestionar la solicitud.');if(lookupBlocked(addressHash))fail('Demasiados intentos. Inténtalo más tarde o escríbenos por WhatsApp.',429);client=findClientByIdentifier(real,body.identifier);if(!client){noteLookupFailure(addressHash);fail('No encontramos ese celular o cédula entre nuestros clientes. Revisa el número o elige «Soy nuevo».',404);}}const name=client?String(client.name||'Cliente Moksha').slice(0,120):String(body.name||'').trim().slice(0,120),phone=client?String(client.phone||'').slice(0,40):String(body.phone||'').trim().slice(0,40),email=client?String(client.email||'').trim().toLowerCase().slice(0,160):String(body.email||'').trim().toLowerCase().slice(0,160);if(!client&&(name.length<2||(!phone&&!email)||email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))||body.consent!==true)fail('Revisa tus datos y acepta el tratamiento necesario para gestionar la solicitud.');const since=new Date(Date.now()-3600000).toISOString();if(real.prepare('SELECT COUNT(*) n FROM registration_requests WHERE address_hash=? AND created_at>?').get(addressHash,since).n>=5)fail('Has enviado varias solicitudes. Inténtalo más tarde.',429);if(real.prepare("SELECT id FROM registration_requests WHERE event_id=? AND state='pending' AND (email=? OR phone=? OR client_id=?)").get(Number(id),email||'~',phone||'~',client?client.id:-1))fail('Ya tenemos una solicitud pendiente con estos datos.',409);const created=now();const result=real.prepare('INSERT INTO registration_requests(event_id,name,phone,email,consent_at,marketing_consent,state,created_at,address_hash,client_id) VALUES(?,?,?,?,?,?,?,?,?,?)').run(Number(id),name,phone,email,created,body.marketingConsent===true?1:0,'pending',created,addressHash,client?client.id:null);return {id:Number(result.lastInsertRowid),state:'pending',notice:{event_title:event.title,start_time:event.start_time,name,phone,email,existing_client:Boolean(client)}};}
// --- Bot de WhatsApp (solo servidor a servidor, protegido con la llave de servicio) ---
const BOT_SOURCE='whatsapp-bot';
// Reconoce a quien escribe por su celular para no pedirle datos que ya están verificados.
export function botClient(real,phone){const c=findClientByIdentifier(real,phone);return c?{id:c.id,name:c.name,cedula:c.cedula||'',phone:c.phone||'',email:c.email||''}:null;}
function findParticipant(real,p){const ced=digits(p.cedula);if(ced.length>=5){for(const c of real.prepare("SELECT id,name,cedula,phone,email FROM clients WHERE cedula<>'' ORDER BY id DESC").all())if(digits(c.cedula)===ced)return c;}return digits(p.phone).length>=7?findClientByIdentifier(real,p.phone):null;}
// Prerreserva desde WhatsApp: busca o crea la ficha de cada participante y deja una solicitud pendiente
// por persona en "Web y publicaciones". El equipo la confirma cuando verifica abono y cupo.
export function botReservation(real,eventId,body){
  const event=publicEvent(real,eventId);
  const people=Array.isArray(body.participants)?body.participants.slice(0,6):[];
  if(!people.length)fail('Faltan los participantes.');
  const clean=people.map(p=>({name:String(p.name||'').trim().replace(/\s+/g,' ').slice(0,120),cedula:String(p.cedula||'').trim().slice(0,20),phone:String(p.phone||'').trim().slice(0,40)}));
  for(const p of clean){if(p.name.length<3||digits(p.cedula).length<5||digits(p.phone).length<7)fail('Cada participante necesita nombre completo, cédula y teléfono.');}
  if(event.available<clean.length)fail(event.available?'Solo quedan '+event.available+' cupos para esa fecha.':'Esa fecha ya no tiene cupos.',409);
  return transaction(real,()=>{const created=now(),requests=[];
    for(const p of clean){const found=findParticipant(real,p);const clientId=found?found.id:saveClient(real,{name:p.name,cedula:p.cedula,phone:p.phone});
      const pending=real.prepare("SELECT id FROM registration_requests WHERE event_id=? AND state='pending' AND client_id=?").get(Number(eventId),clientId);
      if(pending){requests.push({id:pending.id,name:found?.name||p.name,client_id:clientId,existing:Boolean(found),duplicate:true});continue;}
      const r=real.prepare('INSERT INTO registration_requests(event_id,name,phone,email,consent_at,marketing_consent,state,created_at,address_hash,client_id) VALUES(?,?,?,?,?,?,?,?,?,?)').run(Number(eventId),found?.name||p.name,found?.phone||p.phone,found?.email||'',created,0,'pending',created,BOT_SOURCE,clientId);
      requests.push({id:Number(r.lastInsertRowid),name:found?.name||p.name,client_id:clientId,existing:Boolean(found),duplicate:false});}
    return {event:{id:event.id,title:event.title,start_time:event.start_time,end_time:event.end_time,price:event.price,available:event.available},requests};});
}
export function listRequests(real){return real.prepare("SELECT r.id,r.event_id,e.title AS event_title,r.name,r.phone,r.email,r.state,r.created_at,r.client_id,CASE WHEN r.address_hash='whatsapp-bot' THEN 'whatsapp' ELSE 'web' END AS source FROM registration_requests r JOIN events e ON e.id=r.event_id WHERE r.state='pending' ORDER BY r.created_at").all();}
export function decideRequest(real,id,decision,actor,clientId){const request=real.prepare('SELECT * FROM registration_requests WHERE id=?').get(Number(id));if(!request||request.state!=='pending')fail('Solicitud pendiente no encontrada.',404);if(!['approved','rejected'].includes(decision))fail('Decisión no válida.');return transaction(real,()=>{let client=null,enrollment=null;if(decision==='approved'){client=clientId?Number(clientId):request.client_id?Number(request.client_id):real.prepare('SELECT id FROM clients WHERE email=? AND email<>\'\' LIMIT 1').get(request.email)?.id||real.prepare('SELECT id FROM clients WHERE phone=? AND phone<>\'\' LIMIT 1').get(request.phone)?.id||saveClient(real,{name:request.name,phone:request.phone,email:request.email});enrollment=enroll(real,{event_id:request.event_id,client_id:client},actor);}real.prepare('UPDATE registration_requests SET state=?,reviewed_at=?,reviewer_id=?,client_id=?,enrollment_id=? WHERE id=?').run(decision,now(),actor.id,client,enrollment,request.id);audit(real,actor,'review_registration','request',request.id,'Revisó una solicitud web',{decision,event_id:request.event_id});return {id:request.id,state:decision,client_id:client,enrollment_id:enrollment};});}

export function listContent(real,kind,status='published'){if(!['blog','music'].includes(kind))fail('Tipo de contenido inválido.');const hydrate=kind==='music'?musicProfileResolver(real):p=>p;return real.prepare('SELECT id,kind,slug,payload,status,updated_at,published_at FROM content_items WHERE kind=? AND status=? ORDER BY updated_at DESC').all(kind,status).map(row=>({...row,payload:hydrate(JSON.parse(row.payload))}));}
export function getContent(real,kind,slug,publicOnly=true){if(!['blog','music'].includes(kind)||!/^[a-z0-9-]{1,100}$/.test(slug))fail('Contenido no encontrado.',404);const row=real.prepare('SELECT * FROM content_items WHERE kind=? AND slug=?').get(kind,slug);if(!row||publicOnly&&row.status!=='published')fail('Contenido no encontrado.',404);return {...row,payload:(kind==='music'?musicProfileResolver(real):p=>p)(JSON.parse(!publicOnly&&row.draft_payload||row.payload)),hasPending:Boolean(row.draft_payload)};}
export function saveContent(real,authDB,kind,slug,payload,actor){requireScope(authDB,actor,editorScopes[kind]||[]);if(!/^[a-z0-9-]{1,100}$/.test(slug)||!payload||typeof payload!=='object'||Array.isArray(payload)||!String(payload.title||'').trim())fail('Completa título y dirección del contenido.');const existing=real.prepare('SELECT id,status FROM content_items WHERE kind=? AND slug=?').get(kind,slug),updated=now(),data=JSON.stringify({...payload,slug});if(data.length>1500000)fail('El contenido es demasiado largo.',413);if(existing?.status==='published')real.prepare('UPDATE content_items SET draft_payload=?,updated_at=?,updated_by=? WHERE id=?').run(data,updated,actor.id,existing.id);else if(existing)real.prepare('UPDATE content_items SET payload=?,updated_at=?,updated_by=? WHERE id=?').run(data,updated,actor.id,existing.id);else real.prepare('INSERT INTO content_items(kind,slug,payload,status,updated_at,updated_by) VALUES(?,?,?,?,?,?)').run(kind,slug,data,'draft',updated,actor.id);audit(real,actor,'save_content',kind,slug,'Guardó un borrador editorial');return getContent(real,kind,slug,false);}
export function publishContent(real,authDB,kind,slug,publish,actor){requireScope(authDB,actor,publishScopes[kind]||[]);const item=getContent(real,kind,slug,false);const status=publish?'published':'draft';real.prepare('UPDATE content_items SET payload=?,draft_payload=NULL,status=?,published_at=?,updated_at=?,updated_by=? WHERE id=?').run(publish?JSON.stringify(item.payload):JSON.stringify(item.payload),status,publish?item.published_at||now():null,now(),actor.id,item.id);audit(real,actor,publish?'publish_content':'unpublish_content',kind,slug,(publish?'Publicó':'Retiró')+' contenido editorial');return getContent(real,kind,slug,false);}
