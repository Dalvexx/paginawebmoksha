import test from 'node:test';
import assert from 'node:assert/strict';

test('el aviso de reserva por WhatsApp se envía a cada número configurado y no se activa sin configuración',async()=>{
  Object.assign(process.env,{MOKSHA_WHATSAPP_API:'http://evo.local/',MOKSHA_WHATSAPP_KEY:'k',MOKSHA_WHATSAPP_INSTANCE:'bot',MOKSHA_BOOKING_NOTIFY:'573000000001, +57 300 000 0002'});
  const {notifyBooking,bookingMessage}=await import('../booking-notify.mjs?config');
  const calls=[];
  const result=await notifyBooking({event_title:'Taller',start_time:'2030-05-20T09:00',name:'Ana',phone:'3001234567',email:'',existing_client:true},async(url,init)=>{calls.push([url,JSON.parse(init.body),init.headers.apikey]);return {ok:true};});
  assert.equal(result.sent,2);
  assert.equal(calls[0][0],'http://evo.local/message/sendText/bot');
  assert.deepEqual(calls.map(c=>c[1].number),['573000000001','573000000002']);
  assert.equal(calls[0][2],'k');
  const text=bookingMessage({event_title:'Taller',start_time:'2030-05-20T09:00',name:'Ana',existing_client:true});
  assert.match(text,/Taller/);assert.match(text,/Ya es cliente/);assert.match(text,/mayo/);
  for(const k of ['MOKSHA_WHATSAPP_API','MOKSHA_WHATSAPP_KEY','MOKSHA_WHATSAPP_INSTANCE','MOKSHA_BOOKING_NOTIFY'])delete process.env[k];
  const off=await import('../booking-notify.mjs?off');
  assert.equal((await off.notifyBooking({name:'x'},async()=>{throw new Error('no debe enviar');})).sent,0);
});
