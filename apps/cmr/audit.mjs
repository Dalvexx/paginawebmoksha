export function ensureAudit(db){
  db.exec(`CREATE TABLE IF NOT EXISTS activity_log(id INTEGER PRIMARY KEY, actor_id INTEGER, actor_name TEXT NOT NULL, actor_username TEXT NOT NULL, action TEXT NOT NULL, entity TEXT NOT NULL DEFAULT '', entity_id TEXT DEFAULT '', summary TEXT NOT NULL, details TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL, actor_key TEXT NOT NULL DEFAULT '');
    CREATE INDEX IF NOT EXISTS activity_date ON activity_log(created_at);
    CREATE INDEX IF NOT EXISTS activity_actor ON activity_log(actor_id);`);
  if(!db.prepare('PRAGMA table_info(activity_log)').all().some(c=>c.name==='actor_key'))db.exec("ALTER TABLE activity_log ADD COLUMN actor_key TEXT NOT NULL DEFAULT ''");
}
export function audit(db,user,action,entity,entityId,summary,details={}){
  // Sólo detalles seleccionados por el servidor. Nunca contraseñas, hashes ni tokens.
  return Number(db.prepare('INSERT INTO activity_log(actor_id,actor_name,actor_username,action,entity,entity_id,summary,details,created_at,actor_key) VALUES(?,?,?,?,?,?,?,?,?,?)').run(user?.id??null,user?.name||'Sin sesión',user?.username||'',action,entity,String(entityId??''),summary,JSON.stringify(details),new Date().toISOString(),user?.audit_key||'').lastInsertRowid);
}
