/* Ôn tập Xác suất thống kê cho kỹ thuật: lộ trình nhiều bậc, test chương, ngân hàng trắc nghiệm, tự luận số và đề Final 90 phút. */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const app = $('#app');
  const KEY = 'xstk-on-tap-v2';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  /* trộn thứ tự đáp án A-D; đáp án đúng đi theo vị trí mới */
  const shufOpts = q => {
    const perm = shuffle(q.o.map((_, k) => k)), r = Object.assign({}, q);
    r.o = perm.map(k => q.o[k]); r.a = perm.indexOf(q.a);
    if (q.vo) r.vo = perm.map(k => q.vo[k]);
    return r;
  };
  const pick = (a, n) => shuffle(a).slice(0, n);
  const fmtNum = x => Number.isInteger(x) ? String(x) : x.toFixed(3).replace('.', ',');
  const fmtScore = x => String(Math.round(x * 100) / 100).replace('.', ',');

  /* ---------- trạng thái (lưu trong trình duyệt) ---------- */
  let S = { xp: 0, streak: 0, last: '', node: {}, mcq: {}, essay: {}, best: {}, finalBest: null, exams: [], lang: 'both', free: false, got: {}, seen: {}, fa: { n: 0, ok: 0 }, wk: '', wxp: 0, bs: 0, days: 0, rbest: {}, rf: null, rfd: null, flags: { fast: 0, blur: 0, paste: 0 }, profile: null, rev: 0 };
  try { const raw = localStorage.getItem(KEY); if (raw) S = Object.assign(S, JSON.parse(raw)); } catch (e) {}
  function save() { S.rev = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} schedSync(); }
  /* Gộp hai bản tiến trình (máy này + đám mây): lấy giá trị cao nhất, không bao giờ làm mất tiến độ */
  const dayNum = k => { const p = String(k || '').split('-'); return p.length === 3 ? new Date(+p[0], +p[1] - 1, +p[2]).getTime() || 0 : 0; };
  const mx = (x, y) => x == null ? y : y == null ? x : Math.max(x, y);
  function mergeState(a, b) {
    b = b || {}; const m = Object.assign({}, a);
    ['xp', 'bs', 'days'].forEach(k => { m[k] = Math.max(a[k] || 0, b[k] || 0); });
    ['node', 'mcq', 'essay', 'got', 'seen', 'best', 'rbest'].forEach(k => { const o = Object.assign({}, a[k] || {}); Object.keys(b[k] || {}).forEach(i => { o[i] = mx(o[i], b[k][i]); }); m[k] = o; });
    m.finalBest = mx(a.finalBest, b.finalBest);
    if (b.rf != null && (a.rf == null || b.rf > a.rf || (b.rf === a.rf && (b.rfd || 1e9) < (a.rfd || 1e9)))) { m.rf = b.rf; m.rfd = b.rfd; }
    m.fa = { n: Math.max((a.fa && a.fa.n) || 0, (b.fa && b.fa.n) || 0), ok: Math.max((a.fa && a.fa.ok) || 0, (b.fa && b.fa.ok) || 0) };
    const la = dayNum(a.last), lb = dayNum(b.last);
    if (lb > la) { m.streak = b.streak || 0; m.last = b.last; } else if (lb === la) m.streak = Math.max(a.streak || 0, b.streak || 0);
    const wa = dayNum(a.wk), wb = dayNum(b.wk);
    if (wb > wa) { m.wk = b.wk; m.wxp = b.wxp || 0; } else if (wb === wa) m.wxp = Math.max(a.wxp || 0, b.wxp || 0);
    const seen = {}, ex = [];
    (a.exams || []).concat(b.exams || []).forEach(x => { const k = JSON.stringify([x.kind, x.t, x.s, x.d, x.dur]); if (!seen[k]) { seen[k] = 1; ex.push(x); } });
    m.exams = ex.slice(-60);
    m.flags = { fast: Math.max((a.flags && a.flags.fast) || 0, (b.flags && b.flags.fast) || 0), blur: Math.max((a.flags && a.flags.blur) || 0, (b.flags && b.flags.blur) || 0), paste: Math.max((a.flags && a.flags.paste) || 0, (b.flags && b.flags.paste) || 0) };
    m.free = !!(a.free || b.free);
    return m;
  }
  const dayKey = d => d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  function gain(xp) {
    if (xp > 0) {
      S.xp += xp;
      const now = new Date(), t = dayKey(now), wk = weekKey(now);
      if (S.wk !== wk) { S.wk = wk; S.wxp = 0; }
      S.wxp += xp;
      if (S.last !== t) { const y = new Date(); y.setDate(y.getDate() - 1); S.streak = S.last === dayKey(y) ? S.streak + 1 : 1; S.last = t; S.days = (S.days || 0) + 1; }
      if (S.streak > (S.bs || 0)) S.bs = S.streak;
    }
    save(); renderStats();
  }
  /* ghi nhận một câu trắc nghiệm; trả về true nếu đây là lần đầu trả lời đúng câu này (chỉ lần đó mới có XP) */
  function rec(q, ok) {
    const id = qid(q);
    if (!S.seen[id]) { S.seen[id] = 1; if (!q.t) { S.fa.n++; if (ok) S.fa.ok++; } }
    const first = ok && !(S.got[id] || S.mcq[id] === 1);
    if (ok) S.got[id] = 1;
    S.mcq[id] = ok ? 1 : 0;
    return first;
  }
  /* chuỗi ngày chỉ còn hiệu lực nếu lần học gần nhất là hôm nay hoặc hôm qua; quá đó thì hiển thị 0 */
  function liveStreak() { const n = new Date(), y = new Date(); y.setDate(y.getDate() - 1); return (S.last === dayKey(n) || S.last === dayKey(y)) ? (S.streak || 0) : 0; }
  function renderStats() { $('#xp').textContent = S.xp; $('#streak').textContent = liveStreak(); }

  const MC = window.MCQ, CHS = window.CHAPTERS, TE = window.TEACH || [];
  /* nút tài khoản luôn hiện trên thanh đầu trang */
  function renderAcct() {
    const b = $('#acct'); if (!b) return;
    const on = typeof joined === 'function' && joined(), P = S.profile || {};
    const key = on ? 'me:' + P.nm + ':' + P.av + ':' + (P.ph ? P.ph.length : 0) : 'in';
    if (b.dataset.k === key) return; b.dataset.k = key;
    if (on) { b.className = 'acctbtn me'; b.innerHTML = avHTML(P.av, P.ph, 26) + '<span class="an">' + esc((P.nm || '').split(' ').slice(-1)[0] || 'Hồ sơ') + '</span>'; b.title = 'Hồ sơ của bạn'; }
    else { b.className = 'acctbtn'; b.textContent = window.XSTK_NET ? 'Đăng nhập' : 'Đăng ký'; b.title = 'Đăng nhập hoặc đăng ký để vào bảng xếp hạng'; }
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('#acct'); if (!b) return;
    if (!(typeof joined === 'function' && joined())) regMode = 'login';
    if (view.name === 'reg') render(); else go({ name: 'reg' });
  });
  setInterval(renderAcct, 700);

  /* ---------- tài khoản lớp, đồng bộ đám mây và xếp hạng ---------- */
  let dbh = null, userH = null, uid = null, isAdmin = false, profLoaded = false, banned = false, cloudOk = false;
  let syncT = null, lastBoard = '', lastState = '', syncState = 'off';
  function weekKey(d) { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return dayKey(x); }
  const EMAIL_RE = /^[a-z0-9][a-z0-9._-]*@st\.ueh\.edu\.vn$/i;
  const NAME_RE = /^[\p{L}][\p{L} .'-]{2,58}[\p{L}.]$/u;
  const CLS_RE = /^[\p{L}\p{N}][\p{L}\p{N} ._\/-]{1,19}$/u;
  const rbSum = o => CHS.reduce((s, c) => s + ((o.ch && o.ch[c.n - 1] && o.ch[c.n - 1][1]) || 0), 0);
  function boardDoc() {
    const P = S.profile;
    const ch = CHS.map(c => { const p = chProgress(c); return [p.done, S.rbest[c.n] == null ? null : Math.round(S.rbest[c.n] * 100) / 100]; });
    const wk = weekKey(new Date());
    return { nm: P.nm, cl: P.cl, kh: P.kh, av: P.av | 0, ph: P.ph || '', ch, xp: S.xp, wxp: S.wk === wk ? S.wxp : 0, wk, bs: S.bs || 0, days: S.days || 0, fa: [S.fa.n, S.fa.ok], rf: S.rf == null ? null : Math.round(S.rf * 100) / 100, rfd: S.rfd, at: Date.now() };
  }
  function schedSync() { if (!dbh || !uid) return; clearTimeout(syncT); syncT = setTimeout(doSync, 3000); }
  async function doSync() {
    if (!dbh || !uid || banned) return;
    try {
      if (cloudOk) { const st = JSON.stringify(S); if (st !== lastState) { await dbh.doc('data/users/' + uid + '/state').set({ s: st, rev: S.rev || 0 }); lastState = st; } }
      if (S.profile && cloudOk) {
        const b = boardDoc(), key = JSON.stringify(Object.assign({}, b, { at: 0 })) + JSON.stringify(S.flags) + S.profile.em;
        if (key !== lastBoard) { await dbh.doc('board/' + uid).set(b); await dbh.doc('private/' + uid).set({ em: S.profile.em, fl: S.flags, reg: S.profile.reg || Date.now(), at: Date.now() }); lastBoard = key; }
      }
      syncState = 'ok';
    } catch (e) { syncState = 'err'; }
    const el = $('#syncnote'); if (el) el.textContent = syncNote();
  }
  const joined = () => !!S.profile && (!window.XSTK_NET || !!uid);
  function syncNote() {
    if (!window.claude && !window.XSTK_NET) return 'Tiến trình được lưu ngay trong trình duyệt của bạn.';
    if (!dbh) return 'Chưa đăng nhập Claude nên tiến trình chỉ lưu trên máy này và chưa vào bảng xếp hạng.';
    if (banned) return 'Tài khoản của bạn đã bị quản trị viên gỡ khỏi bảng xếp hạng.';
    if (!joined()) return profLoaded ? 'Bạn chưa đăng ký tham gia bảng xếp hạng.' : '';
    if (syncState === 'err') return 'Chưa gửi được tiến trình lên bảng xếp hạng (vẫn lưu trên máy này).';
    return 'Bạn đang tham gia bảng xếp hạng. Tiến trình tự đồng bộ giữa các thiết bị.';
  }
  let regTouched = false;
  app.addEventListener('input', e => { if (e.target && e.target.id && e.target.id.indexOf('r-') === 0) regTouched = true; });
  function rerenderIf(names) { if (names.includes(view.name) && !(view.name === 'reg' && regTouched) && !(document.activeElement && document.activeElement.matches && document.activeElement.matches('input'))) render(); }
  async function initNet() {
    await null;
    const NET = window.XSTK_NET, sess = NET.session();
    dbh = NET.db(); profLoaded = true; cloudOk = !!sess; if (sess) uid = sess.id;
    isAdmin = !!NET.adminKey();
    dbh.onBanned = () => { banned = true; rerenderIf(['home', 'rank', 'reg']); };
    dbh.onResult = ok => { syncState = ok ? 'ok' : 'err'; const el = $('#syncnote'); if (el) el.textContent = syncNote(); };
    if (sess) { pullCloud(true); document.addEventListener('visibilitychange', () => { if (!document.hidden) pullCloud(false); }); }
    rerenderIf(['home', 'rank', 'reg']);
  }
  /* kéo tiến trình từ máy chủ về, gộp với máy này rồi mới đẩy lại (tránh bản máy này ghi đè bản mới hơn) */
  let pulling = false;
  async function pullCloud(first) {
    const NET = window.XSTK_NET; if (!NET || !NET.session() || pulling) return; pulling = true;
    let ok = false;
    try {
      const r = await NET.pull();
      if (r && r.ok) {
        ok = true;
        if (r.state) {
          const before = JSON.stringify(S);
          const merged = mergeState(S, JSON.parse(r.state)); merged.rev = S.rev;
          if (JSON.stringify(merged) !== before) { S = merged; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} renderStats(); renderLang(); rerenderIf(['home', 'chapter', 'rank']); }
        }
      }
    } catch (e) {}
    pulling = false;
    if (ok || first) schedSync();
  }
  async function initShare() {
    try {
      const [db, user] = await Promise.all([window.claude && claude.use('db'), window.claude && claude.use('user')]);
      if (!db || !user) return;
      uid = await user.id(); dbh = db; userH = user;
      isAdmin = !!(await user.canEdit());
      const tmo = setTimeout(() => { if (!profLoaded) { profLoaded = true; cloudOk = true; rerenderIf(['home', 'rank', 'reg']); } }, 9000);
      db.doc('banned/' + uid).onSnapshot(s => { const b = !!s.exists; if (b !== banned) { banned = b; if (!b) { lastBoard = ''; schedSync(); } rerenderIf(['home', 'rank', 'reg']); } });
      db.doc('data/users/' + uid + '/state').onSnapshot(s => {
        if (!s.exists && s.metadata.fromCache) return;
        clearTimeout(tmo);
        if (s.exists && !cloudOk) {
          const d = s.data(), adopt = d && d.s && (d.rev || 0) > (S.rev || 0);
          if (adopt) { try { S = Object.assign(S, JSON.parse(d.s)); S.rev = d.rev; localStorage.setItem(KEY, JSON.stringify(S)); renderStats(); renderLang(); } catch (e) {} }
          lastState = adopt ? JSON.stringify(S) : '';
        }
        cloudOk = true; profLoaded = true;
        rerenderIf(['home', 'chapter', 'rank', 'reg']);
        schedSync();
      });
    } catch (e) {}
  }
  (function startShare(tries) {
    if (window.claude) return initShare();
    if (window.XSTK_NET) return initNet();
    if (tries < 4) return setTimeout(() => startShare(tries + 1), 600);
  })(0);

  const chInfo = n => CHS.find(c => c.n === n);
  const byCh = n => MC.filter(q => q.c === n);
  const qid = q => q.t ? 'T' + q.n : q.c + '-' + q.n;
  const L = 'abcdefgh';

  /* ---------- ngôn ngữ trắc nghiệm ---------- */
  const LANGS = [['both', 'Việt + Anh'], ['vi', 'Tiếng Việt'], ['en', 'English']];
  const qHTML = q => q.new ? esc(q.vq) : S.lang === 'en' ? esc(q.q) : S.lang === 'vi' ? esc(q.vq) : `${esc(q.vq)}<span class="en">${esc(q.q)}</span>`;
  const oHTML = (q, k) => q.new ? esc(q.o[k]) : S.lang === 'en' ? esc(q.o[k]) : S.lang === 'vi' ? esc(q.vo[k]) : (q.vo[k].replace(/,/g, '.') === q.o[k] ? esc(q.vo[k]) : `${esc(q.vo[k])}<span class="en">${esc(q.o[k])}</span>`);
  function renderLang() { const b = $('#lang'); if (b) b.textContent = (LANGS.find(l => l[0] === S.lang) || LANGS[0])[1]; }
  $('#lang').addEventListener('click', () => { const i = LANGS.findIndex(l => l[0] === S.lang); S.lang = LANGS[(i + 1) % LANGS.length][0]; save(); renderLang(); });

  /* ---------- các nút lộ trình ---------- */
  function nodesOf(c) {
    const a = [];
    c.lessons.forEach((l, i) => { a.push({ t: 'learn', i, label: l.h, sub: 'Bài ' + (i + 1) + ' · Học' }); a.push({ t: 'check', i, label: 'Luyện bài ' + (i + 1), sub: '5 câu trắc nghiệm' }); });
    a.push({ t: 'test', label: 'Test chương', sub: '20 trắc nghiệm + 5 tự luận' });
    return a;
  }
  const nk = (c, idx) => c + '-' + idx;
  const nodeDone = (c, idx) => !!S.node[nk(c, idx)];
  const nodeOpen = (c, idx) => S.free || idx === 0 || nodeDone(c, idx - 1);
  function chProgress(c) {
    const ns = nodesOf(c), done = ns.filter((_, i) => nodeDone(c.n, i)).length;
    const qs = byCh(c.n), dq = qs.filter(q => S.mcq[qid(q)] === 1).length;
    const de = c.essays.filter((_, i) => S.essay[c.n + 'e' + i] === 1).length;
    return { done, total: ns.length, pct: done / ns.length, dq, tq: qs.length, de, te: c.essays.length, best: S.best[c.n] };
  }
  function nextNode() {
    for (const c of CHS) { const ns = nodesOf(c); const i = ns.findIndex((_, k) => !nodeDone(c.n, k)); if (i >= 0) return { c, i, node: ns[i] }; }
    return null;
  }

  /* ---------- khung chung ---------- */
  let view = { name: 'home' }, timer = null, testHandler = null;
  function clearTimer() { if (timer) { clearInterval(timer); timer = null; } }
  function clearTestHandler() { if (testHandler) { app.removeEventListener('input', testHandler); app.removeEventListener('change', testHandler); testHandler = null; } }
  function go(v) {
    view = v; window.scrollTo(0, 0); render();
    try { history.replaceState(null, '', '#' + (v.name === 'chapter' ? 'chuong-' + v.n : v.name)); } catch (e) {}
  }
  const TABMAP = { home: 'home', chapter: 'home', lesson: 'home', quiz: 'home', test: 'home', rank: 'rank', reg: 'rank', bank: 'bank', essays: 'essays', essaylist: 'essays', final: 'final', teach: 'teach', teachess: 'teach' };
  function setTab() {
    const t = (view.name === 'quiz' && view.tab) ? view.tab : (view.name === 'test' && view.cfg.kind === 'final') ? 'final' : TABMAP[view.name];
    $$('.tabs button').forEach(b => b.setAttribute('aria-current', b.dataset.go === t ? 'page' : 'false'));
  }
  $$('.tabs button').forEach(b => b.addEventListener('click', () => go({ name: b.dataset.go })));
  $('#brand').addEventListener('click', () => go({ name: 'home' }));

  let unsub = null, leavers = [];
  const leave = f => leavers.push(f);
  /* bản web có máy chủ lớp: phải đăng nhập (hoặc đăng ký) mới vào học */
  let gateInit = false;
  const gated = () => !!window.XSTK_NET && !window.XSTK_NET.session();
  function render() {
    const g = gated(); document.body.classList.toggle('gate', g);
    if (g) { if (!gateInit) { gateInit = true; regMode = 'login'; } view = { name: 'reg' }; }
    try { renderAcct(); } catch (e) {}
    leavers.forEach(f => { try { f(); } catch (e) {} }); leavers = [];
    if (unsub) { try { unsub(); } catch (e) {} unsub = null; }
    clearTimer(); clearTestHandler(); setTab();
    ({ home: renderHome, chapter: renderChapter, lesson: renderLesson, quiz: renderQuiz, test: renderTest, bank: renderBank, essays: renderEssays, essaylist: renderEssayList, teach: renderTeach, teachess: renderTeachEssays, final: renderFinal, rank: renderRank, reg: renderReg }[view.name] || renderHome)();
  }

  /* ---------- biểu tượng ---------- */
  const IC = {
    learn: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5.5C5.5 4 9 4 12 6c3-2 6.5-2 9-.5V19c-2.5-1.5-6-1.5-9 .5-3-2-6.5-2-9-.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 6v13" stroke="currentColor" stroke-width="2"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2L5 14h6l-1 8 9-13h-6z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
    test: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5-5.8-3.1-5.8 3.1 1.1-6.5L2.6 9.3l6.5-.9z" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>',
    done: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="currentColor"/><path d="M8 10.5V8a4 4 0 018 0v2.5" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>'
  };


  /* ---------- avatar ---------- */
  const PH_RE = /^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/;
  function avHTML(av, ph, size) {
    if (ph && ph.length < 12000 && PH_RE.test(ph)) return `<img class="avimg" src="${ph}" width="${size}" height="${size}" alt="">`;
    const A = window.AVATARS && window.AVATARS[(+av || 0) % 50];
    return A ? A.svg(size) : '';
  }
  function resizePhoto(file) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d');
        const s = Math.min(img.width, img.height), sx = (img.width - s) / 2, sy = (img.height - s) / 2;
        x.fillStyle = '#fff'; x.fillRect(0, 0, 96, 96); x.drawImage(img, sx, sy, s, s, 0, 0, 96, 96);
        let out = ''; for (const q of [0.72, 0.6, 0.48, 0.36]) { out = c.toDataURL('image/jpeg', q); if (out.length < 7500) break; }
        URL.revokeObjectURL(url); out.length < 9000 ? res(out) : rej(new Error('big'));
      };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('bad')); };
      img.src = url;
    });
  }
  function avPickerHTML(AV) {
    return `<div class="avp"><div class="avp-cur" id="avcur">${avHTML(AV.av, AV.ph, 72)}</div><div class="avp-b"><b>Ảnh đại diện</b><p class="small">Chọn một con vật hoặc tải ảnh của bạn. Ảnh được thu nhỏ và hiện công khai trên bảng xếp hạng.</p><div class="row"><button type="button" class="ghost sm" id="avup">Tải ảnh của bạn</button><button type="button" class="ghost sm" id="avrm"${AV.ph ? '' : ' hidden'}>Bỏ ảnh, dùng avatar</button></div><input type="file" id="avfile" accept="image/*" hidden><div class="fbk bad-t" id="av-err" hidden></div></div></div>
    <div class="avgrid" id="avgrid" role="radiogroup" aria-label="Chọn avatar">${window.AVATARS.map((x, i) => `<button type="button" class="avb${!AV.ph && i === AV.av ? ' on' : ''}" data-i="${i}" role="radio" aria-checked="${!AV.ph && i === AV.av}" title="${esc(x.n)}">${x.svg(46)}</button>`).join('')}</div>`;
  }
  function bindAvatar(AV) {
    regTouched = false;
    app.addEventListener('click', function mark(e) { if (e.target.closest && e.target.closest('.avp,.avgrid')) regTouched = true; if (view.name !== 'reg') app.removeEventListener('click', mark); });
    const cur = () => { $('#avcur').innerHTML = avHTML(AV.av, AV.ph, 72); $('#avrm').hidden = !AV.ph; $$('.avb').forEach(b => { const on = !AV.ph && +b.dataset.i === AV.av; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); }); };
    $('#avgrid').addEventListener('click', e => { const b = e.target.closest('.avb'); if (!b) return; AV.av = +b.dataset.i; AV.ph = ''; cur(); });
    $('#avup').addEventListener('click', () => $('#avfile').click());
    $('#avrm').addEventListener('click', () => { AV.ph = ''; cur(); });
    $('#avfile').addEventListener('change', async e => {
      const f = e.target.files && e.target.files[0], er = $('#av-err'); er.hidden = true; if (!f) return;
      if (!/^image\//.test(f.type)) { er.hidden = false; er.textContent = 'Hãy chọn một file ảnh.'; return; }
      try { AV.ph = await resizePhoto(f); cur(); } catch (x) { er.hidden = false; er.textContent = 'Không dùng được ảnh này, thử ảnh khác nhé.'; }
      e.target.value = '';
    });
  }

  /* ---------- đăng ký vào lớp ---------- */
  function renderReg() {
    if (window.XSTK_NET) return renderRegNet();
    const P = S.profile || {}, AV = { av: P.av != null ? P.av : Math.floor(Math.random() * 50), ph: P.ph || '' };
    const noDb = !dbh;
    app.innerHTML = `<h1 class="pt">${S.profile ? 'Hồ sơ của bạn' : 'Đăng ký vào lớp'}</h1>
    <div class="card regc">
      <p class="note">Nhập đúng thông tin để tôn trọng tác giả! Tác giả là TMT</p>
      ${noDb ? (window.claude ? '<p class="sub">Bạn cần mở app khi đã đăng nhập Claude (qua link được mời) thì mới đăng ký và vào bảng xếp hạng được.</p>' : '<p class="sub">Đăng ký chưa mở vì máy chủ bảng xếp hạng chưa được kết nối. Quản trị viên cần làm theo file SETUP.md và dán link vào config.js.</p>') : ''}
      ${avPickerHTML(AV)}
      <label class="lbl" for="r-nm">Họ và tên</label><input id="r-nm" class="txt-in" autocomplete="name" maxlength="60" placeholder="Ví dụ: Nguyễn Văn An" value="${esc(P.nm || '')}">
      <div class="two"><div><label class="lbl" for="r-cl">Lớp</label><input id="r-cl" class="txt-in" maxlength="20" placeholder="Ví dụ: KT01" value="${esc(P.cl || '')}"></div>
      <div><label class="lbl" for="r-kh">Khóa</label><input id="r-kh" class="txt-in" maxlength="4" placeholder="Ví dụ: K49" value="${esc(P.kh || '')}"></div></div>
      <label class="lbl" for="r-em">Email sinh viên</label><input id="r-em" class="txt-in" type="email" autocomplete="email" maxlength="80" placeholder="mssv@st.ueh.edu.vn" value="${esc(P.em || '')}">
      <p class="sub small">Họ tên, lớp và khóa hiện công khai trên bảng xếp hạng. Email chỉ quản trị viên thấy, dùng để loại tài khoản không thật.</p>
      <div class="fbk bad-t" id="r-err" hidden></div>
      <div class="row"><button class="go" id="r-ok"${noDb ? ' disabled' : ''}>${S.profile ? 'Lưu thay đổi' : 'Đăng ký'}</button><button class="ghost" id="r-back">${S.profile ? 'Quay lại' : 'Để sau'}</button>${S.profile ? '<button class="ghost danger" id="r-out">Rút khỏi bảng xếp hạng</button>' : ''}</div>
    </div>`;
    bindAvatar(AV);
    const err = m => { const e = $('#r-err'); e.hidden = !m; e.textContent = m || ''; };
    $('#r-back').addEventListener('click', () => go({ name: S.profile ? 'rank' : 'home' }));
    $('#r-ok').addEventListener('click', async () => {
      const nm = $('#r-nm').value.trim().replace(/\s+/g, ' '), cl = $('#r-cl').value.trim().toUpperCase(), khr = $('#r-kh').value.trim().toUpperCase(), em = $('#r-em').value.trim().toLowerCase();
      if (!NAME_RE.test(nm) || nm.split(' ').length < 2) return err('Họ và tên cần viết đầy đủ, ít nhất hai từ, không có chữ số.');
      if (!CLS_RE.test(cl)) return err('Lớp chưa hợp lệ.');
      const m = /^K?(\d{2})$/.exec(khr); if (!m) return err('Khóa nhập dạng K49 hoặc 49.');
      if (!EMAIL_RE.test(em)) return err('Dùng email sinh viên có đuôi @st.ueh.edu.vn.');
      err('');
      S.profile = { nm, cl, kh: 'K' + m[1], em, reg: (S.profile && S.profile.reg) || Date.now(), av: AV.av, ph: AV.ph };
      save(); lastBoard = ''; await doSync(); go({ name: 'rank' });
    });
    const out = $('#r-out');
    if (out) out.addEventListener('click', async () => {
      if (!out.dataset.sure) { out.dataset.sure = 1; out.textContent = 'Bấm lại để rút'; return; }
      try { await dbh.doc('board/' + uid).delete(); await dbh.doc('private/' + uid).delete(); } catch (e) {}
      S.profile = null; lastBoard = ''; save(); go({ name: 'rank' });
    });
  }


  /* ---------- đăng ký cho bản web tĩnh: xác nhận email bằng mã ---------- */
  const NETERR = { email: 'Dùng email sinh viên có đuôi @st.ueh.edu.vn.', wait: 'Vừa gửi mã rồi. Đợi khoảng một phút rồi thử lại nhé.', quota: 'Hôm nay hệ thống đã hết lượt gửi mã. Mai thử lại nhé.', nocode: 'Mã đã hết hạn hoặc chưa được gửi. Bấm gửi mã lại.', toomany: 'Nhập sai quá nhiều lần. Hãy gửi mã mới.', code: 'Mã chưa đúng.', banned: 'Email này đã bị quản trị viên gỡ khỏi bảng xếp hạng.', name: 'Họ và tên chưa hợp lệ.', cls: 'Lớp chưa hợp lệ.', kh: 'Khóa chưa hợp lệ.', exists: 'Email này đã có tài khoản. Hãy chuyển sang Đăng nhập, hoặc bấm Quên mật khẩu.', usertaken: 'Tên tài khoản này đã có người dùng, chọn tên khác.', user: 'Tên tài khoản gồm 3 đến 20 ký tự: chữ thường không dấu, số, dấu chấm hoặc gạch dưới.', pw: 'Mật khẩu cần từ 6 đến 64 ký tự.', login: 'Sai tài khoản hoặc mật khẩu.', locked: 'Nhập sai quá nhiều lần. Đợi khoảng 10 phút rồi thử lại.', noacct: 'Email này chưa có tài khoản.', noreset: 'Máy chủ đang tắt chức năng đặt lại mật khẩu bằng email. Nhờ quản trị viên hỗ trợ.', server: 'Máy chủ đang bận, thử lại sau.', busy: 'Máy chủ đang bận, thử lại sau.' };
  const USER_RE = /^[a-z0-9][a-z0-9._]{2,19}$/;
  let regMode = 'reg'; /* reg | login | reset */
  function renderRegNet() {
    const NET = window.XSTK_NET, P = S.profile || {}, sess = NET.session(), edit = !!(S.profile && sess);
    if (edit) return renderProfNet();
    const AV = { av: Math.floor(Math.random() * 50), ph: '' };
    const tabs = `<div class="chips" role="tablist"><button class="chip" data-m="reg" aria-selected="${regMode === 'reg'}">Đăng ký</button><button class="chip" data-m="login" aria-selected="${regMode !== 'reg'}">Đăng nhập</button></div>`;
    const pwBox = (id, lbl, ac) => `<label class="lbl" for="${id}">${lbl}</label><input id="${id}" class="txt-in" type="password" maxlength="64" autocomplete="${ac}" placeholder="Từ 6 ký tự trở lên">`;
    let body;
    if (regMode === 'reg') body = `<p class="note">Nhập đúng thông tin để tôn trọng tác giả! Tác giả là TMT</p>
      ${avPickerHTML(AV)}
      <label class="lbl" for="r-nm">Họ và tên</label><input id="r-nm" class="txt-in" autocomplete="name" maxlength="60" placeholder="Ví dụ: Nguyễn Văn An">
      <div class="two"><div><label class="lbl" for="r-cl">Lớp</label><input id="r-cl" class="txt-in" maxlength="20" placeholder="Ví dụ: KT01"></div>
      <div><label class="lbl" for="r-kh">Khóa</label><input id="r-kh" class="txt-in" maxlength="4" placeholder="Ví dụ: K49"></div></div>
      <label class="lbl" for="r-em">Email sinh viên</label><input id="r-em" class="txt-in" type="email" autocomplete="email" maxlength="80" placeholder="mssv@st.ueh.edu.vn">
      <label class="lbl" for="r-us">Tên tài khoản</label><input id="r-us" class="txt-in" autocomplete="username" maxlength="20" autocapitalize="none" spellcheck="false" placeholder="Ví dụ: an.nguyen49">
      ${pwBox('r-pw', 'Mật khẩu', 'new-password')}${pwBox('r-pw2', 'Nhập lại mật khẩu', 'new-password')}
      <div id="r-code" hidden><label class="lbl" for="r-cd">Mã 6 số đã gửi về email</label><input id="r-cd" class="txt-in" inputmode="numeric" maxlength="6" placeholder="123456" autocomplete="one-time-code"></div>
      <p class="sub small">Họ tên, lớp, khóa và ảnh đại diện hiện công khai trên bảng xếp hạng. Email và mật khẩu không hiện ra. Mỗi email chỉ có một tài khoản.</p>`;
    else if (regMode === 'login') body = `<label class="lbl" for="r-us">Tên tài khoản</label><input id="r-us" class="txt-in" autocomplete="username" maxlength="20" autocapitalize="none" spellcheck="false">
      ${pwBox('r-pw', 'Mật khẩu', 'current-password')}
      <p class="sub small"><a href="#" id="r-forgot">Quên mật khẩu?</a></p>`;
    else body = `<p class="sub">Nhập email sinh viên đã đăng ký. Mình gửi mã 6 số về email để bạn đặt mật khẩu mới.</p>
      <label class="lbl" for="r-em">Email sinh viên</label><input id="r-em" class="txt-in" type="email" autocomplete="email" maxlength="80" placeholder="mssv@st.ueh.edu.vn">
      ${pwBox('r-pw', 'Mật khẩu mới', 'new-password')}
      <div id="r-code" hidden><label class="lbl" for="r-cd">Mã 6 số đã gửi về email</label><input id="r-cd" class="txt-in" inputmode="numeric" maxlength="6" placeholder="123456" autocomplete="one-time-code"></div>`;
    const label = regMode === 'reg' ? 'Gửi mã xác nhận' : regMode === 'login' ? 'Đăng nhập' : 'Gửi mã';
    app.innerHTML = `<h1 class="pt">${regMode === 'reset' ? 'Đặt lại mật khẩu' : regMode === 'login' ? 'Đăng nhập' : 'Đăng ký vào lớp'}</h1>${gated() ? '<p class="sub">Đăng nhập để vào học. Chưa có tài khoản thì chọn thẻ Đăng ký, chỉ mất một phút.</p>' : ''}
    <div class="card regc">${regMode === 'reset' ? '' : tabs}${body}
      <div class="fbk bad-t" id="r-err" hidden></div>
      <div class="row"><button class="go" id="r-ok">${label}</button>${regMode === 'reset' || !gated() ? `<button class="ghost" id="r-back">${regMode === 'reset' ? 'Quay lại đăng nhập' : 'Để sau'}</button>` : ''}</div>
    </div>`;
    const err = m => { const e = $('#r-err'); e.hidden = !m; e.textContent = m || ''; };
    $$('.chip[data-m]').forEach(b => b.addEventListener('click', () => { regMode = b.dataset.m; regTouched = false; render(); }));
    const fg = $('#r-forgot'); if (fg) fg.addEventListener('click', e => { e.preventDefault(); regMode = 'reset'; regTouched = false; render(); });
    if (regMode === 'reg') bindAvatar(AV); else regTouched = false;
    const rb = $('#r-back'); if (rb) rb.addEventListener('click', () => { if (regMode === 'reset') { regMode = 'login'; render(); } else go({ name: 'home' }); });
    const okBtn = $('#r-ok'); let step = 'send', busy = false, held = null;
    const val = id => (($('#' + id) || {}).value || '');
    function finish(r, extra) {
      NET.setSession({ id: r.id, token: r.token });
      if (r.state) { try { S = mergeState(S, JSON.parse(r.state)); } catch (e) {} }
      S.profile = { nm: r.nm, cl: r.cl, kh: r.kh, em: r.em, us: r.user, reg: Date.now(), av: r.av != null ? r.av : (extra && extra.av != null ? extra.av : 0), ph: r.ph || (extra && extra.ph) || '' };
      uid = r.id; cloudOk = true; banned = false; lastBoard = ''; lastState = ''; regMode = 'reg';
      save(); renderStats(); renderLang();
      return doSync().then(() => go({ name: 'rank' }));
    }
    okBtn.addEventListener('click', async () => {
      if (busy) return; err('');
      busy = true; okBtn.disabled = true;
      try {
        if (regMode === 'login') {
          const us = val('r-us').trim().toLowerCase(), pw = val('r-pw');
          if (!USER_RE.test(us) || !pw) return err('Nhập tên tài khoản và mật khẩu.');
          const r = await NET.login({ user: us, pw });
          if (!r || !r.ok) return err(NETERR[r && r.err] || 'Chưa đăng nhập được, thử lại.');
          return await finish(r);
        }
        if (regMode === 'reset') {
          const em = val('r-em').trim().toLowerCase(), pw = val('r-pw');
          if (!EMAIL_RE.test(em)) return err('Dùng email sinh viên có đuôi @st.ueh.edu.vn.');
          if (pw.length < 6) return err('Mật khẩu mới cần từ 6 ký tự.');
          if (step === 'send') {
            const r = await NET.requestCode({ email: em, purpose: 'reset' });
            if (!r || !r.ok) return err(NETERR[r && r.err] || 'Chưa gửi được mã, thử lại sau.');
            step = 'code'; $('#r-code').hidden = false; $('#r-em').disabled = true; okBtn.textContent = 'Đặt mật khẩu mới'; $('#r-cd').focus(); return;
          }
          const r = await NET.reset({ email: em, code: val('r-cd').trim(), pw });
          if (!r || !r.ok) return err(NETERR[r && r.err] || 'Chưa đổi được mật khẩu, thử lại.');
          return await finish(r);
        }
        /* đăng ký */
        if (step === 'send') {
          const nm = val('r-nm').trim().replace(/\s+/g, ' '), cl = val('r-cl').trim().toUpperCase(), khr = val('r-kh').trim().toUpperCase(), em = val('r-em').trim().toLowerCase(), us = val('r-us').trim().toLowerCase(), pw = val('r-pw');
          if (!NAME_RE.test(nm) || nm.split(' ').length < 2) return err('Họ và tên cần viết đầy đủ, ít nhất hai từ, không có chữ số.');
          if (!CLS_RE.test(cl)) return err('Lớp chưa hợp lệ.');
          const m = /^K?(\d{2})$/.exec(khr); if (!m) return err('Khóa nhập dạng K49 hoặc 49.');
          if (!EMAIL_RE.test(em)) return err('Dùng email sinh viên có đuôi @st.ueh.edu.vn.');
          if (!USER_RE.test(us)) return err(NETERR.user);
          if (pw.length < 6 || pw.length > 64) return err(NETERR.pw);
          if (pw !== val('r-pw2')) return err('Hai mật khẩu chưa giống nhau.');
          held = { nm, cl, kh: 'K' + m[1], email: em, user: us, pw };
          const r = await NET.requestCode({ email: em, purpose: 'reg', user: us, pw });
          if (!r || !r.ok) return err(NETERR[r && r.err] || 'Chưa gửi được mã, thử lại sau.');
          if (!r.skip) { step = 'code'; $('#r-code').hidden = false; ['r-nm', 'r-cl', 'r-kh', 'r-em', 'r-us', 'r-pw', 'r-pw2'].forEach(i => { $('#' + i).disabled = true; }); okBtn.textContent = 'Xác nhận và đăng ký'; $('#r-cd').focus(); return; }
        }
        const r = await NET.verify(Object.assign({ code: val('r-cd').trim() }, held));
        if (!r || !r.ok) return err(NETERR[r && r.err] || 'Chưa xác nhận được, thử lại.');
        return await finish(r, { av: AV.av, ph: AV.ph });
      } catch (e) { err('Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.'); }
      finally { busy = false; okBtn.disabled = false; }
    });
  }
  function renderProfNet() {
    const NET = window.XSTK_NET, P = S.profile || {}, AV = { av: P.av != null ? P.av : 0, ph: P.ph || '' };
    app.innerHTML = `<h1 class="pt">Hồ sơ của bạn</h1>
    <div class="card regc">
      <p class="note">Nhập đúng thông tin để tôn trọng tác giả! Tác giả là TMT</p>
      ${P.us ? `<p class="sub">Tài khoản: <b>${esc(P.us)}</b></p>` : ''}
      ${avPickerHTML(AV)}
      <label class="lbl" for="r-nm">Họ và tên</label><input id="r-nm" class="txt-in" autocomplete="name" maxlength="60" value="${esc(P.nm || '')}">
      <div class="two"><div><label class="lbl" for="r-cl">Lớp</label><input id="r-cl" class="txt-in" maxlength="20" value="${esc(P.cl || '')}"></div>
      <div><label class="lbl" for="r-kh">Khóa</label><input id="r-kh" class="txt-in" maxlength="4" value="${esc(P.kh || '')}"></div></div>
      <label class="lbl" for="r-em">Email sinh viên</label><input id="r-em" class="txt-in" type="email" value="${esc(P.em || '')}" disabled>
      <div class="fbk bad-t" id="r-err" hidden></div>
      <div class="row"><button class="go" id="r-ok">Lưu thay đổi</button><button class="ghost" id="r-back">Quay lại</button><button class="ghost" id="r-lo">Đăng xuất</button><button class="ghost danger" id="r-out">Xóa tài khoản và rút khỏi bảng xếp hạng</button></div>
    </div>`;
    const err = m => { const e = $('#r-err'); e.hidden = !m; e.textContent = m || ''; };
    bindAvatar(AV);
    $('#r-back').addEventListener('click', () => go({ name: 'rank' }));
    $('#r-ok').addEventListener('click', async () => {
      const nm = $('#r-nm').value.trim().replace(/\s+/g, ' '), cl = $('#r-cl').value.trim().toUpperCase(), khr = $('#r-kh').value.trim().toUpperCase();
      if (!NAME_RE.test(nm) || nm.split(' ').length < 2) return err('Họ và tên cần viết đầy đủ, ít nhất hai từ, không có chữ số.');
      if (!CLS_RE.test(cl)) return err('Lớp chưa hợp lệ.');
      const m = /^K?(\d{2})$/.exec(khr); if (!m) return err('Khóa nhập dạng K49 hoặc 49.');
      S.profile = Object.assign({}, S.profile, { nm, cl, kh: 'K' + m[1], av: AV.av, ph: AV.ph }); save(); lastBoard = ''; await doSync(); go({ name: 'rank' });
    });
    $('#r-lo').addEventListener('click', () => { NET.clearSession(); uid = null; cloudOk = false; S.profile = null; lastBoard = ''; lastState = ''; regMode = 'login'; save(); go({ name: 'reg' }); });
    const out = $('#r-out');
    out.addEventListener('click', async () => {
      if (!out.dataset.sure) { out.dataset.sure = 1; out.textContent = 'Bấm lại để xóa hẳn tài khoản'; return; }
      try { await NET.leave(); } catch (e) {}
      NET.clearSession(); uid = null; cloudOk = false; S.profile = null; lastBoard = ''; regMode = 'reg'; save(); go({ name: 'rank' });
    });
  }

  /* ---------- bảng xếp hạng ---------- */

  /* vương miện: hạng 1 lộng lẫy nhất, giảm dần ở hạng 2 và 3 */
  function crownSVG(k) {
    if (k === 0) return `<svg viewBox="0 0 64 44" width="64" height="44" aria-hidden="true"><defs><linearGradient id="gg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0a0"/><stop offset=".55" stop-color="#ffcf3f"/><stop offset="1" stop-color="#f0a21c"/></linearGradient></defs>
      <path d="M8 36 L4 12 L18 24 L26 6 L32 22 L38 6 L46 24 L60 12 L56 36Z" fill="url(#gg)" stroke="#d9911a" stroke-width="2" stroke-linejoin="round"/>
      <rect x="8" y="33" width="48" height="8" rx="3" fill="#ffc83a" stroke="#d9911a" stroke-width="2"/>
      <circle cx="4" cy="11" r="3.4" fill="#ff7aa8" stroke="#d9911a" stroke-width="1.4"/><circle cx="26" cy="5" r="3.4" fill="#7ad7ff" stroke="#d9911a" stroke-width="1.4"/><circle cx="38" cy="5" r="3.4" fill="#7ad7ff" stroke="#d9911a" stroke-width="1.4"/><circle cx="60" cy="11" r="3.4" fill="#ff7aa8" stroke="#d9911a" stroke-width="1.4"/>
      <circle cx="32" cy="15" r="4.2" fill="#ff5a7a" stroke="#d9911a" stroke-width="1.4"/><circle cx="20" cy="37" r="2.2" fill="#fff"/><circle cx="32" cy="37" r="2.2" fill="#ff7aa8"/><circle cx="44" cy="37" r="2.2" fill="#fff"/>
      <path class="spk" d="M58 22 l1.6 3.6 3.6 1.6 -3.6 1.6 -1.6 3.6 -1.6 -3.6 -3.6 -1.6 3.6 -1.6Z" fill="#fff"/><path class="spk s2" d="M6 24 l1.2 2.6 2.6 1.2 -2.6 1.2 -1.2 2.6 -1.2 -2.6 -2.6 -1.2 2.6 -1.2Z" fill="#fff"/></svg>`;
    if (k === 1) return `<svg viewBox="0 0 56 38" width="52" height="36" aria-hidden="true"><defs><linearGradient id="sg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6f8fd"/><stop offset="1" stop-color="#b9c3da"/></linearGradient></defs>
      <path d="M7 31 L4 12 L17 22 L28 6 L39 22 L52 12 L49 31Z" fill="url(#sg)" stroke="#8d99b8" stroke-width="2" stroke-linejoin="round"/><rect x="7" y="28" width="42" height="7" rx="3" fill="#d3dbec" stroke="#8d99b8" stroke-width="2"/>
      <circle cx="4" cy="11" r="2.8" fill="#fff" stroke="#8d99b8" stroke-width="1.4"/><circle cx="28" cy="5" r="2.8" fill="#fff" stroke="#8d99b8" stroke-width="1.4"/><circle cx="52" cy="11" r="2.8" fill="#fff" stroke="#8d99b8" stroke-width="1.4"/><circle cx="28" cy="31.5" r="2" fill="#7ab6f0"/></svg>`;
    return `<svg viewBox="0 0 48 34" width="42" height="30" aria-hidden="true"><defs><linearGradient id="bg2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd0a8"/><stop offset="1" stop-color="#d98a58"/></linearGradient></defs>
      <path d="M6 28 L4 12 L15 20 L24 8 L33 20 L44 12 L42 28Z" fill="url(#bg2)" stroke="#b86e3e" stroke-width="2" stroke-linejoin="round"/><rect x="6" y="25" width="36" height="6" rx="2.5" fill="#e6a173" stroke="#b86e3e" stroke-width="2"/>
      <circle cx="24" cy="28" r="1.8" fill="#fff"/></svg>`;
  }
  const NODES_ALL = CHS.reduce((n, c) => n + nodesOf(c).length, 0);
  const doneOf = r => (r.ch || []).reduce((s, x) => s + (x[0] || 0), 0);
  const mmss = s => s == null ? '' : Math.floor(s / 60) + ' phút ' + String(s % 60).padStart(2, '0') + ' giây';
  const BOARDS = {
    prog: { t: 'Tiến độ', max: NODES_ALL, v: doneOf, f: r => doneOf(r) + '/' + NODES_ALL + ' bậc', tie: r => rbSum(r), all: true },
    test: { t: 'Điểm test', max: CHS.length * 10, v: rbSum, f: r => fmtScore(rbSum(r)) + '/' + CHS.length * 10 + ' điểm', min: 0.01 },
    week: { t: 'Đua tuần', v: r => r.wk === weekKey(new Date()) ? (r.wxp || 0) : 0, f: r => (r.wk === weekKey(new Date()) ? (r.wxp || 0) : 0) + ' XP', min: 1 },
    streak: { t: 'Chuỗi ngày', v: r => r.bs || 0, f: r => (r.bs || 0) + ' ngày liên tiếp · học ' + (r.days || 0) + ' ngày', min: 1 },
    final: { t: 'Final', max: 10, v: r => r.rf == null ? 0 : r.rf, f: r => fmtScore(r.rf) + '/10 · ' + mmss(r.rfd), tie: r => -(r.rfd || 1e9), min: 0.01 },
    acc: { t: 'Chính xác', max: 1, v: r => r.fa && r.fa[0] >= 50 ? r.fa[1] / r.fa[0] : 0, f: r => Math.round(100 * r.fa[1] / r.fa[0]) + '% (' + r.fa[1] + '/' + r.fa[0] + ' câu lần đầu)', min: 0.0001 }
  };
  const BDESC = { prog: 'Số bậc đã hoàn thành trên lộ trình.', test: 'Tổng điểm test tốt nhất của 7 chương, chỉ tính bài làm hợp lệ.', week: 'XP kiếm được trong tuần này, reset mỗi thứ Hai.', streak: 'Chuỗi ngày học liên tiếp dài nhất.', final: 'Điểm Final cao nhất, bằng điểm thì ai nhanh hơn xếp trước.', acc: 'Tỉ lệ đúng ở lần làm đầu tiên của mỗi câu, cần ít nhất 50 câu.' };
  let boardRows = [], privRows = {}, banRows = [], delArm = null;
  function renderRank() {
    const bk = view.b || 'prog';
    app.innerHTML = `<h1 class="pt">Bảng xếp hạng</h1><p class="sub white">Đua học cùng cả lớp. Xếp hạng chỉ tính điểm từ bài làm hợp lệ.</p>
    <div id="rk-top"></div>
    <div class="chips" role="tablist">${Object.keys(BOARDS).map(k => `<button class="chip" role="tab" data-b="${k}" aria-selected="${k === bk}">${BOARDS[k].t}</button>`).join('')}</div>
    <div id="rk" class="lb"><div class="lb-body"><p class="sub">Đang tải bảng xếp hạng…</p></div></div><div id="adm"></div>${window.XSTK_NET && !isAdmin ? '<p class="sub small" style="margin-top:14px"><a href="#" id="adlink">Quản trị viên</a></p><div id="adbox" hidden><input id="adkey" class="txt-in" type="password" placeholder="Mã quản trị" autocomplete="off"><button class="go" id="adgo">Vào</button> <span id="aderr" class="bad-t"></span></div>' : ''}`;
    const al = $('#adlink'); if (al) { al.addEventListener('click', e => { e.preventDefault(); $('#adbox').hidden = false; $('#adkey').focus(); });
      $('#adgo').addEventListener('click', async () => { const NET = window.XSTK_NET; NET.setAdminKey($('#adkey').value.trim()); let ok = false; try { const r = await NET.adminList(); ok = !!(r && r.ok); } catch (e) {} if (ok) { isAdmin = true; render(); } else { NET.setAdminKey(''); $('#aderr').textContent = 'Mã chưa đúng.'; } }); }
    $$('.chip').forEach(b => b.addEventListener('click', () => { view.b = b.dataset.b; $$('.chip').forEach(x => x.setAttribute('aria-selected', x === b)); paint(); }));
    if (!dbh && !window.claude) { $('#rk').innerHTML = '<p class="sub">Bảng xếp hạng chưa được kết nối máy chủ. Quản trị viên cần làm theo hướng dẫn trong file SETUP.md rồi dán link máy chủ vào config.js. Tiến trình học vẫn lưu trên máy bạn như bình thường.</p>'; return; }
    if (!dbh) { $('#rk').innerHTML = '<p class="sub">Bảng xếp hạng cần đăng nhập Claude. Hãy mở app bằng link được mời khi đã đăng nhập, tiến trình học vẫn lưu trên máy bạn như bình thường.</p>'; return; }
    const tmo = setTimeout(() => { const c = $('#rk'); if (c && /Đang tải/.test(c.textContent)) c.innerHTML = '<p class="sub">Tải lâu hơn dự kiến. Thử mở lại trang nhé.</p>'; }, 10000);
    const stops = [];
    stops.push(dbh.collection('board').onSnapshot(snap => { clearTimeout(tmo); boardRows = snap.docs.map(d => Object.assign({ id: d.id }, d.data())); paint(); }, () => { clearTimeout(tmo); const c = $('#rk'); if (c) c.innerHTML = '<p class="sub">Không đọc được bảng xếp hạng.</p>'; }));
    if (isAdmin) {
      stops.push(dbh.collection('private').onSnapshot(snap => { privRows = {}; snap.docs.forEach(d => { privRows[d.id] = d.data(); }); paint(); }, () => {}));
      stops.push(dbh.collection('banned').onSnapshot(snap => { banRows = snap.docs.map(d => Object.assign({ id: d.id }, d.data())); paint(); }, () => {}));
    }
    unsub = () => stops.forEach(f => { try { f(); } catch (e) {} });
  }
  function paint() {
    const box = $('#rk'); if (!box || view.name !== 'rank') return;
    const bk = view.b || 'prog', B = BOARDS[bk];
    let rows = boardRows.filter(r => r.nm).map(r => Object.assign({}, r, { _v: B.v(r) })).filter(r => B.all || r._v >= (B.min || 0));
    rows.sort((a, b) => b._v - a._v || (B.tie ? B.tie(b) - B.tie(a) : 0) || (a.nm || '').localeCompare(b.nm || ''));
    const maxV = B.max || Math.max(1, ...rows.map(r => r._v));
    const meIdx = rows.findIndex(r => r.id === uid);
    const note = banned ? '<div class="card regnote">Tài khoản của bạn đã bị quản trị viên gỡ khỏi bảng xếp hạng.</div>'
      : !joined() ? '<div class="card regnote"><span>Bạn chưa có tên trên bảng. Đăng ký để đua cùng cả lớp.</span><button class="go" id="goreg">Đăng ký</button></div>'
      : `<div class="card regnote"><span class="me-b">${avHTML(S.profile.av, S.profile.ph, 40)}<span><b>${esc(S.profile.nm)}</b> · ${esc(S.profile.cl)} · ${esc(S.profile.kh)}${meIdx >= 0 ? ' · hạng <b>' + (meIdx + 1) + '/' + rows.length + '</b> ở bảng ' + B.t : ''}</span><button class="ghost" id="goreg">Sửa hồ sơ</button></div>`;
    $('#rk-top').innerHTML = note;
    const gr = $('#goreg'); if (gr) gr.addEventListener('click', () => go({ name: 'reg' }));
    const body = rows.length ? rows.map((r, i) => {
      const pv = privRows[r.id] || {}, fl = pv.fl || {};
      const sus = (fl.fast || 0) > 0 || (fl.paste || 0) > 3 || (fl.blur || 0) > 10;
      const dup = pv.em && Object.values(privRows).filter(p => p.em === pv.em).length > 1;
      const adm = isAdmin ? `<div class="adm-r"><span>${esc(pv.em || 'chưa có email')}</span>${sus ? `<em class="flag">Nghi vấn: nộp nhanh ×${fl.fast || 0}, rời tab ×${fl.blur || 0}, dán ×${fl.paste || 0}</em>` : ''}${dup ? '<em class="flag">Trùng email</em>' : ''}<button class="ghost sm" data-del="${esc(r.id)}">${delArm === r.id ? 'Bấm lại để xóa' : 'Xóa tài khoản'}</button></div>` : '';
      return `<li class="rk-r${r.id === uid ? ' me' : ''}"><span class="rkn">${i + 1}</span><span class="rk-av">${avHTML(r.av, r.ph, 40)}</span><div class="rk-m"><b>${esc(r.nm)}</b><small>${esc(r.cl || '')} · ${esc(r.kh || '')}</small><div class="prog"><i style="width:${Math.min(100, Math.round(100 * r._v / maxV))}%"></i></div>${adm}</div><span class="rk-v">${esc(B.f(r))}</span></li>`;
    }).join('') : '<li class="sub">Chưa có ai ở bảng này. Hãy là người đầu tiên.</li>';
    const ban = isAdmin && banRows.length ? `<details class="card" style="padding:14px;margin-top:14px"><summary><b>Tài khoản đã xóa (${banRows.length})</b></summary>${banRows.map(b => `<div class="adm-r"><span>${esc(b.nm || b.id)}</span><button class="ghost sm" data-res="${esc(b.id)}">Khôi phục</button></div>`).join('')}</details>` : '';
    const ORD = ['1ST', '2ND', '3RD'];
    const pod = k => {
      const r = rows[k];
      const av = r ? avHTML(r.av, r.ph, k === 0 ? 92 : 72) : `<svg viewBox="0 0 100 100" width="${k === 0 ? 92 : 72}" height="${k === 0 ? 92 : 72}" aria-hidden="true"><circle cx="50" cy="50" r="50" fill="#f3effc"/><circle cx="50" cy="38" r="17" fill="#d9d2ee"/><path d="M18 92 Q18 62 50 62 Q82 62 82 92Z" fill="#d9d2ee"/></svg>`;
      return `<div class="pod p${k + 1}${r ? '' : ' empty'}"><div class="crown c${k + 1}">${crownSVG(k)}</div><div class="pring">${av}</div><div class="rib">${r ? esc(r.nm) : ORD[k]}</div><div class="pv">${r ? esc(B.f(r)) : '&nbsp;'}</div></div>`;
    };
    box.innerHTML = `<div class="lb-head"><div class="lb-t"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M7 3h10v5a5 5 0 01-10 0zM7 5H3v2a4 4 0 004 4M17 5h4v2a4 4 0 01-4 4M12 13v4M8 21h8M10 17h4" fill="#ffd54a" stroke="#fff" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/></svg>BẢNG XẾP HẠNG · ${esc(B.t.toUpperCase())}</div><div class="podium">${pod(1)}${pod(0)}${pod(2)}</div></div><div class="lb-body"><p class="sub" style="margin:0 0 10px">${BDESC[bk]}</p><ol class="rk-l">${body}</ol></div>`;
    $('#adm').innerHTML = ban;
  }
  app.addEventListener('click', async e => {
    const d = e.target.closest && e.target.closest('[data-del]'), rs = e.target.closest && e.target.closest('[data-res]');
    if (d && isAdmin) {
      if (delArm !== d.dataset.del) { delArm = d.dataset.del; d.textContent = 'Bấm lại để xóa'; setTimeout(() => { if (delArm === d.dataset.del) { delArm = null; paint(); } }, 5000); return; }
      delArm = null;
      const id = d.dataset.del, row = boardRows.find(r => r.id === id) || {};
      try { await dbh.doc('banned/' + id).set({ nm: row.nm || '', at: Date.now() }); await dbh.doc('board/' + id).delete(); await dbh.doc('private/' + id).delete(); } catch (er) { d.textContent = 'Không xóa được'; }
    }
    if (rs && isAdmin) { try { await dbh.doc('banned/' + rs.dataset.res).delete(); } catch (er) {} }
  });

  /* ---------- trang chủ ---------- */
  function renderHome() {
    const nx = nextNode();
    const totalDone = CHS.reduce((s, c) => s + chProgress(c).done, 0), totalNodes = CHS.reduce((s, c) => s + nodesOf(c).length, 0);
    const lessonsDone = CHS.reduce((s, c) => s + c.lessons.filter((_, i) => nodeDone(c.n, i * 2)).length, 0);
    app.innerHTML = `
    <section class="hero card">
      <div class="hero-t">
        <p class="kick">Xác suất thống kê cho kỹ thuật</p>
        <h1>Học từng bậc, nhớ lâu hơn</h1>
        <p class="sub">Mỗi chương có 4 bài giảng với ví dụ kỹ thuật, mỗi bài kèm 5 câu luyện, rồi test cuối chương gồm 20 trắc nghiệm và 5 tự luận điền số. Cuối cùng là đề Final 90 phút.</p>
        <div class="row">
          <button class="go" id="cont">${nx ? 'Tiếp tục: Chương ' + nx.c.n : 'Làm đề Final'}</button>
          <button class="ghost" id="toFinal">Đề Final 90 phút</button>
        </div>
        <p class="hint">${nx ? esc(nx.node.t === 'learn' ? 'Bài tiếp theo: ' + nx.node.label : nx.node.t === 'check' ? nx.node.label : 'Test cuối Chương ' + nx.c.n) : 'Bạn đã đi hết lộ trình. Làm đề Final để tổng kết.'} · Đã xong ${totalDone}/${totalNodes} bậc, ${lessonsDone}/40 bài giảng</p>
        <p class="syncnote" id="syncnote">${syncNote()}</p>
      </div>
      <div class="hero-a" aria-hidden="true">${window.sunflowerSVG(150)}</div>
    </section>
    ${dbh && profLoaded && !joined() && !banned ? `<div class="card regnote"><span><b>Đua học cùng cả lớp.</b> Đăng ký để có tên trên bảng xếp hạng.</span><button class="go" id="regh">Đăng ký</button></div>` : ''}
    <h2 class="sec">Lộ trình 7 chương</h2>
    <div class="grid" id="chs"></div>
    <div class="card acts final-card"><div><b>Đề Final</b><p class="sub">30 câu trắc nghiệm (5 điểm) và 5 câu tự luận (5 điểm), trộn từ cả 7 chương, 90 phút.${S.finalBest != null ? ' Điểm cao nhất: ' + fmtScore(S.finalBest) + '/10.' : ''}</p></div><button class="go" id="fin2">Vào phòng thi</button></div>
    <div class="card acts final-card"><div><b>Đề cương của thầy</b><p class="sub">${TE.reduce((s, c) => s + c.mcq.length, 0)} câu trắc nghiệm và ${TE.reduce((s, c) => s + c.essays.length, 0)} bài tự luận ôn tập cuối kỳ, chương 1 đến 7, có đáp án và hướng dẫn giải.</p></div><button class="go" id="tch2">Mở đề cương</button></div>`;
    const box = $('#chs');
    CHS.forEach(c => {
      const p = chProgress(c), b = document.createElement('button');
      b.className = 'chcard';
      b.innerHTML = `<span class="num">${c.n}</span><span class="ct"><b>Chương ${c.n}</b><span>${esc(c.title)}</span><span class="bars"><i style="width:${Math.round(p.pct * 100)}%"></i></span><small>${p.done}/${p.total} bậc${p.best != null ? ' · Test ' + fmtScore(p.best) + '/10' : ''}</small></span>`;
      b.addEventListener('click', () => go({ name: 'chapter', n: c.n }));
      box.appendChild(b);
    });
    const goNext = () => { if (nx) go({ name: 'chapter', n: nx.c.n }); else go({ name: 'final' }); };
    $('#cont').addEventListener('click', goNext);
    $('#toFinal').addEventListener('click', () => go({ name: 'final' }));
    $('#fin2').addEventListener('click', () => go({ name: 'final' }));
    $('#tch2').addEventListener('click', () => go({ name: 'teach' }));
    const rh = $('#regh'); if (rh) rh.addEventListener('click', () => go({ name: 'reg' }));
  }

  /* ---------- lộ trình một chương ---------- */
  const DX = [0, 46, 74, 46, 0, -46, -74, -46];
  function renderChapter() {
    const c = chInfo(view.n), p = chProgress(c), ns = nodesOf(c);
    app.innerHTML = `
    <button class="back" id="back">← Tất cả chương</button>
    <header class="chhead card"><span class="num big">${c.n}</span><div style="flex:1"><p class="kick">Chương ${c.n}</p><h1>${esc(c.title)}</h1>
      <span class="bars"><i style="width:${Math.round(p.pct * 100)}%"></i></span>
      <p class="sub">${p.done}/${p.total} bậc · Trắc nghiệm ${p.dq}/${p.tq} câu đúng · Tự luận ${p.de}/${p.te} bài đúng</p></div></header>
    <label class="free"><input type="checkbox" id="free" ${S.free ? 'checked' : ''}> Mở khóa mọi bậc (học nhảy cóc)</label>
    <div class="path" id="path"></div>
    <h2 class="sec">Ôn riêng chương này</h2>
    <div class="card acts"><div><b>Ngân hàng trắc nghiệm</b><p class="sub">50 câu: 30 câu từ LMS và 20 câu kỹ thuật mới.</p></div><div class="row"><button class="go small" id="q50">Luyện 50 câu</button><button class="ghost small" id="qw">Câu chưa đúng</button></div></div>
    <div class="card acts"><div><b>Tự luận số</b><p class="sub">10 bài kỹ thuật, điền đáp số làm tròn 3 chữ số thập phân, có lời giải chi tiết.</p></div><button class="go small" id="el">Làm 10 bài</button></div>`;
    $('#back').addEventListener('click', () => go({ name: 'home' }));
    $('#free').addEventListener('change', e => { S.free = e.target.checked; save(); renderChapter(); });
    const path = $('#path');
    let firstOpen = ns.findIndex((_, i) => !nodeDone(c.n, i));
    ns.forEach((n, i) => {
      const done = nodeDone(c.n, i), open = nodeOpen(c.n, i), cur = i === firstOpen;
      const dx = n.t === 'test' ? 0 : DX[i % DX.length];
      if (i > 0) { const lk = document.createElement('div'); const pdx = ns[i - 1].t === 'test' ? 0 : DX[(i - 1) % DX.length]; lk.className = 'link'; lk.style.setProperty('--x', ((pdx + dx) / 2) + 'px'); path.appendChild(lk); }
      const w = document.createElement('div'); w.className = 'pn ' + n.t + (done ? ' done' : '') + (!open ? ' locked' : '') + (cur ? ' cur' : '');
      w.style.setProperty('--dx', dx + 'px');
      const icon = !open ? IC.lock : done ? IC.done : IC[n.t];
      const best = n.t === 'test' && p.best != null ? ' · ' + fmtScore(p.best) + '/10' : '';
      w.innerHTML = `<button class="nd" ${open ? '' : 'disabled'} aria-label="${esc(n.label)}">${icon}</button><div class="nl"><b>${esc(n.label)}</b><small>${esc(n.sub)}${best}</small></div>${cur ? '<span class="bub">Bắt đầu</span>' : ''}`;
      $('.nd', w).addEventListener('click', () => {
        if (n.t === 'learn') go({ name: 'lesson', c: c.n, i: n.i, node: i });
        else if (n.t === 'check') {
          const set = shuffle(MC.filter(q => q.c === c.n && q.new && q.l === n.i));
          go({ name: 'quiz', set, title: 'Luyện bài ' + (n.i + 1) + ' · ' + c.lessons[n.i].h, pass: 3, node: nk(c.n, i), back: { name: 'chapter', n: c.n }, xp: 5 });
        } else go({ name: 'test', cfg: { kind: 'chapter', ch: c.n, nM: 20, nE: 5, minutes: 0, title: 'Test Chương ' + c.n, node: nk(c.n, i) } });
      });
      path.appendChild(w);
    });
    $('#q50').addEventListener('click', () => go({ name: 'quiz', set: shuffle(byCh(c.n)), title: 'Chương ' + c.n + ' · 50 câu', tab: 'bank', back: { name: 'chapter', n: c.n } }));
    $('#qw').addEventListener('click', () => {
      const wrong = byCh(c.n).filter(q => S.mcq[qid(q)] !== 1);
      if (!wrong.length) { $('#qw').textContent = 'Bạn đã đúng hết 50 câu'; return; }
      go({ name: 'quiz', set: shuffle(wrong), title: 'Chương ' + c.n + ' · câu chưa đúng', tab: 'bank', back: { name: 'chapter', n: c.n } });
    });
    $('#el').addEventListener('click', () => go({ name: 'essaylist', ch: c.n }));
    const cur = $('.pn.cur', path); if (cur && !S.free) setTimeout(() => cur.scrollIntoView({ block: 'center', behavior: 'smooth' }), 120);
  }

  /* ---------- bài giảng ---------- */
  function renderLesson() {
    const c = chInfo(view.c), l = c.lessons[view.i], done = nodeDone(c.n, view.node);
    app.innerHTML = `
    <button class="back" id="back">← Lộ trình Chương ${c.n}</button>
    <article class="card lesson">
      <p class="kick">Chương ${c.n} · Bài ${view.i + 1}/${c.lessons.length}</p>
      <h1>${esc(l.h)}</h1>
      <div class="lbody">${l.intro}</div>${window.figHTML ? figHTML(l.fig) : ''}
      <h2 class="h3">Công thức cần nhớ</h2>
      <ul class="keys">${l.key.map(k => `<li>${esc(k)}</li>`).join('')}</ul>
      <h2 class="h3">Ví dụ mẫu</h2>
      <div class="exbox"><p class="q">${esc(l.ex.q)}</p>
        <ol class="steps" id="steps"></ol>
        <div class="row"><button class="ghost small" id="step">Xem bước giải đầu tiên</button><button class="ghost small" id="all">Hiện hết lời giải</button></div>
        <p class="ans" id="exans" hidden><b>Đáp số:</b> ${esc(l.ex.ans)}</p>
      </div>
      <p class="hint">Chưa hiểu chỗ nào? Cứ ghi lại rồi hỏi mình trong cuộc trò chuyện, mình sẽ giảng lại bằng ví dụ khác.</p>
    </article>
    <div class="foot lessonfoot"><div class="msg">${done ? 'Bạn đã học bài này.' : 'Đọc xong thì sang phần luyện nhé.'}</div><button class="go" id="next">${done ? 'Làm phần luyện' : 'Đã hiểu, sang phần luyện'}</button></div>`;
    $('#back').addEventListener('click', () => go({ name: 'chapter', n: c.n }));
    const steps = $('#steps'); let k = 0;
    const add = () => {
      if (k >= l.ex.sol.length) return;
      const li = document.createElement('li'); li.textContent = l.ex.sol[k++]; li.className = 'pop'; steps.appendChild(li);
      $('#step').textContent = k < l.ex.sol.length ? 'Xem bước tiếp theo (' + k + '/' + l.ex.sol.length + ')' : 'Đã hiện đủ các bước';
      if (k >= l.ex.sol.length) { $('#step').disabled = true; $('#all').hidden = true; $('#exans').hidden = false; }
    };
    $('#step').addEventListener('click', add);
    $('#all').addEventListener('click', () => { while (k < l.ex.sol.length) add(); });
    $('#next').addEventListener('click', () => {
      if (!S.node[nk(c.n, view.node)]) { S.node[nk(c.n, view.node)] = 1; gain(10); }
      const set = shuffle(MC.filter(q => q.c === c.n && q.new && q.l === view.i));
      go({ name: 'quiz', set, title: 'Luyện bài ' + (view.i + 1) + ' · ' + l.h, pass: 3, node: nk(c.n, view.node + 1), back: { name: 'chapter', n: c.n }, xp: 5 });
    });
  }

  /* ---------- trình luyện trắc nghiệm có phản hồi ngay ---------- */
  function renderQuiz() {
    const set = view.set; let i = 0, right = 0, picked = null;
    const back = view.back || { name: 'home' };
    function draw() {
      if (i >= set.length) return finish();
      const q = shufOpts(set[i]); picked = null;
      app.innerHTML = `<div class="qbar"><button class="x" id="x" aria-label="Thoát">×</button><div class="prog"><i style="width:${(i / set.length) * 100}%"></i></div><span>${i + 1}/${set.length}</span></div>
      <article class="card qcard"><p class="kick">${q.t ? 'Đề cương thầy · Chương ' + q.c : 'Chương ' + q.c + (view.title ? ' · ' + esc(view.title) : '')}</p><p class="qt">${qHTML(q)}</p>
      <div class="choices">${q.o.map((o, k) => `<button class="opt" data-k="${k}"><span class="k">${L[k]}</span><span>${oHTML(q, k)}</span></button>`).join('')}</div>
      ${q.e ? `<div class="why" id="why" hidden><b>${q.t ? 'Hướng dẫn giải của thầy' : 'Giải thích'}</b><p>${esc(q.e)}</p></div>` : ''}</article>
      <div class="foot" id="foot"><div class="msg" id="msg"></div><button class="go" id="next" disabled>Kiểm tra</button></div>`;
      $('#x').addEventListener('click', () => go(back));
      const opts = $$('.opt');
      opts.forEach(b => b.addEventListener('click', () => { if (b.disabled) return; picked = +b.dataset.k; opts.forEach(o => o.classList.toggle('sel', o === b)); $('#next').disabled = false; }));
      let checked = false;
      $('#next').addEventListener('click', () => {
        if (!checked) {
          checked = true; const ok = picked === q.a;
          opts.forEach((o, k) => { o.disabled = true; if (k === q.a) o.classList.add('right'); else if (k === picked) o.classList.add('wrong'); });
          if (ok) right++;
          const wy = $('#why'); if (wy) wy.hidden = false;
          if (rec(q, ok)) gain(view.xp || 3); else save();
          $('#foot').className = 'foot ' + (ok ? 'ok' : 'bad');
          $('#msg').innerHTML = ok ? '<b>Chính xác</b>' : `<b>Chưa đúng</b><div>Đáp án đúng: ${L[q.a]}. ${oHTML(q, q.a)}</div>`;
          $('#next').textContent = i + 1 >= set.length ? 'Xem kết quả' : 'Câu tiếp theo';
        } else { i++; draw(); window.scrollTo(0, 0); }
      });
    }
    function finish() {
      const passed = view.pass == null || right >= view.pass;
      if (view.node && passed && !S.node[view.node]) { S.node[view.node] = 1; gain(10); }
      save();
      const msg = view.pass == null ? (right === set.length ? 'Tuyệt vời, đúng hết' : 'Hoàn thành lượt luyện') : passed ? (right === set.length ? 'Hoàn hảo, đúng hết' : 'Đạt, sang bậc tiếp theo') : 'Chưa đạt, thử lại nhé';
      app.innerHTML = `<div class="card end"><p class="kick">${esc(view.title || '')}</p><div class="big">${right}/${set.length}</div><h1>${msg}</h1>
        <p class="sub">${view.pass != null ? 'Cần đúng ít nhất ' + view.pass + ' câu để qua bậc. ' : ''}Mỗi câu đúng cộng XP.</p>
        <div class="row"><button class="go" id="again">${passed && view.pass != null ? 'Về lộ trình' : 'Luyện lại'}</button><button class="ghost" id="home">${view.back ? 'Về lộ trình' : 'Về trang chủ'}</button></div></div>`;
      $('#again').addEventListener('click', () => { if (passed && view.pass != null) go(back); else go(Object.assign({}, view, { set: shuffle(set) })); });
      $('#home').addEventListener('click', () => go(back));
    }
    draw();
  }

  /* ---------- tab Trắc nghiệm ---------- */
  function renderBank() {
    app.innerHTML = `<h1 class="pt">Ngân hàng trắc nghiệm</h1><p class="sub">${MC.length} câu: mỗi chương 30 câu từ LMS (đã dịch tiếng Việt) và 20 câu kỹ thuật mới. Có phản hồi ngay sau mỗi câu.</p>
    <div class="row wrap"><button class="go" id="all">Trộn cả ${MC.length} câu</button><button class="ghost" id="wr">Chỉ các câu chưa đúng</button></div>
    <div class="grid" id="bk"></div>`;
    const box = $('#bk');
    CHS.forEach(c => {
      const p = chProgress(c), d = document.createElement('div'); d.className = 'chcard';
      d.innerHTML = `<span class="num">${c.n}</span><span class="ct"><b>Chương ${c.n}</b><span>${esc(c.title)}</span><span class="bars"><i style="width:${Math.round(p.dq / p.tq * 100)}%"></i></span><small>${p.dq}/${p.tq} câu đã đúng</small>
        <span class="mini"><button class="chip" data-m="all">Cả 50</button><button class="chip" data-m="new">20 câu mới</button><button class="chip" data-m="lms">30 câu LMS</button></span></span>`;
      $$('[data-m]', d).forEach(b => b.addEventListener('click', () => {
        const m = b.dataset.m; let set = byCh(c.n);
        if (m === 'new') set = set.filter(q => q.new); else if (m === 'lms') set = set.filter(q => !q.new);
        go({ name: 'quiz', set: shuffle(set), title: 'Chương ' + c.n + (m === 'new' ? ' · câu mới' : m === 'lms' ? ' · câu LMS' : ''), tab: 'bank', back: { name: 'bank' } });
      }));
      box.appendChild(d);
    });
    $('#all').addEventListener('click', () => go({ name: 'quiz', set: shuffle(MC), title: 'Tất cả các chương', tab: 'bank', back: { name: 'bank' } }));
    $('#wr').addEventListener('click', () => {
      const w = MC.filter(q => S.mcq[qid(q)] !== 1);
      go({ name: 'quiz', set: shuffle(w.length ? w : MC), title: 'Câu chưa đúng', tab: 'bank', back: { name: 'bank' } });
    });
  }

  /* ---------- tự luận số ---------- */
  function parseNum(s) { s = String(s).trim().replace(/\s/g, '').replace(',', '.'); if (!/^[-+]?\d*\.?\d+(e[-+]?\d+)?$/i.test(s)) return NaN; return Number(s); }
  function judge(e, v) {
    if (Number.isNaN(v)) return 'none';
    const d = Math.abs(v - e.ans);
    if (d <= 0.0006) return 'exact';
    if (d <= Math.max(0.0015, 0.003 * Math.abs(e.ans))) return 'close';
    return 'wrong';
  }
  const JMSG = { exact: ['ok-t', 'Chính xác'], close: ['ok-t', 'Gần đúng, được chấp nhận (sai lệch nhỏ do làm tròn hoặc tra bảng)'], wrong: ['bad-t', 'Chưa đúng'], none: ['bad-t', 'Chưa nhập đáp số'] };
  const essBody = e => `${e.title ? '<p class="et">' + esc(e.title) + '</p>' : ''}<p class="q">${esc(e.q)}</p>${(e.parts || []).map(p => `<p class="part">${esc(p)}</p>`).join('')}`;
  function stepsHTML(st) { return st.map(p => `<div class="spart"><h4>${esc(p[0])}</h4><ul>${p[1].map(b => `<li>${lab(esc(b))}</li>`).join('')}</ul></div>`).join(''); }
  const solHTML = e => `${e.st ? stepsHTML(e.st) : `<ol>${e.sol.map(s => `<li>${esc(s)}</li>`).join('')}</ol>`}<p class="ans"><b>Đáp số${e.ask ? ' (' + esc(e.ask) + ')' : ''}:</b> ${fmtNum(e.ans)}${e.unit ? ' ' + esc(e.unit) : ''}</p>`;
  const lvN = lv => lv === 'dễ' ? 1 : lv === 'vừa' ? 2 : 3;

  function essayCard(c, i, label) {
    const e = c.essays[i], k = c.n + 'e' + i, d = document.createElement('article'); d.className = 'card essay';
    d.innerHTML = `<div class="eh"><span class="pill lv-${lvN(e.lv)}">${esc(e.lv)}</span><b>${esc(label)}</b><small>Chương ${c.n}</small>${S.essay[k] === 1 ? '<em class="done">Đã đúng</em>' : ''}</div>
      ${essBody(e)}${window.figHTML ? figHTML(e.fig) : ''}
      <label class="lbl" for="in-${k}">Nhập ${e.ask ? esc(e.ask) : 'đáp số'} (làm tròn 3 chữ số thập phân)${e.unit ? ', đơn vị: ' + esc(e.unit) : ''}</label>
      <div class="row ansrow"><input id="in-${k}" class="num-in" inputmode="decimal" autocomplete="off" placeholder="Ví dụ: 0,123"><button class="go small" data-chk>Kiểm tra</button><button class="ghost small" data-sol>Xem lời giải</button></div>
      <div class="fbk" hidden></div><div class="sol" hidden></div>`;
    const inp = $('input', d), fb = $('.fbk', d), sol = $('.sol', d);
    const show = () => { sol.innerHTML = solHTML(e); sol.hidden = false; };
    $('[data-chk]', d).addEventListener('click', () => {
      const r = judge(e, parseNum(inp.value)); fb.hidden = false; fb.innerHTML = `<b class="${JMSG[r][0]}">${JMSG[r][1]}</b>`;
      if (r === 'exact' || r === 'close') { if (S.essay[k] !== 1) { S.essay[k] = 1; gain(15); } } else if (r === 'wrong' && S.essay[k] == null) { S.essay[k] = 0; save(); }
      if (r !== 'none') show();
    });
    inp.addEventListener('keydown', ev => { if (ev.key === 'Enter') $('[data-chk]', d).click(); });
    $('[data-sol]', d).addEventListener('click', () => { show(); $('[data-sol]', d).hidden = true; });
    return d;
  }
  function renderEssays() {
    app.innerHTML = `<h1 class="pt">Tự luận kỹ thuật</h1><p class="sub">${CHS.reduce((n, c) => n + c.essays.length, 0)} bài nhiều ý theo kiểu đề cương: mỗi bài là một tình huống kỹ thuật (độ tin cậy, kiểm soát chất lượng, đo lường...) có các ý a, b, c. Điền đáp số làm tròn đến 3 chữ số thập phân, sau đó xem lời giải chi tiết từng bước. Dấu phẩy hay dấu chấm đều được.</p>
    <div class="row wrap"><button class="go" id="rnd">Ngẫu nhiên 5 bài mọi chương</button></div><div class="grid" id="eb"></div>`;
    const box = $('#eb');
    CHS.forEach(c => {
      const p = chProgress(c), b = document.createElement('button'); b.className = 'chcard';
      b.innerHTML = `<span class="num">${c.n}</span><span class="ct"><b>Chương ${c.n}</b><span>${esc(c.title)}</span><span class="bars"><i style="width:${Math.round(p.de / p.te * 100)}%"></i></span><small>${p.de}/${p.te} bài đã làm đúng</small></span>`;
      b.addEventListener('click', () => go({ name: 'essaylist', ch: c.n, from: 'essays' }));
      box.appendChild(b);
    });
    $('#rnd').addEventListener('click', () => {
      const pool = []; CHS.forEach(c => c.essays.forEach((e, i) => pool.push({ c, i })));
      go({ name: 'essaylist', set: pick(pool, 5), from: 'essays' });
    });
  }
  function renderEssayList() {
    const items = view.set || chInfo(view.ch).essays.map((_, i) => ({ c: chInfo(view.ch), i }));
    const title = view.set ? 'Tự luận ngẫu nhiên' : 'Tự luận Chương ' + view.ch;
    app.innerHTML = `<button class="back" id="back">${view.from === 'essays' || !view.ch ? '← Tất cả tự luận' : '← Lộ trình Chương ' + view.ch}</button><h1 class="pt" style="margin-top:14px">${esc(title)}</h1><p class="sub">Điền đáp số rồi bấm Kiểm tra. Bài sai vẫn được xem lời giải để học cách làm.</p><div class="stack" id="el"></div>`;
    $('#back').addEventListener('click', () => go(view.from === 'essays' || !view.ch ? { name: 'essays' } : { name: 'chapter', n: view.ch }));
    items.forEach((x, n) => $('#el').appendChild(essayCard(x.c, x.i, 'Bài ' + (view.set ? n + 1 : x.i + 1))));
  }

  /* ---------- Đề cương của thầy ---------- */
  const tq = (c, q) => ({ t: 1, new: true, c: c.n, n: q.n, q: q.q, vq: q.q, o: q.o, a: q.a, e: q.e });
  const teachQs = c => c.mcq.map(q => tq(c, q));
  const teachAll = () => TE.reduce((a, c) => a.concat(teachQs(c)), []);
  function teachProg(c) {
    return { dq: c.mcq.filter(q => S.mcq['T' + q.n] === 1).length, tq: c.mcq.length, de: c.essays.filter(e => S.essay['T' + e.n] === 1).length, te: c.essays.length };
  }
  function renderTeach() {
    const nq = TE.reduce((s, c) => s + c.mcq.length, 0), ne = TE.reduce((s, c) => s + c.essays.length, 0);
    app.innerHTML = `<h1 class="pt">Đề cương của thầy</h1><p class="sub">Tài liệu ôn tập cuối kỳ gồm ${nq} câu trắc nghiệm và ${ne} bài tự luận, chương 1 đến 7. Mỗi câu có đáp án và hướng dẫn giải; mỗi bài tự luận có lời giải từng ý. Công thức được viết lại bằng ký hiệu toán học.</p>
    <div class="row wrap"><button class="go" id="tall">Trộn cả ${nq} câu trắc nghiệm</button><button class="ghost" id="twr">Chỉ các câu chưa đúng</button></div>
    <div class="grid" id="tb"></div>`;
    const box = $('#tb');
    TE.forEach(c => {
      const p = teachProg(c), d = document.createElement('div'); d.className = 'chcard';
      d.innerHTML = `<span class="num">${c.n}</span><span class="ct"><b>Chương ${c.n}</b><span>${esc(c.title)}</span><span class="bars"><i style="width:${Math.round(p.dq / p.tq * 100)}%"></i></span><small>${p.dq}/${p.tq} câu đúng · ${p.de}/${p.te} bài tự luận đã làm</small>
        <span class="mini"><button class="chip" data-m="mcq">${p.tq} trắc nghiệm</button><button class="chip" data-m="ess">${p.te} tự luận</button></span></span>`;
      $$('[data-m]', d).forEach(b => b.addEventListener('click', () => {
        if (b.dataset.m === 'mcq') go({ name: 'quiz', set: shuffle(teachQs(c)), title: 'Chương ' + c.n, tab: 'teach', back: { name: 'teach' }, xp: 3 });
        else go({ name: 'teachess', ch: c.n });
      }));
      box.appendChild(d);
    });
    $('#tall').addEventListener('click', () => go({ name: 'quiz', set: shuffle(teachAll()), title: 'Toàn bộ đề cương', tab: 'teach', back: { name: 'teach' }, xp: 3 }));
    $('#twr').addEventListener('click', () => {
      const all = teachAll(), w = all.filter(q => S.mcq[qid(q)] !== 1);
      go({ name: 'quiz', set: shuffle(w.length ? w : all), title: 'Câu chưa đúng', tab: 'teach', back: { name: 'teach' }, xp: 3 });
    });
  }
  const lab = t => t.replace(/^(Hướng làm|Kết luận|Lưu ý|Giải thích|Ý nghĩa|Diễn giải|Nhận xét|Cách vẽ|Giới hạn|Lý do ghép cặp|Gọi)(:)/, '<b>$1:</b>');
  function stuHTML(e) {
    const st = (window.TSTEPS || {})[e.n];
    if (!st) return e.sol.map(p => `<p class="part">${esc(p)}</p>`).join('');
    return stepsHTML(st);
  }
  function teachEssayCard(c, e) {
    const k = 'T' + e.n, d = document.createElement('article'); d.className = 'card essay tess';
    d.innerHTML = `<div class="eh"><span class="pill lv-2">Tự luận</span><b>Bài ${e.n}. ${esc(e.title)}</b><small>Chương ${c.n}</small>${S.essay[k] === 1 ? '<em class="done">Đã làm được</em>' : ''}</div>
      <p class="q">${esc(e.q)}</p>${e.parts.map(p => `<p class="part">${esc(p)}</p>`).join('')}
      <div class="row ansrow"><button class="go small" data-sol>Xem lời giải</button></div>
      <div class="sol" hidden><b>Lời giải</b>${stuHTML(e)}
        <details class="tsol"><summary>Đáp án gọn của thầy</summary>${e.sol.map(p => `<p class="part">${esc(p)}</p>`).join('')}</details>
        <div class="row" style="margin-top:12px"><button class="go small" data-ok>${S.essay[k] === 1 ? 'Đã đánh dấu làm được' : 'Mình đã làm được bài này'}</button></div></div>`;
    const sol = $('.sol', d);
    $('[data-sol]', d).addEventListener('click', ev => { sol.hidden = false; ev.currentTarget.hidden = true; });
    $('[data-ok]', d).addEventListener('click', ev => {
      if (S.essay[k] !== 1) { S.essay[k] = 1; gain(10); }
      ev.currentTarget.textContent = 'Đã đánh dấu làm được'; ev.currentTarget.disabled = true;
      const eh = $('.eh', d); if (!$('.done', eh)) eh.insertAdjacentHTML('beforeend', '<em class="done">Đã làm được</em>');
    });
    return d;
  }
  function renderTeachEssays() {
    const c = TE.find(x => x.n === view.ch);
    app.innerHTML = `<button class="back" id="back">← Đề cương của thầy</button><h1 class="pt" style="margin-top:14px">Tự luận · Chương ${c.n}</h1><p class="sub">${esc(c.title)}. Tự làm ra giấy trước, rồi bấm Xem lời giải để đối chiếu từng ý.</p><div id="tl"></div>`;
    $('#back').addEventListener('click', () => go({ name: 'teach' }));
    c.essays.forEach(e => $('#tl').appendChild(teachEssayCard(c, e)));
  }

  /* ---------- Final ---------- */
  function renderFinal() {
    const hist = S.exams.filter(x => x.kind === 'final').slice(-5).reverse();
    app.innerHTML = `<h1 class="pt">Đề Final</h1><p class="sub">Trộn toàn bộ ${MC.length} câu trắc nghiệm và ${CHS.reduce((n, c) => n + c.essays.length, 0)} bài tự luận của 7 chương.</p>
    <div class="card"><div class="rules">
      <div><b>30</b><span>câu trắc nghiệm<br>5 điểm</span></div><div><b>5</b><span>câu tự luận điền số<br>5 điểm</span></div><div><b>90</b><span>phút làm bài<br>tự nộp khi hết giờ</span></div></div>
      <p class="sub">Tự luận lấy từ các chương khác nhau. Đáp số làm tròn đến 3 chữ số thập phân; bài nộp xong sẽ có lời giải chi tiết cho từng câu.${S.finalBest != null ? ' Điểm cao nhất của bạn: <b>' + fmtScore(S.finalBest) + '/10</b>.' : ''}</p>
      <div class="row" style="margin-top:14px"><button class="go" id="start">Bắt đầu thi</button></div></div>
      ${hist.length ? `<h2 class="sec">Các lần thi gần đây</h2><div class="card"><ul class="hist">${hist.map(h => `<li><span>${esc(h.d)}</span><b>${fmtScore(h.s)}/10</b></li>`).join('')}</ul></div>` : ''}`;
    $('#start').addEventListener('click', () => go({ name: 'test', cfg: { kind: 'final', nM: 30, nE: 5, minutes: 90, title: 'Đề Final' } }));
  }

  /* ---------- đề kiểm tra (test chương và Final) ---------- */
  function renderTest() {
    const cfg = view.cfg;
    const mq = pick(cfg.kind === 'final' ? MC : byCh(cfg.ch), cfg.nM).map(shufOpts);
    const pool = []; CHS.forEach(c => { if (cfg.kind === 'final' || c.n === cfg.ch) c.essays.forEach((e, i) => pool.push({ c, i, e })); });
    let eq;
    if (cfg.kind === 'final') { const seen = new Set(); eq = []; shuffle(pool).forEach(x => { if (eq.length < cfg.nE && !seen.has(x.c.n)) { seen.add(x.c.n); eq.push(x); } }); }
    else eq = pick(pool, cfg.nE);
    let left = cfg.minutes * 60, submitted = false;
    const t0 = Date.now(); let blur = 0, paste = 0;
    const onVis = () => { if (document.hidden && !submitted) blur++; }, onPaste = () => { if (!submitted) paste++; };
    document.addEventListener('visibilitychange', onVis); app.addEventListener('paste', onPaste, true);
    leave(() => { document.removeEventListener('visibilitychange', onVis); app.removeEventListener('paste', onPaste, true); });
    const wM = 5 / cfg.nM, wE = 5 / cfg.nE;
    app.innerHTML = `<div class="tbar card"><div><p class="kick">${esc(cfg.title)}</p><b>${cfg.nM} trắc nghiệm · ${cfg.nE} tự luận · 10 điểm</b></div><div class="clock" id="clock">${cfg.minutes ? fmt(left) : 'Không giới hạn'}</div></div>
    <h2 class="sec">Phần A · Trắc nghiệm (5 điểm)</h2><div id="pa" class="stack"></div>
    <h2 class="sec">Phần B · Tự luận điền số (5 điểm)</h2><p class="sub white">Làm tròn đến 3 chữ số thập phân. Dùng giấy nháp để tính; sau khi nộp bài sẽ có lời giải chi tiết.</p><div id="pb" class="stack"></div>
    <div class="foot" id="tfoot"><div class="msg" id="cnt">Đã làm 0/${cfg.nM + cfg.nE} câu</div><button class="go" id="sub">Nộp bài</button></div><div id="res"></div>`;
    const pa = $('#pa'), pb = $('#pb');
    mq.forEach((q, qi) => {
      const d = document.createElement('article'); d.className = 'card qcard';
      d.innerHTML = `<p class="kick">Câu ${qi + 1} · Chương ${q.c}</p><p class="qt">${qHTML(q)}</p><div class="choices">${q.o.map((o, k) => `<label class="opt"><input type="radio" name="m${qi}" value="${k}"><span class="k">${L[k]}</span><span>${oHTML(q, k)}</span></label>`).join('')}</div><div class="fb" hidden></div>`;
      pa.appendChild(d);
    });
    eq.forEach((x, ei) => {
      const d = document.createElement('article'); d.className = 'card essay';
      d.innerHTML = `<div class="eh"><span class="pill lv-${lvN(x.e.lv)}">${esc(x.e.lv)}</span><b>Câu ${cfg.nM + ei + 1}</b><small>Chương ${x.c.n}</small></div>${essBody(x.e)}${window.figHTML ? figHTML(x.e.fig) : ''}
        <label class="lbl" for="e${ei}">Nhập ${x.e.ask ? esc(x.e.ask) : 'đáp số'}${x.e.unit ? ' (' + esc(x.e.unit) + ')' : ''}</label><input id="e${ei}" class="num-in" inputmode="decimal" autocomplete="off" placeholder="Ví dụ: 0,123"><div class="fbk" hidden></div><div class="sol" hidden></div>`;
      pb.appendChild(d);
    });
    function fmt(s) { const m = Math.floor(s / 60), r = s % 60; return String(m).padStart(2, '0') + ':' + String(r).padStart(2, '0'); }
    function count() {
      let n = 0; mq.forEach((_, qi) => { if ($(`input[name=m${qi}]:checked`)) n++; });
      eq.forEach((_, ei) => { if ($('#e' + ei).value.trim()) n++; });
      $('#cnt').textContent = `Đã làm ${n}/${cfg.nM + cfg.nE} câu`;
    }
    testHandler = count; app.addEventListener('input', count); app.addEventListener('change', count);
    if (cfg.minutes) timer = setInterval(() => { left--; const el = $('#clock'); if (el) { el.textContent = fmt(Math.max(0, left)); el.classList.toggle('warn', left <= 600); } if (left <= 0) submit(); }, 1000);
    $('#sub').addEventListener('click', () => {
      const blank = cfg.nM + cfg.nE - (() => { let n = 0; mq.forEach((_, qi) => { if ($(`input[name=m${qi}]:checked`)) n++; }); eq.forEach((_, ei) => { if ($('#e' + ei).value.trim()) n++; }); return n; })();
      if (blank > 0 && !$('#sub').dataset.sure) { $('#sub').dataset.sure = 1; $('#sub').textContent = 'Còn ' + blank + ' câu trống, bấm lại để nộp'; return; }
      submit();
    });
    function submit() {
      if (submitted) return; submitted = true; clearTimer();
      let mOk = 0, eOk = 0;
      mq.forEach((q, qi) => {
        const r = $(`input[name=m${qi}]:checked`), k = r ? +r.value : -1, ok = k === q.a; if (ok) mOk++;
        if (k >= 0) rec(q, ok); else S.mcq[qid(q)] = 0;
        const card = pa.children[qi];
        $$('.opt', card).forEach((o, j) => { $('input', o).disabled = true; if (j === q.a) o.classList.add('right'); else if (j === k) o.classList.add('wrong'); });
        const fb = $('.fb', card); fb.hidden = false; fb.innerHTML = ok ? '<b class="ok-t">Đúng</b>' : `<b class="bad-t">${k < 0 ? 'Chưa trả lời' : 'Sai'}</b> · Đáp án đúng: ${L[q.a]}. ${oHTML(q, q.a)}`;
      });
      eq.forEach((x, ei) => {
        const v = parseNum($('#e' + ei).value), r = judge(x.e, v), ok = r === 'exact' || r === 'close'; if (ok) { eOk++; S.essay[x.c.n + 'e' + x.i] = 1; } else if (S.essay[x.c.n + 'e' + x.i] == null) S.essay[x.c.n + 'e' + x.i] = 0;
        const card = pb.children[ei]; $('#e' + ei).disabled = true;
        const fb = $('.fbk', card); fb.hidden = false; fb.innerHTML = `<b class="${JMSG[r][0]}">${JMSG[r][1]}</b>`;
        const sol = $('.sol', card); sol.innerHTML = solHTML(x.e); sol.hidden = false;
      });
      const score = mOk * wM + eOk * wE;
      const dur = Math.round((Date.now() - t0) / 1000), elig = dur >= (cfg.kind === 'final' ? 900 : 180);
      let prev;
      if (cfg.kind === 'chapter') {
        prev = S.best[cfg.ch] || 0; if (S.best[cfg.ch] == null || score > S.best[cfg.ch]) S.best[cfg.ch] = score;
        if (elig) { if (S.rbest[cfg.ch] == null || score > S.rbest[cfg.ch]) S.rbest[cfg.ch] = score; if (score >= 6 && cfg.node && !S.node[cfg.node]) S.node[cfg.node] = 1; }
      } else {
        prev = S.finalBest || 0; if (S.finalBest == null || score > S.finalBest) S.finalBest = score;
        if (elig && (S.rf == null || score > S.rf || (score === S.rf && dur < (S.rfd || 1e9)))) { S.rf = score; S.rfd = dur; }
      }
      S.exams.push({ kind: cfg.kind, t: cfg.title, s: score, d: new Date().toLocaleDateString('vi-VN'), dur, ok: elig });
      if (!elig) S.flags.fast++;
      S.flags.blur += blur; S.flags.paste += paste;
      gain(elig ? Math.max(0, Math.round((score - prev) * 10)) : 0);
      $('#tfoot').remove();
      const passed = cfg.kind !== 'chapter' || score >= 6;
      $('#res').innerHTML = `<div class="card end"><p class="kick">Kết quả · ${esc(cfg.title)}</p><div class="big">${fmtScore(score)}<small>/10</small></div>
        <p class="sub">Trắc nghiệm ${mOk}/${cfg.nM} (${fmtScore(mOk * wM)} điểm) · Tự luận ${eOk}/${cfg.nE} (${fmtScore(eOk * wE)} điểm)${cfg.kind === 'chapter' ? (passed && elig ? ' · Đã mở khóa bậc hoàn thành chương' : passed ? '' : ' · Cần từ 6 điểm để hoàn thành bậc') : ''}${elig ? '' : '<br><b>Bài nộp quá nhanh nên không tính vào xếp hạng và không mở khóa bậc. Hãy làm lại thật sự nhé.</b>'}</p>
        <div class="row"><button class="go" id="redo">Làm đề khác</button><button class="ghost" id="exit">${cfg.kind === 'final' ? 'Về phòng thi' : 'Về lộ trình'}</button></div></div>`;
      $('#redo').addEventListener('click', () => go(view));
      $('#exit').addEventListener('click', () => go(cfg.kind === 'final' ? { name: 'final' } : { name: 'chapter', n: cfg.ch }));
      clearTestHandler();
      save(); $('#res').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  renderStats(); renderLang();
  const h = location.hash.replace('#', '');
  if (/^chuong-\d+$/.test(h) && chInfo(+h.split('-')[1])) view = { name: 'chapter', n: +h.split('-')[1] };
  else if (['bank', 'essays', 'final'].includes(h)) view = { name: h };
  render();
})();
