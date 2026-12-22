#!/usr/bin/env node
// The move from GitHub Pages to Cloudflare, tried in a real browser: the same address is served the old way, then by wrangler, then the old way again.
// Not part of run-all because it needs wrangler. Run it by hand before changing hosting/, sw.js or wrangler.site.toml (npm i wrangler@4.176.2 in an empty folder first):
//   NODE_PATH=$(npm root -g) WRANGLER=<that folder>/node_modules/.bin/wrangler node tests/hosting.e2e.js
const { chromium } = require('playwright'); const { spawn, spawnSync } = require('child_process'); const fs = require('fs'); const os = require('os'); const path = require('path'); const http = require('http');
const Q = require('./lib/qa'); const { stage } = require('../hosting/stage.js'); const t = Q.counter();
const ROOT = path.join(__dirname, '..'); const PORT = +(process.env.PORT || 8793); const SITE = `http://127.0.0.1:${PORT}`; const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hosting-'));
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
// A staged copy marked with a version, so the test can tell which one a student is running.
const mark = (d, v) => { for (const f of ['app.js', 'sw.js']) fs.writeFileSync(path.join(d, f), fs.readFileSync(path.join(ROOT, f), 'utf8') + `\n${f === 'app.js' ? 'window.__version = ' + v + ';' : '/* version ' + v + ' */'}\n`); };
const build = (v, cloudflare) => { const d = path.join(tmp, 'v' + v); stage(d, cloudflare); mark(d, v); return d; };
// Behaves like GitHub Pages: / and /index.html without redirects, .html optional, ten minutes of caching.
async function oldWay(dir) {
  const srv = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; let f = path.join(dir, p); if (!f.startsWith(dir + path.sep)) { s.writeHead(404); return s.end(); } if (!fs.existsSync(f) && fs.existsSync(f + '.html')) f += '.html';
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404, { 'content-type': 'text/html' }); return s.end('404'); }
    s.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'max-age=600' }); fs.createReadStream(f).pipe(s); });
  await new Promise((r, x) => srv.once('error', x).listen(PORT, '127.0.0.1', r)); return async () => { srv.closeAllConnections(); await new Promise(r => srv.close(r)); };
}
async function newWay(dir, html = 'none') {
  const cfg = path.join(tmp, `site-${html}.toml`); fs.writeFileSync(cfg, fs.readFileSync(path.join(ROOT, 'wrangler.site.toml'), 'utf8').replace(/^directory = .*$/m, `directory = ${JSON.stringify(dir)}`).replace(/^html_handling = .*$/m, `html_handling = "${html}"`));
  const p = spawn(process.env.WRANGLER || 'wrangler', ['dev', '-c', cfg, '--port', String(PORT), '--ip', '127.0.0.1'], { cwd: tmp, detached: process.platform !== 'win32', shell: process.platform === 'win32', stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, WRANGLER_SEND_METRICS: 'false', CI: '1' } });
  let log = '', dead = false; const add = d => { log += d; }; p.stdout.on('data', add); p.stderr.on('data', add); p.on('error', e => { log += e.message; dead = true; }); const gone = new Promise(r => p.once('exit', () => { dead = true; r(); }));
  for (let i = 0; ; i++) { if (await fetch(SITE + '/sw.js').then(r => r.ok, () => false)) break; if (dead || i > 120) throw new Error('wrangler did not start:\n' + log); await new Promise(r => setTimeout(r, 500)); }
  return async () => { if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(p.pid), '/t', '/f']); else try { process.kill(-p.pid, 'SIGTERM'); } catch (e) {}
    if (await Promise.race([gone, new Promise(r => setTimeout(r, 15000, 'late'))]) === 'late') throw new Error('wrangler did not stop'); };
}
(async () => {
  const browser = await chromium.launch({ args: ['--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1'] }); // outside hosts are cut off here and not with request blocking, because that turns the browser's file cache off
  let stop = async () => {}; const errors = [];
  const open = async () => { const c = await browser.newContext({ viewport: { width: 390, height: 844 } }); const p = await c.newPage();
    p.on('pageerror', e => errors.push(e.message));
    p.on('console', m => { const x = m.text(), at = m.location().url; if (m.type() === 'error' && !/ERR_INTERNET_DISCONNECTED/.test(x) && !(/^Failed to load resource/.test(x) && !at.startsWith(SITE)) && !at.endsWith('/some/old/address')) errors.push(x.slice(0, 200) + ' ' + at); }); return [c, p]; };
  const ready = p => p.waitForFunction(() => typeof state !== 'undefined' && document.querySelector('#app').children.length > 0, null, { timeout: 15000 });
  const opens = async (p, address) => { try { await p.goto(SITE + address); await ready(p); return true; } catch (e) { return false; } };
  const version = p => p.evaluate(() => window.__version);
  const plans = p => p.evaluate(() => JSON.stringify(JSON.parse(localStorage.studyHallDemo_v1).subjects.map(s => [s.name, s.topics.length, Object.keys(s.schedule || {}).length])));
  const expire = async (c, p) => { const s = await c.newCDPSession(p); await s.send('Network.clearBrowserCache'); await s.detach(); }; // the ten minutes have passed
  const swNow = async p => { await p.evaluate(async () => { await (await navigator.serviceWorker.getRegistration()).update(); }); await p.waitForFunction(async () => { const r = await navigator.serviceWorker.getRegistration(); return !r.installing && !r.waiting && r.active && r.active.state === 'activated'; });
    await p.waitForTimeout(3000); }; // Playwright's own request blocking can hang if the page goes offline in the same moment a worker is replaced (seen on a plain file server too, never without the blocking)
  try {
    const v1 = build(1, false), v2 = build(2, true);
    stop = await oldWay(v1);
    const [c, p] = await open(); await opens(p, '/index.html'); await p.evaluate(s => localStorage.setItem('studyHallDemo_v1', JSON.stringify(s)), Q.fullState()); await p.reload(); await ready(p);
    await p.evaluate(async () => { state.subjects.forEach(s => generateSchedule(s)); save(); await navigator.serviceWorker.ready; }); const before = await plans(p);
    fs.writeFileSync(path.join(tmp, 'outside.txt'), 'x'); t.ok('the test server stays inside its folder', await new Promise(r => http.get({ port: PORT, host: '127.0.0.1', path: '/..%2foutside.txt' }, x => { x.resume(); r(x.statusCode); })) === 404);
    t.ok('old server: a guest has two scheduled plans and the installed worker', JSON.parse(before).length === 2 && JSON.parse(before).every(x => x[2] > 0) && await version(p) === 1, before);
    await stop(); stop = await newWay(v2);
    t.ok('switch day: the app opens from the new server with files the browser still remembers', await opens(p, '/index.html'));
    t.ok('and it really used the remembered files: still the old version until they expire', await version(p) === 1, await version(p));
    await expire(c, p); await p.reload(); await ready(p);
    t.ok('the installed copy moves on to the new version', await version(p) === 2, await version(p));
    t.ok('the guest plans are the same after the switch', await plans(p) === before && await p.evaluate(() => state.subjects.length) === 2);
    await swNow(p); await c.setOffline(true);
    t.ok('the installed copy opens offline at /index.html, in the new version', await opens(p, '/index.html') && await version(p) === 2);
    t.ok('and at /', await opens(p, '/')); await c.setOffline(false);
    mark(v2, 3); let v = 0; for (let i = 0; i < 20 && v !== 3; i++) { await p.waitForTimeout(500); await p.reload(); await ready(p); v = await version(p); }
    t.ok('a later publish reaches the installed copy on a plain reload', v === 3, v);
    for (const address of ['/', '/index.html', '/?flag=calmReview:on']) {
      const [c2, q] = await open(); const first = await opens(q, address); await q.evaluate(async () => { await navigator.serviceWorker.ready; }); await c2.setOffline(true);
      t.ok(`first visit at ${address}, then offline: the app opens there and at the installed address`, first && await opens(q, address) && await opens(q, '/index.html')); await c2.close(); }
    { const [c3, q] = await open(); for (const [a, re] of [['/privacy.html', /privacy/i], ['/terms.html', /terms/i], ['/admin.html', /./], ['/privacy', /privacy/i]]) { const r = await q.goto(SITE + a); t.ok(`${a} opens without a redirect`, r.status() === 200 && q.url() === SITE + a && re.test(await q.title())); }
      const r = await q.goto(SITE + '/some/old/address'); t.ok('an unknown address gives a 404 page with a way back', r.status() === 404 && await q.getByRole('link', { name: 'Open StudyMeadow' }).count() === 1);
      await q.getByRole('link', { name: 'Open StudyMeadow' }).click(); await ready(q); t.ok('the way back opens the app', true); await c3.close(); }
    await stop(); stop = await oldWay(v1); await expire(c, p); await p.goto(SITE + '/index.html'); await ready(p);
    t.ok('undo: back on the old server the app opens and the guest plans are the same', await version(p) === 1 && await plans(p) === before);
    await c.close(); await stop();
    t.ok('no console or page errors', errors.length === 0, errors.join(' | '));
    // Why html_handling is "none": Cloudflare's default turns /index.html into a redirect.
    stop = await newWay(v2, 'auto-trailing-slash'); const r = await fetch(SITE + '/index.html', { redirect: 'manual' }); t.ok("Cloudflare's default would redirect /index.html", r.status === 307, r.status);
    const [c4, q] = await open(); await opens(q, '/'); await q.evaluate(async () => { await navigator.serviceWorker.ready; }); await c4.setOffline(true);
    t.ok('and then the installed address does not open offline', !(await opens(q, '/index.html'))); await c4.close();
  } catch (e) { t.ok('the run finished', false, e.stack); }
  await stop().catch(e => t.ok('the server stopped', false, e.message)); await browser.close(); fs.rmSync(tmp, { recursive: true, force: true }); process.exit(t.done());
})();
