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
  const part = (name, fn) => { if (!only || name.includes(only)) tasks.push(async () => { try { await fn(); } catch (e) { ok(name + ': ran to the end', false, String(e).slice(0, 400)); } }); };
  const start = async ({ shared, verified = true, seed, cloud, clock } = {}) => {
    const srv = fakeFirebase(); srv.users.ann = { uid: 'ann', email: 'ann@example.com', pw: 'pw-123456', verified };
    if (cloud) srv.docs.ann = { blob: await S.encode({ state: { subjects: [plan('c1', cloud)], quickTasks: [], assignments: [], activity: {}, settings: {}, logged: {} }, meta: { t: 1, s: {} } }), t: '2026-12-01T00:00:00Z' };
    const c = await browser.newContext({ viewport: { width: 900, height: 900 } }); /* These checks use the account card with its own form (flag profileMenu off, the way back). The saving code is the same; the new screens are in profile.e2e.js. */ await c.addInitScript(() => { try { const k = 'studyHallDemo_flags', f = JSON.parse(localStorage.getItem(k) || '{}'); if (!('profileMenu' in f)) { f.profileMenu = false; localStorage.setItem(k, JSON.stringify(f)); } } catch (e) {} }); await srv.attach(c); c.setDefaultTimeout(20000);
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
  /* found by the independent review, 2026-12-26 */
  const online = p => p.evaluate(() => window.dispatchEvent(new Event('online'))), minutes = async (p, n) => { for (let i = 0; i < n * 2; i++) { await p.clock.runFor(30000); await new Promise(r => setTimeout(r, 15)); } };
  const hold = async (p, method) => { let go, st, n = 0; const g = new Promise(r => { go = r; }), started = new Promise(r => { st = r; }); await p.route('**/documents/users/ann**', async r => { if (r.request().method() === method) { n++; st(); await g; } await r.fallback(); }); return { go, started, count: () => n }; };
  part('warning stays', async () => {
    const { srv, p, c } = await start({ shared: true, clock: true }); await saved(p); srv.quota = true; await add(p, 'w'); await press(p, 'Sign out'); await p.waitForSelector('text=sign out anyway and lose them'); await minutes(p, 1); await online(p); await p.waitForTimeout(300);
    ok('a failed save in the background does not replace the warning that work would be lost', /sign out anyway and lose them/.test(await card(p)) && !/safe on this device/.test(await card(p)), await card(p)); await press(p, 'Stay signed in'); ok('after staying it says that saving is paused', /free limit reached/.test(await card(p)), await card(p)); await c.close();
  });
  for (const answer of ['Combine both (recommended)', 'Use my account copy only']) part('answer under way', async () => {
    const { srv, p, c } = await start({ verified: false }); await p.waitForSelector('text=I have verified my email'); await p.evaluate(s => { state.subjects.push(s); save(); }, plan('m1', 'Mine')); srv.docs.ann = await phone('Cloud'); srv.verify('ann@example.com'); await p.evaluate(() => StudyHallAccounts.act('verified')); await p.waitForSelector('text=Combine both');
    const h = await hold(p, 'GET'); await press(p, answer); await h.started; await online(p); await p.waitForTimeout(200); ok('coming online while the answer is carried out starts no second save: ' + answer, h.count() === 1, h.count()); h.go(); await saved(p); ok('and the question does not come back', await count(p, 'Combine both (recommended)') === 0);
    await add(p, 'after'); await online(p); ok('and saving goes on', await until(async () => (await inCloud(srv)).includes('after')) && (await inCloud(srv)).includes('Mine') === /^Combine/.test(answer)); await c.close();
  });
  part('answer fails', async () => {
    const { srv, p, c } = await start({ verified: false }); await p.waitForSelector('text=I have verified my email'); await p.evaluate(s => { state.subjects.push(s); save(); }, plan('m1', 'Mine')); srv.docs.ann = await phone('Cloud'); srv.verify('ann@example.com'); await p.evaluate(() => StudyHallAccounts.act('verified')); await p.waitForSelector('text=Combine both'); srv.quota = true;
    await press(p, 'Combine both (recommended)'); await p.waitForSelector('text=free limit reached'); ok('combining that fails keeps the question and the plans', await count(p, 'Combine both (recommended)') === 1 && await p.evaluate(() => state.subjects.length === 1)); srv.quota = false; await press(p, 'Combine both (recommended)'); ok('and works when pressed again', await until(async () => { const t = await inCloud(srv); return t.includes('Mine') && t.includes('Cloud'); })); await c.close();
  });
  part('deletion', async () => {
    const { srv, p, c } = await start(); await saved(p); await add(p, 'x'); let fresh = 0; await p.route('**/accounts:lookup**', r => r.abort()); await p.reload(); await p.click('#navSet'); await p.waitForSelector('text=Offline or busy'); ok('while the account cannot be reached the card says so, not that plans save', await p.locator('#acctAuto').count() === 0);
    await p.unroute('**/accounts:lookup**'); let go; const g = new Promise(r => { go = r; }); await c.route('**/premium/cancel', async r => { await g; await r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*' }, body: '{"nothing":true}' }); }); p.on('request', r => { if (r.method() === 'PATCH') fresh++; });
    await press(p, 'Delete my account'); await press(p, 'Really delete my account and cloud data?'); await p.waitForSelector('text=Deleting your account'); await online(p); await p.waitForTimeout(600); ok('nothing uploads while the account is being deleted', fresh === 0 && /Deleting your account/.test(await card(p)), fresh); go(); await p.waitForSelector('text=were deleted'); ok('and the deletion goes through', !srv.users.ann && !srv.docs.ann); await c.close();
  });
  const phone = async name => ({ blob: await S.encode({ state: { subjects: [plan('c1', name)], quickTasks: [], assignments: [], activity: {}, settings: {}, logged: {} }, meta: { t: Date.now() + 1000, s: { c1: Date.now() + 1000 } } }), t: '2026-12-02T00:00:00Z' }), names1 = p => p.evaluate(() => state.subjects.map(s => s.name).join());
  part('other device, open tab', async () => {
    const { srv, p, c } = await start({ cloud: 'Old', clock: true }); await saved(p); await minutes(p, 2); srv.docs.ann = await phone('FromPhone'); await minutes(p, 7); ok('a tab that stays open gets the change from another device by itself', await until(async () => await names1(p) === 'FromPhone'), await names1(p));
    await minutes(p, 32); await p.waitForTimeout(1500); /* a last question from before the half hour may still be on its way */ const n = srv.hits.length; await minutes(p, 20); ok('but it stops asking when nobody has touched it for half an hour', srv.hits.length === n, srv.hits.length - n); srv.docs.ann = await phone('Later'); await p.keyboard.press('Shift'); ok('and asks again at the next touch', await until(async () => await names1(p) === 'Later')); await c.close();
  });
  part('other device, quick return', async () => {
    const { srv, p, c } = await start({ cloud: 'Old', clock: true }); await saved(p); await minutes(p, 2); const hide = h => p.evaluate(x => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => x }); document.dispatchEvent(new Event('visibilitychange')); }, h);
    await hide(true); await p.waitForTimeout(200); srv.docs.ann = await phone('FromPhone'); await hide(false); await minutes(p, 1.5); ok('coming back to the tab within a minute gets the change once the minute is up', await until(async () => await names1(p) === 'FromPhone'), await names1(p)); await c.close();
  });
  part('steady edits', async () => {
    const { srv, p, c } = await start({ clock: true }); await saved(p); await minutes(p, 2); for (let i = 0; i < 6; i++) { await add(p, 'e' + i); await p.clock.runFor(45000); await p.waitForTimeout(20); } ok('a student who keeps making changes is saved within a few minutes too', await until(async () => (await inCloud(srv)).includes('e1'), 3000)); await c.close();
  });
  part('stay cancels', async () => {
    const { srv, p, c } = await start({ shared: true, clock: true }); await saved(p); await add(p, 'w'); const h = await hold(p, 'GET'); await press(p, 'Sign out'); await h.started; await p.clock.runFor(5000); await press(p, 'Sign out'); await p.clock.runFor(16000); await p.waitForSelector('text=Sign out anyway'); await press(p, 'Stay signed in'); h.go(); await p.waitForTimeout(500);
    ok('after "Stay signed in" a late answer does not sign the student out', await p.evaluate(() => StudyHallAccounts.active()) && await until(async () => (await inCloud(srv)).includes('w'))); await c.close();
  });
  part('quiet', async () => {
    const { p, c } = await start({ clock: true }); await saved(p); await minutes(p, 2); await p.evaluate(() => { state.view = 'dashboard'; render(); document.querySelector('#app').firstElementChild.dataset.mark = '1'; }); await minutes(p, 7); ok('a background save that brings nothing new does not redraw the page', await p.locator('#app [data-mark="1"]').count() === 1); await c.close();
  });

  /* a guest with a plan of their own; the request that sends the verification email can be cut off */
  const guestTab = async ({ noMail, clock, plans = [plan('g1', 'Biology')] } = {}) => {
    const srv = fakeFirebase(), c = await browser.newContext({ viewport: { width: 900, height: 900 } }); await c.addInitScript(() => { try { const k = 'studyHallDemo_flags', f = JSON.parse(localStorage.getItem(k) || '{}'); if (!('profileMenu' in f)) { f.profileMenu = false; localStorage.setItem(k, JSON.stringify(f)); } } catch (e) {} }); await srv.attach(c); c.setDefaultTimeout(20000); if (noMail) await c.route('**/accounts:sendOobCode**', r => c.__mail ? r.fallback() : r.abort());
    await c.addInitScript(s => { if (!localStorage.getItem('__seeded')) { localStorage.setItem('studyHallDemo_v1', JSON.stringify(s)); localStorage.setItem('__seeded', '1'); } }, { subjects: plans, quickTasks: [], settings: {}, logged: {}, stopwatch: { elapsed: 0, loggedToday: 0, running: false, lastStart: 0 } });
    const p = await c.newPage(); p.on('pageerror', e => errs.push(String(e))); if (clock) await p.clock.install(); await p.goto(PAGE); await p.click('#navSet'); await p.fill('#acctEmail', 'ann@example.com'); await p.fill('#acctPw', 'pw-123456'); return { srv, c, p };
  };
  const names = p => p.evaluate(() => state.subjects.map(s => s.name).sort().join()), stored = (p, k) => p.evaluate(x => localStorage.getItem(x) || '', k), focus = p => p.evaluate(() => window.dispatchEvent(new Event('focus')));
  part('email not sent', async () => {
    const { srv, c, p } = await guestTab({ noMail: true }); await p.check('#acctAge'); await press(p, 'Create account'); await p.waitForSelector('text=Add my plans'); ok('the verification email could not be sent: the guest plans are still only added after asking', !Object.keys(srv.docs).length);
    await press(p, 'Start with my account only'); await p.waitForSelector('text=could not be sent'); ok('and it says that no email was sent, not that one was', !/We sent you/.test(await card(p)), await card(p)); srv.verify('ann@example.com'); await focus(p); await saved(p);
    ok('the guest plan never reaches the account', srv.docs.u1 && !JSON.stringify((await S.decode(srv.docs.u1.blob)).state).includes('Biology') && await names(p) === ''); await c.close();
  });
  part('email not sent, shared', async () => {
    const { srv, c, p } = await guestTab({ noMail: true }); await p.check('#acctAge'); await p.check('#acctShared'); await press(p, 'Create account'); await p.waitForSelector('text=could not be sent'); await p.evaluate(s => { state.subjects.push(s); save(); }, plan('x', 'PrivateX'));
    ok('shared computer: work done after that is not left in the browser', !(await stored(p, 'studyHallDemo_v1')).includes('PrivateX')); c.__mail = true; await press(p, 'Send email again'); await p.waitForSelector('text=sent again'); ok('sending it again works', true);
    srv.verify('ann@example.com'); await focus(p); await saved(p); await press(p, 'Sign out'); await p.waitForSelector('#acctEmail'); ok('and the owner of the computer gets back only their own plans', await names(p) === 'Biology'); await c.close();
  });
  for (const answer of ['Add my plans', 'Start with my account only']) part('reload at the question', async () => {
    const { srv, c, p } = await guestTab(); srv.users.ann = { uid: 'ann', email: 'ann@example.com', pw: 'pw-123456', verified: true }; await press(p, 'Sign in'); await p.waitForSelector('text=Add my plans');
    for (let i = 0; i < 2; i++) { await p.reload(); await p.click('#navSet'); await p.waitForSelector('text=Add my plans'); } await p.waitForTimeout(1500); ok('a reload does not lose the question about this device\'s plans, and nothing uploads before the answer', await count(p, 'Add my plans') === 1 && !srv.docs.ann);
    await p.evaluate(s => { state.subjects.push(s); save(); }, plan('n1', 'New')); await press(p, answer); await saved(p); ok('the answer still counts: ' + answer, await names(p) === (answer === 'Add my plans' ? 'Biology,New' : 'New'), await names(p)); ok('and the account has the same', await until(async () => { const t = await inCloud(srv); return t.includes('New') && t.includes('Biology') === (answer === 'Add my plans'); }));
    await p.reload(); await p.click('#navSet'); await saved(p); ok('it is not asked again', await count(p, 'Add my plans') === 0 && (await stored(p, 'studyHallDemo_v1')).includes('Biology')); await c.close();
  });
  /* found by the second independent review, 2026-12-26 */
  const confirmed = srv => { srv.users.ann = { uid: 'ann', email: 'ann@example.com', pw: 'pw-123456', verified: true }; };
  for (const how of ['Sign out', 'focus']) part('long outage', async () => {
    const { srv, p, c } = await start({ shared: true, clock: true }); await saved(p); let down = true, tried = 0; await c.route(/googleapis\.com/, r => down ? (tried++, r.abort()) : r.fallback()); await p.reload(); await p.click('#navSet'); await add(p, 'w'); await minutes(p, 18);
    const was = tried; for (let i = 0; i < 30 && tried === was; i++) await minutes(p, 0.5); down = false; await p.clock.runFor(16000);
    if (how === 'focus') { await focus(p); ok('after a long outage and a reload, coming back to the tab saves right away', await until(async () => (await inCloud(srv)).includes('"w"'))); }
    else { await press(p, how); for (let i = 0; i < 20 && await p.evaluate(() => StudyHallAccounts.active()); i++) { await p.clock.runFor(500); await p.waitForTimeout(30); } ok('after a long outage and a reload, signing out saves the work first instead of warning', await p.locator('#acctEmail').count() === 1 && (await inCloud(srv)).includes('"w"'), await card(p)); }
    await c.close();
  });
  part('question at the start', async () => {
    const { srv, c, p } = await guestTab(); confirmed(srv); await press(p, 'Sign in'); await p.waitForSelector('text=Add my plans'); await p.reload(); await p.waitForSelector('#navDash');
    ok('after a reload the app opens at the open question, not at an empty start page', await count(p, 'Add my plans') === 1); await c.close();
  });
  for (const answer of ['Add my plans', 'Start with my account only']) part('question in two tabs', async () => {
    const { srv, c, p } = await guestTab({ plans: [plan('g1', 'Biology'), plan('g2', 'Chem')] }); confirmed(srv); await press(p, 'Sign in'); await p.waitForSelector('text=Add my plans'); const q = await c.newPage(); q.on('pageerror', e => errs.push(String(e))); await q.goto(PAGE); await q.waitForSelector('text=Add my plans');
    await press(p, answer); await saved(p); const want = answer === 'Add my plans' ? 'Biology,Chem' : ''; ok('an answer in one tab closes the question in the other: ' + answer, await until(async () => await count(q, 'Add my plans') === 0 && await names(q) === want), await names(q)); await saved(q);
    await p.evaluate(() => { state.subjects = state.subjects.filter(s => s.id !== 'g2'); save(); }); await online(p); await until(async () => !(await inCloud(srv)).includes('Chem')); await online(q); await q.waitForTimeout(500);
    ok('and a plan deleted after that stays deleted, with no new question', !(await inCloud(srv)).includes('Chem') && !(await names(q)).includes('Chem') && await count(q, 'Combine both (recommended)') + await count(p, 'Combine both (recommended)') === 0, await names(q)); await c.close();
  });
  /* The other tab can also reach this question on its own: it reads the account just after this tab saved, and just before this tab noted that the plans are combined. */
  for (const [answer, menu] of [['Combine both (recommended)', false], ['Use my account copy only', false], ['Combine both (recommended)', true]]) part('combine question in two tabs', async () => {
    const { srv, p, c } = await start({ verified: false }); await p.waitForSelector('text=I have verified my email'); await p.evaluate(s => { state.subjects.push(s); save(); }, plan('m1', 'Mine')); srv.docs.ann = await phone('Cloud'); srv.verify('ann@example.com'); await p.evaluate(() => StudyHallAccounts.act('verified')); await p.waitForSelector('text=Combine both');
    const q = await c.newPage(), asks = () => q.evaluate(() => StudyHallAccounts.info().choice), say = answer + (menu ? ', new screens' : ''); q.on('pageerror', e => errs.push(String(e))); await q.goto(PAGE + (menu ? '?flag=profileMenu:on' : '')); ok('both tabs ask: ' + say, await until(asks, 20000) && (!menu || await (async () => { await q.click('#pfBtn'); await q.click('#pfFix'); return until(async () => await q.locator('#au-combine').count() === 1); })()));
    await press(p, answer); await saved(p); const want = answer === 'Use my account copy only' ? 'Cloud' : 'Cloud,Mine', here = async x => (await names(x)).split(',').sort().join(',');
    ok('an answer in one tab closes the question in the other: ' + say, await until(async () => !(await asks()) && await here(q) === want && await q.locator('#au-combine').count() === 0, 20000), await here(q));
    await add(q, 'after'); await online(q); ok('which then saves again, and loses nothing: ' + say, await until(async () => { const t = await inCloud(srv); return t.includes('after') && t.includes('Cloud') && t.includes('Mine') === want.includes('Mine'); }), await here(q)); await c.close();
  });
  const bothAsk = async () => { const { srv, p, c } = await start({ verified: false }); await p.waitForSelector('text=I have verified my email'); await p.evaluate(s => { state.subjects.push(s); save(); }, plan('m1', 'Mine')); srv.docs.ann = await phone('Cloud'); srv.verify('ann@example.com'); await p.evaluate(() => StudyHallAccounts.act('verified')); await p.waitForSelector('text=Combine both'); const q = await c.newPage(); q.on('pageerror', e => errs.push(String(e))); await q.goto(PAGE); await until(() => q.evaluate(() => StudyHallAccounts.info().choice), 20000); return { srv, p, q, c }; };
  part('combine question in two tabs, video', async () => {
    const { p, q, c } = await bothAsk(); await q.evaluate(() => { const f = document.createElement('iframe'); f.id = 'vid'; document.getElementById('app').appendChild(f); }); await press(p, 'Combine both (recommended)');
    ok('a playing video in the other tab stays when the question closes', await until(async () => (await names(q)).split(',').sort().join(',') === 'Cloud,Mine' && await q.evaluate(() => { const i = StudyHallAccounts.info(); return !i.choice && /Saved/.test(i.msg); }), 20000) && await q.locator('#vid').count() === 1); await c.close();
  });
  part('combine question in two tabs, both answer', async () => {
    const { srv, p, q, c } = await bothAsk(); const h = await hold(q, 'GET'); await q.click('#navSet'); await press(q, 'Combine both (recommended)'); await h.started; await press(p, 'Combine both (recommended)'); await saved(p); srv.quota = true; h.go(); await q.waitForSelector('text=free limit reached');
    ok('an answer that fails after another tab settled the question does not bring it back', !(await q.evaluate(() => StudyHallAccounts.info().choice))); srv.quota = false; await add(q, 'late'); await online(q); ok('and that tab saves again', await until(async () => { const t = await inCloud(srv); return ['late', 'Cloud', 'Mine'].every(x => t.includes(x)); })); await c.close();
  });
  part('question answered in the second tab', async () => {
    const { srv, c, p } = await guestTab(); confirmed(srv); await press(p, 'Sign in'); await p.waitForSelector('text=Add my plans'); const q = await c.newPage(); await q.goto(PAGE); await q.waitForSelector('text=Add my plans'); await press(q, 'Start with my account only'); await saved(q);
    ok('the tab that signed in moves to the account too', await until(async () => await count(p, 'Add my plans') === 0 && await names(p) === '')); await saved(p); await add(p, 'mine'); await online(p); ok('and what is done there goes to the account, not to the guest plans', await until(async () => (await inCloud(srv)).includes('mine')) && !(await stored(p, 'studyHallDemo_v1')).includes('mine')); await c.close();
  });
  part('one read per return', async () => {
    const { srv, p, c } = await start({ clock: true }); await saved(p); await minutes(p, 6); const hide = h => p.evaluate(x => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => x }); document.dispatchEvent(new Event('visibilitychange')); if (!x) window.dispatchEvent(new Event('focus')); }, h);
    await hide(true); await p.waitForTimeout(300); await p.clock.runFor(90000); await p.waitForTimeout(300); const n = srv.hits.length; await hide(false); await p.waitForTimeout(600); const got = srv.hits.slice(n).filter(x => /^GET/.test(x)).length; ok('coming back to the tab asks the account once', got === 1, got); await c.close();
  });
  part('full browser at the answer', async () => {
    const { srv, c, p } = await guestTab(); confirmed(srv); await press(p, 'Sign in'); await p.waitForSelector('text=Add my plans'); await p.evaluate(() => { const o = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (/acct_|backup/.test(k)) throw new DOMException('full', 'QuotaExceededError'); return o.call(this, k, v); }; });
    srv.quota = true; await press(p, 'Add my plans'); await p.waitForTimeout(600); ok('the plans that could not be stored are on screen', await names(p) === 'Biology'); srv.quota = false; const q = await c.newPage(); await p.close({ runBeforeUnload: false }); await q.goto(PAGE); await q.waitForSelector('#navDash'); ok('and the question comes back at the next start', await count(q, 'Add my plans') === 1); await c.close();
  });
  part('answer breaks off', async () => {
    const { srv, p, c } = await start({ verified: false }); await p.waitForSelector('text=I have verified my email'); await p.evaluate(s => { state.subjects.push(s); save(); }, plan('m1', 'Mine')); srv.docs.ann = await phone('Cloud'); srv.verify('ann@example.com'); await p.evaluate(() => StudyHallAccounts.act('verified')); await p.waitForSelector('text=Combine both');
    await p.evaluate(() => { const o = window.normalizeState; let once = true; window.normalizeState = function () { if (once) { once = false; throw new Error('test'); } return o.apply(this, arguments); }; });
    await press(p, 'Combine both (recommended)'); ok('an answer that breaks off leaves the question open', await until(async () => await count(p, 'Combine both (recommended)') === 1), await card(p)); await press(p, 'Combine both (recommended)');
    ok('and saving is not stuck afterwards', await until(async () => { const t = await inCloud(srv); return t.includes('Mine') && t.includes('Cloud'); }) && await names(p) === 'Cloud,Mine', await names(p)); await c.close();
  });
  /* a sign-in that was ended elsewhere: the server refuses to renew it */
  const endIt = async (c, srv) => { let over = true; await c.route('**/v1/token**', r => over ? r.fulfill({ status: 400, headers: { 'access-control-allow-origin': '*' }, body: '{"error":{"message":"TOKEN_EXPIRED"}}' }) : r.fallback()); return () => { over = false; }; };
  for (const shared of [true, false]) part('sign-in ended', async () => {
    const { srv, p, c } = await start({ shared, clock: true }); await saved(p); const back = await endIt(c, srv); await p.reload(); await p.click('#navSet'); await add(p, 'w'); await minutes(p, 1); await p.waitForSelector('#acctAgainPw');
    ok('a sign-in that was ended says to sign in again, not that the student is offline, shared ' + shared, /Your sign-in has ended/.test(await card(p)) && !/Offline/.test(await card(p)), await card(p)); const n = srv.hits.length; await minutes(p, 20); ok('and it is not tried over and over', srv.hits.length === n, srv.hits.length - n);
    if (shared) { await press(p, 'Sign out'); for (let i = 0; i < 40 && !await count(p, 'Sign out anyway'); i++) { await p.clock.runFor(500); await p.waitForTimeout(20); } ok('signing out then says why the work is not saved, without a retry that cannot work', /sign-in has ended/.test(await card(p)) && await count(p, 'Try again') === 0, await card(p)); await press(p, 'Stay signed in'); }
    await p.fill('#acctAgainPw', 'wrong-pw'); await press(p, 'Sign in again'); await p.waitForSelector('text=Wrong email or password'); ok('a wrong password can be corrected', await p.locator('#acctAgainPw').count() === 1); back(); await p.fill('#acctAgainPw', 'pw-123456'); await press(p, 'Sign in again');
    ok('signing in again keeps the work and saves it', await until(async () => (await inCloud(srv)).includes('"w"')) && await until(async () => await p.locator('#acctAgainPw').count() === 0) && !/ended/.test(await card(p)), await card(p)); await c.close();
  });
  part('sign-in ended, two tabs', async () => {
    const { srv, p, c } = await start(); await saved(p); await p.evaluate(() => { const k = 'studyHallDemo_session', s = JSON.parse(localStorage[k]); s.expiresAt = 0; s.refreshToken = 'rt-old'; localStorage[k] = JSON.stringify(s); }); const q = await c.newPage(); await p.reload(); await p.click('#navSet'); await p.waitForSelector('#acctAgainPw'); await q.goto(PAGE); await q.click('#navSet'); await q.waitForSelector('#acctAgainPw');
    await add(q, 'fromq'); await p.fill('#acctAgainPw', 'pw-123456'); await press(p, 'Sign in again'); ok('signing in again in one tab is enough for the other', await until(async () => await q.locator('#acctAgainPw').count() === 0) && await until(async () => (await inCloud(srv)).includes('fromq'))); await c.close();
  });
  part('video keeps playing', async () => {
    const { srv, p, c } = await start(); await saved(p); await p.evaluate(() => { state.view = 'dashboard'; render(); const f = document.createElement('iframe'); f.id = 'vid'; document.getElementById('app').appendChild(f); }); await online(p); await p.waitForTimeout(400); ok('coming back online does not remove a playing video', await p.locator('#vid').count() === 1);
    srv.docs.ann = await phone('FromPhone'); await online(p); ok('nor does a change from another device, which still arrives', await until(async () => await names(p) === 'FromPhone') && await p.locator('#vid').count() === 1); await p.click('#navDash'); ok('and is shown on the next page', /FromPhone/.test(await p.innerText('#app'))); await c.close();
  });
  part('no answer', async () => {
    const { p, c } = await start({ clock: true }); await saved(p); await press(p, 'Sign out'); await p.waitForSelector('#acctEmail'); await c.route('**/accounts:lookup**', () => {}); await p.fill('#acctEmail', 'ann@example.com'); await p.fill('#acctPw', 'pw-123456'); await press(p, 'Sign in'); await p.waitForTimeout(300); await p.clock.runFor(26000); await p.waitForTimeout(200);
    ok('a sign-in check that never answers says so after a while', /Something went wrong/.test(await card(p)), await card(p)); await c.close();
  });
  part('used link', async () => {
    const { p, c } = await start(); await saved(p); await p.goto(PAGE + '?mode=verifyEmail&oobCode=used'); await press(p, 'Confirm my email'); await p.waitForSelector('text=already confirmed'); ok('an old confirmation link in a confirmed account says that all is well', !/already used/.test(await card(p)), await card(p)); await c.close();
  });
  await Promise.all(Array.from({ length: 5 }, async () => { for (let t; (t = tasks.shift());) await t(); })); ok('no page errors', errs.length === 0, errs.join(' | '));
  await browser.close(); server.close(); console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
