const origin=process.env.MOKSHA_CMR_INTERNAL_URL||'http://127.0.0.1:4310';
const key=process.env.MOKSHA_PLATFORM_SERVICE_KEY||'';
export const siteCookieName=process.env.MOKSHA_WEB_PUBLIC_ORIGIN?'__Host-moksha_site':'moksha_site';
export function siteCookie(token,clear=false,maxAge=8*3600){return `${siteCookieName}=${clear?'':token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${clear?0:maxAge}${process.env.MOKSHA_WEB_PUBLIC_ORIGIN?'; Secure':''}`;}
export function tokenFrom(req){const raw=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(siteCookieName+'='));return raw?.slice(siteCookieName.length+1)||'';}
export async function platform(path,method='GET',body=null,token='',csrf=''){
  if(key.length<32)return {status:503,body:{error:'La conexión interna con el CMR no está configurada.'}};
  try{
    const response=await fetch(origin+'/api/platform/internal/'+path,{method,headers:{'Content-Type':'application/json','x-moksha-platform-key':key,...(token?{'x-moksha-site-session':token}:{}),...(csrf?{'x-moksha-site-csrf':csrf}:{})},body:body===null?undefined:JSON.stringify(body),signal:AbortSignal.timeout(8000)});
    const result=await response.json();return {status:response.status,body:result};
  }catch{return {status:503,body:{error:'No se pudo conectar con el CMR. Inténtalo de nuevo.'}};}
}
export function apiJson(res,status,value){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(value));}
export async function jsonBody(req){let value='';for await(const chunk of req){value+=chunk;if(Buffer.byteLength(value)>2000000)throw Object.assign(new Error('Solicitud demasiado grande.'),{status:413});}try{return JSON.parse(value||'{}');}catch{throw Object.assign(new Error('JSON inválido.'),{status:400});}}
export function validOrigin(req){const allowed=process.env.MOKSHA_WEB_PUBLIC_ORIGIN||`http://${req.headers.host}`;return !req.headers.origin||req.headers.origin===allowed;}
