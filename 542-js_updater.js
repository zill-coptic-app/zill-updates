/* Content updater — LOCAL MECHANISM ONLY.
   - No public endpoint is configured by default (UPDATER.endpoint = null).
   - When an endpoint is later authorized, the flow is:
     1) fetch manifest.json (small, capped)
     2) schema + version validation, then Ed25519 signature verification over
        the canonical manifest bytes with the embedded public key — an
        unsigned, malformed, stale or bad-signature manifest is rejected.
        Devices whose WebView lacks Ed25519 (crypto.subtle probe fails)
        reject every manifest: fail closed, never install unverifiable
        content.
     3) download changed packs (same origin as the manifest, size-capped),
        verify each pack's SHA-256 before applying
     4) apply atomically into the IndexedDB pack store; the immediately
        previous content is kept ('prev/...') so one-step rollback works
        offline.
   - Versions are positive integers. A manifest whose manifest_version is
     not newer than the last applied one is rejected (replay/downgrade
     guard), and a pack whose version is not newer than the applied one is
     skipped.
   - Packs are data only: JSON packs are parsed with JSON.parse and never
     executed; media packs are stored as blobs and served via object URLs.
     A mutable public JSON is never treated as trusted executable content.
   Test hook: UPDATER._verifyOverride, when a function, replaces signature
   verification. Used only by local automated tests; always null in builds. */
const UPDATER = {
  endpoint: 'https://zill-coptic-app.github.io/zill-updates/manifest.json',
  /* The admin build follows the staging manifest; the user build never sees this URL. */
  stagingEndpoint: 'https://zill-coptic-app.github.io/zill-updates/staging.json',
  /* Content set baked into this APK (the floor). Shown when no bundle has been applied yet. */
  builtinSet: 354,
  builtinShell: 288,
  /* 'admin' or 'user'. Resolved once at boot from the native versionName; content cannot change it. */
  channel: 'user',
  // Public key (Ed25519, raw 32 bytes, base64). Private key stays offline with the publisher.
  publicKeyB64: 'GzXGc6gbJ/tWquohchAD8puVzW95CzgF0uuqcV/Fc1k=', // real pack-signing PUBLIC key (signing/pack-pubkey.txt); inert until an endpoint is set
  stateKey: 'zill.updater.v1',
  _verifyOverride: null,
  _shellOverride: null,
  _fsOverride: null,
  // Separate Ed25519 key for shell (web code) bundles; private seed in the vault, never in the repo.
  shellPublicKeyB64: 'zKHB1rPbVno5G3JoHuAEu7ybezGaUO1mTHQKAq19+ZI='
};

/* Which build is this? The admin build's versionName ends in "a" (0.9.41a). The value comes from the
   binary through the native ZillBars.info(), so no content set can turn a user build into an admin one. */
let _zillChannelP = null;
/* Which build is this? Two independent native answers, both read from the binary:
     - ZillBars.info()  -> { versionName, versionCode }
     - CapacitorUpdater.getBuiltinVersion() -> { version }
   The admin build carries versionCode 5501 and versionName 0.9.41a; the user build 5500 / 0.9.41.
   The bridge may not exist yet when this file loads, so we poll instead of giving up, and we never
   decide from a single early failure. */
const ZILL_ADMIN_CODE = 5503;
const ZILL_ADMIN_PACKAGE = 'com.zill.adminapp';
function zillLooksAdmin(name, code) {
  if (Number(code) === ZILL_ADMIN_CODE) return true;
  const v = String(name == null ? '' : name).trim().toLowerCase();
  /* set 514: the old "any name ending in a" rule turned a user build called 0.9.70a into the
     admin channel (it would follow staging.json and show the admin screens). The package check
     above is the authoritative one; this fallback now matches the admin build's exact name only. */
  return /(^|[^0-9])0\.9\.41a($|[^a-z0-9])/.test(v);
}
function zillChannelReady() {
  if (_zillChannelP) return _zillChannelP;
  _zillChannelP = new Promise((res) => {
    let done = false;
    const fin = (c, why) => {
      if (done) return; done = true;
      UPDATER.channel = c; UPDATER.channelWhy = why || '';
      if (c === 'admin') UPDATER.endpoint = UPDATER.stagingEndpoint;
      try { document.dispatchEvent(new CustomEvent('zillChannel', { detail: c })); } catch (e) {}
      res(c);
    };
    let tries = 0, skipBars = false;
    const ask = () => {
      tries++;
      let C0 = null; try { C0 = window.Capacitor; } catch (e) {}
      let B = null, CU = null;
      try { B = C0 && (C0.registerPlugin ? C0.registerPlugin('ZillBars') : (C0.Plugins && C0.Plugins.ZillBars)); } catch (e) {}
      try { CU = C0 && (C0.registerPlugin ? C0.registerPlugin('CapacitorUpdater') : (C0.Plugins && C0.Plugins.CapacitorUpdater)); } catch (e) {}
      /* The application id is the identity that cannot drift: the admin build is its own app.
         Asked first, and only when the native side answers; the version check below is the fallback. */
      let PK = null;
      try { PK = C0 && (C0.registerPlugin ? C0.registerPlugin('ZillPromote') : (C0.Plugins && C0.Plugins.ZillPromote)); } catch (e) {}
      if (PK && typeof PK.identity === 'function') {
        try {
          Promise.resolve(PK.identity()).then((r) => {
            if (r && r.package) return fin(String(r.package) === ZILL_ADMIN_PACKAGE ? 'admin' : 'user', 'pkg:' + r.package + '/' + (r.versionCode || ''));
            retry();
          }).catch(() => { retry(); });
          return;
        } catch (e) {}
      }
      if (!skipBars && B && typeof B.info === 'function') {
        try {
          Promise.resolve(B.info()).then((r) => {
            if (r && (r.versionName || r.versionCode)) return fin(zillLooksAdmin(r.versionName || r.version, r.versionCode) ? 'admin' : 'user', 'info:' + (r.versionName || r.version) + '/' + r.versionCode);
            retry();
          }).catch(() => { skipBars = true; retry(); });
          return;
        } catch (e) { skipBars = true; }
      }
      if (CU && typeof CU.getBuiltinVersion === 'function') {
        try {
          Promise.resolve(CU.getBuiltinVersion()).then((r) => {
            if (r && r.version) return fin(zillLooksAdmin(r.version, 0) ? 'admin' : 'user', 'builtin:' + r.version);
            retry();
          }).catch(retry);
          return;
        } catch (e) {}
      }
      retry();
    };
    const retry = () => { if (tries < 20) setTimeout(ask, 400); else fin('user', 'unresolved'); };
    ask();
  });
  return _zillChannelP;
}
/* In preview the app must look like the user's app, not the admin's: the card is called «واجهة نسخة
   المستخدم», so every admin-only piece (the panel, the badge, the shortcuts, the admin words) stays out
   while a preview marker exists. The channel itself is untouched. */
function zillIsAdmin() { try { if (previewState()) return false; } catch (e) {} return UPDATER.channel === 'admin'; }

const UPDATER_LIMITS = {
  manifestBytes: 200 * 1024,   // manifest is a small index
  packBytes: 30 * 1024 * 1024, // largest shipped pack is 7.4MB; headroom, not a target
  maxPacks: 50
};
const PACK_ID_RE = /^[A-Za-z0-9_\-./]+$/;
const MEDIA_TYPES = { '.m4a': 'audio/mp4', '.mp3': 'audio/mpeg', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg' };

/* tell the native closed-app checker which manifest/shell numbers this app has already handled (it notifies only for newer ones) */
function zUpdSeen(m) {
  try { const C = window.Capacitor, B = C && (C.registerPlugin ? C.registerPlugin('ZillBars') : C.Plugins && C.Plugins.ZillBars);
    if (B && B.updateSeen) B.updateSeen({ mv: m.manifest_version | 0, shell: (m.shell && m.shell.version) | 0 }).catch(() => {}); } catch (e) {}
}

/* ---- Preview of the staged set. The admin card switches the app onto the candidate itself, so what
   he sees IS the candidate — never what users have — and a bar at the top says which set he is in and
   offers «رجوع». Nothing here runs for a user: the marker is only ever written by the card. ---- */
const PREVIEW_KEY = 'zill.preview';
/* captured at parse time: the admin channel later points UPDATER.endpoint at staging, but the number
   the users have always comes from the live manifest */
const PREVIEW_LIVE_ENDPOINT = UPDATER.endpoint;
function previewState() { try { const v = JSON.parse(localStorage.getItem(PREVIEW_KEY) || 'null'); return (v && v.m) ? v : null; } catch (e) { return null; } }
function previewSave(o) { try { localStorage.setItem(PREVIEW_KEY, JSON.stringify(o)); } catch (e) {} }
function previewClear() { try { localStorage.removeItem(PREVIEW_KEY); } catch (e) {} }

async function previewStart(n) {
  n = n | 0; if (!n) return { error: 'preview-bad-number' };
  const CU = shellPlugin();
  if (!CU) return { error: 'preview-needs-app' };
  let m;
  try { const r = await fetch(UPDATER.stagingEndpoint, { cache: 'no-store' }); if (!r.ok) return { error: 'preview-no-staged' }; m = await r.json(); }
  catch (e) { return { error: 'preview-unreachable' }; }
  if (!m || (m.manifest_version | 0) !== n) return { error: 'preview-not-this-set' };
  const sh = m.shell; const bad = validateShell(sh); if (bad) return { error: bad };
  if (!(await verifyShellEntry(sh))) return { error: 'shell-bad-signature' };
  try { await shellHeal(CU, sh); } catch (e) {}
  const endpointUrl = new URL(PREVIEW_LIVE_ENDPOINT);
  const fl = await shellFileList(sh, endpointUrl, false); if (fl.error) return { error: fl.error };
  let prevId = '';
  try { const cur = await CU.current(); prevId = (cur && cur.bundle && cur.bundle.id) || ''; } catch (e) {}
  let info;
  try { info = await CU.download({ url: fl.url, version: 'zp-' + n, checksum: '', manifest: fl.files }); }
  catch (e) { return { error: 'preview-download' }; }
  const id = (info && info.id) || ('zp-' + n);
  previewSave({ m: n, prev: prevId, at: Date.now() });
  try { if (CU.set) await CU.set({ id: id }); else await CU.next({ id: id }); }
  catch (e) { previewClear(); return { error: 'preview-set' }; }
  setTimeout(function () { try { location.reload(); } catch (e) {} }, 80);
  return { started: id };
}
async function previewEnd() {
  const p = previewState(); previewClear();
  const CU = shellPlugin();
  if (CU && p && p.prev) { try { if (CU.set) await CU.set({ id: p.prev }); else await CU.next({ id: p.prev }); } catch (e) {} }
  try { location.replace(location.pathname + '?r=' + Date.now()); } catch (e) {}
}
function previewBanner(p) {
  function draw() {
    if (!p || document.getElementById('zillPreviewBar')) return;
    const live = (function () { try { return updaterState().manifestVersion | 0; } catch (e) { return 0; } })();
    const st = document.createElement('style'); st.id = 'zillPreviewCSS';
    st.textContent = '#zillPreviewBar{position:fixed;top:0;right:0;left:0;z-index:70;display:flex;align-items:center;justify-content:space-between;gap:10px;' +
      'padding:calc(env(safe-area-inset-top,0px) + 9px) 14px 9px;background:rgba(12,24,22,.98);border-bottom:1px solid rgba(238,116,41,.7);' +
      'font-family:inherit;font-size:.8em;line-height:1.5;color:#eef2f8}' +
      '#zillPreviewBar b{color:#EE7429}' +
      '#zillPreviewBack{flex:0 0 auto;padding:7px 14px;border-radius:12px;border:1px solid rgba(238,116,41,.75);background:transparent;color:#EE7429;font-family:inherit;font-size:1em;font-weight:700}';
    document.head.appendChild(st);
    const bar = document.createElement('div'); bar.id = 'zillPreviewBar';
    bar.innerHTML = '<span>دي النسخة المجهّزة رقم <b>' + toArabicDigits(String(p.m)) + '</b> — مش اللي عند المستخدمين (' + toArabicDigits(String(live || 0)) + ')</span>' +
      '<button id="zillPreviewBack" type="button">رجوع</button>';
    document.body.appendChild(bar);
    /* the bar reserves its own space: every full-screen layer starts below it, so nothing is covered */
    const h = bar.offsetHeight || 0;
    const st2 = document.createElement('style'); st2.id = 'zillPreviewCSS2';
    st2.textContent = '.screen{top:' + h + 'px !important}';
    document.head.appendChild(st2);
    /* the number users have: ask the live manifest, and keep the stored one as the first guess */
    try {
      fetch(PREVIEW_LIVE_ENDPOINT, { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (m) {
        if (!m || !(m.manifest_version | 0)) return;
        const sp = bar.querySelector('span');
        if (sp) sp.innerHTML = 'دي النسخة المجهّزة رقم <b>' + toArabicDigits(String(p.m)) + '</b> — مش اللي عند المستخدمين (' + toArabicDigits(String(m.manifest_version | 0)) + ')';
      }).catch(function () {});
    } catch (e) {}
    const b = document.getElementById('zillPreviewBack');
    if (b) b.onclick = function () { b.disabled = true; b.textContent = 'برجع…'; previewEnd().catch(function () {}); };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', draw); else draw();
}
(function previewBoot() {
  function go() {
    let p = null; try { p = previewState(); } catch (e) {}
    const mm = /[?&]preview=(\d{1,6})/.exec(location.search);
    if (mm && (!p || (p.m | 0) !== (mm[1] | 0))) { previewStart(mm[1]).catch(function () {}); return; }
    if (p) previewBanner(p);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();

async function updaterCheck() {
  if (previewState()) return { skipped: 'preview-mode' };
  await zillChannelReady();
  if (!UPDATER.endpoint || !UPDATER.publicKeyB64) return { skipped: 'no-endpoint' };
  let endpointUrl;
  let _ep = UPDATER.endpoint;
  if (zillIsAdmin()) { try { const _ov = localStorage.getItem('zill.upd.override'); if (_ov) _ep = _ov; } catch (e) {} }
  try { endpointUrl = new URL(_ep); } catch (e) { return { error: 'bad-endpoint' }; }
  const isLocalTest = endpointUrl.hostname === '127.0.0.1' || endpointUrl.hostname === 'localhost';
  if (endpointUrl.protocol !== 'https:' && !isLocalTest) return { error: 'endpoint-not-https' };
  /* set 356: the native verifier counts too. An old WebView cannot do Ed25519 in crypto.subtle,
     but the app ships ZillEd25519; bailing here meant such a device could never reach a set that
     carries the fix (bootstrap wedge). */
  if (!(await ed25519Supported()) && !zillNativeVerify()) return { error: 'crypto-ed25519-unsupported' };
  try {
    const res = await fetch(_ep, { cache: 'no-store' });
    if (!res.ok) return { error: 'manifest-fetch-' + res.status };
    const raw = new Uint8Array(await res.arrayBuffer());
    if (raw.length > UPDATER_LIMITS.manifestBytes) return { error: 'manifest-too-large' };
    const manifest = JSON.parse(new TextDecoder().decode(raw));
    const schemaError = validateManifest(manifest);
    if (schemaError) return { error: schemaError };
    // replay/downgrade guard: only accept a manifest newer than the last applied one
    const state = updaterState();
    /* The floor counts: the content baked into the APK is the newest set we shipped, so a published
       manifest older than it is stale, not an update. Nothing ever moves backwards. */
    const _base = state.manifestVersion || UPDATER.builtinSet || 0;
    const stale = !!(_base && manifest.manifest_version <= _base);
    // a stale manifest is skipped for packs; its signed shell entry is still checked
    // (shell steps are idempotent: they compare the installed bundle version)
    if (stale && !(manifest.shell && shellPlugin())) return { skipped: 'stale-manifest' };
    const ok = UPDATER._verifyOverride ? await UPDATER._verifyOverride(manifest, raw) : await verifyManifest(manifest, raw);
    if (!ok) return { error: 'bad-signature' };
    /* The content baked into this APK is set 281 / shell 241. If the manifest describes exactly that
       set and no bundle has been applied yet, there is nothing to download: record the floor and stop. */
    if (!state.manifestVersion && manifest.manifest_version === UPDATER.builtinSet) {
      try { localStorage.setItem(UPDATER.stateKey, JSON.stringify(Object.assign({}, state, { manifestVersion: manifest.manifest_version, appliedAt: Date.now() }))); } catch (e) {}
      zUpdSeen(manifest);
      return { skipped: 'builtin-current', manifest_version: manifest.manifest_version };
    }
    let shellResult = null;
    if (manifest.shell) shellResult = await shellApply(manifest.shell, endpointUrl, manifest.manifest_version | 0);
    try { if (manifest.shell) localStorage.setItem('zill.shell.last', JSON.stringify({ t: Date.now(), v: manifest.shell.version, r: shellResult })); } catch (e) {}
    if (stale) { zUpdSeen(manifest); return { skipped: 'stale-manifest', shell: shellResult }; }
    const r = await applyManifest(manifest, endpointUrl, state);
    if (!(r && r.error)) zUpdSeen(manifest);
    if (shellResult && r && typeof r === 'object') r.shell = shellResult;
    return r;
  } catch (e) {
    return { error: String(e && e.message || e) };
  }
}

function validateManifest(m) {
  if (!m || typeof m !== 'object') return 'manifest-not-object';
  if (m.format !== 1) return 'manifest-bad-format';
  if (!Number.isInteger(m.manifest_version) || m.manifest_version < 1) return 'manifest-bad-version';
  if (!Array.isArray(m.packs) || m.packs.length > UPDATER_LIMITS.maxPacks) return 'manifest-bad-packs';
  for (const p of m.packs) {
    if (!p || typeof p !== 'object') return 'pack-not-object';
    if (typeof p.id !== 'string' || !PACK_ID_RE.test(p.id) || p.id.indexOf('..') !== -1) return 'pack-bad-id';
    if (!Number.isInteger(p.version) || p.version < 1) return 'pack-bad-version';
    if (p.type !== 'json' && p.type !== 'media') return 'pack-bad-type';
    if (typeof p.url !== 'string' || !p.url || /^[a-z][a-z0-9+.-]*:/i.test(p.url) || p.url.indexOf('..') !== -1) return 'pack-bad-url';
    if (typeof p.sha256 !== 'string' || !/^[0-9a-f]{64}$/.test(p.sha256)) return 'pack-bad-sha256';
  }
  return null;
}

let _ed25519probe = null;
async function ed25519Supported() {
  if (_ed25519probe) return _ed25519probe;
  _ed25519probe = (async () => {
    try {
      if (!crypto || !crypto.subtle) return false;
      await crypto.subtle.importKey('raw', new Uint8Array(32), { name: 'Ed25519' }, false, ['verify']);
      return true;
    } catch (e) { return false; }
  })();
  return _ed25519probe;
}

/* Records why a signature check failed, so the app can say it in its own
   diagnostics instead of silently serving old content forever. */
function zSigNote(where, e) {
  try { localStorage.setItem('zill.sig.err', JSON.stringify({ t: Date.now(), w: where, m: String((e && (e.name + ': ' + e.message)) || e).slice(0, 120) })); } catch (e2) {}
}

/* Ed25519 verification that does not depend on the WebView: crypto.subtle when it can do
   Ed25519 (Chrome 137+), otherwise the app's own native verifier (ZillVerify -> ZillEd25519).
   Same key, same message, same signature on both paths. If neither can answer this throws, so
   the failure is loud instead of a silent "not verified". */
function zillNativeVerify() {
  try { const C = window.Capacitor; return C && (C.registerPlugin ? C.registerPlugin('ZillVerify') : (C.Plugins && C.Plugins.ZillVerify)); } catch (e) { return null; }
}
function bytesToB64(bytes) {
  const b = new Uint8Array(bytes); let s = '';
  for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
  return btoa(s);
}
async function edVerify(pubB64, sigB64, canonical) {
  let subtleErr = null;
  if (await ed25519Supported()) {
    try {
      const key = await crypto.subtle.importKey('raw', b64ToBytes(pubB64), { name: 'Ed25519' }, false, ['verify']);
      return await crypto.subtle.verify('Ed25519', key, b64ToBytes(sigB64), canonical);
    } catch (e) { subtleErr = e; }
  }
  const V = zillNativeVerify();
  if (V && typeof V.verify === 'function') {
    const r = await V.verify({ pub: pubB64, sig: sigB64, msg: bytesToB64(canonical) });
    if (r && typeof r.ok === 'boolean') return r.ok;
    throw new Error((r && r.error) || 'native-verify-no-answer');
  }
  throw new Error(subtleErr ? (subtleErr.name + ': ' + subtleErr.message) : 'no-ed25519-in-this-webview');
}

async function verifyManifest(manifest, rawBytes) {
  // Manifest carries {..., signed_bytes_sha256, signature_b64}; signature covers
  // the manifest body with the signature fields removed (canonical re-encode).
  try {
    const body = Object.assign({}, manifest);
    const sig = body.signature_b64; delete body.signature_b64; delete body.signed_bytes_sha256;
    const canonical = new TextEncoder().encode(JSON.stringify(body));
    return await edVerify(UPDATER.publicKeyB64, sig, canonical);
  } catch (e) { zSigNote('manifest', e); return false; }
}

/* set 518: normalise the stored state on every read. A device whose saved state is
   missing a field (an older set wrote a different shape, storage edited by hand, a partial
   write) used to make applyManifest throw and the update stop for good. Every field now
   falls back to a safe default instead of the whole update failing. */
const UPDATER_STATE_DEFAULTS = { applied: {}, rollback: {}, manifestVersion: 0, currentGen: 0, appliedGen: {} };
function updaterState() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(UPDATER.stateKey) || 'null'); } catch (e) { s = null; }
  if (!s || typeof s !== 'object' || Array.isArray(s)) s = {};
  for (const k in UPDATER_STATE_DEFAULTS) {
    const def = UPDATER_STATE_DEFAULTS[k];
    const cur = s[k];
    if (typeof def === 'object') {
      if (!cur || typeof cur !== 'object' || Array.isArray(cur)) s[k] = {};
    } else if (typeof cur !== typeof def || cur === null || cur === undefined) {
      s[k] = def;
    }
  }
  return s;
}

/* ---- Signed web-shell updates (whole web folder, not only data packs) ----
   The signed manifest may carry a "shell" entry. The installed APK's native
   updater plugin downloads the zip, checks its SHA-256, extracts it with entry
   and byte caps, and switches to it on the next return from background. If the
   new bundle does not call shellBootConfirm() within seconds of starting, the
   plugin returns to the last good bundle (or the one built into the APK).
   Native code, icon, name and permissions never change this way (needs an APK).
   Gates here, all before any download: manifest signature (done by caller),
   plugin present, entry well-formed, same origin as the manifest over https,
   minimum installed app version, strictly newer than the running bundle, not a
   bundle the plugin already marked as failed. */
const SHELL_ZIP_MAX = 120 * 1024 * 1024;
const SHELL_ID_RE = /^zs-(\d{1,6})$/;
function shellPlugin() {
  try {
    if (UPDATER._shellOverride) return UPDATER._shellOverride;
    const C = window.Capacitor; if (!C) return null;
    return (C.registerPlugin ? C.registerPlugin('CapacitorUpdater') : (C.Plugins && C.Plugins.CapacitorUpdater)) || null;
  } catch (e) { return null; }
}
function shellSemverCmp(a, b) {
  /* a version part that is not a plain number (0.9.43a) must not become zero: that
     read the admin build as 0.9.0 and made it refuse every content set. */
  const num = (v) => { const n = parseInt(String(v), 10); return isFinite(n) ? n : 0; };
  const x = String(a).split('.').map(num), y = String(b).split('.').map(num);
  for (let i = 0; i < 3; i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d < 0 ? -1 : 1; }
  return 0;
}
const SHELL_FILES_MAX = 5000;
const SHELL_FILES_LIST_MAX = 262144;
const SHELL_KEYS = ['version', 'url', 'sha256', 'size', 'min_shell', 'files_url', 'files_sha256', 'files_count', 'signature_b64'];
function shellBadRel(u) {
  return typeof u !== 'string' || !u || /^[a-z][a-z0-9+.-]*:/i.test(u) || u.indexOf('..') !== -1 || u.indexOf('\\') !== -1 || u[0] === '/' || u.indexOf('?') !== -1 || u.indexOf('#') !== -1;
}
/* A shell entry is either a whole zip (url, sha256, size) or a changed-files-only entry (files_url, files_sha256, files_count), never both. */
function validateShell(sh) {
  if (!sh || typeof sh !== 'object') return 'shell-not-object';
  if (Object.keys(sh).some((k) => SHELL_KEYS.indexOf(k) === -1)) return 'shell-unknown-field';
  if (!Number.isInteger(sh.version) || sh.version < 1 || sh.version > 999999) return 'shell-bad-version';
  if (sh.files_url !== undefined) {
    if (sh.url !== undefined || sh.sha256 !== undefined || sh.size !== undefined) return 'shell-mixed';
    if (shellBadRel(sh.files_url)) return 'shell-bad-files-url';
    if (typeof sh.files_sha256 !== 'string' || !/^[0-9a-f]{64}$/.test(sh.files_sha256)) return 'shell-bad-files-sha';
    if (!Number.isInteger(sh.files_count) || sh.files_count < 1 || sh.files_count > SHELL_FILES_MAX) return 'shell-bad-files-count';
  } else {
    if (sh.files_sha256 !== undefined || sh.files_count !== undefined) return 'shell-bad-files-fields';
    if (typeof sh.url !== 'string' || !sh.url || /^[a-z][a-z0-9+.-]*:/i.test(sh.url) || sh.url.indexOf('..') !== -1 || sh.url.indexOf('\\') !== -1) return 'shell-bad-url';
    if (typeof sh.sha256 !== 'string' || !/^[0-9a-f]{64}$/.test(sh.sha256)) return 'shell-bad-sha256';
    if (!Number.isInteger(sh.size) || sh.size < 1 || sh.size > SHELL_ZIP_MAX) return 'shell-bad-size';
  }
  if (sh.min_shell !== undefined && !(typeof sh.min_shell === 'string' && /^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(sh.min_shell))) return 'shell-bad-min';
  return null;
}
/* The file list of a changed-files-only entry. Its SHA-256 must equal the hash inside the signed shell entry (so the list needs no signature of
   its own). Strict shape; plain relative unique paths; every url https on the manifest's own origin. Returns {files:[{file_name,file_hash,download_url}]} or {error}. */
async function shellFileList(sh, endpointUrl, isLocalTest) {
  const lu = new URL(sh.files_url, endpointUrl);
  if (lu.origin !== endpointUrl.origin) return { error: 'files-cross-origin' };
  if (lu.protocol !== 'https:' && !isLocalTest) return { error: 'files-not-https' };
  let buf;
  try {
    const resp = await fetch(lu.href, { cache: 'no-store' });
    if (!resp.ok) return { error: 'files-unreachable' };
    buf = new Uint8Array(await resp.arrayBuffer());
  } catch (e) { return { error: 'files-unreachable' }; }
  if (buf.length > SHELL_FILES_LIST_MAX) return { error: 'files-too-large' };
  if ((await sha256hex(buf)) !== sh.files_sha256) return { error: 'files-bad-hash' };
  let j;
  try { j = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(buf)); } catch (e) { return { error: 'files-bad' }; }
  if (!j || typeof j !== 'object' || Array.isArray(j) || Object.keys(j).some((k) => k !== 'files') || !Array.isArray(j.files)) return { error: 'files-bad' };
  if (j.files.length !== sh.files_count || j.files.length < 1 || j.files.length > SHELL_FILES_MAX) return { error: 'files-bad-count' };
  const seen = new Set(), out = []; let total = 0, hasIndex = false;
  for (const e of j.files) {
    if (!e || typeof e !== 'object' || Array.isArray(e) || Object.keys(e).some((k) => ['file_name', 'file_hash', 'size', 'url'].indexOf(k) === -1)) return { error: 'files-bad-entry' };
    const n = e.file_name;
    if (typeof n !== 'string' || !/^[A-Za-z0-9._\/-]{1,200}$/.test(n) || n[0] === '/' || n[0] === '.' || n.slice(-1) === '/' || n.indexOf('//') !== -1 || n.indexOf('..') !== -1 || /\.br$/.test(n)) return { error: 'files-bad-name' };
    if (typeof e.file_hash !== 'string' || !/^[0-9a-f]{64}$/.test(e.file_hash)) return { error: 'files-bad-hash-entry' };
    if (!Number.isInteger(e.size) || e.size < 0 || e.size > SHELL_ZIP_MAX) return { error: 'files-bad-size' };
    if (shellBadRel(e.url)) return { error: 'files-bad-url' };
    const fu = new URL(e.url, endpointUrl);
    if (fu.origin !== endpointUrl.origin || (fu.protocol !== 'https:' && !isLocalTest)) return { error: 'files-cross-origin' };
    const low = n.toLowerCase(); if (seen.has(low)) return { error: 'files-duplicate' }; seen.add(low);
    total += e.size; if (n === 'index.html') hasIndex = true;
    out.push({ file_name: n, file_hash: e.file_hash, size: e.size, download_url: fu.href });
  }
  if (!hasIndex) return { error: 'files-no-index' };
  if (total > 400 * 1024 * 1024) return { error: 'files-too-big' };
  return { files: out, url: lu.href };
}
const SHELL_HIGHEST_KEY = 'zill.shell.highest';
const SHELL_HIGHEST_FILE = 'zill-shell-highest.txt';
/* This APK already contains the shell-12 files plus later changes, so shell 12 must never replace it. A newer published shell still applies. */
const SHELL_BUILTIN_FLOOR = 12;
/* The highest accepted shell number is kept in TWO places outside any web bundle's
   code: localStorage (same origin) and a small file in the app's native data
   directory (Capacitor Filesystem plugin, already in the app). The larger value
   wins, so losing one (origin change, storage clear) does not reopen a downgrade. */
function shellFs() {
  try { if (UPDATER._fsOverride) return UPDATER._fsOverride; const C = window.Capacitor; return (C && C.Plugins && C.Plugins.Filesystem) || null; } catch (e) { return null; }
}
async function shellHighest() {
  let a = 0, b = 0;
  try { a = parseInt(localStorage.getItem(SHELL_HIGHEST_KEY) || '0', 10) || 0; } catch (e) {}
  const fs = shellFs();
  if (fs) { try { const r = await fs.readFile({ path: SHELL_HIGHEST_FILE, directory: 'DATA', encoding: 'utf8' }); b = parseInt(String(r && r.data || '0'), 10) || 0; } catch (e) {} }
  return Math.max(a, b, SHELL_BUILTIN_FLOOR, 0);
}
async function shellSetHighest(n) {
  if (n <= await shellHighest()) return;
  try { localStorage.setItem(SHELL_HIGHEST_KEY, String(n)); } catch (e) {}
  const fs = shellFs();
  if (fs) { try { await fs.writeFile({ path: SHELL_HIGHEST_FILE, directory: 'DATA', data: String(n), encoding: 'utf8' }); } catch (e) {} }
}
async function shellCurrentNumber(CU) {
  try {
    const cur = await CU.current();
    const m = SHELL_ID_RE.exec(cur && cur.bundle && cur.bundle.version || '');
    return m ? +m[1] : 0;
  } catch (e) { return 0; }
}
/* The shell entry carries its own signature (shell.signature_b64) over the entry
   without that field, made with the separate shell key pinned above. Required in
   addition to the manifest signature: a leaked data-pack key cannot ship code. */
async function verifyShellEntry(sh) {
  try {
    if (typeof sh.signature_b64 !== 'string' || !sh.signature_b64) return false;
    const body = Object.assign({}, sh); delete body.signature_b64;
    return await edVerify(UPDATER.shellPublicKeyB64, sh.signature_b64, new TextEncoder().encode(JSON.stringify(body)));
  } catch (e) { zSigNote('shell', e); return false; }
}

/* 0.9.45 / set 327: self-heal for an app that got stuck and quietly stopped trying.
   A remembered failure, a stuck download, or a "highest" number left behind by a set
   that never actually ran can each make every later check skip, silently, forever.
   None of those is the set the app is serving, so clearing them changes nothing he
   sees. Runs only after the manifest's own signature has been checked. */
async function shellHeal(CU, sh) {
  const acts = [];
  let known = [];
  try { const l = await CU.list(); known = (l && l.bundles) || []; } catch (e) { return acts; }
  for (const b of known) {
    if (!b || !b.id) continue;
    const failed = b.status === 'error';
    const stuck = b.status === 'pending' && b.version !== 'zs-' + sh.version;
    if (!failed && !stuck) continue;
    try { await CU.delete({ id: b.id }); acts.push((failed ? 'del-failed:' : 'del-stuck:') + (b.version || b.id)); } catch (e) {}
  }
  try {
    const curN = await shellCurrentNumber(CU);
    const hi = await shellHighest();
    if (hi > curN && sh.version > curN) {
      const l2 = await CU.list(); const bs = (l2 && l2.bundles) || [];
      const backed = bs.some(function (b) { return b && b.version === 'zs-' + hi; });
      if (!backed) { await shellSetHighest(curN); acts.push('highest ' + hi + '->' + curN); }
    }
  } catch (e) {}
  if (acts.length) { try { localStorage.setItem('zill.shell.healed', JSON.stringify({ t: Date.now(), v: sh.version, a: acts })); } catch (e) {} }
  return acts;
}
/* A big set on the phone's own data is the owner's money. The check keeps running, but a changed-files
   download of 20 MB or more waits for Wi-Fi and says so once, on the settings screen, as one small line.
   An unknown connection type never blocks: an older WebView must keep updating. */
const ZILL_WIFI_MIN_MB = 20;
async function zillOnMobileData() {
  try {
    const C = window.Capacitor;
    const N = C && (C.registerPlugin ? C.registerPlugin('Network') : (C.Plugins && C.Plugins.Network));
    if (N && N.getStatus) { const s = await N.getStatus(); const t = s && s.connectionType; if (t) return t === 'cellular'; }
  } catch (e) {}
  try {
    const c = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if (c && c.type) return c.type === 'cellular';
  } catch (e) {}
  return false;
}
function zillWaitWifi(o) { try { localStorage.setItem('zill.shell.waitwifi', JSON.stringify(o)); } catch (e) {} }
function zillWaitWifiClear() { try { localStorage.removeItem('zill.shell.waitwifi'); } catch (e) {} }
/* '' when nothing is waiting — so the settings screen carries no extra line at all in the normal case. */
function zillWifiWaitLine() {
  try {
    const w = JSON.parse(localStorage.getItem('zill.shell.waitwifi') || 'null');
    if (!w || !w.mb) return '';
    const m = (typeof toArabicDigits === 'function') ? toArabicDigits(String(w.mb)) : String(w.mb);
    return '<p class="rd-concl" id="zWifiWait" style="margin:2px 20px 10px;font-size:13px;line-height:1.6;text-align:right">فيه تحديث (' + m + ' ميجا) مستني واي فاي</p>';
  } catch (e) { return ''; }
}
async function shellApply(sh, endpointUrl, mv) {
  const CU = shellPlugin();
  if (!CU) return { skipped: 'no-shell-plugin' };
  const bad = validateShell(sh);
  if (bad) return { error: bad };
  if (!(await verifyShellEntry(sh))) return { error: 'shell-bad-signature' };
  /* This APK's built-in content IS shell <builtinShell>. On a fresh install nothing has been applied
     yet, so the number would look "newer" and the whole set would download for nothing. Skip it. */
  if (sh.version === (UPDATER.builtinShell || 0) && !(await shellHighest())) return { skipped: 'builtin-shell' };
  try {
    const url = new URL(sh.files_url !== undefined ? sh.files_url : sh.url, endpointUrl);
    if (url.origin !== endpointUrl.origin) return { error: 'shell-cross-origin' };
    const isLocalTest = url.hostname === '127.0.0.1' || url.hostname === 'localhost';
    if (url.protocol !== 'https:' && !isLocalTest) return { error: 'shell-not-https' };
    if (sh.min_shell) {
      const bv = await CU.getBuiltinVersion();
      if (!bv || shellSemverCmp(bv.version, sh.min_shell) < 0) return { skipped: 'shell-needs-newer-app' };
    }
    const curN = Math.max(await shellCurrentNumber(CU), await shellHighest());
    if (sh.version <= curN) return { skipped: 'shell-not-newer' };
    const id = 'zs-' + sh.version;
    let known = [];
    try { const l = await CU.list(); known = (l && l.bundles) || []; } catch (e) {}
    const same = known.filter((b) => b && b.version === id);
    if (same.some((b) => b.status === 'error')) return { skipped: 'shell-failed-before' };
    if (same.length) {
      /* downloaded, hash-checked, but the switch never happened (the app was closed at
         the wrong moment). Making it current is the same operation as a fresh install. */
      const b0 = same.find(function (b) { return b && b.id; });
      if (b0) {
        try {
          if (CU.set) await CU.set({ id: b0.id }); else await CU.next({ id: b0.id });
          try { await shellSetHighest(sh.version); } catch (e) {}
          setTimeout(function () { try { location.reload(); } catch (e) {} }, 60);
          return { switched: b0.version };
        } catch (e) {}
      }
      return { skipped: 'shell-already-downloaded' };
    }
    // a newer-or-equal pending bundle from an earlier check also blocks a re-download
    const pendingNewer = known.some((b) => b && b.status === 'pending' && SHELL_ID_RE.test(b.version) && +SHELL_ID_RE.exec(b.version)[1] >= sh.version);
    if (pendingNewer) return { skipped: 'shell-newer-pending' };
    let info;
    if (sh.files_url !== undefined) {
      // changed files only: the plugin copies unchanged files from the app/cache and downloads just the rest, each checked by SHA-256
      const fl = await shellFileList(sh, endpointUrl, isLocalTest);
      if (fl.error) return { error: fl.error };
      const _bytes = fl.files.reduce(function (a, f) { return a + (f.size || 0); }, 0);
      const _mb = Math.round(_bytes / 1048576);
      if (_mb >= ZILL_WIFI_MIN_MB && (await zillOnMobileData())) {
        zillWaitWifi({ v: sh.version, mb: _mb, at: Date.now() });
        return { skipped: 'wait-wifi', mb: _mb };
      }
      info = await CU.download({ url: fl.url, version: id, checksum: '', manifest: fl.files });
    } else {
      info = await CU.download({ url: url.href, version: id, checksum: sh.sha256 });
    }
    /* 0.9.41: the switch. The plugin has downloaded every changed file into a NEW directory and
       verified each hash; nothing has been touched in the running set. We make the new bundle
       current and reload once. If anything below throws, the running set stays exactly as it is. */
    try {
      if (CU.set) await CU.set({ id: info.id });
      else await CU.next({ id: info.id });
    } catch (e) { return { error: 'set-failed' }; }
    try { await shellSetHighest(sh.version); } catch (e) {}
    try { zillWaitWifiClear(); } catch (e) {}
    /* record the manifest number of the set that actually became current, so the admin
       panel's «آخر تحديث اتطبق» shows it even when the set carried no content pack. */
    try {
      if (mv) { const st = updaterState(); st.manifestVersion = mv; st.appliedAt = Date.now(); localStorage.setItem(UPDATER.stateKey, JSON.stringify(st)); }
    } catch (e) {}
    /* keep the last two good bundles; anything older is deleted after a successful switch */
    try {
      const l = await CU.list(); const bs = (l && l.bundles) || [];
      const keep = bs.filter(function (b) { return b && b.id !== info.id && b.status !== 'pending'; })
                   .sort(function (a, b) { return (b.downloaded_at || 0) - (a.downloaded_at || 0); }).slice(0, 1);
      for (const b of bs) {
        if (b && b.id !== info.id && !keep.some(function (k) { return k.id === b.id; })) {
          try { await CU.delete({ id: b.id }); } catch (e) {}
        }
      }
    } catch (e) {}
    setTimeout(function () { try { location.reload(); } catch (e) {} }, 60);
    return { switched: id };
  } catch (e) {
    return { error: 'shell-' + String(e && e.message || e).slice(0, 80) };
  }
}
/* Boot confirmation. Called late in startup. The new bundle is confirmed only if
   it survives a short window with: no uncaught script error,
   the nav drawn, localStorage working, the core content pack readable, and the
   updater functions present (so a later fix can still arrive). Any failure
   means notifyAppReady is NOT called and the plugin rolls back. */
const _bootErrors = [];
try {
  window.addEventListener('error', (e) => { _bootErrors.push(String(e && e.message || 'error')); });
} catch (e) {}
async function shellBootCheck() {
  const fails = [];
  try { localStorage.setItem('zill.boot.t', '1'); if (localStorage.getItem('zill.boot.t') !== '1') fails.push('storage'); localStorage.removeItem('zill.boot.t'); } catch (e) { fails.push('storage'); }
  if (typeof updaterCheck !== 'function' || typeof shellApply !== 'function' || typeof shellBootConfirm !== 'function') fails.push('updater-missing');
  if (!document.querySelectorAll('#bottomNav .nav-item').length) fails.push('nav');
  try { const j = await packLoadJson('core-ar', 'content/packs/core-ar.json'); if (!j || !j.advice) fails.push('core-pack'); } catch (e) { fails.push('core-pack'); }
  await new Promise((r) => setTimeout(r, 1500));
  if (_bootErrors.length) fails.push('errors:' + _bootErrors.length);
  return fails;
}
async function shellBootConfirm() {
  const CU = shellPlugin(); if (!CU) return false;
  try {
    const fails = await shellBootCheck();
    if (fails.length) return false;
    await CU.notifyAppReady();
    return true;
  } catch (e) { return false; }
}


/* One plain Arabic line when a content update cannot be applied. Never silent. */
function zUpdNotice(msg) {
  try {
    var el = document.getElementById('zUpdNotice');
    if (!el) {
      el = document.createElement('div');
      el.id = 'zUpdNotice';
      el.setAttribute('role', 'status');
      el.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:2147483647;background:#7a1f1f;color:#fff;' +
        'font:14px/1.7 system-ui,-apple-system,"Segoe UI",sans-serif;padding:10px 14px;text-align:center;direction:rtl';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    setTimeout(function () { try { el.remove(); } catch (e) {} }, 9000);
  } catch (e) {}
}

async function applyManifest(manifest, endpointUrl, state) {
  // Phase 1: download and verify EVERY changed pack before writing anything.
  // A network, size or hash failure anywhere leaves the previous working
  // content fully intact (all-or-nothing across the manifest).
  const staged = [];
  for (const pack of manifest.packs) {
    const appliedVer = state.applied[pack.id] || 0;
    if (appliedVer >= pack.version) continue; // replay/downgrade guard
    const packUrl = new URL(pack.url, endpointUrl);
    if (packUrl.origin !== endpointUrl.origin) return { error: 'pack-origin-' + pack.id };
    const res = await fetch(packUrl.href);
    if (!res.ok) return { error: 'pack-fetch-' + pack.id };
    const bytes = new Uint8Array(await res.arrayBuffer());
    if (bytes.length > UPDATER_LIMITS.packBytes) return { error: 'pack-too-large-' + pack.id };
    const hash = await sha256hex(bytes);
    if (hash !== pack.sha256) return { error: 'pack-hash-mismatch-' + pack.id };
    staged.push({ pack, bytes, appliedVer });
  }
  // Phase 2: write all verified packs under the NEXT generation key.
  // Nothing is visible to readers yet: activation is the single pointer
  // write below. A crash or write failure here leaves the previous
  // generation fully intact and consistent.
  const gen = (state.currentGen || 0) + 1;
  for (const { pack, bytes } of staged) {
    if (pack.type === 'media') {
      const prev = await PACK_STORE.getBlob('media/' + packKeyFor(pack.id));
      if (prev) await PACK_STORE.setBlob('prev/media/' + pack.id, prev);
      else await PACK_STORE.del('prev/media/' + pack.id);
      const ext = pack.id.slice(pack.id.lastIndexOf('.')).toLowerCase();
      const blob = new Blob([bytes], { type: MEDIA_TYPES[ext] || 'application/octet-stream' });
      if (!(await PACK_STORE.setBlob('media/g' + gen + '/' + pack.id, blob))) return { error: 'store-unavailable' };
    } else {
      const prev = await PACK_STORE.get(packKeyFor(pack.id));
      if (prev != null) await PACK_STORE.set('prev/' + pack.id, prev);
      else await PACK_STORE.del('prev/' + pack.id);
      const text = new TextDecoder().decode(bytes);
      if (!(await PACK_STORE.set('g' + gen + '/' + pack.id, text))) return { error: 'store-unavailable' };
    }
  }
  // Phase 3: atomic activation — ONE write flips every pack at once.
  const changed = [];
  for (const { pack, appliedVer } of staged) {
    state.rollback[pack.id] = appliedVer;
    state.applied[pack.id] = pack.version;
    state.appliedGen[pack.id] = gen;
    changed.push(pack.id + '@' + pack.version);
    packMediaDropCache(pack.id);
  }
  state.currentGen = gen;
  state.manifestVersion = manifest.manifest_version;
  localStorage.setItem(UPDATER.stateKey, JSON.stringify(state));
  /* Phase 4: prove the new set reads back before we keep it. Any pack that will not
     load restores the previous generation, so a bad set never survives a launch. */
  try {
    var bad = [];
    for (var i = 0; i < staged.length; i++) {
      var st = staged[i];
      if (st.pack.type === 'media') continue;
      try {
        var got = await packLoadJson(st.pack.id, 'content/packs/' + st.pack.id + '.json');
        if (!got || typeof got !== 'object') bad.push(st.pack.id);
      } catch (e) { bad.push(st.pack.id); }
    }
    if (bad.length) {
      var prevGen = (state.currentGen || 1) - 1;
      for (var j = 0; j < staged.length; j++) {
        var s2 = staged[j];
        if (s2.appliedVer) { state.applied[s2.pack.id] = s2.appliedVer; if (prevGen > 0) state.appliedGen[s2.pack.id] = prevGen; }
        else { delete state.applied[s2.pack.id]; delete state.appliedGen[s2.pack.id]; }
        delete state.rollback[s2.pack.id];
      }
      state.currentGen = prevGen;
      localStorage.setItem(UPDATER.stateKey, JSON.stringify(state));
      zUpdNotice('تعذر تطبيق تحديث المحتوى. النسخة السابقة زي ما هي.');
      return { error: 'content-verify', reverted: bad };
    }
  } catch (e) {}
  return { applied: changed };
}

/* Roll back one pack to the pre-update state (one step). Restores the kept
   previous content when there was an earlier applied version, or removes the
   override entirely (bundled file serves again) when the update was the
   first. Works offline. A second consecutive rollback is refused: only one
   step of history is kept. */
async function updaterRollback(packId) {
  const state = updaterState();
  if (!(packId in state.rollback)) return false;
  const prev = state.rollback[packId];
  if (prev === 0) {
    // first applied version: point the pack back at the bundled file
    delete state.applied[packId];
    delete state.appliedGen[packId];
  } else {
    const gen = (state.currentGen || 0) + 1;
    const keptJson = await PACK_STORE.get('prev/' + packId);
    const keptBlob = await PACK_STORE.getBlob('prev/media/' + packId);
    if (keptJson != null) { if (!(await PACK_STORE.set('g' + gen + '/' + packId, keptJson))) return false; }
    if (keptBlob) { if (!(await PACK_STORE.setBlob('media/g' + gen + '/' + packId, keptBlob))) return false; }
    state.applied[packId] = prev;
    state.appliedGen[packId] = gen;
    state.currentGen = gen;
  }
  delete state.rollback[packId];
  await PACK_STORE.del('prev/' + packId);
  await PACK_STORE.del('prev/media/' + packId);
  packMediaDropCache(packId);
  localStorage.setItem(UPDATER.stateKey, JSON.stringify(state));
  return true;
}

/* "What's new" card: shown only when a signed 'whats-new' pack has been applied
   (no bundled copy exists, so nothing shows until an update delivers it).
   Plain text only: rendered with textContent, never as HTML. */
async function updaterShowNews() {
  const box = document.getElementById('zUpdNews'); if (!box) return;
  let j = null;
  try { j = await packLoadJson('whats-new', 'content/packs/whats-new.json'); } catch (e) { j = null; }
  box.textContent = '';
  if (!j || !Array.isArray(j.items) || !j.items.length) return;
  const h = document.createElement('h3'); h.className = 'rd-sec-title'; h.textContent = String(j.title || 'جديد من التحديث').slice(0, 80); box.appendChild(h);
  j.items.slice(0, 5).forEach(it => { const p = document.createElement('p'); p.className = 'rd-concl'; p.textContent = String(it && it.text || '').slice(0, 400); box.appendChild(p); });
}

/* Manual check from the settings row + throttled auto-check on launch.
   Auto-check stays silent: applied packs take effect on next screen load,
   failures stay invisible (bundled content keeps serving). */
async function updaterManualCheck() {
  const st = document.getElementById('zUpdSt');
  const ver = () => { try { return ' (رقم تحديث المحتوى عندك: ' + (updaterState().manifestVersion || 0) + ')'; } catch (e) { return ''; } };
  const say = (t) => { if (st) st.textContent = t + ver(); };
  if (!UPDATER.endpoint) { say('التحديثات مش متفعّلة في النسخة دي.'); return; }
  say('بندوّر على تحديث...');
  const r = await updaterCheck();
  if (r && r.applied && r.applied.length) say('نزل تحديث جديد. هيظهر مع أول شاشة تفتحها.');
  else if (r && Array.isArray(r.applied)) say('مفيش محتوى جديد، التطبيق متصل بالتحديثات.');
  else if (r && (r.skipped === 'stale-manifest' || r.skipped === 'no-endpoint')) say('مفيش تحديث جديد.');
  else say('التحديث مش متاح دلوقتي. المحتوى الموجود شغال زي ما هو.');
  updaterShowNews();
}

/* Automatic checks, no button. Runs when the app opens, when it comes back to
   the foreground, every 10 minutes while it stays open, and again as soon as
   the phone has a network again. Nothing here looks at the connection type:
   mobile data works exactly like Wi-Fi, because a phone with no Wi-Fi is a
   normal phone here. Throttle 10 minutes: matches the host's 10-minute edge
   cache, so asking more often would only re-read the same file. A check that
   failed (no network, no answer) is retried after one minute instead of ten,
   so a phone that opened offline catches up as soon as it is back online.
   The WebView still does nothing while the app is closed; that part is native
   work and ships with the next APK. */
const UPDATER_AUTO_MS = 10 * 60 * 1000;
const UPDATER_RETRY_MS = 60 * 1000;
let _autoCheckInFlight = false;
let _autoCheckFailed = false;
function updaterAutoCheck() {
  if (!UPDATER.endpoint) return;
  try {
    const last = +(localStorage.getItem('zill.updater.lastCheck') || 0);
    if (Date.now() - last < (_autoCheckFailed ? UPDATER_RETRY_MS : UPDATER_AUTO_MS)) return;
    localStorage.setItem('zill.updater.lastCheck', String(Date.now()));
  } catch (e) {}
  if (_autoCheckInFlight) return;
  _autoCheckInFlight = true;
  updaterCheck().then((r) => {
    _autoCheckFailed = !!(r && r.error);
    if (r && r.applied && r.applied.length) {
      try { if (typeof uiLabelsApply === 'function') uiLabelsApply(); } catch (e) {}
      try { updaterShowNews(); updaterShowStatus(); } catch (e) {}
    }
  }).catch(() => { _autoCheckFailed = true; }).finally(() => { _autoCheckInFlight = false; });
}
function updaterAutoTick() { try { if (!document.hidden) updaterAutoCheck(); } catch (e) {} }
document.addEventListener('visibilitychange', () => { if (!document.hidden) updaterAutoCheck(); });
setInterval(updaterAutoTick, UPDATER_AUTO_MS);
window.addEventListener('online', updaterAutoTick);
/* the cleanup runs once the app has settled, never before the first screen is up */
setTimeout(function () { try { zillCleanup().catch(function () {}); } catch (e) {} }, 25000);
/* 0.9.69 / set 356: automatic cleanup of the app's own temporary data.
   Runs at most once a day, says nothing to the user, and never
   runs while the app is busy (a dialog open, an update or publish in flight).
   It only ever touches things the app itself produced and no longer needs:
     - downloaded bundles other than the running one and the newest spare;
     - obsolete diagnostic keys left by older sets;
     - its own admin log beyond the newest CLEAN_LOG_KEEP entries.
   It runs on the user build only; the admin build is left alone.
   It never touches user data: levels, progress, settings, saved suggestions,
   the notification subscription, or the publish approval. */
const CLEAN_DAYS = 1;   /* he asked for once a day */
const CLEAN_LOG_KEEP = 20;
const CLEAN_KEYS_OBSOLETE = ['zill.set.retired'];
const CLEAN_KEYS_DATED = ['zill.sig.err', 'zill.shell.healed'];
const CLEAN_NEVER = ['zill.suggest', 'zill.test.token', 'zill.theme', 'zill.hqh', 'zill.resume',
  'zill.xp.growth', 'zill.xp.game', 'zill.snake.best', 'zill.maze.best', 'zill.maze.cur',
  'zill.ui.labels', 'zill.apk.vc', 'zill.apk.vc.seen', 'zill.updater.v1', 'zill.updater.lastCheck'];

function zillCleanBusy() {
  try {
    if (document.visibilityState !== 'visible') return true;
    if (document.querySelector('dialog[open], .modal.show, [data-busy="1"]')) return true;
    if (window.__zillPublishing) return true;
  } catch (e) {}
  return false;
}

async function zillCleanup(force) {
  try {
    /* the user build only: the admin build keeps its bundles and caches as they are */
    try { if (typeof zillIsAdmin === 'function' && zillIsAdmin()) return { skipped: 'admin' }; } catch (e) { return { skipped: 'admin' }; }
    const last = +(localStorage.getItem('zill.clean.t') || 0);
    if (!force && last && Date.now() - last < CLEAN_DAYS * 864e5) return { skipped: 'fresh' };
    if (zillCleanBusy()) return { skipped: 'busy' };
    const acts = [];
    /* Bundles: keep the running one only. A bundle that is still downloading, or one that has
       downloaded and is waiting to switch, is kept for today and goes on the next day's pass.
       Safety by construction: the running id is read fresh right before each delete, excluded
       explicitly, and re-read after it; if anything does not line up, nothing more is deleted. */
    try {
      const C = window.Capacitor;
      const CU = C && (C.registerPlugin ? C.registerPlugin('CapacitorUpdater') : (C.Plugins && C.Plugins.CapacitorUpdater));
      if (CU && CU.list && CU.current && CU.delete) {
        const cur0 = await CU.current();
        const curId = cur0 && cur0.bundle && cur0.bundle.id;
        if (curId) {
          const all = ((await CU.list()).bundles || []).filter(function (b) { return b && b.id; });
          const keep = {};
          keep[curId] = 1;
          for (let i = 0; i < all.length; i++) {
            const st = String(all[i].status || '');
            if (st === 'pending' || st === 'downloading') keep[all[i].id] = 1;
          }
          for (let i = 0; i < all.length; i++) {
            const b = all[i];
            if (keep[b.id]) continue;
            let nowId = null;
            try { const now = await CU.current(); nowId = now && now.bundle && now.bundle.id; } catch (e) { nowId = null; }
            if (!nowId || nowId !== curId) { acts.push('abort:current-unclear'); break; }
            if (b.id === nowId) continue;
            try { await CU.delete({ id: b.id }); acts.push('bundle:' + (b.version || b.id)); } catch (e) { continue; }
            let afterId = null;
            try { const after = await CU.current(); afterId = after && after.bundle && after.bundle.id; } catch (e) { afterId = null; }
            if (!afterId || afterId !== curId) { acts.push('abort:current-changed'); break; }
          }
        }
      }
    } catch (e) {}
    for (let i = 0; i < CLEAN_KEYS_OBSOLETE.length; i++) {
      const k = CLEAN_KEYS_OBSOLETE[i];
      if (CLEAN_NEVER.indexOf(k) >= 0) continue;
      try { if (localStorage.getItem(k) !== null) { localStorage.removeItem(k); acts.push('key:' + k); } } catch (e) {}
    }
    for (let i = 0; i < CLEAN_KEYS_DATED.length; i++) {
      const k = CLEAN_KEYS_DATED[i];
      if (CLEAN_NEVER.indexOf(k) >= 0) continue;
      try {
        const raw = localStorage.getItem(k);
        if (!raw) continue;
        let t = 0; try { t = +(JSON.parse(raw).t || 0); } catch (e) {}
        if (!t || Date.now() - t > 7 * 864e5) { localStorage.removeItem(k); acts.push('key:' + k); }
      } catch (e) {}
    }
    try {
      const raw = localStorage.getItem('zill.adminlog');
      if (raw) {
        const a = JSON.parse(raw);
        if (Array.isArray(a) && a.length > CLEAN_LOG_KEEP) {
          localStorage.setItem('zill.adminlog', JSON.stringify(a.slice(-CLEAN_LOG_KEEP)));
          acts.push('log:' + a.length + '>' + CLEAN_LOG_KEEP);
        }
      }
    } catch (e) {}
    localStorage.setItem('zill.clean.t', String(Date.now()));
    if (acts.length) { try { localStorage.setItem('zill.clean.last', JSON.stringify({ t: Date.now(), a: acts })); } catch (e) {} }
    return { ok: true, acts: acts };
  } catch (e) { return { error: 'cleanup' }; }
}
try { window.zillCleanup = zillCleanup; } catch (e) {}

/* Resolve the build channel at boot. Admin build: follow the staging manifest and re-render the
   settings screen so its update console is there. User build: nothing to resolve, nothing to show. */
zillChannelReady().then((c) => {
  try { if (c === 'admin' && document.getElementById('zUpdSt') && typeof window.openSettings === 'function') window.openSettings(); } catch (e) {}
});

/* Set only by the test-build script; empty in source so release builds show nothing. */
let ZILL_BUILD = '0.9.29 (43) تجربة';
function updaterShowStatus() {
  const st = document.getElementById('zUpdSt'); if (!st) return;
  let n = 0; try { n = updaterState().manifestVersion || 0; } catch (e) {}
  if (!zillIsAdmin()) {
    let _at = 0; try { _at = updaterState().appliedAt || 0; } catch (e2) {}
    let _atTx = '';
    if (_at) { try { const _d = new Date(_at); _atTx = ' · ' + _d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'long' }) + ' ' + _d.toLocaleTimeString('ar-EG', { hour: 'numeric', minute: '2-digit' }); } catch (e2) { _atTx = ''; } }
    const _mv = n || UPDATER.builtinSet || 0;
    const _mvTx = (typeof toArabicDigits === 'function') ? toArabicDigits(String(_mv)) : String(_mv);
    st.textContent = 'نسخة المحتوى: ' + _mvTx + _atTx + (UPDATER.channelWhy ? '' : ' · لم تُقرأ القناة');
    return;
  }
  st.dataset.admin = '1';
  let _zb = null; try { const C0 = window.Capacitor; _zb = C0 && (C0.registerPlugin ? C0.registerPlugin('ZillBars') : C0.Plugins && C0.Plugins.ZillBars); } catch (e) {}
  if (_zb && _zb.info) _zb.info().then((r) => {  if (r && r.versionName) { const nb = r.versionName + ' (' + r.versionCode + ') تجربة'; if (nb !== ZILL_BUILD) { ZILL_BUILD = nb; try { updaterShowStatus(); } catch (e) {} } } }).catch(() => {});
  const _bgTxt = (_zb && _zb.info) ? 'التحديثات بتتفحص لوحدها في الخلفية تقريباً كل ٣ ساعات (حسب الأندرويد والبطارية) ولما تفتح التطبيق. ' : 'التحديثات بتنزل لوحدها لما تفتح التطبيق. ';
  st.textContent = _bgTxt + (ZILL_BUILD ? 'نسخة التطبيق: ' + ZILL_BUILD : '');
  let dd = document.getElementById('zUpdDiag');
  if (!dd) { dd = document.createElement('details'); dd.id = 'zUpdDiag'; dd.className = 'rd-concl'; dd.innerHTML = '<summary>تفاصيل تقنية</summary><p id="zUpdDiagTx"></p>'; st.insertAdjacentElement('afterend', dd); }
  const dg = document.getElementById('zUpdDiagTx');
  /* every value is stored by key and the whole text is rebuilt each time, so concurrent async reads cannot duplicate a line */
  const zd = (window.__zdParts = window.__zdParts || {}); zd.n = 'رقم تحديث المحتوى: ' + n;
  try { const L = JSON.parse(localStorage.getItem('zill.shell.last') || 'null'); if (L && L.r) zd.last = 'آخر محاولة واجهة ' + L.v + ': ' + ((L.r.downloaded || L.r.switched) ? 'نزلت' : (L.r.skipped || L.r.error || '?')); } catch (e) {}
  try { const H = JSON.parse(localStorage.getItem('zill.shell.healed') || 'null'); if (H && H.a && H.a.length) zd.healed = 'تنضيف المحاولات القديمة: ' + H.a.join(' , '); } catch (e) {}
  try { const S = JSON.parse(localStorage.getItem('zill.sig.err') || 'null'); if (S && S.w) zd.sig = 'آخر خطأ تحقق (' + S.w + '): ' + S.m; } catch (e) {}
  const zdOrder = ['n', 'shell', 'tok', 'hi', 'last', 'bg', 'notif'];
  const zdRender = () => { const g = document.getElementById('zUpdDiagTx'); if (g) { g.style.overflowWrap = 'anywhere'; g.textContent = zdOrder.filter((k) => zd[k]).map((k) => zd[k]).join(' • '); } };
  window.__zdRender = zdRender; zdRender();
  if (_zb && _zb.info) _zb.info().then((r) => { try {
    if (!r) return;
    const f = (t) => t ? new Date(t).toLocaleString('ar-EG', { dateStyle: 'short', timeStyle: 'medium' }) : 'لسه';
    zd.bg = 'آخر فحص خلفية: ' + f(r.lastRunAt);
    const nm = { 'app-open': 'التطبيق ظاهر وبيحدّث نفسه', installed: 'نزّل تحديث', queued: 'نزّل تحديث (هيشتغل عند الفتح)', 'handed-over': 'سلّم التنزيل للتطبيق', timeout: 'انتهت المهلة', error: 'خطأ', 'not-newer': 'اتفحص ومفيش واجهة أحدث', unreachable: 'ما وصلش للسيرفر', 'native-update-pending': 'محتاج نسخة تطبيق أحدث' };
    const lines = String(r.runLog || '').split('\n').filter(Boolean).reverse().map((l) => { const p = l.split('|'); return f(Number(p[0])) + ' — ' + (p[1] === 'test-once' ? 'اختبار مرة واحدة' : 'دوري') + ' — ' + (nm[p[2]] || p[2] || '?') + (p[3] === '1' ? ' (التطبيق ظاهر)' : ' (التطبيق مش ظاهر)'); });
    zd.notif = zTestLine(r, f).replace(/^ • /, '');
    zdRender();
    let lg = document.getElementById('zBgRunLog');
    if (!lg) { lg = document.createElement('p'); lg.id = 'zBgRunLog'; lg.className = 'rd-concl'; lg.style.overflowWrap = 'anywhere'; lg.style.whiteSpace = 'pre-line'; const d2 = document.getElementById('zUpdDiag'); if (d2) d2.appendChild(lg); }
    lg.textContent = lines.length ? 'آخر مرات فحص الخلفية:\n' + lines.join('\n') : 'لسه مفيش سجل فحص خلفية.';
  } catch (e) {} }).catch(() => {});
  if (_zb && _zb.bgTest && !document.getElementById('zBgTestBtn')) {
    const tb = document.createElement('button'); tb.id = 'zBgTestBtn'; tb.type = 'button'; tb.textContent = 'اختبار فحص الخلفية مرة واحدة (بعد دقيقة)'; tb.style.cssText = 'margin:10px 0 0 8px;padding:10px 14px;border-radius:12px';
    const tm = document.createElement('p'); tm.className = 'rd-concl'; tm.id = 'zBgTestMsg';
    tb.onclick = () => { _zb.bgTest({ delaySec: 60 }).then((r) => { tm.textContent = (r && r.scheduled) ? 'اتجدول فحص واحد بعد حوالي ' + r.delaySec + ' ثانية، مرة واحدة بس ومش هيتكرر. دوس Home واستنى (من غير ما تسحب التطبيق)، وبعد دقيقتين تلاتة افتح الإعدادات ← تفاصيل تقنية. الأندرويد ممكن يأخّره.' : 'ما اتجدولش.'; }).catch(() => { tm.textContent = 'ما اتجدولش.'; }); };
    const anchor = document.getElementById('zUpdDiag'); if (anchor) { anchor.insertAdjacentElement('beforebegin', tm); anchor.insertAdjacentElement('beforebegin', tb); }
  }
  if (_zb && _zb.testNotify && !document.getElementById('zNotifTest')) {
    const mk = (id, txt) => { const x = document.createElement('button'); x.id = id; x.type = 'button'; x.textContent = txt; x.style.cssText = 'margin:10px 0 0 8px;padding:10px 14px;border-radius:12px'; return x; };
    const b = mk('zNotifTest', 'جرّب إشعار تجريبي دلوقتي'), b2 = mk('zNotifTest2', 'جرّب بعد ٢٠ ثانية (اقفل التطبيق)');
    const m = document.createElement('p'); m.className = 'rd-concl'; m.id = 'zNotifMsg';
    const run = (delay) => { _zb.testNotify({ delaySec: delay }).then((r) => {
      if (r && r.scheduled) {
        m.textContent = r.exact
          ? 'تمام، اتجدول إشعار تجريبي بمنبّه دقيق بعد ' + r.delaySec + ' ثانية. اقفل التطبيق دلوقتي (اسحبه من الأخيرة عادي). ممكن تظهر علامة منبّه صغيرة لحد ما يظهر. لو ما ظهرش، افتح التفاصيل التقنية وقولّي الأوقات.'
          : 'الأندرويد مش مسمح للتطبيق بمنبّه دقيق، فاتجدول إشعار تجريبي بتوقيت تقريبي (ممكن يتأخر دقايق). اقفل التطبيق (اسحبه من الأخيرة عادي). تقدر تسمح بالمنبّهات الدقيقة من الزرار اللي تحت.';
        if (!r.exact && _zb.exactAlarmSettings && !document.getElementById('zExactBtn')) { const eb = mk('zExactBtn', 'السماح بالمنبّهات الدقيقة'); eb.onclick = () => { _zb.exactAlarmSettings().catch(() => {}); }; m.insertAdjacentElement('afterend', eb); }
      }
      else if (r && r.error) m.textContent = 'الاختبار ما اتجدولش (فيه خطأ مسجّل في التفاصيل التقنية).';
      else if (r && r.needPermission) m.textContent = 'محتاج إذن الإشعارات: اضغط سماح، وبعدين اضغط الزرار تاني.';
      else if (r && r.sent) m.textContent = 'اتبعت إشعار تجريبي لموبايلك بس. لو ما ظهرش، افتح إعدادات الإشعارات للتطبيق.';
      else m.textContent = 'الإشعارات مقفولة للتطبيق من إعدادات الموبايل، فمفيش إشعار ظهر.';
    }).catch(() => { m.textContent = 'ما قدرتش أبعت الإشعار.'; }); };
    b.onclick = () => run(0); b2.onclick = () => run(20);
    st.insertAdjacentElement('afterend', m); st.insertAdjacentElement('afterend', b2); st.insertAdjacentElement('afterend', b);
  }
  ownerSetup(st);
  const CU = shellPlugin();
  if (CU) shellCurrentNumber(CU).then((k) => { if (k) { zd.shell = 'رقم الواجهة: ' + k; zdRender(); } }).catch(() => {});
  try { zd.ch = 'القناة: ' + (UPDATER.channel || '?') + (UPDATER.channelWhy ? ' (' + UPDATER.channelWhy + ')' : ''); zdRender(); } catch (e) {}
  if (ZILL_BUILD) {   // test builds only: proof that app data survives a shell switch or rollback
    let tok = ''; try { tok = localStorage.getItem('zill.test.token') || ''; if (!tok) { tok = String(1000 + Math.floor(Math.random() * 9000)); localStorage.setItem('zill.test.token', tok); } } catch (e) {}
    if (tok) { zd.tok = 'رمز الاختبار: ' + tok; zdRender(); }
    shellHighest().then((h) => { if (h) { zd.hi = 'أعلى واجهة مقبولة (نزلت وصحّت): ' + h; zdRender(); } }).catch(() => {});
  }
}

/* Owner-only sending. Hidden until the version line is tapped 5 times. Sign-in is the GitHub device flow handled natively; the page never sees a token.
   The send button only asks the native side, which shows its own confirmation dialog with the exact words and audience. */
function ownerSetup(st) {
  if (window.__zillOwnerCard) return;   /* the admin panel carries its own notifications card */
  let O = null, B = null;
  try { const C0 = window.Capacitor; O = C0 && (C0.registerPlugin ? C0.registerPlugin('ZillOwnerSend') : C0.Plugins && C0.Plugins.ZillOwnerSend); B = C0 && (C0.registerPlugin ? C0.registerPlugin('ZillBars') : C0.Plugins && C0.Plugins.ZillBars); } catch (e) {}
  /* Owner sending lives in the admin build only. The real gate is native: only the owner's
     GitHub account can sign in, and the native side shows a confirmation before anything is sent. */
  if (!zillIsAdmin()) return;
  if (!O || !O.status || st.dataset.ownerBound) return;
  st.dataset.ownerBound = '1';
  /* Visible entry. Not a secret: only the owner GitHub account can sign in, and sending needs the native confirmation. */
  const ob = document.createElement('button'); ob.id = 'zOwnerOpen'; ob.type = 'button'; ob.textContent = 'دخول المالك: إرسال إشعار للكل';
  ob.style.cssText = 'margin:10px 0 0 8px;padding:10px 14px;border-radius:12px';
  ob.onclick = () => { if (!document.getElementById('zOwner')) buildOwner(st, O, B); const z = document.getElementById('zOwner'); if (z) { z.open = true; z.scrollIntoView(); } };
  st.insertAdjacentElement('afterend', ob);
}
function buildOwner(st, O, B) {
  const box = document.createElement('details'); box.id = 'zOwner'; box.className = 'rd-concl'; box.open = true;
  box.innerHTML = '<summary>إرسال إشعار للكل (للمالك)</summary>' +
    '<p id="zOwnMsg"></p><div id="zOwnLogin"></div><div id="zOwnForm" style="display:none">' +
    '<input id="zOwnTitle" maxlength="60" placeholder="العنوان (حتى ٦٠ حرف)" style="width:100%;margin:6px 0;padding:10px;border-radius:10px">' +
    '<textarea id="zOwnBody" maxlength="400" rows="4" placeholder="النص (حتى ٤٠٠ حرف)" style="width:100%;margin:6px 0;padding:10px;border-radius:10px"></textarea>' +
    '<label>مدة الصلاحية (أيام): <input id="zOwnDays" type="number" min="1" max="60" value="14" style="width:70px;padding:6px"></label><br>' +
    '<button id="zOwnPrev" type="button" style="margin:10px 8px 0 0;padding:10px 14px;border-radius:12px">معاينة على موبايلي بس</button>' +
    '<button id="zOwnSend" type="button" style="margin:10px 0 0 0;padding:10px 14px;border-radius:12px">إرسال للكل…</button>' +
    '<button id="zOwnOut" type="button" style="margin:10px 8px 0 0;padding:10px 14px;border-radius:12px">تسجيل خروج</button></div>';
  st.parentNode.appendChild(box);
  const msg = box.querySelector('#zOwnMsg'), login = box.querySelector('#zOwnLogin'), form = box.querySelector('#zOwnForm');
  const val = (id) => box.querySelector(id).value;
  const refresh = () => O.status().then((r) => {
    const on = r && r.signedIn; form.style.display = on ? '' : 'none';
    login.innerHTML = ''; if (!on) { const b = document.createElement('button'); b.type = 'button'; b.textContent = 'تسجيل الدخول بحساب GitHub'; b.style.cssText = 'padding:10px 14px;border-radius:12px'; b.onclick = startLogin; login.appendChild(b); msg.textContent = 'سجّل دخول مرة واحدة عشان تقدر تبعت. التسجيل بينتهي بعد حوالي ٨ ساعات.'; }
    else msg.textContent = 'مسجّل دخول. الإرسال بيطلب تأكيدك الأخير في نافذة من الموبايل نفسه.';
  }).catch(() => { msg.textContent = 'مش قادر أقرأ حالة الدخول.'; });
  const startLogin = () => O.startLogin().then((r) => {
    msg.textContent = 'افتح ' + r.verificationUri + ' واكتب الكود: ' + r.userCode + ' ثم وافق. هستنى الموافقة.';
    const iv = setInterval(() => O.pollLogin().then((p) => {
      if (p.state === 'ok') { clearInterval(iv); refresh(); }
      else if (p.state === 'notOwner') { clearInterval(iv); msg.textContent = 'الحساب ده مش حساب المالك، فمش هينفع يبعت. ما اتحفظش أي دخول.'; }
      else if (p.state !== 'pending') { clearInterval(iv); msg.textContent = 'التسجيل ما كملش (' + p.state + '). جرّب تاني.'; }
    }).catch(() => {}), Math.max(5, r.interval || 5) * 1000);
  }).catch(() => { msg.textContent = 'ما قدرتش أبدأ التسجيل. اتأكد من النت.'; });
  box.querySelector('#zOwnPrev').onclick = () => { const t = val('#zOwnTitle').trim(), b = val('#zOwnBody').trim(); if (!t || !b) { msg.textContent = 'اكتب العنوان والنص الأول.'; return; }
    B.testNotify({ title: t, body: b }).then((r) => { msg.textContent = (r && r.sent) ? 'ظهرت معاينة على موبايلك بس. ده لسه ما اتبعتش لحد.' : 'المعاينة ما ظهرتش (تأكد من إذن الإشعارات).'; }).catch(() => { msg.textContent = 'المعاينة فشلت.'; }); };
  box.querySelector('#zOwnSend').onclick = () => { const t = val('#zOwnTitle').trim(), b = val('#zOwnBody').trim(), d = parseInt(val('#zOwnDays'), 10) || 14;
    if (!t || !b || t.length > 60 || b.length > 400 || d < 1 || d > 60) { msg.textContent = 'راجع العنوان والنص والمدة.'; return; }
    O.send({ title: t, body: b, days: d }).then((r) => {
      if (r && r.sent) msg.textContent = 'GitHub قبل الطلب واتحط في الطابور. ده مش معناه إن الإشعار وصل لحد: لازم يتوقّع الأول وبعدين التطبيقات تفحصه (كل ~٣ ساعات أو عند فتح التطبيق).';
      else if (r && r.cancelled) msg.textContent = 'اتلغى، ما اتبعتش حاجة.';
      else { msg.textContent = 'الإرسال ما نجحش (رمز ' + (r && r.status) + '). لو ٤٠١ سجّل دخول تاني.'; refresh(); }
    }).catch(() => { msg.textContent = 'الإرسال فشل.'; }); };
  box.querySelector('#zOwnOut').onclick = () => O.signOut().then(refresh);
  refresh();
}

/* Interface labels from a signed data pack ("ui-labels"). Whitelisted keys
   only, Arabic letters and spaces only, short, rendered as plain text. No
   code is ever delivered. The accepted value is cached so the next launch
   draws the bar correctly at once; a rollback or removal clears it. */
const UI_LABEL_RE = /^[\u0600-\u06FF ]{1,20}$/;
const UI_LABEL_CACHE = 'zill.ui.labels';
const UI_LABEL_NAV_IDS = ['prayers'];
function zillUiLabel(id) {
  try {
    const v = (JSON.parse(localStorage.getItem(UI_LABEL_CACHE) || '{}') || {})[id];
    return (typeof v === 'string' && UI_LABEL_RE.test(v)) ? v : '';
  } catch (e) { return ''; }
}
async function uiLabelsApply() {
  let j = null;
  try { j = await packLoadJson('ui-labels', 'content/packs/ui-labels.json'); } catch (e) { j = null; }
  const out = {};
  if (j && j.nav && typeof j.nav === 'object') {
    UI_LABEL_NAV_IDS.forEach((id) => {
      const v = j.nav[id];
      if (typeof v === 'string' && UI_LABEL_RE.test(v.trim())) out[id] = v.trim();
    });
  }
  try { localStorage.setItem(UI_LABEL_CACHE, JSON.stringify(out)); } catch (e) {}
  document.querySelectorAll('#bottomNav .nav-item').forEach((b) => {
    const id = b.getAttribute('data-nav'); const lb = b.querySelector('.nav-lb'); if (!lb) return;
    if (!b.dataset.zl0) b.dataset.zl0 = lb.textContent;
    lb.textContent = out[id] || b.dataset.zl0;
  });
}

function b64ToBytes(b64) {
  const bin = atob(b64); const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
async function sha256hex(bytes) {
  const h = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('');
}

/* Closed-app test record: only the CURRENT attempt's own lines are shown, short and in plain words. "no record" means nothing was written, not that it did not happen. */
function zTestLine(r, f) {
  if (!r || !r.tcur) return ' • اختبار الإشعار: لسه ما اتعملش';
  const L = Array.isArray(r.tlines) ? r.tlines : [];
  const t = (x) => f(Number(x));
  const out = [];
  let due = 0, entered = false;
  L.forEach((l) => {
    const p = String(l).split('|'); const k = p[1], at = p[2], d = p.slice(3).join('|').replace(/[^\w;=:.\- ]/g, '').slice(0, 120);
    if (k === 'S') { const m = /due=(\d+)/.exec(d); due = m ? Number(m[1]) : 0; out.push('اتجدول لـ ' + t(due) + (/exact=true/.test(d) ? ' (دقيق)' : ' (تقريبي)')); }
    else if (k === 'E') { entered = true; out.push('المستقبِل اشتغل ' + t(at)); }
    else if (k === 'P') out.push(/^posted/.test(d) ? 'الإشعار ظهر في النظام' : /^no-permission/.test(d) ? 'مفيش إذن إشعارات' : /^notify-called/.test(d) ? 'الإشعار ما ظهرش في النظام' : 'خطأ: ' + d.split(';')[0].slice(0, 40));
    else if (k === 'X') out.push('خطأ: ' + d.split(';')[0].slice(0, 40));
    else if (k === 'C') out.push('اتلغى');
    else if (k === 'N' && /^ui-onDestroy/.test(d)) out.push('التطبيق اتقفل ' + t(at));
  });
  let s = ' • اختبار ' + r.tcur + ': ' + out.join(' ← ');
  if (due && !entered && Date.now() > due + 5000) s += ' • مفيش سجل إن المستقبِل اشتغل';
  return s;
}
