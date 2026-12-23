import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {journalArticles,journalTopics,journalPaths,setJournalPublished} from '../dist/journal-data.js';
import {render,shell} from '../dist/render.js';

test('Revista Moksha mantiene los ocho artículos de muestra como borradores y usa una URL por pieza',()=>{
  assert.equal(journalArticles.length,8);
  assert.equal(new Set(journalArticles.map(article=>article.slug)).size,8);
  assert.equal(journalTopics.length,5);
  for(const article of journalArticles){
    assert.equal(article.demo,true,article.slug);
    const html=shell('/revista/'+article.slug,render('/revista/'+article.slug));
    assert.match(html,/<meta name="robots" content="noindex,nofollow">/);
    assert.match(html,/Borrador para revisión/);
    assert.match(html,/Fecha de publicación pendiente/);
    assert.ok(html.includes(`href="/revista/temas/${article.topic}"`));
    assert.ok(html.includes(`href="${article.nextStep.href}"`));
  }
});

test('Portada, temas y Ciencia enlazan los artículos sin cambiar su URL',()=>{
  const home=render('/revista').html;
  assert.match(home,/REVISTA MOKSHA/);
  assert.match(home,/\/assets\/moksha-imagotipov2\.lossless\.webp/);
  assert.match(home,/Empieza aquí/);
  assert.match(home,/Para profundizar/i);
  assert.match(home,/Suscripción próximamente/);
  assert.doesNotMatch(home,/<form[^>]*newsletter/i);
  for(const topic of journalTopics)assert.ok(home.includes(`/revista/temas/${topic.slug}`));
  const science=render('/revista/ciencia').html;
  const article=journalArticles.find(item=>item.science);
  assert.ok(science.includes(`/revista/${article.slug}`));
  assert.ok(render(`/revista/temas/${article.topic}`).html.includes(`/revista/${article.slug}`));
  assert.match(science,/class="j-science-badge"/);
  assert.match(render(`/revista/${article.slug}`).html,/class="j-science-badge"/);
  assert.doesNotMatch(render('/revista/meditar-sin-dejar-la-mente-en-blanco').html,/class="j-science-badge"/);
});

test('Sitemap excluye artículos y archivos de muestra',async()=>{
  const sitemap=await readFile(new URL('../dist/sitemap.xml',import.meta.url),'utf8');
  assert.doesNotMatch(sitemap,/\/revista/);
  assert.match(sitemap,/\/experiencias\/breathwork/);
});

test('Las publicaciones del editor controlan portada, índice, metadatos y sitemap', t => {
  t.after(() => setJournalPublished([]));
  const payload = {
    title:'Una pausa', slug:'una-pausa', topic:'meditacion', science:true,
    author:{name:'Equipo editorial', kind:'collective'}, summary:'Una introducción.',
    seoTitle:'Una pausa para meditar', seoDescription:'Guía de atención.',
    document:{type:'doc',content:[
      {type:'heading',attrs:{level:2},content:[{type:'text',text:'Inicio'}]},
      {type:'heading',attrs:{level:3},content:[{type:'text',text:'Detalle'}]},
      {type:'heading',attrs:{level:2},content:[{type:'text',text:'Cierre'}]}
    ]}
  };
  const rows = [
    {slug:'otra',published_at:'2026-02-01',payload:{slug:'otra',title:'Otra lectura',topic:'meditacion'}},
    {slug:payload.slug,published_at:'2026-04-01',payload}
  ];
  setJournalPublished(rows);
  for (const path of journalPaths(rows)) {
    assert.ok(render(path).indexable, path);
    assert.doesNotMatch(render(path).html,/meditar-sin-dejar-la-mente-en-blanco/);
  }
  assert.equal(render('/revista/temas/bienestar-emocional').indexable,false);
  assert.match(render('/revista').html,/<h1><a href="\/revista\/una-pausa">Una pausa/);
  const path = '/revista/una-pausa';
  const html = shell(path,render(path));
  assert.equal(html.match(/<h1>/g).length,1);
  assert.match(html,/<title>Una pausa para meditar<\/title>/);
  assert.match(html,/name="description" content="Guía de atención."/);
  assert.match(html,/rel="canonical" href="https:\/\/mokshauniversal.com\/revista\/una-pausa"/);
  assert.match(html,/"@type":"BlogPosting"/);
  assert.match(html,/href="#seccion-3">Cierre/);
  assert.match(html,/href="\/revista\/otra"/);
  assert.doesNotMatch(html,/href="#seccion-2"/);
});

test('La portada destaca hasta tres lecturas, conserva un H1 y admite una sola publicación sin controles', t => {
  t.after(() => setJournalPublished([]));
  const home = render('/revista').html;
  assert.equal(home.match(/class="j-slide"/g).length,3);
  assert.equal(home.match(/inert aria-hidden="true"/g).length,2);
  assert.equal(home.match(/<h1>/g).length,1);
  const title = 'Respirar & escuchar <hoy>';
  setJournalPublished([{slug:'respirar',title,topic:'meditacion'}]);
  const single = render('/revista').html;
  assert.doesNotMatch(single,/class="j-switch"|href="#lecturas"|<hoy>/);
  assert.match(single,/Respirar &amp; escuchar <em>&lt;hoy&gt;<\/em>/);
  assert.match(render('/revista/respirar').html,/class="j-art"/);
});
