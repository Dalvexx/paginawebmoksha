import {writers,writer,tagKey,tags,catalog} from './revista-meta.js';
import {escapeHtml as e,legacyDocument,renderDocument,importChart,chartFromLyrics,remapAnchors,suggestKey,documentText} from './editorial-document.js';
import {chordVoicings,frettedMidi,diagramSvg,parseChord,soundingChord,transposeChord} from './music-guitar.js';
import {playGuitarChord} from './music-guitar-audio.js';
import {journalTopics} from './journal-data.js';
const app=document.querySelector('#ed-app'),dialog=document.querySelector('#ed-dialog');
let baseline='',user,csrf,kind,entry,rich,dirty=false,saving=false,timer,payload,lastText='',undo=[],redo=[],profiles=[],users=[],lyricsSelection=0,loadId=0,activeLocation=location.pathname+location.search;
const $=s=>app.querySelector(s),$$=s=>[...app.querySelectorAll(s)];
const can=k=>user.grants.some(x=>['site.admin',k+'.edit',k+'.publish'].includes(x));
const admin=k=>user.grants.some(x=>['site.admin',k+'.publish'].includes(x));
const total=()=>user.grants.includes('site.admin');
const pathFor=k=>k==='blog'?'revista':'musica';
const date=v=>v?new Intl.DateTimeFormat('es-CO',{dateStyle:'medium',timeZone:'America/Bogota'}).format(new Date(v)):'—';
const musicCredit=p=>{if(p.artist&&p.artist!=='Autor por identificar')return p.artist;const names=(p.credits||[]).filter(c=>c.role==='performer').map(c=>c.name);return names.length>2?names.slice(0,2).join(', ')+' y colaboradores':names.join(', ')||p.version?.performers||'Intérprete por identificar';};
const author=p=>typeof p.author==='string'?p.author:p.author?.name||p.artist||'Moksha';
const btn=(label,action,primary=false)=>`<button type="button" data-ed="${action}" class="ed-btn ${primary?'ed-primary':''}">${label}</button>`;
async function api(path,method='GET',body){const r=await fetch('/api/site/editor/'+path,{method,headers:{'Content-Type':'application/json','x-moksha-csrf':csrf},body:body===undefined?undefined:JSON.stringify(body)});const b=await r.json();if(!r.ok)throw Object.assign(Error(b.error||'No se pudo completar la solicitud.'),{status:r.status});return b;}
const field=(label,name,value='',type='text')=>`<label class="ed-field">${label}<${type==='textarea'?'textarea':'input'} name="${name}" ${type!=='textarea'?`type="${type}" value="${e(value)}"`:''}>${type==='textarea'?e(value)+'</textarea>':''}</label>`;
const select=(label,name,options,value)=>`<label class="ed-field">${label}<select name="${name}">${options.map(([v,t])=>`<option value="${e(v)}" ${v===value?'selected':''}>${e(t)}</option>`).join('')}</select></label>`;
function message(text){const node=$('[data-save-status]');if(node)node.textContent=text;}
function modal(html){dialog.classList.remove('ed-wide');dialog.innerHTML=`<button class="ed-dialog-close" type="button" aria-label="Cerrar">×</button>${html}`;dialog.querySelector('.ed-dialog-close').onclick=()=>dialog.close();dialog.showModal();}
function error(err){message(err.message);modal(`<p class="ed-kicker">No se pudo completar</p><h2>${e(err.status===409?'Hay una versión más reciente':'Revisa este detalle')}</h2><p>${e(err.message)}</p>${btn('Cerrar','close-modal')}`);dialog.querySelector('[data-ed]').onclick=()=>dialog.close();}
async function navigate(path){if(dirty&&!confirm('Hay cambios sin guardar. ¿Quieres salir?'))return;clearTimeout(timer);rich?.destroy();rich=null;history.pushState(null,'',path);await route();}
async function route(){activeLocation=location.pathname+location.search;const stamp=++loadId;dirty=false;const parts=location.pathname.split('/').filter(Boolean);kind=parts[1]==='revista'?'blog':parts[1]==='musica'?'music':null;app.innerHTML='<p class="ed-loading">Cargando…</p>';
 try{if(!kind){const available=['blog','music'].filter(can),results=await Promise.all(available.map(k=>api(k)));if(stamp!==loadId)return;app.innerHTML=`<section class="ed-welcome"><p class="ed-kicker">Un espacio para compartir conocimiento</p><h1>¿Qué vamos a crear hoy?</h1><p>Elige tu espacio. Cada historia y cada canción tienen un lugar.</p></section><div class="ed-doors">${available.map((k,i)=>`<a class="ed-door ${k==='music'?'ed-door-dark':''}" href="/panel/${pathFor(k)}"><div class="ed-door-art" aria-hidden="true">${k==='blog'?'<span class="ed-lines">Aa</span>':'<span class="ed-notes">♪</span>'}</div><div><p class="ed-kicker">${k==='blog'?'REVISTA MOKSHA':'MÚSICA MEDICINA'}</p><h2>${k==='blog'?'Ideas que acompañan.':'Canciones que nos unen.'}</h2><p>${k==='blog'?'Artículos, guías y reflexiones para comprendernos y compartir conocimiento.':'Letra, acordes y versiones para cuidar y compartir nuestro archivo musical.'}</p><footer><span>${results[i].meta.counts.all} contenidos · ${results[i].meta.counts.draft} borradores</span><b>Entrar ↗</b></footer></div></a>`).join('')}</div>`;return;}
 if(!can(kind))throw Error('Tu perfil no tiene acceso a esta categoría.');if(parts[2])await edit(parts[2]);else await listing();}catch(err){app.innerHTML=`<section class="ed-welcome"><h1>No se pudo abrir este espacio.</h1><p>${e(err.message)}</p><a class="ed-btn" href="/panel">Volver al panel</a></section>`;}}
async function listing(){const viewStamp=loadId;const q=new URLSearchParams(location.search),result=await api(kind+'?'+q);if(total()&&!users.length)users=(await api('users')).data;if(viewStamp!==loadId)return;
 app.innerHTML=`<div class="ed-list-head"><div><a class="ed-back" href="/panel">← Tus espacios</a><p class="ed-kicker">${kind==='blog'?'REVISTA MOKSHA':'ARCHIVO MUSICAL'}</p><h1>${kind==='blog'?'Una idea puede abrir caminos.':'Cada canción guarda una historia.'}</h1><p>Organiza, prepara y revisa tus ${kind==='blog'?'artículos':'canciones'}.</p></div><a class="ed-btn ed-primary" href="/panel/${pathFor(kind)}/nuevo">＋ Crear ${kind==='blog'?'artículo':'canción'}</a></div><section class="ed-list-panel"><form class="ed-filters"><div class="ed-tabs">${[['all','Todos'],['draft','Borradores'],['published','Publicados']].map(([v,t])=>`<button type="button" data-status="${v}" class="${(q.get('status')||'all')===v?'active':''}">${t} <span>${result.meta.counts[v]}</span></button>`).join('')}</div><input type="search" name="q" placeholder="Buscar por título${kind==='music'?' o artista':', autor o etiqueta'}…" value="${e(q.get('q'))}">${select('Fecha de','dateField',[['updated_at','Modificación'],['created_at','Creación'],['published_at','Publicación']],q.get('dateField')||'updated_at')}${field('Desde','from',q.get('from')||'','date')}${field('Hasta','to',q.get('to')||'','date')}${select('Orden','sort',[['date','Más recientes'],['title','Nombre A–Z']],q.get('sort')||'date')}${total()?select('Autor editorial','owner',[['','Todos'],...users.map(u=>[String(u.id),u.name])],q.get('owner')||''):''}<button class="ed-btn" type="submit">Filtrar</button></form><div class="ed-table-head"><span>#</span><span>Contenido</span><span>Estado</span><span>Fechas</span><span>Acciones</span></div>${result.data.map((r,i)=>`<article class="ed-list-row"><span class="ed-number">${String((result.meta.page-1)*20+i+1).padStart(2,'0')}</span><div><a class="ed-row-title" href="/panel/${pathFor(kind)}/${r.slug}">${e(r.payload.title)}</a><small>${e(kind==='blog'?author(r.payload):musicCredit(r.payload))}${r.owner_id||r.assignments.length?'':' · Pendiente de asignación'}</small></div><div class="ed-states"><span class="ed-badge ${r.status==='published'?'ed-published':''}">${r.status==='published'?'Publicado':'Borrador'}</span>${r.hasPending?'<span class="ed-badge ed-review">Revisión pendiente</span>':''}${r.review_state==='submitted'?'<span class="ed-badge ed-review">En revisión</span>':''}</div><div class="ed-dates"><span>Creación <b>${date(r.created_at)}</b></span><span>Publicación <b>${r.imported_at&&!r.created_at?'Fecha histórica sin confirmar':date(r.published_at)}</b></span><span>Modificación <b>${date(r.updated_at)}</b></span>${r.imported_at?`<span>Importación <b>${date(r.imported_at)}</b></span>`:''}</div><div class="ed-row-actions"><a href="/panel/${pathFor(kind)}/${r.slug}">Editar ↗</a><a target="_blank" href="/panel/vista-previa/${kind}/${r.slug}">Vista previa</a>${kind==='blog'&&admin(kind)?`<button class="ed-delete" data-delete="${r.slug}">Borrar</button>`:''}${total()?`<button data-assign="${r.slug}">Asignar</button>`:''}</div></article>`).join('')||'<div class="ed-empty"><h2>Un espacio listo para crear.</h2><p>No hay contenidos con estos filtros.</p></div>'}<footer class="ed-pagination"><span>${result.meta.total} contenidos · Página ${result.meta.page} de ${result.meta.pages}</span><div>${result.meta.page>1?btn('← Anterior','prev'):''}${result.meta.page<result.meta.pages?btn('Siguiente →','next'):''}</div></footer></section>`;
 $('.ed-filters').onsubmit=ev=>{ev.preventDefault();const next=new URLSearchParams(new FormData(ev.currentTarget));next.set('status',q.get('status')||'all');navigate(location.pathname+'?'+next);};$$('[data-status]').forEach(b=>b.onclick=()=>{q.set('status',b.dataset.status);q.delete('page');navigate(location.pathname+'?'+q);});$$('[data-ed]').forEach(b=>b.onclick=()=>{q.set('page',result.meta.page+(b.dataset.ed==='prev'?-1:1));navigate(location.pathname+'?'+q);});$$('[data-delete]').forEach(b=>b.onclick=()=>deleteArticle(b.dataset.delete));$$('[data-assign]').forEach(b=>b.onclick=()=>assign(b.dataset.assign));}
async function assign(slug){try{const item=await api(kind+'/'+slug);if(!users.length)users=(await api('users')).data;const eligible=users.filter(u=>u.grants.some(x=>['site.admin',kind+'.edit',kind+'.publish'].includes(x)));modal(`<p class="ed-kicker">Equipo editorial</p><h2>Asignar contenido</h2><p>${e(item.payload.title)}</p><form>${eligible.map(u=>`<label class="ed-check"><input type="checkbox" name="user" value="${u.id}" ${item.assignments.includes(u.id)?'checked':''}>${e(u.name)}</label>`).join('')}<button class="ed-btn ed-primary">Guardar asignación</button></form>`);dialog.querySelector('form').onsubmit=async ev=>{ev.preventDefault();try{await api(kind+'/'+slug+'/assign','POST',{revision:item.revision,users:new FormData(ev.currentTarget).getAll('user').map(Number)});dialog.close();if(location.pathname.endsWith('/'+slug))await edit(slug);else listing();}catch(err){error(err);}};}catch(err){error(err);}}
function fitTitle(){const title=$('.ed-canvas-title');if(!title)return;title.style.height='auto';title.style.height=(title.scrollHeight+4)+'px';}
window.addEventListener('resize',fitTitle);
function markDirty(){dirty=true;message('Cambios sin guardar');clearTimeout(timer);timer=setTimeout(()=>save().catch(error),1500);}
function collect(){if(!payload)return;for(const name of ['topic','imageAlt','seoTitle','seoDescription','key','spotify','youtube']){const input=$('[data-settings] [name='+name+']');if(input)payload[name]=input.value;}for(const input of $$('[data-meta]')){const name=input.name;payload[name]=input.type==='checkbox'?input.checked:input.value;}if(kind==='blog'){const by=writers.find(w=>w.id===$('[name=writerId]').value);payload.author=by?{id:by.id,name:by.name,kind:'person'}:{name:'Moksha',kind:'collective'};payload.science=payload.tags.some(t=>tagKey(t)==='ciencia');payload.format||='Artículo';payload.nextStep??={label:'Seguir leyendo',href:'/revista'};if(rich)payload.document=rich.getJSON();updateJournalInfo();}else{payload.capo=Number($('[name=capo]').value)||0;payload.chart=chartFromLyrics(payload.lyrics);}}
async function save(){if(saving){await new Promise(r=>setTimeout(r,200));return save();}clearTimeout(timer);collect();if(entry&&!dirty)return true;if(!String(payload.title||'').trim()){message('Escribe un título para guardar.');return false;}let slug=entry?.slug||$('[name=slug]').value;if(!slug){slug=payload.title.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,95);$('[name=slug]').value=slug;}if(kind==='blog'&&slug==='ciencia')throw Error('La dirección «ciencia» corresponde a una sección. Elige otra dirección.');if(slug==='nuevo')throw Error('Elige una dirección distinta de «nuevo».');const data=structuredClone(payload),saveStamp=loadId;if(entry&&JSON.stringify(data)===baseline){dirty=false;message('Guardado · sin cambios pendientes');return true;}saving=true;message('Guardando…');try{const result=await api(kind+'/'+slug,'PUT',{revision:entry?.revision??0,create:!entry,payload:data});if(saveStamp!==loadId)return true;entry=result;baseline=JSON.stringify(data);if(kind==='blog')$('[data-tag-search]').dispatchEvent(new Event('saved'));if(!location.pathname.endsWith('/'+slug))history.replaceState(null,'','/panel/'+pathFor(kind)+'/'+slug);activeLocation=location.pathname+location.search;dirty=JSON.stringify(payload)!==JSON.stringify(data);message(dirty?'Hay nuevos cambios…':'Guardado · '+new Date().toLocaleTimeString('es-CO',{hour:'2-digit',minute:'2-digit'}));if(dirty)timer=setTimeout(()=>save().catch(error),1500);return true;}catch(err){if(saveStamp!==loadId)return false;dirty=true;message(err.message);throw err;}finally{saving=false;}}
async function edit(slug){const viewStamp=loadId;const loadedEntry=slug==='nuevo'?null:await api(kind+'/'+slug);if(viewStamp!==loadId)return;rich?.destroy();rich=null;entry=loadedEntry;payload=structuredClone(entry?.payload||{title:'',summary:'',author:{name:'Moksha',kind:'collective'},topic:'bienestar-emocional',format:'Artículo',sections:[],chords:[],chart:'',artist:'Autor por identificar',artistSlug:'autor-por-identificar',credits:[],capo:0});if(kind==='blog'){payload.tags=tags(payload);payload.document=payload.document||legacyDocument(payload);}else{payload.lyrics=payload.lyrics||importChart(payload.chart);lastText=payload.lyrics.text;undo=[];redo=[];}
 const published=entry?.status==='published';app.innerHTML=`<div class="ed-work-head"><a class="ed-back" href="/panel/${pathFor(kind)}">← ${kind==='blog'?'Revista Moksha':'Música medicina'}</a><div class="ed-work-actions"><span data-save-status role="status" aria-live="polite">${published?'Publicado · los cambios se guardan aparte':'Borrador'}</span>${kind==='blog'?'<button type="button" class="ed-btn" data-import>Importar Markdown</button><input type="file" data-markdown hidden accept=".md,.markdown">':''}${kind==='blog'&&admin(kind)?'':btn('Vista previa','preview')}${btn('Guardar','save')}${btn('Solicitar revisión','submit')}${admin(kind)?btn(published?'Revisar cambios':'Revisar y publicar','review',true):''}${entry?btn('Historial','history'):''}</div></div>${entry?.review_note?`<div class="ed-review-note"><strong>Observación editorial</strong><p>${e(entry.review_note)}</p></div>`:''}<div class="ed-workspace ${kind==='music'?'ed-music-workspace':'ed-journal-workspace'}"><section class="ed-canvas-wrap">${kind==='blog'?blogToolbar():songToolbar()}<div class="ed-canvas ${kind==='music'?'ed-song-canvas':''}"><p class="ed-kicker">MOKSHA / ${kind==='blog'?'REVISTA':'CANCIONERO'}</p><textarea class="ed-canvas-title" rows="1" name="title" data-meta aria-label="Título" placeholder="${kind==='blog'?'El título de tu próxima historia…':'Nombre de la canción…'}">${e(payload.title)}</textarea>${kind==='blog'?`<textarea class="ed-deck" name="summary" aria-label="Introducción del artículo" data-meta placeholder="Una introducción que invite a leer…">${e(payload.summary)}</textarea><div class="ed-story-info"><span data-ed-stats></span><span>Los títulos H2 crean el índice del artículo.</span></div><div class="ed-rich j-reading" data-rich></div>`:`<p class="ed-song-credit" data-song-credit>${e(musicCredit(payload))}</p><details class="ed-score-details"><summary>Ver letra con acordes · toca un acorde para editarlo</summary><div data-score-preview class="ed-score-preview"></div></details><label class="ed-lyrics-label">LETRA · Selecciona una palabra para añadir su acorde<textarea data-lyrics spellcheck="false" aria-label="Letra de la canción">${e(payload.lyrics.text)}</textarea></label><div data-orphans></div>`}</div></section><aside class="ed-settings"><div class="ed-settings-head"><p class="ed-kicker">Ajustes de publicación</p><h2>${kind==='blog'?'Tu artículo.':'Tu canción.'}</h2></div><form data-settings>${settingsFields()}${field('Dirección de la página','slug',entry?.slug||'')}<p class="ed-help">La dirección se crea a partir del título y permanece estable tras el primer guardado.</p></form>${entry&&total()?btn('Asignar al equipo','assign'):''}${published&&admin(kind)?btn('Retirar publicación','unpublish'):''}</aside></div>`;
 if(entry)$('[name=slug]').readOnly=true;
 $('[data-settings]').onsubmit=ev=>ev.preventDefault();$$('[data-meta], [data-settings] input, [data-settings] select, [data-settings] textarea').filter(input=>!input.matches('[data-profile-search],[data-tag-search],[name=creditRole]')).forEach(input=>input.addEventListener('input',()=>{collect();markDirty();}));
 $$('[data-ed]').forEach(b=>b.onclick=()=>action(b.dataset.ed).catch(error));
 requestAnimationFrame(fitTitle);$('[name=title]').addEventListener('input',fitTitle);if(kind==='blog'){const {mountRich}=await import('./editorial-rich.bundle.js');if(viewStamp!==loadId)return;rich=mountRich($('[data-rich]'),payload.document,doc=>{payload.document=doc;updateJournalInfo();markDirty();});wireRich();wireArticle();}else wireSong();collect();baseline=JSON.stringify(payload);
}
function articleFields(){
 const section=(label,body)=>`<details class="article-section"><summary>${label}</summary><div>${body}</div></details>`;
 return `<p class="ed-help">Publicado por <strong>Moksha</strong></p>
 ${select('Crédito de autor','writerId',[['','Solo Moksha'],...writers.map(w=>[w.id,w.name])],writer(payload)?.id||'')}
 ${select('Tema principal','topic',journalTopics.map(t=>[t.slug,t.name]),payload.topic)}
 <div class="article-tags"><label class="ed-field">Etiquetas<input type="search" data-tag-search placeholder="Buscar o crear etiqueta…" maxlength="80" autocomplete="off"></label>
 <div data-picks></div><div data-options></div></div>
 ${section('Portada',`<div class="ed-cover">${payload.image?`<img src="${e(payload.image)}" alt="Portada">`:''}${btn('Elegir portada','cover')}${payload.imageOriginalId?btn('Volver a recortar','recrop-cover'):''}</div>${field('Descripción de la imagen','imageAlt',payload.imageAlt||'')}`)}
 ${journalSettings()}`;
}
function wireArticle(){
 const hints={
 writerId:'Moksha firma siempre. Elige una persona para acreditar su trabajo y reunir sus artículos en un filtro.',
 topic:'Elige la sección de la revista en la que mejor encaja el artículo.',
 tags:'Añade temas concretos. Medita con Moksha lo incluye en el filtro de la app. Ciencia lo incluye en Ciencia. Los números cuentan artículos que puedes editar, incluidos borradores.',
 imageAlt:'Describe la portada para quien usa un lector de pantalla. Actualiza el texto al cambiar la imagen.',
 seoTitle:'Personalízalo solo si otro título explica mejor el artículo en las búsquedas.',
 seoDescription:'Resume la lectura para buscadores. Si lo dejas vacío se usará la introducción.',
 slug:'Es la última parte de la dirección. Se genera con el título y solo puedes cambiarla antes de guardar.'
 };
 const form=$('[data-settings]'),search=$('[data-tag-search]');
 const advanced=document.createElement('details');
 advanced.className='article-section';advanced.innerHTML='<summary>Dirección de la página</summary>';
 advanced.append(form.querySelector('[name=slug]').closest('label'),form.lastElementChild);
 form.append(advanced);
 function explain(target,key,description){
   const b=document.createElement('button'),p=document.createElement('p');
   b.type='button';b.className='article-info';b.textContent='i';
   b.setAttribute('aria-label','Información sobre '+key);
   p.id='hint-'+key.replaceAll(' ','-');p.className='article-tip';p.hidden=true;p.textContent=description;
   b.setAttribute('aria-controls',p.id);b.setAttribute('aria-expanded','false');
   b.onclick=()=>{p.hidden=!p.hidden;b.setAttribute('aria-expanded',String(!p.hidden));};
   const box=document.createElement('div');box.className='article-control';target.before(box);box.append(target,b,p);
 }
 for(const [key,text] of Object.entries(hints)){
   const label=(key==='tags'?search:form.elements[key]).closest('label');
   explain(label,label.firstChild.textContent,text);
 }
 explain($('.ed-cover'),'portada','Elige la imagen que aparece en la revista y en la cabecera del artículo.');
 if($('[data-ed=assign]'))explain($('[data-ed=assign]'),'asignación','Permite que otros editores trabajen en este borrador. No cambia la firma.');
 let options=catalog([]);

 const count=name=>options.find(o=>tagKey(o.name)===tagKey(name))?.count||0;
 const chosen=()=>payload.tags.map(tagKey);
 function draw(){
   const term=search.value.trim(),key=tagKey(term);
   const found=options.filter(o=>!chosen().includes(tagKey(o.name))&&tagKey(o.name).includes(key))
     .sort((a,b)=>Number(tagKey(b.name)===key)-Number(tagKey(a.name)===key));
   const exact=chosen().includes(key)||found.some(o=>tagKey(o.name)===key);
   if(term&&!exact){found.splice(5);found.push({name:term,create:true});}
   const button=(text,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=fn;return b;};
   $('[data-picks]').replaceChildren(...payload.tags.map(name=>button(name+' · '+count(name)+' ×',()=>{
     payload.tags=payload.tags.filter(x=>x!==name);markDirty();draw();
   })));
   $('[data-options]').replaceChildren(...found.slice(0,term?6:2).map(o=>button(o.create?'＋ Crear «'+o.name+'»':o.name+' · '+o.count,()=>{
     if(o.create)options.push({name:o.name,count:0});
     payload.tags.push(o.name);search.value='';markDirty();draw();search.focus();
   })));
 }
 draw();
 const stamp=loadId;
 const reloadTags=()=>api('blog?catalog=1').then(result=>{if(stamp===loadId&&result.meta.tagCatalog){
   options=result.meta.tagCatalog;
   for(const name of payload.tags)if(!options.some(o=>tagKey(o.name)===tagKey(name)))options.push({name,count:0});
   draw();
 }}).catch(error);
 search.addEventListener('saved',reloadTags);reloadTags();
 search.oninput=draw;
 search.onkeydown=ev=>{if(ev.key==='Enter'){ev.preventDefault();if(search.value.trim()&&!chosen().includes(tagKey(search.value)))$('[data-options] button')?.click();}};
 const file=$('[data-markdown]');
 $('[data-import]').title='Carga un archivo .md o .markdown para editar su texto. Las imágenes se añaden desde el editor.';
 $('[data-import]').onclick=()=>file.click();
 file.onchange=async()=>{
  const f=file.files[0];file.value='';if(!f)return;
  try{
   if(f.size>500000||!/(\.md|\.markdown)$/i.test(f.name))throw Error('Elige un archivo Markdown de hasta 500 KB.');
   const {parseMarkdown}=await import('./revista-markdown.js');
   const next=parseMarkdown(await f.text());
   if(stamp!==loadId)return;
   if((payload.title||!rich.isEmpty)&&!confirm('¿Reemplazar el cuerpo del artículo y usar el título del archivo si lo incluye?'))return;
   if(next.title){$('[name=title]').value=next.title;fitTitle();}
   rich.commands.setContent(next.document);collect();markDirty();message('Markdown importado. Revisa el texto antes de publicar.');
  }catch(err){error(err);}
 };
}
function settingsFields(){if(kind==='blog')return articleFields();
 return `${select('Capotraste','capo',[['0','Sin capotraste'],...Array.from({length:12},(_,i)=>[String(i+1),'Traste '+(i+1)])],String(payload.capo||0))}<div class="ed-tone"><p data-tone>Por confirmar</p>${field('Tonalidad de las formas','key',payload.key||'')}${btn('Confirmar tonalidad','confirm-key')}</div><div class="ed-profile-picker"><h3>Créditos</h3>${select('Añadir como','creditRole',[['performer','Intérprete'],['composer','Compositor']],'performer')}<input type="search" data-profile-search placeholder="Buscar o crear perfil…"><div data-profile-results></div><div data-credits></div></div>${field('Versión en Spotify','spotify',payload.spotify|| (payload.version?.source==='Spotify'?payload.version.url:''))}${field('Versión en YouTube','youtube',payload.youtube||(payload.version?.source==='YouTube'?payload.version.url:''))}${btn('Obtener información de la versión','version')}<div data-version-info>${payload.version?.cover?`<img src="${e(payload.version.cover)}" alt="Portada de la versión">`:''}<small>${e(payload.version?.performers||'')}</small></div>${btn('Subir audio propio','audio')}<div data-audio>${payload.audio?`<audio controls preload="none" src="${e(payload.audio)}"></audio>`:''}</div>`;}
function blogToolbar() {
  const button = (command, text, label = text) =>
    `<button type="button" data-format="${command}" title="${label}" aria-label="${label}">${text}</button>`;
  return `<div class="ed-toolbar" role="group" aria-label="Formato del artículo">
    ${button('undo','↶','Deshacer')}${button('redo','↷','Rehacer')}
    <select data-heading aria-label="Tipo de texto">
      <option value="0">Párrafo</option>
      <option value="2">Sección · H2</option>
      <option value="3">Subtítulo · H3</option>
      <option value="4">Subtítulo · H4</option>
    </select>
    <select data-font aria-label="Fuente"><option>Georgia</option><option>Montserrat</option><option>Arial</option></select>
    <select data-size aria-label="Tamaño">${[14,16,18,20,24,32,40].map(n=>`<option>${n}</option>`).join('')}</select>
    ${button('bold','<b>B</b>','Negrita')}${button('italic','<i>I</i>','Cursiva')}
    ${button('underline','<u>U</u>','Subrayado')}${button('strike','<s>S</s>','Tachado')}
    ${button('highlight','Resaltar')}${button('clear','Limpiar','Quitar formato del texto')}
    ${[['left','⇤','Alinear a la izquierda'],['center','≡','Centrar'],['right','⇥','Alinear a la derecha']].map(([value,text,label])=>
      `<button type="button" data-align="${value}" title="${label}" aria-label="${label}">${text}</button>`).join('')}
    ${button('bulletList','• Lista','Viñetas')}${button('orderedList','1. Lista','Lista numerada')}
    ${button('blockquote','“ Cita')}${button('horizontalRule','Separador')}${button('link','Enlace')}
    ${button('image','Imagen')}${button('youtube','YouTube')}${button('cta','Botón')}${button('columns','2 columnas')}
  </div>`;
}

function journalSettings() {
  return `<details class="ed-search-settings">
    <summary>Posicionamiento en buscadores</summary>
    <p class="ed-help">Por defecto se usan el título y la introducción. Puedes personalizarlos para los buscadores.</p>
    ${field('Título SEO','seoTitle',payload.seoTitle || '')}
    ${field('Descripción SEO','seoDescription',payload.seoDescription || '','textarea')}
    <div class="ed-snippet"><strong data-snippet-title></strong><p data-snippet-description></p></div>
  </details>`;
}

function updateJournalInfo() {
  const text = documentText(payload.document).trim();
  const words = text ? text.split(/\s+/).length : 0;
  const minutes = Math.max(1, Math.ceil(words / 180));
  $('[data-ed-stats]').textContent = `${words} ${words === 1 ? 'palabra' : 'palabras'} · ${minutes} min de lectura`;
  $('[data-snippet-title]').textContent = payload.seoTitle?.trim() || (payload.title || 'Título del artículo') + ' | Revista Moksha';
  $('[data-snippet-description]').textContent = payload.seoDescription?.trim() || payload.summary || text.slice(0,160);
}

const songToolbar=()=>`<div class="ed-toolbar ed-song-toolbar">${btn('↶ Deshacer','lyrics-undo')}${btn('↷ Rehacer','lyrics-redo')}<input data-chord-entry list="ed-chords" placeholder="Acorde: Am, Fmaj7…" aria-label="Acorde"><datalist id="ed-chords">${['C','Cm','Cmaj7','D','Dm','E','Em','F','Fm','Fmaj7','G','Gm','A','Am','B','Bm','B7'].map(c=>`<option>${c}</option>`).join('')}</datalist>${btn('＋ Anclar acorde','anchor',true)}${btn('＋ Sección','section')}${btn('−½ tono','transpose-down')}${btn('+½ tono','transpose-up')}<span data-chord-sound></span></div>`;
function wireRich() {
  const marks = ['bold','italic','underline','strike','highlight','bulletList','orderedList','blockquote','link'];
  const commands = {
    undo:'undo', redo:'redo', bold:'toggleBold', italic:'toggleItalic', underline:'toggleUnderline',
    strike:'toggleStrike', highlight:'toggleHighlight', clear:'unsetAllMarks', blockquote:'toggleBlockquote',
    bulletList:'toggleBulletList', orderedList:'toggleOrderedList', horizontalRule:'setHorizontalRule'
  };
  const sync = () => {
    for (const button of $$('[data-format]')) {
      const name = button.dataset.format;
      if (marks.includes(name)) button.setAttribute('aria-pressed', String(rich.isActive(name)));
    }
    for (const button of $$('[data-align]')) {
      button.setAttribute('aria-pressed', String(rich.isActive({textAlign:button.dataset.align})));
    }
    $('[data-heading]').value = String(rich.getAttributes('heading').level || 0);
    const style = rich.getAttributes('textStyle');
    $('[data-font]').value = style.fontFamily || 'Georgia';
    $('[data-size]').value = (style.fontSize || '18px').replace('px','');
  };
  rich.on('transaction',sync);
  sync();
  updateJournalInfo();
 $$('[data-format]').forEach(b=>{b.onmousedown=ev=>ev.preventDefault();b.onclick=async()=>{const c=b.dataset.format;if(commands[c]){rich.chain().focus()[commands[c]]().run();return;}if(c==='columns'){if(rich.isActive('columns')){message('No se pueden anidar columnas.');return;}rich.chain().focus().insertContent({type:'columns',content:[{type:'column',content:[{type:'paragraph'}]},{type:'column',content:[{type:'paragraph'}]}]}).run();return;}if(c==='image'){const result=await chooseImage();if(result)rich.chain().focus().setImage(result).run();return;}if(c==='link'){const href=prompt('Enlace de la palabra seleccionada',rich.getAttributes('link').href||'https://');if(href!==null){if(!href)rich.chain().focus().unsetLink().run();else rich.chain().focus().setLink({href}).run();}return;}if(c==='youtube'){const src=prompt('Enlace del video de YouTube');if(src)rich.commands.setYoutubeVideo({src});return;}if(c==='cta'){const label=prompt('Texto del botón');if(!label)return;const href=prompt('Enlace del botón','https://');if(href)rich.chain().focus().insertContent({type:'cta',attrs:{label,href}}).run();}};});
 $('[data-heading]').onchange=ev=>{const n=Number(ev.target.value);n?rich.chain().focus().setHeading({level:n}).run():rich.chain().focus().setParagraph().run();};$('[data-font]').onchange=ev=>rich.chain().focus().setFontFamily(ev.target.value).run();$('[data-size]').onchange=ev=>rich.chain().focus().setMark('textStyle',{fontSize:ev.target.value+'px'}).run();$$('[data-align]').forEach(b=>b.onclick=()=>rich.chain().focus().setTextAlign(b.dataset.align).run());
 $('[data-rich]').addEventListener('dblclick',async ev=>{if(ev.target.tagName!=='IMG')return;const attrs=rich.getAttributes('image');const result=await chooseImage(attrs.originalId,attrs.src);if(result)rich.chain().focus().updateAttributes('image',result).run();});}
const songSnapshot=()=>({lyrics:structuredClone(payload.lyrics),key:payload.key,keyConfirmed:payload.keyConfirmed});
function rememberSong(){undo.push(songSnapshot());redo=[];}
function wireSong(){let profileRequest=0;const area=$('[data-lyrics]');$('[name=key]').addEventListener('input',()=>{payload.keyConfirmed=false;drawSong();});area.onselect=area.onclick=area.onkeyup=()=>{lyricsSelection=area.selectionStart;};area.oninput=()=>{rememberSong();payload.lyrics.anchors=remapAnchors(lastText,area.value,payload.lyrics.anchors);payload.lyrics.text=area.value;lastText=area.value;lyricsSelection=area.selectionStart;drawSong();markDirty();};$('[name=capo]').onchange=()=>{collect();drawSong();markDirty();};$('[data-chord-entry]').oninput=()=>{const c=$('[data-chord-entry]').value,v=chordVoicings(c)[0];$('[data-chord-sound]').innerHTML=v?diagramSvg(v,c):'';if(v)$('[data-chord-sound]').onclick=()=>playGuitarChord(frettedMidi(v,payload.capo));};$('[data-profile-search]').oninput=async ev=>{const query=ev.target.value,requestId=++profileRequest,viewStamp=loadId;try{const result=await api('profiles?q='+encodeURIComponent(query));if(requestId!==profileRequest||viewStamp!==loadId)return;profiles=result.data;const box=$('[data-profile-results]');box.innerHTML=profiles.map(p=>`<button type="button" data-profile="${p.id}">${e(p.name)} <small>${p.count} canciones</small></button>`).join('')+`<button type="button" data-create-profile>＋ Crear nuevo perfil${query?' «'+e(query)+'»':''}</button>`;box.querySelectorAll('[data-profile]').forEach(b=>b.onclick=()=>addCredit(profiles.find(p=>p.id===b.dataset.profile)));box.querySelector('[data-create-profile]').onclick=()=>newProfile(query);}catch(err){error(err);}};drawSong();drawCredits();}
function drawSong(){const doc=payload.lyrics;let offset=0;$('[data-score-preview]').innerHTML=doc.text.split('\n').map(line=>{const anchors=doc.anchors.filter(a=>!a.orphaned&&a.offset>=offset&&a.offset<=offset+line.length);const html=`<div class="ed-score-line">${anchors.map(a=>`<button type="button" style="left:${a.offset-offset}ch" data-anchor-id="${a.id}">${e(a.chord)}</button>`).join('')}<span>${e(line)||' '}</span></div>`;offset+=line.length+1;return html;}).join('');$$('[data-anchor-id]').forEach(b=>b.onclick=()=>editAnchor(b.dataset.anchorId));const orphan=doc.anchors.filter(a=>a.orphaned);$('[data-orphans]').innerHTML=orphan.length?`<div class="ed-review-note">Recoloca estos acordes antes de publicar: ${orphan.map(a=>`<button type="button" data-orphan="${a.id}">${e(a.chord)} ↗</button>`).join('')}</div>`:'';$$('[data-orphan]').forEach(b=>b.onclick=()=>editAnchor(b.dataset.orphan));const suggestion=suggestKey(doc.anchors,payload.capo);$('[data-tone]').textContent=payload.keyConfirmed?`Tonalidad confirmada · Suena ${soundingChord(payload.key,payload.capo)}`:suggestion?`Sugerencia: ${suggestion.sounding} · formas de ${suggestion.shape}${suggestion.ambiguous?' · Posible ambigüedad':''}`:'Tonalidad por confirmar';}
function editAnchor(id){const anchor=payload.lyrics.anchors.find(a=>a.id===id);modal(`<p class="ed-kicker">Acorde anclado</p><h2>${e(anchor.chord)}</h2><div class="ed-chord-preview">${(chordVoicings(anchor.chord)[anchor.voicing||0]||chordVoicings(anchor.chord)[0])?diagramSvg((chordVoicings(anchor.chord)[anchor.voicing||0]||chordVoicings(anchor.chord)[0]),anchor.chord):''}</div>${field('Acorde','chord',anchor.chord)}${select('Posición de guitarra','voicing',chordVoicings(anchor.chord).map((v,i)=>[String(i),v.name||'Posición '+(i+1)]),String(anchor.voicing||0))}${field('Posición en el texto','offset',anchor.offset,'number')}${btn('Escuchar','sound')}${btn('Guardar posición','apply',true)}${btn('Eliminar acorde','delete')}`);dialog.querySelector('[name=voicing]').onchange=ev=>{const v=chordVoicings(dialog.querySelector('[name=chord]').value)[Number(ev.target.value)];if(v)dialog.querySelector('.ed-chord-preview').innerHTML=diagramSvg(v,anchor.chord);};dialog.querySelector('[name=chord]').onchange=ev=>{const choices=chordVoicings(ev.target.value);dialog.querySelector('[name=voicing]').innerHTML=choices.map((v,i)=>`<option value="${i}">${e(v.name||'Posición '+(i+1))}</option>`).join('');if(choices[0])dialog.querySelector('.ed-chord-preview').innerHTML=diagramSvg(choices[0],ev.target.value);};dialog.querySelectorAll('[data-ed]').forEach(b=>b.onclick=()=>{if(b.dataset.ed==='sound'){const v=chordVoicings(dialog.querySelector('[name=chord]').value)[Number(dialog.querySelector('[name=voicing]').value)||0];if(v)playGuitarChord(frettedMidi(v,payload.capo));return;}rememberSong();if(b.dataset.ed==='delete')payload.lyrics.anchors=payload.lyrics.anchors.filter(a=>a.id!==id);else{const chord=dialog.querySelector('[name=chord]').value,offset=Number(dialog.querySelector('[name=offset]').value);if(!parseChord(chord)||offset<0||offset>payload.lyrics.text.length)return;Object.assign(anchor,{chord,offset,length:payload.lyrics.text.slice(offset).match(/^\S+/)?.[0].length||0,voicing:Number(dialog.querySelector('[name=voicing]').value)||0,orphaned:false});}dialog.close();drawSong();markDirty();});}
function addCredit(profile){payload.credits=payload.credits||[];const role=profile.role||$('[name=creditRole]').value;if(!payload.credits.some(c=>c.profileId===profile.id&&c.role===role))payload.credits.push({profileId:profile.id,name:profile.name,slug:profile.slug,spotify:profile.spotify,youtube:profile.youtube,role,...(profile.provisional?{provisional:true}:{})});else if(!profile.provisional){const existing=payload.credits.find(c=>c.profileId===profile.id&&c.role===role);if(existing)delete existing.provisional;}if(role==='performer'&&(!profile.preservePrimary||!payload.artist||payload.artist==='Autor por identificar')){payload.artist=profile.name;payload.artistSlug=profile.slug;$('[data-song-credit]').textContent=profile.name;}drawCredits();markDirty();}
function drawCredits(){$('[data-credits]').innerHTML=(payload.credits||[]).map((c,i)=>`<div class="ed-credit"><span>${e(c.name)}<small>${c.role==='composer'?'Compositor':'Intérprete'}${c.provisional?' · por confirmar':''}</small></span><button type="button" data-remove-credit="${i}" aria-label="Quitar crédito">×</button></div>`).join('');$$('[data-remove-credit]').forEach(b=>b.onclick=()=>{payload.credits.splice(Number(b.dataset.removeCredit),1);drawCredits();markDirty();});}
function newProfile(name){modal(`<p class="ed-kicker">Voces del cancionero</p><h2>Crear perfil</h2><form>${field('Nombre','name',name)}${field('Spotify del artista','spotify')}${field('YouTube del artista','youtube')}<button class="ed-btn ed-primary">Crear perfil</button></form>`);dialog.querySelector('form').onsubmit=async ev=>{ev.preventDefault();try{const profile=await api('profiles','POST',Object.fromEntries(new FormData(ev.currentTarget)));dialog.close();addCredit(profile);$('[data-profile-results]').innerHTML='';}catch(err){error(err);}};}
async function action(name){const actionStamp=loadId;if(name==='save')return save();if(name==='assign'){if(!await save())return;return assign(entry.slug);}if(name==='cover'||name==='recrop-cover'){const result=await chooseImage(name==='recrop-cover'?payload.imageOriginalId:null);if(result){payload.image=result.src;payload.imageAlt=result.alt;payload.imageCaption=result.caption;payload.imageOriginalId=result.originalId;const cover=$('.ed-cover');cover.querySelector('img')?.remove();cover.insertAdjacentHTML('afterbegin',`<img src="${e(result.src)}" alt="${e(result.alt)}">`);$('[name=imageAlt]').value=result.alt;markDirty();}return;}
 if(name==='audio'){const file=await pickFile('audio/mpeg,audio/mp4,audio/ogg,audio/wav');if(!file)return;const result=await upload(file);payload.audio=result.url;$('[data-audio]').innerHTML=`<audio controls preload="none" src="${e(result.url)}"></audio>`;markDirty();return;}
 if(name==='transpose-up'||name==='transpose-down'){rememberSong();const shift=name==='transpose-up'?1:-1;payload.lyrics.anchors.forEach(a=>a.chord=transposeChord(a.chord,shift));if(payload.key)payload.key=transposeChord(payload.key,shift);$('[name=key]').value=payload.key||'';drawSong();markDirty();return;}
 if(name==='section'){const title=prompt('Nombre de la sección: Intro, Verso, Coro…');if(!title)return;const area=$('[data-lyrics]'),pos=area.selectionStart;area.setRangeText('\n['+title.replace(/[\[\]\n]/g,'')+']\n',pos,area.selectionEnd,'end');area.dispatchEvent(new Event('input',{bubbles:true}));return;}
 if(name==='anchor'){const chord=$('[data-chord-entry]').value.trim();if(!parseChord(chord)||!chordVoicings(chord).length){message('Escribe un acorde reconocido.');return;}rememberSong();const offset=lyricsSelection,word=payload.lyrics.text.slice(offset).match(/^\S+/)?.[0]||'';payload.lyrics.anchors.push({id:crypto.randomUUID(),offset,length:word.length,chord,orphaned:false});$('.ed-score-details').open=true;drawSong();markDirty();return;}
 if(name==='lyrics-undo'||name==='lyrics-redo'){const from=name==='lyrics-undo'?undo:redo,to=name==='lyrics-undo'?redo:undo;if(from.length){to.push(songSnapshot());const previous=from.pop();payload.lyrics=previous.lyrics;payload.key=previous.key;payload.keyConfirmed=previous.keyConfirmed;$('[name=key]').value=payload.key||'';lastText=payload.lyrics.text;lyricsSelection=Math.min(lyricsSelection,lastText.length);$('[data-lyrics]').value=lastText;$('[data-lyrics]').setSelectionRange(lyricsSelection,lyricsSelection);drawSong();markDirty();}return;}
 if(name==='confirm-key'){const suggestion=suggestKey(payload.lyrics.anchors,payload.capo);if(!$('[name=key]').value&&suggestion)$('[name=key]').value=suggestion.shape;if(!/^[A-G][#b]?m?$/.test($('[name=key]').value)){message('Confirma una tonalidad mayor o menor, como C o Am.');return;}payload.key=$('[name=key]').value;payload.keyConfirmed=true;drawSong();markDirty();return;}
 if(name==='version'){collect();const url=payload.spotify||payload.youtube;if(!url)return message('Adjunta un enlace de Spotify o YouTube.');const version=await api('version','POST',{url,title:payload.title});if(actionStamp!==loadId)return;payload.version=version;if(!payload.title?.trim()){payload.title=version.title||'';$('[name=title]').value=payload.title;fitTitle();}if(!(payload.credits||[]).some(c=>c.role==='performer')){for(const name of String(version.performers||'').split(/,\s*|\s+y\s+/).filter(Boolean)){const profile=await api('profiles','POST',{name});if(actionStamp!==loadId)return;addCredit({...profile,role:'performer',preservePrimary:true,provisional:Boolean(version.provisional)});}}$('[data-version-info]').innerHTML=`${version.cover?`<img src="${e(version.cover)}" alt="Portada">`:''}<p>${e(version.title)}</p><p>${e(version.performers)}</p><small>${version.provisional?'Canal del video; confirma los intérpretes.':'Intérpretes de esta versión; no acredita composición.'}</small>`;markDirty();return;}
 if(!await save()||actionStamp!==loadId)return;
 if(kind==='blog'&&(name==='review'||name==='preview'))return articlePreview();
 if(name==='preview'){modal(`<div class="ed-preview-bar"><h2>Vista previa</h2>${btn('Móvil','390')}${btn('Tableta','768')}${btn('Escritorio','1200')}</div><iframe class="ed-preview-frame" title="Vista previa privada" src="/panel/vista-previa/${kind}/${entry.slug}"></iframe>`);dialog.classList.add('ed-wide');dialog.querySelectorAll('[data-ed]').forEach(b=>b.onclick=()=>{dialog.querySelector('iframe').style.width=b.dataset.ed+'px';});return;}
 if(name==='history'){const result=await api(kind+'/'+entry.slug+'/history');modal(`<h2>Versiones publicadas</h2>${result.data.map(v=>`<div class="ed-history-row"><span>${date(v.created_at)} · Versión ${v.id}<small>Editó: ${e(v.editorName)} · Aprobó: ${e(v.approverName)}</small></span><button class="ed-btn" data-restore="${v.id}">Preparar restauración</button></div>`).join('')||'<p>Aún no hay versiones anteriores.</p>'}`);dialog.querySelectorAll('[data-restore]').forEach(b=>b.onclick=async()=>{try{await api(kind+'/'+entry.slug+'/restore','POST',{revision:entry.revision,versionId:Number(b.dataset.restore)});dialog.close();edit(entry.slug);}catch(err){error(err);}});return;}
 if(name==='submit'){entry=await api(kind+'/'+entry.slug+'/submit','POST',{revision:entry.revision});message('Enviado a revisión.');return;}
 if(name==='review'||name==='unpublish'){const publicPayload=entry.status==='published'?await fetch('/api/v1/content/'+kind+'/'+entry.slug).then(r=>r.json()).then(x=>x.payload):null;const old=publicPayload?kind==='blog'?documentText(publicPayload.document||legacyDocument(publicPayload)):publicPayload.chart||'':'';const next=kind==='blog'?documentText(payload.document):payload.chart||'';modal(`<p class="ed-kicker">Revisión editorial</p><h2>${name==='unpublish'?'Retirar publicación':'Revisar antes de publicar'}</h2><p>${e(payload.title)}</p><div class="ed-comparison"><div><strong>Versión pública actual</strong><div class="ed-compare-document">${publicPayload?(kind==='blog'?renderDocument(publicPayload.document||legacyDocument(publicPayload)):'<pre>'+e(old)+'</pre>'):'Primera publicación'}</div><details><summary>Ajustes de la publicación</summary><pre>${e(JSON.stringify(publicPayload?Object.fromEntries(Object.entries(publicPayload).filter(([key])=>!['document','lyrics','chart'].includes(key))):{},null,2))}</pre></details></div><div><strong>Cambios propuestos</strong><div class="ed-compare-document">${kind==='blog'?renderDocument(payload.document):'<pre>'+e(next)+'</pre>'}</div><details><summary>Ajustes propuestos</summary><pre>${e(JSON.stringify(Object.fromEntries(Object.entries(payload).filter(([key])=>!['document','lyrics','chart'].includes(key))),null,2))}</pre></details></div></div>${field('Observación si devuelves a edición','note','','textarea')}<p>La aprobación quedará registrada con tu perfil.</p>${btn(name==='unpublish'?'Confirmar retiro':'Publicar esta revisión','confirm-publish',true)}${name!=='unpublish'?btn('Devolver con observación','return'):''}`);dialog.classList.add('ed-wide');dialog.querySelectorAll('[data-ed]').forEach(b=>b.onclick=async()=>{try{entry=await api(kind+'/'+entry.slug+'/'+(b.dataset.ed==='return'?'return':name==='unpublish'?'unpublish':'publish'),'POST',{revision:entry.revision,confirm:true,note:dialog.querySelector('[name=note]').value});dialog.close();await edit(entry.slug);message(b.dataset.ed==='return'?'Devuelto con observación.':'Publicación actualizada.');}catch(err){error(err);}});}
}
function articlePreview(){
 const {slug,revision,status}=entry;
 const canPublish=admin('blog');
 modal(`<div class="ed-proof-bar">
   <button class="ed-btn" data-back>← Volver a editar</button>
   <select aria-label="Ancho de vista previa" data-width><option value="100%">Pantalla completa</option><option value="768px">Tableta</option><option value="390px">Móvil</option></select>
   ${canPublish?`<button class="ed-btn" data-feedback>Devolver con observación</button>
   <button class="ed-btn ed-primary" data-publish disabled>${status==='published'?'Publicar cambios':'Publicar'}</button>`:''}
 </div><div role="status" data-proof-status>Cargando vista previa…</div>
 <iframe title="Vista previa del artículo" class="ed-preview-frame"></iframe>`);
 dialog.classList.add('ed-proof');
 dialog.addEventListener('close',()=>dialog.classList.remove('ed-proof'),{once:true});
 const frame=dialog.querySelector('iframe'),publish=dialog.querySelector('[data-publish]'),notice=dialog.querySelector('[data-proof-status]');
 dialog.querySelector('[data-back]').onclick=()=>dialog.close();
 dialog.querySelector('[data-width]').onchange=ev=>frame.style.width=ev.target.value;
 frame.onload=()=>{
   const doc=frame.contentDocument;
   const ready=doc?.location.pathname===path && doc.querySelector('.j-article');
   notice.textContent=ready?'':'No se pudo cargar el artículo. Vuelve al editor e inténtalo de nuevo.';
   if(publish)publish.disabled=!ready;
   if(ready)doc.addEventListener('click',ev=>{
     const link=ev.target.closest('a');
     if(link&&!link.getAttribute('href')?.startsWith('#'))ev.preventDefault();
   },true);
 };
 const path='/panel/vista-previa/blog/'+slug;
 frame.src=path;
 if(!canPublish)return;
 async function send(button,action,note=''){
   button.disabled=true;
   try{
     await api('blog/'+slug+'/'+action,'POST',{revision,confirm:true,note});
     dialog.close();
     await edit(slug);
     message(action==='return'?'Devuelto con observación.':'Artículo publicado.');
   }catch(err){button.disabled=false;error(err);}
 }
 publish.onclick=()=>send(publish,'publish');
 dialog.querySelector('[data-feedback]').onclick=()=>{
   dialog.classList.remove('ed-proof');
   modal(`<h2>Devolver a edición</h2>${field('¿Qué debe corregirse?','note','','textarea')}${btn('Devolver con observación','return',true)}`);
   const button=dialog.querySelector('[data-ed=return]');
   button.onclick=()=>send(button,'return',dialog.querySelector('[name=note]').value);
 };
}
function pickFile(accept){return new Promise(resolve=>{const input=document.createElement('input');input.type='file';input.accept=accept;input.onchange=()=>resolve(input.files[0]||null);input.oncancel=()=>resolve(null);input.click();});}
async function upload(file,crop=null,originalId=null){const body=new FormData();if(file)body.set('file',file);if(crop)body.set('crop',JSON.stringify(crop));if(originalId)body.set('originalId',originalId);const r=await fetch('/api/site/media',{method:'POST',headers:{'x-moksha-csrf':csrf},body});const b=await r.json();if(!r.ok)throw Error(b.error);return b;}
async function chooseImage(originalId=null,sourceUrl=payload.image){let file=null,url;if(originalId){url='/uploads/original/'+originalId;}else{file=await pickFile('image/jpeg,image/png,image/webp');if(!file)return null;url=URL.createObjectURL(file);}const img=new Image();img.src=url;await img.decode();return new Promise(resolve=>{modal(`<p class="ed-kicker">Cuida el encuadre</p><h2>Tu imagen, en su lugar.</h2><p>Arrastra el marco para mover el recorte.</p><canvas class="ed-crop-canvas"></canvas><div class="ed-crop-controls">${select('Proporción','ratio',[['free','Libre'],['1','Cuadrada'],['1.333333','4:3'],['1.777778','16:9']],'free')}${field('Zoom','zoom',1,'range')}${field('Altura libre','height',1,'range')}</div>${field('Texto alternativo','alt',payload.imageAlt||'')}${field('Pie de foto','caption','')}<button class="ed-btn ed-primary" data-apply-crop>Aplicar y optimizar</button><p data-crop-status></p>`);dialog.classList.remove('ed-wide');const canvas=dialog.querySelector('canvas');canvas.width=Math.min(780,img.naturalWidth);canvas.height=canvas.width*img.naturalHeight/img.naturalWidth;const ctx=canvas.getContext('2d');let crop={x:0,y:0,w:1,h:1},drag=null;const zoom=dialog.querySelector('[name=zoom]'),height=dialog.querySelector('[name=height]');for(const input of [zoom,height]){input.min=1;input.max=4;input.step=.01;}
 const draw=()=>{ctx.drawImage(img,0,0,canvas.width,canvas.height);ctx.fillStyle='#0008';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.save();ctx.beginPath();ctx.rect(crop.x*canvas.width,crop.y*canvas.height,crop.w*canvas.width,crop.h*canvas.height);ctx.clip();ctx.drawImage(img,0,0,canvas.width,canvas.height);ctx.restore();ctx.strokeStyle='#ffc700';ctx.lineWidth=3;ctx.strokeRect(crop.x*canvas.width,crop.y*canvas.height,crop.w*canvas.width,crop.h*canvas.height);};const clamp=()=>{crop.x=Math.max(0,Math.min(1-crop.w,crop.x));crop.y=Math.max(0,Math.min(1-crop.h,crop.y));};const resize=()=>{const ratio=dialog.querySelector('[name=ratio]').value;crop.w=1/Number(zoom.value);crop.h=ratio==='free'?1/Number(height.value):crop.w*img.naturalWidth/img.naturalHeight/Number(ratio);if(crop.h>1){crop.w/=crop.h;crop.h=1;}clamp();draw();};dialog.querySelector('[name=ratio]').onchange=zoom.oninput=height.oninput=resize;canvas.onpointerdown=ev=>{canvas.setPointerCapture(ev.pointerId);drag={x:ev.clientX,y:ev.clientY,crop:{...crop}};};canvas.onpointermove=ev=>{if(!drag)return;const rect=canvas.getBoundingClientRect();crop.x=drag.crop.x+(ev.clientX-drag.x)/rect.width;crop.y=drag.crop.y+(ev.clientY-drag.y)/rect.height;clamp();draw();};canvas.onpointerup=()=>drag=null;dialog.querySelector('[data-apply-crop]').onclick=async ev=>{const alt=dialog.querySelector('[name=alt]').value;if(!alt.trim()){dialog.querySelector('[data-crop-status]').textContent='Describe la imagen para las personas que no pueden verla.';return;}ev.target.disabled=true;dialog.querySelector('[data-crop-status]').textContent='Optimizando imagen…';try{const result=await upload(file,crop,originalId);const caption=dialog.querySelector('[name=caption]').value;resolve({src:result.url,originalId:result.originalId,alt,caption});dialog.close();}catch(err){dialog.querySelector('[data-crop-status]').textContent=err.message;ev.target.disabled=false;}};dialog.addEventListener('close',()=>{if(url.startsWith('blob:'))URL.revokeObjectURL(url);resolve(null);},{once:true});draw();});}
document.addEventListener('click',ev=>{const a=ev.target.closest('a[href^="/panel"]');if(a&&!a.target&&!ev.ctrlKey&&!ev.metaKey){ev.preventDefault();navigate(a.getAttribute('href'));}});
document.querySelector('[data-ed-logout]').onclick=async()=>{if(dirty&&!confirm('¿Salir con cambios sin guardar?'))return;try{const r=await fetch('/api/site/logout',{method:'POST',headers:{'x-moksha-csrf':csrf}});if(!r.ok)throw Error();dirty=false;location.replace('/ingresar');}catch{alert('No se pudo cerrar la sesión. Vuelve a intentarlo.');}};
window.addEventListener('beforeunload',ev=>{if(dirty||saving){ev.preventDefault();ev.returnValue='';}});window.addEventListener('popstate',()=>{if((dirty||saving)&&!confirm('Hay cambios sin guardar. ¿Quieres salir?')){history.pushState(null,'',activeLocation);return;}clearTimeout(timer);rich?.destroy();rich=null;route();});
try{const r=await fetch('/api/site/session');if(!r.ok)location.replace('/ingresar');else{const s=await r.json();user=s.user;csrf=s.csrf;document.querySelector('[data-ed-user]').textContent=user.name;await route();}}catch(err){app.textContent='No se pudo conectar. Recarga para reintentar.';}
window.addEventListener('pageshow',event=>{if(event.persisted)location.reload();});

async function deleteArticle(slug){
 try{
 const item=await api('blog/'+slug);
 modal(`<p class="ed-kicker">REVISTA MOKSHA</p><h2>¿Borrar este artículo?</h2><p>${e(item.payload.title)}</p><p>Se eliminarán el artículo y sus versiones guardadas. Si está publicado, también dejará de aparecer en la revista. Esta acción no se puede deshacer.</p><div class="ed-delete-actions"><button type="button" class="ed-btn" data-cancel>Cancelar</button><button type="button" class="ed-btn ed-danger" data-confirm-delete>Borrar artículo</button></div><p role="alert" data-delete-error></p>`);
 dialog.querySelector('[data-cancel]').onclick=()=>dialog.close();
 dialog.querySelector('[data-confirm-delete]').onclick=async ev=>{
 const button=ev.currentTarget;button.disabled=true;
 try{await api('blog/'+slug+'/delete','POST',{revision:item.revision,confirm:true});dialog.close();await listing();message('Artículo borrado.');}
 catch(err){button.disabled=false;dialog.querySelector('[data-delete-error]').textContent=err.message;}
 };
 }catch(err){error(err);}
}
