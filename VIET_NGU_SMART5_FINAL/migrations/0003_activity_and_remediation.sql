CREATE TABLE IF NOT EXISTS student_activity_logs (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  classroom_id TEXT,
  session_id TEXT,
  activity_type TEXT NOT NULL,
  module_name TEXT NOT NULL,
  topic TEXT NOT NULL DEFAULT 'all',
  qtype TEXT NOT NULL DEFAULT 'all',
  round_label TEXT NOT NULL DEFAULT 'Trường',
  detail_text TEXT NOT NULL DEFAULT '',
  score INTEGER,
  max_score INTEGER,
  duration_seconds INTEGER NOT NULL DEFAULT 0,
  started_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ended_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_activity_student ON student_activity_logs(student_id, started_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_class ON student_activity_logs(classroom_id, started_at DESC);

CREATE TABLE IF NOT EXISTS teacher_remediation_notes (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  teacher_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  session_id TEXT,
  question_id TEXT,
  teacher_note TEXT NOT NULL,
  resolved INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_remediation_student ON teacher_remediation_notes(student_id, created_at DESC);
