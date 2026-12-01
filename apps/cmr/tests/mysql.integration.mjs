import {servicesScenario} from './services-scenario.mjs';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import mysql from 'mysql2/promise';
import {mysqlConfig} from '../storage/config.mjs';
import {openDatabase,seedDemo,transaction,saveClient,saveEvent,enroll,addPayment} from '../db.mjs';
import {openAuth,createUser,login} from '../auth.mjs';
import {randomBytes} from 'node:crypto';
import {connectDatabase} from '../storage/database.mjs';

const root=dirname(dirname(fileURLToPath(import.meta.url))),config=mysqlConfig();
if(!config.database.endsWith('_test')||process.env.MOKSHA_TEST_RESET!=='1')throw new Error('Usa una base desechable cuyo nombre termine en _test y MOKSHA_TEST_RESET=1. Se borrarán solo sus tablas Moksha para cada prueba.');
process.env.MOKSHA_DB='mysql';
const model=JSON.parse(readFileSync(join(root,'database/mysql-model.json'),'utf8'));
function run(args){const result=spawnSync(process.execPath,args,{cwd:root,env:process.env,encoding:'utf8'});assert.equal(result.status,0,result.stderr+'\n'+result.stdout);return result.stdout;}
async function reset(){
  const db=await mysql.createConnection(config);
  try{await db.query('SET FOREIGN_KEY_CHECKS=0');for(const [kind,tables]of Object.entries(model))for(const table of Object.keys(tables).reverse())await db.query(`DROP TABLE IF EXISTS \`${kind}_${table}\``);await db.query('DROP TABLE IF EXISTS moksha_schema');}
  finally{await db.end();}
  run(['scripts/mysql-init.mjs']);
}
await reset();const serviceDb=openDatabase('moksha.sqlite');try{servicesScenario(serviceDb);console.log('MySQL: servicios, cuotas y 2x1 verificados.');}finally{serviceDb.close();}
await reset();console.log(run(['--test','tests/programming-api.test.mjs']));
await reset();console.log(run(['--test','tests/access.test.mjs']));
await reset();
const db=openDatabase('moksha.sqlite');
try{
  assert.throws(()=>transaction(db,()=>{saveClient(db,{name:'Se revierte',cedula:'ROLLBACK'});transaction(db,()=>saveClient(db,{name:'También',cedula:'NESTED'}));throw new Error('rollback');}));
  assert.equal(db.prepare('SELECT COUNT(*) n FROM clients').get().n,0);
  const first=saveClient(db,{name:'Primera',email:'same@example.test'});
  assert.throws(()=>saveClient(db,{name:'Duplicada',email:'SAME@example.test'}));
  saveClient(db,{name:'Sin correo 1'});saveClient(db,{name:'Sin correo 2'});
  const event=saveEvent(db,{title:'Cobro',category:'Meditación',start_time:'2030-01-01T10:00',end_time:'2030-01-01T11:00',capacity:3,price:50000,reservation:20000,status:'Confirmado'});
  const enrollment=enroll(db,{event_id:event,client_id:first,price:50000});
  const actor={id:1,name:'Tomas Guarin Calvo',username:'test',audit_key:'test-key'};
  addPayment(db,{enrollment_id:enrollment,amount:20000,date:'2026-10-09',method:'Bancolombia',responsible:actor.name},actor);
  assert.throws(()=>addPayment(db,{enrollment_id:enrollment,amount:40000,date:'2026-10-09',method:'Efectivo',responsible:actor.name},actor));
  assert.equal(db.prepare('SELECT SUM(amount) n FROM payments').get().n,20000);
  assert.throws(()=>db.prepare('INSERT INTO payments(enrollment_id,amount,date,method) VALUES(?,?,?,?)').run(99999,1,'2026-10-09','Nequi'));
}finally{db.close();}
console.log('MySQL: transacciones, rollback anidado, unicidad, relaciones y límites de pagos verificados.');
const sync=connectDatabase('google-sync.sqlite');
try{
  const statement=sync.prepare('INSERT INTO links(calendar_id,local_id,generation,remote_id,hash,state,last_sync) VALUES(?,?,?,?,?,?,?) ON CONFLICT(calendar_id,local_id) DO UPDATE SET generation=excluded.generation,remote_id=excluded.remote_id,hash=excluded.hash,state=excluded.state,last_sync=excluded.last_sync');
  statement.run('calendar-test',1,0,'remote-test','first','pending','2026-10-09');
  statement.run('calendar-test',1,1,'remote-test-2','second','synced','2026-10-09');
  const links=sync.prepare('SELECT * FROM links').all();assert.equal(links.length,1);assert.equal(links[0].hash,'second');assert.equal(links[0].generation,1);
}finally{sync.close();}
console.log('MySQL: actualización de vínculos de Google sin duplicados verificada.');
await reset();
const source=mkdtempSync(join(tmpdir(),'moksha-mysql-import-'));
try{
  const local=openDatabase(':memory:');seedDemo(local);local.prepare('VACUUM INTO ?').run(join(source,'moksha.sqlite'));local.close();
  const auth=openAuth(':memory:'),password=randomBytes(18).toString('base64url');
  await createUser(auth,{name:'Administrador migrado',username:'migrated',password},null,true);
  auth.prepare('VACUUM INTO ?').run(join(source,'access.sqlite'));auth.close();
  const output=run(['scripts/sqlite-to-mysql.mjs',source,'--confirm-empty-target']);assert.equal(JSON.parse(output).ok,true);
  const migrated=openAuth('access.sqlite');try{assert.equal((await login(migrated,{username:'migrated',password},'local')).user.name,'Administrador migrado');}finally{migrated.close();}
  const repeated=spawnSync(process.execPath,['scripts/sqlite-to-mysql.mjs',source,'--confirm-empty-target'],{cwd:root,env:process.env,encoding:'utf8'});assert.equal(repeated.status,1);assert.match(repeated.stderr,/destino ya tiene datos/);
  console.log('MySQL: migración verificada tabla por tabla, credenciales conservadas y destino ocupado rechazado.');
}finally{if(!resolve(source).startsWith(resolve(tmpdir())+sep))throw new Error('Ruta temporal inválida.');rmSync(source,{recursive:true,force:true});}
