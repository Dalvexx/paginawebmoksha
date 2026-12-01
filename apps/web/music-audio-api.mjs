import {mkdir,stat,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {songBySlug} from './dist/music-data.js';

const folder=path.resolve(fileURLToPath(new URL('./dist/assets/music-audio/',import.meta.url)));
const types={'audio/mpeg':'.mp3','audio/mp3':'.mp3','audio/wav':'.wav','audio/x-wav':'.wav','audio/ogg':'.ogg','audio/mp4':'.m4a','audio/x-m4a':'.m4a'};
const maxBytes=30*1024*1024;
const json=(res,status,body)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(body));};
function validAudio(buffer,ext){
  if(ext==='.mp3')return buffer.toString('ascii',0,3)==='ID3'||(buffer[0]===255&&(buffer[1]&224)===224);
  if(ext==='.wav')return buffer.toString('ascii',0,4)==='RIFF'&&buffer.toString('ascii',8,12)==='WAVE';
  if(ext==='.ogg')return buffer.toString('ascii',0,4)==='OggS';
  if(ext==='.m4a')return buffer.toString('ascii',4,8)==='ftyp';
  return false;
}
export async function handleMusicAudio(req,res,url){
  const slug=url.searchParams.get('slug')||'';
  const song=/^[a-z0-9-]{1,120}$/.test(slug)?songBySlug(slug):null;
  if(!song)return json(res,404,{error:'Canción no encontrada.'});
  if(req.method==='GET'){
    for(const ext of new Set(Object.values(types))){
      try{await stat(path.join(folder,slug+ext));return json(res,200,{audio:'/assets/music-audio/'+slug+ext});}catch{}
    }
    return json(res,200,{audio:null});
  }
  if(req.method!=='POST')return json(res,405,{error:'Método no permitido.'});
  const origin=req.headers.origin;
  const expected='http://'+req.headers.host;
  const local=/^(127\.0\.0\.1|::1|::ffff:127\.0\.0\.1)$/.test(req.socket.remoteAddress||'');
  if(!local||req.headers['x-moksha-editor']!=='1'||(origin&&origin!==expected))return json(res,403,{error:'La subida solo está disponible en la edición local.'});
  const type=(req.headers['content-type']||'').split(';')[0].toLowerCase();
  const ext=types[type];
  if(!ext)return json(res,415,{error:'Usa un archivo MP3, WAV, OGG o M4A.'});
  if(Number(req.headers['content-length']||0)>maxBytes)return json(res,413,{error:'El audio supera el límite de 30 MB.'});
  const chunks=[];let bytes=0;
  for await(const chunk of req){bytes+=chunk.length;if(bytes>maxBytes)return json(res,413,{error:'El audio supera el límite de 30 MB.'});chunks.push(chunk);}
  const data=Buffer.concat(chunks);
  if(data.length<16||!validAudio(data,ext))return json(res,422,{error:'El archivo no parece ser un audio válido.'});
  await mkdir(folder,{recursive:true});
  await writeFile(path.join(folder,slug+ext),data);
  return json(res,200,{audio:'/assets/music-audio/'+slug+ext});
}
