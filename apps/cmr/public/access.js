let currentUser=null,csrfToken=null,initialSetup=false,accessUsers=[],activityData=null,activityOffset=0;
let activityQuery='',activityFrom='',activityTo='',activityUser='',accessLoading=false;
const roleLabel=r=>r==='admin'?'Administrador':'Operador';
const isAdmin=()=>currentUser?.role==='admin';
function accessScreen(setup=initialSetup,message='',username=''){
  closeModal();accessUsers=[];musicalProfiles=[];activityData=null;currentUser=null;csrfToken=null;state=null;
  document.title=setup?'Moksha · Crear administrador':'Moksha · Acceso';
  app.innerHTML=`<main class="access-layout"><section class="access-story"><a class="access-logo" href="#"><img src="/moksha-logo.png" alt="Moksha"></a><div><div class="eyebrow">Un espacio para conectar</div><h1>Tu comunidad.<br>Tus encuentros.<br>Un mismo lugar.</h1><p>Todo lo que necesitas para acompañar las experiencias que transforman.</p><div class="access-orbit" aria-hidden="true"><i></i><i></i><i></i><b></b></div></div><small>MOKSHA · Conexiones que crecen contigo</small></section><section class="access-form-area"><div class="access-form-card"><span class="access-tag">${setup?'Primer acceso':'Bienvenido a Moksha'}</span><h1>${setup?'Tu espacio comienza aquí.':'Qué bueno verte de nuevo.'}</h1><p class="sub">${setup?'Crea tu cuenta de administrador para entrar y gestionar los perfiles de tu equipo.':'Ingresa con tu cuenta para continuar en el panel.'}</p>${message?`<div class="access-success">${esc(message)}</div>`:''}<form id="access-form" data-setup="${setup}"><div class="form-grid">${setup?field('Tu nombre','name','','text','required full'):''}<label class="field full">Usuario<input name="username" autocomplete="username" required minlength="3" maxlength="40" value="${esc(username)}" placeholder="${setup?'Elige tu nombre de usuario':'Tu usuario'}" ${setup?'pattern="[a-zA-Z0-9][a-zA-Z0-9._-]{2,39}"':''}></label><label class="field full">Contraseña<div class="password-field"><input id="login-password" name="password" type="password" autocomplete="${setup?'new-password':'current-password'}" required ${setup?'minlength="10"':''} maxlength="128" placeholder="${setup?'Mínimo 10 caracteres':'Tu contraseña'}"><button type="button" data-action="toggle-password" aria-label="Mostrar contraseña">Ver</button></div></label>${setup?`<label class="field full">Confirmar contraseña<input name="confirm" type="password" autocomplete="new-password" required minlength="10" maxlength="128"></label>`:''}</div><div class="form-error" role="alert"></div><button class="btn primary access-submit" type="submit">${setup?'Crear mi administrador':'Entrar al panel'}${icon('arrow')}</button></form><p class="access-foot">${setup?'Tú eliges las credenciales. No hay contraseñas predeterminadas.':'Cada ingreso y acción queda asociado a tu perfil.'}</p><div class="access-local"><i class="dot"></i> Espacio privado de Moksha</div></div></section></main>`;
  document.querySelector('#access-form').addEventListener('submit',async ev=>{
    ev.preventDefault();const form=ev.target,data=Object.fromEntries(new FormData(form)),btn=form.querySelector('[type=submit]'),error=form.querySelector('.form-error');
    error.classList.remove('visible');btn.disabled=true;
    try{
      if(setup){if(data.password!==data.confirm)throw new Error('Las contraseñas no coinciden.');await api('auth/setup','POST',data);initialSetup=false;accessScreen(false,'Tu administrador está listo. Ingresa con tu cuenta.',data.username);}
      else{const result=await api('auth/login','POST',data);currentUser=result.user;csrfToken=result.csrf;document.title='Moksha · CRM';parseRoute();await refresh();await logView();await loadAccessPage();toast('Bienvenido, '+currentUser.name+'.');}
    }catch(err){error.textContent=err.message;error.classList.add('visible');btn.disabled=false;}
  });
}
async function bootAccess(){try{const auth=await api('auth/me');initialSetup=auth.needsSetup;if(!auth.user){accessScreen();return;}currentUser=auth.user;csrfToken=auth.csrf;parseRoute();await refresh();await logView();await loadAccessPage();}catch(err){app.innerHTML=empty('No se pudo abrir el espacio','Comprueba que el servidor esté disponible.');toast(err.message);}}
async function logView(){if(!currentUser||!state)return;const page=view||'dashboard';try{await api('activity/view','POST',{page,id:detailId});}catch(err){if(err.message.includes('Ingresa'))return;toast('No se pudo registrar la consulta: '+err.message);}}
function accessPage(){
  if(view==='users'){
    if(!isAdmin())return pageHead('El equipo de Moksha','Directorio de usuarios · Solo lectura')+
      `<section class="panel"><table><thead><tr><th>Persona</th><th>Perfil</th><th>Acceso</th></tr></thead><tbody>${accessUsers.map(u=>`<tr><td>${esc(u.name)}</td><td>${roleLabel(u.role)}</td><td>${u.active?'Activo':'Desactivado'}</td></tr>`).join('')}</tbody></table></section>`;
    return pageHead('Un equipo, muchas conexiones.','Cada persona trabaja con su propia cuenta y deja un historial identificable.',button('Crear usuario','new-user','primary','','plus'),'Perfiles de acceso')+`<section class="panel"><div class="panelhead"><h2>El equipo de Moksha</h2>${badge(accessUsers.length+' usuarios')}</div>${accessLoading?skeletonRows(4):accessUsers.length?`<div class="tablewrap"><table><thead><tr><th>Persona</th><th>Usuario</th><th>Perfil</th><th>Espacios</th><th>Acceso</th><th></th></tr></thead><tbody>${accessUsers.map(u=>`<tr><td><div class="identity"><span class="avatar">${initials(u.name)}</span><strong>${esc(u.name)}</strong></div></td><td>@${esc(u.username)}</td><td>${badge(roleLabel(u.role),u.role==='admin'?'yellow':'')}</td><td>${[u.crm?'CRM':'',u.grants.some(g=>g.startsWith('blog.')||g==='site.admin')?'Revista':'',u.grants.some(g=>g.startsWith('music.')||g==='site.admin')?'Cancionero':'',u.authorProfile?'Autor verificado':''].filter(Boolean).join(' · ')||'—'}</td><td>${badge(u.active?'Activo':'Desactivado',u.active?'green':'red')}</td><td>${button('Editar perfil','edit-user','small',u.id)}</td></tr>`).join('')}</tbody></table></div>`:empty('Aún no hay perfiles')}<div class="tablefoot"><span>Los permisos de cada cuenta se gestionan desde Editar perfil.</span></div></section>`;
  }
  const log=activityData;
  return pageHead(isAdmin()?'Cada acción, con su historia.':'Tu actividad en Moksha.',isAdmin()?'Consulta quién ingresó, qué consultó y qué cambió dentro del panel.':'Tus ingresos, consultas y cambios, reunidos en un mismo lugar.',button('Actualizar','reload-activity','','','clock'),'Historial de actividad')+`<section class="panel"><div class="panelhead"><div><h2>${isAdmin()?'La actividad del equipo':'Mi historial'}</h2><p class="sub">Fechas y horas de Colombia · Los registros se guardan en el servidor.</p></div>${badge((log?.total||0)+' registros')}</div><div class="toolbar"><div class="search">${icon('search')}<input id="activity-search" aria-label="Buscar en historial" value="${esc(activityQuery)}" placeholder="Buscar persona o acción…"></div>${isAdmin()?`<select id="activity-user" class="filter" aria-label="Usuario del historial"><option value="">Todo el equipo</option>${accessUsers.map(u=>`<option value="${u.id}" ${String(u.id)===activityUser?'selected':''}>${esc(u.name)}</option>`).join('')}</select>`:''}<label class="field">Desde<input id="activity-from" type="date" value="${activityFrom}"></label><label class="field">Hasta<input id="activity-to" type="date" value="${activityTo}"></label></div>${accessLoading?skeletonRows(8):log?.items.length?`<div class="tablewrap"><table><thead><tr><th>Fecha y hora</th><th>Persona</th><th>Actividad</th><th>Espacio</th><th></th></tr></thead><tbody>${log.items.map((r,index)=>`<tr><td style="font-size:10px">${esc(new Intl.DateTimeFormat('es-CO',{timeZone:'America/Bogota',dateStyle:'medium',timeStyle:'short'}).format(new Date(r.created_at)))}</td><td><strong style="font-weight:500">${esc(r.actor_name)}</strong><small class="muted" style="display:block;margin-top:5px">${r.actor_username?'@'+esc(r.actor_username):'Sin sesión'}</small></td><td class="wraptext" style="max-width:330px">${esc(r.summary)}</td><td>${badge(r.source==='acceso'?'Acceso':'Base real',r.source==='demo'?'yellow':'')}</td><td>${button('Detalle','activity-detail','small',index)}</td></tr>`).join('')}</tbody></table></div>`:empty('Todo empieza con el primer paso','La actividad aparecerá aquí a medida que utilices el panel.')}<div class="tablefoot"><span>${log?.total?`${(log.offset||0)+1}–${Math.min(log.total,(log.offset||0)+log.items.length)} de ${log.total}`:'Sin registros'} · Historial sin opción de borrar en el panel</span><div class="actions"><button class="btn small" data-action="activity-prev" ${!log||log.offset===0?'disabled':''}>Anterior</button><button class="btn small" data-action="activity-next" ${!log||log.offset+log.limit>=log.total?'disabled':''}>Siguiente</button></div></div></section>`;
}
async function loadAccessPage(){if(!currentUser||!['users','activity'].includes(view))return;accessLoading=true;render();try{if(isAdmin()||view==='users')await loadTeam();if(view==='activity')activityData=await api(`activity?offset=${activityOffset}&q=${encodeURIComponent(activityQuery)}&from=${activityFrom}&to=${activityTo}&user=${activityUser}`);accessLoading=false;render();}catch(err){accessLoading=false;if(currentUser){render();toast(err.message);}}}
let musicalProfiles=[];
async function loadTeam(){
  const result=await api('users');
  accessUsers=result.users;
  musicalProfiles=result.profiles||[];
}
const crmSections={
  dashboard:'Resumen',calendar:'Calendario',events:'Programaciones',closing:'Pendientes de cierre',
  clients:'Clientes',medita:'Medita con Moksha',services:'Servicios',tickets:'Tiqueteras',
  accounting:'Contabilidad',analytics:'Analítica',reminders:'Recordatorios',activity:'Mi actividad',
  platform:'Web y publicaciones',settings:'Ajustes',users:'Usuarios (solo lectura)'
};
const crmActions={profileCreate:'Crear perfiles de clientes y facilitadores',profileEdit:'Editar perfiles de clientes y facilitadores',
  create:'Crear otros registros',edit:'Modificar y eliminar otros registros',publish:'Publicar actividades y cambios en perfiles públicos'};
const editorialRights={'blog.edit':'Crear y editar artículos','blog.publish':'Revisar y publicar artículos',
  'music.edit':'Crear y editar canciones','music.publish':'Revisar y publicar canciones','site.admin':'Administración editorial completa'};
function userForm(id){
  const u=accessUsers.find(u=>u.id===Number(id));
  const selected=u?.permissions||['dashboard'];
  const option=(key,label,checked)=>`<label class="perm-item"><input type="checkbox" name="${key}" ${checked?'checked':''}><span>${label}</span></label>`;
  const group=(items,values)=>`<div class="perm-grid">${Object.entries(items).map(([k,label])=>option(k,label,values.includes(k))).join('')}</div>`;
  openModal(u?'Editar perfil y permisos':'Crear usuario',`
    <div class="perm-tabs">${['Cuenta','CRM','Revista y música'].map((label,i)=>`<button type="button" data-pane="${i}">${label}</button>`).join('')}</div>
    <section class="perm-pane">
      <div class="form-grid">
      ${field('Nombre de la persona','name',u?.name||'','text','required full')}
      ${field('Usuario para ingresar','username',u?.username||'','text','required')}
      ${select('Perfil del CRM','role',[{value:'operator',label:'Operador · personalizable'},{value:'admin',label:'Administrador · acceso total'}],u?.role||'operator')}
      ${field(u?'Nueva contraseña (opcional)':'Contraseña inicial','password','','password',u?'full':'required full')}
      ${u?select('Estado del acceso','active',[{value:'1',label:'Activo'},{value:'0',label:'Desactivado'}],String(u.active),true):''}
      </div>
      <p class="sub">Usa al menos 10 caracteres. Los cambios de acceso cierran las sesiones de la persona.</p>
      <p class="perm-note">Configura las secciones del CRM y los permisos de publicación en las pestañas superiores.</p>
    </section>
    <section class="perm-pane" hidden>
      ${option('crm','Permitir el ingreso al CRM',u?.crm??true)}
      <p class="perm-note" data-admin>El administrador controla todas las secciones, los usuarios y los ajustes del CRM.</p>
      <div data-rules>
        <h3>Secciones visibles</h3>${group(crmSections,selected)}
        <h3>Acciones permitidas</h3>${group(crmActions,selected)}
        <p class="sub">Las acciones solo aplican a las secciones habilitadas. Las clases semanales se publican automáticamente y requieren permiso para publicar. Solo administración gestiona usuarios, respaldos y ajustes generales.</p>
      </div>
    </section>
    <section class="perm-pane" hidden>
      <h3>Permisos editoriales</h3>
      ${group(editorialRights,u?.grants||[])}
      <p class="sub">Editar permite preparar contenido propio o asignado. Publicar incluye revisar y modificar todo el contenido de esa categoría.</p>
      <h3>Autor verificado</h3>
      ${select('Ficha musical vinculada','authorProfile',[{label:'Sin verificación',value:''},...musicalProfiles.map(p=>({value:p.id,label:p.name}))],u?.authorProfile||'',true)}
      <p class="perm-note">Vincula la ficha solo después de confirmar la identidad del autor. La insignia azul aparecerá en las canciones que esta cuenta haya creado y en las que figure como compositor.</p>
    </section>`,async b=>{
      const keys=items=>Object.keys(items).filter(k=>form.elements.namedItem(k).checked);
      const access={crm:b.role==='admin'||form.elements.crm.checked,permissions:keys({...crmSections,...crmActions}),grants:keys(editorialRights),authorProfile:b.authorProfile};
      if(access.authorProfile&&!access.grants.some(x=>['site.admin','music.edit','music.publish'].includes(x))){show(2);throw Error('Activa el cancionero o quita la ficha vinculada.');}
      if(access.crm&&b.role!=='admin'&&!keys(crmSections).length){show(1);throw Error('Elige al menos una sección del CRM.');}
      if(!access.crm&&!access.grants.length&&b.active!=='0'){show(2);throw Error('Activa el CRM o asigna un permiso editorial.');}
      await api(u?'users/'+u.id:'users',u?'PUT':'POST',{name:b.name,username:b.username,password:b.password,role:b.role,active:b.active!=='0',access});
      await loadTeam();
    },true);
  const form=document.querySelector('#modal-form'),tabs=[...form.querySelectorAll('[data-pane]')],panes=[...form.querySelectorAll('.perm-pane')];
  function show(i){
    tabs.forEach((tab,n)=>tab.setAttribute('aria-pressed',String(i===n)));
    panes.forEach((pane,n)=>pane.hidden=i!==n);
    form.closest('.modal').scrollTop=0;
  }
  function sync(){
    const admin=form.elements.role.value==='admin',crm=form.elements.crm;
    if(admin)crm.checked=true;
    crm.disabled=admin;
    const total=form.elements.namedItem('site.admin').checked;
    for(const key of ['blog.edit','blog.publish','music.edit','music.publish']){
      form.elements.namedItem(key).disabled=total;
    }
    form.querySelector('[data-admin]').hidden=!admin;
    form.querySelector('[data-rules]').hidden=admin||!crm.checked;
  }
  tabs.forEach((tab,i)=>tab.onclick=()=>show(i));
  form.addEventListener('change',sync);
  form.addEventListener('invalid',e=>show(panes.findIndex(p=>p.contains(e.target))),true);
  const pwd=form.elements.password;
  pwd.autocomplete='new-password';pwd.minLength=10;pwd.maxLength=128;
  show(0);sync();
}
function activityDetail(index){const row=activityData?.items[Number(index)];if(!row)return;const details=JSON.parse(row.details||'{}');const labels={name:'Nombre',username:'Usuario',role:'Perfil',active:'Acceso activo',password_reset:'Contraseña restablecida',phone:'Teléfono',email:'Correo',cedula:'Cédula',birth_date:'Nacimiento',occupation:'Ocupación',first_contact_date:'Primer contacto',interests:'Intereses',observations:'Observaciones',title:'Nombre del evento',category:'Categoría',activity_type:'Actividad',start_time:'Inicio',end_time:'Fin',location:'Lugar',address:'Dirección',price:'Precio',reservation:'Reserva',capacity:'Cupos',status:'Estado',notes:'Notas',attended:'Asistencia',attended_at:'Fecha de asistencia',contacted:'Contacto',ticket_id:'Tiquetera',client_id:'Persona',event_id:'Evento',enrollment_id:'Inscripción',amount:'Abono',date:'Fecha de pago',method:'Medio',note:'Referencia',created_at:'Creación',total_classes:'Clases totales',remaining_classes:'Clases restantes',start_date:'Inicio de tiquetera',expiry_date:'Vencimiento',reminder_date:'Fecha del recordatorio',message:'Recordatorio'};
  let body=`<p style="margin-top:0">${esc(row.summary)}</p>${infoRow('users','Quién',`${row.actor_name}${row.actor_username?' (@'+row.actor_username+')':''}`)}${infoRow('clock','Cuándo',new Intl.DateTimeFormat('es-CO',{timeZone:'America/Bogota',dateStyle:'full',timeStyle:'medium'}).format(new Date(row.created_at)))}${infoRow('leaf','Registro',`${row.entity} ${row.entity_id?'#'+row.entity_id:''}`)}`;
  const changes=details.changed_fields||details.changes;if(changes?.length)body+=`<div class="divider"></div><h3>Campos modificados</h3><p class="sub">${changes.map(k=>esc(labels[k]||k)).join(' · ')}</p>`;
  if(details.before&&details.after)body+=revisionComparison(details.before,details.after);if(details.reason)body+=infoRow('leaf','Motivo',details.reason);if(details.amount!==undefined)body+=infoRow('wallet','Abono',`${money(details.amount)} · ${details.method} · ${details.date}`);
  if(details.price_before!==undefined)body+=infoRow('wallet','Precio acordado',`${details.price_before===null?'Nueva inscripción':money(details.price_before)} → ${money(details.price_after)}`);
  if(details.attended!==undefined)body+=infoRow('check','Asistencia',details.attended?'Marcada':'Sin marcar');
  if(details.sessions_revoked)body+=`<p class="sub" style="margin-top:16px">Se invalidaron las sesiones del usuario editado.</p>`;
  openModal('Detalle de actividad',body,()=>{});document.querySelector('#modal-form button[type=submit]').remove();}
document.addEventListener('click',async ev=>{const t=ev.target.closest('[data-action]');if(!t)return;try{switch(t.dataset.action){case 'logout':t.disabled=true;await api('auth/logout','POST',{});accessUsers=[];activityData=null;accessScreen(false,'Tu sesión está cerrada.');break;case 'new-user':userForm();break;case 'edit-user':userForm(t.dataset.id);break;case 'reload-activity':await loadAccessPage();break;case 'activity-prev':activityOffset=Math.max(0,activityOffset-50);await loadAccessPage();break;case 'activity-next':activityOffset+=50;await loadAccessPage();break;case 'activity-detail':activityDetail(t.dataset.id);break;case 'toggle-password':{const input=document.querySelector('#login-password');input.type=input.type==='password'?'text':'password';t.textContent=input.type==='password'?'Ver':'Ocultar';t.setAttribute('aria-label',input.type==='password'?'Mostrar contraseña':'Ocultar contraseña');break;}}}catch(err){toast(err.message);t.disabled=false;}});
let activitySearchTimer;
document.addEventListener('input',ev=>{if(ev.target.id==='activity-search'){activityQuery=ev.target.value;activityOffset=0;clearTimeout(activitySearchTimer);activitySearchTimer=setTimeout(()=>loadAccessPage(),400);}});
document.addEventListener('change',ev=>{if(['activity-from','activity-to','activity-user'].includes(ev.target.id)){const from=document.querySelector('#activity-from').value,to=document.querySelector('#activity-to').value;if(from&&to&&from>to){toast('Revisa el rango de fechas.');return;}activityFrom=from;activityTo=to;activityUser=document.querySelector('#activity-user')?.value||'';activityOffset=0;loadAccessPage();}});

function hasSection(key){
  const p=currentUser?.permissions;
  if(!p)return key!=='users'||isAdmin();
  if(key==='event')return p.includes('events')||p.includes('calendar');
  return p.includes(({client:'clients',facilitator:'events'})[key]||key);
}
function limitControls(root){
  if(!currentUser?.permissions)return;
  const actions={
    profileCreate:'new-client new-client-enroll new-facilitator signup-create',
    profileEdit:'edit-client edit-facilitator',
    create:'new-event new-event-date duplicate-event new-template new-ticket new-reminder enroll enroll-client enroll-current service-new plan-new catalog-new acct-new-entry add-contra use-template',
    edit:'remove-event edit-event edit-series edit-template delete-template toggle-series edit-enrollment remove-person restore-person move-person attendance pair-add edit-payment complete-reminder assigned-ticket-edit service-delete service-edit plan-delete plan-edit acct-edit-entry acct-void-entry catalog-edit',
    clients:'open-client new-client new-client-enroll signup-create',calendar:'go-calendar',event:'open-event new-event new-event-date enroll-client',
    events:'open-facilitator new-facilitator',accounting:'payments edit-payment refund-person export-csv',tickets:'new-ticket',
    publish:'toggle-series edit-series'
  };
  for(const [grant,buttons] of Object.entries(actions)){
    if(!hasSection(grant))root.querySelectorAll(buttons.split(' ').map(x=>'[data-action="'+x+'"]').join(',')).forEach(e=>e.remove());
  }
  root.querySelectorAll('a[href^="#"]').forEach(a=>{
    const key=a.hash.slice(1).split('/')[0];
    if(key&&!hasSection(key)&&!a.classList.contains('brand'))a.remove();
  });
  if(!hasSection('platform'))root.querySelectorAll('a[href="/platform"]').forEach(e=>e.remove());
}
