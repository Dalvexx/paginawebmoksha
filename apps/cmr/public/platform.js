const $=(selector,root=document)=>root.querySelector(selector);
const esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const grantLabels={'site.admin':'Administración web','blog.edit':'Edición de blog','blog.publish':'Publicación de blog','music.edit':'Edición de música','music.publish':'Publicación de música'};
const grantDescriptions={'site.admin':'Gestiona todos los espacios editoriales.','blog.edit':'Prepara y revisa artículos.','blog.publish':'Aprueba y publica artículos.','music.edit':'Prepara fichas del cancionero.','music.publish':'Aprueba y publica canciones.'};
let csrf='',canPublish=false,canViewEvents=true,canApprove=true,canReject=true,isAdmin=false,users=[],dialogUser=null;
const status=$('#platform-status'),dialog=$('#platform-dialog');
if(['127.0.0.1','localhost'].includes(location.hostname))document.querySelectorAll('.platform-site-link').forEach(link=>link.href='http://'+location.hostname+':4174/');

function notice(message='',kind='info'){status.textContent=message;status.dataset.kind=kind;}
function initials(name){return String(name||'M').trim().split(/\s+/).slice(0,2).map(part=>part[0]).join('').toUpperCase();}
function dateLabel(value){if(!value)return 'Fecha por definir';const date=new Date(value);return Number.isNaN(date.valueOf())?String(value):new Intl.DateTimeFormat('es-CO',{dateStyle:'medium',timeStyle:'short',timeZone:'America/Bogota'}).format(date);}
function empty(title,description,action=''){return `<div class="platform-empty"><span class="platform-empty-icon" aria-hidden="true">✦</span><div><strong>${title}</strong><p>${description}</p>${action}</div></div>`;}
async function api(path,method='GET',data){
  const response=await fetch('/api/'+path,{method,headers:{'Content-Type':'application/json','x-moksha-request':'local','x-moksha-mode':'real',...(csrf?{'x-moksha-csrf':csrf}:{})},body:data===undefined?undefined:JSON.stringify(data)});
  const body=await response.json();
  if(!response.ok)throw new Error(body.error||'No se pudo completar la acción.');
  return body;
}

async function refresh(){
  const [state,published,requests]=await Promise.all([api('state'),api('platform/publications'),api('platform/requests')]);
  const publishedIds=new Set(published.data.map(item=>Number(item.event_id)));
  const weekly=state.series.filter(series=>series.active);
  const events=state.events.filter(event=>!event.series_id&&!['Cancelado','Finalizado'].includes(event.status)).sort((a,b)=>String(a.start_time).localeCompare(String(b.start_time)));
  $('#published-count').textContent=publishedIds.size+weekly.length;
  $('#requests-count').textContent=requests.data.length;
  for(const [selector,count] of [['#platform-closing-count',state.closure_issues.filter(item=>item.status==='open').length],['#platform-reminders-count',state.reminders.filter(item=>item.status==='pending').length]]){const badge=$(selector);badge.hidden=!count;badge.textContent=count||'';}
  $('#events-badge').textContent=events.length+' '+(events.length===1?'encuentro':'encuentros');
  $('#requests-badge').textContent=requests.data.length+' '+(requests.data.length===1?'pendiente':'pendientes');
  $('#platform-events .platform-rows').innerHTML=(weekly.length?`<div class="platform-row"><div class="platform-row-main"><div class="platform-row-title">${weekly.length} programaciones semanales sincronizadas</div><p class="platform-row-meta">Sus fechas y precios se actualizan desde Programaciones. Pausar una programación retira sus fechas de la web.</p></div><a class="btn small" href="/#events">Gestionar clases ↗</a></div>`:'')+(events.length?events.map(event=>{
    const live=publishedIds.has(Number(event.id));
    return `<div class="platform-row"><div class="platform-row-main"><div class="platform-row-title">${esc(event.title)}</div><p class="platform-row-meta">${esc(dateLabel(event.start_time))} · ${esc(event.location||'Lugar por definir')}</p></div><div class="platform-row-actions"><span class="badge ${live?'green':''}">${live?'Publicado':'Sin publicar'}</span>${canPublish?`<button class="btn small ${live?'':'primary'}" type="button" data-event="${event.id}" data-action="${live?'unpublish':'publish'}">${live?'Retirar':'Publicar'}</button>`:''}</div></div>`;
  }).join(''):empty('Todavía no hay encuentros en la base real.','Crea una programación en el CMR y vuelve aquí para publicarla.','<a class="btn small" href="/#events">Ir a programaciones ↗</a>'));
  $('#platform-requests .platform-rows').innerHTML=requests.data.length?requests.data.map(request=>`<div class="platform-row"><div class="platform-row-main"><div class="platform-row-title">${esc(request.name)} · ${esc(request.event_title)}${request.client_id?' <span class="platform-tag">Cliente existente</span>':''}${request.source==='whatsapp'?' <span class="platform-tag">WhatsApp</span>':''}</div><p class="platform-row-meta">${esc(request.phone||request.email||'Sin contacto')} · ${esc(dateLabel(request.created_at))}</p></div><div class="platform-row-actions"><button class="btn primary small" type="button" data-request="${request.id}" data-action="approve">Confirmar</button><button class="btn small" type="button" data-request="${request.id}" data-action="reject">Rechazar</button></div></div>`).join(''):empty('Todo al día.','Las solicitudes hechas desde la web aparecerán aquí para revisión.');
  if(!canViewEvents)document.querySelectorAll('#platform-events a[href="/#events"]').forEach(el=>el.remove());
  if(!canApprove)document.querySelectorAll('[data-action="approve"]').forEach(el=>el.remove());
  if(!canReject)document.querySelectorAll('[data-action="reject"]').forEach(el=>el.remove());

}

async function refreshAccounts(){
  users=(await api('platform/accounts')).users;
  const assigned=users.filter(user=>user.grants.length).length;
  $('#accounts-count').textContent=assigned;
  $('#platform-accounts .platform-rows').innerHTML=users.length?users.map(user=>{
    const grants=user.grants.map(grant=>`<span>${esc(grantLabels[grant]||grant)}</span>`).join('')||'<span class="none">Sin permisos web</span>';
    return `<div class="platform-row"><div class="platform-account-info"><span class="platform-account-avatar" aria-hidden="true">${esc(initials(user.name))}</span><div class="platform-row-main"><div class="platform-row-title">${esc(user.name)}</div><p class="platform-row-meta">@${esc(user.username)} · ${user.crm?'Cuenta CMR':'Solo web'}</p><div class="platform-grants">${grants}</div></div></div><button class="btn small" type="button" data-user="${user.id}">Editar permisos</button></div>`;
  }).join(''):empty('Aún no hay cuentas editoriales.','Crea un acceso para empezar a preparar contenido.');
}

function permissionChoices(selected=[]){
  return `<div class="platform-permission-title">Permisos de la web</div><div class="platform-permission-list">${Object.entries(grantLabels).map(([key,label])=>`<label class="platform-permission"><input type="checkbox" name="grants" value="${key}" ${selected.includes(key)?'checked':''}><span><strong>${label}</strong><small>${grantDescriptions[key]}</small></span></label>`).join('')}</div>`;
}
function openAccountDialog(user=null){
  dialogUser=user;
  $('#dialog-title').textContent=user?'Permisos de '+user.name:'Nuevo acceso editorial';
  $('#dialog-submit').textContent=user?'Guardar permisos':'Crear acceso';
  $('#dialog-fields').innerHTML=user?`<p class="sub">Cuenta de ${esc(user.name)} · @${esc(user.username)}</p>${permissionChoices(user.grants)}<p class="platform-form-error" role="alert"></p>`:`<div class="platform-form-grid"><label class="platform-field">Nombre<input name="name" autocomplete="name" required></label><label class="platform-field">Usuario<input name="username" autocomplete="username" pattern="[a-z0-9._-]{3,40}" required></label><label class="platform-field full">Contraseña inicial<input name="password" type="password" autocomplete="new-password" minlength="10" maxlength="128" required></label></div>${permissionChoices()}<p class="platform-form-error" role="alert"></p>`;
  dialog.showModal();
  $('#dialog-fields input')?.focus();
}

document.addEventListener('click',async event=>{
  if(event.target.closest('[data-platform-logout]')){await api('auth/logout','POST',{});location.href='/';return;}
  const menu=event.target.closest('.platform-mobile-menu');
  if(menu){const open=$('.platform-sidebar').classList.toggle('open');menu.setAttribute('aria-expanded',String(open));menu.setAttribute('aria-label',open?'Cerrar navegación':'Abrir navegación');return;}
  if(event.target.closest('[data-open-create]')){openAccountDialog();return;}
  if(event.target.closest('[data-close-dialog]')){dialog.close();return;}
  const userButton=event.target.closest('[data-user]');
  if(userButton){openAccountDialog(users.find(user=>String(user.id)===userButton.dataset.user));return;}
  const eventButton=event.target.closest('[data-event]');
  const requestButton=event.target.closest('[data-request]');
  const button=eventButton||requestButton;
  if(!button)return;
  button.disabled=true;
  try{
    if(eventButton){await api(`platform/events/${eventButton.dataset.event}/${eventButton.dataset.action}`,'POST',{});notice('Publicación actualizada.');}
    if(requestButton){await api(`platform/requests/${requestButton.dataset.request}/${requestButton.dataset.action}`,'POST',{});notice('Solicitud revisada.');}
    await refresh();
  }catch(error){notice(error.message,'error');button.disabled=false;}
});

$('#platform-account-form').addEventListener('submit',async event=>{
  event.preventDefault();
  const form=event.currentTarget,data=new FormData(form),submit=$('#dialog-submit'),error=$('.platform-form-error');
  submit.disabled=true;error.textContent='';
  try{
    const grants=data.getAll('grants');
    if(dialogUser)await api('platform/accounts/'+dialogUser.id+'/grants','PUT',{grants});
    else await api('platform/accounts','POST',{name:data.get('name'),username:data.get('username'),password:data.get('password'),grants});
    dialog.close();
    await refreshAccounts();
    notice(dialogUser?'Permisos actualizados.':'Acceso editorial creado.');
    dialogUser=null;
  }catch(problem){error.textContent=problem.message;}
  finally{submit.disabled=false;}
});

api('auth/me').then(async data=>{
  if(!data.user){notice('Ingresa primero en el CMR para gestionar la web.','error');return;}
  csrf=data.csrf;isAdmin=data.user.role==='admin';
  const grants=data.user.permissions;
  if(grants&&!grants.includes('platform')){location.replace('/');return;}
  canPublish=isAdmin||grants?.includes('publish');
  if(grants){
    canViewEvents=grants.includes('events');
    canReject=grants.includes('edit');
    canApprove=canReject&&['clients','profileCreate','events'].every(k=>grants.includes(k));
    document.querySelectorAll('a[href^="/#"]').forEach(link=>{
      if(!grants.includes(link.hash.slice(1))&&!link.classList.contains('brand'))link.hidden=true;
    });
  }
  $('#platform-user-name').textContent=data.user.name;
  $('#platform-user-role').textContent=isAdmin?'Administrador':'Operador';
  $('#platform-activity-label').textContent=isAdmin?'Historial de actividad':'Mi actividad';
  $('#platform-user-avatar').textContent=initials(data.user.name);
  $('.platform-admin-link').hidden=!isAdmin&&!grants?.includes('users');
  $('#platform-accounts').hidden=!isAdmin;
  await refresh();
  if(isAdmin)await refreshAccounts();
  else $('.platform-stats .stat:last-child').hidden=true;
  notice('');
}).catch(error=>notice(error.message,'error'));
