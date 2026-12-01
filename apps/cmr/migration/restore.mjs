import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { openDatabase, transaction } from '../db.mjs';
const [source,target]=process.argv.slice(2);
if(!source||!target){console.error('Uso: node migration/restore.mjs respaldo.json nueva-base.sqlite');process.exit(1);}
if(existsSync(target)){console.error('El destino ya existe. La restauración necesita un archivo nuevo.');process.exit(1);}
const payload=JSON.parse(readFileSync(source,'utf8'));
if(payload.format!=='moksha-backup-v1')throw new Error('Formato de respaldo no reconocido.');
const db=openDatabase(resolve(target));
try{transaction(db,()=>{
  for(const table of ['facilitators','contraindication_options','activity_catalog'])if(payload[table])db.exec(`DELETE FROM ${table}`);
  for(const table of ['activity_catalog','clients','facilitators','contraindication_options','session_series','event_templates','events','tickets','enrollments','payments','refunds','closure_issues','payment_revisions','enrollment_history','accounting_entries','accounting_revisions','monthly_statements','participations','reminders','legacy_archive','activity_log']){
    const payloadKey=table==='session_series'?'series':table==='event_templates'?'templates':table;
    const columns=db.prepare(`PRAGMA table_info(${table})`).all().map(c=>c.name);
    for(const row of payload[payloadKey]||[]){const keys=columns.filter(k=>Object.hasOwn(row,k));db.prepare(`INSERT INTO ${table}(${keys.join(',')}) VALUES(${keys.map(()=>'?').join(',')})`).run(...keys.map(k=>row[k]));}
  }
  for(const [key,value] of Object.entries(payload.settings||{}))db.prepare('INSERT OR REPLACE INTO settings(key,value) VALUES(?,?)').run(key,String(value));
  db.exec('UPDATE enrollments SET base_price=(SELECT price FROM events WHERE id=event_id) WHERE base_price IS NULL; UPDATE payments SET event_id_at_payment=(SELECT event_id FROM enrollments WHERE id=enrollment_id) WHERE event_id_at_payment IS NULL;');
});console.log('Respaldo restaurado en '+resolve(target));}finally{db.close();}
