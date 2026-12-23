export const writers=[{id:'tomas-guarin-calvo',name:'Tomás Guarín C.',url:'/tomas-guarin-calvo'}];
export const tagKey=s=>String(s).normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().trim().replace(/\s+/g,'-');
export const medita='Medita con Moksha';
export const writer=p=>writers.find(w=>w.id===p.author?.id);
export function tags(p){
 const map=new Map();
 for(const s of [...(p.science?['Ciencia']:[]),...(Array.isArray(p.tags)?p.tags:[])]){
  if(typeof s!=='string'||!s.trim())continue;
  const key=tagKey(s);
  map.set(key,key==='medita-con-moksha'?medita:key==='ciencia'?'Ciencia':s.trim().replace(/\s+/g,' '));
 }
 return [...map.values()];
}
export function catalog(items){
 const all=new Map([medita,'Meditación','Ciencia'].map(name=>[tagKey(name),{name,count:0}]));
 for(const p of items)for(const name of tags(p)){
  const key=tagKey(name);
  if(!all.has(key))all.set(key,{name,count:0});
  all.get(key).count++;
 }
 return [...all.values()].sort((a,b)=>a.name.localeCompare(b.name,'es'));
}
export function matches(p,params){
 const id=params.get('autor'),key=params.get('etiqueta');
 return (!id||id===(writer(p)?.id||'moksha'))&&(!key||tags(p).some(s=>tagKey(s)===tagKey(key)));
}
