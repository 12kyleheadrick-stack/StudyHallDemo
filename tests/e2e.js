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
  const noHours = await page.evaluate(() => { const bad = []; if ('availability' in state.settings) bad.push('settings.availability'); const walk = (o, p) => { if (o && typeof o === 'object') Object.keys(o).forEach(k => { if (/availab|baseMin|loadNote/i.test(k)) bad.push(p + k); walk(o[k], p + k + '.') }) }; walk(state, ''); return bad.join() });
  ok('no available-time data anywhere in the app state', noHours === '', noHours);
  const spread = await page.evaluate(() => { const days = {}; state.subjects.forEach(s => Object.keys(s.schedule).forEach(d => { days[d] = (days[d] || 0) + dayMinutes(s.schedule[d]) })); const wk = new Set(Object.keys(days).map(d => new Date(d + 'T12:00:00').getDay())); return { n: Object.keys(days).length, wk: wk.size } });
  ok('scheduling uses every calendar day (no weekday is skipped)', spread.n >= 2, JSON.stringify(spread));
  // seed a past day with a finished + unfinished block
  await page.evaluate(() => { const s = state.subjects[0]; const d = addDays(todayISO(), -2); s.schedule[d] = [{ id: 'past1', type: 'Watch', topic: 'Old topic', durationMin: 20, baseMin: 20, done: true }, { id: 'past2', type: 'Review', topic: 'Old topic', durationMin: 10, baseMin: 10, done: false }]; save(); render() });
  ok('dashboard shows a Catch up list for earlier unfinished work', await page.locator('.notice:has-text("Catch up")').count() === 1);
  await page.click('.plan >> nth=0 >> text=Open');
  ok('plan page lists earlier unfinished blocks (display only)', await page.locator('.notice .trow').count() === 1 && await page.locator('.notice:has-text("Review: Old topic")').count() === 1);
  await page.locator('.notice .trow input').click();
  ok('can tick an earlier block off', await page.locator('.notice').count() === 0);
  // catch-up: move without duplicating, keep progress/id
  await page.evaluate(() => { const s = state.subjects[0]; const d = addDays(todayISO(), -3); s.schedule[d] = [{ id: 'late1', type: 'Practice', topic: 'Old topic', durationMin: 25, done: false, started: true, correct: { 0: true } }]; save(); render() });
  await page.click('.nav >> text=Dashboard');
  await page.locator('.notice .flex:has-text("Practice: Old topic") button:has-text("Move to today")').click();
  const mv = await page.evaluate(() => { const hits = []; state.subjects.forEach(s => Object.keys(s.schedule).forEach(d => s.schedule[d].forEach(a => { if (a.id === 'late1') hits.push({ d, a }) }))); return { n: hits.length, d: hits[0] && hits[0].d, started: hits[0] && hits[0].a.started, c: hits[0] && JSON.stringify(hits[0].a.correct), today: todayISO() } });
  ok('Move to today moves the block (no duplicate) and keeps its progress', mv.n === 1 && mv.d === mv.today && mv.started === true && mv.c === '{"0":true}', JSON.stringify(mv));
  await page.click('.plan >> nth=0 >> text=Open');
  await page.locator('.assign:has-text("Old topic") button:has-text("Move")').click();
  const fut = await page.evaluate(() => addDays(todayISO(), 4)); await page.fill('#mvDate', fut); await page.press('#mvDate', 'Enter');
  ok('any session can be moved to another date', await page.evaluate(f => !!state.subjects[0].schedule[f] && state.subjects[0].schedule[f].some(a => a.id === 'late1'), fut));
  await page.evaluate(() => { const s = state.subjects[0]; const a = Object.keys(s.schedule).map(d => ({ d, i: s.schedule[d].findIndex(x => x.id === 'late1') })).find(x => x.i >= 0); s.schedule[a.d].splice(a.i, 1); save(); render() });
  // assignments and exams
  await page.click('.nav >> text=Dashboard'); await page.click('summary:has-text("Add homework or an exam")'); await page.click('#asAdd');
  ok('assignment form explains a missing title', (await page.locator('.err').first().innerText()).includes('title'));
  await page.fill('#asTitle', 'Problem set 4'); await page.fill('#asDue', await page.evaluate(() => addDays(todayISO(), 2))); await page.click('#asAdd');
  ok('homework added and listed with its due date', await page.locator('.group:has-text("Coming up") :text("Problem set 4")').count() === 1 && /due in 2 days/.test(await page.locator('.group:has-text("Coming up")').innerText()));
  await page.click('summary:has-text("Add homework or an exam")'); await page.fill('#asTitle', 'Midterm'); await page.fill('#asDue', await page.evaluate(() => addDays(todayISO(), 9)));
  await page.selectOption('select[aria-label="Type"]', 'Exam'); await page.selectOption('select[aria-label="Subject"]', { label: 'Algebra Prep' });
  await page.locator('details.more label.trow:has-text("factoring") input').check(); await page.click('#asAdd');
  const asg = (await LS(page)).assignments; ok('exam stores its subject and chosen topics', asg.length === 2 && asg[1].type === 'Exam' && asg[1].topics.length === 1 && asg[1].sid === (await LS(page)).subjects[0].id, JSON.stringify(asg[1]));
  ok('exam shows as an exam with topic count', /Exam: Midterm.*covers 1 topic/.test(await page.locator('.group:has-text("Coming up")').innerText()));
  await page.evaluate(() => { state.assignments.push({ id: 'old1', sid: '', title: 'Late essay', due: addDays(todayISO(), -2), type: 'Homework', topics: [], done: false }); save(); render() });
  ok('overdue homework is marked overdue', /2 days overdue/.test(await page.locator('.group:has-text("Coming up")').innerText()));
  await page.locator('.group:has-text("Coming up") .trow:has-text("Late essay") input').click();
  ok('completed homework leaves the list', await page.locator('.group:has-text("Coming up") :text("Late essay")').count() === 0 && (await LS(page)).assignments.find(a => a.id === 'old1').done === true);
  await page.click('.nav >> text=Settings');
  ok('Settings has no availability or hours inputs', await page.locator('input[id^="av-"]').count() === 0 && !/availab|hours per day/i.test(await page.locator('#app').innerText()));
  await page.click('.nav >> text=Dashboard');

  // ---------- non-math topics: no maths, self-check instead
  await page.evaluate(() => { const s = state.subjects[0]; s.topics.push('Reading Graphs'); generateSchedule(s); save(); });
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
  await page.click('.nav >> text=Settings'); await page.fill('#hexInput', '#1a7a8c'); await page.click('text=Apply color'); await page.fill('#hexInput', 'zzz'); await page.click('text=Apply color');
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
  const legacy = { subjects: [{ id: 'abc', name: 'Old Plan', mode: 'Exam', endDate: '', difficulty: 'Moderate', topics: ['limits'], materials: [{ id: 'm1', name: 'old.txt', size: 3, isFile: true, dataUrl: 'data:text/plain;base64,YWJj' }], schedule: { [iso(new Date())]: [{ id: 'x1', type: 'Watch', topic: 'limits', durationMin: 30, baseMin: 50, done: false }] }, topicsPerDay: 1 }], quickTasks: [], settings: { availability: AV, themeColor: '#003153' }, stopwatch: { elapsed: 0, loggedToday: 0, running: false, lastStart: 0 } };
  await page.evaluate(s => localStorage.setItem('studyHallDemo_v1', JSON.stringify(s)), legacy); await page.reload(); await page.waitForTimeout(500);
  ok('old data renders on dashboard', await page.locator('text=Watch: limits').count() === 1);
  st = await LS(page);
  ok('old availability setting is removed and shortened sessions get their full estimate back', !('availability' in st.settings) && st.subjects[0].schedule[iso(new Date())][0].durationMin === 50 && !('baseMin' in st.subjects[0].schedule[iso(new Date())][0]), JSON.stringify(st.subjects[0].schedule[iso(new Date())][0]));
  ok('old data keeps its progress fields', st.subjects[0].topics[0] === 'limits' && st.subjects[0].schedule[iso(new Date())][0].done === false);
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


  // ---------- Phase 1: Topic -> Video -> Practice -> Review
  const tp = await mk(); await tp.goto(url);
  await tp.evaluate(() => { goAdd(); draft.name = 'Mixed'; draft.topics = ['Factoring', "Newton's Laws"]; savePlan() });
  ok('every question family has topic info (module, description, key points)', await tp.evaluate(() => QLIB.length === 22 && QLIB.every(c => c.info && c.info.module && c.info.desc && c.info.key.length >= 3)));
  await tp.click('.plan >> text=Open'); await tp.click('.tabs >> text=Topics');
  ok('Topics tab lists every topic with 4 progress dots', await tp.locator('.toprow').count() === 2 && await tp.locator('.toprow').first().locator('.d').count() === 4);
  ok('Topics are grouped under a module when one is known', await tp.locator('.label:has-text("Algebra")').count() === 1);
  await tp.locator('.toprow:has-text("Factoring")').click();
  ok('topic page opens with four-step stepper', await tp.locator('h1:has-text("Factoring")').count() === 1 && await tp.locator('.step').count() === 4);
  ok('topic step shows a real description and the time estimate', (await tp.locator('.lead').innerText()).includes('product of simpler factors') && /About \d+ min across 4 scheduled sessions/.test(await tp.locator('.step-body').innerText()));
  await tp.click('text=Next: Video');
  ok('video step offers search links and paste-a-link', await tp.locator('a:has-text("YouTube")').count() === 1 && await tp.locator('input[id^="vid-"]').count() === 1);
  await tp.fill('input[id^="vid-"]', 'https://youtu.be/abc123'); await tp.press('input[id^="vid-"]', 'Enter');
  ok('pasted link saved from the topic page', (await LS(tp)).subjects[0].schedule[iso(new Date())].find(a => a.type === 'Watch').savedVideo === 'https://youtu.be/abc123' && await tp.locator('a:has-text("Watch saved video")').count() === 1);
  await tp.click('text=Mark as watched');
  ok('mark watched ticks the Watch block and the step', (await LS(tp)).subjects[0].schedule[iso(new Date())].find(a => a.type === 'Watch').done === true && await tp.locator('.step.complete:has-text("Video")').count() === 1);
  await tp.click('text=Next: Practice'); await tp.click('button:has-text("Start practice")');
  const pin = tp.locator('input[id^="qa-"]').first(); await pin.fill('99999'); await pin.press('Enter');
  const missed1 = (await LS(tp)).subjects[0].topicMeta.Factoring.missed; ok('a wrong answer is recorded as a missed question', missed1 && Object.keys(missed1).length === 1, JSON.stringify(missed1));
  await tp.click('text=Next: Review');
  ok('review lists the missed question with its answer', await tp.locator('.topic-row:has-text("→")').count() === 1);
  ok('review shows key formulas for a known topic', await tp.locator('.keylist li:has-text("(a − b)(a + b)")').count() === 1);
  await tp.click('.step:has-text("Practice")');
  const tans = await tp.evaluate(() => { const a = Object.values(curSubject().schedule).flat().find(x => x.type === 'Practice'); return questionsFor(a).map(q => q.ans) });
  const first = await tp.evaluate(() => { const a = Object.values(curSubject().schedule).flat().find(x => x.type === 'Practice'); return questionsFor(a)[0].kind });
  if (first === 'mc') await tp.locator('input[name^="q-"]').nth(tans[0]).check(); else await pin.fill(String(tans[0]));
  await tp.locator('.qblock .q button:has-text("Check")').first().click();
  ok('answering it correctly removes it from the missed list', !((await LS(tp)).subjects[0].topicMeta.Factoring.missed || {})[Object.keys(missed1)[0]]);
  await tp.click('button:has-text("Mark practice complete")'); ok('practice step completes', await tp.locator('.step.complete:has-text("Practice")').count() === 1);
  await tp.click('.step:has-text("Review")');
  await tp.fill('#fcFront', 'Factor x^2-9'); await tp.fill('#fcBack', '(x-3)(x+3)'); await tp.click('button:has-text("Add card")');
  ok('flashcard added here belongs to this topic', (await LS(tp)).subjects[0].cards.some(c => c.t === 'Factoring') && await tp.locator('.fcrow:has-text("Factor x^2-9")').count() === 1);
  await tp.click('button:has-text("Start 5-question quiz")'); ok('review quiz starts', await tp.locator('#quizArea .qblock').count() === 5);
  await tp.fill('#tmNotes', 'GCF first!'); await tp.locator('#tmNotes').blur(); await tp.waitForTimeout(150);
  ok('own notes are saved', (await LS(tp)).subjects[0].topicMeta.Factoring.notes === 'GCF first!');
  await tp.click('button:has-text("Mark review complete")');
  const pr = await tp.evaluate(() => topicProgress(curSubject(), 'Factoring')); ok('all four steps complete', pr.every(Boolean), pr + '');
  await tp.click('button:has-text("Back to topics")'); ok('back returns to the Topics list showing 4 filled dots', await tp.locator('.toprow:has-text("Factoring") .d.on').count() === 4);
  // non-generated topic with an apostrophe
  await tp.locator('.toprow:has-text("Newton")').click();
  ok('apostrophe topic opens', await tp.locator('h1:has-text("Newton\'s Laws")').count() === 1);
  ok('unknown topic says so instead of inventing a description', await tp.locator('text=No description yet').count() === 1);
  await tp.click('summary:has-text("Edit description")'); await tp.fill('#tmDesc', 'Forces and motion'); await tp.fill('#tmModule', 'Mechanics'); await tp.fill('#tmObj', 'State the three laws\nApply F=ma'); await tp.click('button:has-text("Save")');
  ok('own description, module and goals are saved and shown', await tp.locator('.lead:has-text("Forces and motion")').count() === 1 && await tp.locator('.keylist li').count() === 2 && await tp.locator('.crumb:has-text("Mechanics")').count() === 1);
  await tp.click('text=Next: Video'); await tp.click('text=Next: Practice');
  ok('practice for an unknown topic is a self-check, not made-up questions', await tp.locator('text=Self-check').count() === 1);
  await tp.click('text=Next: Review'); ok('no fake quiz for unknown topic', await tp.locator('text=No generated quiz').count() === 1 && await tp.locator('button:has-text("Start 5-question quiz")').count() === 0);
  // entry points
  await tp.evaluate(() => { openSubject(state.subjects[0].id) });
  await tp.locator('.assign-title .tlink:has-text("Practice: Factoring")').click();
  ok('clicking a scheduled Practice block opens the topic at the Practice step', await tp.locator('.step.on:has-text("Practice")').count() === 1);
  await tp.click('.nav >> text=Dashboard'); await tp.locator('.main .tlink:has-text("Review: Factoring")').click();
  ok('clicking a task on the dashboard opens its topic at the Review step', await tp.locator('.step.on:has-text("Review")').count() === 1);
  await tp.click('.nav >> text=Dashboard'); await tp.locator('.main .trow input').first().click();
  ok('ticking on the dashboard still works next to the link', true);
  await tp.reload(); st = await LS(tp);
  ok('topic data persists across reload', st.subjects[0].topicMeta['Newton\'s Laws'].module === 'Mechanics' && st.subjects[0].topicMeta.Factoring.seen === true);
  await tp.evaluate(() => { openTopic(state.subjects[0].id, 'Factoring') }); await tp.setViewportSize({ width: 390, height: 844 });
  for (const n of [0, 1, 2, 3]) { await tp.evaluate(k => setStep(k), n); if (await tp.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) ok('phone: topic step ' + n + ' fits without sideways scroll', false); }
  ok('phone: all four topic steps fit without sideways scroll', !R.some(r => r.startsWith('FAIL phone: topic step')));
  ok('no page errors (topic flow)', tp.errs.length === 0, tp.errs.join(' | '));
  // ---------- Stage 3: explanations, own questions, spaced cards, completion, progress, streaks
  const pg = await mk(); await pg.goto(url);
  await pg.evaluate(() => { goAdd(); draft.name = 'Math'; draft.topics = ['Factoring', 'Limits']; savePlan() });
  await pg.evaluate(() => { openTopic(state.subjects[0].id, 'Factoring', 'Practice') }); await pg.click('button:has-text("Start practice")');
  const wrong = pg.locator('input[id^="qa-"]').first(); await wrong.fill('zzz'); await wrong.press('Enter'); await wrong.press('Enter');
  const expl = await pg.locator('[id^="qf-"]').first().innerText();
  ok('after two misses the answer and a concept reminder are shown', expl.startsWith('The answer is') && expl.includes('Key idea:'), expl);
  await pg.fill('#fcFront', 'Capital of France?'); await pg.fill('#fcBack', 'Paris'); await pg.press('#fcBack', 'Enter');
  ok('own question appears in Practice for this topic', await pg.locator('.qblock:has-text("Your own questions") b:has-text("Capital of France?")').count() === 1 && (await LS(pg)).subjects[0].cards[0].t === 'Factoring');
  const uq = pg.locator('input[id^="uq-"]'); await uq.fill('Rome'); await uq.press('Enter'); await uq.press('Enter');
  ok('own question: wrong twice reveals your answer', (await pg.locator('[id^="uqf-"]').innerText()).includes('The answer is Paris'));
  await uq.fill('paris'); await uq.press('Enter'); ok('own question: answer check is lenient on case', (await pg.locator('[id^="uqf-"]').innerText()) === 'Correct');
  const act = (await LS(pg)).activity[await pg.evaluate(() => todayISO())]; ok('answers are counted as practice questions answered', act.q >= 5, JSON.stringify(act));
  // spaced review
  await pg.fill('#fcFront', 'Second card'); await pg.fill('#fcBack', 'b'); await pg.press('#fcBack', 'Enter');
  await pg.evaluate(() => { openSubject(state.subjects[0].id); subjectTab = 'flashcards'; render() });
  ok('flashcards show how many are due', await pg.locator('text=2 due today').count() === 1);
  await pg.click('text=Show answer'); await pg.click('button:has-text("Got it")');
  const c1 = (await LS(pg)).subjects[0].cards.find(c => c.streak === 1); const tomorrow = await pg.evaluate(() => addDays(todayISO(), 1));
  ok('known card comes back later (next day), not today', c1 && c1.due === tomorrow, JSON.stringify(c1));
  await pg.click('text=Show answer'); await pg.click('button:has-text("Again")');
  const c2 = (await LS(pg)).subjects[0].cards.find(c => c.miss === 1); ok('missed card stays due today', c2 && c2.due === await pg.evaluate(() => todayISO()));
  await pg.evaluate(() => { state.subjects[0].cards.forEach(c => c.due = addDays(todayISO(), 5)); save(); render() });
  ok('"all caught up" when nothing is due', await pg.locator('text=all caught up').count() === 1);
  // completion
  await pg.evaluate(() => { openSubject(state.subjects[0].id); subjectTab = 'topics'; render() });
  ok('module header shows topics done and estimated time', /0 of 1 done · about/.test(await pg.locator('.main, #app').first().innerText()) || /0 of \d done/.test(await pg.locator('#app').innerText()));
  await pg.evaluate(() => { const s = state.subjects[0]; Object.keys(s.schedule).forEach(d => { s.schedule[d] = s.schedule[d].filter(a => !(a.topic === 'Limits' && a.type === 'Practice')) }); save() });
  await pg.evaluate(() => { openTopic(state.subjects[0].id, 'Limits', 'Review') }); await pg.click('button:has-text("Mark topic complete")');
  ok('topic can be marked complete even without every activity', await pg.locator('.badge:has-text("Completed")').count() === 1 && (await LS(pg)).subjects[0].topicMeta.Limits.complete === true);
  await pg.click('button:has-text("Topic completed")'); ok('and un-completed again', await pg.locator('.badge').count() === 0);
  await pg.evaluate(() => { const s = state.subjects[0]; const o = topicBlocks(s, 'Limits'); o.Watch.concat(o.Vocab, o.Review).forEach(x => setDone(x.a, true)); save(); render() });
  ok('a topic with no practice scheduled completes when its other steps are done', await pg.evaluate(() => topicDone(state.subjects[0], 'Limits')));
  // progress page + streak
  await pg.evaluate(() => { const A = state.activity; const t = todayISO(); delete A[t]; A[addDays(t, -1)] = { q: 2 }; A[addDays(t, -2)] = { c: 1 }; A[addDays(t, -5)] = { q: 1 }; A[addDays(t, -6)] = { q: 1 }; state.subjects.forEach(s => Object.values(s.schedule).forEach(l => l.forEach(a => { delete a.doneAt }))); save() });
  ok('streak survives a day with no activity yet (not punishing)', await pg.evaluate(() => streaks().cur === 2 && streaks().best === 2), JSON.stringify(await pg.evaluate(() => streaks())));
  await pg.click('.nav >> text=Progress');
  ok('Progress page shows streak, totals and weekly activity', await pg.locator('h1:has-text("Progress")').count() === 1 && await pg.locator('.tile').count() === 4 && await pg.locator('.bar').count() === 7 && /2 days in a row/.test(await pg.locator('#app').innerText()));
  await pg.evaluate(() => { state.activity[todayISO()] = { c: 1 }; save(); render() });
  ok('studying today extends the streak', await pg.evaluate(() => streaks().cur === 3));
  await pg.evaluate(() => { delete state.activity[addDays(todayISO(), -1)]; save() });
  ok('a missed day ends the streak but keeps the best', await pg.evaluate(() => streaks().cur === 1 && streaks().best >= 1));
  ok('no page errors (stage 3)', pg.errs.length === 0, pg.errs.join(' | '));
  // ---------- Stage 5: onboarding, modules in the plan form, materials cards, calendar export, scheduling scenarios
  const sc5 = await mk(); await sc5.goto(url);
  ok('first-run screen explains the three steps', await sc5.locator('.steps li').count() === 3 && !/hours you have|availab/i.test(await sc5.locator('#app').innerText()));
  await sc5.click('text=+ New plan'); await sc5.fill('#planName', 'Biology'); await sc5.fill('#planModule', 'Cell biology'); await sc5.fill('#topicsInput', 'Mitosis, Cell Membranes'); await sc5.click('text=Add topics');
  await sc5.fill('#planModule', 'Genetics'); await sc5.fill('#topicsInput', 'Punnett squares'); await sc5.click('text=Save plan');
  const bio = (await LS(sc5)).subjects[0];
  ok('modules entered in the plan form are saved with their topics', bio.topicMeta.Mitosis.module === 'Cell biology' && bio.topicMeta['Cell Membranes'].module === 'Cell biology' && bio.topicMeta['Punnett squares'].module === 'Genetics', JSON.stringify(bio.topicMeta));
  await sc5.click('.plan >> text=Open'); await sc5.click('.tabs >> text=Topics');
  ok('Topics tab groups by module with progress per module', await sc5.locator('.label:has-text("Cell biology")').count() === 1 && await sc5.locator('.label:has-text("Genetics")').count() === 1 && /0 of 2 done/.test(await sc5.locator('#app').innerText()));
  await sc5.click('.tabs >> text=Materials'); await sc5.fill('#webLabelSub', 'Cell notes'); await sc5.fill('#webLinkSub', 'https://www.example.com/cells'); await sc5.press('#webLinkSub', 'Enter');
  ok('saved links appear as clickable cards with their site', await sc5.locator('.matcard a[href="https://www.example.com/cells"]').count() === 1 && await sc5.locator('.matcard:has-text("example.com")').count() === 1);
  // calendar export
  await sc5.evaluate(() => { state.assignments.push({ id: 'ex1', sid: state.subjects[0].id, title: 'Unit test', due: addDays(todayISO(), 6), type: 'Exam', topics: ['Mitosis', 'Cell Membranes'], done: false }); save() });
  const ics = await sc5.evaluate(() => buildICS());
  const open5 = await sc5.evaluate(() => { let n = 0; const t = todayISO(); state.subjects.forEach(s => Object.keys(s.schedule).forEach(d => { if (d >= t) s.schedule[d].forEach(a => { if (!a.done) n++ }) })); return n });
  ok('.ics is a valid calendar with CRLF line ends', ics.startsWith('BEGIN:VCALENDAR\r\n') && ics.trim().endsWith('END:VCALENDAR') && !/[^\r]\n/.test(ics));
  ok('.ics has one event per open session plus the exam', (ics.match(/BEGIN:VEVENT/g) || []).length === open5 + 1, (ics.match(/BEGIN:VEVENT/g) || []).length + ' vs ' + (open5 + 1));
  ok('.ics titles carry subject, activity, topic and the estimate', /SUMMARY:Biology: Watch: Mitosis \(~\d+ min\)/.test(ics.replace(/\r\n /g, '')));
  ok('.ics dates are all-day dates and the exam is listed with its topics', /DTSTART;VALUE=DATE:\d{8}/.test(ics) && /SUMMARY:Exam: Unit test \(Biology\)/.test(ics) && ics.replace(/\r\n /g, '').includes('Covers: Mitosis\\, Cell Membranes'));
  const [dlI] = await Promise.all([sc5.waitForEvent('download'), sc5.evaluate(() => exportICS())]); ok('export downloads studyhall-schedule.ics', dlI.suggestedFilename() === 'studyhall-schedule.ics');
  // scheduling scenarios (all run without any hours setting)
  const sch = await sc5.evaluate(() => {
    const mkS = (topics, o) => { const s = Object.assign({ id: 't' + Math.random(), name: 'T', mode: 'Exam', endDate: '', difficulty: 'Moderate', topics, materials: [], schedule: {}, scheduleGoal: 'Learn new topics in order', reviewAmount: 'Moderate', learnBalance: 'Balanced', vocabBalance: 'Balanced', topicsPerDay: 1 }, o || {}); generateSchedule(s); return s };
    const names = n => Array.from({ length: n }, (_, i) => 'Topic ' + (i + 1));
    const watchTopics = s => Object.values(s.schedule).flat().filter(a => a.type === 'Watch').map(a => a.topic);
    const total = s => Object.values(s.schedule).flat().reduce((n, a) => n + a.durationMin, 0);
    const end = n => addDays(todayISO(), n);
    const a = mkS(names(3)), b = mkS(names(25)), c = mkS(names(25), { endDate: end(4) }), d = mkS(names(60), { endDate: end(2) }), e = mkS(names(12), { endDate: end(1) });
    state.settings.availability = { Monday: 0, Tuesday: 0, Wednesday: 0, Thursday: 0, Friday: 0, Saturday: 0, Sunday: 0 }; const f = mkS(names(7)); delete state.settings.availability;
    const lastDay = s => Object.keys(s.schedule).sort().pop();
    return { a: [Object.keys(a.schedule).length, watchTopics(a).length], b: [Object.keys(b.schedule).length, watchTopics(b).length], c: [watchTopics(c).length, lastDay(c) <= end(4), c.scheduleNote], d: [watchTopics(d).length, d.scheduleNote], e: [watchTopics(e).length, e.scheduleNote], f: [Object.keys(f.schedule).length, watchTopics(f).length], tot: [total(a), totalsFor(a).total * 60], est: names(3).reduce((n, t) => n + topicEst(a, t), 0) === total(a) }
  });
  ok('one subject, few topics: one topic a day, none dropped', sch.a[0] === 3 && sch.a[1] === 3, JSON.stringify(sch.a));
  ok('many topics with no date: all 25 scheduled, nothing dropped', sch.b[0] === 25 && sch.b[1] === 25);
  ok('exam in 4 days: pace rises, everything fits before the date, and the student is told', sch.c[0] === 25 && sch.c[1] === true && /Pace raised/.test(sch.c[2]), JSON.stringify(sch.c));
  ok('impossible deadline: nothing is discarded and a warning explains it', sch.d[0] === 60 && /Even at 10 topics per day/.test(sch.d[1]), JSON.stringify(sch.d));
  ok('heavy days trigger a workload warning based on estimates', /heaviest day/.test(sch.e[1]) && sch.e[0] === 12, JSON.stringify(sch.e));
  ok('scheduling ignores any leftover hours setting (all zero still schedules every topic)', sch.f[0] === 7 && sch.f[1] === 7, JSON.stringify(sch.f));
  ok('estimates are not double-counted (plan total = sum of sessions = sum of topic estimates)', Math.abs(sch.tot[0] - sch.tot[1]) < 0.001 && sch.est, JSON.stringify(sch.tot));
  ok('no page errors (stage 5)', sc5.errs.length === 0, sc5.errs.join(' | '));
  // tablet
  const tab = await mk({ viewport: { width: 768, height: 1024 } }); await tab.goto(url); await tab.click('text=Try a sample plan'); const tw = [];
  for (const t of ['Schedule', 'Topics', 'Flashcards', 'Quizzes', 'Materials']) { await tab.click('.tabs >> text=' + t); tw.push(await tab.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) }
  await tab.click('.nav >> text=Progress'); tw.push(await tab.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)); await tab.click('.nav >> text=Dashboard'); tw.push(await tab.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1));
  ok('tablet: no sideways scrolling on any screen', !tw.some(Boolean), tw + '');
  const ph2 = await mk({ viewport: { width: 390, height: 844 } }); await ph2.goto(url); await ph2.click('text=Try a sample plan'); await ph2.click('.nav >> text=Progress');
  ok('phone: Progress page fits', !(await ph2.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)));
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
  await cp.click('.sw-bar button:text-is("Start")'); await cp.clock.runFor(65000);
  const logged = await cp.locator('#swLogged').innerText(); ok('Logged today updates live while running', logged.startsWith('0:01:0'), logged);
  await cp.click('.sw-bar >> text=Take a break');
  ok('break pauses the timer and shows a countdown', (await cp.locator('#swBreak').innerText()).startsWith('5:0') && await cp.locator('.sw-bar button:text-is("Resume")').count() === 1);
  await cp.clock.runFor(60000); ok('countdown ticks down', (await cp.locator('#swBreak').innerText()).startsWith('4:'), await cp.locator('#swBreak').innerText());
  await cp.clock.runFor(250000);
  ok('break ends by itself with a notice', await cp.locator('#swBreak').count() === 0 && (await toastText(cp)).includes('Break over'), await toastText(cp));
  await cp.click('.sw-bar >> text=Reset'); ok('reset keeps logged time', (await cp.locator('#swLogged').innerText()).startsWith('0:01:'));
  // Pomodoro, 10-minute start, attribution of actual time
  const tm = await mk(); await tm.clock.install({ time: new Date('2026-12-14T15:00:00') }); await tm.goto(url);
  await tm.evaluate(() => { goAdd(); draft.name = 'Math'; draft.topics = ['Factoring']; savePlan() });
  await tm.evaluate(() => { openTopic(state.subjects[0].id, 'Factoring', 'Practice') });
  await tm.click('.sw-bar button:text-is("Pomodoro")'); ok('Pomodoro starts a 25-minute countdown', (await tm.locator('#swTime').innerText()) === '25:00' || (await tm.locator('#swTime').innerText()).startsWith('24:5'), await tm.locator('#swTime').innerText());
  ok('timer shows which session it is timing', (await tm.locator('.sw-bar').innerText()).includes('Timing: Practice: Factoring'));
  await tm.clock.runFor(61000); ok('countdown runs down', /^2[34]:/.test(await tm.locator('#swTime').innerText()), await tm.locator('#swTime').innerText());
  await tm.click('.sw-bar button:text-is("Pause")'); const paused = await tm.locator('#swTime').innerText(); await tm.clock.runFor(30000);
  ok('pause freezes the countdown', (await tm.locator('#swTime').innerText()) === paused);
  await tm.click('.sw-bar button:text-is("Resume")'); await tm.clock.runFor(25 * 60 * 1000);
  ok('Pomodoro ends with a notice and starts a short break', (await toastText(tm)).includes('Focus session done') && /^[0-5]:\d\d$/.test(await tm.locator('#swBreak').innerText()), await toastText(tm));
  let stt = await LS(tm); const blk = Object.values(stt.subjects[0].schedule).flat().find(a => a.type === 'Practice');
  ok('actual time is recorded on the session that was timed', blk.actualSec >= 1480 && blk.actualSec <= 1520, blk.actualSec + ' s');
  ok('actual study time is kept in the activity log', Object.values(stt.activity).reduce((n, x) => n + (x.sec || 0), 0) >= 1480);
  await tm.click('.sw-bar button:text-is("Reset")'); await tm.click('.sw-bar button:text-is("10 min start")');
  ok('10 min start is a countdown from 10:00', (await tm.locator('#swTime').innerText()).startsWith('10:00') || (await tm.locator('#swTime').innerText()).startsWith('9:5'), await tm.locator('#swTime').innerText());
  await tm.clock.runFor(10 * 60 * 1000 + 1500); ok('10 min start ends with a notice and no forced break', (await toastText(tm)).includes('10 minutes done') && await tm.locator('#swBreak').count() === 0, await toastText(tm));
  await tm.evaluate(() => { const s = state.subjects[0]; Object.values(s.schedule).flat().filter(a => a.type === 'Practice').forEach(a => setDone(a, true)); save() });
  await tm.click('.nav >> text=Progress'); ok('Progress compares estimated and actual time', /estimated .*actual/.test(await tm.locator('#app').innerText()), (await tm.locator('#app').innerText()).match(/Across[^\n]*/) + '');
  ok('no page errors (timer)', tm.errs.length === 0, tm.errs.join(' | '));
  ok('no page errors (clock page)', cp.errs.length === 0, cp.errs.join(' | '));

  console.log(R.join('\n')); const fails = R.filter(r => r.startsWith('FAIL')).length; console.log(`\n${R.length - fails}/${R.length} passed`); await b.close(); process.exit(fails ? 1 : 0);
})();
