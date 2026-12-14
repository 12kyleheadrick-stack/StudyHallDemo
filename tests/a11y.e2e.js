#!/usr/bin/env node
// Accessibility checks with axe-core (WCAG 2.0/2.1/2.2 A and AA rules) on every screen, in light and dark, across all 20 themes.
// axe-core is TEST-ONLY: it is installed with `npm i -g axe-core` (like Playwright), injected into the page by this script, and never shipped.
// Known, already-reported problems live in qa/a11y-known.json as "rule|screen" so new problems fail the test but old ones do not block unrelated PRs.
// Fixing a known problem? Remove its line. A line that no longer matches anything fails the test (keeps the list honest).
// Run: NODE_PATH=$(npm root -g) node tests/a11y.e2e.js [index.html] [--all-themes] [--update-known]   (default: 3 themes; --all-themes: all 20)
const fs = require('fs'); const path = require('path'); const Q = require('./lib/qa'); const t = Q.counter();
const axeSrc = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const known = new Set(JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'qa', 'a11y-known.json'), 'utf8')).known);
const idx = process.argv.slice(2).find(a => /\.html$/.test(a)); const themes = process.argv.includes('--all-themes') ? Q.THEMES : ['studyhall', 'paper', 'graphite'];
(async () => {
  const qa = await Q.start(idx); const seen = new Set(); const fresh = new Map(); let runs = 0;
  for (const data of ['empty', 'full']) for (const tone of ['light', 'dark']) for (const theme of themes) {
    const seed = data === 'full' ? Q.fullState() : Q.emptyState(); seed.settings.theme = theme; seed.settings.themeMode = tone;
    const p = await qa.newPage('', seed, { viewport: { width: 1000, height: 900 }, colorScheme: tone }); if (data === 'full') await qa.prime(p); await p.evaluate(axeSrc);
    for (const [name, expr] of Q.SCREENS) {
      if (data === 'empty' && /^(subject|topic)/.test(name)) continue;
      await qa.reachScreen(p, expr);
      const r = await p.evaluate(async () => (await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } })).violations.map(v => ({ id: v.id, impact: v.impact, n: v.nodes.length, sample: v.nodes[0].target.join(' ') })));
      runs++;
      r.forEach(v => { const key = v.id + '|' + name; seen.add(key); if (!known.has(key) && !fresh.has(key)) fresh.set(key, `${v.id} (${v.impact}, ${v.n} elements, e.g. ${v.sample}) on ${name} [${data}/${theme}/${tone}]`); });
    }
    await p.context().close();
  }
  if (process.argv.includes('--update-known')) { fs.writeFileSync(path.join(__dirname, '..', 'qa', 'a11y-known.json'), JSON.stringify({ known: [...seen].sort() }, null, 2) + '\n'); console.log('wrote qa/a11y-known.json with ' + seen.size + ' entries'); }
  t.ok(`axe ran on ${runs} screen/theme/tone combinations`, runs >= 40);
  [...fresh.values()].forEach(m => t.ok('no new accessibility problem: ' + m, false));
  if (!fresh.size) t.ok('no new accessibility problems beyond qa/a11y-known.json', true);
  [...known].filter(k => !seen.has(k) && themes.length >= 3).forEach(k => t.ok('known problem is gone, remove it from qa/a11y-known.json: ' + k, false));
  t.ok('no console errors', qa.errors.length === 0, qa.errors.slice(0, 2).join(' | '));
  console.log('known (not blocking): ' + [...seen].filter(k => known.has(k)).length); await qa.stop(); process.exit(t.done());
})();
