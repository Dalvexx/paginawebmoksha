import {handleMeditaWaitlist} from './medita-waitlist-api.mjs';
import {editorialShell,editorialPage} from './editorial-pages.mjs';
import {setMusicPublished} from './dist/music-data.js';
import {readHero,handleHero} from './hero-api.mjs';
import http from 'node:http';
import tls from 'node:tls';
import {stat} from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {createBrotliCompress,createGzip,brotliCompressSync,gzipSync,constants} from 'node:zlib';
import {render,shell} from './dist/render.js';
import {addImageHints} from './dist/image-hints.js';
import {queryEvents} from './api.mjs';
import {handleNewsletter} from './newsletter-api.mjs';
import {handleMusicAudio} from './music-audio-api.mjs';
import {resolveMusicVersion,handleMusicRating,handleMusicVersion,handleMusicVersions,handleMusicPdf} from './music-extras-api.mjs';
import {platform,apiJson,jsonBody,validOrigin,siteCookie,tokenFrom} from './platform-client.mjs';
import {notifyBooking} from './booking-notify.mjs';
import {platformPage,platformShell} from './platform-pages.mjs';
import {handleMediaUpload,serveMedia,validateMediaReferences} from './site-media-api.mjs';
import {setEvents} from './dist/repository.js';
import {setWeekly} from './dist/data/weekly.js';
import {weeklyFromCmr} from './dist/cmr-data.js';
import {setJournalPublished,journalPaths} from './dist/journal-data.js';

if(typeof tls.getCACertificates==='function'&&typeof tls.setDefaultCACertificates==='function'){
  tls.setDefaultCACertificates([...tls.getCACertificates('default'),...tls.getCACertificates('system')]);
}

const root=path.resolve(fileURLToPath(new URL('./dist/',import.meta.url)));
const mime={'.ico':'image/x-icon','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.jpeg':'image/jpeg','.svg':'image/svg+xml','.json':'application/json; charset=utf-8','.xml':'application/xml; charset=utf-8','.mp4':'video/mp4','.mp3':'audio/mpeg','.wav':'audio/wav','.ogg':'audio/ogg','.m4a':'audio/mp4','.woff2':'font/woff2'};
const compressible=new Set(['.js','.css','.svg','.json','.xml']);
const indexed=new Set(['/medita-con-moksha','/moksha','/metodologia','/experiencias/breathwork','/experiencias/meditacion-presencial','/experiencias/meditacion-virtual','/experiencias/procesos-para-empresas','/experiencias/inmersion-en-hielo']);
function encodingFor(req){
  const accept=req.headers['accept-encoding']||'';
  return /\bbr\b/.test(accept)?'br':/\bgzip\b/.test(accept)?'gzip':null;
}
function compressedStream(file,encoding){
  return createReadStream(file).pipe(encoding==='br'?createBrotliCompress({params:{[constants.BROTLI_PARAM_QUALITY]:7}}):createGzip({level:6}));
}
import {matches as matchesArticle} from './dist/revista-meta.js';
const server=http.createServer(async(req,res)=>{
  try{
    const url=new URL(req.url,'http://localhost');
    const p=decodeURIComponent(url.pathname);
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('X-Robots-Tag',indexed.has(p)?'index, follow':'noindex, nofollow');
    res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');
    if(p==='/panel/journal'||p.startsWith('/panel/journal/')){res.writeHead(301,{'Location':p.replace('/panel/journal','/panel/revista')+url.search});return res.end();}
    if(p==='/blog'||p.startsWith('/blog/')){res.writeHead(301,{'Location':'/revista'+p.slice(5)+url.search+url.hash});return res.end();}
    if(p==='/musica-medicina'){res.writeHead(301,{'Location':'/acordes-musica-medicina'});return res.end();}
    if(p==='/musica-medicina/acordes/fuerza-y-voluntad-2'){res.writeHead(301,{'Location':'/musica-medicina/acordes/fuerza-y-voluntad'});return res.end();}
    if(process.env.MOKSHA_WEB_PUBLIC_ORIGIN&&p.startsWith('/api/local/')&&!['/api/local/music-rating','/api/local/music-pdf'].includes(p)&&req.method!=='GET')return apiJson(res,403,{error:'La edición local está deshabilitada en la web pública.'});
    if(p==='/api/platform/health'&&req.method==='GET'){const health=await platform('health');const ready=health.status===200&&health.body.ready===true;return apiJson(res,ready?200:503,{application:'moksha-plataforma',ready,modules:{web:true,cmr:ready}});}
    if(p==='/api/site/login'&&req.method==='POST'){
      if(!validOrigin(req))return apiJson(res,403,{error:'Origen no autorizado.'});
      const b=await jsonBody(req);const result=await platform('login','POST',{...b,address:req.socket.remoteAddress||'local'});
      if(result.status===200){res.setHeader('Set-Cookie',siteCookie(result.body.token,false,result.body.maxAge));return apiJson(res,200,{user:result.body.user,csrf:result.body.csrf});}
      return apiJson(res,result.status,result.body);
    }
    if(p==='/api/site/session'&&req.method==='GET'){if(!tokenFrom(req))return apiJson(res,401,{error:"Ingresa al panel."});const result=await platform('session','POST',{token:tokenFrom(req)});return apiJson(res,result.status,result.body);}
    if(p==='/api/site/logout'&&req.method==='POST'){if(!validOrigin(req))return apiJson(res,403,{error:'Origen no autorizado.'});const token=tokenFrom(req);const result=await platform('logout','POST',{token},'',req.headers['x-moksha-csrf']);if(result.status!==200)return apiJson(res,result.status,result.body);res.setHeader('Set-Cookie',siteCookie('',true));return apiJson(res,200,{ok:true});}
    if(p==='/api/site/media'&&req.method==='POST')return await handleMediaUpload(req,res);
    if(p==='/api/site/editor/version'&&req.method==='POST'){
      if(!validOrigin(req))return apiJson(res,403,{error:'Origen no autorizado.'});
      const session=await platform('session','POST',{token:tokenFrom(req)});if(session.status!==200)return apiJson(res,401,{error:'Ingresa al editor.'});
      if(!session.body.user.grants.some(g=>['site.admin','music.edit','music.publish'].includes(g))||req.headers['x-moksha-csrf']!==session.body.csrf)return apiJson(res,403,{error:'Sin permiso.'});
      const b=await jsonBody(req);try{return apiJson(res,200,await resolveMusicVersion(b.url,b.title));}catch(err){return apiJson(res,502,{error:err.message});}
    }
    const privatePdf=p.match(/^\/api\/site\/editor\/music\/([a-z0-9-]+)\/pdf$/);
    if(privatePdf&&req.method==='POST'){if(!validOrigin(req))return apiJson(res,403,{error:'Origen no autorizado.'});const session=await platform('session','POST',{token:tokenFrom(req)});if(session.status!==200)return apiJson(res,401,{error:'Ingresa al panel.'});if(req.headers['x-moksha-csrf']!==session.body.csrf)return apiJson(res,403,{error:'Sesión no válida.'});const song=await platform('editor/music/'+privatePdf[1],'GET',null,tokenFrom(req));if(song.status!==200)return apiJson(res,song.status,song.body);return await handleMusicPdf(req,res,url,song.body.payload);}
    if(p.startsWith('/api/site/editor/')){
      if(!['GET','PUT','POST'].includes(req.method))return apiJson(res,405,{error:'Método no permitido.'});
      if(req.method!=='GET'&&!validOrigin(req))return apiJson(res,403,{error:'Origen no autorizado.'});
      const data=req.method==='GET'?null:await jsonBody(req);if(req.method==='PUT'&&data?.payload){try{await validateMediaReferences(req,data.payload);}catch(error){return apiJson(res,error.status||400,{error:error.message});}}const result=await platform('editor/'+p.slice('/api/site/editor/'.length)+url.search,req.method,data,tokenFrom(req),String(req.headers['x-moksha-csrf']||''));return apiJson(res,result.status,result.body);
    }
    if(p==='/api/v1/events'&&req.method==='GET'){
      const result=await platform('events');if(result.status!==200)return apiJson(res,result.status,result.body);
      let rows=(result.body.data||[]).map(e=>({...e,slug:String(e.id),starts_at:e.start_time+'-05:00',ends_at:e.end_time+'-05:00',price_cop:e.price,summary:e.description,technique_id:/hielo/i.test(e.category)?'hielo':/breathwork|respira/i.test(e.category)?'breathwork':'meditacion',status:'programado'}));
      if(url.searchParams.get('technique'))rows=rows.filter(e=>e.technique_id===url.searchParams.get('technique'));
      return apiJson(res,200,{data:rows,meta:{total:rows.length,total_pages:1,page:1}});
    }
    if(p==='/api/v1/weekly'&&req.method==='GET'){const result=await platform('weekly');return apiJson(res,result.status,result.body);}
    if(/^\/api\/v1\/events\/\d+$/.test(p)&&req.method==='GET'){const result=await platform('events/'+p.split('/')[4]);return apiJson(res,result.status,result.body);}
    if(/^\/api\/v1\/events\/\d+\/requests$/.test(p)&&req.method==='POST'){
      if(!validOrigin(req))return apiJson(res,403,{error:'Origen no autorizado.'});
      const b=await jsonBody(req),result=await platform('events/'+p.split('/')[4]+'/requests','POST',{...b,address:req.headers['x-real-ip']||req.socket.remoteAddress||'local'});
      // El aviso interno (con los datos del cliente reconocido) nunca vuelve al navegador.
      const {notice,...publicBody}=result.body||{};if(result.status===201&&notice)notifyBooking(notice).catch(()=>{});
      return apiJson(res,result.status,publicBody);
    }
    if(p==='/api/v1/music-index'&&req.method==='GET'){const result=await platform('content/music');if(result.status!==200)return apiJson(res,result.status,result.body);return apiJson(res,200,{data:result.body.data.map(({payload:s})=>({slug:s.slug,title:s.title,artist:s.artist,artistSlug:s.artistSlug,key:s.key,hasChords:s.hasChords,credits:s.credits,version:s.version}))});}
    if(/^\/api\/v1\/content\/(blog|music)(\/[a-z0-9-]+)?$/.test(p)&&req.method==='GET'){const result=await platform('content/'+p.slice('/api/v1/content/'.length));
      if(p==='/api/v1/content/blog'&&result.status===200)result.body.data=result.body.data.filter(item=>matchesArticle(item.payload,url.searchParams));
      return apiJson(res,result.status,result.body);}
    if(p==='/sitemap.xml'&&req.method==='GET'){
      const [events,blog,music]=await Promise.all([platform('events'),platform('content/blog'),platform('content/music')]);
      if([events,blog,music].some(x=>x.status!==200)){res.writeHead(503,{'Content-Type':'text/plain; charset=utf-8'});return res.end('Sitemap temporalmente no disponible.');}
      const paths=['/','/agenda','/acordes-musica-medicina',...indexed,...events.body.data.map(x=>'/eventos/'+x.id),...journalPaths(blog.body.data),...music.body.data.map(x=>'/musica-medicina/acordes/'+x.slug)];
      const xml='<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+[...new Set(paths)].map(x=>'<url><loc>https://mokshauniversal.com'+x+'</loc></url>').join('')+'</urlset>';
      res.writeHead(200,{'Content-Type':'application/xml; charset=utf-8','Cache-Control':'no-store'});return res.end(xml);
    }
    if(['/api/local/hero','/api/local/hero-image'].includes(p)){await handleHero(req,res,url);return;}
    if(['/api/local/music-version','/api/local/music-audio'].includes(p)&&!['GET','HEAD'].includes(req.method))return apiJson(res,410,{error:'Gestiona los medios desde el panel editorial; los cambios se revisan antes de publicarse.'});
    if(p==='/api/local/music-audio'){await handleMusicAudio(req,res,url);return;}
    if(p==='/api/local/music-rating'){await handleMusicRating(req,res,url);return;}
    if(p==='/api/local/music-version'){await handleMusicVersion(req,res,url);return;}
    if(p==='/api/local/music-versions'){await handleMusicVersions(req,res);return;}
    if(p==='/api/local/music-pdf'){await handleMusicPdf(req,res,url);return;}
    if(p==='/api/medita-waitlist'){await handleMeditaWaitlist(req,res);return;}
    if(p==='/api/newsletter'){await handleNewsletter(req,res);return;}
    if(req.method!=='GET'&&req.method!=='HEAD'){
      res.writeHead(405,{'Allow':'GET, HEAD'});
      return res.end('Método no permitido');
    }
    if(p.startsWith('/api/'))return apiJson(res,404,{error:'Endpoint no encontrado.'});
    if((req.method==='GET'||req.method==='HEAD')&&await serveMedia(req,res,p))return;
    if(path.extname(p)){
      const file=path.resolve(root,'.'+p);
      if(!file.startsWith(root+path.sep)){res.writeHead(403);return res.end();}
      try{
        const info=await stat(file);
        if(!info.isFile())throw Error('Not a file');
        const ext=path.extname(p);
        const type=mime[ext]||'application/octet-stream';
        const range=req.headers.range;
        res.setHeader('Cache-Control','public, max-age=0, must-revalidate');
        res.setHeader('Accept-Ranges','bytes');
        if(range){
          const match=/bytes=(\d*)-(\d*)/.exec(range);
          const start=match?.[1]?Number(match[1]):0;
          const end=match?.[2]?Math.min(Number(match[2]),info.size-1):info.size-1;
          if(!match||start>end||start>=info.size){
            res.writeHead(416,{'Content-Range':`bytes */${info.size}`});
            return res.end();
          }
          res.writeHead(206,{'Content-Type':type,'Content-Range':`bytes ${start}-${end}/${info.size}`,'Content-Length':end-start+1});
          if(req.method==='HEAD')return res.end();
          return createReadStream(file,{start,end}).pipe(res);
        }
        const etag=`"${info.size.toString(16)}-${Math.trunc(info.mtimeMs).toString(16)}"`;
        res.setHeader('ETag',etag);
        if(req.headers['if-none-match']===etag){res.writeHead(304);return res.end();}
        const encoding=compressible.has(ext)?encodingFor(req):null;
        if(encoding){
          res.writeHead(200,{'Content-Type':type,'Content-Encoding':encoding,'Vary':'Accept-Encoding'});
          if(req.method==='HEAD')return res.end();
          return compressedStream(file,encoding).pipe(res);
        }
        res.writeHead(200,{'Content-Type':type,'Content-Length':info.size});
        if(req.method==='HEAD')return res.end();
        return createReadStream(file).pipe(res);
      }catch{
        res.writeHead(404);
        return res.end('Archivo no encontrado');
      }
    }
    const [liveEvents,liveWeekly]=await Promise.all([platform('events'),platform('weekly')]);
    setEvents(liveEvents.status===200?liveEvents.body.data||[]:[]);
    setWeekly(liveWeekly.status===200?weeklyFromCmr(liveWeekly.body.data||[]):[]);
    if(p==='/revista'||p.startsWith('/revista/')){
      const journal=await platform('content/blog');
      setJournalPublished(journal.status===200?journal.body.data||[]:[]);
    }
    if(p==='/acordes-musica-medicina'||p.startsWith('/musica-medicina/')){const music=await platform('content/music');setMusicPublished(music.status===200?music.body.data||[]:[]);}
    const dynamic=await editorialPage(p,req)||await platformPage(p);
    const heroSettings=dynamic?null:await readHero();
    const page=dynamic||render(p,heroSettings);
    const html=addImageHints(dynamic?.editorial?editorialShell(page):dynamic&&!dynamic.music&&!dynamic.native?platformShell(p,page):shell(page.shellPath||p,page,heroSettings));
    if(dynamic||p==='/revista'||p.startsWith('/revista/'))res.setHeader('X-Robots-Tag',page.indexable?'index, follow':'noindex, nofollow');
    const encoding=encodingFor(req);
    res.setHeader('Cache-Control','no-store');
    if(encoding){
      const body=encoding==='br'?brotliCompressSync(Buffer.from(html),{params:{[constants.BROTLI_PARAM_QUALITY]:7}}):gzipSync(html,{level:6});
      res.writeHead(page.status||200,{'Content-Type':'text/html; charset=utf-8','Content-Encoding':encoding,'Vary':'Accept-Encoding','Content-Length':body.length});
      return res.end(req.method==='HEAD'?undefined:body);
    }
    res.writeHead(page.status||200,{'Content-Type':'text/html; charset=utf-8'});
    res.end(req.method==='HEAD'?undefined:html);
  }catch{
    res.writeHead(500);
    res.end('No se pudo abrir esta página.');
  }
});
server.listen(Number(process.env.PORT||4173),process.env.HOST||'127.0.0.1',()=>console.log('Moksha: http://127.0.0.1:'+(process.env.PORT||4173)));
