import {catalog,writer,tags,tagKey} from '../web/dist/revista-meta.js';
import {musicProfileResolver} from './music-profile-sync.mjs';
import {randomUUID} from 'node:crypto';
import {transaction,fail} from './db.mjs';
import {siteGrants,listPlatformUsers,getContent,saveContent,publishContent,listContent} from './platform.mjs';
import {audit} from './audit.mjs';
import {validateDocument,legacyDocument,documentText,importChart,chartFromLyrics,safeLink,mediaPath} from '../web/dist/editorial-document.js';
const now=()=>new Date().toISOString();
export function initEditorial(db){db.exec(`CREATE TABLE IF NOT EXISTS editorial_meta(content_id INTEGER PRIMARY KEY,owner_id INTEGER,created_at TEXT,imported_at TEXT,revision INTEGER NOT NULL DEFAULT 0,review_state TEXT NOT NULL DEFAULT 'draft',review_note TEXT NOT NULL DEFAULT '',reviewed_by INTEGER,reviewed_at TEXT);
CREATE TABLE IF NOT EXISTS editorial_assignments(content_id INTEGER NOT NULL,user_id INTEGER NOT NULL,PRIMARY KEY(content_id,user_id));
CREATE TABLE IF NOT EXISTS editorial_versions(id INTEGER PRIMARY KEY,content_id INTEGER NOT NULL,payload TEXT NOT NULL,actor_id INTEGER,created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS music_profiles(id TEXT PRIMARY KEY,slug TEXT NOT NULL UNIQUE,name TEXT NOT NULL,youtube TEXT NOT NULL DEFAULT '',spotify TEXT NOT NULL DEFAULT '',created_at TEXT NOT NULL);`);
 for(const item of db.prepare('SELECT * FROM content_items').all())if(!db.prepare('SELECT content_id FROM editorial_meta WHERE content_id=?').get(item.id))db.prepare('INSERT INTO editorial_meta(content_id,imported_at) VALUES(?,?)').run(item.id,now());
 for(const item of db.prepare('SELECT * FROM content_items').all()){
   const p=JSON.parse(item.payload);if(p.editorialVersion&&!(item.kind==='music'&&!p.credits?.length&&p.version?.performers))continue;
   if(item.kind==='blog')p.document=p.document||legacyDocument(p);
   else {p.lyrics=p.lyrics||importChart(p.chart||'');p.credits=p.credits||[];if(p.artist&&p.artist!=='Autor por identificar'){
     const existing=db.prepare('SELECT * FROM music_profiles WHERE slug=?').get(p.artistSlug);const id=existing?.id||randomUUID();
     if(!existing)db.prepare('INSERT INTO music_profiles VALUES(?,?,?,?,?,?)').run(id,p.artistSlug,p.artist,'','',now());
     if(!p.credits.length)p.credits=[{profileId:id,slug:p.artistSlug,name:p.artist,role:'performer'}];
   }if(!p.credits.some(c=>c.role==='performer')&&p.version?.performers){for(const name of p.version.performers.split(/,\s*|\s+y\s+/).filter(Boolean)){const slug=name.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');if(!slug)continue;let profile=db.prepare('SELECT * FROM music_profiles WHERE slug=?').get(slug);if(!profile){profile={id:randomUUID(),slug,name};db.prepare('INSERT INTO music_profiles VALUES(?,?,?,?,?,?)').run(profile.id,slug,name,'','',now());}p.credits.push({profileId:profile.id,slug,name,role:'performer',provisional:true});}}}p.editorialVersion=1;db.prepare('UPDATE content_items SET payload=? WHERE id=?').run(JSON.stringify(p),item.id);
 }
 for(const item of db.prepare("SELECT * FROM content_items WHERE status='published'").all())if(!db.prepare('SELECT id FROM editorial_versions WHERE content_id=?').get(item.id))db.prepare('INSERT INTO editorial_versions(content_id,payload,actor_id,created_at) VALUES(?,?,?,?)').run(item.id,item.payload,item.updated_by,item.published_at||now());
}
const references=(raw,value)=>{try{const p=JSON.parse(raw),refs=[p.image,p.audio,p.imageOriginalId,p.version?.cover];const walk=n=>{if(n?.type==='image')refs.push(n.attrs?.src,n.attrs?.originalId);for(const c of n?.content||[])walk(c);};walk(p.document);return refs.includes(value);}catch{return false;}};

export function publicMedia(db,url){return db.prepare("SELECT payload FROM content_items WHERE status='published'").all().some(row=>references(row.payload,url));}
function linkedItems(db,value){const historic=new Set(db.prepare('SELECT content_id,payload FROM editorial_versions').all().filter(v=>references(v.payload,value)).map(v=>v.content_id));return db.prepare('SELECT * FROM content_items').all().filter(item=>references(item.payload,value)||item.draft_payload&&references(item.draft_payload,value)||historic.has(item.id));}
export function linkedMedia(db,url){return linkedItems(db,url).length>0;}
export function privateMedia(db,auth,user,url){return linkedItems(db,url).some(item=>{try{permitted(db,auth,user,item.kind,item);return true;}catch{return false;}});}

function access(auth,user,kind){const g=siteGrants(auth,user.id);if(!['blog','music'].includes(kind)||!g.some(x=>['site.admin',kind+'.edit',kind+'.publish'].includes(x)))fail('No tienes acceso a esta categoría.',403);return {total:g.includes('site.admin'),admin:g.includes('site.admin')||g.includes(kind+'.publish')};}
function permitted(db,auth,user,kind,item){const rights=access(auth,user,kind);if(rights.admin)return rights;const m=db.prepare('SELECT owner_id FROM editorial_meta WHERE content_id=?').get(item.id);if(m?.owner_id!==user.id&&!db.prepare('SELECT user_id FROM editorial_assignments WHERE content_id=? AND user_id=?').get(item.id,user.id))fail('Contenido no asignado a tu perfil.',403);return rights;}
function shape(db,row){const m=db.prepare('SELECT * FROM editorial_meta WHERE content_id=?').get(row.id)||{};return {...row,...m,payload:(row.kind==='music'?musicProfileResolver(db):p=>p)(JSON.parse(row.draft_payload||row.payload)),hasPending:Boolean(row.draft_payload),assignments:db.prepare('SELECT user_id FROM editorial_assignments WHERE content_id=?').all(row.id).map(x=>x.user_id)};}
export function editorialList(db,auth,user,kind,query={}){const rights=access(auth,user,kind);let rows=db.prepare('SELECT * FROM content_items WHERE kind=? ORDER BY updated_at DESC').all(kind).filter(row=>{try{permitted(db,auth,user,kind,row);return true;}catch{return false;}}).map(row=>shape(db,row));
 const tagCatalog=kind==='blog'?catalog(rows.map(r=>r.payload)):undefined;
 if(kind==='blog'&&query.catalog==='1')return {meta:{tagCatalog}};
 const counts={all:rows.length,draft:rows.filter(r=>r.status==='draft').length,published:rows.filter(r=>r.status==='published').length};
 if(query.status&&query.status!=='all')rows=rows.filter(r=>r.status===query.status);
 if(query.q)rows=rows.filter(r=>([r.payload.title,writer(r.payload)?.name,...tags(r.payload),r.payload.artist||'',r.payload.version?.performers||'',...(r.payload.credits||[]).map(c=>c.name)].join(' ')).normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().includes(query.q.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase()));
 if(query.owner&&rights.total)rows=rows.filter(r=>String(r.owner_id||'')===query.owner);
 const field=['created_at','published_at','updated_at'].includes(query.dateField)?query.dateField:'updated_at';
 const localDate=value=>value?new Date(new Date(value).getTime()-5*3600000).toISOString().slice(0,10):null;rows=rows.filter(r=>(!query.from||r[field]&&localDate(r[field])>=query.from)&&(!query.to||r[field]&&localDate(r[field])<=query.to));
 rows.sort((a,b)=>query.sort==='title'?a.payload.title.localeCompare(b.payload.title,'es'):String(b[field]||'').localeCompare(String(a[field]||'')));
 const total=rows.length,page=Math.max(1,Math.min(Math.ceil(total/20)||1,Number(query.page)||1));return {data:rows.slice((page-1)*20,page*20),meta:{total,page,pages:Math.ceil(total/20)||1,counts},rights};
}
export function editorialGet(db,auth,user,kind,slug){const row=db.prepare('SELECT * FROM content_items WHERE kind=? AND slug=?').get(kind,slug);if(!row)fail('Contenido no encontrado.',404);permitted(db,auth,user,kind,row);return shape(db,row);}
function normalize(payload,kind,db){if(!payload||typeof payload.title!=='string'||!payload.title.trim()||payload.title.length>400)fail('Completa el título.');const p=structuredClone(payload);delete p._editorialAudit;delete p.verifiedAuthor;
 if(p.image&&!mediaPath(p.image))fail('Imagen no válida.');
 if(p.nextStep&&!safeLink(p.nextStep.href))fail('Enlace del siguiente paso no válido.');
 if(p.version?.url&&!/^https:\/\/(?:www\.)?(youtube\.com|youtu\.be|open\.spotify\.com)\//.test(p.version.url))fail('Versión musical no válida.');
 if(p.version?.cover&&!mediaPath(p.version.cover)&&!/^https:\/\/(?:i\.scdn\.co|image-cdn-[a-z]+\.spotifycdn\.com|i\.ytimg\.com|img\.youtube\.com)\//.test(p.version.cover))fail('Portada de la versión no válida.');
 if((p.sources||[]).some(s=>!safeLink(s.url)))fail('Enlace de fuente no válido.');
 if(kind==='blog'){
 if(p.author?.id&&!writer(p))fail('Selecciona un autor de la lista.');
 const person=writer(p);
 p.author=person?{id:person.id,kind:'person',name:person.name}:{name:'Moksha',kind:'collective'};
 p.tags=tags(p);
 if(p.tags.some(t=>t.length>80)||p.tags.length>40)fail('Usa hasta 40 etiquetas de máximo 80 caracteres.');
 p.science=p.tags.some(t=>tagKey(t)==='ciencia');
 if(p.topic&&!['meditacion','respiracion-y-cuerpo','bienestar-emocional','filosofia-y-autoconocimiento','naturaleza-y-vida-cotidiana'].includes(p.topic))fail('Tema no válido.');p.sourceIds=Array.isArray(p.sourceIds)?p.sourceIds.filter(x=>typeof x==='string'):[];p.document=p.document||legacyDocument(p);try{validateDocument(p.document);}catch(e){fail(e.message);}p.documentVersion=1;p.readingMinutes=Math.max(1,Math.ceil(documentText(p.document).split(/\s+/).length/180));p.sections=p.sections||[];}
 else{p.lyrics=p.lyrics||importChart(p.chart||'');if(typeof p.lyrics.text!=='string'||!Array.isArray(p.lyrics.anchors)||p.lyrics.anchors.length>3000)fail('Letra no válida.');for(const a of p.lyrics.anchors)if(!Number.isInteger(a.offset)||a.offset<0||a.offset>p.lyrics.text.length||!Number.isInteger(a.length)||a.length<0||!/^[A-G][#b]?(?:(?:maj|min|sus|dim|aug|add|m|M)?\d*(?:M)?)(?:\/[A-G][#b]?)?$/.test(a.chord))fail('Revisa la posición y el nombre de los acordes.');p.chart=chartFromLyrics(p.lyrics);p.hasChords=p.lyrics.anchors.length>0;p.chords=[...new Set(p.lyrics.anchors.filter(x=>!x.orphaned).map(x=>x.chord))];p.capo=Number(p.capo)||0;if(p.capo<0||p.capo>12||!Number.isInteger(p.capo))fail('Capotraste no válido.');p.strum=null;if(p.keyConfirmed&&!/^[A-G][#b]?m?$/.test(p.key||''))fail('Confirma una tonalidad mayor o menor.');
 if(!Array.isArray(p.credits||[])||(p.credits||[]).length>40)fail('Créditos no válidos.');
 p.credits=(p.credits||[]).map(c=>{if(!['performer','composer'].includes(c.role))fail('Indica intérprete o compositor.');const profile=db.prepare('SELECT * FROM music_profiles WHERE id=?').get(c.profileId);if(!profile)fail('Selecciona un perfil musical existente.');return {...c,name:profile.name,slug:profile.slug,spotify:profile.spotify,youtube:profile.youtube};});
 const performers=p.credits.filter(c=>c.role==='performer');if(performers.length&&!performers.some(c=>c.slug===p.artistSlug)){p.artist=performers[0].name;p.artistSlug=performers[0].slug;}p.artistSlug=p.artistSlug||'autor-por-identificar';if(!/^[a-z0-9-]{1,160}$/.test(p.artistSlug))fail('Perfil musical no válido.');
 
 for(const k of ['youtube','spotify'])if(p[k]&&!/^https:\/\/(?:www\.)?(youtube\.com|youtu\.be|open\.spotify\.com)\//.test(p[k]))fail('Enlace de música no válido.');if(p.audio&&!mediaPath(p.audio))fail('Audio no válido.');}
 if(JSON.stringify(p).length>1500000)fail('Contenido demasiado grande.',413);return p;
}
export function editorialSave(db,auth,user,kind,slug,body){access(auth,user,kind);return transaction(db,()=>{const existing=db.prepare('SELECT * FROM content_items WHERE kind=? AND slug=?').get(kind,slug);if(existing){if(body.create===true)fail('Ya existe un contenido con esa dirección. Cambia el título o la dirección antes de crear otro.',409);permitted(db,auth,user,kind,existing);const m=db.prepare('SELECT revision FROM editorial_meta WHERE content_id=?').get(existing.id);if(Number(body.revision)!==m.revision)fail('Otra persona guardó una versión más reciente. Recarga y compara tus cambios antes de guardar.',409);}
 const payload=normalize(body.payload,kind,db);if(!/^[a-z0-9-]{1,100}$/.test(slug))fail('Dirección no válida.');
 // Preserve the public payload while a published piece is being revised.
 if(existing)db.prepare(`UPDATE content_items SET ${existing.status==='published'?'draft_payload':'payload'}=?,updated_at=?,updated_by=? WHERE id=?`).run(JSON.stringify({...payload,slug}),now(),user.id,existing.id);
 else{db.prepare("INSERT INTO content_items(kind,slug,payload,status,updated_at,updated_by) VALUES(?,?,?,'draft',?,?)").run(kind,slug,JSON.stringify({...payload,slug}),now(),user.id);const id=db.prepare('SELECT id FROM content_items WHERE kind=? AND slug=?').get(kind,slug).id;db.prepare('INSERT INTO editorial_meta(content_id,owner_id,created_at) VALUES(?,?,?)').run(id,user.id,now());}
 const item=db.prepare('SELECT id FROM content_items WHERE kind=? AND slug=?').get(kind,slug);db.prepare("UPDATE editorial_meta SET revision=revision+1,review_state='draft',review_note='' WHERE content_id=?").run(item.id);audit(db,user,'save_content',kind,slug,'Guardó contenido editorial');return editorialGet(db,auth,user,kind,slug);});}
export function editorialAction(db,auth,user,kind,slug,action,body){return transaction(db,()=>{const item=editorialGet(db,auth,user,kind,slug),rights=access(auth,user,kind);if(Number(body.revision)!==item.revision)fail('La revisión cambió. Recarga antes de continuar.',409);
 if(action==='assign'){if(!rights.total)fail('Solo administración general puede asignar.',403);const users=listPlatformUsers(auth);const selected=[...new Set(body.users||[])].map(Number);if(selected.some(id=>!users.some(u=>u.id===id&&u.grants.some(g=>['site.admin',kind+'.edit',kind+'.publish'].includes(g)))))fail('Selecciona editores con acceso a esta categoría.');db.prepare('DELETE FROM editorial_assignments WHERE content_id=?').run(item.id);for(const id of selected)db.prepare('INSERT INTO editorial_assignments VALUES(?,?)').run(item.id,id);}
 else if(action==='submit'){if(kind==='music'&&item.payload.lyrics?.anchors.some(a=>a.orphaned))fail('Recoloca o elimina los acordes sin texto.');db.prepare("UPDATE editorial_meta SET review_state='submitted' WHERE content_id=?").run(item.id);}
 else if(action==='return'){if(!rights.admin)fail('Sin permiso para revisar.',403);if(!String(body.note||'').trim())fail('Escribe una observación.');db.prepare("UPDATE editorial_meta SET review_state='returned',review_note=?,reviewed_by=?,reviewed_at=? WHERE content_id=?").run(body.note,user.id,now(),item.id);}
 else if(action==='publish'){if(!rights.admin||body.confirm!==true)fail('Revisa y confirma explícitamente la publicación.',403);normalize(item.payload,kind,db);if(kind==='music'&&item.payload.lyrics?.anchors.some(a=>a.orphaned))fail('Hay acordes por recolocar.');publishContent(db,auth,kind,slug,true,user);db.prepare('INSERT INTO editorial_versions(content_id,payload,actor_id,created_at) VALUES(?,?,?,?)').run(item.id,JSON.stringify({...item.payload,_editorialAudit:{editedBy:item.updated_by,approvedBy:user.id}}),user.id,now());db.prepare("UPDATE editorial_meta SET review_state='approved',reviewed_by=?,reviewed_at=? WHERE content_id=?").run(user.id,now(),item.id);}
 else if(action==='unpublish'){if(!rights.admin||body.confirm!==true)fail('Confirma retirar la publicación.',403);publishContent(db,auth,kind,slug,false,user);}
 else if(action==='delete'){
 if(kind!=='blog'||!rights.admin)fail('Solo los administradores del blog pueden borrar artículos.',403);
 if(body.confirm!==true)fail('Confirma que deseas borrar el artículo.',400);
 for(const table of ['editorial_assignments','editorial_versions','editorial_meta'])db.prepare('DELETE FROM '+table+' WHERE content_id=?').run(item.id);
 db.prepare('DELETE FROM content_items WHERE id=?').run(item.id);
 audit(db,user,'editorial_delete',kind,slug,'Borró un artículo',{title:item.payload.title});
 return {deleted:true,slug};
 }
 else if(action==='restore'){const v=db.prepare('SELECT payload FROM editorial_versions WHERE id=? AND content_id=?').get(Number(body.versionId),item.id);if(!v)fail('Versión no encontrada.',404);return editorialSave(db,auth,user,kind,slug,{revision:item.revision,payload:JSON.parse(v.payload)});}
 else fail('Acción no disponible.',404);
 db.prepare('UPDATE editorial_meta SET revision=revision+1 WHERE content_id=?').run(item.id);audit(db,user,'editorial_'+action,kind,slug,'Actualizó el flujo editorial',{note:body.note||''});return editorialGet(db,auth,user,kind,slug);});}
export function editorialHistory(db,auth,user,kind,slug){const item=editorialGet(db,auth,user,kind,slug);const people=listPlatformUsers(auth);return {data:db.prepare('SELECT id,actor_id,created_at,payload FROM editorial_versions WHERE content_id=? ORDER BY id DESC').all(item.id).map(v=>{const audit=JSON.parse(v.payload)._editorialAudit||{};return {id:v.id,actor_id:v.actor_id,created_at:v.created_at,editedBy:audit.editedBy||null,editorName:people.find(u=>u.id===audit.editedBy)?.name||'Autor histórico sin confirmar',approverName:people.find(u=>u.id===v.actor_id)?.name||'Aprobación histórica sin confirmar'};})};}
function editorialListAllMusic(db,auth,user){return db.prepare("SELECT * FROM content_items WHERE kind='music'").all().filter(row=>{try{permitted(db,auth,user,'music',row);return true;}catch{return false;}}).map(row=>shape(db,row));}
export function profileList(db,q='',publicOnly=false,auth=null,user=null){const profiles=db.prepare('SELECT * FROM music_profiles ORDER BY name').all().filter(x=>x.name.toLowerCase().includes(q.toLowerCase()));const songs=auth&&user?editorialListAllMusic(db,auth,user):listContent(db,'music');return profiles.map(p=>({...p,count:songs.filter(s=>(s.payload.credits||[]).some(c=>c.profileId===p.id)).length})).filter(p=>!publicOnly||p.count);}
export function profileSave(db,auth,user,body){access(auth,user,'music');const name=String(body.name||'').trim();if(!name||name.length>160)fail('Completa el nombre (hasta 160 caracteres).');for(const k of ['spotify','youtube'])if(body[k]&&!/^https:\/\/(?:www\.)?(?:open\.spotify\.com|youtube\.com|youtu\.be)\//.test(body[k]))fail('Enlace del perfil inválido.');const slug=name.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');if(!slug)fail('Nombre de perfil no válido.');const old=db.prepare('SELECT * FROM music_profiles WHERE slug=?').get(slug);if(old)return old;const id=randomUUID();db.prepare('INSERT INTO music_profiles VALUES(?,?,?,?,?,?)').run(id,slug,name,body.youtube||'',body.spotify||'',now());return db.prepare('SELECT * FROM music_profiles WHERE id=?').get(id);}
