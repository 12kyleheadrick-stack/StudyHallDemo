#!/usr/bin/env node
// Mini practice tests (flag `miniTests`): length per topic, true answer keys, 2 tries (3 with the Mastery lock), saved work of older practice.
// Run: NODE_PATH=$(npm root -g) node tests/minitest.e2e.js [index.html]
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs'); const http = require('http');
const indexPath = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')); const root = path.dirname(indexPath);
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const srv = http.createServer((req, res) => { const f = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(root + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f)); });
let pass = 0, fail = 0; const ok = (n, c, d) => { if (c) { pass++; console.log('PASS ' + n); } else { fail++; console.log('FAIL ' + n + (d !== undefined ? '  [' + (typeof d === 'string' ? d : JSON.stringify(d)) + ']' : '')); } };
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const URL0 = 'http://127.0.0.1:' + srv.address().port + '/' + path.basename(indexPath);
  const b = await chromium.launch(); const errs = [];
  const mk = async (qs, plan = ['Algebra', ['Times tables', 'Factoring trinomials']], size = { width: 1000, height: 900 }) => {
    const ctx = await b.newContext({ viewport: size }); const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 160)); });
    await p.route(/workers\.dev|youtube/, r => r.abort()); await p.goto(URL0 + qs);
    if (plan) await p.evaluate(([n, t]) => { goAdd(); draft.name = n; draft.topics = t; savePlan(); }, plan);
    return p;
  };
  const open = (p, t) => p.evaluate(t => { const s = state.subjects[0]; openTopic(s.id, t, 'Practice'); const a = topicBlocks(s, t).Practice[0].a; if (!a.started) startPractice(a.id); return a.id; }, t);
  const blk = (p, t) => p.evaluate(t => { const s = state.subjects[0], a = topicBlocks(s, t).Practice[0].a; return JSON.parse(JSON.stringify({ a, n: questionsFor(a, s).length, qs: questionsFor(a, s) })); }, t);
  const type = async (p, aid, i, v) => { await p.fill('#qa-' + aid + '-' + i, v); await p.press('#qa-' + aid + '-' + i, 'Enter'); };
  const fb = (p, aid, i) => p.locator('#qf-' + aid + '-' + i).textContent();

  // ---- on by default; flag off (the way back): the old practice
  let p = await mk(''); ok('flag is on by default', await p.evaluate(() => flag('miniTests')));
  p = await mk('?flag=miniTests:off');
  await open(p, 'Factoring trinomials'); ok('flag off: the old practice set of 5', (await blk(p, 'Factoring trinomials')).n === 5 && (await p.locator('.mini').count()) === 0);

  // ---- length and keys
  p = await mk('?flag=miniTests:on');
  const rows = await p.evaluate(() => MINI_TESTS.sizes.map(([k, n]) => { const hit = QLIB.concat([MINI_TESTS.facts.cat]).filter(c => c.re.source.includes(k)); return { k, n, hits: hit.length, first: hit.every(c => miniSize(c) === n) }; }));
  ok('every row of the size table fits exactly one entry of the library', rows.every(r => r.hits === 1 && r.first), rows.filter(r => r.hits !== 1 || !r.first));
  ok('every size is between 2 and 20', rows.every(r => r.n >= 2 && r.n <= 20));
  const lib = await p.evaluate(() => { const bad = [], short = []; let tests = 0; const s = { id: 's', name: 'Algebra', topics: [], cards: [] };
    QLIB.forEach((cat, ci) => { for (const lv of ['Easy', 'Moderate', 'Hard']) for (let set = 0; set < 12; set++) for (const half of [false, true]) { tests++;
      const a = { id: 'b' + ci, topic: 'T', level: lv, practiceSet: set }, q = miniQuestions(a, s, '', cat, half), want = half ? Math.max(2, Math.ceil(miniSize(cat) / 2)) : miniSize(cat);
      if (new Set(q.map(x => x.q)).size !== q.length) bad.push('repeat ' + cat.re.source); if (JSON.stringify(q) !== JSON.stringify(miniQuestions(a, s, '', cat, half))) bad.push('not stable ' + cat.re.source);
      q.forEach(x => { if (x.kind === 'mc' ? !(x.opts && x.opts[x.ans] != null) : !sameAnswer(x.ans, x)) bad.push('key ' + x.q); if (/undefined|NaN|\bnull\b/.test(x.q + x.ans)) bad.push('text ' + x.q); if (x.tag === 'Concept') bad.push('filler ' + x.q); });
      if (q.length !== want) bad.push('length ' + q.length + ' of ' + want + ' ' + cat.re.source); if (q.length < Math.min(2, want)) short.push(cat.re.source + ' ' + lv + ' ' + q.length + '/' + want); } }); return { bad: bad.slice(0, 5), short: [...new Set(short)].slice(0, 9), tests }; });
  ok('all generated tests (' + lib.tests + '): planned length, no repeats, stable, every key accepted, no filler questions', !lib.bad.length, lib.bad);
  ok('no generated test is shorter than 2 questions', !lib.short.length, lib.short);
  const facts = await p.evaluate(() => { const s = { id: 's', name: 'Math', cards: [] }, bad = []; const of = (t, set) => questionsFor({ id: 'x', topic: t, practiceSet: set, level: 'Moderate' }, s);
    for (const t of ['Times tables', '7 times table', 'Multiplication facts', 'times tables 6-9']) for (let k = 0; k < 40; k++) of(t, k).forEach(q => { const m = /^(\d+) x (\d+|\?) = (\d+|\?)$/.exec(q.q); const right = m && (m[2] === '?' ? +m[3] / +m[1] : +m[1] * +m[2]); if (!m || right !== +q.ans) bad.push(q); if (t[0] === '7' && +m[1] !== 7) bad.push(q); });
    return { bad: bad.slice(0, 3), n: of('Times tables', 0).length, seven: of('7 times table', 0).length, hist: MINI_TESTS.facts.of('Table of contents') }; });
  ok('times tables: 20 questions, each answer multiplied out again', facts.n === 20 && !facts.bad.length && facts.hist === null, facts);
  ok('7 times table: 12 questions, all about 7', facts.seven === 12, facts.seven);
  const names = await p.evaluate(() => { const s = { id: 's', name: 'Math', cards: [] }, out = {}; for (const t of ['Multiplication facts 0-12', 'times tables 2-20', 'times tables 10-15', '13 times table', 'Times tables up to 12', 'times tables (6-8)', '6, 7 and 9 times tables', 'Seven times table', '0 times table', 'Multiplication facts', 'times tables: 6-8', 'Times tables – 6 to 8', 'multiplication facts to 10', 'multiplication facts within 100', 'times tables up to 12x12', 'times tables 6 and up', 'Practice times tables', '7x table', '6 × table', 'seven-times table', 'Multiplication', '12 x 12 times tables', 'times tables 12x12', '12x12 times tables within 100']) { const seen = new Set(), dup = [], odd = []; let n = 99;
    for (let k = 0; k < 40; k++) { const q = questionsFor({ id: 'x', topic: t, practiceSet: k, level: 'Moderate' }, s), f = new Set(); n = Math.min(n, q.length); q.forEach(x => { const m = /^(\d+) x (\d+|\?) = (\d+|\?)$/.exec(x.q); if (!m) return odd.push(x.q); seen.add(+m[1]); const y = m[2] === '?' ? +x.ans : +m[2], key = [Math.min(+m[1], y), Math.max(+m[1], y)].join('x'); if (+m[1] * y !== (m[3] === '?' ? +x.ans : +m[3]) || (m[2] === '?' && m[1] === '0')) odd.push(x.q); if (f.has(key)) dup.push(key); f.add(key); }); }
    out[t] = { tables: [...seen].sort((a, b) => a - b).join(), n, dup: dup.length, odd: odd.slice(0, 2) }; } return out; });
  const span = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i).join(), wantT = { 'Multiplication facts 0-12': span(0, 12), 'times tables 2-20': span(2, 20), 'times tables 10-15': span(10, 15), '13 times table': '13', 'Times tables up to 12': span(2, 12), 'times tables (6-8)': '6,7,8', '6, 7 and 9 times tables': '6,7,9', 'Seven times table': '7', '0 times table': '0', 'Multiplication facts': span(2, 12), 'times tables: 6-8': '6,7,8', 'Times tables – 6 to 8': '6,7,8', 'multiplication facts to 10': span(2, 10), 'multiplication facts within 100': span(2, 10), 'times tables up to 12x12': span(2, 12), 'times tables 6 and up': span(6, 12), 'Practice times tables': span(2, 12), '7x table': '7', '6 × table': '6', 'seven-times table': '7', Multiplication: span(2, 12), '12 x 12 times tables': span(2, 12), 'times tables 12x12': span(2, 12), '12x12 times tables within 100': span(2, 12) };
  ok('other multiplication topics are not taken for times tables', await p.evaluate(() => ['Multiplication of fractions', 'Matrix multiplication', 'Multiplication and division', 'Multiplication rule of probability', 'Periodic table', 'Truth tables'].every(t => !MINI_TESTS.facts.of(t))));
  ok('times tables: exactly the tables the topic names, no impossible question', Object.keys(wantT).every(t => names[t].tables === wantT[t] && !names[t].odd.length && names[t].n >= (wantT[t].includes(',') ? 15 : 12)), names);
  ok('times tables: no question gives away another, in either form', Object.keys(wantT).every(t => !names[t].dup), names);
  const kb = await p.evaluate(() => { const bad = []; let least = 99, most = 0; KB.forEach(e => { const pool = (e.q || []).length + (e.t.length >= 3 ? e.t.length : 0); const s = { id: 's', name: 'x', topics: [], cards: [] }; const keep = kbFor; try { kbFor = () => e; const q = miniQuestions({ id: 'x', topic: 'T', practiceSet: 1 }, s, 'T', null, false); if (!q.length || q.length > 10 || new Set(q.map(x => x.q)).size !== q.length) bad.push(e.t[0][0] + ' ' + q.length); q.forEach(x => { const src = (e.q || []).find(y => y[0] === x.q), term = e.t.find(y => x.q.endsWith('? ' + y[1])); if (src ? x.opts[x.ans] !== src[1][src[2]] : !term || !e.t.some(y => y[1] === term[1] && y[0] === x.opts[x.ans])) bad.push('key ' + x.q); }); least = Math.min(least, q.length); most = Math.max(most, q.length); } finally { kbFor = keep; } }); return { bad: bad.slice(0, 5), least, most, n: KB.length }; });
  ok('library topics (' + kb.n + '): the test uses only hand-written questions, with their own key, 3 to 10 of them', !kb.bad.length && kb.least >= 3 && kb.most === 10, kb);

  // ---- two tries, then the answer
  let aid = await open(p, 'Times tables'), B = await blk(p, 'Times tables');
  ok('the screen shows all 20 questions', B.n === 20 && (await p.locator('.mini .mq').count()) === 20 && /20 questions/.test(await p.locator('#mh-' + aid).textContent()));
  await p.fill('#qa-' + aid + '-5', '55'); await type(p, aid, 0, '9999');
  ok('the feedback line is in the page before its first message, so it is announced', await p.evaluate(id => getComputedStyle(document.getElementById('qf-' + id + '-7')).display !== 'none', aid));
  ok('first wrong try: no answer yet, one try left', /1 try left/.test(await fb(p, aid, 0)) && !(await fb(p, aid, 0)).includes(B.qs[0].ans + '.'));
  const missed = (p, t) => p.evaluate(t => Object.keys(((state.subjects[0].topicMeta || {})[t] || {}).missed || {}).length, t), missedBefore = await missed(p, 'Times tables');
  await type(p, aid, 0, '9998');
  ok('the answer is not in the missed questions before the question is over', !missedBefore && (await missed(p, 'Times tables')) === 1);
  ok('second wrong try: the answer shows and the question is closed', (await fb(p, aid, 0)).includes('The answer is ' + B.qs[0].ans + '.') && (await p.locator('#qa-' + aid + '-0').count()) === 0);
  await type(p, aid, 1, B.qs[1].ans); ok('a right answer is marked right', /^Correct/.test(await fb(p, aid, 1)) && (await p.locator('#mq-' + aid + '-1.mq-right').count()) === 1);
  ok('what was typed for another question stays', (await p.inputValue('#qa-' + aid + '-5')) === '55');
  await type(p, aid, 2, '9999'); await p.waitForTimeout(300); await p.reload(); await p.evaluate(() => { const s = state.subjects[0]; openTopic(s.id, 'Times tables', 'Practice'); });
  let after = await blk(p, 'Times tables');
  ok('after a reload: same questions, same marks, and the used try still counts', JSON.stringify(after.qs) === JSON.stringify(B.qs) && (await p.locator('.mq-wrong').count()) === 1 && (await p.locator('.mq-right').count()) === 1 && /1 try left/.test(await fb(p, aid, 2)), after.a);
  for (let i = 2; i < 20; i++) await type(p, aid, i, B.qs[i].ans);
  after = await blk(p, 'Times tables'); ok('all questions over: the block is done and the score is shown', after.a.done === true && /You got 19 of 20/.test(await p.locator('.mq-end').textContent()) && /question 1\./.test(await p.locator('.mq-end').textContent()));
  await p.click('.mq-end >> text=New test'); after = await blk(p, 'Times tables'); ok('New test: new questions, no marks, still a mini test', JSON.stringify(after.qs) !== JSON.stringify(B.qs) && !Object.keys(after.a.correct).length && !after.a.mMiss && after.n === 20);

  // ---- saved work from before
  const old = await p.evaluate(() => { const s = state.subjects[0], t = 'Factoring trinomials', txt = (a, v) => JSON.stringify(questionsFor(a, s, v)), mk = o => Object.assign({ id: 'o1', type: 'Practice', topic: t, started: true, correct: {} }, o);
    const q2 = mk({ qv: 2, correct: { 0: true } }), q1 = mk({ qv: 1, correct: { 0: true } }), q0 = mk({ correct: { 0: true } }), lock = mk({ mMiss: { 1: true } }), fresh = mk({});
    const kept = { id: 'n', type: 'Practice', topic: t }, m = mk({ qv: 3, correct: { 0: true }, mMiss: { 1: 3 } }); copyProgress(m, kept);
    return { q2: txt(q2) === txt(q2, 2), q1: txt(q1) === txt(q1, 1), q0: txt(q0) === txt(q0, 0), lock: txt(lock) === txt(lock, 0), five: questionsFor(q2, s).length, fresh: questionsFor(fresh, s).length, split: questionsFor(mk({ parts: 2, part: 1 }), s).length, kept: txt(kept) === txt(m) && kept.mMiss[1] === 3 && kept.correct[0] === true }; });
  ok('practice answered before keeps its 5 old questions', old.q2 && old.q1 && old.q0 && old.lock && old.five === 5, old);
  ok('practice not answered yet becomes a mini test, half as long when the topic is split over days', old.fresh === 10 && old.split === 5, old);
  const lvl = await p.evaluate(() => { const out = {}; for (const [n, t] of [['Algebra', 'Factoring trinomials'], ['Biology', 'Mitosis']]) { goAdd(); draft.name = n + ' level'; draft.topics = [t]; draft.difficulty = 'Hard'; savePlan(); const s = state.subjects[state.subjects.length - 1], blk = () => topicBlocks(s, t).Practice[0].a, a = blk(); a.started = true; a.qv = 3; a.correct = { 0: true }; a.mFirst = { 0: true }; const q = JSON.stringify(questionsFor(a, s)); goEdit(s.id); draft.difficulty = 'Easy'; savePlan(); const b = topicBlocks(state.subjects[state.subjects.length - 1], t).Practice[0].a; out[t] = { easy: state.subjects[state.subjects.length - 1].difficulty, same: JSON.stringify(questionsFor(b, state.subjects[state.subjects.length - 1])) === q, mark: !!(b.correct || {})[0] }; openTopic(state.subjects[state.subjects.length - 1].id, t, 'Practice'); newSet(b.id); const nw = topicBlocks(state.subjects[state.subjects.length - 1], t).Practice[0].a; out[t].fresh = nw.level === 'Easy' && !nw.qv; } return out; });
  ok('changing the difficulty keeps the questions that were answered', Object.values(lvl).every(x => x.easy === 'Easy' && x.same && x.mark), lvl);
  ok('a new test then follows the new difficulty', Object.values(lvl).every(x => x.fresh), lvl);
  ok('"7 times table up to 10": only table 7, only up to 10', await p.evaluate(() => { const s = { id: 's', name: 'Math', cards: [] }; for (const topic of ['7 times table up to 10', '7 times table 1-10']) for (let k = 0; k < 40; k++) { const qs = questionsFor({ id: 'x', topic, practiceSet: k, level: 'Moderate' }, s); if (qs.length !== 10) return false; for (const q of qs) { const m = /^7 x (\d+|\?) = (\d+|\?)$/.exec(q.q); if (!m || +(m[1] === '?' ? q.ans : m[1]) > 10) return false; } } return true; }));
  ok('"up to 5" and "5 x 5": no number above 5', await p.evaluate(() => { const s = { id: 's', name: 'Math', cards: [] }; for (const topic of ['Multiplication facts up to 5', '5 x 5 times tables', 'times tables to 5']) for (let k = 0; k < 40; k++) { const qs = questionsFor({ id: 'x', topic, practiceSet: k, level: 'Moderate' }, s); if (qs.length < 12) return false; for (const q of qs) { const m = /^(\d+) x (\d+|\?) = /.exec(q.q); if (!m || +m[1] > 5 || +(m[2] === '?' ? q.ans : m[2]) > 5) return false; } } return true; }));
  ok('"under 100": every product is below 100', await p.evaluate(() => { const s = { id: 's', name: 'Math', cards: [] }; for (const topic of ['Multiplication facts under 100', '10 times table under 100']) for (let k = 0; k < 40; k++) for (const q of (qs => qs.length > 5 ? qs : [{ q: '999', ans: '' }])(questionsFor({ id: 'x', topic, practiceSet: k, level: 'Moderate' }, s))) { /* a test with hardly any questions fails too */ if (Math.max(...(q.q + ' ' + q.ans).match(/\d+/g).map(Number)) > 99) return false; } return true; }));
  const was = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'old-practice.json'), 'utf8')); /* written by the version before mini tests */
  const now = await p.evaluate(() => { const out = {}; for (const [n, t] of [['Algebra', 'Factoring trinomials'], ['Calculus', 'Integration by parts'], ['Biology', 'Mitosis']]) { goAdd(); draft.name = n; draft.topics = [t]; savePlan(); const s = state.subjects[state.subjects.length - 1]; for (const v of [0, 1, 2]) { const a = { id: 'fixed', type: 'Practice', topic: t, practiceSet: 1, level: 'Moderate', drillCount: 3, wordCount: 2, started: true, correct: { 0: true } }; if (v) a.qv = v; const kept = { id: 'new', type: 'Practice', topic: t }; copyProgress(a, kept); Object.assign(kept, { level: a.level, drillCount: 3, wordCount: 2 }); const day = Object.keys(s.schedule)[0]; s.schedule[day].push(kept); state = JSON.parse(JSON.stringify(state)); normalizeState(); const s2 = state.subjects.find(x => x.id === s.id), got = Object.values(s2.schedule).flat().find(x => x.id === 'fixed'); out[n + v] = got ? questionsFor(got, s2).map(q => [q.q, String(q.ans)]) : 'block lost'; if (got && JSON.stringify(got.correct) !== '{"0":true}') out[n + v] = 'marks lost'; Object.keys(s2.schedule).forEach(d => { s2.schedule[d] = s2.schedule[d].filter(x => x.id !== 'fixed'); }); s.schedule = s2.schedule; } } return out; });
  ok('answered practice from before has exactly the questions and answers of the version before mini tests', JSON.stringify(now) === JSON.stringify(was), Object.keys(was).filter(k => JSON.stringify(was[k]) !== JSON.stringify(now[k])));
  ok('"within 100": no product above 100', await p.evaluate(() => { const s = { id: 's', name: 'Math', cards: [] }; for (const topic of ['Multiplication facts within 100', '10 times table within 100', 'times tables 6-12 within 100']) for (let k = 0; k < 40; k++) for (const q of (qs => qs.length > 5 ? qs : [{ q: '999', ans: '' }])(questionsFor({ id: 'x', topic, practiceSet: k, level: 'Moderate' }, s))) { /* a test with hardly any questions fails too */ const n = (q.q + ' ' + q.ans).match(/\d+/g).map(Number); if (Math.max(...n) > 100) return false; } return true; }));
  const split = await p.evaluate(() => { const run = t => { goAdd(); draft.name = 'Biology split ' + t; draft.topics = [t]; draft.topicDays = { [t]: 2 }; savePlan(); const s = state.subjects[state.subjects.length - 1], l = Object.values(s.schedule).flat().filter(a => a.type === 'Practice'), qs = a => questionsFor(a, s).map(q => q.q), first = l.map(qs), pool = kbPool(kbFor(s, t), s, t, l[0].level).length; openTopic(s.id, t, 'Practice'); newSet(l[0].id); return { t, pool, first, again: qs(l[0]) }; }; return ['Mitosis', 'Photosynthesis', 'Natural selection', 'Cell structure'].map(run); });
  ok('a topic split over two days gets two different tests', split.every(x => x.first.length === 2 && x.first.every(l => l.length === Math.min(5, Math.ceil(x.pool / 2))) && !x.first[0].some(q => x.first[1].includes(q))), split);
  ok('a new test on the first day is not the one just taken, and not the second day\'s when the library has more', split.every(x => !x.again.some(q => x.first[0].includes(q)) && (x.pool < 15 || !x.again.some(q => x.first[1].includes(q)))), split);
  ok('rebuilding the plan keeps marks and used tries', old.kept, old);
  const back = await p.evaluate(() => { const s = state.subjects[0], a = { id: 'o1', topic: 'Factoring trinomials', started: true, correct: { 0: true }, qv: 3 }, x = JSON.stringify(questionsFor(a, s)); const keep = flag; flag = n => n === 'miniTests' ? false : keep(n); const before = questionsFor({ id: 'o3', topic: 'Factoring trinomials' }, s).length; miniFlag = null; return { same: JSON.stringify(questionsFor(a, s)) === x, off: !flag('miniTests'), stays: before === 10, fresh: questionsFor({ id: 'o2', topic: 'Factoring trinomials' }, s).length }; });
  ok('switched off again: answered mini tests keep their questions, new practice is the old set', back.off && back.same && back.fresh === 5, back);
  ok('the switch changed in another tab: an open page keeps its kind of test', back.stays, back);

  // ---- multiple choice and the lock: three tries, then marked wrong and the answer
  p = await mk('?flag=miniTests:on', ['Biology', ['Mitosis', 'Photosynthesis']]);
  await p.evaluate(() => { state.settings.masteryLock = { on: true, pct: 80, pin: { s: 'x', h: 'y' } }; save(); });
  aid = await open(p, 'Mitosis'); B = await blk(p, 'Mitosis');
  const pick = async (i, right) => { const v = right ? B.qs[i].ans : (B.qs[i].ans + 1) % B.qs[i].opts.length; await p.check('input[name="q-' + aid + '-' + i + '"][value="' + v + '"]'); await p.click('#mq-' + aid + '-' + i + ' button'); };
  ok('lock on: the rule says 3 tries', /3 tries/.test(await p.locator('#mh-' + aid).textContent()));
  await pick(0, false); await pick(0, false);
  ok('lock on: after 2 wrong tries the answer is still hidden', /1 try left/.test(await fb(p, aid, 0)) && !(await fb(p, aid, 0)).includes('answer is') && (await p.locator('.mq-key').count()) === 0);
  await pick(0, false);
  ok('lock on: the third wrong try marks it wrong and shows the answer', /^Marked wrong\. The answer is /.test(await fb(p, aid, 0)) && (await p.locator('#mq-' + aid + '-0.mq-wrong').count()) === 1 && (await p.locator('.mq-key').count()) === 1);
  await pick(1, false); await pick(1, true); for (let i = 2; i < B.n; i++) await pick(i, true);
  after = await blk(p, 'Mitosis'); const best = await p.evaluate(() => state.subjects[0].topicMeta.Mitosis.mastery.best);
  ok('lock on: only first tries count toward the pass mark, not a right answer on the second try', best === Math.floor((B.n - 2) / B.n * 100) && new RegExp('first try: ' + best + '%').test(await p.locator('.mq-end').textContent()), { best, n: B.n });
  ok('lock on: no "same questions again" once answers were shown', (await p.locator('text=Same questions again').count()) === 0);

  ok('lock on: practice that reached the pass mark is finished', best < 80 || after.a.done === true, after.a);
  // the first-try rule cannot be walked around by asking the same questions again
  await p.evaluate(() => { const s = state.subjects[0]; s.topicMeta.Mitosis.mastery.best = 0; const a = topicBlocks(s, 'Mitosis').Practice[0].a; a.done = false; newSet(a.id); }); B = await blk(p, 'Mitosis');
  for (let i = 0; i < B.n; i++) { await pick(i, false); await pick(i, true); } const set0 = (await blk(p, 'Mitosis')).a.practiceSet;
  ok('lock on: every question right on the second try scores 0% and does not finish', (await p.evaluate(() => state.subjects[0].topicMeta.Mitosis.mastery.best)) === 0 && !(await blk(p, 'Mitosis')).a.done && (await p.locator('text=Same questions again').count()) === 0 && (await p.locator('text=Finish test').count()) === 0);
  await p.evaluate(id => retryPractice(id), aid); const again = await blk(p, 'Mitosis');
  ok('lock on: asking again gives another set, never the same page of answers', again.a.practiceSet === set0 + 1 && JSON.stringify(again.qs) !== JSON.stringify(B.qs));
  const mix = await p.evaluate(() => { const s = state.subjects[0], a = topicBlocks(s, 'Mitosis').Practice[0].a, base = Object.fromEntries(kbPool(kbFor(s, 'Mitosis'), s, 'Mitosis').map(q => [q.q, { text: q.opts[q.ans], at: q.ans }])); let bad = 0, moved = 0, all = 0; for (let k = 1; k < 9; k++) questionsFor({ ...a, practiceSet: k }, s).forEach((q, i) => { all++; if (q.opts[q.ans] !== base[q.q].text) bad++; if (q.ans !== base[q.q].at) moved++; }); return { bad, moved, all }; });
  ok('a repeated test mixes its choices and keeps every key right', !mix.bad && mix.all > 30 && mix.moved > mix.all / 3, mix);
  // marks past the end of a test that got shorter do not count
  const over = await p.evaluate(() => { const s = state.subjects[0], a = { mFirst: { 0: true, 1: true, 8: true, 9: true } }; return StudyHallMastery.firstPct(a, 8); }); ok('lock on: marks past the end of the test do not raise the score', over === 25, over);
  ok('lock on: only whole question numbers count as marks', (await p.evaluate(() => StudyHallMastery.firstPct({ mFirst: { '-1': true, 0: true, '00': true, 1: true, 1.5: true } }, 4))) === 50);
  // two devices, half of the test each
  await p.evaluate(() => { newSet(topicBlocks(state.subjects[0], 'Mitosis').Practice[0].a.id); }); B = await blk(p, 'Mitosis');
  const two = await p.evaluate(n => { const s = state.subjects[0]; s.topicMeta.Mitosis.mastery.best = 0; save(); const copy = () => JSON.parse(JSON.stringify(state)), base = copy(), A = copy(), C = copy(), half = Math.floor(n / 2);
    const mark = (st, from, to) => { const a = Object.values(st.subjects[0].schedule).flat().find(x => x.type === 'Practice' && x.topic === 'Mitosis'); a.qv = 3; a.correct = {}; a.mFirst = {}; for (let i = from; i < to; i++) { a.correct[i] = true; a.mFirst[i] = true; } }; mark(A, 0, half); mark(C, half, n);
    const m = StudyHallSync.merge({ state: base }, { state: A }, { state: C }).state; const a = Object.values(m.subjects[0].schedule).flat().find(x => x.type === 'Practice' && x.topic === 'Mitosis'); state.subjects = m.subjects; save(); openTopic(state.subjects[0].id, 'Mitosis', 'Practice'); const mine = topicBlocks(state.subjects[0], 'Mitosis').Practice[0].a; return { n: Object.keys(a.correct).length, done: !!mine.done }; }, B.n);
  ok('two devices, half each: all marks are combined and the test offers Finish', two.n === B.n && !two.done && (await p.locator('text=Finish test').count()) === 1, two);
  await p.click('text=Finish test'); after = await blk(p, 'Mitosis'); ok('Finish test completes it and gives the score to the lock', after.a.done === true && (await p.evaluate(() => state.subjects[0].topicMeta.Mitosis.mastery.best)) === 100 && (await p.locator('text=Finish test').count()) === 0);
  await p.evaluate(() => { newSet(topicBlocks(state.subjects[0], 'Mitosis').Practice[0].a.id); });
  // below the pass mark: nothing is finished, and the lock stays
  B = await blk(p, 'Mitosis'); await p.evaluate(() => { state.subjects[0].topicMeta.Mitosis.mastery.best = 0; topicBlocks(state.subjects[0], 'Mitosis').Practice[0].a.done = false; save(); });
  for (let i = 0; i < B.n; i++) for (let k = 0; k < 3; k++) await pick(i, false);
  after = await blk(p, 'Mitosis'); ok('lock on: a failed test does not finish the practice or unlock it', !after.a.done && await p.evaluate(() => !StudyHallMastery.gate(state.subjects[0], 'Mitosis').practiceOk));

  // ---- quiz tab, phone
  await p.evaluate(() => { state.settings.masteryLock.on = false; save(); document.getElementById('app').innerHTML = hx(quizTab(state.subjects[0])); startQuiz(1); });
  const qz = await p.evaluate(() => ({ n: quizQs.length, a: quizQs.map(q => q.ans), o: quizQs.map(q => q.opts.length) }));
  ok('quiz: a mini test with the 2-try rule', qz.n > 5 && /2 tries/.test(await p.locator('#quizArea').textContent()));
  for (let k = 0; k < 2; k++) { await p.check('input[name="quiz-0"][value="' + (qz.a[0] + 1) % qz.o[0] + '"]'); await p.click('#quizQ-0 button'); }
  ok('quiz: the answer shows after the second wrong try and the question closes', /The answer is /.test(await p.locator('#quizFb-0').textContent()) && (await p.locator('#quizQ-0 button').count()) === 0);
  const ph = await mk('?flag=miniTests:on', ['Algebra', ['Times tables', 'Integration by parts']], { width: 390, height: 844 }); await open(ph, 'Times tables');
  ok('390px: no sideways scrolling', await ph.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  const small = await ph.evaluate(() => [...document.querySelectorAll('.mini button, .mini input:not([type=radio])')].filter(e => e.getBoundingClientRect().height < 40).length); ok('390px: buttons and boxes are big enough to tap', small === 0, small);
  const axe = fs.readFileSync(require.resolve('axe-core/axe.min.js', { paths: [process.env.NODE_PATH || '', __dirname] }), 'utf8');
  const a1 = await open(ph, 'Times tables'); for (const v of ['9999', '9998']) await type(ph, a1, 0, v); await type(ph, a1, 1, (await blk(ph, 'Times tables')).qs[1].ans);
  for (const tone of ['light', 'dark']) { await ph.evaluate(t => setThemeMode(t), tone); await ph.waitForTimeout(400); const r = await ph.evaluate(async src => { (0, eval)(src); const x = await axe.run('.mini', { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] }); return x.violations.map(v => v.id + ': ' + v.nodes[0].target); }, axe).catch(e => [e.message.slice(0, 200)]); ok('accessible in ' + tone, !r.length, r); }
  /* radicals used to get the exponent rules (x^2 * x^5); answered practice keeps those, so its marks stay with their questions */
  const rad = await p.evaluate(() => { const s = { id: 'rad', name: 'Algebra 2', topics: [], difficulty: 'Moderate' }, qs = (t, o) => questionsFor(Object.assign({ id: 'z', type: 'Practice', topic: t, practiceSet: 0, level: 'Moderate' }, o), s), text = (t, o) => qs(t, o).map(q => q.q);
    const val = q => { const e = x => x.replace(/√(\d+)/g, (_, n) => '*' + Math.sqrt(n)).replace(/\s/g, ''), f = x => x.split(/(?<=[\d.])([+-])(?=[\d*])/).reduce((acc, y) => (y === '+' || y === '-') ? { v: acc.v, op: y } : { v: acc.v + (acc.op === '-' ? -1 : 1) * y.replace(/^\*/, '').split('*').filter(Boolean).reduce((m, n) => m * n, 1), op: '+' }, { v: 0, op: '+' }).v;
      const m = /^([^=]+) = \?(√\d+)\./.exec(q.q); return !m || m[1].includes('/') ? null : Math.abs(f(e(m[1])) - q.ans * f(e(m[2]))) < 1e-6; };
    const sums = [].concat(...[0, 1, 2, 3, 4, 5].map(k => qs('Adding and subtracting radicals', { practiceSet: k }).concat(qs('Simplifying radicals', { practiceSet: k })))).map(val).filter(x => x !== null);
    const T = ['Radicals', 'Simplifying radicals', 'Radical expressions', 'Multiplying radicals', 'Dividing radicals', 'Adding radicals'], same = (a, b) => JSON.stringify(a) === JSON.stringify(b), a = { id: 'z', type: 'Practice', topic: 'Multiplying radicals', practiceSet: 0, level: 'Moderate' };
    return { own: T.every(t => { const x = text(t); return x.length === 10 && !x.some(q => /x\^|bacteria|cube has/.test(q)); }), mult: text('Multiplying radicals').every(q => /× √|\)²/.test(q)), sums: sums.length > 20 && sums.every(Boolean), n: sums.length,
      old: text('Radicals', { qv: 3, correct: { 0: true } }).some(q => /x\^/.test(q)) && text('Radicals', { qv: 4, parts: 2, correct: { 0: true } }).length === 6, half: text('Radicals', { parts: 2 }).length === 5 && questionVersion({ topic: 'Radicals', parts: 2 }) === 6, sticks: (miniCheck(a, s, questionsFor(a, s), 0, true), a.qv === 5),
      others: ['Exponent rules', 'Radical equations', 'Square roots', 'Radicals and rational exponents'].every(t => same(text(t), text(t, { qv: 3 })) && versionToStore({ id: 'z', type: 'Practice', topic: t, practiceSet: 0, level: 'Moderate' }, s) === 3) }; });
  ok('topics about radicals get radicals, not the exponent rules', rad.own); ok('"Multiplying radicals" gets products only', rad.mult); ok('the answers to the radical sums are right', rad.sums, rad.n);
  ok('radical practice answered before keeps its old questions', rad.old); ok('a radical topic split over days gets the shorter test', rad.half); ok('the first answer stores the new version', rad.sticks); ok('exponents, radical equations and square roots keep their questions', rad.others);
  ok('no page errors', !errs.length, errs.slice(0, 3));
  await b.close(); srv.close(); console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})().catch(e => { console.log('FAIL crashed: ' + e.stack); process.exit(1); });
