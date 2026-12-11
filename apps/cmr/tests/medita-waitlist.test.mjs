import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {initMeditaWaitlist,registerMedita,completeMedita,listMeditaWaitlist,meditaConsentVersion,meditaContactTag} from '../medita-waitlist.mjs';
function fixture(t){const db=new DatabaseSync(':memory:');initMeditaWaitlist(db);t.after(()=>db.close());return db;}
const input={email:' example@Example.INVALID ',email_consent:true,source:'hero',utm_campaign:'prelaunch'};
test('guarda primero el correo etiquetado, evita duplicados y solo devuelve los campos pendientes',t=>{
 const db=fixture(t),first=registerMedita(db,input),row=db.prepare('SELECT * FROM medita_moksha_waitlist').get();
 assert.equal(first.status,'created');assert.equal(row.email,'example@example.invalid');assert.equal(row.name,'');assert.equal(row.email_consent,1);assert.equal(row.whatsapp_consent,0);assert.equal(row.privacy_policy_version,meditaConsentVersion);assert.equal(row.utm_campaign,'prelaunch');assert.notEqual(row.detail_token_hash,first.token);assert.ok(row.consent_timestamp);
 const duplicate=registerMedita(db,input);assert.equal(duplicate.status,'existing');assert.deepEqual(duplicate.missing,{name:true,phone:true});assert.match(duplicate.token,/^[a-f0-9]{64}$/);assert.notEqual(duplicate.token,first.token);assert.equal(duplicate.name,undefined);assert.equal(duplicate.email,undefined);assert.equal(row.contact_tag,meditaContactTag);assert.equal(db.prepare('SELECT count(*) n FROM medita_moksha_waitlist').get().n,1);
 assert.throws(()=>completeMedita(db,{token:first.token,name:'Anterior'}),{status:401});
 assert.throws(()=>completeMedita(db,{email:input.email,name:'Invasor'}),{status:401});
});
test('los datos opcionales son independientes, conservan el registro y consumen el token',t=>{
 const db=fixture(t),a=registerMedita(db,input);assert.equal(completeMedita(db,{token:a.token,name:'Ana'}).name,'Ana');let row=db.prepare('SELECT * FROM medita_moksha_waitlist').get();assert.equal(row.phone,'');assert.equal(row.whatsapp_consent,0);assert.equal(row.registration_status,'incomplete');assert.equal(row.detail_token_hash,'');assert.throws(()=>completeMedita(db,{token:a.token,name:'Otro'}),{status:401});
 const b=registerMedita(db,{...input,email:'phone@example.invalid'});assert.throws(()=>completeMedita(db,{token:b.token,country:'CO',phone_country_code:'+57',phone:'300 000 0000'}),{status:400});
 completeMedita(db,{token:b.token,country:'CO',phone_country_code:'+57',phone:'300 000 0000',whatsapp_consent:true});row=db.prepare("SELECT * FROM medita_moksha_waitlist WHERE email='phone@example.invalid'").get();assert.equal(row.name,'');assert.equal(row.phone,'+573000000000');assert.equal(row.whatsapp_consent,1);assert.ok(row.whatsapp_consent_timestamp);
});
test('al volver permite completar solo lo que falta y conserva nombre, teléfono y consentimientos previos',t=>{
 const db=fixture(t),first=registerMedita(db,input);completeMedita(db,{token:first.token,name:'Ana'});
 const returning=registerMedita(db,input);assert.deepEqual(returning.missing,{name:false,phone:true});assert.equal(returning.name,undefined);
 const done=completeMedita(db,{token:returning.token,name:'Sobrescribir',country:'CO',phone_country_code:'+57',phone:'3000000000',whatsapp_consent:true});
 assert.equal(done.name,'');assert.deepEqual(done.missing,{name:false,phone:false});let row=db.prepare('SELECT * FROM medita_moksha_waitlist').get();assert.equal(row.name,'Ana');assert.equal(row.registration_status,'completed');assert.equal(row.phone,'+573000000000');assert.deepEqual(registerMedita(db,input),{status:'existing'});
 const other={...input,email:'solo-phone@example.invalid'},second=registerMedita(db,other);completeMedita(db,{token:second.token,country:'CO',phone_country_code:'+57',phone:'3100000000',whatsapp_consent:true});
 const before=db.prepare('SELECT * FROM medita_moksha_waitlist WHERE email=?').get(other.email),again=registerMedita(db,other);assert.deepEqual(again.missing,{name:true,phone:false});assert.equal(again.phone,undefined);
 completeMedita(db,{token:again.token,name:'Luis',phone:'3200000000',country:'US',phone_country_code:'+1',whatsapp_consent:false});row=db.prepare('SELECT * FROM medita_moksha_waitlist WHERE email=?').get(other.email);
 for(const key of ['phone','country','phone_country_code','whatsapp_consent','whatsapp_consent_timestamp','consent_timestamp','privacy_policy_version','source'])assert.equal(row[key],before[key]);assert.equal(row.name,'Luis');
});
test('migra registros anteriores sin duplicarlos ni perder datos y reconoce correctamente los incompletos',t=>{
 const db=fixture(t),a=registerMedita(db,input);completeMedita(db,{token:a.token,name:'Ana'});db.exec("ALTER TABLE medita_moksha_waitlist DROP COLUMN contact_tag; UPDATE medita_moksha_waitlist SET registration_status='completed'");
 const before=db.prepare('SELECT * FROM medita_moksha_waitlist').get();initMeditaWaitlist(db);initMeditaWaitlist(db);const after=db.prepare('SELECT * FROM medita_moksha_waitlist').get();
 for(const key of ['id','email','name','consent_timestamp','created_at','updated_at'])assert.equal(after[key],before[key]);assert.equal(after.contact_tag,meditaContactTag);assert.equal(after.registration_status,'incomplete');assert.equal(listMeditaWaitlist(db).total,1);
});
test('reconoce duplicados aunque el adaptador cuente un INSERT ignorado como fila afectada',t=>{
 const db=fixture(t),adapter={prepare(sql){const statement=db.prepare(sql);return /^INSERT OR IGNORE/.test(sql)?{run(...args){return {...statement.run(...args),changes:1};}}:statement;}};
 const first=registerMedita(adapter,input);completeMedita(db,{token:first.token,name:'Ana'});const again=registerMedita(adapter,input);assert.equal(again.status,'existing');assert.deepEqual(again.missing,{name:false,phone:true});completeMedita(db,{token:again.token,country:'CO',phone_country_code:'+57',phone:'3000000000',whatsapp_consent:true});assert.deepEqual(registerMedita(adapter,input),{status:'existing'});
});
test('la lista del CMR identifica el segmento, filtra pendientes y pagina sin exponer tokens',t=>{
 const db=fixture(t);for(let i=0;i<32;i++)registerMedita(db,{...input,email:`persona${i}@example.invalid`});const a=registerMedita(db,{...input,email:'persona0@example.invalid'});completeMedita(db,{token:a.token,name:'Ana',country:'CO',phone_country_code:'+57',phone:'3000000000',whatsapp_consent:true});
 const list=listMeditaWaitlist(db);assert.equal(list.tag,meditaContactTag);assert.equal(list.total,32);assert.equal(list.items.length,30);assert.equal(listMeditaWaitlist(db,{page:2}).items.length,2);assert.equal(listMeditaWaitlist(db,{status:'incomplete'}).total,31);assert.equal(listMeditaWaitlist(db,{status:'completed'}).total,1);assert.equal(listMeditaWaitlist(db,{q:'ANA'}).items[0].email,'persona0@example.invalid');assert.equal(listMeditaWaitlist(db,{q:"' OR 1=1 --"}).total,0);assert.ok(list.items.every(c=>!('detail_token_hash'in c)&&!('detail_token_expires'in c)));
});
test('valida correo, consentimiento, país, teléfono y vencimiento sin perder la captación inicial',t=>{
 const db=fixture(t);assert.throws(()=>registerMedita(db,{...input,email:'invalid'}),{status:400});assert.throws(()=>registerMedita(db,{...input,email_consent:false}),{status:400});
 const first=registerMedita(db,input);for(const change of [{country:'XX',phone_country_code:'+57',phone:'3000000000',whatsapp_consent:true},{country:'CO',phone_country_code:'+57',phone:'+15550100100',whatsapp_consent:true},{phone:'not-a-phone'}])assert.throws(()=>completeMedita(db,{token:first.token,...change}),{status:400});
 db.prepare("UPDATE medita_moksha_waitlist SET detail_token_expires='2000-01-01'").run();assert.throws(()=>completeMedita(db,{token:first.token,name:'Ana'}),{status:401});assert.equal(db.prepare('SELECT count(*) n FROM medita_moksha_waitlist').get().n,1);
});
test('un fallo de almacenamiento no devuelve éxito',t=>{const db=fixture(t);db.exec('DROP TABLE medita_moksha_waitlist');assert.throws(()=>registerMedita(db,input));});
