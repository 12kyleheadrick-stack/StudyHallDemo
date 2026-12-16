#!/usr/bin/env node
// Installable app and offline use (flag `pwa`): manifest, icons, service worker, offline reload, flag off removes the worker.
// Run: NODE_PATH=$(npm root -g) node tests/pwa.e2e.js [index.html]
const Q = require('./lib/qa'); const fs = require('fs'); const path = require('path'); const t = Q.counter();
(async () => {
  const qa = await Q.start(process.argv[2]); const root = path.dirname(path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')));
  // files: manifest and icons are real and consistent
  const mf = JSON.parse(fs.readFileSync(path.join(root, 'manifest.webmanifest'), 'utf8'));
  t.ok('manifest names the app, starts at index.html and stays standalone', mf.name && mf.short_name && mf.display === 'standalone' && /index\.html$/.test(mf.start_url));
  const pngSize = f => { const b = fs.readFileSync(path.join(root, f)); return b.slice(0, 8).toString('hex') === '89504e470d0a1a0a' ? [b.readUInt32BE(16), b.readUInt32BE(20)] : null; };
  t.ok('every manifest icon exists as a PNG of the stated size', mf.icons.length >= 3 && mf.icons.every(i => { const s = pngSize(i.src); return s && i.sizes === s[0] + 'x' + s[1]; }));
  t.ok('a maskable icon and an apple touch icon exist', mf.icons.some(i => i.purpose === 'maskable') && !!pngSize('icons/apple-touch-icon.png'));
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8'); const dep = fs.readFileSync(path.join(root, '.github/workflows/deploy.yml'), 'utf8');
  t.ok('index.html links the manifest and the deploy step copies sw.js, the manifest and icons', /rel="manifest" href="manifest\.webmanifest"/.test(html) && ['sw.js', 'manifest.webmanifest', 'icons'].every(f => dep.includes(f)));
  // Use the actual install URL without a preview flag or a pre-existing plan.
  {
    const mobile = await qa.browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const tab = await mobile.newPage();
    await tab.route(/workers\.dev|youtube|googleapis|firebase|gstatic/, r => r.abort());
    const start = new URL(mf.start_url, qa.url).href;
    await tab.goto(start);
    await tab.evaluate(() => navigator.serviceWorker.ready);
    await mobile.setOffline(true);
    await tab.reload();
    t.ok('installed start URL shows the default Meadow artwork, logo and fonts offline', await tab.evaluate(async () => {
      await document.fonts.ready;
      const logo = document.querySelector('.brand img');
      return !!document.querySelector('.md-books') && logo && logo.naturalWidth > 0 &&
        ['Poppins','Nunito'].every(name => [...document.fonts].some(f => f.family === name && f.status === 'loaded'));
    }));
    t.ok('welcome keeps its own landscape', await tab.evaluate(() =>
      !getComputedStyle(document.body,'::before').backgroundImage.includes('meadow-hills.svg')));
    await tab.getByText('Try a sample plan',{exact:true}).click();
    await tab.locator('.d2-hero').getByRole('button',{name:'Edit',exact:true}).click();
    t.ok('both background images decode offline on Edit plan', await tab.evaluate(async () => {
      const bg = getComputedStyle(document.body,'::before').backgroundImage;
      return (await Promise.all(['meadow-hills.svg','meadow-sky.svg'].map(async file => {
        const image = new Image();
        image.src = 'icons/' + file;
        await image.decode();
        return bg.includes(file) && image.naturalWidth > 0;
      }))).every(Boolean);
    }));
    await mobile.close();
  }
  // ONE online visit is enough: go offline right after the worker is ready (no second online load) and the app still opens
  { const c1 = await qa.browser.newContext({ viewport: { width: 800, height: 900 } }); const q = await c1.newPage();
    await q.route(/workers\.dev|youtube|googleapis|firebase|gstatic/, r => r.abort());
    await q.addInitScript(s => { if (!localStorage.getItem('studyHallDemo_v1')) localStorage.setItem('studyHallDemo_v1', JSON.stringify(s)); }, Q.fullState());
    await q.goto(qa.url); await q.waitForFunction(() => typeof state !== 'undefined'); await q.evaluate(() => navigator.serviceWorker.ready); await q.waitForTimeout(300);
    await c1.setOffline(true); let opened = true; try { await q.reload(); await q.waitForFunction(() => typeof state !== 'undefined' && document.querySelector('#app').children.length > 0, null, { timeout: 8000 }); } catch (e) { opened = false; }
    t.ok('after ONE online visit the app opens offline with the saved plans', opened && await q.evaluate(() => state.subjects.length) === 2);
    await c1.close(); }
  // online first visit registers the worker; reload while offline still shows the app and the saved plan
  const ctx = await qa.browser.newContext({ viewport: { width: 800, height: 900 } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route(/workers\.dev|youtube|googleapis|firebase|gstatic/, r => r.abort());
  await p.addInitScript(s => { if (!localStorage.getItem('studyHallDemo_v1')) localStorage.setItem('studyHallDemo_v1', JSON.stringify(s)); }, Q.fullState());
  await p.goto(qa.url); await p.waitForFunction(() => typeof state !== 'undefined' && document.querySelector('#app').children.length > 0);
  await p.evaluate(() => navigator.serviceWorker.ready); await p.reload(); await p.waitForFunction(() => navigator.serviceWorker.controller);
  t.ok('the service worker is registered and controls the page', await p.evaluate(() => !!navigator.serviceWorker.controller));
  await p.reload(); await p.waitForTimeout(500); // second online load fills the cache with every file the page needs
  const names = await p.evaluate(async () => (await caches.keys())); t.ok('one versioned cache is created', names.length === 1 && /^studyhall-/.test(names[0]), names.join(','));
  await ctx.setOffline(true); await p.reload(); await p.waitForFunction(() => typeof state !== 'undefined' && document.querySelector('#app').children.length > 0, null, { timeout: 8000 });
  t.ok('offline: the app reloads and the saved plans are still there', await p.evaluate(() => state.subjects.length) === 2 && (await p.evaluate(() => document.body.innerText)).includes('Biology'));
  await ctx.setOffline(false);
  // flag off: the worker and its caches are removed
  await p.goto(qa.url + '?flag=pwa:off'); await p.waitForFunction(() => typeof state !== 'undefined'); await p.waitForTimeout(800);
  const left = await p.evaluate(async () => ({ regs: (await navigator.serviceWorker.getRegistrations()).length, caches: (await caches.keys()).filter(k => k.indexOf('studyhall-') === 0).length }));
  t.ok('flag off: the worker is unregistered and its caches deleted', left.regs === 0 && left.caches === 0, JSON.stringify(left));
  await p.evaluate(() => localStorage.removeItem('studyHallDemo_flags'));
  // storage persistence request and the install hint (flag installHint, off by default). Neither may touch saved plans.
  { const ph = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
    const stub = () => { window.__persist = 0; try { Object.defineProperty(navigator, 'storage', { value: { persisted: () => Promise.resolve(false), persist: () => { window.__persist++; return Promise.resolve(true); } }, configurable: true }); } catch (e) {} };
    let q = await qa.newPage('', Q.fullState(), ph); await q.addInitScript(stub); await q.reload(); await q.waitForFunction(() => typeof state !== 'undefined' && document.querySelector('#app').children.length > 0); await q.waitForTimeout(500);
    t.ok('with plans, the browser is asked once to keep the data safe', await q.evaluate(() => window.__persist) >= 1);
    t.ok('the install hint is off by default', await q.evaluate(() => !document.querySelector('[aria-label="Install the app"]')));
    const before = await q.evaluate(() => JSON.stringify(state.subjects.map(x => [x.id, x.name, x.topics.length]))); await q.context().close();
    q = await qa.newPage('?flag=installHint:on', Q.fullState(), ph); await q.waitForTimeout(300);
    t.ok('flag on, on a phone in a browser tab: the hint shows with a Not now button', await q.evaluate(() => !!document.querySelector('[aria-label="Install the app"]') && /Not now/.test(document.querySelector('[aria-label="Install the app"]').innerText)));
    await q.click('text=Not now'); await q.waitForTimeout(200);
    t.ok('Not now hides it and it stays hidden after a reload', await q.evaluate(() => !document.querySelector('[aria-label="Install the app"]')) && (await q.reload(), await q.waitForFunction(() => typeof state !== 'undefined' && document.querySelector('#app').children.length > 0), await q.evaluate(() => !document.querySelector('[aria-label="Install the app"]'))));
    t.ok('saved plans are untouched by either', await q.evaluate(() => JSON.stringify(state.subjects.map(x => [x.id, x.name, x.topics.length]))) === before); await q.context().close();
    const d = await qa.newPage('?flag=installHint:on', Q.emptyState ? Q.fullState() : Q.fullState(), { viewport: { width: 1000, height: 800 } }); await d.waitForTimeout(300);
    t.ok('flag on, on a desktop (mouse): no install hint', await d.evaluate(() => !document.querySelector('[aria-label="Install the app"]'))); await d.context().close(); }
  t.ok('no page errors', errs.length === 0, errs.join(' | '));
  await ctx.close(); await qa.stop(); process.exit(t.done());
})();
