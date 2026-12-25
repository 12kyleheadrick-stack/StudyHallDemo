#!/usr/bin/env node
// Bugs found by the hand-played simulated students on 2026-12-19, as tests: two open tabs, a forgotten timer, typed answer formats, Enter on "Build my schedule".
// Run: NODE_PATH=$(npm root -g) node tests/student.e2e.js [index.html]
const Q = require('./lib/qa'); const t = Q.counter();
const build = async (p, name, topics) => {
  await p.evaluate(() => goAdd()); await p.fill('#planName', name); await p.fill('#topicsInput', topics);
  await p.getByRole('button', { name: /review topics/i }).first().click(); await p.click('#ik-next'); await p.waitForSelector('#ik-build');
};
const stored = p => p.evaluate(() => JSON.parse(localStorage.getItem('studyHallDemo_v1')));
const names = s => s.subjects.map(x => x.name).sort().join(',');
(async () => {
  const qa = await Q.start(process.argv[2], { off: ['askFirst'] }); /* the longer form; the first page of today is in ask.e2e.js */
  const tab = async ctx => { const p = await ctx.newPage(); p.on('pageerror', e => qa.errors.push(e.message)); await p.route(/workers\.dev|youtube|googleapis|firebase|gstatic/, r => r.abort()); await p.goto(qa.url); await p.waitForFunction(() => typeof state !== 'undefined' && document.querySelector('#app').children.length > 0); return p; };
  const until = (p, fn, a) => p.waitForFunction(fn, a, { timeout: 3000 }).then(() => true, () => false);

  // ---- two tabs
  let a = await qa.newPage('', null), ctx = a.context(), b = await tab(ctx);
  await build(a, 'Chemistry', 'stoichiometry, gas laws'); await a.click('#ik-build');
  await build(b, 'History', 'cold war'); await b.click('#ik-build'); await b.waitForTimeout(150);
  t.ok('tabs: a plan made in an older tab does not erase the plan made in another tab', names(await stored(b)) === 'Chemistry,History', names(await stored(b)));
  t.ok('tabs: the first tab shows the new plan without a reload', await until(a, () => state.subjects.length === 2 && document.querySelector('#app').innerText.includes('History')));
  await a.evaluate(() => { document.getElementById('quickInput').value = 'from tab A'; addQuick(); }); await until(b, () => state.quickTasks.length === 1);
  await b.evaluate(() => { go('dashboard'); document.getElementById('quickInput').value = 'from tab B'; addQuick(); });
  t.ok('tabs: quick tasks from both tabs are kept', (await stored(a)).quickTasks.map(x => x.text).sort().join() === 'from tab A,from tab B');
  // a tab that never heard about the change (frozen or asleep): the check at save time has to catch it
  const stale = await tab(ctx); await stale.evaluate(() => { if (typeof onOtherTab === 'function') window.removeEventListener('storage', onOtherTab); });
  await a.evaluate(() => { const s = state.subjects.find(x => x.name === 'Chemistry'); toggleTopic(s.id, s.topics[0]); });
  await stale.evaluate(() => { const s = state.subjects.find(x => x.name === 'History'); toggleTopic(s.id, s.topics[0]); });
  // The browser hands a save to the other tabs a moment later, so wait for it to arrive. A tick that is really lost never arrives.
  await until(a, () => { const all = JSON.parse(localStorage.getItem('studyHallDemo_v1')).subjects; return all.length === 2 && all.every(s => s.topicMeta[s.topics[0]]?.complete); });
  let st = await stored(a); const done = n => { const s = st.subjects.find(x => x.name === n); return !!s.topicMeta[s.topics[0]]?.complete; };
  t.ok('tabs: a tab that missed the update still keeps topics ticked in the other tab', done('Chemistry') && done('History'));
  await a.evaluate(() => { const s = state.subjects.find(x => x.name === 'History'); state.subjects = state.subjects.filter(x => x !== s); save(); });
  await stale.evaluate(() => { document.getElementById('quickInput').value = 'after delete'; addQuick(); });
  t.ok('tabs: a plan deleted in one tab is not brought back by an unrelated change in the other', names(await stored(a)) === 'Chemistry', names(await stored(a)));
  // open on a plan that the other tab deletes
  const c = await tab(ctx); await c.evaluate(() => openSubject(state.subjects[0].id)); await a.evaluate(() => { state.subjects = []; save(); });
  t.ok('tabs: a tab showing a plan that was deleted elsewhere goes back to the dashboard', await until(c, () => state.view === 'dashboard' && state.subjects.length === 0));
  await ctx.close();
  // the timer belongs to both tabs, and editing is never interrupted
  a = await qa.newPage('', Q.fullState()); ctx = a.context(); await qa.prime(a); b = await tab(ctx);
  await a.evaluate(() => toggleStopwatch('start'));
  t.ok('tabs: a timer started in one tab is running in the other', await until(b, () => state.stopwatch.running && /Pause/.test(document.querySelector('#swStart').innerText)));
  await b.evaluate(() => goAdd()); await b.fill('#planName', 'Half typed'); await a.evaluate(() => { setTheme('nord'); state.quickTasks.push({ id: 'zz', text: 'other tab', done: false }); save(); });
  t.ok('tabs: a change elsewhere does not wipe a plan that is being typed', await until(b, () => state.quickTasks.some(x => x.id === 'zz')) && await b.inputValue('#planName') === 'Half typed');
  t.ok('tabs: settings changed elsewhere are kept', await b.evaluate(() => { save(); return JSON.parse(localStorage.getItem('studyHallDemo_v1')).settings.theme === 'nord'; }));
  await ctx.close();

  // a damaged copy under an account must not stop the new data from being saved when the student signs in
  a = await qa.newPage('', Q.fullState());
  t.ok('store switch: a damaged saved copy is replaced by the data handed over', await a.evaluate(() => { localStorage.setItem('student_test_key', '{damaged'); const keep = JSON.parse(JSON.stringify(state)); STORE_KEY = 'student_test_key'; lastStored = baseText = localStorage.getItem(STORE_KEY); state = keep; save(); try { return JSON.parse(localStorage.getItem('student_test_key')).subjects.length === 2; } catch (e) { return false; } }));
  await a.context().close();

  // ---- forgotten timer
  const clockPage = async iso => { const p = await qa.newPage('', Q.fullState()); await p.clock.install({ time: new Date(iso) }); await p.reload(); await p.waitForFunction(() => typeof state !== 'undefined'); await qa.prime(p); return p; };
  const secs = p => p.evaluate(() => Object.fromEntries(Object.entries(state.activity).filter(x => x[1].sec).map(x => [x[0], x[1].sec])));
  const total = o => Object.values(o).reduce((x, y) => x + y, 0);
  let p = await clockPage('2027-01-04T19:00:00'); await p.evaluate(() => toggleStopwatch('start')); ctx = p.context(); ctx.on('weberror', e => qa.errors.push(e.error().message)); await p.close();
  let q = await ctx.newPage(); await q.clock.install({ time: new Date('2027-01-10T19:00:00') }); await q.goto(qa.url); await q.waitForFunction(() => typeof state !== 'undefined'); await q.waitForTimeout(100);
  let o = await secs(q);
  t.ok('timer: left on with the app closed for six days records at most 4 hours', total(o) > 0 && total(o) <= 4 * 3600 + 5, JSON.stringify(o));
  t.ok('timer: that time is on the day it was studied, not today', !!o['2027-01-04'] && !o['2027-01-10'], JSON.stringify(o));
  t.ok('timer: it is stopped, and the student is told', await q.evaluate(() => !state.stopwatch.running && /left on/i.test(document.querySelector('#toast').innerText)));
  await q.reload(); t.ok('timer: reopening again does not add the time twice', total(await secs(q)) === total(o)); await ctx.close();
  p = await clockPage('2027-01-04T09:00:00'); await p.evaluate(() => toggleStopwatch('start')); await p.clock.fastForward(3.5 * 3600e3); await p.evaluate(() => toggleStopwatch('start'));
  t.ok('timer: a real 3.5-hour session is recorded in full', Math.abs(total(await secs(p)) - 12600) <= 2, JSON.stringify(await secs(p))); await p.context().close();
  p = await clockPage('2027-01-04T09:00:00'); await p.evaluate(() => toggleStopwatch('start'));
  for (let i = 0; i < 3; i++) { await p.clock.fastForward(3 * 3600e3); await p.locator('h1, h2').first().click(); }
  await p.evaluate(() => toggleStopwatch('start'));
  t.ok('timer: a student who keeps using the app for 9 hours keeps all 9 hours', Math.abs(total(await secs(p)) - 32400) <= 5, JSON.stringify(await secs(p))); await p.context().close();
  p = await clockPage('2027-01-04T19:00:00'); await p.evaluate(() => toggleStopwatch('pom')); ctx = p.context(); ctx.on('weberror', e => qa.errors.push(e.error().message)); await p.close();
  q = await ctx.newPage(); await q.clock.install({ time: new Date('2027-01-04T21:00:00') }); await q.goto(qa.url); await q.waitForFunction(() => typeof state !== 'undefined'); await q.clock.runFor(2000);
  t.ok('timer: a 25-minute Pomodoro counts 25 minutes even if the app was closed for two hours', Math.abs(total(await secs(q)) - 1500) <= 2, JSON.stringify(await secs(q))); await ctx.close();

  // ---- typed answers
  p = await qa.newPage('', Q.fullState());
  const ans = (u, q) => p.evaluate(([u, q]) => sameAnswer(u, q), [u, q]);
  const yes = [['x = 8', '8', 'Solve x^2 - 64 = 0.'], ['x=8', '8', 'Solve 3x + 1 = 25.'], ['X = -4', '-4', 'Solve x + 4 = 0.'], ['1,000', '1000', 'How many?'], ['$1,250.50', '1250.5', 'What is the cost?'], ['50%', '0.5', 'What is the probability?'], ['50%', '50', 'What percent is this?'], ['1 1/2', '3/2', 'Add.'], ['-2 1/4', '-9/4', 'Add.'], ['12 cm', '12', 'How long is the side in cm?'], ['7 tickets', '7', 'Each ticket costs $3. How many can you buy?'], ['0.5', '1/2', 'Add.'], ['8', '8', 'Solve.'], ['$12', '12', 'Cost?']];
  for (const [u, an, qq] of yes) t.ok('answers: "' + u + '" is accepted when the answer is ' + an, await ans(u, { ans: an, q: qq }));
  const no = [['x = 7', '8', 'Solve x^2 - 64 = 0.'], ['y = 8', '8', 'Solve x^2 - 64 = 0.'], ['1 1/2', '11/2', 'Add.'], ['2 pi', '2', 'Find it in terms of pi.'], ['8x', '8', 'Solve 2x = 16.'], ['50%', '50', 'How many apples?'], ['12 kg', '12', 'How long is the side in cm?'], ['1,00', '100', 'How many?'], ['7 thousand', '7', 'How many thousand?'], ['', '0', 'How many?'], ['x =', '0', 'Solve x = 0.']];
  for (const [u, an, qq] of no) t.ok('answers: "' + u + '" is not accepted when the answer is ' + an + ' (' + qq + ')', !(await ans(u, { ans: an, q: qq })));
  await p.context().close();

  // ---- keyboard
  for (const key of ['Enter', 'Space']) { p = await qa.newPage('', null); await build(p, 'Stats', 'mean median mode, standard deviation'); await p.focus('#ik-build'); await p.keyboard.press(key); await p.waitForTimeout(300); t.ok('keyboard: ' + key + ' on "Build my schedule" builds it', await p.evaluate(() => state.subjects.length === 1 && state.view === 'dashboard')); await p.context().close(); }
  p = await qa.newPage('', null); await build(p, 'Stats', 'mean median mode'); await p.evaluate(() => { ikSetupBack(); const i = document.querySelector('[id^="ik-add-"]'); for (let d = i.closest('details'); d; d = d.parentElement.closest('details')) d.open = true; });
  await p.locator('[id^="ik-add-"]').first().fill('variance'); await p.locator('[id^="ik-add-"]').first().press('Enter'); await p.waitForTimeout(200);
  t.ok('keyboard: Enter in "Add a topic" still adds the topic', await p.locator('input[aria-label="Include Variance"], input[aria-label="Include variance"]').count() === 1); await p.context().close();

  t.ok('no page errors in these sessions', qa.errors.length === 0, qa.errors.slice(0, 2).join(' | '));
  await qa.stop(); process.exit(t.done());
})().catch(e => { console.log('FAIL suite stopped: ' + e.message.split('\n')[0]); process.exit(1); });
