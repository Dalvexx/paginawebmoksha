import {transaction,fail,required} from './db.mjs';
import {audit} from './audit.mjs';
const local=now=>new Date(now.getTime()-5*3600000).toISOString().slice(0,16);
export const removedEvent=(db,id)=>!!db.prepare('SELECT value FROM settings WHERE key=?').get('removedEvent:'+id);
export function removeEvent(db,id,b,actor,now=new Date()){
  return transaction(db,()=>{
    const e=db.prepare('SELECT * FROM events WHERE id=?').get(Number(id));if(!e)fail('Encuentro no encontrado.',404);
    if(e.series_id)fail('Esta fecha pertenece a una programación semanal. Pausa la programación o cancela únicamente esta fecha.');
    if(e.start_time<=local(now)||e.locked_at||e.status==='Finalizado')fail('Los encuentros pasados o cerrados se conservan en el historial y no se pueden eliminar.',409);
    if(db.prepare('SELECT id FROM enrollments WHERE event_id=?').get(e.id)||db.prepare('SELECT id FROM payments WHERE event_id_at_payment=?').get(e.id)||db.prepare('SELECT id FROM refunds WHERE event_id_at_refund=?').get(e.id)||db.prepare('SELECT id FROM accounting_entries WHERE event_id=?').get(e.id)||db.prepare('SELECT id FROM enrollment_history WHERE from_event_id=? OR to_event_id=?').get(e.id,e.id))fail('Este encuentro tiene inscripciones o movimientos. Puedes cancelarlo desde Editar; sus datos deben conservarse.',409);
    if(removedEvent(db,e.id))fail('El encuentro ya fue eliminado.',409);
    const reason=required(b.reason,'Motivo de eliminación');
    // Cancelación lógica: permite retirar también la copia de Google sin perder auditoría.
    db.prepare("UPDATE events SET status='Cancelado' WHERE id=?").run(e.id);
    db.prepare('INSERT INTO settings(key,value) VALUES(?,?)').run('removedEvent:'+e.id,JSON.stringify({at:now.toISOString(),reason}));
    audit(db,actor,'remove_event','event',e.id,'Eliminó el encuentro '+e.title,{before:e,reason});return {id:e.id};
  });
}
export function setSeriesActive(db,id,b,actor,now=new Date()){
  return transaction(db,()=>{
    const s=db.prepare('SELECT * FROM session_series WHERE id=?').get(Number(id));if(!s)fail('Programación no encontrada.',404);
    const active=b.active===true;if(active===!!s.active)fail(active?'La programación ya está activa.':'La programación ya está pausada.',409);
    const reason=required(b.reason,'Motivo'),key='pausedSeries:'+s.id,stamp=local(now);
    let changed=[];
    if(!active){
      changed=db.prepare("SELECT * FROM events WHERE series_id=? AND start_time>? AND locked_at IS NULL AND status NOT IN ('Cancelado','Finalizado')").all(s.id,stamp);
      for(const e of changed){db.prepare("UPDATE events SET status='Cancelado' WHERE id=?").run(e.id);audit(db,actor,'pause_session_date','event',e.id,'Pausó la próxima fecha de '+s.title,{before:e,reason});}
      const existing=db.prepare('SELECT value FROM settings WHERE key=?').get(key);
      const value=JSON.stringify(changed.map(e=>({id:e.id,status:e.status})));
      if(existing)db.prepare('UPDATE settings SET value=? WHERE key=?').run(value,key);else db.prepare('INSERT INTO settings(key,value) VALUES(?,?)').run(key,value);
    }else{
      const saved=JSON.parse(db.prepare('SELECT value FROM settings WHERE key=?').get(key)?.value||'[]');
      for(const entry of saved){const e=db.prepare('SELECT * FROM events WHERE id=?').get(entry.id);if(!e||e.start_time<=stamp||e.locked_at||e.status!=='Cancelado')continue;db.prepare('UPDATE events SET status=? WHERE id=?').run(entry.status,e.id);changed.push(e);audit(db,actor,'resume_session_date','event',e.id,'Reanudó la próxima fecha de '+s.title,{before:e,reason});}
      // No generar fechas del intervalo durante el cual estuvo pausada.
      const c=JSON.parse(s.config_json);let date=s.next_date,sequence=s.next_sequence;
      while(date+'T'+c.start_time.slice(11)<=stamp){date=new Date(Date.parse(date+'T12:00:00Z')+7*86400000).toISOString().slice(0,10);sequence++;}
      db.prepare('UPDATE session_series SET next_date=?,next_sequence=? WHERE id=?').run(date,sequence,s.id);
      db.prepare('DELETE FROM settings WHERE key=?').run(key);
    }
    db.prepare('UPDATE session_series SET active=? WHERE id=?').run(active?1:0,s.id);
    audit(db,actor,active?'resume_series':'pause_series','series',s.id,(active?'Reanudó ':'Pausó ')+s.title,{reason,dates:changed.map(e=>e.id)});
    return {id:s.id,active,affected:changed.length};
  });
}
