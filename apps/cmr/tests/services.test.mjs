import test from 'node:test';
import {openDatabase} from '../db.mjs';
import {servicesScenario} from './services-scenario.mjs';
test('servicios conservan precios históricos, cuotas por técnica, planes asignados y promociones 2×1',t=>{const db=openDatabase(':memory:');t.after(()=>db.close());servicesScenario(db);});

import assert from 'node:assert/strict';
import {saveClient,saveEvent,saveTicket,enroll,getState} from '../db.mjs';
import {migrateTicketAttendance,putDocument} from '../services.mjs';
import {saveService,services,syncServiceDependents} from '../services.mjs';
import {saveSeries,saveExperience} from '../programming.mjs';

test('renombrar un servicio sincroniza próximas sesiones y programación; conserva excepciones e historia',t=>{
  const db=openDatabase(':memory:');t.after(()=>db.close());
  const actor={id:1,name:'Prueba',audit_key:'test'},service=services(db)[0];
  const config={kind:'session',title:service.name,category:'Meditación',modality:'Presencial',start_time:'2030-05-23T08:30',end_time:'2030-05-23T10:30',price:service.price,reservation:0,capacity:12,status:'Confirmado',facilitators_json:[1],activities_json:[service.technique],service_id:service.id,use_service_price:true,use_service_name:true};
  const id=saveSeries(db,config,null,new Date('2030-05-22T12:00Z'),actor);
  const dates=db.prepare('SELECT * FROM events WHERE series_id=? ORDER BY start_time').all(id);
  const client=saveClient(db,{name:'Inscrita'}),en=enroll(db,{event_id:dates[0].id,client_id:client});
  saveExperience(db,{...config,title:'Título propio',use_service_name:false,use_service_price:false,price:12345,start_time:dates[1].start_time,end_time:dates[1].end_time},dates[1].id,true);
  const past=saveExperience(db,{...config,start_time:'2020-01-01T08:30',end_time:'2020-01-01T10:30'});
  saveService(db,{name:'Meditación Matutina · mañana',price:50000,people:2},service.id,actor);
  syncServiceDependents(db,services(db).find(s=>s.id===service.id));
  const row=db.prepare('SELECT * FROM events WHERE id=?').get(dates[0].id);
  assert.equal(row.title,'Meditación Matutina · mañana');assert.equal(row.price,50000);
  const series=db.prepare('SELECT * FROM session_series WHERE id=?').get(id);assert.equal(series.title,row.title);assert.equal(JSON.parse(series.config_json).title,row.title);
  assert.equal(db.prepare('SELECT title FROM events WHERE id=?').get(dates[1].id).title,'Título propio');
  assert.equal(db.prepare('SELECT price FROM events WHERE id=?').get(dates[1].id).price,12345);
  assert.equal(db.prepare('SELECT title FROM events WHERE id=?').get(past).title,service.name);
  assert.equal(db.prepare('SELECT price FROM enrollments WHERE id=?').get(en).price,service.price);
});
test('actualización devuelve consumos antiguos sin asistencia una sola vez',t=>{const db=openDatabase(':memory:');t.after(()=>db.close());const c=saveClient(db,{name:'Migración'}),e=saveEvent(db,{title:'Clase',category:'Meditación',start_time:'2030-01-01T10:00',end_time:'2030-01-01T11:00',price:30000,reservation:0,capacity:10,status:'Confirmado'}),ticket=saveTicket(db,{client_id:c,activity_type:'Meditación',total_classes:1,start_date:'2030-01-01',expiry_date:'2030-02-01'});enroll(db,{client_id:c,event_id:e,ticket_id:ticket});db.prepare("UPDATE tickets SET remaining_classes=0,status='exhausted' WHERE id=?").run(ticket);putDocument(db,'ticketAttendanceV2',false);migrateTicketAttendance(db);migrateTicketAttendance(db);assert.equal(getState(db).tickets[0].remaining_classes,1);assert.equal(getState(db).tickets[0].status,'active');});
