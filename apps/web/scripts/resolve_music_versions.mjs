import {readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {songs} from '../dist/music-data.js';

const entries=JSON.parse(await readFile(new URL('./music-version-links.json',import.meta.url),'utf8'));
const known=new Set(songs.map(song=>song.slug));
const duplicates=new Set();
for(const entry of entries){
  if(!known.has(entry.slug))throw Error('Canción inexistente: '+entry.slug);
  if(duplicates.has(entry.slug))throw Error('Canción repetida: '+entry.slug);
  duplicates.add(entry.slug);
}

const decode=value=>value.replaceAll('&amp;','&').replaceAll('&quot;','"').replaceAll('&#39;',"'").replaceAll('&lt;','<').replaceAll('&gt;','>');
async function request(url){
  let error;
  for(let attempt=0;attempt<3;attempt++){
    try{
      const response=await fetch(url,{signal:AbortSignal.timeout(15000)});
      if(!response.ok)throw Error(response.status+' '+url);
      return response;
    }catch(cause){error=cause;await new Promise(resolve=>setTimeout(resolve,500*(attempt+1)));}
  }
  throw error;
}
async function spotifyVersion(entry){
  const type=entry.spotifyAlbum?'album':'track',id=entry.spotifyAlbum||entry.spotify;
  const url=`https://open.spotify.com/${type}/${id}`;
  const [embed,page]=await Promise.all([request('https://open.spotify.com/oembed?url='+encodeURIComponent(url)),request(url)]);
  const metadata=await embed.json(),html=await page.text();
  const metaTag=[...html.matchAll(/<meta\b[^>]*>/gi)].map(match=>match[0]).find(tag=>/property="og:description"/.test(tag));
  const description=decode(metaTag?.match(/content="([^"]*)"/)?.[1]||'');
  const parts=description.split(' · ').map(part=>part.trim()).filter(Boolean);
  return {source:'Spotify',url,title:metadata.title||songs.find(song=>song.slug===entry.slug).title,performers:parts[0]||'Intérprete por confirmar',release:[parts[1],parts.at(-1)].filter(Boolean).join(' · '),cover:metadata.thumbnail_url||null,...(type==='album'?{resourceType:'album'}:{})};
}
async function youtubeVersion(entry){
  const url='https://www.youtube.com/watch?v='+entry.youtube;
  const response=await request('https://www.youtube.com/oembed?url='+encodeURIComponent(url)+'&format=json');
  const metadata=await response.json();
  return {source:'YouTube',url,title:metadata.title||songs.find(song=>song.slug===entry.slug).title,performers:metadata.author_name||'Canal por confirmar',release:'Versión en YouTube',cover:metadata.thumbnail_url||null};
}
const resolved={},failures=[];
let next=0;
await Promise.all(Array.from({length:4},async()=>{
  while(next<entries.length){
    const entry=entries[next++];
    try{
      const version=entry.spotify||entry.spotifyAlbum?await spotifyVersion(entry):await youtubeVersion(entry);
      if(entry.youtube&&(entry.spotify||entry.spotifyAlbum))version.youtube='https://www.youtube.com/watch?v='+entry.youtube;
      resolved[entry.slug]=version;
      process.stdout.write(`${entry.slug} | ${version.title} | ${version.performers}\n`);
    }catch(error){failures.push({slug:entry.slug,error:String(error)});process.stderr.write(`${entry.slug} | ${error}\n`);}
  }
}));
const output=path.resolve('work/music-version-resolved.json');
await writeFile(output,JSON.stringify({resolved,failures},null,2)+'\n');
process.stdout.write(`${Object.keys(resolved).length}/${entries.length} versiones resueltas en ${output}\n`);
if(failures.length)process.exitCode=1;
