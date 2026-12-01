import mysql from 'mysql2/promise';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import {mysqlConfig} from '../storage/config.mjs';

const source=process.argv[2];
if(!source||process.argv[3]!=='--confirm-empty-target')throw new Error('Uso: node scripts/sqlite-to-mysql.mjs DIRECTORIO_SQLITE --confirm-empty-target. Detén ambos servidores y respalda primero.');
const model=JSON.parse(readFileSync(new URL('../database/mysql-model.json',import.meta.url),'utf8'));
const imports=[],sources=[];
const excluded=new Set(['sessions','login_attempts']);
const digest=rows=>createHash('sha256').update(JSON.stringify(rows)).digest('hex');
let connection;
try{
  for(const [kind,file]of [['real','moksha.sqlite'],['demo','demo.sqlite'],['access','access.sqlite'],['google','google-sync.sqlite']]){
    const path=join(resolve(source),file);
    if(!existsSync(path)){if(kind==='google'||kind==='demo')continue;throw new Error(`Falta ${file}. No se inició la importación.`);}
    const db=new DatabaseSync(path,{readOnly:true});sources.push(db);
    if(Object.values(db.prepare('PRAGMA integrity_check').get())[0]!=='ok'||db.prepare('PRAGMA foreign_key_check').all().length)throw new Error(`${file}: integridad o relaciones inválidas.`);
    for(const [table,definition]of Object.entries(model[kind])){
      if(excluded.has(table))continue;
      const available=db.prepare(`PRAGMA table_info(${table})`).all().map(c=>c.name);
      if(!available.length)throw new Error(`${file}: falta ${table}. Actualiza primero la instalación SQLite.`);
      const columns=definition.columns.filter(c=>available.includes(c));
      const order=definition.primary.map(c=>'`'+c+'`').join(',');
      const rows=db.prepare(`SELECT ${columns.map(c=>'`'+c+'`').join(',')} FROM \`${table}\` ORDER BY ${order}`).all().map(r=>({...r}));
      imports.push({kind,table,columns,order,rows});
    }
  }
  connection=await mysql.createConnection(mysqlConfig());
  const [[lock]]=await connection.query("SELECT GET_LOCK(CONCAT(DATABASE(),':moksha-import'),0) AS acquired");
  if(lock.acquired!==1)throw new Error('Ya hay una importación en curso.');
  await connection.beginTransaction();
  // Solo se admite una instalación nueva. Nunca reemplazar usuarios, pagos o encuentros.
  const seeds=new Set(['settings','activity_catalog','facilitators','contraindication_options']);
  const kinds=[...new Set(imports.map(i=>i.kind))];
  for(const kind of kinds)for(const table of Object.keys(model[kind])){
    const [[count]]=await connection.query(`SELECT COUNT(*) n FROM \`${kind}_${table}\``);
    if(count.n&&!(['real','demo'].includes(kind)&&seeds.has(table)))throw new Error(`El destino ya tiene datos en ${kind}_${table}. Importación cancelada.`);
  }
  for(const kind of kinds.filter(k=>['real','demo'].includes(k)))for(const table of seeds)await connection.query(`DELETE FROM \`${kind}_${table}\``);
  const report=[];
  for(const {kind,table,columns,order,rows}of imports){
    const target=`\`${kind}_${table}\``,fields=columns.map(c=>'`'+c+'`').join(',');
    for(const row of rows)await connection.execute(`INSERT INTO ${target} (${fields}) VALUES (${columns.map(()=>'?').join(',')})`,columns.map(c=>row[c]));
    const [saved]=await connection.query(`SELECT ${fields} FROM ${target} ORDER BY ${order}`);
    if(saved.length!==rows.length||digest(saved)!==digest(rows))throw new Error(`La verificación completa de ${target} no coincide. Se revierte la importación.`);
    report.push({table:kind+'_'+table,rows:rows.length,verified:true});
  }
  await connection.commit();
  console.log(JSON.stringify({ok:true,tables:report,sessions:'No se importan sesiones: inicia sesión nuevamente.',google:'Conserva también google-private.enc y google-private.key en el directorio privado del servidor. La demostración se importa si existe demo.sqlite.'},null,2));
}catch(error){if(connection)await connection.rollback();console.error(error.message);process.exitCode=1;}
finally{for(const db of sources)db.close();if(connection)await connection.end();}
