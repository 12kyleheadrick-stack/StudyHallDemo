#!/usr/bin/env node
// Study calendar (flag `studyCal`): picked days and hours in the plan editor, and how the schedule uses them.
// Run: NODE_PATH=$(npm root -g) node tests/calendar.e2e.js [index.html]
// Optional: CAL_SHOTS=<folder> also saves screenshots.
const path = require('path'); const Q = require('./lib/qa'); const t = Q.counter(); const check = t.ok;
(async () => {
  const qa = await Q.start(process.argv[2], { off: ['autoDays'] }); const shots = process.env.CAL_SHOTS;
  const p = await qa.newPage('', Q.fullState()); await qa.prime(p);
  // mk: a plan with n topics of the same length; per(): minutes per day; names(): topics per day
  await p.evaluate(() => {
    window.D = n => addDays(todayISO(), n);
    window.mk = (n, over) => Object.assign({ id: 'c' + Math.random(), name: 'C', cards: [], topics: Array.from({ length: n }, (_, i) => 'zq' + i), schedule: {}, endDate: '' }, over);
    window.days = s => Object.keys(s.schedule).sort().map(d => ({ d, n: topicsOnDay(s, d).length, m: dayMinutes(s.schedule[d]) }));
    window.one = dayMinutes(topicPlan(mk(1), 'zq0')); // minutes of one topic
  });
  const ev = (f, a) => p.evaluate(f, a);

  check('flag off: the calendar is not in the editor and picked days are ignored', await ev(() => {
    FLAG_DEFAULTS.studyCal = false; goAdd(); const hidden = !document.querySelector('.cal'); const a = mk(6), b = mk(6, { dayMins: { [D(3)]: 60 } }); generateSchedule(a); generateSchedule(b);
    return hidden && JSON.stringify(days(a)) === JSON.stringify(days(b)); }));
  await ev(() => { FLAG_DEFAULTS.studyCal = true; });
  check('flag on, nothing picked: the schedule is the same as before', await ev(() => { const a = mk(6, { topicsPerDay: 2 }), b = mk(6, { topicsPerDay: 2, dayMins: {} }); generateSchedule(b); FLAG_DEFAULTS.studyCal = false; generateSchedule(a); FLAG_DEFAULTS.studyCal = true; return JSON.stringify(days(a)) === JSON.stringify(days(b)) && a.scheduleNote === b.scheduleNote; }));
  const only = await ev(() => { const s = mk(3, { dayMins: { [D(1)]: one, [D(4)]: one, [D(9)]: one } }); generateSchedule(s); return { got: days(s).map(x => x.d), want: [D(1), D(4), D(9)], note: s.scheduleNote }; });
  check('topics go only on the picked days', only.got.join() === only.want.join() && only.note === '', JSON.stringify(only));
  const hrs = await ev(() => { const s = mk(4, { dayMins: { [D(0)]: one, [D(1)]: one * 3 } }); generateSchedule(s); return days(s).map(x => x.n).join(); });
  check('a day with more hours gets more topics', hrs === '1,3', hrs);
  const even = await ev(() => { const m = {}; for (let i = 0; i < 5; i++) m[D(i)] = one * 4; const s = mk(10, { dayMins: m }); generateSchedule(s); return days(s).map(x => x.n).join(); });
  check('spare time is shared evenly instead of filling the first days', even === '2,2,2,2,2', even);
  const cap = await ev(() => { let bad = 0, lost = 0; for (let n = 1; n < 25; n++) { const m = {}; for (let i = 0; i < 9; i++) m[D(i * 2)] = 60 + ((i * 7 + n) % 5) * 60; const s = mk(n, { dayMins: m }); generateSchedule(s); days(s).forEach(x => { if (m[x.d] && x.n > 1 && x.m > m[x.d] * 1.1) bad++; }); const order = []; Object.keys(s.schedule).sort().forEach(d => topicsOnDay(s, d).forEach(x => order.push(x.t))); if (order.join() !== s.topics.join()) lost++; } return { bad, lost }; });
  check('24 mixed plans: no day goes over its hours, no topic is lost and the order is kept', cap.bad === 0 && cap.lost === 0, JSON.stringify(cap));
  const over = await ev(() => { const s = mk(5, { dayMins: { [D(2)]: one * 2 } }); generateSchedule(s); return { d: days(s), note: s.scheduleNote, last: D(2) }; });
  check('topics that do not fit come after the last picked day, with a message', over.d[0].n === 2 && over.d.length === 4 && over.d.slice(1).every(x => x.d > over.last) && /^3 topics do not fit/.test(over.note), JSON.stringify(over));
  const late = await ev(() => { const s = mk(4, { endDate: D(3), dayMins: { [D(1)]: one, [D(3)]: one } }); generateSchedule(s); return s.scheduleNote; });
  check('the message says when topics fall after the test date', /Some topics fall after/.test(late) && !/already passed|finishes by/.test(late), late);
  const short = await ev(() => { const s = mk(1, { dayMins: { [D(0)]: 30 } }); generateSchedule(s); return { n: days(s)[0].n, d: days(s)[0].d === D(0), note: s.scheduleNote, one }; });
  check('a topic longer than the day is still placed there, with a message', short.n === 1 && short.d && /needs more time than you chose/.test(short.note), JSON.stringify(short));
  check('picked days win over weekly days off', await ev(() => { const s = mk(1, { offDays: [new Date(D(2) + 'T12:00:00Z').getUTCDay()], dayMins: { [D(2)]: 120 } }); generateSchedule(s); return days(s)[0].d === D(2); }));
  check('when every picked day has passed, the usual pace is used', await ev(() => { const s = mk(2, { dayMins: { [D(-3)]: 60, [D(-1)]: 60 } }); generateSchedule(s); return days(s).map(x => x.d).join() === [D(0), D(1)].join(); }));
  check('damaged saved values are ignored', await ev(() => { const s = mk(2, { dayMins: { nope: 60, '2027-13-45': 60, '2027-02-31': 60, '9999-12-31': 60, [D(2)]: 'x', [D(3)]: -5, [D(4)]: 99999 } }); generateSchedule(s); return days(s)[0].d === D(0) && !/NaN/.test(s.scheduleNote) && !/NaN|2027-02-31|9999/.test(Object.keys(s.schedule).join()); }));
  const fin = await ev(() => { const s = mk(3); generateSchedule(s); s.schedule[D(0)].forEach(a => { setDone(a, true); a.actualSec = 60; }); s.dayMins = { [D(1)]: one, [D(2)]: one }; generateSchedule(s); return { d: days(s).map(x => x.d + ':' + x.n).join(), want: [D(0), D(1), D(2)].map(d => d + ':1').join(), still: s.schedule[D(0)] && s.schedule[D(0)].every(a => a.done && a.actualSec === 60 && a.topic.includes('zq0')), note: s.scheduleNote }; });
  check('a topic finished today stays on today and uses none of the chosen hours', fin.d === fin.want && fin.still && fin.note === '', JSON.stringify(fin));
  const again = await ev(() => { const s = mk(6); s.dayMins = {}; for (let i = 0; i < 6; i++) s.dayMins[D(i)] = one; generateSchedule(s); const was = JSON.stringify(days(s)); s.schedule[D(0)].forEach(a => setDone(a, true)); generateSchedule(s); generateSchedule(s); return { was, now: JSON.stringify(days(s)), note: s.scheduleNote }; });
  check('saving again after finishing today\'s topic adds nothing to today', again.was === again.now && again.note === '', JSON.stringify(again));
  const roomy = await ev(() => { const s = mk(6, { dayMins: { [D(0)]: one * 3, [D(1)]: one, [D(2)]: one, [D(3)]: one } }); generateSchedule(s); const was = days(s).map(x => x.n).join(); s.schedule[D(0)].slice(0, topicPlan(s, 'zq0').length).forEach(a => setDone(a, true)); generateSchedule(s); return { was, now: days(s).map(x => x.n).join() }; });
  check('with hours left today, the rest of today is still used', roomy.was === '3,1,1,1' && roomy.now === roomy.was, JSON.stringify(roomy));
  const ahead = await ev(() => { const s = mk(4, { dayMins: { [D(0)]: one, [D(1)]: one, [D(2)]: one, [D(3)]: one } }); generateSchedule(s); s.schedule[D(1)].forEach(a => setDone(a, true)); generateSchedule(s); return days(s).map(x => x.n).join(); });
  check('a topic finished ahead of time leaves its hours free for the next one', ahead === '1,2,1', ahead);
  const spare = await ev(() => [[6, 6, 2.4], [6, 3, 4.8], [7, 3, 3.5]].map(([n, k, x]) => { const s = mk(n, { dayMins: {} }); for (let i = 0; i < k; i++) s.dayMins[D(i)] = Math.round(one * x); generateSchedule(s); const was = days(s).map(x => x.n).join(); s.schedule[D(0)].forEach(a => setDone(a, true)); generateSchedule(s); const now = days(s).map(x => x.n).join(); generateSchedule(s); return { was, now, again: days(s).map(x => x.n).join() }; }));
  check('with spare hours, saving after finishing today\'s work leaves the plan alone', spare.every(x => x.was === x.now && x.was === x.again), JSON.stringify(spare));
  // "Spread over my remaining days" (flag spreadMissed) follows the picked days and their hours
  const missed = (n, over, back) => ev(([n, over, back]) => { const s = mk(n); generateSchedule(s); const o = {}; Object.keys(s.schedule).forEach(d => { o[addDays(d, -back)] = s.schedule[d]; }); s.schedule = o; const m = {}; Object.keys(over).forEach(k => { m[D(+k)] = Math.round(one * over[k]); }); s.dayMins = m; const w = s.schedule[D(-back)].find(a => a.type === 'Watch'); setDone(w, true); w.actualSec = 600; const all = () => Object.values(s.schedule).flat().map(a => a.id).sort().join(), ids = all(); const r = spreadPlan(s); const at = {}; Object.keys(s.schedule).sort().filter(d => d >= todayISO()).forEach(d => { at[dayGap(d, todayISO())] = [...new Set(s.schedule[d].map(baseTopic))].join('+'); }); return { at, msg: r.msg, note: s.scheduleNote, kept: all() === ids && s.schedule[D(-back)].some(a => a === w && a.done && a.actualSec === 600), due: overdueTopics(s).length }; }, [n, over, back]);
  let sp = await missed(4, { 2: 1, 5: 2, 6: 1 }, 3); check('spread: missed work goes only on the picked days, within their hours, in plan order', JSON.stringify(sp.at) === JSON.stringify({ 2: 'zq0', 5: 'zq1+zq2', 6: 'zq3' }) && sp.kept && sp.due === 0 && /days you picked/.test(sp.msg), JSON.stringify(sp));
  sp = await missed(5, { 1: 1, 3: 1 }, 5); check('spread: what does not fit the hours comes after the last picked day, and the student is told', JSON.stringify(sp.at) === JSON.stringify({ 1: 'zq0', 3: 'zq1', 4: 'zq2', 5: 'zq3', 6: 'zq4' }) && sp.kept && /3 topics do not fit in the hours you chose/.test(sp.msg) && /do not fit/.test(sp.note), JSON.stringify(sp));
  sp = await missed(3, { '-3': 1, '-2': 1 }, 3); check('spread: with every picked day in the past, the usual pace is used', JSON.stringify(sp.at) === JSON.stringify({ 0: 'zq0', 1: 'zq1', 2: 'zq2' }) && sp.kept, JSON.stringify(sp));
  sp = await ev(() => { const s = mk(12, { endDate: D(11) }); generateSchedule(s); const o = {}; Object.keys(s.schedule).forEach(d => { o[addDays(d, -3)] = s.schedule[d]; }); s.schedule = o; s.dayMins = { [D(-3)]: one, [D(-2)]: one, [D(2)]: one, [D(3)]: one }; const r = spreadPlan(s); const last = Object.keys(s.schedule).sort().pop(), a = JSON.stringify(days(s)); generateSchedule(s); return { last, end: s.endDate, msg: r.msg, same: a === JSON.stringify(days(s)) }; });
  check('spread: with days left before the due date, nothing goes after it, and the pace is raised as when saving', sp.last <= sp.end && /do not fit in the hours you chose.*Pace raised to 2 topics per day/.test(sp.msg) && sp.same, JSON.stringify(sp));
  sp = await ev(() => { const s = mk(14, { topicsPerDay: 7 }); generateSchedule(s); const o = {}; Object.keys(s.schedule).forEach(d => { o[addDays(d, -2)] = s.schedule[d]; }); s.schedule = o; s.dayMins = { [D(1)]: one }; s.endDate = D(-1); return spreadPlan(s).msg; });
  check('spread: a passed due date and a very full day are both mentioned', /has passed/.test(sp) && /too much/.test(sp), sp);
  sp = await ev(() => { const s = mk(9); generateSchedule(s); const o = {}; Object.keys(s.schedule).forEach(d => { o[addDays(d, -1)] = s.schedule[d]; }); s.schedule = o; s.dayMins = { [D(1)]: 480, [D(2)]: 120 }; return spreadPlan(s).msg; });
  check('spread: a day within the hours the student chose is never called too much', /spread over the days you picked/.test(sp) && !/too much/.test(sp), sp);
  const overrun = await ev(() => { const s = mk(8, { dayMins: { [D(0)]: 20 } }); for (let i = 1; i <= 5; i++) s.dayMins[D(i)] = 120; generateSchedule(s); const was = days(s).map(x => x.n).join(); s.schedule[D(0)].forEach(a => setDone(a, true)); generateSchedule(s); return [was, days(s).map(x => x.n).join()]; });
  check('finishing a day that ran over its hours and saving changes nothing else', overrun[0] === overrun[1], JSON.stringify(overrun));
  const keep = await ev(() => { const s = mk(4); generateSchedule(s); const d = D(0); s.schedule[d][0].done = true; s.schedule[d][0].actualSec = 300; const id = s.schedule[d][0].id; s.dayMins = { [D(2)]: 600 }; generateSchedule(s); const a = Object.values(s.schedule).flat().find(x => x.id === id); return !!a && a.done && a.actualSec === 300 && a.topic === 'zq0'; });
  check('finished work and recorded time survive a change of days', keep);
  const mv = await ev(() => { const s = mk(4, { dayMins: { [D(0)]: one, [D(5)]: one, [D(6)]: one, [D(12)]: one, [D(13)]: one, [D(14)]: one } }); generateSchedule(s); state.subjects.push(s); const r = moveTopicEx(s.id, 'zq0', D(5)); const out = days(s).map(x => x.d + ':' + x.n).join(); state.subjects.pop(); return { out, want: [D(5), D(6), D(12), D(13)].map(d => d + ':1').join(), r }; });
  check('moving a topic shifts later ones to the next picked days without piling up', mv.out === mv.want, JSON.stringify(mv));
  check('spaced review only comes back on picked days', await ev(() => { const s = mk(1, { dayMins: { [D(0)]: one, [D(4)]: 60, [D(6)]: 60 } }); generateSchedule(s); return recallFor(s, D(1)).length === 0 && recallFor(s, D(4)).length === 1; }));

  // ---- the editor, used the way a student does
  for (const [label, size] of [['desktop', [1000, 1200]], ['tablet', [820, 1180]], ['phone', [390, 844]], ['small phone', [320, 568]]]) {
    const q = await qa.newPage('?flag=studyCal:on', Q.fullState(), { viewport: { width: size[0], height: size[1] }, hasTouch: size[0] < 900 }); await qa.prime(q);
    await q.evaluate(() => { const s = state.subjects[0]; s.endDate = addDays(todayISO(), 40); goEdit(s.id); });
    await q.fill('#topicsInput', 'typed but not added'); await q.click('.cal summary'); await q.click('#calNext');
    const ids = await q.evaluate(() => [...document.querySelectorAll('.cal-day:not([disabled])')].map(b => b.id).slice(7, 12));
    await q.click('#' + ids[0]); await q.selectOption('#calHours', '180'); await q.click('#' + ids[2]); await q.click('#' + ids[4]); await q.click('#' + ids[4]);
    const st = await q.evaluate(ids => ({ a: ids.map(i => document.getElementById(i).getAttribute('aria-pressed')).join(), sum: document.getElementById('calSum').textContent, note: document.getElementById('calNote').textContent, typed: document.getElementById('topicsInput').value, focus: document.activeElement.id, lab: document.getElementById(ids[0]).getAttribute('aria-label'), wide: document.documentElement.scrollWidth <= innerWidth, small: Math.min(...[...document.querySelectorAll('.cal-day')].map(b => b.getBoundingClientRect().height)) }), ids);
    check(label + ': tapping adds and removes days, hours carry to the next day, typed topics stay', st.a === 'true,false,true,false,false' && /^2 days, 6 h/.test(st.sum) && st.typed === 'typed but not added' && st.focus === ids[4] && /3 h/.test(st.lab) && st.note.length > 0, JSON.stringify(st));
    check(label + ': the calendar fits the screen and days are at least 44px tall', st.wide && st.small >= 44, JSON.stringify(st));
    if (shots) await q.locator('.cal').screenshot({ path: path.join(shots, label.replace(' ', '-') + '.png') });
    if (label === 'desktop') {
      await q.evaluate(() => { document.getElementById('topicsInput').value = ''; savePlan(); });
      const sv = await q.evaluate(ids => { const s = state.subjects[0]; const raw = JSON.parse(localStorage.getItem('studyHallDemo_v1')).subjects[0]; goEdit(s.id); return { saved: JSON.stringify(raw.dayMins), draft: Object.keys(draft.dayMins).join(), want: ids[0].slice(4) + ',' + ids[2].slice(4), pace: paceOf(s) }; }, ids);
      check('saving keeps the days, and opening the plan again shows them', sv.draft === sv.want && sv.saved.includes('180') && /2 days picked/.test(sv.pace), JSON.stringify(sv));
      await q.evaluate(() => { draft.calOpen = true; render(); }); await q.click('text=Clear all days'); await q.evaluate(() => savePlan());
      check('clearing every day returns the plan to its usual pace', await q.evaluate(() => state.subjects[0].dayMins === undefined));
    }
    await q.context().close();
  }
  { // a new plan, from the form to the built schedule
    const q = await qa.newPage('?flag=studyCal:on', Q.fullState()); await q.evaluate(() => goAdd());
    await q.fill('#planName', 'Algebra'); await q.fill('#topicsInput', 'Factoring, Exponent rules, Quadratic formula'); await q.click('.cal summary'); await q.click('#calNext');
    const d = await q.evaluate(() => document.querySelectorAll('.cal-day')[9].id); await q.focus('#' + d); await q.keyboard.press('Enter'); await q.selectOption('#calHours', '480');
    if (shots) await q.screenshot({ path: path.join(shots, 'new-plan.png'), fullPage: true });
    await q.evaluate(() => ikStartReview()); await q.waitForTimeout(300);
    if (shots) await q.screenshot({ path: path.join(shots, 'review.png'), fullPage: true });
    check('an unfinished new plan remembers its picked days', await q.evaluate(() => JSON.stringify(localStorage).includes('dayMins')));
    await q.evaluate(() => ikBuild()); await q.waitForTimeout(300);
    const r = await q.evaluate(() => { const s = state.subjects.find(x => x.name === 'Algebra'); return s && { days: Object.keys(s.schedule).filter(k => s.schedule[k].length), n: s.topics.length }; });
    check('a new plan is built on the picked day (keyboard only)', !!r && r.n === 3 && r.days.join() === d.slice(4), JSON.stringify(r) + d);
    await q.context().close();
  }
  check('no script errors', qa.errors.length === 0, qa.errors.join(' | '));
  await qa.stop(); t.done();
})().catch(e => { console.error(e); process.exit(1); });
