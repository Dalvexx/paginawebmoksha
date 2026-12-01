import {readFileSync,writeFileSync,existsSync,renameSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {randomBytes,randomUUID,createHash,createCipheriv,createDecipheriv} from 'node:crypto';
import {connectDatabase} from './storage/database.mjs';
import {fail} from './db.mjs';
import {audit} from './audit.mjs';

export const GOOGLE_SCOPE='https://www.googleapis.com/auth/calendar.app.created';
const API='https://www.googleapis.com/calendar/v3',TOKEN='https://oauth2.googleapis.com/token';
const sha=v=>createHash('sha256').update(v).digest('hex');
const system={name:'Sincronización Google',username:'sistema',audit_key:'google-sync'};
const canceled=e=>e.status==='Cancelado';
const list=s=>{try{return JSON.parse(s||'[]');}catch{return [];}};
export function googleEvent(e,facilitators,installation){
  const names=list(e.facilitators_json).map(id=>facilitators.find(f=>f.id===id)?.name).filter(Boolean);
  const dateTime=value=>/[zZ]$|[+-]\d{2}:\d{2}$/.test(value)?value:value+(value.length===16?':00':'')+'-05:00';
  return {summary:(e.status==='Tentativo'?'[Tentativo] ':'')+e.title,
    location:[e.location,e.address].filter(Boolean).join(' · '),
    description:[e.kind==='session'?'Sesión Moksha':'Evento Moksha','Categoría: '+e.category,'Modalidad: '+(e.modality||'Presencial'),e.description,e.includes?'Qué incluye:\n'+e.includes:'',names.length?'Facilitadores: '+names.join(', '):'','Gestionado desde el CRM de Moksha.'].filter(Boolean).join('\n\n'),
    start:{dateTime:dateTime(e.start_time),timeZone:'America/Bogota'},
    end:{dateTime:dateTime(e.end_time),timeZone:'America/Bogota'},
    visibility:'private',colorId:'5',status:'confirmed',
    extendedProperties:{private:{mokshaInstallation:installation,mokshaEvent:String(e.id)}}};
}

// Private OAuth material lives outside business backups and browser state.
class Vault{
  constructor(dir){this.file=join(dir,'google-private.enc');this.keyFile=join(dir,'google-private.key');this.value={};
    if(existsSync(this.file)){const packed=readFileSync(this.file),key=readFileSync(this.keyFile),dec=createDecipheriv('aes-256-gcm',key,packed.subarray(0,12));dec.setAuthTag(packed.subarray(12,28));this.value=JSON.parse(Buffer.concat([dec.update(packed.subarray(28)),dec.final()]).toString());}
  }
  save(){let key;if(existsSync(this.keyFile))key=readFileSync(this.keyFile);else{key=randomBytes(32);writeFileSync(this.keyFile,key,{mode:0o600,flag:'wx'});}const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv),encrypted=Buffer.concat([cipher.update(JSON.stringify(this.value)),cipher.final()]);writeFileSync(this.file+'.tmp',Buffer.concat([iv,cipher.getAuthTag(),encrypted]),{mode:0o600});renameSync(this.file+'.tmp',this.file);}
}

export class GoogleCalendar{
  constructor(dir,db,{port=4310,fetcher=fetch,clock=()=>Date.now()}={}){
    mkdirSync(dir,{recursive:true});this.db=db;this.port=port;this.fetcher=fetcher;this.clock=clock;this.vault=new Vault(dir);this.flows=new Map();this.running=false;this.timer=null;this.closed=false;this.retryAt=0;this.failures=0;this.tokenFlight=null;this.error='';
    this.store=connectDatabase(join(dir,'google-sync.sqlite'));
    this.store.exec(`CREATE TABLE IF NOT EXISTS meta(key TEXT PRIMARY KEY,value TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS links(calendar_id TEXT NOT NULL,local_id INTEGER NOT NULL,generation INTEGER DEFAULT 0,remote_id TEXT NOT NULL,hash TEXT DEFAULT '',state TEXT DEFAULT 'pending',last_sync TEXT DEFAULT '',PRIMARY KEY(calendar_id,local_id));`);
    this.store.prepare('INSERT OR IGNORE INTO meta VALUES(?,?)').run('installation',randomUUID());
    this.installation=this.store.prepare('SELECT value FROM meta WHERE key=?').get('installation').value;
  }
  get config(){return this.vault.value;}
  status(){const c=this.config,links=c.calendarId?this.store.prepare('SELECT * FROM links WHERE calendar_id=?').all(c.calendarId):[],fac=this.db.prepare('SELECT * FROM facilitators').all();
    let pending=0;for(const e of this.db.prepare('SELECT * FROM events').all()){const link=links.find(l=>l.local_id===e.id);if(canceled(e)&&!link)continue;const hash=sha(JSON.stringify(canceled(e)?{cancelled:true}:googleEvent(e,fac,this.installation)));if(!link||link.hash!==hash)pending++;}
    return {configured:Boolean(c.clientId&&c.clientSecret),clientId:c.clientId||'',redirectUri:c.redirectUri||`${process.env.MOKSHA_PUBLIC_ORIGIN||'http://127.0.0.1:'+this.port}/api/google/callback`,connected:Boolean(c.refreshToken),enabled:Boolean(c.refreshToken&&c.enabled),calendarName:c.calendarName||'',calendarUrl:c.calendarId?'https://calendar.google.com/calendar/u/0/r?cid='+encodeURIComponent(c.calendarId):'',lastSync:c.lastSync||'',error:this.error||c.error||'',running:this.running,pending,processed:links.filter(l=>l.hash).length,retryAt:this.retryAt?new Date(this.retryAt).toISOString():''};
  }
  configure(b,actor){if(this.config.refreshToken)fail('Desconecta Google antes de cambiar la configuración.');const clientId=String(b.clientId||'').trim(),clientSecret=String(b.clientSecret||this.config.clientSecret||'').trim(),redirectUri=String(b.redirectUri||`${process.env.MOKSHA_PUBLIC_ORIGIN||'http://127.0.0.1:'+this.port}/api/google/callback`).trim();
    if(!/^[\w.-]+\.apps\.googleusercontent\.com$/.test(clientId)||!clientSecret||clientSecret.length>500)fail('Indica el ID y el secreto del cliente OAuth de Google.');
    const allowed=process.env.MOKSHA_PUBLIC_ORIGIN?[process.env.MOKSHA_PUBLIC_ORIGIN.replace(/\/$/,'')+'/api/google/callback']:[`http://127.0.0.1:${this.port}/api/google/callback`,`http://localhost:${this.port}/api/google/callback`];
    if(!allowed.includes(redirectUri))fail('La dirección de retorno debe corresponder a la dirección HTTPS del CRM.');
    const changedClient=this.config.clientId!==clientId;this.vault.value={...this.config,clientId,clientSecret,redirectUri,...(changedClient?{calendarId:'',calendarName:''}:{})};this.vault.save();this.flows.clear();audit(this.db,actor,'configure_google','connection','','Configuró la conexión de Google Calendar',{mode:'real'});return this.status();
  }
  begin(auth,host){const c=this.config;if(!c.clientId||!c.clientSecret)fail('Primero configura el cliente OAuth de Google.');if(c.refreshToken)fail('Desconecta la cuenta actual antes de conectar otra.');if(this.running)fail('Espera a que termine la sincronización.',409);if(new URL(c.redirectUri).host!==host)fail('Abre el CRM desde '+new URL(c.redirectUri).origin+' antes de conectar Google.');
    for(const [key,f]of this.flows)if(f.expires<this.clock())this.flows.delete(key);
    const state=randomBytes(32).toString('base64url'),verifier=randomBytes(48).toString('base64url');
    this.flows.set(state,{verifier,csrf:auth.csrf,actor:auth.user,expires:this.clock()+600000,clientId:c.clientId,redirect:c.redirectUri});
    const params=new URLSearchParams({client_id:c.clientId,redirect_uri:c.redirectUri,response_type:'code',scope:GOOGLE_SCOPE,access_type:'offline',prompt:'consent',state,code_challenge:createHash('sha256').update(verifier).digest('base64url'),code_challenge_method:'S256'});
    return {url:'https://accounts.google.com/o/oauth2/v2/auth?'+params};
  }
  async request(url,options={}){let res;try{res=await this.fetcher(url,{...options,signal:AbortSignal.timeout(15000)});}catch{throw Object.assign(new Error('No se pudo comunicar con Google. Se reintentará automáticamente.'),{status:503});}let data={};try{data=await res.json();}catch{}
    if(!res.ok){const code=res.status,msg=code===401?'Google solicita volver a conectar la cuenta.':code===403?'Google no permitió la operación. Revisa que Calendar API esté habilitada y que tu cuenta esté autorizada.':code===429?'Google limitó temporalmente la sincronización. Se reintentará.':url===TOKEN&&data.error==='invalid_grant'?'El permiso de Google venció o fue revocado. Vuelve a conectar la cuenta.':'No se completó la operación con Google. Se conservarán los cambios para reintentarlos.';throw Object.assign(new Error(msg),{status:502,googleStatus:code,reauthorize:data.error==='invalid_grant'||code===401});}return data;
  }
  capture(params){const state=params.get('state'),flow=this.flows.get(state);if(!flow||flow.expires<this.clock()||flow.returned)fail('La autorización de Google venció. Inicia la conexión otra vez.',403);flow.returned=true;flow.params=new URLSearchParams(params);return state;}
  async complete(ticket,auth){const flow=this.flows.get(ticket);if(!flow?.returned)fail('Retorno de Google no válido.',403);return this.finish(flow.params,auth);}
  async finish(params,auth){const state=params.get('state'),flow=this.flows.get(state);this.flows.delete(state);
    if(!flow||flow.expires<this.clock()||flow.csrf!==auth.csrf||flow.clientId!==this.config.clientId)fail('La autorización de Google venció o no corresponde a esta sesión. Inicia la conexión otra vez.',403);
    if(params.get('error'))fail('No se autorizó Google Calendar. Puedes intentarlo de nuevo.');const code=params.get('code');if(!code)fail('Google no entregó un código de autorización.');
    const t=await this.request(TOKEN,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({code,client_id:this.config.clientId,client_secret:this.config.clientSecret,redirect_uri:flow.redirect,grant_type:'authorization_code',code_verifier:flow.verifier})});
    if(!t.refresh_token||!t.access_token)fail('Google no entregó permiso para sincronizar automáticamente. Conecta de nuevo.');
    if(t.scope&&!t.scope.split(' ').includes(GOOGLE_SCOPE))fail('Google no autorizó el acceso al calendario de Moksha.');
    // Calendar selection never touches the personal primary calendar.
    const headers={Authorization:'Bearer '+t.access_token,'Content-Type':'application/json'};let calendar=null;
    if(this.config.calendarId){try{calendar=await this.request(API+'/calendars/'+encodeURIComponent(this.config.calendarId),{headers});}catch(e){if(![403,404].includes(e.googleStatus))throw e;}}
    if(!calendar)calendar=await this.request(API+'/calendars',{method:'POST',headers,body:JSON.stringify({summary:'Moksha · Encuentros',timeZone:'America/Bogota',description:'Eventos y sesiones gestionados desde Moksha CRM.'})});
    if(!calendar.id)fail('No se pudo identificar el calendario creado por Google.');
    this.vault.value={...this.config,refreshToken:t.refresh_token,accessToken:t.access_token,expires:this.clock()+Number(t.expires_in||3600)*1000,calendarId:calendar.id,calendarName:calendar.summary||'Moksha · Encuentros',enabled:true,error:''};this.vault.save();this.flows.clear();this.error='';this.retryAt=0;this.failures=0;
    audit(this.db,flow.actor,'connect_google','connection','','Conectó Google Calendar para los encuentros de la base real',{mode:'real',calendar:calendar.summary});this.kick();return this.status();
  }
  async token(){if(this.config.accessToken&&this.config.expires>this.clock()+60000)return this.config.accessToken;if(this.tokenFlight)return this.tokenFlight;
    this.tokenFlight=(async()=>{const c=this.config,t=await this.request(TOKEN,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:c.clientId,client_secret:c.clientSecret,refresh_token:c.refreshToken,grant_type:'refresh_token'})});if(!t.access_token)fail('Google no renovó la autorización.');c.accessToken=t.access_token;c.expires=this.clock()+Number(t.expires_in||3600)*1000;if(t.refresh_token)c.refreshToken=t.refresh_token;this.vault.save();return t.access_token;})();try{return await this.tokenFlight;}finally{this.tokenFlight=null;}
  }
  async call(path,method='GET',data){const request=async()=>this.request(API+path,{method,headers:{Authorization:'Bearer '+await this.token(),'Content-Type':'application/json'},...(data?{body:JSON.stringify(data)}:{})});try{return await request();}catch(e){if(e.googleStatus!==401)throw e;this.config.expires=0;return request();}}
  remoteId(e,generation){return 'mk'+sha(this.installation+'|'+this.config.calendarId+'|'+e.id+'|'+generation);}
  saveLink(e,generation,remote,hash='',state='pending'){this.store.prepare(`INSERT INTO links(calendar_id,local_id,generation,remote_id,hash,state,last_sync) VALUES(?,?,?,?,?,?,?) ON CONFLICT(calendar_id,local_id) DO UPDATE SET generation=excluded.generation,remote_id=excluded.remote_id,hash=excluded.hash,state=excluded.state,last_sync=excluded.last_sync`).run(this.config.calendarId,e.id,generation,remote,hash,state,new Date(this.clock()).toISOString());}
  async put(e,payload,link){const base='/calendars/'+encodeURIComponent(this.config.calendarId)+'/events',suffix='?sendUpdates=none';let generation=link?.generation||0,remote=link?.remote_id||this.remoteId(e,generation);
    if(link?.state==='cancelled'){generation++;remote=this.remoteId(e,generation);link=null;}
    if(link?.hash){try{await this.call(base+'/'+remote+suffix,'PATCH',payload);return {generation,remote};}catch(err){if(![404,410].includes(err.googleStatus))throw err;generation++;remote=this.remoteId(e,generation);}}
    this.saveLink(e,generation,remote);
    try{await this.call(base+suffix,'POST',{id:remote,...payload});}catch(err){if(err.googleStatus!==409)throw err;const found=await this.call(base+'/'+remote);if(found.extendedProperties?.private?.mokshaInstallation!==this.installation||found.extendedProperties?.private?.mokshaEvent!==String(e.id))fail('El identificador del encuentro está ocupado por otro registro.');await this.call(base+'/'+remote+suffix,'PATCH',payload);}
    return {generation,remote};
  }
  kick(delay=50){if(this.closed||this.timer)return;this.timer=setTimeout(()=>{this.timer=null;void this.sync();},delay);this.timer.unref();}
  async sync(force=false){if(this.closed||this.running||!this.config.enabled||!this.config.refreshToken)return this.status();if(!force&&this.retryAt>this.clock())return this.status();this.running=true;let processed=0,failed=false;
    try{const fac=this.db.prepare('SELECT * FROM facilitators').all(),events=this.db.prepare('SELECT * FROM events ORDER BY start_time,id').all();
      for(const e of events){if(processed>=25)break;const link=this.store.prepare('SELECT * FROM links WHERE calendar_id=? AND local_id=?').get(this.config.calendarId,e.id);if(canceled(e)&&!link)continue;
        const payload=googleEvent(e,fac,this.installation),hash=sha(JSON.stringify(canceled(e)?{cancelled:true}:payload));if(link?.hash===hash)continue;
        if(canceled(e)){try{await this.call('/calendars/'+encodeURIComponent(this.config.calendarId)+'/events/'+link.remote_id+'?sendUpdates=none','DELETE');}catch(err){if(![404,410].includes(err.googleStatus))throw err;}this.saveLink(e,link.generation,link.remote_id,hash,'cancelled');}
        else{const saved=await this.put(e,payload,link);this.saveLink(e,saved.generation,saved.remote,hash,'synced');}
        audit(this.db,system,canceled(e)?'google_cancel':'google_sync','event',e.id,(canceled(e)?'Retiró de Google la fecha cancelada: ':'Sincronizó con Google: ')+e.title,{mode:'real'});processed++;
      }
      this.config.lastSync=new Date(this.clock()).toISOString();this.config.error='';this.error='';this.retryAt=0;this.failures=0;this.vault.save();
    }catch(err){failed=true;this.error=err.status?err.message:'No se completó la sincronización. Se reintentará automáticamente.';this.config.error=this.error;this.failures++;this.retryAt=this.clock()+Math.min(900000,30000*2**Math.min(this.failures-1,5));if(err.reauthorize)this.config.enabled=false;this.vault.save();if(this.failures===1)audit(this.db,system,'google_sync_failed','connection','',this.error,{mode:'real'});
    }finally{this.running=false;}
    if(!failed&&processed===25)this.kick(1000);return this.status();
  }
  pause(enabled,actor){if(this.running)fail('Espera a que termine la sincronización.',409);if(!this.config.refreshToken)fail('Conecta Google primero.');this.config.enabled=Boolean(enabled);this.vault.save();audit(this.db,actor,enabled?'resume_google':'pause_google','connection','',enabled?'Reanudó Google Calendar':'Pausó Google Calendar',{mode:'real'});if(enabled){this.retryAt=0;this.kick();}return this.status();}
  async disconnect(actor){if(this.running)fail('Espera a que termine la sincronización.',409);const c=this.config;if(c.refreshToken){try{await this.request('https://oauth2.googleapis.com/revoke',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({token:c.refreshToken})});}catch(e){if(![400,404].includes(e.googleStatus))throw e;}}delete c.refreshToken;delete c.accessToken;delete c.expires;c.enabled=false;c.error='';this.error='';this.retryAt=0;this.flows.clear();this.vault.save();audit(this.db,actor,'disconnect_google','connection','','Desconectó Google Calendar; conservó el calendario existente',{mode:'real'});return this.status();}
  close(){this.closed=true;clearTimeout(this.timer);if(!this.running)this.store.close();}
}
