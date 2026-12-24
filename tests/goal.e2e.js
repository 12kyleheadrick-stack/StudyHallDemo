#!/usr/bin/env node
// Goal box that steers the plan (flag `goalSteer`), through the real screens. Run: NODE_PATH=$(npm root -g) node tests/goal.e2e.js [index.html]
const { chromium } = require('playwright'); const path = require('path'), fs = require('fs');
const URL0 = 'file://' + path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
let pass = 0, fail = 0; const ok = (n, c, d) => { if (c) { pass++; console.log('PASS ' + n); } else { fail++; console.log('FAIL ' + n + '  ' + JSON.stringify(d)); } };
const SHEET = 'Biology 101 schedule\nWeek 4: Enzymes\nWeek 5: Cell membrane\nWeek 6: Photosynthesis\nWeek 7: Cellular respiration\nWeek 8: Mitosis\nWeek 9: Meiosis\nWeek 10: DNA replication';
const KYLE = 'I want to be prepared for exam 1. Im reviewing and its in 1 week. Ive already learned it but i want to watch more videos on the topics and more practice problems';
(async () => {
  const b = await chromium.launch(), errs = [];
  const mk = async (flags, size = { width: 1100, height: 900 }) => { const c = await b.newContext({ viewport: size }), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|Failed to load/.test(m.text())) errs.push(m.text()); }); await p.route(/^https?:/, r => r.abort()); await p.clock.install({ time: new Date('2026-12-24T10:00:00') }); await p.goto(URL0 + '?flag=' + flags); return p; };
  const start = async (p, name, topics, goal, file) => { await p.evaluate(() => goAdd()); await p.fill('#planName', name); if (topics) await p.fill('#topicsInput', topics); if (goal != null) await p.fill('#ik-goal', goal); if (file) { await p.setInputFiles('#ikfile', { name: 'schedule.txt', mimeType: 'text/plain', buffer: Buffer.from(file) }); await p.waitForFunction(() => draft.ik.sources.length && draft.ik.sources.every(s => s.status === 'ok')); } };
  const review = async p => { await p.evaluate(() => ikStartReview()); return p.evaluate(() => { const rv = StudyHallIntakeUI._IK.rv; return rv && { on: rv.all.filter(i => i.include && i.status === 'ok').map(i => i.name), left: rv.all.filter(i => i.auto === 'scope').map(i => i.name), warn: rv.warnings }; }); };

  let p = await mk('goalSteer:off'); await p.evaluate(() => goAdd());
  ok('flag off: the goal stays in its closed section, nothing is read back', (await p.locator('#ik-goalread').count()) === 0 && (await p.locator('.ik-goalmain').count()) === 0);
  await start(p, 'Biology', null, null, SHEET); await p.evaluate(() => { draft.ik.goal = 'weeks 6-8 only'; }); let r = await review(p); ok('flag off: every week stays', r.on.length >= 7 && !r.left.length, r);

  for (const auto of ['off', 'on']) {
    const tag = 'autoDays ' + auto + ': '; p = await mk('goalSteer:on'); await p.evaluate(a => localStorage.setItem('studyHallDemo_flags', JSON.stringify({ goalSteer: true, autoDays: a === 'on' })), auto); await p.reload();
    await start(p, 'Biology', null, 'I want it to teach me the week through 6-8 material only', SHEET);
    ok(tag + 'the box is open on the first screen and says what it understood', await p.locator('#ik-goal').isVisible() && /Only weeks 6 to 8/.test(await p.locator('#ik-goalread').textContent()));
    r = await review(p); ok(tag + 'weeks 6 to 8: only their topics are selected', r.on.length === 3 && /photosynthesis/i.test(r.on.join()) && /respiration/i.test(r.on.join()) && /mitosis/i.test(r.on.join()), r);
    ok(tag + 'the weeks keep the order of the class', /photosynthesis,.*respiration,.*mitosis/i.test(await p.evaluate(() => { const rv = StudyHallIntakeUI._IK.rv; return rv.mods.flatMap(m => m.items.map(id => rv.map[id])).filter(i => i && i.include && i.status === 'ok').map(i => i.name).join(); })));
    ok(tag + 'the other weeks are left out, not gone', r.left.length === 4 && /Following your goal/.test(await p.locator('.ik-steerbox').textContent()) && /4 topics outside it are left out/.test(await p.locator('.ik-steerbox').textContent()), r);
    await p.evaluate(() => { const rv = StudyHallIntakeUI._IK.rv; ikToggle(rv.all.find(i => i.auto === 'scope').id); }); ok(tag + 'one tick brings a topic back', (await p.evaluate(() => StudyHallIntakeUI._IK.rv.all.filter(i => i.include && i.status === 'ok').length)) === 4);
    await p.evaluate(() => { ikDirection('foundations'); ikDirection('standard'); }); ok(tag + 'changing the learning direction does not bring the other weeks back', (await p.evaluate(() => StudyHallIntakeUI._IK.rv.all.filter(i => i.auto === 'scope' && !i.include).length)) === 3);
    await start(p, 'Bio exam', 'Mitosis, Meiosis, Enzymes', KYLE); const chips = await p.locator('#ik-goalread li').allTextContents(); ok(tag + 'Kyle’s own goal is understood', chips.length === 4 && /exam 1/.test(chips[0]) && /Dec 31/.test(chips[3]), chips);
    r = await review(p); ok(tag + 'all topics stay when there is no schedule to look in', r.on.length === 3 && !r.left.length, r);
    if (auto === 'on') { await p.evaluate(() => ikNext()); ok(tag + 'the date step shows the date from the goal', (await p.inputValue('#setupDate')) === '2026-12-31'); }
    await p.evaluate(() => ikBuild()); const s = await p.evaluate(() => { const s = state.subjects[state.subjects.length - 1], a = Object.values(s.schedule).flat(), m = t => (a.find(x => x.type === t && x.topic === 'Mitosis') || {}).durationMin; return { end: s.endDate, bal: s.learnBalance, rev: s.reviewAmount, mode: s.mode, watch: m('Watch'), pr: a.filter(x => x.type === 'Practice' && x.topic === 'Mitosis').reduce((n, x) => n + x.durationMin, 0), last: Object.keys(s.schedule).sort().pop() }; });
    ok(tag + 'the plan follows it: date, more videos and practice, more review, done in time', s.end === '2026-12-31' && s.bal === 'More of Both' && s.rev === 'Heavy' && s.mode === 'Exam' && s.watch >= 30 && s.pr >= 30 && s.last <= '2026-12-31', s);
    if (auto === 'off') { /* a plan that exists: a changed goal is followed, an unchanged one is not applied again */
      await p.evaluate(() => { const s = state.subjects[0]; s.learnBalance = 'More Practice'; save(); goEdit(s.id); }); await p.evaluate(() => { draft.ik.goal = 'Mostly videos, no weekends'; }); await p.evaluate(() => ikStartReview()); await p.evaluate(() => ikBuild());
      const e = await p.evaluate(() => { const s = state.subjects[0]; return { bal: s.learnBalance, off: s.offDays, topics: s.topics.length, text: s.goal.text }; }); ok('edit plan: a new goal changes the balance and days, topics stay', e.bal === 'Mostly Videos' && String(e.off) === '0,6' && e.topics === 3, e); }
  }
  // materials without numbers, or other numbers
  p = await mk('goalSteer:on'); await start(p, 'Bio', 'Mitosis, Meiosis', 'weeks 6-8 only'); r = await review(p); ok('no week numbers: nothing left out, and it says so', r.on.length === 2 && /found no week numbers/.test(r.warn.join()), r);
  await start(p, 'Bio', null, 'weeks 11-12 only', SHEET); r = await review(p); ok('other weeks only: nothing left out, and it says which there are', r.on.length >= 7 && /only has week 4 to 10/.test(r.warn.join()), r);
  await start(p, 'Bio', 'Week 1: Enzymes\nWeek 2: Mitosis', 'skip week 1'); r = await review(p); ok('typed weeks work too, also "skip"', r.on.join() === 'Week 2: Mitosis' && r.left.join() === 'Week 1: Enzymes', r);
  // Premium list: found back by its quote
  await start(p, 'Bio', null, 'weeks 6-8 only', SHEET); r = await p.evaluate(() => { const t = ['Enzymes', 'Cell membrane', 'Photosynthesis', 'Cellular respiration', 'Mitosis', 'Meiosis', 'DNA replication']; ikStartReview({ ai: t.map((name, i) => ({ name, unit: 'Cells', section: '', status: 'included', quote: 'Week ' + (i + 4) + ': ' + name, src: 0 })), order: 'stated' }); const rv = StudyHallIntakeUI._IK.rv; return { on: rv.all.filter(i => i.include).map(i => i.name), left: rv.all.filter(i => i.auto === 'scope').length }; });
  ok('Premium list: only weeks 6 to 8 are selected', r.on.length === 3 && r.left === 4 && r.on.includes('Mitosis'), r);
  // own choices win; nothing the student typed becomes HTML
  await p.evaluate(() => goAdd()); await p.evaluate(() => { draft.endDate = '2027-02-01'; draft.learnBalance = 'Mostly Practice'; }); await p.evaluate(() => { draft.name = 'X'; draft.ik = null; }); await start(p, 'Own', 'Mitosis', 'exam in 1 week, more videos'); await p.evaluate(() => { draft.endDate = '2027-02-01'; draft.learnBalance = 'Mostly Practice'; }); await review(p); await p.evaluate(() => ikBuild()); const own = await p.evaluate(() => { const s = state.subjects[state.subjects.length - 1]; return [s.endDate, s.learnBalance]; }); ok('a date and balance the student set stay', own.join() === '2027-02-01,Mostly Practice', own);
  await start(p, 'X', 'Mitosis', 'week 6 <img src=x onerror=window.bad=1> <b>'); ok('the goal is never HTML', !(await p.evaluate(() => window.bad)) && (await p.locator('#ik-goalread img').count()) === 0);
  await start(p, 'Y', 'Mitosis', 'exam in 1 week'); await review(p); await p.evaluate(() => ikBack()); await p.fill('#ik-goal', 'no hurry'); await review(p); ok('taking the date out of the goal takes it out of the plan', (await p.evaluate(() => draft.endDate)) === '');
  // phone and axe
  p = await mk('goalSteer:on', { width: 390, height: 844 }); await start(p, 'Bio', null, KYLE, SHEET); ok('390px: no sideways scrolling', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  const axe = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
  for (const tone of ['light', 'dark']) { await p.evaluate(t => setThemeMode(t), tone); for (const at of ['setup', 'review']) { await start(p, 'Bio', null, 'weeks 6-8, exam in 1 week', SHEET); if (at === 'review') await review(p); await p.clock.runFor(600); const v = await p.evaluate(async src => { (0, eval)(src); return (await axe.run('#app', { preload: false, runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })).violations.map(v => v.id + ' ' + v.nodes[0].target); }, axe); ok('accessible: ' + at + ' ' + tone, !v.length, v); } }
  ok('no page errors', !errs.length, errs.slice(0, 3)); await b.close(); console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})().catch(e => { console.log('FAIL crashed ' + e.stack); process.exit(1); });
