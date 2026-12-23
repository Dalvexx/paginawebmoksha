import {publicMedia,privateMedia,linkedMedia,initEditorial,editorialList,editorialGet,editorialSave,editorialAction,editorialHistory,profileList,profileSave} from './editorial.mjs';
import {clientHistory} from './client-history.mjs';
import {removeEvent,setSeriesActive,removedEvent} from './lifecycle.mjs';
import {saveCatalog,setCatalogActive} from './catalog.mjs';
import {initMeditaWaitlist,registerMedita,completeMedita,listMeditaWaitlist} from './medita-waitlist.mjs';
import http from 'node:http';
import {readFileSync,mkdirSync} from 'node:fs';
import {dirname,join,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {editAssignedTicket,reconcileTickets,saveService,savePlan,assignTicket,addCompanion} from './services.mjs';
import {openDatabase,getState,saveClient,saveEvent,enroll,addPayment,updateEnrollment,saveTicket,required,fail,transaction} from './db.mjs';
import {openAuth,needsSetup,createUser,editUser,listUsers,login,session,logout,requireAdmin,checkCsrf,cookie} from './auth.mjs';
import {audit} from './audit.mjs';
import {editPayment,moveEnrollment,removeEnrollment,restoreEnrollment} from './finance.mjs';
import {generateSessions,maintainClosures,saveExperience,saveSeries,saveTemplate,guardLocked,refund,forfeit,automaticEnrollment,saveFacilitator} from './programming.mjs';
import {accountingReport,maintainStatements,statementList,saveStatement,saveAccountingEntry,voidAccountingEntry,statementHTML} from './accounting.mjs';
import {GoogleCalendar} from './google-calendar.mjs';
import {publicExperience,previewHTML} from './public-preview.mjs';
import {timingSafeEqual} from 'node:crypto';
import {botClient,botReservation,initPlatform,seedPlatformContent,hasCrmAccess,listPlatformUsers,createEditor,setGrants,loginSite,siteSession,updateSiteAccount,logoutSite,listPublicEvents,listPublicWeekly,publicEvent,setPublication,submitRequest,listRequests,decideRequest,listContent,getContent,saveContent,publishContent} from './platform.mjs';
import {saveAccess,describeAccess,crmUser,checkSection,checkRoute,visibleState,verifySongs} from './permissions.mjs';
const root=dirname(fileURLToPath(import.meta.url)),dataDir=process.env.MOKSHA_DATA_DIR||join(root,'..','..','.local-data','cmr');
mkdirSync(dataDir,{recursive:true});
const realPath=join(dataDir,'moksha.sqlite');
const real=openDatabase(realPath);
const authDB=openAuth(join(dataDir,'access.sqlite'));
initPlatform(authDB,real);
seedPlatformContent(real,JSON.parse(readFileSync(join(root,'migration','site-content.json'),'utf8')));
initEditorial(real);
if(process.env.MOKSHA_DB!=='mysql')initMeditaWaitlist(real);
authDB.prepare('ATTACH DATABASE ? AS real_data').run(realPath);
const PORT=Number(process.env.PORT||4310);
const publicOrigin=process.env.MOKSHA_PUBLIC_ORIGIN?.replace(/\/$/,'')||'';
const platformKey=process.env.MOKSHA_PLATFORM_SERVICE_KEY||'';
function checkPlatformKey(req){const supplied=req.headers['x-moksha-platform-key'];if(platformKey.length<32||typeof supplied!=='string'||supplied.length!==platformKey.length||!timingSafeEqual(Buffer.from(supplied),Buffer.from(platformKey)))fail('Servicio no autorizado.',403);}
if(publicOrigin){const parsed=new URL(publicOrigin);if(parsed.protocol!=='https:'||parsed.origin!==publicOrigin)throw new Error('MOKSHA_PUBLIC_ORIGIN debe ser una dirección HTTPS sin ruta, por ejemplo https://crm.ejemplo.com.');}
const google=new GoogleCalendar(dataDir,real,{port:PORT});google.kick();
function maintenance(){generateSessions(real);reconcileTickets(real);maintainClosures(real,new Date(),'real');maintainStatements(real);}
maintenance();const maintenanceTimer=setInterval(()=>{try{maintenance();google.kick();}catch(err){console.error('No se completó el mantenimiento del calendario:',err.message);}},60000);maintenanceTimer.unref();
function json(res,code,value){res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(value));}
async function body(req){let data='';for await(const chunk of req){data+=chunk;if(Buffer.byteLength(data)>5_000_000)fail('El archivo supera 5 MB.',413);}try{return JSON.parse(data||'{}');}catch{fail('Formato JSON no válido.');}}
function csvCell(v){if(typeof v==='number')return String(v);let s=String(v??'');if(/^[=+@\-\t\r]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';}
const pageLabels={dashboard:'Resumen',calendar:'Calendario',events:'Programaciones',closing:'Pendientes de cierre',event:'Detalle de evento',clients:'Clientes',medita:'Lista de espera · Medita con Moksha',client:'Perfil de cliente',facilitator:'Perfil de facilitador',tickets:'Tiqueteras',services:'Servicios',accounting:'Contabilidad',analytics:'Analítica',reminders:'Recordatorios',settings:'Ajustes',users:'Usuarios',activity:'Historial de actividad'};
function history(user,url){
  const offset=Math.max(0,Math.floor(Number(url.searchParams.get('offset'))||0)),limit=50;
  const union="SELECT *, 'acceso' AS source FROM main.activity_log UNION ALL SELECT *, 'real' AS source FROM real_data.activity_log";
  const conditions=[],args=[];
  if(user.role!=='admin'){conditions.push('actor_key=?');args.push(user.audit_key);}
  else if(url.searchParams.get('user')){conditions.push('actor_id=?');args.push(Number(url.searchParams.get('user')));}
  const from=url.searchParams.get('from'),to=url.searchParams.get('to'),q=url.searchParams.get('q');
  if(from&&/^\d{4}-\d{2}-\d{2}$/.test(from)){conditions.push('created_at>=?');args.push(from+'T05:00:00.000Z');}
  if(to&&/^\d{4}-\d{2}-\d{2}$/.test(to)){const d=new Date(to+'T05:00:00Z');d.setDate(d.getDate()+1);conditions.push('created_at<?');args.push(d.toISOString());}
  if(q){conditions.push('(summary LIKE ? OR actor_name LIKE ? OR actor_username LIKE ?)');const term='%'+q.slice(0,120)+'%';args.push(term,term,term);}
  const where=conditions.length?' WHERE '+conditions.join(' AND '):'';
  return {items:authDB.prepare(`SELECT * FROM (${union}) AS history_records${where} ORDER BY created_at DESC,source,id DESC LIMIT ? OFFSET ?`).all(...args,limit,offset),total:authDB.prepare(`SELECT COUNT(*) n FROM (${union}) AS history_records${where}`).get(...args).n,offset,limit};
}
function changed(before,after){return Object.keys(after||{}).filter(k=>k!=='id'&&String(before?.[k]??'')!==String(after[k]??''));}
const server=http.createServer(async(req,res)=>{
  let auth=null,db=null,p='';
  try{
    const host=req.headers.host||'';
    const localHosts=[`127.0.0.1:${PORT}`,`localhost:${PORT}`];
    if(!localHosts.includes(host)&&(!publicOrigin||host!==new URL(publicOrigin).host))return json(res,403,{error:'Host no autorizado.'});
    if(req.headers.origin&&req.headers.origin!==(localHosts.includes(host)?'http://'+host:publicOrigin))return json(res,403,{error:'Origen no autorizado.'});
    const url=new URL(req.url,'http://'+host);p=url.pathname;db=real;
    const mode='real';
    if(p==='/api/health'&&req.method==='GET')return json(res,200,{service:'moksha-crm',version:'0.10.0',database:process.env.MOKSHA_DB==='mysql'?'mysql':'sqlite'});
    if(p.startsWith('/api/platform/internal/')){
      checkPlatformKey(req);
      if(p==='/api/platform/internal/health'&&req.method==='GET'){real.prepare('SELECT 1').get();return json(res,200,{service:'moksha-crm',ready:true});}
      const b=['POST','PUT'].includes(req.method)?await body(req):{};
      if(p.startsWith('/api/platform/internal/medita-waitlist/')&&req.method==='POST'){
        try{
          if(p.endsWith('/register'))return json(res,200,registerMedita(real,b));
          if(p.endsWith('/details'))return json(res,200,completeMedita(real,b));
        }catch(error){return json(res,error.status||503,{error:error.status?error.message:'No pudimos guardar el registro. Intenta de nuevo.'});}
      }
      if(p==='/api/platform/internal/login'&&req.method==='POST')return json(res,200,await loginSite(authDB,b,String(b.address||req.socket.remoteAddress||'local').slice(0,100)));
      if(p==='/api/platform/internal/session'&&req.method==='POST'){const s=siteSession(authDB,b.token);return json(res,s?200:401,s?{user:s.user,csrf:s.csrf,expiresAt:s.expiresAt,remembered:s.remembered}:{error:'Sesión vencida.'});}
      if(p==='/api/platform/internal/logout'&&req.method==='POST'){const s=siteSession(authDB,b.token);if(s&&req.headers['x-moksha-site-csrf']!==s.csrf)fail('Sesión distinta. Recarga la página.',403);if(s)logoutSite(authDB,s);return json(res,200,{ok:true});}
      if(p==='/api/platform/internal/events'&&req.method==='GET')return json(res,200,{data:listPublicEvents(real)});
      if(p==='/api/platform/internal/weekly'&&req.method==='GET')return json(res,200,{data:listPublicWeekly(real)});
      if(/^\/api\/platform\/internal\/events\/\d+$/.test(p)&&req.method==='GET')return json(res,200,publicEvent(real,p.split('/')[5]));
      if(p==='/api/platform/internal/bot/client'&&req.method==='GET')return json(res,200,{client:botClient(real,url.searchParams.get('phone')||'')});
      if(/^\/api\/platform\/internal\/bot\/events\/\d+\/reservations$/.test(p)&&req.method==='POST')return json(res,201,botReservation(real,p.split('/')[6],b));
      if(/^\/api\/platform\/internal\/events\/\d+\/requests$/.test(p)&&req.method==='POST')return json(res,201,submitRequest(real,p.split('/')[5],b,String(b.address||req.socket.remoteAddress||'local'),platformKey));
      if(/^\/api\/platform\/internal\/content\/(blog|music)$/.test(p)&&req.method==='GET'){
        const kind=p.split('/')[5],rows=listContent(real,kind);
        return json(res,200,{data:kind==='music'?verifySongs(real,authDB,rows):rows});
      }
      if(/^\/api\/platform\/internal\/content\/(blog|music)\/[a-z0-9-]+$/.test(p)&&req.method==='GET'){
        const kind=p.split('/')[5],item=getContent(real,kind,p.split('/')[6]);
        if(kind==='music')verifySongs(real,authDB,[item]);
        return json(res,200,item);
      }
      if(p==='/api/platform/internal/media-public'&&req.method==='GET')return json(res,200,{allowed:publicMedia(real,url.searchParams.get('url')||'INVALID')});
      const s=siteSession(authDB,req.headers['x-moksha-site-session']);if(!s)fail('Ingresa al panel editorial.',401);
      if(['POST','PUT'].includes(req.method)&&req.headers['x-moksha-site-csrf']!==s.csrf)fail('La sesión no permite esta solicitud.',403);
      if(p==='/api/platform/internal/editor/account'&&req.method==='POST')return json(res,200,updateSiteAccount(authDB,s,b));
      if(p==='/api/platform/internal/editor/media-access'&&req.method==='GET')return json(res,200,{allowed:privateMedia(real,authDB,s.user,url.searchParams.get('url')||'INVALID'),linked:linkedMedia(real,url.searchParams.get('url')||'INVALID')});
      if(p==='/api/platform/internal/editor/users'&&req.method==='GET'){if(!s.user.grants.includes('site.admin'))fail('Sin permiso.',403);return json(res,200,{data:listPlatformUsers(authDB)});}
      if(p==='/api/platform/internal/editor/profiles'){if(!s.user.grants.some(x=>['site.admin','music.edit','music.publish'].includes(x)))fail('Sin permiso.',403);return json(res,req.method==='POST'?201:200,req.method==='POST'?profileSave(real,authDB,s.user,b):{data:profileList(real,url.searchParams.get('q')||'',false,authDB,s.user)});}
      const route=p.match(/^\/api\/platform\/internal\/editor\/(blog|music)(?:\/([a-z0-9-]+))?(?:\/(submit|return|publish|unpublish|assign|history|restore|delete))?$/);
      if(route){const [,kind,slug,action]=route;if(req.method==='GET'&&action==='history')return json(res,200,editorialHistory(real,authDB,s.user,kind,slug));if(req.method==='GET')return json(res,200,slug?editorialGet(real,authDB,s.user,kind,slug):editorialList(real,authDB,s.user,kind,Object.fromEntries(url.searchParams)));if(req.method==='PUT'&&!action)return json(res,200,editorialSave(real,authDB,s.user,kind,slug,b));if(req.method==='POST'&&action)return json(res,200,editorialAction(real,authDB,s.user,kind,slug,action,b));}
      fail('Ruta de plataforma no encontrada.',404);
    }
    auth=session(authDB,req);
    if(auth&&!hasCrmAccess(authDB,auth.user))auth=null;
    if(auth)auth.user=crmUser(authDB,auth.user);
    if(p==='/api/auth/me'&&req.method==='GET')return json(res,200,{user:auth?.user||null,csrf:auth?.csrf||null,needsSetup:needsSetup(authDB)});
    if(p==='/api/auth/setup'&&req.method==='POST'){
      if(process.env.MOKSHA_SETUP_DISABLED==='1')fail('El administrador inicial se crea desde la consola de instalación.',403);
      if(req.headers['x-moksha-request']!=='local')fail('Solicitud no autorizada.',403);
      const b=await body(req);const user=await createUser(authDB,b,null,true);return json(res,201,{user,message:'Administrador creado. Ingresa con tu usuario y contraseña.'});
    }
    if(p==='/api/auth/login'&&req.method==='POST'){
      if(req.headers['x-moksha-request']!=='local')fail('Solicitud no autorizada.',403);
      const result=await login(authDB,await body(req),req.socket.remoteAddress||'local');if(!hasCrmAccess(authDB,result.user)){const s=session(authDB,{headers:{cookie:'moksha_session='+result.token}});if(s)logout(authDB,s);fail('Esta cuenta solo tiene acceso al editor de la web.',403);}res.setHeader('Set-Cookie',cookie(result.token));return json(res,200,{user:crmUser(authDB,result.user),csrf:result.csrf});
    }
    if(p==='/api/google/callback'&&req.method==='GET'){
      const ticket=google.capture(url.searchParams);
      res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; frame-ancestors 'none'"});
      return res.end(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Conectando Google · Moksha</title><link rel="stylesheet" href="/styles.css"><script src="/google-callback.js" defer></script></head><body data-ticket="${ticket}"><main class="panel"><h1>Google Calendar</h1><p id="google-result">Completando la conexión…</p><a class="btn primary" href="/#settings">Volver a ajustes</a></main></body></html>`);
    }
    if(p.startsWith('/api/')){
      if(!auth)fail('Ingresa con tu usuario y contraseña para continuar.',401);
      if(['POST','PUT','PATCH','DELETE'].includes(req.method)){
        if(req.headers['x-moksha-request']!=='local')fail('Solicitud no autorizada.',403);checkCsrf(auth,req);
      }
    }
    if(auth)checkRoute(auth.user,p,req.method,real);
    if(p.startsWith('/api/google/')){
      requireAdmin(auth.user);
      if(p==='/api/google/status'&&req.method==='GET')return json(res,200,google.status());
      if(req.method==='POST'){
        const b=await body(req);
        if(p==='/api/google/config')return json(res,200,google.configure(b,auth.user));
        if(p==='/api/google/connect')return json(res,200,google.begin(auth,host));
        if(p==='/api/google/complete')return json(res,200,await google.complete(b.ticket,auth));
        if(p==='/api/google/sync'){audit(real,auth.user,'request_google_sync','connection','','Solicitó sincronizar Google Calendar',{mode:'real'});return json(res,200,await google.sync(true));}
        if(p==='/api/google/pause')return json(res,200,google.pause(b.enabled===true,auth.user));
        if(p==='/api/google/disconnect')return json(res,200,await google.disconnect(auth.user));
      }
      fail('Ruta de Google no encontrada.',404);
    }
    if(p==='/api/auth/logout'&&req.method==='POST'){logout(authDB,auth);res.setHeader('Set-Cookie',cookie('',true));return json(res,200,{ok:true});}
    if(p==='/api/users'&&req.method==='GET'){
      if(auth.user.permissions?.includes('users'))return json(res,200,{users:listUsers(authDB).map(({id,name,role,active})=>({id,name,role,active}))});
      requireAdmin(auth.user);return json(res,200,{users:listUsers(authDB).map(user=>describeAccess(authDB,user)),profiles:real.prepare('SELECT id,name FROM music_profiles ORDER BY name').all()});}
    if(p==='/api/users'&&req.method==='POST'){requireAdmin(auth.user);const b=await body(req);
      return json(res,201,{user:await createUser(authDB,b,auth.user,false,false,u=>saveAccess(authDB,real,auth.user,u,b.access))});}
    if(/^\/api\/users\/\d+$/.test(p)&&req.method==='PUT'){requireAdmin(auth.user);const b=await body(req);
      return json(res,200,{user:await editUser(authDB,p.split('/')[3],b,auth.user,u=>saveAccess(authDB,real,auth.user,u,b.access))});}
    if(p==='/api/platform/accounts'&&req.method==='GET'){requireAdmin(auth.user);return json(res,200,{users:listPlatformUsers(authDB)});}
    if(p==='/api/platform/accounts'&&req.method==='POST'){requireAdmin(auth.user);return json(res,201,{user:await createEditor(authDB,await body(req),auth.user)});}
    if(/^\/api\/platform\/accounts\/\d+\/grants$/.test(p)&&req.method==='PUT'){requireAdmin(auth.user);return json(res,200,{grants:setGrants(authDB,p.split('/')[4],(await body(req)).grants,auth.user)});}
    if(p==='/api/platform/publications'&&req.method==='GET'){return json(res,200,{data:real.prepare('SELECT event_id,published_at FROM event_publications ORDER BY published_at DESC').all()});}
    if(/^\/api\/platform\/events\/\d+\/(publish|unpublish)$/.test(p)&&req.method==='POST')return json(res,200,setPublication(real,p.split('/')[4],p.endsWith('/publish'),auth.user));
    if(p==='/api/platform/requests'&&req.method==='GET')return json(res,200,{data:listRequests(real)});
    if(/^\/api\/platform\/requests\/\d+\/(approve|reject)$/.test(p)&&req.method==='POST'){const b=await body(req);return json(res,200,decideRequest(real,p.split('/')[4],p.endsWith('/approve')?'approved':'rejected',auth.user,b.client_id));}
    if(p==='/api/activity'&&req.method==='GET')return json(res,200,history(auth.user,url));
    if(p==='/api/activity/view'&&req.method==='POST'){
      const b=await body(req);if(!pageLabels[b.page])fail('Página no válida.');
      if(b.page==='users'&&!auth.user.permissions?.includes('users'))requireAdmin(auth.user);
      if(b.page==='event')checkSection(auth.user,'calendar','events');
      else checkSection(auth.user,({client:'clients',facilitator:'events'})[b.page]||b.page);
      let summary='Consultó '+pageLabels[b.page],entityId='';
      if(['event','client','facilitator'].includes(b.page)){const table=b.page==='event'?'events':b.page==='facilitator'?'facilitators':'clients',row=db.prepare(`SELECT * FROM ${table} WHERE id=?`).get(Number(b.id));if(!row)fail('El registro no existe.',404);entityId=row.id;summary=`Consultó ${b.page==='event'?'el evento':'el perfil de'} ${row.title||row.name}`;}
      audit(db,auth.user,'view',b.page,entityId,summary,{mode});return json(res,200,{ok:true});
    }
    if(/^\/api\/clients\/\d+\/history$/.test(p)&&req.method==='GET'){
      const history=clientHistory(db,Number(p.split('/')[3]));
      return json(res,200,auth.user.permissions&&!auth.user.permissions.includes('accounting')?history.filter(item=>['client','attendance'].includes(item.entity)):history);
    }
    if(p==='/api/medita-waitlist'&&req.method==='GET')return json(res,200,listMeditaWaitlist(real,Object.fromEntries(url.searchParams)));
    if(p==='/api/state'&&req.method==='GET'){generateSessions(db,new Date(),url.searchParams.get('through')||'');reconcileTickets(db);maintainClosures(db,new Date(),mode);maintainStatements(db);if(db===real)google.kick();const current=getState(db);current.events=current.events.filter(e=>!current.settings['removedEvent:'+e.id]);return json(res,200,visibleState({...current,monthly_statements:statementList(db),mode},auth.user));}
    if(p==='/api/accounting/report'&&req.method==='GET'){maintainStatements(db);return json(res,200,{...accountingReport(db,Object.fromEntries(url.searchParams)),statements:statementList(db)});}
    if(p==='/api/accounting/movements.csv'&&req.method==='GET'){const report=accountingReport(db,Object.fromEntries(url.searchParams));audit(db,auth.user,'export_accounting','accounting','',`Exportó movimientos de ${report.start||'todos los periodos'}`,{mode,filters:report.filters});res.writeHead(200,{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="Moksha-movimientos.csv"'});return res.end('\uFEFF'+[['Fecha','Descripción','Encuentro','Medio','Responsable','Digitado por','Entrada COP','Salida COP','Saldo COP','Categoría','Referencia'],...report.rows.map(e=>[e.date,e.description,e.event,e.method,e.responsible,e.actor,Math.max(0,e.amount),Math.max(0,-e.amount),e.balance,e.category,e.reference])].map(r=>r.map(csvCell).join(';')).join('\r\n'));}
    if(/^\/api\/accounting\/statements\/\d+$/.test(p)&&req.method==='GET'){const statement=db.prepare('SELECT * FROM monthly_statements WHERE id=?').get(Number(p.split('/')[4]));if(!statement)fail('Extracto no encontrado.',404);audit(db,auth.user,'view_statement','statement',statement.id,'Consultó el extracto '+statement.month+' · v'+statement.version,{mode});return json(res,200,{...statement,snapshot:JSON.parse(statement.snapshot_json)});}
    if(/^\/statement\/\d+$/.test(p)&&req.method==='GET'){if(!auth){res.writeHead(302,{Location:'/#accounting'});return res.end();}const statement=db.prepare('SELECT * FROM monthly_statements WHERE id=?').get(Number(p.split('/')[2]));if(!statement)fail('Extracto no encontrado.',404);audit(db,auth.user,'print_statement','statement',statement.id,'Abrió el extracto imprimible '+statement.month+' · v'+statement.version,{mode});res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Content-Security-Policy':"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; script-src 'self'; frame-ancestors 'none'"});return res.end(statementHTML(statement,readFileSync(join(root,'public','moksha-logo.png')).toString('base64')));}
    if(/^\/api\/public-preview\/\d+$/.test(p)&&req.method==='GET')return json(res,200,publicExperience(db,p.split('/')[3]));
    if(/^\/preview\/event\/\d+$/.test(p)&&req.method==='GET'){
      if(!auth){res.writeHead(302,{Location:'/#dashboard'});return res.end();}
      audit(db,auth.user,'preview','event',p.split('/')[3],'Consultó la vista previa de la página web',{mode});
      res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Content-Security-Policy':"default-src 'self'; style-src 'self'; img-src 'self'; frame-ancestors 'none'"});return res.end(previewHTML(publicExperience(db,p.split('/')[3]),mode));
    }
    if(p==='/api/backup'&&req.method==='GET'){
      requireAdmin(auth.user);audit(db,auth.user,'export_backup','backup','',`Descargó un respaldo de la base ${mode}`,{mode});
      res.setHeader('Content-Disposition','attachment; filename="moksha-respaldo.json"');return json(res,200,{format:'moksha-backup-v1',exported_at:new Date().toISOString(),mode,...getState(db),activity_log:db.prepare('SELECT * FROM activity_log').all(),legacy_archive:db.prepare('SELECT * FROM legacy_archive').all()});
    }
    if(p==='/api/accounting.csv'&&req.method==='GET'){
      const s=getState(db),start=url.searchParams.get('start')||'',end=url.searchParams.get('end')||'9999';
      const ledger=[...s.payments.map(p=>({...p,direction:'Abono'})),...s.refunds.map(r=>({...r,id:'refund-'+r.id,direction:'Devolución',amount:-r.amount,note:r.reason,recorded_by:r.actor_name,event_id_at_payment:r.event_id_at_refund}))];
      const rows=ledger.filter(r=>r.date>=start&&r.date<=end).sort((a,b)=>a.date.localeCompare(b.date)).map(r=>{const en=s.enrollments.find(e=>e.id===r.enrollment_id),ev=s.events.find(e=>e.id===en.event_id),origin=s.events.find(e=>e.id===r.event_id_at_payment),c=s.clients.find(c=>c.id===en.client_id);return[r.direction,r.date,c.name,ev.title,origin?.title||ev.title,r.amount,r.method,r.responsible||'Sin identificar (histórico)',r.recorded_by||'Sin identificar (histórico)',r.updated_by||'',r.updated_at||'',s.payment_revisions.filter(x=>x.payment_id===r.id).length,en.base_price,en.price,en.ticket_id?0:Math.max(0,en.base_price-en.price),en.price_responsible||'Sin identificar (histórico)',en.price_reason,en.status==='removed'?'Retirado':'Activo',en.settlement,r.note];});
      audit(db,auth.user,'export_csv','accounting','',`Exportó ${rows.length} abonos a CSV`,{from:start,to:end,mode});
      res.writeHead(200,{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="moksha-abonos.csv"'});return res.end('\uFEFF'+[['Movimiento','Fecha','Cliente','Evento actual','Evento al recibir el pago','Abono COP','Medio','Recibido por','Digitado por','Última corrección por','Última corrección fecha','Correcciones','Precio base COP','Acordado COP','Descuento COP','Responsable valor','Motivo valor','Inscripción','Decisión de cierre','Nota'],...rows].map(r=>r.map(csvCell).join(';')).join('\r\n'));
    }
    if(p.startsWith('/api/')&&['POST','PUT','PATCH','DELETE'].includes(req.method)){
      const b=await body(req),id=p.split('/')[3];
      const result=transaction(db,()=>{
        let result,table,entity,action,description,before=null,details={mode};
        if(/^\/api\/events\/\d+$/.test(p)&&removedEvent(db,id))fail('Este encuentro fue eliminado.',409);
        guardLocked(db,p,b,auth.user,mode);
        if(/^\/api\/events\/\d+$/.test(p)&&req.method==='DELETE')return removeEvent(db,id,b,auth.user);
        if(/^\/api\/series\/\d+\/active$/.test(p)&&req.method==='POST')return setSeriesActive(db,id,b,auth.user);
        if(/^\/api\/tickets\/\d+$/.test(p)&&req.method==='PUT')return {id:editAssignedTicket(db,id,b,auth.user)};
        if(p==='/api/services'&&req.method==='POST')return {id:saveService(db,b,null,auth.user)};
        if(/^\/api\/services\/\d+$/.test(p)&&['PUT','DELETE'].includes(req.method))return {id:saveService(db,req.method==='DELETE'?{active:false}:b,id,auth.user)};
        if(p==='/api/ticket-plans'&&req.method==='POST')return {id:savePlan(db,b,null,auth.user)};
        if(/^\/api\/ticket-plans\/\d+$/.test(p)&&['PUT','DELETE'].includes(req.method))return {id:savePlan(db,req.method==='DELETE'?{active:false}:b,id,auth.user)};
        if(/^\/api\/enrollments\/\d+\/companion$/.test(p)&&req.method==='POST')return {id:addCompanion(db,id,b.client_id,auth.user)};
        if(p==='/api/catalog'&&req.method==='POST'){result={id:saveCatalog(db,b)};table='activity_catalog';entity='catalog';action='create_catalog';description='Creó la etiqueta';}
        else if(/^\/api\/catalog\/\d+$/.test(p)&&req.method==='PUT'){before=db.prepare('SELECT * FROM activity_catalog WHERE id=?').get(Number(id));result={id:saveCatalog(db,b,id)};table='activity_catalog';entity='catalog';action='edit_catalog';description='Editó la etiqueta';}
        else if(/^\/api\/catalog\/\d+\/active$/.test(p)&&req.method==='POST'){before=db.prepare('SELECT * FROM activity_catalog WHERE id=?').get(Number(id));result={id:setCatalogActive(db,id,b.active===true)};table='activity_catalog';entity='catalog';action=b.active===true?'restore_catalog':'retire_catalog';description=b.active===true?'Restauró la etiqueta':'Retiró la etiqueta';}
        else if(p==='/api/accounting/statements'&&req.method==='POST'){const saved=saveStatement(db,b.month,auth.user,required(b.reason,'Motivo del cierre o nueva versión'));return {id:saved};}
        else if(p==='/api/accounting-entries'&&req.method==='POST'){result={id:saveAccountingEntry(db,b,null,auth.user)};table='accounting_entries';entity='accounting_entry';action='create_accounting_entry';description='Registró un movimiento contable';}
        else if(/^\/api\/accounting-entries\/\d+$/.test(p)&&req.method==='PUT'){before=db.prepare('SELECT * FROM accounting_entries WHERE id=?').get(Number(id));result={id:saveAccountingEntry(db,b,id,auth.user)};table='accounting_entries';entity='accounting_entry';action='edit_accounting_entry';description='Corrigió un movimiento contable';details.reason=b.reason;}
        else if(/^\/api\/accounting-entries\/\d+\/void$/.test(p)&&req.method==='POST'){before=db.prepare('SELECT * FROM accounting_entries WHERE id=?').get(Number(id));result={id:voidAccountingEntry(db,b,id,auth.user)};table='accounting_entries';entity='accounting_entry';action='void_accounting_entry';description='Anuló un movimiento contable';details.reason=b.reason;}
        else if(p==='/api/clients'&&req.method==='POST'){result={id:saveClient(db,b)};table='clients';entity='client';action='create_client';description='Creó el perfil de';}
        else if(/^\/api\/clients\/\d+$/.test(p)&&req.method==='PUT'){before=db.prepare('SELECT * FROM clients WHERE id=?').get(Number(id));result={id:saveClient(db,b,id)};table='clients';entity='client';action='update_client';description='Actualizó el perfil de';}
        else if(p==='/api/events'&&req.method==='POST'){result={id:b.kind?saveExperience(db,b):saveEvent(db,b)};table='events';entity='event';action='create_event';description='Creó el evento';}
        else if(/^\/api\/events\/\d+$/.test(p)&&req.method==='PUT'){before=db.prepare('SELECT * FROM events WHERE id=?').get(Number(id));result={id:b.kind?saveExperience(db,b,id,true):saveEvent(db,b,id)};table='events';entity='event';action='update_event';description='Actualizó esta fecha de';}
        else if(p==='/api/series'&&req.method==='POST'){result={id:saveSeries(db,b,null,new Date(),auth.user),series:true};table='session_series';entity='series';action='create_series';description='Creó la programación semanal';}
        else if(/^\/api\/series\/\d+$/.test(p)&&req.method==='PUT'){before=db.prepare('SELECT * FROM session_series WHERE id=?').get(Number(id));result={id:saveSeries(db,b,id,new Date(),auth.user),series:true};table='session_series';entity='series';action='update_series';description='Actualizó las próximas fechas de';}
        else if(p==='/api/templates'&&req.method==='POST'){result={id:saveTemplate(db,b)};table='event_templates';entity='template';action='create_template';description='Creó la plantilla';}
        else if(/^\/api\/templates\/\d+$/.test(p)&&req.method==='PUT'){before=db.prepare('SELECT * FROM event_templates WHERE id=?').get(Number(id));result={id:saveTemplate(db,b,id)};table='event_templates';entity='template';action='update_template';description='Actualizó la plantilla';}
        else if(/^\/api\/templates\/\d+$/.test(p)&&req.method==='DELETE'){before=db.prepare('SELECT * FROM event_templates WHERE id=?').get(Number(id));if(!before)fail('Plantilla no encontrada.',404);db.prepare('DELETE FROM event_templates WHERE id=?').run(Number(id));result={id:Number(id)};entity='template';action='delete_template';description='Eliminó la plantilla '+before.name;details.before=before;}
        else if(p==='/api/contraindications'&&req.method==='POST'){result={id:Number(db.prepare('INSERT INTO contraindication_options(label) VALUES(?)').run(required(b.label,'Nombre de la contraindicación')).lastInsertRowid)};table='contraindication_options';entity='catalog';action='create_contraindication';description='Añadió la opción';}
        else if(p==='/api/facilitators'&&req.method==='POST'){result={id:saveFacilitator(db,b)};table='facilitators';entity='facilitator';action='create_facilitator';description='Creó el perfil del facilitador';}
        else if(/^\/api\/facilitators\/\d+$/.test(p)&&req.method==='PUT'){before=db.prepare('SELECT * FROM facilitators WHERE id=?').get(Number(id));if(!before)fail('Facilitador no encontrado.',404);result={id:saveFacilitator(db,b,id)};table='facilitators';entity='facilitator';action='update_facilitator';description='Actualizó el facilitador';}
        else if(p==='/api/enrollments'&&req.method==='POST'){result={id:b.automatic?automaticEnrollment(db,b,auth.user):enroll(db,b,auth.user)};table='enrollments';entity='enrollment';action='enroll';description='Inscribió a';}
        else if(/^\/api\/enrollments\/\d+\/move$/.test(p)&&req.method==='POST'){before=db.prepare('SELECT * FROM enrollments WHERE id=?').get(Number(id));result={id:moveEnrollment(db,b,id,auth.user)};table='enrollments';entity='enrollment';action='move_enrollment';description='Trasladó a';details.reason=b.reason;}
        else if(/^\/api\/enrollments\/\d+\/remove$/.test(p)&&req.method==='POST'){before=db.prepare('SELECT * FROM enrollments WHERE id=?').get(Number(id));result={id:removeEnrollment(db,b,id,auth.user)};table='enrollments';entity='enrollment';action='remove_enrollment';description='Retiró del evento a';details.reason=b.reason;}
        else if(/^\/api\/enrollments\/\d+\/restore$/.test(p)&&req.method==='POST'){before=db.prepare('SELECT * FROM enrollments WHERE id=?').get(Number(id));result={id:restoreEnrollment(db,b,id,auth.user)};table='enrollments';entity='enrollment';action='restore_enrollment';description='Restauró en el evento a';details.reason=b.reason;}
        else if(/^\/api\/enrollments\/\d+$/.test(p)&&req.method==='PATCH'){before=db.prepare('SELECT * FROM enrollments WHERE id=?').get(Number(id));updateEnrollment(db,b,id,auth.user);result={id:Number(id),ok:true};table='enrollments';entity='enrollment';action=b.attended!==undefined&&Number(Boolean(b.attended))!==before?.attended?'attendance':'update_enrollment';description=action==='attendance'?(b.attended?'Marcó asistencia de':'Desmarcó asistencia de'):'Actualizó la inscripción de';}
        else if(p==='/api/payments'&&req.method==='POST'){result={id:addPayment(db,b,auth.user)};table='payments';entity='payment';action='add_payment';description='Registró un abono de';}
        else if(/^\/api\/payments\/\d+$/.test(p)&&req.method==='PATCH'){before=db.prepare('SELECT * FROM payments WHERE id=?').get(Number(id));result={id:editPayment(db,b,id,auth.user)};table='payments';entity='payment';action='edit_payment';description='Corrigió el abono de';details.reason=b.reason;}
        else if(p==='/api/refunds'&&req.method==='POST'){result={id:refund(db,b,auth.user)};table='refunds';entity='refund';action='refund';description='Registró una devolución de';details.reason=b.reason;}
        else if(/^\/api\/closure-issues\/\d+\/forfeit$/.test(p)&&req.method==='POST'){result={id:forfeit(db,b,id,auth.user)};table='closure_issues';entity='closure';action='forfeit';description='Registró pérdida de abono';details.reason=b.reason;}
        else if(p==='/api/tickets'&&req.method==='POST'){result={id:assignTicket(db,b,auth.user)};table='tickets';entity='ticket';action='create_ticket';description='Creó una tiquetera para';}
        else if(p==='/api/reminders'&&req.method==='POST'){
          const date=required(b.reminder_date,'Fecha');if(!Number.isFinite(Date.parse(date)))fail('Fecha no válida.');result={id:Number(db.prepare('INSERT INTO reminders(client_id,reminder_date,message) VALUES(?,?,?)').run(b.client_id?Number(b.client_id):null,date,required(b.message,'Recordatorio')).lastInsertRowid)};table='reminders';entity='reminder';action='create_reminder';description='Creó el recordatorio';
        }
        else if(/^\/api\/reminders\/\d+$/.test(p)&&req.method==='PATCH'){
          if(!['pending','completed'].includes(b.status))fail('Estado no válido.');before=db.prepare('SELECT * FROM reminders WHERE id=?').get(Number(id));if(!before)fail('Recordatorio no encontrado.',404);db.prepare('UPDATE reminders SET status=? WHERE id=?').run(b.status,Number(id));result={id:Number(id),ok:true};table='reminders';entity='reminder';action=b.status==='completed'?'complete_reminder':'reopen_reminder';description=b.status==='completed'?'Completó el recordatorio':'Reabrió el recordatorio';
        }
        else if(p==='/api/settings'&&req.method==='PUT'){
          requireAdmin(auth.user);if(!/^#[a-fA-F0-9]{6}$/.test(b.brandColor))fail('Indica un color hexadecimal válido.');
          db.prepare('UPDATE settings SET value=? WHERE key=?').run(b.brandColor,'brandColor');db.prepare('UPDATE settings SET value=? WHERE key=?').run(required(b.businessName,'Nombre'),'businessName');result={ok:true};entity='settings';action='update_settings';description='Actualizó la identidad del panel';details={...details,brandColor:b.brandColor,businessName:b.businessName};
        }
        else fail('Ruta no encontrada.',404);
        let subject='',row=table?db.prepare(`SELECT * FROM ${table} WHERE id=?`).get(result.id):null;
        if(row){details.changed_fields=changed(before,row);if(before){details.before=before;details.after=row;}if(['client','event','series','template','facilitator','catalog'].includes(entity))subject=row.name||row.title||row.label;
          else if(entity==='reminder')subject=row.message.slice(0,120);
          else if(entity==='ticket'){subject=db.prepare('SELECT name FROM clients WHERE id=?').get(row.client_id).name;details.activity_type=row.activity_type;details.classes=row.total_classes;}
          else if(entity==='enrollment'){subject=db.prepare('SELECT name FROM clients WHERE id=?').get(row.client_id).name+' en '+db.prepare('SELECT title FROM events WHERE id=?').get(row.event_id).title;details.event_id=row.event_id;details.client_id=row.client_id;details.price_before=before?.price??null;details.price_after=row.price;details.attended=Boolean(row.attended);details.ticket_id=row.ticket_id;}
          else if(entity==='payment'){const en=db.prepare('SELECT * FROM enrollments WHERE id=?').get(row.enrollment_id);subject=`$${row.amount.toLocaleString('es-CO')} para ${db.prepare('SELECT name FROM clients WHERE id=?').get(en.client_id).name} · ${db.prepare('SELECT title FROM events WHERE id=?').get(en.event_id).title}`;details.amount=row.amount;details.date=row.date;details.method=row.method;details.event_id=en.event_id;details.client_id=en.client_id;}
          else if(entity==='refund'){subject=`$${row.amount.toLocaleString('es-CO')} · ${row.responsible}`;details.amount=row.amount;details.method=row.method;details.date=row.date;details.responsible=row.responsible;details.enrollment_id=row.enrollment_id;}
        }
        if(b.save_template_name&&['event','series'].includes(entity)){const templateId=saveTemplate(db,{name:b.save_template_name,config:b});audit(db,auth.user,'create_template','template',templateId,'Guardó la plantilla '+b.save_template_name,{mode});}
        audit(db,auth.user,action,entity,result.id,`${description}${subject?' '+subject:''}`,details);reconcileTickets(db);maintainClosures(db,new Date(),mode);return result;
      });if(db===real)google.kick();return json(res,200,result);
    }
    if(p.startsWith('/api/'))return json(res,404,{error:'Ruta no encontrada.'});
    const files={'/':'index.html','/platform':'platform.html','/platform.js':'platform.js','/platform.css':'platform.css','/services.js':'services.js','/catalog.js':'catalog.js','/google.js':'google.js','/google-callback.js':'google-callback.js','/app.js':'app.js','/programming.js':'programming.js','/finance.js':'finance.js','/accounting.js':'accounting.js','/statement.js':'statement.js','/access.js':'access.js','/styles.css':'styles.css','/preview.css':'preview.css','/moksha-logo.png':'moksha-logo.png'};
    const file=files[p];if(!file)return json(res,404,{error:'No encontrado.'});
    const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png'};
    res.writeHead(200,{'Content-Type':types[extname(file)]+(extname(file)==='.png'?'':'; charset=utf-8'),'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; form-action 'self'; base-uri 'self'"});res.end(readFileSync(join(root,'public',file)));
  }catch(err){
    const unique=/UNIQUE constraint/.test(err.message),foreign=/FOREIGN KEY/.test(err.message);
    if(auth&&db&&p.startsWith('/api/')&&['POST','PUT','PATCH'].includes(req.method)&&!p.startsWith('/api/auth/')&&p!=='/api/activity/view')audit(db,auth.user,'action_failed','request',p,'No se completó una acción',{path:p,status:err.status||400});
    if(!err.status&&!unique&&!foreign)console.error(err);
    const message=unique?(p.startsWith('/api/users')||p==='/api/auth/setup'?'Ese nombre de usuario ya existe.':'Ya existe una persona con esa cédula o correo.'):foreign?'El registro relacionado no existe.':err.status?err.message:'No se pudo guardar. Revisa los datos.';
    json(res,err.status||400,{error:message,...(err.needsUnlock?{needsUnlock:true,lockedEvents:err.lockedEvents}:{})});
  }
});
server.listen(PORT,process.env.MOKSHA_LISTEN_HOST||'127.0.0.1',()=>console.log(`Moksha CRM disponible en ${publicOrigin||'http://127.0.0.1:'+PORT} · Datos: ${dataDir}`));
function stop(){clearInterval(maintenanceTimer);google.close();server.close(()=>{authDB.close();real.close();process.exit(0);});}
process.on('SIGINT',stop);process.on('SIGTERM',stop);
