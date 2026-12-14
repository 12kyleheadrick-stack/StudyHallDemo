#!/usr/bin/env node
// Screenshot sweep: every screen x theme x light/dark x screen size x empty/full data, with horizontal-scroll and console checks.
// Usage: NODE_PATH=$(npm root -g) node qa/sweep.js [--out DIR] [--themes a,b] [--sizes a,b] [--screens a,b] [--tones light,dark] [--data empty,full] [index.html]
// Save a "before" set, make changes, save an "after" set with a different --out, then compare the folders (qa/compare.js).
// Files are named <screen>__<theme>__<tone>__<size>__<data>.png. Writes manifest.json with problems found (overflow, errors). Test data only.
const path = require('path'); const fs = require('fs'); const Q = require('../tests/lib/qa');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; }; const list = (k, all) => { const v = arg(k); return v ? v.split(',') : all; };
const out = arg('out', '/tmp/qa-shots/' + new Date().toISOString().slice(0, 10) + '/before');
const idx = process.argv.slice(2).filter((a, i, A) => /\.html$/.test(a) && A[i - 1] !== '--out')[0];
const themes = list('themes', Q.THEMES), sizes = list('sizes', Object.keys(Q.SIZES)), tones = list('tones', ['light', 'dark']), datas = list('data', ['empty', 'full']);
const screens = Q.SCREENS.filter(s => !arg('screens') || arg('screens').split(',').includes(s[0]));
(async () => {
  fs.mkdirSync(out, { recursive: true }); const qa = await Q.start(idx); const problems = []; let n = 0;
  for (const data of datas) for (const tone of tones) for (const theme of themes) {
    const seed = data === 'full' ? Q.fullState() : Q.emptyState(); seed.settings.theme = theme; seed.settings.themeMode = tone;
    for (const size of sizes) {
      const [w, h] = Q.SIZES[size]; const p = await qa.newPage('', seed, { viewport: { width: w, height: h }, colorScheme: tone, hasTouch: /phone/.test(size) }); if (data === 'full') await qa.prime(p);
      for (const [name, expr] of screens) {
        if (data === 'empty' && /^(subject|topic)/.test(name)) continue;
        try { await qa.reachScreen(p, expr); } catch (e) { problems.push({ screen: name, theme, tone, size, data, issue: 'could not open: ' + e.message.slice(0, 120) }); continue; }
        const over = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth); if (over > 1) problems.push({ screen: name, theme, tone, size, data, issue: 'horizontal scroll by ' + over + 'px' });
        await p.screenshot({ fullPage: true, path: path.join(out, [name, theme, tone, size, data].join('__') + '.png') }); n++;
      }
      await p.context().close();
    }
  }
  fs.writeFileSync(path.join(out, 'manifest.json'), JSON.stringify({ date: new Date().toISOString(), screenshots: n, problems, consoleErrors: [...new Set(qa.errors)] }, null, 2));
  console.log(`${n} screenshots in ${out}; ${problems.length} layout problems; ${new Set(qa.errors).size} distinct console errors`); problems.slice(0, 20).forEach(x => console.log(' ', JSON.stringify(x)));
  await qa.stop();
})();
