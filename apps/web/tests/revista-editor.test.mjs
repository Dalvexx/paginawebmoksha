import test from 'node:test';
import assert from 'node:assert/strict';
import {parseMarkdown} from '../dist/revista-markdown.js';
import {catalog,matches,tags} from '../dist/revista-meta.js';
import {journalArticlePage} from '../dist/journal-view.js';
import {journalArticles} from '../dist/journal-data.js';
test('Markdown separa título y cuerpo, conserva formato y descarta enlaces inseguros',()=>{
 const {title,document}=parseMarkdown('# Notas\n\n## Inicio\n\n**Pausa**\n\n> Respira\n\n- [Uno](javascript:bad)\n- Dos');
 assert.equal(title,'Notas');
 assert.deepEqual(document.content.map(n=>n.type),['heading','paragraph','blockquote','bulletList']);
 assert.equal(document.content[1].content[0].marks[0].type,'bold');
 assert.ok(!JSON.stringify(document).includes('javascript:'));
 assert.throws(()=>parseMarkdown(''));
});
test('crédito, filtro combinado y recuento sin duplicados',()=>{
 const p={...journalArticles[0],tags:['meditacion','Meditación','medita con moksha'],science:false,author:{id:'tomas-guarin-calvo'}};
 assert.equal(tags(p).length,2);
 assert.equal(catalog([p,p]).find(x=>x.name==='Meditación').count,2);
 const filter=new URLSearchParams('etiqueta=medita-con-moksha&autor=tomas-guarin-calvo');
 assert.ok(matches(p,filter));
 assert.ok(!matches({...p,tags:[]},filter));
 assert.match(journalArticlePage(p),/Por <strong>Moksha<\/strong>.*Tomás Guarín C/);
});
