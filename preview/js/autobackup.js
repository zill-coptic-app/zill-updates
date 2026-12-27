/* Automatic backup of the user's own state (levels, scores, settings, favourites,
   reading position) so it survives an uninstall + reinstall without asking anything.

   Writes:  Documents/ظل/zill-backup.json   (outside the app folder, survives uninstall)
            DATA/zill-autobackup.json       (inside the app, first fallback)
   Reads on boot only when the device has none of the watched keys (a fresh install),
   validates with the same allowlist/shapes backup.js uses, applies, and says one line.

   Nothing here parses into the DOM or executes; values are written with setItem only. */
(function () {
  const KEYS = ['zill.theme', 'zill.settings', 'zill.game.seen', 'zill.favs', 'zill.resume', 'zill.suggest',
    'zill.snake.best', 'zill.maze.best', 'zill.maze.cur', 'zill.xp.game', 'zill.xp.growth', 'zill.xp.ach'];
  const DIR_PUB = 'ظل';
  const FILE_PUB = 'zill-backup.json';
  const FILE_APP = 'zill-autobackup.json';
  const MAX_TOTAL = 256 * 1024, MAX_VALUE = 64 * 1024;
  const SHAPE = {
    'zill.settings': v => isObj(JSON.parse(v)),
    'zill.favs': v => Array.isArray(JSON.parse(v)),
    'zill.maze.best': v => /^\d{1,6}$/.test(v),
    'zill.maze.cur': v => /^\d{1,6}$/.test(v),
    'zill.xp.game': v => { const o = JSON.parse(v); return isObj(o) && Number.isFinite(o.total) && o.total >= 0 && Array.isArray(o.log); },
    'zill.xp.growth': v => { const o = JSON.parse(v); return isObj(o) && Number.isFinite(o.total) && o.total >= 0 && Array.isArray(o.log); },
    'zill.xp.ach': v => isObj(JSON.parse(v))
  };
  function isObj(o) { return o !== null && typeof o === 'object' && !Array.isArray(o); }
  function fs() {
    try {
      const C = window.Capacitor;
      if (!C) return null;
      const P = C.Plugins && C.Plugins.Filesystem;
      if (P && P.writeFile) return P;
      if (C.registerPlugin) { const Q = C.registerPlugin('Filesystem'); if (Q && Q.writeFile) return Q; }
    } catch (e) {}
    return null;
  }
  function payload() {
    const d = {};
    KEYS.forEach(k => { try { const v = localStorage.getItem(k); if (v !== null) d[k] = v; } catch (e) {} });
    return JSON.stringify({ app: 'zill', fmt: 1, exported: new Date().toISOString(), auto: 1, data: d });
  }
  let t = null, last = '';
  function schedule() { clearTimeout(t); t = setTimeout(flush, 900); }
  async function flush() {
    const txt = payload();
    if (txt === last) return;
    const P = fs(); if (!P) return;
    const data = btoa(unescape(encodeURIComponent(txt)));
    try { await P.writeFile({ path: FILE_APP, data, directory: 'DATA', encoding: 'base64', recursive: true }); } catch (e) {}
    try {
      await P.writeFile({ path: DIR_PUB + '/' + FILE_PUB, data, directory: 'DOCUMENTS', encoding: 'base64', recursive: true });
      last = txt;
    } catch (e) {}
  }
  /* every write to a watched key schedules a save; so does a favourite/level change path that
     goes through setItem, which is all of them. */
  try {
    const orig = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      const r = orig.apply(this, arguments);
      try { if (KEYS.indexOf(String(k)) !== -1) schedule(); } catch (e) {}
      return r;
    };
  } catch (e) {}

  function validate(text) {
    if (typeof text !== 'string' || !text.trim() || text.length > MAX_TOTAL) return null;
    let o; try { o = JSON.parse(text); } catch (e) { return null; }
    if (!isObj(o) || o.app !== 'zill' || o.fmt !== 1 || !isObj(o.data)) return null;
    const out = {};
    for (const [k, v] of Object.entries(o.data)) {
      if (KEYS.indexOf(k) === -1) continue;
      if (typeof v !== 'string' || v.length > MAX_VALUE) continue;
      if (SHAPE[k]) { try { if (!SHAPE[k](v)) continue; } catch (e) { continue; } }
      out[k] = v;
    }
    return Object.keys(out).length ? out : null;
  }
  function say(msg) {
    try {
      const d = document.createElement('div');
      d.setAttribute('dir', 'rtl');
      d.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:86px;z-index:99999;' +
        'background:#123c33;color:#f4e7c8;border:1px solid #E3B257;border-radius:14px;padding:10px 16px;' +
        'font:600 14px/1.5 system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.35);direction:rtl';
      d.textContent = msg;
      document.body.appendChild(d);
      setTimeout(() => { try { d.remove(); } catch (e) {} }, 4200);
    } catch (e) {}
  }
  async function restoreIfFresh() {
    let present = 0;
    KEYS.forEach(k => { try { if (localStorage.getItem(k) !== null) present++; } catch (e) {} });
    if (present > 0) { schedule(); return; }          /* not a fresh install: just keep the copy fresh */
    try { if (sessionStorage.getItem('zill.autorestore') === '1') return; } catch (e) {}
    const P = fs(); if (!P || !P.readFile) return;
    const tries = [{ path: FILE_APP, directory: 'DATA' }, { path: DIR_PUB + '/' + FILE_PUB, directory: 'DOCUMENTS' }];
    for (const t of tries) {
      let raw = null;
      try { const r = await P.readFile(Object.assign({ encoding: 'utf8' }, t)); raw = r && (r.data || (r.data === '' ? '' : null)); } catch (e) { continue; }
      let txt = raw;
      if (txt == null) continue;
      if (typeof txt === 'string' && txt.trim().charAt(0) !== '{') { try { txt = decodeURIComponent(escape(atob(txt))); } catch (e) {} }
      const data = validate(txt); if (!data) continue;
      try {
        for (const [k, v] of Object.entries(data)) localStorage.setItem(k, v);
        sessionStorage.setItem('zill.autorestore', '1');
        say('مستوياتك رجعت');
        setTimeout(() => { try { location.reload(); } catch (e) {} }, 1400);
        return;
      } catch (e) { return; }
    }
  }
  function boot() { try { restoreIfFresh(); } catch (e) {} }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 1200));
  else setTimeout(boot, 1200);
  window.zAutoBackupNow = flush;
  /* manual last resort: read the saved copy now and restore it after confirming the shape */
  window.zAutoRestore = async function (stId) {
    const st = stId ? document.getElementById(stId) : null;
    const P = fs(); if (!P || !P.readFile) { if (st) st.textContent = 'الاسترجاع التلقائي مش متاح على الجهاز ده.'; return 'no-fs'; }
    const tries = [{ path: DIR_PUB + '/' + FILE_PUB, directory: 'DOCUMENTS' }, { path: FILE_APP, directory: 'DATA' }];
    for (const t of tries) {
      let txt = null;
      try { const r = await P.readFile(Object.assign({ encoding: 'utf8' }, t)); txt = r && r.data; } catch (e) { continue; }
      if (typeof txt === 'string' && txt.trim().charAt(0) !== '{') { try { txt = decodeURIComponent(escape(atob(txt))); } catch (e) {} }
      const data = validate(txt); if (!data) continue;
      try { for (const [k, v] of Object.entries(data)) localStorage.setItem(k, v); } catch (e) { if (st) st.textContent = 'مقدرناش نكتب على الجهاز.'; return 'write-fail'; }
      if (st) st.textContent = 'اترجعت. بيجهّز التطبيق من الأول...';
      setTimeout(() => { try { location.reload(); } catch (e) {} }, 1200);
      return 'ok';
    }
    if (st) st.textContent = 'مفيش نسخة محفوظة على الجهاز.';
    return 'none';
  };
  document.addEventListener('click', function (ev) {
    const t = ev.target && ev.target.closest ? ev.target.closest('#zAutoRsBtn') : null;
    if (t) { try { window.zAutoRestore('zAutoRsSt'); } catch (e) {} }
  });
})();
