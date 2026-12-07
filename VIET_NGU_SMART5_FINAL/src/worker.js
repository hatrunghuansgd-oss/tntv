const COOKIE = 'vn5_session';
const STRONG_COOKIE = '__Host-vn5_session';
const SESSION_DAYS = 7;
const PBKDF2_ITERATIONS = 170000;
const TYPES = ['mcq', 'fill', 'match', 'order', 'classify', 'choose'];
const ROUND_LEVEL = { 'Tự do': 0.15, 'Điều kiện': 0.23, 'Trường': 0.33, 'Xã': 0.5, 'Tỉnh': 0.68, 'Quốc gia': 0.8 };
const encoder = new TextEncoder();

function reply(data, status = 200, headers = {}) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff', ...headers } });
}
class HttpError extends Error { constructor(status, message) { super(message); this.status = status; } }
function fail(status, text) { throw new HttpError(status, text); }
function nowIso() { return new Date().toISOString(); }
function future(days) { return new Date(Date.now() + days * 86400000).toISOString(); }
function newId(prefix) { return `${prefix}_${crypto.randomUUID().replaceAll('-', '')}`; }
function hex(bytes) { return [...bytes].map(b => b.toString(16).padStart(2, '0')).join(''); }
function fromHex(value) { return Uint8Array.from(value.match(/.{1,2}/g) || [], b => parseInt(b, 16)); }
function safeCompare(a, b) { const x = String(a || ''), y = String(b || ''); let diff = x.length ^ y.length; for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x.charCodeAt(i) || 0) ^ (y.charCodeAt(i) || 0); return diff === 0; }
async function digest(value) { return hex(new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(value)))); }
async function makePassword(password) { const salt = crypto.getRandomValues(new Uint8Array(16)); return { salt: hex(salt), hash: await passwordHash(password, hex(salt)) }; }
async function passwordHash(password, saltHex) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: fromHex(saltHex), iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' }, key, 256);
  return hex(new Uint8Array(bits));
}
function cookieName(request) { const h = new URL(request.url).hostname; return h === 'localhost' || h === '127.0.0.1' ? COOKIE : STRONG_COOKIE; }
function cookieHeader(request, value, maxAge) { const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : ''; return `${cookieName(request)}=${value}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${maxAge}${secure}`; }
function readCookie(request) { const match = (request.headers.get('Cookie') || '').match(/(?:^|;\s*)(?:__Host-vn5_session|vn5_session)=([^;]+)/); return match?.[1] || ''; }
async function parseJson(request, maxLength = 120000) { const text = await request.text(); if (text.length > maxLength) fail(413, 'Dữ liệu gửi lên quá lớn.'); try { return JSON.parse(text || '{}'); } catch { fail(400, 'Dữ liệu JSON không hợp lệ.'); } }
function requireText(value, label, maxLength = 120) { const s = String(value ?? '').trim(); if (!s || s.length > maxLength) fail(400, `${label} phải có từ 1 đến ${maxLength} ký tự.`); return s; }
function requireUsername(value) { const s = String(value ?? '').trim().toLowerCase(); if (!/^[a-z0-9][a-z0-9._-]{2,31}$/.test(s)) fail(400, 'Tên đăng nhập: 3–32 ký tự chữ thường, số, dấu chấm, gạch hoặc gạch dưới.'); return s; }
function validPassword(value) { const p = String(value || ''); if (p.length < 12 || p.length > 128) fail(400, 'Mật khẩu phải có ít nhất 12 và tối đa 128 ký tự.'); return p; }
function ownedClass(user, classroom) { if (!classroom || !classroom.active) fail(404, 'Không tìm thấy lớp.'); if (user.role !== 'admin' && classroom.teacher_id !== user.id) fail(403, 'Bạn không có quyền với lớp này.'); return classroom; }
function guardRole(user, ...roles) { if (!roles.includes(user.role)) fail(403, 'Tài khoản không có quyền thực hiện thao tác này.'); }
async function getClass(env, user, id) { const row = await env.DB.prepare('SELECT * FROM classrooms WHERE id=?').bind(id).first(); return ownedClass(user, row); }
async function audit(env, user, action, target, details = '') { await env.DB.prepare('INSERT INTO action_audit(actor_id,action,target_id,details) VALUES (?,?,?,?)').bind(user?.id || null, action, target || null, details).run(); }
function userPublic(u) { return { id: u.id, username: u.username, display_name: u.display_name, role: u.role, class_id: u.class_id, force_password_change: Boolean(u.force_password_change) }; }
async function currentUser(request, env) {
  const raw = readCookie(request); if (!raw || raw.length < 30) return null;
  const tokenHash = await digest(raw);
  return await env.DB.prepare('SELECT u.* FROM auth_sessions a JOIN users u ON u.id=a.user_id WHERE a.token_hash=? AND a.expires_at>? AND u.active=1').bind(tokenHash, nowIso()).first();
}
function normalizeFill(value) {
  let s = String(value ?? '').normalize('NFC').trim().toLocaleLowerCase('vi').replace(/^[.,!?;:"'“”‘’()[\]\s]+|[.,!?;:"'“”‘’()[\]\s]+$/g, '').replace(/\s+/g, ' ');
  const tones = { 'oà':'òa','oá':'óa','oả':'ỏa','oã':'õa','oạ':'ọa','oè':'òe','oé':'óe','oẻ':'ỏe','oẽ':'õe','oẹ':'ọe','uỳ':'ùy','uý':'úy','uỷ':'ủy','uỹ':'ũy','uỵ':'ụy' };
  for (const [k, v] of Object.entries(tones)) s = s.replaceAll(k, v);
  return s;
}
function randomShuffle(arr) { const out = arr.slice(); for (let i = out.length - 1; i > 0; i--) { const a = new Uint32Array(1); crypto.getRandomValues(a); const j = a[0] % (i + 1); [out[i], out[j]] = [out[j], out[i]]; } return out; }
function viewQuestion(row) {
  const p = row.payload;
  const base = { id: row.id, type: row.qtype, topic: row.topic, level: row.level, prompt: p.prompt, options: p.options || null };
  if (row.qtype === 'match') { base.left = p.answer.map(pair => pair[0]); base.right = randomShuffle(p.answer.map(pair => pair[1])); }
  if (row.qtype === 'classify') { base.items = randomShuffle(p.answer.map(pair => pair[0])); base.groups = p.groups || [...new Set(p.answer.map(pair => pair[1]))]; }
  if (row.qtype === 'order') { base.tiles = randomShuffle(p.answer); }
  return base;
}
function gradeQuestion(row, response) {
  const p = row.payload;
  let correct = false;
  if (row.qtype === 'mcq' || row.qtype === 'choose') correct = Number.isInteger(response) && response === Number(p.answer);
  if (row.qtype === 'fill') { const allow = [p.answer, ...(Array.isArray(p.aliases) ? p.aliases : [])]; correct = allow.some(x => normalizeFill(x) === normalizeFill(response)); }
  if (row.qtype === 'order') correct = Array.isArray(response) && response.length === p.answer.length && response.every((x, i) => String(x) === String(p.answer[i]));
  if (row.qtype === 'match' || row.qtype === 'classify') {
    correct = response && typeof response === 'object' && !Array.isArray(response) && p.answer.every(([a,b]) => String(response[a] ?? '') === String(b));
  }
  return { correct: Boolean(correct), points: correct ? 10 : 0, answer: p.answer, explain: p.explain || 'Em hãy ôn lại kiến thức liên quan và luyện thêm câu tương tự.' };
}
function roundRatio(round) { return ROUND_LEVEL[round] ?? 0.35; }
async function drawRows(env, type, topic, count, ratio, used) {
  if (!TYPES.includes(type)) return [];
  let sql = 'SELECT id, qtype, topic, level, payload FROM question_bank WHERE active=1 AND qtype=?';
  const binds = [type];
  if (topic && topic !== 'all') { sql += ' AND topic=?'; binds.push(topic); }
  sql += ' ORDER BY RANDOM() LIMIT 220';
  const rows = (await env.DB.prepare(sql).bind(...binds).all()).results.map(row => ({ ...row, payload: JSON.parse(row.payload) })).filter(row => !used.has(row.id));
  const hard = randomShuffle(rows.filter(r => r.level >= 2));
  const easy = randomShuffle(rows.filter(r => r.level < 2));
  const targetHard = Math.min(count, Math.round(count * ratio));
  const selected = [...hard.slice(0, targetHard)];
  selected.push(...easy.slice(0, count - selected.length));
  if (selected.length < count) selected.push(...hard.slice(targetHard, targetHard + count - selected.length));
  selected.forEach(r => used.add(r.id));
  return selected.slice(0, count);
}
async function selectQuestions(env, { mode, qtype, topic, count, round }) {
  const used = new Set(); const ratio = roundRatio(round);
  let rows = [];
  if (mode === 'exam' && qtype === 'all' && topic === 'all') {
    const quota = { mcq: 8, fill: 5, match: 4, order: 4, classify: 4, choose: 5 };
    for (const ty of TYPES) rows.push(...await drawRows(env, ty, 'all', quota[ty], ratio, used));
  } else if (qtype !== 'all') {
    rows = await drawRows(env, qtype, topic, count, ratio, used);
  } else {
    for (const ty of TYPES) rows.push(...await drawRows(env, ty, topic, Math.ceil(count / TYPES.length) + 2, ratio, used));
  }
  rows = randomShuffle(rows).slice(0, count);
  if (rows.length < count && mode === 'exam') fail(409, `Ngân hàng hiện chỉ có ${rows.length} câu phù hợp, chưa đủ ${count} câu cho đề này.`);
  if (!rows.length) fail(404, 'Chưa có câu hỏi phù hợp với bộ lọc.');
  return rows.map(row => ({ ...row, view: viewQuestion(row) }));
}
function parseSnapshot(s) { return JSON.parse(s.questions_snapshot); }
function displayAttempt(s, answers = []) {
  const answeredByIndex = new Map(answers.map(a => [a.q_index, a]));
  const questions = parseSnapshot(s).map((row, index) => ({ ...row.view, index, submitted: answeredByIndex.has(index), response: answeredByIndex.has(index) ? JSON.parse(answeredByIndex.get(index).response_json) : null }));
  return { id:s.id, mode:s.mode, round:s.round_label, topic:s.topic, qtype:s.qtype, status:s.status, started_at:s.started_at, expires_at:s.expires_at, duration_seconds:s.duration_seconds, current_index:s.current_index, question_count:s.question_count, score:s.score, answered:answers.length, questions };
}
async function completedAttempt(env, s) {
  const answers = (await env.DB.prepare('SELECT * FROM practice_answers WHERE session_id=? ORDER BY q_index').bind(s.id).all()).results;
  return { ...displayAttempt(s, answers), details: parseSnapshot(s).map((q, i) => {
    const a = answers.find(v => v.q_index === i);
    return { question: q.view, response: a ? JSON.parse(a.response_json) : null, correct: Boolean(a?.correct), points: a?.points || 0, answer: q.payload.answer, explain: q.payload.explain || '' };
  }) };
}
async function finishAttempt(env, s) {
  if (s.status === 'finished') return s;
  const agg = await env.DB.prepare('SELECT COALESCE(SUM(points),0) AS total FROM practice_answers WHERE session_id=?').bind(s.id).first();
  const score = agg?.total || 0;
  await env.DB.prepare("UPDATE practice_sessions SET status='finished',score=?,finished_at=CURRENT_TIMESTAMP,updated_at=CURRENT_TIMESTAMP WHERE id=? AND status='in_progress'").bind(score, s.id).run();
  return { ...s, status: 'finished', score };
}
async function ownAttempt(env, user, id) { guardRole(user, 'student'); const s = await env.DB.prepare('SELECT * FROM practice_sessions WHERE id=? AND student_id=?').bind(id, user.id).first(); if (!s) fail(404, 'Không tìm thấy lượt luyện của em.'); return s; }
function makeStudentPassword() { const parts = new Uint8Array(9); crypto.getRandomValues(parts); return `Hs@${hex(parts).slice(0, 14)}`; }
function isJsonRequest(request) { return request.headers.get('content-type')?.includes('application/json'); }

async function handleApi(request, env) {
  const url = new URL(request.url), path = url.pathname;
  const method = request.method;
  if (!env.DB) fail(503, 'Chưa cấu hình cơ sở dữ liệu D1.');
  if (method !== 'GET' && method !== 'HEAD') {
    const origin = request.headers.get('origin'); if (origin && origin !== url.origin) fail(403, 'Yêu cầu khác nguồn bị từ chối.');
    if (!isJsonRequest(request) || request.headers.get('x-vn5-request') !== '1') fail(415, 'Yêu cầu phải là JSON có tiêu đề xác thực phiên.');
  }
  if (path === '/api/health' && method === 'GET') {
    const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM question_bank WHERE active=1').first();
    return reply({ ok:true, system:'Viet Ngu Smart 5', version:'4.0', active_questions:n.n });
  }
  if (path === '/api/config' && method === 'GET') { const row = await env.DB.prepare('SELECT COUNT(*) AS n FROM users').first(); return reply({ initialized:row.n > 0, title:'Việt Ngữ Smart 5', grade:5 }); }
  if (path === '/api/setup' && method === 'POST') {
    const count = await env.DB.prepare('SELECT COUNT(*) AS n FROM users').first(); if (count.n) fail(409, 'Hệ thống đã khởi tạo.');
    const body = await parseJson(request);
    if (!env.SETUP_TOKEN || !env.INITIAL_ADMIN_PASSWORD || !env.INITIAL_TEACHER_PASSWORD) fail(503, 'Chưa đặt đủ ba bí mật khởi tạo trong Cloudflare.');
    if (!safeCompare(body.setup_token, env.SETUP_TOKEN)) fail(403, 'Mã thiết lập không đúng.');
    const passAdmin = await makePassword(validPassword(env.INITIAL_ADMIN_PASSWORD));
    const passTeacher = await makePassword(validPassword(env.INITIAL_TEACHER_PASSWORD));
    const adminId = newId('u'), teachId = newId('u');
    await env.DB.batch([
      env.DB.prepare('INSERT INTO users(id,username,display_name,role,password_salt,password_hash,force_password_change) VALUES (?,?,?,?,?,?,1)').bind(adminId,'admin','Quản trị viên','admin',passAdmin.salt,passAdmin.hash),
      env.DB.prepare('INSERT INTO users(id,username,display_name,role,password_salt,password_hash,force_password_change) VALUES (?,?,?,?,?,?,1)').bind(teachId,'giaovien','Giáo viên mặc định','teacher',passTeacher.salt,passTeacher.hash)
    ]);
    await audit(env, {id:adminId}, 'initialize', 'system', 'Tạo hai tài khoản mặc định; không lưu mật khẩu thô.');
    return reply({ ok:true, message:'Đã tạo tài khoản admin và giaovien. Cả hai được yêu cầu đổi mật khẩu ở lần đăng nhập đầu tiên.' }, 201);
  }
  if (path === '/api/auth/login' && method === 'POST') {
    const b = await parseJson(request);
    const username = requireUsername(b.username); const password = String(b.password || '');
    if (password.length > 128) fail(400, 'Mật khẩu không hợp lệ.');
    const u = await env.DB.prepare('SELECT * FROM users WHERE username=? AND active=1').bind(username).first();
    if (!u) fail(401, 'Tài khoản hoặc mật khẩu không đúng.');
    if (u.locked_until && u.locked_until > nowIso()) fail(429, 'Đăng nhập sai quá nhiều lần. Hãy thử lại sau.');
    const hash = await passwordHash(password, u.password_salt);
    if (!safeCompare(hash, u.password_hash)) {
      const n = (u.failed_logins || 0) + 1; const lock = n >= 8 ? new Date(Date.now() + 15 * 60000).toISOString() : null;
      await env.DB.prepare('UPDATE users SET failed_logins=?,locked_until=? WHERE id=?').bind(n >= 8 ? 0 : n, lock, u.id).run();
      fail(401, 'Tài khoản hoặc mật khẩu không đúng.');
    }
    await env.DB.prepare('UPDATE users SET failed_logins=0,locked_until=NULL WHERE id=?').bind(u.id).run();
    const token = hex(crypto.getRandomValues(new Uint8Array(32)));
    await env.DB.prepare('INSERT INTO auth_sessions(token_hash,user_id,expires_at) VALUES (?,?,?)').bind(await digest(token),u.id,future(SESSION_DAYS)).run();
    return reply({ user:userPublic(u) }, 200, { 'Set-Cookie': cookieHeader(request, token, SESSION_DAYS * 86400) });
  }
  const user = await currentUser(request, env);
  if (path === '/api/session' && method === 'GET') return reply({ user:user ? userPublic(user) : null });
  if (!user) fail(401, 'Vui lòng đăng nhập.');
  if (path === '/api/auth/logout' && method === 'POST') {
    const c = readCookie(request); if (c) await env.DB.prepare('DELETE FROM auth_sessions WHERE token_hash=?').bind(await digest(c)).run();
    return reply({ok:true},200,{'Set-Cookie':cookieHeader(request,'',0)});
  }
  if (path === '/api/auth/password' && method === 'POST') {
    const b = await parseJson(request); const oldPw = String(b.old_password || ''), newPw = validPassword(b.new_password);
    const oldHash = await passwordHash(oldPw, user.password_salt); if (!safeCompare(oldHash,user.password_hash)) fail(403,'Mật khẩu hiện tại không đúng.');
    if (newPw === oldPw) fail(400,'Mật khẩu mới phải khác mật khẩu cũ.');
    const pw = await makePassword(newPw);
    await env.DB.prepare('UPDATE users SET password_salt=?,password_hash=?,force_password_change=0,updated_at=CURRENT_TIMESTAMP WHERE id=?').bind(pw.salt,pw.hash,user.id).run();
    await audit(env,user,'password_changed',user.id);
    return reply({ok:true});
  }
  if (user.force_password_change) fail(428, 'Bạn cần đổi mật khẩu mặc định trước khi sử dụng.');

  if (path === '/api/library' && method === 'GET') {
    const types = (await env.DB.prepare('SELECT qtype,COUNT(*) AS n FROM question_bank WHERE active=1 GROUP BY qtype').all()).results;
    const topics = (await env.DB.prepare('SELECT topic,COUNT(*) AS n FROM question_bank WHERE active=1 GROUP BY topic ORDER BY n DESC').all()).results;
    const meta = await env.DB.prepare('SELECT version FROM bank_meta WHERE id=1').first();
    return reply({ types, topics, version:meta?.version || 1 });
  }

  if (path === '/api/classes' && method === 'GET') {
    guardRole(user,'admin','teacher');
    let rows;
    if (user.role === 'admin') rows = (await env.DB.prepare('SELECT c.*,u.display_name AS teacher_name,(SELECT COUNT(*) FROM users s WHERE s.class_id=c.id AND s.role=\'student\' AND s.active=1) AS student_count FROM classrooms c JOIN users u ON u.id=c.teacher_id WHERE c.active=1 ORDER BY c.created_at DESC').all()).results;
    else rows = (await env.DB.prepare('SELECT c.*,u.display_name AS teacher_name,(SELECT COUNT(*) FROM users s WHERE s.class_id=c.id AND s.role=\'student\' AND s.active=1) AS student_count FROM classrooms c JOIN users u ON u.id=c.teacher_id WHERE c.active=1 AND c.teacher_id=? ORDER BY c.created_at DESC').bind(user.id).all()).results;
    return reply({ classes:rows });
  }
  if (path === '/api/classes' && method === 'POST') {
    guardRole(user,'admin','teacher'); const b = await parseJson(request);
    const teacherId = user.role === 'admin' ? requireText(b.teacher_id || user.id,'Giáo viên') : user.id;
    const t = await env.DB.prepare('SELECT id,role,active FROM users WHERE id=?').bind(teacherId).first(); if (!t || t.role !== 'teacher' || !t.active) fail(400, 'Giáo viên phụ trách không hợp lệ.');
    const id = newId('class');
    await env.DB.prepare('INSERT INTO classrooms(id,teacher_id,name,school_name,description) VALUES (?,?,?,?,?)').bind(id,teacherId,requireText(b.name,'Tên lớp',80),String(b.school_name||'').slice(0,120),String(b.description||'').slice(0,300)).run();
    await audit(env,user,'class_created',id); return reply({id},201);
  }
  let match = path.match(/^\/api\/classes\/([^/]+)$/);
  if (match && method === 'PATCH') {
    guardRole(user,'admin','teacher'); const c = await getClass(env,user,match[1]), b = await parseJson(request);
    const name = requireText(b.name || c.name,'Tên lớp',80), school = String(b.school_name ?? c.school_name).slice(0,120);
    const teacherId = user.role === 'admin' && b.teacher_id ? String(b.teacher_id) : c.teacher_id;
    if (teacherId !== c.teacher_id) { const t = await env.DB.prepare("SELECT role,active FROM users WHERE id=?").bind(teacherId).first(); if (!t || t.role !== 'teacher' || !t.active) fail(400,'Giáo viên không hợp lệ.'); }
    await env.DB.prepare('UPDATE classrooms SET name=?,school_name=?,teacher_id=? WHERE id=?').bind(name,school,teacherId,c.id).run();
    return reply({ok:true});
  }
  if (match && method === 'DELETE') { guardRole(user,'admin','teacher'); const c=await getClass(env,user,match[1]); await env.DB.prepare('UPDATE classrooms SET active=0 WHERE id=?').bind(c.id).run(); await audit(env,user,'class_archived',c.id); return reply({ok:true}); }

  match=path.match(/^\/api\/classes\/([^/]+)\/students$/);
  if (match && method === 'GET') {
    guardRole(user,'admin','teacher'); await getClass(env,user,match[1]);
    const students = (await env.DB.prepare(`SELECT u.id,u.username,u.display_name,u.active,u.created_at,
      (SELECT COUNT(*) FROM practice_sessions s WHERE s.student_id=u.id AND s.status='finished') AS completed,
      (SELECT ROUND(100.0*SUM(a.correct)/NULLIF(COUNT(*),0),1) FROM practice_answers a JOIN practice_sessions s ON s.id=a.session_id WHERE s.student_id=u.id AND s.status='finished') AS accuracy,
      (SELECT s.round_label || ' · ' || s.mode || ' · ' || s.status FROM practice_sessions s WHERE s.student_id=u.id ORDER BY s.updated_at DESC LIMIT 1) AS last_activity
      FROM users u WHERE u.class_id=? AND u.role='student' AND u.active=1 ORDER BY u.created_at DESC`).bind(match[1]).all()).results;
    return reply({students});
  }
  if (match && method === 'POST') {
    guardRole(user,'admin','teacher'); const c = await getClass(env,user,match[1]); const b = await parseJson(request);
    const name = requireText(b.display_name,'Tên hiển thị học sinh',80);
    const username = b.username ? requireUsername(b.username) : `hs${hex(crypto.getRandomValues(new Uint8Array(5)))}`;
    const password = b.password ? validPassword(b.password) : makeStudentPassword();
    const pw = await makePassword(password); const id = newId('student');
    await env.DB.prepare('INSERT INTO users(id,username,display_name,role,password_salt,password_hash,class_id,created_by,force_password_change) VALUES (?,?,?,?,?,?,?,?,0)').bind(id,username,name,'student',pw.salt,pw.hash,c.id,user.id).run();
    await audit(env,user,'student_created',id,`class_id=${c.id}`);
    return reply({ student:{id,display_name:name,username,class_id:c.id}, initial_password:password, show_once:true },201);
  }

  match=path.match(/^\/api\/classes\/([^/]+)\/assignments$/);
  if (match && method === 'GET') {
    guardRole(user,'admin','teacher'); await getClass(env,user,match[1]);
    const rows = (await env.DB.prepare('SELECT a.*,(SELECT COUNT(*) FROM practice_sessions s WHERE s.assignment_id=a.id AND s.status=\'finished\') AS completed FROM assignments a WHERE a.classroom_id=? AND a.active=1 ORDER BY a.created_at DESC').bind(match[1]).all()).results;
    return reply({assignments:rows});
  }
  if (match && method === 'POST') {
    guardRole(user,'admin','teacher'); const c=await getClass(env,user,match[1]), b=await parseJson(request);
    const count = Math.max(5, Math.min(30,Number(b.question_count)||10)), mode = b.mode==='exam'?'exam':'practice';
    const id = newId('work');
    await env.DB.prepare('INSERT INTO assignments(id,classroom_id,teacher_id,title,topic,qtype,mode,round_label,question_count,duration_seconds,due_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)').bind(id,c.id,user.id,requireText(b.title,'Tên bài giao',120),String(b.topic||'all'),String(b.qtype||'all'),mode,String(b.round_label||'Trường'),mode==='exam'?30:count,mode==='exam'?1800:0,b.due_at||null).run();
    await audit(env,user,'assignment_created',id); return reply({id},201);
  }

  match=path.match(/^\/api\/students\/([^/]+)\/report$/);
  if (match && method==='GET') {
    guardRole(user,'admin','teacher'); const student=await env.DB.prepare("SELECT id,username,display_name,class_id FROM users WHERE id=? AND role='student' AND active=1").bind(match[1]).first(); if (!student) fail(404,'Không tìm thấy học sinh.');
    const classroom=await getClass(env,user,student.class_id);
    const byType=(await env.DB.prepare(`SELECT a.qtype,COUNT(*) AS total,SUM(a.correct) AS correct,COUNT(*)-SUM(a.correct) AS incorrect,ROUND(100.0*SUM(a.correct)/COUNT(*),1) AS accuracy FROM practice_answers a JOIN practice_sessions s ON s.id=a.session_id WHERE s.student_id=? AND s.status='finished' GROUP BY a.qtype ORDER BY total DESC`).bind(student.id).all()).results;
    const byTopic=(await env.DB.prepare(`SELECT a.topic,COUNT(*) AS total,SUM(a.correct) AS correct,ROUND(100.0*SUM(a.correct)/COUNT(*),1) AS accuracy FROM practice_answers a JOIN practice_sessions s ON s.id=a.session_id WHERE s.student_id=? AND s.status='finished' GROUP BY a.topic ORDER BY total DESC`).bind(student.id).all()).results;
    const attempts=(await env.DB.prepare('SELECT id,mode,round_label,topic,qtype,question_count,status,current_index,score,started_at,updated_at,finished_at FROM practice_sessions WHERE student_id=? ORDER BY updated_at DESC LIMIT 60').bind(student.id).all()).results;
    const total=await env.DB.prepare("SELECT COUNT(*) AS sessions,COALESCE(SUM(score),0) AS points FROM practice_sessions WHERE student_id=? AND status='finished'").bind(student.id).first();
    return reply({student, classroom:{id:classroom.id,name:classroom.name}, by_type:byType,by_topic:byTopic,attempts,summary:total});
  }
  match=path.match(/^\/api\/students\/([^/]+)\/reset-password$/);
  if (match && method==='POST') {
    guardRole(user,'admin','teacher'); const student=await env.DB.prepare("SELECT id,class_id FROM users WHERE id=? AND role='student' AND active=1").bind(match[1]).first(); if (!student) fail(404,'Không tìm thấy học sinh.'); await getClass(env,user,student.class_id);
    const password=makeStudentPassword(), p=await makePassword(password);
    await env.DB.prepare('UPDATE users SET password_salt=?,password_hash=?,updated_at=CURRENT_TIMESTAMP WHERE id=?').bind(p.salt,p.hash,student.id).run();
    await env.DB.prepare('DELETE FROM auth_sessions WHERE user_id=?').bind(student.id).run();
    await audit(env,user,'student_password_reset',student.id);
    return reply({initial_password:password,show_once:true});
  }
  match=path.match(/^\/api\/students\/([^/]+)\/disable$/);
  if (match && method==='POST') {
    guardRole(user,'admin','teacher'); const student=await env.DB.prepare("SELECT id,class_id FROM users WHERE id=? AND role='student' AND active=1").bind(match[1]).first(); if(!student) fail(404,'Không tìm thấy học sinh.'); await getClass(env,user,student.class_id);
    await env.DB.prepare('UPDATE users SET active=0 WHERE id=?').bind(student.id).run();
    await env.DB.prepare('DELETE FROM auth_sessions WHERE user_id=?').bind(student.id).run(); await audit(env,user,'student_disabled',student.id); return reply({ok:true});
  }

  match=path.match(/^\/api\/admin\/teachers\/([^/]+)\/reset-password$/);
  if(match && method==='POST'){
    guardRole(user,'admin'); const teacher=await env.DB.prepare("SELECT id FROM users WHERE id=? AND role='teacher'").bind(match[1]).first();
    if(!teacher)fail(404,'Không tìm thấy giáo viên.');
    const b=await parseJson(request);const password=validPassword(b.new_password);const pw=await makePassword(password);
    await env.DB.prepare('UPDATE users SET password_salt=?,password_hash=?,force_password_change=1,failed_logins=0,locked_until=NULL,updated_at=CURRENT_TIMESTAMP WHERE id=?').bind(pw.salt,pw.hash,teacher.id).run();
    await env.DB.prepare('DELETE FROM auth_sessions WHERE user_id=?').bind(teacher.id).run();
    await audit(env,user,'teacher_password_reset',teacher.id);return reply({ok:true});
  }
  if (path==='/api/admin/teachers' && method==='GET') {
    guardRole(user,'admin'); const rows=(await env.DB.prepare("SELECT u.id,u.username,u.display_name,u.active,u.created_at,(SELECT COUNT(*) FROM classrooms c WHERE c.teacher_id=u.id AND c.active=1) AS classes_count,(SELECT COUNT(*) FROM users st JOIN classrooms c ON c.id=st.class_id WHERE c.teacher_id=u.id AND st.role='student' AND st.active=1) AS students_count FROM users u WHERE u.role='teacher' ORDER BY u.created_at").all()).results;
    return reply({teachers:rows});
  }
  if (path==='/api/admin/teachers' && method==='POST') {
    guardRole(user,'admin'); const b=await parseJson(request), username=requireUsername(b.username), name=requireText(b.display_name,'Tên giáo viên');
    const pw=await makePassword(validPassword(b.password)); const id=newId('teacher');
    await env.DB.prepare('INSERT INTO users(id,username,display_name,role,password_salt,password_hash,force_password_change,created_by) VALUES (?,?,?,?,?,?,1,?)').bind(id,username,name,'teacher',pw.salt,pw.hash,user.id).run();
    await audit(env,user,'teacher_created',id); return reply({id},201);
  }
  match=path.match(/^\/api\/admin\/teachers\/([^/]+)\/status$/);
  if(match && method==='PATCH') {
    guardRole(user,'admin'); const b=await parseJson(request); const t=await env.DB.prepare("SELECT id FROM users WHERE id=? AND role='teacher'").bind(match[1]).first(); if(!t)fail(404,'Không tìm thấy giáo viên.');
    await env.DB.prepare('UPDATE users SET active=? WHERE id=?').bind(b.active?1:0,t.id).run(); if(!b.active) await env.DB.prepare('DELETE FROM auth_sessions WHERE user_id=?').bind(t.id).run();
    await audit(env,user,'teacher_status',t.id,`active=${Boolean(b.active)}`); return reply({ok:true});
  }
  if (path==='/api/admin/overview' && method==='GET') {
    guardRole(user,'admin');
    const counts=await env.DB.prepare(`SELECT (SELECT COUNT(*) FROM users WHERE role='teacher' AND active=1) AS teachers,(SELECT COUNT(*) FROM users WHERE role='student' AND active=1) AS students,(SELECT COUNT(*) FROM classrooms WHERE active=1) AS classrooms,(SELECT COUNT(*) FROM practice_sessions WHERE status='finished') AS finished,(SELECT COUNT(*) FROM question_bank WHERE active=1) AS questions`).first();
    const byType=(await env.DB.prepare('SELECT qtype,COUNT(*) AS count FROM question_bank WHERE active=1 GROUP BY qtype').all()).results;
    const recent=(await env.DB.prepare('SELECT a.action,a.created_at,u.display_name AS actor,a.target_id FROM action_audit a LEFT JOIN users u ON u.id=a.actor_id ORDER BY a.id DESC LIMIT 18').all()).results;
    return reply({counts,by_type:byType,recent});
  }
  if (path==='/api/admin/questions' && method==='GET') {
    guardRole(user,'admin'); const search=(url.searchParams.get('search')||'').trim().slice(0,80), offset=Math.max(0,Number(url.searchParams.get('offset'))||0), limit=Math.min(50,Math.max(1,Number(url.searchParams.get('limit'))||25));
    const where=search?'WHERE id LIKE ? OR topic LIKE ? OR payload LIKE ?':'';
    const bind=search?[`%${search}%`,`%${search}%`,`%${search}%`]:[];
    const rows=(await env.DB.prepare(`SELECT id,qtype,topic,level,origin,source,rights_status,review_note,active,revision,payload FROM question_bank ${where} ORDER BY id LIMIT ? OFFSET ?`).bind(...bind,limit,offset).all()).results;
    const n=await env.DB.prepare(`SELECT COUNT(*) AS n FROM question_bank ${where}`).bind(...bind).first();
    return reply({ questions:rows.map(r=>({...r,payload:JSON.parse(r.payload)})), total:n.n,offset,limit });
  }
  match=path.match(/^\/api\/admin\/questions\/([^/]+)$/);
  if (match && method==='PATCH') {
    guardRole(user,'admin'); const b=await parseJson(request,60000);
    const prev=await env.DB.prepare('SELECT * FROM question_bank WHERE id=?').bind(decodeURIComponent(match[1])).first(); if(!prev) fail(404,'Không tìm thấy câu hỏi.');
    const active = typeof b.active==='boolean'?(b.active?1:0):prev.active;
    const note=String(b.review_note??prev.review_note).slice(0,1000), rights=String(b.rights_status??prev.rights_status).slice(0,40);
    const p=b.payload===undefined?JSON.parse(prev.payload):b.payload;
    validatePayload(prev.qtype,p);
    await env.DB.prepare('UPDATE question_bank SET payload=?,active=?,review_note=?,rights_status=?,revision=revision+1,updated_at=CURRENT_TIMESTAMP WHERE id=?').bind(JSON.stringify(p),active,note,rights,prev.id).run();
    await env.DB.prepare('UPDATE bank_meta SET version=version+1,updated_at=CURRENT_TIMESTAMP WHERE id=1').run();
    await audit(env,user,'question_updated',prev.id,`active=${active}`);
    return reply({ok:true});
  }
  if (path==='/api/admin/questions/import' && method==='POST') {
    guardRole(user,'admin'); const b=await parseJson(request,250000); const items=b.questions;
    if (!Array.isArray(items)||items.length<1||items.length>30) fail(400,'Nhập mỗi lần từ 1 đến 30 câu.');
    const bindings=[];
    for(const q of items){ const id=requireText(q.id,'Mã câu hỏi',100), qtype=String(q.type||q.qtype), topic=requireText(q.topic||'mo-rong','Chủ đề',80); if(!TYPES.includes(qtype))fail(400,`Dạng bài không hợp lệ: ${qtype}`);
      const p=q.payload||q;validatePayload(qtype,p);
      bindings.push(env.DB.prepare('INSERT INTO question_bank(id,qtype,topic,level,grade,payload,origin,source,rights_status,review_note,active) VALUES (?,?,?,?,5,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING').bind(id,qtype,topic,Math.max(1,Math.min(3,Number(q.level)||1)),JSON.stringify(p),'Giáo viên/Quản trị biên soạn',String(q.source||'').slice(0,300),String(q.rights_status||'review_required').slice(0,40),'Cần thẩm định',0));
    }
    await env.DB.batch(bindings);await env.DB.prepare('UPDATE bank_meta SET version=version+1 WHERE id=1').run(); await audit(env,user,'question_import','bank',`import=${items.length}`);
    return reply({ok:true,imported_max:items.length, message:'Câu nhập mới được lưu tắt; quản trị phải kiểm tra, bật xuất bản.'},201);
  }

  // Student writing prompts and teacher-only rubric feedback.
  if (path === '/api/writing/prompts' && method === 'GET') {
    guardRole(user,'student','teacher','admin');
    const rows=(await env.DB.prepare('SELECT id,topic,prompt,rubric,total_points FROM writing_prompts WHERE active=1 ORDER BY id').all()).results;
    return reply({prompts:rows.map(r=>({...r,rubric:JSON.parse(r.rubric)}))});
  }
  if (path === '/api/writing/my' && method === 'GET') {
    guardRole(user,'student');
    const rows=(await env.DB.prepare('SELECT w.*,p.topic,p.prompt FROM writing_submissions w JOIN writing_prompts p ON p.id=w.prompt_id WHERE w.student_id=? ORDER BY w.submitted_at DESC LIMIT 50').bind(user.id).all()).results;
    return reply({submissions:rows});
  }
  if (path === '/api/writing/submit' && method === 'POST') {
    guardRole(user,'student'); const b=await parseJson(request,22000);
    const p=await env.DB.prepare('SELECT * FROM writing_prompts WHERE id=? AND active=1').bind(String(b.prompt_id||'')).first();
    if(!p)fail(404,'Không tìm thấy đề luyện viết.');
    const content=String(b.content||'').trim();if(content.length<80||content.length>9000)fail(400,'Bài viết phải có từ 80 đến 9000 ký tự.');
    const id=newId('essay');
    await env.DB.prepare('INSERT INTO writing_submissions(id,student_id,prompt_id,content) VALUES(?,?,?,?)').bind(id,user.id,p.id,content).run();
    await audit(env,user,'writing_submitted',id,p.id);
    return reply({id,message:'Đã gửi bài viết. Giáo viên sẽ nhận xét khi có điều kiện.'},201);
  }
  match=path.match(/^\/api\/students\/([^/]+)\/writing$/);
  if(match && method==='GET'){
    guardRole(user,'teacher','admin');
    const st=await env.DB.prepare("SELECT id,class_id FROM users WHERE id=? AND role='student'").bind(match[1]).first();
    if(!st)fail(404,'Không tìm thấy học sinh.');await getClass(env,user,st.class_id);
    const rows=(await env.DB.prepare('SELECT w.*,p.prompt,p.topic,p.rubric,p.total_points FROM writing_submissions w JOIN writing_prompts p ON p.id=w.prompt_id WHERE w.student_id=? ORDER BY w.submitted_at DESC LIMIT 50').bind(st.id).all()).results;
    return reply({submissions:rows.map(r=>({...r,rubric:JSON.parse(r.rubric)}))});
  }
  match=path.match(/^\/api\/writing\/([^/]+)\/grade$/);
  if(match && method==='POST'){
    guardRole(user,'teacher','admin');
    const w=await env.DB.prepare('SELECT w.id,w.student_id,u.class_id,p.total_points FROM writing_submissions w JOIN users u ON u.id=w.student_id JOIN writing_prompts p ON p.id=w.prompt_id WHERE w.id=?').bind(match[1]).first();
    if(!w)fail(404,'Không tìm thấy bài viết.');await getClass(env,user,w.class_id);
    const b=await parseJson(request),score=Number(b.score),feedback=requireText(b.teacher_feedback,'Nhận xét',3000);
    if(!Number.isInteger(score)||score<0||score>w.total_points)fail(400,'Điểm tự luận phải từ 0 đến '+w.total_points+'.');
    await env.DB.prepare("UPDATE writing_submissions SET score=?,teacher_feedback=?,graded_by=?,status='graded',graded_at=CURRENT_TIMESTAMP WHERE id=?").bind(score,feedback,user.id,w.id).run();
    await audit(env,user,'writing_graded',w.id,`score=${score}`);return reply({ok:true});
  }
  if (path==='/api/student/dashboard' && method==='GET') {
    guardRole(user,'student');
    const stats=await env.DB.prepare(`SELECT COUNT(*) AS finished,COALESCE(SUM(score),0) AS points,ROUND(AVG(score*100.0/(question_count*10)),1) AS mean_accuracy FROM practice_sessions WHERE student_id=? AND status='finished'`).bind(user.id).first();
    const attempts=(await env.DB.prepare('SELECT id,mode,round_label,topic,qtype,status,question_count,current_index,score,updated_at,started_at FROM practice_sessions WHERE student_id=? ORDER BY updated_at DESC LIMIT 30').bind(user.id).all()).results;
    const byType=(await env.DB.prepare("SELECT a.qtype,COUNT(*) AS total,SUM(a.correct) AS correct,ROUND(100.0*SUM(a.correct)/COUNT(*),1) AS accuracy FROM practice_answers a JOIN practice_sessions s ON s.id=a.session_id WHERE s.student_id=? AND s.status='finished' GROUP BY a.qtype").bind(user.id).all()).results;
    const assignments=(await env.DB.prepare("SELECT a.*,(SELECT COUNT(*) FROM practice_sessions s WHERE s.assignment_id=a.id AND s.student_id=? AND s.status='finished') AS done FROM assignments a WHERE a.classroom_id=? AND a.active=1 ORDER BY a.created_at DESC LIMIT 30").bind(user.id,user.class_id||'').all()).results;
    return reply({stats,attempts,by_type:byType,assignments});
  }
  if (path==='/api/student/mistakes' && method==='GET') {
    guardRole(user,'student'); const recent=(await env.DB.prepare(`SELECT a.qtype,a.topic,a.question_id,a.answered_at,a.response_json,s.questions_snapshot,a.q_index FROM practice_answers a JOIN practice_sessions s ON s.id=a.session_id WHERE s.student_id=? AND s.status='finished' AND a.correct=0 ORDER BY a.answered_at DESC LIMIT 30`).bind(user.id).all()).results;
    return reply({mistakes:recent.map(r=>{const q=JSON.parse(r.questions_snapshot)[r.q_index];return {question_id:r.question_id,type:r.qtype,topic:r.topic,prompt:q.view.prompt,response:JSON.parse(r.response_json),answer:q.payload.answer,explain:q.payload.explain||'',answered_at:r.answered_at};})});
  }
  if (path==='/api/practice/start' && method==='POST') {
    guardRole(user,'student'); const b=await parseJson(request);
    let mode=b.mode==='exam'?'exam':'practice', qtype=TYPES.includes(b.qtype)?b.qtype:'all',topic=String(b.topic||'all').slice(0,80),round=String(b.round||'Trường');
    let count=Math.max(5,Math.min(30,Number(b.count)||10)),duration=mode==='exam'?1800:0,assignmentId=null;
    if (b.assignment_id) { const a=await env.DB.prepare('SELECT * FROM assignments WHERE id=? AND classroom_id=? AND active=1').bind(String(b.assignment_id),user.class_id).first();if(!a)fail(403,'Bài giao không thuộc lớp của em.'); if(a.due_at && a.due_at < nowIso()) fail(409,'Bài giao đã hết hạn.');
      assignmentId=a.id; mode=a.mode; qtype=a.qtype;topic=a.topic;round=a.round_label;count=a.question_count;duration=a.duration_seconds;
    }
    if(mode==='exam'){count=30;duration=1800;}
    const rows=await selectQuestions(env,{mode,qtype,topic,count,round}); const id=newId('attempt');
    const snapshot=JSON.stringify(rows), expiry=duration?new Date(Date.now()+duration*1000).toISOString():null;
    await env.DB.prepare('INSERT INTO practice_sessions(id,student_id,classroom_id,assignment_id,mode,round_label,topic,qtype,question_count,duration_seconds,questions_snapshot,expires_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)').bind(id,user.id,user.class_id||'',assignmentId,mode,round,topic,qtype,rows.length,duration,snapshot,expiry).run();
    await audit(env,user,'practice_started',id,`mode=${mode}`);
    return reply({attempt:displayAttempt({id,mode,round_label:round,topic,qtype,status:'in_progress',started_at:nowIso(),expires_at:expiry,duration_seconds:duration,current_index:0,question_count:rows.length,score:0,questions_snapshot:snapshot})},201);
  }
  match=path.match(/^\/api\/practice\/([^/]+)$/);
  if (match && method==='GET') {
    const s=await ownAttempt(env,user,match[1]);
    if(s.status==='in_progress' && s.expires_at && s.expires_at<nowIso()) { const f=await finishAttempt(env,s);return reply({attempt:await completedAttempt(env,f)}); }
    const answers=(await env.DB.prepare('SELECT q_index,response_json,correct FROM practice_answers WHERE session_id=?').bind(s.id).all()).results;
    return reply({attempt:s.status==='finished'?await completedAttempt(env,s):displayAttempt(s,answers)});
  }
  match=path.match(/^\/api\/practice\/([^/]+)\/answer$/);
  if (match && method==='POST') {
    const s=await ownAttempt(env,user,match[1]); if(s.status!=='in_progress')fail(409,'Lượt luyện đã kết thúc.');
    if(s.expires_at && s.expires_at<nowIso()) {await finishAttempt(env,s);fail(410,'Đã hết thời gian. Bài đã được nộp tự động.');}
    const b=await parseJson(request,15000),index=Number(b.index);if(!Number.isInteger(index)||index<0||index>=s.question_count)fail(400,'Chỉ số câu hỏi không hợp lệ.');
    const q=parseSnapshot(s)[index],response=b.response;
    if(JSON.stringify(response??null).length>6000)fail(413,'Đáp án quá dài.');
    const result=gradeQuestion(q,response);
    await env.DB.prepare(`INSERT INTO practice_answers(session_id,q_index,question_id,qtype,topic,response_json,correct,points) VALUES (?,?,?,?,?,?,?,?) ON CONFLICT(session_id,q_index) DO UPDATE SET response_json=excluded.response_json,correct=excluded.correct,points=excluded.points,answered_at=CURRENT_TIMESTAMP`).bind(s.id,index,q.id,q.qtype,q.topic,JSON.stringify(response??null),result.correct?1:0,result.points).run();
    await env.DB.prepare('UPDATE practice_sessions SET current_index=MAX(current_index,?),updated_at=CURRENT_TIMESTAMP WHERE id=?').bind(index+1,s.id).run();
    return reply({saved:true,index,feedback:s.mode==='practice'?result:null});
  }
  match=path.match(/^\/api\/practice\/([^/]+)\/finish$/);
  if (match && method==='POST') { const s=await ownAttempt(env,user,match[1]);const done=await finishAttempt(env,s);return reply({attempt:await completedAttempt(env,done)}); }
  fail(404,'Không tìm thấy chức năng API.');
}
function validatePayload(type,p) {
  if(!p||typeof p!=='object'||typeof p.prompt!=='string'||!p.prompt.trim()) fail(400,'Câu hỏi phải có đề bài.');
  if(type==='mcq'||type==='choose') {if(!Array.isArray(p.options)||p.options.length<2||p.options.length>8||!Number.isInteger(p.answer)||p.answer<0||p.answer>=p.options.length) fail(400,'Đề lựa chọn cần phương án và chỉ số đáp án đúng.');}
  if(type==='fill'&&typeof p.answer!=='string')fail(400,'Câu điền từ cần đáp án là chuỗi ký tự.');
  if(type==='order'&&(!Array.isArray(p.answer)||p.answer.length<2))fail(400,'Câu sắp xếp cần ít nhất hai thẻ.');
  if(['match','classify'].includes(type)&&(!Array.isArray(p.answer)||p.answer.length<2||p.answer.some(x=>!Array.isArray(x)||x.length!==2)))fail(400,'Câu ghép/phân loại cần danh sách cặp đúng.');
}
export default {
  async fetch(request,env) {
    const url=new URL(request.url);
    if(!url.pathname.startsWith('/api/')) return env.ASSETS ? env.ASSETS.fetch(request):new Response('Not found',{status:404});
    try{return await handleApi(request,env);} catch(err){
      if(err instanceof HttpError)return reply({error:err.message},err.status);
      if(String(err.message||'').includes('UNIQUE constraint failed'))return reply({error:'Tên đăng nhập hoặc mã đã tồn tại.'},409);
      console.error('API error',err?.message||err);
      return reply({error:'Có lỗi máy chủ. Vui lòng thử lại hoặc liên hệ quản trị.'},500);
    }
  }
};
export { gradeQuestion, selectQuestions, validatePayload, safeCompare };
