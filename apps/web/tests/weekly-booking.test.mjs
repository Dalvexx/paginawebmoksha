import './fixtures.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {weeklyClasses} from '../dist/data/weekly.js';
import {classDateForWeek,isValidClassDate,nextClassDate,upcomingClassDates,upcomingSessions,reservationMessage,personalizedMessage,whatsappHref,classTotal} from '../dist/weekly-booking.js';
import {agendaClassList} from '../dist/agenda-view.js';
import {weeklyBookingPage} from '../dist/classes-view.js';

test('las tarjetas de agenda abren la reserva con la práctica correcta',()=>{
  const html=agendaClassList();
  for(const item of weeklyClasses)assert.match(html,new RegExp(`/clases\\?clase=${item.id}`));
});

test('fechas semanales respetan el horario local y los dos turnos del jueves',()=>{
  const thursday=weeklyClasses.find(item=>item.id==='mindfulness');
  const beforeMorning=new Date('2026-10-08T12:00:00Z'); // 7 a. m. en Bogotá
  const betweenSlots=new Date('2026-10-08T18:00:00Z'); // 1 p. m. en Bogotá
  assert.equal(classDateForWeek(thursday,0,0,beforeMorning),'2026-10-08');
  assert.equal(classDateForWeek(thursday,0,0,betweenSlots),null);
  assert.equal(classDateForWeek(thursday,1,0,betweenSlots),'2026-10-08');
  assert.equal(nextClassDate(thursday,0,betweenSlots),'2026-10-15');
  assert.equal(isValidClassDate(thursday,1,'2026-10-09',beforeMorning),false);
  assert.equal(isValidClassDate(thursday,1,'2026-10-08',betweenSlots),true);
  assert.equal(thursday.hours[1],'6:30–9:30 p. m.');
  assert.deepEqual(upcomingClassDates(thursday,0,betweenSlots,4),['2026-10-15','2026-10-22','2026-10-29']);
});

test('el carrusel comienza con la clase más próxima según día y hora de Bogotá',()=>{
  assert.equal(upcomingSessions(weeklyClasses,new Date('2026-10-14T12:00:00Z'))[0].item.id,'sonoterapia');
  assert.equal(upcomingSessions(weeklyClasses,new Date('2026-10-16T12:00:00Z'))[0].item.id,'respiracion');
  assert.equal(upcomingSessions(weeklyClasses,new Date('2026-10-16T23:45:00Z'))[0].item.id,'conexion');
  const thursday=upcomingSessions(weeklyClasses,new Date('2026-10-15T18:00:00Z')).find(entry=>entry.item.id==='mindfulness');
  assert.equal(thursday.next.slot,1);
  const saturday=weeklyClasses.find(item=>item.id==='conexion');
  const beforeSaturday=new Date('2026-11-07T21:00:00Z');
  const afterSaturday=new Date('2026-11-07T21:45:00Z');
  assert.equal(upcomingSessions(weeklyClasses,beforeSaturday)[0].item.id,'conexion');
  assert.equal(isValidClassDate(saturday,0,'2026-11-07',beforeSaturday),true);
  assert.equal(isValidClassDate(saturday,0,'2026-11-07',afterSaturday),false);
  assert.equal(nextClassDate(saturday,0,afterSaturday),'2026-11-14');
});

test('la reserva ofrece selector de práctica y fechas propias en vez del calendario nativo',()=>{
  const html=weeklyBookingPage();
  assert.match(html,/data-weekly-open-picker/);
  assert.match(html,/data-weekly-picker/);
  assert.match(html,/data-weekly-dates/);
  for(const method of ['Visa','Bancolombia','Nequi','Bre-B','Mastercard'])assert.match(html,new RegExp(`data-weekly-payment="${method}"`));
  assert.doesNotMatch(html,/type="date"/);
});

test('mensajes de WhatsApp distinguen reserva y experiencia personalizada',()=>{
  const item=weeklyClasses.find(entry=>entry.id==='sonoterapia');
  const reserve=reservationMessage(item,0,'2026-10-14',3);
  const custom=personalizedMessage(item,3);
  assert.match(reserve,/Sonoterapia/);
  assert.match(reserve,/14 de octubre de 2026/);
  assert.match(reserve,/6:30–9:30 p\. m\./);
  assert.match(reserve,/Cupos solicitados: 3/);
  assert.match(custom,/experiencia personalizada/);
  assert.match(custom,/Personas: 3/);
  assert.doesNotMatch(custom,/14 de octubre/);
  assert.equal(new URL(whatsappHref(reserve)).searchParams.get('text'),reserve);
  assert.match(reservationMessage(item,0,'2026-10-14',3,'Nequi'),/Método de pago preferido: Nequi/);
  assert.match(reserve,/Total estimado: \$105\.000/);
  const saturday=weeklyClasses.find(item=>item.id==='conexion');
  const weekend=reservationMessage(saturday,0,'2026-11-07',2);
  assert.match(weekend,/Sábados de Conexión/);
  assert.match(weekend,/4:30–7:00 p\. m\./);
  assert.match(weekend,/Total estimado: \$90\.000/);
});

test('tarifas de clases y promoción 2x1 del jueves',()=>{
  const prices=Object.fromEntries(weeklyClasses.map(item=>[item.id,item.prices]));
  assert.deepEqual(prices,{visualizacion:[30000],matutina:[45000],sonoterapia:[35000],mindfulness:[30000,30000],respiracion:[40000],conexion:[45000]});
  const thursday=weeklyClasses.find(item=>item.id==='mindfulness');
  assert.deepEqual([1,2,3,4].map(qty=>classTotal(thursday,1,qty)),[30000,30000,60000,60000]);
  assert.equal(classTotal(thursday,0,3),90000);
  assert.match(reservationMessage(thursday,1,'2026-10-15',3),/Total estimado: \$60\.000/);
});
