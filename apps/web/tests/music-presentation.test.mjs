import test from 'node:test';
import assert from 'node:assert/strict';
import {setupMusicExtras} from '../dist/music-extras.js';
import {setMusicPublished,artists,songs} from '../dist/music-data.js';
import {musicHomePage} from '../dist/music-home-view.js';
import {musicSongPage} from '../dist/music-song-view.js';
import {enrichMusicSong} from '../dist/music-extras-view.js';
import {creditFor} from '../dist/music-versions.js';

test('Spotify no reemplaza los perfiles internos ni los créditos elegidos al cargar la ficha',async t=>{
  const context={slug:'ejemplo',artist:'Autor por identificar',credits:[{slug:'voz-elegida',name:'Voz elegida',role:'performer'}]};
  const author={dataset:{explicitCredit:'false',creditContext:JSON.stringify(context)}};
  const nodes=new Map(['title','performers','release','source','link','cover'].map(name=>['[data-version-'+name+']',{replaceChildren(){}}]));
  const source={};const version={querySelector:selector=>nodes.get(selector)};
  const page={dataset:{songSlug:'ejemplo',songTitle:'Ejemplo'},querySelector:selector=>({'[data-version]':version,'[data-song-credit]':author,'[data-song-credit-source]':source})[selector]||null};
  const location=globalThis.location;t.after(()=>{if(location===undefined)delete globalThis.location;else globalThis.location=location;});
  globalThis.location={pathname:'/musica-medicina/acordes/ejemplo'};
  t.mock.method(globalThis,'fetch',async()=>({ok:true,json:async()=>({title:'Versión enlazada',performers:'Otro canal',url:'https://open.spotify.com/track/ejemplo',source:'Spotify'})}));
  setupMusicExtras(page,null,null);await new Promise(resolve=>setImmediate(resolve));
  assert.equal(author.href,'/musica-medicina/artistas/voz-elegida');assert.equal(author.textContent,'Voz elegida ↗');assert.equal(author.target,'_self');
  author.dataset.explicitCredit='true';author.textContent='Crédito manual';author.href='/musica-medicina/artistas/manual';
  setupMusicExtras(page,null,null);await new Promise(resolve=>setImmediate(resolve));
  assert.equal(author.textContent,'Crédito manual');assert.equal(author.href,'/musica-medicina/artistas/manual');
});

test('el catálogo conserva enlaces de perfiles y serializa los créditos de la ficha',()=>{
  const original=structuredClone(songs);
  try{
    setMusicPublished([{slug:'uno',title:'Uno',artist:'Autor por identificar',credits:[{name:'Voz',slug:'voz',role:'performer',spotify:'https://open.spotify.com/artist/voz'}]},{slug:'dos',title:'Dos',artist:'Voz',artistSlug:'voz',credits:[{name:'Voz',slug:'voz',role:'performer'}]}]);
    assert.equal(artists.find(a=>a.slug==='voz').spotify,'https://open.spotify.com/artist/voz');
    assert.equal(creditFor(songs[0]).href,'/musica-medicina/artistas/voz');
    const html=enrichMusicSong(musicSongPage(songs[0]),songs[0]);
    assert.match(html,/data-credit-context="[^"]*voz/);
    const home=musicHomePage();
    assert(home.indexOf('music-home-lead')<home.indexOf('music-playlist-card'));
    assert(home.indexOf('music-read-also')<home.indexOf('music-playlist-feature'));
    assert.equal((home.match(/https:\/\/open\.spotify\.com\/playlist\/4gefbaJ0XzXtoLNPjpIphp/g)||[]).length,2);
    assert.doesNotMatch(home,/<iframe/);assert.match(home,/class="moksha-pill"[^>]*data-music-more/);
  }finally{setMusicPublished(original);}
});

test('la ficha distingue una canción subida por su autor de un crédito normal',()=>{
  const song={slug:'luz',artist:'Artista',artistSlug:'artista',title:'Luz',chart:'Canto',chords:[]};
  const render=()=>enrichMusicSong(musicSongPage(song),song);
  assert.doesNotMatch(render(),/Autor verificado/);
  song.verifiedAuthor={name:'Sol & Luna'};
  assert.match(render(),/aria-label="Autor verificado"/);
  assert.match(render(),/Subida por su autor · Sol &amp; Luna/);
});
