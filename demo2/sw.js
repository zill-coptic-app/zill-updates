/* Demo shell: serves the LIVE set. Every request under /demo2/app/ is mapped to the
   signed file the app on the phone reads (manifest.json -> lookNNN-list.json), so the
   demo can never be a stale copy. */
const BASE = '/zill-updates/';
const SCOPE = '/zill-updates/demo2/app/';
const CACHE = 'zill-set-v1';
let MAP = null, MAP_AT = 0;
/* The map is rebuilt when it is older than this, so a demo tab left open does not keep serving an
   older set: the shell must always read the live manifest, never a snapshot of it. */
const MAP_TTL_MS = 20000;

async function loadMap() {
  const man = await (await fetch(BASE + 'manifest.json?cb=' + Date.now(), { cache: 'no-store' })).json();
  const lst = await (await fetch(BASE + man.shell.files_url + '?cb=' + Date.now(), { cache: 'no-store' })).json();
  const m = new Map();
  for (const f of lst.files) m.set(f.file_name, BASE + f.url);
  return m;
}

self.addEventListener('install', e => { self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(self.clients.claim()); });

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (url.origin !== location.origin || !url.pathname.startsWith(SCOPE)) return;
  e.respondWith((async () => {
    try {
      if (!MAP || (Date.now() - MAP_AT) > MAP_TTL_MS) { MAP = await loadMap(); MAP_AT = Date.now(); }
      const rel = decodeURIComponent(url.pathname.slice(SCOPE.length));
      const target = MAP.get(rel);
      if (!target) return new Response('not in the live set: ' + rel, { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
      const cache = await caches.open(CACHE);
      let r = await cache.match(target);
      if (!r) { r = await fetch(target); if (r.ok) cache.put(target, r.clone()); }
      return r;
    } catch (err) {
      return new Response('demo shell error: ' + err, { status: 500 });
    }
  })());
});
