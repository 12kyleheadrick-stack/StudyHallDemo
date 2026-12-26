#!/usr/bin/env node
// The profile menu and the sign-in screens (flag profileMenu, off). A FAKE Firebase, nothing reaches Google.
// Run: NODE_PATH=$(npm root -g) node tests/profile.e2e.js [index.html]     ONLY=word runs the parts with that word in their name
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs'); const http = require('http');
const S = require('../sync.js'); const { fakeFirebase } = require('./lib/fake-firebase');
const indexPath = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')), root = path.dirname(indexPath), AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const server = http.createServer((req, res) => { const f = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(root + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' }[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
let pass = 0, fail = 0; const ok = (n, c, d) => { if (c) { pass++; console.log('PASS ' + n); } else { fail++; console.log('FAIL ' + n + (d !== undefined ? '  [' + d + ']' : '')); } };

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const PAGE = 'http://127.0.0.1:' + server.address().port + '/' + path.basename(indexPath);
  const browser = await chromium.launch(), errs = [], only = process.env.ONLY, parts = [];
  const part = (name, fn) => { if (!only || name.includes(only)) parts.push(async () => { try { await fn(); } catch (e) { ok(name + ': ran to the end', false, String(e).slice(0, 500)); } }); };
  const plan = (id, name) => ({ id, name, topics: [], schedule: {}, cards: [], materials: [], topicMeta: {} });
  const guest = (...s) => ({ subjects: s, quickTasks: [], settings: { theme: 'studyhall', themeMode: 'light' }, logged: {}, stopwatch: { elapsed: 0, loggedToday: 0, running: false, lastStart: 0 } });
  const env = async (...s) => ({ blob: await S.encode({ state: { subjects: s, quickTasks: [], assignments: [], activity: {}, settings: {}, logged: {} }, meta: { t: 1, s: {} } }), t: '2026-12-01T00:00:00Z' });
  const open = async ({ flags = '?flag=profileMenu:on', seed, size = [1200, 850], srv = fakeFirebase(), user, clock } = {}) => {
    if (user) srv.users.ann = { uid: 'ann', email: 'ann@example.com', pw: 'pw-123456', verified: user !== 'unconfirmed' };
    const c = await browser.newContext({ viewport: { width: size[0], height: size[1] } }); await srv.attach(c); c.setDefaultTimeout(15000);
    await c.addInitScript(s => { window.__beeps = 0; const A = window.AudioContext; if (A) { const o = A.prototype.createOscillator; A.prototype.createOscillator = function () { window.__beeps++; return o.call(this); }; } if (s && !localStorage.getItem('__seeded')) { localStorage.setItem('studyHallDemo_v1', JSON.stringify(s)); localStorage.setItem('__seeded', '1'); } }, seed || null);
    const p = await c.newPage(); p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (/Unsupported handler|Content Security/.test(m.text())) errs.push(m.text()); }); if (clock) await p.clock.install();
    await p.goto(PAGE + flags); await p.waitForSelector('#navDash'); return { p, c, srv };
  };
  const view = p => p.evaluate(() => state.view), at = (p, v) => p.waitForFunction(x => state.view === x, v), app = p => p.innerText('#app'), inCloud = async srv => srv.docs.ann ? JSON.stringify((await S.decode(srv.docs.ann.blob)).state) : '';
  const until = async (f, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { if (await f()) return true; await new Promise(r => setTimeout(r, 50)); } return false; };
  const fill = async (p, email = 'ann@example.com', pw = 'pw-123456') => { await p.fill('#acctEmail', email); await p.fill('#acctPw', pw); };
  const signIn = async (p, o = {}) => { await p.click('#pfBtn'); await p.click('#pfIn'); await fill(p); if (o.shared) await p.check('#acctShared'); await p.press('#acctPw', 'Enter'); };
  const axe = async p => { await p.evaluate(AXE); return p.evaluate(async () => (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa'] })).violations.map(v => v.id + ' ' + v.nodes.map(n => n.target.join()).slice(0, 3).join(' ; ')).join(' | ')); };

  part('off', async () => {
    const { p, c } = await open({ flags: '' }); ok('flag off: no profile button, Settings stays in the navigation, nothing extra is loaded into the page', await p.locator('#profile').count() === 0 && await p.locator('#navSet').isVisible() && !await p.evaluate(() => document.documentElement.classList.contains('profile-menu') || typeof window.pfToggle === 'function'));
    await p.click('#navSet'); ok('flag off: the account card still has its own form', await p.locator('#acctCard #acctEmail').count() === 1);
    await p.evaluate(() => { localStorage.setItem('studyHallDemo_sound', '{"on":false}'); beep(); }); ok('flag off: the timer sound is as before, whatever the menu stored', await p.evaluate(() => window.__beeps) === 1); await c.close();
  });
  part('menu', async () => {
    const { p, c } = await open({ seed: guest(plan('p1', 'Biology')) }); ok('the profile button is at the top right and replaces the Settings tab', await p.locator('#pfBtn').isVisible() && !await p.locator('#navSet').isVisible() && await p.evaluate(() => { const b = document.getElementById('pfBtn').getBoundingClientRect(); return b.left > document.getElementById('navProg').getBoundingClientRect().right && b.top < 40; }));
    await p.click('#pfBtn'); const t = await p.innerText('#pfPanel'); ok('a guest sees create account, sign in, themes, sound, backup and settings', ['Create account', 'Sign in', 'Themes', 'Sound', 'Back up plans', 'All settings', 'Get help'].every(x => t.includes(x)) && !/Sign out/.test(t), t);
    ok('axe finds nothing in the open menu', await axe(p) === '', await axe(p));
    await p.keyboard.press('Escape'); ok('Escape closes the menu and returns to the button', !await p.locator('#pfPanel').isVisible() && await p.evaluate(() => document.activeElement.id) === 'pfBtn' && await p.getAttribute('#pfBtn', 'aria-expanded') === 'false');
    await p.click('#pfBtn'); await p.mouse.click(300, 600); ok('a click elsewhere closes it', !await p.locator('#pfPanel').isVisible());
    await p.click('#pfBtn'); await p.click('#pfBackup'); ok('Back up plans opens Settings at the backup card', await view(p) === 'settings' && await p.evaluate(() => { const r = document.querySelector('.backup-card').getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight && !!document.activeElement.closest('.backup-card'); }) && !await p.locator('#pfPanel').isVisible());
    await p.click('text=‹ Back'); ok('and Back returns to the page before', await view(p) === 'dashboard');
    await p.click('#pfBtn'); await p.click('#pfAll'); ok('for a guest the account card offers the two ways in, without a second form', await p.locator('#acctCard #acctEmail').count() === 0 && await p.locator('#acctCard button:text-is("Create account")').count() === 1); await c.close();
  });
  part('themes', async () => {
    const { p, c } = await open({ seed: guest(plan('p1', 'Biology')) }); await p.click('#pfBtn'); await p.click('#pfThemes'); ok('all 20 themes are in the menu', await p.locator('.pf-th').count() === 20 && await p.getAttribute('#pfTh-studyhall', 'aria-pressed') === 'true');
    ok('axe finds nothing in the themes list', await axe(p) === '', await axe(p));
    await p.click('#pfTh-ocean'); ok('a theme applies at once and the menu stays open', await p.evaluate(() => document.documentElement.dataset.theme) === 'ocean' && await p.locator('.pf-th').count() === 20 && await p.getAttribute('#pfTh-ocean', 'aria-pressed') === 'true' && await p.evaluate(() => document.activeElement.id) === 'pfTh-ocean');
    await p.click('#pfMode-dark'); ok('dark mode too', await p.evaluate(() => document.documentElement.dataset.tone) === 'dark'); ok('axe finds nothing in dark mode', await axe(p) === '', await axe(p));
    await p.keyboard.press('Escape'); ok('Escape goes back to the main menu first', await p.locator('#pfThemes').isVisible() && await p.evaluate(() => document.activeElement.id) === 'pfThemes'); await p.waitForTimeout(300); await p.reload(); await p.waitForSelector('#pfBtn'); ok('the theme is still there after a reload', await p.evaluate(() => state.settings.theme + state.settings.themeMode) === 'oceandark'); await c.close();
  });
  part('sound', async () => {
    const { p, c } = await open(); await p.click('#pfBtn'); await p.click('#pfSound'); const n = () => p.evaluate(() => window.__beeps); ok('sound is on at half volume to begin with, as the timer always was', await p.isChecked('#pfOn') && await p.inputValue('#pfVol') === '50');
    await p.click('#pfPlay'); ok('Play it plays', await n() === 1); await p.evaluate(() => { window.__left = []; const s = OscillatorNode.prototype.stop, c = AudioContext.prototype.close; OscillatorNode.prototype.stop = function (t) { this.context.__end = Math.max(this.context.__end || 0, t); return s.call(this, t); }; AudioContext.prototype.close = function () { if (this.__end) window.__left.push(this.currentTime - this.__end); return c.call(this); }; }); await p.click('#pfTone-chime'); ok('choosing a tone plays it', await n() === 3); await p.waitForFunction(() => window.__left.length); await p.waitForTimeout(200);
    ok('the chime plays to its last note, then the sound is closed once', await p.evaluate(() => window.__left.length === 1 && window.__left[0] > -0.05), await p.evaluate(() => window.__left.join())); ok('axe finds nothing in the sound page', await axe(p) === '', await axe(p));
    await p.fill('#pfVol', '80'); ok('the volume shows its number', await p.innerText('#pfVolN') === '80%'); await p.uncheck('#pfOn'); await p.evaluate(() => { window.__beeps = 0; beep(); }); ok('off means the timer is silent', await n() === 0 && await p.isDisabled('#pfVol'));
    await p.reload(); await p.click('#pfBtn'); ok('the choice is remembered on this device', /Sound\s*Off/.test(await p.innerText('#pfPanel'))); ok('and is not part of the study data', !(await p.evaluate(() => JSON.stringify(state))).includes('chime'));
    await p.evaluate(() => localStorage.setItem('studyHallDemo_sound', '{"vol":"x","tone":5')); await p.reload(); await p.click('#pfBtn'); ok('a damaged stored choice falls back to the default', /50%/.test(await p.innerText('#pfPanel'))); await c.close();
  });
  part('sign up', async () => {
    const { p, c, srv } = await open({ seed: guest(plan('p1', 'Biology')) }); await p.click('#pfBtn'); await p.click('#pfUp'); ok('Create account opens a full page', await view(p) === 'auth' && /Create your account/.test(await app(p))); ok('axe finds nothing on it', await axe(p) === '', await axe(p));
    ok('the password box asks the browser for a new password, sign-in for the saved one', await p.getAttribute('#acctPw', 'autocomplete') === 'new-password');
    await fill(p, 'new@example.com', 'pw-123456'); await p.click('#auGo'); await p.waitForSelector('.au-err'); ok('no account without the 18+ box, and what was typed stays', /18 or older/.test(await p.innerText('.au-err')) && Object.keys(srv.users).length === 0 && await p.inputValue('#acctEmail') === 'new@example.com' && await p.inputValue('#acctPw') === 'pw-123456');
    await p.click('#auEye'); ok('Show shows the password', await p.getAttribute('#acctPw', 'type') === 'text' && await p.inputValue('#acctPw') === 'pw-123456'); await p.check('#acctAge'); await p.press('#acctPw', 'Enter');
    await p.waitForSelector('text=Bring your plans with you?'); ok('plans on this device are added only after asking', Object.keys(srv.docs).length === 0); await p.click('#au-addGuest'); await p.waitForSelector('text=Check your email');
    ok('then it says which address to check, and the button shows a dot', (await app(p)).includes('new@example.com') && await p.locator('.pf-badge').count() === 1); await p.click('#au-resend'); await p.waitForSelector('text=sent again'); ok('sending it again says so', true);
    await p.click('#auLater'); ok('the student can go on to the plans and confirm later', await view(p) === 'dashboard' && (await app(p)).includes('Biology')); await p.click('#pfBtn'); ok('the menu then says what is missing', /Confirm your email/.test(await p.innerText('#pfPanel'))); await p.click('#pfFix'); await p.waitForSelector('text=Check your email');
    srv.verify('new@example.com'); await p.click('#au-verified'); await at(p, 'dashboard'); ok('once confirmed it goes to the plans, and they are saved to the account', (await app(p)).includes('Biology') && await until(() => !!srv.docs.u1) && await p.locator('.pf-badge').count() === 0); ok('the button shows the first letter', await p.innerText('.pf-btn .pf-av') === 'N'); await c.close();
  });
  part('confirmed elsewhere', async () => {
    const { p, c, srv } = await open({ user: 'unconfirmed' }); await signIn(p); await p.waitForSelector('text=Check your email'); await p.click('#auLater'); srv.verify('ann@example.com'); await p.evaluate(() => window.dispatchEvent(new Event('focus')));
    await p.waitForSelector('#toast:has-text("Email confirmed")'); ok('confirmed while on the plans: a message says so and the dot goes', await p.locator('.pf-badge').count() === 0 && await view(p) === 'dashboard'); await c.close();
  });
  part('sign in', async () => {
    const srv = fakeFirebase(); srv.docs.ann = await env(plan('c1', 'Chemistry')); const { p, c } = await open({ srv, user: 1 }); await p.click('#pfBtn'); await p.click('#pfIn'); ok('axe finds nothing on the sign-in page', await axe(p) === '', await axe(p)); ok('no age box when signing in', await p.locator('#acctAge').count() === 0);
    await fill(p, 'ann@example.com', 'wrong-1'); await p.press('#acctPw', 'Enter'); await p.waitForSelector('.au-err'); ok('a wrong password says so and keeps the email', /Wrong email or password/.test(await p.innerText('.au-err')) && await p.inputValue('#acctEmail') === 'ann@example.com');
    await p.click('#auUp'); ok('switching to create account clears the message and keeps the email', await p.locator('.au-err').count() === 0 && await p.inputValue('#acctEmail') === 'ann@example.com'); await p.check('#acctAge'); await p.fill('#acctPw', 'pw-123456'); await p.click('#auGo'); await p.waitForSelector('text=already has an account'); await p.click('#auIn');
    await p.fill('#acctPw', 'pw-123456'); await p.click('#auGo'); await at(p, 'dashboard'); ok('signing in lands on the plans of the account', await until(async () => (await app(p)).includes('Chemistry')));
    await p.click('#pfBtn'); const t = await p.innerText('#pfPanel'); ok('the menu shows who is signed in and that plans save', t.includes('ann@example.com') && t.includes('Plans save to your account') && t.includes('Sign out')); ok('axe finds nothing in it', await axe(p) === '', await axe(p));
    await p.click('#pfAcct'); ok('Account opens the account card', await view(p) === 'settings' && await p.locator('#acctCard button:text-is("Delete my account")').isVisible());
    await p.click('#pfBtn'); await p.click('#pfOut'); await p.waitForFunction(() => !StudyHallAccounts.active()); ok('signing out ends in guest mode', !(await p.evaluate(() => JSON.stringify(state.subjects))).includes('Chemistry') && await p.locator('.pf-btn .pf-guest').count() === 1); await c.close();
  });
  part('both have plans', async () => {
    const srv = fakeFirebase(); srv.docs.ann = await env(plan('c1', 'Chemistry')); const before = srv.docs.ann.blob, { p, c } = await open({ srv, user: 1, seed: guest(plan('p1', 'Biology')) }); await signIn(p); await p.click('#au-addGuest'); await p.waitForSelector('text=Your account already has plans');
    ok('asks before combining', srv.docs.ann.blob === before && await view(p) === 'auth'); await p.reload(); await p.waitForSelector('.pf-badge', { timeout: 15000 }); await p.click('#pfBtn'); ok('after a reload the question is not lost: the dot and the menu lead to it', /One question about your plans/.test(await p.innerText('#pfPanel'))); await p.click('#pfFix'); await p.click('#au-combine'); await at(p, 'dashboard');
    ok('combining keeps both', await until(async () => { const t = await inCloud(srv); return t.includes('Chemistry') && t.includes('Biology'); })); await c.close();
  });
  part('forgot', async () => {
    const { p, c, srv } = await open({ user: 1 }); await p.click('#pfBtn'); await p.click('#pfIn'); await p.fill('#acctEmail', 'ann@example.com'); await p.click('#auForgot'); ok('the email comes along to Forgot password', await p.inputValue('#acctEmail') === 'ann@example.com'); await p.fill('#acctEmail', ''); await p.click('#auGo'); await p.waitForSelector('.au-err'); ok('an empty email is refused', true);
    await p.fill('#acctEmail', 'ann@example.com'); await p.click('#auGo'); await p.waitForSelector('text=Check your email'); ok('then it clearly says to check the email and the spam folder', /spam/.test(await app(p)) && (await app(p)).includes('ann@example.com')); await p.click('#auBackIn'); ok('and leads back to signing in', /Welcome back/.test(await app(p)));
    await p.goto(PAGE + '?mode=resetPassword&oobCode=reset-ann@example.com'); await p.waitForSelector('text=Choose a new password'); await p.fill('#acctNewPw', 'abc'); await p.press('#acctNewPw', 'Enter'); await p.waitForSelector('.au-err'); await p.fill('#acctNewPw', 'brand-new-1'); await p.press('#acctNewPw', 'Enter'); await p.waitForSelector('text=Password changed'); ok('the link from the email opens the new password page, and then sign in', srv.users.ann.pw === 'brand-new-1' && await p.locator('#acctPw').count() === 1);
    srv.users.ann.verified = false; await p.goto(PAGE + '?mode=verifyEmail&oobCode=good-ann@example.com'); await p.click('#au-confirmEmail'); await p.waitForSelector('text=Now sign in'); ok('the confirm link works on a device that is not signed in', srv.users.ann.verified); await c.close();
  });
  part('no connection', async () => {
    const { p, c, srv } = await open({ user: 1 }); let down = true; await p.route('**/accounts:lookup**', r => down ? r.abort() : r.fallback()); await signIn(p); await p.waitForSelector('text=We could not finish signing you in');
    ok('a sign-in cut off halfway does not claim the email is unconfirmed', !/Check your email/.test(await app(p))); down = false; await p.click('#au-verified'); await at(p, 'dashboard'); ok('and Try again finishes it', await p.evaluate(() => StudyHallAccounts.verified())); await c.close();
  });
  part('unsaved sign out', async () => {
    const { p, c, srv } = await open({ user: 1 }); await signIn(p, { shared: true }); await at(p, 'dashboard'); await until(() => p.evaluate(() => !StudyHallAccounts.info().busy)); srv.quota = true; await p.evaluate(() => { state.quickTasks.push({ id: 'last', text: 'last', done: false }); save(); });
    await p.click('#pfBtn'); await p.click('#pfOut'); await p.waitForSelector('#acctCard button:text-is("Sign out anyway")'); ok('a sign-out that cannot save opens the account card with the question', await view(p) === 'settings' && await p.evaluate(() => state.quickTasks.length === 1) && await p.locator('.pf-badge').count() === 1);
    srv.quota = false; await p.click('#pfBtn'); await p.click('#pfOut'); await p.waitForFunction(() => !StudyHallAccounts.active()); ok('trying again from the menu saves and signs out', (await inCloud(srv)).includes('last')); await c.close();
  });
  /* found by the independent review, 2026-12-26 */
  const toast = p => p.innerText('#toast'), focused = p => p.evaluate(() => document.activeElement.id || document.activeElement.tagName), menu = async p => { if (!await p.locator('#pfPanel').isVisible()) await p.click('#pfBtn'); return p.innerText('#pfPanel'); };
  part('email not sent', async () => {
    const { p, c } = await open({ seed: guest(plan('p1', 'Biology')) }); let down = true; await p.route('**/accounts:sendOobCode**', r => down ? r.abort() : r.fallback()); await p.click('#pfBtn'); await p.click('#pfUp'); await fill(p, 'new@example.com'); await p.check('#acctAge'); await p.click('#auGo'); await p.waitForSelector('text=Bring your plans'); ok('the question comes also when the email could not be sent, and the focus is on its heading', await focused(p) === 'auH');
    await p.click('#au-skipGuest'); await p.waitForSelector('text=could not be sent'); ok('then nothing claims that an email was sent', !/We sent a link/.test(await app(p)), await app(p)); down = false; await p.click('#au-resend'); await p.waitForSelector('text=We sent a link'); ok('sending it again fixes that', true); await c.close();
  });
  part('reload at bring plans', async () => {
    const { p, c } = await open({ user: 1, seed: guest(plan('p1', 'Biology')) }); await signIn(p); await p.waitForSelector('text=Bring your plans'); await p.reload(); await p.waitForSelector('text=Bring your plans'); ok('after a reload the app opens at the question', await view(p) === 'auth'); await p.click('#auClose'); await p.waitForSelector('.pf-badge'); ok('and when it is put aside the menu leads back to it', /One question/.test(await menu(p))); await p.click('#pfFix'); await p.click('#au-addGuest'); await at(p, 'dashboard'); ok('and the plans come along; the focus is on the page', (await app(p)).includes('Biology') && await focused(p) === 'app', await focused(p)); await c.close();
  });
  for (const b of ['#au-cloud', '#au-combine']) part('answer fails', async () => {
    const srv = fakeFirebase(); srv.docs.ann = await env(plan('c1', 'Chemistry')); const { p, c } = await open({ srv, user: 1, seed: guest(plan('p1', 'Biology')) }); await signIn(p); await p.click('#au-addGuest'); await p.waitForSelector('text=already has plans'); srv.quota = true; await p.click(b); await p.waitForSelector('.au-err');
    ok('an answer that cannot be carried out stays on the page with the reason: ' + b, await view(p) === 'auth' && await p.locator('#au-combine').count() === 1 && !/You are signed in/.test(await toast(p))); srv.quota = false; await p.click(b); await at(p, 'dashboard'); ok('and works when pressed again', /You are signed in/.test(await toast(p))); await c.close();
  });
  part('confirmed with plans elsewhere', async () => {
    const { p, c, srv } = await open({ user: 'unconfirmed' }); await signIn(p); await p.click('#auLater'); await p.evaluate(s => { state.subjects.push(s); save(); }, plan('m1', 'Mine')); srv.docs.ann = await env(plan('c1', 'Chemistry')); srv.verify('ann@example.com'); await p.evaluate(() => window.dispatchEvent(new Event('focus'))); await p.waitForFunction(() => StudyHallAccounts.info().choice); await p.waitForTimeout(200);
    ok('with a question still open nothing says that plans save', !/now save/.test(await toast(p)) && /One question/.test(await menu(p)), await toast(p)); await c.close();
  });
  part('cut off', async () => {
    const { p, c, srv } = await open({ user: 1 }); let down = true; await p.route('**/accounts:lookup**', r => down ? r.abort() : r.fallback()); await signIn(p); await p.waitForSelector('text=could not finish'); await p.click('#auLater'); const t = await menu(p); ok('a confirmed student whose sign-in was cut off is not told to confirm the email', !/Confirm/.test(t) && /could not be reached/.test(t), t);
    await p.click('#pfFix'); srv.users.ann.verified = false; down = false; await p.evaluate(() => window.dispatchEvent(new Event('focus'))); await p.waitForSelector('text=Check your email'); ok('and once the account answers that it is unconfirmed, the page says that', !/could not finish/.test(await app(p))); await c.close();
  });
  part('idle', async () => {
    const { p, c } = await open({ user: 1, clock: true }); await signIn(p, { shared: true }); await at(p, 'dashboard'); await p.evaluate(s => { state.subjects.push(s); save(); }, plan('m1', 'Mine')); for (let i = 0; i < 64 && await p.evaluate(() => StudyHallAccounts.active()); i++) { await p.clock.runFor(30000); await p.waitForTimeout(20); } await p.clock.runFor(60000);
    ok('signed out for being idle: the sign-in page says why, for as long as it takes', /after 30 minutes of no use/.test(await app(p)) && await p.locator('#acctPw').count() === 1, await app(p)); await c.close();
  });
  part('link put aside', async () => {
    const { p, c, srv } = await open({ user: 1 }); await p.goto(PAGE + '?mode=resetPassword&oobCode=reset-ann@example.com'); await p.click('#auIn'); ok('a reset link can be put aside to sign in', await p.locator('#acctEmail').count() === 1); await p.goto(PAGE + '?mode=resetPassword&oobCode=reset-ann@example.com'); await p.click('#auClose'); await p.click('#pfBtn'); await p.click('#pfUp'); ok('also through the menu', /Create your account/.test(await app(p)));
    await p.click('#auIn'); await fill(p); await p.click('#auEye'); ok('the eye button says what it does', await p.getAttribute('#auEye', 'aria-label') === 'Hide password'); await p.click('#auGo'); await at(p, 'dashboard'); await p.goto(PAGE + '?mode=resetPassword&oobCode=reset-ann@example.com'); await p.fill('#acctNewPw', 'brand-new-1'); await p.press('#acctNewPw', 'Enter'); await p.waitForSelector('#toast:has-text("Password changed")'); ok('a new password while signed in is confirmed', srv.users.ann.pw === 'brand-new-1'); await c.close();
  });
  part('focus and drag', async () => {
    const { p, c } = await open({ user: 1 }); await signIn(p); await at(p, 'dashboard'); await p.click('#pfBtn'); await p.click('#pfSound'); const b = await p.locator('#pfVol').boundingBox(), y = b.y + b.height / 2; await p.mouse.move(b.x + b.width / 2, y); await p.mouse.down(); await p.mouse.move(b.x + b.width * 0.7, y); await p.evaluate(() => render()); await p.mouse.move(b.x + b.width * 0.95, y); await p.mouse.up();
    ok('a redraw in the background does not interrupt dragging the volume', Number(await p.inputValue('#pfVol')) > 85, await p.inputValue('#pfVol')); await p.click('#pfBack'); await p.click('#pfOut'); await p.waitForFunction(() => !StudyHallAccounts.active()); await p.waitForTimeout(100); ok('after signing out from the menu the focus is on the profile button', await focused(p) === 'pfBtn', await focused(p)); await c.close();
  });
  part('second tab', async () => {
    const { p, c } = await open({ user: 1 }); await signIn(p); await at(p, 'dashboard'); const q = await c.newPage(); await q.goto(PAGE); await q.waitForSelector('#pfBtn'); await q.evaluate(() => StudyHallAccounts.act('signOutAnyway')); await p.waitForSelector('.pf-badge'); ok('signed out in another tab: the button shows it', /changed in another tab/.test(await p.getAttribute('#pfBtn', 'aria-label'))); await c.close();
  });
  part('wrong password', async () => {
    const { p, c } = await open({ user: 1 }); await p.click('#pfBtn'); await p.click('#pfIn'); await fill(p, 'ann@example.com', 'wrong-pw'); await p.focus('#auGo'); await p.keyboard.press('Enter'); await p.waitForSelector('.au-err'); ok('after a wrong password the focus is on the password', await focused(p) === 'acctPw', await focused(p)); await c.close();
  });
  part('ended', async () => {
    const { p, c } = await open({ user: 1 }); await signIn(p); await at(p, 'dashboard'); await c.route('**/v1/token**', r => r.fulfill({ status: 400, headers: { 'access-control-allow-origin': '*' }, body: '{"error":{"message":"TOKEN_EXPIRED"}}' })); await p.reload(); await p.waitForSelector('.pf-badge');
    ok('a sign-in that was ended shows on the button and in the menu', /Sign in again to keep saving/.test(await menu(p))); await p.click('#pfFix'); ok('and leads to the password box', await p.locator('#acctAgainPw').isVisible()); await c.close();
  });
  part('offline start', async () => {
    const { p, c } = await open({ user: 1 }); await signIn(p); await at(p, 'dashboard'); await c.route(/googleapis\.com/, r => r.abort()); await p.reload(); await p.waitForSelector('#pfBtn'); await p.waitForFunction(() => StudyHallAccounts.info().err); const t = await menu(p); ok('offline after a reload the menu says that the account could not be reached', /could not be reached/.test(t) && !/Checking/.test(t), t); await c.close();
  });
  part('email not sent, reload', async () => {
    const { p, c } = await open(); await c.route('**/accounts:sendOobCode**', r => r.abort()); await p.click('#pfBtn'); await p.click('#pfUp'); await fill(p, 'new@example.com'); await p.check('#acctAge'); await p.click('#auGo'); await p.waitForSelector('text=could not be sent'); await p.reload(); await p.waitForSelector('.pf-badge'); await p.click('#pfBtn'); await p.click('#pfFix'); await p.waitForSelector('#au-resend'); ok('after a reload it still does not claim that an email was sent', !/We sent a link/.test(await app(p)), await app(p)); await c.close();
  });
  part('slow sign-out', async () => {
    const { p, c } = await open({ user: 1, clock: true }); await signIn(p, { shared: true }); await at(p, 'dashboard'); await p.evaluate(s => { state.subjects.push(s); save(); }, plan('m1', 'Mine')); await c.route('**/documents/users/**', () => {}); await p.click('#pfBtn'); await p.click('#pfOut'); await p.keyboard.press('Escape'); await p.click('#navProg'); await p.clock.runFor(16000); await p.waitForFunction(() => StudyHallAccounts.info().confirmSignOut); await p.waitForTimeout(100);
    ok('a sign-out that fails later leaves the student on the page they moved to, and tells them', await view(p) === 'progress' && /still signed in/.test(await toast(p)) && /not saved yet/.test(await menu(p)), await view(p) + await toast(p)); await c.close();
  });
  part('editor', async () => {
    const { p, c } = await open({ flags: '?flag=profileMenu:on&flag=askFirst:off', user: 1 }); await p.evaluate(() => { goAdd(); draft.name = 'Half made'; render(); }); await p.click('#pfBtn'); await p.click('#pfIn'); await p.click('#auClose'); ok('opening sign in from a half-made plan and going back keeps it', await view(p) === 'plan' && await p.evaluate(() => draft && draft.name) === 'Half made'); await c.close();
  });
  part('accounts off', async () => {
    const { p, c } = await open({ flags: '?flag=profileMenu:on&flag=accounts:off' }); await p.click('#pfBtn'); const t = await p.innerText('#pfPanel'); ok('with accounts off the menu has themes and sound but no sign-in', /Themes/.test(t) && /Sound/.test(t) && !/Sign in|Create account/.test(t)); await c.close();
  });
  part('hostile', async () => {
    const srv = fakeFirebase(); const bad = '"><img src=x onerror=window.__x=1>@e.co'; srv.users.ann = { uid: 'ann', email: bad, pw: 'pw-123456', verified: false }; const { p, c } = await open({ srv }); await p.click('#pfBtn'); await p.click('#pfIn'); await fill(p, bad); await p.click('#auGo'); await p.waitForSelector('text=Check your email'); await p.click('#pfBtn');
    ok('an email with markup is shown as text everywhere', !await p.evaluate(() => window.__x) && await p.locator('#app img[src=x], #profile img').count() === 0 && (await p.innerText('.pf-id')).includes('onerror')); await c.close();
  });
  part('sizes', async () => {
    for (const [w, hgt] of [[320, 568], [390, 844], [820, 1100], [844, 390], [1360, 800]]) {
      const { p, c } = await open({ size: [w, hgt], seed: guest(plan('p1', 'Biology')) }); await p.click('#pfBtn'); const fits = () => p.evaluate(() => { const r = document.getElementById('pfPanel').getBoundingClientRect(); return document.documentElement.scrollWidth <= innerWidth && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; });
      const a = await fits(); await p.click('#pfThemes'); const b = await fits(); await p.click('#pfTh-graphite'); await p.click('#pfBack'); await p.click('#pfUp'); const small = await p.evaluate(() => [...document.querySelectorAll('.au button, .au input:not([type=checkbox])')].filter(x => x.getBoundingClientRect().height < 32).map(x => x.id).join());
      ok(w + ' px: the menu fits the screen and the sign-up page does not scroll sideways', a && b && small === '' && await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), [a, b, small]);
      await p.evaluate(() => { go('progress'); }); ok(w + ' px: the profile button does not cover the stopwatch', await p.evaluate(() => { const b = document.getElementById('pfBtn').getBoundingClientRect(); return [...document.querySelectorAll('#timer button, #timer summary, .nav .pill:not([hidden])')].filter(x => x.offsetParent || getComputedStyle(x).position === 'fixed').every(x => { const r = x.getBoundingClientRect(); return r.width === 0 || r.right <= b.left + 1 || r.left >= b.right - 1 || r.bottom <= b.top + 1 || r.top >= b.bottom - 1; }) && b.right <= innerWidth; })); await c.close();
    }
  });
  await Promise.all(Array.from({ length: 4 }, async () => { for (let f; (f = parts.shift());) await f(); })); ok('no page errors, blocked scripts or unsupported handlers', errs.length === 0, errs.join(' | '));
  await browser.close(); server.close(); console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
