import './fixtures.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {render,shell} from '../dist/render.js';
import {meditationFaq} from '../dist/meditation-view.js';

const path='/experiencias/meditacion-presencial';

test('la página de meditación prioriza la reserva y conserva contenido educativo',()=>{
  const page=render(path);
  assert.equal(page.status,200);
  assert.equal((page.html.match(/<h1\b/g)||[]).length,1);
  assert.match(page.html,/<h1[^>]*>MEDITACIÓN\.<\/h1>/);
  const sections=['id="reservar-meditacion"','id="beneficios-meditacion"','id="que-es-la-meditacion"','id="metodologia-meditacion"','id="comunidad-meditacion"','id="formas-de-meditar"','id="preguntas-meditacion"'];
  assert.deepEqual(sections.map(section=>page.html.indexOf(section)),[...sections.map(section=>page.html.indexOf(section))].sort((a,b)=>a-b));
  assert.ok(sections.every(section=>page.html.includes(section)));
  assert.ok((page.html.match(/href="#reservar-meditacion"/g)||[]).length>=10);
  assert.equal((page.html.match(/data-mb-class=/g)||[]).length,6);
  assert.match(page.html,/data-mb-reserve/);
  assert.match(page.html,/La disponibilidad y el lugar exacto se confirman por WhatsApp/);
  assert.match(page.html,/data-mb-step="choose"/);
  assert.match(page.html,/data-mb-back/);
  assert.match(page.html,/data-mb-total/);
  for(const price of ['$30.000','$35.000','$40.000','$45.000'])assert.ok(page.html.includes(price),price);
  assert.doesNotMatch(page.html,/data-mb-payment=|assets\/payments\//);
  assert.match(page.html,/data-mb-personalized/);
  assert.match(page.html,/data-mb-filter="meditacion"/);
  assert.match(page.html,/meditation-booking-virtual/);
  assert.match(page.html,/Ver sesiones en vivo/);
  assert.match(page.html,/Medita con Moksha en YouTube/);
  assert.ok(page.html.indexOf('id="panel-reserva-meditacion"')<page.html.indexOf('class="meditation-booking-virtual'));
  assert.match(page.html,/Aquí la práctica<br>se vuelve comunidad/);
  assert.match(page.html,/Nos acompañamos/);
  assert.doesNotMatch(page.html,/Cynthia Moreno|cynthia-moreno\.mp4/);
  assert.match(page.html,/href="\/experiencias\/meditacion-virtual"/);
  assert.match(page.html,/href="\/medita-con-moksha"/);
  assert.match(page.html,/youtube\.com\/\@MeditaconMoksha/);
  assert.doesNotMatch(page.html,/psilocibina|rapé|ceremonias|60–120 minutos/i);
  assert.equal((page.html.match(/class="bw-faq-item/g)||[]).length,meditationFaq.length);
});

test('metadatos de meditación son indexables y específicos de Villavicencio',()=>{
  const html=shell(path,render(path));
  assert.match(html,/<meta name="robots" content="index,follow">/);
  assert.match(html,/Clases de meditación en Villavicencio/);
  assert.match(html,/rel="canonical" href="https:\/\/mokshauniversal\.com\/experiencias\/meditacion-presencial"/);
  assert.match(html,/href="\/meditation.css"/);
  assert.match(html,/src="\/meditation-booking.js"/);
});

test('robots.txt no bloquea la página posicionable',async()=>{
  const robots=await readFile(new URL('../dist/robots.txt',import.meta.url),'utf8');
  assert.match(robots,/Allow: \/(?:\n|$)/);
  assert.doesNotMatch(robots,/Disallow: \/(?:\n|$)/);
});

test('la página virtual presenta horarios, opciones y reservas diferenciadas',()=>{
  const virtualPath='/experiencias/meditacion-virtual';
  const page=render(virtualPath);
  const html=shell(virtualPath,page);
  assert.equal(page.status,200);
  assert.equal((page.html.match(/<h1\b/g)||[]).length,1);
  assert.match(page.html,/miércoles/i);
  assert.match(page.html,/8:00–9:00 p\. m\./);
  assert.match(page.html,/\$37\.000/);
  assert.match(page.html,/\$108\.000/);
  assert.match(page.html,/whatsapp|wa\.me/);
  for(const section of ['Más que meditación','Todo lo que necesitas saber','¿Qué sucede en los','Este espacio es para ti','Contenido gratuito en','Regálate este espacio'])assert.ok(page.html.includes(section),section);
  assert.match(page.html,/Ver canal de YouTube/);
  assert.match(html,/href="\/virtual-meditation\.css"/);
  assert.match(html,/<meta name="robots" content="index,follow">/);
  assert.doesNotMatch(page.html,/Próximamente|En desarrollo|aún no están habilitadas/i);
});
