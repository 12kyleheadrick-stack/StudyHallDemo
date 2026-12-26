#!/usr/bin/env node
// View-only Premium plans in a real browser (flag premiumPay). Google and the Worker are fakes: nothing leaves the machine.
// Every action that changes a plan runs twice: paused (the saved plan must stay byte for byte the same) and open (it must change, so the check is known to work).
// Usage: NODE_PATH=$(npm root -g) node tests/premium-pay.e2e.js [index.html]
/* Saving to the account has no button. Coming back online saves right away, which is what a test uses to not wait a minute. */ const saveNow = p => p.evaluate(() => { window.dispatchEvent(new Event('online')); });
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
const root = path.dirname(path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')));
let pass = 0, fail = 0; const ok = (n, c, d) => { if (c) pass++; else fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (!c && d !== undefined ? '  [' + String(d).slice(0, 400) + ']' : '')); };
const MIME = { '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const inside = f => f.startsWith(root + path.sep);
const server = http.createServer((q, s) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html')); if (!inside(f) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); s.end(fs.readFileSync(f)); });
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
const MIN = 60000, H = 60 * MIN, DAY = 24 * H, T0 = Date.UTC(2027, 0, 13, 16); // a Wednesday; the browser runs in New York time
const ON = '?flag=aiPlans:on&flag=premiumPay:on&flag=miniTests:off';
const ended = now => ({ now, state: 'ended', plansOpen: false, until: now - DAY, graceUntil: 0, renews: false });
const member = now => ({ now, state: 'member', plansOpen: true, until: now + 20 * DAY, graceUntil: now + 27 * DAY, renews: true });
const trialTo = end => now => now < end ? { now, state: 'trial', plansOpen: true, until: end, graceUntil: 0, renews: false } : { now, state: 'ended', plansOpen: false, until: end, graceUntil: 0, renews: false };
const session = uid => ({ uid, email: uid + '@example.com', idToken: 'tok-' + uid, refreshToken: 'rt-' + uid, expiresAt: T0 + 400 * DAY, emailVerified: true });

/* Runs in the page: a free plan and a marked plan with a split topic, practice, cards, notes, a file, missed questions and overdue work. */
function seedPlans(mark) {
  const make = (name, topics, days) => { goAdd(); Object.assign(draft, { name, topics, topicDays: days || {}, endDate: addDays(todayISO(), 16) }); return savePlan(); };
  make('History', ['Civil War']);
  const s = make('Algebra', ['Factoring', 'Exponent Rules', 'Quadratic Formula'], { Factoring: 3 });
  if (mark) s.premium = { at: Date.now() };
  const past = addDays(todayISO(), -1), from = firstDay(s, 'Exponent Rules');
  s.schedule[past] = s.schedule[from].filter(a => baseTopic(a) === 'Exponent Rules'); s.schedule[from] = s.schedule[from].filter(a => baseTopic(a) !== 'Exponent Rules');
  Object.assign(metaOf(s, 'Quadratic Formula'), { notes: 'My notes', missed: { 'What is 2 + 2?': '4' } });
  s.cards.push({ id: 'card1', q: 'Front', a: 'Back', t: 'Factoring', key: 'factoring|front', streak: 1, miss: 0, due: past });
  s.materials.push({ id: 'mat1', name: 'Course site', url: 'https://example.com/', isFile: false });
  state.assignments.push({ id: 'as1', sid: s.id, title: 'Homework 1', due: addDays(todayISO(), 2), type: 'Homework', topics: [], done: false });
  normalizeState(); // the upkeep that runs on every load and sync (it adds empty fields), so that later only real changes differ
  state.view = 'dashboard'; save(); render(); return s.id;
}
/* Every way the app changes a plan. `at` puts the app on the right screen first. */
const ACTIONS = {
  'topic checkbox': { run: "toggleTopic(S.id,'Quadratic Formula')" },
  'topic checkbox after a PIN': { run: "toggleTopic(S.id,'Quadratic Formula','1')" },
  'day checkbox of a split topic': { run: "toggleTopicDay(S.id,'Factoring',firstDay(S,'Factoring'))" },
  'activity checkbox': { run: "toggleAssign(topicBlocks(S,'Quadratic Formula').Practice[0].a.id,S.id)" },
  'mark a section done': { at: "openTopic(S.id,'Quadratic Formula','Review')", run: "setStage('Review',true)" },
  'recall checkbox': { run: "toggleRecall(S.id,'Factoring',todayISO())" },
  'notes': { at: "openTopic(S.id,'Quadratic Formula','Review')", run: "document.getElementById('tmNotes').value='typed later';saveMeta(true)" },
  'topic settings': { at: "openTopic(S.id,'Quadratic Formula','Review')", run: "document.getElementById('tmDiff').value='Hard';saveMeta()" },
  'clear missed questions': { at: "openTopic(S.id,'Quadratic Formula','Review')", run: 'clearMissed()' },
  'move a topic': { run: "showMove(S.id,'Quadratic Formula');moveTopicEx(S.id,'Quadratic Formula',addDays(todayISO(),12))" },
  'move to today': { run: "moveToToday(S.id,'Exponent Rules')" },
  'move all to today, this plan': { run: 'moveAllToToday(S.id)' },
  'move all to today, every plan': { run: "moveAllToToday('')" },
  'spread missed work, this plan': { run: 'spreadMissed(S.id)' },
  'spread missed work, every plan': { run: "spreadMissed('')" },
  'start practice': { at: "openTopic(S.id,'Quadratic Formula','Practice')", run: "startPractice(topicBlocks(S,'Quadratic Formula').Practice[0].a.id)" },
  'new practice set': { at: "openTopic(S.id,'Quadratic Formula','Practice')", run: "newSet(topicBlocks(S,'Quadratic Formula').Practice[0].a.id)" },
  'retry practice': { at: "P=topicBlocks(S,'Quadratic Formula').Practice[0].a;P.started=true;P.correct={0:true};openTopic(S.id,'Quadratic Formula','Practice')", run: 'retryPractice(P.id)' },
  'check a practice answer': { at: "P=topicBlocks(S,'Quadratic Formula').Practice[0].a;P.started=true;openTopic(S.id,'Quadratic Formula','Practice')", run: "const i=questionsFor(P,S).findIndex(q=>q.kind==='text');document.getElementById('qa-'+P.id+'-'+i).value='wrong';checkQ(P.id,i,'text')" },
  'answer a quiz question': { at: "openSubject(S.id);subjectTab='quizzes';render();", run: "startQuiz(2);if(!document.getElementById('quizArea').children.length&&!WAS)return;const i=quizQs.findIndex(q=>q.kind==='text');document.getElementById('quizAns-'+i).value='wrong';checkQuiz(i)" },
  'add a flashcard': { at: "openFlash(S.id,'Factoring')", run: "document.getElementById('fcFront').value='F';document.getElementById('fcBack').value='B';addCard('fc')" },
  'add a vocabulary term': { at: "openTopic(S.id,'Quadratic Formula','Vocab')", run: "if(!document.getElementById('vcFront'))document.getElementById('app').insertAdjacentHTML('beforeend','<input id=vcFront><input id=vcBack>');document.getElementById('vcFront').value='T';document.getElementById('vcBack').value='D';addCard('vc')" },
  'grade a flashcard': { run: "cardGrade('card1',true)" },
  'delete a flashcard': { run: "delCard('card1')" },
  'material name': { at: "openSubject(S.id);subjectTab='materials';render()", run: "document.getElementById('matNameSub').value='Notes';addMaterialNameSubject()" },
  'material link': { at: "openSubject(S.id);subjectTab='materials';render()", run: "document.getElementById('webLinkSub').value='https://example.org/';addWebsiteLinkSubject()" },
  'remove a material': { at: "openSubject(S.id);subjectTab='materials';render()", run: "removeMaterialSubject('mat1')" },
  'choose a file': { run: "handleFiles([new File(['x'],'notes.txt')],S.materials)" },
  'drop a file on the open plan': { at: 'openSubject(S.id)', run: "DROP()" },
  'drop a file when it is the last plan': { at: "go('dashboard')", run: "DROP()" },
  'pick another video': { run: "videoState[vKey(S,'Quadratic Formula')]={status:'ok',items:[VID]};chooseVideo(S.id,'Quadratic Formula',0)" },
  'automatic video': { run: "await loadVideos(S.id,'Quadratic Formula',true)" },
  'timer started from Today': { run: "startTopicTimer(S.id,'Quadratic Formula');state.stopwatch.lastStart-=60000;toggleStopwatch('start')" },
  'timer started on the topic page': { at: "openTopic(S.id,'Quadratic Formula')", run: "toggleStopwatch('start');state.stopwatch.lastStart-=60000;toggleStopwatch('start')" },
  'timer resumed after it was paused by hand': { at: "state.stopwatch.task={sid:S.id,aid:topicBlocks(S,'Quadratic Formula').Watch[0].a.id};state.stopwatch.elapsed=5000;go('progress')", run: "toggleStopwatch('start');state.stopwatch.lastStart-=60000;toggleStopwatch('start')" },
  'opened day from the day buttons': { at: 'openSubject(S.id)', run: 'setDay(todayISO())' },
  'opened day from a date': { at: 'openSubject(S.id)', run: "S.schedule[addDays(todayISO(),-1)]&&gotoDay(addDays(todayISO(),-1))" },
  'opened day toggle': { at: 'openSubject(S.id)', run: 'toggleDay(todayISO())' },
  'save an editor that was already open': { at: "state.view='dashboard';draft=EDIT;state.view='plan';render()", run: "draft.name='Renamed';savePlan()" },
  'edit the plan': { run: "draft=null;goEdit(S.id);if(draft){draft.name='Renamed';savePlan()}" },
  'change the pace': { run: "draft=null;editPace(S.id);if(draft){draft.topicsPerDay=4;savePlan()}" },
  'build a review that was already open': { at: "draft=EDIT;state.view='plan';render();document.getElementById('topicsInput').value='Limits';WAS=1;REVIEW()", run: 'ikBuild()' },
  'parent approval': { run: "mlApprove(S.id,'Quadratic Formula');await PIN()" },
  'more vocabulary': { run: "await generateMoreVocab(S.id,'Quadratic Formula')" }
};
/* Runs one action on a fresh copy of the saved plans and says whether the plan changed. */
async function runAction({ sid, at, run, base, open }) {
  const AsyncFn = (async () => {}).constructor, wait = ms => new Promise(r => setTimeout(r, ms));
  closeAny(); state = JSON.parse(base); normalizeState(); save(); draft = null; tries = {};
  const names = ['S', 'DROP', 'VID', 'EDIT', 'PIN', 'REVIEW'];
  const S = () => state.subjects.find(x => x.id === sid);
  const drop = () => { const e = new Event('drop', { cancelable: true }); e.dataTransfer = { files: [new File(['x'], 'dropped.txt')], types: ['Files'] }; window.dispatchEvent(e); };
  const s = S(), edit = { isEdit: true, id: sid, name: s.name, mode: s.mode, endDate: s.endDate, difficulty: s.difficulty, topics: s.topics.slice(), materials: s.materials.slice(), scheduleGoal: s.scheduleGoal, reviewAmount: s.reviewAmount, learnBalance: s.learnBalance, vocabBalance: s.vocabBalance, topicsPerDay: 1, offDays: [], dayMins: {}, topicDays: { Factoring: 3 } };
  const pin = async () => { const i = document.getElementById('mlPinIn'); if (!i) return; i.value = '1234'; document.getElementById('mlPinOk').click(); for (let n = 0; n < 60 && document.getElementById('mlPinIn'); n++) await wait(50); };
  const review = () => { window.__review = true; ikStartReview(); };
  const vid = { id: 'abcdefghijk', title: 'V', channel: 'C', durationSec: 300, thumb: '', embeddable: true };
  const f = new AsyncFn(...names, 'let P,WAS=0;' + (at || '') + ';save();await new Promise(r=>setTimeout(r,20));const B=JSON.stringify(state.subjects.find(x=>x.id===S.id));' + 'window.__before=B;' + run);
  let error = ''; try { await f(s, drop, vid, edit, pin, review); } catch (e) { error = String(e && e.stack || e); }
  for (let i = 0; i < (open ? 40 : 1) && (!i || JSON.stringify(S()) === window.__before); i++) await wait(120); /* a file takes longer on a busy machine */ const now = S(), saved = (JSON.parse(STORE.getItem(STORE_KEY)).subjects || []).find(x => x.id === sid);
  closeAny();
  return { changed: JSON.stringify(now) !== window.__before, savedChanged: JSON.stringify(saved) !== window.__before, toast: document.getElementById('toast').textContent, error };
}

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const PAGE = 'http://127.0.0.1:' + server.address().port + '/index.html'; const browser = await chromium.launch();
  const open = async ({ flags = ON, reply = member, uid = 'a', width = 1280, seed = true, mark = true, shared = false, ctx, app } = {}) => {
    const c = { net: true, reply, calls: 0, saves: 1, cloud: null };
    const second = !!ctx; ctx = ctx || await browser.newContext({ viewport: { width, height: 900 }, serviceWorkers: 'block', timezoneId: 'America/New_York' }); /* These checks use the account card with its own form (flag profileMenu off, the way back). The saving code is the same; the new screens are in profile.e2e.js. */ if (!second) await ctx.addInitScript(() => { try { const k = 'studyHallDemo_flags', f = JSON.parse(localStorage.getItem(k) || '{}'); if (!('profileMenu' in f)) { f.profileMenu = false; localStorage.setItem(k, JSON.stringify(f)); } } catch (e) {} });
    const p = c.p = await ctx.newPage(); c.ctx = ctx; p.errs = []; p.on('pageerror', e => p.errs.push(String(e))); p.on('console', m => { if (/Content Security|Unsupported handler/.test(m.text())) p.errs.push(m.text()); });
    await p.route(/youtube|ytimg/, r => r.abort()); if (app) await p.route(/\/app\.js/, r => r.fulfill({ contentType: 'text/javascript', body: app }));
    await p.route(/googleapis\.com/, r => { const q = r.request(), u = q.url(); if (!c.net) return r.abort(); if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: CORS });
      const J = (status, o) => r.fulfill({ status, headers: CORS, json: o });
      if (/lookup/.test(u)) return J(200, { users: [{ emailVerified: true }] });
      if (/signInWithPassword/.test(u)) { const id = JSON.parse(q.postData()).email.split('@')[0]; return J(200, { localId: id, idToken: 'tok-' + id, refreshToken: 'rt-' + id, expiresIn: '36000000' }); }
      if (/\/token\?/.test(u)) { const id = /rt-(\w+)/.exec(decodeURIComponent(q.postData()))[1]; return J(200, { id_token: 'tok-' + id, refresh_token: 'rt-' + id, expires_in: '36000000', user_id: id }); }
      if (q.method() === 'PATCH') { if (c.noSave) return J(503, {}); c.sent = q.postData(); if (c.cloud) c.cloud = { fields: JSON.parse(c.sent).fields, updateTime: 't' + ++c.saves }; }
      if (q.method() === 'GET' && c.cloud) return J(200, c.cloud); // a test put the account's plans there
      return q.method() === 'GET' ? J(404, {}) : J(200, { updateTime: 't1' }); });
    await p.route(/workers\.dev/, async r => { const q = r.request(), u = new URL(q.url()); if (!c.net) return r.abort(); if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: CORS });
      if (u.pathname === '/premium/status') { c.calls++; const who = (q.headers().authorization || '').replace('Bearer tok-', ''); const now = await p.evaluate(() => Date.now()).catch(() => null); if (now === null) return r.abort().catch(() => {}); /* the page was just left: nobody waits for this answer */ const a = await c.reply(now, who); return a ? r.fulfill({ status: 200, headers: CORS, json: a }) : r.fulfill({ status: 500, headers: CORS, json: {} }); }
      return r.fulfill({ status: 200, headers: CORS, json: { items: [{ id: 'zzzzzzzzzzz', title: 'Auto', channel: 'C', durationSec: 600, embeddable: true }], terms: [{ term: 'New term', definition: 'D' }] } }); });
    if (!second) await p.clock.install({ time: T0 }); /* one clock for all tabs of a context: installing it again would set it back */
    if (uid) await p.addInitScript(([s, sh]) => { if (window !== top || location.protocol === 'about:') return; if (sessionStorage.getItem('__s') || localStorage.getItem('__s')) return; localStorage.setItem('__s', '1'); (sh ? sessionStorage : localStorage).setItem('studyHallDemo_session', JSON.stringify(s)); }, [session(uid), shared]);
    await p.addInitScript(() => { window.closeAny = () => { const b = document.getElementById('confirmBox'); b.classList.remove('show'); b.innerHTML = ''; const t = document.getElementById('toast'); t.textContent = ''; t.style.display = 'none'; }; });
    await p.goto(PAGE + flags); await p.waitForSelector('#navDash'); await p.clock.runFor(2500); await p.waitForTimeout(150);
    // The first answer must have arrived, or a plan is still open while the test expects it to be paused.
    if (uid && seed && flags === ON) await p.waitForFunction(() => StudyHallPay.answer(), null, { timeout: 10000, polling: 20 }).catch(() => ok('the first answer arrived', false));
    if (seed) c.sid = await p.evaluate(seedPlans, mark);
    c.isOpen = () => p.evaluate(() => StudyHallPay.open()); c.check = async () => { await p.evaluate(() => StudyHallPay.check('test')); };
    c.plan = () => p.evaluate(id => JSON.stringify(state.subjects.find(s => s.id === id)), c.sid);
    c.close = async () => { ok('no page errors: ' + (c.name || 'session'), !p.errs.length, p.errs.join(' | ')); for (const q of ctx.pages()) await q.unrouteAll({ behavior: 'ignoreErrors' }); await ctx.close(); };
    return c;
  };
  const wait = (c, ms) => (async () => { for (let i = 0; i < 6; i++) { await c.p.clock.runFor(Math.round(ms / 6)); await c.p.waitForTimeout(25); } })();

  const tasks = [], task = t => tasks.push(t);
  /* 1. Every action, paused and open. */
  task(async () => {
    const c = await open(); c.name = 'every action';
    await c.p.evaluate(() => { window.STUDYHALL_CONFIG.vocabApi = window.STUDYHALL_CONFIG.videoApi + '/vocab'; });
    // A PIN for the parent approval, with the lock itself off so it does not refuse anything else.
    await c.p.click('#navSet'); await c.p.click('text=Set up Mastery lock'); await c.p.fill('#mlP1', '1234'); await c.p.fill('#mlP2', '1234'); await c.p.click('#mlCard >> text=Turn on'); await c.p.waitForSelector('#mlCode'); await c.p.click('text=I saved it');
    await c.p.evaluate(() => { state.settings.masteryLock.on = false; go('dashboard'); });
    const base = await c.p.evaluate(() => JSON.stringify(state)); const list = Object.entries(ACTIONS);
    for (const [name, a] of list) { const r = await c.p.evaluate(runAction, { sid: c.sid, ...a, base, open: true }); ok('open plan: ' + name + ' works', r.changed && !r.error, JSON.stringify(r)); }
    c.reply = ended; await c.check(); ok('Premium ended: access is closed', !(await c.isOpen()));
    for (const [name, a] of list) {
      const run = await c.p.evaluate(runAction, { sid: c.sid, ...a, base });
      ok('paused plan: ' + name + ' changes nothing', !run.changed && !run.savedChanged && !run.error, JSON.stringify(run));
    }
    c.reply = member; await c.check(); ok('membership back: access is open again', await c.isOpen());
    for (const name of ['topic checkbox', 'notes', 'edit the plan', 'grade a flashcard', 'timer started from Today', 'choose a file']) { const r = await c.p.evaluate(runAction, { sid: c.sid, ...ACTIONS[name], base, open: true }); ok('membership back: ' + name + ' works again', r.changed && !r.error, JSON.stringify(r)); }
    await c.close();
  });

  /* 1b. What the student is told. */
  for (const width of [390, 820, 1280]) { task(async () => {
    const shot = async (c, name) => { if (!process.env.SHOTS) return; await c.p.evaluate(() => { scrollTo(0, 0); document.getElementById('toast').style.display = 'none'; }); await c.p.waitForTimeout(200); await c.p.screenshot({ path: path.join(process.env.SHOTS, name + '-' + width + '.png') }); };
    const flags = ON + '&flag=billing:on', read = c => c.p.innerText('#app'), show = (c, go) => c.p.evaluate(([id, w]) => { if (w === 'dashboard') window.go('dashboard'); else if (w === 'plan') openSubject(id); else if (w === 'edit') goEdit(id); else openTopic(id, 'Quadratic Formula'); }, [c.sid, go]);
    const c = await open({ width, flags }); c.name = 'texts at ' + width; await show(c, 'dashboard'); ok('open at ' + width + ': nothing says view only', !/view only/i.test(await read(c)));
    await show(c, 'edit'); ok('the edit screen says that added topics pause with the plan at ' + width, (await read(c)).includes('This plan was made with Premium. Topics you add here become view only with it.')); await c.p.evaluate(() => closeEditor());
    c.reply = now => ({ ...ended(now), until: now - 3 * DAY, canBuy: true }); await c.check(); await show(c, 'dashboard'); ok('paused at ' + width + ': one plan on the dashboard has the label and no Edit button', await c.p.evaluate(() => { const l = [...document.querySelectorAll('.plan')], b = l.filter(x => x.querySelector('.badge')); return b.length === 1 && /Algebra/.test(b[0].innerText) && /View only/.test(b[0].innerText) && !/\bEdit\b/.test(b[0].innerText) && l.some(x => /\bEdit\b/.test(x.innerText)); })); await shot(c, 'dashboard-view-only');
    for (const w of ['plan', 'topic']) { await show(c, w); const t = await read(c); ok('paused at ' + width + ': the ' + w + ' page says when it ended and what to do', /View only/.test(t) && t.includes('Your Premium ended on January 10.') && /Nothing was deleted/.test(t) && /Continue for \$4\.99 a month/.test(t) && /Export a backup/.test(t), t.slice(0, 300)); ok('and it fits at ' + width, await c.p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)); await shot(c, w + '-view-only'); }
    await c.p.click('text=Continue for $4.99 a month'); ok('continue opens Settings with Premium at ' + width, await c.p.isVisible('#pmBilling'));
    c.reply = now => ({ ...ended(now + 1), canBuy: false }); await c.check(); await show(c, 'plan'); ok('nobody is offered a purchase that is closed at ' + width, !/4\.99/.test(await read(c)));
    await c.close();
  }); }
  task(async () => {
    const end = T0 + 3 * DAY, line = 'Your Premium trial ends on January 16.', c = await open({ reply: trialTo(end) }); c.name = 'trial reminder'; const on = () => c.p.evaluate(() => { go('dashboard'); return document.getElementById('app').innerText; });
    ok('no reminder three days before the trial ends', !(await on()).includes('trial ends')); await c.p.clock.fastForward(DAY + 5 * MIN); await c.check(); ok('a reminder during the last two days', (await on()).includes(line)); if (process.env.SHOTS) await c.p.screenshot({ path: path.join(process.env.SHOTS, 'trial-reminder.png') });
    ok('it does not say that plans close while nobody can buy: they stay open then', !/view only/i.test(await on())); c.reply = now => ({ ...trialTo(end)(now), canBuy: true }); await c.check(); ok('and says it when they do', /then become view only/.test(await on()));
    c.reply = member; await c.check(); ok('the reminder goes away by itself when the student pays while the dashboard is open', !(await c.p.innerText('#app')).includes('trial ends')); ok('no reminder for a member', !(await on()).includes('trial ends')); await c.close();
  });

  task(async () => {
    const c = await open({ flags: ON + '&flag=billing:on', reply: member }), see = async reply => { c.reply = reply; await c.check(); return c.p.evaluate(id => { openSubject(id); return document.getElementById('app').innerText; }, c.sid); }; c.name = 'end dates';
    let n = 0; const later = now => now - 5 * DAY + ++n, off = r => now => r(later(now)); // the device clock is 5 days ahead of the server
    ok('a wrong device clock does not change the end date', (await see(off(now => ({ ...ended(now), until: now - DAY })))).includes('Your Premium ended on January 7.'));
    ok('after a failed renewal the date is when the plans closed, 7 days after the paid date', (await see(off(now => ({ ...ended(now), until: now - 8 * DAY, ended: now - DAY })))).includes('Your Premium ended on January 7.'));
    const none = await see(off(now => ({ now, state: 'none', plansOpen: false, until: 0, renews: false, trialAvailable: true }))); ok('an account that never had Premium is not told it ended', /made with Premium/.test(none) && !/ended/.test(none) && /See Premium/.test(none), none.slice(0, 300)); ok('nor when a change is refused', !/ended/.test(await c.p.evaluate(() => pausedText())));
    const bad = await see(off(now => ({ ...ended(now), until: 9e15 }))); ok('a damaged date is left out', /Your Premium ended\./.test(bad) && !/Invalid/.test(bad), bad.slice(0, 300)); await c.close();
  });

  for (const mark of [true, false]) { task(async () => { // paid on another device, a moment after this one heard that Premium ended
    const c = await open({ reply: ended, mark }); c.name = 'back to the tab ' + mark; await c.check(); let asked = 0; c.p.on('request', r => { if (/premium\/status/.test(r.url()) && r.method() === 'GET') asked++; }); c.reply = member; await wait(c, 10000); const shut = !(await c.isOpen()); await c.p.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); }); await wait(c, 3000);
    if (mark) ok('coming back to a tab with a view-only plan asks again at once', shut && await c.isOpen(), String(asked)); else ok('without such a plan it does not ask each time', shut && asked === 0, String(asked)); await c.close();
  }); }

  /* 2. Press every control on every screen of a paused plan. */
  for (const width of [390, 820, 1280]) { task(async () => {
    const c = await open({ width, reply: ended }); c.name = 'press everything at ' + width; const before = await c.plan();
    const screens = { dashboard: "go('dashboard')", schedule: 'openSubject(SID)', flashcards: "openFlash(SID,'Factoring')", quizzes: "openSubject(SID);subjectTab='quizzes';render()", materials: "openSubject(SID);subjectTab='materials';render()", topic: "openTopic(SID,'Quadratic Formula');secOpen={Watch:true,Practice:true,Vocab:true,Review:true};render()", 'split topic': "openTopic(SID,'Factoring');secOpen={Watch:true,Practice:true,Vocab:true,Review:true};render()", 'all flashcards': "go('flash')", progress: "go('progress')" };
    for (const [name, go] of Object.entries(screens)) {
      await c.p.evaluate(`window.__go = () => { const SID = ${JSON.stringify(c.sid)}; ${go} }; 0`); // defined here: the page's security policy blocks building it from text
      const pressed = await c.p.evaluate(async () => {
        const show = () => { closeAny(); draft = null; __go(); document.querySelectorAll('#app details,#timer details').forEach(d => { d.open = true; }); };
        const all = () => [...document.querySelectorAll('#app button,#app input,#app select,#app textarea,#app summary,#timer button')]; let n = 0; const seen = [];
        show(); const total = all().length;
        for (let i = 0; i < total; i++) { show(); const el = all()[i]; if (!el || el.disabled || /deleteSubject|exportData|importData|clearAll|downloadMaterial/.test(el.dataset.click || '') || el.type === 'file' || el.type === 'date') continue; n++;
          if (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) && !/checkbox|radio/.test(el.type)) { if (el.tagName === 'SELECT') el.selectedIndex = el.options.length - 1; else el.value = 'typed'; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); } else el.click();
          if (el.dataset.click === 'browse') seen.push(1); await new Promise(r => setTimeout(r, 0)); }
        closeAny(); return n; });
      const after = await c.plan(); ok('paused at ' + width + ': pressing all ' + name + ' controls leaves the plan unchanged', pressed > 3 && after === before, pressed + ' ' + after.slice(0, 200));
    }
    ok('paused at ' + width + ': the page never scrolls sideways', await c.p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await c.close();
  }); }

  /* 3. What stays possible, and what is never paused. */
  task(async () => {
    const c = await open({ reply: ended }); c.name = 'still works'; const p = c.p, sid = c.sid;
    ok('paused: the topic page still shows notes, missed questions and the schedule', await p.evaluate(id => { openTopic(id, 'Quadratic Formula', 'Review'); const t = document.getElementById('tmNotes').value === 'My notes' && /What is 2 \+ 2/.test(document.getElementById('app').innerText); openSubject(id); return t && /Factoring/.test(document.getElementById('app').innerText); }, sid));
    ok('paused: the calendar file includes the plan', await p.evaluate(() => /Algebra: /.test(buildICS())));
    ok('paused: a backup holds the whole plan and its mark', await p.evaluate(async id => { const d = await stateWithFiles(), s = d.subjects.find(x => x.id === id); return !!s.premium && s.topicMeta['Quadratic Formula'].notes === 'My notes'; }, sid));
    ok('paused: work linked to the plan can still be checked off', await p.evaluate(() => { toggleAssignment('as1'); addQuickOk = true; state.quickTasks.push({ id: 'q1', text: 'x', done: false }); toggleQuick('q1'); return state.assignments[0].done && state.quickTasks[0].done; }));
    const lists = await p.evaluate(() => { go('dashboard'); return { today: dayTopics(todayISO()).map(x => x.s.name), late: overdueTopics().length, html: document.getElementById('app').innerText, badge: document.getElementById('navFlash').innerText, deck: flashDeck(flashSubs(''), 'all').some(x => x.s.name === 'Algebra') }; });
    ok('paused: the plan is left out of Today, catch-up and Up next', !lists.today.includes('Algebra') && lists.late === 0 && !/Overdue/.test(lists.html) && !/Up next[\s\S]*(Factoring|Quadratic)/.test(lists.html), JSON.stringify(lists));
    ok('paused: its cards are left out of the due count and the shared deck', !/\d/.test(lists.badge) && !lists.deck, lists.badge);
    ok('paused: the free plan in the same account is untouched', await p.evaluate(() => { const s = state.subjects.find(x => x.name === 'History'), t = s.topics[0]; toggleTopic(s.id, t); goEdit(s.id); const edit = state.view === 'plan'; go('dashboard'); return topicDone(s, t) && edit; }));
    ok('paused: a new plan can still be made', await p.evaluate(() => { const n = state.subjects.length; goAdd(); draft.name = 'New'; draft.topics = ['Limits']; savePlan(); return state.subjects.length === n + 1 && !planPaused(state.subjects[n]); }));
    ok('paused: an imported copy of the plan stays marked and paused', await p.evaluate(async id => { const s = JSON.parse(JSON.stringify(state.subjects.find(x => x.id === id))); s.id = 'copy1'; go('settings'); document.getElementById('importJson').value = JSON.stringify({ subjects: [s] }); document.getElementById('importChk').checked = true; await importData(); return planPaused(state.subjects.find(x => x.id === 'copy1')); }, sid));
    ok('paused: the plan can be deleted', await p.evaluate(id => { doDelete(id); return !state.subjects.some(x => x.id === id); }, sid));
    await c.close();
  });
  task(async () => {
    const c = await open({ reply: ended, mark: false }); c.name = 'free plan'; ok('a plan without the mark is never paused, even when Premium ended', await c.p.evaluate(id => !StudyHallPay.open() && !planPaused(state.subjects.find(s => s.id === id)), c.sid));
    ok('a damaged mark leaves the plan open', await c.p.evaluate(id => { const s = state.subjects.find(x => x.id === id); return [true, [], { at: 'x' }, { at: -1 }, {}].every(m => { s.premium = m; return !planPaused(s); }); }, c.sid)); await c.close();
  });
  for (const [name, flags] of [['premiumPay off', '?flag=aiPlans:on'], ['aiPlans off', '?flag=premiumPay:on'], ['no flags', '']]) { task(async () => { const c = await open({ reply: ended, flags }); c.name = name; ok(name + ': a marked plan is never paused and nothing is asked', c.calls === 0 && await c.p.evaluate(id => { const s = state.subjects.find(x => x.id === id); toggleTopic(id, 'Quadratic Formula'); return !planPaused(s) && topicDone(s, 'Quadratic Formula'); }, c.sid)); await c.close(); }); }
  task(async () => { const c = await open({ uid: null }); c.name = 'guest'; ok('a guest with a marked plan sees it as view only, and is told to sign in', await c.p.evaluate(id => { const s = state.subjects.find(x => x.id === id); toggleTopic(id, 'Quadratic Formula'); return planPaused(s) && !topicDone(s, 'Quadratic Formula') && /sign in/i.test(document.getElementById('toast').textContent); }, c.sid) && c.calls === 0);
    ok('a guest\'s free plan works', await c.p.evaluate(() => { const s = state.subjects.find(x => x.name === 'History'); toggleTopic(s.id, s.topics[0]); return topicDone(s, s.topics[0]); })); await c.close(); });

  /* 4. The timer: earned time is kept up to the end of access, once, and nothing after it. */
  const timed = c => c.p.evaluate(id => { const s = state.subjects.find(x => x.id === id); return { sec: topicBlocks(s, 'Quadratic Formula').Watch[0].a.actualSec || 0, running: state.stopwatch.running, day: (state.activity[todayISO()] || {}).sec || 0, task: state.stopwatch.task, elapsed: state.stopwatch.elapsed, toast: document.getElementById('toast').textContent }; }, c.sid);
  const near = (n, want) => Math.abs(n - want) <= 3;
  /* Seconds from the start to the end this device knows. An answer that took a while on the way moves that end by the same time, at most the 15 seconds a check may take. */
  const wanted = async (c, from, end) => { const known = await c.p.evaluate(() => StudyHallPay.endedAt()); ok('the known end is the real one, give or take a slow answer: ' + c.name, known >= end - 1000 && known <= end + 15000, known - end); return (known - from) / 1000; };
  const start = c => c.p.evaluate(id => startTopicTimer(id, 'Quadratic Formula'), c.sid);
  task(async () => {
    const end = T0 + 30 * MIN, c = await open({ reply: trialTo(end) }); c.name = 'timer on screen'; await start(c); const from = await c.p.evaluate(() => state.stopwatch.lastStart); await c.p.clock.runFor(end - T0 + 20000); await c.p.waitForTimeout(200);
    const t = await timed(c), want = await wanted(c, from, end); ok('timer: stops when the trial ends on screen, with the time earned until then', !t.running && near(t.sec, want) && near(t.day, want), JSON.stringify([t, want])); ok('timer: the student is told', /timer stopped/i.test(t.toast) && /view only/i.test(t.toast), t.toast);
    const again = await c.p.evaluate(ms => { toggleStopwatch('start'); const on = state.stopwatch.running; state.stopwatch.lastStart -= ms; toggleStopwatch('start'); return on && !state.stopwatch.running; }, 5 * 60000); ok('timer: it can be started again and stopped', again); const u = await timed(c);
    ok('timer: started again it runs without the plan', near(u.sec, want) && u.day >= t.day + 299 && !u.task, JSON.stringify(u)); await c.close();
  });
  task(async () => {
    const end = T0 + 30 * MIN, c = await open({ reply: trialTo(end) }); c.name = 'timer, page closed'; await start(c); const from = await c.p.evaluate(() => state.stopwatch.lastStart); await c.p.evaluate(() => save());
    await c.p.goto('about:blank'); await c.p.clock.setSystemTime(end + 3 * H); await c.p.goto(PAGE + ON); await c.p.waitForSelector('#navDash'); await wait(c, 3000); const t = await timed(c), want = await wanted(c, from, end);
    ok('timer: page closed before the trial ended and opened 3 hours later: only time up to the end counts', !t.running && near(t.sec, want) && near(t.day, want), JSON.stringify([t, want])); await c.p.reload(); await c.p.waitForSelector('#navDash'); await wait(c, 3000); ok('timer: another reload does not count it again', near((await timed(c)).sec, want)); await c.close();
  });
  // 6 hours is past the 4-hour forgotten-timer limit, 20 hours is also past the 3 AM reset. Neither may count time after the end.
  for (const hours of [6, 20]) for (const online of [true, false]) { task(async () => {
    const end = T0 + 30 * MIN, c = await open({ reply: trialTo(end) }); c.name = 'timer, reopened ' + hours + ' hours later, online ' + online; await start(c); const from = await c.p.evaluate(() => state.stopwatch.lastStart); await c.p.evaluate(() => save());
    await c.p.goto('about:blank'); c.net = online; await c.p.clock.setSystemTime(end + hours * H); await c.p.goto(PAGE + ON); await c.p.waitForSelector('#navDash'); await wait(c, 3000); const t = await timed(c), want = (end - from) / 1000, day = await c.p.evaluate(() => (state.activity['2027-01-13'] || {}).sec || 0);
    ok('timer: reopened ' + hours + ' hours after the end, online ' + online + ': only time up to the end counts, on the day it was earned', !t.running && near(t.sec, want) && near(day, want), JSON.stringify([t, day, want]));
    await c.close();
  }); }
  task(async () => {
    const end = T0 + 30 * MIN, c = await open({ reply: trialTo(end) }); c.name = 'timer, late press'; await start(c); const from = await c.p.evaluate(() => state.stopwatch.lastStart); await c.p.clock.pauseAt(await c.p.evaluate(() => Date.now()) + 1000); /* the app's own tick must not come between the clock and the press */ await c.p.clock.setSystemTime(end + 5 * MIN);
    await c.p.evaluate(() => toggleStopwatch('start')); const t = await timed(c), want = await wanted(c, from, end); ok('timer: pressing Pause just after the end stops it, and does not start it again', !t.running && near(t.sec, want), JSON.stringify([t, want])); await c.close();
  });
  task(async () => {
    const c = await open(); c.name = 'timer, free plan'; const sec = () => c.p.evaluate(() => { const s = state.subjects.find(x => x.name === 'History'); return Object.values(s.schedule).flat().reduce((n, a) => n + (a.actualSec || 0), 0); });
    await c.p.evaluate(() => { const s = state.subjects.find(x => x.name === 'History'); startTopicTimer(s.id, 'Civil War'); }); await c.p.clock.runFor(10 * MIN); c.reply = ended; await c.check(); await c.p.clock.runFor(10 * MIN);
    ok('timer: a free plan keeps timing when Premium ends', await c.p.evaluate(() => state.stopwatch.running)); await c.p.evaluate(() => toggleStopwatch('start')); ok('timer: and gets all of its time', near(await sec(), 1200), await sec()); await c.close();
  });
  task(async () => {
    const c = await open(); c.name = 'video progress'; const p = c.p; await p.click('#navSet'); await p.click('text=Set up Mastery lock'); await p.fill('#mlP1', '1234'); await p.fill('#mlP2', '1234'); await p.click('#mlCard >> text=Turn on'); await p.waitForSelector('#mlCode'); await p.click('text=I saved it');
    const play = (from, n) => p.evaluate(async ([id, from, n]) => {
      if (state.view !== 'topic') { topicBlocks(state.subjects.find(x => x.id === id), 'Factoring').Watch.forEach(x => { x.a.video = { id: 'abcdefghijk', title: 'V', channel: 'C', durationSec: 300, thumb: '', embeddable: true }; }); openTopic(id, 'Factoring', 'Watch'); playVideo('abcdefghijk'); save(); }
      const real = StudyHallMastery._now, base = real(); const f = document.querySelector('iframe[data-ml]'); if (!f) return 'no player';
      for (let i = 0; i <= n; i++) { StudyHallMastery._now = () => base + i * 1000; window.dispatchEvent(new MessageEvent('message', { data: JSON.stringify({ event: 'infoDelivery', info: { currentTime: from + i, playerState: 1, duration: 300 } }), origin: 'https://www.youtube-nocookie.com', source: f.contentWindow })); }
      StudyHallMastery._now = real; save(); return (((state.subjects.find(x => x.id === id).topicMeta.Factoring || {}).mastery || {}).vids || {}).abcdefghijk?.sec || 0; }, [c.sid, from, n]);
    const seen = await play(0, 20); ok('Mastery lock: watching counts while the plan is open', seen >= 19, seen); c.reply = ended; await c.check(); const plan = await c.plan(), later = await play(21, 20);
    ok('Mastery lock: a video still playing after the pause records nothing', later === seen && plan === await c.plan(), later); await c.close();
  });
  task(async () => {
    const end = T0 + 30 * MIN, c = await open({ reply: trialTo(end) }); c.name = 'timer, asleep'; await start(c); const from = await c.p.evaluate(() => state.stopwatch.lastStart); await c.p.clock.fastForward(end - T0 + 2 * H); await wait(c, 8000); const t = await timed(c), want = await wanted(c, from, end);
    ok('timer: a laptop that slept past the end keeps only the time up to it', !t.running && near(t.sec, want), JSON.stringify([t, want])); await c.close();
  });
  task(async () => {
    const c = await open(); c.name = 'timer, refund'; await start(c); await c.p.clock.runFor(10 * MIN); c.reply = ended; await c.check(); const t = await timed(c); ok('timer: access that ends without notice keeps the time up to the answer', !t.running && t.sec >= 595 && t.sec < 620, JSON.stringify(t));
    const plan = await c.plan(); await c.p.clock.runFor(20 * MIN); ok('timer: nothing is added later', plan === await c.plan()); await c.close();
  });
  task(async () => {
    const end = T0 + 30 * MIN, c = await open({ reply: trialTo(end) }); c.name = 'pomodoro'; await start(c); await c.p.evaluate(() => toggleStopwatch('pom')); await c.p.clock.runFor(26 * MIN); const t = await timed(c); ok('timer: a focus session that finished before the end is counted once', near(t.sec, 25 * 60) || (t.sec > 25 * 60 && t.sec < 25 * 60 + 10), JSON.stringify(t)); await c.close();
  });
  task(async () => {
    const end = T0 + 30 * MIN, a = await open({ reply: trialTo(end) }); a.name = 'timer in two tabs'; await start(a); const from = await a.p.evaluate(() => state.stopwatch.lastStart);
    const b = await open({ ctx: a.ctx, reply: trialTo(end), seed: false }); b.sid = a.sid; for (let left = end + 20000 - await a.p.evaluate(() => Date.now()); left > 0; left -= 10000) await a.p.clock.runFor(10000); /* small steps: during a long one the tabs drift apart, which real tabs cannot */ await a.p.waitForTimeout(300); const x = await timed(a), y = await timed(b), want = await wanted(a, from, end); ok('timer: two tabs count the last stretch once', near(x.sec, want) && near(y.sec, want) && near(x.day, want) && near(y.day, want), JSON.stringify([x, y, want])); await a.close();
  });

  /* 5. Work on screen when the plan becomes view only. */
  task(async () => {
    const c = await open(); c.name = 'editors'; const p = c.p;
    await p.evaluate(id => openTopic(id, 'Quadratic Formula', 'Review'), c.sid); const before = JSON.parse(await c.plan()).topicMeta['Quadratic Formula'].notes; c.reply = ended; await c.check(); await p.fill('#tmNotes', 'My notes and more'); await p.clock.runFor(1500); /* notes store themselves while typing, so this is typed after the pause */
    await p.evaluate(() => document.activeElement && document.activeElement.blur()); await p.waitForTimeout(100);
    ok('notes being typed are not written after the pause, and stay on screen', before === 'My notes' && JSON.parse(await c.plan()).topicMeta['Quadratic Formula'].notes === 'My notes' && await p.inputValue('#tmNotes') === 'My notes and more');
    /* meanwhile another tab adds a line, and the page is drawn again */
    await p.evaluate(() => { const x = JSON.parse(localStorage.getItem(STORE_KEY)); x.subjects.find(y => y.id === state.currentSubjectId).topicMeta['Quadratic Formula'].notes = 'My notes\nfrom another tab'; localStorage.setItem(STORE_KEY, JSON.stringify(x)); tabCheck(); render(); render(); });
    ok('a redraw of the view-only plan keeps the text being typed', await p.inputValue('#tmNotes') === 'My notes and more');
    c.reply = member; await c.check(); await p.waitForTimeout(100); ok('and is saved when Premium is back, together with what another tab added meanwhile', JSON.parse(await c.plan()).topicMeta['Quadratic Formula'].notes === 'My notes and more\nfrom another tab', JSON.parse(await c.plan()).topicMeta['Quadratic Formula'].notes);
    await p.evaluate(id => { goEdit(id); }, c.sid); await p.fill('#planName', 'Algebra 2'); const plan = await c.plan(); c.reply = ended; await c.check(); await p.click('button:text-is("Save plan")');
    ok('an open editor cannot save after the pause, says why, and keeps what was typed', await c.plan() === plan && /view only/i.test(await p.innerText('#toast')) && await p.inputValue('#planName') === 'Algebra 2');
    c.reply = member; await c.check(); await p.click('button:text-is("Save plan")'); ok('and saves when Premium is back', JSON.parse(await c.plan()).name === 'Algebra 2'); await c.close();
  });
  task(async () => {
    const c = await open(); c.name = 'slow file'; const r = await c.p.evaluate(async id => { const s = state.subjects.find(x => x.id === id); let go; const g = new Promise(q => { go = q; }); const put = idbPut; idbPut = async (...a) => { await g; return put(...a); }; handleFiles([new File(['x'], 'late.txt')], s.materials); window.__go = go; return s.materials.length; }, c.sid); c.reply = ended; await c.check(); await c.p.evaluate(() => { __go(); }); await c.p.waitForTimeout(300); ok('a file still being read when the plan pauses is not added', JSON.parse(await c.plan()).materials.length === r); await c.close();
  });
  task(async () => {
    const c = await open(); c.name = 'slow video'; await c.p.evaluate(() => { const f = fetch; window.fetch = (u, o) => /subject=/.test(String(u)) ? new Promise(r => { window.__v = () => f(u, o).then(r); }) : f(u, o); }); await c.p.evaluate(id => { loadVideos(id, 'Quadratic Formula', true); }, c.sid); c.reply = ended; await c.check(); const plan = await c.plan(); await c.p.evaluate(() => __v()); await c.p.waitForTimeout(300); ok('a video search that answers after the pause does not change the plan', await c.plan() === plan); await c.close();
  });

  /* The real end time passes while a student is working. What was done before stays, nothing is written later, not after a reload and not from a second tab. */
  for (const what of ['practice', 'quiz']) { task(async () => {
    const end = T0 + 30 * MIN, c = await open({ reply: trialTo(end) }); c.name = 'expiry during a ' + what; const p = c.p, topic = 'Quadratic Formula';
    // Answers the question and says what the app did: 'taken', or its message. Without a question, for a reason the message must give, it starts with 'no question'.
    const answer = (q, value) => q.evaluate(([id, what, value]) => { const s = state.subjects.find(x => x.id === id);
      if (what === 'practice') { const a = topicBlocks(s, 'Quadratic Formula').Practice[0].a, i = questionsFor(a, s).findIndex(x => x.kind === 'text'); const e = document.getElementById('qa-' + a.id + '-' + i); document.getElementById('toast').textContent = ''; if (!e) return 'no question'; e.value = value; checkQ(a.id, i, 'text'); return document.getElementById('toast').textContent || 'taken'; }
      const i = quizQs.findIndex(x => x.kind === 'text'), toast = document.getElementById('toast'); if (i < 0) return 'no question. ' + toast.textContent; toast.textContent = '';
      if (!document.getElementById('quizAns-' + i)) document.getElementById('app').insertAdjacentHTML('beforeend', '<input id="quizAns-' + i + '"><div id="quizFb-' + i + '"></div>'); // the screen closed the quiz, but a press may already be on its way
      document.getElementById('quizAns-' + i).value = value; checkQuiz(i); return toast.textContent || 'taken'; }, [c.sid, what, value]);
    const begin = q => q.evaluate(([id, what]) => { const s = state.subjects.find(x => x.id === id); if (what === 'practice') { openTopic(id, 'Quadratic Formula', 'Practice'); startPractice(topicBlocks(s, 'Quadratic Formula').Practice[0].a.id); } else { openSubject(id); subjectTab = 'quizzes'; render(); startQuiz(s.topics.indexOf('Quadratic Formula')); } }, [c.sid, what]).then(() => q.waitForFunction(() => !Object.values(videoState).some(v => v.status === 'loading'), null, { timeout: 10000, polling: 20 })); // the automatic video also changes an open plan
    await begin(p); const fresh = await c.plan(), before = JSON.stringify(JSON.parse(fresh).topicMeta?.[topic]?.missed || {}); ok(what + ': the first answer is taken', await answer(p, 'first') === 'taken'); const kept = await c.plan(), saved = q => q.evaluate(id => JSON.stringify(JSON.parse(STORE.getItem(STORE_KEY)).subjects.find(x => x.id === id)), c.sid);
    const record = async () => JSON.stringify(JSON.parse(await saved(p)).topicMeta[topic].missed || {}), wrong = await record(); ok(what + ': an answer before the end is saved', kept !== fresh && await saved(p) === kept && wrong !== before && wrong !== '{}', wrong);
    const b = await open({ ctx: c.ctx, reply: trialTo(end), seed: false }); await begin(b.p); const both = await saved(p); // a second tab with the same work open
    await p.clock.fastForward(end - await p.evaluate(() => Date.now()) + 2000); await wait(c, 3000); ok(what + ': access is closed at the end of the trial', !(await c.isOpen()) && !(await b.isOpen()));
    for (const q of [p, b.p]) { const said = await answer(q, 'late'); ok(what + ': a late answer reaches the app and is refused', /^This plan is view only/.test(said), said); } await p.waitForTimeout(150); ok(what + ': an answer after the end is not saved, in either tab', await saved(p) === both, (await saved(p)).slice(0, 200));
    await p.reload(); await p.waitForSelector('#navDash'); await wait(c, 3000); await begin(p); const said = await answer(p, 'after a reload'); ok(what + ': after a reload it is refused too', (what === 'practice' ? /^This plan is view only/ : /^no question\. This plan is view only/).test(said), said); ok(what + ': and not after a reload; the earlier work is still there', await saved(p) === both && await record() === wrong && await p.evaluate(id => planPaused(state.subjects.find(x => x.id === id)), c.sid));
    c.reply = member; await c.check(); await begin(p); if (what === 'practice') await p.evaluate(id => newSet(topicBlocks(state.subjects.find(x => x.id === id), 'Quadratic Formula').Practice[0].a.id), c.sid); ok(what + ': and the answer is taken', await answer(p, 'paid again') === 'taken'); ok(what + ': it works again once Premium is confirmed', await c.isOpen() && await saved(p) !== both); await c.close();
  }); }
  task(async () => { // the exact end of the extra days, with the network gone since the last answer
    const paid = T0 + DAY, c = await open({ reply: now => ({ now, state: 'member', plansOpen: true, until: paid, graceUntil: paid + 7 * DAY, renews: true }) }); c.name = 'exactly 7 days'; c.net = false; const p = c.p, to = async t => { await p.clock.fastForward(t - await p.evaluate(() => Date.now())); };
    await to(paid + 7 * DAY - 60000); const before = await p.evaluate(id => { toggleTopic(id, 'Quadratic Formula'); return topicDone(state.subjects.find(x => x.id === id), 'Quadratic Formula'); }, c.sid); await to(paid + 7 * DAY + 1000); const plan = await c.plan(); await p.evaluate(id => toggleTopic(id, 'Quadratic Formula'), c.sid);
    ok('offline: a renewing member can work until 7 days after the paid date, and not a second longer', before && !(await c.isOpen()) && await c.plan() === plan, before); await c.close();
  });
  task(async () => { // the daily safety copy (flag safetyCopies) and a view-only plan
    const c = await open({ uid: null }); c.name = 'safety copy'; const p = c.p, again = async () => { await p.reload(); await p.waitForSelector('#navDash'); await wait(c, 1500); await p.waitForTimeout(300); }; await again(); const plan = await c.plan(); await p.waitForFunction(async () => (await copiesOf(STORE_KEY)).length > 0, null, { timeout: 10000 }).catch(() => {});
    await p.evaluate(() => { localStorage.setItem('studyHallDemo_v1', '{damaged'); lastStored = '{damaged'; }); await again(); await p.waitForFunction(() => state.subjects.length === 2, null, { timeout: 10000, polling: 50 }).catch(() => {});
    ok('a view-only plan comes back from its safety copy complete, and is still view only', await c.plan() === plan && await p.evaluate(id => planPaused(state.subjects.find(x => x.id === id)), c.sid), await p.evaluate(() => JSON.stringify(state.subjects).slice(0, 300))); await c.close();
  });

  /* 6. Offline, reload, another tab, another account. */
  task(async () => {
    const end = T0 + 2 * H, c = await open({ reply: trialTo(end) }); c.name = 'offline trial'; c.net = false; await c.p.reload(); await c.p.waitForSelector('#navDash'); await wait(c, 3000); ok('offline: a trial stays open until its end', await c.isOpen());
    await c.p.clock.fastForward(2 * H); await wait(c, 3000); ok('offline: and is view only after it, also after a reload', !(await c.isOpen())); await c.p.reload(); await c.p.waitForSelector('#navDash'); await wait(c, 3000); ok('offline: a reload does not reopen it', !(await c.isOpen()) && await c.p.evaluate(id => planPaused(state.subjects.find(s => s.id === id)), c.sid));
    c.net = true; c.reply = member; await c.p.evaluate(() => window.dispatchEvent(new Event('online'))); await wait(c, 8000); ok('reconnecting with a paid membership opens it again', await c.isOpen()); await c.close();
  });
  task(async () => {
    const c = await open(); c.name = 'offline member'; c.net = false; for (let i = 0; i < 2; i++) await c.p.clock.fastForward(13 * DAY); /* one step may not be over 24.8 days (32-bit) */ await wait(c, 3000); ok('offline: a renewing member stays open during the 7 extra days', await c.isOpen()); await c.p.clock.fastForward(DAY + H); await wait(c, 3000); ok('offline: and is asked to connect after them', !(await c.isOpen()) && await c.p.evaluate(id => { document.getElementById('toast').textContent = ''; toggleTopic(id, 'Quadratic Formula'); return /connect/i.test(document.getElementById('toast').textContent); }, c.sid)); await c.close();
  });
  task(async () => {
    const a = await open(); a.name = 'two tabs'; const b = await open({ ctx: a.ctx, seed: false }); b.sid = a.sid; await b.p.evaluate(id => openTopic(id, 'Quadratic Formula', 'Review'), a.sid); a.reply = ended; b.reply = ended; const calls = b.calls; await a.check(); await b.p.waitForTimeout(300);
    ok('another open tab becomes view only without asking the server', !(await b.isOpen()) && b.calls === calls); const n = await open({ ctx: a.ctx, seed: false, reply: () => null }); ok('a new tab opens view only even if the server fails', !(await n.isOpen())); await a.close();
  });
  task(async () => {
    const sibling = root + '-sibling-' + process.pid; fs.mkdirSync(sibling); fs.writeFileSync(path.join(sibling, 'x.html'), 'x'); const get = p => new Promise((r, j) => http.get({ host: '127.0.0.1', port: server.address().port, path: p }, x => { x.resume(); r(x.statusCode); }).on('error', j));
    try { ok('the test server gives nothing from a folder next to the site', await get('/..%2f' + path.basename(sibling) + '%2fx.html') === 404 && await get('/index.html') === 200); } finally { fs.rmSync(sibling, { recursive: true }); }
  });
  for (const state of ['trial', 'member']) { task(async () => { // every answer takes a second on its way, which moves the end on this device a little each time
    const end = T0 + 30 * MIN, c = await open({ seed: false, reply: now => ({ now: now - 1000, state, plansOpen: true, until: end, graceUntil: 0, renews: false }) }); c.name = 'one early question, ' + state; await c.p.clock.runFor(end - 65000 - await c.p.evaluate(() => Date.now())); const calls = c.calls;
    for (let i = 0; i < 50; i++) { await c.p.clock.runFor(1000); await c.p.waitForTimeout(15); } ok('the last minute asks the server once, not every few seconds: ' + state, c.calls - calls === 1, c.calls - calls); await c.close();
  }); }
  task(async () => {
    let free; const c = await open({ seed: false, reply: () => new Promise(r => { free = r; }) }); c.name = 'account deleted during the first check'; for (let i = 0; i < 100 && !free; i++) await c.p.waitForTimeout(50); const o = await c.ctx.newPage(); await o.goto(PAGE.replace('index.html', 'privacy.html')); await o.evaluate(() => { localStorage.removeItem('studyHallDemo_session'); localStorage.removeItem('studyHallDemo_premium_a'); });
    free(null); await wait(c, 20000); ok('a first check that fails after another tab deleted the account leaves no Premium record', !!free && await c.p.evaluate(() => localStorage.getItem('studyHallDemo_premium_a') === null)); await c.close();
  });
  task(async () => {
    const c = await open(); c.name = 'account switch'; const p = c.p; let free; c.reply = async (now, who) => { if (who === 'a') await new Promise(r => { free = r; }); return who === 'a' ? member(now) : ended(now); };
    await p.evaluate(() => { StudyHallPay.check('x'); }); await p.waitForTimeout(100); await p.click('#navSet'); await p.click('#acctCard button:text-is("Sign out")'); await p.waitForSelector('#acctEmail');
    ok('signed out: Premium access is closed', !(await c.isOpen())); await p.fill('#acctEmail', 'b@example.com'); await p.fill('#acctPw', 'pw-123456'); await p.click('#acctCard button:text-is("Sign in")'); await p.waitForSelector('#acctAuto'); await p.waitForTimeout(200); free(); await p.waitForTimeout(200);
    ok('a late answer for the first account does not open the second', !(await c.isOpen()) && await p.evaluate(() => StudyHallAccounts.uid() === 'b' && StudyHallPay.answer().state === 'ended'), await p.evaluate(() => JSON.stringify(StudyHallPay.answer()))); await c.close();
  });
  const planSec = (c, name) => c.p.evaluate(n => Object.values(state.subjects.find(x => x.name === n).schedule).flat().reduce((n, a) => n + (a.actualSec || 0), 0), name);
  const startOn = (c, name) => c.p.evaluate(n => { const s = state.subjects.find(x => x.name === n); startTopicTimer(s.id, s.topics[0]); }, name);
  const signOutPress = async c => { await c.p.click('#navSet'); await c.p.click('#acctCard button:text-is("Sign out")'); };
  const inCloud = (c, name) => c.p.evaluate(async ([body, n]) => { const blob = Object.values(JSON.parse(body).fields).map(f => f.stringValue).find(v => /^[jz]:/.test(v || '')), d = await StudyHallSync.decode(blob); return Object.values((d.state || d.s || d).subjects.find(x => x.name === n).schedule).flat().reduce((n, a) => n + (a.actualSec || 0), 0); }, [c.sent || '{"fields":{}}', name]).catch(e => String(e));
  for (const name of ['Algebra', 'History']) { task(async () => {
    const c = await open({ shared: true }); c.name = 'shared sign-out that cannot save, ' + name; await startOn(c, name); await c.p.clock.runFor(10 * MIN); c.noSave = true; await signOutPress(c); await c.p.waitForSelector('text=Sign out anyway');
    const t = await c.p.evaluate(() => ({ running: state.stopwatch.running, toast: document.getElementById('toast').textContent }));
    ok('a sign-out that did not go through says nothing about Premium: ' + name, !t.running && !/timer stopped|view only/i.test(t.toast), JSON.stringify(t)); // the timer is paused first, so its time is in the last sync
    const first = await planSec(c, name); await startOn(c, name); await c.p.clock.runFor(5 * MIN); await c.p.evaluate(() => { if (state.stopwatch.running) toggleStopwatch('start'); }); const sec = await planSec(c, name); ok('its time is saved, and time after a new start is counted once: ' + name, first >= 595 && first < 640 && sec - first >= 295 && sec - first < 325, first + ' ' + sec); await c.close();
  }); }
  task(async () => {
    const c = await open({ shared: true }); c.name = 'shared sign-out, free plan'; await startOn(c, 'History'); await c.p.clock.runFor(10 * MIN); await signOutPress(c); await c.p.waitForSelector('#acctEmail'); const sec = await inCloud(c, 'History');
    ok('shared computer: the time on a free plan reaches the account too', sec >= 595 && sec < 640, sec); await c.close();
  });
  task(async () => {
    const c = await open({ shared: true }); c.name = 'forgotten timer, sign-out keeps failing'; await startOn(c, 'History'); c.net = false; for (let i = 0; i < 20; i++) { await c.p.clock.fastForward(20 * MIN); await c.p.waitForTimeout(30); }
    const sec = await planSec(c, 'History'), running = await c.p.evaluate(() => state.stopwatch.running); ok('a timer left on for hours is stopped and saved once when the automatic sign-out begins, also when that cannot finish', !running && sec >= 1200 && sec <= 4 * 3600 + 5, running + ' ' + sec); await c.close();
  });
  task(async () => {
    const end = T0 + 30 * MIN, c = await open({ reply: trialTo(end) }); c.name = 'bought before the trial ended'; await start(c); await c.p.clock.runFor(10 * MIN); c.reply = member; const calls = c.calls;
    await c.p.clock.runFor(end - 58000 - await c.p.evaluate(() => Date.now())); /* 2 seconds after the early question; its real reply is awaited, because a check gives up after 15 seconds of page time */ await c.p.waitForFunction(() => StudyHallPay.answer().state === 'member', null, { timeout: 10000, polling: 20 }).catch(() => {}); await c.p.clock.runFor(5 * MIN); const t = await timed(c); ok('a student who paid elsewhere keeps the timer running past the old trial end', await c.isOpen() && t.running && !/view only/i.test(t.toast), JSON.stringify(t)); ok('and that takes one extra question to the server', c.calls - calls === 1, c.calls - calls); await c.close();
  });
  task(async () => {
    const c = await open(); c.name = 'clock moved back'; c.net = false; await c.p.clock.setSystemTime(T0 - 10 * MIN); await c.p.clock.runFor(7000); await c.p.waitForTimeout(100); const closed = !(await c.isOpen()); c.net = true; await c.p.clock.runFor(6000); await c.p.evaluate(id => toggleTopic(id, 'Quadratic Formula'), c.sid); await c.p.waitForFunction(() => StudyHallPay.open(), null, { timeout: 10000, polling: 20 }).catch(() => {});
    ok('a member whose clock was corrected is checked again at the first press', closed && await c.isOpen(), closed); await c.close();
  });
  for (const net of [true, false]) { task(async () => {
    const what = net ? 'online' : 'offline', c = await open(); c.name = 'clock set back with the timer on, ' + what; await startOn(c, 'Algebra'); await c.p.clock.runFor(10 * MIN); c.net = net;
    await c.p.clock.setSystemTime(await c.p.evaluate(() => Date.now()) - 15 * MIN); await c.p.clock.runFor(1500); if (net) await c.p.waitForFunction(() => StudyHallPay.open(), null, { timeout: 10000, polling: 20 }).catch(() => {}); await c.p.clock.runFor(net ? 4500 : 25000);
    const t = await c.p.evaluate(() => ({ running: state.stopwatch.running, open: StudyHallPay.open(), toast: document.getElementById('toast').textContent }));
    if (net) ok('clock set back: the timer keeps running, no false message', t.running && t.open && !/view only|timer stopped/i.test(t.toast), JSON.stringify(t));
    else ok('clock set back while offline: the timer stops, and the message does not say that time was saved', !t.running && !t.open && /timer stopped/i.test(t.toast) && !/saved/i.test(t.toast), JSON.stringify(t));
    await c.close();
  }); }
  for (const [what, steps, want] of [['forward 3 hours and back', [10, 180, 10, -180], 1200], ['back 1 hour and forward', [10, -60, 5, 60], 900]]) { task(async () => { // no flags: every student has this timer
    const c = await open({ flags: '' }); c.name = 'clock moved ' + what; await startOn(c, 'History');
    for (let i = 0; i < steps.length; i++) { if (i % 2) { await c.p.clock.setSystemTime(await c.p.evaluate(() => Date.now()) + steps[i] * MIN); await c.p.clock.runFor(2000); } else await c.p.clock.runFor(steps[i] * MIN); }
    await c.p.evaluate(() => toggleStopwatch('start')); const sec = await planSec(c, 'History'); ok('a clock moved ' + what + ' again does not change the time studied', sec >= want - 5 && sec < want + 25, sec); await c.close();
  }); }
  task(async () => { // sync keeps working on a view-only plan: work done elsewhere arrives through the account, and nothing is lost on renewal
    const c = await open({ reply: ended }); c.name = 'work from another device'; const p = c.p, sync = async () => { const r = p.waitForResponse(/documents\/users/); await saveNow(p); await r; await p.waitForTimeout(400); }; await sync();
    const blob = await p.evaluate(async ([body, id]) => { const d = await StudyHallSync.decode(JSON.parse(body).fields.blob.stringValue), s = d.state.subjects.find(x => x.id === id), at = Date.now() + 1000;
      s.topicMeta['Quadratic Formula'].notes = 'From the other device'; delete s.premium; d.meta.t = d.meta.s[id] = at; return StudyHallSync.encode(d); }, [c.sent, c.sid]); // an old app there dropped the mark
    c.cloud = { fields: { ...JSON.parse(c.sent).fields, blob: { stringValue: blob } }, updateTime: 't1' }; await sync();
    const look = () => p.evaluate(id => { const now = state.subjects.find(x => x.id === id), kept = JSON.parse(STORE.getItem(STORE_KEY)).subjects.find(x => x.id === id); return { notes: now.topicMeta['Quadratic Formula'].notes, saved: kept.topicMeta['Quadratic Formula'].notes, marked: !!kept.premium, paused: planPaused(now), free: planPaused(state.subjects.find(x => x.name === 'History')), n: state.subjects.length }; }, c.sid);
    const good = r => r.notes === 'From the other device' && r.saved === r.notes && r.marked && r.paused && !r.free && r.n === 2; let r = await look(); ok('view only: work from another device arrives through the account, the plan stays marked, and the free plan stays open', good(r), JSON.stringify(r));
    ok('and the account gets the mark back', c.saves > 1 && await p.evaluate(async ([body, id]) => !!(await StudyHallSync.decode(JSON.parse(body).fields.blob.stringValue)).state.subjects.find(x => x.id === id).premium, [c.sent, c.sid]), c.saves);
    await p.reload(); await p.waitForSelector('#navDash'); await wait(c, 3000); await sync(); r = await look(); ok('view only: all of it is still so after a reload', good(r), JSON.stringify(r));
    const plan = await c.plan(); c.reply = member; await c.check(); ok('renewal opens the plan exactly as it was', await c.plan() === plan && await c.p.evaluate(id => { toggleTopic(id, 'Quadratic Formula'); return topicDone(state.subjects.find(x => x.id === id), 'Quadratic Formula'); }, c.sid)); await c.close();
  });
  task(async () => { // right after an update the browser can still hold the app.js from before, which knows nothing about view-only plans
    const now = fs.readFileSync(path.join(root, 'app.js'), 'utf8'), old = process.env.OLD_APP ? fs.readFileSync(process.env.OLD_APP, 'utf8') : now.replace(/\b(refusePaused|planPaused|premiumPlan|activePlans|accessChanged)\b/g, '$1Inside').replace(',paused:planPausedInside,refuse:refusePausedInside', '');
    const c = await open({ flags: '', app: old }); c.name = 'an app.js from before the update'; const r = await c.p.evaluate(async () => { const s = state.subjects.find(x => x.name === 'History'); goEdit(s.id); document.getElementById('topicsInput').value = 'Limits'; ikStartReview(); for (let i = 0; i < 40 && !draft.ik?.rv && !document.querySelector('[data-click*="ikBuild"]'); i++) await new Promise(q => setTimeout(q, 50)); ikBuild(); const kept = JSON.parse(STORE.getItem(STORE_KEY)).subjects.find(x => x.id === s.id);
      return { older: !window.refusePaused, topics: kept.topics, message: draft?.err || '' }; });
    ok('with an older app.js an edited plan can still be saved from the topic review', r.older && r.topics.length === 2, JSON.stringify(r)); await c.close();
  });
  task(async () => {
    const c = await open(); c.name = 'difficulty picked while paused'; const p = c.p; await p.evaluate(id => openTopic(id, 'Quadratic Formula', 'Review'), c.sid); c.reply = ended; await c.check(); await p.evaluate(() => { const e = document.getElementById('tmDiff'); e.value = 'Hard'; e.dispatchEvent(new Event('change', { bubbles: true })); });
    const held = JSON.parse(await c.plan()).topicMeta['Quadratic Formula'].difficulty; c.reply = member; await c.check(); await p.waitForTimeout(100); ok('a difficulty picked while view only is saved when Premium is back, as the screen shows', !held && await p.inputValue('#tmDiff') === 'Hard' && JSON.parse(await c.plan()).topicMeta['Quadratic Formula'].difficulty === 'Hard'); await c.close();
  });
  task(async () => {
    const c = await open({ shared: true }); c.name = 'shared sign-out after a rollback'; await c.check(); const had = await c.p.evaluate(() => sessionStorage.getItem('studyHallDemo_premium_a') !== null); await c.p.goto(PAGE + '?flag=premiumPay:off'); await c.p.waitForSelector('#navDash'); await wait(c, 3000); await signOutPress(c); await c.p.waitForSelector('#acctEmail');
    ok('shared computer: the stored membership answer is removed at sign-out even with the flag off', had && await c.p.evaluate(() => sessionStorage.getItem('studyHallDemo_premium_a') === null), had); await c.close();
  });
  for (const shared of [false, true]) { task(async () => {
    const c = await open({ shared }); c.name = 'sign out with the timer on, shared ' + shared; const p = c.p; await start(c); await p.clock.runFor(10 * MIN); await p.click('#navSet'); await p.click('#acctCard button:text-is("Sign out")'); await p.waitForSelector('#acctEmail'); const said = await p.evaluate(() => document.getElementById('toast').textContent); ok('signing out with Premium active never says the plan is view only, shared ' + shared, !/view only|timer stopped/i.test(said), said); const left = await p.evaluate(() => { const get = s => Object.keys(s).filter(k => /^studyHallDemo_acct_a$/.test(k)).map(k => s.getItem(k))[0] || ''; return { local: get(localStorage), shared: get(sessionStorage) }; });
    const cloud = await p.evaluate(async ([body, id]) => { const blob = Object.values(JSON.parse(body).fields).map(f => f.stringValue).find(v => /^[jz]:/.test(v || '')), d = await StudyHallSync.decode(blob), s = (d.state || d.s || d).subjects.find(x => x.id === id); return Object.values(s.schedule).flat().reduce((n, a) => n + (a.actualSec || 0), 0); }, [c.sent || '{"fields":{}}', c.sid]).catch(e => String(e));
    ok('signing out, shared ' + shared + ': the time on the timer reaches the account', cloud >= 595 && cloud < 640, cloud);
    if (shared) ok('shared computer: signing out with the timer on leaves nothing behind', !left.local && !left.shared, JSON.stringify(left).slice(0, 200));
    else { const st = JSON.parse(left.local), s = st.subjects.find(x => x.id === c.sid), sec = Object.values(s.schedule).flat().reduce((n, a) => n + (a.actualSec || 0), 0); ok('signing out stops the timer of a Premium plan and keeps its time', !st.stopwatch.running && sec >= 595 && sec < 640, sec + ' ' + JSON.stringify(st.stopwatch)); }
    await c.close();
  }); }
  /* The sections share nothing (each has its own browser context), so several run at once. */
  if (process.env.ONLY) { const some = tasks.filter(t => String(t).includes(process.env.ONLY)); if (!some.length) ok('no section contains ' + process.env.ONLY, false); tasks.splice(0, tasks.length, ...some); } // for working on one section
  await Promise.all(Array.from({ length: 8 }, async () => { for (let t; (t = tasks.shift());) { try { await t(); } catch (e) { ok('a section stopped early', false, (/premium-pay\.e2e\.js:\d+:\d+/.exec(e && e.stack || '') || [''])[0] + ' ' + (e && e.message || e)); } } }));
  await browser.close(); server.close(); console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); console.log(pass + ' passed, ' + (fail + 1) + ' failed'); process.exit(1); });
