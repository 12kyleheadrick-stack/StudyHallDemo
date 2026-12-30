#!/usr/bin/env node
// Phase 2 accounts tests: the real app in a browser against a FAKE Firebase (nothing reaches Google). Run: NODE_PATH=$(npm root -g) node tests/accounts.e2e.js [index.html]
/* Saving to the account has no button. Coming back online saves right away, which is what a test uses to not wait a minute. */ const saveNow = p => p.evaluate(() => { window.dispatchEvent(new Event('online')); });
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const indexPath = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')); let PAGE = 'file://' + indexPath;
/* Served over http (not file://) so browser storage behaves like production: headless file:// storage flushes lazily and made reload checks flaky. */
const http = require('http'); const root = path.dirname(indexPath);
const staticServer = http.createServer((req, res) => { const f = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); } const t = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }[path.extname(f)] || 'application/octet-stream'; res.writeHead(200, { 'Content-Type': t }); fs.createReadStream(f).pipe(res); });
let pass = 0, fail = 0; const ok = (n, c, d) => { if (c) { pass++; console.log('PASS ' + n); } else { fail++; console.log('FAIL ' + n + (d ? '  [' + d + ']' : '')); } };

const { fakeFirebase } = require('./lib/fake-firebase');
/* A request the app must make. If it never comes, the suite fails and says which one, instead of hanging. */
const soon = (promise, what) => { let t; return Promise.race([promise, new Promise((_, no) => { t = setTimeout(() => no(new Error('the app never sent: ' + what)), 30000); })]).finally(() => clearTimeout(t)); };
const subj = (id, name) => ({ id, name, topics: ['T-' + name], schedule: {}, cards: [], materials: [], topicMeta: {}, endDate: '2027-01-30', difficulty: 'Moderate', mode: 'topics' });
const stateOf = p => p.evaluate(() => JSON.parse(JSON.stringify(state)));
const pressVerified = async p => { await p.waitForSelector('text=I have verified my email'); await p.evaluate(() => { const b = document.querySelector('[data-a="verified"]'); if (b) b.click(); }); }; // a click by script: the button is redrawn while the page works, so a mouse click can keep missing it
async function open(browser, srv, { query = '', seed } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 900, height: 1000 } }); /* These checks use the account card with its own form (flag profileMenu off, the way back). The saving code is the same; the new screens are in profile.e2e.js. */ await ctx.addInitScript(() => { try { const k = 'studyHallDemo_flags', f = JSON.parse(localStorage.getItem(k) || '{}'); if (!('profileMenu' in f)) { f.profileMenu = false; localStorage.setItem(k, JSON.stringify(f)); } } catch (e) {} }); if (srv) await srv.attach(ctx);
  if (seed) await ctx.addInitScript(s => { if (!localStorage.getItem('__seeded')) { localStorage.setItem('studyHallDemo_v1', JSON.stringify(s)); localStorage.setItem('__seeded', '1'); } }, seed);
  const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(String(e))); page.errs = errs;
  await page.goto(PAGE + query); await page.waitForSelector('#navDash'); return page;
}
const settings = async p => { await p.click('#navSet'); await p.waitForSelector('#acctCard'); };
const signUp = async (p, email, { shared = false, age = true } = {}) => { await p.fill('#acctEmail', email); await p.fill('#acctPw', 'pw-123456'); if (shared) await p.check('#acctShared'); if (age) await p.check('#acctAge'); await p.click('text=Create account'); };
const signIn = async (p, email, { shared = false } = {}) => { await p.fill('#acctEmail', email); await p.fill('#acctPw', 'pw-123456'); if (shared) await p.check('#acctShared'); await p.click('button:text-is("Sign in")'); };
const text = p => p.locator('#acctCard').innerText();
const guestState = (name, id = 'g1') => ({ subjects: [subj(id, name)], quickTasks: [], settings: { themeColor: '#121214', autoAccent: true }, logged: {}, stopwatch: { elapsed: 0, loggedToday: 0, running: false, lastStart: 0 } });

(async () => {
  await new Promise(r => staticServer.listen(0, '127.0.0.1', r)); PAGE = 'http://127.0.0.1:' + staticServer.address().port + '/' + path.basename(indexPath);
  const browser = await chromium.launch();
  // 1. flag off (the default is now ON: accounts launched; ?flag=accounts:off is the kill switch)
  { const srv = fakeFirebase(); const p = await open(browser, srv, { query: '?flag=accounts:off' }); await p.click('#navSet'); await p.waitForTimeout(300);
    ok('flag off: no account card in Settings', await p.locator('#acctCard').count() === 0);
    ok('flag off: no request to any Firebase host', srv.hits.length === 0); await p.context().close(); }
  { const t = fs.readFileSync(path.join(path.dirname(indexPath), 'privacy.html'), 'utf8'); ok('privacy page exists with operator and contact', /Kyle Headrick/.test(t) && /studymeadow\.helpdesk@gmail\.com/.test(t) && !/\[(CONTACT|DATE|Reviewer)/i.test(t)); ok('privacy page has its own strict CSP and no scripts', /Content-Security-Policy/.test(t) && !/<script/i.test(t));
    const dep = fs.readFileSync(path.join(path.dirname(indexPath), 'hosting/stage.js'), 'utf8'); ok('deploy copies privacy.html, accounts.js and sync.js', ['privacy.html', 'accounts.js', 'sync.js'].every(f => dep.includes(f))); }
  // 2. sign up, verification, first sync, age gate
  const srv = fakeFirebase();
  let A = await open(browser, srv, { seed: guestState('Biology') }); await settings(A);
  ok('flag on: account card shows', (await text(A)).includes('Create account'));
  await signUp(A, 'ann@example.com', { age: false }); await A.waitForTimeout(300);
  ok('sign-up form links to the privacy policy', await A.locator('#acctCard a[href="privacy.html"]').count() === 1);
  ok('sign-up asks about age and the privacy policy, and not to agree to the draft terms', /18 or older and have read the privacy policy/.test(await A.innerText('#acctCard label:has(#acctAge)')) && !/\bagree\b|\bterms\b/i.test(await A.innerText('#acctCard')));
  ok('messages name the buttons as they are called now, not the old Export', !['app.js', 'accounts.js', 'intake-ui.js', 'privacy.html', 'terms.html'].some(f => /Use Export|Export under|\(Export/.test(fs.readFileSync(path.join(root, f), 'utf8'))));
  ok('age gate: no account without the 18+ box', (await text(A)).includes('18 or older') && Object.keys(srv.users).length === 0);
  await A.check('#acctAge'); await A.click('text=Create account'); await A.waitForSelector('text=Add my plans'); ok('a plan already on the device is only added after the student says so', Object.keys(srv.docs).length === 0); await A.click('text=Add my plans'); await A.waitForSelector('text=We sent you a verification email');
  ok('sign up creates the account and asks for email verification', Object.keys(srv.users).length === 1 && !srv.docs.u1);
  srv.verify('ann@example.com'); await pressVerified(A); await A.waitForSelector('#acctAuto');
  for (let i = 0; i < 100 && !srv.docs.u1; i++) await A.waitForTimeout(50); // the card says so before the upload has finished; give it up to 5 seconds
  ok('after verification the guest plan is uploaded to the cloud', !!srv.docs.u1);
  const guestKey = await A.evaluate(() => localStorage.getItem('studyHallDemo_v1'));
  ok('guest data key left untouched, premerge backup kept', JSON.parse(guestKey).subjects[0].name === 'Biology' && !!(await A.evaluate(() => localStorage.getItem('studyHallDemo_v1_premerge_backup'))));
  ok('signed-in data lives under an account key, session stored', await A.evaluate(() => !!localStorage.getItem('studyHallDemo_acct_u1') && !!localStorage.getItem('studyHallDemo_session')));
  // 3. second device
  const B = await open(browser, srv); await settings(B); await signIn(B, 'ann@example.com'); await B.waitForSelector('#acctAuto');
  await B.waitForFunction(() => state.subjects.length > 0, null, { timeout: 5000 }).catch(() => {}); // the download can finish after the card shows
  ok('second device gets the plan after sign-in', (await stateOf(B)).subjects.some(s => s.name === 'Biology'));
  await A.evaluate(() => { state.quickTasks.push({ id: 'qa', text: 'from A', done: false }); save(); }); await saveNow(A); await A.waitForSelector('text=Saved to your account just now');
  await B.evaluate(() => { state.subjects.push({ id: 'sb', name: 'Chem', topics: ['T'], schedule: {}, cards: [], materials: [], topicMeta: {} }); save(); }); await saveNow(B); await B.waitForSelector('text=Saved to your account just now');
  await saveNow(A); await A.waitForSelector('text=Saved to your account just now');
  const sa = await stateOf(A), sb2 = await stateOf(B);
  ok('edits made on two devices both end up on device A', sa.subjects.some(s => s.name === 'Chem') && sa.quickTasks.some(q => q.id === 'qa'));
  await saveNow(B); await B.waitForSelector('text=Saved to your account just now');
  ok('and on device B (converged)', (await stateOf(B)).quickTasks.some(q => q.id === 'qa'));
  // 4. quota pause
  srv.quota = true; await A.evaluate(() => { state.quickTasks.push({ id: 'qq', text: 'offline', done: false }); save(); }); await saveNow(A); await A.waitForSelector('text=paused');
  ok('free quota reached: sync pauses with a plain message, app keeps working', (await text(A)).includes('paused') && (await stateOf(A)).quickTasks.some(q => q.id === 'qq'));
  srv.quota = false; await saveNow(A); await A.waitForSelector('text=Saved to your account just now');
  ok('after the limit resets, the waiting change syncs', JSON.parse(srv.docs.u1.blob.slice(2)).state.quickTasks.some(q => q.id === 'qq'));
  // 5. both have data -> choice
  const C = await open(browser, srv, { seed: guestState('Physics', 'g2') }); await settings(C); await signIn(C, 'ann@example.com'); await C.waitForSelector('text=Add my plans'); await C.click('text=Add my plans'); await C.waitForSelector('text=Combine both');
  ok('device and account both have plans: asks before combining', true);
  await C.click('text=Combine both'); await C.waitForSelector('text=Saved to your account just now');
  const sc = await stateOf(C); ok('combining keeps everything from both sides', ['Physics', 'Biology', 'Chem'].every(n => sc.subjects.some(s => s.name === n)));
  // 6. wrong password and duplicate
  const D = await open(browser, srv); await settings(D); await D.fill('#acctEmail', 'ann@example.com'); await D.fill('#acctPw', 'nope'); await D.click('button:text-is("Sign in")'); await D.waitForSelector('text=Wrong email or password');
  ok('wrong password: plain message, nothing stored', !(await D.evaluate(() => localStorage.getItem('studyHallDemo_session'))));
  {
    const p = await open(browser, srv);
    await settings(p);
    await signIn(p, 'ann@example.com', { shared: true });
    await p.waitForSelector('#acctAuto');
    await p.evaluate(() => {
      const key = 'studyHallDemo_session';
      sessionStorage.setItem(key, JSON.stringify({ ...JSON.parse(sessionStorage.getItem(key)), expiresAt: 1 }));
    });
    await p.route('**/premium/status', r => r.fulfill({ headers: {
      'access-control-allow-origin': '*', 'access-control-allow-headers': '*'
    }, json: { state: 'ended', plansOpen: false, now: Date.now() } }));
    await p.goto(PAGE + '?flag=aiPlans:on&flag=premiumPay:on');
    await p.waitForFunction(() => window.StudyHallPay?.answer()?.state === 'ended', null, { timeout: 8000 });
    ok('expired startup token retries membership after account refresh', !p.errs.length);
    await p.context().close();
  }
  // Exercise the real sign-in and sign-out hooks with a local status stub.
  for (const width of [390, 820, 1280]) {
    const p = await open(browser, srv, { query: '?flag=aiPlans:on&flag=premiumPay:on' });
    await p.setViewportSize({ width, height: 900 });
    await p.evaluate(() => {
      const original = window.fetch;
      window.fetch = (url, opts) => {
        if (!String(url).endsWith('/premium/status')) return original(url, opts);
        window.statusCalls = (window.statusCalls || 0) + 1;
        if (window.statusCalls > 1) return new Promise(resolve => { window.reply = resolve; });
        return Promise.resolve(Response.json({ state: 'ended', plansOpen: false, now: Date.now() }));
      };
    });
    await settings(p);
    await signIn(p, 'ann@example.com', { shared: true });
    await p.waitForSelector('#acctAuto');
    ok('shared membership stays in session storage at ' + width, await p.evaluate(() =>
      window.statusCalls === 1 && !StudyHallPay.open() && Object.keys(sessionStorage).some(k => k.startsWith('studyHallDemo_premium_')) &&
      !Object.keys(localStorage).some(k => k.startsWith('studyHallDemo_premium_'))));
    await p.evaluate(() => { window.pending = StudyHallPay.check('settings'); });
    await p.click('#acctCard button:text-is("Sign out")');
    await p.waitForSelector('#acctEmail');
    ok('late membership cannot restore a signed-out session at ' + width, await p.evaluate(async () => {
      window.reply(Response.json({ state: 'developer', plansOpen: true, now: Date.now() }));
      await window.pending;
      return !StudyHallPay.answer() && !StudyHallPay.open() &&
        !Object.keys(sessionStorage).some(k => k.startsWith('studyHallDemo_premium_'));
    }) && !p.errs.length);
    await p.context().close();
  }
  // Hold an old tab's token response until another tab has replaced its account.
  {
    const fake = fakeFirebase();
    for (const uid of ['a','b']) fake.users[uid] = { uid, email: uid+'@example.com', pw: 'pw-123456', verified: true };
    const p = await open(browser, fake);
    await settings(p);
    await signIn(p, 'a@example.com');
    await p.waitForSelector('#acctAuto');
    const stale = await p.context().newPage();
    let resume, started;
    const held = new Promise(resolve => { started = resolve; });
    const gate = new Promise(resolve => { resume = resolve; });
    await stale.route('**/token?**', async route => {
      if (route.request().method() === 'POST') { started(); await gate; }
      await route.fallback();
    });
    await stale.goto(PAGE);
    await held;
    await p.click('#acctCard button:text-is("Sign out")');
    await p.waitForSelector('#acctEmail');
    await signIn(p, 'b@example.com');
    await p.waitForSelector('#acctAuto');
    const key = 'studyHallDemo_session';
    const reply = stale.waitForResponse(r => r.url().includes('/token?') && r.request().method()==='POST');
    resume();
    await (await reply).finished();
    await stale.evaluate(() => {
      state.subjects.push({ id: 'draft-a', name: 'Offline A', topics: [], schedule: {}, cards: [], materials: [], topicMeta: {} });
      save();
      window.dispatchEvent(new Event('online'));
    });
    // Browsers share storage between tabs a moment later, not instantly.
    await p.waitForFunction(() => (localStorage.getItem('studyHallDemo_acct_a') || '').includes('draft-a')).catch(() => {});
    ok('old edits stay in the original local copy only', await p.evaluate(() =>
      localStorage.getItem('studyHallDemo_acct_a')?.includes('draft-a') &&
      !localStorage.getItem('studyHallDemo_acct_b')?.includes('draft-a')) &&
      !JSON.stringify(fake.docs).includes('draft-a'));
    ok('old tab cannot replace the new sign-in', await p.evaluate(k => JSON.parse(localStorage.getItem(k)).uid === 'b',key));
    ok('old tab cannot obtain a cached token', await stale.evaluate(() => StudyHallAccounts.token().then(()=>false,()=>true)));
    await stale.evaluate(() => StudyHallAccounts.act('signOut'));
    ok('old sign-out cannot remove the new account', await p.evaluate(k => JSON.parse(localStorage.getItem(k) || '{}').uid === 'b',key));
    await p.click('#acctCard button:text-is("Sign out")');
    await p.waitForSelector('#acctEmail');
    await signIn(p, 'a@example.com');
    await p.waitForSelector('#acctAuto');
    const add = id => { state.subjects.push({ id, name: id, topics: [], schedule: {}, cards: [], materials: [], topicMeta: {} }); save(); };
    await p.evaluate(add, 'fresh-x');
    // Browsers share storage between tabs a moment later, not instantly.
    await stale.waitForFunction(() => (localStorage.getItem('studyHallDemo_acct_a') || '').includes('fresh-x'));
    await stale.evaluate(add, 'stale-y');
    await p.waitForFunction(() => (localStorage.getItem('studyHallDemo_acct_a') || '').includes('stale-y')).catch(() => {});
    ok('same-account return merges both local edits and rejects the old token', await p.evaluate(() => {
      const saved = JSON.parse(localStorage.getItem('studyHallDemo_acct_a'));
      return ['fresh-x','stale-y'].every(id => saved.subjects.some(s => s.id === id));
    }) && await stale.evaluate(() => StudyHallAccounts.token().then(()=>false,()=>true)));
    await p.context().close();
  }
  {
    const p = await open(browser, srv);
    await settings(p);
    await p.evaluate(() => {
      const original = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key, value) {
        if (key === 'studyHallDemo_session') throw new Error('storage full');
        return original.call(this, key, value);
      };
    });
    await signIn(p, 'ann@example.com');
    await p.waitForSelector('text=Could not save your sign-in');
    ok('storage failure leaves a usable sign-in form', await p.isEnabled('#acctEmail') &&
      !(await p.evaluate(() => StudyHallAccounts.active())));
    await p.context().close();
  }
  // A sign-up whose session cannot be stored still sends the email the next sign-in talks about.
  {
    const fake = fakeFirebase(), p = await open(browser, fake);
    await settings(p);
    await p.evaluate(() => {
      const original = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key, value) {
        if (key === 'studyHallDemo_session') throw new Error('storage full');
        return original.call(this, key, value);
      };
    });
    await signUp(p, 'new@example.com');
    await p.waitForSelector('text=Could not save your sign-in');
    ok('sign-up that cannot be saved still sends the verification email', fake.hits.some(h => h === 'POST /v1/accounts:sendOobCode') && /verification/.test(await text(p)));
    await p.context().close();
  }
  // Hold one request of an old tab while another tab signs out and signs in as someone else.
  const switchDuring = async (method, act) => {
    const fake = fakeFirebase();
    for (const uid of ['a', 'b']) fake.users[uid] = { uid, email: uid + '@example.com', pw: 'pw-123456', verified: true };
    const p = await open(browser, fake); await settings(p); await signIn(p, 'a@example.com'); await p.waitForSelector('text=Saved to your account just now');
    await p.evaluate(() => { state.quickTasks.push({ id: 'qa', text: 'A only', done: false }); save(); }); await saveNow(p);
    for (let i = 0; i < 100 && !fake.docs.a; i++) await p.waitForTimeout(50);
    const old = await p.context().newPage(); old.errs = []; old.on('pageerror', e => old.errs.push(String(e))); await old.goto(PAGE); await settings(old); await old.waitForSelector('text=Saved to your account just now');
    let resume, started; const held = new Promise(r => { started = r; }), gate = new Promise(r => { resume = r; });
    await old.route('**/documents/users/a**', async route => { if (route.request().method() === method) { started(); await gate; } await route.fallback(); });
    await act(old); await soon(held, 'the held request');
    await p.click('#acctCard button:text-is("Sign out")'); await p.waitForSelector('#acctEmail'); await signIn(p, 'b@example.com'); await p.waitForSelector('text=Saved to your account just now');
    const before = JSON.stringify(fake.docs.b); resume(); await old.waitForTimeout(800);
    const kept = await p.evaluate(() => JSON.parse(localStorage.getItem('studyHallDemo_session') || '{}').uid) === 'b' && JSON.stringify(fake.docs.b) === before && !(await p.evaluate(() => localStorage.getItem('studyHallDemo_acct_b') || '')).includes('A only');
    return { fake, p, old, kept };
  };
  {
    const { fake, p, old, kept } = await switchDuring('DELETE', async t => { await t.click('text=Delete my account'); await t.click('text=Really delete'); });
    ok('deleting an account finishes even if another tab changes accounts', !fake.users.a && !fake.docs.a, 'login left: ' + !!fake.users.a + ', cloud left: ' + !!fake.docs.a);
    ok('and leaves the other account signed in and unchanged', kept && !!fake.users.b && old.errs.length === 0, old.errs.join(' | '));
    await p.context().close();
  }
  for (const method of ['GET', 'PATCH']) {
    const { p, old, kept } = await switchDuring(method, async t => { await t.evaluate(() => { state.quickTasks.push({ id: 'q2', text: 'A only two', done: false }); save(); }); await t.click('#acctCard button:text-is("Sign out")'); });
    ok('sign-out held at ' + method + ' cannot end or change the new account', kept && old.errs.length === 0, old.errs.join(' | '));
    await p.context().close();
  }
  // Sign-ins saved before this change have no loginId.
  {
    const fake = fakeFirebase(); fake.users.a = { uid: 'a', email: 'a@example.com', pw: 'pw-123456', verified: true };
    const p = await open(browser, fake); await settings(p); await signIn(p, 'a@example.com'); await p.waitForSelector('text=Saved to your account just now');
    await p.evaluate(() => { const k = 'studyHallDemo_session', v = JSON.parse(localStorage.getItem(k)); delete v.loginId; localStorage.setItem(k, JSON.stringify(v)); });
    await p.reload(); await settings(p); await p.waitForSelector('text=Saved to your account just now');
    ok('a sign-in saved by the previous version keeps working', await p.evaluate(() => StudyHallAccounts.token().then(() => true, () => false)));
    await p.context().close();
  }
  // Membership checks with a fake clock: expired sign-ins, a corrected device clock, a flapping connection.
  {
    const H = 3600000, DAY = 24 * H, T0 = Date.UTC(2027, 0, 10, 12), cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
    const member = now => ({ now, state: 'member', plansOpen: true, until: T0 + 20 * DAY, graceUntil: T0 + 27 * DAY, renews: true });
    const member0 = { at: T0 - 40 * DAY, now: T0 - 40 * DAY, state: 'member', plansOpen: true, renews: true, until: T0 - 10 * DAY, graceUntil: T0 - 3 * DAY };
    const start = async ({ net = true, exp = T0 + 59 * 60000, reply = member, saved } = {}) => {
      const fake = fakeFirebase(); fake.users.a = { uid: 'a', email: 'a@example.com', pw: 'pw-123456', verified: true };
      const ctx = await browser.newContext({ serviceWorkers: 'block' }); await ctx.addInitScript(() => { try { const k = 'studyHallDemo_flags', f = JSON.parse(localStorage.getItem(k) || '{}'); if (!('profileMenu' in f)) { f.profileMenu = false; localStorage.setItem(k, JSON.stringify(f)); } } catch (e) {} }); await fake.attach(ctx); const c = { net, reply, status: 200, calls: 0, fake };
      await ctx.route(/googleapis\.com/, r => c.net ? r.fallback() : r.abort());
      const p = c.p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e)));
      await ctx.route('**/premium/status', async r => { if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors }); if (!c.net) return r.abort(); c.calls++; const now = await p.evaluate(() => Date.now()).catch(() => 0); if (!now) return; /* the test closed its page */ return r.fulfill({ status: c.status, headers: cors, json: c.reply(now) }); });
      await p.clock.install({ time: T0 });
      await p.addInitScript(([e, s]) => { if (localStorage.getItem('__s')) return; localStorage.setItem('__s', '1'); localStorage.setItem('studyHallDemo_session', JSON.stringify({ uid: 'a', email: 'a@example.com', idToken: 'none', refreshToken: 'rt-a', expiresAt: e, emailVerified: true })); if (s) localStorage.setItem('studyHallDemo_premium_a', JSON.stringify({ answer: s, firstFail: 0 })); }, [exp, saved]);
      c.wait = async ms => { for (let i = 0; i < 12; i++) { await p.clock.runFor(Math.round(ms / 12)); await new Promise(r => setTimeout(r, 25)); } };
      c.isOpen = () => p.evaluate(() => StudyHallPay.open()); c.fire = (name, n = 1) => p.evaluate(([e, k]) => { for (let i = 0; i < k; i++) (e === 'online' ? window : document).dispatchEvent(new Event(e)); }, [name, n]);
      await p.goto(PAGE + '?flag=aiPlans:on&flag=premiumPay:on'); await p.waitForSelector('#navDash'); await c.wait(3000); return c;
    };
    await Promise.all([
      (async () => { const c = await start({ net: false, exp: T0 - 1, saved: member0 }); const before = await c.isOpen(); c.net = true; await c.fire('online'); await c.wait(10000);
        ok('membership: opened offline with an expired sign-in, reconnecting reopens a paying member', !before && await c.isOpen() && c.calls >= 1, before + ' ' + c.calls); await c.p.context().close(); })(),
      (async () => { const end = T0 + 3 * H, c = await start({ reply: now => now < end - H ? { now, state: 'trial', plansOpen: true, until: end, graceUntil: 0, renews: false } : member(now) }); const n = c.calls; await c.p.clock.fastForward(end - T0 + 1000); await c.wait(20000);
        ok('membership: a trial that ends on screen is checked again with a fresh sign-in', c.calls > n && await c.isOpen(), n + ' ' + c.calls); await c.p.context().close(); })(),
      (async () => { const c = await start(); await c.p.clock.setSystemTime(T0 - 10 * DAY); const locked = !(await c.isOpen()); await c.fire('visibilitychange'); await c.wait(3000);
        ok('membership: a device clock set back 10 days is checked again on return', locked && await c.isOpen()); await c.p.context().close(); })(),
      (async () => { const c = await start(); await c.p.clock.setSystemTime(T0 - 10 * DAY); await c.p.clock.fastForward(H + 1000); await c.wait(3000);
        ok('membership: and within the hour if the page stays on screen', await c.isOpen()); await c.p.context().close(); })(),
      (async () => { const c = await start({ net: false, exp: T0 - 1, saved: member0 }); c.net = true; c.status = 500; await c.fire('online'); await c.wait(8000); const failed = !(await c.isOpen()) && c.calls === 1; c.status = 200; await c.fire('visibilitychange'); await c.wait(3000);
        ok('membership: after a failed check, coming back to the tab tries again without waiting an hour', failed && await c.isOpen(), String(c.calls)); await c.p.context().close(); })(),
      (async () => { const c = await start({ net: false, exp: T0 - 1, saved: member0 }); c.net = true; c.status = 500; await c.fire('online'); await c.wait(8000); const failed = !(await c.isOpen()); c.status = 200; await c.wait(34000);
        ok('membership: one failed check is repeated by itself while the page stays on screen', failed && await c.isOpen(), String(c.calls)); await c.p.context().close(); })(),
      (async () => { const c = await start({ net: false, exp: T0 - 1, saved: member0 }); c.net = true; c.status = 500; await c.fire('online'); for (let i = 0; i < 8; i++) await c.wait(120000);
        ok('membership: and gives up after three more tries', c.calls === 4, String(c.calls)); await c.p.context().close(); })(),
      (async () => { const c = await start(); const o = await c.p.context().newPage(); await o.goto(PAGE); await o.waitForSelector('#navDash'); let go; const g = new Promise(r => { go = r; }); let held; const h = new Promise(r => { held = r; });
        await c.p.route('**/premium/status', async r => { if (r.request().method() !== 'OPTIONS') { held(); await g; } await r.fallback(); }); await c.p.evaluate(() => { StudyHallPay.check('settings'); }); await soon(h, 'the held request');
        await o.evaluate(() => { localStorage.removeItem('studyHallDemo_session'); localStorage.removeItem('studyHallDemo_premium_a'); }); await c.p.waitForFunction(() => !localStorage.getItem('studyHallDemo_premium_a')); go(); await c.wait(3000);
        ok('membership: a late answer cannot restore the record after the account is gone in another tab', !(await c.p.evaluate(() => localStorage.getItem('studyHallDemo_premium_a')))); await c.p.context().close(); })(),
      (async () => { const c = await start(); await c.wait(6000); c.status = 500; const n = c.calls; await c.fire('online', 10); await c.wait(20000); const burst = c.calls - n; await c.wait(30 * 60000);
        ok('membership: ten reconnects against a failing server send at most two requests, then stop', burst >= 1 && burst <= 2 && c.calls - n === burst, burst + ' ' + (c.calls - n)); await c.p.context().close(); })(),
      (async () => { const c = await start({ reply: now => ({ now, state: 'trial', plansOpen: true, until: now + 1, graceUntil: 0, renews: false }) }); const n = c.calls; await c.wait(60000);
        ok('membership: an end time that is always about to pass cannot flood the server', c.calls - n <= 13, String(c.calls - n)); await c.p.context().close(); })(),
      (async () => { const c = await start(); const had = await c.p.evaluate(() => !!localStorage.getItem('studyHallDemo_premium_a')); await c.p.route('**/premium/*', r => /cancel|leave/.test(r.request().url()) ? r.fulfill({ headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, json: { ok: true, renews: false } }) : r.fallback()); await c.p.click('#navSet'); await c.p.click('text=Delete my account'); await c.p.click('text=Really delete'); for (let i = 0; i < 6 && c.fake.users.a; i++) await c.wait(3000); await c.wait(1000); /* the server is asked first whether Premium must stop, for up to 5 seconds */
        ok('membership: deleting the account removes its saved membership', had && !c.fake.users.a && !(await c.p.evaluate(() => localStorage.getItem('studyHallDemo_premium_a'))) && !c.p.errs.length, c.p.errs.join(' | ')); await c.p.context().close(); })()
    ]);
  }
  // Deleting an account and interrupted syncs must never lose plans or claim something untrue. Found in review, 2026-12-21.
  {
    const mk = () => { const f = fakeFirebase(); for (const uid of ['a', 'b']) f.users[uid] = { uid, email: uid + '@example.com', pw: 'pw-123456', verified: true }; return f; };
    const add = id => { state.quickTasks.push({ id, text: id, done: false }); state.subjects.push({ id: 's' + id, name: id, topics: [], schedule: {}, cards: [], materials: [], topicMeta: {} }); save(); };
    const synced = p => p.waitForSelector('text=Saved to your account just now'); const del = async p => { await p.click('text=Delete my account'); await p.click('text=Really delete'); };
    const upload = async (f, p) => { const t = f.docs.a && f.docs.a.t; await saveNow(p); for (let i = 0; i < 100 && (!f.docs.a || f.docs.a.t === t); i++) await p.waitForTimeout(50); await synced(p); };
    const second = async p => { const o = await p.context().newPage(); o.errs = []; o.on('pageerror', e => o.errs.push(String(e))); await o.goto(PAGE); await settings(o); await synced(o); return o; };
    const inGuest = (p, s) => p.evaluate(x => (localStorage.getItem('studyHallDemo_v1') || '').includes(x), s); const seen = (p, s) => p.evaluate(x => JSON.stringify(state).includes(x), s);
    const refuse = p => p.route('**/accounts:delete**', r => r.request().method() === 'POST' ? r.fulfill({ status: 400, headers: { 'access-control-allow-origin': '*', 'content-type': 'application/json' }, body: '{"error":{"message":"CREDENTIAL_TOO_OLD_LOGIN_REQUIRED"}}' }) : r.fallback());
    const hold = async (p, url, method) => { let go, st; const g = new Promise(r => { go = r; }), started = new Promise(r => { st = r; }); await p.route(url, async r => { if (r.request().method() === method) { st(); await g; } await r.fallback(); }); return { go: () => go(), started }; };
    const signedIn = async (f, o) => { const p = await open(browser, f, o); p.context().setDefaultTimeout(30000); await settings(p); await signIn(p, 'a@example.com'); return p; };
    await Promise.all([
      (async () => { const f = mk(), p = await signedIn(f, { seed: guestState('Biology') }); await p.click('text=Add my plans'); await synced(p); await p.evaluate(add, 'LATER'); await del(p); await p.waitForSelector('text=were deleted');
        ok('delete keeps edits made after adding the guest plans', await inGuest(p, 'LATER') && await seen(p, 'LATER') && await seen(p, 'Biology') && (await stateOf(p)).subjects.length === 2); await p.context().close(); })(),
      (async () => { const f = mk(), p = await signedIn(f, { seed: guestState('Biology') }); await p.click('text=Start with my account only'); await synced(p); await p.evaluate(add, 'MINE'); await del(p); await p.waitForSelector('text=were deleted');
        ok('delete keeps separate guest plans and account plans', await inGuest(p, 'Biology') && await inGuest(p, 'MINE')); await p.context().close(); })(),
      (async () => { const f = mk(), p = await signedIn(f, { seed: guestState('Biology') }); await p.click('text=Start with my account only'); await synced(p); await p.evaluate(add, 'MINE'); await upload(f, p); await refuse(p); const g = await p.evaluate(() => localStorage.getItem('studyHallDemo_v1')); await del(p); await p.waitForSelector('text=saving to your account is paused');
        ok('a failed deletion leaves the guest plans as they were', await p.evaluate(() => localStorage.getItem('studyHallDemo_v1')) === g);
        await p.reload(); await settings(p); await p.waitForTimeout(2500); ok('after a half-finished deletion a reload uploads nothing and still says so', !f.docs.a && /saving to your account is paused/.test(await text(p)));
        await p.click('#acctCard button:text-is("Sign out")'); const ask = p.locator('button:text-is("Sign out anyway")'); if (await ask.count()) await ask.click(); await p.waitForSelector('#acctEmail'); await signIn(p, 'a@example.com'); for (let i = 0; i < 100 && !f.docs.a; i++) await p.waitForTimeout(50);
        ok('signing in again starts syncing again with the plans intact', !!f.docs.a && await seen(p, 'MINE')); await p.context().close(); })(),
      (async () => { const f = mk(), p = await signedIn(f); await synced(p); await p.evaluate(add, 'ONLY');
        await p.evaluate(() => { const o = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k.startsWith('studyHallDemo_v1') && v.includes('ONLY')) throw new DOMException('full', 'QuotaExceededError'); return o.call(this, k, v); }; });
        await del(p); await p.waitForSelector('text=Nothing was deleted'); ok('no room to keep the plans: nothing is deleted without asking', !!f.users.a && await seen(p, 'ONLY'));
        await p.click('text=Really delete'); await p.waitForSelector('text=were deleted'); ok('and deleting anyway says the plans were not kept', !f.users.a && /not kept on this device/.test(await text(p))); await p.context().close(); })(),
      (async () => { const f = mk(), p = await signedIn(f); await synced(p); await p.evaluate(add, 'X1'); await upload(f, p); const o = await second(p); const h = await hold(p, '**/accounts:delete**', 'POST'); await del(p); await soon(h.started, 'the held request'); await saveNow(o); h.go(); await p.waitForSelector('text=were deleted');
        ok('another tab cannot upload the plans again during deletion', !f.users.a && !f.docs.a && !o.errs.length); await p.context().close(); })(),
      (async () => { const f = mk(), p = await signedIn(f); await synced(p); await p.evaluate(add, 'X1'); await upload(f, p); const o = await second(p); await refuse(o); const h = await hold(o, '**/documents/users/a**', 'DELETE'); await del(o); await soon(h.started, 'the held request'); await p.click('#acctCard button:text-is("Sign out")'); await p.waitForSelector('#acctEmail'); await signIn(p, 'b@example.com'); await synced(p); h.go(); await o.waitForSelector('text=the account was not');
        ok('plans of an account being deleted are never offered to someone else', !(await inGuest(p, 'X1')) && !(await seen(p, 'X1')));
        ok('a deletion that fails after an account switch says so', !!f.users.a && /changed in another tab/.test(await text(o)) && !o.errs.length); await p.context().close(); })(),
      (async () => { const f = mk(), p = await signedIn(f, { seed: guestState('Biology') }); await p.click('text=Add my plans'); await synced(p); await p.click('#acctCard button:text-is("Sign out")'); await p.waitForSelector('#acctEmail');
        await p.evaluate(() => { state.subjects[0].topics.push('GUESTTOPIC'); state.activity = { '2026-12-20': { sec: 3600 } }; save(); }); await signIn(p, 'a@example.com'); await synced(p); await p.evaluate(() => { state.subjects[0].topics.push('ACCTTOPIC'); state.activity = { '2026-12-20': { sec: 60 } }; save(); }); await del(p); await p.waitForSelector('text=were deleted');
        const s = await stateOf(p); ok('a plan changed both as a guest and in the account is kept twice, with the longer study time', s.subjects.length === 2 && s.subjects.some(x => x.topics.includes('GUESTTOPIC') && /guest copy/.test(x.name)) && s.subjects.some(x => x.topics.includes('ACCTTOPIC')) && s.activity['2026-12-20'].sec === 3600, JSON.stringify(s.subjects.map(x => [x.name, x.topics]))); await p.context().close(); })(),
      (async () => { const f = mk(), p = await signedIn(f); await synced(p); await p.evaluate(add, 'ROOM'); await p.evaluate(() => { window.full = true; const o = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (window.full && k.startsWith('studyHallDemo_v1') && v.includes('ROOM')) throw new DOMException('full', 'QuotaExceededError'); return o.call(this, k, v); }; });
        await del(p); await p.waitForSelector('text=Nothing was deleted'); await p.evaluate(() => { window.full = false; }); await saveNow(p); await synced(p); await p.click('text=Really delete'); await p.waitForSelector('text=were deleted');
        ok('after room is freed the plans are kept, whatever was agreed before', await inGuest(p, 'ROOM') && /were kept/.test(await text(p))); await p.context().close(); })(),
      (async () => { const f = mk(), p = await signedIn(f); await synced(p); await p.evaluate(add, 'FIRST'); const h = await hold(p, '**/accounts:delete**', 'POST'); await del(p); await soon(h.started, 'the held request'); await p.evaluate(add, 'DURING');
        await p.evaluate(() => { const o = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'studyHallDemo_v1' && v.includes('DURING')) throw new DOMException('full', 'QuotaExceededError'); return o.call(this, k, v); }; }); h.go(); await p.waitForSelector('text=were deleted');
        ok('if late edits do not fit, the rest is kept and the message says so', await inGuest(p, 'FIRST') && /could not be kept/.test(await text(p)) && await p.evaluate(() => !Object.keys(localStorage).some(k => /_keep_|_acct_|_deleting_/.test(k)))); await p.context().close(); })(),
      (async () => { const f = mk(), p = await open(browser, f); p.context().setDefaultTimeout(30000); await settings(p); await signIn(p, 'a@example.com', { shared: true }); await synced(p); await p.evaluate(add, 'SHARED'); await upload(f, p); await refuse(p); await del(p); await p.waitForSelector('text=saving to your account is paused'); await p.evaluate(add, 'AFTER');
        await p.click('#acctCard button:text-is("Sign out")'); await p.waitForSelector('text=Sign out anyway'); ok('shared computer: sign-out after a half-finished deletion asks before losing work', await seen(p, 'AFTER'));
        await p.click('button:text-is("Sign out anyway")'); await p.waitForSelector('#acctEmail'); ok('shared computer: and then leaves nothing behind', await p.evaluate(() => ![...Object.keys(sessionStorage), ...Object.keys(localStorage)].some(k => /_acct_|_deleting_|_keep_|_session/.test(k)))); await p.context().close(); })(),
      (async () => { const f = mk(), p = await signedIn(f); await synced(p); await p.evaluate(add, 'X1'); await upload(f, p); const o = await second(p); const h = await hold(p, '**/accounts:delete**', 'POST'); await del(p); await soon(h.started, 'the held request'); await o.click('#acctCard button:text-is("Sign out")'); const ask = o.locator('button:text-is("Sign out anyway")'); await o.waitForTimeout(300); if (await ask.count()) await ask.click(); await o.waitForSelector('#acctEmail'); await signIn(o, 'a@example.com'); await o.waitForTimeout(800); const uploaded = !!f.docs.a; h.go(); await p.waitForSelector('text=were deleted');
        ok('signing in again during a deletion cannot bring the cloud copy back', !uploaded && !f.docs.a && !f.users.a); await p.context().close(); })(),
      (async () => { const f = mk(), g = guestState('Biology'); g.subjects[0].materials = [{ id: 'file1', name: 'notes.txt', stored: 'idb' }]; const p = await open(browser, f, { seed: g }); p.context().setDefaultTimeout(30000); await settings(p); await p.evaluate(() => idbPut('file1', 'data:text/plain,hi')); await signIn(p, 'a@example.com'); await p.click('text=Start with my account only'); await synced(p); await p.evaluate(add, 'M'); await p.evaluate(() => { state.subjects[0].materials = [{ id: 'file2', name: 'b.txt', stored: 'idb' }]; save(); return Promise.all([idbPut('file2', 'data:text/plain,b'), idbTx('readwrite', st => st.put({ id: 'orphan', dataUrl: 'data:text/plain,o', t: Date.now() - 8 * 864e5 }))]); });
        await p.reload(); await p.waitForSelector('#navDash'); for (let i = 0; i < 50 && (await p.evaluate(() => idbKeys())).includes('orphan'); i++) await p.waitForTimeout(100); /* removed after the first sync, and only when a week old */ ok('signed in: files of guest plans survive the start-up cleanup, orphans do not', await p.evaluate(() => idbKeys().then(k => k.includes('file1') && k.includes('file2') && !k.includes('orphan'))));
        await p.evaluate(() => doDelete(state.subjects[0].id)); await p.waitForTimeout(300); ok('deleting a plan still deletes its own file', await p.evaluate(() => idbKeys().then(k => !k.includes('file2') && k.includes('file1')))); await p.context().close(); })(),
      (async () => { const f = mk(), g = guestState('Biology'); g.subjects[0].materials = [{ id: 'file1', name: 'notes.txt', stored: 'idb' }]; const p = await open(browser, f, { seed: g }); p.context().setDefaultTimeout(30000); await p.evaluate(() => { state.subjects.push(Object.assign(JSON.parse(JSON.stringify(state.subjects[0])), { id: 'copy' })); save(); return idbPut('file1', 'data:text/plain,hi'); });
        await p.evaluate(() => doDelete('copy')); await p.waitForTimeout(300); const kept = await p.evaluate(() => idbGet('file1')); await p.evaluate(() => { state.currentSubjectId = state.subjects[0].id; removeMaterialSubject('file1'); }); await p.waitForTimeout(300);
        ok('a file used by two plans goes only when the last one lets go', !!kept && !(await p.evaluate(() => idbGet('file1')))); await p.context().close(); })(),
      (async () => { const f = mk(), p = await signedIn(f); await synced(p); await p.evaluate(add, 'X1'); await upload(f, p); await p.evaluate(() => { localStorage.setItem('studyHallDemo_deleting_a', 'busy ' + Date.now()); localStorage.setItem('studyHallDemo_v1_keep_a', '{}'); });
        await p.reload(); await settings(p); await p.waitForTimeout(1800); const told = /did not finish|deleted a moment ago/.test(await text(p)); await p.click('#acctCard button:text-is("Sign out")'); await p.waitForSelector('#acctEmail'); await signIn(p, 'a@example.com'); await p.waitForSelector('text=starts again within a minute'); const t = f.docs.a.t; await p.evaluate(add, 'AGAIN');
        await p.evaluate(() => { const real = Date.now; Date.now = () => real() + 61000; }); await upload(f, p); ok('after an interrupted deletion, signing in again explains the pause and then syncs', told && f.docs.a.t !== t);
        await p.evaluate(() => localStorage.setItem('studyHallDemo_deleting_a', 'busy ' + (Date.now() - 200000))); // long ago (this page's clock runs 61 seconds ahead)
        await p.reload(); await settings(p); await synced(p); ok('and the spare copy is cleaned up', await p.evaluate(() => !localStorage.getItem('studyHallDemo_v1_keep_a'))); await p.context().close(); })(),
      (async () => { const f = mk(), p = await signedIn(f); await synced(p); await p.evaluate(() => { state.quickTasks.push({ id: 'big', text: 'z'.repeat(260000), done: false }); save(); }); await upload(f, p); const o = await second(p);
        const d = await signedIn(f); await synced(d); await d.evaluate(add, 'REMOTE'); await upload(f, d);
        await o.evaluate(() => { const D = window.DecompressionStream; window.DecompressionStream = function (x) { const s = new D(x); return { writable: s.writable, readable: s.readable.pipeThrough(new TransformStream({ async transform(c, k) { if (!window.held) { window.held = true; await new Promise(r => { window.go = r; }); } k.enqueue(c); } })) }; }; window.dispatchEvent(new Event('online')); });
        await o.waitForFunction(() => window.held); await p.evaluate(() => StudyHallAccounts.act('signOutAnyway')); await p.waitForSelector('#acctEmail'); await o.waitForFunction(() => !localStorage.getItem('studyHallDemo_session')); await o.evaluate(() => window.go()); await o.waitForTimeout(400); await o.close();
        await signIn(p, 'a@example.com'); await synced(p); await p.waitForFunction(() => JSON.stringify(state).includes('REMOTE'), null, { timeout: 5000 }).catch(() => {}); await saveNow(d); await synced(d);
        ok('a sync dropped by an account change does not delete work from other devices', await seen(p, 'REMOTE') && await seen(d, 'REMOTE')); await d.context().close(); await p.context().close(); })()
    ]);
  }
  // Deleting an account stops Premium first (made-up answers from the Worker). With the flags off a free account is deleted as before, also when the Worker does not answer.
  {
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, SOLD = '&flag=billing:on', OFF = { state: 'member', renews: false }, NONE = { nothing: true };
    const run = async ({ flags = '', cancel = NONE, leave = { ok: true }, fail = {} }) => {
      const f = fakeFirebase(); for (const uid of ['a', 'b']) f.users[uid] = { uid, email: uid + '@example.com', pw: 'pw-123456', verified: true }; f.docs.b = { blob: 'someone else', t: 't' };
      const g = guestState('Biology'); g.subjects[0].materials = [{ id: 'file1', name: 'n.txt', stored: 'idb' }]; const p = await open(browser, f, { seed: g }); p.context().setDefaultTimeout(30000); const c = { f, p, steps: [], auth: [], cancel, leave, fail };
      const note = (name, r) => { c.steps.push(name); if (/cancel|leave/.test(name)) c.auth.push(r.request().headers().authorization); };
      await p.route('**/premium/*', async r => { const q = r.request(); if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors }); const name = q.url().split('/').pop(); if (!['cancel', 'leave'].includes(name)) return r.fulfill({ status: 503, headers: cors, json: {} }); note(name, r); const a = c[name]; if (a === 'hang') return; if (a.held) await a.held; if (a === 'down') return r.abort(); return r.fulfill({ status: a.error ? 502 : 200, headers: cors, json: a }); });
      const step = (url, method, name) => p.route(url, r => { if (r.request().method() !== method) return r.fallback(); note(name, r); return c.fail[name] ? r.fulfill({ status: 500, headers: cors, json: { error: { message: 'BROKEN' } } }) : r.fallback(); }); await step('**/documents/users/a**', 'DELETE', 'cloud'); await step('**/accounts:delete**', 'POST', 'login');
      await p.evaluate(() => idbPut('file1', 'data:text/plain,hi')); if (flags) { await p.goto(PAGE + '?' + flags.slice(1)); await p.waitForSelector('#navDash'); }
      await settings(p); await signIn(p, 'a@example.com'); await p.click('text=Start with my account only'); await p.waitForSelector('text=Saved to your account just now'); await p.evaluate(() => { state.quickTasks.push({ id: 'MINE', text: 'MINE', done: false }); save(); });
      c.press = async (until = 'text=were deleted') => { await p.click('text=Delete my account'); c.question = await text(p); await p.click('text=Really delete'); await p.waitForSelector(until); await p.waitForTimeout(300); return text(p); };
      c.intact = () => !!f.users.a && !c.steps.includes('cloud') && !c.steps.includes('login');
      c.end = async () => { ok('deletion: another account and guest files stay: ' + c.name, !!f.users.b && f.docs.b.blob === 'someone else' && !!(await p.evaluate(() => idbGet('file1'))) && !p.errs.length, p.errs.join()); await p.context().close(); }; return c; };
    const cases = [
      // While a deletion runs, nothing else can be done with the account in that tab: a sign-out in between used to lose the plans.
      ...[['the Premium question', false], ['the cloud delete', true]].map(([name, cloud]) => async () => {
        let go; const held = new Promise(r => { go = r; }), c = await run({ cancel: cloud ? NONE : { nothing: true, held } }), p = c.p; c.name = 'pressing during ' + name;
        if (cloud) await p.route('**/documents/users/a**', async r => { if (r.request().method() === 'DELETE') await held; return r.fallback(); });
        await p.click('text=Delete my account'); await p.click('text=Really delete'); await p.waitForTimeout(500);
        ok('deletion: during ' + name + ' the card says so and its buttons are off', /Deleting your account/.test(await text(p)) && await p.evaluate(() => [...document.querySelectorAll('#acctCard button')].every(b => b.disabled)));
        await p.evaluate(() => { for (const a of ['signOut', 'signOutAnyway', 'del', 'del', 'sync']) StudyHallAccounts.act(a); }); await p.waitForTimeout(500); const waiting = !!c.f.users.a && await p.evaluate(() => StudyHallAccounts.uid()) === 'a'; go(); await p.waitForSelector('text=were deleted'); await p.waitForTimeout(500);
        ok('deletion: sign-out and a second press during ' + name + ' do nothing, and the plans are kept', waiting && !c.f.users.a && c.steps.filter(x => x === 'cancel').length === 1 && /Plans on this device were kept/.test(await text(p)) && await p.evaluate(() => JSON.stringify(state).includes('MINE') && localStorage.getItem('studyHallDemo_v1').includes('MINE')), c.steps.join()); await c.end(); }),
      async () => { let go; const held = new Promise(r => { go = r; }), c = await run({ cancel: { nothing: true, held } }), p = c.p; c.name = 'account switched in another tab'; await p.click('text=Delete my account'); await p.click('text=Really delete'); await p.waitForTimeout(400);
        await p.evaluate(() => { const k = 'studyHallDemo_session', v = JSON.parse(localStorage.getItem(k)); v.uid = 'b'; localStorage.setItem(k, JSON.stringify(v)); }); go(); await p.waitForSelector('text=changed in another tab'); await p.waitForTimeout(500);
        ok('deletion: another account signed in during the Premium question: nothing is deleted', c.intact() && !/not deleted|were deleted/.test(await text(p)) && await p.evaluate(() => localStorage.getItem('studyHallDemo_acct_a').includes('MINE') && !Object.keys(localStorage).some(k => /_keep_|_deleting_/.test(k))), c.steps.join() + ' ' + await text(p)); await c.end(); },
      async () => { const c = await run({}), p = c.p; c.name = 'sign-out pressed first'; let go, asked; const held = new Promise(r => { go = r; }), wait = new Promise(r => { asked = r; }); let del; const cloud = new Promise(r => { del = r; });
        await p.route('**/documents/users/a**', async r => { const m = r.request().method(); if (m === 'DELETE') { asked(); await cloud; } else if (m !== 'OPTIONS') await held; return r.fallback(); });
        await p.click('#acctCard button:text-is("Sign out")'); await p.waitForSelector('text=Saving to your account...'); await p.click('text=Delete my account'); await p.click('text=Really delete'); await soon(wait, 'the held delete'); go(); await p.waitForTimeout(1500);
        ok('deletion: a sign-out that was still waiting does not finish in the middle, and the card still says what runs', /Deleting your account/.test(await text(p)) && await p.evaluate(() => StudyHallAccounts.uid()) === 'a', await text(p)); del(); await p.waitForSelector('text=were deleted', { timeout: 8000 }).catch(() => {});
        ok('deletion: and the plans are kept', !c.f.users.a && /Plans on this device were kept/.test(await text(p)) && await p.evaluate(() => JSON.stringify(state).includes('MINE') && localStorage.getItem('studyHallDemo_v1').includes('MINE')), await text(p)); await c.end(); },
      ...[['during the first tab\'s cloud delete', false], ['after both asked about Premium', true]].map(([when, both]) => async () => { const c = await run({ flags: SOLD, cancel: OFF }), p = c.p; c.name = 'two tabs, ' + when; let go, asked; const held = new Promise(r => { go = r; }), wait = new Promise(r => { asked = r; });
        const o = await p.context().newPage(); o.errs = []; await o.goto(PAGE + '?flag=billing:on'); await settings(o); await o.waitForSelector('text=Saved to your account just now'); const press = async t => { await t.click('text=Delete my account'); await t.click('text=Really delete'); };
        let free; const question = new Promise(r => { free = r; }); if (both) await o.route('**/premium/cancel', async r => { await question; return r.fulfill({ headers: cors, json: OFF }); });
        await p.route('**/accounts:delete**', async r => { if (r.request().method() === 'POST') { asked(); await held; } return r.fallback(); });
        if (both) await press(o); await press(p); await soon(wait, 'the held delete'); if (both) free(); else await o.click('text=Delete my account'); await o.waitForSelector('text=already being deleted in another tab');
        ok('deletion: a second tab, ' + when + ', stops and leaves the first one marked as running', /^busy /.test(await p.evaluate(() => localStorage.getItem('studyHallDemo_deleting_a')) || '') && !c.f.docs.a); await saveNow(o); await o.waitForTimeout(500); ok('deletion: so it cannot upload the plans again, ' + when, !c.f.docs.a);
        go(); await p.waitForSelector('text=were deleted'); await o.close(); await c.end(); }),
      async () => { const c = await run({}), p = c.p; c.name = 'last answer lost'; let n = 0; await p.route('**/accounts:delete**', async r => { if (r.request().method() !== 'POST') return r.fallback(); if (!n++) { delete c.f.users.a; return r.abort(); } return r.fulfill({ status: 400, headers: cors, json: { error: { message: 'USER_NOT_FOUND' } } }); }); const said = await c.press();
        ok('deletion: a lost answer to the last step is asked again, and a login that is gone counts as deleted', n === 2 && /Plans on this device were kept/.test(said), n + ' ' + said); await c.end(); },
      async () => { const c = await run({}), p = c.p; c.name = 'no connection at the last step'; await p.route('**/accounts:delete**', r => r.request().method() === 'POST' ? r.abort() : r.fallback()); const said = await c.press('text=saving to your account is paused');
        ok('deletion: if it stays unknown, the student is told to save a backup before signing out', /Save a backup file/.test(said) && await p.evaluate(() => JSON.stringify(state).includes('MINE')), said); await c.end(); },
      async () => { const c = await run({ cancel: NONE }), p = c.p; c.name = 'cloud delete hangs'; await p.route('**/documents/users/a**', r => r.request().method() === 'DELETE' ? undefined : r.fallback()); await p.click('text=Delete my account'); await p.click('text=Really delete'); await p.waitForSelector('text=You can reload', { timeout: 25000 }); await p.reload(); await settings(p);
        ok('deletion: a delete that hangs says that reloading is safe, and it is', await p.evaluate(() => JSON.stringify(state).includes('MINE') && ![...document.querySelectorAll('#acctCard button')].find(b => b.textContent === 'Sign out').disabled)); await c.end(); },
      async () => { const c = await run({ cancel: 'down' }); c.name = 'sold before, all flags off again'; await c.p.evaluate(() => { STUDYHALL_CONFIG.premiumSold = true; }); await c.press('text=Nothing was deleted'); ok('deletion: once Premium has been sold, turning every flag off does not remove the protection', c.intact(), c.steps.join());
        const src = fs.readFileSync(path.join(root, 'app.js'), 'utf8'); ok('selling cannot be turned on without premiumSold', /[{,]billing:/.test(src) && /premiumSold:(true|false)/.test(src) && (/[{,]billing:false/.test(src) || /premiumSold:true/.test(src))); await c.end(); },
      async () => { const c = await run({ flags: '&flag=premiumPay:on', cancel: 'down' }); c.name = 'buying closed later'; await c.press('text=Nothing was deleted'); ok('deletion: with buying closed again a member is still protected while premiumPay is on', c.intact(), c.steps.join()); await c.end(); },
      async () => { const c = await run({}); c.name = 'free account'; const said = await c.press(); ok('deletion: a free account is asked about once, then deleted as before, and leaves no record at our service', c.steps.join() === 'cancel,cloud,login' && !c.f.users.a && /Your account and cloud data were deleted\. Plans on this device were kept\./.test(said) && !/Paid time/.test(c.question), c.steps.join()); await c.end(); },
      ...['down', 'hang', { error: 'upstream' }, { error: 'off' }].map(cancel => async () => { const c = await run({ cancel }); c.name = 'not sold yet, ' + JSON.stringify(cancel); await c.press(); ok('deletion: ' + c.name + ': still works', c.steps.join() === 'cancel,cloud,login' && !c.f.users.a, c.steps.join()); await c.end(); }),
      async () => { const c = await run({ flags: SOLD + '&flag=premiumPay:on', cancel: OFF }); c.name = 'member'; const said = await c.press(); ok('deletion: a member: cancel, cloud, login, leave, with the same sign-in', c.steps.join() === 'cancel,cloud,login,leave' && new Set(c.auth).size === 1 && /^Bearer tok/.test(c.auth[0]) && /were deleted/.test(said), c.steps.join() + ' ' + c.auth); ok('deletion: a member is told before that paid time is lost', /Paid time that is left is lost, and plans made with Premium on this device become view only/.test(c.question)); await c.end(); },
      ...['down', 'hang', { error: 'upstream' }, { state: 'member', renews: true }, {}].map(cancel => async () => { const c = await run({ flags: SOLD, cancel }); c.name = 'sold, ' + JSON.stringify(cancel); const said = await c.press('text=Nothing was deleted'); ok('deletion: ' + c.name + ': nothing is deleted while renewal may still be on', c.intact() && !c.steps.includes('leave') && /Premium stops renewing/.test(said) && await c.p.evaluate(() => JSON.stringify(state).includes('MINE') && !Object.keys(localStorage).some(k => /_keep_|_deleting_/.test(k))), c.steps.join());
        c.cancel = OFF; c.steps.length = 0; await c.press(); ok('deletion: ' + c.name + ': trying again finishes', c.steps.join() === 'cancel,cloud,login,leave' && !c.f.users.a, c.steps.join()); await c.end(); }),
      async () => { const c = await run({ flags: SOLD, cancel: OFF, fail: { cloud: true } }); c.name = 'cloud fails'; const said = await c.press('text=account was not deleted'); ok('deletion: the cloud copy cannot be removed: the login stays, and the message says Premium will not renew', c.steps.join() === 'cancel,cloud' && /Premium will not renew/.test(said) && !!c.f.users.a, c.steps.join()); c.fail = {}; c.steps.length = 0; await c.press(); ok('deletion: and a retry finishes', c.steps.join() === 'cancel,cloud,login,leave' && !c.f.users.a, c.steps.join()); await c.end(); },
      async () => { const c = await run({ flags: SOLD, cancel: OFF, fail: { login: true } }); c.name = 'login fails'; const said = await c.press('text=saving to your account is paused'); ok('deletion: the login cannot be removed: leave is not called, and the message says Premium will not renew', c.steps.join() === 'cancel,cloud,login' && /Premium will not renew/.test(said), c.steps.join()); c.fail = {}; c.steps.length = 0; await c.press(); ok('deletion: and a retry after that finishes too', c.steps.join() === 'cancel,cloud,login,leave' && !c.f.users.a, c.steps.join()); await c.end(); },
      ...['down', { error: 'upstream' }].map(leave => async () => { const c = await run({ flags: SOLD, cancel: OFF, leave }); c.name = 'leave fails, ' + JSON.stringify(leave); const said = await c.press(); ok('deletion: ' + c.name + ': the account is still reported as deleted, after a second try', c.steps.join() === 'cancel,cloud,login,leave,leave' && /were deleted/.test(said) && !c.f.users.a, c.steps.join()); await c.end(); })
    ];
    await Promise.all(Array.from({ length: 5 }, async () => { for (let x; (x = cases.shift());) await x(); }));
  }
  // 7. shared computer
  // A signed-in student on a shared machine must never inherit the guest editor.
  {
    const guest=await open(browser,srv,{query:'?flag=topicFirst:on',seed:guestState('Guest plan','guest-edit')});
    await guest.evaluate(()=>{goEdit('guest-edit');document.getElementById('topicsInput').value='Private guest topic'});
    await settings(guest);
    const pending=await guest.evaluate(()=>!!draft && !!planOrigin && settingsOrigin?.pendingFields?.topicsInput==='Private guest topic');
    await signIn(guest,'ann@example.com',{shared:true});
    await guest.waitForSelector('#acctAuto');
    ok('shared sign-in clears the guest draft and both return points',pending && !guest.errs.length &&
      await guest.evaluate(()=>!draft && !settingsOrigin && !planOrigin));
    await guest.context().close();
  }
  const E = await open(browser, srv, { seed: guestState('Owner private', 'g3') }); await settings(E); await signIn(E, 'ann@example.com', { shared: true }); await E.waitForSelector('#acctAuto');
  const leak = await E.evaluate(() => ({ ls: Object.keys(localStorage).filter(k => /acct|session/.test(k)), ss: Object.keys(sessionStorage).filter(k => /acct|session/.test(k)) }));
  ok('shared computer: nothing of the account is kept in localStorage', leak.ls.length === 0 && leak.ss.length >= 2);
  ok('shared computer: the owner\'s guest plan was not uploaded or merged', !(await stateOf(E)).subjects.some(s => s.name === 'Owner private'));
  await E.evaluate(() => {
    goAdd(); draft.name = 'Private review'; document.getElementById('topicsInput').value = 'Mitosis';
    ikStartReview();
  });
  ok('shared review stays in the active session only', await E.evaluate(() =>
    StudyHallIntakeUI.active() && Object.keys(sessionStorage).some(k=>k.startsWith('studyHallDemo_intake_v1_coverage_')) &&
    !Object.keys(localStorage).some(k=>k.startsWith('studyHallDemo_intake_v1_coverage_'))));
  await settings(E);
  srv.quota = true; await E.evaluate(() => { state.quickTasks.push({ id: 'unsaved', text: 'unsaved', done: false }); save(); });
  await E.click('button:text-is("Sign out")'); await E.waitForSelector('text=Sign out anyway');
  ok('shared computer: sign-out with unsynced edits asks first and keeps them', (await stateOf(E)).quickTasks.some(q => q.id === 'unsaved') && await E.evaluate(() => Object.keys(sessionStorage).some(k => /acct/.test(k))));
  srv.quota = false; await E.click('button:text-is("Sign out anyway")'); await E.waitForSelector('text=Signed out');
  ok('shared computer: sign out wipes the account copy', await E.evaluate(() => Object.keys(sessionStorage).filter(k => /acct|session/.test(k)).length) === 0);
  ok('shared computer: owner guest plan is still there afterwards', (await stateOf(E)).subjects.some(s => s.name === 'Owner private'));
  ok('shared logout clears in-memory and session reviews before returning to guest', await E.evaluate(() =>
    !StudyHallIntakeUI.active() && !draft && !Object.keys(sessionStorage).some(k=>k.startsWith('studyHallDemo_intake_v1_'))));
  // 8. reload keeps the session; legacy key untouched
  await A.evaluate(() => localStorage.setItem('studyPlannerV2', '{"keep":"me"}')); const A2 = await A.context().newPage(); A2.errs = A.errs; await A.close(); A = A2; await A.goto(PAGE); /* a fresh page in the same browser context reads the live storage; a same-tab reload of a file:// page can read an older flushed copy */ await A.waitForSelector('#navDash'); await settings(A);
  ok('reload: still signed in', (await text(A)).includes('ann@example.com'));
  ok('studyPlannerV2 is untouched by accounts', await A.evaluate(() => localStorage.getItem('studyPlannerV2')) === '{"keep":"me"}');
  // 9. sign out on own device keeps cache; guest data back; delete account
  await A.click('button:text-is("Sign out")'); await A.waitForSelector('text=Signed out');
  ok('own device: sign out returns to guest mode and keeps the local account copy', (await text(A)).includes('Sign in') && await A.evaluate(() => !!localStorage.getItem('studyHallDemo_acct_u1') && !localStorage.getItem('studyHallDemo_session')));
  await signIn(A, 'ann@example.com'); await A.waitForSelector('#acctAuto'); await A.click('text=Delete my account'); await A.click('text=Really delete'); await A.waitForSelector('text=were deleted'); /* the Settings page also says "deleted" in its backup text */
  ok('delete account removes the cloud copy and the login', !srv.docs.u1 && Object.keys(srv.users).length === 0);
  ok('delete account keeps plans on the device', (await stateOf(A)).subjects.length > 0);
  // 3. verification link that lands on StudyMeadow itself (works even if a scanner opens the link first)
  { const F = open; const srv2 = fakeFirebase(); const V = await F(browser, srv2); await settings(V); await signUp(V, 'vee@example.com'); await V.waitForSelector('text=I have verified my email');
    const url = await V.url(); const V2 = await V.context().newPage(); V2.errs = []; await V2.goto(url.split('?')[0] + '?mode=verifyEmail&oobCode=good-vee@example.com&apiKey=x&lang=en'); await V2.waitForSelector('text=Confirm my email');
    ok('a verification link opens Settings with a confirm button and does not use the code by itself', Object.values(srv2.users)[0].verified === false && !V2.url().includes('oobCode'));
    await V2.click('text=Confirm my email'); await V2.waitForSelector('#acctAuto', { timeout: 15000 });
    for (let i = 0; i < 50 && !srv2.docs.u1; i++) await V2.waitForTimeout(100); // the first sync ends a moment after the button shows
    ok('pressing confirm verifies the email, signs the student in as already, and syncs', Object.values(srv2.users)[0].verified === true && !!srv2.docs.u1);
    const W = await open(browser, srv2); await W.goto(PAGE + '?mode=verifyEmail&oobCode=good-vee@example.com'); await W.waitForSelector('text=Confirm my email'); await W.click('text=Confirm my email'); await W.waitForSelector('text=already used');
    ok('a used link shows a clear message instead of a dead end', (await text(W)).includes('already used or has expired'));
    ok('no page errors in the verification flow', V.errs.length === 0 && V2.errs.length === 0 && W.errs.length === 0, V.errs.concat(V2.errs, W.errs).join(' | ')); }
  { const srv3 = fakeFirebase(); const R = await open(browser, srv3); await settings(R); await signUp(R, 'rae@example.com'); await R.waitForSelector('text=I have verified my email'); await R.click('button:text-is("Sign out")'); await R.waitForSelector('text=Signed out');
    await R.goto(PAGE + '?mode=resetPassword&oobCode=reset-rae@example.com&apiKey=x'); await R.waitForSelector('#acctNewPw'); ok('a password reset link opens a new-password box in StudyMeadow', !R.url().includes('oobCode'));
    await R.fill('#acctNewPw', 'new-pass-9'); await R.click('text=Set new password'); await R.waitForSelector('text=Password changed');
    ok('setting a new password changes it on the account', Object.values(srv3.users)[0].pw === 'new-pass-9');
    const R2 = await open(browser, srv3); await R2.goto(PAGE + '?mode=resetPassword&oobCode=reset-rae@example.com'); await R2.waitForSelector('#acctNewPw'); await R2.fill('#acctNewPw', 'again-1234'); await R2.click('text=Set new password'); await R2.waitForSelector('text=already used');
    ok('a used reset link shows a clear message', (await text(R2)).includes('already used or has expired'));
    ok('no page errors in the reset flow', R.errs.length === 0 && R2.errs.length === 0, R.errs.concat(R2.errs).join(' | ')); }
  { const srv5 = fakeFirebase(); const Q = await open(browser, srv5); await settings(Q); await signUp(Q, 'kay@example.com'); await Q.waitForSelector('text=I have verified my email');
    ok('the waiting screen no longer asks anyone to copy and paste first', !(await text(Q)).includes('Verify by pasting') && !(await text(Q)).includes('Copy link address') && (await text(Q)).includes('checks by itself'));
    let lookups = 0; Q.on('request', r => { if (r.url().includes('accounts:lookup')) lookups++; });
    await Q.waitForTimeout(35000);
    ok('an idle tab waiting for the email link checks only a few times (slower each time)', lookups >= 1 && lookups <= 4, 'lookups in 35 s: ' + lookups);
    Object.values(srv5.users)[0].verified = true; // the student tapped the link in the email (possibly in another tab)
    await Q.evaluate(() => window.dispatchEvent(new Event('focus'))); // and came back to this tab
    await Q.waitForSelector('#acctAuto', { timeout: 15000 });
    for (let i = 0; i < 100 && !srv5.docs.u1; i++) await Q.waitForTimeout(50); // the card says so before the upload has finished
    ok('coming back after tapping the email link is noticed by itself and starts the first upload, with no pasting', Object.values(srv5.users)[0].verified === true && !!srv5.docs.u1);
    ok('no page errors in the auto-check flow', Q.errs.length === 0, Q.errs.join(' | ')); }
  { const srv6 = fakeFirebase(); const G = await open(browser, srv6, { seed: guestState('Guest plans') }); await settings(G); await signUp(G, 'gus@example.com');
    await G.waitForSelector('text=Add the plans on this device to your account?', { timeout: 15000 });
    Object.values(srv6.users)[0].verified = true; // the email was confirmed while the question is still open
    await G.waitForTimeout(7000); // longer than the 5 second check
    await G.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
    await G.waitForTimeout(2500);
    ok('the email check waits while the add-guest-plans question is open', (await text(G)).includes('Add the plans on this device'));
    ok('leaving the tab while that question is open uploads nothing', !srv6.docs.u1);
    await G.evaluate(() => { Object.defineProperty(document, 'hidden', { value: false, configurable: true }); });
    await G.click('text=Start with my account only'); await G.waitForSelector('#acctAuto', { timeout: 15000 });
    ok('answering the question then syncs normally', Object.values(srv6.users)[0].verified === true);
    ok('no page errors in the guest question flow', G.errs.length === 0, G.errs.join(' | ')); }
  { const srv7 = fakeFirebase(); const Y = await open(browser, srv7, { seed: guestState('Physics', 'g2') }); await settings(Y); await signUp(Y, 'yan@example.com');
    await Y.waitForSelector('text=Add my plans'); await Y.click('text=Add my plans'); await Y.waitForSelector('text=We sent you a verification email'); /* shown once the app's own first check is over: a check still under way would already see the confirmed email */
    await Y.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); }); // this tab is in the background
    Object.values(srv7.users)[0].verified = true; // confirmed on another device, which then uploads its own plans
    const X = await open(browser, srv7, { seed: guestState('Biology', 'g3') }); await settings(X); await signIn(X, 'yan@example.com'); await X.waitForSelector('text=Add my plans'); await X.click('text=Add my plans');
    for (let i = 0; i < 100 && !srv7.docs.u1; i++) await X.waitForTimeout(50);
    const before = srv7.docs.u1 && srv7.docs.u1.blob;
    let failReads = 1; await Y.route('**/documents/users/**', r => { if (r.request().method() === 'GET' && failReads-- > 0) return r.abort(); return r.fallback(); }); // the first cloud read fails
    await Y.evaluate(() => { Object.defineProperty(document, 'hidden', { value: false, configurable: true }); window.dispatchEvent(new Event('focus')); });
    for (let i = 0; i < 100 && failReads > 0; i++) await Y.waitForTimeout(200); await Y.waitForTimeout(1500); // a slow machine may not have asked yet
    ok('the first cloud read really was made to fail', failReads <= 0);
    ok('a failed cloud read does not let the next sync combine without asking', srv7.docs.u1.blob === before);
    for (let i = 0; i < 6 && !(await Y.locator('text=Combine both').count()); i++) { await Y.evaluate(() => window.dispatchEvent(new Event('focus'))); await Y.waitForTimeout(3000); }
    await Y.waitForSelector('text=Combine both', { timeout: 30000 });
    ok('noticing the confirmed email on a device that has its own plans asks before anything is uploaded', !!before && srv7.docs.u1.blob === before);
    ok('no page errors in the two-device flow', Y.errs.length === 0 && X.errs.length === 0, Y.errs.concat(X.errs).join(' | ')); }
  { const srv8 = fakeFirebase(); const Y = await open(browser, srv8, { seed: guestState('Physics', 'g2') }); await settings(Y); await signUp(Y, 'zed@example.com');
    await Y.waitForSelector('text=Add my plans'); await Y.click('text=Add my plans'); await Y.waitForSelector('text=I have verified my email');
    await Y.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); });
    Object.values(srv8.users)[0].verified = true;
    let release; const gate = new Promise(r => { release = r; }); let held = false;
    await Y.route('**/documents/users/**', async r => { if (r.request().method() === 'GET' && !held) { held = true; await gate; return r.abort(); } return r.fallback(); });
    await Y.evaluate(() => { Object.defineProperty(document, 'hidden', { value: false, configurable: true }); window.dispatchEvent(new Event('focus')); });
    for (let i = 0; i < 100 && !held; i++) await Y.waitForTimeout(50);
    await Y.evaluate(() => localStorage.removeItem('studyHallDemo_session')); // another tab signed this account out while the cloud read was waiting
    release(); await Y.waitForTimeout(1500);
    ok('a failed check never writes a signed-out session back', held && !(await Y.evaluate(() => localStorage.getItem('studyHallDemo_session'))));
    ok('no page errors in the signed-out-during-check flow', Y.errs.length === 0, Y.errs.join(' | ')); }
  { const srv9 = fakeFirebase(); const X = await open(browser, srv9, { seed: guestState('Biology', 'g3') }); await settings(X); await signUp(X, 'ivy@example.com');
    await X.waitForSelector('text=Add my plans'); await X.click('text=Add my plans'); await X.waitForSelector('text=I have verified my email'); Object.values(srv9.users)[0].verified = true; await pressVerified(X);
    for (let i = 0; i < 100 && !srv9.docs.u1; i++) await X.waitForTimeout(50);
    const cloud = srv9.docs.u1 && srv9.docs.u1.blob;
    const openChoice = async () => { const Z = await open(browser, srv9, { seed: guestState('Physics', 'g2') }); await settings(Z); await signIn(Z, 'ivy@example.com'); await Z.waitForSelector('text=Add my plans'); await Z.click('text=Add my plans'); await Z.waitForSelector('text=Combine both'); return Z; };
    const Z = await openChoice();
    await Z.evaluate(() => { window.__acct = true; }); await Z.click('button:text-is("Sign out")'); await Z.waitForTimeout(3000);
    ok('signing out while the combine question is open uploads nothing', !!cloud && srv9.docs.u1.blob === cloud);
    const Z2 = await openChoice(); await Z2.reload(); await Z2.waitForSelector('#navDash'); await Z2.click('#navSet'); await Z2.waitForSelector('text=Combine both', { timeout: 15000 });
    ok('reloading while the combine question is open asks again and uploads nothing', srv9.docs.u1.blob === cloud);
    { const Z3 = await openChoice(); let fails = 1; await Z3.context().route('**/documents/users/**', r => { if (r.request().method() === 'GET' && fails-- > 0) return r.abort(); return r.fallback(); });
      await Z3.reload(); await Z3.waitForSelector('#navDash'); await Z3.click('#navSet');
      await Z3.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); // leaving the tab right away
      await Z3.waitForSelector('text=Combine both', { timeout: 40000 }); await Z3.waitForTimeout(1500);
      ok('reloading when the cloud cannot be read still asks before any upload', fails < 0 || fails === 0 ? srv9.docs.u1.blob === cloud : false);
      ok('no page errors when the cloud read fails at startup', Z3.errs.length === 0, Z3.errs.join(' | ')); for (const c of [Z3]) await c.context().close().catch(() => {}); }
    { const Z4 = await openChoice(); let lf = 1; await Z4.context().route('**/accounts:lookup**', r => { if (lf-- > 0) return r.abort(); return r.fallback(); });
      await Z4.reload(); await Z4.waitForSelector('#navDash'); await Z4.click('#navSet');
      await Z4.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
      await Z4.waitForSelector('text=Combine both', { timeout: 40000 }); await Z4.waitForTimeout(1500);
      ok('reloading when the account check fails still asks before any upload', lf <= 0 && srv9.docs.u1.blob === cloud);
      ok('no page errors when the account check fails at startup', Z4.errs.length === 0, Z4.errs.join(' | ')); for (const c of [Z4]) await c.context().close().catch(() => {}); }
    { const srvA = fakeFirebase(); const N = await open(browser, srvA, { seed: guestState('Chemistry', 'g4') }); await settings(N); await signUp(N, 'nia@example.com');
      await N.waitForSelector('text=Add my plans'); await N.click('text=Add my plans'); await N.waitForSelector('text=I have verified my email');
      await N.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); }); /* this page's own 10 second check must not notice first: the reload below should */
      Object.values(srvA.users)[0].verified = true; // confirmed elsewhere; this device has plans and the account has no cloud copy yet
      let failed = 0, down = true; /* down until the check below is made: a second try that works would rightly upload */ await N.context().route('**/documents/users/**', r => { if (r.request().method() === 'GET' && down) { failed++; return r.abort(); } return r.fallback(); });
      await N.reload(); await N.waitForSelector('#navDash'); await N.click('#navSet'); for (let i = 0; i < 100 && !failed; i++) await N.waitForTimeout(200); await N.waitForTimeout(2500); // wait until the read really failed (a slow machine may not have asked yet)
      ok('an unreadable cloud at startup never offers to replace plans with an empty account', failed > 0 && !(await text(N)).includes('Use my account copy only') && !srvA.docs.u1, 'failed=' + failed + ' choice=' + (await text(N)).includes('Use my account copy only') + ' doc=' + !!srvA.docs.u1);
      down = false; await N.evaluate(() => { window.dispatchEvent(new Event('online')); }); // tries again now, not after the growing wait between tries
      for (let i = 0; i < 600 && !srvA.docs.u1; i++) await N.waitForTimeout(100);
      ok('once the cloud can be read again the plans upload normally', !!srvA.docs.u1 && (await stateOf(N)).subjects.some(s => s.name === 'Chemistry'));
      ok('no page errors when the cloud is unreadable and empty', N.errs.length === 0, N.errs.join(' | ')); for (const c of [N]) await c.context().close().catch(() => {}); }
    { const srvB = fakeFirebase(); const Xb = await open(browser, srvB, { seed: guestState('Biology', 'g3') }); await settings(Xb); await signUp(Xb, 'bo@example.com');
      await Xb.waitForSelector('text=Add my plans'); await Xb.click('text=Add my plans'); await Xb.waitForSelector('text=I have verified my email'); Object.values(srvB.users)[0].verified = true; await pressVerified(Xb);
      for (let i = 0; i < 100 && !srvB.docs.u1; i++) await Xb.waitForTimeout(50);
      const cloudB = srvB.docs.u1 && srvB.docs.u1.blob;
      const Yb = await open(browser, srvB, { seed: guestState('Physics', 'g2') }); await settings(Yb);
      let bf = 1; await Yb.context().route('**/documents/users/**', r => { if (r.request().method() === 'GET' && bf-- > 0) return r.abort(); return r.fallback(); });
      await signIn(Yb, 'bo@example.com'); await Yb.waitForSelector('text=Add my plans'); await Yb.click('text=Add my plans'); await Yb.waitForTimeout(3000);
      await saveNow(Yb); await Yb.waitForTimeout(2000);
      ok('a failed cloud read at sign-in lets nothing upload before the combine question', bf <= 0 && srvB.docs.u1.blob === cloudB);
      await pressVerified(Yb); await Yb.waitForSelector('text=Combine both', { timeout: 15000 });
      ok('trying again after a failed read at sign-in shows the combine question', srvB.docs.u1.blob === cloudB);
      ok('no page errors in the failed-read sign-in flow', Yb.errs.length === 0, Yb.errs.join(' | ')); for (const c of [Yb]) await c.context().close().catch(() => {}); }
    { const srvC = fakeFirebase(); const Pa = await open(browser, srvC, { seed: guestState('Biology', 'g3') }); await settings(Pa); await signUp(Pa, 'abe@example.com');
      await Pa.waitForSelector('text=Add my plans'); await Pa.click('text=Add my plans'); await Pa.waitForSelector('text=I have verified my email'); Object.values(srvC.users)[0].verified = true; await pressVerified(Pa);
      for (let i = 0; i < 100 && !srvC.docs.u1; i++) await Pa.waitForTimeout(50);
      srvC.users.bee = { uid: 'bee', email: 'bee@example.com', pw: 'pw-123456', verified: true }; srvC.docs.bee = JSON.parse(JSON.stringify(srvC.docs.u1));
      let pf = 1; await Pa.context().route('**/documents/users/u1**', r => { if (r.request().method() === 'GET' && pf-- > 0) return r.abort(); return r.fallback(); }); // account A's startup read fails
      await Pa.reload(); await Pa.waitForSelector('#navDash'); await Pa.click('#navSet'); await Pa.waitForTimeout(2500);
      await Pa.click('button:text-is("Sign out")'); await Pa.waitForSelector('button:text-is("Sign out anyway"), #acctEmail', { timeout: 15000 }); const any = Pa.locator('button:text-is("Sign out anyway")'); if (await any.count()) await any.click(); await Pa.waitForSelector('#acctEmail');
      await signIn(Pa, 'bee@example.com'); await Pa.waitForTimeout(20000); // longer than A's 15 second retry
      ok('no page errors when switching accounts during a retry', Pa.errs.length === 0, Pa.errs.join(' | ')); for (const c of [Pa]) await c.context().close().catch(() => {}); }
    { const Zs = await open(browser, srv9, { seed: guestState('Physics', 'g2') }); await settings(Zs);
      let held; const gate = new Promise(r => { held = r; }); let seen = false;
      await Zs.context().route('**/documents/users/**', async r => { if (r.request().method() === 'GET' && !seen) { seen = true; await gate; } return r.fallback(); });
      await signIn(Zs, 'ivy@example.com'); await Zs.waitForSelector('text=Add my plans'); await Zs.click('text=Add my plans');
      for (let i = 0; i < 100 && !seen; i++) await Zs.waitForTimeout(50);
      await Zs.click('button:text-is("Sign out")'); await Zs.waitForTimeout(500); held(); const anyZ = Zs.locator('button:text-is("Sign out anyway")'); if (await anyZ.count()) await anyZ.click(); await Zs.waitForSelector('#acctEmail'); await Zs.waitForTimeout(1500); // sign-out is finished before the cloud is checked
      ok('signing out while the first account read is still pending uploads nothing', seen && srv9.docs.u1.blob === cloud);
      ok('no page errors when signing out during the first account read', Zs.errs.length === 0, Zs.errs.join(' | ')); for (const c of [Zs]) await c.context().close().catch(() => {}); }
    { const Zh = await openChoice(); let hung = 0; await Zh.context().route('**/documents/users/**', async r => { if (r.request().method() === 'GET' && hung++ === 0) return; /* never answered */ return r.fallback(); });
      await Zh.reload(); await Zh.waitForSelector('#navDash'); await Zh.click('#navSet');
      await Zh.waitForSelector('text=Combine both', { timeout: 70000 }); // the stuck read is given up after 30 s and tried again
      ok('a startup read that never answers is retried, and the combine question still comes first', hung >= 2 && srv9.docs.u1.blob === cloud);
      ok('no page errors when a startup read never answers', Zh.errs.length === 0, Zh.errs.join(' | ')); for (const c of [Zh]) await c.context().close().catch(() => {}); }
    { const Zq = await open(browser, srv9, { seed: guestState('Physics', 'g2') }); await settings(Zq); let hung2 = 0;
      let failOld; const oldRead = new Promise(res => { failOld = res; });
      await Zq.context().route('**/documents/users/**', async r => { if (r.request().method() === 'GET' && hung2++ === 0) { await oldRead; return r.abort(); } /* answered only after the retry */ return r.fallback(); });
      await signIn(Zq, 'ivy@example.com'); await Zq.waitForSelector('text=Add my plans'); await Zq.click('text=Add my plans');
      await Zq.waitForSelector('text=Combine both', { timeout: 70000 }); // the stuck first read is given up and tried again without a reload
      ok('a sign-in read that never answers is retried, and the combine question still comes first', hung2 >= 2 && srv9.docs.u1.blob === cloud);
      await Zq.click('text=Combine both'); let synced2 = false; for (let i = 0; i < 60 && !synced2; i++) { await Zq.waitForTimeout(250); synced2 = (await Zq.locator('text=Saved to your account just now').count()) > 0; }
      ok('after a hung sign-in read, Combine both syncs (saving is not left blocked)', synced2);
      failOld(); await Zq.waitForTimeout(1500); await saveNow(Zq).catch(() => {}); await Zq.waitForTimeout(1000);
      ok('an old read that fails after the retry succeeded does not mark the account unconfirmed', (await Zq.locator('text=Copy the link address').count()) === 0 && (await Zq.locator('text=Saved to your account just now').count()) > 0);
      ok('no page errors when a sign-in read never answers', Zq.errs.length === 0, Zq.errs.join(' | ')); for (const c of [Zq]) await c.context().close().catch(() => {}); }
    ok('no page errors in the unanswered-question flows', Z.errs.length === 0 && Z2.errs.length === 0, Z.errs.concat(Z2.errs).join(' | ')); for (const c of [Z, Z2, X]) await c.context().close().catch(() => {}); }
  const allErrs = [A, B, C, D, E].flatMap(p => p.errs); ok('no page errors during account flows', allErrs.length === 0, allErrs.join(' | '));
  await browser.close(); staticServer.close(); console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
