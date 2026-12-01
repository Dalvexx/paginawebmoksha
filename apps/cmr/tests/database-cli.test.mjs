import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,existsSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {DatabaseSync} from 'node:sqlite';

const root=dirname(dirname(fileURLToPath(import.meta.url)));
test('instalación de bases repetible, conserva datos y comprueba sin crear archivos faltantes',t=>{
  const directory=mkdtempSync(join(tmpdir(),'moksha-db-cli-'));
  t.after(()=>{if(!resolve(directory).startsWith(resolve(tmpdir())+sep))throw new Error('Ruta temporal inesperada');rmSync(directory,{recursive:true,force:true});});
  const run=(command,path=directory)=>spawnSync(process.execPath,[join(root,'scripts/database.mjs'),command,'--dir',path],{encoding:'utf8'});
  const missing=join(directory,'missing');
  assert.equal(run('check',missing).status,1);assert.equal(existsSync(missing),false);
  let result=run('init');assert.equal(result.status,0,result.stderr);
  let db=new DatabaseSync(join(directory,'moksha.sqlite'));
  assert.equal(db.prepare('SELECT COUNT(*) n FROM clients').get().n,0);
  db.prepare('INSERT INTO clients(name,cedula) VALUES(?,?)').run('Prueba de persistencia','TEST-CLI-1');db.close();
  result=run('init');assert.equal(result.status,0,result.stderr);
  db=new DatabaseSync(join(directory,'moksha.sqlite'));
  assert.equal(db.prepare('SELECT COUNT(*) n FROM clients').get().n,1);db.close();
  result=run('check');assert.equal(result.status,0,result.stderr);
  assert.equal(JSON.parse(result.stdout).databases.length,3);
});

test('los esquemas de entrega se pueden importar sin datos ni cuentas predefinidas',()=>{
  for(const [name,table]of [['business','clients'],['access','users']]){
    const db=new DatabaseSync(':memory:');
    try{
      db.exec(readFileSync(join(root,'docs','database',name+'.sql'),'utf8'));
      assert.equal(db.prepare(`SELECT COUNT(*) n FROM ${table}`).get().n,0);
      assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);
    }finally{db.close();}
  }
});
