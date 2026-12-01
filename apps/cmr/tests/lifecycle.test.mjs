import test from 'node:test';
import assert from 'node:assert/strict';
import {openDatabase,saveClient,enroll,addPayment} from '../db.mjs';
import {saveSeries,saveExperience,generateSessions} from '../programming.mjs';
import {setSeriesActive,removeEvent,removedEvent} from '../lifecycle.mjs';
const actor={id:1,name:'Tomas Guarin Calvo',username:'tomas',audit_key:'test'},now=new Date('2026-10-10T15:00:00Z');
const config={kind:'session',title:'Sesión semanal',category:'Meditación',modality:'Presencial',start_time:'2026-10-01T09:00',end_time:'2026-10-01T10:00',price:45000,reservation:20000,capacity:10,status:'Confirmado',facilitators_json:[1]};
test('pausar conserva fechas pasadas y abonos futuros; reanudar no recupera fechas pasadas durante la pausa',()=>{
 const db=openDatabase(':memory:');try{
 const id=saveSeries(db,config,null,now,actor),before=db.prepare('SELECT * FROM events ORDER BY id').all();
 const future=before.find(e=>e.start_time>'2026-10-10');db.prepare('UPDATE events SET is_exception=1 WHERE id=?').run(future.id);
 const c=saveClient(db,{name:'Persona inscrita'}),en=enroll(db,{event_id:future.id,client_id:c});addPayment(db,{enrollment_id:en,amount:20000,date:'2026-10-10',method:'Nequi',responsible:actor.name},actor);
 const enrollment=db.prepare('SELECT * FROM enrollments WHERE id=?').get(en),payments=db.prepare('SELECT * FROM payments').all();
 setSeriesActive(db,id,{active:false,reason:'No abrimos los jueves'},actor,now);
 assert.equal(db.prepare('SELECT active FROM session_series WHERE id=?').get(id).active,0);
 assert.equal(db.prepare('SELECT status FROM events WHERE id=?').get(future.id).status,'Cancelado');
 for(const e of before.filter(e=>e.start_time<'2026-10-10'))assert.deepEqual(db.prepare('SELECT * FROM events WHERE id=?').get(e.id),e);
 assert.deepEqual(db.prepare('SELECT * FROM enrollments WHERE id=?').get(en),enrollment);assert.deepEqual(db.prepare('SELECT * FROM payments').all(),payments);
 generateSessions(db,new Date('2028-01-01'));assert.equal(db.prepare('SELECT COUNT(*) n FROM events').get().n,before.length);
 setSeriesActive(db,id,{active:true,reason:'Retomamos'},actor,new Date('2026-11-01T15:00:00Z'));
 assert.equal(db.prepare('SELECT status FROM events WHERE id=?').get(future.id).status,'Cancelado');
 assert.equal(db.prepare("SELECT COUNT(*) n FROM events WHERE start_time>'2026-11-01' AND status='Confirmado'").get().n>0,true);
 }finally{db.close();}
});
test('eliminación lógica rechaza pasado, series y registros; conserva cancelación para Google y auditoría',()=>{
 const db=openDatabase(':memory:');try{
 const create=extra=>saveExperience(db,{...config,kind:'event',start_time:'2026-12-01T09:00',end_time:'2026-12-01T10:00',...extra});
 const id=create({});removeEvent(db,id,{reason:'Se creó por error'},actor,now);assert.ok(removedEvent(db,id));assert.equal(db.prepare('SELECT status FROM events WHERE id=?').get(id).status,'Cancelado');
 const past=create({start_time:'2026-09-01T09:00',end_time:'2026-09-01T10:00'});assert.throws(()=>removeEvent(db,past,{reason:'Prueba'},actor,now),/pasados/);
 const paid=create({}),c=saveClient(db,{name:'Reserva'});enroll(db,{event_id:paid,client_id:c});assert.throws(()=>removeEvent(db,paid,{reason:'Prueba'},actor,now),/inscripciones/);
 }finally{db.close();}
});
