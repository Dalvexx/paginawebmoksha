import {platform,tokenFrom} from './platform-client.mjs';
import {journalArticlePage} from './dist/journal-view.js';
import {musicSongPage} from './dist/music-song-view.js';
import {enrichMusicSong} from './dist/music-extras-view.js';
export function editorialShell(page){return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Equipo Moksha · Panel editorial</title><link rel="stylesheet" href="/styles.css"><link rel="stylesheet" href="/editorial-panel.css"><script type="module" src="/editorial-panel.js"></script></head><body class="editorial-body"><header class="ed-header"><a href="/panel"><img src="/assets/moksha-imagotipov2.lossless.webp" alt="Moksha"><span>ESTUDIO EDITORIAL</span></a><nav><a href="/">Volver a Moksha ↗</a><span data-ed-user></span><button data-ed-logout>Salir ↗</button></nav></header><main id="ed-app" tabindex="-1"><p class="ed-loading">Abriendo tu espacio…</p></main><dialog id="ed-dialog"></dialog></body></html>`;}
export async function editorialPage(path,req){
 if(/^\/panel(?:\/(?:revista|musica)(?:\/[a-z0-9-]+)?)?$/.test(path))return {editorial:true,title:'Panel editorial · Moksha',html:'',indexable:false};
 const preview=path.match(/^\/panel\/vista-previa\/(blog|music)\/([a-z0-9-]+)$/);if(!preview)return null;
 const result=await platform('editor/'+preview[1]+'/'+preview[2],'GET',null,tokenFrom(req));if(result.status!==200)return {editorial:true,status:result.status,title:'Vista previa no disponible',html:'',indexable:false};
 const p=result.body.payload;
 if(preview[1]==='blog'){const article={...p,demo:true,topic:p.topic||'bienestar-emocional',author:typeof p.author==='string'?{name:p.author}:p.author||{name:'Moksha'},sections:p.sections||[],sourceIds:p.sourceIds||[],nextStep:p.nextStep||{label:'Volver al panel',href:'/panel/revista'}};return {title:p.title,html:journalArticlePage(article),native:true,indexable:false,shellPath:'/revista/'+p.slug};}
 return {title:p.title,html:enrichMusicSong(musicSongPage(p),p),native:true,music:true,indexable:false,shellPath:'/musica-medicina/acordes/'+p.slug};
}
