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
    await p.route(/workers\.dev|youtube/, r => r.abort()); await p.goto(URL0);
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

  ok('no page errors', errs.length === 0, errs.join(' | '));
  console.log(pass + ' passed, ' + fail + ' failed'); await b.close(); srv.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
