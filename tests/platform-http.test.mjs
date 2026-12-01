import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,rm,readFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve,join,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(fileURLToPath(new URL('..',import.meta.url)));
const key='platform-integration-test-key-'.padEnd(64,'x');
async function ready(url){for(let i=0;i<80;i++){try{if((await fetch(url)).ok)return;}catch{}await new Promise(r=>setTimeout(r,100));}throw Error('No inició '+url);}
test('web y CMR comparten permisos y solo muestran contenido publicado',async t=>{
  const data=await mkdtemp(join(tmpdir(),'moksha-platform-test-'));
  const baseEnv={...process.env,MOKSHA_DB:'sqlite',MOKSHA_DATA_DIR:data,MOKSHA_UPLOAD_DIR:join(data,'uploads'),MOKSHA_PLATFORM_SERVICE_KEY:key};
  const apps=[spawn(process.execPath,['server.mjs'],{cwd:join(root,'apps','cmr'),env:{...baseEnv,PORT:'4397'},stdio:'ignore'}),spawn(process.execPath,['server.mjs'],{cwd:join(root,'apps','web'),env:{...baseEnv,PORT:'4197',MOKSHA_CMR_INTERNAL_URL:'http://127.0.0.1:4397'},stdio:'ignore'})];
  t.after(async()=>{for(const child of apps)if(child.exitCode===null){const ended=new Promise(done=>child.once('exit',done));child.kill();await ended;}if(!resolve(data).startsWith(resolve(tmpdir())+sep)||!data.includes('moksha-platform-test-'))throw Error('Ruta temporal insegura.');await rm(data,{recursive:true,force:true});});
  const cmr='http://127.0.0.1:4397',web='http://127.0.0.1:4197';await ready(cmr+'/api/health');await ready(web+'/ingresar');
  async function request(base,path,method='GET',body,cookie='',csrf=''){const r=await fetch(base+path,{method,headers:{'content-type':'application/json','x-moksha-request':'local','x-moksha-mode':'real',...(cookie?{cookie}:{}),...(csrf?{'x-moksha-csrf':csrf}:{}),...(base===cmr&&csrf?{'x-moksha-csrf':csrf}:{})},body:body===undefined?undefined:JSON.stringify(body)});const type=r.headers.get('content-type')||'';return {status:r.status,body:type.includes('json')?await r.json():await r.text(),cookie:r.headers.get('set-cookie')?.split(';')[0]};}
  const health=await request(web,'/api/platform/health');assert.equal(health.status,200);assert.deepEqual(health.body,{application:'moksha-plataforma',ready:true,modules:{web:true,cmr:true}});
  assert.equal((await request(cmr,'/api/platform/internal/health')).status,403);
  const songbook=(await request(web,'/acordes-musica-medicina')).body;
  assert.match(songbook,/music-home-lead/);assert.match(songbook,/music-trend-grid/);assert.doesNotMatch(songbook,/platform-song-list/);
  const chordPage=(await request(web,'/musica-medicina/acordes/colibri-dorado')).body;
  assert.match(chordPage,/music-tools/);assert.match(chordPage,/data-rating/);assert.match(chordPage,/data-export-dialog/);
  assert.equal((await request(web,'/api/local/music-rating?slug=colibri-dorado')).status,200);
  const journalHome=(await request(web,'/blog')).body;
  assert.match(journalHome,/j-top-grid/);assert.match(journalHome,/j-wordmark/);assert.match(journalHome,/data-journal-filters/);assert.doesNotMatch(journalHome,/platform-page/);
  const sampleJournal=(await request(web,'/blog/meditar-sin-dejar-la-mente-en-blanco')).body;
  assert.match(sampleJournal,/j-reading-layout/);assert.match(sampleJournal,/Borrador para revisión/);
  assert.match((await request(web,'/blog/ciencia')).body,/j-science-badge/);
  assert.match((await request(web,'/blog/temas/meditacion')).body,/j-card/);
  const setup=await request(cmr,'/api/auth/setup','POST',{name:'Administradora',username:'plataforma-admin',password:'secreto-de-prueba-2026'});assert.equal(setup.status,201);
  const login=await request(cmr,'/api/auth/login','POST',{username:'plataforma-admin',password:'secreto-de-prueba-2026'});assert.equal(login.status,200);const cc=login.cookie,csrf=login.body.csrf;
  const forcedDemo=await fetch(cmr+'/api/state',{headers:{cookie:cc,'x-moksha-mode':'demo'}});
  assert.equal((await forcedDemo.json()).mode,'real');
  assert.equal(existsSync(join(data,'demo.sqlite')),false);
  assert.equal((await request(cmr,'/api/platform/accounts/'+login.body.user.id+'/grants','PUT',{grants:['site.admin']},cc,csrf)).status,200);
  const webLogin=await request(web,'/api/site/login','POST',{username:'plataforma-admin',password:'secreto-de-prueba-2026'});assert.equal(webLogin.status,200);const wc=webLogin.cookie,wcsrf=webLogin.body.csrf;
  const event=await request(cmr,'/api/events','POST',{title:'Encuentro publicado de prueba',category:'Meditación',start_time:'2030-05-20T09:00',end_time:'2030-05-20T12:00',price:80000,reservation:0,capacity:2,status:'Confirmado'},cc,csrf);assert.equal(event.status,200);
  assert.equal((await request(web,'/api/v1/events')).body.data.length,0);
  assert.doesNotMatch((await request(web,'/')).body,/class="home-event-card"/);
  assert.equal((await request(cmr,'/api/platform/events/'+event.body.id+'/publish','POST',{},cc,csrf)).status,200);
  assert.equal((await request(web,'/api/v1/events')).body.data.length,1);
  assert.match((await request(web,'/agenda')).body,/Encuentro publicado de prueba/);
  let home=(await request(web,'/')).body;assert.match(home,/class="home-event-card"/);assert.match(home,/Encuentro publicado de prueba/);assert.match(home,new RegExp('/eventos/'+event.body.id));assert.doesNotMatch(home,/respirar-y-escuchar-demo|presencia-en-el-frio-demo|encontrarnos-desde-casa-demo/);
  const signup=await request(web,'/api/v1/events/'+event.body.id+'/requests','POST',{name:'Persona de prueba',phone:'3001112233',consent:true});assert.equal(signup.status,201);
  assert.equal((await request(cmr,'/api/platform/requests','GET',undefined,cc,csrf)).body.data.length,1);
  assert.equal((await request(cmr,'/api/platform/requests/'+signup.body.id+'/approve','POST',{},cc,csrf)).status,200);
  assert.equal((await request(web,'/api/v1/events/'+event.body.id)).body.available,1);
  const weeklyConfig={kind:'session',title:'Clase sincronizada',category:'Meditación',modality:'Presencial',start_time:'2030-05-23T18:30',end_time:'2030-05-23T21:30',price:30000,reservation:10000,capacity:12,status:'Confirmado',facilitators_json:[1],activities_json:['Meditación mindfulness'],description:'Descripción desde el CMR',includes:'Práctica e integración',web_class_id:'prueba-sync',web_image:'/assets/experiencias/meditacion.lossless.webp'};
  const series=await request(cmr,'/api/series','POST',weeklyConfig,cc,csrf);assert.equal(series.status,200);
  let weekly=(await request(web,'/api/v1/weekly')).body.data;assert.equal(weekly.length,1);assert.equal(weekly[0].dates[0].price,30000);
  assert.match((await request(web,'/agenda')).body,/Clase sincronizada/);
  assert.match((await request(web,'/')).body,/Clase sincronizada/);
  assert.match((await request(web,'/clases')).body,/Descripción desde el CMR/);
  assert.equal((await request(cmr,'/api/series/'+series.body.id,'PUT',{...weeklyConfig,price:47000,description:'Información actualizada'},cc,csrf)).status,200);
  weekly=(await request(web,'/api/v1/weekly')).body.data;assert.equal(weekly[0].dates[0].price,47000);assert.equal(weekly[0].description,'Información actualizada');
  assert.match((await request(web,'/')).body,/47\.000/);
  const sessionId=weekly[0].dates[0].id;
  const weeklySignup=await request(web,'/api/v1/events/'+sessionId+'/requests','POST',{name:'Solicitud de clase',phone:'3004445566',consent:true});assert.equal(weeklySignup.status,201);
  assert.equal((await request(cmr,'/api/platform/requests/'+weeklySignup.body.id+'/approve','POST',{},cc,csrf)).status,200);
  assert.equal((await request(web,'/api/v1/events/'+sessionId)).body.available,11);
  assert.equal((await request(cmr,'/api/series/'+series.body.id+'/active','POST',{active:false,reason:'Comprobar pausa'},cc,csrf)).status,200);
  assert.equal((await request(web,'/api/v1/weekly')).body.data.length,0);
  assert.doesNotMatch((await request(web,'/')).body,/Clase sincronizada/);
  assert.equal((await request(web,'/eventos/'+sessionId)).status,404);
  assert.equal((await request(cmr,'/api/series/'+series.body.id+'/active','POST',{active:true,reason:'Comprobar reanudación'},cc,csrf)).status,200);
  assert.equal((await request(web,'/api/v1/weekly')).body.data.length,1);
  assert.equal((await request(web,'/eventos/'+sessionId)).status,200);
  assert.equal((await request(cmr,'/api/platform/events/'+event.body.id+'/unpublish','POST',{},cc,csrf)).status,200);
  assert.equal((await request(web,'/api/v1/events')).body.data.length,0);
  assert.equal((await request(web,'/eventos/'+event.body.id)).status,404);
  assert.doesNotMatch((await request(web,'/')).body,/Encuentro publicado de prueba/);
  assert.equal((await request(cmr,'/api/platform/events/'+event.body.id+'/publish','POST',{},cc,csrf)).status,200);
  assert.equal((await request(web,'/blog/lectura-nueva')).status,404);
  assert.equal((await request(web,'/api/site/editor/blog/lectura-nueva','PUT',{revision:0,payload:{title:'Lectura nueva',summary:'Resumen',sections:[['Inicio','Contenido']]}},wc,wcsrf)).status,200);
  assert.equal((await request(web,'/blog/lectura-nueva')).status,404);
  assert.equal((await request(web,'/api/site/editor/blog/lectura-nueva/publish','POST',{revision:(await request(web,'/api/site/editor/blog/lectura-nueva','GET',undefined,wc)).body.revision,confirm:true},wc,wcsrf)).status,200);
  const publishedArticle=(await request(web,'/blog/lectura-nueva')).body;
  assert.match(publishedArticle,/Lectura nueva/);assert.match(publishedArticle,/j-reading-layout/);assert.doesNotMatch(publishedArticle,/Borrador para revisión|Fecha de publicación pendiente/);
  assert.match((await request(web,'/blog')).body,/Lectura nueva/);
  const sitemap=await request(web,'/sitemap.xml');assert.match(sitemap.body,/blog\/lectura-nueva/);assert.match(sitemap.body,/eventos\/1/);
  // Exercise the real HTTP boundary, including private previews, files and staged revisions.
  const panel=(await request(web,'/panel')).body;
  assert.match(panel,/ESTUDIO EDITORIAL/);assert.match(panel,/editorial-panel.js/);
  assert.doesNotMatch(panel,/class="site-header"/);
  assert.equal((await request(web,'/api/site/editor/blog')).status,401);
  const firstPage=(await request(web,'/api/site/editor/music?page=1','GET',undefined,wc)).body;
  const secondPage=(await request(web,'/api/site/editor/music?page=2','GET',undefined,wc)).body;
  assert.equal(firstPage.data.length,20);assert.equal(secondPage.data.length,20);assert.equal(firstPage.meta.pages,4);
  assert(!secondPage.data.some(row=>firstPage.data.some(first=>first.slug===row.slug)));
  assert.equal((await request(web,'/api/site/editor/music?status=draft','GET',undefined,wc)).body.meta.total,0);
  const created=await request(cmr,'/api/platform/accounts','POST',{name:'Editora Journal',username:'journal-editor',password:'editorial-prueba-2026',grants:['blog.edit']},cc,csrf);
  assert.equal(created.status,201);
  const editorLogin=await request(web,'/api/site/login','POST',{username:'journal-editor',password:'editorial-prueba-2026'});
  const ec=editorLogin.cookie,es=editorLogin.body.csrf;
  assert.equal((await request(web,'/api/site/editor/music','GET',undefined,ec)).status,403);
  assert.equal((await request(web,'/api/site/editor/blog/lectura-nueva','GET',undefined,ec)).status,403);
  assert.equal((await request(web,'/panel/vista-previa/blog/lectura-nueva','GET',undefined,ec)).status,403);
  const original=await readFile(join(root,'apps/web/dist/assets/music/moksha-logo.png'));
  async function uploadImage(cookie,csrf,originalId){
    const form=new FormData();if(originalId)form.set('originalId',originalId);else form.set('file',new Blob([original],{type:'image/png'}),'portada.png');
    form.set('crop',JSON.stringify({x:0,y:0,w:.5,h:1}));
    const response=await fetch(web+'/api/site/media',{method:'POST',headers:{cookie,'x-moksha-csrf':csrf},body:form});return {status:response.status,body:await response.json()};
  }
  const image=await uploadImage(wc,wcsrf);assert.equal(image.status,201,JSON.stringify(image.body));
  assert.equal((await fetch(web+image.body.url)).status,404);
  assert.equal((await fetch(web+'/uploads/original/'+image.body.originalId)).status,404);
  assert.equal((await fetch(web+image.body.url,{headers:{cookie:wc}})).headers.get('content-type'),'image/webp');
  assert.deepEqual(Buffer.from(await (await fetch(web+'/uploads/original/'+image.body.originalId,{headers:{cookie:wc}})).arrayBuffer()),original);
  assert.equal((await uploadImage(ec,es,image.body.originalId)).status,403);
  const stolenReference=await request(web,'/api/site/editor/blog/referencia-ajena','PUT',{revision:0,create:true,payload:{title:'Referencia ajena',document:{type:'doc',content:[{type:'image',attrs:{src:image.body.url,originalId:image.body.originalId,alt:'No autorizado'}}]}}},ec,es);
  assert.equal(stolenReference.status,403);assert.equal((await request(web,'/api/site/editor/blog/referencia-ajena','GET',undefined,ec)).status,404);
  const text=t=>({type:'text',text:t});
  const document={type:'doc',content:[
    {type:'heading',attrs:{level:2},content:[text('Título de sección')]},
    {type:'paragraph',attrs:{textAlign:'center'},content:[{...text('Texto con todos los formatos'),marks:[{type:'bold'},{type:'italic'},{type:'underline'},{type:'highlight'},{type:'textStyle',attrs:{fontFamily:'Montserrat',fontSize:'24px'}},{type:'link',attrs:{href:'https://mokshauniversal.com'}}]}]},
    {type:'heading',attrs:{level:3},content:[text('Título dos')]},
    {type:'heading',attrs:{level:4},content:[text('Título tres')]},
    {type:'bulletList',content:[{type:'listItem',content:[{type:'paragraph',content:[text('Viñeta')]}]}]},
    {type:'orderedList',content:[{type:'listItem',content:[{type:'paragraph',content:[text('Enumeración')]}]}]},
    {type:'horizontalRule'},
    {type:'image',attrs:{src:image.body.url,alt:'Logo para comprobar el recorte',caption:'Pie de imagen',originalId:image.body.originalId}},
    {type:'youtube',attrs:{src:'https://www.youtube.com/watch?v=LoW243CHQmQ'}},
    {type:'cta',attrs:{label:'Ir a Moksha',href:'/'}},
    {type:'columns',content:[{type:'column',content:[{type:'paragraph',content:[text('Columna izquierda')]}]},{type:'column',content:[{type:'paragraph',content:[text('Columna derecha')]}]}]}
  ]};
  let article=(await request(web,'/api/site/editor/blog/lectura-nueva','GET',undefined,wc)).body;
  let staged=await request(web,'/api/site/editor/blog/lectura-nueva','PUT',{revision:article.revision,payload:{...article.payload,document,title:'Revisión aún privada'}},wc,wcsrf);
  assert.equal(staged.status,200);assert.equal(staged.body.status,'published');assert.equal(staged.body.hasPending,true);
  assert.deepEqual(staged.body.payload.document,document);
  assert.doesNotMatch((await request(web,'/blog/lectura-nueva')).body,/Revisión aún privada/);
  assert.equal((await request(web,'/api/site/editor/blog/lectura-nueva','PUT',{revision:article.revision,payload:article.payload},wc,wcsrf)).status,409);
  const assigned=await request(web,'/api/site/editor/blog/lectura-nueva/assign','POST',{revision:staged.body.revision,users:[created.body.user.id]},wc,wcsrf);
  assert.equal(assigned.status,200);
  assert.equal((await request(web,'/api/site/editor/blog?owner=999','GET',undefined,ec)).body.meta.total,1); // owner query cannot widen editor scope
  assert.equal((await fetch(web+image.body.url,{headers:{cookie:ec}})).status,200);
  assert.equal((await uploadImage(ec,es,image.body.originalId)).status,201);
  const preview=await request(web,'/panel/vista-previa/blog/lectura-nueva','GET',undefined,ec);
  assert.equal(preview.status,200);assert.match(preview.body,/noindex,nofollow/);assert.match(preview.body,/editorial-columns/);assert.match(preview.body,/Pie de imagen/);assert.doesNotMatch(preview.body,/<iframe[^>]*youtube/);
  assert.equal((await request(web,'/api/site/editor/blog/lectura-nueva/publish','POST',{revision:assigned.body.revision,confirm:true},ec,es)).status,403);
  const approved=await request(web,'/api/site/editor/blog/lectura-nueva/publish','POST',{revision:assigned.body.revision,confirm:true},wc,wcsrf);assert.equal(approved.status,200);
  assert.match((await request(web,'/blog/lectura-nueva')).body,/Revisión aún privada/);
  assert.equal((await fetch(web+image.body.url)).status,200);
  assert.equal((await fetch(web+'/uploads/original/'+image.body.originalId)).status,404);
  const history=(await request(web,'/api/site/editor/blog/lectura-nueva/history','GET',undefined,wc)).body.data;
  assert.equal(history.length,2);assert.equal(history[0].editorName,'Administradora');assert.equal(history[0].approverName,'Administradora');
  const profile=(await request(web,'/api/site/editor/profiles','POST',{name:'Intérprete de prueba',spotify:'https://open.spotify.com/artist/abc'},wc,wcsrf)).body;
  const musicPayload={title:'Canción de integración',key:'C',keyConfirmed:true,capo:2,credits:[{profileId:profile.id,role:'performer'}],lyrics:{version:1,text:'Palabra que permanece',anchors:[{id:'uno',offset:0,length:7,chord:'Fmaj7',voicing:1,orphaned:false}]}};
  const music=await request(web,'/api/site/editor/music/cancion-integracion','PUT',{revision:0,payload:musicPayload},wc,wcsrf);assert.equal(music.status,200);
  assert.equal((await request(web,'/api/local/music-pdf?slug=cancion-integracion','POST',{},wc)).status,404);
  assert.equal((await request(web,'/api/site/editor/music/cancion-integracion/pdf','POST',{},ec,es)).status,403);
  const privatePdf=await fetch(web+'/api/site/editor/music/cancion-integracion/pdf',{method:'POST',headers:{'content-type':'application/json',cookie:wc,'x-moksha-csrf':wcsrf},body:'{}'});assert.equal(privatePdf.status,200);assert.equal(Buffer.from(await privatePdf.arrayBuffer()).subarray(0,4).toString(),'%PDF');
  assert.equal((await request(web,'/api/site/editor/music/cancion-integracion/publish','POST',{revision:music.body.revision,confirm:true},wc,wcsrf)).status,200);
  const song=(await request(web,'/musica-medicina/acordes/cancion-integracion')).body;assert.match(song,/Intérprete de prueba/);assert.match(song,/data-default-voicing="1"/);assert.match(song,/music-tools/);
  assert.match((await request(web,'/musica-medicina/artistas/'+profile.slug)).body,/Canción de integración/);
  const index=(await request(web,'/api/v1/music-index')).body.data;assert(index.some(s=>s.slug==='cancion-integracion'));assert(index.every(s=>!Object.hasOwn(s,'chart')&&!Object.hasOwn(s,'lyrics')));
  // Existing WAV support and partial playback are retained behind private file permissions.
  const wav=Buffer.alloc(60);wav.write('RIFF');wav.writeUInt32LE(52,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(8000,24);wav.writeUInt32LE(16000,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(16,40);
  const audioForm=new FormData();audioForm.set('file',new Blob([wav],{type:'audio/wav'}),'audio.wav');const audioResponse=await fetch(web+'/api/site/media',{method:'POST',headers:{cookie:wc,'x-moksha-csrf':wcsrf},body:audioForm});assert.equal(audioResponse.status,201);const audio=await audioResponse.json();
  assert.equal((await fetch(web+audio.url)).status,404);const partial=await fetch(web+audio.url,{headers:{cookie:wc,range:'bytes=0-9'}});assert.equal(partial.status,206);assert.equal((await partial.arrayBuffer()).byteLength,10);
  const pdf=await fetch(web+'/api/local/music-pdf?slug=cancion-integracion',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});assert.equal(pdf.status,200);assert.equal(Buffer.from(await pdf.arrayBuffer()).subarray(0,4).toString(),'%PDF');
  assert.equal((await request(web,'/api/local/music-version?slug=cancion-integracion','POST',{})).status,410);
  assert.equal((await request(web,'/api/local/music-audio?slug=cancion-integracion','POST',{})).status,410);
});
