import {DatabaseSync} from 'node:sqlite';
import {mkdirSync,existsSync,writeFileSync} from 'node:fs';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {openDatabase,seedDemo} from '../db.mjs';
import {openAuth} from '../auth.mjs';
import {seedClosureExample} from '../programming.mjs';

const root=dirname(dirname(fileURLToPath(import.meta.url)));
const [command,...args]=process.argv.slice(2);
const files=['moksha.sqlite','demo.sqlite','access.sqlite'];

function check(db,name){
  const integrity=db.prepare('PRAGMA integrity_check').all();
  if(integrity.length!==1||Object.values(integrity[0])[0]!=='ok')throw new Error(`${name}: integridad no válida.`);
  if(db.prepare('PRAGMA foreign_key_check').all().length)throw new Error(`${name}: hay relaciones inválidas.`);
  const tables=db.prepare("SELECT name FROM sqlite_schema WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all();
  return {database:name,tables:tables.length,integrity:'ok',relationships:'ok'};
}

try{
  if(!['init','check','schema'].includes(command)||args.length&&!(args.length===2&&args[0]==='--dir'&&command!=='schema'))throw new Error('Uso: node scripts/database.mjs init|check [--dir RUTA], o schema.');
  if(process.env.MOKSHA_DB==='mysql'&&command!=='schema')throw new Error('Con MySQL utiliza mysql:init y mysql:check. Este comando administra los archivos SQLite.');
  if(command==='schema'){
    const destination=join(root,'docs','database');mkdirSync(destination,{recursive:true});
    for(const [name,open]of [['business',openDatabase],['access',openAuth]]){
      const db=open(':memory:');
      try{
        const rows=db.prepare("SELECT sql FROM sqlite_schema WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%' ORDER BY CASE type WHEN 'table' THEN 0 WHEN 'index' THEN 1 ELSE 2 END,name").all();
        writeFileSync(join(destination,`${name}.sql`),'-- Esquema SQLite generado desde los módulos del backend. Sin datos ni credenciales.\n-- Referencia: utilizar db:init para instalar con los catálogos iniciales.\nPRAGMA foreign_keys=ON;\n\n'+rows.map(r=>r.sql+';').join('\n\n')+'\n');
      }finally{db.close();}
    }
    console.log('Esquemas generados en docs/database/.');
  }else{
    const directory=resolve(args[1]||process.env.MOKSHA_DATA_DIR||join(root,'data'));
    if(command==='init')mkdirSync(directory,{recursive:true});
    // Comprobar todos los archivos antes de abrir: check nunca crea una base vacía.
    if(command==='check')for(const name of files)if(!existsSync(join(directory,name)))throw new Error(`Falta ${name}. Ejecuta db:init primero.`);
    const reports=[];
    for(const name of files){
      const path=join(directory,name);
      const db=command==='check'?new DatabaseSync(path,{readOnly:true}):name==='access.sqlite'?openAuth(path):openDatabase(path);
      try{
        if(command==='init'&&name==='demo.sqlite'){seedDemo(db);seedClosureExample(db);}
        reports.push(check(db,name));
      }finally{db.close();}
    }
    console.log(JSON.stringify({directory,command,databases:reports},null,2));
    if(command==='init')console.log('Bases listas. Abre el CRM para crear el administrador inicial si aún no existe.');
  }
}catch(error){console.error(error.message);process.exitCode=1;}
