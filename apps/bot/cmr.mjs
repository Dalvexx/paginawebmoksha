// Cliente de la API interna del CMR (llave de servicio). Usa node:http para poder fijar el Host,
// porque el CMR solo acepta su propio host aunque se le hable por la red interna de Docker.
import http from 'node:http';
import https from 'node:https';

export function cmrClient({url,host,key}){
  function call(pathname,method='GET',body=null){
    const target=new URL('/api/platform/internal/'+pathname,url);
    const payload=body===null?null:JSON.stringify(body);
    const lib=target.protocol==='https:'?https:http;
    return new Promise((resolve,reject)=>{
      const req=lib.request(target,{method,timeout:15000,headers:{'Content-Type':'application/json','x-moksha-platform-key':key,...(host?{Host:host}:{}),...(payload?{'Content-Length':Buffer.byteLength(payload)}:{})}},res=>{
        let raw='';res.setEncoding('utf8');res.on('data',c=>raw+=c);
        res.on('end',()=>{let data;try{data=JSON.parse(raw||'{}');}catch{data={error:raw.slice(0,200)}}resolve({status:res.statusCode,data});});
      });
      req.on('timeout',()=>req.destroy(new Error('El CMR no respondió a tiempo.')));
      req.on('error',reject);
      if(payload)req.write(payload);req.end();
    });
  }
  return {
    async weekly(){const r=await call('weekly');if(r.status!==200)throw new Error(r.data.error||'CMR '+r.status);return r.data.data||[];},
    async events(){const r=await call('events');if(r.status!==200)throw new Error(r.data.error||'CMR '+r.status);return r.data.data||[];},
    async client(phone){const r=await call('bot/client?phone='+encodeURIComponent(phone));return r.status===200?r.data.client:null;},
    async reserve(eventId,participants){return call('bot/events/'+Number(eventId)+'/reservations','POST',{participants});}
  };
}
