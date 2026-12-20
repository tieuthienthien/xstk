/* Ôn tập Xác suất thống kê cho kỹ thuật: lộ trình nhiều bậc, test chương, ngân hàng trắc nghiệm, tự luận số và đề Final 90 phút. */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const app = $('#app');
  const KEY = 'xstk-on-tap-v2';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = (a, n) => shuffle(a).slice(0, n);
  const fmtNum = x => Number.isInteger(x) ? String(x) : x.toFixed(3).replace('.', ',');
  const fmtScore = x => String(Math.round(x * 100) / 100).replace('.', ',');

  /* ---------- trạng thái (lưu trong trình duyệt) ---------- */
  let S = { xp: 0, streak: 0, last: '', node: {}, mcq: {}, essay: {}, best: {}, finalBest: null, exams: [], lang: 'both', free: false, got: {}, seen: {}, fa: { n: 0, ok: 0 }, wk: '', wxp: 0, bs: 0, days: 0, rbest: {}, rf: null, rfd: null, flags: { fast: 0, blur: 0, paste: 0 }, profile: null, rev: 0 };
  try { const raw = localStorage.getItem(KEY); if (raw) S = Object.assign(S, JSON.parse(raw)); } catch (e) {}
  function save() { S.rev = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} schedSync(); }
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
    if (!S.seen[id]) { S.seen[id] = 1; S.fa.n++; if (ok) S.fa.ok++; }
    const first = ok && !(S.got[id] || S.mcq[id] === 1);
    if (ok) S.got[id] = 1;
    S.mcq[id] = ok ? 1 : 0;
    return first;
  }
  function renderStats() { $('#xp').textContent = S.xp; $('#streak').textContent = S.streak; }

  const MC = window.MCQ, CHS = window.CHAPTERS;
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
    return { nm: P.nm, cl: P.cl, kh: P.kh, ch, xp: S.xp, wxp: S.wk === wk ? S.wxp : 0, wk, bs: S.bs || 0, days: S.days || 0, fa: [S.fa.n, S.fa.ok], rf: S.rf == null ? null : Math.round(S.rf * 100) / 100, rfd: S.rfd, at: Date.now() };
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
  function syncNote() {
    if (!window.claude) return 'Tiến trình được lưu ngay trong trình duyệt của bạn.';
    if (!dbh) return 'Chưa đăng nhập Claude nên tiến trình chỉ lưu trên máy này và chưa vào bảng xếp hạng.';
    if (banned) return 'Tài khoản của bạn đã bị quản trị viên gỡ khỏi bảng xếp hạng.';
    if (!S.profile) return profLoaded ? 'Bạn chưa đăng ký tham gia bảng xếp hạng.' : '';
    if (syncState === 'err') return 'Chưa gửi được tiến trình lên bảng xếp hạng (vẫn lưu trên máy này).';
    return 'Bạn đang tham gia bảng xếp hạng. Tiến trình tự đồng bộ giữa các thiết bị.';
  }
  function rerenderIf(names) { if (names.includes(view.name) && !(document.activeElement && document.activeElement.matches && document.activeElement.matches('input'))) render(); }
  if (!window.claude) { const t = $('[data-go=rank]'); if (t) t.hidden = true; }
  (async function initShare() {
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
  })();

  const chInfo = n => CHS.find(c => c.n === n);
  const byCh = n => MC.filter(q => q.c === n);
  const qid = q => q.c + '-' + q.n;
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
    const de = c.essays.filter((_, i) => S.essay[c.n + '-' + i] === 1).length;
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
  const TABMAP = { home: 'home', chapter: 'home', lesson: 'home', quiz: 'home', test: 'home', rank: 'rank', reg: 'rank', bank: 'bank', essays: 'essays', essaylist: 'essays', final: 'final' };
  function setTab() {
    const t = (view.name === 'quiz' && view.tab) ? view.tab : (view.name === 'test' && view.cfg.kind === 'final') ? 'final' : TABMAP[view.name];
    $$('.tabs button').forEach(b => b.setAttribute('aria-current', b.dataset.go === t ? 'page' : 'false'));
  }
  $$('.tabs button').forEach(b => b.addEventListener('click', () => go({ name: b.dataset.go })));
  $('#brand').addEventListener('click', () => go({ name: 'home' }));

  let unsub = null, leavers = [];
  const leave = f => leavers.push(f);
  function render() {
    leavers.forEach(f => { try { f(); } catch (e) {} }); leavers = [];
    if (unsub) { try { unsub(); } catch (e) {} unsub = null; }
    clearTimer(); clearTestHandler(); setTab();
    ({ home: renderHome, chapter: renderChapter, lesson: renderLesson, quiz: renderQuiz, test: renderTest, bank: renderBank, essays: renderEssays, essaylist: renderEssayList, final: renderFinal, rank: renderRank, reg: renderReg }[view.name] || renderHome)();
  }

  /* ---------- biểu tượng ---------- */
  const IC = {
    learn: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5.5C5.5 4 9 4 12 6c3-2 6.5-2 9-.5V19c-2.5-1.5-6-1.5-9 .5-3-2-6.5-2-9-.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 6v13" stroke="currentColor" stroke-width="2"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2L5 14h6l-1 8 9-13h-6z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
    test: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5-5.8-3.1-5.8 3.1 1.1-6.5L2.6 9.3l6.5-.9z" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>',
    done: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="currentColor"/><path d="M8 10.5V8a4 4 0 018 0v2.5" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>'
  };

  /* ---------- đăng ký vào lớp ---------- */
  function renderReg() {
    const P = S.profile || {};
    const noDb = !dbh;
    app.innerHTML = `<h1 class="pt">${S.profile ? 'Hồ sơ của bạn' : 'Đăng ký vào lớp'}</h1>
    <div class="card regc">
      <p class="note">Nhập đúng thông tin để tôn trọng tác giả! Tác giả là TMT</p>
      ${noDb ? '<p class="sub">Bạn cần mở app khi đã đăng nhập Claude (qua link được mời) thì mới đăng ký và vào bảng xếp hạng được.</p>' : ''}
      <label class="lbl" for="r-nm">Họ và tên</label><input id="r-nm" class="txt-in" autocomplete="name" maxlength="60" placeholder="Ví dụ: Nguyễn Văn An" value="${esc(P.nm || '')}">
      <div class="two"><div><label class="lbl" for="r-cl">Lớp</label><input id="r-cl" class="txt-in" maxlength="20" placeholder="Ví dụ: KT01" value="${esc(P.cl || '')}"></div>
      <div><label class="lbl" for="r-kh">Khóa</label><input id="r-kh" class="txt-in" maxlength="4" placeholder="Ví dụ: K49" value="${esc(P.kh || '')}"></div></div>
      <label class="lbl" for="r-em">Email sinh viên</label><input id="r-em" class="txt-in" type="email" autocomplete="email" maxlength="80" placeholder="mssv@st.ueh.edu.vn" value="${esc(P.em || '')}">
      <p class="sub small">Họ tên, lớp và khóa hiện công khai trên bảng xếp hạng. Email chỉ quản trị viên thấy, dùng để loại tài khoản không thật.</p>
      <div class="fbk bad-t" id="r-err" hidden></div>
      <div class="row"><button class="go" id="r-ok"${noDb ? ' disabled' : ''}>${S.profile ? 'Lưu thay đổi' : 'Đăng ký'}</button><button class="ghost" id="r-back">${S.profile ? 'Quay lại' : 'Để sau'}</button>${S.profile ? '<button class="ghost danger" id="r-out">Rút khỏi bảng xếp hạng</button>' : ''}</div>
    </div>`;
    const err = m => { const e = $('#r-err'); e.hidden = !m; e.textContent = m || ''; };
    $('#r-back').addEventListener('click', () => go({ name: S.profile ? 'rank' : 'home' }));
    $('#r-ok').addEventListener('click', async () => {
      const nm = $('#r-nm').value.trim().replace(/\s+/g, ' '), cl = $('#r-cl').value.trim().toUpperCase(), khr = $('#r-kh').value.trim().toUpperCase(), em = $('#r-em').value.trim().toLowerCase();
      if (!NAME_RE.test(nm) || nm.split(' ').length < 2) return err('Họ và tên cần viết đầy đủ, ít nhất hai từ, không có chữ số.');
      if (!CLS_RE.test(cl)) return err('Lớp chưa hợp lệ.');
      const m = /^K?(\d{2})$/.exec(khr); if (!m) return err('Khóa nhập dạng K49 hoặc 49.');
      if (!EMAIL_RE.test(em)) return err('Dùng email sinh viên có đuôi @st.ueh.edu.vn.');
      err('');
      S.profile = { nm, cl, kh: 'K' + m[1], em, reg: (S.profile && S.profile.reg) || Date.now() };
      save(); lastBoard = ''; await doSync(); go({ name: 'rank' });
    });
    const out = $('#r-out');
    if (out) out.addEventListener('click', async () => {
      if (!out.dataset.sure) { out.dataset.sure = 1; out.textContent = 'Bấm lại để rút'; return; }
      try { await dbh.doc('board/' + uid).delete(); await dbh.doc('private/' + uid).delete(); } catch (e) {}
      S.profile = null; lastBoard = ''; save(); go({ name: 'rank' });
    });
  }

  /* ---------- bảng xếp hạng ---------- */
  const doneOf = r => (r.ch || []).reduce((s, x) => s + (x[0] || 0), 0);
  const mmss = s => s == null ? '' : Math.floor(s / 60) + ' phút ' + String(s % 60).padStart(2, '0') + ' giây';
  const BOARDS = {
    prog: { t: 'Tiến độ', max: 90, v: doneOf, f: r => doneOf(r) + '/90 bậc', tie: r => rbSum(r), all: true },
    test: { t: 'Điểm test', max: 100, v: rbSum, f: r => fmtScore(rbSum(r)) + '/100 điểm', min: 0.01 },
    week: { t: 'Đua tuần', v: r => r.wk === weekKey(new Date()) ? (r.wxp || 0) : 0, f: r => (r.wk === weekKey(new Date()) ? (r.wxp || 0) : 0) + ' XP', min: 1 },
    streak: { t: 'Chuỗi ngày', v: r => r.bs || 0, f: r => (r.bs || 0) + ' ngày liên tiếp · học ' + (r.days || 0) + ' ngày', min: 1 },
    final: { t: 'Final', max: 10, v: r => r.rf == null ? 0 : r.rf, f: r => fmtScore(r.rf) + '/10 · ' + mmss(r.rfd), tie: r => -(r.rfd || 1e9), min: 0.01 },
    acc: { t: 'Chính xác', max: 1, v: r => r.fa && r.fa[0] >= 50 ? r.fa[1] / r.fa[0] : 0, f: r => Math.round(100 * r.fa[1] / r.fa[0]) + '% (' + r.fa[1] + '/' + r.fa[0] + ' câu lần đầu)', min: 0.0001 }
  };
  const BDESC = { prog: 'Số bậc đã hoàn thành trên lộ trình.', test: 'Tổng điểm test tốt nhất của 10 chương, chỉ tính bài làm hợp lệ.', week: 'XP kiếm được trong tuần này, reset mỗi thứ Hai.', streak: 'Chuỗi ngày học liên tiếp dài nhất.', final: 'Điểm Final cao nhất, bằng điểm thì ai nhanh hơn xếp trước.', acc: 'Tỉ lệ đúng ở lần làm đầu tiên của mỗi câu, cần ít nhất 50 câu.' };
  let boardRows = [], privRows = {}, banRows = [];
  function renderRank() {
    const bk = view.b || 'prog';
    app.innerHTML = `<h1 class="pt">Bảng xếp hạng</h1><p class="sub white">Đua học cùng cả lớp. Xếp hạng chỉ tính điểm từ bài làm hợp lệ.</p>
    <div id="rk-top"></div>
    <div class="chips" role="tablist">${Object.keys(BOARDS).map(k => `<button class="chip" role="tab" data-b="${k}" aria-selected="${k === bk}">${BOARDS[k].t}</button>`).join('')}</div>
    <div id="rk" class="card" style="padding:16px"><p class="sub">Đang tải bảng xếp hạng…</p></div><div id="adm"></div>`;
    $$('.chip').forEach(b => b.addEventListener('click', () => { view.b = b.dataset.b; $$('.chip').forEach(x => x.setAttribute('aria-selected', x === b)); paint(); }));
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
      : !S.profile ? '<div class="card regnote"><span>Bạn chưa có tên trên bảng. Đăng ký để đua cùng cả lớp.</span><button class="go" id="goreg">Đăng ký</button></div>'
      : `<div class="card regnote"><span><b>${esc(S.profile.nm)}</b> · ${esc(S.profile.cl)} · ${esc(S.profile.kh)}${meIdx >= 0 ? ' · hạng <b>' + (meIdx + 1) + '/' + rows.length + '</b> ở bảng ' + B.t : ''}</span><button class="ghost" id="goreg">Sửa hồ sơ</button></div>`;
    $('#rk-top').innerHTML = note;
    const gr = $('#goreg'); if (gr) gr.addEventListener('click', () => go({ name: 'reg' }));
    const medal = i => i < 3 ? ' m' + (i + 1) : '';
    const body = rows.length ? rows.map((r, i) => {
      const pv = privRows[r.id] || {}, fl = pv.fl || {};
      const sus = (fl.fast || 0) > 0 || (fl.paste || 0) > 3 || (fl.blur || 0) > 10;
      const dup = pv.em && Object.values(privRows).filter(p => p.em === pv.em).length > 1;
      const adm = isAdmin ? `<div class="adm-r"><span>${esc(pv.em || 'chưa có email')}</span>${sus ? `<em class="flag">Nghi vấn: nộp nhanh ×${fl.fast || 0}, rời tab ×${fl.blur || 0}, dán ×${fl.paste || 0}</em>` : ''}${dup ? '<em class="flag">Trùng email</em>' : ''}<button class="ghost sm" data-del="${esc(r.id)}">Xóa tài khoản</button></div>` : '';
      return `<li class="rk-r${r.id === uid ? ' me' : ''}"><span class="rkn${medal(i)}">${i + 1}</span><div class="rk-m"><b>${esc(r.nm)}</b><small>${esc(r.cl || '')} · ${esc(r.kh || '')}</small><div class="prog"><i style="width:${Math.min(100, Math.round(100 * r._v / maxV))}%"></i></div>${adm}</div><span class="rk-v">${esc(B.f(r))}</span></li>`;
    }).join('') : '<li class="sub">Chưa có ai ở bảng này. Hãy là người đầu tiên.</li>';
    const ban = isAdmin && banRows.length ? `<details class="card" style="padding:14px;margin-top:14px"><summary><b>Tài khoản đã xóa (${banRows.length})</b></summary>${banRows.map(b => `<div class="adm-r"><span>${esc(b.nm || b.id)}</span><button class="ghost sm" data-res="${esc(b.id)}">Khôi phục</button></div>`).join('')}</details>` : '';
    box.innerHTML = `<p class="sub" style="margin:0 0 10px">${BDESC[bk]}</p><ol class="rk-l">${body}</ol>`;
    $('#adm').innerHTML = ban;
  }
  app.addEventListener('click', async e => {
    const d = e.target.closest && e.target.closest('[data-del]'), rs = e.target.closest && e.target.closest('[data-res]');
    if (d && isAdmin) {
      if (!d.dataset.sure) { d.dataset.sure = 1; d.textContent = 'Bấm lại để xóa'; return; }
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
        <p class=.hint">${nx ? esc(nx.node.t === 'learn' ? 'Bài tiếp theo: ' + nx.node.label : nx.node.t === 'check' ? nx.node.label : 'Test cuối Chương ' + nx.c.n) : 'Bạn đã đi hết lộ trình. Làm đề Final để tổng kết.'} · Đã xong ${totalDone}/${totalNodes} bậc, ${lessonsDone}/40 bài giảng</p>
        <p class="syncnote" id="syncnote">${syncNote()}</p>
      </div>
      <div class="hero-a" aria-hidden="true">${window.sunflowerSVG(150)}</div>
    </section>
    ${dbh && profLoaded && !S.profile && !banned ? `<div class="card regnote"><span><b>Đua học cùng cả lớp.</b> Đăng ký để có tên trên bảng xếp hạng.</span><button class="go" id="regh">Đăng ký</button></div>` : ''}
    <h2 class="sec">Lộ trình 10 chương</h2>
    <div class="grid" id="chs"></div>
    <div class="card acts final-card"><div><b>Đề Final</b><p class="sub">30 câu trắc nghiệm (5 điểm) và 5 câu tự luận (5 điểm), trộn từ cả 10 chương, 90 phút.${S.finalBest != null ? ' Điểm cao nhất: ' + fmtScore(S.finalBest) + '/10.' : ''}</p></div><button class="go" id="fin2">Vào phòng thi</button></div>`;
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
      <div class="lbody">${l.intro}</div>
      <h2 class="h3">Công thức cần nhớ</h2>
      <ul class="keys">${l.key.map(k => `<li>${esc(k)}</li>`).join('')}</ul>
      <h2 class="h3">Ví dụ mẫu</h2>
      <div class="exbox"><p class="q">${esc(l.ex.q)}</p>
        <ol class="steps" id="steps"></ol>
        <div class="row"><button class="ghost small" id="step">Xem bước giải đầu tiên</button><button class="ghost small" id="all">Hiện hết lời giải</button></div>
        <p class="ans" id="exans" hidden><b>Đáp số:</b> ${esc(l.ex.ans)}</p>
      </div>
      <p class=.hint">Chưa hiểu chỗ nào? Cứ ghi lại rồi hỏi mình trong cuộc trò chuyện, mình sẽ giảng lại bằng ví dụ khác.</p>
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
      const q = set[i]; picked = null;
      app.innerHTML = `<div class="qbar"><button class="x" id="x" aria-label="Thoát">×</button><div class="prog"><i style="width:${(i / set.length) * 100}%"></i></div><span>${i + 1}/${set.length}</span></div>
      <article class="card qcard"><p class="kick">Chương ${q.c}${view.title ? ' · ' + esc(view.title) : ''}</p><p class="qt">${qHTML(q)}</p>
      <div class="choices">${q.o.map((o, k) => `<button class="opt" data-k="${k}"><span class="k">${L[k]}</span><span>${oHTML(q, k)}</span></button>`).join('')}</div></article>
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
  const solHTML = e => `<ol>${e.sol.map(s => `<li>${esc(s)}</li>`).join('')}</ol><p class="ans"><b>Đáp số:</b> ${fmtNum(e.ans)}${e.unit ? ' ' + esc(e.unit) : ''}</p>`;
  const lvN = lv => lv === 'dễ' ? 1 : lv === 'vừa' ? 2 : 3;

  function essayCard(c, i, label) {
    const e = c.essays[i], k = c.n + '-' + i, d = document.createElement('article'); d.className = 'card essay';
    d.innerHTML = `<div class="eh"><span class="pill lv-${lvN(e.lv)}">${esc(e.lv)}</span><b>${esc(label)}</b><small>Chương ${c.n}</small>${S.essay[k] === 1 ? '<em class="done">Đã đúng</em>' : ''}</div>
      <p class="q">${esc(e.q)}</p>
      <label class="lbl" for="in-${k}">Đáp số (làm tròn 3 chữ số thập phân)${e.unit ? ', đơn vị: ' + esc(e.unit) : ''}</label>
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
    app.innerHTML = `<h1 class="pt">Tự luận kỹ thuật</h1><p class="sub">100 bài, mỗi chương 10 bài với ngữ cảnh kỹ thuật (độ tin cậy, kiểm soát chất lượng, đo lường...). Điền đáp số làm tròn đến 3 chữ số thập phân, sau đó xem lời giải chi tiết từng bước. Dấu phẩy hay dấu chấm đều được.</p>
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

  /* ---------- Final ---------- */
  function renderFinal() {
    const hist = S.exams.filter(x => x.kind === 'final').slice(-5).reverse();
    app.innerHTML = `<h1 class="pt">Đề Final</h1><p class="sub">Trộn toàn bộ ${MC.length} câu trắc nghiệm và 100 bài tự luận của 10 chương.</p>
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
    const mq = pick(cfg.kind === 'final' ? MC : byCh(cfg.ch), cfg.nM);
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
      d.innerHTML = `<div class="eh"><span class="pill lv-${lvN(x.e.lv)}">${esc(x.e.lv)}</span><b>Câu ${cfg.nM + ei + 1}</b><small>Chương ${x.c.n}</small></div><p class="q">${esc(x.e.q)}</p>
        <label class="lbl" for="e${ei}">Đáp số${x.e.unit ? ' (' + esc(x.e.unit) + ')' : ''}</label><input id="e${ei}" class="num-in" inputmode="decimal" autocomplete="off" placeholder="Ví dụ: 0,123"><div class="fbk" hidden></div><div class="sol" hidden></div>`;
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
        const v = parseNum($('#e' + ei).value), r = judge(x.e, v), ok = r === 'exact' || r === 'close'; if (ok) { eOk++; S.essay[x.c.n + '-' + x.i] = 1; } else if (S.essay[x.c.n + '-' + x.i] == null) S.essay[x.c.n + '-' + x.i] = 0;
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
