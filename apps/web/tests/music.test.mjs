import test from 'node:test';
import assert from 'node:assert/strict';
import {songs,artists} from '../dist/music-data.js';
import {pageFor,allRoutes} from '../dist/pages.js';
import {shell} from '../dist/render.js';

test('el archivo aportado genera canciones y perfiles enlazados',()=>{
  assert.equal(songs.length,61);
  assert.ok(songs.some(song=>song.title==='Apus'&&song.capo===3&&song.hasChords));
  assert.ok(songs.some(song=>song.artist==='Oscar Valdez'));
  for(const song of songs){
    assert.ok(allRoutes.includes('/musica-medicina/acordes/'+song.slug));
    assert.ok(artists.some(artist=>artist.slug===song.artistSlug));
    const page=pageFor('/musica-medicina/acordes/'+song.slug);
    assert.equal(page.status,200);
    assert.match(page.html,/data-chord-sheet/);
    assert.match(page.html,/data-transpose/);
    assert.match(page.html,/data-audio-upload/);
    assert.match(shell('/musica-medicina/acordes/'+song.slug,page),/noindex,nofollow/);
  }
  assert.equal(pageFor('/musica-medicina/acordes/corazon-que-vuelve').status,404);
  assert.equal(pageFor('/musica-medicina/acordes/fuerza-y-voluntad-2').status,404);
});

test('la portada editorial muestra 20 fichas y conserva la URL anterior',async()=>{
  const home=pageFor('/acordes-musica-medicina');
  assert.equal((home.html.match(/class="music-row"/g)||[]).length,20);
  assert.equal((home.html.match(/class="music-trend"/g)||[]).length,15);
  assert.match(home.html,/Artistas populares/);
  assert.match(home.html,/Lee también/);
  assert.match(shell('/acordes-musica-medicina',home),/rel="canonical" href="https:\/\/mokshauniversal.com\/acordes-musica-medicina"/);
  const old=await fetch('http://127.0.0.1:4174/musica-medicina',{redirect:'manual'});
  assert.equal(old.status,301);
  assert.equal(old.headers.get('location'),'/acordes-musica-medicina');
  const duplicate=await fetch('http://127.0.0.1:4174/musica-medicina/acordes/fuerza-y-voluntad-2',{redirect:'manual'});
  assert.equal(duplicate.status,301);
  assert.equal(duplicate.headers.get('location'),'/musica-medicina/acordes/fuerza-y-voluntad');
});

test('el audio local valida formato y canción antes de guardar',async()=>{
  const root='http://127.0.0.1:4174/api/local/music-audio';
  const found=await fetch(root+'?slug=apus');
  assert.equal(found.status,200);
  assert.equal((await found.json()).audio,null);
  assert.equal((await fetch(root+'?slug=no-existe')).status,404);
  const invalid=await fetch(root+'?slug=apus',{method:'POST',headers:{'Content-Type':'audio/mpeg','X-Moksha-Editor':'1'},body:'esto no es audio'});
  assert.equal(invalid.status,410);
});
