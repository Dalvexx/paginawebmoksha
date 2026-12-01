import {openDatabase} from '../apps/cmr/db.mjs';
import {services,saveService,putDocument} from '../apps/cmr/services.mjs';
import {saveSeries} from '../apps/cmr/programming.mjs';
const db=openDatabase(process.env.MOKSHA_DATA_DIR?process.env.MOKSHA_DATA_DIR+'/moksha.sqlite':'.local-data/cmr/moksha.sqlite');
const actor={id:1,name:'Configuración Moksha',username:'sistema',audit_key:'weekly-sync'};
try{
  for(const series of db.prepare('SELECT * FROM session_series').all()){
    const config=JSON.parse(series.config_json);if(!config.web_class_id)continue;
    const promo=config.web_promotion==='2x1';
    const name=config.title+(config.web_class_id==='mindfulness'?(promo?' · tarde 2×1':' · mañana'):'');
    const match=services(db).find(s=>s.name===name);
    const id=saveService(db,{name,price:config.price,people:promo?2:1,technique:JSON.parse(config.activities_json)[0]||'',active:true},match?.id,actor);
    saveSeries(db,{...config,service_id:id,use_service_price:true},series.id,new Date(),actor);
  }
  // Retire duplicate legacy offers only when no weekly series uses them.
  const used=new Set(db.prepare('SELECT config_json FROM session_series').all().map(s=>JSON.parse(s.config_json).service_id));
  for(const service of services(db))if(!used.has(service.id)&&service.active)saveService(db,{active:false},service.id,actor);
  console.log(JSON.stringify({services:services(db).filter(s=>s.active).map(s=>({name:s.name,price:s.price,people:s.people}))}));
}finally{db.close();}
