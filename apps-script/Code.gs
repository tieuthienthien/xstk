/**
 * Máy chủ nhỏ cho bảng xếp hạng "Ôn Xác suất thống kê".
 * Dán toàn bộ file này vào Apps Script của một Google Sheet (xem SETUP.md).
 * Dữ liệu nằm ngay trong Sheet nên bạn xem và sửa trực tiếp được. Mật khẩu được băm có muối, không lưu bản gốc.
 */

// ĐỔI mã này thành mã bí mật của riêng bạn (dùng để vào chế độ Quản trị trên web).
const ADMIN_KEY = 'DOI-MA-NAY-TRUOC-KHI-DEPLOY';

// true: gửi mã 6 số về email sinh viên để xác nhận đúng chủ email.
// false: bỏ bước gửi mã (dùng khi hết hạn mức gửi mail trong ngày).
const VERIFY_EMAIL = true;

const DOMAIN_RE = /^[a-z0-9][a-z0-9._-]*@st\.ueh\.edu\.vn$/i;
const NAME_RE = /^[\p{L}][\p{L} .'-]{2,58}[\p{L}.]$/u;
const CLS_RE = /^[\p{L}\p{N}][\p{L}\p{N} ._\/-]{1,19}$/u;
const KH_RE = /^K\d{2}$/;
const USER_RE = /^[a-z0-9][a-z0-9._]{2,19}$/;
const COLS = ['id', 'email', 'nm', 'cl', 'kh', 'tokenHash', 'reg', 'banned', 'board', 'flags', 'state', 'updated', 'user', 'salt', 'pw'];

function setup() { users_(); MailApp.getRemainingDailyQuota(); }
function authorize() { setup(); }

function users_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName('users');
  if (!sh) { sh = ss.insertSheet('users'); sh.appendRow(COLS); sh.setFrozenRows(1); }
  else if (sh.getLastColumn() < COLS.length) sh.getRange(1, 1, 1, COLS.length).setValues([COLS]);
  return sh;
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function hash_(s) { return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s)); }
// Mật khẩu: muối riêng cho từng người, băm SHA-256 lặp 1500 lần. Mật khẩu gốc không bao giờ được lưu.
function pwHash_(pw, salt) {
  let d = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + ':' + pw);
  for (let i = 0; i < 1500; i++) d = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, d);
  return Utilities.base64Encode(d);
}
function pwOk_(pw) { return typeof pw === 'string' && pw.length >= 6 && pw.length <= 64; }
function sessionOf_(u) {
  const token = Utilities.getUuid() + Utilities.getUuid();
  const old = String(u.tokenHash || '').split(',').filter(Boolean).slice(-4);
  old.push(hash_(token)); u.tokenHash = old.join(',');
  return token;
}
function profile_(u, token) {
  const b = parse_(u.board, {}) || {};
  return { ok: true, id: u.id, token: token, nm: u.nm, cl: u.cl, kh: u.kh, em: u.email, user: u.user || '', av: b.av != null ? b.av : null, ph: b.ph || '', state: u.state || '' };
}
function readUsers_() {
  const sh = users_(), n = sh.getLastRow();
  if (n < 2) return { sh, rows: [] };
  const vals = sh.getRange(2, 1, n - 1, COLS.length).getValues();
  const rows = vals.map((v, i) => { const o = { _row: i + 2 }; COLS.forEach((c, k) => { o[c] = v[k]; }); return o; });
  return { sh, rows };
}
function saveUser_(sh, o) {
  sh.getRange(o._row, 1, 1, COLS.length).setValues([COLS.map(c => o[c] === undefined ? '' : o[c])]);
}
function parse_(s, d) { try { return s ? JSON.parse(s) : d; } catch (e) { return d; } }

function doGet(e) {
  const a = e && e.parameter && e.parameter.action;
  if (a === 'board') return out_({ ok: true, rows: boardRows_(), t: Date.now() });
  return out_({ ok: true, name: 'xstk-board' });
}

function boardRows_() {
  const cache = CacheService.getScriptCache(), hit = cache.get('board');
  if (hit) return JSON.parse(hit);
  const rows = readUsers_().rows.filter(u => u.board && String(u.banned) !== 'true').map(u => {
    const b = parse_(u.board, null); if (!b) return null;
    return Object.assign({ id: u.id, nm: u.nm, cl: u.cl, kh: u.kh }, b);
  }).filter(Boolean);
  try { cache.put('board', JSON.stringify(rows), 15); } catch (e) {}
  return rows;
}

function doPost(e) {
  let req;
  try { req = JSON.parse(e.postData.contents); } catch (er) { return out_({ ok: false, err: 'bad' }); }
  const lock = LockService.getScriptLock();
  try { lock.waitLock(20000); } catch (er) { return out_({ ok: false, err: 'busy' }); }
  try {
    switch (req.action) {
      case 'send_code': return out_(sendCode_(req));
      case 'verify': return out_(verify_(req));
      case 'login': return out_(login_(req));
      case 'reset': return out_(reset_(req));
      case 'sync': return out_(sync_(req));
      case 'pull': return out_(pull_(req));
      case 'leave': return out_(leave_(req));
      case 'admin_list': return out_(adminList_(req));
      case 'admin_ban': return out_(adminBan_(req));
      default: return out_({ ok: false, err: 'bad' });
    }
  } catch (er) {
    return out_({ ok: false, err: 'server' });
  } finally { lock.releaseLock(); }
}

function sendCode_(req) {
  const em = String(req.email || '').trim().toLowerCase();
  if (!DOMAIN_RE.test(em)) return { ok: false, err: 'email' };
  const rows = readUsers_().rows;
  const mine = rows.find(r => String(r.email).toLowerCase() === em);
  if (req.purpose === 'reset') {
    if (!VERIFY_EMAIL) return { ok: false, err: 'noreset' };
    if (!mine || !mine.pw) return { ok: false, err: 'noacct' };
  } else {
    if (mine) return { ok: false, err: 'exists' };
    const un = String(req.user || '').trim().toLowerCase();
    if (!USER_RE.test(un)) return { ok: false, err: 'user' };
    if (rows.some(r => String(r.user).toLowerCase() === un)) return { ok: false, err: 'usertaken' };
    if (!pwOk_(req.pw)) return { ok: false, err: 'pw' };
  }
  if (!VERIFY_EMAIL) return { ok: true, skip: true };
  const cache = CacheService.getScriptCache();
  if (cache.get('r:' + em)) return { ok: false, err: 'wait' };
  if (MailApp.getRemainingDailyQuota() < 1) return { ok: false, err: 'quota' };
  const code = ('00000' + Math.floor(Math.random() * 1000000)).slice(-6);
  cache.put('c:' + em, hash_(code + em), 600);
  cache.put('a:' + em, '0', 600);
  cache.put('r:' + em, '1', 60);
  MailApp.sendEmail({
    to: em, name: 'Ôn XSTK', subject: 'Mã xác nhận Ôn Xác suất thống kê',
    body: 'Mã xác nhận của bạn là: ' + code + '\n\nMã có hiệu lực trong 10 phút. Nếu bạn không đăng ký, hãy bỏ qua thư này.'
  });
  return { ok: true };
}

function checkCode_(em, code) {
  if (!VERIFY_EMAIL) return null;
  const cache = CacheService.getScriptCache(), want = cache.get('c:' + em);
  const tries = +(cache.get('a:' + em) || 0);
  if (!want) return 'nocode';
  if (tries >= 5) { cache.remove('c:' + em); return 'toomany'; }
  cache.put('a:' + em, String(tries + 1), 600);
  if (hash_(String(code || '').trim() + em) !== want) return 'code';
  cache.remove('c:' + em);
  return null;
}

// Đăng ký: tài khoản + mật khẩu + họ tên + lớp + khóa + email xác nhận bằng mã. Một email chỉ có một tài khoản.
function verify_(req) {
  const em = String(req.email || '').trim().toLowerCase();
  if (!DOMAIN_RE.test(em)) return { ok: false, err: 'email' };
  const un = String(req.user || '').trim().toLowerCase();
  if (!USER_RE.test(un)) return { ok: false, err: 'user' };
  if (!pwOk_(req.pw)) return { ok: false, err: 'pw' };
  const nm = String(req.nm || '').trim().replace(/\s+/g, ' '), cl = String(req.cl || '').trim().toUpperCase(), kh = String(req.kh || '').trim().toUpperCase();
  if (!NAME_RE.test(nm) || nm.split(' ').length < 2) return { ok: false, err: 'name' };
  if (!CLS_RE.test(cl)) return { ok: false, err: 'cls' };
  if (!KH_RE.test(kh)) return { ok: false, err: 'kh' };
  const bad = checkCode_(em, req.code); if (bad) return { ok: false, err: bad };
  const { sh, rows } = readUsers_();
  if (rows.some(r => String(r.email).toLowerCase() === em)) return { ok: false, err: 'exists' };
  if (rows.some(r => String(r.user).toLowerCase() === un)) return { ok: false, err: 'usertaken' };
  const salt = Utilities.getUuid();
  const u = { id: Utilities.getUuid().slice(0, 13), email: em, nm: nm, cl: cl, kh: kh, tokenHash: '', reg: Date.now(), banned: false, board: '', flags: '', state: '', updated: Date.now(), user: un, salt: salt, pw: pwHash_(req.pw, salt) };
  const token = sessionOf_(u);
  sh.appendRow(COLS.map(c => u[c]));
  CacheService.getScriptCache().remove('board');
  return profile_(u, token);
}

// Đăng nhập bằng tài khoản + mật khẩu (sai quá 8 lần trong 10 phút thì khóa tạm).
function login_(req) {
  const un = String(req.user || '').trim().toLowerCase(), pw = String(req.pw || '');
  if (!USER_RE.test(un) || !pw) return { ok: false, err: 'login' };
  const cache = CacheService.getScriptCache(), tries = +(cache.get('f:' + un) || 0);
  if (tries >= 8) return { ok: false, err: 'locked' };
  const { sh, rows } = readUsers_();
  const u = rows.find(r => String(r.user).toLowerCase() === un);
  if (!u || !u.pw || pwHash_(pw, String(u.salt)) !== u.pw) { cache.put('f:' + un, String(tries + 1), 600); return { ok: false, err: 'login' }; }
  if (String(u.banned) === 'true') return { ok: false, err: 'banned' };
  cache.remove('f:' + un);
  const token = sessionOf_(u); u.updated = Date.now(); saveUser_(sh, u);
  return profile_(u, token);
}

// Quên mật khẩu: nhập mã gửi về email để đặt mật khẩu mới.
function reset_(req) {
  const em = String(req.email || '').trim().toLowerCase();
  if (!DOMAIN_RE.test(em)) return { ok: false, err: 'email' };
  if (!VERIFY_EMAIL) return { ok: false, err: 'noreset' };
  if (!pwOk_(req.pw)) return { ok: false, err: 'pw' };
  const bad = checkCode_(em, req.code); if (bad) return { ok: false, err: bad };
  const { sh, rows } = readUsers_();
  const u = rows.find(r => String(r.email).toLowerCase() === em);
  if (!u || !u.pw) return { ok: false, err: 'noacct' };
  if (String(u.banned) === 'true') return { ok: false, err: 'banned' };
  u.salt = Utilities.getUuid(); u.pw = pwHash_(req.pw, u.salt);
  u.tokenHash = '';
  const token = sessionOf_(u); u.updated = Date.now(); saveUser_(sh, u);
  CacheService.getScriptCache().remove('f:' + String(u.user).toLowerCase());
  return profile_(u, token);
}

function auth_(req) {
  const { sh, rows } = readUsers_();
  const u = rows.find(r => r.id === req.id);
  if (!u || !req.token || String(u.tokenHash || '').split(',').indexOf(hash_(String(req.token))) < 0) return null;
  return { sh, u };
}

function num_(x, max) { x = +x; if (!isFinite(x) || x < 0) x = 0; return Math.min(max, x); }
function cleanBoard_(b) {
  b = b || {};
  const ch = (Array.isArray(b.ch) ? b.ch : []).slice(0, 10).map(x => [num_(x && x[0], 9), x && x[1] != null ? num_(x[1], 10) : null]);
  while (ch.length < 10) ch.push([0, null]);
  const fa0 = num_(b.fa && b.fa[0], 100000), fa1 = Math.min(num_(b.fa && b.fa[1], 100000), fa0);
  const xp = num_(b.xp, 1000000);
  let rf = b.rf == null ? null : num_(b.rf, 10), rfd = b.rfd == null ? null : num_(b.rfd, 100000);
  if (rf !== null && (rfd === null || rfd < 900)) { rf = null; rfd = null; }
  const av = Math.floor(num_(b.av, 49));
  const ph = (typeof b.ph === 'string' && b.ph.length < 9000 && /^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(b.ph)) ? b.ph : '';
  return { av: av, ph: ph, ch: ch, xp: xp, wxp: Math.min(num_(b.wxp, 1000000), xp), wk: String(b.wk || '').slice(0, 12), bs: num_(b.bs, 400), days: num_(b.days, 400), fa: [fa0, fa1], rf: rf, rfd: rfd, at: Date.now() };
}

function sync_(req) {
  const a = auth_(req);
  if (!a) return { ok: false, err: 'auth' };
  const { sh, u } = a;
  if (String(u.banned) === 'true') return { ok: true, banned: true };
  if (req.board) {
    u.board = JSON.stringify(cleanBoard_(req.board));
    const nm = String(req.board.nm || '').trim().replace(/\s+/g, ' '), cl = String(req.board.cl || '').trim().toUpperCase(), kh = String(req.board.kh || '').trim().toUpperCase();
    if (NAME_RE.test(nm) && nm.split(' ').length >= 2) u.nm = nm;
    if (CLS_RE.test(cl)) u.cl = cl;
    if (KH_RE.test(kh)) u.kh = kh;
  }
  if (req.fl) u.flags = JSON.stringify({ fast: num_(req.fl.fast, 1e5), blur: num_(req.fl.blur, 1e5), paste: num_(req.fl.paste, 1e5) });
  if (typeof req.state === 'string' && req.state.length < 45000) u.state = req.state;
  u.updated = Date.now();
  saveUser_(sh, u);
  CacheService.getScriptCache().remove('board');
  return { ok: true };
}

// Trả về tiến trình đã lưu để thiết bị khác gộp vào (dùng khi mở app trên máy mới).
function pull_(req) {
  const a = auth_(req);
  if (!a) return { ok: false, err: 'auth' };
  return { ok: true, state: String(a.u.state || '') };
}

function leave_(req) {
  const a = auth_(req);
  if (!a) return { ok: false, err: 'auth' };
  a.sh.deleteRow(a.u._row);
  CacheService.getScriptCache().remove('board');
  return { ok: true };
}

function admin_(req) { return req.key && req.key === ADMIN_KEY && ADMIN_KEY !== 'DOI-MA-NAY-TRUOC-KHI-DEPLOY'; }
function adminList_(req) {
  if (!admin_(req)) return { ok: false, err: 'key' };
  return { ok: true, users: readUsers_().rows.map(u => ({ id: u.id, email: u.email, user: u.user, nm: u.nm, cl: u.cl, kh: u.kh, banned: String(u.banned) === 'true', fl: parse_(u.flags, {}) })) };
}
function adminBan_(req) {
  if (!admin_(req)) return { ok: false, err: 'key' };
  const { sh, rows } = readUsers_();
  const u = rows.find(r => r.id === req.id);
  if (!u) return { ok: false, err: 'none' };
  u.banned = !!req.ban; saveUser_(sh, u);
  CacheService.getScriptCache().remove('board');
  return { ok: true };
}
