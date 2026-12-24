#!/usr/bin/env node
// Days that fill themselves (flag `autoDays`): topics first, then the schedule choices, then days made from the work.
// Run: NODE_PATH=$(npm root -g) node tests/autodays.e2e.js [index.html]
// Optional: AUTO_SHOTS=<folder> also saves screenshots.
const path = require('path'); const Q = require('./lib/qa'); const t = Q.counter(); const check = t.ok; const axeSrc = require('fs').readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
(async () => {
  const qa = await Q.start(process.argv[2]); const shots = process.env.AUTO_SHOTS;
  const p = await qa.newPage('', Q.fullState()); await qa.prime(p); const ev = (f, a) => p.evaluate(f, a);
  await ev(() => {
    window.D = n => addDays(todayISO(), n);
    window.mk = (n, lv, over) => { const s = Object.assign({ id: 'p' + Math.random(), name: 'C', cards: [], topics: Array.from({ length: n }, (_, i) => 'zq' + i), topicMeta: {}, schedule: {}, endDate: '', topicsPerDay: 1, autoFill: true }, over); Object.keys(lv || {}).forEach(i => { metaOf(s, s.topics[i]).difficulty = lv[i]; }); return s; };
    window.on = (s, t) => Object.keys(s.schedule).sort().filter(d => s.schedule[d].some(a => baseTopic(a) === t));
    window.show = s => Object.keys(s.schedule).sort().map(d => dayGap(d, todayISO()) + ':' + topicsOnDay(s, d).map(x => x.t).join('+')).join(' ');
    window.total = (s, t) => Object.values(s.schedule).flat().filter(a => baseTopic(a) === t).reduce((n, a) => n + a.durationMin, 0);
    window.days = s => JSON.stringify(Object.keys(s.schedule).sort().filter(d => s.schedule[d].length).map(d => [d, s.schedule[d].map(a => [a.id, a.type, a.durationMin, a.part || 0, !!a.done])]));
    window.rnd = seed => { let x = seed >>> 0; return n => { x = (x + 0x6D2B79F5) >>> 0; let v = Math.imul(x ^ (x >>> 15), 1 | x); v = (v + Math.imul(v ^ (v >>> 7), 61 | v)) ^ v; return Math.floor(((v ^ (v >>> 14)) >>> 0) / 4294967296 * n); }; }; // mulberry32
  });

  check('the flag is off for everyone', await ev(() => FLAG_DEFAULTS.autoDays === false));
  check('flag off: the field changes nothing', await ev(() => { const a = mk(6, { 2: 'Hard' }, { topicsPerDay: 2 }), b = mk(6, { 2: 'Hard' }, { topicsPerDay: 2, autoFill: undefined }); generateSchedule(a); generateSchedule(b); const f = s => JSON.stringify([s.schedule, s.scheduleNote]).replace(/"id":"[^"]*"/g, ''); return f(a) === f(b); }));
  const plain = await ev(() => { const bad = [], f = s => JSON.stringify([s.schedule, s.scheduleNote, s.topicMeta]).replace(/"id":"[^"]*"/g, ''); const r = rnd(5);
    for (let k = 0; k < 300; k++) { const n = 1 + r(9), over = { autoFill: undefined, topicsPerDay: 1 + r(3), endDate: r(2) ? D(r(20)) : '', offDays: r(3) ? [] : [r(7)] }; const lv = { [r(n)]: 'Hard' }, a = mk(n, lv, over), b = mk(n, lv, over); if (r(2)) { metaOf(a, 'zq0').days = 3; metaOf(b, 'zq0').days = 3; } if (r(4) === 0) { a.dayMins = { [D(1)]: 90, [D(3)]: 60 }; b.dayMins = { ...a.dayMins }; }
      FLAG_DEFAULTS.autoDays = false; generateSchedule(a); generateSchedule(a); FLAG_DEFAULTS.autoDays = true; generateSchedule(b); generateSchedule(b); FLAG_DEFAULTS.autoDays = false; if (f(a) !== f(b)) bad.push(k); }
    return bad; });
  check('300 plans that choose their own topics per day are planned the same with the flag on', plain.length === 0, plain.slice(0, 5).join());
  await ev(() => { FLAG_DEFAULTS.autoDays = true; });
  const base = await ev(() => { const s = mk(4, { 1: 'Hard' }); generateSchedule(s); return { s: show(s), hard: total(s, 'zq1'), normal: total(s, 'zq0') }; });
  check('no test date: a normal topic takes a day, a hard one gets more time and a second day', base.s === '0:zq0 1:zq1 2:zq1 3:zq2 4:zq3' && base.hard > base.normal, JSON.stringify(base));
  const tight = await ev(() => { const s = mk(9, { 1: 'Hard', 5: 'Easy' }, { endDate: D(5) }); generateSchedule(s); const m = Object.values(s.schedule).map(l => l.reduce((n, a) => n + a.durationMin, 0)); return { s: show(s), max: Math.max(...m), min: Math.min(...m), last: Object.keys(s.schedule).sort().pop() < D(4), note: s.scheduleNote }; });
  check('a close test date: topics share days, the review day stays free and the note says how long a day gets', tight.last && /To finish by .*go up to about .*stays free for review/.test(tight.note), JSON.stringify(tight));
  check('due today: everything is planned today and the note says there is no review day', await ev(() => { const s = mk(3, {}, { endDate: D(0) }); generateSchedule(s); return show(s) === '0:zq0+zq1+zq2' && /no day left to keep free/.test(s.scheduleNote); }));

  const rand = await ev(() => {
    const bad = [], r = rnd(11), names = ['Mitosis', 'Photosynthesis', 'Factoring', 'Stamp Act'];
    for (let k = 0; k < 600; k++) {
      const n = 1 + r(14), lv = {}; for (let i = 0; i < n; i++) lv[i] = ['Easy', 'Moderate', 'Hard'][r(3)];
      const over = { endDate: r(3) ? D(r(30)) : '', offDays: r(2) ? [r(7), r(7)] : [], learnBalance: ['Balanced', 'Mostly Videos', 'Mostly Practice'][r(3)], reviewAmount: ['Light', 'Moderate', 'Heavy'][r(3)] };
      if (r(4) === 0) { over.dayMins = {}; for (let i = 0; i < 1 + r(8); i++) over.dayMins[D(r(20))] = 30 + 30 * r(6); }
      const s = mk(n, lv, over); if (r(3) === 0) { s.topics[0] = names[r(4)]; delete s.topicMeta.zq0; } if (r(4) === 0) metaOf(s, s.topics[n - 1]).days = 2 + r(4);
      generateSchedule(s); const at = k + ' ';
      s.topics.forEach(t => { const w = topicPlan(s, t); if (total(s, t) !== dayMinutes(w)) bad.push(at + t + ' minutes ' + total(s, t) + '/' + dayMinutes(w)); if (on(s, t).length > 7) bad.push(at + 'over 7 days'); });
      let last = ''; s.topics.forEach(t => { const f = on(s, t)[0] || ''; if (f < last) bad.push(at + 'order'); last = f; });
      const ids = Object.values(s.schedule).flat().map(a => a.id); if (new Set(ids).size !== ids.length) bad.push(at + 'ids');
      Object.keys(s.schedule).forEach(d => { if (d < todayISO()) bad.push(at + 'past'); if (s.schedule[d].length && !studyDay(s, d)) bad.push(at + 'day off ' + d); });
      if (!over.dayMins && s.endDate) { const ld = learnDays(s, todayISO(), s.endDate), end = Object.keys(s.schedule).filter(d => s.schedule[d].length).sort().pop(), own = Math.max(1, ownDays(s, s.topics[n - 1])); if (ld.days.length >= own && end > ld.days[ld.days.length - 1]) bad.push(at + 'late ' + end + ' ' + ld.days[ld.days.length - 1]); }
      const a = days(s); s.fillKey = ''; generateSchedule(s); if (days(s) !== a) bad.push(at + 'again');
    } return bad; });
  check('600 random plans: no minutes lost, order kept, days off kept, done before the review day, planning again changes nothing', rand.length === 0, rand.slice(0, 6).join(' | ') + ' (' + rand.length + ')');

  const prog = await ev(() => {
    const bad = [], r = rnd(23), snap = s => { const o = {}; Object.keys(s.schedule).forEach(d => s.schedule[d].forEach(a => { if (a.done || a.actualSec || a.correct) o[a.id] = [baseTopic(a), a.type, !!a.done, a.actualSec || 0, a.correct ? JSON.stringify([a.correct, a.mFirst, a.practiceSet]) : '']; })); return o; };
    for (let k = 0; k < 500; k++) {
      const n = 2 + r(8), lv = {}; for (let i = 0; i < n; i++) lv[i] = ['Moderate', 'Hard'][r(2)];
      const s = mk(n, lv, { endDate: r(2) ? D(4 + r(14)) : '', offDays: r(3) ? [] : [r(7)] }); generateSchedule(s);
      const back = r(4); if (back) { const o = {}; Object.keys(s.schedule).forEach(d => { o[addDays(d, -back)] = s.schedule[d]; }); s.schedule = o; }
      Object.values(s.schedule).flat().forEach(a => { const q = r(5); if (q === 0) { a.done = true; a.doneAt = todayISO(); a.actualSec = 60 + r(900); } else if (q === 1) a.actualSec = 60 + r(900); else if (q === 2 && a.type === 'Practice') { a.started = true; a.correct = { 0: true, 1: true }; a.mFirst = { 0: 1 }; a.tag = a.id; } if (a.type === 'Watch' && r(8) === 0) a.video = { id: 'x', durationSec: 60 * (20 + r(90)) }; });
      const was = snap(s), past = JSON.stringify(Object.keys(s.schedule).filter(d => d < todayISO()).sort().map(d => s.schedule[d])), sec = Object.values(s.schedule).flat().reduce((m, a) => m + (a.actualSec || 0), 0), at = k + ' ';
      const how = r(5); if (how === 4) { s.difficulty = 'Easy'; s.topicMeta = Object.fromEntries(Object.entries(s.topicMeta).map(([t, m]) => [t, { ...m, difficulty: 'Easy' }])); s.reviewAmount = 'Light'; } else if (how === 0) s.endDate = D(3 + r(10)); else if (how === 1) { s.topics.push('new'); } else if (how === 2) s.offDays = [r(7)]; else metaOf(s, s.topics[r(n)]).difficulty = 'Hard';
      generateSchedule(s); const now = snap(s);
      if (JSON.stringify(Object.keys(s.schedule).filter(d => d < todayISO()).sort().map(d => s.schedule[d])) !== past) bad.push(at + 'past changed');
      if (Object.values(s.schedule).flat().reduce((m, a) => m + (a.actualSec || 0), 0) !== sec) bad.push(at + 'time');
      Object.keys(was).forEach(id => { if (was[id][2] && (!now[id] || now[id].slice(0, 3).join() !== was[id].slice(0, 3).join())) bad.push(at + 'finished work ' + was[id].join()); });
      Object.keys(was).forEach(id => { if (was[id][4] && (!now[id] || now[id][4] !== was[id][4])) bad.push(at + 'answers ' + was[id].join()); });
      s.topics.forEach(t => { if (!on(s, t).length) bad.push(at + 'topic without days ' + t); });
      const a = days(s); s.fillKey = ''; generateSchedule(s); const b = days(s); const byId = o => JSON.stringify(Object.entries(o).sort()); /* days may shift, so the order may too */ if (byId(snap(s)) !== byId(now)) bad.push(at + 'progress on second save');
    } return bad; });
  check('500 plans changed halfway: past days, finished work, answers and recorded time all stay', prog.length === 0, prog.slice(0, 6).join(' | ') + ' (' + prog.length + ')');

  /* found by independent QA */
  const kept = await ev(() => { const out = {}, two = () => { const s = mk(2, {}, { difficulty: 'Hard' }); generateSchedule(s); const b = topicBlocks(s, 'zq0').Practice; b[1].a.started = true; b[1].a.correct = { 0: true, 1: true }; return s; }, ans = s => Object.values(s.schedule).flat().filter(a => a.correct && Object.keys(a.correct).length === 2 && a.practiceSet === 1).length;
    let s = two(); out.before = topicBlocks(s, 'zq0').Practice.length; s.difficulty = 'Easy'; generateSchedule(s); out.easier = ans(s);
    s = two(); topicBlocks(s, 'zq0').Watch[0].a.video = { id: 'v', durationSec: 5400 }; s.endDate = D(9); generateSchedule(s); out.video = ans(s);
    s = two(); topicBlocks(s, 'zq0').Practice[0].a.correct = { 0: true }; FLAG_DEFAULTS.autoDays = false; generateSchedule(s); FLAG_DEFAULTS.autoDays = true; out.rollback = ans(s); out.both = Object.values(s.schedule).flat().filter(a => a.correct).length; out.key = s.fillKey; return out; });
  check('answers of a second practice part stay: easier topic, long video, and rollback', kept.before === 2 && kept.easier === 1 && kept.video === 1 && kept.rollback === 1 && kept.both === 2 && kept.key === undefined, JSON.stringify(kept));
  const merged = await ev(() => { const run = parts => { const s = mk(2, { 0: 'Hard' }); generateSchedule(s); const p = topicBlocks(s, 'zq0').Practice; Object.assign(p[1].a, { actualSec: 600, started: true, correct: { 0: true, 1: true } }); p[0].a.done = true; delete p[0].a.part; delete p[0].a.parts; if (!parts) Object.values(s.schedule).flat().forEach(a => { delete a.sd; delete a.part; delete a.parts; }); const id = p[1].a.id, one = () => { const b = Object.values(s.schedule).flat().filter(a => a.id === id); return b.length === 1 && b[0].actualSec === 600 && Object.keys(b[0].correct).length === 2; }; s.endDate = D(9); generateSchedule(s); const a = one(), d = days(s); s.fillKey = ''; generateSchedule(s); return a && one() && days(s) === d; }; return [run(true), run(false)].join(); });
  check('after a merge with an older version, an answered part next to a finished whole practice keeps its answers and time', merged === 'true,true', merged);
  const late = await ev(() => { const s = mk(2, { 0: 'Hard' }); generateSchedule(s); const [a, b] = on(s, 'zq0'), o = { [D(-1)]: s.schedule[a], [D(2)]: s.schedule[b], [D(3)]: s.schedule[on(s, 'zq1')[0]] }; s.schedule = o; o[D(-1)].forEach(x => { x.done = true; }); const ids = o[D(2)].map(x => x.id).join(), past = JSON.stringify(o[D(-1)]); s.endDate = D(1); generateSchedule(s); return [on(s, 'zq0').slice(-1)[0] === D(0), s.schedule[D(0)].filter(x => baseTopic(x) === 'zq0').map(x => x.id).join() === ids, JSON.stringify(s.schedule[D(-1)]) === past].join(); });
  check('a topic begun yesterday comes forward when the test does, with the same blocks', late === 'true,true,true', late);
  const near = await ev(() => { const s = mk(1, { 0: 'Hard' }); generateSchedule(s); const n = on(s, 'zq0').length; Object.values(s.schedule).flat().find(a => a.type === 'Watch').done = true; s.endDate = D(0); generateSchedule(s); const a = days(s); s.fillKey = ''; generateSchedule(s); const f = mk(4, { 0: 'Hard', 1: 'Hard', 2: 'Hard', 3: 'Hard' }); generateSchedule(f); f.topics.forEach(t => { topicBlocks(f, t).Watch[0].a.actualSec = 30; }); f.endDate = D(2); generateSchedule(f); return { n, s: show(s), same: a === days(s), f: show(f), sec: Object.values(f.schedule).flat().reduce((m, x) => m + (x.actualSec || 0), 0) }; });
  check('a started topic on two days still finishes before the test, and the review day stays free', near.n === 2 && near.s === '0:zq0' && near.same && !/1:/.test(near.f) && near.sec === 120, JSON.stringify(near));

  const spread = await ev(() => {
    const bad = [], r = rnd(31); let used = 0;
    for (let k = 0; k < 400; k++) {
      const n = 2 + r(8), lv = {}; for (let i = 0; i < n; i++) lv[i] = ['Easy', 'Moderate', 'Hard'][r(3)];
      const s = mk(n, lv, { endDate: r(3) ? D(r(12)) : '', offDays: r(3) ? [] : [r(7)] }); s.endDate = s.endDate && addDays(s.endDate, 4); generateSchedule(s); if (s.endDate) s.endDate = addDays(s.endDate, -4); const o = {}; Object.keys(s.schedule).forEach(d => { o[addDays(d, -3)] = s.schedule[d]; }); s.schedule = o;
      Object.values(s.schedule).flat().forEach(a => { if (r(4) === 0) { a.done = true; a.doneAt = todayISO(); a.actualSec = 50; } }); const min = s.topics.map(t => total(s, t)).join(), fin = m => JSON.stringify(Object.keys(m).sort().map(d => [d, m[d].filter(a => a.done)]).filter(x => x[1].length)), doneAt = fin(o); if (!overdueTopics(s).length) continue;
      const res = spreadPlan(s), at = k + ' '; const room = (s.endDate && s.endDate >= todayISO() ? learnDays(s, todayISO(), s.endDate).days.length : 1); if (!res.moved) { if (room) bad.push(at + 'nothing moved'); continue; } used++;
      if (s.topics.map(t => total(s, t)).join() !== min) bad.push(at + 'minutes'); if (fin(s.schedule) !== doneAt) bad.push(at + 'finished moved');
      if (overdueTopics(s).length) bad.push(at + 'still overdue'); if (/topics? a day|per day/.test(res.msg)) bad.push(at + res.msg);
      const ld = s.endDate && s.endDate >= todayISO() ? learnDays(s, todayISO(), s.endDate) : null, end = Object.keys(s.schedule).filter(d => s.schedule[d].some(a => !a.done)).sort().pop(); if (ld && ld.days.length && end > ld.days[ld.days.length - 1]) bad.push(at + 'late');
    } if (used < 150) bad.push('only ' + used + ' cases moved work'); return bad; });
  check('400 plans with missed days spread again: nothing lost, finished work stays, done before the review day', spread.length === 0, spread.slice(0, 6).join(' | ') + ' (' + spread.length + ')');
  const sure = await ev(() => { const s = mk(4, { 0: 'Hard' }, { endDate: D(12) }); generateSchedule(s); const o = {}; Object.keys(s.schedule).forEach(d => { o[addDays(d, -3)] = s.schedule[d]; }); s.schedule = o; const r = spreadPlan(s); return { moved: r.moved, n: r.n, late: overdueTopics(s).length, past: Object.keys(s.schedule).some(d => d < D(0) && s.schedule[d].length) }; });
  check('missed work that fits is always moved', sure.moved && sure.n >= 3 && !sure.late && !sure.past, JSON.stringify(sure));
  const fixed = await ev(() => { const bad = [], r = rnd(77), fin = s => JSON.stringify(Object.keys(s.schedule).sort().map(d => [d, s.schedule[d].filter(a => a.done).map(a => [a.id, a.type, a.durationMin, a.actualSec]).sort()]).filter(x => x[1].length));
    for (let k = 0; k < 400; k++) { const n = 2 + r(5), lv = {}; for (let i = 0; i < n; i++) lv[i] = ['Easy', 'Moderate', 'Hard'][r(3)]; const s = mk(n, lv, { endDate: r(2) ? D(6 + r(9)) : '' }); generateSchedule(s); Object.values(s.schedule).flat().forEach(a => { if (r(3) === 0) { a.done = true; a.doneAt = todayISO(); a.actualSec = 60; } });
      const was = fin(s); [() => { s.topics.push('new' + k); metaOf(s, 'new' + k).priority = 'High'; }, () => { s.offDays = [new Date(D(0) + 'T12:00:00').getDay()]; }, () => { s.difficulty = 'Hard'; }, () => { s.dayMins = { [D(2)]: 60, [D(4)]: 90 }; }][r(4)](); generateSchedule(s); if (fin(s) !== was) bad.push(k); generateSchedule(s); if (fin(s) !== was) bad.push(k + ' again'); }
    return bad; });
  check('400 plans changed after some work is done: every finished block keeps its day, minutes and time', fixed.length === 0, fixed.slice(0, 8).join() + ' (' + fixed.length + ')');
  const own = await ev(() => { const s = mk(2, {}, { endDate: D(12) }); metaOf(s, 'zq0').days = 3; generateSchedule(s); const o = {}; Object.keys(s.schedule).forEach(d => { o[addDays(d, -4)] = s.schedule[d]; }); s.schedule = o; s.endDate = D(3); spreadPlan(s); return { days: on(s, 'zq0').length, cut: s.topicMeta.zq0.cut !== undefined }; });
  check('days the student chose stay apart when missed work is spread, even with too few days left', own.days === 3 && own.cut, JSON.stringify(own));
  const uneven = await ev(() => { const s = mk(2, {}, { dayMins: { [D(1)]: 30, [D(2)]: 180 } }); generateSchedule(s); return { days: Object.keys(s.schedule).filter(d => s.schedule[d].length).sort().map(d => dayGap(d, todayISO())).join(), second: on(s, 'zq1').length }; });
  check('picked days of very different length: what fits stays inside them, the second topic whole on the long day', uneven.days === '1,2' && uneven.second === 1, JSON.stringify(uneven));
  check('Mastery lock: the next topic waits for the last day of a hard one', await ev(() => { const keep = state.settings.masteryLock; state.settings.masteryLock = { on: true, pct: 80, pin: { s: 'x', h: 'y' } }; const s = mk(4, { 0: 'Hard' }, { endDate: D(5) }); generateSchedule(s); const lock = MAS.active(), ok = on(s, 'zq1')[0] >= on(s, 'zq0').slice(-1)[0]; state.settings.masteryLock = keep; return lock && ok; }));
  check('picked days: a topic longer than the hours is divided, and only picked days are used', await ev(() => { const s = mk(3, {}, { dayMins: { [D(1)]: 30, [D(2)]: 30, [D(4)]: 30, [D(5)]: 30, [D(7)]: 30, [D(8)]: 30 } }); generateSchedule(s); return Object.keys(s.schedule).filter(d => s.schedule[d].length).every(d => pickedDays(s).map[d]) && s.topics.every(t => on(s, t).length === 2); }));

  /* ---- editor: older plans keep their own pace until the student asks ---- */
  const old = await ev(() => { const s = mk(4, { 0: 'Hard' }, { id: 'old', name: 'Old', autoFill: undefined, topicsPerDay: 2 }); generateSchedule(s); state.subjects.push(s); save(); goEdit('old'); draft.moreOpen = true; render(); return { d: days(s), box: document.querySelector('#autoFill')?.checked, tpd: !!document.querySelector('[data-k="topicsPerDay"]'), text: document.querySelector('#autoFill')?.closest('details').innerText }; });
  check('Edit plan, older plan: a tick box, unticked, instead of topics per day', old.box === false && !old.tpd && /2 topics on a study day/.test(old.text), JSON.stringify(old.text));
  check('saving an older plan without ticking keeps every day and adds no field', await ev(() => { draft.name = 'Old plan'; savePlan(); const s = state.subjects.find(x => x.id === 'old'); window.oldDays = days(s); return s.name === 'Old plan' && s.autoFill === undefined && s.fillKey === undefined && s.topicsPerDay === 2; }) && old.d === await ev(() => window.oldDays));
  check('ticking it and saving fills the days, and finished work stays', await ev(() => { const s = state.subjects.find(x => x.id === 'old'); const a = s.schedule[D(0)][0]; a.done = true; a.doneAt = todayISO(); a.actualSec = 321; const id = a.id; goEdit('old'); toggleAutoFill(); savePlan(); const b = Object.values(s.schedule).flat().find(x => x.id === id); return s.autoFill === true && !!b.done && b.actualSec === 321 && show(s) !== '0:zq0+zq1 1:zq2+zq3'; }));
  check('renaming an automatic plan leaves moved topics where they are', await ev(() => { const s = state.subjects.find(x => x.id === 'old'); moveTopicEx('old', 'zq3', D(12)); const a = days(s); goEdit('old'); draft.name = 'Renamed'; savePlan(); return days(s) === a && s.name === 'Renamed'; }));
  check('changing the test date plans it again', await ev(() => { const s = state.subjects.find(x => x.id === 'old'); const a = days(s); goEdit('old'); draft.endDate = D(6); savePlan(); return days(s) !== a && Object.keys(s.schedule).filter(d => s.schedule[d].length).sort().pop() < D(5); }));
  check('rollback: with the flag off the plan opens, keeps its days, and can be saved', await ev(() => { FLAG_DEFAULTS.autoDays = false; const s = state.subjects.find(x => x.id === 'old'), a = days(s); normalizeState(); const same = days(s) === a; goEdit('old'); const tpd = !!document.querySelector('[data-k="topicsPerDay"]'); savePlan(); const done = Object.values(s.schedule).flat().filter(x => x.done).length; FLAG_DEFAULTS.autoDays = true; return same && tpd && done === 1 && s.topics.every(t => on(s, t).length); }));
  check('Settings no longer talks about topics per day for these plans', await ev(() => { const s = state.subjects.find(x => x.id === 'old'); s.autoFill = true; go('settings'); const x = document.getElementById('app').innerText; return /Renamed · days fill automatically/.test(x) && !/How many topics each plan schedules/.test(x); }));

  /* ---- the three steps ---- */
  for (const [name, w, h] of [['desktop', 1280, 900], ['phone', 390, 844]]) {
    const q = await qa.newPage('', null, { viewport: { width: w, height: h } }); await qa.prime(q); const errs = []; q.on('pageerror', e => errs.push(e.message));
    const shot = n => shots ? q.screenshot({ path: path.join(shots, n + '-' + name + '.png'), fullPage: true }) : null, text = () => q.locator('#app').innerText(), axe = async () => { await q.evaluate(axeSrc); return q.evaluate(async () => (await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } })).violations.map(v => v.id + ' ' + v.nodes[0].target.join(' ')).join(' | ')); }, wide = () => q.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
    await q.setViewportSize({ width: w, height: h }); await q.evaluate(() => { FLAG_DEFAULTS.autoDays = true; goAdd(); });
    check(name + ' step 1: no dates, study days, pace or modules', !/Test or due date|Study days|per day|module|Customize/i.test(await text()) && await q.locator('.p4-bar span').textContent() === 'Step 1 of 3');
    await q.fill('#planName', 'Algebra'); await q.fill('#topicsInput', 'Exponent Rules, Factoring, Quadratic Formula, Logs, Systems of Equations, Limits'); await shot('1-topics'); await q.click('button:text-is("Review topics")');
    const two = await text(); check(name + ' step 2: one flat list, nothing about weeks, days, modules or a schedule preview', /Review your topics/.test(two) && await q.locator('.ik-item').count() === 6 && !/\bweek|module|preview|\d+ days?\b/i.test(two) && await q.locator('.ik-days,.ik-mv,.ik-modname').count() === 0 && await wide(), two.slice(0, 300)); await shot('2-review'); const a2 = await axe(); check(name + ' step 2: no accessibility problems', !a2, a2);
    await q.evaluate(() => ikNext()); const three = await text(); check(name + ' step 3: test date, study days and hours, how hard, then build', /Set up your schedule/.test(three) && /Test or due date/.test(three) && /Study days/.test(three) && /Exact days and hours/.test(three) && /How hard is each topic/.test(three) && !/per day/.test(three) && await wide() && await q.evaluate(() => state.subjects.length === 0), three.slice(0, 300));
    await q.fill('#setupDate', await q.evaluate(() => addDays(todayISO(), 12))); await q.click('details[data-section="levels"] summary'); const guess = await q.locator('.ik-setup .days-sel').evaluateAll(l => l.map(x => x.value).join()); check(name + ' the guess marks the calculus topic of an algebra plan as hard', /Hard$/.test(guess) && !/^Hard/.test(guess), guess);
    await q.locator('.ik-setup .days-sel').first().selectOption('Hard'); await q.locator('.ik-setup input[type=checkbox]').nth(6).click(); await q.waitForTimeout(60); await shot('3-setup'); const a3 = await axe(); check(name + ' step 3: no accessibility problems', !a3, a3);
    check(name + ' choices survive a step back and forward', await q.evaluate(() => { ikSetupBack(); ikNext(); return draft.endDate === addDays(todayISO(), 12) && draft.offDays.join() === '0' && document.querySelector('.ik-setup .days-sel').value === 'Hard'; }));
    check(name + ' choices survive a real page reload (resume)', await q.evaluate(() => { const end = draft.endDate; ikSetupBack(); ikNext(); return end; }).then(async end => { await q.reload(); await q.waitForFunction(() => typeof state !== 'undefined' && document.querySelector('#app').children.length > 0); return q.evaluate(end => { FLAG_DEFAULTS.autoDays = true; const fresh = !draft || !draft.endDate; ikResume(); return fresh && draft.endDate === end && draft.offDays.join() === '0' && draft.autoFill === true && /Set up your schedule/.test(document.getElementById('app').innerText) && document.querySelector('.ik-setup .days-sel').value === 'Hard'; }, end); }));
    await q.click('#ik-build'); await q.waitForTimeout(200); const made = await q.evaluate(() => { const s = state.subjects[0]; const n = t => Object.keys(s.schedule).filter(d => s.schedule[d].some(a => baseTopic(a) === t)).length; return s && { auto: s.autoFill, hard: s.topicMeta['Exponent Rules'].difficulty, d1: n('Exponent Rules'), d2: n('Factoring'), sun: Object.keys(s.schedule).some(d => new Date(d + 'T12:00:00Z').getUTCDay() === 0), end: Object.keys(s.schedule).sort().pop() < addDays(s.endDate, -1), mod: Object.values(s.topicMeta).some(m => /week/i.test(m.module || '')) }; });
    check(name + ' build: the hard topic gets two days, Sunday stays free, done before the test', made && made.auto === true && made.hard === 'Hard' && made.d1 === 2 && made.d2 === 1 && !made.sun && made.end, JSON.stringify(made));
    if (shots) { await q.evaluate(() => { const t = document.querySelector('.toast'); if (t) t.remove(); openSubject(state.subjects[0].id); }); await q.waitForTimeout(300); await shot('4-plan'); }
    check(name + ' no page errors', errs.length === 0, errs.join()); await q.close();
  }

  /* ---- step 3 details ---- */
  const det = await qa.newPage('', null); await qa.prime(det); const d3 = await det.evaluate(() => { const out = {}, begin = goal => { goAdd(); draft.name = 'Algebra'; render(); draft.ik.goal = goal || ''; document.getElementById('topicsInput').value = 'Factoring, Exponent Rules'; ikStartReview(); };
    FLAG_DEFAULTS.autoDays = false; begin(); const it = StudyHallIntakeUI._IK.rv.all.find(x => x.name === 'Factoring'); ikDays(it.id, '3'); StudyHallIntakeUI._IK.rv = null; draft = null; FLAG_DEFAULTS.autoDays = true; ikResume(); ikNext(); ikBuild(); out.days = state.subjects[0].topicMeta.Factoring.days;
    begin('I have an exam soon'); ikNext(); out.tw = draft.learnBalance; draft.learnBalance = 'Balanced'; ikSetupBack(); ikNext(); ikSetupBack(); ikNext(); out.own = draft.learnBalance;
    StudyHallIntakeUI._IK.rv.all.filter(x => x.include).forEach(x => ikLevel(x.id, 'Hard')); out.sum = document.getElementById('ik-lsum').textContent; ikCancel();
    FLAG_DEFAULTS.planFlow = false; begin(); ikNext(); out.build = !!document.getElementById('ik-build'); ikBuild(); out.n = state.subjects.length; return out; });
  check('days chosen before the update stay, a choice is not suggested over, the count follows, and the older form can build', d3.days === 3 && d3.tw === 'More Practice' && d3.own === 'Balanced' && d3.sum === '2 hard' && d3.build && d3.n === 2, JSON.stringify(d3));
  const same = await det.evaluate(() => { const D = n => addDays(todayISO(), n); FLAG_DEFAULTS.planFlow = true; goAdd(); draft.name = 'Hours'; draft.topics = ['Factoring']; render(); document.getElementById('topicsInput').value = 'Exponent Rules, Quadratic Formula'; ikStartReview(); ikNext(); StudyHallIntakeUI._IK.rv.all.filter(x => x.include).forEach(x => ikLevel(x.id, 'Hard')); draft.endDate = D(9); draft.dayMins = { [D(1)]: 60 }; draft.calOpen = true; render(); return !document.getElementById('calNote').textContent; });
  const cell = await det.evaluate(() => { const free = () => document.querySelector('.cal-day:not([disabled]):not(.on)'); if (!free()) calMove(1); return free().id; }); const note = () => det.locator('#ik-setnote').innerText(), n1 = await note(); await det.click('#' + cell); await det.waitForTimeout(60); const n2 = await note();
  const built = await det.evaluate(() => { const shown = document.getElementById('ik-setnote').innerText; ikBuild(); const s = state.subjects[state.subjects.length - 1]; return { shown, saved: planNote(s) }; });
  check('one preview in the setup step: it knows the difficulty, follows the calendar, and says what the saved plan says', same && n1 !== n2 && !!built.saved && built.shown.includes(built.saved), JSON.stringify({ same, n1, n2, built }));
  const names = await det.evaluate(() => ['Unit conversions', 'Class imbalance', 'Parts of speech', 'Week 2', 'Unit 3: Cells', 'Week', 'Unit IV - Genetics', 'Week3', 'Class I antiarrhythmics', 'Class II: Limits'].map(StudyHallIntakeUI._unitName).join('|'));
  check('only a counted week or unit is cut from a module name', names === 'Unit conversions|Class imbalance|Parts of speech||Cells||Genetics||Class I antiarrhythmics|Limits', names);
  await det.close();

  /* ---- a class sheet by weeks ---- */
  const weeks = await qa.newPage('', null); await qa.prime(weeks); const sheet = await weeks.evaluate(() => { FLAG_DEFAULTS.autoDays = true; goAdd(); draft.name = 'College Algebra'; render(); const k = draft.ik; const L = ['College Algebra MATH 1314', 'Week 1: Linear equations', 'Week 2: Quadratic equations', 'Week 3: Functions and graphs', 'Week 4: Polynomial functions', 'Week 5: Exam 1', 'Week 6: Exponential functions', 'Week 7: Logarithmic functions'].map(t => ({ t })); k.sources.push({ id: 's1', kind: 'file', name: 'syllabus.pdf', status: 'ok', msg: '', lines: L }); ikStartReview(); const list = [...document.querySelectorAll('.ik-flat .ik-item')].map(x => x.innerText + ' ' + x.querySelector('.ik-name').value), names = [...document.querySelectorAll('.ik-flat .ik-item .ik-name')].map(x => x.value); ikNext(); ikBuild(); const s = state.subjects[0]; return { list, names, mods: s && Object.values(s.topicMeta).map(m => m.module || ''), n: s && s.topics.length }; });
  check('a class sheet by weeks: only topics are listed, without week labels, and no week is saved as a module', sheet.names.length >= 5 && !sheet.list.some(x => /\bweek\b/i.test(x)) && sheet.n === sheet.names.length && !sheet.mods.some(m => /\bweek\b|^\d+$/i.test(m)), JSON.stringify(sheet));
  await weeks.close();

  /* ---- new topics for a plan that exists ---- */
  const more = await ev(() => { FLAG_DEFAULTS.autoDays = true; const s = mk(2, {}, { id: 'more', name: 'More', autoFill: undefined, topicsPerDay: 1, topicMeta: { zq0: { module: 'Unit A' } } }); generateSchedule(s); state.subjects.push(s); goEdit('more'); document.getElementById('topicsInput').value = 'Factoring'; ikStartReview(); const x = document.getElementById('app').innerText; ikBuild(); return { x, topics: s.topics.join(), mod: s.topicMeta.zq0.module, auto: s.autoFill }; });
  check('Edit plan: the review of new topics is flat too, goes straight to the plan, and keeps the old topics and modules', /Update my plan/.test(more.x) && !/module|preview/i.test(more.x) && more.topics === 'zq0,zq1,Factoring' && more.mod === 'Unit A' && more.auto === undefined, JSON.stringify(more));
  check('no script errors', qa.errors.length === 0, qa.errors.join(' | '));
  await qa.stop(); t.done();
})().catch(e => { console.error(e); process.exit(1); });
