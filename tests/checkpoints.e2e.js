#!/usr/bin/env node
// Checkpoints between study days (flag `reviewStops`): grouping, scoring, saving, the Mastery lock, phone layout.
// Run: NODE_PATH=$(npm root -g) node tests/checkpoints.e2e.js [index.html]
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs'); const http = require('http');
const indexPath = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')); const root = path.dirname(indexPath);
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const srv = http.createServer((req, res) => { const f = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(root + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f)); });
let pass = 0, fail = 0; const ok = (n, c, d) => { if (c) { pass++; console.log('PASS ' + n); } else { fail++; console.log('FAIL ' + n + (d !== undefined ? '  [' + (typeof d === 'string' ? d : JSON.stringify(d)) + ']' : '')); } };
const SEVEN = ['Mitosis', 'Photosynthesis', 'Cell cycle', 'Meiosis', 'DNA replication', 'Natural selection', 'Osmosis'];
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const URL0 = 'http://127.0.0.1:' + srv.address().port + '/' + path.basename(indexPath);
  const b = await chromium.launch(); const errs = [];
  const mk = async (qs, topics = SEVEN, size = { width: 1280, height: 900 }) => {
    const ctx = await b.newContext({ viewport: size }); const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 160)); });
    await p.route(/workers\.dev|youtube/, r => r.abort()); await p.goto(URL0 + '?flag=reviewStops:' + qs);
    /* one topic a day, set by hand so the grouping does not depend on time estimates */
    await p.evaluate(t => { goAdd(); draft.name = 'Biology'; draft.topics = t; savePlan(); const s = state.subjects[0], by = t.map(x => Object.values(topicBlocks(s, x)).flat().map(y => y.a)); s.schedule = {}; t.forEach((x, i) => { s.schedule[addDays(todayISO(), i)] = by[i]; }); s.topicMeta = {}; save(); openSubject(s.id); }, topics);
    return p;
  };
  const groups = p => p.evaluate(() => cpGroups(state.subjects[0]).map(g => g.topics));
  const finish = (p, ts) => p.evaluate(ts => { ts.forEach(t => { metaOf(state.subjects[0], t).complete = true; }); save(); render(); }, ts);
  const open = (p, t) => p.evaluate(t => openCheck(state.subjects[0].id, t), t);
  /* answers the open checkpoint through the page; wrong = how many to get wrong */
  const answer = async (p, wrong) => { const qs = await p.evaluate(() => cpRun.qs.map(q => ({ kind: q.kind, ans: q.ans, n: (q.opts || []).length })));
    for (let i = 0; i < qs.length; i++) { const q = qs[i], bad = i < wrong; if (q.kind === 'mc') await p.check('input[name="cp-' + i + '"][value="' + (bad ? (q.ans + 1) % q.n : q.ans) + '"]'); else await p.fill('#cpa-' + i, bad ? '987654' : String(q.ans)); } return qs.length; };
  const submit = p => p.click('text=Finish checkpoint');
  const meta = (p, t) => p.evaluate(t => ({ ...peekMeta(state.subjects[0], t) }), t);
  const toast = p => p.evaluate(() => document.getElementById('toast').textContent);
  const lockOn = p => p.evaluate(() => { state.settings.masteryLock = { on: true, pct: 80, pin: { s: 'x', h: 'y' }, rec: { s: 'x', h: 'y' } }; save(); render(); });

  // ---- off: nothing changes
  let p = await mk('off');
  ok('flag is on by default', await p.evaluate(() => FLAG_DEFAULTS.reviewStops === true));
  ok('flag off: no checkpoint in the schedule', (await p.locator('.cp-stop').count()) === 0);
  ok('flag off: the daily bring-back box is still there', (await p.locator('.recall').count()) > 0);
  await finish(p, SEVEN.slice(0, 3)); await lockOn(p); ok('flag off: the lock opens the next topic as before', await p.evaluate(() => !MAS.locked(state.subjects[0], 'Meiosis')));

  // ---- grouping and placement
  p = await mk('on'); let g = await groups(p);
  ok('seven days: a checkpoint after every 3 days, the leftover topic joins the last one', JSON.stringify(g) === JSON.stringify([SEVEN.slice(0, 3), SEVEN.slice(3)]), g);
  ok('they stand between the days', await p.evaluate(() => [...document.querySelectorAll('.cp-stop')].every(e => e.previousElementSibling.matches('section.day'))) && (await p.locator('.cp-stop').count()) === 2);
  ok('the daily bring-back box is gone', (await p.locator('.recall').count()) === 0);
  ok('a module that ends closes the group early', await p.evaluate(() => { const s = state.subjects[0]; s.topics.forEach((t, i) => { metaOf(s, t).module = i < 2 ? 'One' : 'Two'; }); save(); const r = cpGroups(s)[0].topics.length === 2; s.topicMeta = {}; save(); return r; }));
  ok('every topic is in exactly one checkpoint, for many plan shapes', await p.evaluate(() => { for (let n = 2; n < 40; n++) for (const per of [1, 2, 5, 12]) { const s = { id: 'z' + n + '-' + per, name: 'X', topics: Array.from({ length: n }, (_, i) => 'T' + i), topicMeta: {}, schedule: {} }; s.topics.forEach((t, i) => { const d = addDays('2027-01-01', Math.floor(i / per)); (s.schedule[d] = s.schedule[d] || []).push({ id: t, topic: t, type: 'Watch' }); }); if (cpGroups(s).flatMap(g => g.topics).join() !== s.topics.join()) return false; } return true; }));
  ok('a plan with one topic has no checkpoint', await p.evaluate(() => cpGroups({ id: 'one', name: 'X', topics: ['A'], topicMeta: {}, schedule: { '2027-01-01': [{ id: 'a', topic: 'A', type: 'Watch' }] } }).length === 0));

  // ---- the questions
  const info = await p.evaluate(() => { const s = state.subjects[0], ts = cpGroups(s)[0].topics, a = cpQuestions(s, ts, 0); return { n: a.length, same: JSON.stringify(a) === JSON.stringify(cpQuestions(s, ts, 0)), other: JSON.stringify(a) !== JSON.stringify(cpQuestions(s, ts, 1)), uniq: new Set(a.map(q => q.q)).size === a.length, all: ts.every(t => a.some(q => q.t === t)), only: a.every(q => ts.includes(q.t)) }; });
  ok('10 to 20 questions, from every topic of those days and no other, none twice', info.n >= 10 && info.n <= 20 && info.uniq && info.all && info.only, info);
  ok('the same try gives the same questions, the next try a different set', info.same && info.other);

  // ---- without the lock: free to start, free to skip
  await p.click('.cp-stop >> text=Start'); ok('Start opens the checkpoint', await p.evaluate(() => state.view === 'check') && /Checkpoint/.test(await p.locator('#cpH').textContent()));
  ok('the pass mark shown is 75%', /75% to pass/.test(await p.locator('.cp-page').textContent()));
  await submit(p); ok('unfinished: it says which question is open', /Question 1 is still open/.test(await toast(p)));
  let n = await answer(p, 0); await p.evaluate(() => { cpRun = null; go('dashboard'); }); await open(p, 'Mitosis');
  ok('answers are kept when the page is left', await p.evaluate(() => Object.keys(cpRun.ans).length === cpRun.qs.length) && (await p.locator('.cp-page input:checked').count()) > 0);
  const bad = Math.floor(n * 0.25) + 1; await answer(p, bad); await submit(p); let m = await meta(p, 'Mitosis');
  ok('under 75%: not passed, the score and the try are saved', !m.cpOk && m.cpN === 1 && m.cpBest === Math.floor((n - bad) / n * 100) && m.cpBest < 75 && /Not there yet/.test(await p.locator('#cpH').textContent()), m);
  ok('wrong answers show the right one', (await p.locator('.mq-wrong .mq-key').count()) + (await p.locator('.mq-wrong .fb').count()) >= bad);
  ok('without the lock the next topics stay open', await p.evaluate(() => { openTopic(state.subjects[0].id, 'Meiosis'); return state.view === 'topic'; }));
  await open(p, 'Mitosis'); n = await answer(p, 0); await submit(p); m = await meta(p, 'Cell cycle');
  ok('passing is saved on every topic it covers', m.cpOk === 100 && /passed/.test(await p.locator('#cpH').textContent()), m);
  await p.reload(); await p.evaluate(() => openSubject(state.subjects[0].id)); ok('after a reload it still shows as passed', /Passed with 100%/.test(await p.locator('.cp-stop').first().textContent()));
  ok('moving topics afterwards does not ask for the passed ones again', await p.evaluate(() => { const s = state.subjects[0], d = Object.keys(s.schedule).sort(); s.schedule[d[4]] = s.schedule[d[4]].concat(s.schedule[d[2]]); s.schedule[d[2]] = []; save(); return cpGroups(s).every(g => !cpLeft(s, g).includes('Cell cycle')); }));

  // ---- exactly on the mark, and the merge of two devices
  ok('75% exactly passes, 74% does not', await p.evaluate(() => { const s = state.subjects[0], t = s.topics, run = k => { delete metaOf(s, t[5]).cpOk; cpRun = { sid: s.id, first: t[5], topics: [t[5]], from: 'a', to: 'b', ans: {}, res: null, qs: Array.from({ length: 100 }, (_, i) => ({ kind: 'mc', q: 'q' + i, opts: ['a', 'b'], ans: 0, t: t[5] })) }; cpRun.qs.forEach((q, i) => { cpRun.ans[i] = i < k ? '0' : '1'; }); cpRun.from = cpRun.to = todayISO(); state.view = 'check'; cpSubmit(); return peekMeta(s, t[5]).cpOk; }; return run(75) === 75 && run(74) === undefined; }));
  ok('a pass on one device survives a failed try on another', await p.evaluate(() => { const mk = x => ({ state: { subjects: [{ id: 's', name: 'S', topics: ['A'], schedule: {}, cards: [], materials: [], topicMeta: { A: x } }], settings: {} }, meta: { t: x.t || 0, s: { s: x.t || 0 } } }); return [[1, 2], [2, 1]].every(([i, j]) => StudyHallSync.merge(mk({}), mk({ cpOk: 90, cpN: 1, cpBest: 90, t: i }), mk({ cpN: 1, cpBest: 40, t: j })).state.subjects[0].topicMeta.A.cpOk === 90); }));

  // ---- the Mastery lock makes it required
  p = await mk('on'); await lockOn(p);
  ok('lock: a checkpoint opens only when its topics are checked off', await p.evaluate(() => { openCheck(state.subjects[0].id, 'Mitosis'); return state.view !== 'check'; }) && /Check off/.test(await toast(p)));
  await finish(p, SEVEN.slice(0, 3)); ok('lock: the next topic waits for the checkpoint', /Locked: pass the checkpoint on/.test(await p.evaluate(() => MAS.locked(state.subjects[0], 'Meiosis'))));
  ok('lock: it cannot be opened or checked off', await p.evaluate(() => { const s = state.subjects[0]; openTopic(s.id, 'Meiosis'); const a = state.view !== 'topic'; toggleTopic(s.id, 'Meiosis'); return a && !topicDone(s, 'Meiosis'); }));
  ok('lock: the card says why', (await p.locator('.ml-chip', { hasText: 'Locked until you pass the checkpoint' }).count()) > 0);
  await p.evaluate(() => go('dashboard')); ok('Today shows the checkpoint that is waiting', (await p.locator('.side .cp-stop').count()) === 1);
  await open(p, 'Mitosis'); n = await answer(p, 99); await submit(p); ok('lock: a failed checkpoint keeps the next topics closed', await p.evaluate(() => !!MAS.locked(state.subjects[0], 'Meiosis')));
  await p.click('text=Try again'); await answer(p, 0); await submit(p); ok('lock: passing opens the next topic', await p.evaluate(() => !MAS.locked(state.subjects[0], 'Meiosis')));
  ok('turning the lock off removes every wait', await p.evaluate(() => { const s = state.subjects[0]; s.topicMeta.Mitosis.cpOk = 0; const a = !!MAS.locked(s, 'Meiosis'); state.settings.masteryLock.on = false; return a && !MAS.locked(s, 'Meiosis'); }));
  ok('topics finished long ago ask for the last checkpoint only', await p.evaluate(() => { const s = state.subjects[0]; state.settings.masteryLock.on = true; const q = { id: 'old', name: 'Biology', topics: s.topics.concat('Ecosystems', 'Enzymes'), topicMeta: {}, schedule: {}, cards: [] }; q.topics.forEach((x, i) => { q.schedule[addDays('2027-01-01', i)] = [{ id: x, topic: x, type: 'Watch' }]; if (i < 6) q.topicMeta[x] = { complete: true }; if (i > 2 && i < 6) q.topicMeta[x].cpOk = 80; }); return cpLock(q, 'Osmosis') === ''; }));
  ok('no plan can wait for itself, whatever the order of its days', await p.evaluate(() => { const r = rng('order'); for (let k = 0; k < 300; k++) { const names = shuffled(['Mitosis', 'Photosynthesis', 'Cell cycle', 'Meiosis', 'DNA replication', 'Natural selection', 'Osmosis'], r), s = { id: 'k' + k, name: 'Biology', topics: names, topicMeta: {}, schedule: {}, cards: [] }; shuffled(names, r).forEach((t, i) => { s.schedule[addDays('2027-01-01', i)] = [{ id: t, topic: t, type: 'Watch' }]; });
    for (let step = 0; step < 40; step++) { const open = names.find((t, i) => !topicDone(s, t) && (!i || topicDone(s, names[i - 1])) && !cpLock(s, t)); if (open) { metaOf(s, open).complete = true; continue; } const g = cpGroups(s).find(g => !cpPassed(s, g) && cpReady(s, g)); if (g) { cpGive(s, g.topics, 80); continue; } break; } if (!names.every(t => topicDone(s, t))) return false; } return true; }));

  // ---- moving topics around cannot dissolve a checkpoint that is due
  const due = async () => { const q = await mk('on'); await lockOn(q); await finish(q, SEVEN.slice(0, 3)); await q.evaluate(() => openSubject(state.subjects[0].id)); return q; };
  const shut = q => q.evaluate(() => /pass the checkpoint on Mitosis/.test(MAS.locked(state.subjects[0], 'Meiosis')));
  p = await due(); await p.evaluate(() => { const s = state.subjects[0]; showMove(s.id, 'Meiosis'); }); await p.fill('#mvDate', await p.evaluate(() => addDays(todayISO(), 2))); await p.click('text=Move topic');
  ok('lock: moving the next topic onto the last day of the checkpoint does not open it', await shut(p) && await p.evaluate(() => firstDay(state.subjects[0], 'Meiosis') === addDays(todayISO(), 2)), await toast(p));
  p = await due(); ok('lock: moving a finished topic away does not open it either', await p.evaluate(() => { const s = state.subjects[0], d = Object.keys(s.schedule).sort(); s.schedule[addDays(d[6], 5)] = s.schedule[d[2]]; delete s.schedule[d[2]]; save(); return true; }) && await shut(p));
  p = await due(); ok('lock: putting the whole plan on one day does not open it', await p.evaluate(() => { const s = state.subjects[0], all = Object.values(s.schedule).flat(); s.schedule = { [todayISO()]: all }; save(); return true; }) && await shut(p));
  p = await due(); await p.evaluate(() => { goEdit(state.subjects[0].id); draft.topics = draft.topics.filter(t => t !== 'Mitosis').concat('Mitosis'); savePlan(); }); ok('lock: taking a finished topic out and adding it again at the end does not open it', await p.evaluate(() => { const s = state.subjects[0]; return s.topics[s.topics.length - 1] === 'Mitosis' && /pass the checkpoint/.test(MAS.locked(s, 'Meiosis')); }));
  p = await due();
  await p.reload(); ok('lock: still closed after a reload', await shut(p));
  await open(p, 'Mitosis'); await p.evaluate(() => { metaOf(state.subjects[0], 'Cell cycle').complete = false; }); await answer(p, 0); await submit(p); ok('lock: a topic unchecked meanwhile stops it from being handed in', !(await meta(p, 'Mitosis')).cpOk);
  await p.evaluate(() => { metaOf(state.subjects[0], 'Cell cycle').complete = true; cpGive(state.subjects[0], cpRun.topics, 90); }); await submit(p); m = await meta(p, 'Mitosis'); ok('already passed in another tab: said so, nothing counted', m.cpOk === 90 && !m.cpN && /already passed/.test(await toast(p)));
  ok('40 topics on one day: several checkpoints of 8 or 9, not one of 40', await p.evaluate(() => { const s = { id: 'big', name: 'X', topics: Array.from({ length: 40 }, (_, i) => 'T' + i), topicMeta: {}, schedule: {} }; s.schedule['2027-01-01'] = s.topics.map(t => ({ id: t, topic: t, type: 'Watch' })); return cpGroups(s).every(g => g.topics.length <= 9) && cpGroups(s).length === 5; }));

  // ---- PIN, pass mark, topics without questions
  p = await mk('on'); await p.evaluate(() => go('settings')); await p.click('text=Set up Mastery lock'); await p.fill('#mlP1', '4821'); await p.fill('#mlP2', '4821'); await p.click('button:text-is("Turn on")'); await p.click('text=I saved it');
  ok('settings say what checkpoints need', /Checkpoints between study days need 75%/.test(await p.locator('#mlCard').textContent()));
  const pin = async () => { await p.fill('#mlPinIn', '4821'); await p.click('#mlPinOk'); await p.waitForTimeout(400); };
  await p.click('text=Change pass mark'); ok('the checkpoint pass mark starts at 75', (await p.inputValue('#mlCpPct')) === '75'); await p.selectOption('#mlCpPct', '90'); await p.click('#mlCard >> text=Save'); await pin();
  ok('it can be changed with the PIN, topics keep 80%', await p.evaluate(() => MAS.checkPct() === 90 && MAS.passPct() === 80));
  await finish(p, SEVEN.slice(0, 3)); await open(p, 'Mitosis'); await p.click('text=Parent: approve with PIN'); await pin();
  ok('a parent can approve a checkpoint with the PIN', (await meta(p, 'Mitosis')).cpOk === 'parent' && await p.evaluate(() => !MAS.locked(state.subjects[0], 'Meiosis')));
  p = await mk('on', ['Zorbal flux one', 'Zorbal flux two', 'Zorbal flux three', 'Zorbal flux four', 'Zorbal flux five']); await lockOn(p); await finish(p, ['Zorbal flux one', 'Zorbal flux two', 'Zorbal flux three']);
  ok('topics without built-in questions never block', await p.evaluate(() => !MAS.locked(state.subjects[0], 'Zorbal flux four')));
  await open(p, 'Zorbal flux one'); ok('they get a self-check, no invented questions', (await p.locator('.cp-page .q').count()) === 0 && (await p.locator('text=I reviewed these').count()) === 1);
  await p.click('text=I reviewed these'); ok('the self-check is saved as one, not as a score', (await meta(p, 'Zorbal flux one')).cpOk === 'self');

  // ---- names are text, sizes fit
  p = await mk('on', ['<img src=x onerror=alert(1)>', "It's a 'quoted' topic", 'Mitosis', 'Photosynthesis and a very long topic name that goes on and on for a phone screen'], { width: 390, height: 844 });
  ok('odd names are shown as text', (await p.locator('.cp-stop img').count()) === 0); await p.click('.cp-stop >> text=Start'); ok('and the button still works', await p.evaluate(() => state.view === 'check'));
  for (const w of [390, 820, 1440]) { await p.setViewportSize({ width: w, height: 900 }); for (const v of ['check', 'subject', 'dashboard']) { await p.evaluate(v => { state.view = v; render(); }, v); ok(v + ' has no sideways scroll at ' + w, await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); } }
  await p.setViewportSize({ width: 390, height: 844 }); ok('one endless word as plan and topic name still fits a phone', await p.evaluate(() => { const s = state.subjects[0], w = 'x'.repeat(120), t = s.topics[0]; s.name = w; s.topics[0] = w; Object.values(s.schedule).flat().forEach(a => { if (a.topic === t) a.topic = w; }); state.subjects.push({ ...JSON.parse(JSON.stringify(s)), id: 'two' }); save(); return ['dashboard', 'subject', 'check'].every(v => { if (v === 'check') openCheck(s.id, w); else { state.view = v; render(); } return document.documentElement.scrollWidth <= innerWidth; }); }));
  ok('no page errors', !errs.length, errs.slice(0, 3));
  await b.close(); srv.close(); console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
})();
