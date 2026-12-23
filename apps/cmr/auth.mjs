import {connectDatabase} from './storage/database.mjs';
import {randomBytes,scrypt,scryptSync,timingSafeEqual,createHash} from 'node:crypto';
import {promisify} from 'node:util';
import {fail,required,transaction} from './db.mjs';
import {ensureAudit,audit} from './audit.mjs';
const derive=promisify(scrypt), costs={N:65536,r:8,p:1,maxmem:128*1024*1024};
const hashToken=t=>createHash('sha256').update(t).digest('hex');
const dummySalt=randomBytes(16).toString('hex');
const dummyHash=scryptSync(randomBytes(32),dummySalt,64,costs).toString('hex');
const publicUser=u=>({id:u.id,name:u.name,username:u.username,role:u.role,active:u.active,created_at:u.created_at,audit_key:u.audit_key});
export function openAuth(path){
  const db=connectDatabase(path);db.exec(`PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,name TEXT NOT NULL,username TEXT NOT NULL UNIQUE COLLATE NOCASE,password_hash TEXT NOT NULL,password_salt TEXT NOT NULL,role TEXT NOT NULL CHECK(role IN ('admin','operator')),active INTEGER NOT NULL DEFAULT 1,created_at TEXT NOT NULL,audit_key TEXT NOT NULL DEFAULT '');
    CREATE TABLE IF NOT EXISTS sessions(token_hash TEXT PRIMARY KEY,user_id INTEGER REFERENCES users(id),csrf TEXT NOT NULL,created_at INTEGER NOT NULL,last_seen INTEGER NOT NULL,expires_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS login_attempts(id INTEGER PRIMARY KEY,username TEXT NOT NULL,address TEXT NOT NULL,created_at INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS attempts_time ON login_attempts(created_at);`);
  if(!db.prepare('PRAGMA table_info(users)').all().some(c=>c.name==='audit_key'))db.exec("ALTER TABLE users ADD COLUMN audit_key TEXT NOT NULL DEFAULT ''");
  for(const u of db.prepare("SELECT id FROM users WHERE audit_key=''").all())db.prepare('UPDATE users SET audit_key=? WHERE id=?').run(randomBytes(16).toString('hex'),u.id);
  ensureAudit(db);return db;
}
export function needsSetup(db){return db.prepare('SELECT COUNT(*) AS n FROM users').get().n===0;}
function validatedProfile(b){
  const name=required(b.name,'Nombre').slice(0,80),username=required(b.username,'Usuario').toLowerCase();
  if(!/^[a-z0-9][a-z0-9._-]{2,39}$/.test(username))fail('El usuario debe tener entre 3 y 40 caracteres: letras, números, punto, guion o guion bajo.');
  if(!['admin','operator'].includes(b.role))fail('Perfil de usuario no válido.');return{name,username,role:b.role};
}
async function passwordHash(password){if(typeof password!=='string'||password.length<10||password.length>128)fail('La contraseña debe tener entre 10 y 128 caracteres.');const salt=randomBytes(16).toString('hex'),hash=(await derive(password,salt,64,costs)).toString('hex');return{salt,hash};}
export async function createUser(db,b,actor=null,setup=false,siteOnly=false,configure=null){
  if(setup&&!needsSetup(db))fail('El administrador inicial ya fue creado.',409);
  const profile=validatedProfile({...b,role:setup?'admin':b.role}),secret=await passwordHash(b.password);
  return transaction(db,()=>{
    if(setup&&!needsSetup(db))fail('El administrador inicial ya fue creado.',409);
    const id=Number(db.prepare('INSERT INTO users(name,username,password_hash,password_salt,role,created_at,audit_key) VALUES(?,?,?,?,?,?,?)').run(profile.name,profile.username,secret.hash,secret.salt,profile.role,new Date().toISOString(),randomBytes(16).toString('hex')).lastInsertRowid);
    if(siteOnly)db.prepare('INSERT INTO site_only(user_id) VALUES(?)').run(id);
    const user=publicUser(db.prepare('SELECT * FROM users WHERE id=?').get(id));
    configure?.(user);
    audit(db,actor||user,setup?'setup_admin':'create_user','user',id,`${setup?'Creó el administrador inicial':'Creó el usuario'} ${user.name} (@${user.username})`,{role:user.role});return user;
  });
}
export async function editUser(db,id,b,actor,configure=null){
  const current=db.prepare('SELECT * FROM users WHERE id=?').get(Number(id));if(!current)fail('Usuario no encontrado.',404);
  if(typeof b.active!=='boolean')fail('Indica si el acceso está activo.');
  const profile=validatedProfile(b),active=b.active?1:0,secret=b.password?await passwordHash(b.password):null;
  return transaction(db,()=>{
    if(current.role==='admin'&&current.active&&(!active||profile.role!=='admin')&&db.prepare("SELECT COUNT(*) n FROM users WHERE active=1 AND role='admin'").get().n<=1)fail('Debe quedar al menos un administrador activo.');
    if(actor.id===current.id&&!active)fail('No puedes desactivar tu propia cuenta.');
    db.prepare('UPDATE users SET name=?,username=?,role=?,active=?,password_hash=?,password_salt=? WHERE id=?').run(profile.name,profile.username,profile.role,active,secret?.hash||current.password_hash,secret?.salt||current.password_salt,current.id);
    if(secret||!active||current.role!==profile.role||current.username!==profile.username){
      db.prepare('DELETE FROM sessions WHERE user_id=?').run(current.id);
      if(db.prepare('PRAGMA table_info(site_sessions)').all().length)
        db.prepare('DELETE FROM site_sessions WHERE user_id=?').run(current.id);
    }
    configure?.(publicUser(db.prepare('SELECT * FROM users WHERE id=?').get(current.id)));
    const changes=['name','username','role','active'].filter(k=>current[k]!==({...profile,active})[k]);if(secret)changes.push('password_reset');
    audit(db,actor,'update_user','user',id,`Actualizó el usuario ${profile.name} (@${profile.username})`,{changes,role:profile.role,active:Boolean(active),sessions_revoked:Boolean(secret||!active||current.role!==profile.role||current.username!==profile.username)});
    return publicUser(db.prepare('SELECT * FROM users WHERE id=?').get(current.id));
  });
}
export function listUsers(db){return db.prepare('SELECT id,name,username,role,active,created_at FROM users ORDER BY name').all();}
export async function login(db,b,address){
  const username=String(b.username||'').trim().toLowerCase().slice(0,64),password=typeof b.password==='string'?b.password:'';
  const now=Date.now();db.prepare('DELETE FROM login_attempts WHERE created_at<?').run(now-15*60*1000);
  const attempts=db.prepare('SELECT COUNT(*) n FROM login_attempts WHERE username=?').get(username).n;
  const addressAttempts=db.prepare('SELECT COUNT(*) n FROM login_attempts WHERE address=?').get(address).n;
  if(attempts>=5||addressAttempts>=25)fail('Demasiados intentos. Espera 15 minutos antes de volver a ingresar.',429);
  const user=db.prepare('SELECT * FROM users WHERE username=?').get(username);
  const hash=await derive(password.slice(0,129),user?.password_salt||dummySalt,64,costs);
  const valid=password.length<=128&&timingSafeEqual(hash,Buffer.from(user?.password_hash||dummyHash,'hex'));
  if(!user||!user.active||!valid){db.prepare('INSERT INTO login_attempts(username,address,created_at) VALUES(?,?,?)').run(username,address,now);audit(db,null,'login_failed','access','',`Intento de acceso fallido para @${username||'(vacío)'}`,{attempted_username:username});fail('Usuario o contraseña incorrectos.',401);}
  return transaction(db,()=>{
    db.prepare('DELETE FROM login_attempts WHERE username=?').run(username);
    db.prepare('DELETE FROM sessions WHERE expires_at<? OR last_seen<?').run(now,now-30*60*1000);
    const token=randomBytes(32).toString('base64url'),csrf=randomBytes(24).toString('base64url');
    db.prepare('INSERT INTO sessions(token_hash,user_id,csrf,created_at,last_seen,expires_at) VALUES(?,?,?,?,?,?)').run(hashToken(token),user.id,csrf,now,now,now+8*60*60*1000);
    audit(db,user,'login','access',user.id,'Ingresó al panel');return {user:publicUser(user),token,csrf};
  });
}
export function session(db,req){
  const token=(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith('moksha_session='))?.slice('moksha_session='.length);
  if(!token||!/^[A-Za-z0-9_-]{43}$/.test(token))return null;
  const row=db.prepare('SELECT s.*,u.id,u.name,u.username,u.role,u.active,u.audit_key,u.created_at AS user_created_at FROM sessions s JOIN users u ON u.id=s.user_id WHERE token_hash=?').get(hashToken(token));
  if(!row)return null;const now=Date.now();
  if(!row.active||row.expires_at<=now||row.last_seen<=now-30*60*1000){transaction(db,()=>{db.prepare('DELETE FROM sessions WHERE token_hash=?').run(row.token_hash);audit(db,row,'session_expired','access',row.user_id,'Su sesión expiró');});return null;}
  if(now-row.last_seen>60_000)db.prepare('UPDATE sessions SET last_seen=? WHERE token_hash=?').run(now,row.token_hash);
  return {user:publicUser({...row,created_at:row.user_created_at}),csrf:row.csrf,token_hash:row.token_hash};
}
export function logout(db,auth){transaction(db,()=>{db.prepare('DELETE FROM sessions WHERE token_hash=?').run(auth.token_hash);audit(db,auth.user,'logout','access',auth.user.id,'Cerró sesión');});}
export function requireAdmin(user){if(user.role!=='admin')fail('Esta función requiere un administrador.',403);}
export function checkCsrf(auth,req){const token=req.headers['x-moksha-csrf'];if(typeof token!=='string'||!/^[A-Za-z0-9_-]{32}$/.test(token)||token.length!==auth.csrf.length||!timingSafeEqual(Buffer.from(token),Buffer.from(auth.csrf)))fail('La sesión no permite esta solicitud. Vuelve a ingresar.',403);}
export function cookie(token,clear=false){return `moksha_session=${clear?'':token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${clear?0:8*60*60}${process.env.MOKSHA_PUBLIC_ORIGIN?'; Secure':''}`;}
