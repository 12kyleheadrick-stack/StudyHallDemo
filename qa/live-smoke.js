// Launch-day smoke test of the real site, as a guest on a phone and a desktop. Read-only for the server: everything stays in a throwaway browser.
// Usage: NODE_PATH=$(npm root -g) node qa/live-smoke.js [https://studymeadow.app]
// Checks: plan creation, ticking, reload, offline, no outside requests or cookies, no paid offer, error page, privacy and terms.
// By hand, not here: signing in with a real account, video search, an installed copy on a real phone.
const { chromium } = require('playwright');
const base = (process.argv[2] || 'https://studymeadow.app').replace(/\/$/, ''), host = new URL(base).host;
const proxy = process.env.HTTPS_PROXY && !/^(localhost|127\.)/.test(host) ? { server: process.env.HTTPS_PROXY } : undefined;
const VIDEOS = 'studyhall-youtube-proxy.12kyleheadrick.workers.dev';
let failed = 0;
const ok = (name, good, extra = '') => { if (!good) failed++; console.log((good ? 'PASS ' : 'FAIL ') + name + (good ? '' : '  ' + extra)); };
(async () => {
  const browser = await chromium.launch({ proxy });
  for (const [label, viewport] of [['phone', { width: 390, height: 844 }], ['desktop', { width: 1280, height: 900 }]]) {
    const ctx = await browser.newContext({ viewport, ignoreHTTPSErrors: !!proxy }), page = await ctx.newPage();
    // A topic page asks our own video service for videos (named in the privacy page). It is answered here, so the check never uses up the daily video searches.
    await ctx.route(u => u.hostname === VIDEOS, r => r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: '{"items":[]}' }));
    const outside = new Set(), errors = [], thrown = [], cookies = new Set();
    // Every cookie that is ever set counts, also one that is removed again.
    await ctx.exposeBinding('sawCookie', (src, c) => { cookies.add(String(c).split('=')[0]); });
    await ctx.addInitScript(() => { const d = Object.getOwnPropertyDescriptor(Document.prototype, 'cookie'); Object.defineProperty(document, 'cookie', { get: () => d.get.call(document), set: v => { window.sawCookie(v); d.set.call(document, v); } }); if (window.cookieStore) window.cookieStore.addEventListener('change', e => e.changed.forEach(c => window.sawCookie(c.name))); });
    ctx.on('response', async r => { const c = await r.headerValue('set-cookie').catch(() => null); if (c) cookies.add(c.split('=')[0]); });
    ctx.on('request', r => { const h = new URL(r.url()).host; if (h && h !== host && h !== VIDEOS) outside.add(h); });
    page.on('websocket', w => outside.add('websocket ' + new URL(w.url()).host)); // the site uses none
    page.on('pageerror', e => { errors.push(e.message); thrown.push(e.message); });
    page.on('console', m => m.type() === 'error' && errors.push(m.text()));
    const first = await page.goto(base + '/');
    ok(`${label}: the site opens`, first.status() === 200, String(first.status()));
    const paid = [], sample = page.getByRole('button', { name: 'Try a sample plan' }).first();
    await sample.waitFor();
    for (const view of ['first page', 'dashboard', 'progress', 'flash', 'settings']) {
      if (view === 'dashboard') { await sample.click(); await page.getByText('Sample: Algebra review').first().waitFor(); }
      if (view !== 'first page') await page.evaluate(v => { state.view = v; render(); }, view);
      const hit = (await page.innerText('body')).match(/.{0,30}(premium|upgrade|subscribe|free trial|\$\d).{0,30}/i);
      if (hit) paid.push(view + ': ' + hit[0]);
    }
    ok(`${label}: no paid offer is shown`, !paid.length, paid.join(' | '));
    ok(`${label}: paid features are switched off`, await page.evaluate(() => !flag('aiPlans') && !flag('premiumPay')));
    const topic = await page.evaluate(() => { const s = state.subjects[0]; return Object.keys(s.schedule).sort().flatMap(d => s.schedule[d])[0].topic; });
    const openTopicPage = () => page.evaluate(t => openTopic(state.subjects[0].id, t), topic), box = page.locator('.tc-chk').first();
    await openTopicPage(); await box.click(); await page.waitForTimeout(500);
    const before = await box.isChecked();
    await page.reload(); await openTopicPage();
    ok(`${label}: the plan and a ticked topic survive a reload`, before && await box.isChecked(), 'ticked before the reload: ' + before);
    const worker = await page.evaluate(() => Promise.race([navigator.serviceWorker.ready.then(r => !!r.active), new Promise(f => setTimeout(() => f(false), 25000))]));
    ok(`${label}: offline support is installed`, worker);
    await page.waitForTimeout(3000);
    ok(`${label}: no page errors`, !errors.length, errors.join(' | '));
    const online = thrown.length;
    await ctx.setOffline(true);
    for (const path of ['/', '/index.html']) {
      const shown = await page.goto(base + path).then(() => page.innerText('#app'), e => e.message);
      ok(`${label}: ${path} opens offline with the plan`, shown.includes('Algebra review'), shown.slice(0, 80));
    }
    await page.waitForTimeout(500);
    const offline = thrown.length;
    ok(`${label}: no script error while offline`, offline === online, thrown.slice(online).join(' | ')); // failed downloads are normal offline, script errors are not
    await ctx.setOffline(false);
    if (label === 'desktop') for (const [path, status, title] of [['/privacy.html', 200, /privacy/i], ['/terms.html', 200, /terms/i], ['/no-such-page', 404, /not found/i]]) {
      const r = await page.goto(base + path);
      ok(`${path} answers ${status}`, r.status() === status && title.test(await page.title()), r.status() + ' ' + await page.title());
      ok(`${path} has no added script`, !(await page.content()).includes('cloudflareinsights'));
    }
    await page.waitForTimeout(500);
    if (label === 'desktop') ok('no script error on the privacy, terms and error pages', thrown.length === offline, thrown.slice(offline).join(' | '));
    // Last, so the privacy, terms and error pages count too.
    ok(`${label}: nothing is requested from another address`, !outside.size, [...outside].join(', '));
    (await ctx.cookies()).forEach(c => cookies.add(c.name));
    ok(`${label}: no cookies`, !cookies.size, [...cookies].join(', '));
    await ctx.close();
  }
  await browser.close();
  console.log(failed ? `${failed} failed` : 'all passed');
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error('FAIL', e); process.exit(1); });
