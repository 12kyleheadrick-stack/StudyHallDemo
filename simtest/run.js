#!/usr/bin/env node
'use strict';
// Simulated-student runner. Usage:
//   NODE_PATH=$(npm root -g) node simtest/run.js --target index.html|https://... [--count 8] [--seed 2026-12-12T20] [--out simtest/results]
// Each persona drives the real app in a real Chromium (Playwright) and writes an evidence trace.
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const { generateGroup, mulberry32 } = require('./personas');
const { probe } = require('./probes');
const { draftReview } = require('./review');
const { JOURNEYS, openFields, saved, planNames, secondsStudied } = require('./journeys');

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const target = arg('target', 'index.html');
const entry = /^https?:|^file:/.test(target) ? target : 'file://' + path.resolve(target);
const url = process.argv.includes('--meadow') ? entry + (entry.includes('?') ? '&' : '?') + 'flag=meadow:on' : entry;
const nyHour = () => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map(x => [x.type, x.value])); return `${p.year}-${p.month}-${p.day}T${p.hour}`; };
const seed = arg('seed', nyHour()); // America/New_York date+hour, e.g. 2026-12-12T20
const count = arg('count') ? +arg('count') : undefined;
const outRoot = path.resolve(arg('out', path.join(__dirname, 'data', 'runs')));
const runDir = path.join(outRoot, seed.replace(/[:]/g, '-'));
fs.mkdirSync(path.join(runDir, 'shots'), { recursive: true });

const DEVICES = { desktop: { viewport: { width: 1280, height: 800 } }, phone: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }, tiny: { viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true }, tablet: { viewport: { width: 768, height: 1024 }, hasTouch: true }, zoomed: { viewport: { width: 640, height: 400 } } };
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

async function simulate(browser, P) {
  const rng = mulberry32(P.seed);
  const ctx = await browser.newContext(Object.assign({ acceptDownloads: true }, DEVICES[P.device] || DEVICES.desktop));
  const page = await ctx.newPage();
  if (P.clock) { const d = new Date(); d.setHours(17, 0, 0, 0); await page.clock.install({ time: d }); }
  const T = { persona: P, device: P.device, steps: [], findings: [], pageErrors: [], clicks: 0, gaveUp: false, probes: {}, startedAt: Date.now() };
  const phone = ['phone', 'tiny', 'tablet'].includes(P.device);
  let budget = P.patience + 1; // failed look-ups tolerated before the student quits
  ctx.on('weberror', e => T.pageErrors.push(e.error().message)); // every tab of this student, not only the first
  page.on('console', m => { if (m.type() === 'error') T.pageErrors.push('console: ' + m.text()); });
  page.on('dialog', d => d.accept());
  let curStep = 'start';
  const find = (sev, kind, text) => { if (!T.findings.some(f => f.text === text)) T.findings.push({ sev, kind, area: curStep, text }); };

  // Locate something like a person would: by visible words. Tries each candidate in order.
  async function look(label, cands, { timeout = 1500, quiet = false } = {}) {
    for (const c of cands) {
      const loc = (typeof c === 'string' ? page.locator(c) : c).filter({ visible: true }).first();
      try { await loc.waitFor({ state: 'visible', timeout }); return loc; } catch (e) { /* next */ }
    }
    if (quiet) return null;
    budget--; T.misses = (T.misses || 0) + 1;
    find('friction', 'cannot-find', `Looked for "${label}" and could not find it on this screen.` + (budget <= 0 ? ' Gave up.' : ''));
    if (budget <= 0) { T.gaveUp = true; throw new Error('gave-up'); }
    return null;
  }
  const click = async (label, cands, o) => { const l = await look(label, cands, o); if (!l) return false; await l.scrollIntoViewIfNeeded().catch(() => { }); await l.click({ timeout: 4000 }).catch(e => { find('bug', 'click-failed', `Tapping "${label}" did not work: ${e.message.split('\n')[0].slice(0, 120)}`); }); T.clicks++; await page.waitForTimeout(120); return true; };
  const typeInto = async (label, cands, text) => { const l = await look(label, cands); if (!l) return false; await l.fill(text); T.clicks++; return true; };
  const btn = re => page.getByRole('button', { name: re });
  const text = re => page.getByText(re);
  const shot = async n => { try { await page.screenshot({ path: path.join(runDir, 'shots', `${P.id}-${n}.jpg`), type: 'jpeg', quality: 55 }); } catch (e) { } };
  const doProbe = async name => { try { const p = await probe(page, { phone }); T.probes[name] = p;
    if (p.horizontalOverflow) find('bug', 'layout', `Page scrolls sideways on the ${name} screen (${P.device}).`);
    if (p.smallTargets.length > 2) find('friction', 'tap-target', `Tiny tap targets on ${name} (${P.device}): ${p.smallTargets.slice(0, 5).join(', ')}.`);
    if (p.unnamedControls.length) find('a11y', 'unlabeled', `Controls without an accessible name on ${name}: ${p.unnamedControls.slice(0, 4).join(', ')}.`);
    if (p.inputsWithoutLabel > 0) find('a11y', 'unlabeled-input', `${p.inputsWithoutLabel} form field(s) on ${name} have no label (${(p.unlabeledDetail||[]).join(' ; ')}).`);
    if (p.lowContrast.length) find('a11y', 'contrast', `Low-contrast text on ${name}: ${p.lowContrast.slice(0, 3).join('; ')}.`);
    if (p.minFontPx < 11 && phone) find('friction', 'small-text', `Text as small as ${p.minFontPx}px on ${name} (${P.device}).`);
  } catch (e) { } };
  /* Settings is in the profile menu since 2026-12-26; the tab is still there when that menu is switched off. */
  const settings = async () => { const b = page.locator('#pfBtn').filter({ visible: true }); if (!await b.count()) return click('Settings', [page.locator('.nav').getByText(/settings/i), btn(/settings/i), text(/^settings$/i)]); return await click('Profile menu', [b]) && click('All settings', [page.locator('#pfAll')]); };
  const home = async () => { const l = page.locator('#navDash').filter({ visible: true }).first(); if (await l.count()) { await l.click().catch(() => { }); await page.waitForTimeout(150); } };
  async function step(name, fn) {
    curStep = name; const t0 = Date.now(), c0 = T.clicks, f0 = T.findings.length, s = { name, ok: true };
    try { await fn(); } catch (e) { s.ok = false; s.error = e.message.split('\n')[0].slice(0, 160); if (e.message !== 'gave-up') find('bug', 'step-failed', `While trying to "${name}": ${s.error}`); await shot('fail-' + name.replace(/\W+/g, '-')); }
    s.ms = Date.now() - t0; s.clicks = T.clicks - c0; s.newFindings = T.findings.length - f0; T.steps.push(s);
    if (T.gaveUp) throw new Error('gave-up');
  }

  session: try {
    await step('first impression', async () => {
      const t0 = Date.now(); await page.goto(url); await page.waitForLoadState('load');
      T.loadMs = Date.now() - t0; await doProbe('first-screen'); await shot('first');
      const ctas = await page.getByRole('button').filter({ visible: true }).count();
      T.firstScreenButtons = ctas;
      if (ctas > 12 && P.tech <= 2) find('friction', 'overwhelm', `${ctas} buttons are visible on the very first screen; a ${P.label.toLowerCase()} may not know where to start.`);
      if (!/\b(start|create|new plan|sample|get started|add)\b/i.test(await page.locator('body').innerText())) find('friction', 'no-cta', 'The first screen has no obvious "start here" action.');
    });

    if (!T.steps[0].ok) { T.incomplete = true; find('bug', 'session-crashed', `The app did not load for ${P.name} (${T.steps[0].error}).`); throw new Error('gave-up'); }
    if (P.journey) { await JOURNEYS[P.journey]({ page, context: ctx, url, P, T, step, find }); break session; }
    let planned = false;
    await step('get a plan', async () => {
      const useSample = P.tech <= 2 && rng() < 0.7;
      if (useSample) { if (await click('Try a sample plan', [text(/sample plan/i), btn(/sample/i)])) { planned = true; return; } }
      if (!await click('New plan', [btn(/new plan/i), text(/\+ ?new plan/i), btn(/create|get started|add (a )?plan/i)])) return;
      await doProbe('plan-form');
      await openFields(page).catch(() => { });
      await typeInto('plan name', ['#planName', page.getByPlaceholder(/name|algebra/i), 'input[type=text]'], P.planName);
      if (!await typeInto('topics', ['#topicsInput', 'textarea', page.getByPlaceholder(/topic/i)], P.topicsText)) return;
      const d = new Date(); d.setDate(d.getDate() + P.daysToDeadline); const dateIn = page.locator('input[type=date]').filter({ visible: true }).first();
      if (await dateIn.count()) { await dateIn.fill(iso(d)).catch(() => { }); } else if (P.examSoon && !await page.evaluate(() => typeof flag === 'function' && flag('autoDays'))) find('friction', 'no-deadline', 'An exam is coming up but the plan form has no visible place to enter the exam date.');
      await click('Save plan', [btn(/make my topic list|save plan|create plan|review topics/i), text(/save plan|review topics/i)]);
      await page.waitForTimeout(300);
      if (await page.locator('#ik-next').isEnabled({ timeout: 300 }).catch(() => false)) { await click('Next', [page.locator('#ik-next')]); await page.waitForTimeout(300); const when = page.locator('#setupDate'); if (await when.count()) await when.fill(iso(d)).catch(() => { }); else if (P.examSoon) find('friction', 'no-deadline', 'An exam is coming up but setting up the schedule has no visible place to enter the exam date.'); }
      if (await page.locator('#ik-build').count()) { await click('Build my schedule', [page.locator('#ik-build')]); await page.waitForTimeout(300); }
      const err = (await page.locator('#planErr').count()) ? await page.locator('#planErr').innerText({ timeout: 1000 }).catch(() => '') : '';
      if (err) find('friction', 'form-error', `Saving the plan showed an error ("${err.slice(0, 80)}") — ${P.name} typed topics as "${P.topicsText.replace(/\n/g, ' / ').slice(0, 60)}".`);
      T.planErr = !!err;
      planned = !err && await page.evaluate(() => (state.subjects || []).length > 0).catch(() => false); // a review left undecided (for example 'lecture 3 notes' is not a topic) saves no plan: that is the app asking, not an empty Today
      await shot('after-plan');
    });
    if (!planned && T.planErr) { find('bug', 'blocked', `${P.name} could not get a plan created.`); }

    await step('look at today', async () => {
      await doProbe('today');
      const tasks = page.locator('.trow, .trow2, .assign, .tc, article, [class*=task]').filter({ visible: true });
      T.tasksOnToday = await tasks.count();
      if (T.tasksOnToday === 0 && planned) find('friction', 'empty-today', 'After creating a plan, the first screen showed no tasks for today.');
      const boxes = page.locator('input[type=checkbox]').filter({ visible: true });
      const n = await boxes.count(); const tick = P.power ? Math.min(n, 4) : P.lateStart ? 0 : Math.min(n, 1 + Math.floor(rng() * 2));
      for (let i = 0; i < tick; i++) { await boxes.nth(i).click({ timeout: 3000 }).then(() => T.clicks++).catch(() => find('bug', 'click-failed', 'A task checkbox could not be ticked.')); await page.waitForTimeout(100); }
      if (P.lateStart && n) find('motivation', 'procrastination', `${P.name} put it off: nothing in the app nudged them to tick the first task right away.`);
    });

    if (['practice', 'plan'].includes(P.focus) || P.examSoon) await step('practice questions', async () => {
      await home();
      if (!await page.locator('button:has-text("Start practice"), button:has-text("Start test")').count()) { if (!await click('Open plan', [text(/^open$/i), btn(/open/i)])) return; }
      if (!await page.locator('button:has-text("Start practice"), button:has-text("Start test")').filter({ visible: true }).count()) { const row = page.getByRole('button', { name: /^Practice\b/ }).filter({ visible: true }).first(); if (await row.count()) { await row.click(); T.clicks++; await page.waitForTimeout(300); } } // current app: task rows expand on click
      if (await page.locator('#noPractice').filter({ visible: true }).count()) { find('friction','self-check','No built-in set for this topic. The app offers a self-check.'); return; }
      const start = await look('Start practice', [btn(/start (practice|test)/i), btn(/practice/i)], { timeout: 1200 }); if (!start) return; await start.click(); T.clicks++;
      const inp = page.locator('input[id^="qa-"]').first(); if (!await inp.count()) { if (await page.locator('input[type=radio][name^="q-"]').count()) { await doProbe('practice'); return; } if (!/self-check|self check|check yourself|no generated|no built-in practice questions/i.test(await page.locator('body').innerText())) find('friction', 'no-questions', 'Pressing Start practice showed no question to answer.'); return; } // non-math topics legitimately show a self-check instead of typed questions
      await doProbe('practice');
      const tries = P.abandons ? 1 : 3; let right = 0;
      for (let i = 0; i < tries; i++) {
        const q = page.locator('input[id^="qa-"]').nth(i); if (!await q.count()) break;
        const answer = rng() < 0.6 ? await page.evaluate(i => { try { const a = Object.values(curSubject().schedule).flat().find(x => x.type === 'Practice'); return String(questionsFor(a)[i].ans); } catch (e) { return '1'; } }, i) : 'idk';
        await q.fill(answer); await q.press('Enter'); T.clicks++; if (answer !== 'idk') right++;
      }
      const fb = await page.locator('[id^="qf-"]').first().innerText().catch(() => ''); if (!fb) find('friction', 'no-feedback', 'Submitting a practice answer gave no visible feedback.');
      T.practiceAnswered = tries;
      if (P.abandons) find('motivation', 'abandon', `${P.name} answered one question then wandered off; no streak/progress hook brought them back.`);
    });

    if (P.focus === 'flash' || P.tech >= 4) await step('flashcards', async () => {
      if (!await page.locator('.tabs').count()) { await home(); if (!await click('Open plan', [btn(/^open plan/i), text(/^open$/i)])) return; }
      if (!await click('Flashcards tab', [page.locator('.tabs').getByText(/flashcards/i), btn(/flashcards/i), text(/flashcards/i)])) return;
      await doProbe('flashcards');
      const cards = [['Mitochondria?', 'Powerhouse of the cell'], ['hola', 'hello'], ["Newton's 2nd law", 'F = ma']];
      const n = P.focus === 'flash' ? 3 : 1;
      for (let i = 0; i < n; i++) { await typeInto('card front', ['#fcFront', page.getByPlaceholder(/front|question/i)], cards[i][0]); await typeInto('card back', ['#fcBack', page.getByPlaceholder(/back|answer/i)], cards[i][1]); await click('Add card', [btn(/add card/i)]); }
      if (await click('Show answer', [btn(/show answer|flip|reveal/i)], { timeout: 1000 })) await click('Got it', [btn(/got it|know/i)], { timeout: 800 });
    });

    if (P.focus === 'todo' || P.revisitsOften) await step('quick to-do list', async () => {
      await click('Go to dashboard', [text(/^dashboard$|^today$/i), '#navDash']).catch(() => { });
      for (const t of ['finish worksheet', 'email teacher']) { if (!await typeInto('quick task box', ['#quickInput', page.getByPlaceholder(/quick|task|add/i)], t)) return; await page.press('#quickInput', 'Enter').catch(() => { }); }
      const shown = await page.getByText(/finish worksheet/i).count(); if (!shown) find('bug', 'todo-lost', 'A quick task typed + Enter did not appear in the list.');
      if (P.focus === 'todo') find('idea', 'todo-first', `${P.name} only wanted a to-do list; the study-plan machinery around it is more than they need.`);
    });

    if (P.power || P.themeFiddler || P.tinyHours) await step('settings', async () => {
      if (!await settings()) return;
      await doProbe('settings');
      const av = page.locator('input[id^="av-"]'); const avN = await av.count();
      if (avN) { for (let i = 0; i < avN; i++) await av.nth(i).fill(String(P.tinyHours ? 0.5 : P.hours)); await click('Apply', [btn(/apply|save/i)]); }
      else if (await page.getByRole('button', { name: /^Change daily pace for / }).count()) { /* current app: Daily pace card with a Change button per plan */ }
      else if (await page.evaluate(() => (state.subjects || []).length > 0).catch(() => false)) find('friction', 'no-hours', 'Could not find where to say how many hours per day are available.');
      if (P.themeFiddler) { const hex = page.locator('#hexInput'); if (await hex.count()) { await hex.fill('#fff'); await click('Apply', [btn(/apply|save/i)]); await doProbe('settings-light-theme'); } }
    });

    if (P.edgeCases || P.power) await step('stress inputs', async () => {
      await home();
      await click('New plan', [btn(/new plan/i), text(/\+ ?new plan/i)]);
      await openFields(page).catch(() => { });
      await typeInto('plan name', ['#planName', 'input[type=text]'], '<img src=x onerror=window.__xss=1>' + 'x'.repeat(200) + ' 📚');
      await typeInto('topics', ['#topicsInput', 'textarea'], "<script>window.__xss=1</script>, O'Brien's \"quote\", ,,, 日本語, " + 'long '.repeat(60));
      await click('Save plan', [btn(/make my topic list|save|review topics/i)]); await page.waitForTimeout(300);
      if (await page.locator('#ik-next').isEnabled({ timeout: 300 }).catch(() => false)) { await page.locator('#ik-next').click().catch(() => { }); await page.waitForTimeout(300); }
      if (await page.locator('#ik-build').count()) { await page.locator('#ik-build').click().catch(() => { }); await page.waitForTimeout(300); }
      if (await page.evaluate(() => window.__xss === 1)) find('bug', 'xss', 'Script typed into a plan name/topic executed (XSS).');
      await doProbe('long-names');
    });

    await step('stopwatch', async () => {
      await home();
      let s = await look('Start timer', [btn(/^start timer for /i), page.locator('#swStart'), btn(/^start$/i)], { timeout: 700, quiet: true });
      if (!s && process.env.SIM_DEBUG) { await page.screenshot({ path: '/tmp/claude-0/s/dbg-' + P.id + '.png' }); console.log(P.id, (await page.locator('body').innerText()).slice(0, 600)); }
      const allDone = !s && /\b(\d+) of \1 done\b/.test(await page.locator('body').innerText().catch(() => '')); // nothing left to start today: not a missing stopwatch
      if (!s && !allDone) { // a student wondering where the timer is would open one of their plans
        const open = page.getByRole('button', { name: /^open(?: plan:.*)?$/i }).filter({ visible: true }).first();
        if (await open.count()) { await open.click(); T.clicks++; await page.waitForTimeout(200); s = await look('Start timer', [btn(/^start timer for /i), page.locator('#swStart'), btn(/^start$/i)], { timeout: 900 }); if (s) find('friction', 'buried-feature', 'The stopwatch is not on the Today screen; it only appears after opening a plan.'); }
        else await look('Start timer', [btn(/^start$/i)], { timeout: 500 });
      }
      if (s) { await s.click(); T.clicks++; await page.waitForTimeout(1500); if (!/pause/i.test(await page.locator('#swStart').innerText())) find('bug','timer-not-running','Start did not switch the timer to Pause.'); }
    });

    await step('come back later', async () => {
      const before = await saved(page); await page.reload(); await page.waitForLoadState('load'); await page.waitForTimeout(200);
      const after = await saved(page); if (planNames(before).join('|') !== planNames(after).join('|')) find('bug', 'lost-data', `Plans changed after reopening the app: "${planNames(before).join(', ').slice(0, 80)}" became "${planNames(after).join(', ').slice(0, 80)}".`);
      if (secondsStudied(after) > (Date.now() - T.startedAt) / 1000 + 5) find('bug', 'unbelievable-time', `Progress shows ${Math.round(secondsStudied(after) / 60)} minutes studied in a visit of ${Math.round((Date.now() - T.startedAt) / 1000)} seconds.`);
      const n = await page.evaluate(() => { try { return JSON.parse(localStorage.getItem('studyHallDemo_v1') || localStorage.getItem(Object.keys(localStorage).find(k => /studyhall|state/i.test(k)) || '') || '{}'); } catch (e) { return {}; } });
      if (planned && !((n.subjects && n.subjects.length) || Object.keys(n).length)) find('bug', 'lost-data', 'After closing and reopening the app, the student\'s plan was gone.');
    });

    if (P.keyboardOnly) await step('keyboard only', async () => {
      await page.goto(url); let reached = 0, noRing = 0; const seen = new Set();
      for (let i = 0; i < 40; i++) { await page.keyboard.press('Tab'); const r = await page.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return null; const cs = getComputedStyle(e); return { id: (e.innerText || e.id || e.tagName).slice(0, 30), ring: cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0 || cs.boxShadow !== 'none' }; }); if (r) { seen.add(r.id); reached++; if (!r.ring) noRing++; } }
      T.keyboard = { reached, distinct: seen.size, noVisibleFocus: noRing };
      if (seen.size < 4) find('a11y', 'keyboard', `Tabbing 40 times reached only ${seen.size} distinct controls; much of the app is unreachable without a mouse.`);
      if (noRing > reached * 0.3) find('a11y', 'focus-ring', `${noRing}/${reached} focused controls showed no visible focus indicator.`);
    });

    if (P.examSoon) await step('exam date respected', async () => {
      const over = await page.evaluate(() => { try { const s = state.subjects[state.subjects.length - 1]; if (!s || !s.endDate) return null; return Object.keys(s.schedule).filter(d => d > s.endDate).length; } catch (e) { return null; } });
      T.daysPastDeadline = over; if (over > 0) find('bug', 'schedule-past-deadline', `${P.name}'s exam is on a set date, but ${over} study day(s) were scheduled after it.`);
    });

    if (P.power) await step('export data', async () => { if (!await settings()) return; const b = await look('Save a backup file', [btn(/save a backup|export/i)], { timeout: 900 }); if (b) { const [d] = await Promise.all([page.waitForEvent('download', { timeout: 3000 }).catch(() => null), b.click()]); T.clicks++; if (!d) find('bug', 'export', 'Export did not produce a downloadable file.'); } });
  } catch (e) { if (e.message !== 'gave-up') T.fatal = e.message; }

  // Blocked requests to other sites (CORS, offline, DNS) are properties of the test environment, not app bugs.
  const THIRD = /Access to fetch|has been blocked by CORS|net::ERR|Failed to load resource|Failed to fetch|NetworkError|Load failed/i;
  const appErrs = T.pageErrors.filter(e => !THIRD.test(e)), netErrs = T.pageErrors.filter(e => THIRD.test(e));
  if (appErrs.length) find('bug', 'js-error', `JavaScript errors during ${P.name}'s session: ${[...new Set(appErrs)].slice(0, 2).join(' | ').slice(0, 200)}`);
  if (netErrs.length) find('env', 'third-party-blocked', `${netErrs.length} request(s) to another site failed in this test run (e.g. ${[...new Set(netErrs)][0].replace(/https?:\/\/\S+/, m => new URL(m).host).slice(0, 110)}). Often a test-origin/CORS limit, not an app bug.`);
  T.totalMs = T.steps.reduce((a, s) => a + s.ms, 0);
  T.gaveUp = T.gaveUp && !T.incomplete; T.review = draftReview(T); if (T.incomplete) T.review = { incomplete: true, rating: 1, label: 'Session did not complete; no review written', answers: {}, suggestions: [], liked: [], disliked: [] };
  await ctx.close(); return T;
}

(async () => {
  // Overlap protection: one run at a time (stale locks older than 40 min are ignored).
  const lock = path.join(require('os').tmpdir(), 'studyhall-simtest.lock'); fs.mkdirSync(outRoot, { recursive: true });
  if (fs.existsSync(lock) && Date.now() - fs.statSync(lock).mtimeMs < 40 * 60e3) { console.error('Another run is in progress (lock file present). Exiting.'); process.exit(3); }
  fs.writeFileSync(lock, String(process.pid));
  const status = { seed, target: url, startedAt: new Date().toISOString(), status: 'running', attempted: 0, completed: 0, errors: [] };
  const writeStatus = () => fs.writeFileSync(path.join(runDir, 'status.json'), JSON.stringify(status, null, 1));
  let browser; const traces = [];
  try {
    const personas = generateGroup({ seed, count });
    browser = await chromium.launch(); // each persona gets a brand-new browser context: empty localStorage/IndexedDB, nothing shared or persisted
    for (const P of personas) {
      status.attempted++; process.stderr.write(`  ${P.id} ${P.name} (${P.label}, ${P.device})... `);
      try {
        const t = await Promise.race([simulate(browser, P), new Promise((_, rej) => setTimeout(() => rej(new Error('session timed out after 150s')), 150000))]);
        traces.push(t); if (t.incomplete) { status.errors.push({ persona: P.id, error: 'app did not load' }); } else status.completed++; process.stderr.write(`${t.review.rating}/5, ${t.findings.length} findings${t.gaveUp ? ', gave up' : ''}\n`);
      } catch (e) { status.errors.push({ persona: P.id, error: e.message }); traces.push({ persona: P, device: P.device, steps: [], findings: [{ sev: 'bug', kind: 'session-crashed', area: 'harness', text: `Session for ${P.name} could not finish: ${e.message}` }], pageErrors: [], incomplete: true, probes: {}, review: { rating: 1, incomplete: true } }); process.stderr.write(`FAILED: ${e.message}\n`); }
    }
    status.status = status.errors.length === 0 ? 'complete' : status.completed ? 'partial' : 'failed';
  } catch (e) { status.status = 'failed'; status.errors.push({ error: e.message }); }
  finally { if (browser) await browser.close().catch(() => { }); fs.rmSync(lock, { force: true }); }
  status.finishedAt = new Date().toISOString(); writeStatus();
  const sessDir = path.join(runDir, 'sessions'); fs.mkdirSync(sessDir, { recursive: true });
  for (const t of traces) fs.writeFileSync(path.join(sessDir, t.persona.id + '.json'), JSON.stringify(t, null, 1)); // one reviewable file per student
  fs.writeFileSync(path.join(runDir, 'run.json'), JSON.stringify({ seed, target: url, generatedAt: status.finishedAt, status: status.status, count: traces.length, traces }, null, 1));
  console.log(`Run ${status.status}: ${status.completed}/${status.attempted} sessions -> ${path.join(runDir, 'run.json')}`);
  process.exit(status.status === 'failed' ? 1 : 0);
})();
