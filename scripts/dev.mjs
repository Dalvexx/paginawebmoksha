import {spawn} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import {mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname,resolve,join} from 'node:path';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const data=join(root,'.local-data','cmr');mkdirSync(data,{recursive:true});
const key=randomBytes(32).toString('hex');
const env={...process.env,MOKSHA_PLATFORM_SERVICE_KEY:key,MOKSHA_DB:'sqlite',MOKSHA_DATA_DIR:data,MOKSHA_CMR_INTERNAL_URL:'http://127.0.0.1:4310'};
const apps=[['CMR',join(root,'apps','cmr'),4310],['WEB',join(root,'apps','web'),4174],['Acceso anterior',root,4173]].map(([name,cwd,port])=>({name,port,child:spawn(process.execPath,[port===4173?'scripts/legacy-web.mjs':'server.mjs'],{cwd,env:{...env,PORT:String(port)},stdio:'inherit'})}));
console.log('Web integrada: http://127.0.0.1:4174 · CMR: http://127.0.0.1:4310');
for(const {name,port,child} of apps)child.on('exit',code=>{
  if(port===4173)return;
  console.log(`${name} terminó (${code}).`);
  for(const item of apps)if(item.child!==child&&!item.child.killed)item.child.kill();
});
process.on('SIGINT',()=>apps.forEach(({child})=>child.kill()));
