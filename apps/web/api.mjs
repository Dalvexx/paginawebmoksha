import {publicEvents,filterEvents,demoEvents} from './dist/repository.js';
const allowed=new Set(['organization','facilitator','technique','modality','format','from','to','page','page_size','sort']);
const dateValid=x=>/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
export function queryEvents(params,{demo=false}={}){
 const error=(field,message)=>({status:400,body:{error:{code:'INVALID_QUERY',field,message}}});
 for(const [key] of params)if(!allowed.has(key))return error(key,'Filtro no reconocido.');
 for(const key of allowed)if(params.getAll(key).length>1)return error(key,'No se permiten parámetros repetidos.');
 const q=Object.fromEntries(params);for(const field of ['from','to'])if(q[field]&&!dateValid(q[field]))return error(field,'Usa una fecha válida YYYY-MM-DD.');
 if(q.from&&q.to&&q.from>q.to)return error('from','El inicio debe ser anterior o igual al final.');
 for(const key of ['page','page_size'])if(q[key]&&!/^[1-9]\d*$/.test(q[key]))return error(key,'Debe ser un entero positivo.');
 const page=Number(q.page||1),size=Number(q.page_size||20);if(!Number.isSafeInteger(page)||!Number.isSafeInteger(size)||size>100)return error('page_size','Paginación inválida. El tamaño máximo es 100.');
 if(q.sort&&!['starts_at','-starts_at'].includes(q.sort))return error('sort','Usa starts_at o -starts_at.');
 if(q.modality&&!['presencial','virtual','hibrida'].includes(q.modality))return error('modality','Modalidad no válida.');
 if(q.format&&!['sesion','taller','retiro','seminario','otro'].includes(q.format))return error('format','Formato no válido.');
 if(q.organization==='moksha')q.organization='org-moksha';
 let rows=filterEvents(q,demo?demoEvents:publicEvents());if(q.sort==='-starts_at')rows=[...rows].reverse();const data=rows.slice((page-1)*size,page*size).map(e=>({id:e.id,slug:e.slug,title:e.title,summary:e.summary,organization_id:e.organizationId,main_facilitator_id:e.mainProfileId,additional_facilitator_ids:e.additionalProfileIds,technique_id:e.techniqueId,secondary_technique_ids:e.secondaryTechniqueIds,experience_id:e.experienceId,starts_at:e.startsAt,ends_at:e.endsAt,timezone:e.timezone,modality:e.modality,format:e.format,location:e.location,price_cop:e.priceCOP,price_type:e.priceType,status:e.status,demo:e.demo}));
 return {status:200,body:{data,meta:{page,page_size:size,total:rows.length,total_pages:Math.ceil(rows.length/size),sort:q.sort||'starts_at',timezone:'America/Bogota',demo}}};
}
