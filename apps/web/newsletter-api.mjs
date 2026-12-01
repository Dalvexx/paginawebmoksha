import {mkdir,readFile,rename,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

const dataFile=process.env.NEWSLETTER_DATA_FILE||fileURLToPath(new URL('./work/newsletter-subscribers.json',import.meta.url));
const emailPattern=/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/u;
let writeQueue=Promise.resolve();

const reply=(res,status,body)=>{
  res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
  res.end(JSON.stringify(body));
};

async function readBody(req){
  let raw='';
  for await(const chunk of req){
    raw+=chunk;
    if(Buffer.byteLength(raw)>8192)throw Object.assign(new Error('PAYLOAD_TOO_LARGE'),{status:413});
  }
  try{return JSON.parse(raw||'{}');}catch{throw Object.assign(new Error('INVALID_JSON'),{status:400});}
}

async function readSubscribers(){
  try{
    const value=JSON.parse(await readFile(dataFile,'utf8'));
    return Array.isArray(value)?value:[];
  }catch(error){
    if(error.code==='ENOENT')return [];
    throw error;
  }
}

async function saveSubscribers(rows){
  await mkdir(path.dirname(dataFile),{recursive:true});
  const temporary=dataFile+'.tmp';
  await writeFile(temporary,JSON.stringify(rows,null,2)+'\n',{encoding:'utf8',mode:0o600});
  await rename(temporary,dataFile);
}

export async function handleNewsletter(req,res){
  if(req.method!=='POST'){
    res.writeHead(405,{'Allow':'POST','Content-Type':'application/json; charset=utf-8'});
    return res.end(JSON.stringify({error:'METHOD_NOT_ALLOWED'}));
  }
  try{
    const body=await readBody(req);
    if(body.website)return reply(res,200,{ok:true,status:'created'});
    const email=String(body.email||'').trim().toLocaleLowerCase('es');
    if(email.length>254||!emailPattern.test(email))return reply(res,400,{error:'INVALID_EMAIL',message:'Escribe un correo electrónico válido.'});
    if(body.consent!==true)return reply(res,400,{error:'CONSENT_REQUIRED',message:'Necesitamos tu autorización para enviarte novedades.'});
    let result;
    writeQueue=writeQueue.then(async()=>{
      const rows=await readSubscribers();
      const existing=rows.find(row=>row.email===email);
      if(existing){
        result={status:200,body:{ok:true,status:'existing'}};
        return;
      }
      rows.push({email,subscribedAt:new Date().toISOString(),source:'home-newsletter',consent:true});
      await saveSubscribers(rows);
      result={status:201,body:{ok:true,status:'created'}};
    });
    await writeQueue;
    return reply(res,result.status,result.body);
  }catch(error){
    if(error.status===413)return reply(res,413,{error:'PAYLOAD_TOO_LARGE',message:'La solicitud es demasiado grande.'});
    if(error.status===400)return reply(res,400,{error:'INVALID_JSON',message:'No pudimos leer la solicitud.'});
    console.error('Newsletter:',error);
    return reply(res,500,{error:'SERVER_ERROR',message:'No pudimos completar el registro. Inténtalo de nuevo.'});
  }
}
