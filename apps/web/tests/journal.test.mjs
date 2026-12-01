import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {journalArticles,journalTopics} from '../dist/journal-data.js';
import {render,shell} from '../dist/render.js';

test('Journal mantiene los ocho artículos de muestra como borradores y usa una URL por pieza',()=>{
  assert.equal(journalArticles.length,8);
  assert.equal(new Set(journalArticles.map(article=>article.slug)).size,8);
  assert.equal(journalTopics.length,5);
  for(const article of journalArticles){
    assert.equal(article.demo,true,article.slug);
    const html=shell('/blog/'+article.slug,render('/blog/'+article.slug));
    assert.match(html,/<meta name="robots" content="noindex,nofollow">/);
    assert.match(html,/Borrador para revisión/);
    assert.match(html,/Fecha de publicación pendiente/);
    assert.ok(html.includes(`href="/blog/temas/${article.topic}"`));
    assert.ok(html.includes(`href="${article.nextStep.href}"`));
  }
});

test('Portada, temas y Ciencia enlazan los artículos sin cambiar su URL',()=>{
  const home=render('/blog').html;
  assert.match(home,/MOKSHA \/ JOURNAL/);
  assert.match(home,/\/assets\/moksha-imagotipov2\.lossless\.webp/);
  assert.match(home,/Empieza aquí/);
  assert.match(home,/Para profundizar/i);
  assert.match(home,/Suscripción próximamente/);
  assert.doesNotMatch(home,/<form[^>]*newsletter/i);
  for(const topic of journalTopics)assert.ok(home.includes(`/blog/temas/${topic.slug}`));
  const science=render('/blog/ciencia').html;
  const article=journalArticles.find(item=>item.science);
  assert.ok(science.includes(`/blog/${article.slug}`));
  assert.ok(render(`/blog/temas/${article.topic}`).html.includes(`/blog/${article.slug}`));
  assert.match(science,/class="j-science-badge"/);
  assert.match(render(`/blog/${article.slug}`).html,/class="j-science-badge"/);
  assert.doesNotMatch(render('/blog/meditar-sin-dejar-la-mente-en-blanco').html,/class="j-science-badge"/);
});

test('Sitemap excluye artículos y archivos de muestra',async()=>{
  const sitemap=await readFile(new URL('../dist/sitemap.xml',import.meta.url),'utf8');
  assert.doesNotMatch(sitemap,/\/blog/);
  assert.match(sitemap,/\/experiencias\/breathwork/);
});
