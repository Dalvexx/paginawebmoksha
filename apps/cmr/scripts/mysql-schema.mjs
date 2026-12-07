import {initMeditaWaitlist} from '../medita-waitlist.mjs';
import {initPlatform} from '../platform.mjs';
import {initEditorial} from '../editorial.mjs';
import {DatabaseSync} from 'node:sqlite';
import {mkdirSync,writeFileSync} from 'node:fs';
import {openDatabase} from '../db.mjs';
import {openAuth} from '../auth.mjs';
const destination=new URL('../database/',import.meta.url);mkdirSync(destination,{recursive:true});
const business=openDatabase(':memory:'),access=openAuth(':memory:'),google=new DatabaseSync(':memory:');
initPlatform(access,business);initEditorial(business);initMeditaWaitlist(business);
google.exec("CREATE TABLE meta(key TEXT PRIMARY KEY,value TEXT NOT NULL); CREATE TABLE links(calendar_id TEXT NOT NULL,local_id INTEGER NOT NULL,generation INTEGER DEFAULT 0,remote_id TEXT NOT NULL,hash TEXT DEFAULT '',state TEXT DEFAULT 'pending',last_sync TEXT DEFAULT '',PRIMARY KEY(calendar_id,local_id));");
const models={},statements=[];
function checks(sql){const result=[];const re=/CHECK\(/g;let match;while((match=re.exec(sql))){let end=re.lastIndex,depth=1;while(depth&&end<sql.length){if(sql[end]==='(')depth++;if(sql[end]===')')depth--;end++;}result.push(sql.slice(match.index,end));re.lastIndex=end;}return result;}
for(const [kind,db]of [['real',business],['demo',business],['access',access],['google',google]]){
  const tables=db.prepare("SELECT name,sql FROM sqlite_schema WHERE type='table' AND name NOT LIKE 'sqlite_%'").all();
  const pending=[...tables],ordered=[];
  while(pending.length){const i=pending.findIndex(t=>db.prepare(`PRAGMA foreign_key_list(${t.name})`).all().every(f=>ordered.some(o=>o.name===f.table)));if(i<0)throw new Error('Dependencia circular en el esquema.');ordered.push(pending.splice(i,1)[0]);}
  models[kind]={};
  for(const {name,sql}of ordered){
    const columns=db.prepare(`PRAGMA table_info(${name})`).all(),foreign=db.prepare(`PRAGMA foreign_key_list(${name})`).all();
    const indexes=db.prepare(`PRAGMA index_list(${name})`).all().map(i=>({...i,columns:db.prepare(`PRAGMA index_info(${i.name})`).all().map(c=>c.name)}));
    const primary=columns.filter(c=>c.pk).sort((a,b)=>a.pk-b.pk).map(c=>c.name);
    models[kind][name]={columns:columns.map(c=>c.name),primary,foreign};
    const definitions=columns.map(c=>{
      const integer=c.type==='INTEGER',indexed=c.pk||indexes.some(i=>i.columns.includes(c.name));
      const type=integer?'BIGINT':indexed?'VARCHAR(255)':'LONGTEXT';
      const caseInsensitive=(name==='users'&&c.name==='username')||(name==='activity_catalog'&&c.name==='label');
      return `\`${c.name}\` ${type}${caseInsensitive?' COLLATE utf8mb4_0900_as_ci':''}${c.notnull||c.pk?' NOT NULL':''}${c.pk&&integer&&primary.length===1?' AUTO_INCREMENT':''}${c.dflt_value!==null?' DEFAULT '+(integer?c.dflt_value:`(${c.dflt_value})`):''}`;
    });
    if(primary.length)definitions.push(`PRIMARY KEY (${primary.map(c=>'`'+c+'`').join(',')})`);
    definitions.push(...checks(sql));
    for(const f of foreign)definitions.push(`FOREIGN KEY (\`${f.from}\`) REFERENCES \`${kind}_${f.table}\` (\`${f.to}\`)`);
    for(const [i,index]of indexes.entries()){
      if(index.origin==='pk')continue;
      const key=`${kind}_${name}_idx${i}`;
      const expression=name==='clients'&&index.columns[0]==='cedula'?"((NULLIF(cedula,'')))":name==='clients'&&index.columns[0]==='email'?"((NULLIF(LOWER(email),'')))":'('+index.columns.map(c=>'`'+c+'`').join(',')+')';
      definitions.push(`${index.unique?'UNIQUE ':''}KEY \`${key}\` ${expression}`);
    }
    statements.push(`CREATE TABLE IF NOT EXISTS \`${kind}_${name}\` (\n  ${definitions.join(',\n  ')}\n) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_bin`);
  }
  if(kind==='real'||kind==='demo')for(const action of ['UPDATE','DELETE'])statements.push(`CREATE TRIGGER IF NOT EXISTS \`${kind}_statements_no_${action.toLowerCase()}\` BEFORE ${action} ON \`${kind}_monthly_statements\` FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Los extractos guardados se conservan. Crea una nueva version.'`);
}
statements.push('CREATE TABLE IF NOT EXISTS `moksha_schema` (`version` BIGINT PRIMARY KEY, `installed_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP) ENGINE=InnoDB');
writeFileSync(new URL('mysql-model.json',destination),JSON.stringify(models,null,2)+'\n');
writeFileSync(new URL('mysql-schema.sql',destination),'-- Moksha CRM: MySQL 8.4 LTS. Una base con tablas real_, demo_, access_ y google_.\n-- Ejecutar con mysql:init. No contiene datos ni credenciales.\n\n'+statements.map(s=>s+';').join('\n\n')+'\n');
for(const db of [business,access,google])db.close();console.log('Esquema MySQL generado.');
