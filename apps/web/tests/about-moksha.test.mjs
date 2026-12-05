import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,access} from 'node:fs/promises';
import {render,shell} from '../dist/render.js';

test('Sobre Moksha conserva narrativa, semántica e identidad SEO en render y exportación',async()=>{
 const page=render('/moksha');const html=shell('/moksha',page);
 assert.equal(page.title,'Sobre Moksha | Bienestar Integral y Desarrollo Humano');
 assert.equal((page.html.match(/<section\b/g)||[]).length,12);
 assert.equal((page.html.match(/<h1\b/g)||[]).length,1);
 assert.match(page.html,/<h2[^>]*>Moksha no somos nosotros\./);
 for(const text of ['Mente','Cuerpo','Espíritu','Simbología','Emoción','Repetición','Reconocer','Experimentar','Comprender','Integrar','27 de octubre de 2021','Diciembre de 2022','José David Guarín Rueda'])assert.ok(page.html.includes(text),text);
 assert.match(html,/<html lang="es-CO">/);
 assert.match(html,/<meta name="robots" content="index,follow">/);
 assert.match(html,/<link rel="canonical" href="https:\/\/mokshauniversal.com\/moksha"/);
 assert.match(html,/"@type":"AboutPage"/);
 assert.match(html,/"@type":"Organization"/);
 assert.match(html,/twitter:card/);
 assert.match(html,/og:image/);
 for(const [,src] of page.html.matchAll(/src="(\/[^"?]+)"/g))await access(new URL('../dist'+src,import.meta.url));
 const exported=await readFile(new URL('../dist/moksha/index.html',import.meta.url),'utf8');
 assert.ok(exported.includes(page.html));
 assert.match(await readFile(new URL('../dist/sitemap.xml',import.meta.url),'utf8'),/<loc>https:\/\/mokshauniversal.com\/moksha<\/loc>/);
});

test('Sobre Moksha responde indexable con recursos y enlaces existentes',async()=>{
 const response=await fetch('http://127.0.0.1:4174/moksha');assert.equal(response.status,200);
 assert.match(response.headers.get('x-robots-tag'),/index,\s*follow/);
 const html=await response.text();
 for(const route of new Set([...html.matchAll(/(?:href|src)="(\/[^"?#]*)/g)].map(m=>m[1]))){
  const r=await fetch('http://127.0.0.1:4174'+route);assert.equal(r.status,200,route);
 }
 assert.ok((await (await fetch('http://127.0.0.1:4174/sitemap.xml')).text()).includes('https://mokshauniversal.com/moksha'));
});
