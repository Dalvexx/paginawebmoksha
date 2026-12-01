import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,dirname,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomBytes} from 'node:crypto';
import http from 'node:http';
import {mysqlConfig} from '../storage/config.mjs';

const root=dirname(dirname(fileURLToPath(import.meta.url)));
function child(file,env,input=''){
  return new Promise((done,reject)=>{const p=spawn(process.execPath,[join(root,file)],{env,stdio:['pipe','pipe','pipe']});let out='',err='';p.stdout.on('data',c=>out+=c);p.stderr.on('data',c=>err+=c);p.on('error',reject);p.on('exit',code=>code===0?done(out):reject(new Error(err||out||`Proceso terminó con código ${code}`)));p.stdin.end(input);});
}
function request(path,method='GET',headers={},body=''){
  return new Promise((done,reject)=>{const req=http.request({hostname:'127.0.0.1',port:4315,path,method,headers},res=>{let text='';res.on('data',chunk=>text+=chunk);res.on('end',()=>done({status:res.statusCode,headers:res.headers,body:text}));});req.on('error',reject);req.end(body);});
}
test('dominio HTTPS, origen, cuenta inicial privada y cookie segura',async t=>{
  const data=await mkdtemp(join(tmpdir(),'moksha-vps-tests-'));
  const env={...process.env,MOKSHA_DB:'sqlite',PORT:'4315',MOKSHA_DATA_DIR:data,MOKSHA_PUBLIC_ORIGIN:'https://crm.mokshauniversal.com',MOKSHA_SETUP_DISABLED:'1'};
  const server=spawn(process.execPath,[join(root,'server.mjs')],{env,stdio:'ignore'});
  t.after(async()=>{if(server.exitCode===null){const ended=new Promise(r=>server.once('exit',r));server.kill('SIGTERM');await ended;}if(!resolve(data).startsWith(resolve(tmpdir())+sep))throw new Error('Destino temporal inesperado.');await rm(data,{recursive:true,force:true});});
  const base='http://127.0.0.1:4315';
  for(let i=0;i<80;i++){try{if((await fetch(base+'/api/health')).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));if(i===79)throw new Error('No inició el servidor.');}
  assert.equal((await request('/api/health','GET',{Host:'otro.example'})).status,403);
  assert.equal((await request('/api/health','GET',{Host:'crm.mokshauniversal.com',Origin:'https://otro.example'})).status,403);
  assert.equal((await request('/api/health','GET',{Host:'crm.mokshauniversal.com',Origin:'https://crm.mokshauniversal.com'})).status,200);
  const headers={Host:'crm.mokshauniversal.com',Origin:'https://crm.mokshauniversal.com','Content-Type':'application/json','x-moksha-request':'local'};
  assert.equal((await request('/api/auth/setup','POST',headers,JSON.stringify({name:'Intruso',username:'intruso',password:'demasiado-secreta'}))).status,403);
  const password=randomBytes(20).toString('base64url');
  await child('scripts/vps-admin.mjs',env,`Admin VPS\nadmin-vps\n${password}\n`);
  const login=await request('/api/auth/login','POST',headers,JSON.stringify({username:'admin-vps',password}));
  assert.equal(login.status,200);
  assert.match(login.headers['set-cookie'][0],/; Secure/);
  const authenticated={...headers,Cookie:login.headers['set-cookie'][0].split(';')[0],'x-moksha-csrf':JSON.parse(login.body).csrf};
  const status=await request('/api/google/status','GET',authenticated);
  assert.equal(status.status,200);
  assert.equal(JSON.parse(status.body).redirectUri,'https://crm.mokshauniversal.com/api/google/callback');
  const config={clientId:'test-only.apps.googleusercontent.com',clientSecret:'synthetic-client-secret',redirectUri:'https://crm.mokshauniversal.com/api/google/callback'};
  assert.equal((await request('/api/google/config','POST',authenticated,JSON.stringify(config))).status,200);
  assert.equal((await request('/api/google/config','POST',authenticated,JSON.stringify({...config,redirectUri:'http://127.0.0.1:4315/api/google/callback'}))).status,400);
});
test('MySQL acepta contraseñas desde archivo privado',async t=>{
  const data=await mkdtemp(join(tmpdir(),'moksha-vps-secret-'));t.after(()=>rm(data,{recursive:true,force:true}));
  const path=join(data,'mysql-password');await writeFile(path,'secreto-de-prueba\n');
  const before={...process.env};
  try{delete process.env.MYSQL_PASSWORD;process.env.MYSQL_PASSWORD_FILE=path;process.env.MYSQL_DATABASE='moksha_test';process.env.MYSQL_USER='moksha_test';assert.equal(mysqlConfig().password,'secreto-de-prueba');}
  finally{for(const key of ['MYSQL_PASSWORD','MYSQL_PASSWORD_FILE','MYSQL_DATABASE','MYSQL_USER']){if(before[key]===undefined)delete process.env[key];else process.env[key]=before[key];}}
});
