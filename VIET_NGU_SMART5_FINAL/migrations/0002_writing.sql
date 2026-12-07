-- Migration 0002: Writing prompts and student submissions for Thi Dinh practice
CREATE TABLE IF NOT EXISTS writing_prompts (
  id TEXT PRIMARY KEY,
  topic TEXT NOT NULL,
  prompt TEXT NOT NULL,
  rubric TEXT NOT NULL,
  total_points INTEGER NOT NULL DEFAULT 60,
  origin TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS writing_submissions (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL,
  prompt_id TEXT NOT NULL,
  content TEXT NOT NULL,
  score INTEGER,
  teacher_feedback TEXT,
  graded_by TEXT,
  status TEXT NOT NULL DEFAULT 'submitted' CHECK(status IN ('submitted', 'graded')),
  submitted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  graded_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_writing_student ON writing_submissions(student_id, submitted_at);
