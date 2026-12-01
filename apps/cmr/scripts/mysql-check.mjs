import mysql from 'mysql2/promise';
import {readFileSync} from 'node:fs';
import {mysqlConfig} from '../storage/config.mjs';
const model=JSON.parse(readFileSync(new URL('../database/mysql-model.json',import.meta.url),'utf8'));
const db=await mysql.createConnection(mysqlConfig());
try{
  await db.query('SET TRANSACTION READ ONLY');await db.beginTransaction();
  const [[schema]]=await db.query('SELECT MAX(version) version FROM moksha_schema');
  if(schema.version!==1)throw new Error('Versión del esquema MySQL no reconocida.');
  let tables=0,relations=0;
  for(const [kind,definitions]of Object.entries(model))for(const [table,definition]of Object.entries(definitions)){
    await db.query(`SELECT ${definition.columns.map(c=>'`'+c+'`').join(',')} FROM \`${kind}_${table}\` LIMIT 0`);tables++;
    for(const f of definition.foreign){const [[result]]=await db.query(`SELECT COUNT(*) n FROM \`${kind}_${table}\` a LEFT JOIN \`${kind}_${f.table}\` b ON a.\`${f.from}\`=b.\`${f.to}\` WHERE a.\`${f.from}\` IS NOT NULL AND b.\`${f.to}\` IS NULL`);if(result.n)throw new Error(`Relación inválida: ${kind}_${table}.${f.from}`);relations++;}
  }
  await db.commit();console.log(JSON.stringify({engine:'mysql',schema:schema.version,tables,relations,status:'ok'},null,2));
}finally{await db.end();}
