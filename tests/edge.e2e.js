#!/usr/bin/env node
// Edge-case and failure tests: rapid clicks, refresh mid-action, broken backup imports, corrupt storage, offline, Worker and Firebase failures.
// Throwaway data only. What cannot be tested here (a real Worker outage, live Firebase sign-in, real network loss on a device) is NOT claimed:
// the last check lists those limits so every audit report repeats them.
// Run: NODE_PATH=$(npm root -g) node tests/edge.e2e.js [index.html]
const Q = require('./lib/qa'); const t = Q.counter();
const KNOWN = new Set([]); const check = (n, c, d) => { if (!c && KNOWN.has(n)) { console.log('KNOWN ' + n + (d !== undefined ? '  [' + d + ']' : '')); return; } t.ok(n, c, d); };
(async () => {
  const qa = await Q.start(process.argv[2], { off: ['askFirst'] }); /* the longer form; the first page of today is in ask.e2e.js */ const alive = async p => (await p.evaluate(() => document.body.innerText.trim().length)) > 50;
  // ---- broken backup imports: every bad file is refused or ignored, and the existing data is untouched
  const importWith = async (p, text) => { await p.evaluate('go("settings")'); await p.click('.backup-card details summary'); await p.fill('#importJson', text); await p.evaluate('document.getElementById("importChk").checked=true'); await p.evaluate('importData()'); await p.waitForTimeout(250); };
  const bad = { 'empty text': '', 'not JSON': 'this is not json {{{', 'JSON but not a backup': '{"hello":"world"}', 'subjects is a string': '{"subjects":"nope"}', 'subjects holds numbers': '{"subjects":[1,2,null,"x"]}', 'truncated backup': JSON.stringify(Q.fullState()).slice(0, 200), 'cut-off array': '[[[[[[[[[[' , 'script in names': JSON.stringify({ subjects: [{ id: 'z', name: '<img src=x onerror=window.__xss=1>', topics: ['a'] }] }) };
  for (const [name, text] of Object.entries(bad)) {
    const p = await qa.newPage('', Q.fullState()); await qa.prime(p); const before = await p.evaluate(() => JSON.stringify(state.subjects.map(s => s.id)));
    await importWith(p, text);
    const after = await p.evaluate(() => state.subjects.map(s => s.id)); const ok = name === 'script in names' ? await p.evaluate(() => window.__xss === undefined) : JSON.stringify(after) === before;
    check(`import "${name}": the app stays usable and existing plans are untouched`, ok && await alive(p), JSON.stringify(after));
    await p.context().close();
  }
  { const p = await qa.newPage('', Q.fullState()); await qa.prime(p); const bk = await p.evaluate(() => JSON.stringify({ subjects: state.subjects, quickTasks: state.quickTasks })); const n0 = await p.evaluate(() => state.subjects.length);
    await importWith(p, bk); check('import of a good backup works and adds plans without removing any', await p.evaluate(() => state.subjects.length) >= n0 && await alive(p)); await p.context().close(); }
  // ---- test countdown (flag `countdown`): off by default, and when on it shows days left from the end date
  { const p = await qa.newPage('', Q.fullState());
    check('countdown is hidden while its flag is off', await p.evaluate(() => { go('dashboard'); return !/days left|Test is today/.test(document.body.innerText); }));
    check('countdown (flag on) shows days left and a daily amount', await p.evaluate(() => { FLAG_DEFAULTS.countdown = true; state.subjects[0].endDate = addDays(todayISO(), 12); go('dashboard'); render(); return /12 days left/.test(document.body.innerText) && !/ h a day/.test(document.body.innerText.replace(/about \d+ min a day/g,'')) ; }));
    check('countdown daily amount is in minutes (600 min left over 12 days = 50 min a day)', await p.evaluate(() => { const s = state.subjects[0]; s.schedule = {}; s.schedule[addDays(todayISO(), 3)] = [{ type: 'learn', topic: s.topics[0], durationMin: 600, done: false }]; render(); return /about 50 min a day/.test(document.body.innerText); }));
    check('countdown ignores an impossible date instead of showing NaN', await p.evaluate(() => { state.subjects[0].endDate = '2027-13-45'; render(); return !/NaN/.test(document.body.innerText); }));
    await p.context().close(); }
  // ---- progress empty state, readable chart label, finished-plan wording, flashcard side label
  { const p = await qa.newPage('', Q.fullState());
    check('progress shows an empty-state message (no 0-of-0 tiles) when there are no plans', await p.evaluate(() => { const keep = state.subjects; state.subjects = []; go('progress'); render(); const ok = !!document.querySelector('.empty') && !document.querySelector('.tile'); state.subjects = keep; return ok; }));
    check('progress bar chart label lists the daily study times for screen readers', await p.evaluate(() => { go('progress'); render(); const l = document.querySelector('.bars').getAttribute('aria-label'); return /Time studied per day, last 7 days: /.test(l) && /\d/.test(l); }));
    check('study time uses the two largest clock units or days, hours and minutes', await p.evaluate(() =>
      [0,59,60,3599,3600,86399,86400,93784].map(fmtStudied).join('|') === '0s|59s|1m 0s|59m 59s|1h 0m|23h 59m|1d 0h 0m|1d 2h 3m'));
    check('Progress includes older time in the total and only recent time in the bars', await p.evaluate(() => {
      state.activity = { [todayISO()]: {sec:65}, [addDays(todayISO(),-8)]: {sec:86400} };
      state.stopwatch.running = false;
      render();
      return document.querySelector('#studyTotal').textContent === '1d 0h 1m' && document.querySelector('.bar:last-child .study-label').textContent === '1m 5s' && document.querySelector('#studyChart').textContent.includes('This week: 1m 5s');
    }));
    check('exponents are raised and markup in a question stays escaped', await p.evaluate(() =>
      mathHTML('x^12 + 10^-3 + e^(2x) <b>') === 'x<sup>12</sup> + 10<sup>-3</sup> + e<sup>2x</sup> &lt;b&gt;'));
    check('a finished plan says complete instead of "about 0 min left"', await p.evaluate(() => { const s = state.subjects[0]; const keep = JSON.stringify(s.schedule); Object.values(s.schedule || {}).forEach(l => l.forEach(a => { a.done = true; })); go('progress'); render(); const txt = document.body.innerText; s.schedule = JSON.parse(keep); return !/about 0 min left/.test(txt); }));
    await p.context().close(); }
  // ---- study days (flag `studyDays`, off by default): the planner never schedules on days off, but old plans are unchanged
  { const p = await qa.newPage('', Q.fullState());
    const gen = (body) => p.evaluate(body);
    const same = await p.evaluate(() => { FLAG_DEFAULTS.studyDays = false; const mk = off => { const s = { id: 'x', name: 'X', topics: ['a1','a2','a3','a4','a5','a6'], schedule: {}, endDate: '' }; if (off) s.offDays = off; generateSchedule(s); return JSON.stringify(Object.keys(s.schedule).sort().map(d => [d, s.schedule[d].map(a => a.type + a.topic)])) + s.scheduleNote; }; return mk(null) === mk([6, 0, 3]); });
    check('days off: with the flag off, offDays is ignored and the schedule is identical', same);
    const wk = await p.evaluate(() => { FLAG_DEFAULTS.studyDays = true; const s = { id: 'y', name: 'Y', topics: Array.from({ length: 10 }, (_, i) => 'a' + i), schedule: {}, endDate: '', offDays: [6, 0] }; generateSchedule(s); const days = Object.keys(s.schedule); return { n: days.length, bad: days.filter(d => [0, 6].includes(new Date(d + 'T12:00:00Z').getUTCDay())).length }; });
    check('days off (flag on): no topic is planned on Saturday or Sunday', wk.n >= 8 && wk.bad === 0, JSON.stringify(wk));
    const pace = await p.evaluate(() => { const wd = n => new Date(addDays(todayISO(), n) + 'T12:00:00Z').getUTCDay(); const s = { id: 'z', name: 'Z', topics: Array.from({ length: 12 }, (_, i) => 'b' + i), schedule: {}, endDate: addDays(todayISO(), 6), offDays: [wd(1), wd(2)] }; generateSchedule(s); const per = {}; Object.keys(s.schedule).forEach(d => { per[d] = s.schedule[d].filter(a => a.type === 'Watch').length; }); return { max: Math.max(...Object.values(per)), last: Object.keys(per).sort().pop(), end: s.endDate, note: s.scheduleNote, off: s.offDays, onOff: Object.keys(per).filter(d => s.offDays.includes(new Date(d + 'T12:00:00Z').getUTCDay())).length }; });
    check('days off: an end date counts only study days (12 topics, 5 study days, the last two kept free = 4 a day) and the note says so', pace.max === 4 && pace.last <= pace.end && pace.onOff === 0 && /study days only/.test(pace.note), JSON.stringify(pace));
    const far = await p.evaluate(() => { const s = { id: 'w', name: 'W', topics: Array.from({ length: 40 }, (_, i) => 'c' + i), schedule: {}, endDate: '', offDays: [0, 1, 2, 3, 4, 5] }; generateSchedule(s); return Object.keys(s.schedule).filter(d => new Date(d + 'T12:00:00Z').getUTCDay() !== 6).length; });
    check('days off: with six days off every topic still lands on the one study day (no leak onto days off)', far === 0, far);
    const none = await p.evaluate(() => { const wd = n => new Date(addDays(todayISO(), n) + 'T12:00:00Z').getUTCDay(); const s = { id: 'v', name: 'V', topics: ['d1', 'd2', 'd3'], schedule: {}, endDate: addDays(todayISO(), 1), offDays: [wd(0), wd(1)] }; generateSchedule(s); return s.scheduleNote; });
    check('days off: when no study day falls before the end date, the note says topics fall after it (not "finishes by")', /None of your study days/.test(none) && !/finishes by/.test(none), none);
    // review day: new plans keep the due date and the last study day before it free of new topics. end and offs are days from today; per counts topics by day offset.
    const rd = (n, end, offs = [], extra = {}) => p.evaluate(([n, end, offs, extra]) => { FLAG_DEFAULTS.studyDays = true; const t0 = todayISO(), s = Object.assign({ id: 'rd', name: 'RD', topics: Array.from({ length: n }, (_, i) => 'r' + i), schedule: {}, endDate: end === null ? '' : addDays(t0, end), offDays: offs.map(o => new Date(addDays(t0, o) + 'T12:00:00Z').getUTCDay()) }, extra); generateSchedule(s); const per = {}; Object.keys(s.schedule).sort().forEach(d => { per[daysBetween(t0, d)] = s.schedule[d].filter(a => a.type === 'Watch').length; }); return { per: JSON.stringify(per), note: s.scheduleNote, free: end > 0 ? shortDate(addDays(t0, end - 1)) + ' stays free for review' : '' }; }, [n, end, offs, extra]);
    const noDay = /no day left to keep free for review/;
    let v = await rd(5, 6); check('review day: five topics due in six days keep the normal pace and the last two days free', v.per === '{"0":1,"1":1,"2":1,"3":1,"4":1}' && !/Pace raised|review/.test(v.note), JSON.stringify(v));
    v = await rd(5, 5); check('review day: one day less raises the pace instead of using the review day, and the note names it', v.per === '{"0":2,"1":2,"2":1}' && /Pace raised to 2/.test(v.note) && v.note.includes(v.free), JSON.stringify(v));
    v = await rd(6, 5, [4]); check('review day: when the day before is a day off, the last study day before it stays free', v.per === '{"0":2,"1":2,"2":2}', JSON.stringify(v));
    v = await rd(3, 2); check('review day: due in two days, everything goes on today', v.per === '{"0":3}' && !noDay.test(v.note), JSON.stringify(v));
    v = await rd(3, 1); check('review day: due tomorrow, everything goes on today, nothing new on the due date, and the note says no review day is left', v.per === '{"0":3}' && noDay.test(v.note), JSON.stringify(v));
    v = await rd(3, 0); check('review day: due today, everything goes on today and the note says no review day is left', v.per === '{"0":3}' && noDay.test(v.note), JSON.stringify(v));
    v = await rd(22, 3); check('review day: more than 10 topics a day uses the review day rather than going past the due date, and says so', v.per === '{"0":10,"1":10,"2":2}' && /too many topics to keep a day free for review/.test(v.note) && !/fall after it/.test(v.note), JSON.stringify(v));
    v = await rd(41, 3); check('review day: topics that cannot fit at all are still said to fall after the due date', v.per === '{"0":10,"1":10,"2":10,"3":10,"4":1}' && /some topics fall after it/.test(v.note), JSON.stringify(v));
    const v0 = await rd(4, null), v1 = await rd(4, -2); check('review day: plans with no due date or a past one are built as before', v0.per === '{"0":1,"1":1,"2":1,"3":1}' && v1.per === v0.per && !/review/.test(v0.note + v1.note) && /already passed/.test(v1.note), JSON.stringify([v0, v1]));
    const sv = await qa.newPage('', Q.fullState()); const days5 = q => q.evaluate(() => Object.keys(state.subjects[0].schedule).sort().filter(d => state.subjects[0].schedule[d].length).map(d => daysBetween(todayISO(), d)).join());
    await sv.evaluate(() => { const s = state.subjects[0]; Object.assign(s, { topics: ['o0', 'o1', 'o2', 'o3', 'o4'], endDate: '', offDays: [], topicsPerDay: 1, schedule: {}, topicMeta: {} }); generateSchedule(s); s.endDate = addDays(todayISO(), 4); save(); });
    const b4 = await days5(sv); await sv.waitForTimeout(300); await sv.reload(); const onLoad = await days5(sv); await sv.evaluate(() => { goEdit(state.subjects[0].id); savePlan(); }); const edited = await days5(sv);
    check('review day: a saved plan keeps its days when the page loads and picks up the rule only when the student saves an edit', b4 === '0,1,2,3,4' && onLoad === b4 && edited === '0,1,2', JSON.stringify([b4, onLoad, edited])); await sv.context().close();
    const ed = await p.evaluate(() => { state.subjects[0].offDays = []; state.view = 'dashboard'; goEdit(state.subjects[0].id); render(); const boxes = document.querySelectorAll('input[data-click="toggleOffDay"]').length; document.querySelector('input[data-click="toggleOffDay"][data-a="6"]').click(); const ticked = draft.offDays.indexOf(6) >= 0; for (let d = 0; d < 7; d++) if (draft.offDays.indexOf(d) < 0) draft.offDays.push(d); savePlan(); const refused = state.view === 'plan' && /at least one study day/.test(draft.err || ''); draft.offDays = [6]; savePlan(); return { boxes, ticked, refused, saved: state.subjects[0].offDays }; });
    check('days off: the editor has seven real boxes, refuses all seven days off, and saves the chosen days', ed.boxes === 7 && ed.ticked && ed.refused && (ed.saved || []).join() === '6', JSON.stringify(ed));
    const mv = await p.evaluate(() => { const s = state.subjects[0]; s.endDate = ''; let sat = todayISO(); for (let i = 0; i < 8; i++) { if (new Date(sat + 'T12:00:00Z').getUTCDay() === 6) break; sat = addDays(sat, 1); } const r = moveTopicEx(s.id, s.topics[0], sat); return { r, sat }; });
    check('days off: moving a topic onto a day off by hand is still allowed', !mv.r.blocked && mv.r.n > 0, JSON.stringify(mv));
    const mvl = await p.evaluate(() => { FLAG_DEFAULTS.studyDays = true; const s = { id: 'm', name: 'M', topics: ['m1','m2','m3','m4','m5','m6'], schedule: {}, endDate: '', offDays: [6, 0], cards: [] }; state.subjects.push(s); generateSchedule(s); let sat = addDays(todayISO(), 10); while (new Date(sat + 'T12:00:00Z').getUTCDay() !== 6) sat = addDays(sat, 1); const r = moveTopicEx('m', 'm1', sat); const where = {}; Object.keys(s.schedule).forEach(d => s.schedule[d].forEach(a => { (where[baseTopic(a)] = where[baseTopic(a)] || new Set()).add(d); })); const bad = Object.keys(where).filter(t => t !== 'm1').filter(t => [...where[t]].some(d => d >= todayISO() && [0, 6].includes(new Date(d + 'T12:00:00Z').getUTCDay()))); const m1 = [...where.m1]; state.subjects.pop(); return { n: r.n, blocked: r.blocked, bad, m1onSat: m1.length > 0 && m1.every(d => d === sat) }; });
    check('days off: moving a topic later shifts the topics after it onto study days only (the moved topic may sit on a day off)', mvl.n > 0 && !mvl.blocked && mvl.bad.length === 0 && mvl.m1onSat, JSON.stringify(mvl));
    const rc = await p.evaluate(() => { FLAG_DEFAULTS.studyDays = true; let fri = addDays(todayISO(), 1); while (new Date(fri + 'T12:00:00Z').getUTCDay() !== 5) fri = addDays(fri, 1); const mk = off => { const s = { id: 'r', name: 'R', topics: ['r1'], schedule: {}, endDate: '', cards: [] }; if (off) s.offDays = off; s.schedule[fri] = [{ id: 'a1', type: 'Watch', topic: 'r1', durationMin: 10, done: false }]; return s; }; const cnt = (s, d) => { try { const x = recallFor(s, d); return Array.isArray(x) ? x.length : (x ? 1 : 0); } catch (e) { return -1; } }; const sat = addDays(fri, 1), mon = addDays(fri, 3); const withOff = mk([6, 0]), none = mk(null); return { satOff: cnt(withOff, sat), monOff: cnt(withOff, mon), satNone: cnt(none, sat) }; });
    check('days off: recall counts study days (due Monday, not on the Saturday day off); without days off it is unchanged', rc.satOff === 0 && rc.monOff > 0 && rc.satNone > 0, JSON.stringify(rc));
    await p.context().close(); }
  // ---- "I have N minutes" (flag `timeBox`, off by default): suggests today's unfinished topics that fit, nothing stored
  { const p = await qa.newPage('', Q.fullState());
    const off = await p.evaluate(() => { go('dashboard'); render(); return /Short on time/.test(document.body.innerText); });
    check('time box is hidden while its flag is off', !off);
    const tb = await p.evaluate(() => { FLAG_DEFAULTS.timeBox = true; const s = state.subjects[0]; const t0 = todayISO(); s.schedule[t0] = [{ id: 'k1', type: 'Watch', topic: 'Alpha', durationMin: 20, done: false }, { id: 'k2', type: 'Watch', topic: 'Beta', durationMin: 25, done: false }, { id: 'k3', type: 'Watch', topic: 'Gamma', durationMin: 8, done: false }]; s.topics = (s.topics || []).concat(['Alpha', 'Beta', 'Gamma']); const before = JSON.stringify(state); selectedDayISO = t0; go('dashboard'); render(); const shown = /Short on time/.test(document.body.innerText); setTimeBox('30'); const txt = document.querySelector('[aria-label="Short on time"]').innerText; return { shown, txt, unchanged: JSON.stringify(state) === before }; });
    check('time box (flag on): 30 min picks Alpha (20) and Gamma (8) in plan order, skips Beta (25), and stores nothing', tb.shown && /Alpha/.test(tb.txt) && /Gamma/.test(tb.txt) && !/Beta/.test(tb.txt) && tb.unchanged, JSON.stringify(tb));
    const nf = await p.evaluate(() => { state.subjects[0].schedule[todayISO()][2].durationMin = 18; setTimeBox('15'); return document.querySelector('[aria-label="Short on time"]').innerText; });
    check('time box: when nothing fits fully it suggests starting the first unfinished topic', /Nothing fits fully/.test(nf) && /Alpha/.test(nf), nf);
    await p.context().close(); }
  // ---- print view: app chrome hidden, topic names still readable
  { const p = await qa.newPage('', Q.fullState()); await p.evaluate("go('dashboard')"); await p.emulateMedia({ media: 'print' });
    check('print view hides the top bar and buttons but keeps plan and topic names', await p.evaluate(() => { const hid = e => !e || getComputedStyle(e).display === 'none'; return hid(document.querySelector('.topbar')) && hid(document.querySelector('.nav')) && [...document.querySelectorAll('.btn')].every(hid) && document.body.innerText.length > 100; }));
    check('print view: every visible text is black on a white or clear background (nothing prints dark)', await p.evaluate(() => { state.subjects.forEach(s => { if (!Object.keys(s.schedule || {}).length) generateSchedule(s); }); openSubject(state.subjects[0].id); if (!document.querySelector('#app .tlink, #app [data-click*="openTopic"]') && !/Cells|Mitosis|Photosynthesis/.test(document.body.innerText)) return false; const dark = c => { const m = c.match(/[\d.]+/g).map(Number); return m[3] === 0 ? false : (m[0] + m[1] + m[2]) < 600; }; return [...document.querySelectorAll('#app *')].every(e => { const cs = getComputedStyle(e); if (cs.display === 'none') return true; const own = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()); return (!own || cs.color === 'rgb(0, 0, 0)' || cs.color === 'rgb(51, 51, 51)') && !dark(cs.backgroundColor); }); }));
    await p.context().close(); }
  // ---- clear data needs the tick box, and cancelling the confirmation keeps data
  { const p = await qa.newPage('', Q.fullState()); await p.evaluate('go("settings")'); await p.evaluate('clearAll()');
    check('clear all data does nothing until the confirm box is ticked', await p.evaluate(() => state.subjects.length) === 2); await p.context().close(); }
  // ---- corrupt saved data
  { const ctx = await qa.browser.newContext({ serviceWorkers: 'block' }); const p = await ctx.newPage(); p.on('pageerror', e => qa.errors.push(e.message)); await p.route(/workers\.dev|youtube|googleapis|firebase|gstatic/, r => r.abort());
    await p.addInitScript(() => { if (!localStorage.getItem('studyHallDemo_v1')) localStorage.setItem('studyHallDemo_v1', '{"subjects":[{"id":"a","name":"Biology","topics":["Cells"]},'); });
    await p.goto(qa.url); await p.waitForFunction(() => typeof state !== 'undefined');
    check('corrupt saved data: the app starts, keeps a backup copy of the bad data and does not crash', await alive(p) && await p.evaluate(() => !!localStorage.getItem('studyHallDemo_v1_corrupt_backup'))); await ctx.close(); }
  { const p = await qa.newPage('', { subjects: [{ id: 'a', topics: 'not an array', schedule: 7, cards: null }, null, 5], quickTasks: 'x', settings: null, logged: [], stopwatch: 3 });
    check('wrong-shaped saved data is repaired on load instead of blanking the app', await alive(p)); await p.context().close(); }
  // ---- rapid / repeated actions
  { const p = await qa.newPage('', Q.fullState()); await qa.prime(p); await p.evaluate('openSubject(state.subjects[0].id)');
    await p.evaluate(() => { for (let i = 0; i < 20; i++) { document.getElementById('tab-flashcards')?.click(); document.getElementById('tab-schedule')?.click(); document.getElementById('tab-quizzes')?.click(); } });
    check('20 rapid rounds of tab switching leave one selected tab', await p.locator('[role=tab][aria-selected=true]').count() === 1);
    await p.evaluate('go("dashboard")'); await p.evaluate(() => { for (let i = 0; i < 10; i++) document.getElementById('swStart')?.click(); });
    check('ten fast clicks on the timer Start button do not break the timer display', /\d\d:\d\d:\d\d/.test(await p.evaluate(() => document.getElementById('swTime')?.textContent || '')));
    await p.fill('#quickInput', 'dup'); await p.evaluate(() => { addQuick(); addQuick(); });
    check('submitting a quick task twice in a row adds it once', await p.evaluate(() => state.quickTasks.filter(x => x.text === 'dup').length) === 1); await p.context().close(); }
  // ---- refresh in the middle of the New plan form
  { const p = await qa.newPage('', Q.fullState()); await p.evaluate('goAdd()'); await p.fill('#planName', 'Half typed'); await p.reload(); await p.waitForFunction(() => typeof state !== 'undefined');
    check('refreshing in the middle of the New plan form returns to a working screen with the old plans intact', await alive(p) && await p.evaluate(() => state.subjects.length) === 2); await p.context().close(); }
  // ---- offline and service failures: the planner keeps working, no error screens
  for (const [label, mode] of [['the browser is offline', 'offline'], ['the video Worker returns errors (500)', '500'], ['the video Worker never answers (aborted)', 'abort'], ['Firebase returns errors (500)', 'firebase500']]) {
    const ctx = await qa.browser.newContext({ serviceWorkers: 'block' }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.route(/workers\.dev|youtube/, r => mode === '500' ? r.fulfill({ status: 500, body: 'boom' }) : r.abort()); await p.route(/googleapis|firebase|gstatic/, r => mode === 'firebase500' ? r.fulfill({ status: 500, contentType: 'application/json', body: '{"error":{"message":"INTERNAL"}}' }) : r.abort());
    await p.addInitScript(s => { if (!localStorage.getItem('studyHallDemo_v1')) localStorage.setItem('studyHallDemo_v1', JSON.stringify(s)); }, Q.fullState()); await p.goto(qa.url); await p.waitForFunction(() => typeof state !== 'undefined'); if (mode === 'offline') await ctx.setOffline(true);
    await p.evaluate(() => { state.subjects.forEach(s => { if (!Object.keys(s.schedule).length) generateSchedule(s); }); }); await p.evaluate('openSubject(state.subjects[0].id)'); await p.evaluate('openTopic(state.subjects[0].id,state.subjects[0].topics[0])'); await p.waitForTimeout(600);
    const txt = await p.evaluate(() => document.body.innerText); await p.evaluate('go("settings")');
    check(`when ${label}: the topic page and Settings still open with no script errors`, txt.includes('Cells') && await alive(p) && errs.length === 0, errs[0]); await ctx.close();
  }
  // ---- what this suite cannot prove
  console.log('LIMITS (not tested here, never reported as passed): live Firebase sign-in, email verification and password reset; real Cloudflare Worker outages and rate limits; real devices, touch hardware and screen readers; real network drops on a phone.');
  // ---- hostile or awkward text: names are escaped, long unbroken words do not push the page sideways, a full disk is reported
  { let s = Q.fullState(); s.subjects[0].name = '<img src=x onerror="window.__x=1">Bio'; s.subjects[0].topics[0] = '<b onmouseover=1>"quote\'s</b> & more';
    let p = await qa.newPage('', s); await qa.prime(p);
    for (const v of ['dashboard', 'plan', 'progress', 'settings']) await qa.reachScreen(p, 'go("' + v + '")');
    await qa.reachScreen(p, 'openSubject(state.subjects[0].id)'); await qa.reachScreen(p, 'openTopic(state.subjects[0].id,state.subjects[0].topics[0])');
    check('markup in a plan or topic name is shown as text on every screen (nothing runs, no stray tags)', await p.evaluate(() => !window.__x && !document.querySelector('#app img[src=x]') && !document.querySelector('#app b[onmouseover]')));
    await p.context().close();
    s = Q.fullState(); s.subjects[0].name = 'A'.repeat(120); s.subjects[0].topics[1] = 'Supercalifragilistic'.repeat(8);
    p = await qa.newPage('', s, { viewport: { width: 320, height: 640 } }); await qa.prime(p); const over = [];
    for (const [n, e] of Q.SCREENS) { await qa.reachScreen(p, e); if (await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)) over.push(n); }
    check('a 120-letter plan name and a 160-letter topic name do not make any screen scroll sideways at 320 px', over.length === 0, over.join(','));
    await p.context().close();
    p = await qa.newPage('', Q.fullState()); const pe = []; p.on('pageerror', e => pe.push(e.message));
    await p.evaluate(() => { Storage.prototype.setItem = function () { throw new DOMException('full', 'QuotaExceededError'); }; state.quickTasks.push({ id: 'zz', text: 'x', done: false }); save(); });
    await p.waitForTimeout(200);
    check('storage full: no crash, and the student is told nothing was saved', pe.length === 0 && /Storage full/.test(await p.evaluate(() => document.body.innerText)), pe.join(' | '));
    await p.waitForTimeout(3200);
    check('storage full: the notice stays on screen and offers a backup download', await p.evaluate(() => { const t = document.getElementById('toast'); return t.style.display !== 'none' && /Save a backup file/.test(t.innerText); }));
    check('storage full: a later message does not replace the notice', await p.evaluate(() => { toast('Completed: x'); const t = document.getElementById('toast'); return /could not be saved/.test(t.innerText) && t.getAttribute('role') === 'alert'; }));
    await p.context().close(); }
  // ---- two tabs open at once: each tab's saves must keep what the other tab added (issue #257), and a deleted item stays deleted
  { const a = await qa.newPage('', Q.emptyState()); const ctx = a.context(); const b = await ctx.newPage(); await b.goto(qa.url); await b.waitForTimeout(400);
    const addPlan = (pg, id) => pg.evaluate(i => { state.subjects.push({ id: i, name: 'Plan ' + i, topics: [], schedule: {}, materials: [] }); save(); }, id);
    await addPlan(a, 'pa'); await addPlan(b, 'pb');
    const names = pg => pg.evaluate(() => JSON.parse(localStorage.getItem('studyHallDemo_v1')).subjects.map(x => x.id).sort().join(','));
    check('two tabs: a plan made in each tab is still there afterwards', (await names(b)) === 'pa,pb', await names(b));
    await a.evaluate(() => { state.quickTasks.push({ id: 'qa1', text: 'from a', done: false }); save(); }); await b.evaluate(() => { state.quickTasks.push({ id: 'qb1', text: 'from b', done: false }); save(); });
    check('two tabs: quick tasks from both tabs survive', await b.evaluate(() => JSON.parse(localStorage.getItem('studyHallDemo_v1')).quickTasks.map(x => x.id).sort().join(',')) === 'qa1,qb1');
    await a.evaluate(() => { state.subjects = state.subjects.filter(x => x.id !== 'pa'); save(); });
    check('two tabs: a plan deleted in one tab is not brought back by a later save in that tab', (await names(a)) === 'pb', await names(a));
    await ctx.close(); }
  check('no unexpected console errors', qa.errors.length === 0, qa.errors.slice(0, 2).join(' | '));
  await qa.stop(); process.exit(t.done());
})();
