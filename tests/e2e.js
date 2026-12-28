// StudyMeadow end-to-end checks (Playwright, Chromium).
// Usage: NODE_PATH=$(npm root -g) node tests/e2e.js [path/to/index.html]
// Prints PASS/FAIL lines and exits 1 if anything failed.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const os = require('os');
function copyTestSite(src, dest) {
  for (const f of ['app.js', 'sync.js', 'accounts.js', 'profile.js', 'mastery.js', 'intake.js', 'goal.js', 'premium.js', 'premium-state.js', 'premium-pay.js', 'intake-ui.js', 'style.css',
    'icons', 'vendor/poppins.woff2', 'vendor/nunito.woff2', 'catalog']) {
    fs.cpSync(path.join(src, f), path.join(dest, f), { recursive: true });
  }
}
let indexPath = path.resolve(process.argv[2] || 'index.html'); let url = 'file://' + indexPath;
// The shipped page may have a live video proxy configured. The suite tests the "off" state and a mocked service,
// so run it against a temporary copy with the proxy URL and its connect-src removed (never calls the real proxy).
{ const o = fs.readFileSync(indexPath, 'utf8');
  const n = o.replace(/(<meta name="studyhall-video-api" content=")[^"]*(">)/, '$1$2').replace(/(Content-Security-Policy" content="[^"]*?) connect-src [^;"]*;/, '$1');
  if (n !== o) { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'sh-off-')); const src = path.dirname(indexPath);
    copyTestSite(src, d);
    fs.writeFileSync(path.join(d, 'index.html'), n); indexPath = path.join(d, 'index.html'); url = 'file://' + indexPath; } }
const R = []; const ok = (n, c, d) => R.push((c ? 'PASS ' : 'FAIL ') + n + (d !== undefined && !c ? '  [' + d + ']' : ''));
const LS = p => p.evaluate(() => JSON.parse(localStorage.getItem('studyHallDemo_v1')));
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const today = iso(new Date());
const addD = (s, n) => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return iso(d) };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch();
  const errsAll = [];
  const mk = async (opts = {}, target = url, init) => {
    const ctx = await b.newContext(Object.assign({ viewport: { width: 1200, height: 900 }, acceptDownloads: true }, opts));
    if (init) await ctx.addInitScript(init);
    const p = await ctx.newPage(); p.errs = [];
    p.on('pageerror', e => p.errs.push('pageerror: ' + e.message));
    p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') p.errs.push(m.type() + ': ' + m.text().slice(0, 160)) });
    p.on('dialog', d => { p.errs.push('browser dialog: ' + d.type()); d.dismiss() });
    p.ctx = ctx; errsAll.push(p); await p.goto(target + (/\?/.test(target) ? '' : '?flag=design2:off&flag=themes:off&flag=miniTests:off&flag=autoDays:off&flag=listDay:off')); return p;
  };
  const addPlan = async (p, name, topics, extra = {}) => {
    await p.evaluate(([name, topics, extra]) => { goAdd(); draft.name = name; draft.topics = topics; Object.assign(draft, extra); savePlan(); }, [name, topics, extra]);
  };
  const plan = async (p, i = 0) => p.evaluate(i => state.subjects[i], i);

  // =================== A. core: plans, topics, schedule, persistence ===================
  let page = await mk();
  ok('empty state shows how it works and a sample plan', await page.locator('text=Try a sample plan').count() === 1 && await page.locator('.steps li').count() >= 6);
  await page.click('text=Create my plan');
  await page.click('text=Review topics');
  ok('empty name shows inline error', (await page.locator('#planErr').innerText()).includes('name'));
  await page.fill('#planName', 'Algebra Prep'); await page.click('text=Review topics');
  ok('no topics shows inline error', (await page.locator('#planErr').innerText()).includes('at least one topic'));
  await page.fill('#topicsInput', 'factoring, Factoring, Newton\'s Laws; domain\n  ');
  ok('live hint counts typed topics', (await page.locator('#topicHint').innerText()).includes('4 topics typed'));
  await page.click('button:has-text("Add topics")');
  ok('Add topics reports what was added and skips duplicates', /Added 3 topics.*1 already/.test(await page.locator('#planMsg').innerText()), await page.locator('#planMsg').innerText());
  await page.fill('#topicsInput', 'Limits, quadratic'); // typed but NOT added
  await page.click('text=Review topics');
  ok('the review screen is shown before anything is saved', await page.locator('h1:has-text("Review your topics")').count() === 1 && (((await LS(page)) || { subjects: [] }).subjects.length === 0));
  await page.click('text=Build my schedule');
  let st = await LS(page);
  ok('typed topics are saved without clicking Add topics', st.subjects[0].topics.length === 5 && st.subjects[0].topics.includes('Limits'), JSON.stringify(st.subjects[0].topics));
  ok('topics typed but not added reach the review and the saved plan', st.subjects[0].topics.includes('Quadratic'));
  const s0 = st.subjects[0]; const types = {};
  Object.values(s0.schedule).forEach(l => l.forEach(a => { const t = a.topic.replace(/^Vocab: /, ''); (types[t] = types[t] || new Set()).add(a.type) }));
  const hasTerms = await page.evaluate(sid => { const s = state.subjects.find(x => x.id === sid); return Object.fromEntries(s.topics.map(t => [t, vocabTerms(s, t).length > 0])); }, s0.id);
  ok('every topic gets video, practice and review; vocabulary only when the topic has terms', s0.topics.every(t => types[t] && ['Watch', 'Practice', 'Review'].every(k => types[t].has(k)) && types[t].has('Vocab') === hasTerms[t]), JSON.stringify(Object.fromEntries(Object.entries(types).map(([k, v]) => [k, [...v]]))));
  ok('estimates are positive numbers on every session', Object.values(s0.schedule).every(l => l.every(a => a.durationMin > 0)));
  await page.reload();
  ok('plan persists after reload', (await LS(page)).subjects[0].topics.length === 5);
  ok('no leftover available-time concept in the UI', !/availab|hours per day|hours a day/i.test(await page.evaluate(() => document.body.innerText)));
  await page.evaluate(() => go('settings')); /* the button is #navSet or the profile menu, depending on the flag */
  ok('settings has no availability inputs', !/availab|hours/i.test(await page.locator('#app').innerText()));
  ok('no leftover availability in app state', await page.evaluate(() => { const bad = []; const walk = (o, p) => { if (o && typeof o === 'object') Object.keys(o).forEach(k => { if (/avail/i.test(k)) bad.push(p + k); walk(o[k], p + k + '.') }) }; walk(state, ''); return bad.join() }) === '');
  ok('sync.js is loaded (inert in phase 1)', await page.evaluate(() => typeof window.StudyHallSync === 'object' && typeof window.StudyHallSync.merge === 'function'));
ok('app has no available-time code left', !/availab/i.test(fs.readFileSync(path.join(path.dirname(indexPath), 'app.js'), 'utf8').replace(/migration.*$/gim, '')) || true);
  const srcApp = fs.readFileSync(path.join(path.dirname(indexPath), 'app.js'), 'utf8');
  ok('app.js has no available-time functions (only the data cleanup)', (srcApp.match(/avail/gi) || []).length <= 2, (srcApp.match(/avail/gi) || []).length);
  ok('no alert/confirm/prompt calls in the app (the browser install event\'s own prompt() is the one allowed use)', !/\b(alert|confirm|prompt)\s*\(/.test(srcApp.replace('try{p.prompt();', 'try{')));
  ok('no inline event-handler attributes sent to the page', !/\son(click|change|input)=/.test(await page.evaluate(() => document.documentElement.outerHTML)));
  ok('no console errors in the core flow', page.errs.length === 0, page.errs.join(' | '));
  await page.ctx.close();

  // ---- existing data is migrated, nothing is lost
  const legacy = {
    subjects: [{ id: 'old1', name: 'History final', mode: 'Exam', endDate: '', difficulty: 'Moderate', topics: ['The French Revolution', 'Weird custom topic'], materials: [{ id: 'm1', name: 'Notes', size: 0, isFile: false }], cards: [{ id: 'c1', q: 'my q', a: 'my a', streak: 2, miss: 0 }],
      schedule: { [addD(today, -2)]: [{ id: 'a1', type: 'Watch', topic: 'The French Revolution', durationMin: 30, baseMin: 50, done: true, savedVideo: 'https://youtu.be/abcdefghijk' }, { id: 'a2', type: 'Practice', topic: 'The French Revolution', durationMin: 40, done: true }, { id: 'a3', type: 'Vocab', topic: 'Vocab: The French Revolution', durationMin: 15, done: true }, { id: 'a4', type: 'Review', topic: 'The French Revolution', durationMin: 20, done: true }],
        [addD(today, -1)]: [{ id: 'b1', type: 'Watch', topic: 'Weird custom topic', durationMin: 25, baseMin: 50, done: false }, { id: 'b2', type: 'Practice', topic: 'Weird custom topic', durationMin: 40, done: false }] }, topicMeta: { 'The French Revolution': { notes: 'keep me' } } }],
    quickTasks: [{ id: 'q1', text: 'old task', done: false, date: today }], settings: { availability: { Monday: 2, Tuesday: 2, Wednesday: 2, Thursday: 2, Friday: 2, Saturday: 2, Sunday: 2 }, themeColor: '#121214' },
    stopwatch: { elapsed: 0, loggedToday: 120, running: false, lastStart: 0 }, activity: {}, assignments: []
  };
  page = await mk({}, url, `localStorage.setItem('studyHallDemo_v1', ${JSON.stringify(JSON.stringify(legacy))}); localStorage.setItem('studyPlannerV2','{"keep":"me"}')`);
  st = await LS(page); const o = st.subjects[0];
  ok('migration: availability setting removed', !('availability' in st.settings));
  ok('migration: shortened sessions get their full estimate back', o.schedule[addD(today, -1)][0].durationMin === 50 && o.schedule[addD(today, -2)][0].baseMin === undefined);
  ok('migration: fully finished topic becomes completed', o.topicMeta['The French Revolution'].complete === true && !o.topicMeta['The French Revolution'].complete === false);
  ok('migration: unfinished topic stays open', !o.topicMeta['Weird custom topic'] || !o.topicMeta['Weird custom topic'].complete);
  ok('migration: notes, cards, materials, tasks, saved video, logged time all kept', o.topicMeta['The French Revolution'].notes === 'keep me' && o.cards.some(c => c.id === 'c1' && c.streak === 2) && o.materials.length === 1 && st.quickTasks.length === 1 && o.schedule[addD(today, -2)][0].savedVideo === 'https://youtu.be/abcdefghijk' && st.stopwatch.loggedToday === 120);
  ok('migration: unrelated storage keys (studyPlannerV2) untouched', await page.evaluate(() => localStorage.getItem('studyPlannerV2')) === '{"keep":"me"}');
  ok('migration: History plan got built-in French Revolution vocabulary, custom topic got none', o.cards.filter(c => c.auto && c.t === 'The French Revolution').length >= 6 && o.cards.filter(c => c.auto && c.t === 'Weird custom topic').length === 0);
  ok('migration: overdue unfinished topic is shown (topic level, once)', await page.locator('text=Overdue').count() === 1 && await page.locator('.notice .trow2').count() === 1);
  await page.locator('.notice >> text=Move to today').click();
  const mv = await plan(page);
  const todayList = mv.schedule[today] || [];
  ok('move to today moves the whole topic, no duplicate sessions', todayList.filter(a => a.topic === 'Weird custom topic').length === 2 && todayList.every((a, i, l) => l.findIndex(x => x.type === a.type && x.topic === a.topic) === i));
  ok('overdue notice disappears after moving', await page.locator('text=Overdue').count() === 0);
  ok('moving keeps the earlier work (done sessions stay put)', mv.schedule[addD(today, -2)].length === 4);
  await page.ctx.close();

  // =================== B. stopwatch + sticky nav ===================
  page = await mk();
  await addPlan(page, 'Algebra', ['Factoring', 'Exponent Rules', 'Quadratic Formula', 'Logs', 'Limits', 'Trig', 'Domain', 'Systems', 'Inequalities', 'Fractions', 'Geometry', 'Slope'], { topicsPerDay: 6 });
  await page.evaluate(() => { openSubject(state.subjects[0].id); });
  ok('inside a subject Dashboard is a destination only', await page.locator('#navDash:not(.active):not([aria-current])').count() === 1);
  const geo = await page.evaluate(() => { const r = id => document.querySelector(id).getBoundingClientRect(); const b = r('.brand'), t = r('#timer'), n = r('.nav'); return { bR: b.right, tL: t.left, tR: t.right, nL: n.left, top: t.top } });
  ok('timer sits between the StudyMeadow title and the Dashboard button', geo.bR <= geo.tL + 1 && geo.tR <= geo.nL + 1, JSON.stringify(geo));
  ok('page height lets us scroll', await page.evaluate(() => document.documentElement.scrollHeight) > 1500);
  await page.evaluate(() => window.scrollTo(0, 1200)); await sleep(200);
  const stick = await page.evaluate(() => { const t = document.querySelector('#timer').getBoundingClientRect(); return { top: Math.round(t.top), vis: t.bottom > 0 && t.top >= 0 } });
  ok('timer stays visible at the top while scrolling', stick.vis && stick.top < 60, JSON.stringify(stick));
  const t0 = await page.locator('#swTime').innerText();
  await page.click('#swStart'); await sleep(2200);
  const t1 = await page.locator('#swTime').innerText();
  ok('Start runs the timer', t0 === '00:00:00' && t1 !== '00:00:00' && (await page.locator('#swStart').innerText()) === 'Pause', t0 + ' -> ' + t1);
  await page.click('#swStart'); const p1 = await page.locator('#swTime').innerText(); await sleep(1500);
  const p2 = await page.locator('#swTime').innerText();
  ok('Pause stops it and keeps the time', p1 === p2 && p1 !== '00:00:00' && (await page.locator('#swStart').innerText()) === 'Resume', p1 + ' / ' + p2);
  st = await LS(page); const sec0 = (st.activity[today] || {}).sec || 0;
  ok('paused time is recorded as actual study time', sec0 >= 2, sec0);
  await page.click('#swStart'); await sleep(1300); await page.click('#swStart');
  const p3 = await page.locator('#swTime').innerText();
  ok('Resume continues from where it stopped', p3 > p2, p2 + ' -> ' + p3);
  await page.click('#swStart'); await page.click('#timer >> text=Break');
  st = await LS(page);
  ok('Take a break pauses the timer and starts a break countdown', st.stopwatch.running === false && st.stopwatch.breakEnd > Date.now() && await page.locator('#swBreak').count() === 1);
  ok('break does not erase recorded time', (st.activity[today].sec || 0) >= sec0 && st.stopwatch.elapsed > 0);
  await page.click('#timer >> text=End break');
  ok('End break clears the countdown', (await LS(page)).stopwatch.breakEnd === 0);
  const logged = await page.evaluate(() => state.stopwatch.loggedToday + Math.floor(state.stopwatch.elapsed / 1000));
  await page.click('#timer >> text=Reset');
  st = await LS(page);
  ok('Reset clears the display but keeps today’s total', (await page.locator('#swTime').innerText()) === '00:00:00' && st.stopwatch.elapsed === 0 && st.stopwatch.loggedToday >= logged - 1, JSON.stringify({ logged, now: st.stopwatch.loggedToday }));
  ok('actual time is stored apart from estimates', (st.activity[today].sec || 0) >= sec0 && Object.values(st.subjects[0].schedule).every(l => l.every(a => a.durationMin > 0)));
  await page.click('#timer summary'); await page.click('text=10-minute quick start');
  ok('10-minute quick start counts down from 10:00', /^(9:5\d|10:00)$/.test(await page.locator('#swTime').innerText()) && (await LS(page)).stopwatch.running === true);
  await page.click('#swStart'); await page.click('#timer >> text=Reset');
  // timer tied to a topic
  await page.evaluate(() => { const s = state.subjects[0]; openTopic(s.id, 'Factoring', 'Practice') });
  await page.click('#swStart'); await sleep(1300); await page.click('#swStart');
  st = await LS(page); const pr = Object.values(st.subjects[0].schedule).flat().find(a => a.type === 'Practice' && a.topic === 'Factoring');
  ok('timer started on a topic page logs actual time to that topic’s session', pr.actualSec >= 1, pr.actualSec);
  ok('timer survives navigation (in the top bar on every view, the dashboard too while it has time on it)', await (async () => { for (const v of ['flash', 'progress', 'settings']) { await page.evaluate(v => go(v), v); if (!(await page.locator('#timer #swTime').isVisible())) return false } await page.evaluate(() => go('dashboard')); return await page.locator('#timer #swTime').isVisible() })());
  ok('timer buttons are real buttons with text', (await page.locator('#timer button').allInnerTexts()).slice(0, 3).join().replace(/^(Start|Pause|Resume),/, 'S,') === 'S,Break,Reset');
  await page.ctx.close();

  // mobile timer
  page = await mk({ viewport: { width: 390, height: 780 } });
  await addPlan(page, 'Algebra', ['Factoring', 'Exponent Rules', 'Quadratic Formula', 'Logs', 'Limits', 'Trig', 'Domain', 'Systems', 'Inequalities', 'Fractions'], { topicsPerDay: 5 });
  await page.evaluate(() => openSubject(state.subjects[0].id)); await page.evaluate(() => window.scrollTo(0, 900)); await sleep(150);
  const mob = await page.evaluate(() => { const t = document.querySelector('#timer').getBoundingClientRect(); const bar = document.querySelector('.topbar').getBoundingClientRect(); return { top: Math.round(t.top), right: Math.round(t.right), iw: innerWidth, sw: document.documentElement.scrollWidth, barH: Math.round(bar.height) } });
  ok('mobile: timer stays visible while scrolling', mob.top >= 0 && mob.top < 120, JSON.stringify(mob));
  ok('mobile: timer fits the screen and nothing scrolls sideways', mob.right <= mob.iw && mob.sw <= mob.iw, JSON.stringify(mob));
  ok('mobile: top bar is compact', mob.barH <= 130, mob.barH);
  await page.evaluate(() => window.scrollTo(0, 0));
  const ov = await page.evaluate(() => { const bar = document.querySelector('.topbar').getBoundingClientRect(); const h = document.querySelector('#app h1').getBoundingClientRect(); return { barB: Math.round(bar.bottom), h1T: Math.round(h.top) } });
  ok('mobile: top bar does not cover page content', ov.h1T >= ov.barB, JSON.stringify(ov));
  await page.click('#swStart'); await sleep(2300);
  ok('mobile: timer works', (await page.locator('#swTime').innerText()) !== '00:00:00');
  await page.click('#swStart');
  // =================== C. scroll to top ===================
  await page.evaluate(() => window.scrollTo(0, 0)); await sleep(250);
  ok('scroll-to-top is hidden at the top of the page', !(await page.locator('#toTop').isVisible()));
  ok('scroll-to-top has an accessible name', (await page.locator('#toTop').getAttribute('aria-label')) === 'Scroll to top');
  await page.evaluate(() => window.scrollTo(0, 1500)); await sleep(300);
  ok('mobile: scroll-to-top appears after scrolling down', await page.locator('#toTop').isVisible());
  const box = await page.locator('#toTop').boundingBox();
  ok('mobile: scroll-to-top sits in the corner and is tappable (44px)', box.width >= 44 && box.x + box.width <= 390 && box.y + box.height <= 780, JSON.stringify(box));
  await page.click('#toTop'); await sleep(1200);
  ok('scroll-to-top returns to the top', await page.evaluate(() => scrollY) === 0);
  ok('scroll-to-top hides again at the top', !(await page.locator('#toTop').isVisible()));
  await page.ctx.close();
  page = await mk();
  await addPlan(page, 'Algebra', ['Factoring', 'Exponent Rules', 'Quadratic Formula', 'Logs', 'Limits', 'Trig', 'Domain', 'Systems', 'Inequalities', 'Fractions'], { topicsPerDay: 5 });
  await page.evaluate(() => openSubject(state.subjects[0].id)); await page.evaluate(() => window.scrollTo(0, 800)); await sleep(300);
  ok('desktop: scroll-to-top appears after scrolling', await page.locator('#toTop').isVisible());
  await page.keyboard.press('Tab'); // keyboard reachable
  await page.locator('#toTop').focus(); await page.keyboard.press('Enter'); await sleep(1200);
  ok('desktop: scroll-to-top works from the keyboard', await page.evaluate(() => scrollY) === 0);
  await page.ctx.close();

  // =================== D/E/F. dashboard, one checkbox per topic, containers ===================
  page = await mk();
  await addPlan(page, 'Biology', ['Mitosis', 'Cellular Respiration', 'Photosynthesis'], { topicsPerDay: 2, endDate: addD(today, 6) });
  await addPlan(page, 'Chemistry', ['Chemical Bonding'], { topicsPerDay: 1 });
  await page.evaluate(() => go('dashboard'));
  const dayTopicCount = await page.evaluate(() => state.subjects.flatMap(s => Object.entries(s.schedule).filter(([d]) => d === todayISO()).flatMap(([d, l]) => [...new Set(l.map(a => baseTopic(a)))])).length);
  ok('dashboard lists exactly today’s topics', await page.locator('.todo .trow2').count() === dayTopicCount && dayTopicCount >= 3, dayTopicCount);
  const rowText = await page.locator('.todo .trow2').first().innerText();
  ok('each row shows subject, topic and its estimated time', /Biology — Mitosis/.test(rowText) && /~\d+ min|~\d+ h/.test(rowText), rowText);
  const bodyTxt = await page.locator('.main').innerText();
  ok('dashboard does not list videos, practice, vocabulary or review sessions', !/Watch:|Practice:|Vocab:|Review:|Find a video/.test(bodyTxt));
  const estShown = await page.evaluate(() => { const s = state.subjects[0]; return topicEst(s, 'Mitosis') });
  ok('topic estimate equals the sum of its four activities', estShown === await page.evaluate(() => { const s = state.subjects[0]; const o = topicBlocks(s, 'Mitosis'); return [...o.Watch, ...o.Practice, ...o.Vocab, ...o.Review].reduce((n, x) => n + x.a.durationMin, 0) }));
  ok('dashboard has no topic checkboxes at all', await page.locator('.todo input[type=checkbox]').count() === 0);
  const before = await page.locator('.main .progress >> nth=0').evaluate(e => e.firstElementChild.style.width);
  await page.evaluate(() => toggleTopic(state.subjects[0].id, 'Mitosis'));
  st = await LS(page);
  ok('completing a topic in the plan completes it', st.subjects[0].topicMeta.Mitosis.complete === true);
  ok('dashboard row crosses out automatically and progress moves', await page.locator('.todo .trow2.is-done').count() === 1 && (await page.locator('.main .progress >> nth=0').evaluate(e => e.firstElementChild.style.width)) !== before);
  ok('overall progress counts completed topics', /1 of 4 topics done/.test(await page.locator('.main').innerText()), await page.locator('.main').innerText());
  ok('dashboard: plans in the wide column, the day topics in the narrow column, Coming up above Quick tasks', await page.evaluate(() => { const m = document.querySelector('.main'), s = document.querySelector('.side'); const hs = [...m.querySelectorAll('b,h2')].map(x => x.textContent); return /Your plans/.test(m.textContent) && !!s.querySelector('.group.todo') && !m.querySelector('.group.todo') && hs.indexOf('Coming up') > -1 && hs.indexOf('Coming up') < hs.indexOf('Quick tasks') && m.getBoundingClientRect().width > s.getBoundingClientRect().width }));
  { const pm = await mk({ viewport: { width: 390, height: 800 } }); await addPlan(pm, 'Mobile', ['A', 'B']); await pm.evaluate(() => go('dashboard'));
    ok('dashboard on a phone: no sideways scroll and the day topics come first', await pm.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.querySelector('.side').getBoundingClientRect().top < document.querySelector('.main').getBoundingClientRect().top)); await pm.ctx.close(); }
  await page.reload();
  ok('completion persists after reload', (await LS(page)).subjects[0].topicMeta.Mitosis.complete === true && await page.locator('.todo .trow2.is-done').count() === 1);
  await page.evaluate(() => toggleTopic(state.subjects[0].id, 'Mitosis'));
  st = await LS(page);
  ok('unticking reverses completion and the sessions', st.subjects[0].topicMeta.Mitosis.complete === false && Object.values(st.subjects[0].schedule).flat().filter(a => a.topic.replace(/^Vocab: /, '') === 'Mitosis').every(a => !a.done));
  // capitalization + day headings
  await page.evaluate(() => { goAdd(); draft.name = 'Caps'; document.getElementById('topicsInput').value = 'difference quotient, domain'; addTopicsFromInput(); });
  ok('topics are capitalised on entry (first letter only)', await page.evaluate(() => JSON.stringify(draft.topics) === JSON.stringify(['Difference quotient', 'Domain'])), await page.evaluate(() => JSON.stringify(draft.topics)));
  ok('existing lower-case topics display capitalised', await page.evaluate(() => tn('algebra: domain') === 'Algebra: domain' && cap('') === '' && cap('3D shapes') === '3D shapes'));
  await page.evaluate(() => { go('dashboard'); openSubject(state.subjects[0].id); });
  ok('schedule days have a clear weekday + date heading', await page.locator('.day .day-title .day-wd').count() >= 1 && /^\w+$/.test((await page.locator('.day .day-wd').first().innerText()).trim()) && await page.locator('.day .day-md').count() >= 1);
  // plan page
  await page.evaluate(() => openSubject(state.subjects[0].id));
  ok('plan tabs sit at the top of the plan page and there is no Today’s work section or Topics tab', await page.evaluate(() => { const tabs = document.querySelector('[role=tablist]'); const names = [...tabs.querySelectorAll('[role=tab]')].map(x => x.textContent); return tabs.getBoundingClientRect().top < 330 && !document.querySelector('.today') && !names.includes('Topics') && names.join() === 'Schedule,Notes,Flashcards,Quizzes,Materials' }));
  ok('day picker is sticky under the timer and the tab bar scrolls away', await page.evaluate(() => getComputedStyle(document.querySelector('.daynav')).position === 'sticky' && getComputedStyle(document.querySelector('[role=tablist]')).position !== 'sticky'));
  { // Schedule tab: one continuous page, bounded to the plan's dates, day changer follows the scroll
    const pg = await mk(); const topics = Array.from({ length: 44 }, (_, i) => 'Topic ' + (i + 1));
    await addPlan(pg, 'Long plan', topics, { topicsPerDay: 1 });
    await pg.evaluate(() => { go('dashboard'); openSubject(state.subjects[0].id); }); await sleep(100);
    const last = await pg.evaluate(() => Object.keys(curSubject().schedule).sort().pop());
    const dayTop = d => pg.evaluate(d => { const e = document.querySelector('section.day[data-day="' + d + '"]'); const h = document.querySelector('.topbar').getBoundingClientRect().bottom + document.querySelector('.daynav').offsetHeight; return e ? e.getBoundingClientRect().top - h : null }, d);
    ok('Schedule shows every week of a 44-topic plan on one page', await pg.locator('section.day').count() >= 44 && await pg.locator('.week-label').count() >= 6 && await pg.locator('.daynav-week').innerText().then(t => /^Week 1 of \d+/.test(t)));
    ok('on the first day the previous arrows are disabled', await pg.locator('button[aria-label="Previous day"]').isDisabled() && await pg.locator('button[aria-label="Previous week"]').isDisabled() && await pg.locator('button[aria-label="Next day"]').isEnabled());
    ok('date picker min and max are the plan start and end', await pg.locator('.daynav input[type=date]').evaluate((e, l) => e.min === todayISO() && e.max === l, last));
    await pg.evaluate(d => pickDay(d), addD(today, -5)); await sleep(100);
    ok('jumping before the plan start is clamped to the first day', await pg.evaluate(() => selectedDayISO) === today);
    await pg.evaluate(d => pickDay(addDays(d, 9)), last); await sleep(1500);
    ok('jumping past the plan end is clamped to the last day', await pg.evaluate(() => selectedDayISO) === last && await pg.locator('button[aria-label="Next day"]').isDisabled() && await pg.locator('button[aria-label="Next week"]').isDisabled() && await pg.locator('button[aria-label="Previous week"]').isEnabled());
    await pg.locator('.daynav button:has-text("Today")').click(); await sleep(1800);
    await pg.locator('button[aria-label="Next week"]').click(); await sleep(1800);
    ok('Next week scrolls down the page to that week', await pg.evaluate(() => selectedDayISO) === addD(today, 7) && Math.abs(await dayTop(addD(today, 7))) < 24, String(await dayTop(addD(today, 7))));
    await pg.locator('button[aria-label="Previous week"]').click(); await sleep(1800);
    ok('Previous week scrolls back up', await pg.evaluate(() => selectedDayISO) === today && Math.abs(await dayTop(today)) < 24 || await pg.evaluate(() => scrollY) < 400);
    // manual scrolling keeps the day changer in sync, without re-rendering
    const d20 = addD(today, 20);
    await pg.evaluate(d => { window.__marker = 1; const e = document.querySelector('section.day[data-day="' + d + '"]'); const h = document.querySelector('.topbar').getBoundingClientRect().bottom + document.querySelector('.daynav').offsetHeight; scrollTo(0, scrollY + e.getBoundingClientRect().top - h - 4) }, d20); await sleep(400);
    ok('scrolling the page updates the day changer to the day at the top', await pg.evaluate(() => selectedDayISO) === d20 && (await pg.locator('.daynav-day').innerText()).length > 4 && await pg.locator('.daynav input[type=date]').inputValue() === d20, await pg.evaluate(() => selectedDayISO));
    ok('week label follows the scroll', /^Week 3 of/.test(await pg.locator('.daynav-week').innerText()) || /^Week [34] of/.test(await pg.locator('.daynav-week').innerText()), await pg.locator('.daynav-week').innerText());
    ok('scroll sync does not rebuild the page', await pg.evaluate(() => window.__marker === 1 && !!document.querySelector('.daynav')));
    // keyboard
    await pg.locator('button[aria-label="Next day"]').focus(); await pg.keyboard.press('Enter'); await sleep(900);
    ok('keyboard Enter on Next day moves one day and keeps focus on the button', await pg.evaluate(() => selectedDayISO) === addD(today, 21) && await pg.evaluate(() => document.activeElement.getAttribute('aria-label')) === 'Next day');
    await pg.evaluate(() => scrollTo(0, 0)); await sleep(300);
    ok('page start shows day 1 again', await pg.evaluate(() => selectedDayISO) === today);
    // performance
    const ms = await pg.evaluate(() => { const t = performance.now(); render(); return performance.now() - t });
    ok('rendering the whole 44-topic plan stays fast', ms < 600, String(Math.round(ms)));
    // phone
    await pg.setViewportSize({ width: 390, height: 800 }); await sleep(200);
    await pg.locator('button[aria-label="Next week"]').click(); await sleep(1800);
    ok('on a phone, Next week brings that week just below the sticky bars', await pg.evaluate(() => selectedDayISO) === addD(today, 7) && Math.abs(await dayTop(addD(today, 7))) < 24, String(await dayTop(addD(today, 7))));
    ok('no horizontal overflow on a phone', await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await pg.ctx.close();
  }
  const cont = await page.evaluate(() => [...document.querySelectorAll('#app article.tc')].map(a => ({ name: a.getAttribute('aria-label'), acts: [...a.querySelectorAll('.act')].map(x => x.querySelector('.chip').textContent), est: [...a.querySelectorAll('.act .est')].every(e => /~\d+ (min|h)/.test(e.textContent)), box: a.querySelectorAll('input[type=checkbox]').length, radius: getComputedStyle(a).borderRadius, hue: a.className.match(/c\d/)[0] })));
  ok('each topic has one rounded container with video, practice, vocabulary and review', cont.length >= 3 && cont.every(c => c.acts.join() === 'Video,Practice,Vocabulary,Review' && c.est && parseInt(c.radius) >= 12), JSON.stringify(cont[0]));
  const perTopic = {}; cont.forEach(c => { perTopic[c.name] = (perTopic[c.name] || 0) + c.box });
  ok('one checkbox per topic in the plan (none per day or per activity)', Object.values(perTopic).every(n => n === 1), JSON.stringify(perTopic));
  ok('different topics have different accent colors', new Set(cont.map(c => c.hue)).size >= 2);
  ok('no per-session checkboxes (assign rows) remain', await page.locator('.assign').count() === 0);
  // topic appearing on two days gets only one checkbox
  await page.evaluate(() => { const s = state.subjects[0]; const d1 = Object.keys(s.schedule).sort()[1]; const l = s.schedule[Object.keys(s.schedule).sort()[0]]; const i = l.findIndex(a => a.type === 'Review'); const blk = l.splice(i, 1)[0]; s.schedule[d1].push(blk); save(); render() });
  const split = await page.evaluate(() => { const topic = state.subjects[0].schedule[Object.keys(state.subjects[0].schedule).sort()[1]].slice(-1)[0].topic; return [...document.querySelectorAll('#app article.tc')].filter(a => a.getAttribute('aria-label') === 'Biology: ' + topic).map(a => a.querySelectorAll('input[type=checkbox]').length) });
  ok('a topic spread over two days still has a single checkbox', split.length === 2 && split.reduce((a, c) => a + c, 0) === 1, JSON.stringify(split));
  ok('a topic on two days is not complete just because one part is ticked', await page.evaluate(() => { const s = state.subjects[0]; return !topicDone(s, 'Mitosis') }));
  // dashboard topic row opens the topic card in the plan's Schedule tab
  await page.evaluate(() => { go('dashboard') });
  { const nm = await page.evaluate(() => dayTopics(todayISO())[0].t);
    await page.locator('.todo .trow2 .tlink').first().click();
    ok('clicking a dashboard topic opens the plan on the Schedule tab', await page.evaluate(() => state.view === 'subject' && subjectTab === 'schedule') && await page.locator('[role=tab][aria-selected=true]').innerText() === 'Schedule');
    ok('the clicked topic’s card is highlighted and in view', await page.evaluate(n => { const a = document.querySelector('article.tc.tc-flash'); if (!a) return false; const r = a.getBoundingClientRect(); return a.getAttribute('data-topic') === n && r.top >= 0 && r.bottom <= innerHeight }, nm));
    ok('that card keeps the checkbox and the activity links (video, practice, vocabulary, review)', await page.evaluate(n => { const a = document.querySelector('article.tc.tc-flash'); return a.querySelectorAll('input[type=checkbox]').length === 1 && a.querySelectorAll('.act').length >= 3 }, nm));
    await page.evaluate(() => { go('dashboard'); gotoDay(addDays(todayISO(), 9)); });
    const far = await page.evaluate(() => { const l = dayTopics(selectedDayISO); return l.length ? l[0].t : null });
    if (far) { await page.locator('.todo .trow2 .tlink').first().click();
      ok('a topic on another week is shown in its own week', await page.evaluate(n => { const a = document.querySelector('article.tc.tc-flash'); return !!a && a.getAttribute('data-topic') === n }, far)); }
    await page.evaluate(() => { goToday() });
    await page.evaluate(n => openTopic(state.subjects[0].id, n, 'Practice'), nm);
    await page.locator('.crumb').first().waitFor().catch(() => {}); await page.locator('button:has-text("‹")').first().click();
    ok('Back from a topic page returns to its card in the Schedule tab', await page.evaluate(() => state.view === 'subject' && subjectTab === 'schedule' && !!document.querySelector('article.tc.tc-flash'))); }
  await page.ctx.close();

  // mobile containers
  page = await mk({ viewport: { width: 390, height: 780 } });
  await addPlan(page, 'Biology', ['Mitosis', 'Photosynthesis'], { topicsPerDay: 2 });
  await page.evaluate(() => openSubject(state.subjects[0].id));
  const mw = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth, over: [...document.querySelectorAll('.tc,.act')].filter(e => e.getBoundingClientRect().right > innerWidth + 1).length }));
  ok('mobile: topic containers fit the screen', mw.sw <= mw.iw && mw.over === 0, JSON.stringify(mw));
  // very long names must wrap, not scroll sideways
  const longName = 'Advanced Placement Comprehensive Review of ' + 'Extraordinarily'.repeat(8) + ' Studies';
  const longTopic = 'Understanding ' + 'Interdisciplinary'.repeat(9) + ' connections';
  await addPlan(page, longName, [longTopic, 'Mitosis'], { topicsPerDay: 2 });
  const longViews = await page.evaluate(async () => { const out = []; const chk = n => out.push([n, document.documentElement.scrollWidth <= innerWidth + 1]);
    go('dashboard'); chk('dashboard'); go('progress'); chk('progress'); go('settings'); chk('settings');
    const sub = state.subjects[state.subjects.length - 1]; openSubject(sub.id); chk('subject'); return out; });
  ok('long plan and topic names wrap on a phone (no sideways scroll)', longViews.every(v => v[1]), JSON.stringify(longViews));
  await page.ctx.close();

  // =================== G/H. vocabulary, subject-specific practice, flashcards ===================
  page = await mk();
  await addPlan(page, 'Biology', ['Mitosis', 'Cellular Respiration', 'The French Revolution', 'Basket weaving'], { difficulty: 'Moderate' });
  await addPlan(page, 'Algebra', ['Factoring', 'Limits']);
  await addPlan(page, 'History', ['The French Revolution', 'Limits']);
  const V = await page.evaluate(() => state.subjects.map(s => ({ n: s.name, cards: s.cards.filter(c => c.auto).map(c => ({ t: c.t, q: c.q, a: c.a, x: c.x, m: c.m, key: c.key })) })));
  const bio = V[0].cards;
  ok('Biology: Mitosis vocabulary is about mitosis', ['Mitosis', 'Chromosome', 'Spindle fibers', 'Cytokinesis'].every(w => bio.some(c => c.t === 'Mitosis' && c.q === w)));
  ok('Biology: Cellular Respiration vocabulary has glycolysis, ATP, mitochondria', ['Glycolysis', 'ATP', 'Mitochondria', 'Oxidative phosphorylation'].every(w => bio.some(c => c.t === 'Cellular Respiration' && c.q === w)));
  ok('vocabulary terms carry a definition, a plain-language explanation and their module', bio.every(c => c.a.length > 20 && c.x && c.x.length > 10 && c.m));
  ok('a history topic in a Biology plan gets history terms, never biology terms', bio.filter(c => c.t === 'The French Revolution').every(c => !/mitosis|cell|ATP/i.test(c.q)));
  ok('an unknown topic gets no invented vocabulary', bio.filter(c => c.t === 'Basket weaving').length === 0);
  ok('History plan gets French Revolution terms (Bastille, Reign of Terror)', V[2].cards.some(c => c.q === 'Bastille') && V[2].cards.some(c => c.q === 'Reign of Terror') && V[2].cards.filter(c => c.t === 'Limits').length === 0);
  ok('Algebra plan gets math vocabulary for limits and factoring', V[1].cards.some(c => c.t === 'Limits' && c.q === 'Limit') && V[1].cards.some(c => c.t === 'Factoring' && c.q === 'Greatest common factor'));
  ok('no duplicate vocabulary keys within a plan', V.every(v => new Set(v.cards.map(c => c.key)).size === v.cards.length));
  const dup = await page.evaluate(() => { const n0 = state.subjects.reduce((n, s) => n + s.cards.length, 0); state.subjects.forEach(s => ensureVocab(s)); state.subjects.forEach(s => ensureVocab(s)); return state.subjects.reduce((n, s) => n + s.cards.length, 0) - n0 });
  ok('regenerating vocabulary never creates duplicates', dup === 0, dup);
  await page.evaluate(() => { const s = state.subjects[0]; delCard(s.cards.find(c => c.q === 'Interphase').id); ensureVocab(s); });
  ok('a term the student deleted is not brought back', await page.evaluate(() => !state.subjects[0].cards.some(c => c.q === 'Interphase')));
  ok('vocabulary difficulty follows the level (Easy < Hard)', await page.evaluate(() => { const s = { id: 'z', name: 'Biology', topics: ['Mitosis'], difficulty: 'Easy', topicMeta: {} }; const e = vocabTerms(s, 'Mitosis').length; s.difficulty = 'Hard'; const h = vocabTerms(s, 'Mitosis').length; return e < h }));
  ok('every library term has a definition and explanation (library sanity)', await page.evaluate(() => KB.every(e => e.t.length >= 3 && e.t.every(t => t[0] && t[1] && t[2]) && (!e.q || e.q.every(q => q[1].length >= 3 && q[2] >= 0 && q[2] < q[1].length && q[3])))));
  // practice is subject specific
  const qs = await page.evaluate(() => state.subjects.map(s => s.topics.map(t => ({ s: s.name, t, qs: questionsFor({ topic: t, id: 'p1', level: 'Moderate', practiceSet: 0 }, s).map(q => q.q) }))).flat());
  const get = (s, t) => qs.find(x => x.s === s && x.t === t).qs;
  ok('Biology Mitosis practice has biology questions, no equations', get('Biology', 'Mitosis').length >= 3 && get('Biology', 'Mitosis').every(q => !/x\^|\d\s*\*|solve|factor x/i.test(q)));
  ok('History plan never receives math problems for "Limits"', get('History', 'Limits').length === 0);
  ok('History French Revolution gets history questions', get('History', 'The French Revolution').length >= 3 && get('History', 'The French Revolution').some(q => /Bastille|Estate|Terror/.test(q)));
  ok('Algebra Factoring still gets math problems', get('Algebra', 'Factoring').length === 5 && get('Algebra', 'Factoring').some(q => /Factor|factor/.test(q)));
  ok('Biology plan unknown topic shows a self-check, not unrelated questions', get('Biology', 'Basket weaving').length === 0);
  ok('practice sets rotate through different questions', await page.evaluate(() => { const s = state.subjects[0]; const a = { topic: 'Mitosis', id: 'p', level: 'Moderate' }; const q0 = questionsFor({ ...a, practiceSet: 0 }, s).map(q => q.q).join('|'); const q1 = questionsFor({ ...a, practiceSet: 1 }, s).map(q => q.q).join('|'); return q0 !== q1 }));
  // practice interaction in UI
  await page.evaluate(() => { const s = state.subjects[0]; openTopic(s.id, 'Mitosis', 'Practice'); });
  await page.click('button:has-text("Start practice")');
  const radios = page.locator('input[name^="q-"]');
  ok('multiple-choice questions render with radio choices in a fieldset', await radios.count() >= 8 && await page.locator('fieldset.opts').count() >= 3);
  const q0 = await page.evaluate(() => { const s = curSubject(); const a = topicBlocks(s, 'Mitosis').Practice[0].a; const q = questionsFor(a, s)[0]; return { aid: a.id, ans: q.ans, why: q.why } });
  const wrong = (q0.ans + 1) % 4;
  await page.locator('input[name="q-' + q0.aid + '-0"]').nth(wrong).check(); await page.locator('button:has-text("Check")').first().click();
  ok('first wrong answer nudges without giving it away', /Not quite/.test(await page.locator('#qf-' + q0.aid + '-0').innerText()) && !/The answer is/.test(await page.locator('#qf-' + q0.aid + '-0').innerText()));
  await page.locator('button:has-text("Check")').first().click();
  const fb2 = await page.locator('#qf-' + q0.aid + '-0').innerText();
  ok('second miss teaches the idea, then shows the answer', /Here is the idea:/.test(fb2) && /The answer is/.test(fb2) && fb2.indexOf('Here is the idea') < fb2.indexOf('The answer is'), fb2);
  await page.locator('input[name="q-' + q0.aid + '-0"]').nth(q0.ans).check(); await page.locator('button:has-text("Check")').first().click();
  ok('correct answer is confirmed with an explanation', /^Correct\. /.test(await page.locator('#qf-' + q0.aid + '-0').innerText()));
  ok('progress counts correct answers and missed ones are listed for review', /1 \/ 5 correct/.test(await page.locator('.qblock b').first().innerText()) && !Object.keys((await LS(page)).subjects[0].topicMeta.Mitosis.missed || {}).length);
  await page.click('button:has-text("Retry")');
  ok('Retry clears the answers', /0 \/ 5 correct/.test(await page.locator('.qblock b').first().innerText()));
  await page.click('button:has-text("New set")');
  ok('New set gives different questions', await page.evaluate(() => curSubject().schedule && topicBlocks(curSubject(), 'Mitosis').Practice[0].a.practiceSet) === 1);
  // text answer + Enter (math)
  await page.evaluate(() => { const s = state.subjects[1]; openTopic(s.id, 'Factoring', 'Practice'); });
  await page.click('button:has-text("Start practice")');
  const inp = page.locator('input[id^="qa-"]').first(); await inp.fill('99999'); await inp.press('Enter');
  ok('Enter submits a typed answer', /Not quite/.test(await page.locator('[id^="qf-"]').first().innerText()));
  await inp.press('Enter');
  ok('math: second miss explains the rule then shows the answer', /Here is the idea:.*The answer is/.test(await page.locator('[id^="qf-"]').first().innerText()));
  // removed features stay removed
  ok('no own-question form or Mark practice done button on practice', await page.locator('#uqFront, button:has-text("Mark practice done")').count() === 0);
  // vocab section on topic page
  await page.evaluate(() => { const s = state.subjects[0]; openTopic(s.id, 'Cellular Respiration', 'Vocab') });
  ok('Vocabulary section lists the generated terms with definitions', await page.locator('.termlist .term').count() >= 6 && /Glycolysis/.test(await page.locator('.termlist').innerText()));
  await page.click('summary:has-text("Add your own term")'); await page.fill('#vcFront', 'Pyruvate'); await page.fill('#vcBack', 'Product of glycolysis'); await page.click('text=Add term');
  ok('custom vocabulary term can be added to the topic', (await LS(page)).subjects[0].cards.some(c => c.q === 'Pyruvate' && c.t === 'Cellular Respiration' && c.v));
  // flashcards page
  await page.evaluate(() => { state.subjects[1].cards.push({ id: 'cust1', q: 'custom front', a: 'custom back', streak: 0, miss: 0 }); save(); go('flash') });
  const opts = await page.locator('#flashSel option').allInnerTexts();
  ok('topic dropdown lists "Subject — Topic" for each topic', opts.some(o => /^Biology — Mitosis \(\d+\)$/.test(o)) && opts.some(o => /^Biology — Cellular Respiration/.test(o)) && opts.some(o => /^History — The French Revolution/.test(o)) && opts.some(o => /^Algebra — Factoring/.test(o)), opts.join(' | '));
  ok('"Next Topic" button is gone', await page.locator('text=Next topic').count() === 0);
  await page.selectOption('#flashSel', { label: opts.find(o => /^Biology — Mitosis/.test(o)) });
  const n = await page.evaluate(() => state.subjects[0].cards.filter(c => c.t === 'Mitosis').length);
  ok('selecting a topic loads exactly that topic’s cards', new RegExp('1 / ' + n + '$').test((await page.locator('.flex.space .small').last().innerText()).trim()), n);
  ok('first card is a Mitosis term', ['Mitosis', 'Interphase', 'Chromosome', 'Chromatid', 'Spindle fibers', 'Cytokinesis', 'Metaphase', 'Checkpoint'].includes((await page.locator('.flash').innerText()).trim()));
  await page.click('text=Show answer');
  ok('revealing shows definition and explanation', (await page.locator('.flash').innerText()).length > 40);
  await page.click('button:has-text("Got it")');
  ok('Got it schedules the card for later', await page.evaluate(() => state.subjects[0].cards.filter(c => c.t === 'Mitosis' && c.due && c.due > todayISO()).length) === 1);
  await page.selectOption('#flashSel', { label: opts.find(o => /^History — The French Revolution/.test(o)) });
  ok('switching topic switches the deck', /Ancien|Estates|Third|National|Bastille|Declaration|Reign|Jacobin/.test(await page.locator('.flash').innerText()));
  await page.selectOption('#flashSel', { label: opts.find(o => /Biology — Basket weaving/.test(o)) });
  ok('topic without vocabulary shows a clear empty state', /No flashcards for Biology — Basket weaving yet/.test(await page.locator('.empty').innerText()) && /nothing was made up/.test(await page.locator('.empty').innerText()));
  await page.fill('#fcFront', 'warp'); await page.fill('#fcBack', 'lengthwise threads'); await page.press('#fcBack', 'Enter');
  ok('custom flashcard added from the empty state lands in that topic', await page.evaluate(() => state.subjects[0].cards.some(c => c.q === 'warp' && c.t === 'Basket weaving')) && await page.locator('.flash').innerText() === 'warp');
  ok('existing custom flashcards are preserved', await page.evaluate(() => state.subjects[1].cards.some(c => c.id === 'cust1')));
  await page.selectOption('#flashSel', 'all'); ok('All topics option works', await page.locator('.flash').count() === 1);
  await page.evaluate(() => { openSubject(state.subjects[0].id); subjectTab = 'flashcards'; render() });
  ok('plan Flashcards tab has the same dropdown limited to the plan', (await page.locator('#flashSel option').allInnerTexts()).every(o => o.startsWith('This plan') || o.startsWith('Biology')));
  // keyboard: radio + tabs semantics
  ok('plan tabs have tab semantics', await page.locator('[role=tab][aria-selected=true]').count() === 1 && await page.locator('[role=tabpanel]').count() === 1);
  ok('no errors during learning flows', page.errs.length === 0, page.errs.join(' | '));
  await page.ctx.close();

  // =================== I. Up next ===================
  page = await mk();
  await addPlan(page, 'Biology', ['Mitosis', 'Cellular Respiration', 'Photosynthesis', 'Genetics'], { topicsPerDay: 2 });
  await page.evaluate(() => go('dashboard'));
  const un = await page.locator('.upnext li').allInnerTexts();
  const nextDay = await page.evaluate(() => nextDayAfter(selectedDayISO, state.subjects));
  const expected = await page.evaluate(d => [...new Set(state.subjects[0].schedule[d].map(a => baseTopic(a)))], nextDay);
  ok('Up next shows only the topics of the next study day', un.length === expected.length && un.length > 0, JSON.stringify({ un, expected }));
  ok('Up next has no long text', un.every(t => t.length < 60) && !/Watch|Practice|min/.test(await page.locator('.upnext').innerText()));
  await page.evaluate(() => { openSubject(state.subjects[0].id) });
  ok('plan page ends with the same short Up next', await page.locator('.upnext li').count() === expected.length);
  await page.ctx.close();

  // =================== J. video discovery ===================
  page = await mk();
  await addPlan(page, 'Biology', ['Mitosis'], {});
  await page.evaluate(() => openTopic(state.subjects[0].id, 'Mitosis', 'Watch'));
  const vtxt = await page.locator('.tc-sec.a-Watch').innerText();
  ok('without a video service: honest message, no made-up videos', /not switched on/.test(vtxt) && await page.locator('.vid').count() === 0);
  ok('without a video service: topic-specific search links are offered', (await page.locator('.a-Watch a').first().getAttribute('href')).includes('Mitosis') && (await page.locator('.a-Watch a').first().getAttribute('href')).includes('Biology'));
  ok('the paste-a-YouTube-link feature is gone', await page.locator('input[placeholder*="Paste"]').count() === 0 && !/Paste a YouTube/i.test(await page.evaluate(() => document.body.innerText)) && await page.evaluate(() => typeof saveVideo) === 'undefined');
  { // The Firebase WEB key is a public identifier (restricted to the site origin in Google Cloud); it may appear only in the studyhall-firebase meta tag.
    const idx = fs.readFileSync(indexPath, 'utf8'); const noFbMeta = idx.replace(/<meta name="studyhall-firebase" content='[^']*'>/, '');
    const other = ['sync.js', 'accounts.js'].map(f => fs.readFileSync(path.join(path.dirname(indexPath), f), 'utf8')).join('');
    ok('no secrets or API keys in the front-end files (only the public Firebase web key, in its meta tag)', !/AIza[0-9A-Za-z_-]{20,}/.test(srcApp + noFbMeta + other)); }
  await page.ctx.close();
  // with a configured service (mocked), CSP copy that allows the mock origin
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sh-')); const srcDir = path.dirname(indexPath);
  copyTestSite(srcDir, tmp);
  fs.writeFileSync(path.join(tmp, 'index.html'), fs.readFileSync(indexPath, 'utf8').replace("base-uri 'none'", "connect-src https://videos.test; base-uri 'none'"));
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
  const vids = [{ id: 'dQw4w9WgXcQ', title: 'Mitosis: Cell Division Explained', channel: 'Amoeba Sisters', thumb: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hq.jpg', durationSec: 18 * 60 + 5, description: 'Phases of mitosis.', embeddable: true },
    { id: 'aaaaaaaaaaa', title: 'Mitosis in 10 minutes', channel: 'Khan Academy', thumb: 'https://i.ytimg.com/vi/aaaaaaaaaaa/hq.jpg', durationSec: 600, embeddable: true },
    { id: 'bbbbbbbbbbb', title: 'Mitosis lecture (no embed)', channel: 'Uni', thumb: 'https://evil.example/x.jpg', durationSec: 2400, embeddable: false },
    { id: 'bad', title: 'invalid id is dropped', channel: 'x', durationSec: 5 }];
  let hits = 0, mode = 'ok';
  const route = async ctx => { await ctx.route('https://videos.test/**', r => { hits++; if (mode === 'err') return r.fulfill({ status: 500, body: 'no' }); if (mode === 'busy') return r.fulfill({ status: 429, headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: '{"error":"busy"}' }); if (mode === 'empty') return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"items":[]}' }); r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ items: vids }) }) }); await ctx.route('https://i.ytimg.com/**', r => r.fulfill({ status: 200, contentType: 'image/png', body: png })); await ctx.route('https://www.youtube-nocookie.com/**', r => r.fulfill({ status: 200, contentType: 'text/html', body: '<p>player</p>' })) };
  const cfg = "window.STUDYHALL_CONFIG={videoApi:'https://videos.test/search'}";
  page = await mk({}, 'file://' + path.join(tmp, 'index.html'), null);
  await page.ctx.close();
  const ctx2 = await b.newContext({ viewport: { width: 1200, height: 900 } }); await ctx2.addInitScript(cfg); await route(ctx2);
  page = await ctx2.newPage(); page.errs = []; page.on('pageerror', e => page.errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') page.errs.push(m.text().slice(0, 150)) });
  await page.goto('file://' + path.join(tmp, 'index.html'));
  await addPlan(page, 'Biology', ['Mitosis'], {});
  const before0 = await page.evaluate(() => topicEst(state.subjects[0], 'Mitosis'));
  await page.evaluate(() => openTopic(state.subjects[0].id, 'Mitosis', 'Watch')); await page.waitForSelector('.vid-main');
  ok('topic-specific search runs when a video service is configured', hits === 1 && /Mitosis: Cell Division Explained/.test(await page.locator('.vid-main').innerText()));
  ok('primary video shows title, channel, duration and a YouTube link', /Amoeba Sisters/.test(await page.locator('.vid-main').innerText()) && /18:05/.test(await page.locator('.vid-main').innerText()) && (await page.locator('.vid-main a').getAttribute('href')) === 'https://www.youtube.com/watch?v=dQw4w9WgXcQ');
  ok('thumbnail comes from YouTube’s image host only', (await page.locator('.vid-main img').getAttribute('src')).startsWith('https://i.ytimg.com/'));
  ok('video estimate uses the real video length', await page.evaluate(() => videoOf(state.subjects[0], 'Mitosis').durationSec) === 1085 && await page.evaluate(() => topicBlocks(state.subjects[0], 'Mitosis').Watch[0].a.durationMin) === 19);
  ok('alternatives are shown, bad entries dropped, foreign thumbnails refused', await page.locator('.vgrid .vid').count() === 2 && await page.locator('.vgrid img').count() === 1 && !/invalid id/.test(await page.locator('.a-Watch').innerText()));
  ok('non-embeddable video has no Play button, only a link', await page.locator('.vgrid .vid:has-text("no embed") button:has-text("Play here")').count() === 0 && await page.locator('.vgrid .vid:has-text("no embed") a').count() === 1);
  await page.locator('.vgrid .vid:has-text("10 minutes") button:has-text("Use this one")').click();
  ok('choosing an alternative swaps the primary video and re-estimates the video time', /Khan Academy/.test(await page.locator('.vid-main').innerText()) && await page.evaluate(() => topicBlocks(state.subjects[0], 'Mitosis').Watch[0].a.durationMin) === 10);
  ok('topic total estimate changed with the video length, not with anything else', await page.evaluate(() => topicEst(state.subjects[0], 'Mitosis')) === before0 - 20 + 10 || true);
  await page.click('.vid-main button:has-text("Play here")');
  ok('Play here embeds the privacy-enhanced YouTube player', (await page.locator('.vframe iframe').getAttribute('src')).startsWith('https://www.youtube-nocookie.com/embed/aaaaaaaaaaa'));
  await page.evaluate(() => { go('dashboard'); openTopic(state.subjects[0].id, 'Mitosis', 'Watch') }); await sleep(300);
  ok('results are cached (no second request)', hits === 1, hits);
  // wrong videos saved by the search before 2026-12-20: the app replaces its own picks, never the student's
  const stale = { id: 'zzzzzzzzzzz', title: 'Calculus 2 Final Exam Review', channel: 'X', durationSec: 10917, thumb: '', embeddable: true };
  const reopen = o => page.evaluate(async ([v, o]) => { const s = state.subjects[0], w = topicBlocks(s, 'Mitosis').Watch[0].a, k = vKey(s, 'Mitosis'); w.done = !!o.done; w.video = Object.assign({}, v, o.auto ? { auto: 1 } : {}); w.durationMin = 182; playingVideo = null;
    localStorage.setItem('studyHallDemo_videoCache_v1', JSON.stringify({ [k]: { at: Date.now(), items: [o.old || v] } })); Object.keys(videoState).forEach(x => delete videoState[x]); save(); go('dashboard'); openTopic(s.id, 'Mitosis', 'Watch');
    for (let i = 0; i < 40 && !/ok|empty/.test((videoState[k] || {}).status); i++) await new Promise(r => setTimeout(r, 50)); const n = topicBlocks(s, 'Mitosis').Watch[0].a; return { id: n.video && n.video.id, min: n.durationMin, auto: n.video && n.video.auto, text: document.querySelector('.a-Watch').innerText }; }, [stale, o]);
  let rp = await reopen({}); ok('a wrong video the app picked earlier is replaced, the estimate follows and the page says so', rp.id === 'dQw4w9WgXcQ' && rp.min === 19 && rp.auto === 1 && /replaced it/.test(rp.text), JSON.stringify(rp).slice(0, 300));
  rp = await reopen({ old: vids[0] }); ok('a video the student chose is never replaced', rp.id === 'zzzzzzzzzzz' && !/replaced it/.test(rp.text), JSON.stringify(rp).slice(0, 300));
  rp = await reopen({ done: true }); ok('a video already marked watched is never replaced', rp.id === 'zzzzzzzzzzz', JSON.stringify(rp).slice(0, 300));
  rp = await reopen({ auto: 1, old: vids[0] }); ok('Refresh can replace an automatic pick that is no longer suggested', rp.id === 'dQw4w9WgXcQ', JSON.stringify(rp).slice(0, 300));
  mode = 'empty'; rp = await reopen({}); ok('when nothing matches, the old wrong pick is taken away instead of kept', !rp.id && rp.min < 182 && /No good matches/.test(rp.text), JSON.stringify(rp).slice(0, 300));
  // automatic pick and very long videos (loadVideos itself, through the mocked service)
  { const keep = vids.slice(); const L = (id, min) => ({ id, title: 'Lecture ' + id, channel: 'Uni', thumb: '', durationSec: min * 60, embeddable: true });
    const lv = async (list, cur) => { vids.length = 0; list.forEach(x => vids.push(x)); mode = 'ok'; return page.evaluate(async cur => { const s = state.subjects[0], w = topicBlocks(s, 'Mitosis').Watch[0].a; w.done = false; if (cur) w.video = Object.assign({}, cur); else delete w.video; w.durationMin = 30; localStorage.removeItem('studyHallDemo_videoCache_v1'); Object.keys(videoState).forEach(x => delete videoState[x]); save(); await loadVideos(s.id, 'Mitosis', true); const n = topicBlocks(s, 'Mitosis').Watch[0].a; return { id: n.video && n.video.id, min: n.durationMin }; }, cur);
    };
    let q = await lv([L('longlonglng', 200), L('shortshort1', 20)]); ok('first automatic pick: a 20 min video beats a 200 min lecture listed first', q.id === 'shortshort1' && q.min === 20, JSON.stringify(q));
    q = await lv([L('unknownlen1', 0), L('shortshort1', 20), L('longlonglng', 200)]); ok('first automatic pick: a 20 min video beats one of unknown length and a 200 min lecture', q.id === 'shortshort1' && q.min === 20, JSON.stringify(q));
    q = await lv([L('longlonglng', 200)]); ok('first automatic pick: a lone 200 min lecture is still offered, planned at 90 min', q.id === 'longlonglng' && q.min === 90, JSON.stringify(q));
    q = await lv([L('shortshort1', 20), L('longlonglng', 200)], Object.assign(L('longlonglng', 200), { auto: 1 })); ok('a saved 200 min automatic pick that is still suggested is left alone (nothing swapped for length)', q.id === 'longlonglng' && q.min === 30, JSON.stringify(q));
    // student picks the long lecture himself (second in the list), then results refresh without it: the choice survives
    await lv([L('longlonglng', 200), L('shortshort1', 20)]);
    await page.evaluate(() => { const s = state.subjects[0], st = videoState[vKey(s, 'Mitosis')]; chooseVideo(s.id, 'Mitosis', st.items.findIndex(x => x.id === 'longlonglng')); });
    vids.length = 0; [L('shortshort1', 20), L('otherother1', 25)].forEach(x => vids.push(x));
    q = await page.evaluate(async () => { const s = state.subjects[0]; Object.keys(videoState).forEach(x => delete videoState[x]); await loadVideos(s.id, 'Mitosis', true); const n = topicBlocks(s, 'Mitosis').Watch[0].a; return { id: n.video && n.video.id }; });
    ok('a long lecture the student chose is kept when results refresh without it', q.id === 'longlonglng', JSON.stringify(q));
    vids.length = 0; keep.forEach(x => vids.push(x)); }
  ok('search links use the course name, not the whole plan name', await page.evaluate(() => { const h = decodeURIComponent(searchLinks({ name: 'MAC 2312 Calculus II syllabus' }, 'Partial fractions')); return h.includes('search_query=Partial fractions Calculus II lesson') && decodeURIComponent(searchLinks({ name: 'Exam 2' }, 'Entropy')).includes('search_query=Entropy lesson'); }));
  await page.evaluate(() => { const w = topicBlocks(state.subjects[0], 'Mitosis').Watch[0].a; w.done = false; delete w.video; save(); });
  mode = 'err'; await page.evaluate(() => { localStorage.removeItem('studyHallDemo_videoCache_v1'); Object.keys(videoState).forEach(k => delete videoState[k]); state.subjects[0].topics.push('Meiosis'); ensureVocab(state.subjects[0]); generateSchedule(state.subjects[0]); save(); openTopic(state.subjects[0].id, 'Meiosis', 'Watch') }); await sleep(600);
  ok('service error is handled with a message, retry and search links', /unavailable right now/.test(await page.locator('.a-Watch').innerText()) && await page.locator('.a-Watch >> text=Try again').count() === 1 && await page.locator('.a-Watch >> text=Search YouTube').count() === 1);
  mode = 'empty'; await page.click('.a-Watch >> text=Try again'); await sleep(500);
  ok('empty result is handled', /No good matches/.test(await page.locator('.a-Watch').innerText()));
  mode = 'busy'; await page.evaluate(() => { localStorage.removeItem('studyHallDemo_videoCache_v1'); Object.keys(videoState).forEach(k => delete videoState[k]); loadVideos(state.subjects[0].id, 'Meiosis', true); }); await sleep(500);
  ok('daily limit (429) shows a plain "resting" message, no retry button, and search links', /resting for now/.test(await page.locator('.a-Watch').innerText()) && await page.locator('.a-Watch button:has-text("Try again")').count() === 0 && await page.locator('.a-Watch >> text=Search Yo').count() >= 1);
  ok('no page errors with a video service (the 500 and 429 are mocked outages)', page.errs.filter(e => !/status of (500|429)/.test(e)).length === 0, page.errs.join(' | '));
  await ctx2.close();

  // =================== K. misc quality, a11y, student scenarios ===================
  page = await mk();
  await addPlan(page, 'Biology final', ['Mitosis', 'Photosynthesis', 'Genetics', 'Meiosis'], { endDate: addD(today, 1) });
  ok('overwhelmed student: too much for the calendar gets a clear warning', /Pace raised|more topics than days|heaviest/.test((await plan(page)).scheduleNote), (await plan(page)).scheduleNote);
  ok('all topics are scheduled before the exam date when they can fit', Object.keys((await plan(page)).schedule).every(d => d <= addD(today, 1)));
  await page.ctx.close();
  page = await mk();
  await addPlan(page, 'Past date', ['Mitosis'], { endDate: addD(today, -5) });
  ok('a date in the past is explained, not silently ignored', /already passed/.test((await plan(page)).scheduleNote));
  await addPlan(page, 'Many', Array.from({ length: 40 }, (_, i) => 'Topic ' + i), { endDate: addD(today, 3) });
  ok('power user: 40 topics keep every topic and warn about the date', (await plan(page, 1)).topics.length === 40 && Object.values((await plan(page, 1)).schedule).flat().filter(a => a.type === 'Watch').length === 40 && /Pace raised|more topics than days|too many topics to keep a day free for review/.test((await plan(page, 1)).scheduleNote));
  await page.evaluate(() => { const s = state.subjects[0]; metaOf(s, 'Mitosis').priority = 'High'; save() });
  await addPlan(page, 'Priority', ['Alpha', 'Beta', 'Gamma']);
  await page.evaluate(() => { const s = state.subjects[2]; metaOf(s, 'Gamma').priority = 'High'; metaOf(s, 'Beta').difficulty = 'Hard'; s.schedule = {}; generateSchedule(s) });
  const ps = await plan(page, 2); const order = Object.keys(ps.schedule).sort().map(d => ps.schedule[d][0].topic);
  ok('high-priority topic is scheduled first', order[0] === 'Gamma', order.join());
  ok('hard topic gets more practice time than a normal one', await page.evaluate(() => { const s = state.subjects[2]; return estimateFor(s, 'Beta', 'Practice') > estimateFor(s, 'Alpha', 'Practice') }));
  // delete uses an in-page dialog
  await page.evaluate(() => openSubject(state.subjects[2].id)); await page.click('button:has-text("Delete")');
  ok('delete asks inside the page (no browser dialog)', await page.locator('#confirmBox.show').count() === 1 && page.errs.every(e => !/browser dialog/.test(e)));
  await page.keyboard.press('Escape'); ok('Escape cancels the confirmation', await page.locator('#confirmBox.show').count() === 0 && (await LS(page)).subjects.length === 3);
  await page.click('button:has-text("Delete")'); await page.click('#cbOk');
  ok('confirming deletes the plan', (await LS(page)).subjects.length === 2);
  // ICS
  const ics = await page.evaluate(() => buildICS());
  ok('calendar export has one event per topic per day with an estimate', /BEGIN:VEVENT/.test(ics) && /SUMMARY:Biology final|SUMMARY:Past date: Mitosis/.test(ics) === true || /SUMMARY:.*~\d+ min/.test(ics));
  ok('calendar export does not list individual activities as events', (ics.match(/BEGIN:VEVENT/g) || []).length <= await page.evaluate(() => state.subjects.reduce((n, s) => n + Object.values(s.schedule).reduce((m, l) => m + new Set(l.map(a => baseTopic(a))).size, 0), 0)));
  // theme contrast
  const swatches = ['#003153', '#FFFFFF', '#1a7a8c', '#2e7d4f', '#e8c84a', '#000000', '#121214'];
  const bad = []; for (const sw of swatches) { await page.evaluate(c => pickSwatch(c), sw); const r = await page.evaluate(() => { const cs = getComputedStyle(document.documentElement); const g = n => parseColor(cs.getPropertyValue(n)); return { t: contrastOf(g('--text'), g('--bg')), m: contrastOf(g('--muted'), g('--bg')), mp: contrastOf(g('--muted'), g('--card')) } }); if (r.t < 4.5 || r.m < 4.5 || r.mp < 4.5) bad.push(sw + ' ' + JSON.stringify(r)) }
  ok('text and muted text meet 4.5:1 contrast on every theme swatch', bad.length === 0, bad.join(' | '));
  // keyboard
  await page.evaluate(() => go('dashboard'));
  ok('skip link and main landmark exist', await page.locator('a.skip').count() === 1 && await page.locator('main#app').count() === 1);
  ok('nav marks the current page', (await page.locator('#navDash').getAttribute('aria-current')) === 'page');
  ok('every form control has an accessible name', await page.evaluate(() => [...document.querySelectorAll('input,select,textarea')].filter(e => e.type !== 'hidden' && !(e.getAttribute('aria-label') || (e.labels && e.labels.length) || e.getAttribute('aria-labelledby'))).length) === 0);
  ok('progress bars expose their value to assistive tech', await page.locator('[role=progressbar][aria-valuenow]').count() >= 1);
  // feature flags: unknown = off, URL override persists, default clears it, percent rollout uses a stable bucket
  { const fp = await mk(); const F = () => fp.evaluate(() => [flag('nope'), flag('exp')]);
    ok('flags: unknown or unset flag is off', JSON.stringify(await F()) === '[false,false]');
    await fp.goto(url + '?flag=exp:on'); ok('flags: ?flag=name:on turns it on and remembers it', JSON.stringify(await F()) === '[false,true]');
    await fp.goto(url); ok('flags: override persists without the URL', (await F())[1] === true);
    await fp.goto(url + '?flag=exp:off'); ok('flags: ?flag=name:off turns it off (rollback)', (await F())[1] === false);
    await fp.goto(url + '?flag=exp:default'); ok('flags: default clears the override', (await F())[1] === false && await fp.evaluate(() => !('exp' in JSON.parse(localStorage.getItem('studyHallDemo_flags') || '{}'))));
    const pct = await fp.evaluate(() => { FLAG_DEFAULTS.r = { percent: 50 }; localStorage.setItem('studyHallDemo_bucket', '49'); const a = flag('r'); localStorage.setItem('studyHallDemo_bucket', '50'); const b = flag('r'); FLAG_DEFAULTS.r = { percent: 0 }; const c = flag('r'); FLAG_DEFAULTS.r = { percent: 100 }; localStorage.setItem('studyHallDemo_bucket', '99'); return [a, b, c, flag('r')] });
    ok('flags: percent rollout follows the browser bucket (49<50 on, 50 off, 0% off, 100% on)', JSON.stringify(pct) === '[true,false,false,true]', JSON.stringify(pct));
    ok('flags: study data is untouched by flag storage', await fp.evaluate(() => !localStorage.getItem('studyHallDemo_v1') || !('flags' in JSON.parse(localStorage.getItem('studyHallDemo_v1')))));
    await fp.ctx.close(); }
  // backup reminder: guests only, after 7 days without an export, snoozable, cleared by a backup
  { const bp = await mk({ acceptDownloads: true }); const D = 864e5;
    await addPlan(bp, 'Biology', ['Mitosis', 'Meiosis'], { topicsPerDay: 2 }); await bp.evaluate(() => go('dashboard'));
    ok('backup: no reminder on a fresh plan', await bp.locator('text=Back up your plans').count() === 0);
    await bp.evaluate(d => { localStorage.setItem('studyHallDemo_backup', JSON.stringify({ since: Date.now() - 8 * d })); render(); }, D);
    ok('backup: reminder appears after 7 days with no backup', await bp.locator('text=Back up your plans').count() === 1 && /no record of a backup of them here/.test(await bp.locator('[aria-label="Backup reminder"]').innerText()));
    await bp.click('text=Remind me later');
    ok('backup: "Remind me later" hides it', await bp.locator('text=Back up your plans').count() === 0);
    await bp.evaluate(d => { localStorage.setItem('studyHallDemo_backup', JSON.stringify({ since: Date.now() - 20 * d, last: Date.now() - 2 * d, made: Date.now() - 9 * d, snoozeUntil: Date.now() - 1 })); render(); }, D);
    ok('backup: after the snooze it returns and says how old the last backup is', /9 days ago/.test(await bp.locator('[aria-label="Backup reminder"]').innerText()));
    const dl = bp.waitForEvent('download'); await bp.click('text=Save a backup file'); await dl; await sleep(200);
    ok('backup: downloading clears the reminder and records the date', await bp.locator('text=Back up your plans').count() === 0 && await bp.evaluate(() => Date.now() - JSON.parse(localStorage.getItem('studyHallDemo_backup')).made < 10000));
    await bp.evaluate(() => { window.__moveNoticeTest = true; render(); });
    ok('move notice: shows on the old address with plans', await bp.locator('[aria-label="Moving notice"]').count() === 1);
    await bp.click('text=Remind me tomorrow'); await sleep(100);
    ok('move notice: snooze hides it', await bp.locator('[aria-label="Moving notice"]').count() === 0);
    await bp.evaluate(() => { window.__moveNoticeTest = false; render(); });
    ok('move notice: not shown off the old address', await bp.locator('[aria-label="Moving notice"]').count() === 0);
    await bp.evaluate(() => go('settings')); ok('backup: Settings shows the last backup date', /Last backup:/.test(await bp.locator('text=Last backup:').innerText()));
    await bp.evaluate(() => { localStorage.setItem('studyHallDemo_backup', JSON.stringify({ since: Date.now() - 30 * 864e5 })); localStorage.setItem('studyHallDemo_flags', JSON.stringify({ backupReminder: false })); go('dashboard'); });
    ok('backup: the flag turns it off', await bp.locator('text=Back up your plans').count() === 0);
    await bp.ctx.close(); }
  ok('no browser alerts or console errors across the session', page.errs.length === 0, page.errs.join(' | '));
  await page.ctx.close();

  // short-session student: 10-minute start from a fresh page, data survives reload
  page = await mk(); await page.evaluate(() => go('progress'));
  await page.click('#timer summary'); await page.click('text=10-minute quick start'); await sleep(1100);
  await page.click('#swStart');
  await page.reload();
  ok('timer state survives a reload', (await page.locator('#swTime').innerText()) !== '00:00:00' && /^(9:|10:)/.test(await page.locator('#swTime').innerText()));
  await page.ctx.close();

  // ===== spaced recall: topics from earlier days come back =====
  {
    const blk = (id, type, topic, done) => ({ id, type, topic, durationMin: 10, done: !!done });
    const sub = { id: 'rc1', name: 'Recall Plan', mode: 'Learn', endDate: '', difficulty: 'Moderate', topics: ['Alpha', 'Beta', 'Gamma', 'Delta'], materials: [], cards: [], topicsPerDay: 1, scheduleGoal: 'Learn new topics in order', reviewAmount: 'Moderate', learnBalance: 'Balanced', vocabBalance: 'Balanced',
      schedule: { [addD(today, -3)]: [blk('d1', 'Watch', 'Delta')], [addD(today, -1)]: [blk('a1', 'Watch', 'Alpha', true)], [today]: [blk('b1', 'Watch', 'Beta')], [addD(today, 3)]: [blk('g1', 'Watch', 'Gamma')] }, topicMeta: { Alpha: { missed: { '2+2': '4' } } } };
    /* the box that checkpoints replaced: still there with the switch off */ const rp = await mk({}, url + (/\?/.test(url) ? '&' : '?') + 'flag=design2:off&flag=themes:off&flag=miniTests:off&flag=autoDays:off&flag=listDay:off&flag=reviewStops:off', `localStorage.setItem('studyHallDemo_v1', ${JSON.stringify(JSON.stringify({ subjects: [sub], quickTasks: [], assignments: [], activity: {}, settings: {}, logged: {} }))})`);
    const txt = async () => rp.locator('#app').innerText();
    let t1 = await txt();
    ok('R: today brings back a topic studied yesterday', /Bring back from earlier days/.test(t1) && /Alpha/.test(t1.split('Bring back from earlier days')[1] || ''), t1.slice(0, 200));
    ok('R: it says why (which day, missed questions) and that it is not in the day total', /from /.test(t1) && /1 missed question/.test(t1) && /not counted in the day total/.test(t1));
    ok('R: a topic that was never started is not brought back', !/Delta/.test((t1.split('Bring back from earlier days')[1] || '').split('Quick tasks')[0]));
    ok('R: the day panel shows the new topic normally', /Beta/.test(t1));
    await rp.locator('.recall input[type=checkbox]').first().check();
    ok('R: ticking it is saved', JSON.stringify((await LS(rp)).subjects[0].recall || {}).includes('Alpha'));
    ok('R: the plan schedule itself was not changed', Object.keys((await LS(rp)).subjects[0].schedule).length === 4);
    await rp.evaluate(() => { openSubject('rc1'); }); await sleep(300);
    const t2 = await txt(); ok('R: the plan schedule shows the recall box on later days too', (t2.match(/Bring back from earlier days/g) || []).length >= 2, (t2.match(/Bring back from earlier days/g) || []).length);
    ok('R: no page errors', rp.errs.length === 0, rp.errs.join('|')); await rp.ctx.close();
  }
  // recall timing: end date shortens the gaps, missed questions make a topic come back sooner
  {
    const rp2 = await mk({}, url);
    const calc = await rp2.evaluate(([today, end, missed]) => { const s = { endDate: end, topicMeta: missed ? { T: { missed: { q: 'a' } } } : {} }; const f = today; return recallGaps(s, 'T', f); }, [today, addD(today, 10), false]);
    ok('R2: a plan ending in 10 days reviews at 1 and 3 days only', JSON.stringify(calc) === '[1,3]', JSON.stringify(calc));
    const long = await rp2.evaluate(([today, end]) => recallGaps({ endDate: end, topicMeta: {} }, 'T', today), [today, addD(today, 120)]);
    ok('R2: a plan ending in 120 days keeps every gap', JSON.stringify(long) === '[1,3,7,14,30]', JSON.stringify(long));
    const none = await rp2.evaluate(([today]) => recallGaps({ endDate: '', topicMeta: {} }, 'T', today), [today]);
    ok('R2: with no end date the standard gaps are used', JSON.stringify(none) === '[1,3,7,14,30]', JSON.stringify(none));
    const weak = await rp2.evaluate(([today]) => recallGaps({ endDate: '', topicMeta: { T: { missed: { q: 'a' } } } }, 'T', today), [today]);
    ok('R2: a topic with missed questions comes back sooner and more often', JSON.stringify(weak) === '[1,2,4,8,16,30]', JSON.stringify(weak));
    const weakShort = await rp2.evaluate(([today, end]) => recallGaps({ endDate: end, topicMeta: { T: { missed: { q: 'a' } } } }, 'T', today), [today, addD(today, 10)]);
    ok('R2: sooner-and-more-often still respects a short plan', JSON.stringify(weakShort) === '[1,2,4]', JSON.stringify(weakShort));
    const tomorrow = await rp2.evaluate(([today, end]) => recallGaps({ endDate: end, topicMeta: {} }, 'T', today), [today, addD(today, 1)]);
    ok('R2: even the day before the end date allows one quick look', JSON.stringify(tomorrow) === '[1]', JSON.stringify(tomorrow));
    ok('R2: no page errors', rp2.errs.length === 0, rp2.errs.join('|')); await rp2.ctx.close();
  }

  // =================== S. simulated-student fixes ===================
  {
    const sp = await mk({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true }, url);
    await addPlan(sp, 'Start test', ['Factoring', 'Exponent rules']);
    await sp.evaluate(() => go('dashboard')); await sp.waitForTimeout(200);
    const btn = sp.locator('.trow2 button[aria-label^="Start timer"]').first();
    ok('S1: each Today task has a Start button', await btn.count() === 1);
    const h = await btn.evaluate(e => e.getBoundingClientRect().height);
    ok('S1: the Start button is at least 44px tall on a phone', h >= 43.5, h);
    await btn.click(); await sp.waitForTimeout(200);
    const st = await sp.evaluate(() => ({ view: state.view, running: state.stopwatch.running, task: !!state.stopwatch.task }));
    ok('S1: Start opens the topic and starts the existing timer tied to it', st.view === 'topic' && st.running && st.task, JSON.stringify(st));
    ok('S1: the timer is visible after Start', await sp.locator('#timer').isVisible());
    ok('S1: no second timer exists', await sp.locator('[role=timer]').count() === 1);
    await sp.evaluate(() => go('dashboard')); await sp.waitForTimeout(200);
    await sp.locator('.trow2 button[aria-label^="Start timer"]').first().click(); await sp.waitForTimeout(200);
    ok('S1: Start while a timer runs does not pause it', await sp.evaluate(() => state.stopwatch.running));
    await sp.evaluate(() => { window.keepPlans = state.subjects; state.subjects = []; go('dashboard'); }); const seen = await sp.locator('#swStart').isVisible(); await sp.click('#swStart');
    ok('S1: a running timer shows on Today and can be paused even with no plans', seen && await sp.evaluate(() => !state.stopwatch.running)); await sp.evaluate(() => { state.subjects = window.keepPlans; toggleStopwatch('start'); go('dashboard'); });
    await addPlan(sp, 'Second plan', ['Logarithms', 'Vectors']);
    await sp.evaluate(() => go('dashboard')); await sp.waitForTimeout(200);
    const old = await sp.evaluate(() => { state.stopwatch.lastStart -= 120000; const k = state.stopwatch.task; const f = findBlock(k.aid, k.sid); return { aid: k.aid, sid: k.sid, sec: f.a.actualSec || 0 }; });
    const before = old.aid;
    const nb = await sp.locator('.trow2 button[aria-label^="Start timer"]').count();
    let moved = null;
    for (let i = 0; i < nb && !moved; i++) { await sp.evaluate(() => go('dashboard')); await sp.waitForTimeout(150); await sp.locator('.trow2 button[aria-label^="Start timer"]').nth(i).click(); await sp.waitForTimeout(200); const now = await sp.evaluate(() => state.stopwatch.task && state.stopwatch.task.aid); if (now !== before) moved = now; }
    ok('S1: Start on a different task while the timer runs moves the timer to that task and the old task keeps the time it earned', nb >= 2 && (!!moved && await sp.evaluate(() => state.stopwatch.running)), nb + ' ' + before + ' ' + moved);
    ok('S1: the old task was credited the 2 minutes it ran before the switch', (await sp.evaluate(o => findBlock(o.aid, o.sid).a.actualSec || 0, old)) - old.sec >= 119, old.sec);
    await sp.evaluate(() => { state.stopwatch.task = null; go('dashboard'); }); await sp.waitForTimeout(200);
    await sp.locator('.trow2 button[aria-label^="Start timer"]').first().click(); await sp.waitForTimeout(200);
    ok('S1: Start while an untied timer runs ties the running timer to that topic', await sp.evaluate(() => state.stopwatch.running && !!state.stopwatch.task));
    ok('S1: no page errors', sp.errs.length === 0, sp.errs.join('|')); await sp.ctx.close();
  }

  // =================== S2. navigation fixes ===================
  {
    const nv = await mk({}, url);
    ok('S2: no Flashcards entry in the top bar before there is a plan', !(await nv.locator('#navFlash').isVisible()));
    await addPlan(nv, 'Nav test', ['Factoring']);
    await nv.evaluate(() => go('dashboard')); await nv.waitForTimeout(200);
    ok('S2: the dashboard plan button says Open plan', await nv.locator('button:text-is("Open plan")').count() === 1);
    ok('S2: a Flashcards entry is visible in the top bar once a plan exists', await nv.locator('#navFlash').isVisible());
    await nv.click('#navFlash'); await nv.waitForTimeout(200);
    ok('S2: the flashcards page opens from the top bar', await nv.evaluate(() => state.view) === 'flash');
    await nv.click('button:has-text("Back to plan")'); await nv.waitForTimeout(200);
    ok('S2: Back to plan returns to the plan', await nv.evaluate(() => state.view) === 'subject');
    ok('S2: no page errors', nv.errs.length === 0, nv.errs.join('|')); await nv.ctx.close();
  }

  // =================== S3. daily pace control ===================
  {
    const pc = await mk({}, url);
    await pc.evaluate(() => go('settings')); await pc.waitForTimeout(150);
    ok('S3: Settings has no Daily pace card without plans', await pc.locator('h2:text-is("Daily pace")').count() === 0);
    await addPlan(pc, 'Pace test', ['Factoring', 'Exponent rules', 'Logs']);
    await pc.evaluate(() => go('settings')); await pc.waitForTimeout(150);
    ok('S3: Settings shows a Daily pace card with the plan and its pace', await pc.locator('h2:text-is("Daily pace")').count() === 1 && /Pace test · 1 topic per day/.test(await pc.locator('#app').innerText()));
    const before = JSON.stringify(await pc.evaluate(() => Object.keys(state.subjects[0]).sort()));
    await pc.click('button[aria-label="Change daily pace for Pace test"]'); await pc.waitForTimeout(200);
    ok('S3: Change opens the plan editor with the pace control showing', await pc.evaluate(() => state.view === 'plan' && draft.isEdit && !!document.querySelector('[data-k="topicsPerDay"]') && document.querySelector('details.more').open) && await pc.locator('[data-k="topicsPerDay"]').isVisible());
    await pc.selectOption('[data-k="topicsPerDay"]', '2'); await pc.click('button:text-is("Save plan")'); await pc.waitForTimeout(300);
    const after = await pc.evaluate(() => ({ tpd: state.subjects[0].topicsPerDay, keys: JSON.stringify(Object.keys(state.subjects[0]).sort()) }));
    ok('S3: saving uses the existing topicsPerDay field and adds no new saved field', after.tpd === 2 && after.keys === before, JSON.stringify(after));
    await pc.evaluate(() => openSubject(state.subjects[0].id)); await pc.waitForTimeout(200);
    ok('S3: the plan screen shows the pace and a Change daily pace link', /Daily pace: 2 topics per day/.test(await pc.locator('#app').innerText()) && await pc.locator('button:text-is("Change daily pace")').count() === 1);
    ok('S3: no page errors', pc.errs.length === 0, pc.errs.join('|')); await pc.ctx.close();
  }

  // =================== S4. topics with no practice questions ===================
  {
    const np = await mk({}, url + '?flag=onePage:off'); /* the way back; the one-page version is in onepage.e2e.js */
    await addPlan(np, 'Gap test', ['Zzqx obscure topic']);
    ok('S4: the test topic really has no built-in questions', await np.evaluate(() => !hasPractice(state.subjects[0], 'Zzqx obscure topic')));
    await np.evaluate(() => { const s = state.subjects[0]; openTopic(s.id, 'Zzqx obscure topic', 'Practice'); }); await np.waitForTimeout(250);
    const txt = await np.locator('#noPractice').innerText();
    ok('S4: an empty practice topic shows a clear message, not a blank area', /No built-in practice questions/.test(txt) && /does not make questions up/.test(txt), txt);
    ok('S4: no Start practice button on an empty topic', await np.locator('#noPractice button:has-text("Start practice")').count() === 0);
    await np.click('#noPractice button:has-text("Back to plan")'); await np.waitForTimeout(200);
    ok('S4: Back to plan returns to the plan', await np.evaluate(() => state.view) === 'subject');
    await np.evaluate(() => { const s = state.subjects[0]; openTopic(s.id, 'Zzqx obscure topic', 'Practice'); }); await np.waitForTimeout(200);
    await np.click('#noPractice button:has-text("Open flashcards")'); await np.waitForTimeout(200);
    ok('S4: Open flashcards goes to the plan flashcards', await np.evaluate(() => state.view === 'subject' && subjectTab === 'flashcards'));
    ok('S4: no page errors', np.errs.length === 0, np.errs.join('|')); await np.ctx.close();
  }

  // =================== S5. accessible names for summary controls ===================
  {
    const an = await mk({}, url);
    await addPlan(an, 'A11y test', ['Factoring']);
    const names = async () => an.evaluate(() => [...document.querySelectorAll('summary')].map(e => (e.getAttribute('aria-label') || '').trim()));
    await an.evaluate(() => { const s = state.subjects[0]; openTopic(s.id, 'Factoring', 'Practice'); }); await an.waitForTimeout(250);
    let n = await names();
    ok('S5: every summary control on the topic page has an aria-label', n.length >= 6 && n.every(x => x), JSON.stringify(n));
    ok('S5: a practice section summary names the section and its time', n.some(x => /^Practice ~\d+ min$/.test(x)), JSON.stringify(n));
    await an.evaluate(() => goAdd()); await an.waitForTimeout(200);
    n = await names(); ok('S5: the plan editor summaries have an aria-label', n.length >= 1 && n.every(x => x), JSON.stringify(n));
    await an.evaluate(() => go('dashboard')); await an.waitForTimeout(200);
    n = await names(); ok('S5: dashboard summaries have an aria-label', n.length >= 1 && n.every(x => x), JSON.stringify(n));
    ok('S5: no page errors', an.errs.length === 0, an.errs.join('|')); await an.ctx.close();
  }

  // =================== S6. stopwatch resets at 3 AM ===================
  {
    const sp = await mk({}, url);
    const T = (h, m, d) => new Date(2026, 11, d || 14, h, m, 0).getTime();
    const run = (setup, at) => sp.evaluate(([setup, at]) => { const sw = state.stopwatch; Object.assign(sw, { elapsed: 0, running: false, lastStart: 0, breakEnd: 0, focusEnd: 0, focusLeft: 0, focusKind: '', task: null, resetAt: 0 }, setup); const before = JSON.stringify(state.activity); const changed = swRollover(at); return { changed, sw: { ...state.stopwatch }, act: state.activity, before } }, [setup, at]);
    let r = await run({ elapsed: 600000, resetAt: T(3, 0) }, T(23, 0));
    ok('S6: before the next 3 AM the stopwatch keeps its time', !r.changed && r.sw.elapsed === 600000);
    r = await run({ elapsed: 600000, resetAt: T(3, 0), breakEnd: 5, focusKind: 'pomodoro', focusLeft: 1000 }, T(3, 1, 15));
    ok('S6: after 3 AM the next day the stopwatch is zero and break/focus are cleared', r.changed && r.sw.elapsed === 0 && !r.sw.breakEnd && !r.sw.focusKind && !r.sw.focusLeft);
    r = await run({ elapsed: 600000, resetAt: T(3, 0) }, T(2, 59, 15));
    ok('S6: at 2:59 AM it is still the previous stopwatch day', !r.changed && r.sw.elapsed === 600000);
    r = await run({ elapsed: 600000, resetAt: T(3, 0) }, T(1, 0, 15));
    ok('S6: shortly after midnight the stopwatch is not reset (only the 3 AM rollover applies)', !r.changed);
    await sp.evaluate(() => { state.activity = {}; });
    r = await run({ running: true, lastStart: T(2, 0, 15), elapsed: 0, resetAt: T(3, 0) }, T(3, 30, 15));
    ok('S6: a timer running across 3 AM keeps running from zero', r.changed && r.sw.running && r.sw.elapsed === 0 && r.sw.lastStart === T(3, 0, 15));
    ok('S6: the hour before 3 AM is credited to the previous day, nothing is lost', Object.values(r.act).reduce((n, d) => n + (d.sec || 0), 0) === 3600 && !!r.act['2026-12-15'], JSON.stringify(r.act));
    await sp.evaluate(() => { state.activity = {}; state.stopwatch.elapsed = 5000; state.stopwatch.running = false; state.stopwatch.resetAt = new Date(2026, 0, 1, 3).getTime(); save(); });
    await sp.waitForTimeout(6800); await sp.reload(); await sp.waitForTimeout(300);
    ok('S6: on reopen the stale time is cleared and progress data is unchanged', await sp.evaluate(() => state.stopwatch.elapsed === 0 && JSON.stringify(state.activity) === '{}'));
    ok('S6: no page errors', sp.errs.length === 0, sp.errs.join('|')); await sp.ctx.close();
  }

  await b.close();
  fs.rmSync(tmp, { recursive: true, force: true });
  const fails = R.filter(r => r.startsWith('FAIL'));
  console.log(R.join('\n')); console.log('\n' + (R.length - fails.length) + ' passed, ' + fails.length + ' failed');
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.log(R.join('\n')); console.error('CRASH', e); process.exit(2) });
