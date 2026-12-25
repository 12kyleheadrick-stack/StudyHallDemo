#!/usr/bin/env node
// Tests for sync.js (phase 1 of ACCOUNTS_AND_SYNC_PLAN.md): merge without data loss, blob encoding, engine with an in-memory backend. No browser, no network.
const S = require('../sync.js'); const fs = require('fs'); const path = require('path');
let pass = 0, fail = 0; const ok = (n, c, d) => { if (c) { pass++; console.log('PASS ' + n); } else { fail++; console.log('FAIL ' + n + (d ? '  [' + String(d).slice(0, 700) + ']' : '')); } };
const clone = o => JSON.parse(JSON.stringify(o));
const mkState = () => ({ subjects: [{ id: 's1', name: 'Bio', topics: ['Cells'], cards: [{ id: 'c1', q: 'a' }], schedule: { '2026-12-14': [{ id: 'b1', type: 'Watch', done: false, actualSec: 0 }] }, topicMeta: {}, materials: [], vocabGone: [] }], quickTasks: [{ id: 'q1', text: 'x', done: false }], assignments: [], activity: { '2026-12-13': { sec: 600 } }, settings: { themeColor: '#121214' }, logged: {}, stopwatch: { running: true, elapsed: 5 } });
const env = (state, t, s) => ({ state: S.syncable(state), meta: { t, s: s || {} } });
const mem = () => { const m = {}; return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; }, _m: m }; };
const backend = () => { const db = {}; let calls = 0; return { db, get calls() { return calls; }, get: async uid => { calls++; return db[uid] ? clone(db[uid]) : null; }, put: async (uid, rec, exp) => { calls++; const cur = db[uid] ? db[uid].rev : 0; if (cur !== exp) { const e = new Error('c'); e.code = 'conflict'; throw e; } db[uid] = Object.assign(clone(rec), { rev: cur + 1 }); return { rev: cur + 1 }; } }; };

(async () => {
  // what is synced
  const st = mkState(); st.subjects[0].materials = [{ id: 'm1', name: 'f.pdf', isFile: true, dataUrl: 'data:x' }];
  const sy = S.syncable(st);
  ok('syncable drops the running stopwatch', !('stopwatch' in sy));
  ok('syncable drops inline file bodies, keeps names', sy.subjects[0].materials[0].dataUrl === null && sy.subjects[0].materials[0].name === 'f.pdf');
  ok('syncable does not change the live state', st.subjects[0].materials[0].dataUrl === 'data:x');

  // merge
  const base = env(mkState(), 1);
  const a = clone(base), b = clone(base);
  a.state.subjects[0].cards.push({ id: 'c2', q: 'phone card' }); a.meta = { t: 5, s: { s1: 5 } };
  b.state.quickTasks.push({ id: 'q2', text: 'laptop task', done: false }); b.meta = { t: 6, s: {} };
  let m = S.merge(base, a, b).state;
  ok('merge: change on each device both kept', m.subjects[0].cards.length === 2 && m.quickTasks.length === 2);
  const a2 = clone(base), b2 = clone(base); a2.state.activity['2026-12-13'].sec = 900; b2.state.activity['2026-12-13'].sec = 700;
  ok('merge: logged time takes the larger value, never adds', S.merge(base, a2, b2).state.activity['2026-12-13'].sec === 900);
  const a3 = clone(base), b3 = clone(base); a3.state.subjects[0].schedule['2026-12-14'][0].done = true; a3.meta = { t: 7, s: { s1: 7 } };
  b3.state.subjects[0].topics.push('Genetics'); b3.meta = { t: 9, s: { s1: 9 } };
  m = S.merge(base, a3, b3).state;
  ok('merge: both changed a subject, newer wins but a finished block is kept', m.subjects[0].topics.includes('Genetics') && m.subjects[0].schedule['2026-12-14'][0].done === true);
  const a4 = clone(base), b4 = clone(base); a4.state.quickTasks = []; 
  ok('merge: deleting on one device deletes (other unchanged)', S.merge(base, a4, b4).state.quickTasks.length === 0);
  const a5 = clone(base), b5 = clone(base); a5.state.quickTasks = []; b5.state.quickTasks[0].done = true;
  ok('merge: deleted on one side but edited on the other keeps the edit', S.merge(base, a5, b5).state.quickTasks.length === 1);
  const a6 = clone(base), b6 = clone(base); a6.state.subjects[0].vocabGone = ['x']; b6.state.subjects[0].vocabGone = ['y']; a6.meta = { t: 3, s: { s1: 3 } }; b6.meta = { t: 4, s: { s1: 4 } };
  ok('merge: deleted vocabulary stays deleted from both sides', S.merge(base, a6, b6).state.subjects[0].vocabGone.sort().join() === 'x,y');
  const L = env(mkState(), 2), R = env(mkState(), 3); L.state.subjects.push({ id: 's2', name: 'Chem', cards: [], schedule: {}, materials: [] }); R.state.subjects.push({ id: 's3', name: 'Phys', cards: [], schedule: {}, materials: [] });
  ok('merge: first sign-in with no base is a union and loses nothing', S.merge(null, L, R).state.subjects.length === 3);
  ok('merge: identical sides give identical result', JSON.stringify(S.merge(base, clone(base), clone(base)).state) === JSON.stringify(base.state));
  ok('merge does not modify its inputs', (() => { const x = clone(a), y = clone(b), bb = clone(base); S.merge(bb, x, y); return JSON.stringify(x) === JSON.stringify(a) && JSON.stringify(y) === JSON.stringify(b); })());

  // both sides changed the same plan: nothing only one side changed may be overwritten by the other side
  { const B0 = env(mkState(), 1); B0.state.subjects[0].topicMeta = { Cells: { notes: 'n', desc: 'd' } }; B0.state.assignments = [{ id: 'a1', title: 'Essay', due: '2099-01-01', done: false }];
    const l = clone(B0), r = clone(B0), ls = l.state.subjects[0], rs = r.state.subjects[0]; l.meta = { t: 5, s: { s1: 5 } }; r.meta = { t: 9, s: { s1: 9 } };
    ls.name = 'Renamed'; ls.topics.push('From L'); ls.schedule['2026-12-14'].push({ id: 'bl', type: 'Vocab', topic: 'Vocab: From L', done: false }); ls.schedule['2026-12-14'][0].correct = { 0: 1 }; ls.topicMeta.Cells.notes = 'L notes'; l.state.assignments[0].due = '2099-02-02';
    rs.endDate = '2099-05-05'; rs.topics.push('From R'); rs.schedule['2026-12-14'].push({ id: 'br', type: 'Watch', topic: 'From R', done: false }); rs.topicMeta.Cells.desc = 'R desc'; r.state.assignments[0].done = true; r.state.assignments[0].doneAt = '2026-12-20';
    for (const [n, x] of [['newer remote', S.merge(B0, l, r).state], ['newer local', S.merge(B0, r, l).state]]) { const s = x.subjects[0], day = s.schedule['2026-12-14'];
      ok('merge, same plan (' + n + '): one-sided changes of both sides are kept', s.name === 'Renamed' && s.endDate === '2099-05-05' && s.topicMeta.Cells.notes === 'L notes' && s.topicMeta.Cells.desc === 'R desc' && s.topics.slice().sort().join() === 'Cells,From L,From R');
      ok('merge, same day (' + n + '): blocks of topics added on either side and practice answers are kept', ['b1', 'bl', 'br'].every(i => day.some(b => b.id === i)) && day.find(b => b.id === 'b1').correct[0] === 1);
      ok('merge, same assignment (' + n + '): a new due date and "done" are both kept', x.assignments[0].due === '2099-02-02' && x.assignments[0].done && x.assignments[0].doneAt === '2026-12-20'); }
    const both = clone(l); both.state.subjects[0].name = 'Other name'; both.meta = { t: 9, s: { s1: 9 } }; ok('merge: the same field changed on both sides takes the newer change', S.merge(B0, l, both).state.subjects[0].name === 'Other name');
    ok('merge: with no earlier copy, topics of both sides are kept', S.merge(null, l, r).state.subjects[0].topics.length === 3); }
  // the same when the common copy has no notes, marks or cards yet, or there is no common copy at all
  { const pair = (fl, fr, base) => { const B0 = env(mkState(), 1); if (base) base(B0.state.subjects[0]); const l = clone(B0), r = clone(B0); fl(l.state.subjects[0]); fr(r.state.subjects[0]); l.meta = { t: 5, s: { s1: 5 } }; r.meta = { t: 9, s: { s1: 9 } }; return [B0, null].flatMap(b => [S.merge(b, l, r), S.merge(b, r, l)]).map(x => x.state.subjects[0]); };
    const every = (n, list, f) => ok(n, list.every(f)), blk = s => s.schedule['2026-12-14'][0];
    /* the topic screen saves all its boxes together, empty ones as '' */
    every('merge: notes and a description added to an untouched topic on two devices both survive', pair(s => { s.topicMeta = { Cells: { notes: 'mine' } }; }, s => { s.topicMeta = { Cells: { desc: 'yours' } }; }), s => s.topicMeta.Cells.notes === 'mine' && s.topicMeta.Cells.desc === 'yours');
    every('merge: also when the other boxes were saved empty', pair(s => { s.topicMeta = { Cells: { notes: 'mine', desc: '', module: '' } }; }, s => { s.topicMeta = { Cells: { notes: '', desc: 'yours', module: '' } }; }), s => s.topicMeta.Cells.notes === 'mine' && s.topicMeta.Cells.desc === 'yours');
    every('merge: missed questions of both devices are kept', pair(s => { s.topicMeta = { Cells: { missed: { q1: 'a' } } }; }, s => { s.topicMeta = { Cells: { missed: { q2: 'b' } } }; }), s => s.topicMeta.Cells.missed.q1 === 'a' && s.topicMeta.Cells.missed.q2 === 'b');
    every('merge: practice answers to different questions on two devices are kept', pair(s => { blk(s).correct = { 0: true }; blk(s).mFirst = { 0: true }; }, s => { blk(s).correct = { 1: true }; blk(s).mMiss = { 1: true }; }), s => blk(s).correct[0] && blk(s).correct[1] && blk(s).mFirst[0] && blk(s).mMiss[1]);
    every('merge: answers to an old set of questions never count for a new set', pair(s => { blk(s).practiceSet = 1; blk(s).correct = { 2: true }; }, s => { blk(s).correct = { 0: true, 1: true }; }, s => { blk(s).correct = { 0: true }; }), (s, i) => { const k = Object.keys(blk(s).correct).join(); return blk(s).practiceSet === 1 ? k === '2' : i > 1 && k === '0,1'; });
    every('merge: module descriptions and quick checks added on two devices are kept', pair(s => { s.moduleDesc = { M1: 'one' }; s.recall = { a: 1 }; }, s => { s.moduleDesc = { M2: 'two' }; s.recall = { b: 1 }; }), s => s.moduleDesc.M1 && s.moduleDesc.M2 && s.recall.a && s.recall.b);
    every('merge: an example and a review of one card on two devices are both kept', pair(s => { s.cards[0].ex = 'mine'; }, s => { s.cards[0].streak = 2; s.cards[0].due = '2099-01-01'; }), s => s.cards[0].ex === 'mine' && s.cards[0].streak === 2 && s.cards[0].due === '2099-01-01');
    every('merge: notes the student cleared stay cleared when the other device did not touch them', pair(s => { s.topicMeta.Cells.notes = ''; }, s => { s.topicMeta.Cells.desc = 'd'; }, s => { s.topicMeta = { Cells: { notes: 'old' } }; }).slice(0, 2), s => s.topicMeta.Cells.notes === '' && s.topicMeta.Cells.desc === 'd'); }
  // a re-planned topic is one unit: its blocks come from the side that re-planned it, with ticks, time and answers of the other side
  { const w = { id: 'w', type: 'Watch', topic: 'A', done: false }, p = { id: 'p', type: 'Practice', topic: 'A', durationMin: 60, done: false, practiceSet: 0 }, base = () => { const e = env(mkState(), 1); Object.assign(e.state.subjects[0], { topics: ['A', 'B'], schedule: { d1: [clone(w), clone(p)], d2: [{ id: 'b', type: 'Watch', topic: 'B', done: false }] } }); return e; };
    const run = (fl, fr) => { const B0 = base(), l = base(), r = base(); fl(l.state.subjects[0].schedule, l.state.subjects[0]); fr(r.state.subjects[0].schedule, r.state.subjects[0]); return [[5, 9], [9, 5]].flatMap(([x, y]) => { const L = Object.assign(clone(l), { meta: { t: x, s: { s1: x } } }), R = Object.assign(clone(r), { meta: { t: y, s: { s1: y } } }); return [S.merge(B0, L, R), S.merge(B0, R, L)]; }).map(m => m.state.subjects[0]); };
    const at = (s, id) => Object.entries(s.schedule).flatMap(([d, l]) => l.filter(b => b.id === id).map(b => Object.assign({ d }, b))), one = (s, id) => at(s, id).length === 1 && at(s, id)[0];
    const split = q => { Object.assign(q.d1[1], { durationMin: 30, part: 1, parts: 2, sd: 2 }); q.d1[0].sd = 2; q.d2.unshift({ id: 'p2', type: 'Practice', topic: 'A', durationMin: 30, part: 2, parts: 2, sd: 2, done: false, practiceSet: 1 }); };
    ok('merge: splitting a topic on one side and ticking on the other keeps both halves and the ticks', run(split, q => { q.d1[0].done = true; q.d2[0].done = true; q.d1[1].actualSec = 70; q.d1[1].correct = { 0: true }; }).every(s => one(s, 'p').part === 1 && one(s, 'p').durationMin === 30 && one(s, 'p2').part === 2 && one(s, 'w').done && one(s, 'b').done && one(s, 'p').actualSec === 70 && one(s, 'p').correct[0]));
    ok('merge: two topics moved on two sides are both moved, and nothing is there twice', run(q => { q.d5 = [q.d1.pop()]; q.d5.push(q.d1.pop()); delete q.d1; }, q => { q.d7 = q.d2; delete q.d2; }).every(s => one(s, 'w').d === 'd5' && one(s, 'p').d === 'd5' && one(s, 'b').d === 'd7'));
    ok('merge: a topic removed on one side while the other edited the plan either goes or stays whole', run((q, s) => { s.topics = ['B']; delete q.d1; }, q => { q.d2[0].done = true; }).every(s => s.topics.includes('A') === !!at(s, 'w').length && !!at(s, 'w').length === !!at(s, 'p').length && one(s, 'b').done));
    ok('merge: answers and a chosen video on one practice block follow its question set', run(q => { q.d1[1].practiceSet = 1; q.d1[1].correct = {}; q.d1[1].started = true; }, q => { q.d1[1].correct = { 0: true, 1: true }; q.d1[1].done = true; }).every(s => one(s, 'p').practiceSet === 1 && !Object.keys(one(s, 'p').correct || {}).length && one(s, 'p').done));
    /* the same cases with a finished common copy, a new question set on a moved topic, and a video on a moved one */
    const fin = (fl, fr) => { const B0 = base(), s0 = B0.state.subjects[0]; Object.assign(s0.schedule.d1[0], { done: true, doneAt: 'x', actualSec: 9 }); s0.topicMeta = { A: { complete: true } }; B0.state.quickTasks[0].done = true; const l = clone(B0), r = clone(B0); fl(l.state, l.state.subjects[0]); fr(r.state, r.state.subjects[0]); return [[5, 9], [9, 5]].flatMap(([x, y]) => { const L = Object.assign(clone(l), { meta: { t: x, s: { s1: x } } }), R = Object.assign(clone(r), { meta: { t: y, s: { s1: y } } }); return [S.merge(B0, L, R).state, S.merge(B0, R, L).state]; }); };
    const untick = (st, s) => { s.schedule.d1[0].done = false; delete s.schedule.d1[0].doneAt; s.topicMeta.A.complete = false; st.quickTasks[0].done = false; };
    ok('merge: unticking a block, a topic and a task on one side stays unticked when the other side edited the same things otherwise, and its time stays', fin(untick, (st, s) => { s.name = 'Renamed'; s.schedule.d1[1].done = true; s.topicMeta.A.notes = 'n'; st.quickTasks[0].text = 'y'; }).every(st => { const s = st.subjects[0], x = one(s, 'w'); return !x.done && !x.doneAt && x.actualSec === 9 && !s.topicMeta.A.complete && s.topicMeta.A.notes === 'n' && s.name === 'Renamed' && one(s, 'p').done && !st.quickTasks[0].done && st.quickTasks[0].text === 'y'; }));
    const move = q => { q.d5 = q.d1; delete q.d1; };
    ok('merge: a topic moved on one side keeps the new question set and answers of the other', run(move, q => { Object.assign(q.d1[1], { practiceSet: 1, qv: 1, started: true, correct: { 3: true }, mFirst: { 3: true } }); }).every(s => { const x = one(s, 'p'); return x.d === 'd5' && x.practiceSet === 1 && x.qv === 1 && x.started && x.correct[3] && x.mFirst[3]; }));
    ok('merge: a topic split on one side keeps the new question set and answers of the other', run(split, q => { Object.assign(q.d1[1], { practiceSet: 1, correct: { 3: true } }); }).every(s => one(s, 'p').part === 1 && one(s, 'p').practiceSet === 1 && one(s, 'p').correct[3] && one(s, 'p2')));
    ok('merge: a topic moved on one side keeps the video chosen on the other, with its length', run(move, q => { Object.assign(q.d1[0], { video: { id: 'v' }, durationMin: 25 }); }).every(s => one(s, 'w').d === 'd5' && one(s, 'w').video.id === 'v' && one(s, 'w').durationMin === 25));
    ok('merge: a finished block that one side moved is not lost when the other side removed its topic', fin((st, s) => { move(s.schedule); }, (st, s) => { s.topics = ['B']; delete s.schedule.d1; }).every(st => one(st.subjects[0], 'w').actualSec === 9));
    /* the merge before 2026-12-22 could leave one block on two days; the app works on the last copy */
    const both = (early, late, first) => { const B0 = base(), s0 = B0.state.subjects[0], e = Object.assign(clone(p), early), t = Object.assign(clone(p), late); s0.schedule = first ? { d3: [e], d1: [t] } : { d1: [e], d3: [t] }; const l = clone(B0), r = clone(B0); l.state.subjects[0].name = 'x'; r.state.subjects[0].endDate = 'z'; return [B0, null].flatMap(b0 => [[5, 9], [9, 5]].flatMap(([x, y]) => { const L = Object.assign(clone(l), { meta: { t: x, s: { s1: x } } }), R = Object.assign(clone(r), { meta: { t: y, s: { s1: y } } }); return [S.merge(b0, L, R), S.merge(b0, R, L)]; })).map(m => m.state.subjects[0]); };
    const worked = { done: true, doneAt: 'x', actualSec: 600, correct: { 0: true } }, whole = (s, d) => { const x = one(s, 'p'); return x && x.d === d && x.done && x.doneAt === 'x' && x.actualSec === 600 && x.correct[0]; };
    ok('merge: a block that an older version left on two days becomes one, with its tick, time and marks, on the day the app uses', both({}, worked).every(s => whole(s, 'd3')) && both({}, worked, true).every(s => whole(s, 'd1')));
    ok('merge: also when the work is on the other copy or spread over both', both(worked, {}).every(s => whole(s, 'd3')) && both({ done: true, doneAt: 'x', correct: { 0: true } }, { actualSec: 600, correct: { 1: true } }).every(s => whole(s, 'd3') && one(s, 'p').correct[1]));
    ok('merge: equal blocks without an id on two days, or twice on one day, all stay', (() => { const n = { type: 'Review', topic: 'B', done: false }, put = q => { q.d2.push(clone(n), clone(n)); q.d4 = [clone(n)]; }, B0 = base(); put(B0.state.subjects[0].schedule); const l = clone(B0), r = clone(B0); l.state.subjects[0].name = 'x'; r.state.subjects[0].schedule.d1[0].done = true; r.state.subjects[0].endDate = 'z'; return [S.merge(B0, l, r), S.merge(B0, r, l)].every(m => { const q = m.state.subjects[0].schedule; return q.d2.length === 3 && q.d4.length === 1 && q.d1[0].done; }); })());
    ok('merge: older marks without qv never get the qv of a block without marks, which would show them on other questions', run(q => { q.d1[1].correct = { 0: true }; }, q => { q.d1[1].qv = 1; q.d1[1].started = true; }).every(s => one(s, 'p').correct[0] && !one(s, 'p').qv));
    /* a new item keeps the place it was given, on both sides of the merge and also when the other side added one too */
    const order = (l, r) => { const mk = ids => { const B = base(), s = B.state.subjects[0]; B.state.quickTasks = ids.map(id => ({ id, text: id })); s.cards = ids.map(id => ({ id, q: id })); s.topics = ids.slice(); return B; }, B0 = mk(['A', 'B']), L = mk(l), R = mk(r); L.state.subjects[0].name = 'x'; R.state.subjects[0].endDate = 'z';
      return [S.merge(B0, L, R), S.merge(B0, R, L)].map(m => [m.state.quickTasks, m.state.subjects[0].cards].map(x => x.map(i => i.id).join('')).concat(m.state.subjects[0].topics.join('')).join()); };
    const same = (got, want) => got.every(g => g === [want, want, want].join()); let o;
    ok('merge: a task, card or topic added at the beginning stays there', same(o = order(['C', 'A', 'B'], ['A', 'B']), 'CAB'), o.join(' '));
    ok('merge: one added in the middle stays there, two keep their own order', same(o = order(['A', 'C', 'B'], ['A', 'B']), 'ACB') && same(o = order(['A', 'C', 'D', 'B'], ['A', 'B']), 'ACDB') && same(o = order(['A', 'B', 'C'], ['A', 'B']), 'ABC'), o.join(' '));
    ok('merge: items added on both sides keep their places', order(['C', 'A', 'B'], ['A', 'D', 'B']).every(g => g === 'CADB,CADB,CADB'), order(['C', 'A', 'B'], ['A', 'D', 'B']).join(' '));
    ok('merge: a changed topic order is kept, also from the side that is not the newer one', order(['B', 'A'], ['A', 'B']).every(g => g.endsWith('BA')));
    /* the same inside one day; topics of their own, so that every block is placed on its own */
    const dayOrder = (l, r) => { const mk = ids => { const B = base(), s = B.state.subjects[0]; s.topics = ['A', 'B', 'C', 'D']; s.schedule = { d1: ids.map(id => ({ id, type: 'Watch', topic: id, done: false })) }; return B; }, B0 = mk(['A', 'B']), L = mk(l), R = mk(r); L.state.subjects[0].name = 'x'; R.state.subjects[0].endDate = 'z';
      return [[5, 9], [9, 5]].flatMap(([x, y]) => { L.meta = { t: x, s: { s1: x } }; R.meta = { t: y, s: { s1: y } }; return [S.merge(B0, L, R), S.merge(B0, R, L)]; }).map(m => m.state.subjects[0].schedule.d1.map(b => b.id).join('')); };
    const every1 = (list, want) => list.every(x => x === want);
    ok('merge: a block added to a day keeps its place in that day, whichever side is newer', every1(o = dayOrder(['A', 'B', 'C'], ['A', 'B']), 'ABC') && every1(o = dayOrder(['A', 'C', 'B'], ['A', 'B']), 'ACB') && every1(o = dayOrder(['C', 'A', 'B'], ['A', 'B']), 'CAB') && every1(o = dayOrder(['C', 'A', 'B'], ['A', 'D', 'B']), 'CADB'), o.join(' '));
    ok('merge: a changed order within a day is kept', every1(o = dayOrder(['B', 'A'], ['A', 'B']), 'BA') && every1(o = dayOrder(['B', 'A'], ['A', 'B', 'C']), 'BAC'), o.join(' '));
    /* a topic removed on the newer device while the other one, not knowing, studied it */
    const removed = work => { const B0 = base(), s0 = B0.state.subjects[0]; s0.topics = ['A', 'B']; s0.schedule = { d1: [{ id: 'w', type: 'Watch', topic: 'B', done: false }, { id: 'p', type: 'Practice', topic: 'B', done: false }], d2: [{ id: 'a', type: 'Watch', topic: 'A', done: false }] }; const l = clone(B0), r = clone(B0), s = l.state.subjects[0]; s.topics = ['A']; delete s.schedule.d1; l.meta = { t: 9, s: { s1: 9 } }; work(r.state.subjects[0].schedule.d1); r.meta = { t: 5, s: { s1: 5 } }; return [S.merge(B0, l, r), S.merge(B0, r, l)].map(m => { const x = m.state.subjects[0]; return x.topics.join('') + ':' + (x.schedule.d1 || []).map(b => b.id + (b.done ? '*' : '') + (b.actualSec || '')).join(); }); };
    ok('merge: a topic removed here but finished in part there meanwhile comes back whole, with its time', every1(o = removed(d => { d[0].done = true; d[0].actualSec = 600; }), 'AB:w*600,p'), o.join(' '));
    ok('merge: also when it was only started or answered', every1(o = removed(d => { d[0].done = true; d[1].actualSec = 60; }), 'AB:w*,p60') && every1(o = removed(d => { d[1].correct = { 0: true }; }), 'AB:w,p'), o.join(' '));
    ok('merge: a removed topic that nobody studied meanwhile stays removed', every1(o = removed(() => {}), 'A:'), o.join(' '));
    { const B0 = base(); Object.assign(B0.state.subjects[0], { topics: ['A', 'B'], schedule: { d1: [{ id: 'w', type: 'Watch', topic: 'B', done: false }] } }); B0.updatedAt = 1; const gone = clone(B0), other = clone(B0); gone.state.subjects[0].topics = ['A']; gone.state.subjects[0].schedule = {}; gone.updatedAt = 5; other.state.subjects[0].name = 'Renamed'; other.updatedAt = 9;
      const r = [S.merge(B0, gone, other), S.merge(B0, other, gone)].map(m => (m.state || m).subjects[0]); ok('merge: a topic removed on the older side stays removed when the newer side only renamed the plan', r.every(s => s.topics.join() === 'A' && s.name === 'Renamed' && !Object.values(s.schedule).flat().length), JSON.stringify(r)); }
    ok('merge: one id used on two devices for blocks of different topics or types gives two blocks, each with its own marks and time', [{ type: 'Practice', topic: 'B' }, { type: 'Quiz', topic: 'A' }].every(other => { const B0 = base(); B0.state.subjects[0].schedule = {}; const l = clone(B0), r = clone(B0); l.state.subjects[0].schedule.d1 = [{ id: 'z', type: 'Practice', topic: 'A', done: true, actualSec: 60, correct: { 0: true } }]; r.state.subjects[0].schedule.d1 = [Object.assign({ id: 'z', done: false, actualSec: 90, correct: { 1: false } }, other)]; return [[B0, l, r], [B0, r, l], [null, l, r], [null, r, l]].every(x => { const d = S.merge(...x).state.subjects[0].schedule.d1; return d.length === 2 && [l, r].every(y => d.some(b => JSON.stringify(b) === JSON.stringify(y.state.subjects[0].schedule.d1[0]))); }); }));
    /* two different blocks that ended up with one id are two blocks */
    ok('merge: blocks with one id but another type or topic both stay', (() => { const B0 = base(); B0.state.subjects[0].schedule = { d1: [{ id: 'p', type: 'Watch', topic: 'A' }, { id: 'p', type: 'Practice', topic: 'A' }], d2: [{ id: 'p', type: 'Watch', topic: 'B' }] }; const l = clone(B0), r = clone(B0); l.state.subjects[0].schedule.d1[0].done = true; r.state.subjects[0].name = 'x'; return [[B0, l, r], [B0, r, l], [null, l, r], [null, r, l]].every(x => JSON.stringify(Object.values(S.merge(...x).state.subjects[0].schedule).flat().map(k => [k.type, k.topic, !!k.done].join()).sort()) === '["Practice,A,false","Watch,A,true","Watch,B,false"]'); })());
    ok('merge: unticking a block that an older version left on two days stays unticked', (() => { const B0 = both({}, {})[0] && base(), done = Object.assign(clone(p), { done: true, doneAt: 'x' }); B0.state.subjects[0].schedule = { d1: [clone(done)], d3: [clone(done)] }; const l = clone(B0), r = clone(B0); delete l.state.subjects[0].schedule.d3[0].doneAt; l.state.subjects[0].schedule.d3[0].done = false; r.state.subjects[0].name = 'x'; return [S.merge(B0, l, r), S.merge(B0, r, l)].every(m => { const x = one(m.state.subjects[0], 'p'); return x && !x.done && !x.doneAt; }); })());
    ok('merge: with no common copy, unfinished blocks of no listed topic stay', (() => { const l = base(), r = base(); l.state.subjects[0].schedule.d9 = [{ id: 'all', type: 'Review', topic: 'All topics', done: false }]; r.state.subjects[0].name = 'x'; return [[5, 9], [9, 5]].every(([x, y]) => { l.meta = { t: x, s: { s1: x } }; r.meta = { t: y, s: { s1: y } }; return one(S.merge(null, l, r).state.subjects[0], 'all') && one(S.merge(null, r, l).state.subjects[0], 'all'); }); })());
    ok('merge: with no common copy, done on either side is done', S.merge(null, env(mkState(), 2), (e => { e.state.subjects[0].schedule['2026-12-14'][0].done = true; return e; })(env(mkState(), 1))).state.subjects[0].schedule['2026-12-14'][0].done === true); }
  // devices settle: once nothing is edited, one round is enough and nothing is written again
  { const bx = backend(), dev = t => ({ e: S.createEngine({ backend: bx, uid: 'z', store: mem(), now: () => t }), s: mkState() }), a = dev(100), b = dev(200), go = async d => { const n = bx.db.z ? bx.db.z.rev : 0; d.s = clone(await d.e.sync(d.s)); return bx.db.z.rev - n; }; await go(a); await go(b);
    a.s.activity = Object.assign({ '2026-12-20': { sec: 1 } }, a.s.activity); a.s.quickTasks.push({ id: 'ta', text: 'a', done: false }); a.s.subjects.push(Object.assign(clone(a.s.subjects[0]), { id: 'sa' })); b.s.activity['2026-12-21'] = { sec: 1 }; b.s.quickTasks.push({ id: 'tb', text: 'b', done: false }); b.s.subjects.push(Object.assign(clone(b.s.subjects[0]), { id: 'sb' })); await go(a); await go(b); await go(a);
    const w = []; for (let i = 0; i < 4; i++) w.push(await go(a), await go(b)); ok('engine: two devices that both added things stop writing once they have each other\'s changes', w.every(x => x === 0) && a.s.quickTasks.length === 3 && a.s.subjects.length === 3, w.join());
    a.s.subjects.reverse(); const want = a.s.subjects.map(s => s.id).join(); await go(a); await go(b); ok('engine: an order the student chose reaches the other device', b.s.subjects.map(s => s.id).join() === want && a.s.subjects.map(s => s.id).join() === want && await go(a) === 0, b.s.subjects.map(s => s.id).join()); }
  // the same rules on 3000 made-up pairs of edits
  { let x = 7; const rnd = n => (x = x * 48271 % 2147483647) % n, day = '2026-12-14', days = [day, '2026-12-15']; let bad = '';
    const change = (e, who, t) => { const s = e.state.subjects[0]; for (let i = rnd(5); i-- > 0;) { const l = s.schedule[days[rnd(2)]], b = l[rnd(l.length)]; [() => { s.topics.push(who + rnd(3)); s.topics = [...new Set(s.topics)]; }, () => { if (b) { b.done = true; b.actualSec = 60 + rnd(900); } }, () => { s['f' + rnd(3)] = who + rnd(99); }, () => { (s.topicMeta.Cells = s.topicMeta.Cells || {})['m' + rnd(3)] = who + rnd(99); }, () => { l.push({ id: who + rnd(1e6), topic: s.topics[rnd(s.topics.length)], done: false }); }, () => { s.cards.push({ id: who + rnd(1e6), q: 'q' }); }][rnd(6)](); } e.meta = { t, s: { s1: t } }; };
    /* every block that has to be there, and no other: of a topic planned again on one side, that side's; on both, all of one of them. Of the other side only finished or timed blocks may be added. */
    const blocksOk = (s0, ls, rs, m) => { const ids = (s, t) => Object.keys(s.schedule).sort().flatMap(d => s.schedule[d].filter(b => b.topic === t).map(b => d + b.id)), worked = new Set([ls, rs].flatMap(s => Object.values(s.schedule).flat()).filter(b => b.done || b.actualSec).map(b => b.id));
      return m.topics.every(t => { const o = String(ids(s0, t)), a = ids(ls, t), b = ids(rs, t), g = ids(m, t), exact = l => l.every(i => g.includes(i)) && g.every(i => l.includes(i) || worked.has(i.slice(10))); return String(a) === o ? exact(b) : String(b) === o ? exact(a) : exact(a) || exact(b); }); };
    { const mk = (...ids) => ({ topics: ['Cells'], schedule: { [day]: ids.map(id => ({ id, topic: 'Cells', done: false })) } }), s = [mk('b'), mk('b', 'l1'), mk('b', 'r1')]; ok('merge: the check of the random edits refuses unfinished blocks of both sides mixed, or one missing', blocksOk(...s, mk('b', 'l1')) && blocksOk(...s, mk('b', 'r1')) && !blocksOk(...s, mk('b', 'l1', 'r1')) && !blocksOk(...s, mk('b'))); }
    for (let n = 0; n < 3000 && !bad; n++) { const B0 = env(mkState(), 1), s0 = B0.state.subjects[0]; s0.schedule[days[1]] = [{ id: 'b2', topic: 'Cells', done: false }]; Object.assign(s0, { f0: 'x', f1: 'x' }); const l = clone(B0), r = clone(B0); change(l, 'l', 5 + rnd(3)); change(r, 'r', 5 + rnd(3));
      const text = JSON.stringify([B0, l, r]), m = S.merge(B0, l, r).state.subjects[0], ls = l.state.subjects[0], rs = r.state.subjects[0], at = Object.fromEntries(Object.values(m.schedule).flat().map(b => [b.id, b]));
      const J = JSON.stringify, kept = ['f0', 'f1', 'f2'].every(k => J(ls[k]) === J(rs[k]) ? J(m[k]) === J(ls[k]) : J(ls[k]) === J(s0[k]) ? J(m[k]) === J(rs[k]) : J(rs[k]) === J(s0[k]) ? J(m[k]) === J(ls[k]) : [ls[k], rs[k]].includes(m[k]));
      if (!kept || !blocksOk(s0, ls, rs, m) || ![ls, rs].every(s => s.topics.every(t => m.topics.includes(t)) && s.cards.every(c => m.cards.some(y => y.id === c.id)) && Object.values(s.schedule).flat().every(b => !(b.done || b.actualSec) || at[b.id] && at[b.id].done >= b.done && (at[b.id].actualSec || 0) >= (b.actualSec || 0))) || Object.values(m.schedule).flat().length !== Object.keys(at).length || JSON.stringify([B0, l, r]) !== text) bad = text; }
    ok('merge: 3000 random pairs of edits lose no topic, block, card, tick, time or one-sided change, double no block and change no input', !bad); if (bad) console.log(bad.slice(0, 1500)); }
  { const B0 = env(mkState(), 1e15, { s1: 1e15 }), st = mkState(); st.subjects[0].name = 'x'; const m = S.stamp(st, B0, B0.meta, 1000).meta; ok('stamp: a change is always later than the copy it was made on, whatever the clocks say', m.t > 1e15 && m.s.s1 > 1e15 && S.stamp(mkState(), B0, B0.meta, 1000).meta.t === 1e15); }

  // the mark on plans made with Premium (premium: {at}) must never get lost in a merge
  const mark = (e, at) => { const x = clone(e); x.state.subjects[0].premium = { at }; return x; }, touch = (e, name, t) => { const x = clone(e); x.state.subjects[0].name = name; x.meta = { t, s: { s1: t } }; return x; };
  const got = (b0, l, r) => { const s = S.merge(b0, l, r).state.subjects[0]; return s.name + ' ' + (s.premium && s.premium.at); };
  ok('mark: valid and damaged marks', S.premiumMark({ premium: { at: 5 } }).at === 5 && [undefined, null, {}, { premium: { at: 'x' } }, { premium: [] }, { premium: true }, { premium: { at: -1 } }, { premium: { at: 0 } }, { premium: { at: Infinity } }, { premium: null }].every(x => S.premiumMark(x) === null));
  ok('mark: kept when both sides changed, whichever side wins', got(base, mark(touch(base, 'L', 5), 9), touch(base, 'R', 6)) === 'R 9' && got(base, mark(touch(base, 'L', 7), 9), touch(base, 'R', 6)) === 'L 9' && got(base, touch(base, 'L', 7), mark(touch(base, 'R', 6), 9)) === 'L 9' && got(base, touch(base, 'L', 5), mark(touch(base, 'R', 6), 9)) === 'R 9');
  ok('mark: kept when only the unmarked side changed', got(mark(base, 9), mark(base, 9), touch(base, 'R', 6)) === 'R 9' && got(mark(base, 9), touch(base, 'L', 6), mark(base, 9)) === 'L 9');
  ok('mark: kept with no earlier copy to compare', got(null, touch(base, 'L', 7), mark(touch(base, 'R', 6), 9)) === 'L 9' && got(null, mark(touch(base, 'L', 5), 9), touch(base, 'R', 6)) === 'R 9');
  ok('mark: the earlier of two times is kept', got(base, mark(touch(base, 'L', 7), 9), mark(touch(base, 'R', 6), 4)) === 'L 4' && got(base, mark(touch(base, 'L', 5), 3), mark(touch(base, 'R', 6), 4)) === 'R 3');
  ok('mark: a damaged mark never replaces a good one', got(base, (x => { x.state.subjects[0].premium = { at: 'x' }; return x; })(touch(base, 'L', 7)), mark(touch(base, 'R', 6), 9)) === 'L 9');
  ok('mark: plans without one stay without one', !('premium' in S.merge(base, touch(base, 'L', 7), touch(base, 'R', 6)).state.subjects[0]) && !JSON.stringify(S.merge(null, L, R)).includes('premium'));
  ok('mark: a deleted plan stays deleted', S.merge(mark(base, 9), (x => { x.state.subjects = []; return x; })(clone(base)), mark(base, 9)).state.subjects.length === 0);
  ok('mark: keepMarks changes neither its inputs nor plans that need no change', (() => { const x = mark(base, 9).state.subjects, y = clone(base).state.subjects, j = JSON.stringify([x, y]), o = S.keepMarks(y, x, null); return o[0].premium.at === 9 && o[0] !== y[0] && S.keepMarks(x, x, y)[0] === x[0] && JSON.stringify([x, y]) === j; })());

  ok('mark: an odd plan id never creates one', ['constructor', 'toString', '__proto__'].every(id => !('premium' in S.keepMarks([{ id, name: 'free' }], [], [])[0])));

  // blob
  const big = env(mkState(), 1); big.state.subjects[0].notes = 'lorem ipsum '.repeat(40000);
  const blob = await S.encode(big); ok('blob: large state is compressed and smaller', blob.startsWith('z:') && blob.length < JSON.stringify(big).length / 4);
  ok('blob: round trip is exact', JSON.stringify(await S.decode(blob)) === JSON.stringify(big));
  ok('blob: small state stays plain JSON', (await S.encode(base)).startsWith('j:'));
  let bad = false; try { await S.decode('x:1'); } catch (e) { bad = true; } ok('blob: unknown format is rejected, not guessed', bad);

  // engine, two devices
  const be = backend(), sPhone = mem(), sLap = mem();
  const phone = S.createEngine({ backend: be, uid: 'u1', store: sPhone, now: () => 100 }), lap = S.createEngine({ backend: be, uid: 'u1', store: sLap, now: () => 200 });
  const s0 = mkState(); const r1 = await phone.sync(s0);
  ok('engine: first sync uploads', be.db.u1 && be.db.u1.rev === 1 && phone.status().status === 'ok');
  const lapState = { subjects: [], quickTasks: [], assignments: [], activity: {}, settings: {}, logged: {} };
  const r2 = await lap.sync(lapState);
  ok('engine: second device with nothing downloads the plan', r2.subjects.length === 1 && r2.subjects[0].name === 'Bio');
  const p2 = clone(r1); p2.quickTasks.push({ id: 'q9', text: 'phone', done: false });
  const l2 = clone(r2); l2.subjects[0].cards.push({ id: 'c9', q: 'laptop' });
  await phone.sync(p2); const r3 = await lap.sync(l2);
  ok('engine: edits on two devices converge with both changes', r3.quickTasks.some(q => q.id === 'q9') && r3.subjects[0].cards.some(c => c.id === 'c9'));
  const mb = backend(), mA = mem(), mB = mem(), eA = S.createEngine({ backend: mb, uid: 'm', store: mA, now: () => 100 }), eB = S.createEngine({ backend: mb, uid: 'm', store: mB, now: () => 200 }); const sA = mkState(); sA.subjects[0].premium = { at: 9 };
  const mr = await eA.sync(sA), ml = await eB.sync(clone(lapState)); delete ml.subjects[0].premium; ml.subjects[0].name = 'Edited elsewhere'; const mr2 = await eB.sync(ml), mr3 = await eA.sync(mr);
  ok('engine: the Premium mark reaches the other device and comes back', [mr2, mr3].every(x => x.subjects[0].premium.at === 9 && x.subjects[0].name === 'Edited elsewhere'), JSON.stringify([mr2, mr3]));
  const r4 = await phone.sync(p2); ok('engine: phone then gets the laptop change', r4.subjects[0].cards.some(c => c.id === 'c9'));
  // conflict retry
  const be2 = backend(); let first = true; const flaky = Object.assign({}, be2, { get: be2.get, put: async (u, r, e) => { if (first) { first = false; be2.db[u] = { blob: await S.encode(env(mkState(), 1)), rev: 1 }; } return be2.put(u, r, e); } });
  const eng = S.createEngine({ backend: flaky, uid: 'u', store: mem(), now: () => 5 }); const rr = await eng.sync(mkState());
  ok('engine: another device writing in between is retried and merged', rr && eng.status().status === 'ok');
  // the base must never be newer than the plans the device holds, or missing plans count as deleted
  { const bx = backend(), store = mem(), two = mkState(); two.subjects.push(Object.assign(clone(two.subjects[0]), { id: 'fromPhone', name: 'From phone' }));
    const tabA = S.createEngine({ backend: bx, uid: 'u', store, now: () => 10 }), old = mkState(); await tabA.sync(old); /* both tabs hold the old plans */
    let raced = false; const slow = { get: bx.get, put: async (u, r, e) => { if (!raced) { raced = true; await S.createEngine({ backend: bx, uid: 'u', store: mem(), now: () => 20 }).sync(two); await tabA.sync(old); } return bx.put(u, r, e); } };
    const mine = clone(old); mine.quickTasks.push({ id: 'qB', text: 'tab B', done: false });
    const out = await S.createEngine({ backend: slow, uid: 'u', store, now: () => 30 }).sync(mine), cloud = (await S.decode(bx.db.u.blob)).state;
    ok('engine: a retry after another tab synced does not delete the plan that tab received', raced && out.subjects.length === 2 && cloud.subjects.length === 2 && cloud.quickTasks.some(q => q.id === 'qB'), JSON.stringify(cloud.subjects.map(s => s.name))); }
  { const bx = backend(), store = mem(), e = S.createEngine({ backend: bx, uid: 'u', store, now: () => 10, manualCommit: true }), m = await e.sync(mkState());
    const before = e.baseExists(); e.commit({}, true); const other = e.baseExists(); e.commit(m, false); const held = e.baseExists() && !Object.keys(store._m).length; await e.sync(m); e.commit(await e.sync(m), true);
    ok('engine: with manualCommit the base reaches storage only when the caller has stored that result; until then it is kept in memory', !before && !other && held && Object.keys(store._m).length === 1); }
  { const bx = backend(), e = S.createEngine({ backend: bx, uid: 'u', store: mem() }), s = mkState(); let x = 1; s.subjects[0].notes = Array.from({ length: 1400000 }, () => String.fromCharCode(33 + (x = x * 48271 % 2147483647) % 90)).join('');
    ok('engine: plans over the cloud size limit are not sent and are reported as too big', (await e.sync(s)) === null && e.status().status === 'toobig' && !bx.db.u); }
  // two and three devices that study, plan, remove and sync in any order: a topic in the list always has all its blocks, and the devices settle on the same plans
  { const plan = (t, k) => ['Watch', 'Practice', 'Vocab', 'Review'].map((type, i) => ({ id: k + i, type, topic: (type === 'Vocab' ? 'Vocab: ' : '') + t, durationMin: 20, done: false })), of = b => b.topic.replace(/^Vocab: /, ''), all = s => Object.values(s.schedule).flat(), 
    /* what every topic has to have: its own four blocks by id and type; keep: topics nobody removed */
      idsOf = { A: 'a', B: 'b', C: 'c' }, sign = l => l.map(b => b.id + b.type).sort().join(), whole = (s, keep = []) => s.topics.every(t => sign(all(s).filter(b => of(b) === t)) === sign(plan(t, idsOf[t] || t + '-'))) && all(s).every(b => s.topics.includes(of(b)) || b.done || b.actualSec) /* of a removed topic only finished or timed blocks may stay, as a record */ && keep.every(t => s.topics.includes(t));
    const start = () => { const st = mkState(); Object.assign(st.subjects[0], { name: 'Bio', topics: ['A', 'B', 'C'], topicMeta: {}, schedule: { d1: plan('A', 'a'), d2: plan('B', 'b'), d3: plan('C', 'c') } }); return st; };
    const group = async n => { const be = backend(); let now = 1000; const list = Array.from({ length: n }, () => ({ st: start(), e: null })); list.forEach(d => { d.e = S.createEngine({ backend: be, uid: 'u', store: mem(), now: () => now }); d.sync = async () => { now += 10; d.st = clone(await d.e.sync(d.st)); }; }); for (const d of list) await d.sync(); return list; };
    const drop = (s, t) => { s.topics = s.topics.filter(x => x !== t); Object.keys(s.schedule).forEach(d => { s.schedule[d] = s.schedule[d].filter(b => of(b) !== t); if (!s.schedule[d].length) delete s.schedule[d]; }); };
    { const lost = start().subjects[0], none = start().subjects[0]; lost.schedule.d1.splice(1, 1, clone(lost.schedule.d1[0])); none.topics = []; const orphan = start().subjects[0]; orphan.topics = ['A', 'C']; ok('devices: this check notices left-over blocks of a removed topic', !whole(orphan, ['A', 'C'])); ok('devices: this check notices a lost block hidden by a doubled one, and topics that are gone', whole(start().subjects[0], ['A', 'B', 'C']) && !whole(lost) && !whole(none, ['A'])); }
    for (const n of [2, 3]) { const D = await group(n), s = d => d.st.subjects[0]; s(D[0]).schedule.d2[0].done = true; await D[0].sync(); drop(s(D[1]), 'B'); await D[1].sync(); s(D[n === 2 ? 0 : 2]).name = 'Biology'; for (let k = 0; k < 3; k++) for (const d of D) await d.sync();
      ok('devices (' + n + '): a topic studied on one, removed on another and then met by an edit stays removed or comes back whole', D.every(d => whole(s(d), ['A', 'C'])), JSON.stringify(s(D[0]))); }
    const sorted = o => Array.isArray(o) ? o.map(sorted) : o && typeof o === 'object' ? Object.keys(o).sort().reduce((r, k) => { r[k] = sorted(o[k]); return r; }, {}) : o; let broken = 0, apart = 0, first = '';
    for (let run = 0; run < 1200; run++) { let seed = run * 7919 + 13, n = 0; const ri = m => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return Math.floor(seed / 0x7fffffff * m); }, D = await group(2 + run % 2), log = [], keep = new Set(['A', 'B', 'C']);
      for (let k = 4 + ri(9); k > 0; k--) { const i = ri(D.length), d = D[i], s = d.st.subjects[0], op = ri(8), t = s.topics[ri(s.topics.length)], bs = all(s), b = bs[ri(bs.length)]; log.push([i, op, t, b && b.id]);
        if (op < 2 && b) b.done = !b.done; else if (op === 2 && b) b.actualSec = (b.actualSec || 0) + 60; else if (op === 3) s.name = 'n' + run + k; else if (op === 4) { const x = 'N' + run + '-' + n++; keep.add(x); s.topics.splice(ri(s.topics.length + 1), 0, x); s.schedule['e' + n] = plan(x, x + '-'); }
        else if (op === 5 && s.topics.length > 1) { drop(s, t); keep.delete(t); } else if (op === 6) { const mine = bs.filter(x => of(x) === t); Object.keys(s.schedule).forEach(q => { s.schedule[q] = s.schedule[q].filter(x => of(x) !== t); if (!s.schedule[q].length) delete s.schedule[q]; }); const to = 'm' + ri(4); s.schedule[to] = (s.schedule[to] || []).concat(mine); } else if (op === 7) await d.sync(); }
      for (let k = 0; k < 3; k++) for (const d of D) await d.sync();
      if (!D.every(d => whole(d.st.subjects[0], [...keep]))) { broken++; first = first || JSON.stringify(log); } if (new Set(D.map(d => JSON.stringify(sorted(d.st)))).size > 1) apart++; }
    ok('devices: over 1,200 random runs no topic is lost that nobody removed, and every topic keeps exactly its own blocks', !broken, broken + ' ' + first); ok('devices: and all devices settle on the same plans', !apart, apart); }
  // failure
  const down = { get: async () => { const e = new Error('q'); e.code = 'quota'; throw e; }, put: async () => {} };
  const e3 = S.createEngine({ backend: down, uid: 'u', store: mem() }); ok('engine: quota error pauses sync, does not throw, returns null', (await e3.sync(mkState())) === null && e3.status().status === 'paused');
  const off = { get: async () => { throw new TypeError('network'); }, put: async () => {} };
  const e4 = S.createEngine({ backend: off, uid: 'u', store: mem() }); ok('engine: network error is reported as offline', (await e4.sync(mkState())) === null && e4.status().status === 'offline');
  ok('engine: never touches the guest key or studyPlannerV2', !Object.keys(sPhone._m).concat(Object.keys(sLap._m)).some(k => k === 'studyHallDemo_v1' || k === 'studyPlannerV2'));
  ok('keys: guest key is unchanged, account keys are separate', S.keys.guest === 'studyHallDemo_v1' && S.keys.account('u1') !== S.keys.guest);

  // flag and inertness
  const app = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
  // Since 2026-12-19 app.js may use the pure merge for two open tabs (flag tabSync). premiumMark only reads a plan's mark. Syncing over the network still goes only through accounts.js.
  { const bg = backend(), e0 = S.createEngine({ backend: bg, uid: 'g', store: mem(), now: () => 5 }); let asked = 0;
    bg.db.g = Object.assign(clone({ blob: await S.encode(env(mkState(), 1)), device: 'x', updatedAt: 'x', schema: 1 }), { rev: 1 }); const callsBefore = bg.calls;
    const r = await e0.sync(mkState(), null, undefined, rec => { asked++; return !!rec; });
    ok('sync guard: an account copy that appeared after the first look is not merged or uploaded', r === null && asked === 1 && bg.db.g.rev === 1 && bg.calls === callsBefore + 1, JSON.stringify([r, asked, bg.db.g.rev, bg.calls]));
    const r2 = await e0.sync(mkState(), null, undefined, () => false); ok('sync guard that says go ahead still syncs', !!r2); }
  const used = [...new Set([...app.matchAll(/StudyHallSync\.(\w+)/g)].map(m => m[1]))].sort().join();
  ok('app.js uses only the pure merge from sync.js; network sync stays in accounts.js (behind the accounts flag)', used === 'SYNC_KEYS,keepMarks,merge,premiumMark' && !/createEngine/.test(app) && /flag\('accounts'\)/.test(app) && /flag\('tabSync'\)/.test(app), used);
  ok('sync.js makes no network calls', !/fetch\(|XMLHttpRequest|WebSocket/.test(fs.readFileSync(path.join(__dirname, '..', 'sync.js'), 'utf8')));
  console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
