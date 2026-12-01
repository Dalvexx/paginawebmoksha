import test from 'node:test';
import assert from 'node:assert/strict';
import {corporateProposalMessage} from '../dist/corporate.js';
import {render,shell} from '../dist/render.js';

test('La propuesta empresarial conserva las selecciones y prepara una consulta, no una reserva confirmada',()=>{
  const data=new FormData();
  for(const [name,value] of Object.entries({company:'Equipo & Personas',contact:'María Pérez',city:'Bogotá',participants:'22',budget:'$700.000 a $1.500.000',goal:'Escucha y conexión\nUn encuentro de cierre de año',format:'Experiencia de medio día'}))data.set(name,value);
  data.append('interests','Sonoterapia');data.append('interests','Yoga y movimiento consciente');
  const message=corporateProposalMessage(data);
  for(const value of ['Equipo & Personas','María Pérez','Bogotá','22','$700.000 a $1.500.000','Escucha y conexión\nUn encuentro de cierre de año','Experiencia de medio día','Sonoterapia, Yoga y movimiento consciente'])assert.ok(message.includes(value));
  assert.match(message,/Fecha aproximada: Por definir/);
  assert.match(message,/solicitar una propuesta/);
  assert.match(message,/Autorizo el tratamiento de mis datos/);
});

test('La página existente de empresas integra contacto, prácticas, FAQ y metadatos propios',()=>{
  const path='/experiencias/procesos-para-empresas';
  const page=render(path),html=shell(path,page);
  assert.equal(page.status,200);
  assert.equal((page.html.match(/<h1\b/g)||[]).length,1);
  assert.equal((page.html.match(/name="corporate-faq"/g)||[]).length,8);
  assert.match(html,/name="robots" content="index,follow"/);
  assert.match(html,/href="\/corporate.css"/);
  assert.match(html,/src="\/corporate.js"/);
  assert.match(page.html,/\$350\.000/);
  assert.match(page.html,/privacidad#solicitudes-empresariales/);
  assert.equal((page.html.match(/data-cp-select=/g)||[]).length,5);
});
