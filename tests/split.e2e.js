#!/usr/bin/env node
// One topic over several days (flag `splitTopics`): dividing the work, scheduling, moving, ticking and the editor.
// Run: NODE_PATH=$(npm root -g) node tests/split.e2e.js [index.html]
// Optional: SPLIT_SHOTS=<folder> also saves screenshots.
const path = require('path'); const Q = require('./lib/qa'); const t = Q.counter(); const check = t.ok;
(async () => {
  const qa = await Q.start(process.argv[2]); const shots = process.env.SPLIT_SHOTS;
  const p = await qa.newPage('', Q.fullState()); await qa.prime(p); const ev = (f, a) => p.evaluate(f, a);
  await ev(() => {
    window.D = n => addDays(todayISO(), n);
    // mk(n, days): a plan of n topics; days = {topic number: days}
    window.mk = (n, days, over) => { const s = Object.assign({ id: 'p' + Math.random(), name: 'C', cards: [], topics: Array.from({ length: n }, (_, i) => 'zq' + i), topicMeta: {}, schedule: {}, endDate: '' }, over); Object.keys(days || {}).forEach(i => { metaOf(s, s.topics[i]).days = days[i]; }); return s; };
    window.on = (s, t) => Object.keys(s.schedule).sort().filter(d => s.schedule[d].some(a => baseTopic(a) === t));
    window.show = s => Object.keys(s.schedule).sort().map(d => dayGap(d, todayISO()) + ':' + topicsOnDay(s, d).map(x => x.t).join('+')).join(' ');
    window.total = (s, t) => Object.values(s.schedule).flat().filter(a => baseTopic(a) === t).reduce((n, a) => n + a.durationMin, 0);
    window.inPlan = (s, f) => { state.subjects.push(s); try { return f(); } finally { state.subjects = state.subjects.filter(x => x !== s); } };
  });

  check('flag off: no days choice, and saved days are ignored', await ev(() => { FLAG_DEFAULTS.splitTopics = false; goEdit(state.subjects[0].id); const no = !document.querySelector('.days-sel'); const s = mk(3, { 1: 3 }); generateSchedule(s); return no && show(s) === '0:zq0 1:zq1 2:zq2'; }));
  await ev(() => { FLAG_DEFAULTS.splitTopics = true; });
  check('flag on, every topic at 1 day: the schedule is the same', await ev(() => { const a = mk(5, {}), b = mk(5, {}); generateSchedule(a); FLAG_DEFAULTS.splitTopics = false; generateSchedule(b); FLAG_DEFAULTS.splitTopics = true; const f = s => JSON.stringify([s.schedule, s.scheduleNote]).replace(/"id":"[^"]*"/g, ''); return f(a) === f(b); }));
  const two = await ev(() => { const s = mk(3, { 0: 2 }, { topics: ['Photosynthesis', 'zq1', 'zq2'] }); s.topicMeta = { Photosynthesis: { days: 2 } }; generateSchedule(s); return { s: show(s), d: on(s, 'Photosynthesis').map(d => s.schedule[d].map(a => a.type + (a.part || '') + ':' + a.durationMin).join(',')) }; });
  check('2 days: the work is shared, the video comes first and the next topic follows', two.s === '0:Photosynthesis 1:Photosynthesis 2:zq1 3:zq2' && /^Watch/.test(two.d[0]) && /Review/.test(two.d[1]), JSON.stringify(two));
  const share = await ev(() => {
    const bad = [], names = ['Mitosis', 'Photosynthesis', 'Factoring', 'Stamp Act', 'zq'];
    for (const learnBalance of ['Balanced', 'Mostly Videos', 'Mostly Practice']) for (const difficulty of ['Easy', 'Moderate', 'Hard']) for (const reviewAmount of ['Light', 'Heavy']) for (const scheduleGoal of ['Learn new topics in order', 'Review weak topics first', 'Mix new + review']) for (const name of names) for (let n = 2; n <= 7; n++) {
      const s = mk(1, {}, { topics: [name], learnBalance, difficulty, reviewAmount, scheduleGoal }), whole = topicPlan(s, name); metaOf(s, name).days = n; const ps = topicParts(s, name), flat = ps.flat(), at = [name, learnBalance, difficulty, n].join('/');
      if (dayMinutes(flat) !== dayMinutes(whole)) bad.push(at + ' total');
      if (ps.length > n || (ps.length < n && flat.some(a => a.type !== 'Watch' && a.durationMin >= 10))) bad.push(at + ' days ' + ps.length);
      if (ps.some(x => !x.length) || flat.some(a => !(a.durationMin >= 5))) bad.push(at + ' empty or tiny');
      if (flat.filter(a => a.type === 'Watch').length !== 1) bad.push(at + ' video cut');
      if ([...new Set(flat.map(a => a.type))].join() !== whole.map(a => a.type).join()) bad.push(at + ' order');
      if (new Set(flat.map(a => a.id)).size !== flat.length) bad.push(at + ' ids');
      whole.forEach(w => { const l = flat.filter(a => a.type === w.type); if (dayMinutes(l) !== w.durationMin || (l.length > 1 && l.some((a, i) => a.part !== i + 1 || a.parts !== l.length))) bad.push(at + ' ' + w.type); });
      if (n === 2) { /* every place the topic could be cut: between activities or inside practice, in 5-minute steps */ let best = 1e9, at0 = 0; const all = dayMinutes(whole); whole.forEach(a => { for (let m = 0; m < a.durationMin; m += 5) if (at0 + m > 0 && (m === 0 || a.type === 'Practice')) best = Math.min(best, Math.max(at0 + m, all - at0 - m)); at0 += a.durationMin; }); const got = Math.max(...ps.map(dayMinutes)); if (got > best + 5) bad.push(at + ' uneven ' + ps.map(dayMinutes) + ' best ' + best); }
    } return bad; });
  check('1,620 combinations of 2 to 7 days: no minutes lost, video whole, order kept, days filled', share.length === 0, share.slice(0, 5).join(' | ') + ' (' + share.length + ')');
  check('more than 7 days, or a damaged value, is limited', await ev(() => { const s = mk(1, {}); return [[99, 7], [7, 7], [-3, 1], ['x', 1], [null, 1], [1.5, 1], [2.9, 2]].every(([v, w]) => { metaOf(s, 'zq0').days = v; return splitDays(s, 'zq0') === w; }); }));
  const short = await ev(() => { const s = mk(1, { 0: 7 }, { learnBalance: 'Mostly Videos', reviewAmount: 'Light' }); generateSchedule(s); return { n: on(s, 'zq0').length, note: s.scheduleNote }; });
  check('a topic too short for the days asked says so', short.n < 7 && /only has enough work for \d days/.test(short.note), JSON.stringify(short));

  const rnd = await ev(() => { // many random plans: nothing lost, nothing repeated, order kept, pace and days off respected
    let seed = 7; const r = n => (seed = (seed * 1103515245 + 12345) % 2147483648) % n; const bad = [];
    for (let k = 0; k < 400; k++) {
      const n = 1 + r(9), days = {}; for (let i = 0; i < n; i++) if (r(2)) days[i] = 2 + r(6);
      const over = { topicsPerDay: 1 + r(3) }; if (r(3) === 0) over.offDays = [r(7), r(7)]; if (r(3) === 0) over.endDate = D(r(40)); if (r(3) === 0) { over.dayMins = {}; for (let i = 0; i < 12; i++) if (r(2)) over.dayMins[D(i + r(3))] = 30 * (1 + r(8)); }
      const s = mk(n, days, over), at = k + ' ' + JSON.stringify(days); generateSchedule(s);
      s.topics.forEach((t, i) => { const want = dayMinutes(topicPlan(s, t)), l = on(s, t), parts = topicParts(s, t).length; if (total(s, t) !== want) bad.push(at + ' minutes ' + t); if (l.length !== parts) bad.push(at + ' days ' + t); if (i && l[0] < on(s, s.topics[i - 1])[0]) bad.push(at + ' order ' + t); if (!over.dayMins) l.forEach((d, j) => { if (!studyDay(s, d)) bad.push(at + ' off day'); if (j && nextStudyDay(s, addDays(l[j - 1], 1)) !== d) bad.push(at + ' gap ' + t); }); });
      if (!over.endDate && !over.dayMins && Object.keys(s.schedule).some(d => topicsOnDay(s, d).length > over.topicsPerDay)) bad.push(at + ' pace');
      const before = JSON.stringify(s.schedule).replace(/"id":"[^"]*"/g, ''); generateSchedule(s); if (JSON.stringify(s.schedule).replace(/"id":"[^"]*"/g, '') !== before) bad.push(at + ' not stable');
    } return bad; });
  check('400 random plans: nothing lost or repeated, order, days off and pace kept, saving twice changes nothing', rnd.length === 0, rnd.slice(0, 5).join(' | ') + ' (' + rnd.length + ')');
  const due = await ev(() => { const a = mk(4, { 0: 3, 1: 3 }, { endDate: D(5) }); generateSchedule(a); const b = mk(1, { 0: 6 }, { endDate: D(2) }); generateSchedule(b); return { last: Object.keys(a.schedule).sort().pop() <= D(5), a: a.scheduleNote, b: b.scheduleNote }; });
  check('a test date raises the pace if that helps, and otherwise asks for fewer days', due.last && /Pace raised/.test(due.a) && /runs past .* Choose fewer days/.test(due.b) && !/finishes by/.test(due.b), JSON.stringify(due));
  check('study calendar: a long topic now fits short days', await ev(() => { const m = {}; for (let i = 0; i < 4; i++) m[D(i)] = 30; const a = mk(1, {}, { dayMins: m }), b = mk(1, { 0: 2 }, { dayMins: m }); generateSchedule(a); generateSchedule(b); return /needs more time/.test(a.scheduleNote) && b.scheduleNote === '' && on(b, 'zq0').length === 2; }));

  // ---- moving
  const mv = await ev(() => { const s = mk(3, { 0: 3 }); generateSchedule(s); const m0 = total(s, 'zq0'); return inPlan(s, () => { const r = moveTopicEx(s.id, 'zq0', D(2)); return { s: show(s), n: r.n, same: total(s, 'zq0') === m0 }; }); });
  check('moving a split topic keeps its days apart and shifts later topics', mv.s === '2:zq0 3:zq0 4:zq0 5:zq1 6:zq2' && mv.same, JSON.stringify(mv));
  const half = await ev(() => { const s = mk(2, { 0: 3 }); generateSchedule(s); const id = s.schedule[D(0)][0].id; s.schedule[D(0)].forEach(a => setDone(a, true)); return inPlan(s, () => { moveTopicEx(s.id, 'zq0', D(4)); return { s: show(s), kept: s.schedule[D(0)][0].id === id && s.schedule[D(0)][0].done }; }); });
  check('moving a half-finished topic leaves the finished day where it is', half.s === '0:zq0 4:zq0 5:zq0 6:zq1' && half.kept, JSON.stringify(half));
  const late = await ev(() => { const s = mk(2, { 0: 2 }); generateSchedule(s); const o = {}; Object.keys(s.schedule).forEach(d => { o[addDays(d, -2)] = s.schedule[d]; }); s.schedule = o; return inPlan(s, () => { const od = overdueTopics(s).length; moveToToday(s.id, 'zq0'); return { od, s: show(s) }; }); });
  check('missed days show as overdue, and Move to today spreads them from today', late.od === 1 && late.s === '0:zq0 1:zq0+zq1', JSON.stringify(late));
  const block = await ev(() => { const s = mk(1, { 0: 3 }, { endDate: D(4) }); generateSchedule(s); return inPlan(s, () => { const b = show(s), r = moveTopicEx(s.id, 'zq0', D(3)); return r.blocked && /last day/.test(r.msg) && show(s) === b; }); });
  check('a move that pushes the last day past the test date is refused', block);
  const mvr = await ev(() => { let seed = 11; const r = n => (seed = (seed * 1103515245 + 12345) % 2147483648) % n; const bad = [];
    for (let k = 0; k < 400; k++) { const n = 2 + r(5), days = {}; for (let i = 0; i < n; i++) if (r(2)) days[i] = 2 + r(6); const over = { topicsPerDay: 1 + r(2) }; if (r(3) === 0) over.offDays = [r(7), r(7)]; const s = mk(n, days, over); generateSchedule(s); if (r(2)) { const o = {}; Object.keys(s.schedule).forEach(d => { o[addDays(d, -2)] = s.schedule[d]; }); s.schedule = o; } const ids = Object.values(s.schedule).flat().map(a => a.id).sort().join(), nd = s.topics.map(t => on(s, t).length).join();
      inPlan(s, () => { moveTopicEx(s.id, s.topics[r(n)], D(r(15))); }); if (Object.values(s.schedule).flat().map(a => a.id).sort().join() !== ids) bad.push(k + ' lost a block'); if (s.topics.map(t => on(s, t).length).join() !== nd) bad.push(k + ' days merged ' + JSON.stringify(days)); } return bad; });
  check('400 random moves: no block lost and no split days pushed together', mvr.length === 0, mvr.slice(0, 5).join(' | ') + ' (' + mvr.length + ')');

  // ---- changing the number of days later
  const ch = await ev(() => { const out = []; for (const [a, b] of [[2, 1], [1, 3], [3, 2], [2, 7], [7, 1]]) { const s = mk(2, { 0: a }); generateSchedule(s); s.schedule[D(0)].forEach(x => { setDone(x, true); x.actualSec = 120; }); const w = s.schedule[D(0)].find(x => x.type === 'Watch'); w.video = { id: 'v1', title: 'T', durationSec: w.durationMin * 60 }; const sec = Object.values(s.schedule).flat().reduce((n, x) => n + (x.actualSec || 0), 0); metaOf(s, 'zq0').days = b; generateSchedule(s); const l = Object.values(s.schedule).flat().filter(x => x.topic === 'zq0'), w2 = l.find(x => x.type === 'Watch'); out.push([a, b, l.reduce((n, x) => n + (x.actualSec || 0), 0) === sec, w2.done && !!w2.video, total(s, 'zq0') === dayMinutes(topicPlan(s, 'zq0')), b > a ? l.filter(x => x.done).length > 0 : true].join()); } return out; });
  check('changing the days keeps finished work, recorded time and the video', ch.every(x => !/false/.test(x)), ch.join(' | '));
  check('finished practice stays finished when it is cut into parts', await ev(() => { const s = mk(1, {}); generateSchedule(s); s.schedule[D(0)].find(a => a.type === 'Practice').done = true; metaOf(s, 'zq0').days = 5; generateSchedule(s); const l = Object.values(s.schedule).flat().filter(a => a.type === 'Practice'); return l.length > 1 && l.every(a => a.done); }));
  check('a topic started on an earlier day keeps its remaining days', await ev(() => { const s = mk(2, { 0: 3 }); generateSchedule(s); const o = {}; Object.keys(s.schedule).forEach(d => { o[addDays(d, -1)] = s.schedule[d]; }); s.schedule = o; s.schedule[D(-1)].forEach(a => setDone(a, true)); const m = total(s, 'zq0'); metaOf(s, 'zq0').days = 1; generateSchedule(s); return total(s, 'zq0') === m && show(s) === '-1:zq0 0:zq0 1:zq0 2:zq1'; }));

  // ---- ticking
  const tick = await ev(() => { const s = mk(2, { 0: 2 }); generateSchedule(s); return inPlan(s, () => { const r = []; toggleTopicDay(s.id, 'zq0', D(0)); r.push(topicDone(s, 'zq0'), s.schedule[D(0)].every(a => a.done), s.schedule[D(1)].some(a => a.done)); toggleTopicDay(s.id, 'zq0', D(1)); r.push(topicDone(s, 'zq0')); toggleTopicDay(s.id, 'zq0', D(0)); r.push(topicDone(s, 'zq0'), s.schedule[D(1)].every(a => a.done)); return r.join(); }); });
  check('each day is ticked on its own, the last one completes the topic, unticking reopens it', tick === 'false,true,false,true,false,true', tick);
  const lock = await ev(() => { const keep = state.settings.masteryLock; state.settings.masteryLock = { on: true, pct: 80, pin: { s: 'x', h: 'x' } }; try { const s = mk(3, { 0: 2 }, { topicsPerDay: 3 }); generateSchedule(s); const order = show(s); return inPlan(s, () => { toggleTopicDay(s.id, 'zq1', D(1)); const a = s.schedule[D(1)].filter(x => x.topic === 'zq1').some(x => x.done); toggleTopicDay(s.id, 'zq0', D(0)); const b = s.schedule[D(0)].some(x => x.done); return { order, a, b }; }); } finally { if (keep === undefined) delete state.settings.masteryLock; else state.settings.masteryLock = keep; } });
  check('Mastery lock: the next topic waits for the last day, and no tick gets around the lock', lock.order === '0:zq0 1:zq0+zq1+zq2' && !lock.a && !lock.b, JSON.stringify(lock));
  check('account sync keeps both halves of a topic finished on two devices', await ev(() => { const s = mk(1, { 0: 2 }), c = x => JSON.parse(JSON.stringify(x)); generateSchedule(s); const B = { subjects: [s] }, L = c(B), R = c(B); L.subjects[0].schedule[D(0)].forEach(a => { a.done = true; }); R.subjects[0].schedule[D(1)].forEach(a => { a.done = true; }); const api = window.StudyHallSync; const m = api.mergeSubject ? api.mergeSubject(L.subjects[0], R.subjects[0], s, true) : null; if (!m) { const x = api.merge({ state: B, meta: { t: 1, s: {} } }, { state: L, meta: { t: 2, s: { [s.id]: 2 } } }, { state: R, meta: { t: 3, s: { [s.id]: 3 } } }); const q = (x.state || x).subjects[0]; return Object.values(q.schedule).flat().every(a => a.done) && q.topicMeta.zq0.days === 2; } return Object.values(m.schedule).flat().every(a => a.done); }));
  check('the calendar file has one event for each day', await ev(() => { const keep = state.subjects; const s = mk(1, { 0: 3 }); generateSchedule(s); state.subjects = [s]; const n = (buildICS().match(/BEGIN:VEVENT/g) || []).length; state.subjects = keep; return n === 3; }));

  // ---- the screens
  for (const [label, w, h] of [['desktop', 1000, 1200], ['tablet', 820, 1180], ['phone', 390, 844], ['small-phone', 320, 568]]) {
    const q = await qa.newPage('?flag=splitTopics:on', Q.fullState(), { viewport: { width: w, height: h }, hasTouch: w < 900 }); await qa.prime(q);
    const shot = async (n, el) => { if (shots) await (el ? q.locator(el).first() : q).screenshot(Object.assign({ path: path.join(shots, label + '-' + n + '.png') }, el ? {} : { fullPage: true })); };
    await q.evaluate(() => goEdit(state.subjects[0].id)); await q.selectOption('#days-2', '3');
    const ed = await q.evaluate(() => ({ opts: document.querySelectorAll('#days-2 option').length, fit: document.documentElement.scrollWidth <= innerWidth, h: document.getElementById('days-2').getBoundingClientRect().height, focus: document.activeElement.id })); await shot('editor');
    check(label + ': the editor offers 1 to 7 days and fits', ed.opts === 7 && ed.fit && ed.h >= 44, JSON.stringify(ed));
    await q.evaluate(() => savePlan());
    const r = await q.evaluate(() => { const s = state.subjects[0], d = Object.keys(s.schedule).sort().filter(x => s.schedule[x].some(a => baseTopic(a) === 'Photosynthesis')); openSubject(s.id); gotoDay(d[1]); const c = document.querySelector('[data-day="' + d[1] + '"] .tc'); return { n: d.length, text: c.innerText, box: c.querySelector('input.tc-chk').getAttribute('aria-label'), fit: document.documentElement.scrollWidth <= innerWidth }; }); await shot('schedule');
    check(label + ': the schedule card says which day it is', r.n === 3 && /Day 2 of 3/.test(r.text) && /Day 2 of 3 done/.test(r.box) && r.fit, JSON.stringify(r));
    const tp = await q.evaluate(() => { const s = state.subjects[0]; metaOf(s, 'Cells').days = 7; generateSchedule(s); openTopic(s.id, 'Cells', 'Practice'); const b = [...document.querySelectorAll('.a-Practice .parts button')]; b[1].click(); const on = document.querySelector('.a-Practice .parts [aria-pressed="true"]'); return { n: b.length, on: on.textContent, focus: document.activeElement === on, fit: document.documentElement.scrollWidth <= innerWidth }; }); await shot('topic');
    check(label + ': the topic page lets the student pick the part', tp.n > 1 && /Part 2/.test(tp.on) && tp.focus && tp.fit, JSON.stringify(tp));
    if (label === 'phone') { await q.evaluate(() => { generateSchedule(state.subjects[0]); save(); goToday(); go('dashboard'); }); await shot('today'); const d = await q.evaluate(() => document.querySelector('.todo').innerText); check('today shows the day number and only that day\'s time', /Day 1 of 7 · About 20 min/.test(d), d); }
    if (label === 'desktop') {
      await q.evaluate(() => goAdd()); await q.fill('#planName', 'Algebra'); await q.fill('#topicsInput', 'Factoring, Exponent rules'); await q.evaluate(() => ikStartReview()); await q.locator('.ik-edit').first().click(); await q.locator('.ik-days').first().selectOption('4'); await shot('review');
      const nm = await q.evaluate(() => document.querySelector('.ik-name').value); await q.evaluate(() => ikBuild()); await q.waitForTimeout(200);
      const n = await q.evaluate(nm => { const s = state.subjects.find(x => x.name === 'Algebra'); return s && [s.topicMeta[nm].days, Object.keys(s.schedule).filter(d => s.schedule[d].some(a => baseTopic(a) === nm)).length, Object.keys(JSON.parse(localStorage.getItem('studyHallDemo_v1')).subjects.find(x => x.name === 'Algebra').topicMeta).length].join(); }, nm);
      check('a new plan takes the days from the review step', /^4,4,/.test(n || ''), n);
    }
    await q.context().close();
  }
  check('no script errors', qa.errors.length === 0, qa.errors.join(' | '));
  await qa.stop(); t.done();
})().catch(e => { console.error(e); process.exit(1); });
