#!/usr/bin/env node
// The five audit personas, as scripted browser sessions on throwaway data (no real accounts, nothing leaves the browser).
// A first-time, B everyday, C impatient, D edge-case, E mobile. They extend simtest/ (which runs many random students on a schedule);
// these five are fixed so every audit repeats the same journeys. Findings that are real but not yet fixed are listed in KNOWN below
// (they print as KNOWN, do not fail the run, and must be removed from the list when fixed; the audit turns them into fixes).
// Run: NODE_PATH=$(npm root -g) node tests/personas.e2e.js [index.html]
const Q = require('./lib/qa'); const t = Q.counter();
const KNOWN = new Set([
]); // names of checks below that fail today for a known, reported reason
const check = (n, c, d) => { if (!c && KNOWN.has(n)) { console.log('KNOWN ' + n + (d !== undefined ? '  [' + d + ']' : '')); return; } t.ok(n, c, d); };
const noScroll = p => p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth <= 1);
(async () => {
  const qa = await Q.start(process.argv[2], { off: ['askFirst'] }); /* the longer form; the first page of today is in ask.e2e.js */
  // ---- A: first-time user. No data, no instructions.
  let p = await qa.newPage('', Q.emptyState());
  const body = () => p.evaluate(() => document.body.innerText);
  check('A first-time: the welcome screen explains what to do and offers a plan or a sample', /StudyMeadow/.test(await body()) && await p.locator('text=Create my plan').count() > 0 && await p.locator('text=Try a sample plan').count() > 0);
  await p.click('text=Try a sample plan'); await p.waitForTimeout(300);
  check('A first-time: the sample plan creates a subject with a schedule', await p.evaluate(() => state.subjects.length === 1 && Object.keys(state.subjects[0].schedule).length > 0));
  check('A first-time: every main screen opens from the sample plan without errors', await (async () => { for (const v of ['dashboard', 'plan', 'progress', 'settings']) { await p.evaluate(`go("${v}")`); if (!(await body()).trim()) return false; } return true; })());
  await p.evaluate('go("progress")'); await p.waitForTimeout(200);
  check('A first-time: the empty Progress chart explains how to track time and shows zero seconds', /Start the timer to track your study time\. This week: 0s studied/.test(await body()));
  await p.context().close();

  // ---- B: everyday user. Quick moves, settings, persistence across reloads.
  p = await qa.newPage('', Q.fullState()); await qa.prime(p);
  await p.fill('#quickInput', 'Buy a calculator'); await p.evaluate('addQuick()');
  await p.evaluate('go("settings")'); await p.evaluate('setThemeMode("dark")'); await p.evaluate('setTheme("nord")');
  await p.waitForTimeout(6600); await p.reload(); await p.waitForFunction(() => typeof state !== 'undefined');
  check('B everyday: a quick task, the theme and the light/dark choice survive a reload', await p.evaluate(() => state.quickTasks.some(x => x.text === 'Buy a calculator') && state.settings.theme === 'nord' && state.settings.themeMode === 'dark' && document.documentElement.dataset.theme === 'nord' && document.documentElement.dataset.tone === 'dark'));
  check('B everyday: opening a subject, a topic and each tab keeps working', await (async () => { await p.evaluate('openSubject(state.subjects[0].id)'); for (const tb of ['flashcards', 'quizzes', 'materials', 'schedule']) { await p.evaluate(`document.getElementById("tab-${tb}")?.click()`); if (!(await p.evaluate(() => document.querySelector('[role=tab][aria-selected=true]')))) return false; } await p.evaluate('openTopic(state.subjects[0].id,state.subjects[0].topics[0])'); return (await body()).includes('Cells'); })());
  await p.context().close();

  // ---- C: impatient user. Rapid clicks, missing information, refresh mid-way.
  p = await qa.newPage('', Q.fullState()); await qa.prime(p); const before = await p.evaluate(() => state.subjects.length);
  for (let i = 0; i < 25; i++) await p.evaluate(`go(${JSON.stringify(['dashboard', 'plan', 'progress', 'settings'][i % 4])})`);
  check('C impatient: 25 fast view switches leave a working screen', (await body()).trim().length > 50 && qa.errors.length === 0, qa.errors[0]);
  await p.evaluate('goAdd()'); await p.evaluate('savePlan()');
  check('C impatient: saving a plan with no name shows a clear message and keeps the form', /name/i.test(await p.evaluate(() => (document.querySelector('#planErr, .err, [role=alert]') || document.body).innerText)) && await p.locator('#planName').count() === 1);
  await p.fill('#planName', 'Chem'); await p.evaluate('savePlan()');
  check('C impatient: saving with a name but no topics asks for a topic and does not add a plan', await p.evaluate(() => state.subjects.length) === before && /topic/i.test(await body()));
  for (let i = 0; i < 12; i++) { await p.evaluate('go("dashboard")'); await p.fill('#quickInput', 'rapid ' + i); await p.evaluate('addQuick()'); }
  check('C impatient: 12 rapid quick tasks are all kept, none doubled', await p.evaluate(() => state.quickTasks.filter(x => /^rapid /.test(x.text)).length === 12));
  await p.reload(); await p.waitForFunction(() => typeof state !== 'undefined');
  check('C impatient: reloading in the middle of that leaves the app usable', (await body()).trim().length > 50);
  await p.context().close();

  // ---- D: edge-case user. Huge data, long text, odd characters.
  const big = Q.fullState(); big.subjects = []; for (let i = 0; i < 40; i++) big.subjects.push({ id: 'b' + i, name: 'Class ' + i + ' ' + 'x'.repeat(i % 5 ? 10 : 300), topics: Array.from({ length: 30 }, (_, k) => 'Topic ' + k + ' ' + (k % 7 ? '' : 'very long topic name '.repeat(12))), cards: [], materials: [], schedule: {}, topicMeta: {}, mode: 'deadline', endDate: new Date(Date.now() + 60 * 864e5).toISOString().slice(0, 10), difficulty: 'normal' });
  big.quickTasks = Array.from({ length: 150 }, (_, i) => ({ id: 'q' + i, text: i % 10 ? 'task ' + i : 'y'.repeat(400), done: i % 3 === 0 }));
  p = await qa.newPage('', big, { viewport: { width: 390, height: 800 } }); const t0 = Date.now(); await qa.prime(p);
  check('D edge: 40 plans x 30 topics and 150 tasks load and schedule in under 20 seconds', Date.now() - t0 < 20000, Date.now() - t0 + ' ms');
  let wide = []; for (const v of ['dashboard', 'plan', 'progress', 'settings']) { await p.evaluate(`go("${v}")`); if (!(await noScroll(p))) wide.push(v); }
  check('D edge: very long names and many items cause no sideways scrolling on a phone', wide.length === 0, wide.join(','));
  await p.context().close();
  // mobile dashboard: every card is as wide as the page column (a flex-start bug once made cards different widths)
  for (const w of [320, 390, 430]) {
    p = await qa.newPage('', Q.fullState(), { viewport: { width: w, height: 900 } }); await qa.prime(p);
    const edges = await p.evaluate(() => [...document.querySelectorAll('#app .d2-dash > .main, #app .d2-dash > .side > *, #app .d2-dash > .card')].filter(e => e.getBoundingClientRect().height > 20).map(e => Math.round(e.getBoundingClientRect().right)));
    const main = await p.evaluate(() => Math.round(document.querySelector('#app .d2-dash').getBoundingClientRect().right));
    check('mobile dashboard at ' + w + ' px: all cards share the same right edge', edges.length > 3 && edges.every(x => Math.abs(x - main) <= 1), edges.join(',') + ' vs ' + main);
    await p.context().close();
  }
  const nasty = ['<img src=x onerror="window.__xss=1">', '"><script>window.__xss=1</script>', "O'Brien & Sons \\ 'quote' \"dq\" `tick` ${1+1}", 'Ünïcödé 日本語 العربية 🎓🧪', ' '.repeat(5) + 'spaces'];
  const ns = Q.fullState(); ns.subjects[0].name = nasty[0]; ns.subjects[0].topics = nasty.slice(1).concat(['Cells']); ns.quickTasks.push({ id: 'qx', text: nasty[1], done: false });
  p = await qa.newPage('', ns); await qa.prime(p);
  for (const v of ['dashboard', 'plan', 'progress']) await p.evaluate(`go("${v}")`);
  await p.evaluate('openSubject(state.subjects[0].id)'); await p.evaluate('openTopic(state.subjects[0].id,state.subjects[0].topics[1])'); await p.waitForTimeout(200);
  check('D edge: HTML and script text typed as names is shown as text and never runs', await p.evaluate(() => window.__xss === undefined) && await p.locator('#app img[src="x"]').count() === 0);
  check('D edge: quotes, backslashes, emoji and non-Latin text in names do not break screens', (await body()).includes('Ünïcödé') || (await body()).includes("O'Brien"));
  await p.context().close();

  // ---- E: mobile user. Small touchscreen, one hand.
  p = await qa.newPage('', Q.fullState(), { viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true }); await qa.prime(p);
  const small = await p.evaluate(() => [...document.querySelectorAll('nav button, nav a, .bottom-nav button, .bottom-nav a, #app .btn, #app .btn-small')].filter(e => e.offsetParent).map(e => { const r = e.getBoundingClientRect(); return { n: (e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 20), w: Math.round(r.width), h: Math.round(r.height) }; }).filter(x => x.h < 32 || x.w < 32));
  check('E mobile: main buttons and navigation are at least 32 px tall and wide (WCAG 2.2 minimum is 24; 44 is the target)', small.length === 0, JSON.stringify(small.slice(0, 4)));
  let wide2 = []; for (const [name, expr] of Q.SCREENS) { await qa.reachScreen(p, expr); if (!(await noScroll(p))) wide2.push(name); }
  check('E mobile: no screen scrolls sideways at 360 px', wide2.length === 0, wide2.join(','));
  let tiny = []; for (const [name, expr] of Q.SCREENS) { await qa.reachScreen(p, expr); const r = await p.evaluate(() => [...document.querySelectorAll('#app input[type=checkbox]')].filter(e => e.offsetParent).map(e => { const b = e.getBoundingClientRect(); return Math.round(Math.min(b.width, b.height)); }).filter(n => n < 24)); if (r.length) tiny.push(name + ':' + r.join('/')); }
  check('E mobile: every checkbox on every screen is at least 24 px (touch target)', tiny.length === 0, tiny.join(' '));
  await p.tap('#pfBtn'); await p.tap('#pfAll'); await p.waitForTimeout(150);
  check('E mobile: tapping the bottom navigation changes screen', await p.evaluate(() => state.view) === 'settings');
  check('E mobile: every Settings checkbox sits on the same line as the start of its label text', await (async () => { await p.evaluate('go("settings")'); await p.waitForTimeout(200); const bad = await p.evaluate(() => [...document.querySelectorAll('#app label')].filter(l => l.offsetParent && l.querySelector('input[type=checkbox]')).map(l => { const c = l.querySelector('input[type=checkbox]').getBoundingClientRect(); const w = document.createTreeWalker(l, NodeFilter.SHOW_TEXT); let tn; while ((tn = w.nextNode()) && !tn.textContent.trim()); if (!tn) return null; const r = document.createRange(); r.selectNodeContents(tn); const tr = r.getClientRects()[0]; return tr && Math.abs(tr.top - c.top) > 16 ? (tn.textContent.trim().slice(0, 30) + ' ' + Math.round(tr.top - c.top)) : null; }).filter(Boolean)); return bad.length === 0 ? true : bad.join(' | '); })() === true);
  await p.evaluate('go("dashboard")'); await p.waitForTimeout(150);
  check('E mobile: the Quick tasks box does not cut its placeholder short', await p.evaluate(() => { const i = document.querySelector('#quickInput'); if (!i) return true; const c = document.createElement('canvas').getContext('2d'); const cs = getComputedStyle(i); c.font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily; return c.measureText(i.placeholder).width <= i.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight); }));
  check('E mobile: the Privacy policy link in Settings is at least 30 px tall to tap', await (async () => { await p.evaluate('go("settings")'); await p.waitForTimeout(200); return p.evaluate(() => { const a = [...document.querySelectorAll('#app a')].find(x => /Privacy policy/.test(x.textContent)); return !a || a.getBoundingClientRect().height >= 30; }); })());
  await p.context().close();

  check('no console errors in any persona session', qa.errors.length === 0, qa.errors.slice(0, 2).join(' | '));
  await qa.stop(); process.exit(t.done());
})();
