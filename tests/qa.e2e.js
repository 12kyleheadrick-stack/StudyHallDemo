#!/usr/bin/env node
// Smoke test for the QA sweep tooling: a small sweep (2 themes x 2 tones x 2 sizes, empty and full data) must open every screen,
// have no horizontal scroll and no console errors. The full sweep (qa/sweep.js) is run on demand and weekly, not on every PR.
// Run: NODE_PATH=$(npm root -g) node tests/qa.e2e.js [index.html]
const Q = require('./lib/qa'); const t = Q.counter();
(async () => {
  const qa = await Q.start(process.argv[2]); let opened = 0;
  t.ok('twenty themes are listed in the sweep', Q.THEMES.length === 20 && Q.SCREENS.length >= 9 && Object.keys(Q.SIZES).length === 5);
  for (const data of ['empty', 'full']) for (const tone of ['light', 'dark']) for (const theme of ['studyhall', 'paper']) for (const size of ['phone-small', 'desktop']) {
    const seed = data === 'full' ? Q.fullState() : Q.emptyState(); seed.settings.theme = theme; seed.settings.themeMode = tone; const [w, h] = Q.SIZES[size];
    const p = await qa.newPage('', seed, { viewport: { width: w, height: h }, colorScheme: tone }); if (data === 'full') await qa.prime(p);
    for (const [name, expr] of Q.SCREENS) {
      if (data === 'empty' && /^(subject|topic)/.test(name)) continue;
      let err = null; try { await qa.reachScreen(p, expr); } catch (e) { err = e.message.slice(0, 80); }
      const over = err ? 0 : await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      t.ok(`${name} opens, no horizontal scroll (${data}/${theme}/${tone}/${size})`, !err && over <= 1, err || over + 'px'); if (!err) opened++;
    }
    await p.context().close();
  }
  t.ok('no console errors during the sweep', qa.errors.length === 0, qa.errors.slice(0, 3).join(' | '));
  await qa.stop(); process.exit(t.done());
})();
