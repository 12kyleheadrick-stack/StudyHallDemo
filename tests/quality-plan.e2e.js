#!/usr/bin/env node
// Is the finished plan one a teacher would hand out? Hours, days off, order, review time, deadlines, and what the student is told when it cannot work.
// Fixed clock: Monday October 5, 2026, 9:00. Synthetic topics only.
// Run: NODE_PATH=$(npm root -g) node tests/quality-plan.e2e.js [index.html]
const Q = require('./lib/qa'); const t = Q.counter(); const check = (n, c, d) => t.ok(n, c, d);
const T = ['Limits', 'Continuity', 'Derivatives', 'Product rule', 'Quotient rule', 'Chain rule', 'Implicit differentiation', 'Related rates', 'Optimization', 'Mean Value Theorem', 'Antiderivatives', 'Integrals', 'Substitution', 'Integration by parts', 'Partial fractions', 'Improper integrals', 'Sequences', 'Series', 'Power series', 'Taylor series'];
const O = n => '2026-10-' + String(n).padStart(2, '0');
(async () => {
  const qa = await Q.start(process.argv[2], { off: ['autoDays'] });
  const open = async (opts = {}) => { const p = await qa.newPage('', Q.emptyState(), opts); await p.clock.install({ time: new Date('2026-10-05T09:00:00') }); await p.reload(); await p.waitForFunction(() => typeof state !== 'undefined' && document.querySelector('#app').children.length > 0); return p; };
  let p = await open();
  const plan = (n, d = {}) => p.evaluate(([topics, d]) => {
    const s = Object.assign({ id: 'q' + Math.random(), name: 'Calculus', mode: 'deadline', endDate: '', difficulty: 'normal', topics, materials: [], cards: [], schedule: {}, scheduleGoal: 'Learn new topics in order', learnBalance: 'Balanced', vocabBalance: 'Balanced', topicsPerDay: 1 }, d);
    generateSchedule(s); const days = Object.keys(s.schedule).sort().filter(k => s.schedule[k].length);
    return { note: planNote(s), days, at: Object.fromEntries(days.map(k => [k, [...new Set(s.schedule[k].map(baseTopic))]])), mins: Object.fromEntries(days.map(k => [k, dayMinutes(s.schedule[k])])), order: days.flatMap(k => s.schedule[k].filter(a => a.type === 'Watch').map(baseTopic)), on: Object.fromEntries(days.map(k => [k, s.schedule[k].filter(a => a.type === 'Watch').length])) };
  }, [typeof n === 'number' ? T.slice(0, n) : n, d]);
  const hours = (ds, m) => Object.fromEntries(ds.map(d => [O(d), m]));
  const all = n => x => JSON.stringify(x.order) === JSON.stringify(T.slice(0, n));

  // ---- the hours and days the student gave. PICK_SLACK in app.js lets a day run 10% over on purpose (estimates are rough), so an hour is at most 66 minutes.
  let r = await plan(4, { dayMins: hours([6, 7, 8, 9], 60), endDate: O(12) });
  check('hours: four topics fit four one-hour days, in order, with nothing over the hours', all(4)(r) && r.days.join() === [6, 7, 8, 9].map(O).join() && Object.values(r.mins).every(m => m <= 66) && !r.note, JSON.stringify(r));
  r = await plan(8, { dayMins: hours([6, 7, 8, 9], 60), endDate: O(12) });
  check('hours: too few hours is said with both numbers and what to do', all(8)(r) && /needs about \d+ h/.test(r.note) && /add up to 4 h/.test(r.note) && /Add days or hours/.test(r.note), r.note);
  check('hours: the picked days themselves are not filled past their hours', [6, 7, 8, 9].every(d => r.mins[O(d)] <= 66), JSON.stringify(r.mins));
  r = await plan(6, { dayMins: hours([6, 9, 13], 120), endDate: O(16) });
  check('hours: days left out between picked days stay free', r.days.every(d => [6, 9, 13].map(O).includes(d)) && all(6)(r), JSON.stringify(r));
  r = await plan(8, { offDays: [0, 6], endDate: O(16) });
  check('days off: no weekend work, everything done before the due date with the day before it free', all(8)(r) && !r.days.some(d => [0, 6].includes(new Date(d + 'T12:00:00Z').getUTCDay())) && r.days.every(d => d < O(15)), JSON.stringify(r.days));

  // ---- close and impossible deadlines
  r = await plan(4, { endDate: O(6) });
  check('test tomorrow: everything new is today, nothing new on the day of the test', r.days.join() === O(5) && all(4)(r) && /no day left to keep free for review/.test(r.note), JSON.stringify(r));
  r = await plan(11, { endDate: O(6) });
  check('test tomorrow, more topics than fit in a day: the student is told how many are on the day of the test', all(11)(r) && r.on[O(6)] === 1 && /1 topic is planned for Oct 6 itself/.test(r.note), JSON.stringify(r));
  const two = { topicMeta: { [T[0]]: { days: 2 } } };
  r = await plan(5, Object.assign({ endDate: O(6) }, two));
  check('test tomorrow with a two-day topic: the other topics are all today, only its second part is on the day of the test', r.at[O(5)].join() === T.slice(0, 5).join() && r.at[O(6)].join() === T[0], JSON.stringify(r));
  r = await plan(13, Object.assign({ endDate: O(6) }, two));
  check('test tomorrow with a two-day topic and too much else: today is filled first and nothing is lost', r.at[O(5)].length === 10 && [...new Set(Object.values(r.at).flat())].length === 13, JSON.stringify(r));
  r = await plan(20, { endDate: O(6) });
  check('test tomorrow, far too much: no topic is lost, and the note does not promise that it all gets done', all(20)(r) && !/so everything finishes/.test(r.note), r.note);
  check('test tomorrow, far too much: the note gives the size of it and what to do first', /about \d+ h/.test(r.note) && /High priority/.test(r.note) && /remove topics you already know/i.test(r.note), r.note);
  r = await plan(20, { endDate: O(9) });
  check('very full days before a test: the note says so and what to do first', /heaviest day/.test(r.note) && /High priority/.test(r.note), r.note);
  r = await plan(3, { endDate: O(5) });
  check('test today: today only', r.days.join() === O(5), JSON.stringify(r.days));
  r = await plan(3, { endDate: O(1) });
  check('test date in the past: the note says so and asks for a new date', /already passed/.test(r.note) && /change the date/i.test(r.note) && r.days[0] === O(5), r.note);
  r = await plan(3, { endDate: O(7), dayMins: hours([8, 9, 10], 60) });
  check('picked days after the test: the note says to pick earlier days', /fall after/.test(r.note) && /earlier days/i.test(r.note), r.note);
  r = await plan(3, { endDate: O(30) });
  check('plenty of time: a normal pace and no warning', all(3)(r) && !r.note && Object.values(r.on).every(n => n === 1), JSON.stringify(r));

  // ---- several plans on the same days
  const many = await p.evaluate(O6 => { const mk = (id, name, topics, per, end) => { const s = { id, name, topics, endDate: end, schedule: {}, cards: [], materials: [], topicsPerDay: per, mode: 'deadline' }; return s; };
    const list = a => Array.from({ length: 9 }, (_, i) => a + ' topic ' + (i + 1)); state.subjects = [];
    const a = mk('pa', 'Biology', list('Bio'), 3, O6[0]), b = mk('pb', 'History', list('Hist'), 3, O6[1]); generateSchedule(a); const alone = a.scheduleNote; state.subjects.push(a); generateSchedule(b); state.subjects.push(b);
    const day = Object.keys(b.schedule).sort()[0]; const sum = dayMinutes(a.schedule[day]) + dayMinutes(b.schedule[day]); const small = mk('pc', 'Art', ['Mannerism'], 1, ''); state.subjects = []; generateSchedule(small);
    return { alone, saved: b.scheduleNote, shown: (state.subjects = [a, b], togetherNote(b)), gone: (state.subjects = [b], togetherNote(b)), finished: (state.subjects = [JSON.parse(JSON.stringify(a)), b], Object.values(state.subjects[0].schedule).flat().forEach(x => { x.done = true; }), togetherNote(b)), page: (state.subjects = [a, b], openSubject('pb'), document.querySelector('#app .notice[role=note]')?.innerText || ''), a: dayMinutes(a.schedule[day]), sum, small: small.scheduleNote }; }, [O(12), O(13)]);
  check('several plans: a day that is only too full together is named, with what to do', many.a < 300 && many.sum >= 300 && !/other plan/.test(many.alone) && /With your other plans?, Oct 5 adds up to about/.test(many.page) && /fewer topics|other days/i.test(many.page) && !many.small, JSON.stringify(many));

  // ---- the goal, the date or the list changes halfway
  const mid = await p.evaluate(([T, O]) => { const s = { id: 'mid', name: 'Calculus', topics: T.slice(0, 6), endDate: O[0], schedule: {}, cards: [], materials: [], topicsPerDay: 1, mode: 'deadline', scheduleGoal: 'Learn new topics in order' }; state.subjects = [s]; generateSchedule(s);
    const d0 = Object.keys(s.schedule).sort()[0]; s.schedule[d0].forEach(a => { setDone(a, true); a.actualSec = 600; }); const done = JSON.stringify(s.schedule[d0]);
    s.scheduleGoal = 'Review weak topics first'; s.endDate = O[1]; s.topics.push(T[6]); generateSchedule(s); const days = Object.keys(s.schedule).sort();
    return { kept: s.schedule[d0].filter(a => a.done).length, was: JSON.parse(done).length, sec: s.schedule[d0].reduce((n, a) => n + (a.actualSec || 0), 0), topics: [...new Set(days.flatMap(d => s.schedule[d].map(baseTopic)))].length, last: days.pop(), first: (() => { const l = Object.keys(s.schedule).sort().flatMap(d => s.schedule[d]).filter(a => !a.done); return l[0].type; })() }; }, [T, [O(16), O(12)]]);
  check('goal and date changed halfway: finished work and its time stay, the rest is planned again before the new date', mid.kept === mid.was && mid.sec === mid.was * 600 && mid.topics === 7 && mid.last < O(12) && mid.first === 'Review', JSON.stringify(mid));

  check('several plans: the warning is worked out when shown, so it goes away when the other plan is deleted or finished', !!many.shown && !many.gone && !many.finished && !/other plan/.test(many.saved), JSON.stringify(many));

  const both = await p.evaluate(O => { const mk = (id, m) => ({ id, name: id, topics: ['Limits'], endDate: '', cards: [], materials: [], topicsPerDay: 1, mode: 'deadline', scheduleNote: '', schedule: Object.fromEntries(Object.keys(m).map(d => [d, [{ id: id + d, type: 'Practice', topic: 'Limits', durationMin: m[d], done: false }]])) });
    const a = mk('a', { [O[0]]: 320, [O[1]]: 200 }), b = mk('b', { [O[1]]: 200 }); const note = l => { state.subjects = l; return planNote(a); }; const two = note([a, b]), same = note([a, mk('c', { [O[0]]: 60 })]);
    const old = Object.assign(mk('d', { [O[0]]: 40 }), { scheduleNote: 'Pace raised to 3 topics per day. Heads up: Oct 5 is the heaviest day, about 6 h of estimated work. Consider fewer topics per day.' }); state.subjects = [old]; const stale = planNote(old), kept = old.scheduleNote;
    a.schedule[O[0]][0].done = true; const after = note([a]); a.schedule = {}; state.subjects = [a]; a.topics = Array.from({ length: 8 }, (_, i) => 'Topic ' + i); a.topicsPerDay = 8; generateSchedule(a); return { two, same, after, stale, kept, saved: a.scheduleNote, now: planNote(a) }; }, [O(5), O(6)]);
  check('workload: the plan\'s own heavy day and a day that is too full together are both named', /Oct 5 is the heaviest day/.test(both.two) && /With your other plan, Oct 6 adds up/.test(both.two) && !/other plan/.test(both.same), JSON.stringify(both));
  check('workload: the heavy day is worked out when shown, never saved, and gone once it is finished; an older saved one is not shown', !/Heads up/.test(both.after + both.saved + both.stale) && /Heads up/.test(both.now) && both.stale === 'Pace raised to 3 topics per day.' && /Heads up/.test(both.kept), JSON.stringify(both));

  // ---- work that is already finished is not a heavy day
  const heavy = await p.evaluate(D => { const run = done => { const s = { id: 'hv', name: 'Calculus', topics: ['Limits', 'Continuity', 'Derivatives', 'Chain rule', 'Integrals', 'Related rates', 'Optimization'], endDate: D, schedule: {}, cards: [], materials: [], topicsPerDay: 10, mode: 'deadline' }; state.subjects = [s]; generateSchedule(s);
      Object.values(s.schedule).flat().forEach(a => { if (done && baseTopic(a) !== 'Optimization') { a.done = true; a.doneAt = Date.now(); } }); generateSchedule(s); const all = Object.values(s.schedule).flat();
      return { note: planNote(s), doneMin: dayMinutes(all.filter(a => a.done)), left: dayMinutes(all.filter(a => !a.done)) }; }; return { done: run(true), open: run(false) }; }, O(9));
  check('workload: five finished hours today do not make the rest of a small plan a heavy day', !/Heads up/.test(heavy.done.note) && heavy.done.doneMin >= 300 && heavy.done.left > 0 && heavy.done.left < 300, JSON.stringify(heavy));
  check('workload: five hours still to do are pointed out', /Heads up/.test(heavy.open.note), JSON.stringify(heavy));

  // ---- the day kept free is shown as a review day, not as a rest day
  const rev = await p.evaluate(([T, O]) => { const s = { id: 'rv', name: 'Calculus', topics: T.slice(0, 2), endDate: O[0], schedule: {}, cards: [], materials: [], topicsPerDay: 1, mode: 'deadline' }; state.subjects = [s]; generateSchedule(s); save(); openSubject('rv'); document.getElementById('tab-schedule')?.click(); render();
    const sec = d => { const e = document.querySelector('.day[data-day="' + d + '"]'); return e ? e.innerText : ''; }; return { review: sec(O[1]), test: sec(O[0]), plain: sec(O[2]) }; }, [T, [O(9), O(8), O(5)]]);
  check('review day: the schedule shows it by name, and the day of the test', /Review day/.test(rev.review) && /Test or due date/.test(rev.test) && /Limits/.test(rev.plain), JSON.stringify(rev));
  await p.clock.setFixedTime(new Date('2026-10-08T09:00:00')); await p.reload(); await p.waitForFunction(() => typeof state !== 'undefined');
  check('review day: Today says to review and for what', await p.evaluate(() => { Object.values(state.subjects[0].schedule).flat().forEach(a => { a.done = true; }); go('dashboard'); render(); return /Review day for Calculus/.test(document.body.innerText) && !/Nothing scheduled for this day/.test(document.body.innerText); }), await p.evaluate(() => document.querySelector('#app').innerText.slice(0, 300)));
  await p.context().close();

  // ---- from a pasted message to a plan, on a phone, as a student does it
  p = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const review = async text => { await p.evaluate(() => { goAdd(); }); await p.fill('#planName', 'Biology'); await p.fill('#topicsInput', text); await p.getByRole('button', { name: 'Review topics', exact: true }).click(); await p.waitForSelector('#ik-build'); };
  const ticked = () => p.locator('.ik-mod .ik-item:not(.ik-off) .ik-name').evaluateAll(l => l.map(i => i.value));
  await review('bio test friday on mitosis and meiosis');
  check('message: the topics are picked out of the sentence', (await ticked()).join('|').toLowerCase().includes('mitosis') && !(await ticked()).some(x => /friday|test/i.test(x)), (await ticked()).join('|'));
  const offer = p.locator('.ik-date'); check('message: the test date is offered, not set', /Fri.*Oct 9/.test(await offer.innerText()) && await p.evaluate(() => !draft.endDate), await offer.innerText().catch(() => 'none'));
  const box = await offer.locator('button').boundingBox(); check('message: the date button is easy to tap and the page does not scroll sideways', box.height >= 32 && await p.evaluate(() => document.documentElement.scrollWidth - innerWidth <= 1), JSON.stringify(box));
  await offer.locator('button').click();
  check('message: one tap sets the date and the offer goes away', await p.evaluate(() => draft.endDate) === O(9) && await p.locator('.ik-date').count() === 0);
  const asked = (on, end) => p.evaluate(([on, end]) => { const was = [StudyHallIntakeUI._IK.rv.deadline, draft.endDate]; StudyHallIntakeUI._IK.rv.deadline = on && { date: on, what: '' }; draft.endDate = end; render(); const x = document.querySelector('.ik-date'); const text = x ? x.innerText : ''; [StudyHallIntakeUI._IK.rv.deadline, draft.endDate] = was; render(); return text; }, [on, end]);
  const y1 = await asked('2027-01-05', ''), y2 = await asked('2026-10-14', '2027-10-14'), y3 = await asked('2026-10-14', '');
  check('date offer: the year is shown when it is not this year, or when the two dates are in different years', (y1.match(/2027/g) || []).length === 2 && /2026/.test(y2) && /2027/.test(y2) && !/20\d\d/.test(y3), [y1, y2, y3].join(' | '));
  const warned = await p.evaluate(() => { const was = state.subjects, preview = () => { render(); const e = document.querySelector('.ik-picknote'); return e && e.getClientRects().length ? e.innerText : ''; }, day = todayISO();
    const alone = preview(), block = { id: 'z', type: 'Practice', topic: 'Limits', durationMin: 260, done: false }; state.subjects = [{ id: 'other', name: 'Calculus', topics: ['Limits'], endDate: '', schedule: { [day]: [block], [addDays(day, 1)]: [Object.assign({}, block, { id: 'y' })] }, cards: [], materials: [], topicsPerDay: 1, mode: 'deadline' }];
    const withOther = preview(); state.subjects = was; render();
    /* editing a plan: the saved copy of the same plan is not "another plan" */
    const rv = StudyHallIntakeUI._IK.rv, old = [draft.id, rv.edit]; state.subjects = [{ id: 'same', name: 'Biology', topics: [], endDate: '', schedule: { [day]: [block], [addDays(day, 1)]: [Object.assign({}, block, { id: 'y' })] }, cards: [], materials: [], topicsPerDay: 1, mode: 'deadline' }]; draft.id = 'same'; rv.edit = true; const itself = /other plan/.test(preview()); [draft.id, rv.edit] = old; state.subjects = was; render(); return { alone, withOther, itself }; });
  check('preview: a day that gets too full together with another plan is shown before the plan is built, with ordinary settings', !/other plan/.test(warned.alone) && !warned.itself && /With your other plan, Oct \d adds up to about/.test(warned.withOther), JSON.stringify(warned));
  await p.click('#ik-build'); await p.waitForFunction(() => state.subjects.length === 1);
  check('message: the finished plan has the date, and both topics are planned before the review day', await p.evaluate(() => { const s = state.subjects[0], days = Object.keys(s.schedule).filter(d => s.schedule[d].length), on = x => days.filter(d => s.schedule[d].some(a => a.type === 'Watch' && baseTopic(a).toLowerCase() === x)); return s.endDate === '2026-10-09' && days.every(d => d < '2026-10-08') && on('mitosis').length === 1 && on('meiosis').length === 1; }), await p.evaluate(() => JSON.stringify(state.subjects[0].schedule).slice(0, 600)));
  await review('Office hours: Mon/Wed 2-3 pm, Room 118\nHomework 20%\nParticipation 10%\nFinal exam 40%\nLate work is not accepted.');
  check('no topics: the lines that were read are shown, open and unticked', await p.locator('.ik-aside').first().isVisible() && await p.locator('.ik-aside input:checked').count() === 0);
  check('no topics: the student is told, and cannot build an empty plan', /nothing is ticked|did not find any study topics/.test(await p.locator('.ik-empty').innerText()) && await p.locator('#ik-build').isDisabled());
  await p.context().close(); p = await open(); await review('Exam 2 covers chapters 4-7 except 5.3');
  const chem = require('./quality/fixtures.js').fixtures.find(f => f.id === 'chem-syllabus-weeks').text;
  check('chapters without titles: the student is asked for them', /which chapters are on the test/.test(await p.locator('#app').innerText()));
  await p.context().close(); p = await open(); await review(chem);
  check('syllabus: dates and rules are in a closed list of their own, so the topics are all that is on the screen', (await ticked()).length === 9 && await p.locator('.ik-mod .ik-item').count() === 9 && await p.locator('.ik-aside').count() > 15 && !await p.locator('.ik-aside').first().isVisible(), (await ticked()).join('|'));
  await p.context().close();
  check('no console errors', qa.errors.length === 0, qa.errors.slice(0, 2).join(' | '));
  await qa.stop(); process.exit(t.done());
})().catch(e => { console.error(e); process.exit(1); });
