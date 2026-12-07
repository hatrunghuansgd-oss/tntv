import express, { Request, Response } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createServer as createViteServer } from 'vite';

const PORT = Number(process.env.PORT) || 3000;
const ROOT_DIR = process.cwd();
const VN5_DIR = path.join(ROOT_DIR, 'VIET_NGU_SMART5_FINAL');
const DB_PATH = path.join(VN5_DIR, 'data', 'viet_ngu_smart5.sqlite');

const TYPES = ['mcq', 'fill', 'match', 'order', 'classify', 'choose'] as const;
const SESSION_COOKIE = 'vn5_session';
const SESSION_DAYS = 14;

// Level distribution weights for each Trạng Nguyên round (Level 1 = Trường, Level 2 = Xã/Phường, Level 3 = Tỉnh & Quốc gia)
const ROUND_WEIGHTS: Record<string, [number, number, number]> = {
  'Tự do': [0.75, 0.25, 0.0],
  'Điều kiện': [0.6, 0.35, 0.05],
  'Trường': [0.45, 0.45, 0.1],
  'Xã': [0.2, 0.55, 0.25],
  'Tỉnh': [0.05, 0.45, 0.5],
  'Quốc gia': [0.0, 0.25, 0.75],
};

const GAME_TITLES: Record<string, string> = {
  all: 'Đấu trường Tổng hợp 6 Phần chơi',
  classify: 'Chuột Vàng Tài Ba (Phân loại giỏ)',
  match: 'Mèo Con Nhanh Nhẹn (Ghép cặp 10 ô)',
  order: 'Trâu Vàng Uyên Bác (Sắp xếp câu & thơ)',
  fill: 'Điền Khuyết & Giải Đố Chữ',
  choose: 'Chọn Từ Ngữ Cảnh',
  mcq: 'Trắc Nghiệm Tinh Hoa',
};

function hashPasswordSync(password: string, saltHex: string): string {
  const salt = Buffer.from(saltHex, 'hex');
  return crypto.scryptSync(password, salt, 32).toString('hex');
}

function makePasswordSync(password: string): { salt: string; hash: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  return { salt, hash: hashPasswordSync(password, salt) };
}

function verifyPasswordSync(password: string, saltHex: string, storedHashHex: string): boolean {
  if (!saltHex || !storedHashHex) return false;
  try {
    const computed = Buffer.from(hashPasswordSync(password, saltHex), 'hex');
    const stored = Buffer.from(storedHashHex, 'hex');
    if (computed.length === stored.length && crypto.timingSafeEqual(computed, stored)) {
      return true;
    }
    // Legacy PBKDF2 compatibility for previously seeded DB rows
    const legacy = crypto
      .pbkdf2Sync(password, Buffer.from(saltHex, 'hex'), 100000, 32, 'sha256');
    return legacy.length === stored.length && crypto.timingSafeEqual(legacy, stored);
  } catch {
    return false;
  }
}

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function newId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, '')}`;
}

export function normalizeVietnameseFill(value: unknown): string {
  let s = String(value ?? '')
    .normalize('NFC')
    .trim()
    .toLocaleLowerCase('vi-VN')
    .replace(/^[.,!?;:"'“”‘’()[\]\s]+|[.,!?;:"'“”‘’()[\]\s]+$/g, '')
    .replace(/\s+/g, ' ');

  const toneMap: Record<string, string> = {
    'oà': 'òa', 'oá': 'óa', 'oả': 'ỏa', 'oã': 'õa', 'oạ': 'ọa',
    'oè': 'òe', 'oé': 'óe', 'oẻ': 'ỏe', 'oẽ': 'õe', 'oẹ': 'ọe',
    'uỳ': 'ùy', 'uý': 'úy', 'uỷ': 'ủy', 'uỹ': 'ũy', 'uỵ': 'ụy',
  };
  for (const [oldTone, newTone] of Object.entries(toneMap)) {
    s = s.replaceAll(oldTone, newTone);
  }
  return s;
}

function randomShuffle<T>(arr: T[]): T[] {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

interface QuestionRow {
  id: string;
  qtype: string;
  topic: string;
  level: number;
  payload: any;
  view?: any;
}

function getStageNameForType(qtype: string): string {
  if (qtype === 'classify') return 'Phần 1 · Chuột Vàng Tài Ba (Phân loại giỏ)';
  if (qtype === 'order') return 'Phần 1 · Trâu Vàng Uyên Bác (Sắp xếp câu)';
  if (qtype === 'match') return 'Phần 2 · Mèo Con Nhanh Nhẹn (Ghép cặp 10 ô)';
  return 'Phần 3 · Điền Khuyết & Trắc Nghiệm Tinh Hoa';
}

function viewQuestion(row: QuestionRow, stageLabel?: string) {
  const p = row.payload;
  const base: Record<string, any> = {
    id: row.id,
    type: row.qtype,
    topic: row.topic,
    level: row.level,
    prompt: p.prompt,
    options: p.options || null,
    stage: stageLabel || getStageNameForType(row.qtype),
  };
  if (row.qtype === 'match') {
    base.left = (p.answer as [string, string][]).map(pair => pair[0]);
    base.right = randomShuffle((p.answer as [string, string][]).map(pair => pair[1]));
  }
  if (row.qtype === 'classify') {
    base.items = randomShuffle((p.answer as [string, string][]).map(pair => pair[0]));
    base.groups = p.groups || [...new Set((p.answer as [string, string][]).map(pair => pair[1]))];
  }
  if (row.qtype === 'order') {
    base.tiles = randomShuffle(p.answer as string[]);
  }
  return base;
}

function gradeQuestion(row: QuestionRow, response: any) {
  const p = row.payload;
  let correct = false;
  if (row.qtype === 'mcq' || row.qtype === 'choose') {
    correct = Number.isInteger(response) && response === Number(p.answer);
  } else if (row.qtype === 'fill') {
    const allow = [p.answer, ...(Array.isArray(p.aliases) ? p.aliases : [])];
    const normResp = normalizeVietnameseFill(response);
    correct = normResp.length > 0 && allow.some(x => normalizeVietnameseFill(x) === normResp);
  } else if (row.qtype === 'order') {
    correct =
      Array.isArray(response) &&
      response.length === p.answer.length &&
      response.every((x: any, i: number) => String(x).trim() === String(p.answer[i]).trim());
  } else if (row.qtype === 'match' || row.qtype === 'classify') {
    correct =
      Boolean(response) &&
      typeof response === 'object' &&
      !Array.isArray(response) &&
      (p.answer as [string, string][]).every(([a, b]) => String(response[a] ?? '') === String(b));
  }
  return {
    correct: Boolean(correct),
    points: correct ? 10 : 0,
    answer: p.answer,
    explain:
      p.explain ||
      'Em hãy ôn lại quy tắc kiến thức trong chuyên đề này và luyện thêm các câu tương tự.',
  };
}

function formatReadableResponse(qtype: string, response: any, options?: string[] | null): string {
  if (response === null || response === undefined || response === '') return '(Bỏ trống / Chưa trả lời)';
  if ((qtype === 'mcq' || qtype === 'choose') && Array.isArray(options)) {
    const idx = Number(response);
    if (Number.isInteger(idx) && idx >= 0 && idx < options.length) {
      return `${String.fromCharCode(65 + idx)}. ${options[idx]}`;
    }
  }
  if (qtype === 'fill') {
    return String(response);
  }
  if (qtype === 'order' && Array.isArray(response)) {
    return response.join(' → ');
  }
  if ((qtype === 'classify' || qtype === 'match') && typeof response === 'object') {
    return Object.entries(response)
      .map(([k, v]) => `${k} ➔ ${v}`)
      .join(' | ');
  }
  return JSON.stringify(response);
}

function formatReadableAnswer(qtype: string, answer: any, options?: string[] | null): string {
  if ((qtype === 'mcq' || qtype === 'choose') && Array.isArray(options)) {
    const idx = Number(answer);
    if (Number.isInteger(idx) && idx >= 0 && idx < options.length) {
      return `${String.fromCharCode(65 + idx)}. ${options[idx]}`;
    }
  }
  if (qtype === 'fill') {
    return String(answer);
  }
  if (qtype === 'order' && Array.isArray(answer)) {
    return answer.join(' → ');
  }
  if ((qtype === 'classify' || qtype === 'match') && Array.isArray(answer)) {
    return answer.map(([k, v]: [string, string]) => `${k} ➔ ${v}`).join(' | ');
  }
  return JSON.stringify(answer);
}

function initDatabase(): DatabaseSync {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const db = new DatabaseSync(DB_PATH);
  db.exec('PRAGMA journal_mode = WAL;');

  // Apply all SQL migrations
  const migDir = path.join(VN5_DIR, 'migrations');
  if (fs.existsSync(migDir)) {
    const migFiles = fs
      .readdirSync(migDir)
      .filter(f => f.endsWith('.sql'))
      .sort();
    for (const file of migFiles) {
      db.exec(fs.readFileSync(path.join(migDir, file), 'utf-8'));
    }
  }

  // Ensure question_bank is synced to V8.0 (3,202 100% unique verified Grade 5 questions across 18 topics)
  const qCountRow = db.prepare('SELECT COUNT(*) AS n FROM question_bank').get() as { n: number };
  if (qCountRow.n < 3202 || qCountRow.n > 3500) {
    const seedQ = path.join(VN5_DIR, 'seed', '01_questions_frozen.sql');
    if (fs.existsSync(seedQ)) {
      db.exec(fs.readFileSync(seedQ, 'utf-8'));
    }
  }

  // Ensure writing_prompts is upgraded to 66 prompts (including GDPT 2018 2026 forecast prompts)
  const wCountRow = db.prepare('SELECT COUNT(*) AS n FROM writing_prompts').get() as { n: number };
  if (wCountRow.n < 66) {
    const seedW = path.join(VN5_DIR, 'seed', '02_writing_frozen.sql');
    if (fs.existsSync(seedW)) {
      db.exec(fs.readFileSync(seedW, 'utf-8'));
    }
  }

  // Seed default Admin, Homeroom Teachers, and Students if needed
  const uCountRow = db.prepare('SELECT COUNT(*) AS n FROM users').get() as { n: number };
  if (uCountRow.n === 0) {
    const envAdminPass = (process.env.ADMIN_PASSCODE || '').trim();
    const adminCred = envAdminPass ? makePasswordSync(envAdminPass) : { salt: '', hash: '' };
    const teacherCred = { salt: '', hash: '' };
    const studentCred = { salt: '', hash: '' };

    const adminId = 'u_admin_default';
    const teacherId5A = 'u_teacher_default';
    const teacherId5B = 'u_teacher_5b';
    const classId5A = 'class_5a_trang_nguyen';
    const classId5B = 'class_5b_tieng_viet';
    const studentId1 = 'student_minh_anh';
    const studentId2 = 'student_bao_nam';
    const studentId3 = 'student_khanh_linh';

    const insertUser = db.prepare(
      'INSERT INTO users(id,username,display_name,role,password_salt,password_hash,class_id,created_by,force_password_change,active) VALUES (?,?,?,?,?,?,?,?,0,1)'
    );
    insertUser.run(
      adminId,
      'admin',
      'Quản trị viên Toàn quyền (Ban Giám khảo)',
      'admin',
      adminCred.salt,
      adminCred.hash,
      null,
      null
    );
    insertUser.run(
      teacherId5A,
      'giaovien',
      'Cô Nguyễn Thị Lan (GV Chủ nhiệm Lớp 5A)',
      'teacher',
      teacherCred.salt,
      teacherCred.hash,
      classId5A,
      adminId
    );
    insertUser.run(
      teacherId5B,
      'gvcn_5b',
      'Thầy Lê Hoàng Nam (GV Chủ nhiệm Lớp 5B)',
      'teacher',
      teacherCred.salt,
      teacherCred.hash,
      classId5B,
      adminId
    );
    insertUser.run(
      studentId1,
      'hs_minh_anh',
      'Nguyễn Minh Anh (Lớp 5A)',
      'student',
      studentCred.salt,
      studentCred.hash,
      classId5A,
      teacherId5A
    );
    insertUser.run(
      studentId2,
      'hs_bao_nam',
      'Trần Bảo Nam (Lớp 5A)',
      'student',
      studentCred.salt,
      studentCred.hash,
      classId5A,
      teacherId5A
    );
    insertUser.run(
      studentId3,
      'hs_khanh_linh',
      'Lê Khánh Linh (Lớp 5A)',
      'student',
      studentCred.salt,
      studentCred.hash,
      classId5A,
      teacherId5A
    );

    const insertClass = db.prepare(
      'INSERT INTO classrooms(id,teacher_id,name,school_name,description,active) VALUES (?,?,?,?,?,1)'
    );
    insertClass.run(
      classId5A,
      teacherId5A,
      'Lớp 5A – Đội tuyển Trạng Nguyên Tiếng Việt',
      'Trường Tiểu học Chu Văn An',
      'Lớp bồi dưỡng học sinh lớp 5 ôn thi từ Cấp Trường, Cấp Xã/Phường, Cấp Tỉnh đến Cấp Quốc gia (GVCN: Cô Nguyễn Thị Lan)'
    );
    insertClass.run(
      classId5B,
      teacherId5B,
      'Lớp 5B – CLB Tiếng Việt Tinh Hoa',
      'Trường Tiểu học Chu Văn An',
      'Lớp rèn luyện chính tả, từ vựng và cảm thụ văn học lớp 5 (GVCN: Thầy Lê Hoàng Nam)'
    );

    const insertAssignment = db.prepare(
      'INSERT INTO assignments(id,classroom_id,teacher_id,title,topic,qtype,mode,round_label,question_count,duration_seconds,due_at,active) VALUES (?,?,?,?,?,?,?,?,?,?,?,1)'
    );
    insertAssignment.run(
      'work_vong7_truong',
      classId5A,
      teacherId5A,
      'Đề khảo sát Vòng 7 – Cấp Trường (Sơ khảo 300 điểm)',
      'all',
      'all',
      'exam',
      'Trường',
      30,
      1800,
      null
    );
    insertAssignment.run(
      'work_vong8_xa_phuong',
      classId5A,
      teacherId5A,
      'Đề luyện Vòng 8 – Thi Hương Cấp Xã/Phường (300 điểm)',
      'all',
      'all',
      'exam',
      'Xã',
      30,
      1800,
      null
    );
    insertAssignment.run(
      'work_chuot_vang_da_nghia',
      classId5A,
      teacherId5A,
      'Chuột Vàng Tài Ba: Phân loại Từ nhiều nghĩa (Nghĩa gốc – Nghĩa chuyển) & Từ đồng âm',
      'da-nghia',
      'classify',
      'practice',
      'Tỉnh',
      10,
      0,
      null
    );
    insertAssignment.run(
      'work_vong10_quoc_gia',
      classId5A,
      teacherId5A,
      'Đề thi thử Vòng 10 – Thi Đình Cấp Quốc Gia (30 câu vận dụng cao)',
      'all',
      'all',
      'exam',
      'Quốc gia',
      30,
      1800,
      null
    );
  }

  // Ensure second classroom & sample student hs_khanh_linh exist even on previously seeded DBs
  const hasKhanhLinh = db.prepare("SELECT id FROM users WHERE username='hs_khanh_linh'").get();
  if (!hasKhanhLinh) {
    db.prepare(
      'INSERT OR IGNORE INTO users(id,username,display_name,role,password_salt,password_hash,class_id,created_by,force_password_change,active) VALUES (?,?,?,?,?,?,?,?,0,1)'
    ).run(
      'u_teacher_5b',
      'gvcn_5b',
      'Thầy Lê Hoàng Nam (GV Chủ nhiệm Lớp 5B)',
      'teacher',
      '',
      '',
      'class_5b_tieng_viet',
      'u_admin_default'
    );
    db.prepare(
      'INSERT OR IGNORE INTO classrooms(id,teacher_id,name,school_name,description,active) VALUES (?,?,?,?,?,1)'
    ).run(
      'class_5b_tieng_viet',
      'u_teacher_5b',
      'Lớp 5B – CLB Tiếng Việt Tinh Hoa',
      'Trường Tiểu học Chu Văn An',
      'Lớp rèn luyện chính tả, từ vựng và cảm thụ văn học lớp 5 (GVCN: Thầy Lê Hoàng Nam)'
    );
    db.prepare(
      'INSERT OR IGNORE INTO users(id,username,display_name,role,password_salt,password_hash,class_id,created_by,force_password_change,active) VALUES (?,?,?,?,?,?,?,?,0,1)'
    ).run(
      'student_khanh_linh',
      'hs_khanh_linh',
      'Lê Khánh Linh (Lớp 5A)',
      'student',
      '',
      '',
      'class_5a_trang_nguyen',
      'u_admin_default'
    );
  }

  // Ensure all student and teacher accounts show Admin as their creator per strict RBAC
  db.exec(
    "UPDATE users SET created_by='u_admin_default' WHERE role IN ('student','teacher') AND (created_by IS NULL OR created_by != 'u_admin_default')"
  );

  // Seed realistic Student Activity Timeline & Mistake History if student_activity_logs is empty
  const logCountRow = db
    .prepare('SELECT COUNT(*) AS n FROM student_activity_logs')
    .get() as { n: number };
  if (logCountRow.n === 0) {
    seedSampleLearningHistory(db);
  }

  return db;
}

function seedSampleLearningHistory(db: DatabaseSync) {
  // Pick real questions from question_bank to build authentic finished sessions with realistic mistakes for teacher review
  const sampleQs = db
    .prepare(
      `SELECT id, qtype, topic, level, payload FROM question_bank
       WHERE active=1 AND qtype IN ('mcq', 'choose', 'fill', 'classify', 'match', 'order')
       ORDER BY level DESC, id LIMIT 24`
    )
    .all() as any[];

  if (sampleQs.length < 10) return;

  const parsedQs: QuestionRow[] = sampleQs.map(r => {
    const p = JSON.parse(r.payload);
    const row: QuestionRow = {
      id: r.id,
      qtype: r.qtype,
      topic: r.topic,
      level: Number(r.level || 2),
      payload: p,
    };
    row.view = viewQuestion(row);
    return row;
  });

  const insertSession = db.prepare(
    `INSERT OR IGNORE INTO practice_sessions(
       id, student_id, classroom_id, assignment_id, mode, round_label, topic, qtype,
       status, question_count, duration_seconds, current_index, score, questions_snapshot,
       started_at, updated_at, finished_at
     ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
  );

  const insertAnswer = db.prepare(
    `INSERT OR IGNORE INTO practice_answers(
       session_id, q_index, question_id, qtype, topic, response_json, correct, points, answered_at
     ) VALUES (?,?,?,?,?,?,?,?,?)`
  );

  const insertLog = db.prepare(
    `INSERT OR IGNORE INTO student_activity_logs(
       id, student_id, classroom_id, session_id, activity_type, module_name,
       topic, qtype, round_label, detail_text, score, max_score, duration_seconds,
       started_at, ended_at, created_at
     ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
  );

  // Session 1: Nguyễn Minh Anh (Lớp 5A) - Luyện Cấp Tỉnh (8/10 đúng = 80/100 điểm, 2 câu sai để GVCN chữa bài)
  const s1Questions = parsedQs.slice(0, 10);
  const s1Id = 'attempt_demo_minh_anh_tinh';
  const s1Start = '2026-12-06 07:30:15';
  const s1End = '2026-12-06 07:42:40';
  insertSession.run(
    s1Id,
    'student_minh_anh',
    'class_5a_trang_nguyen',
    'work_vong7_truong',
    'practice',
    'Tỉnh',
    'all',
    'all',
    'finished',
    10,
    745,
    10,
    80,
    JSON.stringify(s1Questions),
    s1Start,
    s1End,
    s1End
  );

  s1Questions.forEach((q, idx) => {
    const isWrong = idx === 2 || idx === 6;
    let studentResp: any = q.payload.answer;
    if (isWrong) {
      if (q.qtype === 'mcq' || q.qtype === 'choose') {
        studentResp = (Number(q.payload.answer) + 1) % (q.payload.options?.length || 4);
      } else if (q.qtype === 'fill') {
        studentResp = 'xúc tích (nhầm âm s/x)';
      } else if (q.qtype === 'order' && Array.isArray(q.payload.answer)) {
        studentResp = [...q.payload.answer].reverse();
      } else if (Array.isArray(q.payload.answer)) {
        const obj: Record<string, string> = {};
        q.payload.answer.forEach(([k, v]: [string, string], i: number) => {
          obj[k] = i === 0 ? 'Phân loại nhầm giỏ' : v;
        });
        studentResp = obj;
      }
    } else if (q.qtype === 'classify' || q.qtype === 'match') {
      const obj: Record<string, string> = {};
      (q.payload.answer as [string, string][]).forEach(([k, v]) => {
        obj[k] = v;
      });
      studentResp = obj;
    }

    insertAnswer.run(
      s1Id,
      idx,
      q.id,
      q.qtype,
      q.topic,
      JSON.stringify(studentResp),
      isWrong ? 0 : 1,
      isWrong ? 0 : 10,
      `2026-12-06 07:${31 + idx}:10`
    );
  });

  insertLog.run(
    'log_ma_1',
    'student_minh_anh',
    'class_5a_trang_nguyen',
    s1Id,
    'finish_attempt',
    'Đấu trường Tổng hợp 6 Phần chơi · Cấp Tỉnh (Thi Hội)',
    'all',
    'all',
    'Tỉnh',
    'Hoàn thành 10/10 câu hỏi (Đúng 8 câu, Sai 2 câu cần chữa bài)',
    80,
    100,
    745,
    s1Start,
    s1End,
    s1End
  );

  insertLog.run(
    'log_ma_2',
    'student_minh_anh',
    'class_5a_trang_nguyen',
    null,
    'study_topic',
    'Cẩm nang 15 Chuyên đề · Từ nhiều nghĩa & Từ đồng âm',
    'da-nghia',
    'all',
    'Quốc gia',
    'Đọc quy tắc phân biệt Nghĩa gốc – Nghĩa chuyển và mẹo tránh bẫy Thi Đình',
    null,
    null,
    480,
    '2026-12-06 08:05:00',
    '2026-12-06 08:13:00',
    '2026-12-06 08:13:00'
  );

  // Session 2: Trần Bảo Nam (Lớp 5A) - Luyện Chuột Vàng Tài Ba & Chính tả Cấp Xã/Phường (7/10 đúng = 70/100 điểm, 3 câu sai)
  const s2Questions = parsedQs.slice(10, 20);
  const s2Id = 'attempt_demo_bao_nam_xa';
  const s2Start = '2026-12-06 07:50:20';
  const s2End = '2026-12-06 08:04:50';
  insertSession.run(
    s2Id,
    'student_bao_nam',
    'class_5a_trang_nguyen',
    'work_vong8_xa_phuong',
    'practice',
    'Xã',
    'chinh-ta',
    'all',
    'finished',
    10,
    870,
    10,
    70,
    JSON.stringify(s2Questions),
    s2Start,
    s2End,
    s2End
  );

  s2Questions.forEach((q, idx) => {
    const isWrong = idx === 1 || idx === 4 || idx === 8;
    let studentResp: any = q.payload.answer;
    if (isWrong) {
      if (q.qtype === 'mcq' || q.qtype === 'choose') {
        studentResp = (Number(q.payload.answer) + 1) % (q.payload.options?.length || 4);
      } else if (q.qtype === 'fill') {
        studentResp = 'suất sắc (nhầm s/x)';
      } else if (q.qtype === 'order' && Array.isArray(q.payload.answer)) {
        studentResp = [...q.payload.answer].reverse();
      } else if (Array.isArray(q.payload.answer)) {
        const obj: Record<string, string> = {};
        q.payload.answer.forEach(([k, v]: [string, string], i: number) => {
          obj[k] = i === 0 ? 'Chưa phân biệt đúng' : v;
        });
        studentResp = obj;
      }
    } else if (q.qtype === 'classify' || q.qtype === 'match') {
      const obj: Record<string, string> = {};
      (q.payload.answer as [string, string][]).forEach(([k, v]) => {
        obj[k] = v;
      });
      studentResp = obj;
    }

    insertAnswer.run(
      s2Id,
      idx,
      q.id,
      q.qtype,
      q.topic,
      JSON.stringify(studentResp),
      isWrong ? 0 : 1,
      isWrong ? 0 : 10,
      `2026-12-06 07:${51 + idx}:30`
    );
  });

  insertLog.run(
    'log_bn_1',
    'student_bao_nam',
    'class_5a_trang_nguyen',
    s2Id,
    'finish_attempt',
    'Luyện chuyên đề Chính tả & Từ vựng · Cấp Xã/Phường (Thi Hương)',
    'chinh-ta',
    'all',
    'Xã',
    'Hoàn thành 10/10 câu hỏi (Đúng 7 câu, Sai 3 câu về chính tả s/x và từ ghép/từ láy)',
    70,
    100,
    870,
    s2Start,
    s2End,
    s2End
  );

  // Session 3: Lê Khánh Linh (Lớp 5A) - Luyện Thi Đình Quốc Gia (9/10 đúng = 90/100 điểm, 1 câu sai)
  const s3Questions = parsedQs.slice(4, 14);
  const s3Id = 'attempt_demo_khanh_linh_qg';
  const s3Start = '2026-12-06 08:15:10';
  const s3End = '2026-12-06 08:28:45';
  insertSession.run(
    s3Id,
    'student_khanh_linh',
    'class_5a_trang_nguyen',
    'work_vong10_quoc_gia',
    'practice',
    'Quốc gia',
    'all',
    'all',
    'finished',
    10,
    815,
    10,
    90,
    JSON.stringify(s3Questions),
    s3Start,
    s3End,
    s3End
  );

  s3Questions.forEach((q, idx) => {
    const isWrong = idx === 5;
    let studentResp: any = q.payload.answer;
    if (isWrong) {
      if (q.qtype === 'mcq' || q.qtype === 'choose') {
        studentResp = (Number(q.payload.answer) + 1) % (q.payload.options?.length || 4);
      } else if (q.qtype === 'fill') {
        studentResp = 'từ đồng âm';
      } else if (q.qtype === 'order' && Array.isArray(q.payload.answer)) {
        studentResp = [...q.payload.answer].reverse();
      } else if (Array.isArray(q.payload.answer)) {
        const obj: Record<string, string> = {};
        q.payload.answer.forEach(([k, v]: [string, string], i: number) => {
          obj[k] = i === 0 ? 'Nhầm nhóm' : v;
        });
        studentResp = obj;
      }
    } else if (q.qtype === 'classify' || q.qtype === 'match') {
      const obj: Record<string, string> = {};
      (q.payload.answer as [string, string][]).forEach(([k, v]) => {
        obj[k] = v;
      });
      studentResp = obj;
    }

    insertAnswer.run(
      s3Id,
      idx,
      q.id,
      q.qtype,
      q.topic,
      JSON.stringify(studentResp),
      isWrong ? 0 : 1,
      isWrong ? 0 : 10,
      `2026-12-06 08:${16 + idx}:20`
    );
  });

  insertLog.run(
    'log_kl_1',
    'student_khanh_linh',
    'class_5a_trang_nguyen',
    s3Id,
    'finish_attempt',
    'Đề thi thử Vòng 10 – Thi Đình Cấp Quốc Gia',
    'all',
    'all',
    'Quốc gia',
    'Hoàn thành 10/10 câu hỏi (Đạt 90/100 điểm, Sai 1 câu vận dụng cao)',
    90,
    100,
    815,
    s3Start,
    s3End,
    s3End
  );

  // Sample writing submission for Nguyễn Minh Anh so Teacher can grade or review immediately
  const firstPrompt = db.prepare('SELECT id FROM writing_prompts LIMIT 1').get() as { id: string } | undefined;
  if (firstPrompt) {
    db.prepare(
      `INSERT OR IGNORE INTO writing_submissions(id, student_id, prompt_id, content, status, submitted_at)
       VALUES (?, ?, ?, ?, 'submitted', '2026-12-06 08:20:30')`
    ).run(
      'essay_demo_minh_anh_1',
      'student_minh_anh',
      firstPrompt.id,
      'Mỗi buổi sớm mai khi tiếng gà gáy vang khắp xóm làng, cánh đồng lúa quê em lại bừng thức trong làn sương mỏng như tấm khăn voan trắng. Những bông lúa trĩu hạt uốn cong như chiếc liềm vàng, rì rào trò chuyện cùng làn gió thu mát rượi. Xa xa, các bác nông dân đang hối hả ra đồng với nụ cười rạng rỡ hứa hẹn một vụ mùa ấm no.'
    );
    insertLog.run(
      'log_ma_3',
      'student_minh_anh',
      'class_5a_trang_nguyen',
      'essay_demo_minh_anh_1',
      'submit_writing',
      'Thi Đình Tự luận · Nộp bài văn miêu tả',
      'Tả cảnh quê hương',
      'writing',
      'Quốc gia',
      'Đã nộp bài viết tự luận (345 ký tự) chờ GV Chủ nhiệm chấm điểm',
      null,
      60,
      620,
      '2026-12-06 08:10:10',
      '2026-12-06 08:20:30',
      '2026-12-06 08:20:30'
    );
  }

  // Sample remediation note by Homeroom Teacher Cô Lan
  db.prepare(
    `INSERT OR IGNORE INTO teacher_remediation_notes(
       id, student_id, teacher_id, session_id, question_id, teacher_note, resolved, created_at
     ) VALUES (?,?,?,?,?,?,?,?)`
  ).run(
    'rem_note_demo_1',
    'student_minh_anh',
    'u_teacher_default',
    s1Id,
    s1Questions[2].id,
    'Cô Lan nhắc Minh Anh: Em cần đọc kĩ quy tắc phân biệt từ ghép có 2 tiếng đều có nghĩa (như tươi tốt, buôn bán) với từ láy nhé!',
    0,
    '2026-12-06 08:30:00'
  );
}

function drawQuestionsForType(
  db: DatabaseSync,
  type: string,
  topic: string,
  count: number,
  round: string,
  usedIds: Set<string>,
  masteredIds: Set<string>
): QuestionRow[] {
  if (!TYPES.includes(type as any) || count <= 0) return [];
  let sql = 'SELECT id, qtype, topic, level, payload FROM question_bank WHERE active=1 AND qtype=?';
  const binds: any[] = [type];
  if (topic && topic !== 'all') {
    sql += ' AND topic=?';
    binds.push(topic);
  }
  const allRows = (db.prepare(sql).all(...binds) as any[])
    .map(r => ({
      id: r.id,
      qtype: r.qtype,
      topic: r.topic,
      level: Number(r.level || 1),
      payload: JSON.parse(r.payload),
    }))
    .filter(r => !usedIds.has(r.id));

  const unmastered = allRows.filter(r => !masteredIds.has(r.id));
  const pool = unmastered.length >= count ? unmastered : allRows;

  const [w1, w2, w3] = ROUND_WEIGHTS[round] || ROUND_WEIGHTS['Trường'];
  const l1 = randomShuffle(pool.filter(r => r.level === 1));
  const l2 = randomShuffle(pool.filter(r => r.level === 2));
  const l3 = randomShuffle(pool.filter(r => r.level >= 3));

  const target3 = Math.round(count * w3);
  const target2 = Math.round(count * w2);
  const target1 = Math.max(0, count - target3 - target2);

  const selected: QuestionRow[] = [
    ...l3.slice(0, target3),
    ...l2.slice(0, target2),
    ...l1.slice(0, target1),
  ];

  const pickedSet = new Set(selected.map(r => r.id));
  const remainingPool = randomShuffle([...l3, ...l2, ...l1].filter(r => !pickedSet.has(r.id)));
  while (selected.length < count && remainingPool.length > 0) {
    selected.push(remainingPool.pop()!);
  }

  for (const r of selected) {
    usedIds.add(r.id);
  }
  return selected.slice(0, count);
}

function selectQuestions(
  db: DatabaseSync,
  params: {
    mode: string;
    qtype: string;
    topic: string;
    count: number;
    round: string;
    studentId?: string;
    specificQuestionIds?: string[];
  }
): QuestionRow[] {
  const { mode, qtype, topic, count, round, studentId, specificQuestionIds } = params;

  if (Array.isArray(specificQuestionIds) && specificQuestionIds.length > 0) {
    const placeholders = specificQuestionIds.map(() => '?').join(',');
    const rows = (
      db
        .prepare(
          `SELECT id, qtype, topic, level, payload FROM question_bank WHERE id IN (${placeholders})`
        )
        .all(...specificQuestionIds) as any[]
    ).map(r => {
      const p = JSON.parse(r.payload);
      const qRow: QuestionRow = {
        id: r.id,
        qtype: r.qtype,
        topic: r.topic,
        level: Number(r.level || 2),
        payload: p,
      };
      qRow.view = viewQuestion(qRow);
      return qRow;
    });
    if (rows.length > 0) return rows;
  }

  const usedIds = new Set<string>();
  const masteredIds = new Set<string>();

  if (studentId) {
    const masteredRows = db
      .prepare(
        `SELECT DISTINCT a.question_id FROM practice_answers a
         JOIN practice_sessions s ON s.id = a.session_id
         WHERE s.student_id = ? AND a.correct = 1`
      )
      .all(studentId) as { question_id: string }[];
    for (const r of masteredRows) masteredIds.add(r.question_id);
  }

  let rows: QuestionRow[] = [];

  if (mode === 'exam' && qtype === 'all') {
    const stage1Classify = drawQuestionsForType(db, 'classify', topic, 5, round, usedIds, masteredIds);
    const stage1Order = drawQuestionsForType(db, 'order', topic, 5, round, usedIds, masteredIds);
    const stage2Match = drawQuestionsForType(db, 'match', topic, 5, round, usedIds, masteredIds);
    const stage3Fill = drawQuestionsForType(db, 'fill', topic, 5, round, usedIds, masteredIds);
    const stage3Choose = drawQuestionsForType(db, 'choose', topic, 5, round, usedIds, masteredIds);
    const stage3Mcq = drawQuestionsForType(db, 'mcq', topic, 5, round, usedIds, masteredIds);

    rows = [
      ...stage1Classify,
      ...stage1Order,
      ...stage2Match,
      ...randomShuffle([...stage3Fill, ...stage3Choose, ...stage3Mcq]),
    ];

    if (rows.length < count) {
      for (const ty of TYPES) {
        if (rows.length >= count) break;
        rows.push(...drawQuestionsForType(db, ty, topic, count - rows.length, round, usedIds, masteredIds));
      }
    }
  } else if (qtype !== 'all') {
    rows = drawQuestionsForType(db, qtype, topic, count, round, usedIds, masteredIds);
  } else {
    const perType = Math.ceil(count / TYPES.length) + 1;
    for (const ty of TYPES) {
      rows.push(...drawQuestionsForType(db, ty, topic, perType, round, usedIds, masteredIds));
    }
    rows = randomShuffle(rows).slice(0, count);
  }

  return rows.slice(0, count).map(r => ({
    ...r,
    view: viewQuestion(r),
  }));
}

function readAuthToken(req: Request): string {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer.length >= 20) return bearer;
  }
  const cookieHeader = req.headers.cookie || '';
  const match = cookieHeader.match(/(?:^|;\s*)(?:__Host-vn5_session|vn5_session)=([^;]+)/);
  return match?.[1] || '';
}

function setSessionCookie(res: Response, token: string, maxAgeSeconds: number) {
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE}=${token}; HttpOnly; Secure; SameSite=None; Partitioned; Path=/; Max-Age=${maxAgeSeconds}`
  );
}

function getCurrentUser(db: DatabaseSync, req: Request): any | null {
  const raw = readAuthToken(req);
  if (raw && raw.length >= 20) {
    const tokenHash = sha256Hex(raw);
    const nowIso = new Date().toISOString();
    const user = db
      .prepare(
        `SELECT u.* FROM auth_sessions a
         JOIN users u ON u.id = a.user_id
         WHERE a.token_hash = ? AND a.expires_at > ? AND u.active = 1`
      )
      .get(tokenHash, nowIso);
    if (user) return user;
  }
  return null;
}

function getOrAutoUser(db: DatabaseSync, req: Request, res: Response): any {
  let user = getCurrentUser(db, req);
  if (!user) {
    user = db.prepare("SELECT * FROM users WHERE username='hs_minh_anh' AND active=1").get() as any;
    if (user) {
      const token = crypto.randomBytes(32).toString('hex');
      const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400000).toISOString();
      db.prepare('INSERT INTO auth_sessions(token_hash,user_id,expires_at) VALUES (?,?,?)').run(
        sha256Hex(token),
        user.id,
        expiresAt
      );
      setSessionCookie(res, token, SESSION_DAYS * 86400);
    }
  }
  return user;
}

function userPublic(u: any) {
  return {
    id: u.id,
    username: u.username,
    display_name: u.display_name,
    role: u.role,
    class_id: u.class_id,
    force_password_change: Boolean(u.force_password_change),
    has_password: Boolean(u.password_hash),
  };
}

function displayAttempt(s: any, answers: any[] = []) {
  const answeredByIndex = new Map(answers.map(a => [a.q_index, a]));
  const snapshot = JSON.parse(s.questions_snapshot) as QuestionRow[];
  const questions = snapshot.map((row, index) => ({
    ...row.view,
    index,
    submitted: answeredByIndex.has(index),
    response: answeredByIndex.has(index) ? JSON.parse(answeredByIndex.get(index).response_json) : null,
  }));
  return {
    id: s.id,
    mode: s.mode,
    round: s.round_label,
    topic: s.topic,
    qtype: s.qtype,
    status: s.status,
    started_at: s.started_at,
    finished_at: s.finished_at || null,
    expires_at: s.expires_at,
    duration_seconds: s.duration_seconds,
    current_index: s.current_index,
    question_count: s.question_count,
    score: s.score,
    answered: answers.length,
    questions,
  };
}

function completedAttempt(db: DatabaseSync, s: any) {
  const answers = db
    .prepare('SELECT * FROM practice_answers WHERE session_id=? ORDER BY q_index')
    .all(s.id) as any[];
  const snapshot = JSON.parse(s.questions_snapshot) as QuestionRow[];
  return {
    ...displayAttempt(s, answers),
    details: snapshot.map((q, i) => {
      const a = answers.find(v => v.q_index === i);
      return {
        question: q.view,
        response: a ? JSON.parse(a.response_json) : null,
        readable_response: formatReadableResponse(
          q.qtype,
          a ? JSON.parse(a.response_json) : null,
          q.payload.options
        ),
        readable_answer: formatReadableAnswer(q.qtype, q.payload.answer, q.payload.options),
        correct: Boolean(a?.correct),
        points: a?.points || 0,
        answer: q.payload.answer,
        explain: q.payload.explain || '',
        answered_at: a?.answered_at || null,
      };
    }),
  };
}

function finishAttempt(db: DatabaseSync, s: any) {
  if (s.status === 'finished') return s;
  const agg = db
    .prepare(
      'SELECT COALESCE(SUM(points),0) AS total, COUNT(*) AS answered, COALESCE(SUM(correct),0) AS right_cnt FROM practice_answers WHERE session_id=?'
    )
    .get(s.id) as { total: number; answered: number; right_cnt: number };
  const score = agg?.total || 0;
  const nowStr = new Date().toISOString().slice(0, 19).replace('T', ' ');
  const startMs = Date.parse(s.started_at) || Date.now() - 300000;
  const elapsedSec = Math.max(5, Math.round((Date.now() - startMs) / 1000));

  db.prepare(
    "UPDATE practice_sessions SET status='finished', score=?, duration_seconds=?, finished_at=?, updated_at=CURRENT_TIMESTAMP WHERE id=?"
  ).run(score, elapsedSec, nowStr, s.id);

  // Update or insert student_activity_logs entry
  const existingLog = db
    .prepare('SELECT id FROM student_activity_logs WHERE session_id=?')
    .get(s.id) as { id: string } | undefined;
  const wrongCnt = Math.max(0, s.question_count - (agg?.right_cnt || 0));
  const detailText = `Hoàn thành ${agg?.answered || 0}/${s.question_count} câu · Đúng ${agg?.right_cnt || 0} câu, Sai ${wrongCnt} câu · Đạt ${score}/${s.question_count * 10} điểm`;

  if (existingLog) {
    db.prepare(
      `UPDATE student_activity_logs
       SET activity_type='finish_attempt', detail_text=?, score=?, max_score=?, duration_seconds=?, ended_at=?
       WHERE id=?`
    ).run(detailText, score, s.question_count * 10, elapsedSec, nowStr, existingLog.id);
  } else {
    db.prepare(
      `INSERT INTO student_activity_logs(
         id, student_id, classroom_id, session_id, activity_type, module_name,
         topic, qtype, round_label, detail_text, score, max_score, duration_seconds, started_at, ended_at
       ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
    ).run(
      newId('log'),
      s.student_id,
      s.classroom_id,
      s.id,
      'finish_attempt',
      `${s.mode === 'exam' ? 'Thi 300 điểm' : GAME_TITLES[s.qtype] || 'Luyện tập'} · Cấp ${s.round_label}`,
      s.topic,
      s.qtype,
      s.round_label,
      detailText,
      score,
      s.question_count * 10,
      elapsedSec,
      s.started_at,
      nowStr
    );
  }

  return { ...s, status: 'finished', score, finished_at: nowStr, duration_seconds: elapsedSec };
}

export async function createApp() {
  const db = initDatabase();
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // 1. Health & Meta Summary
  app.get('/api/health', (_req, res) => {
    const n = db.prepare('SELECT COUNT(*) AS n FROM question_bank WHERE active=1').get() as { n: number };
    const w = db.prepare('SELECT COUNT(*) AS n FROM writing_prompts WHERE active=1').get() as { n: number };
    res.json({
      ok: true,
      system: 'Việt Ngữ Smart 5',
      version: '7.0',
      active_questions: n.n,
      writing_prompts: w.n,
    });
  });

  const handleMetaSummary = (_req: Request, res: Response) => {
    const byType = db
      .prepare('SELECT qtype AS type, COUNT(*) AS c FROM question_bank WHERE active=1 GROUP BY qtype')
      .all();
    const byTopic = db
      .prepare('SELECT topic, COUNT(*) AS c FROM question_bank WHERE active=1 GROUP BY topic ORDER BY c DESC')
      .all();
    const byLevel = db
      .prepare('SELECT level, COUNT(*) AS c FROM question_bank WHERE active=1 GROUP BY level ORDER BY level')
      .all();
    const totalQ = db.prepare('SELECT COUNT(*) AS n FROM question_bank WHERE active=1').get() as { n: number };
    const totalW = db.prepare('SELECT COUNT(*) AS n FROM writing_prompts WHERE active=1').get() as { n: number };
    res.json({
      total_questions: totalQ.n,
      writing_prompts: totalW.n,
      by_type: byType,
      by_topic: byTopic,
      by_level: byLevel,
      types: byType,
      topics: byTopic,
      levels: byLevel,
      version: 6,
    });
  };
  app.get('/api/meta/summary', handleMetaSummary);
  app.get('/api/library', handleMetaSummary);

  // 2. Session, Login, First-Run Admin Claim & Role Switcher
  const handleMe = (req: Request, res: Response) => {
    const user = getOrAutoUser(db, req, res);
    const adminRow = db.prepare("SELECT password_hash FROM users WHERE username='admin'").get() as
      | { password_hash: string }
      | undefined;
    const adminClaimed = Boolean((process.env.ADMIN_PASSCODE || '').trim() || adminRow?.password_hash);
    const allSwitchableUsers = db
      .prepare(
        `SELECT u.id, u.username, u.display_name, u.role, u.class_id, c.name AS class_name
         FROM users u LEFT JOIN classrooms c ON c.id = u.class_id
         WHERE u.active = 1
         ORDER BY CASE u.role WHEN 'admin' THEN 1 WHEN 'teacher' THEN 2 ELSE 3 END, u.created_at ASC`
      )
      .all();
    res.json({
      user: user ? userPublic(user) : null,
      admin_claimed: adminClaimed,
      available_accounts: allSwitchableUsers,
    });
  };
  app.get('/api/me', handleMe);
  app.get('/api/session', handleMe);

  // One-time bootstrap route to claim/set the initial Admin password if not yet set
  app.post('/api/auth/claim-admin', (req, res) => {
    const envPass = (process.env.ADMIN_PASSCODE || '').trim();
    const adminRow = db.prepare("SELECT * FROM users WHERE username='admin'").get() as any;
    if (!adminRow) {
      res.status(404).json({ error: 'Không tìm thấy tài khoản quản trị.' });
      return;
    }
    if (envPass || adminRow.password_hash) {
      res.status(409).json({ error: 'Mật khẩu Quản trị viên đã được thiết lập trước đó.' });
      return;
    }
    const newPassword = String(req.body?.password || '').trim();
    if (newPassword.length < 6) {
      res.status(400).json({ error: 'Mật khẩu quản trị cần ít nhất 6 ký tự.' });
      return;
    }
    const pw = makePasswordSync(newPassword);
    db.prepare('UPDATE users SET password_salt=?, password_hash=?, updated_at=CURRENT_TIMESTAMP WHERE id=?').run(
      pw.salt,
      pw.hash,
      adminRow.id
    );
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400000).toISOString();
    db.prepare('INSERT INTO auth_sessions(token_hash,user_id,expires_at) VALUES (?,?,?)').run(
      sha256Hex(token),
      adminRow.id,
      expiresAt
    );
    setSessionCookie(res, token, SESSION_DAYS * 86400);
    res.json({ ok: true, token, user: userPublic({ ...adminRow, password_hash: pw.hash }) });
  });

  app.post('/api/auth/quick-switch', (req, res) => {
    let username = String(req.body?.username || '').trim().toLowerCase();
    if (!username) {
      const targetRole = String(req.body?.role || 'student');
      username = targetRole === 'admin' ? 'admin' : targetRole === 'teacher' ? 'giaovien' : 'hs_minh_anh';
    }
    const user = db.prepare('SELECT * FROM users WHERE username=? AND active=1').get(username) as any;
    if (!user) {
      res.status(404).json({ error: 'Không tìm thấy tài khoản chuyển đổi.' });
      return;
    }
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400000).toISOString();
    db.prepare('INSERT INTO auth_sessions(token_hash,user_id,expires_at) VALUES (?,?,?)').run(
      sha256Hex(token),
      user.id,
      expiresAt
    );
    setSessionCookie(res, token, SESSION_DAYS * 86400);
    res.json({ token, user: userPublic(user) });
  });

  app.post('/api/auth/login', (req, res) => {
    const username = String(req.body?.username || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const u = db.prepare('SELECT * FROM users WHERE username=? AND active=1').get(username) as any;
    if (!u) {
      res.status(401).json({ error: 'Tài khoản hoặc mật khẩu không đúng.' });
      return;
    }
    const envAdminPass = (process.env.ADMIN_PASSCODE || '').trim();
    let valid = false;
    if (u.role === 'admin' && envAdminPass) {
      valid = password === envAdminPass;
    } else if (u.password_hash) {
      valid = verifyPasswordSync(password, u.password_salt, u.password_hash);
    } else {
      // If account has not configured a password yet, set it on first login if >= 6 chars
      if (password.length >= 6) {
        const pw = makePasswordSync(password);
        db.prepare('UPDATE users SET password_salt=?, password_hash=? WHERE id=?').run(
          pw.salt,
          pw.hash,
          u.id
        );
        valid = true;
      }
    }
    if (!valid) {
      res.status(401).json({ error: 'Tài khoản hoặc mật khẩu không đúng.' });
      return;
    }
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400000).toISOString();
    db.prepare('INSERT INTO auth_sessions(token_hash,user_id,expires_at) VALUES (?,?,?)').run(
      sha256Hex(token),
      u.id,
      expiresAt
    );
    setSessionCookie(res, token, SESSION_DAYS * 86400);
    res.json({ token, user: userPublic(u) });
  });

  // 3. Log study activity when a student studies a topic in KnowledgeEncyclopedia
  app.post('/api/activity/log', (req, res) => {
    const user = getOrAutoUser(db, req, res);
    if (!user) {
      res.status(401).json({ error: 'Chưa đăng nhập.' });
      return;
    }
    const b = req.body || {};
    const nowStr = new Date().toISOString().slice(0, 19).replace('T', ' ');
    db.prepare(
      `INSERT INTO student_activity_logs(
         id, student_id, classroom_id, session_id, activity_type, module_name,
         topic, qtype, round_label, detail_text, duration_seconds, started_at, ended_at
       ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`
    ).run(
      newId('log'),
      user.id,
      user.class_id || 'class_5a_trang_nguyen',
      null,
      String(b.activity_type || 'study_topic'),
      String(b.module_name || 'Cẩm nang 15 Chuyên đề lớp 5'),
      String(b.topic || 'all'),
      String(b.qtype || 'all'),
      String(b.round || 'Tỉnh'),
      String(b.detail_text || 'Ôn tập lý thuyết & mẹo làm bài'),
      Number(b.duration_seconds || 120),
      nowStr,
      nowStr
    );
    res.json({ ok: true });
  });

  // 4. Student Dashboard, Recent Attempts, Assignments & Mistakes
  app.get('/api/attempts/recent', (req, res) => {
    const user = getOrAutoUser(db, req, res);
    if (!user) {
      res.json({ attempts: [] });
      return;
    }
    const rows = db
      .prepare(
        `SELECT s.id, s.mode, s.round_label AS round, s.topic, s.qtype, s.status,
                s.question_count, s.current_index, s.score, s.duration_seconds,
                s.started_at, s.updated_at, s.finished_at,
                (SELECT COUNT(*) FROM practice_answers a WHERE a.session_id=s.id) AS answered
         FROM practice_sessions s
         WHERE s.student_id=?
         ORDER BY s.updated_at DESC LIMIT 30`
      )
      .all(user.id);
    res.json({ attempts: rows });
  });

  app.get('/api/assignments', (req, res) => {
    const user = getOrAutoUser(db, req, res);
    const classId = user?.class_id || 'class_5a_trang_nguyen';
    const rows = db
      .prepare(
        `SELECT a.id, a.classroom_id, a.teacher_id, a.title, a.topic, a.qtype, a.mode,
                a.round_label AS round, a.question_count, a.duration_seconds, a.due_at, a.created_at,
                (SELECT COUNT(*) FROM practice_sessions s WHERE s.assignment_id=a.id AND s.student_id=? AND s.status='finished') AS done
         FROM assignments a
         WHERE a.classroom_id=? AND a.active=1
         ORDER BY a.created_at DESC LIMIT 30`
      )
      .all(user?.id || '', classId);
    res.json({ assignments: rows });
  });

  const handleMistakes = (req: Request, res: Response) => {
    const user = getOrAutoUser(db, req, res);
    if (!user) {
      res.json({ mistakes: [] });
      return;
    }
    const recent = db
      .prepare(
        `SELECT a.qtype, a.topic, a.question_id, a.answered_at, a.response_json,
                s.id AS session_id, s.round_label, s.mode, s.questions_snapshot, a.q_index
         FROM practice_answers a
         JOIN practice_sessions s ON s.id=a.session_id
         WHERE s.student_id=? AND a.correct=0
         ORDER BY a.answered_at DESC LIMIT 60`
      )
      .all(user.id) as any[];

    const countByQId: Record<string, number> = {};
    for (const r of recent) {
      countByQId[r.question_id] = (countByQId[r.question_id] || 0) + 1;
    }

    const seen = new Set<string>();
    const mistakes: any[] = [];
    for (const r of recent) {
      if (seen.has(r.question_id)) continue;
      seen.add(r.question_id);
      const snapshot = JSON.parse(r.questions_snapshot);
      const q = snapshot[r.q_index];
      if (!q) continue;
      const resp = JSON.parse(r.response_json);
      mistakes.push({
        question_id: r.question_id,
        session_id: r.session_id,
        round: r.round_label,
        type: r.qtype,
        topic: r.topic,
        level: q.level || 2,
        prompt: q.view.prompt,
        response: resp,
        readable_response: formatReadableResponse(r.qtype, resp, q.payload.options),
        answer: q.payload.answer,
        readable_answer: formatReadableAnswer(r.qtype, q.payload.answer, q.payload.options),
        options: q.payload.options || null,
        explain: q.payload.explain || '',
        answered_at: r.answered_at,
        wrong_count: countByQId[r.question_id] || 1,
      });
    }
    res.json({ mistakes });
  };
  app.get('/api/mistakes', handleMistakes);
  app.get('/api/student/mistakes', handleMistakes);

  // 5. Start, Answer, Review & Finish Practice/Exam Sessions
  const handleStartAttempt = (req: Request, res: Response) => {
    const user = getOrAutoUser(db, req, res);
    if (!user) {
      res.status(401).json({ error: 'Vui lòng đăng nhập.' });
      return;
    }
    const b = req.body || {};
    let mode = b.mode === 'exam' ? 'exam' : 'practice';
    let qtype = TYPES.includes(b.qtype) ? b.qtype : 'all';
    let topic = String(b.topic || 'all').slice(0, 80);
    let round = String(b.round || 'Trường');
    let count = Math.max(5, Math.min(30, Number(b.count) || 10));
    let duration = mode === 'exam' ? 1800 : 0;
    let assignmentId: string | null = null;
    const specificQuestionIds: string[] | undefined = Array.isArray(b.question_ids)
      ? b.question_ids
      : undefined;

    if (b.assignment_id) {
      const a = db
        .prepare('SELECT * FROM assignments WHERE id=? AND active=1')
        .get(String(b.assignment_id)) as any;
      if (!a) {
        res.status(404).json({ error: 'Không tìm thấy bài được giao.' });
        return;
      }
      assignmentId = a.id;
      mode = a.mode;
      qtype = a.qtype;
      topic = a.topic;
      round = a.round_label;
      count = a.question_count;
      duration = a.duration_seconds;
    }

    if (mode === 'exam' && !specificQuestionIds) {
      count = 30;
      duration = 1800;
    }

    const rows = selectQuestions(db, {
      mode,
      qtype,
      topic,
      count,
      round,
      studentId: user.id,
      specificQuestionIds,
    });

    if (!rows.length) {
      res.status(404).json({ error: 'Chưa có câu hỏi phù hợp với bộ lọc này.' });
      return;
    }

    const id = newId('attempt');
    const snapshot = JSON.stringify(rows);
    const expiry = duration ? new Date(Date.now() + duration * 1000).toISOString() : null;
    const nowStr = new Date().toISOString().slice(0, 19).replace('T', ' ');
    const classId = user.class_id || 'class_5a_trang_nguyen';

    db.prepare(
      `INSERT INTO practice_sessions(
         id, student_id, classroom_id, assignment_id, mode, round_label, topic, qtype,
         question_count, duration_seconds, questions_snapshot, started_at, expires_at
       ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`
    ).run(
      id,
      user.id,
      classId,
      assignmentId,
      mode,
      round,
      topic,
      qtype,
      rows.length,
      duration,
      snapshot,
      nowStr,
      expiry
    );

    const moduleTitle = specificQuestionIds
      ? `Chữa bài lỗi sai (${rows.length} câu cần khắc phục)`
      : mode === 'exam'
      ? `Đấu trường 300 điểm · Cấp ${round}`
      : `${GAME_TITLES[qtype] || 'Luyện tập'} · Cấp ${round}`;

    db.prepare(
      `INSERT INTO student_activity_logs(
         id, student_id, classroom_id, session_id, activity_type, module_name,
         topic, qtype, round_label, detail_text, score, max_score, duration_seconds, started_at
       ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
    ).run(
      newId('log'),
      user.id,
      classId,
      id,
      mode === 'exam' ? 'start_exam' : 'start_game',
      moduleTitle,
      topic,
      qtype,
      round,
      `Bắt đầu làm bài (${rows.length} câu hỏi)`,
      0,
      rows.length * 10,
      0,
      nowStr
    );

    res.status(201).json({
      attempt: displayAttempt({
        id,
        mode,
        round_label: round,
        topic,
        qtype,
        status: 'in_progress',
        started_at: nowStr,
        expires_at: expiry,
        duration_seconds: duration,
        current_index: 0,
        question_count: rows.length,
        score: 0,
        questions_snapshot: snapshot,
      }),
    });
  };
  app.post('/api/attempts/start', handleStartAttempt);
  app.post('/api/practice/start', handleStartAttempt);

  const handleGetAttempt = (req: Request, res: Response) => {
    const s = db.prepare('SELECT * FROM practice_sessions WHERE id=?').get(req.params.id) as any;
    if (!s) {
      res.status(404).json({ error: 'Không tìm thấy lượt làm bài.' });
      return;
    }
    if (s.status === 'in_progress' && s.expires_at && s.expires_at < new Date().toISOString()) {
      const finished = finishAttempt(db, s);
      res.json({ attempt: completedAttempt(db, finished) });
      return;
    }
    const answers = db
      .prepare('SELECT q_index, response_json, correct FROM practice_answers WHERE session_id=?')
      .all(s.id) as any[];
    res.json({
      attempt: s.status === 'finished' ? completedAttempt(db, s) : displayAttempt(s, answers),
    });
  };
  app.get('/api/attempts/:id', handleGetAttempt);
  app.get('/api/practice/:id', handleGetAttempt);

  const handleAnswerAttempt = (req: Request, res: Response) => {
    const s = db.prepare('SELECT * FROM practice_sessions WHERE id=?').get(req.params.id) as any;
    if (!s || s.status !== 'in_progress') {
      res.status(409).json({ error: 'Lượt luyện đã kết thúc.' });
      return;
    }
    if (s.expires_at && s.expires_at < new Date().toISOString()) {
      finishAttempt(db, s);
      res.status(410).json({ error: 'Đã hết thời gian. Bài thi đã được nộp tự động.' });
      return;
    }
    const index = Number(req.body?.index);
    if (!Number.isInteger(index) || index < 0 || index >= s.question_count) {
      res.status(400).json({ error: 'Chỉ số câu hỏi không hợp lệ.' });
      return;
    }
    const snapshot = JSON.parse(s.questions_snapshot) as QuestionRow[];
    const q = snapshot[index];
    const response = req.body?.response;
    const result = gradeQuestion(q, response);
    const nowStr = new Date().toISOString().slice(0, 19).replace('T', ' ');

    db.prepare(
      `INSERT INTO practice_answers(session_id,q_index,question_id,qtype,topic,response_json,correct,points,answered_at)
       VALUES (?,?,?,?,?,?,?,?,?)
       ON CONFLICT(session_id,q_index) DO UPDATE SET
         response_json=excluded.response_json,
         correct=excluded.correct,
         points=excluded.points,
         answered_at=excluded.answered_at`
    ).run(
      s.id,
      index,
      q.id,
      q.qtype,
      q.topic,
      JSON.stringify(response ?? null),
      result.correct ? 1 : 0,
      result.points,
      nowStr
    );

    db.prepare(
      'UPDATE practice_sessions SET current_index=MAX(current_index,?), updated_at=CURRENT_TIMESTAMP WHERE id=?'
    ).run(index + 1, s.id);

    res.json({
      saved: true,
      index,
      feedback: s.mode === 'practice' ? result : null,
    });
  };
  app.post('/api/attempts/:id/answer', handleAnswerAttempt);
  app.post('/api/practice/:id/answer', handleAnswerAttempt);

  const handleFinishAttempt = (req: Request, res: Response) => {
    const s = db.prepare('SELECT * FROM practice_sessions WHERE id=?').get(req.params.id) as any;
    if (!s) {
      res.status(404).json({ error: 'Không tìm thấy bài làm.' });
      return;
    }
    const done = finishAttempt(db, s);
    res.json({ attempt: completedAttempt(db, done) });
  };
  app.post('/api/attempts/:id/finish', handleFinishAttempt);
  app.post('/api/practice/:id/finish', handleFinishAttempt);

  // 6. Writing Studio (60 Thi Đình prompts)
  app.get('/api/writing/prompts', (_req, res) => {
    const rows = db
      .prepare('SELECT id,topic,prompt,rubric,total_points,note FROM writing_prompts WHERE active=1 ORDER BY id')
      .all() as any[];
    res.json({
      prompts: rows.map(r => ({ ...r, rubric: JSON.parse(r.rubric) })),
    });
  });

  app.get('/api/writing/my', (req, res) => {
    const user = getOrAutoUser(db, req, res);
    if (!user) {
      res.json({ submissions: [] });
      return;
    }
    const rows = db
      .prepare(
        `SELECT w.*, p.topic, p.prompt, p.total_points
         FROM writing_submissions w
         JOIN writing_prompts p ON p.id=w.prompt_id
         WHERE w.student_id=? ORDER BY w.submitted_at DESC LIMIT 50`
      )
      .all(user.id);
    res.json({ submissions: rows });
  });

  app.post('/api/writing/submit', (req, res) => {
    const user = getOrAutoUser(db, req, res);
    if (!user) {
      res.status(401).json({ error: 'Vui lòng đăng nhập.' });
      return;
    }
    const promptId = String(req.body?.prompt_id || '');
    const content = String(req.body?.content || '').trim();
    const p = db
      .prepare('SELECT * FROM writing_prompts WHERE id=? AND active=1')
      .get(promptId) as any;
    if (!p) {
      res.status(404).json({ error: 'Không tìm thấy đề luyện viết.' });
      return;
    }
    if (content.length < 40 || content.length > 9000) {
      res.status(400).json({ error: 'Bài viết cần có độ dài từ 40 đến 9.000 ký tự.' });
      return;
    }
    const id = newId('essay');
    const nowStr = new Date().toISOString().slice(0, 19).replace('T', ' ');
    db.prepare(
      'INSERT INTO writing_submissions(id,student_id,prompt_id,content,submitted_at) VALUES (?,?,?,?,?)'
    ).run(id, user.id, p.id, content, nowStr);

    db.prepare(
      `INSERT INTO student_activity_logs(
         id, student_id, classroom_id, session_id, activity_type, module_name,
         topic, qtype, round_label, detail_text, max_score, duration_seconds, started_at, ended_at
       ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
    ).run(
      newId('log'),
      user.id,
      user.class_id || 'class_5a_trang_nguyen',
      id,
      'submit_writing',
      `Thi Đình Tự luận · ${p.topic}`,
      p.topic,
      'writing',
      'Quốc gia',
      `Nộp bài viết tự luận (${content.length} ký tự)`,
      p.total_points || 60,
      600,
      nowStr,
      nowStr
    );

    res.status(201).json({
      id,
      message: 'Đã nộp bài tự luận Thi Đình thành công! Giáo viên chủ nhiệm sẽ chấm và gửi nhận xét chi tiết.',
    });
  });

  // 7. Homeroom Teacher (GVCN) & Classroom Tracking Endpoints
  app.get('/api/classes', (req, res) => {
    const user = getOrAutoUser(db, req, res);
    // If Homeroom Teacher, list all active classes with their homeroom classes prioritized first
    const rows = db
      .prepare(
        `SELECT c.*, u.display_name AS teacher_name, u.username AS teacher_username,
                (SELECT COUNT(*) FROM users s WHERE s.class_id=c.id AND s.role='student' AND s.active=1) AS student_count,
                (SELECT COUNT(*) FROM practice_sessions ps WHERE ps.classroom_id=c.id) AS total_sessions
         FROM classrooms c
         LEFT JOIN users u ON u.id=c.teacher_id
         WHERE c.active=1
         ORDER BY CASE WHEN c.teacher_id=? THEN 0 ELSE 1 END, c.created_at ASC`
      )
      .all(user?.id || '');
    res.json({ classes: rows });
  });

  app.post('/api/classes', (req, res) => {
    const user = getOrAutoUser(db, req, res);
    if (!user || user.role !== 'admin') {
      res.status(403).json({ error: 'Chỉ Quản trị viên toàn quyền (Admin) mới có quyền khởi tạo lớp học và phân công Giáo viên.' });
      return;
    }
    const name = String(req.body?.name || '').trim();
    const school = String(req.body?.school_name || 'Trường Tiểu học Chu Văn An').trim();
    const desc = String(req.body?.description || '').trim();
    const teacherId = req.body?.teacher_id
      ? String(req.body.teacher_id)
      : 'u_teacher_default';

    if (!name) {
      res.status(400).json({ error: 'Tên lớp không được để trống.' });
      return;
    }
    const id = newId('class');
    db.prepare(
      'INSERT INTO classrooms(id,teacher_id,name,school_name,description,active) VALUES (?,?,?,?,?,1)'
    ).run(id, teacherId, name, school, desc);
    res.status(201).json({ id });
  });

  app.get('/api/classes/:id/students', (req, res) => {
    const students = db
      .prepare(
        `SELECT u.id, u.username, u.display_name, u.active, u.created_at, u.created_by,
                (SELECT a.display_name FROM users a WHERE a.id=u.created_by) AS created_by_name,
                (SELECT COUNT(*) FROM practice_sessions s WHERE s.student_id=u.id AND s.status='finished') AS completed,
                (SELECT COUNT(*) FROM practice_sessions s WHERE s.student_id=u.id AND s.status='in_progress') AS in_progress_count,
                (SELECT COALESCE(SUM(s.duration_seconds),0) FROM practice_sessions s WHERE s.student_id=u.id) AS total_study_seconds,
                (SELECT COUNT(*) FROM practice_answers a JOIN practice_sessions s ON s.id=a.session_id WHERE s.student_id=u.id AND a.correct=1) AS total_correct,
                (SELECT COUNT(*) FROM practice_answers a JOIN practice_sessions s ON s.id=a.session_id WHERE s.student_id=u.id AND a.correct=0) AS total_mistakes,
                (SELECT ROUND(100.0*SUM(a.correct)/NULLIF(COUNT(*),0),1)
                 FROM practice_answers a JOIN practice_sessions s ON s.id=a.session_id
                 WHERE s.student_id=u.id AND s.status='finished') AS accuracy,
                (SELECT l.module_name
                 FROM student_activity_logs l WHERE l.student_id=u.id ORDER BY l.started_at DESC LIMIT 1) AS last_module,
                (SELECT l.started_at
                 FROM student_activity_logs l WHERE l.student_id=u.id ORDER BY l.started_at DESC LIMIT 1) AS last_study_time,
                (SELECT s.round_label || ' · ' || s.score || '/' || (s.question_count*10) || 'đ'
                 FROM practice_sessions s WHERE s.student_id=u.id ORDER BY s.updated_at DESC LIMIT 1) AS last_activity
         FROM users u
         WHERE u.class_id=? AND u.role='student' AND u.active=1
         ORDER BY u.created_at ASC`
      )
      .all(req.params.id);
    res.json({ students });
  });

  // Class-wide chronological activity timeline ("học sinh vào học phần gì? học lúc mấy giờ?")
  app.get('/api/classes/:id/activity-timeline', (req, res) => {
    const logs = db
      .prepare(
        `SELECT l.*, u.display_name AS student_name, u.username AS student_username
         FROM student_activity_logs l
         JOIN users u ON u.id = l.student_id
         WHERE u.class_id = ?
         ORDER BY l.started_at DESC LIMIT 100`
      )
      .all(req.params.id);
    res.json({ timeline: logs });
  });

  app.post('/api/classes/:id/students', (req, res) => {
    const user = getOrAutoUser(db, req, res);
    if (!user || user.role !== 'admin') {
      res.status(403).json({
        error: 'Theo quy định phân quyền, chỉ tài khoản Quản trị viên toàn quyền (Admin) mới tạo được tài khoản Học sinh và Giáo viên.',
      });
      return;
    }
    const displayName = String(req.body?.display_name || '').trim();
    if (!displayName) {
      res.status(400).json({ error: 'Vui lòng nhập họ tên học sinh.' });
      return;
    }
    const customUser = String(req.body?.username || '').trim().toLowerCase();
    const username = customUser || `hs_${crypto.randomBytes(3).toString('hex')}`;
    const existing = db.prepare('SELECT id FROM users WHERE username=?').get(username);
    if (existing) {
      res.status(409).json({ error: `Tên đăng nhập "${username}" đã tồn tại.` });
      return;
    }

    const rawPassword = String(req.body?.password || '').trim() || `Hs@${crypto.randomBytes(3).toString('hex')}`;
    const pw = makePasswordSync(rawPassword);
    const id = newId('student');
    const nowStr = new Date().toISOString().slice(0, 19).replace('T', ' ');

    db.prepare(
      'INSERT INTO users(id,username,display_name,role,password_salt,password_hash,class_id,created_by,force_password_change,active) VALUES (?,?,?,?,?,?,?,?,0,1)'
    ).run(id, username, displayName, 'student', pw.salt, pw.hash, req.params.id, user.id);

    db.prepare(
      `INSERT INTO student_activity_logs(
         id, student_id, classroom_id, activity_type, module_name, detail_text, started_at, ended_at
       ) VALUES (?,?,?,?,?,?,?,?)`
    ).run(
      newId('log'),
      id,
      req.params.id,
      'account_created',
      'Khởi tạo tài khoản Học sinh lớp 5',
      `Được tạo bởi ${user.display_name} lúc ${nowStr}`,
      nowStr,
      nowStr
    );

    res.status(201).json({
      student: { id, display_name: displayName, username, class_id: req.params.id },
      initial_password: rawPassword,
      show_once: true,
    });
  });

  app.get('/api/classes/:id/assignments', (req, res) => {
    const rows = db
      .prepare(
        `SELECT a.*, a.round_label AS round,
                (SELECT COUNT(*) FROM practice_sessions s WHERE s.assignment_id=a.id AND s.status='finished') AS completed
         FROM assignments a WHERE a.classroom_id=? AND a.active=1 ORDER BY a.created_at DESC`
      )
      .all(req.params.id);
    res.json({ assignments: rows });
  });

  app.post('/api/classes/:id/assignments', (req, res) => {
    const user = getOrAutoUser(db, req, res);
    if (!user || (user.role !== 'admin' && user.role !== 'teacher')) {
      res.status(403).json({ error: 'Chỉ Quản trị viên hoặc Giáo viên chủ nhiệm mới có quyền giao bài.' });
      return;
    }
    const b = req.body || {};
    const title = String(b.title || '').trim();
    if (!title) {
      res.status(400).json({ error: 'Vui lòng nhập tên bài giao.' });
      return;
    }
    const mode = b.mode === 'exam' ? 'exam' : 'practice';
    const count = mode === 'exam' ? 30 : Math.max(5, Math.min(30, Number(b.question_count) || 12));
    const id = newId('work');
    db.prepare(
      `INSERT INTO assignments(id,classroom_id,teacher_id,title,topic,qtype,mode,round_label,question_count,duration_seconds,due_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?)`
    ).run(
      id,
      req.params.id,
      user.id,
      title,
      String(b.topic || 'all'),
      String(b.qtype || 'all'),
      mode,
      String(b.round || b.round_label || 'Trường'),
      count,
      mode === 'exam' ? 1800 : 0,
      b.due_at || null
    );
    res.status(201).json({ id });
  });

  // 8. Detailed Student Diagnostic Report, Learning Schedule, and Error Remediation Studio
  app.get('/api/students/:id/report', (req, res) => {
    const student = db
      .prepare("SELECT id,username,display_name,class_id,created_at FROM users WHERE id=? AND role='student'")
      .get(req.params.id) as any;
    if (!student) {
      res.status(404).json({ error: 'Không tìm thấy học sinh.' });
      return;
    }
    const classroom = db
      .prepare(
        `SELECT c.id, c.name, c.school_name, u.display_name AS teacher_name
         FROM classrooms c LEFT JOIN users u ON u.id = c.teacher_id
         WHERE c.id = ?`
      )
      .get(student.class_id) as any;

    const byType = db
      .prepare(
        `SELECT a.qtype, COUNT(*) AS total, SUM(a.correct) AS correct,
                COUNT(*)-SUM(a.correct) AS incorrect,
                ROUND(100.0*SUM(a.correct)/COUNT(*),1) AS accuracy
         FROM practice_answers a JOIN practice_sessions s ON s.id=a.session_id
         WHERE s.student_id=? GROUP BY a.qtype ORDER BY total DESC`
      )
      .all(student.id);

    const byTopic = db
      .prepare(
        `SELECT a.topic, COUNT(*) AS total, SUM(a.correct) AS correct,
                COUNT(*)-SUM(a.correct) AS incorrect,
                ROUND(100.0*SUM(a.correct)/COUNT(*),1) AS accuracy
         FROM practice_answers a JOIN practice_sessions s ON s.id=a.session_id
         WHERE s.student_id=? GROUP BY a.topic ORDER BY incorrect DESC, total DESC`
      )
      .all(student.id);

    const attempts = db
      .prepare(
        `SELECT s.id, s.mode, s.round_label, s.topic, s.qtype, s.question_count, s.status,
                s.current_index, s.score, s.duration_seconds, s.started_at, s.updated_at, s.finished_at,
                a.title AS assignment_title,
                (SELECT COUNT(*) FROM practice_answers pa WHERE pa.session_id=s.id AND pa.correct=1) AS correct_count,
                (SELECT COUNT(*) FROM practice_answers pa WHERE pa.session_id=s.id AND pa.correct=0) AS wrong_count
         FROM practice_sessions s
         LEFT JOIN assignments a ON a.id = s.assignment_id
         WHERE s.student_id=?
         ORDER BY s.started_at DESC LIMIT 60`
      )
      .all(student.id);

    // Chronological Activity Timeline ("học phần gì, học lúc mấy giờ, làm trong bao lâu")
    const activityLogs = db
      .prepare(
        `SELECT * FROM student_activity_logs
         WHERE student_id=?
         ORDER BY started_at DESC LIMIT 80`
      )
      .all(student.id);

    // Assignment Schedule Status for this student
    const assignmentSchedule = db
      .prepare(
        `SELECT a.id, a.title, a.mode, a.round_label, a.topic, a.qtype, a.question_count, a.created_at,
                s.id AS attempt_id, s.status AS attempt_status, s.score, s.started_at, s.finished_at, s.duration_seconds
         FROM assignments a
         LEFT JOIN practice_sessions s ON s.assignment_id = a.id AND s.student_id = ?
         WHERE a.classroom_id = ? AND a.active = 1
         ORDER BY a.created_at DESC`
      )
      .all(student.id, student.class_id || 'class_5a_trang_nguyen');

    // Detailed Right & Wrong Answers for Teacher Inspection & Remediation ("thống kê chi tiết đúng sai để chữa cho hs")
    const answerRows = db
      .prepare(
        `SELECT a.session_id, a.q_index, a.question_id, a.qtype, a.topic, a.response_json, a.correct, a.points, a.answered_at,
                s.mode, s.round_label, s.started_at AS session_started_at, s.questions_snapshot
         FROM practice_answers a
         JOIN practice_sessions s ON s.id = a.session_id
         WHERE s.student_id = ?
         ORDER BY a.answered_at DESC LIMIT 160`
      )
      .all(student.id) as any[];

    const notesRows = db
      .prepare(
        `SELECT r.*, u.display_name AS teacher_name
         FROM teacher_remediation_notes r
         LEFT JOIN users u ON u.id = r.teacher_id
         WHERE r.student_id = ?
         ORDER BY r.created_at DESC`
      )
      .all(student.id) as any[];

    const noteByKey = new Map<string, any>();
    for (const n of notesRows) {
      noteByKey.set(`${n.session_id || ''}_${n.question_id || ''}`, n);
      if (n.question_id && !noteByKey.has(n.question_id)) {
        noteByKey.set(n.question_id, n);
      }
    }

    const allDetailedAnswers = answerRows
      .map(r => {
        try {
          const snapshot = JSON.parse(r.questions_snapshot);
          const q = snapshot[r.q_index];
          if (!q) return null;
          const resp = JSON.parse(r.response_json);
          const matchingNote =
            noteByKey.get(`${r.session_id}_${r.question_id}`) || noteByKey.get(r.question_id) || null;
          return {
            session_id: r.session_id,
            q_index: r.q_index + 1,
            question_id: r.question_id,
            qtype: r.qtype,
            game_title: GAME_TITLES[r.qtype] || r.qtype,
            topic: r.topic,
            level: q.level || 2,
            round_label: r.round_label,
            mode: r.mode,
            correct: Boolean(r.correct),
            points: Number(r.points || 0),
            answered_at: r.answered_at,
            session_started_at: r.session_started_at,
            prompt: q.view.prompt,
            options: q.payload.options || null,
            student_response_raw: resp,
            student_response_text: formatReadableResponse(r.qtype, resp, q.payload.options),
            correct_answer_raw: q.payload.answer,
            correct_answer_text: formatReadableAnswer(r.qtype, q.payload.answer, q.payload.options),
            explain: q.payload.explain || '',
            teacher_note: matchingNote?.teacher_note || null,
            resolved: Boolean(matchingNote?.resolved),
            note_id: matchingNote?.id || null,
          };
        } catch {
          return null;
        }
      })
      .filter(Boolean) as any[];

    const detailedMistakes = allDetailedAnswers.filter(a => !a.correct);
    const totalCorrect = allDetailedAnswers.filter(a => a.correct).length;

    const totalSummary = db
      .prepare(
        `SELECT COUNT(*) AS sessions,
                COALESCE(SUM(score),0) AS points,
                COALESCE(SUM(duration_seconds),0) AS total_seconds
         FROM practice_sessions WHERE student_id=? AND status='finished'`
      )
      .get(student.id) as any;

    res.json({
      student: {
        ...student,
        created_by_name: 'Quản trị viên Toàn quyền (Admin)',
      },
      classroom: classroom || { id: student.class_id, name: 'Lớp 5A' },
      by_type: byType,
      by_topic: byTopic,
      attempts,
      activity_logs: activityLogs,
      assignment_schedule: assignmentSchedule,
      detailed_mistakes: detailedMistakes,
      all_answers: allDetailedAnswers,
      remediation_notes: notesRows,
      summary: {
        ...totalSummary,
        total_answered: allDetailedAnswers.length,
        total_correct: totalCorrect,
        total_mistakes: detailedMistakes.length,
      },
    });
  });

  // Save Teacher Remediation Note ("Ghi chú hướng dẫn chữa bài của GVCN & đánh dấu đã chữa")
  app.post('/api/students/:id/remediation-note', (req, res) => {
    const user = getOrAutoUser(db, req, res);
    if (!user || (user.role !== 'admin' && user.role !== 'teacher')) {
      res.status(403).json({ error: 'Chỉ Giáo viên chủ nhiệm hoặc Quản trị viên mới có quyền ghi chú chữa bài.' });
      return;
    }
    const studentId = req.params.id;
    const sessionId = req.body?.session_id ? String(req.body.session_id) : null;
    const questionId = req.body?.question_id ? String(req.body.question_id) : null;
    const teacherNote = String(req.body?.teacher_note || '').trim();
    const resolved = req.body?.resolved ? 1 : 0;

    if (!teacherNote) {
      res.status(400).json({ error: 'Vui lòng nhập nội dung hướng dẫn chữa bài.' });
      return;
    }

    const existing = db
      .prepare(
        'SELECT id FROM teacher_remediation_notes WHERE student_id=? AND COALESCE(session_id,"")=? AND COALESCE(question_id,"")=?'
      )
      .get(studentId, sessionId || '', questionId || '') as { id: string } | undefined;

    if (existing) {
      db.prepare(
        'UPDATE teacher_remediation_notes SET teacher_note=?, resolved=?, teacher_id=?, created_at=CURRENT_TIMESTAMP WHERE id=?'
      ).run(teacherNote, resolved, user.id, existing.id);
      res.json({ ok: true, id: existing.id });
    } else {
      const id = newId('rem');
      db.prepare(
        `INSERT INTO teacher_remediation_notes(id, student_id, teacher_id, session_id, question_id, teacher_note, resolved)
         VALUES (?,?,?,?,?,?,?)`
      ).run(id, studentId, user.id, sessionId, questionId, teacherNote, resolved);
      res.status(201).json({ ok: true, id });
    }
  });

  // Teacher inspection of any full attempt (all questions, student answers, correct answers, explanations)
  app.get('/api/practice/:id/teacher-review', (req, res) => {
    const s = db.prepare('SELECT * FROM practice_sessions WHERE id=?').get(req.params.id) as any;
    if (!s) {
      res.status(404).json({ error: 'Không tìm thấy lượt làm bài.' });
      return;
    }
    const student = db
      .prepare('SELECT id, username, display_name, class_id FROM users WHERE id=?')
      .get(s.student_id);
    res.json({
      student,
      attempt: completedAttempt(db, s),
    });
  });

  app.get('/api/students/:id/writing', (req, res) => {
    const rows = db
      .prepare(
        `SELECT w.*, p.prompt, p.topic, p.rubric, p.total_points
         FROM writing_submissions w JOIN writing_prompts p ON p.id=w.prompt_id
         WHERE w.student_id=? ORDER BY w.submitted_at DESC LIMIT 50`
      )
      .all(req.params.id) as any[];
    res.json({
      submissions: rows.map(r => ({ ...r, rubric: JSON.parse(r.rubric) })),
    });
  });

  app.post('/api/writing/:id/grade', (req, res) => {
    const user = getOrAutoUser(db, req, res);
    if (!user || (user.role !== 'admin' && user.role !== 'teacher')) {
      res.status(403).json({ error: 'Chỉ Giáo viên chủ nhiệm hoặc Quản trị viên mới có quyền chấm bài.' });
      return;
    }
    const score = Number(req.body?.score);
    const feedback = String(req.body?.teacher_feedback || '').trim();
    if (!Number.isInteger(score) || score < 0 || score > 60 || !feedback) {
      res.status(400).json({ error: 'Vui lòng nhập điểm (0–60) và nhận xét chi tiết.' });
      return;
    }
    db.prepare(
      "UPDATE writing_submissions SET score=?, teacher_feedback=?, graded_by=?, status='graded', graded_at=CURRENT_TIMESTAMP WHERE id=?"
    ).run(score, feedback, user.id, req.params.id);
    res.json({ ok: true });
  });

  // 9. Full Administrator Privilege Endpoints (Manage Teachers, Classes, Users, and 3,906-Question Bank)
  app.get('/api/admin/overview', (_req, res) => {
    const counts = db
      .prepare(
        `SELECT
          (SELECT COUNT(*) FROM users WHERE role='admin' AND active=1) AS admins,
          (SELECT COUNT(*) FROM users WHERE role='teacher' AND active=1) AS teachers,
          (SELECT COUNT(*) FROM users WHERE role='student' AND active=1) AS students,
          (SELECT COUNT(*) FROM classrooms WHERE active=1) AS classrooms,
          (SELECT COUNT(*) FROM practice_sessions WHERE status='finished') AS finished,
          (SELECT COUNT(*) FROM student_activity_logs) AS activity_logs,
          (SELECT COUNT(*) FROM question_bank WHERE active=1) AS questions,
          (SELECT COUNT(*) FROM writing_prompts WHERE active=1) AS writing_prompts`
      )
      .get();

    const teachers = db
      .prepare(
        `SELECT u.id, u.username, u.display_name, u.class_id, u.active, u.created_at,
                (SELECT GROUP_CONCAT(c.name, ', ') FROM classrooms c WHERE c.teacher_id=u.id AND c.active=1) AS homeroom_classes,
                (SELECT COUNT(*) FROM users s JOIN classrooms c ON c.id=s.class_id WHERE c.teacher_id=u.id AND s.role='student' AND s.active=1) AS managed_students
         FROM users u
         WHERE u.role='teacher' AND u.active=1
         ORDER BY u.created_at ASC`
      )
      .all();

    const allUsers = db
      .prepare(
        `SELECT u.id, u.username, u.display_name, u.role, u.class_id, u.active, u.created_at,
                c.name AS class_name
         FROM users u
         LEFT JOIN classrooms c ON c.id = u.class_id
         WHERE u.active = 1
         ORDER BY CASE u.role WHEN 'admin' THEN 1 WHEN 'teacher' THEN 2 ELSE 3 END, u.created_at DESC`
      )
      .all();

    const recentAudit = db
      .prepare(
        `SELECT a.action, a.created_at, u.display_name AS actor, a.target_id, a.details
         FROM action_audit a LEFT JOIN users u ON u.id=a.actor_id ORDER BY a.id DESC LIMIT 20`
      )
      .all();

    res.json({
      counts,
      teachers,
      users: allUsers,
      recent: recentAudit,
    });
  });

  // Admin: Create a new Homeroom Teacher (Giáo viên chủ nhiệm) account and optionally create/assign a class
  app.post('/api/admin/teachers', (req, res) => {
    const user = getOrAutoUser(db, req, res);
    if (!user || user.role !== 'admin') {
      res.status(403).json({ error: 'Chỉ Quản trị viên toàn quyền (Admin) mới có quyền tạo tài khoản Giáo viên chủ nhiệm.' });
      return;
    }
    const displayName = String(req.body?.display_name || '').trim();
    const username = String(req.body?.username || '').trim().toLowerCase() || `gvcn_${crypto.randomBytes(2).toString('hex')}`;
    const rawPassword = String(req.body?.password || '').trim() || `Gvcn@${crypto.randomBytes(3).toString('hex')}`;
    const className = String(req.body?.class_name || '').trim();
    const schoolName = String(req.body?.school_name || 'Trường Tiểu học Chu Văn An').trim();
    const assignClassId = String(req.body?.class_id || '').trim();

    if (!displayName) {
      res.status(400).json({ error: 'Vui lòng nhập họ tên Giáo viên chủ nhiệm.' });
      return;
    }
    const existing = db.prepare('SELECT id FROM users WHERE username=?').get(username);
    if (existing) {
      res.status(409).json({ error: `Tên đăng nhập "${username}" đã tồn tại.` });
      return;
    }

    const pw = makePasswordSync(rawPassword);
    const teacherId = newId('teacher');
    let targetClassId: string | null = assignClassId || null;

    if (className) {
      targetClassId = newId('class');
      db.prepare(
        'INSERT INTO classrooms(id,teacher_id,name,school_name,description,active) VALUES (?,?,?,?,?,1)'
      ).run(
        targetClassId,
        teacherId,
        className,
        schoolName,
        `Lớp do GVCN ${displayName} trực tiếp quản lý và theo dõi tiến độ ôn thi Trạng Nguyên.`
      );
    } else if (targetClassId) {
      db.prepare('UPDATE classrooms SET teacher_id=? WHERE id=?').run(teacherId, targetClassId);
    }

    db.prepare(
      'INSERT INTO users(id,username,display_name,role,password_salt,password_hash,class_id,created_by,force_password_change,active) VALUES (?,?,?,?,?,?,?,?,0,1)'
    ).run(teacherId, username, displayName, 'teacher', pw.salt, pw.hash, targetClassId, user.id);

    db.prepare('INSERT INTO action_audit(actor_id,action,target_id,details) VALUES (?,?,?,?)').run(
      user.id,
      'create_homeroom_teacher',
      teacherId,
      `Tạo GV Chủ nhiệm ${displayName} (${username}) phụ trách lớp ${className || targetClassId || 'mới'}`
    );

    res.status(201).json({
      teacher: {
        id: teacherId,
        username,
        display_name: displayName,
        role: 'teacher',
        class_id: targetClassId,
      },
      initial_password: rawPassword,
      class_id: targetClassId,
    });
  });

  // Admin / Teacher: Reset password for any user account
  app.post('/api/admin/users/:id/reset-password', (req, res) => {
    const user = getOrAutoUser(db, req, res);
    if (!user || (user.role !== 'admin' && user.role !== 'teacher')) {
      res.status(403).json({ error: 'Không có quyền đặt lại mật khẩu.' });
      return;
    }
    const target = db.prepare('SELECT * FROM users WHERE id=?').get(req.params.id) as any;
    if (!target) {
      res.status(404).json({ error: 'Không tìm thấy tài khoản.' });
      return;
    }
    if (user.role === 'teacher' && target.role !== 'student') {
      res.status(403).json({ error: 'Giáo viên chủ nhiệm chỉ có thể đặt lại mật khẩu cho học sinh.' });
      return;
    }
    const newPassword = String(req.body?.password || '').trim() || `Smart5@${crypto.randomBytes(3).toString('hex')}`;
    const pw = makePasswordSync(newPassword);
    db.prepare('UPDATE users SET password_salt=?, password_hash=?, updated_at=CURRENT_TIMESTAMP WHERE id=?').run(
      pw.salt,
      pw.hash,
      target.id
    );
    res.json({ ok: true, username: target.username, display_name: target.display_name, new_password: newPassword });
  });

  // Admin: Reassign Homeroom Teacher for a Classroom
  app.patch('/api/admin/classes/:id', (req, res) => {
    const user = getOrAutoUser(db, req, res);
    if (!user || user.role !== 'admin') {
      res.status(403).json({ error: 'Chỉ Quản trị viên toàn quyền mới có quyền phân công lại Giáo viên chủ nhiệm.' });
      return;
    }
    const teacherId = String(req.body?.teacher_id || '').trim();
    const name = req.body?.name ? String(req.body.name).trim() : null;
    if (teacherId) {
      db.prepare('UPDATE classrooms SET teacher_id=? WHERE id=?').run(teacherId, req.params.id);
      db.prepare('UPDATE users SET class_id=? WHERE id=?').run(req.params.id, teacherId);
    }
    if (name) {
      db.prepare('UPDATE classrooms SET name=? WHERE id=?').run(name, req.params.id);
    }
    res.json({ ok: true });
  });

  // Admin & Teacher Question Bank Explorer & Editor
  app.get('/api/admin/questions', (req, res) => {
    const search = String(req.query.search || '').trim().slice(0, 80);
    const qtype = String(req.query.qtype || '').trim();
    const topic = String(req.query.topic || '').trim();
    const level = Number(req.query.level || 0);
    const offset = Math.max(0, Number(req.query.offset) || 0);
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));

    const conds: string[] = [];
    const binds: any[] = [];
    if (search) {
      conds.push('(id LIKE ? OR topic LIKE ? OR payload LIKE ?)');
      binds.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (qtype && qtype !== 'all') {
      conds.push('qtype = ?');
      binds.push(qtype);
    }
    if (topic && topic !== 'all') {
      conds.push('topic = ?');
      binds.push(topic);
    }
    if (level >= 1 && level <= 3) {
      conds.push('level = ?');
      binds.push(level);
    }

    const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
    const rows = db
      .prepare(
        `SELECT id,qtype,topic,level,origin,source,rights_status,review_note,active,revision,payload
         FROM question_bank ${where} ORDER BY id DESC LIMIT ? OFFSET ?`
      )
      .all(...binds, limit, offset) as any[];
    const n = db
      .prepare(`SELECT COUNT(*) AS n FROM question_bank ${where}`)
      .get(...binds) as { n: number };

    res.json({
      questions: rows.map(r => ({ ...r, payload: JSON.parse(r.payload) })),
      total: n.n,
      offset,
      limit,
    });
  });

  // Admin & Teacher: Add a brand-new verified Grade 5 question directly to question_bank
  app.post('/api/admin/questions', (req, res) => {
    const user = getOrAutoUser(db, req, res);
    if (!user || (user.role !== 'admin' && user.role !== 'teacher')) {
      res.status(403).json({ error: 'Chỉ Quản trị viên hoặc Giáo viên mới có quyền thêm câu hỏi mới.' });
      return;
    }
    const b = req.body || {};
    const qtype = TYPES.includes(b.qtype) ? b.qtype : 'mcq';
    const topic = String(b.topic || 'chinh-ta').trim();
    const level = Math.max(1, Math.min(3, Number(b.level) || 2));
    const prompt = String(b.prompt || '').trim();
    const explain = String(b.explain || '').trim();

    if (!prompt) {
      res.status(400).json({ error: 'Nội dung câu hỏi (prompt) không được để trống.' });
      return;
    }

    const id = newId(`vn5_custom_${qtype}`);
    const payloadObj: Record<string, any> = {
      id,
      type: qtype,
      topic,
      level,
      prompt,
      answer: b.answer,
      explain: explain || 'Câu hỏi bổ sung bởi Giáo viên / Quản trị viên.',
      origin: `created_by_${user.username}`,
      source: 'Biên soạn trực tiếp trên Việt Ngữ Smart 5',
      rights_status: 'cleared',
    };
    if (Array.isArray(b.options)) payloadObj.options = b.options;
    if (Array.isArray(b.groups)) payloadObj.groups = b.groups;
    if (Array.isArray(b.aliases)) payloadObj.aliases = b.aliases;

    db.prepare(
      `INSERT INTO question_bank(id,qtype,topic,level,payload,origin,source,rights_status,review_note,active)
       VALUES (?,?,?,?,?,?,?,'cleared','verified_custom',1)`
    ).run(id, qtype, topic, level, JSON.stringify(payloadObj), payloadObj.origin, payloadObj.source);

    db.prepare('INSERT INTO action_audit(actor_id,action,target_id,details) VALUES (?,?,?,?)').run(
      user.id,
      'create_question',
      id,
      `Thêm câu hỏi mới [${qtype} · ${topic} · Mức ${level}]: ${prompt.slice(0, 60)}`
    );

    res.status(201).json({ ok: true, id, question: payloadObj });
  });

  app.patch('/api/admin/questions/:id', (req, res) => {
    const user = getOrAutoUser(db, req, res);
    if (!user || (user.role !== 'admin' && user.role !== 'teacher')) {
      res.status(403).json({ error: 'Không có quyền chỉnh sửa ngân hàng câu hỏi.' });
      return;
    }
    const qid = decodeURIComponent(req.params.id);
    const prev = db.prepare('SELECT * FROM question_bank WHERE id=?').get(qid) as any;
    if (!prev) {
      res.status(404).json({ error: 'Không tìm thấy câu hỏi.' });
      return;
    }
    const b = req.body || {};
    const active = typeof b.active === 'boolean' ? (b.active ? 1 : 0) : prev.active;
    const payload = b.payload !== undefined ? b.payload : JSON.parse(prev.payload);
    const level = b.level !== undefined ? Number(b.level) : prev.level;
    const topic = b.topic !== undefined ? String(b.topic) : prev.topic;
    db.prepare(
      'UPDATE question_bank SET payload=?, active=?, level=?, topic=?, revision=revision+1, updated_at=CURRENT_TIMESTAMP WHERE id=?'
    ).run(JSON.stringify(payload), active, level, topic, prev.id);
    res.json({ ok: true });
  });

  if (process.env.NODE_ENV !== 'production' && !process.env.NETLIFY) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (!process.env.NETLIFY) {
    const distPath = path.join(ROOT_DIR, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  if (!process.env.NETLIFY && process.env.NODE_ENV !== 'test') {
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Việt Ngữ Smart 5 V6.0 running on http://0.0.0.0:${PORT}`);
    });
  }
  return app;
}

if (!process.env.NETLIFY) {
  createApp();
}
