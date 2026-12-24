#!/usr/bin/env node
// Moving topics between days keeps the plan order. Real app in a browser over http. Run: NODE_PATH=$(npm root -g) node tests/move.e2e.js [index.html]
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs'); const http = require('http');
const indexPath = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')); const root = path.dirname(indexPath);
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const srv = http.createServer((req, res) => { const f = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
let pass = 0, fail = 0; const ok = (n, c, d) => { if (c) { pass++; console.log('PASS ' + n); } else { fail++; console.log('FAIL ' + n + (d !== undefined ? '  [' + d + ']' : '')); } };
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const URL0 = 'http://127.0.0.1:' + srv.address().port + '/index.html';
  const b = await chromium.launch(); const errs = [];
  // A plan A..E, one topic a day starting today (day 0..4), optional end date (days from today) and Mastery lock.
  const mk = async ({ lock = false, end = null, perDay = 1, topics = ['Alpha', 'Beta', 'Gamma', 'Delta', 'Epsilon'] } = {}) => {
    const ctx = await b.newContext({ viewport: { width: 1000, height: 1000 } }); const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 160)); });
    await p.route(/workers\.dev|youtube/, r => r.abort()); await p.goto(URL0 + '?flag=autoDays:off'); /* plans with a pace of their own; tests/autodays.e2e.js covers the others */
    await p.evaluate(([topics, end, perDay, lock]) => {
      goAdd(); draft.name = 'Order'; draft.topics = topics; draft.topicsPerDay = perDay; if (end != null) draft.endDate = addDays(todayISO(), end); savePlan(); go('dashboard');
      if (lock) { state.settings.masteryLock = { on: true, pct: 80, pin: { s: 'x', h: 'y' } }; save(); }
    }, [topics, end, perDay, lock]);
    return p;
  };
  // day offset (from today) of each topic's open blocks, e.g. { Alpha: [0], Beta: [1] }
  const days = p => p.evaluate(() => { const s = state.subjects[0], t0 = todayISO(), o = {}; Object.keys(s.schedule).sort().forEach(d => s.schedule[d].forEach(a => { if (a.done) return; const t = baseTopic(a); const n = Math.round((Date.parse(d) - Date.parse(t0)) / 864e5); (o[t] = o[t] || []); if (!o[t].includes(n)) o[t].push(n); })); return o; });
  const first = async p => { const o = await days(p); const r = {}; Object.keys(o).forEach(k => r[k] = Math.min(...o[k])); return r; };
  const mv = (p, t, off) => p.evaluate(([t, off]) => { const s = state.subjects[0]; return moveTopicEx(s.id, t, addDays(todayISO(), off)); }, [t, off]);
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const orderOk = async p => { const f = await first(p); const t = ['Alpha', 'Beta', 'Gamma', 'Delta', 'Epsilon']; return t.every((x, i) => i === 0 || f[x] === undefined || f[t[i - 1]] === undefined || f[t[i - 1]] <= f[x]); };

  // ---- moving later: followers shift forward by the same number of days
  let p = await mk(); let f = await first(p); ok('setup: one topic a day', eq(f, { Alpha: 0, Beta: 1, Gamma: 2, Delta: 3, Epsilon: 4 }), JSON.stringify(f));
  let r = await mv(p, 'Beta', 3); f = await first(p);
  ok('later: moved topic lands on the chosen day', f.Beta === 3, JSON.stringify(f));
  ok('later: topics after it shift forward by the same amount', f.Gamma === 4 && f.Delta === 5 && f.Epsilon === 6, JSON.stringify(f));
  ok('later: topic before it stays', f.Alpha === 0);
  ok('later: reports how many moved', r.n === 3 && r.shifted === 3 && r.dir === 'forward', JSON.stringify(r));
  ok('later: plan order holds', await orderOk(p));
  ok('later: all four blocks of the topic moved together', (await p.evaluate(() => { const s = state.subjects[0]; return Object.values(s.schedule).flat().filter(a => baseTopic(a) === 'Beta' && !a.done).length; })) >= 3);
  // moving later with the lock on is allowed too
  const pl = await mk({ lock: true }); r = await mv(pl, 'Alpha', 2); f = await first(pl);
  ok('later with lock on: allowed and cascades', f.Alpha === 2 && f.Beta === 3 && f.Epsilon === 6 && !r.msg, JSON.stringify(f));

  // ---- moving earlier, lock OFF: topics before it move up with it
  p = await mk(); await mv(p, 'Delta', 1); f = await first(p);
  ok('earlier, lock off: moved topic lands on the chosen day', f.Delta === 1, JSON.stringify(f));
  ok('earlier, lock off: topics before it that were later move up, none ends up after it', f.Gamma === 1 && f.Beta === 1 && f.Alpha === 0, JSON.stringify(f));
  ok('earlier, lock off: topics after it stay', f.Epsilon === 4);
  ok('earlier, lock off: plan order holds', await orderOk(p));
  ok('earlier, lock off: order inside the shared day follows the plan', await p.evaluate(() => { const l = state.subjects[0].schedule[addDays(todayISO(), 1)].map(baseTopic); const u = l.filter((x, i) => l.indexOf(x) === i); return u.join() === 'Beta,Gamma,Delta'; }));
  r = await mv(p, 'Epsilon', 0);
  ok('earlier, lock off: topics ahead of it are not pushed past today', (await first(p)).Epsilon === 0 && (await orderOk(p)));

  // ---- moving earlier, lock ON: blocked with a message, nothing changes
  p = await mk({ lock: true }); const before = await p.evaluate(() => JSON.stringify(state.subjects[0].schedule));
  r = await mv(p, 'Delta', 1);
  ok('earlier, lock on: refused with a message naming the topic before it', r.blocked && /Finish "Gamma" first/.test(r.msg), r.msg);
  ok('earlier, lock on: nothing moved', await p.evaluate(b4 => JSON.stringify(state.subjects[0].schedule) === b4, before));
  ok('earlier, lock on: onto the same day as the topic before it is allowed', !(await mv(p, 'Delta', 2)).blocked && (await first(p)).Delta === 2);
  ok('earlier, lock on: a topic with nothing unfinished before it can move up', (await mv(p, 'Alpha', 0)).blocked === false);
  await p.evaluate(() => { const s = state.subjects[0]; setTopicComplete(s, 'Beta', true); setTopicComplete(s, 'Gamma', true); save(); });
  ok('earlier, lock on: finished topics before it no longer block', !(await mv(p, 'Delta', 0)).blocked && (await first(p)).Delta === 0);
  // via the real button/input
  p = await mk({ lock: true }); await p.evaluate(() => { const s = state.subjects[0]; state.currentSubjectId = s.id; state.view = 'subject'; render(); showMove(s.id, 'Gamma'); });
  await p.fill('#mvDate', await p.evaluate(() => todayISO())); await p.click('text=Move topic'); await p.waitForTimeout(150);
  ok('earlier, lock on: the screen shows the reason', /Finish "Beta" first/.test(await p.evaluate(() => document.getElementById('toast').textContent)));
  ok('earlier, lock on: the move box stays open to pick another day', await p.locator('#mvDate').count() === 1);

  // ---- moving into a day that already has other topics
  p = await mk(); await mv(p, 'Epsilon', 3); f = await first(p);
  ok('into a busy day: it shares the day with the topic already there, in plan order', f.Epsilon === 3 && f.Delta === 3 && await p.evaluate(() => { const l = state.subjects[0].schedule[addDays(todayISO(), 3)].map(baseTopic); return l.lastIndexOf('Delta') < l.indexOf('Epsilon'); }));
  ok('into a busy day: blocks of one topic stay together and keep type order', await p.evaluate(() => { const l = state.subjects[0].schedule[addDays(todayISO(), 3)].filter(a => baseTopic(a) === 'Epsilon').map(a => a.type); const o = { Watch: 0, Practice: 1, Vocab: 2, Review: 3 }; return l.length >= 3 && l.every((t, i) => i === 0 || o[l[i - 1]] <= o[t]); }));
  ok('into a busy day: nothing is duplicated', await p.evaluate(() => { const l = Object.values(state.subjects[0].schedule).flat(); return new Set(l.map(a => a.id)).size === l.length; }));
  p = await mk({ perDay: 2 }); f = await first(p);
  ok('two a day: setup', f.Alpha === 0 && f.Beta === 0 && f.Gamma === 1, JSON.stringify(f));
  await mv(p, 'Beta', 1); f = await first(p);
  ok('two a day: moving the second topic of a day later keeps order and shifts followers', f.Alpha === 0 && f.Beta === 1 && f.Gamma === 2 && f.Delta === 2 && f.Epsilon === 3, JSON.stringify(f));
  ok('two a day: plan order still holds', await orderOk(p));

  // ---- plan end date
  p = await mk({ end: 4 }); const b2 = await p.evaluate(() => JSON.stringify(state.subjects[0].schedule)); r = await mv(p, 'Beta', 3);
  ok('end date: a cascade past it is refused with a message', r.blocked && /test date/.test(r.msg) && /nothing was moved/.test(r.msg), r.msg);
  ok('end date: nothing moved', await p.evaluate(x => JSON.stringify(state.subjects[0].schedule) === x, b2));
  r = await mv(p, 'Epsilon', 4); ok('end date: moving the last topic within the date is fine', !r.blocked, r.msg);
  p = await mk({ end: 4 }); r = await mv(p, 'Delta', 3); ok('end date: a move that stays inside the date still works', !r.blocked && (await first(p)).Delta === 3, JSON.stringify(await first(p)));
  r = await mv(p, 'Alpha', 1); ok('end date: a cascade that would push the last topic over is refused', r.blocked, JSON.stringify(await first(p)));

  // ---- past dates, same-day
  p = await mk(); r = await mv(p, 'Gamma', -1); ok('past day: refused with a message', r.blocked && /today or a later day/.test(r.msg));
  r = await mv(p, 'Gamma', 2); ok('same day: nothing to do', r.n === 0 && !r.blocked && eq(await first(p), { Alpha: 0, Beta: 1, Gamma: 2, Delta: 3, Epsilon: 4 }));

  // ---- progress is kept
  p = await mk(); await p.evaluate(() => { const s = state.subjects[0]; const w = Object.values(s.schedule).flat().find(a => baseTopic(a) === 'Beta' && a.type === 'Watch'); w.actualSec = 600; w.savedVideo = 'https://youtu.be/abcdefghijk'; const g = Object.values(s.schedule).flat().find(a => baseTopic(a) === 'Gamma' && a.type === 'Practice'); g.done = true; g.correct = 3; save(); });
  const ids = await p.evaluate(() => Object.values(state.subjects[0].schedule).flat().map(a => a.id).sort().join());
  await mv(p, 'Alpha', 3);
  ok('progress: no block lost or duplicated', await p.evaluate(x => Object.values(state.subjects[0].schedule).flat().map(a => a.id).sort().join() === x, ids));
  ok('progress: time and saved video stay with the topic', await p.evaluate(() => { const w = Object.values(state.subjects[0].schedule).flat().find(a => baseTopic(a) === 'Beta' && a.type === 'Watch'); return w.actualSec === 600 && w.savedVideo === 'https://youtu.be/abcdefghijk'; }));
  ok('progress: a finished block stays on its day', await p.evaluate(() => { const d = Object.keys(state.subjects[0].schedule).find(d => state.subjects[0].schedule[d].some(a => a.done)); return d === addDays(todayISO(), 2); }));
  ok('progress: the plan itself is unchanged by moves', await p.evaluate(() => state.subjects[0].topics.join() === 'Alpha,Beta,Gamma,Delta,Epsilon'));
  ok('progress: survives a reload', await (async () => { await p.waitForTimeout(300); await p.reload(); return p.evaluate(() => Object.values(state.subjects[0].schedule).flat().length > 0); })());

  // ---- existing plans are not rewritten on load
  p = await mk(); await p.evaluate(() => { const s = state.subjects[0], t = todayISO(); const a = s.schedule[addDays(t, 1)], c = s.schedule[addDays(t, 2)]; s.schedule[addDays(t, 1)] = c; s.schedule[addDays(t, 2)] = a; save(); });
  const swapped = await p.evaluate(() => JSON.stringify(state.subjects[0].schedule)); await p.waitForTimeout(300); await p.reload();
  ok('load: a plan that is already out of order is left exactly as saved', await p.evaluate(x => JSON.stringify(state.subjects[0].schedule) === x, swapped));

  // ---- Move to today / Move all overdue
  p = await mk({ topics: ['Alpha', 'Beta', 'Gamma', 'Delta', 'Epsilon'] });
  await p.evaluate(() => { const s = state.subjects[0], t = todayISO(), o = {}; Object.keys(s.schedule).sort().forEach(d => { o[addDays(d, -4)] = s.schedule[d]; }); s.schedule = o; save(); render(); });
  f = await first(p); ok('overdue: setup has three overdue topics and two upcoming', f.Alpha === -4 && f.Beta === -3 && f.Gamma === -2 && f.Delta === -1 && f.Epsilon === 0, JSON.stringify(f));
  await p.evaluate(() => { const s = state.subjects[0]; moveToToday(s.id, 'Beta'); });
  f = await first(p); ok('overdue: Move to today puts it on today and pulls the later overdue ones along, never ahead of it', f.Beta === 0 && f.Gamma === 0 && f.Delta === 0 && f.Alpha === -4 && await orderOk(p), JSON.stringify(f));
  p = await mk(); await p.evaluate(() => { const s = state.subjects[0], o = {}; Object.keys(s.schedule).sort().forEach(d => { o[addDays(d, -3)] = s.schedule[d]; }); s.schedule = o; save(); });
  await p.evaluate(() => moveAllToToday(''));
  f = await first(p); ok('overdue: Move all to today puts every overdue topic on today in plan order', f.Alpha === 0 && f.Beta === 0 && f.Gamma === 0 && f.Delta === 0, JSON.stringify(f));
  ok('overdue: Move all keeps the plan order and does not push the future', await orderOk(p) && f.Epsilon === 1, JSON.stringify(f));
  ok('overdue: the Overdue notice is gone', await p.evaluate(() => overdueTopics(null).length === 0));
  ok('overdue: day lists are in plan order', await p.evaluate(() => { const l = state.subjects[0].schedule[todayISO()].map(baseTopic); const u = l.filter((x, i) => l.indexOf(x) === i); const idx = x => state.subjects[0].topics.indexOf(x); return u.every((x, i) => i === 0 || idx(u[i - 1]) < idx(x)); }));
  // overdue with end date: a topic whose cascade would cross the date is reported
  p = await mk({ end: 4 }); await p.evaluate(() => { const s = state.subjects[0], o = {}; Object.keys(s.schedule).sort().forEach(d => { o[addDays(d, -2)] = s.schedule[d]; }); s.schedule = o; save(); });
  r = await p.evaluate(() => { const s = state.subjects[0]; return moveTopicEx(s.id, 'Alpha', todayISO()); });
  ok('overdue with end date: moving to today never pushes the future past the date', !r.blocked, r.msg);
  // lock on + overdue: still allowed (moving later)
  p = await mk({ lock: true }); await p.evaluate(() => { const s = state.subjects[0], o = {}; Object.keys(s.schedule).sort().forEach(d => { o[addDays(d, -3)] = s.schedule[d]; }); s.schedule = o; save(); moveAllToToday(''); });
  ok('overdue with lock on: Move all to today works', await p.evaluate(() => overdueTopics(null).length === 0));
  ok('overdue with lock on: toast says how many moved', /\d topics? moved to today/.test(await p.evaluate(() => document.getElementById('toast').textContent)));

  // ---- the message counts every topic that moved, not only the first one
  const toastText = p => p.evaluate(() => document.getElementById('toast').textContent);
  // Slide the whole saved plan back by n days, as if the student had been away that long.
  const away = (p, n) => p.evaluate(n => { const s = state.subjects[0], o = {}; Object.keys(s.schedule).sort().forEach(d => { o[addDays(d, -n)] = s.schedule[d]; }); s.schedule = o; save(); render(); }, n);
  p = await mk(); await away(p, 3); await p.evaluate(() => moveAllToToday(''));
  ok('move all: the message counts all three overdue topics', /^3 topics moved to today/.test(await toastText(p)), await toastText(p));
  p = await mk(); await away(p, 1); await p.evaluate(() => moveAllToToday(''));
  ok('move all: one overdue topic is counted as one', /^1 topic moved to today/.test(await toastText(p)), await toastText(p));

  // ---- Spread over my remaining days (flag spreadMissed)
  const EIGHT = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8'];
  const spread = p => p.evaluate(() => spreadMissed(''));
  const perDayOf = f => Object.values(f).reduce((o, d) => { o[d] = (o[d] || 0) + 1; return o; }, {});
  const inOrder = (f, names) => names.every((x, i) => i === 0 || f[names[i - 1]] <= f[x]);
  p = await mk({ topics: EIGHT, end: 21 }); await away(p, 6); await p.evaluate(() => { state.subjects[0].endDate = addDays(todayISO(), 15); save(); }); await spread(p); f = await first(p);
  ok('spread: the reported case (8 topics, 6 days missed, 15 days left) becomes one topic a day', eq(f, { T1: 0, T2: 1, T3: 2, T4: 3, T5: 4, T6: 5, T7: 6, T8: 7 }), JSON.stringify(f));
  ok('spread: nothing is overdue afterwards', await p.evaluate(() => overdueTopics(null).length === 0));
  ok('spread: each topic keeps all its blocks on one day', Object.values(await days(p)).every(d => d.length === 1));
  ok('spread: the message says how many topics, the pace and the last day', /^8 topics spread/.test(await toastText(p)) && /1 topic a day/.test(await toastText(p)) && (await toastText(p)).includes(await p.evaluate(() => shortDate(addDays(todayISO(), 7)))), await toastText(p));
  p = await mk({ topics: EIGHT, end: 8 }); await away(p, 6); await p.evaluate(() => { state.subjects[0].endDate = addDays(todayISO(), 4); save(); }); await spread(p); f = await first(p);
  ok('spread: a close due date evens the load out (3,3,2) and keeps the day before it and the due date free', eq(perDayOf(f), { 0: 3, 1: 3, 2: 2 }) && inOrder(f, EIGHT), JSON.stringify(f));
  ok('spread: the message names the day kept free for review', (await toastText(p)).includes(await p.evaluate(() => shortDate(addDays(todayISO(), 3)) + ' stays free for review')), await toastText(p));
  // review day: plan of five topics, one a day, due in `end` days; `offs` are day offsets the student never studies
  const review = async (end, offs = []) => { const q = await mk({ end: 20 }); await away(q, 3); await q.evaluate(([end, offs]) => { const s = state.subjects[0]; s.offDays = offs.map(n => new Date(addDays(todayISO(), n) + 'T12:00:00Z').getUTCDay()).sort(); s.endDate = addDays(todayISO(), end); spreadMissed(''); }, [end, offs]); const r = { f: await first(q), msg: await toastText(q), note: await q.evaluate(() => state.subjects[0].scheduleNote) }; await q.context().close(); return r; };
  let rv = await review(6); ok('review day: work that just fits ends two days before the due date, at the normal pace', eq(perDayOf(rv.f), { 0: 1, 1: 1, 2: 1, 3: 1, 4: 1 }), JSON.stringify(rv));
  rv = await review(5); ok('review day: one day less doubles up early instead of using the review day', eq(perDayOf(rv.f), { 0: 2, 1: 1, 2: 1, 3: 1 }), JSON.stringify(rv));
  rv = await review(5, [4]); ok('review day: if the day before is a day off, the last study day before it is kept free', eq(perDayOf(rv.f), { 0: 2, 1: 2, 2: 1 }), JSON.stringify(rv));
  rv = await review(2); ok('review day: due in two days, everything goes on today and tomorrow stays free', eq(perDayOf(rv.f), { 0: 5 }) && !/no day left/.test(rv.msg), JSON.stringify(rv));
  rv = await review(1); ok('review day: due tomorrow, everything goes on today and the student is told', eq(perDayOf(rv.f), { 0: 5 }) && /no day left to keep free for review/.test(rv.msg) && /no day left to keep free for review/.test(rv.note), JSON.stringify(rv));
  rv = await review(0); ok('review day: due today, everything goes on today and the student is told', eq(perDayOf(rv.f), { 0: 5 }) && /no day left to keep free for review/.test(rv.msg), JSON.stringify(rv));
  // days off
  p = await mk({ topics: EIGHT, end: 20 }); await away(p, 6);
  const off = await p.evaluate(() => { const s = state.subjects[0], wd = n => new Date(addDays(todayISO(), n) + 'T12:00:00Z').getUTCDay(); s.offDays = [wd(0), wd(2)].sort(); s.endDate = addDays(todayISO(), 6); spreadMissed(''); return Object.keys(s.schedule).filter(d => d >= todayISO()).map(d => ({ d, study: studyDay(s, d), n: new Set(s.schedule[d].map(baseTopic)).size, in: d <= s.endDate })); });
  ok('spread: nothing lands on a day off, even when today is one', off.length === 3 && off.every(x => x.study && x.in), JSON.stringify(off));
  // finished work, time and videos
  p = await mk({ end: 20 }); await away(p, 3);
  const keep = await p.evaluate(() => { const s = state.subjects[0], all = Object.values(s.schedule).flat(), b = (t, y) => all.find(a => baseTopic(a) === t && a.type === y); setTopicComplete(s, 'Alpha', true); const w = b('Beta', 'Watch'); w.done = true; w.actualSec = 900; const g = b('Gamma', 'Watch'); g.actualSec = 300; g.savedVideo = 'https://youtu.be/abcdefghijk'; save(); const dump = () => Object.keys(s.schedule).sort().flatMap(d => s.schedule[d].map(a => [a.id, a.type, a.done, a.actualSec || 0, a.savedVideo || ''].join())).sort().join('|'); const at = t => Object.keys(s.schedule).filter(d => s.schedule[d].some(a => baseTopic(a) === t && a.done)).join(); const before = [dump(), at('Alpha'), at('Beta')]; spreadMissed(''); return { before, after: [dump(), at('Alpha'), at('Beta')], topics: s.topics.join() }; });
  f = await first(p);
  ok('spread: no block, time or saved video is lost or changed', keep.before[0] === keep.after[0]);
  ok('spread: finished topics and finished blocks stay on their day', keep.before[1] === keep.after[1] && keep.before[2] === keep.after[2]);
  ok('spread: only unfinished topics get a new day, the topic list is unchanged', eq(f, { Beta: 0, Gamma: 1, Delta: 2, Epsilon: 3 }) && keep.topics === 'Alpha,Beta,Gamma,Delta,Epsilon', JSON.stringify(f));
  // Mastery lock
  p = await mk({ lock: true, end: 20 }); await p.evaluate(() => { const s = state.subjects[0], t = todayISO(), a = s.schedule[t]; s.schedule[t] = s.schedule[addDays(t, 3)]; s.schedule[addDays(t, 3)] = a; save(); }); await away(p, 2); await spread(p); f = await first(p);
  ok('spread, lock on: topics follow the plan order even if the saved days did not', eq(f, { Alpha: 0, Beta: 1, Gamma: 2, Delta: 3, Epsilon: 4 }), JSON.stringify(f));
  // no due date, and a due date that has passed
  p = await mk({ perDay: 2 }); await away(p, 2); await spread(p); f = await first(p);
  ok('spread, no due date: uses the pace of the plan from today', eq(f, { Alpha: 0, Beta: 0, Gamma: 1, Delta: 1, Epsilon: 2 }), JSON.stringify(f));
  p = await mk({ end: 4 }); await away(p, 8); await p.evaluate(() => { state.subjects[0].endDate = addDays(todayISO(), -2); save(); }); await spread(p); f = await first(p);
  ok('spread, due date passed: uses the pace of the plan and says so', eq(f, { Alpha: 0, Beta: 1, Gamma: 2, Delta: 3, Epsilon: 4 }) && /has passed/.test(await toastText(p)), await toastText(p));
  // it cannot fit
  p = await mk({ topics: EIGHT, end: 7 }); await away(p, 7); await p.evaluate(() => { state.subjects[0].endDate = addDays(todayISO(), 0); save(); }); await spread(p); f = await first(p);
  ok('spread: too much for the days left is said plainly, on screen and in the plan note', /too much|hours/i.test(await toastText(p)) && /later due date/.test(await toastText(p)) && /later due date/.test(await p.evaluate(() => state.subjects[0].scheduleNote)), await toastText(p));
  p = await mk({ end: 10 }); await away(p, 3); const none = await p.evaluate(() => { const s = state.subjects[0], wd = n => new Date(addDays(todayISO(), n) + 'T12:00:00Z').getUTCDay(); s.offDays = [wd(0), wd(1)].sort(); s.endDate = addDays(todayISO(), 1); save(); const b4 = JSON.stringify(s.schedule); spreadMissed(''); return JSON.stringify(s.schedule) === b4; });
  ok('spread: no study day left before the due date moves nothing and says so', none && /No study days are left/.test(await toastText(p)), await toastText(p));
  // other plans, reload, and the button
  p = await mk({ end: 20 }); await p.evaluate(() => { goAdd(); draft.name = 'Other'; draft.topics = ['Zed', 'Yan']; savePlan(); }); await away(p, 3);
  const oth = await p.evaluate(() => JSON.stringify(state.subjects[1].schedule)); await spread(p);
  ok('spread: a plan with nothing overdue is not touched', await p.evaluate(x => JSON.stringify(state.subjects[1].schedule) === x, oth));
  const was = await p.evaluate(() => JSON.stringify(state.subjects[0].schedule)); await p.waitForTimeout(300); await p.reload();
  ok('spread: the new days survive a reload', await p.evaluate(x => JSON.stringify(state.subjects[0].schedule) === x, was));
  const btn = p => p.getByRole('button', { name: 'Spread over my remaining days' });
  p = await mk({ end: 20 }); await away(p, 3); await p.goto(URL0 + '?flag=spreadMissed:off'); ok('spread: turning the flag off hides the button', await btn(p).count() === 0);
  await p.goto(URL0 + '?flag=spreadMissed:default'); ok('spread: the button sits next to Move all to today', await btn(p).count() === 1 && await p.getByRole('button', { name: 'Move all to today' }).count() === 1);
  await btn(p).click(); ok('spread: pressing it clears the Overdue notice', await p.getByRole('region', { name: 'Overdue topics' }).count() === 0 && (await first(p)).Epsilon === 4, JSON.stringify(await first(p)));

  // ---- topics outside the plan list and other plans are untouched
  p = await mk(); await p.evaluate(() => { goAdd(); draft.name = 'Other'; draft.topics = ['Zed', 'Yan']; savePlan(); });
  const other = await p.evaluate(() => JSON.stringify(state.subjects[1].schedule)); await p.evaluate(() => moveTopicEx(state.subjects[0].id, 'Beta', addDays(todayISO(), 5)));
  ok('another plan is not touched', await p.evaluate(x => JSON.stringify(state.subjects[1].schedule) === x, other));
  p = await mk(); await p.evaluate(() => { const s = state.subjects[0]; s.schedule[addDays(todayISO(), 1)].push({ id: 'zz1', type: 'Watch', topic: 'Not in plan', durationMin: 10, done: false }); save(); });
  r = await p.evaluate(() => moveTopicEx(state.subjects[0].id, 'Not in plan', addDays(todayISO(), 3)));
  ok('a topic that is not in the plan list moves alone, no cascade', r.n === 1 && r.shifted === 0 && (await first(p)).Gamma === 2);

  // ---- UI: the toast says what happened
  p = await mk(); await p.evaluate(() => { const s = state.subjects[0]; state.currentSubjectId = s.id; state.view = 'subject'; render(); showMove(s.id, 'Beta'); });
  await p.fill('#mvDate', await p.evaluate(() => addDays(todayISO(), 3))); await p.click('text=Move topic'); await p.waitForTimeout(150);
  ok('UI: toast names the date and the topics that moved forward', /Moved to .*3 other topics were moved forward/.test(await p.evaluate(() => document.getElementById('toast').textContent)), await p.evaluate(() => document.getElementById('toast').textContent));
  ok('UI: the move box closes after a successful move', await p.locator('#mvDate').count() === 0);

  // ---- Overdue card on a phone, and long saved videos (reported on a 390px iPhone: word-per-line columns, one topic showing 3 h 42 min)
  p = await mk({ topics: ['Trigonometric integrals', 'Trigonometric substitution', 'Partial fractions'] });
  const sum = (pg, t) => pg.evaluate(t => { const s = state.subjects[0]; return Object.values(s.schedule).flat().filter(a => baseTopic(a) === t).reduce((n, a) => n + a.durationMin, 0); }, t);
  const tot0 = await sum(p, 'Trigonometric integrals');
  await p.evaluate(() => { const s = state.subjects[0]; s.name = 'MAC 2312 Calculus II syllabus'; const t = todayISO(), y = addDays(t, -1); s.schedule[y] = s.schedule[t]; delete s.schedule[t]; save(); });
  await p.setViewportSize({ width: 390, height: 800 }); await p.evaluate(() => { go('dashboard'); }); await p.waitForTimeout(200);
  const lay = await p.evaluate(() => { const r = document.querySelector('.catch-row'); if (!r) return null; const L = r.querySelector('.tlink').getBoundingClientRect(), G = r.querySelector('.grow').getBoundingClientRect(), B = r.querySelector('button:last-child').getBoundingClientRect(), E = r.querySelector('.est').getBoundingClientRect(), R = r.getBoundingClientRect(); return { nameW: G.width, rowW: R.width, btnBelow: B.top >= L.bottom - 1, estBelow: E.top >= L.bottom - 1, right: B.right <= R.right + 1, scroll: document.documentElement.scrollWidth <= innerWidth, nameH: L.height, dash: getComputedStyle(r.querySelector('.subj-dash')).display }; });
  ok('overdue card on a 390px phone: the name takes the full row, not a narrow column', lay && lay.nameW > lay.rowW * 0.8 && lay.nameH < 120, JSON.stringify(lay));
  ok('overdue card on a 390px phone: time and button sit on their own line, inside the card, no sideways scroll', lay && lay.btnBelow && lay.estBelow && lay.right && lay.scroll && lay.dash === 'none', JSON.stringify(lay));
  ok('phone: the plan and topic names are announced as separate words', /syllabus\s+Trigonometric integrals/.test(await p.locator('.catch-row .tlink').ariaSnapshot()), await p.locator('.catch-row .tlink').ariaSnapshot());
  await p.setViewportSize({ width: 1280, height: 900 }); await p.waitForTimeout(150);
  ok('desktop: the names are announced with the dash between them', /syllabus\s+—\s+Trigonometric integrals/.test(await p.locator('.catch-row .tlink').ariaSnapshot()), await p.locator('.catch-row .tlink').ariaSnapshot());
  await p.setViewportSize({ width: 390, height: 800 });
  await p.evaluate(() => moveToToday(state.subjects[0].id, 'Trigonometric integrals'));
  ok('Move to today keeps the topic time exactly (nothing counted twice)', await sum(p, 'Trigonometric integrals') === tot0, tot0 + ' vs ' + await sum(p, 'Trigonometric integrals'));
  ok('moved topic is counted once on Today, with the same time as before', await p.evaluate(t => { const l = dayTopics(todayISO()).filter(x => x.t === t); return l.length === 1 && dayMinutes(l[0].blocks) === topicEst(l[0].s, t); }, 'Trigonometric integrals'));
  const vid = sec => ({ id: 'abcdefghijk', title: 'Long lecture', channel: 'X', durationSec: sec, thumb: '', embeddable: true });
  r = await p.evaluate(v => { const s = state.subjects[0]; applyVideo(s, 'Trigonometric substitution', v, true); return { watch: topicBlocks(s, 'Trigonometric substitution').Watch[0].a.durationMin, est: topicEst(s, 'Trigonometric substitution'), real: v.durationSec }; }, vid(13320));
  ok('a 3 h 42 min lecture adds at most 90 min of Watch time, not 222', r.watch === 90 && r.est < 222, JSON.stringify(r));
  r = await p.evaluate(v => { const s = state.subjects[0]; applyVideo(s, 'Partial fractions', v, true); return topicBlocks(s, 'Partial fractions').Watch[0].a.durationMin; }, vid(15 * 60));
  ok('a normal 15 minute video still sets exactly 15 min', r === 15);
  r = await p.evaluate(v => { const s = state.subjects[0], a = topicBlocks(s, 'Trigonometric substitution').Watch[0].a; return a.video.durationSec; }, 0);
  ok('the video keeps its real length (only the planned time is capped)', r === 13320);
  // already saved plan: a long unwatched video counts as 90 min wherever time is shown, the saved number is not rewritten
  r = await p.evaluate(() => { const s = state.subjects[0], w = topicBlocks(s, 'Trigonometric substitution').Watch[0].a, q = topicBlocks(s, 'Partial fractions').Watch[0].a; w.durationMin = 222; q.durationMin = 222; q.done = false; q.actualSec = 777; q.video = { id: 'abcdefghijk', title: 'x', channel: 'y', durationSec: 13320 }; normalizeState(); const stored0 = w.durationMin, storedQ = q.durationMin, t0 = totalsFor(s).total * 60; w.durationMin = 90; const t1 = totalsFor(s).total * 60; const before = totalsFor(s).total; q.done = true; const after = totalsFor(s).total, dn = totalsFor(s).done * 60; w.durationMin = 222; return { before, after, dn, stored: stored0, day: dayMinutes([w]), same: Math.round(t0) === Math.round(t1), qd: storedQ, qa: q.actualSec, qday: dayMinutes([q]) }; });
  ok('saved plan with a 222 min Watch block and a 3 h 42 min video is shown and totalled as 90 min', r.day === 90 && r.same, JSON.stringify(r));
  ok('the saved 222 is not rewritten (no change to saved data), so sync and old backups see what they always saw', r.stored === 222, JSON.stringify(r));
  ok('completing a long-video block never changes the plan total, and recorded time is untouched', r.qd === 222 && r.qa === 777 && r.qday === 90 && r.before === r.after && Math.round(r.dn) === 90, JSON.stringify(r));
  r = await p.evaluate(() => { const s = state.subjects[0], q = topicBlocks(s, 'Partial fractions').Watch[0].a; q.durationMin = 222; go('progress'); return { title: blockTitle(q), txt: document.body.innerText }; });
  ok('block title and Progress page show 90 min (not 222) for a long-video block', /~90 min/.test(r.title) && /estimated 1 h 30 min/.test(r.txt) && !/3 h 42 min/.test(r.txt), r.title + ' | ' + (r.txt.match(/Across[^.]*\./) || [''])[0]);
  r = await p.evaluate(() => { const s = state.subjects[0], q = topicBlocks(s, 'Partial fractions').Watch[0].a, a0 = blockMin(q), t0 = totalsFor(s); q.video = { id: 'zzzzzzzzzzz', title: 'short', channel: 'y', durationSec: 900 }; return { a0, a1: blockMin(q), t0: t0.total + '/' + t0.done, t1: totalsFor(s).total + '/' + totalsFor(s).done, stored: q.durationMin }; });
  ok('a finished long-video block keeps its 90 min and the totals when its video is replaced by a shorter one', r.a0 === 90 && r.a1 === 90 && r.t0 === r.t1 && r.stored === 222, JSON.stringify(r));
  // long topic title on a phone (rule restored after the layout change)
  r = await p.evaluate(() => { const s = state.subjects[0], long = 'Pneumonoultramicroscopicsilicovolcanoconiosis-and-other-extremely-long-unbroken-topic-title-for-phones ' + 'word '.repeat(12); s.topics.push(long); generateSchedule(s); save(); openTopic(s.id, long); const h = document.querySelector('.tc-h h1'); return h ? { fs: parseFloat(getComputedStyle(h).fontSize), fits: document.documentElement.scrollWidth <= innerWidth, hasDesign: document.documentElement.className } : null; });
  ok('long topic title on a 390px phone stays within the screen with the smaller heading size', r && r.fs <= 22.5 && r.fits, JSON.stringify(r));
  await p.context().close();

  ok('no page errors', errs.length === 0, errs.join(' | '));
  console.log(pass + ' passed, ' + fail + ' failed'); await b.close(); srv.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
