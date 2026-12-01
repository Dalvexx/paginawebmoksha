import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm,stat} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {songs} from '../dist/music-data.js';
import {chordVoicings,frettedMidi,diagramSvg} from '../dist/music-guitar.js';
import {musicSongPage} from '../dist/music-song-view.js';
import {enrichMusicSong} from '../dist/music-extras-view.js';
import {knownVersions,creditFor} from '../dist/music-versions.js';

test('Fmaj7 se conserva como acorde mayor séptima y sus posiciones contienen F, A, C y E',()=>{
  const song=songs.find(item=>item.slug==='colibri-dorado');
  assert(song.chords.includes('Fmaj7'));
  assert(!song.chords.includes('Fm'));
  assert.match(musicSongPage(song),/data-original="Fmaj7"/);
  assert.deepEqual(chordVoicings('Fmaj7')[0].frets,[-1,-1,3,2,1,0]);
  assert.doesNotMatch(diagramSvg(chordVoicings('Fmaj7')[0],'Fmaj7'),/music-barre/);
  for(const voicing of chordVoicings('Fmaj7')){
    const notes=frettedMidi(voicing).filter(Number.isFinite).map(midi=>midi%12);
    assert.equal(notes[0],5);
    assert.deepEqual([...new Set(notes)].sort((a,b)=>a-b),[0,4,5,9]);
  }
});

test('el acceso amarillo a escucha enlaza la sección de la canción',()=>{
  const song=songs.find(item=>item.slug==='colibri-dorado');
  const html=enrichMusicSong(musicSongPage(song),song);
  assert.match(html,/<a class="music-listen-cta" href="#escuchar-cancion">Escuchar y ver tutoriales/);
  assert.match(html,/<section class="music-listen" id="escuchar-cancion">/);
});

test('los enlaces aportados se asignan a sus 54 canciones y muestran portadas locales',async()=>{
  const entries=JSON.parse(await readFile(new URL('../scripts/music-version-links.json',import.meta.url),'utf8'));
  assert.equal(entries.length,54);
  for(const entry of entries){
    const song=songs.find(item=>item.slug===entry.slug);
    const version=knownVersions[entry.slug];
    assert(song,entry.slug);
    assert(version,entry.slug);
    const expected=entry.spotify?`https://open.spotify.com/track/${entry.spotify}`:entry.spotifyAlbum?`https://open.spotify.com/album/${entry.spotifyAlbum}`:`https://www.youtube.com/watch?v=${entry.youtube}`;
    assert.equal(version.url,expected);
    assert.match(version.cover,/^\/assets\/music\/covers\/[a-f0-9]+\.webp$/);
    assert((await stat(path.join(process.cwd(),'dist',version.cover.slice(1)))).size>0);
    if(entry.youtube&&(entry.spotify||entry.spotifyAlbum)){
      assert.equal(version.youtube,`https://www.youtube.com/watch?v=${entry.youtube}`);
      assert.match(enrichMusicSong(musicSongPage(song),song),/Ver versión adicional en YouTube/);
    }
  }
  assert.equal(knownVersions.recuerda.resourceType,'album');
});

test('ninguna ficha muestra rasgueos no documentados y Fuerza y voluntad conserva solo el cifrado',()=>{
  assert(songs.every(song=>!song.strum));
  assert(songs.every(song=>!musicSongPage(song).includes('class="music-strum"')));
  const matches=songs.filter(song=>song.slug.startsWith('fuerza-y-voluntad'));
  assert.equal(matches.length,1);
  assert.equal(matches[0].slug,'fuerza-y-voluntad');
  assert.equal(matches[0].hasChords,true);
  assert.deepEqual(matches[0].chords,['Em','G','D','Am']);
  assert.equal(knownVersions[matches[0].slug].url,'https://open.spotify.com/track/48ExOXzBn20NBugw9bYU6e');
});

test('la ficha usa la interpretación enlazada solo si no hay artista definido',()=>{
  const unknown=songs.find(song=>song.slug==='colibri-dorado');
  const credit=creditFor(unknown,knownVersions['colibri-dorado']);
  assert.match(credit.name,/Puentes, Danit/);
  assert.equal(credit.source,'Versión en Spotify');
  assert.equal(creditFor({...unknown,artist:'Oscar Valdez',artistSlug:'oscar-valdez'},knownVersions['colibri-dorado']).name,'Oscar Valdez');
});

test('la puntuación acepta una sola vez cada IP y no guarda la dirección en claro',async()=>{
  const previous=process.cwd(),temp=await mkdtemp(path.join(tmpdir(),'moksha-rating-'));
  process.chdir(temp);
  try{
    const {handleMusicRating}=await import(pathToFileURL(path.join(previous,'music-extras-api.mjs')).href+'?test='+Date.now());
    const url=new URL('http://localhost/api/local/music-rating?slug=apus');
    const call=async(method,ip,score)=>{const req={method,socket:{remoteAddress:ip},async *[Symbol.asyncIterator](){if(method==='POST')yield Buffer.from(JSON.stringify({score}));}};let status,payload;const res={writeHead(code){status=code;},end(body){payload=JSON.parse(body);}};await handleMusicRating(req,res,url);return {status,payload};};
    assert.equal((await call('POST','198.51.100.1',8)).status,200);
    assert.equal((await call('POST','198.51.100.1',10)).status,409);
    assert.equal((await call('POST','198.51.100.2',10)).status,200);
    assert.deepEqual((await call('GET','198.51.100.1')).payload,{average:9,count:2,voted:true});
    const persisted=await readFile(path.join(temp,'work/music-community.json'),'utf8');
    assert(!persisted.includes('198.51.100.1'));
  }finally{process.chdir(previous);await rm(temp,{recursive:true,force:true});}
});

test('la versión de Spotify guarda portada e intérpretes sin asignarles la autoría',async()=>{
  const previous=process.cwd(),originalFetch=global.fetch,temp=await mkdtemp(path.join(tmpdir(),'moksha-version-'));
  process.chdir(temp);
  try{
    global.fetch=async url=>({ok:true,json:async()=>({title:'Colibri Dorado',thumbnail_url:'https://image-cdn-fa.spotifycdn.com/image/cover'}),text:async()=>'<meta property="og:description" content="Puentes, Danit · Amerikua · Song · 2021"/>'});
    const {handleMusicVersion}=await import(pathToFileURL(path.join(previous,'music-extras-api.mjs')).href+'?version-test='+Date.now());
    const url=new URL('http://localhost/api/local/music-version?slug=apus');
    const req={method:'POST',async *[Symbol.asyncIterator](){yield Buffer.from(JSON.stringify({url:'https://open.spotify.com/track/0UqgUzVSanj8LAiin2lD1r'}));}};
    let status,payload;const res={writeHead(code){status=code;},end(body){payload=JSON.parse(body);}};
    await handleMusicVersion(req,res,url);
    assert.equal(status,200);
    assert.equal(payload.title,'Colibri Dorado');
    assert.equal(payload.performers,'Puentes, Danit');
    assert.match(payload.cover,/spotifycdn\.com/);
    assert.equal(songs.find(song=>song.slug==='apus').artist,'Autor por identificar');
    const albumReq={...req,async *[Symbol.asyncIterator](){yield Buffer.from(JSON.stringify({url:'https://open.spotify.com/intl-es/album/2AEjyuJhJ9cxkGbMv1rPte'}));}};
    await handleMusicVersion(albumReq,res,url);
    assert.equal(status,200);
    assert.equal(payload.url,'https://open.spotify.com/album/2AEjyuJhJ9cxkGbMv1rPte');
    assert.equal(payload.resourceType,'album');
  }finally{global.fetch=originalFetch;process.chdir(previous);await rm(temp,{recursive:true,force:true});}
});

test('la versión de YouTube usa el canal enlazado como crédito provisional',async()=>{
  const previous=process.cwd(),originalFetch=global.fetch,temp=await mkdtemp(path.join(tmpdir(),'moksha-youtube-'));
  process.chdir(temp);
  try{
    global.fetch=async()=>({ok:true,json:async()=>({title:'Canto de ejemplo',author_name:'Canal de la canción',thumbnail_url:'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg'})});
    const {handleMusicVersion}=await import(pathToFileURL(path.join(previous,'music-extras-api.mjs')).href+'?youtube-test='+Date.now());
    const url=new URL('http://localhost/api/local/music-version?slug=apus');
    const req={method:'POST',async *[Symbol.asyncIterator](){yield Buffer.from(JSON.stringify({url:'https://youtu.be/dQw4w9WgXcQ'}));}};
    let status,payload;const res={writeHead(code){status=code;},end(body){payload=JSON.parse(body);}};
    await handleMusicVersion(req,res,url);
    assert.equal(status,200);
    assert.equal(payload.source,'YouTube');
    assert.equal(payload.performers,'Canal de la canción');
    assert.equal(creditFor(songs.find(song=>song.slug==='apus'),payload).name,'Canal de la canción');
  }finally{global.fetch=originalFetch;process.chdir(previous);await rm(temp,{recursive:true,force:true});}
});
