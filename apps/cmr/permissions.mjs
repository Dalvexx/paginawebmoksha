import {fail} from './db.mjs';
import {audit} from './audit.mjs';
import {hasCrmAccess,siteGrants,setGrants} from './platform.mjs';

export const sections=['dashboard','calendar','events','closing','clients','medita','services','tickets','accounting','analytics','reminders','activity','platform','settings','users'];
const actions=['create','edit','profileCreate','profileEdit','publish'];
const legacy=[...sections.filter(x=>x!=='users'),...actions.filter(x=>x!=='publish')];
const rights=(db,id)=>db.prepare("SELECT scope FROM site_permissions WHERE user_id=? AND scope LIKE 'crm.%'").all(id).map(x=>x.scope.slice(4));
export function crmUser(db,user){
  if(!user || user.role==='admin')return user;
  const scopes=rights(db,user.id);
  if(!scopes.includes('configured'))return user;
  return {...user,permissions:scopes.filter(x=>sections.includes(x)||actions.includes(x))};
}
export function describeAccess(db,user){
  const scopes=rights(db,user.id),crm=hasCrmAccess(db,user);
  return {...user,crm,grants:siteGrants(db,user.id),
    permissions:scopes.includes('configured')?scopes.filter(x=>sections.includes(x)||actions.includes(x)):(crm?legacy:[]),
    authorProfile:scopes.find(x=>x.startsWith('author:'))?.slice(7)||''};
}

// Runs in the same transaction as the user record. Older clients omit access.
export function saveAccess(db,real,actor,user,access){
  if(access===undefined)return;
  if(!access||typeof access.crm!=='boolean'||!Array.isArray(access.permissions)||
     access.permissions.some(x=>!sections.includes(x)&&!actions.includes(x)))fail('Permisos de CRM no válidos.');
  const {crm,permissions,grants,authorProfile}=access;
  if(!crm && (user.role==='admin'||actor.id===user.id))fail('Un administrador debe conservar el acceso al CRM.');
  if(crm&&user.role!=='admin'&&!sections.some(x=>permissions.includes(x)))fail('Selecciona al menos una sección del CRM.');
  if(!Array.isArray(grants)||(!crm&&user.active&&!grants.length))fail('Selecciona un acceso editorial o activa el CRM.');
  if(authorProfile){
    if(typeof authorProfile!=='string'||!real.prepare('SELECT id FROM music_profiles WHERE id=?').get(authorProfile))fail('Selecciona una ficha musical existente.');
    if(!grants?.some(x=>['music.edit','music.publish','site.admin'].includes(x)))fail('Activa el acceso al cancionero para verificar al autor.');
    if(db.prepare('SELECT user_id FROM site_permissions WHERE scope=? AND user_id<>?').get('crm.author:'+authorProfile,user.id))fail('Esta ficha ya pertenece a otra cuenta verificada.');
  }
  const old=describeAccess(db,user);
  setGrants(db,user.id,grants,actor);
  db.prepare('DELETE FROM site_only WHERE user_id=?').run(user.id);
  if(!crm)db.prepare('INSERT INTO site_only(user_id) VALUES(?)').run(user.id);
  db.prepare("DELETE FROM site_permissions WHERE user_id=? AND scope LIKE 'crm.%'").run(user.id);
  const rules=new Set(['configured',...permissions]);
  if(authorProfile)rules.add('author:'+authorProfile);
  for(const key of rules)db.prepare('INSERT INTO site_permissions(user_id,scope) VALUES(?,?)').run(user.id,'crm.'+key);
  if(actor.id!==user.id)db.prepare('DELETE FROM sessions WHERE user_id=?').run(user.id);
  audit(db,actor,'update_permissions','user',user.id,'Actualizó los accesos y la verificación musical',
    {before:{crm:old.crm,permissions:old.permissions,authorProfile:old.authorProfile},after:{crm,permissions,authorProfile}});
}

export function checkSection(user,...options){
  if(user.permissions&&!options.some(x=>user.permissions.includes(x)))fail('Tu cuenta no tiene permiso para esta sección o acción.',403);
}
export function checkRoute(user,path,method,db){
  if(!user.permissions||['/api/auth/logout','/api/state','/api/activity/view'].includes(path))return;
  const [,root,key,id,action]=path.split('/');
  if(root==='statement')return checkSection(user,'accounting');
  if(root==='preview')return checkSection(user,'events','calendar');
  if(root!=='api')return;
  const check=(...keys)=>checkSection(user,...keys);
  if(key==='users'&&method==='GET'&&path==='/api/users')return check('users');
  if(key==='platform'){
    check('platform');
    if(id==='events')return check('publish');
    if(id==='requests'&&method!=='GET'){
      check('edit');
      if(path.endsWith('/approve')){check('clients');check('profileCreate');check('events');}
    }
    return;
  }
  const area={
    clients:['clients'],facilitators:['events'],events:['events','calendar'],series:['events'],templates:['events'],
    'public-preview':['events','calendar'],enrollments:['events','calendar'],payments:['accounting'],refunds:['accounting'],
    'closure-issues':['closing'],tickets:['tickets'],'ticket-plans':['tickets','services'],services:['services'],
    accounting:['accounting'],'accounting.csv':['accounting'],'accounting-entries':['accounting'],
    'medita-waitlist':['medita'],reminders:['reminders'],activity:['activity'],catalog:['settings'],contraindications:['settings']
  };
  check(...(Object.hasOwn(area,key)?area[key]:[]));
  if(method==='GET')return;
  if(['clients','facilitators'].includes(key)){
    check(id?'profileEdit':'profileCreate');
    if(key==='facilitators'&&id&&!user.permissions.includes('publish')){
      const live=db.prepare('SELECT facilitators_json FROM events WHERE series_id IS NOT NULL OR id IN (SELECT event_id FROM event_publications)').all();
      if(live.some(row=>JSON.parse(row.facilitators_json||'[]').map(Number).includes(Number(id))))check('publish');
    }
    return;
  }
  check(!id&&method==='POST'?'create':'edit');
  // Active weekly classes and changes to a live event reach the public site immediately.
  if(key==='series'||(key==='events'&&id&&db.prepare('SELECT id FROM events WHERE id=? AND (series_id IS NOT NULL OR id IN (SELECT event_id FROM event_publications))').get(Number(id))))check('publish');
}

export function visibleState(state,user){
  if(!user.permissions)return state;
  const has=(...keys)=>keys.some(k=>user.permissions.includes(k));
  const programs=has('events','calendar'),finance=has('accounting'),summary=has('analytics','dashboard');
  const roster=programs||finance||has('closing','clients','tickets');
  const allowed=new Set();
  const allow=(...keys)=>keys.forEach(k=>allowed.add(k));
  if(programs)allow('templates','facilitators','contraindication_options','series');
  if(programs||has('platform'))allow('events','series');
  if(has('clients'))allow('clients','participations');
  if(roster)allow('enrollments');
  if(has('tickets','clients')||programs)allow('tickets');
  if(has('services','tickets')||programs)allow('ticket_plans','services');
  if(has('reminders'))allow('reminders');
  if(has('closing'))allow('closure_issues');
  if(has('settings'))allow('activity_catalog');
  if(finance)allow('accounting_entries','accounting_revisions','monthly_statements','payments','payment_revisions','refunds');
  const result={mode:state.mode,settings:{brandColor:state.settings.brandColor,businessName:state.settings.businessName},
    catalog:has('settings','clients','calendar','events','analytics','dashboard','services','tickets')?state.catalog:{items:[],categories:[],techniques:[]}};
  for(const [key,value] of Object.entries(state))if(Array.isArray(value))result[key]=allowed.has(key)?value:[];
  if(!has('clients')&&(roster||summary||has('reminders')))result.clients=state.clients.map(({id,name})=>roster||has('reminders')?{id,name}:{id});
  if(!programs&&(roster||summary||has('platform')))result.events=state.events.map(({id,title,category,start_time,end_time,location,status,series_id,price,capacity})=>({id,title,category,start_time,end_time,location,status,series_id,price,capacity}));
  if(!programs&&has('platform'))result.series=state.series.map(({id,active})=>({id,active}));
  if(!roster&&summary)result.enrollments=state.enrollments.map(({event_id,attended,status})=>({event_id,attended,status}));
  if(!finance&&(programs||has('closing')))for(const key of ['payments','refunds'])result[key]=state[key].map(({enrollment_id,amount})=>({enrollment_id,amount}));
  if(!finance&&!programs&&!has('closing'))result.enrollments=result.enrollments.map(({id,client_id,event_id,status,attended,ticket_id})=>({id,client_id,event_id,status,attended,ticket_id}));
  return result;
}

// A badge is derived from the original uploader and current public credits, never from editor input.
export function verifySongs(db,auth,rows){
  const authors=new Map(auth.prepare("SELECT p.user_id,p.scope FROM site_permissions p JOIN users u ON u.id=p.user_id WHERE u.active=1 AND p.scope LIKE 'crm.author:%'").all().map(r=>[r.user_id,r.scope.slice(11)]));
  const owners=new Map(authors.size?db.prepare('SELECT content_id,owner_id FROM editorial_meta WHERE owner_id IS NOT NULL').all().map(m=>[m.content_id,m.owner_id]):[]);
  const profiles=new Map(authors.size?db.prepare('SELECT id,name,slug FROM music_profiles').all().map(({id,name,slug})=>[id,{name,slug}]):[]);
  for(const {id,payload} of rows){
    delete payload.verifiedAuthor;
    const profile=authors.get(owners.get(id));
    if(!profile||!payload.credits?.some(c=>c.role==='composer'&&c.profileId===profile))continue;
    const author=profiles.get(profile);
    if(author)payload.verifiedAuthor=author;
  }
  return rows;
}
