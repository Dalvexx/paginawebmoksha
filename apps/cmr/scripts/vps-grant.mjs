import mysql from 'mysql2/promise';
import {readFileSync} from 'node:fs';
import {mysqlConfig} from '../storage/config.mjs';

const config=mysqlConfig();
if(config.user!=='root')throw new Error('Este paso requiere la cuenta de instalación de MySQL.');
const user=process.env.MOKSHA_RUNTIME_USER||'moksha_app';
if(!/^[a-zA-Z0-9_]+$/.test(user)||user==='root')throw new Error('Usuario de aplicación no válido.');
const file=process.env.MOKSHA_RUNTIME_PASSWORD_FILE;
if(!file)throw new Error('Falta MOKSHA_RUNTIME_PASSWORD_FILE.');
const password=readFileSync(file,'utf8').trimEnd();
if(password.length<24)throw new Error('La contraseña de aplicación debe tener al menos 24 caracteres.');
const db=await mysql.createConnection(config);
try{
  const account=db.escape(user)+"@'%'";
  await db.query(`CREATE USER IF NOT EXISTS ${account} IDENTIFIED BY ${db.escape(password)}`);
  await db.query(`GRANT SELECT, INSERT, UPDATE, DELETE ON ${db.escapeId(config.database)}.* TO ${account}`);
  console.log('Usuario de aplicación preparado con acceso limitado a los datos de Moksha.');
}finally{await db.end();}
