#!/usr/bin/env node
// The free-reader notice, the Premium reader and the developer dashboard in a real browser. Google, Firebase and the Worker are fakes: nothing leaves the machine.
// Usage: NODE_PATH=$(npm root -g) node tests/premium.e2e.js [index.html]     SHOTS=folder saves screenshots
const F = require('./lib/fixtures.js'); const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
let axe = null; try { axe = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8'); } catch (e) { /* reported below */ }
const root = path.dirname(path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')));
let pass = 0, fail = 0; const ok = (n, c, d) => { if (c) pass++; else fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (!c && d !== undefined ? '  [' + String(d).slice(0, 300) + ']' : '')); };
const MIME = { '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = http.createServer((q, s) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html')); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); s.end(fs.readFileSync(f)); });
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
const TEXT = "Biology 101 syllabus\n\nExam 1 covers cell structure, mitosis and photosynthesis.\nThe lab on enzymes is not on the exam.\n";
const TOPICS = [{ name: 'Cell structure', status: 'included', quote: 'Exam 1 covers cell structure', src: 0 }, { name: 'Mitosis', status: 'included', quote: 'mitosis', src: 0 }, { name: 'Photosynthesis', status: 'included', quote: 'photosynthesis', src: 0 }, { name: 'Enzymes', status: 'excluded', quote: 'enzymes is not on the exam', src: 0 }, { name: '<b id="xss">Osmosis</b>', status: 'uncertain', quote: '', src: 0 }];
const usage = (n, limit = 20) => ({ tier: limit === 3 ? 'trial' : 'premium', limit, used: limit - n, remaining: n, resets: Date.UTC(2027, 0, 18), until: Date.UTC(2027, 0, 18) });
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + server.address().port; const b = await chromium.launch();
  const open = async ({ flags = '', session = null, worker = {}, width = 390, height = 844, file = '/index.html' } = {}) => {
    const ctx = await b.newContext({ viewport: { width, height } }), p = await ctx.newPage(); p.calls = []; p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); p.on('console', m => { if (/Content Security|Unsupported handler/.test(m.text())) p.errs.push(m.text()); });
    await ctx.route(/googleapis\.com/, async r => { const u = r.request().url(), send = (status, o) => r.fulfill({ status, headers: CORS, contentType: 'application/json', body: JSON.stringify(o) });
      if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: CORS }); if (/token\?/.test(u)) return send(200, { id_token: 'tok', refresh_token: 'rt', expires_in: '3600', user_id: 'u1' }); if (/lookup/.test(u)) return send(200, { users: [{ emailVerified: !session || session.emailVerified }] });
      if (/signInWithPassword/.test(u)) p.referer = (await r.request().allHeaders()).referer; if (/signInWithPassword/.test(u)) return /right/.test(r.request().postData()) ? send(200, { idToken: 'tok' }) : send(400, { error: { message: 'INVALID_LOGIN_CREDENTIALS' } }); if (r.request().method() === 'GET') return send(404, {}); return send(200, { updateTime: 't1' }); });
    await ctx.route(/workers\.dev/, async r => { const q = r.request(), u = new URL(q.url()); if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: CORS }); p.calls.push({ path: u.pathname, auth: q.headers().authorization, body: q.postData() && JSON.parse(q.postData()) });
      let w = worker[u.pathname]; if (typeof w === 'function') w = await w(p.calls.filter(c => c.path === u.pathname).length); if (!w) return r.fulfill({ status: 503, headers: CORS, contentType: 'application/json', body: '{"error":"off"}' }); return r.fulfill({ status: w.error ? 429 : 200, headers: CORS, contentType: 'application/json', body: JSON.stringify(w) }); });
    if (session) await ctx.addInitScript(s => { localStorage.setItem('studyHallDemo_session', JSON.stringify(s)); }, { uid: 'u1', email: 'a@example.com', idToken: 'tok', refreshToken: 'rt', expiresAt: Date.now() + 36e5, ...session });
    await p.goto(base + file + flags); if (file === '/index.html') await p.waitForSelector('#navSet'); if (session) await p.waitForTimeout(1600); return p; };
  const start = async (p, text = TEXT, name = 'bio.txt') => { await p.click('text=/\\+ New plan|Create my plan/'); await p.fill('#planName', 'Biology'); await p.setInputFiles('#ikfile', { name, mimeType: 'text/plain', buffer: Buffer.from(text) }); await p.waitForFunction(() => !/Reading/.test(document.getElementById('ik-sources').innerText)); await p.click('button:has-text("Review topics")'); };
  start.files = async (p, name = 'Biology') => { if (name) await p.fill('#planName', name); await p.setInputFiles('#ikfile', { name: 'bio.txt', mimeType: 'text/plain', buffer: Buffer.from(TEXT) }); await p.waitForFunction(() => /bio\.txt/.test(document.getElementById('ik-sources').innerText) && !/Reading/.test(document.getElementById('ik-sources').innerText)); await p.click('button[data-click*="ikStartReview"]'); };
  const dlg = p => p.locator('#confirmBox.show .pm'), title = p => p.locator('#pmT').innerText(), review = p => p.waitForSelector('h1:has-text("Review your topics")');
  // new plans have one more step (flag autoDays): the review, then the schedule, then the plan. A review that is refused stays where it is.
  const build = async p => { await p.waitForSelector('#ik-next, #ik-build'); if (await p.locator('#ik-next').count()) { await p.click('#ik-next'); await p.waitForTimeout(60); if (!await p.locator('#ik-build').count()) return; } await p.click('#ik-build'); };
  const shot = async (p, n) => { if (process.env.SHOTS) await p.screenshot({ path: path.join(process.env.SHOTS, n + '.png') }); };
  const a11y = async p => { if (!axe) return 'axe-core is missing'; await p.evaluate(axe); return p.evaluate(async () => (await window.axe.run(document.querySelector('#confirmBox.show') || document, { runOnly: ['wcag2a', 'wcag2aa'] })).violations.map(v => v.id + ': ' + v.nodes[0].html).join(' | ')); };
  const N = '?flag=detectorNotice:on', A = '?flag=aiPlans:on', me = { emailVerified: true };
  const editFree = async (extra = '') => {
    const p = await open({ flags: A + extra, session: me, worker: { '/ai/status': usage(5), '/ai/plan': { topics: TOPICS, usage: usage(4) } } });
    await p.evaluate(() => goAdd());
    await p.fill('#planName', 'Biology');
    await p.fill('#topicsInput', 'Limits, Derivatives');
    await p.click('button:has-text("Review topics")');
    await build(p);
    await p.evaluate(() => goEdit(state.subjects[0].id));
    await start.files(p, false);
    return p;
  };
  const readPremium = p => p.getByRole('button', { name: 'Read with Premium' }).press('Enter');
  const jobs = [
    async () => { // one setup: files, goal and study choices in one request
      const G = { found: 'part', missing: 'exam 7 <img src=x onerror=window.bad=1>', basics: [{ name: 'Atoms and bonds', for: 'Mitosis' }], balance: 'More Practice', review: 'keep' }, T = TOPICS.map(t => ({ ...t, wanted: /Mitosis/.test(t.name) })), O = A + '&flag=oneSetup:on';
      const go = async (flags, answer, goal, before) => { const p = await open({ flags, session: me, worker: { '/ai/status': usage(5), '/ai/plan': answer } }); await p.evaluate(() => goAdd()); await p.fill('#ik-goal', goal); if (before) await before(p); await start.files(p); await dlg(p).getByRole('button', { name: 'Read with Premium' }).waitFor(); p.said = await dlg(p).innerText(); await readPremium(p); await review(p); p.body0 = p.calls.find(c => c.path === '/ai/plan').body; return p; };
      const now = p => p.evaluate(() => { const rv = StudyHallIntakeUI._IK.rv; return { on: rv.mods.flatMap(m => m.items.map(i => rv.map[i])).filter(i => i.include).map(i => i.name), left: rv.all.filter(i => i.auto === 'scope').map(i => i.name), warn: rv.warnings.join(' ') }; });
      let p = await go(O, { topics: T, goal: G, usage: usage(4) }, 'the basics for mitosis', q => q.selectOption('.ik-like select >> nth=2', 'Light')), r = await now(p);
      ok('goal: sent with the study choices, and the dialog says so', p.body0.goal === 'the basics for mitosis' && /Review per topic: Light/.test(p.body0.prefs) && /your goal and how you like to study/.test(p.said), JSON.stringify([p.body0, p.said]));
      ok('goal: only what is asked is ticked, with the basics first', r.on.join() === 'Atoms and bonds,Mitosis' && r.left.length === 2, JSON.stringify(r)); ok('goal: what the files do not have is said, as text', /Not found: exam 7/.test(await p.innerText('body')) && !(await p.evaluate(() => window.bad)), r.warn);
      await p.click('#ik-next'); ok('goal: a study choice it suggests is filled in, the chosen one stays', await p.evaluate(() => draft.learnBalance === 'More Practice' && draft.reviewAmount === 'Light')); await p.evaluate(() => { ikSetupBack(); ikBack(); }); await p.selectOption('.ik-like select >> nth=1', 'More Vocab / Practice Problems'); await p.click('button:has-text("Review topics")'); await review(p); ok('goal: changing a study choice does not use another plan', p.calls.filter(c => c.path === '/ai/plan').length === 1); await p.context().close();
      p = await go(O, { topics: TOPICS.map(t => ({ ...t, wanted: true })), goal: { found: 'none', missing: 'chemistry', basics: [], balance: 'keep', review: 'keep' }, usage: usage(4) }, 'only the chemistry part'); r = await now(p); ok('goal not in the files: nothing left out and it says so', r.on.length === 3 && /do not have what your goal asks for \(chemistry\)/.test(r.warn), JSON.stringify(r)); await p.context().close();
      p = await go(O, { topics: TOPICS, usage: usage(4) }, 'studying for exam 1'); r = await now(p); ok('a server without goals: the free rules still work', r.on.length === 3, JSON.stringify(r)); await p.context().close();
      p = await go(A, { topics: TOPICS, usage: usage(4) }, 'studying for exam 1'); ok('oneSetup off: the goal is not sent', !('goal' in p.body0) && !('prefs' in p.body0) && !/your goal/.test(p.said), JSON.stringify(p.body0)); ok('goal: no page errors', !p.errs.length, p.errs.join()); await p.context().close();
    },
    async () => { // answers for student A that arrive after another tab signs A out or signs B in
      const plan = { topics: TOPICS, usage: usage(4) }, trial = usage(3, 3), can = { state: 'none', canManage: false, canBuy: true, trialAvailable: true }, B = { uid: 'u2', email: 'b@example.com', idToken: 'tokB', refreshToken: 'rtB', expiresAt: Date.now() + 36e5, emailVerified: true };
      const switched = (p, to) => p.evaluate(s => s ? localStorage.setItem('studyHallDemo_session', JSON.stringify(s)) : localStorage.removeItem('studyHallDemo_session'), to);
      const late = async (name, slow, worker, act) => { for (const [who, to] of [['B signs in', B], ['A signs out', null]]) {
        let free, began; const gate = new Promise(r => { free = r; }), started = new Promise(r => { began = r; });
        const p = await open({ flags: A + '&flag=billing:on', session: me, worker: { ...worker, [slow]: async () => { began(); await gate; return worker[slow]; } } }); await p.route('https://checkout.stripe.com/**', r => r.fulfill({ body: 'x', contentType: 'text/html' }));
        await act(p); await started; await switched(p, to); const n = p.calls.length; free(); await p.waitForFunction(() => /Your account changed/.test(document.body.innerText), null, { timeout: 4000 }).catch(() => {}); const text = await p.innerText('body');
        ok('late ' + name + ', ' + who + ': nothing of A is shown', /Your account changed/.test(text) && !/of 20|of 3 |plans left|Review your topics/.test(text), text.slice(-300)); ok('late ' + name + ', ' + who + ': nothing more is sent', p.calls.length === n && !p.errs.length, JSON.stringify([p.calls.slice(n), p.errs])); await p.context().close(); } };
      const bill = async p => { await p.click('#navSet'); await p.click('#pmBilling'); };
      await Promise.all([
      late('allowance', '/ai/status', { '/ai/status': usage(5) }, start),
      late('topics', '/ai/plan', { '/ai/status': usage(5), '/ai/plan': plan }, async p => { await start(p); await p.click('button:has-text("Read with Premium")'); }),
      late('trial', '/ai/trial', { '/ai/status': { tier: 'free', trialAvailable: true }, '/ai/trial': trial, '/ai/plan': plan }, async p => { await start(p); await p.click('text=Start my free trial'); }),
      late('billing status', '/premium/status', { '/premium/status': can }, bill),
      late('payment page', '/premium/checkout', { '/premium/status': can, '/premium/checkout': { url: 'https://checkout.stripe.com/x' } }, async p => { await bill(p); await p.click('text=Continue to Stripe'); })]);
      const p = await open({ flags: A, session: me, worker: { '/ai/status': usage(5), '/ai/plan': plan } }); await start(p); await p.waitForSelector('button:has-text("Read with Premium")'); await switched(p, B); const n = p.calls.length; await p.click('button:has-text("Read with Premium")'); await p.waitForTimeout(400);
      ok('old Read button after a switch sends nothing and says why', p.calls.length === n && /Your account changed/.test(await title(p)), await title(p)); ok('account changed: the dialog is accessible', !(await a11y(p)), await a11y(p)); await shot(p, 'account-changed-phone'); await p.context().close(); },
    async () => {
      const p = await open({ session: me });
      await p.click('#navSet');
      ok('billing hidden by default', !await p.locator('#pmBilling').count());
      await p.context().close();
    },
    async () => {
      const p = await open({ flags: '?flag=billing:on&premium=card', session: me, worker: {
        '/premium/refresh': { error: 'too_many' },
        '/premium/status': n => n === 1 ? { state: 'none', canManage: false, canBuy: true, trialAvailable: true } :
          { state: 'member', renews: true, until: Date.UTC(2027,1,1), remaining: 4, limit: 20 },
        '/premium/card': { url: 'https://billing.stripe.com/p/session/synthetic' }
      } });
      await p.route('https://billing.stripe.com/**', r => r.fulfill({ body: 'Synthetic portal', contentType: 'text/html' }));
      await p.click('#pmBilling'); await p.waitForSelector('text=Refresh status');
      ok('reader off prevents buying and trial', !/Continue to Stripe|Start free trial/.test(await dlg(p).innerText()));
      await p.click('#cbNo'); await p.click('#pmBilling'); await p.waitForSelector('text=Manage subscription');
      ok('return consumed once and flags kept', p.calls.filter(c => c.path === '/premium/refresh').length === 1 && !p.url().includes('premium=') && p.url().includes('flag='));
      await p.click('text=Manage subscription'); await p.waitForURL('https://billing.stripe.com/p/session/synthetic');
      ok('older Worker still opens Stripe portal', p.calls.some(c => c.path === '/premium/card'));
      await p.context().close();
    },
    async () => {
      const p = await open({ flags: A + '&flag=billing:on', session: me, worker: {
        '/premium/status': { state: 'ended', canBuy: true, canManage: false },
        '/premium/checkout': { url: 'https://checkout.stripe.com/c/pay/synthetic' }
      } });
      await p.route('https://checkout.stripe.com/**', r => r.fulfill({ body: 'Synthetic checkout', contentType: 'text/html' }));
      await p.click('#navSet'); await p.click('#pmBilling'); await p.waitForSelector('text=Continue to Stripe');
      ok('subscription price before purchase', (await dlg(p).innerText()).includes('$4.99 USD') && !p.calls.some(c => c.path === '/premium/checkout'));
      await p.click('text=Continue to Stripe'); await p.waitForURL('https://checkout.stripe.com/c/pay/synthetic');
      ok('checkout sends no course data', p.calls.some(c => c.path === '/premium/checkout' && c.auth === 'Bearer tok' && JSON.stringify(c.body) === '{}'));
      await p.context().close();
    },
    async () => {
      const p = await open({ width: 390, flags: A + '&flag=billing:on', session: me, worker: { '/premium/status': { state: 'member', renews: true, failed: true, canManage: false, canBuy: true, remaining: 3, limit: 20, until: Date.now() - 864e5, graceUntil: Date.now() + 6 * 864e5 }, '/premium/checkout': () => ({ error: 'sales_paused' }) } });
      await p.click('#navSet'); await p.click('#pmBilling'); await p.waitForSelector('text=Continue to Stripe'); const said = await dlg(p).innerText();
      ok('a renewal Stripe gave up on: says so, offers to subscribe again, and never says renewal is on', /did not go through/.test(said) && /Renewal is off/.test(said) && !/Renewal is on|payment method in Stripe/.test(said), said);
      await p.context().close();
    },
    ...[390, 820].map(width => async () => {
      const p = await open({ width, flags: '?flag=billing:on&premium=return', session: me, worker: {
        '/premium/refresh': { state: 'member', canManage: true, renews: false, remaining: 18, limit: 20, until: Date.UTC(2027,1,1) },
        '/premium/card': { url: 'https://billing.stripe.com.example.org/' }
      } });
      await p.click('#pmBilling');
      await p.waitForSelector('text=Manage subscription');
      ok('paid through cancellation at ' + width, /18 of 20/.test(await dlg(p).innerText()) && /Renewal is off/.test(await dlg(p).innerText()));
      ok('billing fits ' + width, await dlg(p).evaluate(d => d.scrollWidth <= d.clientWidth && d.getBoundingClientRect().right <= innerWidth));
      await p.click('text=Manage subscription');
      await p.waitForSelector('text=Billing unavailable');
      ok('unsafe portal blocked ' + width, p.url().startsWith(base) && p.calls.some(c => c.path === '/premium/card' && c.auth === 'Bearer tok'));
      await p.context().close();
    }),
    async () => {
      const p = await open({ flags: A + '&flag=billing:on', session: me, worker: {
        '/premium/status': { state: 'none', trialAvailable: true, canBuy: true },
        '/ai/trial': { tier: 'trial', remaining: 3, limit: 3, until: Date.UTC(2027,1,1) }
      } });
      await p.click('#navSet'); await p.click('#pmBilling'); await p.click('text=Start free trial');
      await p.waitForSelector('text=3 of 3');
      ok('trial requires no checkout or file', p.calls.some(c => c.path === '/ai/trial') && !p.calls.some(c => /checkout|ai\/plan/.test(c.path)));
      await p.context().close();
    },
    ...['on', 'off'].map(mode => async () => {
      const p = await editFree('&flag=calmReview:' + mode);
      await readPremium(p); await review(p);
      const notice = async () => /separate plan.*Biology \(Premium\).*Biology.*stays as it is/.test(await p.innerText('#app'));
      ok('separate destination before reload, calm ' + mode, await notice());
      await p.reload(); await p.getByRole('button', { name: 'Resume review' }).press('Enter'); await review(p);
      for (const width of [390, 820, 1280]) {
        await p.setViewportSize({ width, height: 844 });
        const problems = await a11y(p);
        ok('resumed destination and width ' + width + ' calm ' + mode, await notice() && await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        ok('review axe ' + width + ' calm ' + mode, !problems, problems);
        await shot(p, 'review-' + mode + '-' + width);
      }
    }),
    ...['', 'Lab (Premium)', 'Biology (Premium)'].map(custom => async () => {
      const p = await editFree();
      await readPremium(p); await review(p);
      await p.click('.tf-back');
      if (custom) { await p.fill('#planName', 'Lab'); await p.fill('#planName', custom); }
      await p.click('[data-section="date"] summary');
      await p.fill('#ik-course', 'Biology II');
      await p.click('button:has-text("Review topics")');
      await p.click('text=Use the free reader'); await review(p);
      ok('free review previews the saved name ' + custom, (await p.innerText('.ik-apart')).includes('“' + (custom || 'Biology') + '”') && (custom || !(await p.innerText('.ik-apart')).includes('(Premium)')));
      await build(p);
      const plans = await p.evaluate(() => state.subjects);
      const added = plans.find(s => s.course === 'Biology II');
      ok('free retry keeps ' + (custom || 'original name'), plans.length === 2 && added && !added.premium && added.name === (custom || 'Biology'), added?.name);
    }),
    async () => {
      const p = await editFree();
      await p.keyboard.press('Escape');
      await p.evaluate(() => goAdd());
      await p.fill('#planName', 'Earlier'); await p.fill('#topicsInput', 'Mitosis');
      await p.click('button:has-text("Review topics")'); await review(p);
      await p.reload(); await p.waitForSelector('.ik-resume');
      await p.evaluate(() => goEdit(state.subjects[0].id));
      await start.files(p, false); await readPremium(p);
      await p.waitForSelector('#cbNo, #ik-build, #ik-next');
      const warned = await p.locator('#cbMsg').count() && /Earlier/.test(await p.innerText('#cbMsg'));
      ok('warn before replacing unfinished review or using Premium', warned && !p.calls.some(c => c.path === '/ai/plan'));
      if (!warned) return;
      for (const width of [390, 820, 1280]) {
        await p.setViewportSize({ width, height: 844 });
        const problems = await a11y(p);
        ok('replace dialog axe and focus ' + width, !problems && await p.evaluate(() => document.activeElement.id === 'cbNo'), problems);
        await shot(p, 'replace-' + width);
      }
      await p.keyboard.press('Escape'); await p.reload(); await p.click('text=Resume review'); await review(p);
      ok('declining keeps earlier work', await p.evaluate(() => StudyHallIntakeUI._IK.rv.name === 'Earlier'));
      await p.reload(); await p.waitForSelector('.ik-resume'); await p.evaluate(() => goAdd());
      await p.fill('#planName', 'Later'); await p.fill('#topicsInput', 'Limits');
      await p.click('button:has-text("Review topics")'); await p.click('#cbOk'); await review(p);
      await p.reload(); await p.waitForSelector('.ik-resume');
      ok('explicit replacement saves the new review', /Later/.test(await p.innerText('.ik-resume')));
      await p.evaluate(() => goEdit(state.subjects[0].id));
      await start.files(p, false); await readPremium(p); await p.click('#cbOk'); await review(p);
      ok('accepting reads once and opens a separate review', p.calls.filter(c => c.path === '/ai/plan').length === 1 && await p.isVisible('.ik-apart'));
      const other = await p.context().newPage();
      await other.goto(p.url()); await other.waitForSelector('.ik-resume');
      await other.evaluate(() => goAdd()); await other.fill('#planName', 'Another tab'); await other.fill('#topicsInput', 'Osmosis');
      await other.click('button:has-text("Review topics")'); await other.click('#cbOk'); await review(other);
      await p.locator('.ik-cb').first().click(); await p.evaluate(() => ikCancel());
      ok('stale autosave and cancel leave the other review intact', /Another tab/.test(await p.innerText('.ik-resume')));
    },
    async () => { const p = await open(); await start(p); await review(p); ok('flags off: no popup and no Worker call', await dlg(p).count() === 0 && !p.calls.some(c => /\/ai\//.test(c.path))); ok('flags off: no page errors', !p.errs.length, p.errs); },
    async () => { const p = await open({ flags: N }); await start(p); const t = await dlg(p).innerText(); ok('notice: apologises and asks the student to check', /sorry/i.test(t) && /check the list/i.test(t)); ok('notice: no Premium offer while Premium is off', !/premium/i.test(t)); await shot(p, 'notice-phone'); ok('notice: accessible', !(await a11y(p)), await a11y(p));
      await p.keyboard.press('Escape'); ok('notice: Escape returns to the form with the typed name and file', await dlg(p).count() === 0 && await p.inputValue('#planName') === 'Biology' && /bio\.txt/.test(await p.innerText('#ik-sources'))); await p.click('button:has-text("Review topics")'); await p.click('text=Continue'); await review(p); ok('notice: Continue opens the review', true);
      ok('notice: no call leaves the device', !p.calls.some(c => /\/ai\//.test(c.path))); },
    async () => { const p = await open({ flags: N }); await p.click('text=/\\+ New plan|Create my plan/'); await p.fill('#planName', 'Math'); await p.fill('#topicsInput', 'Limits, Derivatives'); await p.click('button:has-text("Review topics")'); await review(p); ok('typed topics alone never show the popup', true); },
    async () => { const p = await open({ flags: A + '&flag=billing:on' }); await start(p); const t = await dlg(p).innerText(); ok('guest: offers a seven-day trial and says what is included', /3 plans free for 7 days/i.test(t) && /20 plans/.test(t) && t.includes("$4.99") && /No card/.test(t)); await shot(p, 'offer-guest-phone'); await p.click('text=Get 7 days free'); ok('guest: explains the account and age rule', /18 and up/.test(await dlg(p).innerText())); await shot(p, 'account-phone'); ok('guest: nothing sent', !p.calls.some(c => /\/ai\//.test(c.path)));
      await p.click('text=Use the free reader'); await review(p); ok('guest: the free reader still works', true); },
    async () => { const p = await open({ flags: A, session: me, worker: { '/ai/status': { tier: 'free', trialAvailable: true }, '/ai/trial': usage(3, 3), '/ai/plan': { topics: TOPICS, usage: usage(2, 3) } } }); await start(p); await p.waitForSelector('text=Start my free trial'); const t = await dlg(p).innerText(); ok('trial: says who receives the text, before anything is sent', /Anthropic/.test(t) && !p.calls.some(c => c.path === '/ai/plan')); await shot(p, 'offer-signed-in-phone'); ok('trial: accessible', !(await a11y(p)), await a11y(p));
      await p.click('text=Start my free trial'); await review(p); const sent = p.calls.find(c => c.path === '/ai/plan'); ok('trial: starts the trial, then reads with consent and the sign-in token', p.calls.some(c => c.path === '/ai/trial') && sent.body.consent === true && sent.auth === 'Bearer tok'); ok('trial: sends the file text but not its name', /mitosis/.test(sent.body.sources[0].text) && !/bio\.txt/.test(JSON.stringify(sent.body)));
      const rows = await p.evaluate(() => [...document.querySelectorAll('.ik-mod .ik-item')].map(e => ({ name: e.querySelector('.ik-name').value, on: e.querySelector('.ik-cb').checked, text: e.innerText }))); const on = rows.filter(r => r.on).map(r => r.name).join(); ok('result: included topics are selected, in file order', on === 'Cell structure,Mitosis,Photosynthesis', on); ok('result: excluded and uncertain topics are offered, unselected', rows.some(r => r.name === 'Enzymes' && !r.on && /leave this out/.test(r.text)) && rows.some(r => /Osmosis/.test(r.name) && !r.on)); ok('result: markup in a topic name stays text', await p.locator('#xss').count() === 0); ok('result: says AI can be wrong', /AI can make mistakes/.test(await p.innerText('#app'))); ok('result: shows plans left', /2 of 3/.test(await p.innerText('#toast'))); await shot(p, 'review-phone');
      await build(p); await p.waitForFunction(() => JSON.parse(localStorage.getItem('studyHallDemo_acct_u1') || '{}').subjects?.length === 1); const s = await p.evaluate(() => JSON.parse(localStorage.getItem('studyHallDemo_acct_u1')).subjects[0].topics.join()); ok('result: the plan is built from the selected topics', /Cell structure/.test(s) && !/Enzymes/.test(s), s); ok('trial: no page errors', !p.errs.length, p.errs); },
    async () => { const p = await open({ flags: A, session: me, worker: { '/ai/status': usage(7), '/ai/plan': n => n === 1 ? { error: 'unreadable' } : { topics: TOPICS, usage: usage(6) } } }); await start(p); await p.waitForSelector('text=Read with Premium'); ok('member: shows plans left before using one', /7 of 20/.test(await dlg(p).innerText())); ok('member: told that a reading counts even without building the plan', /One plan is used each time Premium finds topics/.test(await dlg(p).innerText()) && /even if you do not build the plan/.test(await dlg(p).innerText())); await shot(p, 'member-phone'); await p.click('button:has-text("Read with Premium")'); await p.waitForSelector('text=Premium could not finish'); ok('failure: free reader offered', await p.locator('#confirmBox >> text=Use the free reader').count() === 1);
      await p.click('text=Go back'); await p.click('button:has-text("Review topics")'); await p.click('button:has-text("Read with Premium")'); await review(p); const c = p.calls.filter(x => x.path === '/ai/plan'); ok('retry: same request id, so a lost answer is not charged twice', c.length === 2 && c[0].body.requestId === c[1].body.requestId);
      await p.click('button:has-text("Back")'); await p.waitForSelector('button:has-text("Review topics")'); await p.waitForFunction(() => document.getElementById('ik-sources')); await p.click('button:has-text("Review topics")'); await review(p); ok('reviewing the same files again does not use another plan', p.calls.filter(x => x.path === '/ai/plan').length === 2); },
    async () => { const p = await open({ flags: A, session: me, worker: { '/ai/status': { ...usage(0), until: Date.UTC(2027, 5, 1) } } }); await start(p); await p.waitForSelector('text=Premium could not finish'); ok('limit: says 20 are used and when more arrive', /all 20 Premium plans/.test(await dlg(p).innerText()) && /January/.test(await dlg(p).innerText())); await p.click('text=Use the free reader'); await review(p); },
    async () => { const p = await open({ flags: A, session: me, worker: { '/ai/status': usage(5), '/ai/plan': n => n === 1 ? { error: 'repeat_reserved' } : { topics: TOPICS, usage: usage(4) } } }); await start(p); await p.click('button:has-text("Read with Premium")'); await p.waitForSelector('text=could not repeat this read for free'); ok('repeat refused: says that trying again uses a plan', /it will use one/.test(await dlg(p).innerText())); await p.click('text=Go back'); await p.click('button:has-text("Review topics")'); await p.click('button:has-text("Read with Premium")'); await review(p); const c = p.calls.filter(x => x.path === '/ai/plan'); ok('repeat refused: the next try is a new read', c.length === 2 && c[0].body.requestId !== c[1].body.requestId); },
    async () => { const p = await open({ flags: A, session: me, worker: { '/ai/status': { ...usage(0), used: 10, until: Date.UTC(2027, 5, 1), short: { why: 'member_cap', resets: Date.UTC(2027, 1, 1, 12) } } } }); await start(p); await p.waitForSelector('text=Premium could not finish'); const t = await dlg(p).innerText(); ok('money used up: does not claim that all plans are used', /reading limit/.test(t) && /February 1/.test(t) && !/used all/.test(t), t); },
    async () => { const p = await open({ flags: A, session: me }); await start(p); await p.waitForSelector('text=Premium is paused'); await p.click('text=Use the free reader'); await review(p); ok('service off: the free reader still works', true); },
    async () => { const p = await open({ flags: A, session: me, worker: { '/ai/status': usage(5), '/ai/plan': () => new Promise(r => setTimeout(() => r({ topics: TOPICS, usage: usage(4) }), 1200)) } }); await start(p); await p.click('button:has-text("Read with Premium")'); await p.waitForSelector('text=Reading your files'); await p.click('text=Go back'); await p.waitForTimeout(1700); ok('cancel: a late answer does not move the student off the form', await p.locator('#planName').count() === 1 && await dlg(p).count() === 0); },
    async () => { const p = await open({ flags: A, session: me, worker: { '/ai/status': usage(5), '/ai/plan': { topics: TOPICS, usage: usage(4) } } }); await start(p, TEXT + 'Cells and tissues in detail, lecture notes line\n'.repeat(4000)); await p.click('button:has-text("Read with Premium")'); await review(p); const n = Buffer.byteLength(p.calls.find(c => c.path === '/ai/plan').body.sources[0].text); ok('long files are cut below the limit, and the student is told', n < 88000 && n > 80000 && /too long for Premium/.test(await p.innerText('#app')), n); },
    async () => { const p = await open({ flags: A, session: me, worker: { '/ai/status': usage(5), '/ai/plan': { topics: [{ name: 'Osmosis', status: 'included', quote: 'osmosis at the very end', src: 0 }, { name: 'Meiosis', status: 'included', quote: 'meiosis file', src: 19 }], usage: usage(4) } } }); await p.click('text=/\\+ New plan|Create my plan/'); await p.fill('#planName', 'Many'); const long = 'This paragraph keeps going. '.repeat(60) + 'Know osmosis at the very end.';
      await p.setInputFiles('#ikfile', [{ name: 'long.txt', mimeType: 'text/plain', buffer: Buffer.from(long) }, ...Array.from({ length: 22 }, (_, i) => ({ name: 'f' + i + '.txt', mimeType: 'text/plain', buffer: Buffer.from(i === 21 ? 'The meiosis file' : 'Notes number ' + i) }))]); await p.waitForFunction(() => (document.getElementById('ik-sources').innerText.match(/lines? read/g) || []).length === 23); await p.click('button:has-text("Review topics")'); await p.click('button:has-text("Read with Premium")'); await review(p);
      const s = p.calls.find(c => c.path === '/ai/plan').body.sources; ok('long paragraphs reach Premium whole', s.some(x => /osmosis at the very end/.test(x.text))); ok('more than 20 files are sent as 20 parts, with nothing lost', s.length === 20 && /meiosis file/.test(s[19].text) && /Notes number 20/.test(s[19].text)); const t = await p.innerText('#app'); ok('each topic names the file it came from', /f21\.txt/.test(await p.evaluate(() => JSON.stringify(StudyHallIntakeUI._IK.rv.all.find(i => i.name === 'Meiosis').from))) && !/too long for Premium/.test(t)); },
    async () => { for (const [w, h, n] of [[390, 844, 'phone'], [320, 480, 'small'], [820, 1180, 'tablet'], [1280, 800, 'desktop']]) { const p = await open({ flags: A, session: me, width: w, height: h, worker: { '/ai/status': { tier: 'free', trialAvailable: true } } }); await start(p); await p.waitForSelector('text=Start my free trial'); const r = await p.evaluate(() => { const c = document.querySelector('.pm'), q = c.getBoundingClientRect(); return { in: q.left >= 0 && q.right <= innerWidth && q.top >= 0 && q.bottom <= innerHeight, tap: [...c.querySelectorAll('button')].every(x => x.offsetHeight >= 44), wide: document.documentElement.scrollWidth <= innerWidth }; }); ok('popup fits at ' + w + 'px with full-size buttons', r.in && r.tap && r.wide, JSON.stringify(r)); await shot(p, 'offer-' + n); await p.keyboard.press('Shift+Tab'); ok('keyboard focus stays in the popup at ' + w + 'px', await p.evaluate(() => !!document.activeElement.closest('.pm'))); await p.context().close(); } },
    async () => { const p = await open({ flags: A, session: me, worker: { '/ai/status': usage(5), '/ai/plan': { topics: TOPICS, usage: usage(4) } } }); await p.click('text=/\\+ New plan|Create my plan/'); await p.fill('#planName', 'Word'); await p.setInputFiles('#ikfile', { name: 's.docx', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', buffer: Buffer.from(F.docx([{ t: 'The exam covers many things. '.repeat(20) + 'Also tested: osmosis and meiosis.' }])) });
      await p.waitForFunction(() => /read/.test(document.getElementById('ik-sources').innerText) && !/Reading/.test(document.getElementById('ik-sources').innerText)); await p.click('button:has-text("Review topics")'); await p.click('button:has-text("Read with Premium")'); await review(p); ok('a long Word paragraph reaches Premium whole, without a warning', /osmosis and meiosis\.$/.test(p.calls.find(c => c.path === '/ai/plan').body.sources[0].text) && !/too long for Premium/.test(await p.innerText('#app')));
      const r = await p.evaluate(() => { const k = t => { const x = StudyHallPremium.pack([{ name: 'a', lines: [{ t: t.slice(0, 400), h: 0, full: t }] }]); return [new TextEncoder().encode(x.send[0]).length, x.cut]; }; return [k('\u5b57'.repeat(40000) + 'a'.repeat(50000)), k('a'.repeat(90000))]; }); ok('one huge paragraph is cut just below the limit, in any language', r.every(([n, cut]) => n > 87000 && n <= 88000 && cut), JSON.stringify(r)); },
    async () => { // a schedule table whose cells wrap, as in a real syllabus, and the simpler review screen with modules (kept for a rollback of autoDays)
      const maker = await b.newPage(), tr = c => '<tr>' + c.map(x => '<td>' + x + '</td>').join('') + '</tr>'; await maker.setContent('<style>body{font:12px/1.5 Arial}td{border:1px solid;padding:8px;vertical-align:top}table{width:430px;table-layout:fixed}</style><h1>Calculus II syllabus</h1><p>The weekly plan is below and may change during the term.</p><table>' + tr(['Week', 'Sections covered', 'Quizzes and notes']) + tr(['1', '7.1 Integration by parts; 7.2 Trigonometric integrals', 'No class on Monday because of the holiday']) + tr(['2', '11.3 Integral test; 11.4 Comparison tests', 'Quiz 1 on Thursday covers 7.1 and 7.2']) + '</table>');
      const pdf = await maker.pdf(); await maker.close(); const T = (name, unit, status = 'included') => ({ name, unit, section: '', status, quote: name, src: 0 });
      const topics = [T('Integration by parts', 'Chapter 7: Integration'), T('Trigonometric integrals', 'Chapter 7: Integration'), T('Integral test', 'Chapter 11: Series'), T('Comparison tests', 'Chapter 11: Series', 'uncertain'), ...Array.from({ length: 12 }, (_, i) => T('Series skill ' + (i + 1), 'Chapter 11: Series'))];
      for (const [w, h] of [[390, 844], [820, 1180], [1280, 900]]) { const p = await open({ flags: '?flag=aiPlans:on&flag=calmReview:on&flag=autoDays:off', session: me, width: w, height: h, worker: { '/ai/status': usage(5), '/ai/plan': { order: 'stated', topics, usage: usage(4) } } });
        await p.click('text=/\\+ New plan|Create my plan/'); await p.fill('#planName', 'Calc'); await p.setInputFiles('#ikfile', { name: 'calc.pdf', mimeType: 'application/pdf', buffer: pdf }); await p.waitForFunction(() => { const t = document.getElementById('ik-sources').innerText; return /read/.test(t) && !/Reading/.test(t); });
        await p.click('button:has-text("Review topics")'); await p.click('button:has-text("Read with Premium")'); await review(p);
        if (w === 390) { const text = p.calls.find(c => c.path === '/ai/plan').body.sources[0].text; ok('table: wrapped cells reach Premium whole, one row per line', /1 \| 7\.1 Integration by parts; 7\.2 Trigonometric integrals \| No class/.test(text) && /2 \| 11\.3 Integral test; 11\.4 Comparison tests \| Quiz 1/.test(text), text); }
        const heads = await p.locator('.ik-cmod > summary b').allInnerTexts(); ok('calm ' + w + ': modules are the file\u2019s units in its order', heads.join('|') === 'Chapter 7: Integration|Chapter 11: Series', heads);
        ok('calm ' + w + ': a long plan opens only the first module', await p.locator('.ik-cmod[open]').count() === 1 && await p.locator('.ik-ctl').count() === 0); ok('calm ' + w + ': nothing is wider than the screen', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
        ok('calm ' + w + ': accessible', !(await a11y(p)).length, await a11y(p)); await shot(p, 'calm-' + w);
        if (w === 390) { ok('calm: optional prerequisites are below every topic', await p.evaluate(() => { const o = document.querySelector('.ik-calm .ik-sugg'); return !o || !!([...document.querySelectorAll('.ik-mod')].pop().compareDocumentPosition(o) & 4); }));
          await p.click('.ik-cmod:nth-of-type(2) > summary'); await p.locator('[aria-label="Include Comparison tests"]').check(); await p.click('[data-section="optional"] > summary'); const pre = p.locator('.ik-sugg .ik-cb'); if (await pre.count()) { const had = await p.locator('.ik-mod .ik-item').count(); await pre.first().click(); ok('calm: ticking a prerequisite keeps the opened modules open', await p.locator('.ik-mod .ik-item').count() === had + 1 && await p.locator('.ik-cmod[open]').count() >= 2); await p.locator('.ik-item:has(.b-pre) .ik-cb').click(); }
          ok('calm: ticking a topic keeps its module open', await p.locator('.ik-cmod[open]').count() === 2 && /16 topics/.test(await p.innerText('.ik-foot')));
          await p.click('[aria-label="Edit Integral test"]'); ok('calm: Edit shows where the topic was found and how to move it', /Found/.test(await p.innerText('.ik-item:has(.ik-ctl)')) && await p.locator('.ik-ctl').count() === 1); await p.click('[aria-label="Move Integral test down"]');
          ok('calm: the moved topic keeps its controls open', await p.locator('.ik-ctl').count() === 1); ok('calm: no page errors', !p.errs.length, p.errs); await build(p); await p.waitForFunction(() => JSON.parse(localStorage.getItem('studyHallDemo_acct_u1') || '{}').subjects?.length === 1);
          const t = await p.evaluate(() => JSON.parse(localStorage.getItem('studyHallDemo_acct_u1')).subjects[0].topics); ok('calm: the plan follows the reviewed order', t.slice(0, 4).join('|') === 'Integration by parts|Trigonometric integrals|Comparison tests|Integral test', t); } } },
    async () => { const stats = { aiOn: true, budget: 5e6, limit: 20, memberCap: 750000, now: Date.UTC(2026, 11, 18), activeTrials: 3, activePremium: 0, trialsEver: 4, months: { '2026-12': { spent: 10400, held: 0, calls: 9, plans: 8, failed: 1, trials: 4 }, '2026-11': { spent: 0, held: 0, calls: 0, plans: 0, failed: 0, trials: 0 } } };
      const p = await open({ file: '/admin.html', width: 1100, height: 900, worker: { '/admin/stats': stats } }); ok('dashboard: shows nothing before sign-in', await p.locator('#dash').isHidden() && !p.calls.length); await p.fill('#email', 'o@example.com'); await p.fill('#pw', 'wrong'); await p.click('form button'); await p.waitForSelector('text=Wrong email or password'); ok('dashboard: wrong password', !p.calls.length); ok('dashboard: sign-in tells Google which site it is on', p.referer === base + '/', p.referer); await p.fill('#pw', 'right'); await p.click('form button'); await p.waitForSelector('text=This month'); ok('dashboard: shows the limit per member', /\$0\.75 a month/.test(await p.innerText('#dash')));
      const t = await p.innerText('#dash'); ok('dashboard: shows spending, cap, plans and members', /\$0\.0104/.test(t) && /\$5\.00/.test(t) && /Study plans read\s+8/.test(t) && /On trial now\s+3/.test(t) && !/free month/i.test(t), t); ok('dashboard: figures from a Worker without payments still show', !/undefined|NaN|Add AI money|Stripe notice/.test(t), t); ok('dashboard: accessible', !(await a11y(p)), await a11y(p)); await shot(p, 'dashboard-desktop'); await p.setViewportSize({ width: 390, height: 844 }); ok('dashboard: fits a phone', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); await shot(p, 'dashboard-phone');
      ok('dashboard: nothing is stored in the browser', await p.evaluate(() => localStorage.length + sessionStorage.length) === 0); await p.click('#out'); ok('dashboard: sign out clears the figures', await p.locator('#dash').isHidden() && await p.evaluate(() => document.getElementById('dash').textContent === '')); ok('dashboard: no page errors', !p.errs.length, p.errs); },
    async () => { const at = Date.UTC(2026, 11, 18, 12), stats = { aiOn: true, sales: true, budget: 5e6, limit: 20, memberCap: 750000, now: at, activeTrials: 3, activePremium: 11, trialsEver: 4, inGrace: 2, cancelled: 1, lastNotice: at - 36e5, level: 'soon', reason: '11 members could use most of it <img src=x>', suggestUsd: 10, problems: ['A check failed <img src=x>'], months: { '2026-12': { spent: 10400, held: 0, calls: 9, plans: 8, failed: 1, trials: 4 } } };
      const see = async (over, width = 1100) => { const p = await open({ file: '/admin.html', width, height: 900, worker: { '/admin/stats': { ...stats, ...over } } }); await p.fill('#email', 'o@example.com'); await p.fill('#pw', 'right'); await p.click('form button'); await p.waitForSelector('text=This month'); return p; };
      const p = await see({}), t = await p.innerText('#dash'); ok('dashboard: says when to add AI money and how much', /Add AI money soon/.test(t) && /11 members could use/.test(t) && /Suggested: \$10 a month/.test(t) && /Anthropic account has that much credit/.test(t) && t.indexOf('Add AI money soon') < t.indexOf('This month'), t);
      ok('dashboard: shows members, extra days, cancellations and the last notice', /Paying members now\s+11/.test(t) && /In the 7 extra days\s+2/.test(t) && /Cancelled, still paid\s+1/.test(t) && /Last Stripe notice\s+Dec 18/.test(t) && /New purchases\s+On/.test(t), t);
      ok('dashboard: lists problems as plain text', /Needs a look/.test(t) && /A check failed <img src=x>/.test(t) && !(await p.locator('#dash img').count())); ok('dashboard: warnings are accessible', !(await a11y(p)), await a11y(p)); await shot(p, 'dashboard-warning'); await p.setViewportSize({ width: 390, height: 844 }); ok('dashboard: warnings fit a phone', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); await shot(p, 'dashboard-warning-phone');
      const now = await (await see({ level: 'now' })).innerText('#dash'), calm = await (await see({ level: 'ok', reason: '', suggestUsd: 0, problems: [], lastNotice: 0 })).innerText('#dash'); ok('dashboard: an urgent warning reads differently', /Add AI money now/.test(now)); ok('dashboard: no warning when all is well', !/Add AI money|Needs a look|Suggested/.test(calm) && /Last Stripe notice\s+None yet/.test(calm), calm); },
    async () => { const idx = fs.readFileSync(path.join(root, 'index.html'), 'utf8'), adm = fs.readFileSync(path.join(root, 'admin.html'), 'utf8'), get = (s, n) => new RegExp('name="' + n + "\" content=(['\"])(.*?)\\1").exec(s)[2]; ok('dashboard: same service addresses as the app, hidden from search', ['studyhall-video-api', 'studyhall-firebase'].every(n => get(idx, n) === get(adm, n)) && /noindex/.test(adm)); const dep = fs.readFileSync(path.join(root, 'hosting/stage.js'), 'utf8'); ok('deploy copies the new files', ['premium.js', 'admin.html', 'admin.js', 'admin.css'].every(f => dep.includes(f))); },
    async () => { const p = await open({ file: '/qa/practice/index.html' }), seen = []; const st = { state: 'member', canBuy: false, renews: true, until: Date.UTC(2027, 0, 18), limit: 20, used: 0 }; let answer = { status: 200, body: st };
      await p.context().route(/\/premium\//, r => { const q = r.request(); seen.push([q.method(), new URL(q.url()).pathname, q.headers().authorization].join(' ')); return r.fulfill({ status: answer.status, contentType: 'application/json', body: JSON.stringify(answer.body) }); });
      await p.context().route(/\.stripe\.com|evil\.example/, r => r.fulfill({ contentType: 'text/html', body: 'pay here' }));
      ok('practice page: nothing is called before sign-in', !seen.length && await p.locator('#tools').isHidden()); await p.fill('#email', 'a@example.com'); await p.fill('#pw', 'wrong'); await p.click('#signIn button'); await p.waitForSelector('text=Wrong email or password'); ok('practice page: a wrong password is refused', !seen.length);
      await p.fill('#pw', 'right'); await p.click('#signIn button'); await p.waitForSelector('#facts dd'); ok('practice page: shows what the server says', /Premium\s+member/.test(await p.innerText('#facts')) && /Renews\s+yes/.test(await p.innerText('#facts')) && seen[0] === 'POST /premium/refresh Bearer tok', seen.join());
      ok('practice page: the password is not kept', !/right/.test(await p.evaluate(() => JSON.stringify(sessionStorage) + JSON.stringify(localStorage) + document.getElementById('pw').value))); ok('practice page: fits a phone', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); ok('practice page: accessible', !(await a11y(p)), await a11y(p)); await shot(p, 'practice-390');
      for (const [b, n] of [['Cancel renewal', 'cancel'], ['Keep Premium', 'resume'], ['Change card', 'card']]) { await p.click('button:has-text("' + b + '")'); await p.waitForFunction(() => /Done at/.test(document.getElementById('msg').textContent)); ok('practice page: ' + b + ' calls ' + n, seen[seen.length - 1].startsWith('POST /premium/' + n + ' ')); }
      answer = { status: 409, body: { error: 'already_member' } }; await p.click('button:has-text("Buy Premium")'); await p.waitForSelector('text=already have Premium'); ok('practice page: explains a refusal', true);
      answer = { status: 200, body: { url: 'https://stripe.com.evil.example/pay' } }; await p.click('button:has-text("Buy Premium")'); await p.waitForSelector('text=not Stripe'); ok('practice page: opens only Stripe addresses', /qa\/practice/.test(p.url()));
      answer = { status: 200, body: { url: 'https://checkout.stripe.com/c/pay/x' } }; await p.click('button:has-text("Buy Premium")'); await p.waitForURL(/checkout\.stripe\.com/); ok('practice page: Buy goes to the Stripe page', true); answer = { status: 200, body: st };
      await p.goto(base + '/qa/practice/index.html?premium=return'); await p.waitForSelector('text=Back from Stripe after paying'); ok('practice page: still signed in after paying', /a@example\.com/.test(await p.innerText('#who')) && !/premium=/.test(p.url())); await p.click('#signOut'); ok('practice page: sign out forgets the sign-in', await p.evaluate(() => sessionStorage.length) === 0 && await p.locator('#tools').isHidden()); ok('practice page: no page errors', !p.errs.length, p.errs); },
    async () => { // the mark on plans made with Premium
      const KEY = 'studyHallDemo_acct_u1', plans = p => p.evaluate(k => JSON.parse(localStorage.getItem(k) || '{}').subjects || [], KEY), built = (p, n) => p.waitForFunction(([k, n]) => (JSON.parse(localStorage.getItem(k) || '{}').subjects || []).length === n, [KEY, n]);
      const worker = { '/ai/status': usage(5), '/ai/plan': { topics: TOPICS, usage: usage(4) } }, prem = async (over = {}) => { const p = await open({ flags: A, session: me, worker, ...over }); await start(p); await p.click('button:has-text("Read with Premium")'); await review(p); return p; };
      const none = s => s.length > 0 && s.every(x => !('premium' in x)), untick = (p, names) => p.evaluate(names => { StudyHallIntakeUI._IK.rv.all.filter(i => names.includes(i.name) && i.include).forEach(i => ikToggle(i.id)); }, names);
      let p = await prem(), t0 = Date.now(); await build(p); await built(p, 1); let s = await plans(p); ok('mark: a plan with Premium topics is marked with the time', s[0].premium && Math.abs(s[0].premium.at - t0) < 6e4 && Object.keys(s[0].premium).join() === 'at', JSON.stringify(s[0].premium));
      const at = s[0].premium.at, same = async (n, q) => { const x = (await plans(q || p)).find(y => y.id === s[0].id); ok(n, x && x.premium && x.premium.at === at, JSON.stringify(x && x.premium)); };
      await p.evaluate(id => { goEdit(id); draft.name = 'Renamed'; document.getElementById('planName').value = 'Renamed'; savePlan(); }, s[0].id); await same('mark: survives an edit'); ok('mark: the edit was saved', (await plans(p))[0].name === 'Renamed');
      const out = await p.evaluate(async () => JSON.stringify(await stateWithFiles())); ok('mark: is in the backup file', JSON.parse(out).subjects[0].premium.at === at);
      const q = await p.context().newPage(); await q.goto(base + '/index.html'); await q.waitForSelector('#navSet'); await q.evaluate(() => { state.quickTasks.push({ id: 'qt', text: 'from tab two', done: false }); state.subjects[0].difficulty = 'Hard'; save(); }); await p.evaluate(() => { state.subjects[0].name = 'Tab one'; save(); }); await same('mark: survives two open tabs');
      await p.evaluate(k => { const o = JSON.parse(localStorage.getItem(k)); delete o.subjects[0].premium; o.subjects[0].name = 'Old tab'; localStorage.setItem(k, JSON.stringify(o)); state.settings.x1 = 1; save(); }, KEY); await same('mark: a copy without it from another tab does not remove it'); ok('mark: the other tab\u2019s change is still taken', (await plans(p))[0].name === 'Old tab');
      const g = await open(); await g.evaluate(async j => { state.view = 'settings'; render(); document.getElementById('importChk').checked = true; document.getElementById('importJson').value = j; await importData(); }, out); ok('mark: survives export and import', (await g.evaluate(() => JSON.parse(localStorage.getItem('studyHallDemo_v1')).subjects[0].premium)).at === at);
      p = await prem(); await p.evaluate(() => { StudyHallIntakeUI._IK.rv.all.filter(i => i.include).forEach((i, n) => ikName(i.id, 'My own name ' + n)); }); await p.reload(); await p.waitForSelector('#navSet'); await p.waitForTimeout(1600); await p.click('text=Resume review'); await review(p); await build(p); await built(p, 1); s = await plans(p); ok('mark: is set after renaming every topic, reloading and resuming', !!s[0].premium && s[0].topics.every(t => /My own name/.test(t)), JSON.stringify([s[0].premium, s[0].topics]));
      p = await open({ flags: A, session: me, worker }); await p.click('text=/\\+ New plan|Create my plan/'); await p.fill('#topicsInput', 'Mitosis, Meiosis'); await start.files(p); await p.click('button:has-text("Read with Premium")'); await review(p); await untick(p, ['Cell structure', 'Photosynthesis']); await build(p); await built(p, 1); s = await plans(p); ok('mark: not set when every topic Premium added is unticked, even if it also found one the student typed', none(s) && s[0].topics.includes('Mitosis'), JSON.stringify([s[0].premium, s[0].topics]));
      p = await open({ flags: A, session: me, worker }); await start(p); await p.waitForSelector('text=Read with Premium'); await p.click('text=Use the free reader'); await review(p); await build(p); await built(p, 1); ok('mark: not set by the free reader', none(await plans(p)));
      p = await open({ flags: A, session: me, worker }); await p.click('text=/\\+ New plan|Create my plan/'); await p.fill('#planName', 'Typed'); await p.fill('#topicsInput', 'Limits, Derivatives'); await p.click('button:has-text("Review topics")'); await review(p); await build(p); await built(p, 1); ok('mark: not set for typed topics', none(await plans(p)));
      // adding Premium topics from the edit screen of that free plan makes a second plan
      const before = JSON.stringify((await plans(p))[0]), id = JSON.parse(before).id, addFile = async () => { await p.evaluate(id => goEdit(id), id2); await start.files(p, false); };
      let id2 = id; await addFile(); await p.waitForSelector('text=Read with Premium'); let d = await dlg(p).innerText(); ok('free plan: the dialog says a separate plan will be made, before anything is sent', /Premium will make a separate plan called “Typed \(Premium\)”\. “Typed” stays as it is\. Changes you have not saved there are not kept\./.test(d) && !p.calls.some(c => c.path === '/ai/plan'), d); ok('free plan: the dialog is accessible', !(await a11y(p)), await a11y(p)); await shot(p, 'separate-plan-phone');
      await p.click('button:has-text("Read with Premium")'); await review(p); ok('free plan: the review is for the new plan only', !(await p.evaluate(() => StudyHallIntakeUI._IK.rv.all.some(i => i.name === 'Limits'))) && await p.evaluate(() => StudyHallIntakeUI._IK.rv.edit === false && StudyHallIntakeUI._IK.rv.name === 'Typed (Premium)')); await build(p); await built(p, 2); s = await plans(p);
      ok('free plan: stays exactly the same', JSON.stringify(s.find(x => x.id === id)) === before); const nw = s.find(x => x.id !== id); ok('free plan: the new plan is marked and has only the new topics', !!nw.premium && nw.name === 'Typed (Premium)' && nw.topics.join() === 'Cell structure,Mitosis,Photosynthesis', JSON.stringify([nw.premium, nw.name, nw.topics]));
      id2 = nw.id; const was = nw.premium.at; await addFile(); await p.waitForSelector('text=Read with Premium'); d = await dlg(p).innerText(); ok('Premium plan: topics are added to the same plan, without the separate-plan words', !/separate plan/.test(d)); worker['/ai/plan'] = { topics: [{ name: 'Osmosis', status: 'included', quote: 'mitosis', src: 0 }], usage: usage(3) }; await p.click('button:has-text("Read with Premium")'); await review(p); await build(p); await p.waitForFunction(([k, i]) => JSON.parse(localStorage.getItem(k)).subjects.find(x => x.id === i).topics.includes('Osmosis'), [KEY, id2]); s = await plans(p); ok('Premium plan: still two plans, with the first mark kept', s.length === 2 && s.find(x => x.id === id2).premium.at === was && s.find(x => x.id === id2).topics.length === 4);
      ok('mark: no page errors', !p.errs.length, p.errs); },
    async () => { // a refused build must not turn Premium topics into typed ones
      const KEY = 'studyHallDemo_acct_u1', p = await open({ flags: A, session: me, worker: { '/ai/status': usage(5), '/ai/plan': { topics: TOPICS, usage: usage(4) } } }); await start(p); await p.click('button:has-text("Read with Premium")'); await review(p);
      const was = await p.evaluate(() => JSON.stringify([draft.topics, draft.mods, draft.materials, draft.topicDays])); await p.evaluate(() => { draft.offDays = [0, 1, 2, 3, 4, 5, 6]; }); await build(p); await p.waitForTimeout(200);
      ok('refused build: nothing is saved and the draft is as it was', await p.evaluate(([k, was]) => !(JSON.parse(localStorage.getItem(k) || '{}').subjects || []).length && JSON.stringify([draft.topics, draft.mods, draft.materials, draft.topicDays]) === was, [KEY, was]));
      await p.click('button:has-text("Back")'); await p.evaluate(() => { draft.offDays = []; }); await review(p); /* back from the schedule step to the topics */ await build(p); await p.waitForFunction(k => (JSON.parse(localStorage.getItem(k) || '{}').subjects || []).length === 1, KEY);
      const s = (await p.evaluate(k => JSON.parse(localStorage.getItem(k)).subjects, KEY))[0]; ok('refused build: the plan is still marked after fixing it and building again', !!s.premium && s.topics.join() === 'Cell structure,Mitosis,Photosynthesis', JSON.stringify([s.premium, s.topics])); },
    async () => { // right after a release a browser can hold the new app.js with the old sync.js
      const p = await open(); const r = await p.evaluate(() => { delete StudyHallSync.keepMarks; delete StudyHallSync.premiumMark; const o = JSON.parse(localStorage.getItem('studyHallDemo_v1') || JSON.stringify(state)); o.quickTasks = [{ id: 'other', text: 'other tab', done: false }]; localStorage.setItem('studyHallDemo_v1', JSON.stringify(o)); state.settings.mine = 1; try { save(); } catch (e) { return e.message; } const n = JSON.parse(localStorage.getItem('studyHallDemo_v1')); return n.settings.mine === 1 && n.quickTasks.length === 1; }); ok('an older cached sync.js does not stop saving', r === true, r); },
    async () => { // saved plans from before this change
      const p = await open(); await p.click('text=/\\+ New plan|Create my plan/'); await p.fill('#planName', 'Old'); await p.fill('#topicsInput', 'Limits, Derivatives, Chain rule, Integrals'); await p.click('button:has-text("Review topics")'); await review(p); await build(p); await p.waitForFunction(() => (JSON.parse(localStorage.getItem('studyHallDemo_v1') || '{}').subjects || []).length === 1);
      const get = () => p.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem('studyHallDemo_v1')).subjects)), again = async () => { await p.reload(); await p.waitForSelector('#navSet'); await p.evaluate(() => save()); };
      await p.evaluate(() => { const s = state.subjects[0]; delete s.autoFill; delete s.fillKey; s.topicsPerDay = 2; s.schedule = {}; generateSchedule(s); save(); }); /* as such a plan was stored: two topics a day, no autoFill */ await again(); /* the first load adds an empty moduleDesc, as it always has */ const a = await get(); await again(); ok('older plans load and save unchanged, with no mark', await get() === a && !/"premium"/.test(a));
      const o = JSON.parse(a)[0]; await p.evaluate(() => { goEdit(state.subjects[0].id); savePlan(); }); const n = JSON.parse(await get())[0]; ok('older plans keep their pace and every day after Edit and Save', o.topicsPerDay === 2 && Object.values(o.schedule).filter(l => l.length).length === 2 && n.autoFill === undefined && n.topicsPerDay === 2 && JSON.stringify(n.schedule) === JSON.stringify(o.schedule), JSON.stringify([o.topicsPerDay, n.topicsPerDay, n.autoFill, Object.keys(o.schedule)])); },
  ];
  let i = 0; const run = async () => { while (i < jobs.length) { const j = i++; try { await jobs[j](); } catch (e) { ok('scenario ' + (j + 1) + ' finished', false, e.message); } } }; await Promise.all([run(), run(), run(), run()]);
  console.log(pass + ' passed, ' + fail + ' failed'); await b.close(); server.close(); process.exit(fail ? 1 : 0);
})();
