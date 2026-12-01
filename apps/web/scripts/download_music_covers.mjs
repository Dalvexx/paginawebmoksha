import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';

const resolved=JSON.parse(await readFile('work/music-version-resolved.json','utf8')).resolved;
const urls=[...new Set(Object.values(resolved).map(version=>version.cover).filter(Boolean))];
const dir=path.resolve('work/music-covers-original');
await mkdir(dir,{recursive:true});
const map={};
let next=0;
await Promise.all(Array.from({length:4},async()=>{
  while(next<urls.length){
    const url=urls[next++],name=createHash('sha256').update(url).digest('hex').slice(0,16);
    let response;
    for(let attempt=0;attempt<3;attempt++){
      try{response=await fetch(url,{signal:AbortSignal.timeout(15000)});if(!response.ok)throw Error(String(response.status));break;}
      catch(error){if(attempt===2)throw Error(`${url}: ${error}`);await new Promise(resolve=>setTimeout(resolve,500*(attempt+1)));}
    }
    await writeFile(path.join(dir,name+'.img'),Buffer.from(await response.arrayBuffer()));
    map[url]=name;
  }
}));
await writeFile('work/music-cover-map.json',JSON.stringify(map,null,2)+'\n');
console.log(`Descargadas ${urls.length} portadas únicas.`);
