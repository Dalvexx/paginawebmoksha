-- Esquema SQLite generado desde los módulos del backend. Sin datos ni credenciales.
-- Referencia: utilizar db:init para instalar con los catálogos iniciales.
PRAGMA foreign_keys=ON;

CREATE TABLE activity_log(id INTEGER PRIMARY KEY, actor_id INTEGER, actor_name TEXT NOT NULL, actor_username TEXT NOT NULL, action TEXT NOT NULL, entity TEXT NOT NULL DEFAULT '', entity_id TEXT DEFAULT '', summary TEXT NOT NULL, details TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL, actor_key TEXT NOT NULL DEFAULT '');

CREATE TABLE login_attempts(id INTEGER PRIMARY KEY,username TEXT NOT NULL,address TEXT NOT NULL,created_at INTEGER NOT NULL);

CREATE TABLE sessions(token_hash TEXT PRIMARY KEY,user_id INTEGER REFERENCES users(id),csrf TEXT NOT NULL,created_at INTEGER NOT NULL,last_seen INTEGER NOT NULL,expires_at INTEGER NOT NULL);

CREATE TABLE users(id INTEGER PRIMARY KEY,name TEXT NOT NULL,username TEXT NOT NULL UNIQUE COLLATE NOCASE,password_hash TEXT NOT NULL,password_salt TEXT NOT NULL,role TEXT NOT NULL CHECK(role IN ('admin','operator')),active INTEGER NOT NULL DEFAULT 1,created_at TEXT NOT NULL,audit_key TEXT NOT NULL DEFAULT '');

CREATE INDEX activity_actor ON activity_log(actor_id);

CREATE INDEX activity_date ON activity_log(created_at);

CREATE INDEX attempts_time ON login_attempts(created_at);
