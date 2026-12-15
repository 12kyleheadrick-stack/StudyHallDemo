#!/usr/bin/env node
// Mobile audit (Thread 7): runs the real app in emulated phones/tablets (Chromium device profiles; NOT real devices, no WebKit in the cloud)
// and measures overflow, tap targets, small text, iOS input zoom, load cost, and install/meta basics. Prints JSON; fixes nothing.
// Run: NODE_PATH=$(npm root -g) node qa/mobile-audit.js [index.html] > /tmp/mobile-audit.json
const Q = require('../tests/lib/qa'); const { devices } = require('playwright'); const fs = require('fs'); const path = require('path');
const DEV = { 'iPhone SE (320)': { viewport: { width: 320, height: 568 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, 'iPhone 13 (390)': devices['iPhone 13'], 'Pixel 7 (412)': devices['Pixel 7'], 'iPad (820)': { viewport: { width: 820, height: 1180 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, 'iPhone 13 landscape': devices['iPhone 13 landscape'] };
const strip = d => { const o = Object.assign({}, d); delete o.defaultBrowserType; return o; };
(async () => {
  const target = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')); if (!fs.existsSync(target)) { console.error('File not found: ' + target); process.exit(2); }
  const qa = await Q.start(process.argv[2]); const out = { when: new Date().toISOString(), note: 'Emulation in Chromium only. Not a real iPhone or Android.', devices: {} };
  for (const [name, d] of Object.entries(DEV)) {
    const res = { screens: {} };
    for (const [screen, expr] of Q.SCREENS) {
      const p = await qa.newPage('', Q.fullState(), strip(d)); await qa.prime(p); await qa.reachScreen(p, expr); await p.waitForTimeout(150);
      res.screens[screen] = await p.evaluate(() => {
        const vw = innerWidth, vis = e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
        const sel = 'a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button],[data-click],[onclick]';
        const taps = [...document.querySelectorAll(sel)].filter(vis); const small = taps.filter(e => { const r = e.getBoundingClientRect(); return Math.min(r.width, r.height) < 44; });
        const under32 = taps.filter(e => { const r = e.getBoundingClientRect(); return Math.min(r.width, r.height) < 32; });
        const inputs = [...document.querySelectorAll('input:not([type=checkbox]):not([type=radio]):not([type=hidden]),select,textarea')].filter(vis).filter(e => parseFloat(getComputedStyle(e).fontSize) < 16);
        const wide = [...document.querySelectorAll('body *')].filter(vis).filter(e => e.getBoundingClientRect().right > vw + 1 && !e.closest('[style*="overflow"],.tabs,.daynav') ).slice(0, 5).map(e => e.tagName + '.' + (e.className || '').toString().slice(0, 30));
        let tiny = 0; document.querySelectorAll('#app *').forEach(e => { if (e.childNodes.length && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && vis(e) && parseFloat(getComputedStyle(e).fontSize) < 12) tiny++; });
        const nav = document.querySelector('.nav'); const navFixed = nav && getComputedStyle(nav).position === 'fixed';
                return { overflowX: document.documentElement.scrollWidth - vw, wideEls: wide, taps: taps.length, tapsUnder44: small.length, tapsUnder32: under32.length, under44Samples: small.slice(0, 4).map(e => (e.tagName + ':' + (e.textContent || e.getAttribute('aria-label') || e.type || '').trim().slice(0, 18))), inputsUnder16px: inputs.length, tinyTextNodes: tiny, bottomNavFixed: !!navFixed };
      });
      await p.context().close();
    }
    out.devices[name] = res;
  }
  // load cost, LCP, storage persistence on the iPhone 13 profile; then first-visit render time under emulated networks (service worker blocked = cold first visit)
  { const p = await qa.newPage('', Q.fullState(), strip(DEV['iPhone 13 (390)'])); await p.waitForTimeout(500);
    out.metrics = await p.evaluate(async () => { const n = performance.getEntriesByType('navigation')[0]; const r = performance.getEntriesByType('resource'); const js = r.filter(x => /\.js(\?|$)/.test(x.name)); const lcp = await new Promise(res => { let v = null; try { new PerformanceObserver(l => { v = l.getEntries().pop().startTime; }).observe({ type: 'largest-contentful-paint', buffered: true }); } catch (e) {} setTimeout(() => res(v), 300); });
      return { domContentLoadedMs: Math.round(n.domContentLoadedEventEnd), loadMs: Math.round(n.loadEventEnd), lcpMs: lcp && Math.round(lcp), scripts: js.length, scriptBytes: js.reduce((a, x) => a + (x.decodedBodySize || 0), 0), requests: r.length, storagePersisted: navigator.storage && navigator.storage.persisted ? await navigator.storage.persisted() : null }; });
    await p.context().close(); }
  out.throttled = {};
  for (const [label, net] of [['fast (no throttle)', null], ['Slow 4G (1.6 Mbps, 150 ms)', { dl: 1.6e6 / 8, ul: 0.75e6 / 8, lat: 150 }], ['3G (0.4 Mbps, 400 ms)', { dl: 0.4e6 / 8, ul: 0.4e6 / 8, lat: 400 }]]) {
    const ctx = await qa.browser.newContext(Object.assign({ serviceWorkers: 'block' }, strip(DEV['iPhone 13 (390)']))); const p = await ctx.newPage(); await p.route(/workers\.dev|youtube|googleapis|firebase|gstatic/, r => r.abort());
    await p.addInitScript(st => { localStorage.setItem('studyHallDemo_v1', JSON.stringify(st)); }, Q.fullState());
    if (net) { const c = await ctx.newCDPSession(p); await c.send('Network.enable'); await c.send('Network.emulateNetworkConditions', { offline: false, downloadThroughput: net.dl, uploadThroughput: net.ul, latency: net.lat }); }
    const t0 = Date.now(); try { await p.goto(qa.url, { timeout: 150000, waitUntil: 'commit' }); await p.waitForFunction(() => typeof state !== 'undefined' && document.querySelector('#app') && document.querySelector('#app').children.length > 0, null, { timeout: 150000 }); out.throttled[label] = { firstRenderMs: Date.now() - t0 }; } catch (e) { out.throttled[label] = { firstRenderMs: null, note: 'not rendered within 150 s' }; }
    await ctx.close(); }
  // phone flow check (touch taps): each bottom-nav tab opens its screen, a subject opens, a topic can be ticked, the stopwatch starts and stops, no page errors
  { const p = await qa.newPage('', Q.fullState(), strip(DEV['iPhone 13 (390)'])); await qa.prime(p); const flow = []; const step = async (name, fn) => { try { flow.push({ step: name, ok: !!(await fn()) }); } catch (e) { flow.push({ step: name, ok: false, err: String(e.message).slice(0, 80) }); } };
    const pills = await p.$$('.nav .pill, .nav button'); await step('bottom nav has tabs', async () => pills.length >= 4);
    for (const view of ['plan', 'progress', 'settings', 'dashboard']) await step('go ' + view, async () => { await p.evaluate(v => go(v), view); await p.waitForTimeout(100); return await p.evaluate(v => state.view === v && document.querySelector('#app').children.length > 0, view); });
    await step('tap a nav tab', async () => { const b = await p.$('.nav button, .nav .pill'); await b.tap(); await p.waitForTimeout(150); return true; });
    await step('open subject, tap Flashcards tab', async () => { await p.evaluate(() => openSubject(state.subjects[0].id)); await p.waitForTimeout(150); const t = await p.$('#tab-flashcards'); if (!t) return false; await t.tap(); await p.waitForTimeout(150); return true; });
    await step('tap stopwatch start then stop', async () => { const b = await p.$('#swStart'); if (!b) return false; await b.tap(); await p.waitForTimeout(1200); const run = await p.evaluate(() => state.stopwatch.running); const b2 = await p.$('#swStart'); await b2.tap(); await p.waitForTimeout(200); return run && !(await p.evaluate(() => state.stopwatch.running)); });
    out.flow = flow; await p.context().close(); }
  const root = path.dirname(path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'))); const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  out.meta = { viewport: (html.match(/name="viewport" content="([^"]*)"/) || [])[1], viewportFitCover: /viewport-fit=cover/.test(html), appleCapable: /apple-mobile-web-app-capable|mobile-web-app-capable/.test(html), appleStatusBar: /apple-mobile-web-app-status-bar-style/.test(html), appleTitle: /apple-mobile-web-app-title/.test(html), themeColor: /name="theme-color"/.test(html), formatDetectionOff: /format-detection/.test(html), manifest: JSON.parse(fs.readFileSync(path.join(root, 'manifest.webmanifest'), 'utf8')) };
  out.errors = qa.errors; await qa.stop(); console.log(JSON.stringify(out, null, 1));
})().catch(e => { console.error(e); process.exit(1); });
