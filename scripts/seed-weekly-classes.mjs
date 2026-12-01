import {fileURLToPath} from 'node:url';
import {resolve,dirname,join} from 'node:path';
import {openDatabase} from '../apps/cmr/db.mjs';
import {saveSeries} from '../apps/cmr/programming.mjs';
import {weeklyClasses} from '../apps/web/dist/data/weekly-defaults.js';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const path=process.env.MOKSHA_DATA_DIR?join(process.env.MOKSHA_DATA_DIR,'moksha.sqlite'):join(root,'.local-data','cmr','moksha.sqlite');
const db=openDatabase(path);
const actor={id:1,name:'Configuración inicial Moksha',username:'sistema',audit_key:'weekly-seed'};
const technique={visualizacion:'Meditación de visualización',matutina:'Meditación de visualización',sonoterapia:'Meditación sonoterapia',mindfulness:'Meditación mindfulness',respiracion:'Meditación técnicas de respiración',conexion:'Meditación mindfulness'};
const service={visualizacion:1,matutina:1,sonoterapia:2,mindfulness:3,respiracion:4,conexion:3};
const now=new Date();
const localDay=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Bogota',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
const firstDate=(weekday,time)=>{const date=new Date(localDay+'T12:00:00Z');date.setUTCDate(date.getUTCDate()+((weekday-date.getUTCDay()+7)%7));if(date.toISOString().slice(0,10)===localDay&&time<=new Intl.DateTimeFormat('en-GB',{timeZone:'America/Bogota',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(now))date.setUTCDate(date.getUTCDate()+7);return date.toISOString().slice(0,10);};
const endTime=(date,start,duration)=>{const end=new Date(`${date}T${start}:00Z`);end.setUTCMinutes(end.getUTCMinutes()+duration);return end.toISOString().slice(0,16);};
try{
  if(db.prepare('SELECT COUNT(*) n FROM session_series').get().n)throw Error('Ya hay programaciones semanales. No se duplicaron.');
  for(const item of weeklyClasses)for(let slot=0;slot<item.startTimes.length;slot++){
    const date=firstDate(item.weekday,item.startTimes[slot]);
    const duration=item.id==='conexion'?150:item.id==='matutina'||item.id==='mindfulness'&&slot===0?120:180;
    saveSeries(db,{kind:'session',title:item.title,category:'Meditación',modality:'Presencial',start_time:`${date}T${item.startTimes[slot]}`,end_time:endTime(date,item.startTimes[slot],duration),price:item.prices[slot],reservation:0,capacity:12,status:'Confirmado',facilitators_json:[1],contraindications_json:[],activities_json:[technique[item.id]],service_id:service[item.id],use_service_price:false,description:item.description,includes:'Práctica guiada\nEspacio de integración',preparation:'Ven con ropa cómoda y agua.',recommendations:'El equipo confirmará los detalles de tu participación.',bring:'Ropa cómoda y agua.',web_class_id:item.id,web_image:item.image,web_benefit:item.benefit,web_promotion:item.promotions?.[slot]||''},null,now,actor);
  }
  console.log(JSON.stringify({series:db.prepare('SELECT COUNT(*) n FROM session_series').get().n,events:db.prepare('SELECT COUNT(*) n FROM events').get().n}));
}finally{db.close();}
