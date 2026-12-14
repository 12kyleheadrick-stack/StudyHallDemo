/* StudyHall service worker (flag `pwa`): lets the app open without a connection after one online visit.
   Network first: while online every file is fetched fresh (so a new deploy shows up at once) and a copy is kept; offline, the last copy is used.
   It never touches study data (that lives in localStorage) and never caches other sites, the video proxy, Firebase or the large scan-reader files.
   Turning the flag off makes the app unregister this worker and delete its caches. */
const CACHE = 'studyhall-v1';
self.addEventListener('install', () => self.skipWaiting());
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
      if (res && res.ok && res.type === 'basic') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {}); }
      return res;
    } catch (err) {
      const hit = await caches.match(req) || (req.mode === 'navigate' ? (await caches.match('index.html')) || (await caches.match('./')) : undefined);
      if (hit) return hit;
      throw err;
    }
  })());
});
