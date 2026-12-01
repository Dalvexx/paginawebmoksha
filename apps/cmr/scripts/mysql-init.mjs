import mysql from 'mysql2/promise';
import {readFileSync} from 'node:fs';
import {mysqlConfig} from '../storage/config.mjs';
import {openDatabase,seedDemo} from '../db.mjs';
import {openAuth} from '../auth.mjs';
import {seedClosureExample} from '../programming.mjs';
import {connectDatabase} from '../storage/database.mjs';
process.env.MOKSHA_DB='mysql';
const connection=await mysql.createConnection(mysqlConfig());
try{
  const sql=readFileSync(new URL('../database/mysql-schema.sql',import.meta.url),'utf8').replace(/^--.*$/gm,'');
  for(const statement of sql.split(';').map(s=>s.trim()).filter(Boolean))await connection.query(statement);
  await connection.query('INSERT IGNORE INTO moksha_schema(version) VALUES (1)');
}finally{await connection.end();}
for(const name of ['moksha.sqlite','demo.sqlite','access.sqlite','google-sync.sqlite']){
  const db=name==='access.sqlite'?openAuth(name):name==='google-sync.sqlite'?connectDatabase(name):openDatabase(name);
  try{if(name==='demo.sqlite'&&!process.argv.includes('--no-demo')){seedDemo(db);seedClosureExample(db);}}finally{db.close();}
}
console.log('MySQL listo: tablas reales, demostración, usuarios y sincronización. Crea el administrador desde el panel.');
