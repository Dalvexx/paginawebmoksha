import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {initMeditaWaitlist,registerMedita,completeMedita,meditaConsentVersion} from '../medita-waitlist.mjs';
function fixture(t){const db=new DatabaseSync(':memory:');initMeditaWaitlist(db);t.after(()=>db.close());return db;}
const input={email:' example@Example.INVALID ',email_consent:true,source:'hero',utm_campaign:'prelaunch'};
test('guarda primero el correo con consentimiento, origen y hash del token; evita duplicados sin dar acceso al contacto',t=>{
 const db=fixture(t),first=registerMedita(db,input),row=db.prepare('SELECT * FROM medita_moksha_waitlist').get();
 assert.equal(first.status,'created');assert.equal(row.email,'example@example.invalid');assert.equal(row.name,'');assert.equal(row.email_consent,1);assert.equal(row.whatsapp_consent,0);assert.equal(row.privacy_policy_version,meditaConsentVersion);assert.equal(row.utm_campaign,'prelaunch');assert.notEqual(row.detail_token_hash,first.token);assert.ok(row.consent_timestamp);
 assert.deepEqual(registerMedita(db,input),{status:'existing'});assert.equal(db.prepare('SELECT count(*) n FROM medita_moksha_waitlist').get().n,1);
 assert.throws(()=>completeMedita(db,{email:input.email,name:'Invasor'}),{status:401});
});
test('los datos opcionales son independientes, conservan el registro y consumen el token',t=>{
 const db=fixture(t),a=registerMedita(db,input);assert.equal(completeMedita(db,{token:a.token,name:'Ana'}).name,'Ana');let row=db.prepare('SELECT * FROM medita_moksha_waitlist').get();assert.equal(row.phone,'');assert.equal(row.whatsapp_consent,0);assert.equal(row.registration_status,'completed');assert.equal(row.detail_token_hash,'');assert.throws(()=>completeMedita(db,{token:a.token,name:'Otro'}),{status:401});
 const b=registerMedita(db,{...input,email:'phone@example.invalid'});assert.throws(()=>completeMedita(db,{token:b.token,country:'CO',phone_country_code:'+57',phone:'300 000 0000'}),{status:400});
 completeMedita(db,{token:b.token,country:'CO',phone_country_code:'+57',phone:'300 000 0000',whatsapp_consent:true});row=db.prepare("SELECT * FROM medita_moksha_waitlist WHERE email='phone@example.invalid'").get();assert.equal(row.name,'');assert.equal(row.phone,'+573000000000');assert.equal(row.whatsapp_consent,1);assert.ok(row.whatsapp_consent_timestamp);
});
test('valida correo, consentimiento, país, teléfono y vencimiento sin perder la captación inicial',t=>{
 const db=fixture(t);assert.throws(()=>registerMedita(db,{...input,email:'invalid'}),{status:400});assert.throws(()=>registerMedita(db,{...input,email_consent:false}),{status:400});
 const first=registerMedita(db,input);for(const change of [{country:'XX',phone_country_code:'+57',phone:'3000000000',whatsapp_consent:true},{country:'CO',phone_country_code:'+57',phone:'+15550100100',whatsapp_consent:true},{phone:'not-a-phone'}])assert.throws(()=>completeMedita(db,{token:first.token,...change}),{status:400});
 db.prepare("UPDATE medita_moksha_waitlist SET detail_token_expires='2000-01-01'").run();assert.throws(()=>completeMedita(db,{token:first.token,name:'Ana'}),{status:401});assert.equal(db.prepare('SELECT count(*) n FROM medita_moksha_waitlist').get().n,1);
});
test('un fallo de almacenamiento no devuelve éxito',t=>{const db=fixture(t);db.exec('DROP TABLE medita_moksha_waitlist');assert.throws(()=>registerMedita(db,input));});
