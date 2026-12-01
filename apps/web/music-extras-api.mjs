import {platform} from './platform-client.mjs';
import {readFile,writeFile,mkdir,rename} from 'node:fs/promises';
import path from 'node:path';
import {randomBytes,createHmac} from 'node:crypto';
import PDFDocument from 'pdfkit';
import {songs} from './dist/music-data.js';
import {chordVoicings} from './dist/music-guitar.js';
import {knownVersions,creditFor} from './dist/music-versions.js';

const root=path.resolve('work');
const file=path.join(root,'music-community.json');
let pending=Promise.resolve();
async function data(){try{return JSON.parse(await readFile(file,'utf8'));}catch{return {secret:randomBytes(32).toString('hex'),ratings:{},links:{}};}}
async function save(value){await mkdir(root,{recursive:true});const temp=file+'.tmp';await writeFile(temp,JSON.stringify(value,null,2));await rename(temp,file);}
function json(res,status,body){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(body));}
async function body(req,max=4096){let text='';for await(const chunk of req){text+=chunk;if(text.length>max)throw Error('Solicitud demasiado grande.');}return JSON.parse(text||'{}');}
const songFor=async url=>{const slug=url.searchParams.get('slug');if(!/^[a-z0-9-]{1,100}$/.test(slug||''))return null;if(process.env.MOKSHA_PLATFORM_SERVICE_KEY){const result=await platform('content/music/'+slug);return result.status===200?result.body.payload:null;}return songs.find(song=>song.slug===slug)||null;};
const summary=(entries,key)=>({average:entries.length?Math.round(entries.reduce((sum,item)=>sum+item.score,0)/entries.length*10)/10:0,count:entries.length,voted:entries.some(item=>item.key===key)});
export async function handleMusicRating(req,res,url){const song=await songFor(url);if(!song)return json(res,404,{error:'Canción no encontrada.'});
  if(!['GET','POST'].includes(req.method))return json(res,405,{error:'Método no permitido.'});
  const run=async()=>{const state=await data();const ip=req.socket.remoteAddress||'unknown';const key=createHmac('sha256',state.secret).update(ip).digest('hex');const entries=state.ratings[song.slug]||[];
    if(req.method==='POST'){let input;try{input=await body(req);}catch{return json(res,400,{error:'Solicitud inválida.'});}const score=Number(input.score);if(!Number.isInteger(score)||score<1||score>10)return json(res,400,{error:'Elige una puntuación de 1 a 10.'});if(entries.some(item=>item.key===key))return json(res,409,{error:'Ya puntuaste esta canción desde esta conexión.',...summary(entries,key)});entries.push({key,score,at:new Date().toISOString()});state.ratings[song.slug]=entries;await save(state);}
    return json(res,200,summary(entries,key));};
  const task=pending.then(run,run);pending=task.catch(()=>{});await task;
}
const spotifyResource=value=>{try{const u=new URL(value);if(u.hostname!=='open.spotify.com')return null;const match=u.pathname.match(/^\/(?:intl-[a-z]{2}\/)?(track|album)\/([A-Za-z0-9]{22})\/?$/);return match?{type:match[1],id:match[2]}:null;}catch{return null;}};
const youtubeId=value=>{try{const u=new URL(value);let id=null;if(['youtube.com','www.youtube.com','m.youtube.com'].includes(u.hostname)){if(u.pathname==='/watch')id=u.searchParams.get('v');else id=u.pathname.match(/^\/(?:shorts|live)\/([A-Za-z0-9_-]{11})\/?$/)?.[1];}else if(u.hostname==='youtu.be')id=u.pathname.match(/^\/([A-Za-z0-9_-]{11})\/?$/)?.[1];return /^[A-Za-z0-9_-]{11}$/.test(id||'')?id:null;}catch{return null;}};
function decode(value){return value.replaceAll('&amp;','&').replaceAll('&quot;','"').replaceAll('&#39;',"'").replaceAll('&lt;','<').replaceAll('&gt;','>');}
export async function resolveMusicVersion(url,title=''){const spotify=spotifyResource(url),youtube=youtubeId(url);if(!spotify&&!youtube)throw Error('Enlace de Spotify o YouTube inválido.');let version;if(spotify){const canonical=`https://open.spotify.com/${spotify.type}/${spotify.id}`;const [embed,page]=await Promise.all([fetch('https://open.spotify.com/oembed?url='+encodeURIComponent(canonical),{signal:AbortSignal.timeout(10000)}),fetch(canonical,{signal:AbortSignal.timeout(10000)})]);if(!embed.ok||!page.ok)throw Error('Spotify no respondió.');const meta=await embed.json(),html=await page.text();const desc=decode(html.match(/<meta property="og:description" content="([^"]*)"/)?.[1]||'');const parts=desc.split(' · ');version={source:'Spotify',url:canonical,title:meta.title||title,performers:parts[0]||'Intérprete por confirmar',release:[parts[1],parts.at(-1)].filter(Boolean).join(' · '),cover:meta.thumbnail_url||null,...(spotify.type==='album'?{resourceType:'album'}:{})};}else{const canonical='https://www.youtube.com/watch?v='+youtube;const response=await fetch('https://www.youtube.com/oembed?url='+encodeURIComponent(canonical)+'&format=json',{signal:AbortSignal.timeout(10000)});if(!response.ok)throw Error('YouTube no respondió.');const meta=await response.json();version={source:'YouTube',provisional:true,channel:meta.author_name||'',url:canonical,title:meta.title||title,performers:meta.author_name||'Canal por confirmar',release:'Versión en YouTube',cover:meta.thumbnail_url||null};}
return version;}
export async function handleMusicVersions(req,res){if(req.method!=='GET')return json(res,405,{error:'Método no permitido.'});const state=await data();const published=process.env.MOKSHA_PLATFORM_SERVICE_KEY?await platform('content/music'):null;if(published&&published.status!==200)return json(res,503,{error:'No se pudo cargar el catálogo.'});const versions=published?Object.fromEntries(published.body.data.filter(x=>x.payload.version).map(x=>[x.slug,x.payload.version])):{};return json(res,200,{...knownVersions,...state.links,...versions});}
export async function handleMusicVersion(req,res,url){const song=await songFor(url);if(!song)return json(res,404,{error:'Canción no encontrada.'});if(req.method==='GET'){const state=await data();return json(res,200,song.version||state.links[song.slug]||knownVersions[song.slug]||null);}
  if(req.method!=='POST')return json(res,405,{error:'Método no permitido.'});let input;try{input=await body(req);}catch{return json(res,400,{error:'Solicitud inválida.'});}const spotify=spotifyResource(input.url),youtube=youtubeId(input.url);if(!spotify&&!youtube)return json(res,400,{error:'Pega un enlace de canción o álbum de Spotify, o uno de YouTube.'});
  try{const version=await resolveMusicVersion(input.url,song.title);
    const run=async()=>{const state=await data();state.links[song.slug]=version;await save(state);return json(res,200,version);};const task=pending.then(run,run);pending=task.catch(()=>{});await task;
  }catch{return json(res,502,{error:'No pudimos obtener los datos de la plataforma. Inténtalo de nuevo.'});}
}
const paperSizes={A4:[595.28,841.89],Carta:[612,792],Legal:[612,1008]};
function drawDiagram(doc,chord,x,y,ink,accent,position=0){const v=chordVoicings(chord)[position]||chordVoicings(chord)[0];if(!v)return;doc.font('Helvetica-Bold').fontSize(8).fillColor(ink).text(chord,x,y,{width:70,align:'center'});const frets=v.frets,first=Math.min(...frets.filter(n=>n>0)),base=first>3?first:1,top=y+15;
  doc.strokeColor(ink).lineWidth(.45);for(let s=0;s<6;s++){const sx=x+12+s*8;doc.moveTo(sx,top).lineTo(sx,top+49).stroke();}for(let f=0;f<5;f++){doc.moveTo(x+12,top+f*12).lineTo(x+52,top+f*12).stroke();}if(base>1)doc.fontSize(6).text(String(base),x+1,top+5);
  frets.forEach((f,s)=>{const sx=x+12+s*8;if(f<0){doc.fontSize(6).fillColor(ink).text('x',sx-3,top-9,{width:7});}else if(f===0){doc.fontSize(6).fillColor(ink).text('o',sx-3,top-9,{width:7});}else{doc.fillColor(accent).circle(sx,top+(f-base+.5)*12,3).fill();}});
}
export async function handleMusicPdf(req,res,url,previewSong=null){const song=previewSong||await songFor(url);if(!song)return json(res,404,{error:'Canción no encontrada.'});if(req.method!=='POST')return json(res,405,{error:'Método no permitido.'});let input;try{input=await body(req,150000);}catch{return json(res,400,{error:'Solicitud inválida.'});}
  const state=await data();const credit=creditFor(song,song.version||state.links[song.slug]||knownVersions[song.slug]);
  const size=paperSizes[input.paper]||paperSizes.A4,dark=input.theme==='dark',ink=dark?'#f7f7f7':'#202020',accent=dark?'#ffc700':'#8a6900';const font=['Courier','Helvetica','Times-Roman'].includes(input.font)?input.font:'Courier';const fontSize=Math.min(15,Math.max(8,Number(input.fontSize)||10));const chart=String(input.chart||song.chart).slice(0,100000);const chords=Array.isArray(input.chords)?input.chords.filter(c=>/^[A-G][#b]?(?:maj|min|sus|dim|aug|add|m|M)?\d*(?:M)?(?:\/[A-G][#b]?)?$/.test(c)).slice(0,12):song.chords.slice(0,12);
  const doc=new PDFDocument({size,margin:48,bufferPages:true,info:{Title:song.title+' · Moksha Cancionero',Author:'Moksha'}});res.writeHead(200,{'Content-Type':'application/pdf','Content-Disposition':`attachment; filename="${song.slug}-moksha.pdf"`,'Cache-Control':'no-store'});doc.pipe(res);const logo=path.resolve('dist/assets/music/moksha-logo.png');
  const background=()=>{if(dark){doc.rect(0,0,size[0],size[1]).fill('#1c1c1c');doc.fillColor(ink);}};background();doc.on('pageAdded',background);
  try{doc.image(dark?path.resolve('dist/assets/music/moksha-logo-dark.png'):logo,48,39,{fit:[106,32]});}catch{doc.font('Helvetica-Bold').fontSize(14).fillColor(accent).text('MOKSHA',48,46);}
  doc.font('Helvetica-Bold').fontSize(21).fillColor(ink).text(song.title,48,88,{width:size[0]-96});let y=doc.y+5;
  if(input.metadata!==false){doc.font('Helvetica').fontSize(9).fillColor(ink).text(`${credit.source}: ${credit.name}.  Guitarra · ${input.capo||'sin cejilla indicada'}`,48,y,{width:size[0]-96});y=doc.y+18;}else y+=15;
  doc.strokeColor(dark?'#666':'#ccc').moveTo(48,y).lineTo(size[0]-48,y).stroke();y+=16;
  if(input.chords!==false&&chords.length){doc.font('Helvetica-Bold').fontSize(10).fillColor(ink).text('ACORDES',48,y);y+=20;chords.forEach((chord,index)=>{const perRow=Math.max(4,Math.floor((size[0]-96)/72));drawDiagram(doc,chord,48+(index%perRow)*72,y+Math.floor(index/perRow)*82,ink,accent,(song.lyrics?.anchors||[]).find(a=>a.chord===chord&&!a.orphaned)?.voicing||0);});y+=Math.ceil(chords.length/Math.max(4,Math.floor((size[0]-96)/72)))*82+10;}
  doc.font(font).fontSize(fontSize).fillColor(ink).text(chart,48,y,{width:size[0]-96,columns:input.columns===false?1:2,columnGap:22,lineGap:3});
  const pages=doc.bufferedPageRange();for(let i=0;i<pages.count;i++){doc.switchToPage(i);doc.save().opacity(.05).fillColor(ink).font('Helvetica-Bold').fontSize(74).rotate(-25,{origin:[size[0]/2,size[1]/2]}).text('MOKSHA',25,size[1]/2-40,{width:size[0]-50,align:'center',lineBreak:false}).restore();doc.font('Helvetica').fontSize(8).fillColor(dark?'#aaa':'#777').text(`MOKSHA / CANCIONERO    ·    ${i+1}/${pages.count}`,48,size[1]-60,{width:size[0]-96,height:10,align:'right',lineBreak:false});}doc.end();
}
