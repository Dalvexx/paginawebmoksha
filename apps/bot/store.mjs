// Memoria del bot: historial por contacto y mensajes ya procesados (SQLite integrado en Node).
import {DatabaseSync} from 'node:sqlite';
import {mkdirSync} from 'node:fs';
import path from 'node:path';

export function openStore(dir){
  let file=':memory:';
  if(dir!==':memory:'){mkdirSync(dir,{recursive:true});file=path.join(dir,'bot.sqlite');}
  const db=new DatabaseSync(file);
  db.exec(`PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS messages(id INTEGER PRIMARY KEY,phone TEXT NOT NULL,entry TEXT NOT NULL,created_at TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS messages_phone ON messages(phone,id);
    CREATE TABLE IF NOT EXISTS processed(message_id TEXT PRIMARY KEY,created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS contacts(phone TEXT PRIMARY KEY,push_name TEXT DEFAULT '',opted_out INTEGER NOT NULL DEFAULT 0,updated_at TEXT NOT NULL);`);
  const now=()=>new Date().toISOString();
  return {
    db,
    // true si el mensaje es nuevo (Evolution a veces reenvía el mismo evento).
    claim(messageId){if(!messageId)return true;try{db.prepare('INSERT INTO processed(message_id,created_at) VALUES(?,?)').run(messageId,now());return true;}catch{return false;}},
    append(phone,entry){db.prepare('INSERT INTO messages(phone,entry,created_at) VALUES(?,?,?)').run(phone,JSON.stringify(entry),now());},
    // Últimas entradas, empezando siempre en un mensaje del usuario (nunca a mitad de una llamada a herramienta).
    history(phone,limit=40){
      const rows=db.prepare('SELECT entry FROM messages WHERE phone=? ORDER BY id DESC LIMIT ?').all(phone,limit).reverse().map(r=>JSON.parse(r.entry));
      const start=rows.findIndex(e=>e.role==='user');
      return start<0?[]:rows.slice(start);
    },
    touchContact(phone,pushName=''){db.prepare('INSERT INTO contacts(phone,push_name,updated_at) VALUES(?,?,?) ON CONFLICT(phone) DO UPDATE SET push_name=excluded.push_name,updated_at=excluded.updated_at').run(phone,String(pushName||'').slice(0,80),now());},
    setOptOut(phone,value){db.prepare('UPDATE contacts SET opted_out=?,updated_at=? WHERE phone=?').run(value?1:0,now(),phone);},
    reset(phone){db.prepare('DELETE FROM messages WHERE phone=?').run(phone);},
    prune(days=30){const cutoff=new Date(Date.now()-days*864e5).toISOString();db.prepare('DELETE FROM processed WHERE created_at<?').run(cutoff);}
  };
}
