/* StudyMeadow service worker (flag `pwa`): lets the app open without a connection after one online visit.
   Network first: while online every file is fetched fresh (so a new deploy shows up at once) and a copy is kept; offline, the last copy is used.
   It never touches study data (that lives in localStorage) and never caches other sites, the video proxy, Firebase or the large scan-reader files.
   Turning the flag off makes the app unregister this worker and delete its caches. */
const CACHE = 'studyhall-v1';
/* On install, fetch the page and every local script, style and icon it names, so the very first online visit is enough to work offline (an earlier version only cached files on later loads). A failed file never blocks the install. */
async function precache() {
  const c = await caches.open(CACHE); const r = await fetch('index.html', { cache: 'reload' }); if (!r.ok) return;
  await c.put('index.html', r.clone()); const html = await r.text();
  const urls = [...html.matchAll(/(?:src|href)="([^":#?]+\.(?:js|css|webmanifest|png|svg|html))"/g)].map(m => m[1]).filter(u => !/^(https?:)?\/\//.test(u) && !/vendor\/tesseract\//.test(u));
  urls.push('icons/meadow-hills.svg','icons/meadow-sky.svg','vendor/poppins.woff2','vendor/nunito.woff2','icons/icon-192.png','icons/icon-512.png','icons/icon-maskable-512.png');
  await Promise.all(urls.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {})));
}
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(precache().catch(() => {})); });
self.addEventListener('activate', e => e.waitUntil((async () => {
  const keys = await caches.keys();
  await Promise.all(keys.filter(k => k.indexOf('studyhall-') === 0 && k !== CACHE).map(k => caches.delete(k)));
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const req = e.request; const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || /\/vendor\/tesseract\//.test(url.pathname)) return;
  e.respondWith((async () => {
    try {
      const res = await fetch(req);
      if (res && res.ok && res.type === 'basic') { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {})); }
      return res;
    } catch (err) {
      const hit = await caches.match(req) || (req.mode === 'navigate' ? (await caches.match('index.html')) || (await caches.match('./')) : undefined);
      if (hit) return hit;
      throw err;
    }
  })());
});
