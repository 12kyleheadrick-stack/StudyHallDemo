// The Canvas-style day list (flag listDay). Run: NODE_PATH=$(npm root -g) node tests/listday.e2e.js [index.html]
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs'); const http = require('http');
const indexPath = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')); const root = path.dirname(indexPath);
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const srv = http.createServer((req, res) => { const f = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f)); });
let pass = 0, fail = 0; const ok = (n, c, d) => { if (c) { pass++; console.log('PASS ' + n); } else { fail++; console.log('FAIL ' + n + (d !== undefined ? '  [' + d + ']' : '')); } };
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const U = 'http://127.0.0.1:' + srv.address().port + '/index.html';
  const b = await chromium.launch(); const errs = [];
  const mk = async (qs, vp) => { const ctx = await b.newContext({ viewport: vp || { width: 1400, height: 900 } }); const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.route(/workers\.dev|youtube/, r => r.abort());
    await p.goto(U + (qs || '')); await p.evaluate(() => { goAdd(); draft.name = 'Algebra'; draft.topicsPerDay = 2; draft.topics = ['Graphing lines', 'Order of operations', 'Exponents']; savePlan(); go('dashboard'); }); await p.evaluate(() => openSubject(state.subjects[0].id)); await p.waitForTimeout(300); return p; };
  let p = await mk('?flag=listDay:on');
  ok('on: the list layout is used', await p.evaluate(() => document.documentElement.classList.contains('list-day') && !!document.querySelector('.day-ld')));
  ok('on: teal is the default color', await p.evaluate(() => document.documentElement.classList.contains('sdpal-b')));
  const n = await p.evaluate(() => [document.querySelectorAll('.day-ld article.tc .act').length, document.querySelectorAll('.day-ld .act .ld-go').length]);
  ok('on: every activity row has its own Start', n[0] > 0 && n[0] === n[1], JSON.stringify(n));
  await p.evaluate(() => document.querySelector('.ld-tog').click()); await p.waitForTimeout(200);
  ok('collapsing a day hides its topics', await p.evaluate(() => document.querySelector('.day-ld.day-shut') && !document.querySelector('.day-ld.day-shut article.tc')));
  await p.evaluate(() => document.querySelector('.ld-tog').click()); await p.waitForTimeout(200);
  ok('opening it again shows them', await p.evaluate(() => !!document.querySelector('.day-ld:not(.day-shut) article.tc')));
  const w = await p.evaluate(() => document.querySelector('.day-ld').getBoundingClientRect().width); ok('desktop: the list uses the wide screen', w > 1200, w);
  await p.evaluate(() => { const a = document.querySelector('.day-ld .act'); a.click(); }); await p.waitForTimeout(200);
  ok('Start opens the topic', await p.evaluate(() => state.view === 'topic'));
  await p.close();
  p = await mk('?flag=listDay:off'); ok('off: the old layout is untouched', await p.evaluate(() => !document.documentElement.classList.contains('list-day') && !document.querySelector('.day-ld') && !document.querySelector('.ld-go')));
  ok('no script errors', errs.length === 0, errs.join(' | '));
  await b.close(); srv.close(); console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
})();
