// StudyHall end-to-end checks (Playwright, Chromium). Usage: NODE_PATH=$(npm root -g) node tests/e2e.js [path/to/index.html]
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const url = 'file://' + path.resolve(process.argv[2] || 'index.html');
const R = []; const ok = (n, c, d) => R.push((c ? 'PASS ' : 'FAIL ') + n + (d ? '  [' + d + ']' : ''));
const LS = p => p.evaluate(() => JSON.parse(localStorage.getItem('studyHallDemo_v1')));
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const AV = { Monday: 2.5, Tuesday: 2.5, Wednesday: 2.5, Thursday: 2.5, Friday: 2.5, Saturday: 2.5, Sunday: 2.5 };
(async () => {
  const b = await chromium.launch();
  const mk = async (opts = {}) => { const ctx = await b.newContext(Object.assign({ viewport: { width: 1200, height: 900 }, acceptDownloads: true }, opts)); const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') p.errs.push('console:' + m.text()) }); p.on('dialog', d => d.accept()); return p };
  const toastText = p => p.locator('#toast').innerText();
  const page = await mk(); await page.goto(url);

  // ---------- empty state, sample plan
  ok('empty state explains what to do', await page.locator('text=builds a day-by-day plan').count() === 1 && await page.locator('text=Try a sample plan').count() === 1);
  // ---------- plan form: 3 fields, auto-add topics, inline errors
  await page.click('text=+ New plan');
  ok('plan form is short (customize folded away)', !(await page.locator('details.more').evaluate(e => e.open)) && await page.locator('#planName').isVisible() && !(await page.locator('text=Mostly Vocab').first().isVisible()));
  await page.click('text=Save plan');
  ok('empty name shows inline error', (await page.locator('#planErr').innerText()).includes('name'));
  await page.fill('#planName', 'Algebra Prep'); await page.click('text=Save plan');
  ok('no topics shows inline error', (await page.locator('#planErr').innerText()).includes('at least one topic'));
  await page.fill('#topicsInput', "factoring, Newton's Laws, domain"); // NOT clicking "Add topics"
  await page.click('text=Save plan');
  let st = await LS(page);
  ok('typed topics are saved without clicking Add topics', st.subjects.length === 1 && st.subjects[0].topics.length === 3, JSON.stringify(st.subjects[0] && st.subjects[0].topics));
  ok('saving a plan lands on Today with its tasks', await page.locator('h1:has-text("Today")').count() === 1 && await page.locator('.main .trow').count() >= 4);
  await page.click('.plan >> text=Open'); ok('plan page opens', await page.locator('h1:has-text("Algebra Prep")').count() === 1);
  // ---------- today first
  const y = await page.evaluate(() => Math.round(document.querySelector('.assign').getBoundingClientRect().top + scrollY));
  ok('today\'s first task is near the top of the plan page', y < 600, y + 'px');
  ok('block titles are not duplicated', await page.locator('.assign-title').first().innerText() === 'Watch: factoring · 30 min' || /^Watch: factoring/.test(await page.locator('.assign-title').first().innerText()), await page.locator('.assign-title').first().innerText());
  ok('search links use the topic only', (await page.locator('a:has-text("YouTube")').first().getAttribute('href')).includes('factoring') && !(await page.locator('a:has-text("YouTube")').first().getAttribute('href')).includes('Algebra'));
  // ---------- practice: Enter submits, answer shown after two misses, correct counts
  await page.locator('button:has-text("Start practice")').first().click();
  const inp = page.locator('input[id^="qa-"]').first(); await inp.fill('99999'); await inp.press('Enter');
  ok('Enter checks an answer (first miss)', (await page.locator('[id^="qf-"]').first().innerText()).startsWith('Not quite'));
  await inp.press('Enter');
  const fb2 = await page.locator('[id^="qf-"]').first().innerText(); ok('answer revealed after two misses', fb2.startsWith('The answer is'), fb2);
  const ans = await page.evaluate(() => { const a = curSubject().schedule[Object.keys(curSubject().schedule)[0]].find(x => x.type === 'Practice'); return questionsFor(a).map(q => q.kind === 'mc' ? q.ans : q.ans) });
  await inp.fill(String(ans[0])); await inp.press('Enter');
  ok('correct answer accepted', await page.locator('text=0 / 5').count() === 0 || (await page.locator('.qblock .flex b').first().innerText()).includes('1 /'), await page.locator('.qblock .flex b').first().innerText());
  // ---------- tick a block, dashboard Today
  await page.locator('.assign-top > input[type=checkbox]').first().click();
  await page.click('text=‹ Back');
  ok('dashboard leads with Today and real tasks', await page.locator('h1:has-text("Today")').count() === 1 && await page.locator('.main .trow').count() >= 4);
  ok('summary counts done sessions', /1 of \d+ sessions done/.test(await page.locator('.main').innerText()), (await page.locator('.main').innerText()).match(/\d+ of \d+ sessions done/) + '');
  await page.locator('.main .trow input').nth(1).click();
  ok('ticking on dashboard updates stored data', (await LS(page)).subjects[0].schedule[iso(new Date())].filter(a => a.done).length === 2);
  // quick add with Enter
  await page.fill('#quickInput', 'email teacher'); await page.press('#quickInput', 'Enter');
  ok('Quick task added with Enter', (await LS(page)).quickTasks.length === 1 && await page.locator('text=email teacher').count() === 1);

  // ---------- hours: two plans share the day; changing hours re-plans future, keeps past
  await page.click('.side >> text=+ New plan'); await page.fill('#planName', 'Biology'); await page.fill('#topicsInput', 'Photosynthesis\nMitosis'); await page.press('#planName', 'Enter');
  ok('Enter in name moves to topics', await page.evaluate(() => document.activeElement.id) === 'topicsInput');
  await page.click('text=Save plan');
  await page.evaluate(av => { state.settings.availability = av; state.subjects.forEach(generateSchedule); fitHours(); save(); render() }, AV);
  const capOK = await page.evaluate(() => { const t = todayISO(); const by = {}; state.subjects.forEach(s => Object.keys(s.schedule).forEach(d => { if (d >= t) by[d] = (by[d] || 0) + s.schedule[d].reduce((n, a) => n + a.durationMin, 0) })); const cap = d => Number(state.settings.availability[weekdayName(d)]) * 60; return Object.keys(by).every(d => by[d] <= cap(d) + 5) ? 'ok' : JSON.stringify(by) });
  ok('two plans together stay within entered hours', capOK === 'ok', capOK);
  ok('plans shortened note appears when needed', await page.evaluate(() => state.subjects.some(s => s.loadNote)) === true);
  // seed a past day with a finished + unfinished block
  await page.evaluate(() => { const s = state.subjects[0]; const d = addDays(todayISO(), -2); s.schedule[d] = [{ id: 'past1', type: 'Watch', topic: 'Old topic', durationMin: 20, baseMin: 20, done: true }, { id: 'past2', type: 'Review', topic: 'Old topic', durationMin: 10, baseMin: 10, done: false }]; save(); render() });
  ok('dashboard flags unfinished work from earlier days', await page.locator('.notice:has-text("unfinished from earlier days")').count() === 1);
  await page.click('.plan >> nth=0 >> text=Open');
  ok('plan page lists earlier unfinished blocks (display only)', await page.locator('.notice .trow').count() === 1 && await page.locator('.notice:has-text("Review: Old topic")').count() === 1);
  await page.locator('.notice .trow input').click();
  ok('can tick an earlier block off', await page.locator('.notice').count() === 0);
  await page.click('.nav >> text=Settings');
  for (const d of Object.keys(AV)) await page.fill('#av-' + d, '1');
  await page.click('text=Apply color + hours');
  ok('hours change toasts re-plan', (await toastText(page)).includes('re-planned'), await toastText(page));
  const after = await page.evaluate(() => { const t = todayISO(); const out = { fut: true, past: !!state.subjects[0].schedule[addDays(t, -2)] }; const by = {}; state.subjects.forEach(s => Object.keys(s.schedule).forEach(d => { if (d >= t) by[d] = (by[d] || 0) + s.schedule[d].filter(a => !a.done).reduce((n, a) => n + a.durationMin, 0) })); out.fut = Object.keys(by).every(d => by[d] <= 65); out.by = JSON.stringify(by); return out });
  ok('future days re-planned to new hours', after.fut, after.by); ok('past days kept as history', after.past);

  // ---------- non-math topics: no maths, self-check instead
  await page.evaluate(() => { const s = state.subjects[0]; s.topics.push('Reading Graphs'); generateSchedule(s); fitHours(); save(); });
  const gen = await page.evaluate(() => [questionsFor({ id: 'q', topic: 'Photosynthesis', practiceSet: 0 }).length, questionsFor({ id: 'q', topic: 'Factoring', practiceSet: 0 }).length, topicCat('Newton\'s Laws') ? 1 : 0]);
  ok('non-math topic has no generated questions; math topic has 5', gen[0] === 0 && gen[1] === 5, gen + '');
  await page.evaluate(() => { openSubject(state.subjects[1].id) });
  await page.evaluate(() => { const s = state.subjects[1]; Object.values(s.schedule).flat().forEach(a => a.type === 'Practice' && (a.done = false)); render() });
  ok('self-check shown instead of marbles', await page.locator('text=Self-check').count() >= 1 && await page.locator('text=marbles').count() === 0);
  await page.click('.tabs >> text=Quizzes');
  ok('quiz tab does not offer a fake quiz for non-math topics', await page.locator('button:has-text("Start quiz")').count() === 0 && await page.locator('text=No generated quiz').count() >= 1);

  // ---------- flashcards
  await page.click('.tabs >> text=Flashcards');
  ok('topic prompts shown until user writes cards', await page.locator('text=topic prompts').count() === 1);
  await page.fill('#fcFront', 'What does a chloroplast do?'); await page.press('#fcFront', 'Enter'); await page.fill('#fcBack', 'Makes sugar from light'); await page.press('#fcBack', 'Enter');
  await page.fill('#fcFront', 'Mitosis makes?'); await page.fill('#fcBack', 'Two identical cells'); await page.click('text=Add card');
  ok('cards stored on the plan', (await LS(page)).subjects[1].cards.length === 2);
  ok('front shown first', (await page.locator('.flash').innerText()).length > 0);
  await page.click('text=Show answer'); const back = await page.locator('.flash').innerText();
  ok('flip shows the answer', /Makes sugar|Two identical/.test(back), back);
  await page.click('button:has-text("Again")'); ok('Again records a miss', (await LS(page)).subjects[1].cards.some(c => c.miss === 1));
  await page.click('text=Show answer'); await page.click('button:has-text("Got it")'); ok('Got it raises streak', (await LS(page)).subjects[1].cards.some(c => c.streak === 1));
  await page.click('details.more summary'); await page.locator('details.more .xbtn').first().click();
  ok('card deleted', (await LS(page)).subjects[1].cards.length === 1);

  // ---------- links
  await page.click('.tabs >> text=Materials');
  await page.fill('#webLabelSub', 'Evil'); await page.fill('#webLinkSub', 'javascript:alert(1)'); await page.press('#webLinkSub', 'Enter');
  ok('javascript: link refused with a message', (await toastText(page)).includes('http') || (await toastText(page)).toLowerCase().includes('link'), await toastText(page));
  ok('no javascript: hrefs rendered', await page.locator('a[href^="javascript:"]').count() === 0);
  await page.fill('#webLabelSub', 'Site'); await page.fill('#webLinkSub', 'example.com/notes'); await page.press('#webLinkSub', 'Enter');
  ok('bare domain gets https://', await page.locator('a[href="https://example.com/notes"]').count() === 1);

  // ---------- themes: invalid hex ignored, white theme keeps outlines
  await page.click('.nav >> text=Settings'); await page.fill('#hexInput', '#1a7a8c'); await page.click('text=Apply color + hours'); await page.fill('#hexInput', 'zzz'); await page.click('text=Apply color + hours');
  ok('invalid color keeps previous theme', (await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--bg'))).trim() === '#1a7a8c');
  await page.evaluate(() => pickSwatch('#FFFFFF'));
  const vars = await page.evaluate(() => { const g = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim(); return [g('--bg'), g('--border'), g('--text')] });
  ok('white theme has visible outlines and dark text', vars[1] !== vars[0] && vars[1] !== '#FFFFFF' && (vars[2] === '#111111' || vars[2] === 'rgb(17,17,17)'), vars + '');
  await page.evaluate(() => pickSwatch('#121214'));

  // ---------- persistence, export/import, corrupt data
  await page.reload(); st = await LS(page);
  ok('data persists across reload', st.subjects.length === 2 && st.quickTasks.length === 1);
  const exp = await page.evaluate(async () => JSON.stringify(await stateWithFiles()));
  await page.click('.nav >> text=Settings'); await page.fill('#importJson', exp); await page.check('#importChk'); await page.locator('button:has-text("Import")').last().click(); await page.waitForTimeout(400);
  ok('re-import adds nothing (idempotent)', (await LS(page)).subjects.length === 2);
  const other = JSON.parse(exp); other.subjects = [Object.assign({}, other.subjects[0], { id: 'zz9', name: 'Imported' })];
  await page.click('.nav >> text=Settings'); await page.fill('#importJson', JSON.stringify(other)); await page.check('#importChk'); await page.locator('button:has-text("Import")').last().click(); await page.waitForTimeout(400);
  ok('import adds a new plan', (await LS(page)).subjects.length === 3);
  await page.evaluate(() => localStorage.setItem('studyHallDemo_v1', '{broken')); await page.reload();
  ok('corrupt storage is backed up, app still loads', (await page.evaluate(() => Object.keys(localStorage))).some(k => k.includes('backup')) && await page.locator('text=Welcome to StudyHall').count() === 1);

  // ---------- old-format data (no cards / baseMin / breakEnd) still opens
  const legacy = { subjects: [{ id: 'abc', name: 'Old Plan', mode: 'Exam', endDate: '', difficulty: 'Moderate', topics: ['limits'], materials: [{ id: 'm1', name: 'old.txt', size: 3, isFile: true, dataUrl: 'data:text/plain;base64,YWJj' }], schedule: { [iso(new Date())]: [{ id: 'x1', type: 'Watch', topic: 'limits', durationMin: 30, done: false }] }, topicsPerDay: 1 }], quickTasks: [], settings: { availability: AV, themeColor: '#003153' }, stopwatch: { elapsed: 0, loggedToday: 0, running: false, lastStart: 0 } };
  await page.evaluate(s => localStorage.setItem('studyHallDemo_v1', JSON.stringify(s)), legacy); await page.reload(); await page.waitForTimeout(500);
  ok('old data renders on dashboard', await page.locator('text=Watch: limits').count() === 1);
  await page.click('.plan >> text=Open'); await page.click('.tabs >> text=Flashcards'); await page.click('.tabs >> text=Materials');
  st = await LS(page); ok('legacy file moved to IndexedDB', !st.subjects[0].materials[0].dataUrl && st.subjects[0].materials[0].stored === 'idb');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('button:has-text("Download")').first().click()]);
  ok('file downloads original bytes', fs.readFileSync(await dl.path(), 'utf8') === 'abc');
  fs.mkdirSync('/tmp/up', { recursive: true }); const files = []; for (let i = 0; i < 3; i++) { const f = '/tmp/up/big' + i + '.bin'; fs.writeFileSync(f, Buffer.alloc(3.5 * 1024 * 1024, 65 + i)); files.push(f) }
  await page.setInputFiles('#subFile', files); await page.waitForTimeout(1500); st = await LS(page);
  ok('several 3.5 MB files stored, localStorage stays small', st.subjects[0].materials.length === 4 && JSON.stringify(st).length < 20000, JSON.stringify(st).length + ' bytes');
  // ---------- accessibility regressions
  await page.evaluate(() => { subjectTab = 'schedule'; render(); });
  await page.focus('.assign input[type=checkbox]'); await page.keyboard.press('Space');
  ok('keyboard focus survives a re-render (checkbox)', await page.evaluate(() => document.activeElement.type === 'checkbox'));
  await page.click('.tabs [role=tab]:nth-child(2)');
  ok('tabs expose role=tab and aria-selected', await page.evaluate(() => { const t = [...document.querySelectorAll('.tabs [role=tab]')]; return t.length === 4 && t.filter(x => x.getAttribute('aria-selected') === 'true').length === 1; }));
  ok('nav marks the current page and a main landmark exists', await page.evaluate(() => !!document.querySelector('nav [aria-current=page]') && !!document.querySelector('main')));
  const lowContrast = await page.evaluate(() => { const bad = []; ['#121214', '#003153', '#FFFFFF', '#1a7a8c', '#2e7d4f', '#e8c84a', '#000000'].forEach(c => { pickSwatch(c); const g = n => parseColor(getComputedStyle(document.documentElement).getPropertyValue(n)); const S = ['--bg', '--card', '--panel', '--input'].map(g); ['--text', '--muted', '--accent-light', '--danger'].forEach(k => { const m = Math.min(...S.map(s => contrastOf(g(k), s))); if (m < 4.5) bad.push(c + ' ' + k + ' ' + m.toFixed(2)); }); }); pickSwatch('#121214'); return bad; });
  ok('all built-in themes keep text/muted/link colors at 4.5:1 or better', lowContrast.length === 0, lowContrast.join('; '));
  ok('no page errors (desktop)', page.errs.length === 0, page.errs.join(' | '));

  // ---------- sample plan + phone layout
  const ph = await mk({ viewport: { width: 390, height: 844 } }); await ph.goto(url);
  const sc = async n => (await ph.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) ? 'overflow@' + n : '';
  const over = [];
  over.push(await sc('empty')); await ph.click('text=Try a sample plan');
  ok('sample plan builds and opens', await ph.locator('h1:has-text("Sample")').count() === 1);
  const py = await ph.evaluate(() => Math.round(document.querySelector('.assign').getBoundingClientRect().top + scrollY)); ok('phone: first task within first screen+', py < 650, py + 'px');
  over.push(await sc('plan')); for (const t of ['Flashcards', 'Quizzes', 'Materials']) { await ph.click('.tabs >> text=' + t); over.push(await sc(t)) }
  await ph.click('text=‹ Back'); over.push(await sc('dash')); await ph.click('text=+ New plan'); await ph.click('details.more summary'); over.push(await sc('form')); await ph.click('.nav >> text=Settings'); over.push(await sc('settings'));
  ok('phone: no horizontal scrolling on any screen', over.filter(Boolean).length === 0, over.filter(Boolean).join());
  ok('no page errors (phone)', ph.errs.length === 0, ph.errs.join(' | '));

  // ---------- stopwatch / break with a controlled clock
  const cp = await mk(); await cp.clock.install({ time: new Date('2026-12-14T15:00:00') }); await cp.goto(url);
  await cp.click('text=Try a sample plan');
  await cp.click('.sw-bar >> text=Start'); await cp.clock.runFor(65000);
  const logged = await cp.locator('#swLogged').innerText(); ok('Logged today updates live while running', logged.startsWith('0:01:0'), logged);
  await cp.click('.sw-bar >> text=Take a break');
  ok('break pauses the timer and shows a countdown', (await cp.locator('#swBreak').innerText()).startsWith('5:0') && await cp.locator('.sw-bar >> text=Start').count() === 1);
  await cp.clock.runFor(60000); ok('countdown ticks down', (await cp.locator('#swBreak').innerText()).startsWith('4:'), await cp.locator('#swBreak').innerText());
  await cp.clock.runFor(250000);
  ok('break ends by itself with a notice', await cp.locator('#swBreak').count() === 0 && (await toastText(cp)).includes('Break over'), await toastText(cp));
  await cp.click('.sw-bar >> text=Reset'); ok('reset keeps logged time', (await cp.locator('#swLogged').innerText()).startsWith('0:01:'));
  ok('no page errors (clock page)', cp.errs.length === 0, cp.errs.join(' | '));

  console.log(R.join('\n')); const fails = R.filter(r => r.startsWith('FAIL')).length; console.log(`\n${R.length - fails}/${R.length} passed`); await b.close(); process.exit(fails ? 1 : 0);
})();
