#!/usr/bin/env node
// Saving to the account without a button (2026-12-26): it happens by itself, a failed save is tried again, and signing out never loses work. A FAKE Firebase, nothing reaches Google.
// Run: NODE_PATH=$(npm root -g) node tests/autosave.e2e.js [index.html]     ONLY=word runs the parts with that word in their name
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs'); const http = require('http');
const S = require('../sync.js'); const { fakeFirebase } = require('./lib/fake-firebase');
const indexPath = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')), root = path.dirname(indexPath);
const server = http.createServer((req, res) => { const f = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(root + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
let pass = 0, fail = 0; const ok = (n, c, d) => { if (c) { pass++; console.log('PASS ' + n); } else { fail++; console.log('FAIL ' + n + (d !== undefined ? '  [' + d + ']' : '')); } };

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const PAGE = 'http://127.0.0.1:' + server.address().port + '/' + path.basename(indexPath);
  const browser = await chromium.launch(), errs = [], only = process.env.ONLY, tasks = [];
  const part = (name, fn) => { if (!only || name.includes(only)) tasks.push((async () => { try { await fn(); } catch (e) { ok(name + ': ran to the end', false, String(e).slice(0, 400)); } })()); };
  const start = async ({ shared, verified = true, seed, cloud, clock } = {}) => {
    const srv = fakeFirebase(); srv.users.ann = { uid: 'ann', email: 'ann@example.com', pw: 'pw-123456', verified };
    if (cloud) srv.docs.ann = { blob: await S.encode({ state: { subjects: [plan('c1', cloud)], quickTasks: [], assignments: [], activity: {}, settings: {}, logged: {} }, meta: { t: 1, s: {} } }), t: '2026-12-01T00:00:00Z' };
    const c = await browser.newContext({ viewport: { width: 900, height: 900 } }); await srv.attach(c); c.setDefaultTimeout(20000);
    const p = await c.newPage(); p.on('pageerror', e => errs.push(String(e))); if (clock) await p.clock.install();
    await p.goto(PAGE); await p.click('#navSet');
    await p.fill('#acctEmail', 'ann@example.com'); await p.fill('#acctPw', 'pw-123456'); if (shared) await p.check('#acctShared'); await p.click('button:text-is("Sign in")');
    if (seed) await p.evaluate(s => { state.subjects.push(s); save(); }, seed);
    return { srv, p, c };
  };
  const plan = (id, name) => ({ id, name, topics: [], schedule: {}, cards: [], materials: [], topicMeta: {} });
  const saved = p => p.waitForSelector('text=Saved to your account just now'), add = (p, id) => p.evaluate(x => { state.quickTasks.push({ id: x, text: x, done: false }); save(); }, id);
  const inCloud = async srv => srv.docs.ann ? JSON.stringify((await S.decode(srv.docs.ann.blob)).state) : ''; const until = async (f, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { if (await f()) return true; await new Promise(r => setTimeout(r, 50)); } return false; };
  const card = p => p.locator('#acctCard').innerText(), press = (p, t) => p.click('#acctCard button:text-is("' + t + '")'), count = (p, t) => p.locator('#acctCard button:text-is("' + t + '")').count();

  part('no button', async () => {
    const { srv, p, c } = await start({ clock: true }); await saved(p);
    const said = await card(p); ok('the account card has no Sync button and says plans save by themselves', await count(p, 'Sync now') === 0 && /save to your account by themselves/.test(said) && !/sync/i.test(said), said);
    await add(p, 'typed'); await p.clock.runFor(61000); ok('a change reaches the account by itself within about a minute', await until(async () => (await inCloud(srv)).includes('typed')));
    await c.close();
  });
  part('retry', async () => {
    const { srv, p, c } = await start({ clock: true }); await saved(p); srv.quota = true; await add(p, 'waiting'); await p.clock.runFor(61000); await p.waitForSelector('text=free limit reached');
    ok('a save that failed says the plans are safe here and that it keeps trying', /safe on this device and we will keep trying/.test(await card(p)));
    const hits = () => srv.hits.filter(h => /^GET .*users\/ann/.test(h)).length; let was = hits(); await p.clock.runFor(31000); ok('it is tried again after half a minute, without a new change', await until(() => hits() > was));
    await p.waitForTimeout(200); was = hits(); await p.clock.runFor(31000); await p.waitForTimeout(300); ok('and then less often', hits() === was, hits() - was);
    srv.quota = false; await p.clock.runFor(31000); ok('once the account answers again the change is saved, still without a button', await until(async () => (await inCloud(srv)).includes('waiting')));
    await saved(p); await c.close();
  });
  part('online', async () => {
    const { srv, p, c } = await start(); await saved(p); await c.setOffline(true); await add(p, 'train'); await c.setOffline(false);
    ok('coming back online saves right away', await until(async () => (await inCloud(srv)).includes('train'))); await c.close();
  });
  part('sign out waits', async () => {
    const { srv, p, c } = await start({ shared: true }); await saved(p); await add(p, 'last'); await press(p, 'Sign out'); await p.waitForSelector('#acctEmail');
    ok('signing out on a shared computer saves the last change first', (await inCloud(srv)).includes('last') && !await p.evaluate(() => Object.keys(sessionStorage).some(k => /acct/.test(k)))); await c.close();
  });
  part('try again', async () => {
    const { srv, p, c } = await start({ shared: true }); await saved(p); srv.quota = true; await add(p, 'stuck'); await press(p, 'Sign out'); await p.waitForSelector('text=Sign out anyway');
    ok('a sign-out that cannot save asks, and offers to try again, to stay, or to go anyway', await count(p, 'Try again') === 1 && await count(p, 'Stay signed in') === 1 && /Check your connection and try again/.test(await card(p)), await card(p));
    await press(p, 'Try again'); await p.waitForTimeout(400); ok('trying again while it still fails asks again and keeps the work', await until(async () => await count(p, 'Sign out anyway') === 1) && await p.evaluate(() => state.quickTasks.some(q => q.id === 'stuck')));
    await press(p, 'Stay signed in'); ok('staying takes the question away and keeps the work', await count(p, 'Sign out anyway') === 0 && await p.evaluate(() => StudyHallAccounts.active() && state.quickTasks.some(q => q.id === 'stuck')));
    await press(p, 'Sign out'); await p.waitForSelector('text=Sign out anyway'); srv.quota = false; await press(p, 'Try again'); await p.waitForSelector('#acctEmail');
    ok('trying again once the account answers saves the work and signs out', (await inCloud(srv)).includes('stuck')); await c.close();
  });
  part('unconfirmed', async () => {
    const { srv, p, c } = await start({ shared: true, verified: false }); await p.waitForSelector('text=I have verified my email'); await add(p, 'mine'); await press(p, 'Sign out'); await p.waitForSelector('text=Sign out anyway');
    ok('with an unconfirmed email the warning says why, and does not offer a retry that cannot work', /your email is not confirmed/.test(await card(p)) && await count(p, 'Try again') === 0, await card(p));
    await press(p, 'Stay signed in'); ok('and staying leads back to confirming the email', await count(p, 'I have verified my email') === 1 && await p.evaluate(() => state.quickTasks.length === 1)); await c.close(); ok('nothing was uploaded for it', !srv.docs.ann);
  });
  part('question open', async () => {
    const { srv, p, c } = await start({ shared: true, verified: false }); await p.waitForSelector('text=I have verified my email'); await p.evaluate(s => { state.subjects.push(s); save(); }, plan('m1', 'Mine'));
    srv.docs.ann = { blob: await S.encode({ state: { subjects: [plan('c1', 'Cloud')], quickTasks: [], assignments: [], activity: {}, settings: {}, logged: {} }, meta: { t: 1, s: {} } }), t: '2026-12-01T00:00:00Z' }; const before = srv.docs.ann.blob;
    srv.verify('ann@example.com'); await p.evaluate(() => StudyHallAccounts.act('verified')); await p.waitForSelector('text=Combine both');
    await p.evaluate(() => window.dispatchEvent(new Event('online'))); await p.waitForTimeout(400); ok('coming online uploads nothing while the combine question is open', srv.docs.ann.blob === before && await count(p, 'Combine both (recommended)') === 1);
    await press(p, 'Sign out'); await p.waitForSelector('text=Sign out anyway'); ok('signing out then says there is a question to answer first', /question about your plans to answer/.test(await card(p)) && srv.docs.ann.blob === before);
    await press(p, 'Stay signed in'); await press(p, 'Combine both (recommended)'); ok('staying brings the question back, and combining keeps both', await until(async () => { const t = await inCloud(srv); return t.includes('Mine') && t.includes('Cloud'); })); await c.close();
  });
  await Promise.all(tasks); ok('no page errors', errs.length === 0, errs.join(' | '));
  await browser.close(); server.close(); console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
