/* Kết nối bảng xếp hạng cho bản web tĩnh (GitHub Pages) qua Google Apps Script. Không dùng trong claude.ai. */
(function () {
  const API = String(window.XSTK_API || '').trim();
  if (window.claude || !API) { window.XSTK_NET = null; return; }
  const SK = 'xstk-sess', AK = 'xstk-admin';
  const ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} }, del: k => { try { localStorage.removeItem(k); } catch (e) {} } };
  async function post(o) {
    const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(o) });
    return r.json();
  }
  async function getBoard() { const r = await fetch(API + (API.includes('?') ? '&' : '?') + 'action=board&_=' + Date.now()); return r.json(); }
  const NET = {
    session() { try { const s = JSON.parse(ls.get(SK)); return s && s.id && s.token ? s : null; } catch (e) { return null; } },
    setSession(s) { ls.set(SK, JSON.stringify(s)); },
    clearSession() { ls.del(SK); },
    adminKey() { try { return sessionStorage.getItem(AK) || ''; } catch (e) { return ''; } },
    setAdminKey(k) { try { if (k) sessionStorage.setItem(AK, k); else sessionStorage.removeItem(AK); } catch (e) {} },
    requestCode: o => post(Object.assign({ action: 'send_code' }, typeof o === 'string' ? { email: o } : o)),
    verify: o => post(Object.assign({ action: 'verify' }, o)),
    login: o => post(Object.assign({ action: 'login' }, o)),
    reset: o => post(Object.assign({ action: 'reset' }, o)),
    pull() { const s = NET.session(); return s ? post({ action: 'pull', id: s.id, token: s.token }) : Promise.resolve(null); },
    adminList: () => post({ action: 'admin_list', key: NET.adminKey() }),
    adminBan: (id, ban) => post({ action: 'admin_ban', key: NET.adminKey(), id, ban }),
    leave() { const s = NET.session(); return s ? post({ action: 'leave', id: s.id, token: s.token }) : Promise.resolve({ ok: true }); },
    /* giao diện giống db của claude.ai để app.js dùng chung */
    db() {
      const db = { onBanned: null, onResult: null };
      let pend = null, timer = null;
      function queue(k, v) { pend = pend || {}; pend[k] = v; clearTimeout(timer); timer = setTimeout(flush, 80); return Promise.resolve(); }
      async function flush() {
        const p = pend; pend = null; const s = NET.session(); if (!p || !s) return;
        try {
          const r = await post({ action: 'sync', id: s.id, token: s.token, board: p.board, fl: p.priv && p.priv.fl, state: p.state });
          if (r && r.banned && db.onBanned) db.onBanned();
          if (db.onResult) db.onResult(!!(r && r.ok));
          poke();
        } catch (e) { if (db.onResult) db.onResult(false); }
      }
      db.doc = path => ({
        set(o) {
          if (path.startsWith('board/')) return queue('board', o);
          if (path.startsWith('private/')) return queue('priv', o);
          if (path.indexOf('/state') > 0) return queue('state', o && o.s);
          if (path.startsWith('banned/')) return NET.adminBan(path.split('/')[1], true).then(() => { poke(); });
          return Promise.resolve();
        },
        delete() {
          if (path.startsWith('banned/')) return NET.adminBan(path.split('/')[1], false).then(() => { poke(); });
          return Promise.resolve();
        },
        onSnapshot() { return () => {}; }
      });
      const subs = []; let rowsB = [], adm = null, tm = null;
      let last = 0;
      async function load(force) {
        if (!force && Date.now() - last < 2500) { subs.forEach(s => s.fire()); return; }
        last = Date.now();
        try { const r = await getBoard(); if (r && r.ok) rowsB = r.rows || []; } catch (e) {}
        if (NET.adminKey()) { try { const r = await NET.adminList(); adm = r && r.ok ? r.users : null; } catch (e) { adm = null; } } else adm = null;
        subs.forEach(s => s.fire());
      }
      function poke() { clearTimeout(tm); tm = setTimeout(() => load(true), 200); }
      db.collection = name => ({
        onSnapshot(cb) {
          const s = { fire() {
            if (name === 'board') cb({ docs: rowsB.map(r => ({ id: r.id, data: () => r })) });
            else if (name === 'private') cb({ docs: (adm || []).map(u => ({ id: u.id, data: () => ({ em: u.email, fl: u.fl || {} }) })) });
            else if (name === 'banned') cb({ docs: (adm || []).filter(u => u.banned).map(u => ({ id: u.id, data: () => ({ nm: u.nm }) })) });
          } };
          subs.push(s);
          const iv = setInterval(() => load(), 25000); load();
          return () => { clearInterval(iv); const i = subs.indexOf(s); if (i >= 0) subs.splice(i, 1); };
        }
      });
      return db;
    }
  };
  window.XSTK_NET = NET;
})();
