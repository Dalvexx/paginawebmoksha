import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {musicProfileResolver} from '../music-profile-sync.mjs';
import {listContent,getContent} from '../platform.mjs';

test('perfiles actuales alimentan catálogo y fichas sin publicar una revisión pendiente',t=>{
  const db=new DatabaseSync(':memory:');t.after(()=>db.close());
  db.exec(`CREATE TABLE music_profiles(id TEXT,slug TEXT,name TEXT,spotify TEXT,youtube TEXT);
    CREATE TABLE content_items(id INTEGER,kind TEXT,slug TEXT,payload TEXT,draft_payload TEXT,status TEXT,updated_at TEXT,published_at TEXT);`);
  db.prepare('INSERT INTO music_profiles VALUES(?,?,?,?,?)').run('p1','voz-actual','Voz actual','https://open.spotify.com/artist/voz','https://www.youtube.com/@voz');
  db.prepare('INSERT INTO music_profiles VALUES(?,?,?,?,?)').run('p2','compositora','Compositora','','');
  const original={slug:'canto',title:'Título publicado',artist:'Nombre anterior',artistSlug:'voz-anterior',credits:[{profileId:'p1',slug:'voz-anterior',name:'Nombre anterior',role:'performer'},{profileId:'p2',slug:'compositora',name:'Compositora',role:'composer'}]};
  const pending={...original,title:'Revisión privada',artist:'Autor por identificar',artistSlug:'autor-por-identificar'};
  db.prepare('INSERT INTO content_items VALUES(?,?,?,?,?,?,?,?)').run(1,'music','canto',JSON.stringify(original),JSON.stringify(pending),'published','2026-11-18','2026-11-01');
  for(const p of [listContent(db,'music')[0].payload,getContent(db,'music','canto').payload]){
    assert.equal(p.title,'Título publicado');assert.equal(p.artist,'Voz actual');assert.equal(p.artistSlug,'voz-actual');
    assert.equal(p.credits[0].spotify,'https://open.spotify.com/artist/voz');assert.equal(p.credits[1].role,'composer');
  }
  const draft=getContent(db,'music','canto',false).payload;
  assert.equal(draft.title,'Revisión privada');assert.equal(draft.artist,'Autor por identificar');assert.equal(draft.credits[0].name,'Voz actual');
  assert.deepEqual(JSON.parse(db.prepare('SELECT payload FROM content_items').get().payload),original);
  assert.deepEqual(JSON.parse(db.prepare('SELECT draft_payload FROM content_items').get().draft_payload),pending);
  const manual={artist:'Crédito definido manualmente',artistSlug:'credito-manual',credits:[]};
  assert.deepEqual(musicProfileResolver(db)(manual),manual);
});

test('la lectura anterior a la migración de perfiles sigue disponible',t=>{
  const db=new DatabaseSync(':memory:');t.after(()=>db.close());
  const original={artist:'Una voz',artistSlug:'una-voz'};
  assert.deepEqual(musicProfileResolver(db)(original),original);
});
