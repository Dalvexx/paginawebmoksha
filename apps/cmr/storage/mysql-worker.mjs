import {workerData} from 'node:worker_threads';
import {readFileSync} from 'node:fs';
const {port,kind,config}=workerData;
const model=JSON.parse(readFileSync(new URL('../database/mysql-model.json',import.meta.url),'utf8'));
let connection,connectionError,mysql,lost=false,inTransaction=false,lastUsed=Date.now();
// MySQL closes connections idle longer than wait_timeout (8 h by default), e.g. access overnight.
// A connection that sat idle, or one known to be lost, is checked and replaced before use.
// Never inside a transaction: its changes are already gone, so the operation fails and is rolled back.
const IDLE_CHECK_MS=60000;
async function connect(){const next=await mysql.createConnection({...config,enableKeepAlive:true});const mark=()=>{if(connection===next)lost=true;};next.connection.on('error',mark);next.connection.on('end',mark);await next.query("SET time_zone='+00:00'");connection=next;lost=false;}
const usable=()=>!lost&&!connection.connection._closing&&!connection.connection._fatalError;
async function ensureConnection(sql){
  if(usable()&&Date.now()-lastUsed<IDLE_CHECK_MS)return true;
  if(usable()){try{await connection.ping();return true;}catch{lost=true;}}
  if(inTransaction){if(/^ROLLBACK$/i.test(String(sql||'').trim())){inTransaction=false;await connect();return false;}throw new Error('Se perdió la conexión con MySQL durante la operación; no se guardó. Intenta de nuevo.');}
  try{connection.destroy();}catch{}
  await connect();return true;
}
try{({default:mysql}=await import('mysql2/promise'));await connect();}catch(error){connectionError=error;}
const tables=model[kind];
function pieces(sql){return sql.match(/'(?:''|[^'])*'|"(?:""|[^"])*"|[^'"]+/g)||[];}
function rewrite(sql){
  const ignore=/^INSERT OR IGNORE/i.test(sql),replace=/^INSERT OR REPLACE/i.test(sql);
  const table=sql.match(/^INSERT(?: OR \w+)? INTO (\w+)/i)?.[1];
  sql=sql.replace(/^INSERT OR (IGNORE|REPLACE)/i,'INSERT').replace(/ON CONFLICT\([^)]+\) DO UPDATE SET/i,'ON DUPLICATE KEY UPDATE');
  sql=sql.replace(/excluded\.(\w+)/g,'VALUES($1)');
  if(ignore)sql+=` ON DUPLICATE KEY UPDATE ${tables[table].primary[0]}=${tables[table].primary[0]}`;
  if(replace){const cols=sql.match(/INTO \w+\(([^)]+)\)/i)[1].split(',');sql+=' ON DUPLICATE KEY UPDATE '+cols.filter(c=>!tables[table].primary.includes(c)).map(c=>`${c}=VALUES(${c})`).join(',');}
  return pieces(sql).map(piece=>/^['"]/.test(piece)?piece:piece.replace(/\b(real_data|demo_data|main)\.activity_log\b/g,(_,scope)=>`\`${scope==='main'?'access':scope==='real_data'?'real':'demo'}_activity_log\``).replace(/\bCOLLATE NOCASE\b/gi,'').replace(/\b[a-z_][a-z_0-9]*\b/gi,word=>tables[word]?`\`${kind}_${word}\``:word==='key'?'`key`':word)).join('');
}
function splitStatements(sql){let all=[],current='';for(const p of pieces(sql)){if(/^['"]/.test(p)){current+=p;continue;}const chunks=p.split(';');current+=chunks.shift();for(const c of chunks){if(current.trim())all.push(current.trim());current=c;}}if(current.trim())all.push(current.trim());return all;}
async function query(sql,params=[]){
  if(/^(START TRANSACTION|COMMIT|ROLLBACK|SAVEPOINT|RELEASE SAVEPOINT)\b/i.test(sql)){const [result]=await connection.query(sql);if(/^START TRANSACTION/i.test(sql))inTransaction=true;else if(/^(COMMIT|ROLLBACK)$/i.test(sql.trim()))inTransaction=false;return result;}
  const pragma=sql.match(/^PRAGMA table_info\((\w+)\)/i);
  if(pragma){const [rows]=await connection.execute('SELECT COLUMN_NAME AS name FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=? AND TABLE_NAME=? ORDER BY ORDINAL_POSITION',[config.database,kind+'_'+pragma[1]]);return rows;}
  if(/^ATTACH DATABASE/i.test(sql))return {affectedRows:0,insertId:0};
  // Values remain bound; identifiers come exclusively from the versioned schema.
  const translated=rewrite(sql);
  const [rows]=await connection.execute(translated,params.map(v=>v===undefined?null:typeof v==='bigint'?String(v):v));
  if(Array.isArray(rows))return rows.map(row=>{for(const [key,value]of Object.entries(row))if(typeof value==='bigint')row[key]=Number(value);return row;});
  return rows;
}
async function execute(sql){
  sql=sql.replace(/CREATE TRIGGER IF NOT EXISTS[\s\S]*?END;/gi,'');
  for(let statement of splitStatements(sql)){
    // MySQL DDL is applied explicitly by mysql:init, never inside business transactions.
    if(/^(PRAGMA|CREATE TABLE|CREATE (UNIQUE )?INDEX|ATTACH DATABASE)/i.test(statement))continue;
    if(/^ALTER TABLE/i.test(statement))throw new Error('Esquema MySQL desactualizado. Ejecuta la migración correspondiente antes de iniciar.');
    if(/^BEGIN IMMEDIATE$/i.test(statement))statement='START TRANSACTION';
    await query(statement);
  }
}
port.on('message',async({operation,sql,params,signal})=>{
  let response;
  try{
    if(connectionError)throw connectionError;
    // false: ROLLBACK of a transaction lost with the connection, nothing left to undo.
    const proceed=operation==='close'||await ensureConnection(operation==='exec'?sql:'');
    let value;
    if(!proceed)value=true;
    else if(operation==='ping'){const [[schema]]=await connection.query('SELECT MAX(version) version FROM moksha_schema');if(schema.version!==1)throw new Error('Esquema MySQL incompatible. Revisa las migraciones del servidor.');await connection.query(`SELECT 1 FROM \`${kind}_${Object.keys(tables)[0]}\` LIMIT 0`);value=true;}
    else if(operation==='close'){await connection.end();value=true;}
    else if(operation==='exec'){await execute(sql);value=true;}
    else{const rows=await query(sql,params);value=operation==='run'?{changes:rows.affectedRows,lastInsertRowid:rows.insertId}:rows;}
    response={value};lastUsed=Date.now();
  }catch(error){if(connection&&!usable())lost=true;response={error:{message:error.code==='ER_DUP_ENTRY'?'UNIQUE constraint: el registro ya existe.':error.code==='ER_NO_REFERENCED_ROW_2'?'FOREIGN KEY: el registro relacionado no existe.':error.message,code:error.code}};}
  port.postMessage(response);Atomics.store(signal,0,1);Atomics.notify(signal,0);
});
