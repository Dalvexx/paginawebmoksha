-- Esquema SQLite generado desde los módulos del backend. Sin datos ni credenciales.
-- Referencia: utilizar db:init para instalar con los catálogos iniciales.
PRAGMA foreign_keys=ON;

CREATE TABLE accounting_entries(id INTEGER PRIMARY KEY,type TEXT NOT NULL CHECK(type IN ('income','expense')),amount INTEGER NOT NULL CHECK(amount>0),date TEXT NOT NULL,method TEXT NOT NULL,responsible TEXT NOT NULL,description TEXT NOT NULL,category TEXT DEFAULT 'Otro',event_id INTEGER REFERENCES events(id),reference TEXT DEFAULT '',status TEXT DEFAULT 'active',actor_name TEXT NOT NULL,actor_key TEXT NOT NULL,created_at TEXT NOT NULL,updated_at TEXT);

CREATE TABLE accounting_revisions(id INTEGER PRIMARY KEY,entry_id INTEGER NOT NULL REFERENCES accounting_entries(id),before_json TEXT NOT NULL,after_json TEXT NOT NULL,reason TEXT NOT NULL,actor_name TEXT NOT NULL,actor_key TEXT NOT NULL,created_at TEXT NOT NULL);

CREATE TABLE activity_catalog(id INTEGER PRIMARY KEY,kind TEXT NOT NULL CHECK(kind IN ('category','technique')),label TEXT NOT NULL UNIQUE COLLATE NOCASE,color TEXT NOT NULL,active INTEGER NOT NULL DEFAULT 1,aliases_json TEXT NOT NULL DEFAULT '[]');

CREATE TABLE activity_log(id INTEGER PRIMARY KEY, actor_id INTEGER, actor_name TEXT NOT NULL, actor_username TEXT NOT NULL, action TEXT NOT NULL, entity TEXT NOT NULL DEFAULT '', entity_id TEXT DEFAULT '', summary TEXT NOT NULL, details TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL, actor_key TEXT NOT NULL DEFAULT '');

CREATE TABLE clients(id INTEGER PRIMARY KEY, name TEXT NOT NULL, cedula TEXT DEFAULT '', phone TEXT DEFAULT '', email TEXT DEFAULT '', birth_date TEXT DEFAULT '', occupation TEXT DEFAULT '', first_contact_date TEXT DEFAULT '', interests TEXT DEFAULT '', observations TEXT DEFAULT '', created_at TEXT DEFAULT CURRENT_TIMESTAMP);

CREATE TABLE closure_issues(id INTEGER PRIMARY KEY,enrollment_id INTEGER NOT NULL REFERENCES enrollments(id),event_id INTEGER NOT NULL REFERENCES events(id),type TEXT NOT NULL,status TEXT DEFAULT 'open',resolution TEXT DEFAULT '',reason TEXT DEFAULT '',created_at TEXT NOT NULL,resolved_at TEXT,UNIQUE(enrollment_id,event_id));

CREATE TABLE contraindication_options(id INTEGER PRIMARY KEY,label TEXT NOT NULL UNIQUE);

CREATE TABLE enrollment_history(id INTEGER PRIMARY KEY,enrollment_id INTEGER NOT NULL REFERENCES enrollments(id),kind TEXT NOT NULL,from_event_id INTEGER REFERENCES events(id),to_event_id INTEGER REFERENCES events(id),before_json TEXT NOT NULL,after_json TEXT NOT NULL,reason TEXT NOT NULL,responsible TEXT DEFAULT '',actor_name TEXT NOT NULL,actor_key TEXT NOT NULL,created_at TEXT NOT NULL);

CREATE TABLE enrollments(id INTEGER PRIMARY KEY, event_id INTEGER NOT NULL REFERENCES events(id), client_id INTEGER NOT NULL REFERENCES clients(id), price INTEGER NOT NULL CHECK(price>=0), attended INTEGER DEFAULT 0, attended_at TEXT, notes TEXT DEFAULT '', contacted INTEGER DEFAULT 0, ticket_id INTEGER REFERENCES tickets(id), base_price INTEGER, price_responsible TEXT DEFAULT '', price_reason TEXT DEFAULT '', status TEXT DEFAULT 'active', removed_at TEXT, removed_reason TEXT DEFAULT '', attendance_status TEXT DEFAULT 'registered', settlement TEXT DEFAULT '', UNIQUE(event_id,client_id));

CREATE TABLE event_templates(id INTEGER PRIMARY KEY,name TEXT NOT NULL,kind TEXT NOT NULL,config_json TEXT NOT NULL,created_at TEXT NOT NULL);

CREATE TABLE events(id INTEGER PRIMARY KEY, title TEXT NOT NULL, category TEXT NOT NULL, activity_type TEXT DEFAULT '', start_time TEXT NOT NULL, end_time TEXT NOT NULL, location TEXT DEFAULT '', address TEXT DEFAULT '', price INTEGER DEFAULT 0 CHECK(price>=0), reservation INTEGER DEFAULT 0 CHECK(reservation>=0), capacity INTEGER NOT NULL CHECK(capacity>0), status TEXT DEFAULT 'Confirmado', notes TEXT DEFAULT '', google_event_id TEXT, legacy_post_id INTEGER, kind TEXT DEFAULT 'event', modality TEXT DEFAULT 'Presencial', description TEXT DEFAULT '', includes TEXT DEFAULT '', recommendations TEXT DEFAULT '', preparation TEXT DEFAULT '', bring TEXT DEFAULT '', activities_json TEXT DEFAULT '[]', facilitators_json TEXT DEFAULT '[]', contraindications_json TEXT DEFAULT '[]', series_id INTEGER, sequence_no INTEGER, is_exception INTEGER DEFAULT 0, locked_at TEXT);

CREATE TABLE facilitators(id INTEGER PRIMARY KEY,name TEXT NOT NULL UNIQUE,bio TEXT DEFAULT '', description TEXT DEFAULT '', contact TEXT DEFAULT '', phone TEXT DEFAULT '', email TEXT DEFAULT '', notes TEXT DEFAULT '');

CREATE TABLE legacy_archive(id INTEGER PRIMARY KEY, imported_at TEXT DEFAULT CURRENT_TIMESTAMP, payload TEXT NOT NULL);

CREATE TABLE monthly_statements(id INTEGER PRIMARY KEY,month TEXT NOT NULL,version INTEGER NOT NULL,snapshot_json TEXT NOT NULL,fingerprint TEXT NOT NULL,opening INTEGER NOT NULL,income INTEGER NOT NULL,expense INTEGER NOT NULL,closing INTEGER NOT NULL,actor_name TEXT NOT NULL,actor_key TEXT NOT NULL,reason TEXT NOT NULL,created_at TEXT NOT NULL,UNIQUE(month,version));

CREATE TABLE participations(id INTEGER PRIMARY KEY, client_id INTEGER REFERENCES clients(id), event_date TEXT, activity_type TEXT, event_name TEXT, notes TEXT);

CREATE TABLE payment_revisions(id INTEGER PRIMARY KEY,payment_id INTEGER NOT NULL REFERENCES payments(id),before_json TEXT NOT NULL,after_json TEXT NOT NULL,reason TEXT NOT NULL,actor_name TEXT NOT NULL,actor_key TEXT NOT NULL,created_at TEXT NOT NULL);

CREATE TABLE payments(id INTEGER PRIMARY KEY, enrollment_id INTEGER NOT NULL REFERENCES enrollments(id), amount INTEGER NOT NULL CHECK(amount>0), date TEXT NOT NULL, method TEXT NOT NULL, note TEXT DEFAULT '', responsible TEXT DEFAULT '', recorded_by TEXT DEFAULT '', recorded_key TEXT DEFAULT '', updated_by TEXT DEFAULT '', updated_at TEXT, event_id_at_payment INTEGER);

CREATE TABLE refunds(id INTEGER PRIMARY KEY,enrollment_id INTEGER NOT NULL REFERENCES enrollments(id),amount INTEGER NOT NULL CHECK(amount>0),date TEXT NOT NULL,method TEXT NOT NULL,responsible TEXT NOT NULL,reason TEXT NOT NULL,actor_name TEXT NOT NULL,actor_key TEXT NOT NULL,event_id_at_refund INTEGER NOT NULL REFERENCES events(id),created_at TEXT NOT NULL);

CREATE TABLE reminders(id INTEGER PRIMARY KEY, client_id INTEGER REFERENCES clients(id), reminder_date TEXT NOT NULL, message TEXT NOT NULL, status TEXT DEFAULT 'pending');

CREATE TABLE session_series(id INTEGER PRIMARY KEY,title TEXT NOT NULL,config_json TEXT NOT NULL,active INTEGER DEFAULT 1,next_date TEXT NOT NULL,next_sequence INTEGER DEFAULT 0,created_at TEXT NOT NULL);

CREATE TABLE settings(key TEXT PRIMARY KEY, value TEXT NOT NULL);

CREATE TABLE tickets(id INTEGER PRIMARY KEY, client_id INTEGER NOT NULL REFERENCES clients(id), activity_type TEXT NOT NULL, total_classes INTEGER NOT NULL, remaining_classes INTEGER NOT NULL, start_date TEXT NOT NULL, expiry_date TEXT NOT NULL, status TEXT DEFAULT 'active');

CREATE INDEX activity_actor ON activity_log(actor_id);

CREATE INDEX activity_date ON activity_log(created_at);

CREATE UNIQUE INDEX client_cedula ON clients(cedula) WHERE cedula<>'';

CREATE UNIQUE INDEX client_email ON clients(email COLLATE NOCASE) WHERE email<>'';

CREATE UNIQUE INDEX series_sequence ON events(series_id,sequence_no) WHERE series_id IS NOT NULL;

CREATE TRIGGER statements_no_delete BEFORE DELETE ON monthly_statements BEGIN SELECT RAISE(ABORT,'Los extractos guardados no se borran.');END;

CREATE TRIGGER statements_no_update BEFORE UPDATE ON monthly_statements BEGIN SELECT RAISE(ABORT,'El extracto guardado se conserva; crea una nueva versión.');END;
