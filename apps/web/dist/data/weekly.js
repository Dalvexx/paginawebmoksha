import {weeklyFromCmr} from '../cmr-data.js';
export const weeklyClasses=[];
if(typeof window!=='undefined'){
 try{const r=await fetch('/api/v1/weekly',{cache:'no-store'});if(r.ok)weeklyClasses.push(...weeklyFromCmr((await r.json()).data||[]));}catch{}
}
export let weeklyStartingPrice=0;
export function setWeekly(items){weeklyClasses.splice(0,weeklyClasses.length,...items);weeklyStartingPrice=items.length?Math.min(...items.flatMap(x=>x.prices)):0;}
