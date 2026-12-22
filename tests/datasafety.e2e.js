#!/usr/bin/env node
// Saved-data safety: a student's plans must survive a full browser, damaged storage, two tabs and a restore, and a shared computer must keep nothing.
// The real app in a browser against a FAKE Firebase. Run: NODE_PATH=$(npm root -g) node tests/datasafety.e2e.js [index.html]
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs'); const http = require('http');
const { fakeFirebase } = require('./lib/fake-firebase'); const S = require('../sync.js');
const indexPath = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')), root = path.dirname(indexPath); let PAGE = '';
const server = http.createServer((req, res) => { const f = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
let pass = 0, fail = 0; const ok = (n, c, d) => { if (c) { pass++; console.log('PASS ' + n); } else { fail++; console.log('FAIL ' + n + (d !== undefined ? '  [' + d + ']' : '')); } };
const subj = (id, name) => ({ id, name, topics: ['T-' + name], schedule: {}, cards: [], materials: [], topicMeta: {}, endDate: '2099-01-30', difficulty: 'Moderate', mode: 'topics' });
const guest = (...s) => ({ subjects: s, quickTasks: [], settings: { themeColor: '#121214', autoAccent: true }, logged: {}, stopwatch: { elapsed: 0, loggedToday: 0, running: false, lastStart: 0 } });
const UID = 'u1', KEY = 'studyHallDemo_acct_u1';
const PNG = 'data:text/plain;base64,' + Buffer.from('secret essay').toString('base64');

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); PAGE = 'http://127.0.0.1:' + server.address().port + '/' + path.basename(indexPath);
  const browser = await chromium.launch(); const errs = [];
  const context = async srv => { const c = await browser.newContext({ viewport: { width: 900, height: 1000 }, serviceWorkers: 'block' }); await c.route(/workers\.dev/, r => r.abort()); if (srv) await srv.attach(c); return c; };
  const tab = async (c, q = '') => { const p = await c.newPage(); p.on('pageerror', e => errs.push(String(e))); await p.goto(PAGE + q); await p.waitForSelector('#navSet'); return p; };
  const names = p => p.evaluate(() => state.subjects.map(s => s.name).sort().join());
  /* a verified account with these plans in the cloud, and its owner signed in on a new device */
  const cloud = async (srv, ...plans) => { srv.users[UID] = { uid: UID, email: 'a@b.co', pw: 'pw-123456', verified: true }; srv.docs[UID] = { blob: await S.encode({ state: guest(...plans), meta: { t: 1, s: {} } }), t: '2026-12-13T00:00:00Z' }; };
  const inCloud = async srv => (await S.decode(srv.docs[UID].blob)).state.subjects.map(s => s.name).sort().join();
  const signIn = async (p, shared) => { await p.click('#navSet'); await p.fill('#acctEmail', 'a@b.co'); await p.fill('#acctPw', 'pw-123456'); if (shared) await p.check('#acctShared'); await p.click('button:text-is("Sign in")'); };
  const synced = async p => { await p.evaluate(() => StudyHallAccounts.act('sync')); await p.waitForTimeout(100); };
  const only = process.env.ONLY; const part = async (name, fn) => { if (only && !name.includes(only)) return; try { await fn(); } catch (e) { ok(name + ': ran to the end', false, String(e).slice(0, 300)); } };

  // ---- 1. sync never mistakes missing local data for deletions
  await part('full', async () => {
    const srv = fakeFirebase(); await cloud(srv, subj('p1', 'Biology'), subj('p2', 'Chemistry')); const c = await context(srv); const p = await tab(c);
    /* a browser with no room for the plans: writing the account's plans fails, everything else works */
    await c.addInitScript(k => { if (window.__room) return; const set = Storage.prototype.setItem; Storage.prototype.setItem = function (a, b) { if (a === k && !sessionStorage.getItem('__room') && String(b).includes('Biology')) throw new DOMException('full', 'QuotaExceededError'); return set.call(this, a, b); }; }, KEY);
    await p.reload(); await p.waitForSelector('#navSet'); await signIn(p); await p.waitForFunction(() => state.subjects.length === 2);
    ok('full browser: the plans still show', await names(p) === 'Biology,Chemistry');
    await p.reload(); await p.waitForSelector('#navSet'); await p.waitForTimeout(2200); await synced(p);
    ok('full browser: a reload does not delete the plans from the account', await inCloud(srv) === 'Biology,Chemistry', await inCloud(srv));
    ok('full browser: the plans come back', await names(p) === 'Biology,Chemistry', await names(p)); await c.close();
  });
  for (const [what, bad] of [['cut-off text', '{"subjects":[{"id":"p1"'], ['missing', null], ['not a plan list', '{"subjects":"x"}'], ['null', 'null']]) await part('damaged', async () => {
    const srv = fakeFirebase(); await cloud(srv, subj('p1', 'Biology'), subj('p2', 'Chemistry')); const c = await context(srv); const p = await tab(c); await signIn(p); await p.waitForFunction(() => state.subjects.length === 2); await p.waitForTimeout(300);
    await p.evaluate(([k, b]) => { b === null ? localStorage.removeItem(k) : localStorage.setItem(k, b); }, [KEY, bad]);
    await p.reload(); await p.waitForSelector('#navSet'); await p.waitForTimeout(2200);
    ok('damaged account copy (' + what + '): the account keeps every plan', await inCloud(srv) === 'Biology,Chemistry', await inCloud(srv));
    ok('damaged account copy (' + what + '): the plans come back on this device', await names(p) === 'Biology,Chemistry', await names(p)); await c.close();
  });
  await part('deleting', async () => {
    const srv = fakeFirebase(); await cloud(srv, subj('p1', 'Biology'), subj('p2', 'Chemistry')); const c = await context(srv); const p = await tab(c); await signIn(p); await p.waitForFunction(() => state.subjects.length === 2); await p.waitForTimeout(300);
    await p.evaluate(() => doDelete('p1')); await synced(p);
    ok('a plan the student really deletes is still deleted from the account', await inCloud(srv) === 'Chemistry', await inCloud(srv)); await c.close();
  });
  await part('account copy only', async () => {
    const srv = fakeFirebase(); await cloud(srv, subj('p1', 'Biology'), subj('p2', 'Chemistry')); const c = await context(srv); const p = await tab(c);
    await p.evaluate(s => { localStorage.setItem('studyHallDemo_v1', s); }, JSON.stringify(guest(subj('g1', 'Guest plan')))); await p.reload(); await p.waitForSelector('#navSet');
    await signIn(p); await p.click('text=Add my plans'); await p.waitForSelector('text=Use my account copy only');
    await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await p.waitForTimeout(400);
    ok('while the student chooses, nothing is combined in the background', await inCloud(srv) === 'Biology,Chemistry', await inCloud(srv));
    srv.quota = true; await p.click('text=Use my account copy only'); await p.waitForSelector('text=Syncing is paused');
    ok('"Use my account copy only" without a connection to the account changes nothing and asks again', await names(p) === 'Guest plan' && await p.evaluate(k => localStorage.getItem(k).includes('Guest plan'), KEY) && await p.locator('text=Use my account copy only').count() === 1, await names(p)); srv.quota = false;
    /* the worst case: a base is there all the same */
    await p.evaluate(b => localStorage.setItem('studyHallDemo_acct_u1_base', b), JSON.stringify({ v: 2, state: S.syncable(guest(subj('p1', 'Biology'), subj('p2', 'Chemistry'))), meta: { t: 1, s: {} } }));
    await p.click('text=Use my account copy only'); await p.waitForFunction(() => state.subjects.length === 2, null, { timeout: 4000 }).catch(() => {});
    ok('"Use my account copy only" keeps every plan in the account and shows them', await inCloud(srv) === 'Biology,Chemistry' && await names(p) === 'Biology,Chemistry', await inCloud(srv) + ' / ' + await names(p)); await c.close();
  });
  await part('old base', async () => {
    const srv = fakeFirebase(); await cloud(srv, subj('p1', 'Biology'), subj('p2', 'Chemistry')); const c = await context(srv); const p = await tab(c); await signIn(p); await p.waitForFunction(() => state.subjects.length === 2); await p.waitForTimeout(300);
    await p.evaluate(([k, s]) => { const b = JSON.parse(localStorage.getItem(k + '_base')); delete b.v; localStorage.setItem(k + '_base', JSON.stringify(b)); localStorage.setItem(k, s); }, [KEY, JSON.stringify(guest(subj('p2', 'Chemistry')))]);
    await p.reload(); await p.waitForSelector('#navSet'); await p.waitForTimeout(2200);
    ok('a browser that lost a plan to the old bug gets it back', await inCloud(srv) === 'Biology,Chemistry' && await names(p) === 'Biology,Chemistry', await inCloud(srv));
    await p.evaluate(() => { doDelete('p1'); doDelete('p2'); }); await p.reload(); await p.waitForSelector('#navSet'); await p.waitForTimeout(2200);
    ok('deleting every plan and reloading before it synced still deletes it', await inCloud(srv) === '', await inCloud(srv)); await c.close();
  });
  await part('full session', async () => {
    const srv = fakeFirebase(); await cloud(srv, subj('p1', 'Biology'), subj('p2', 'Chemistry')); const c = await context(srv);
    await c.addInitScript(k => { const set = Storage.prototype.setItem; Storage.prototype.setItem = function (a, b) { if (a === k && String(b).includes('Biology')) throw new DOMException('full', 'QuotaExceededError'); return set.call(this, a, b); }; }, KEY);
    const p = await tab(c); await signIn(p); await p.waitForFunction(() => state.subjects.length === 2); await p.waitForTimeout(300); await synced(p); /* the app fills in missing fields of the test plans; let that settle */
    const env = await S.decode(srv.docs[UID].blob); env.state.subjects = [Object.assign(env.state.subjects.find(s => s.id === 'p1'), { name: 'Biology edited on the phone' })]; env.meta = { t: 5, s: { p1: 5 } }; srv.docs[UID] = { blob: await S.encode(env), t: '2026-12-14T00:00:00Z' };
    await synced(p); ok('full browser: an edit and a deletion from the phone are kept while the page stays open', await inCloud(srv) === 'Biology edited on the phone' && await names(p) === 'Biology edited on the phone', await inCloud(srv)); await c.close();
  });
  await part('tabs', async () => {
    const srv = fakeFirebase(); await cloud(srv, subj('p1', 'Biology')); const c = await context(srv); const a = await tab(c); await signIn(a); await a.waitForFunction(() => state.subjects.length === 1); await a.waitForTimeout(300);
    const b = await tab(c); await b.waitForTimeout(1800);
    /* another device adds a plan; tab A picks it up; tab B is asleep, so it never hears about it, and then syncs its own change */
    await b.evaluate(() => { window.addEventListener('storage', e => e.stopImmediatePropagation(), true); window.removeEventListener('storage', onOtherTab); });
    const env = await S.decode(srv.docs[UID].blob); env.state.subjects.push(subj('p9', 'From phone')); srv.docs[UID] = { blob: await S.encode(env), t: '2026-12-14T00:00:00Z' };
    await synced(a); ok('two tabs: the first tab gets the plan from the phone', (await names(a)).includes('From phone'));
    await synced(b); ok('two tabs: a tab that slept through it does not delete it', (await inCloud(srv)).includes('From phone'), await inCloud(srv));
    ok('two tabs: and shows it', (await names(b)).includes('From phone'), await names(b)); await c.close();
  });
  await browser.close(); server.close();
  ok('no page errors', errs.length === 0, errs.join(' | '));
  console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
