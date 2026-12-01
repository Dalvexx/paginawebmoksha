import {readFileSync} from 'node:fs';
export function mysqlConfig(){
  for(const name of ['MYSQL_DATABASE','MYSQL_USER'])if(!process.env[name])throw new Error(`Falta ${name}. Configura el archivo .env.`);
  if(!/^[a-zA-Z0-9_]+$/.test(process.env.MYSQL_DATABASE))throw new Error('MYSQL_DATABASE debe contener solo letras, números o guion bajo.');
  if(process.env.MYSQL_PASSWORD&&process.env.MYSQL_PASSWORD_FILE)throw new Error('Configura MYSQL_PASSWORD o MYSQL_PASSWORD_FILE, no ambos.');
  const password=process.env.MYSQL_PASSWORD_FILE?readFileSync(process.env.MYSQL_PASSWORD_FILE,'utf8').trimEnd():process.env.MYSQL_PASSWORD||'';
  return {host:process.env.MYSQL_HOST||'127.0.0.1',port:Number(process.env.MYSQL_PORT||3306),user:process.env.MYSQL_USER,password,database:process.env.MYSQL_DATABASE,charset:'utf8mb4',dateStrings:true,decimalNumbers:true,supportBigNumbers:true,connectTimeout:10000,...(process.env.MYSQL_SSL_CA?{ssl:{ca:readFileSync(process.env.MYSQL_SSL_CA),rejectUnauthorized:true}}:{})};
}
