-- Migration 0001: Core tables for Viet Ngu Smart 5 V4.0
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('admin', 'teacher', 'student')),
  password_salt TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  class_id TEXT,
  created_by TEXT,
  force_password_change INTEGER NOT NULL DEFAULT 0,
  failed_logins INTEGER NOT NULL DEFAULT 0,
  locked_until TEXT,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS auth_sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS classrooms (
  id TEXT PRIMARY KEY,
  teacher_id TEXT NOT NULL,
  name TEXT NOT NULL,
  school_name TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS assignments (
  id TEXT PRIMARY KEY,
  classroom_id TEXT NOT NULL,
  teacher_id TEXT NOT NULL,
  title TEXT NOT NULL,
  topic TEXT NOT NULL DEFAULT 'all',
  qtype TEXT NOT NULL DEFAULT 'all',
  mode TEXT NOT NULL DEFAULT 'practice',
  round_label TEXT NOT NULL DEFAULT 'Trường',
  question_count INTEGER NOT NULL DEFAULT 10,
  duration_seconds INTEGER NOT NULL DEFAULT 0,
  due_at TEXT,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS question_bank (
  id TEXT PRIMARY KEY,
  qtype TEXT NOT NULL CHECK(qtype IN ('mcq', 'fill', 'match', 'order', 'classify', 'choose')),
  topic TEXT NOT NULL,
  level INTEGER NOT NULL DEFAULT 1,
  grade INTEGER NOT NULL DEFAULT 5,
  payload TEXT NOT NULL,
  origin TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL DEFAULT '',
  rights_status TEXT NOT NULL DEFAULT 'review_required',
  review_note TEXT NOT NULL DEFAULT '',
  active INTEGER NOT NULL DEFAULT 1,
  revision INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS bank_meta (
  id INTEGER PRIMARY KEY CHECK(id = 1),
  version INTEGER NOT NULL DEFAULT 4,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT OR IGNORE INTO bank_meta(id, version) VALUES (1, 4);

CREATE TABLE IF NOT EXISTS practice_sessions (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL,
  classroom_id TEXT NOT NULL DEFAULT '',
  assignment_id TEXT,
  mode TEXT NOT NULL DEFAULT 'practice',
  round_label TEXT NOT NULL DEFAULT 'Trường',
  topic TEXT NOT NULL DEFAULT 'all',
  qtype TEXT NOT NULL DEFAULT 'all',
  question_count INTEGER NOT NULL,
  duration_seconds INTEGER NOT NULL DEFAULT 0,
  current_index INTEGER NOT NULL DEFAULT 0,
  score INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK(status IN ('in_progress', 'finished')),
  questions_snapshot TEXT NOT NULL,
  started_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at TEXT,
  finished_at TEXT,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS practice_answers (
  session_id TEXT NOT NULL,
  q_index INTEGER NOT NULL,
  question_id TEXT NOT NULL,
  qtype TEXT NOT NULL,
  topic TEXT NOT NULL,
  response_json TEXT NOT NULL,
  correct INTEGER NOT NULL DEFAULT 0,
  points INTEGER NOT NULL DEFAULT 0,
  answered_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (session_id, q_index)
);

CREATE TABLE IF NOT EXISTS action_audit (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  actor_id TEXT,
  action TEXT NOT NULL,
  target_id TEXT,
  details TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_qbank_type_topic ON question_bank(active, qtype, topic, level);
CREATE INDEX IF NOT EXISTS idx_sessions_student ON practice_sessions(student_id, status, updated_at);
CREATE INDEX IF NOT EXISTS idx_answers_session ON practice_answers(session_id, q_index);
