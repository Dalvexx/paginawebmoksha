const login = document.querySelector('.nav-login');
if (login) setupAccount(login);

function setupAccount(login) {
  const menu = document.createElement('details');
  menu.className = 'mk-account';
  menu.innerHTML = `
    <summary aria-label="Menú de usuario"><b></b><span>Mi cuenta</span></summary>
    <div class="mk-pop">
      <strong></strong><small></small>
      <a href="/panel/revista" hidden>Revista Moksha <span>↗</span></a>
      <a href="/panel/musica" hidden>Canciones <span>↗</span></a>
      <button data-profile>Datos y configuración</button>
      <button data-exit>Cerrar sesión</button>
      <div role="status"></div>
    </div>`;
  const dialog = document.createElement('dialog');
  dialog.className = 'mk-settings';
  dialog.setAttribute('aria-labelledby','mk-title');
  dialog.innerHTML = `
    <button aria-label="Cerrar" class="mk-close">×</button>
    <h2 id="mk-title">Mi cuenta</h2>
    <p data-username></p>
    <form>
      <label>Nombre completo<input name="fullName" required maxlength="80" autocomplete="name"></label>
      <small>Este nombre también se usa en el CMR.</small>
      <button class="mk-save">Guardar cambios</button>
    </form>
    <h3>Seguridad</h3>
    <p data-expiry></p>
    <button data-others>Cerrar las demás sesiones editoriales</button>
    <div role="status"></div>`;
  const find = selector => menu.querySelector(selector);
  const field = dialog.querySelector('input');
  const message = dialog.querySelector('[role=status]');
  let session, expiryTimer, version = 0;
  function render(data) {
    clearTimeout(expiryTimer);
    session = data;
    if (!data) {
      dialog.close();
      menu.open = false;
      if (menu.isConnected) menu.replaceWith(login);
      return;
    }
    if (data.expiresAt) expiryTimer = setTimeout(() => render(null), Math.max(0,data.expiresAt-Date.now()));
    const {name,username,grants} = data.user;
    find('b').textContent = name.trim().split(/\s+/).slice(0,2).map(part=>part[0]).join('').toUpperCase();
    find('strong').textContent = name;
    find('small').textContent = '@'+username;
    for (const [path,kind] of [['revista','blog'],['musica','music']]) {
      find(`a[href="/panel/${path}"]`).hidden = !grants.some(g=>['site.admin',kind+'.edit',kind+'.publish'].includes(g));
    }
    if (login.isConnected) login.replaceWith(menu);
  }
  async function refresh() {
    const id = ++version;
    try {
      const response = await fetch('/api/site/session',{cache:'no-store'});
      const data = response.ok ? await response.json() : null;
      if (id !== version) return;
      if (data && document.querySelector('#platform-login')) return location.replace('/panel');
      if (session && session.csrf !== data?.csrf) {
        dialog.close();
        menu.open = false;
      }
      render(data);
    } catch {
      if (id === version) render(null);
    }
  }
  async function post(button,body,status,done) {
    button.disabled = true;
    status.textContent = '';
    const current = session;
    try {
      const response = await fetch(body?'/api/site/editor/account':'/api/site/logout',{
        method:'POST',headers:{'Content-Type':'application/json','x-moksha-csrf':current.csrf},
        body:JSON.stringify(body || {})
      });
      const result = await response.json();
      if (!response.ok) throw Error(result.error || 'Inténtalo de nuevo.');
      if (session?.csrf === current.csrf) done(result);
    } catch(error) {
      status.textContent = error.message;
    } finally { button.disabled = false; }
  }
  find('[data-profile]').onclick = () => {
    menu.open = false;
    find('summary').focus();
    if (!dialog.isConnected) document.body.append(dialog);
    field.value = session.user.name;
    message.textContent = '';
    dialog.querySelector('[data-username]').textContent = '@'+session.user.username;
    const expiry = new Date(session.expiresAt).toLocaleString('es-CO',{dateStyle:'medium',timeStyle:'short'});
    dialog.querySelector('[data-expiry]').textContent = 'Sesión válida hasta el '+expiry+'.'+(session.remembered?'':' Se cierra tras 30 minutos de inactividad.');
    dialog.showModal();
  };
  dialog.querySelector('.mk-close').onclick = () => dialog.close();
  dialog.querySelector('form').onsubmit = event => {
    event.preventDefault();
    post(dialog.querySelector('.mk-save'),{name:field.value},message,result=>{
      session.user.name = field.value = result.name;
      render(session);
      message.textContent = 'Cambios guardados.';
    });
  };
  dialog.querySelector('[data-others]').onclick = event => {
    if (confirm('¿Cerrar las otras sesiones editoriales? Guarda antes los cambios en esos dispositivos.'))
      post(event.currentTarget,{action:'logoutOthers'},message,()=>message.textContent='Las demás sesiones se cerraron.');
  };
  find('[data-exit]').onclick = event => post(event.currentTarget,null,find('[role=status]'),()=>{
    ++version;
    render(null);
    login.focus();
  });
  document.addEventListener('click',event=>{if (!menu.contains(event.target)) menu.open=false;});
  document.addEventListener('keydown',event=>{
    if (event.key==='Escape' && menu.open) {menu.open=false;find('summary').focus();}
  });
  menu.addEventListener('focusout',event=>{if(event.relatedTarget && !menu.contains(event.relatedTarget)) menu.open=false;});
  window.addEventListener('pageshow',event=>{if(event.persisted) refresh();});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden) refresh();});
  refresh();
}
