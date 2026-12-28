'use strict';
// Harder student sessions: things real students do that the short visits never did (miss a week, leave the timer on, use two tabs,
// keyboard only, bad spelling, pasted syllabus, answers typed their own way). Each one checks that the RESULT is right, not only that a button reacted.
// ctx: { page, context, url, P, T, step, find, sleep }. Findings use the kinds explained in knowledge.js.
const HOUR = 3600e3, DAY = 24 * HOUR;
const isoIn = n => { const d = new Date(Date.now() + n * DAY); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const saved = p => p.evaluate(() => { try { return JSON.parse(localStorage.getItem('studyHallDemo_v1')) || {}; } catch (e) { return {}; } });
const planNames = s => (s.subjects || []).map(x => x.name).sort();
const secondsStudied = s => Object.values(s.activity || {}).reduce((n, d) => n + ((d && d.sec) || 0), 0);

// Since 2026-12-25 step 1 is one question ("What do you want to learn?"): the topics and the name open under it.
async function openFields(p) { if (!await p.locator('.ask').count()) return; if (!await p.locator('#topicsInput').isVisible()) await p.click('#ask-mine'); if (!await p.locator('#planName').isVisible()) await p.locator('.ask-side summary').first().click(); }
async function openForm(p) { await p.getByRole('button', { name: /create my plan|new plan/i }).filter({ visible: true }).first().click({ timeout: 5000 }); await p.locator('#planName').waitFor({ state: 'attached', timeout: 5000 }); await openFields(p); }
// "Needs your decision" boxes (a broad word such as "genetics") must be answered before the schedule can be built: keep the student's own words.
async function settle(p) { for (let i = 0; i < 8 && await p.locator('#ik-next, #ik-build').isDisabled(); i++) { const keep = p.getByRole('button', { name: /^keep /i }).filter({ visible: true }).first(); if (!await keep.count()) return; await keep.click(); await p.waitForTimeout(100); } }
// New plans: the topics, then the schedule choices (#ik-next leads there), then the plan. Before that change the review had #ik-build itself.
async function toSetup(p) { const n = p.locator('#ik-next'); if (await n.count()) { await n.click({ timeout: 4000 }); await p.locator('#ik-build').waitFor({ timeout: 4000 }); } }
async function makePlan(p, name, topics, { days, build = true } = {}) {
  await openForm(p); await p.fill('#planName', name); await p.fill('#topicsInput', topics);
  const later = days && !await p.getByText(/due date/i).count();
  if (days && !later) { const d = p.locator('input[type=date]').first(); if (!await d.isVisible()) await p.getByText(/due date/i).first().click(); await d.fill(isoIn(days)); }
  await p.getByRole('button', { name: /make my topic list|review topics|save plan|create plan/i }).filter({ visible: true }).first().click(); await p.locator('#ik-next, #ik-build').first().waitFor({ timeout: 5000 }); await settle(p);
  if (build) { await toSetup(p); if (later) await p.fill('#setupDate', isoIn(days)); await p.locator('#ik-build').click({ timeout: 4000 }); await p.waitForTimeout(400); }
}
const startFirst = async p => { await p.getByRole('button', { name: /^start timer for /i }).filter({ visible: true }).first().click({ timeout: 4000 }); await p.waitForTimeout(250); };
const go = async (p, id) => { await p.locator(id).click({ timeout: 4000 }); await p.waitForTimeout(200); };

const JOURNEYS = {
  async 'missed-week'({ page: p, P, step, find }) {
    await step('get a plan', () => makePlan(p, P.planName, 'stoichiometry, periodic trends, acids and bases, reaction rates, electron configuration, ionic bonds, gas laws, redox', { days: 21 }));
    await step('come back after a missed week', async () => {
      await p.clock.fastForward(6 * DAY); await p.reload(); await p.waitForTimeout(400);
      if (!planNames(await saved(p)).includes(P.planName)) find('bug', 'lost-data', 'After six days away the plan was gone.');
      // Prefer the spread option: "Move all to today" is still offered beside it and is meant to fill one day.
      const btn = re => p.getByRole('button', { name: re }).filter({ visible: true }).first(); const spread = btn(/spread over/i);
      const all = await spread.count() ? spread : btn(/move all to today|catch up/i);
      if (!await all.count()) { find('friction', 'no-catch-up', 'Six days were missed and the Today screen offered no way to catch up.'); return; }
      await all.click(); await p.waitForTimeout(400);
      const r = await p.evaluate(() => { const d = new Date(), t = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); const l = state.subjects[0].schedule[t] || []; return { topics: l.filter(x => x.type === 'Watch').length, min: l.reduce((a, x) => a + (x.durationMin || 0), 0) }; });
      if (r.min > 300) find('friction', 'overloaded-day', `Catching up put ${r.topics} topics (about ${Math.round(r.min / 60)} hours) on one day although the due date was two weeks away.`);
    });
  },
  async 'timer-left-on'({ page: p, context, url, P, step, find }) {
    await step('get a plan', () => makePlan(p, P.planName, 'momentum, kinematics'));
    await step('forget the timer', async () => {
      await startFirst(p); const started = await p.evaluate(() => Date.now()); await p.close();
      const q = await context.newPage(); await q.clock.install({ time: new Date(started + 6 * DAY) }); await q.goto(url); await q.waitForTimeout(700);
      const sec = secondsStudied(await saved(q)); await go(q, '#navProg');
      if (sec > 12 * 3600) find('bug', 'unbelievable-time', `The timer was left on and the app was closed for six days. Progress now says ${Math.round(sec / 3600)} hours were studied.`);
      if (!sec) find('bug', 'lost-time', 'The timer ran, the app was closed, and none of the study time was recorded.');
    });
  },
  async 'two-tabs'({ page: p, context, url, P, step, find }) {
    const b = await context.newPage(); await b.goto(url); await b.waitForTimeout(400);
    await step('get a plan', () => makePlan(p, P.planName, 'stoichiometry, gas laws'));
    await step('use a second tab', async () => {
      await makePlan(b, 'Second class', 'cold war'); const s = planNames(await saved(b));
      if (s.length < 2) find('bug', 'lost-data', `Two plans were made in two open tabs and only "${s.join(', ')}" was still there.`);
      await p.reload(); await p.waitForTimeout(300); await p.fill('#quickInput', 'from the first tab'); await p.press('#quickInput', 'Enter');
      await b.waitForTimeout(300); await go(b, '#navDash'); await b.fill('#quickInput', 'from the second tab'); await b.press('#quickInput', 'Enter'); await b.waitForTimeout(150);
      if (((await saved(b)).quickTasks || []).length < 2) find('bug', 'lost-data', 'A quick task added in one tab was erased by the other tab.');
    });
  },
  async 'keyboard-plan'({ page: p, P, T, step, find }) {
    const focused = () => p.evaluate(() => { const e = document.activeElement; return !e || e === document.body ? '' : (e.id + ' ' + (e.getAttribute('aria-label') || e.innerText || '')).trim().slice(0, 80); });
    const tabTo = async (re, what, max = 70) => { for (let i = 0; i < max; i++) { if (re.test(await focused())) return true; await p.keyboard.press('Tab'); } find('a11y', 'keyboard', `Pressing Tab ${max} times never reached "${what}".`); return false; };
    await step('make a plan with the keyboard', async () => {
      if (!await tabTo(/create my plan|new plan/i, 'Create my plan')) return; await p.keyboard.press('Enter'); await p.waitForTimeout(300);
      if (await p.locator('.ask').count()) { if (!await tabTo(/^ask-mine/, 'Type topics')) return; await p.keyboard.press('Enter'); await p.waitForTimeout(200); }
      else { if (!await tabTo(/^planName/, 'Subject')) return; await p.keyboard.type(P.planName); }
      if (!await tabTo(/^topicsInput/, 'Topics')) return; await p.keyboard.type('mean median mode, standard deviation');
      if (!await tabTo(/make my topic list|review topics/i, 'Make my topic list')) return; await p.keyboard.press('Enter'); await p.waitForTimeout(500);
      if (await p.locator('#ik-next').count()) { if (!await tabTo(/^ik-next/, 'Next: set up your schedule')) return; await p.keyboard.press('Enter'); await p.waitForTimeout(400); }
      if (!await tabTo(/^ik-build/, 'Build my schedule')) return; await p.keyboard.press('Enter'); await p.waitForTimeout(500);
      if (!planNames(await saved(p)).length) { find('bug', 'blocked', 'A keyboard-only student pressed Enter on "Build my schedule" and nothing happened.'); return; }
      if (!await tabTo(/start timer for /i, 'Start')) return; await p.keyboard.press('Enter'); await p.waitForTimeout(400);
      if (!await p.evaluate(() => state.stopwatch.running)) find('bug', 'timer-not-running', 'Enter on Start did not start the timer.');
    });
  },
  async 'bad-speller'({ page: p, P, step, find }) {
    const words = [['stochiometry', 'stoichiometry'], ['quadradic formula', 'quadratic formula'], ['logarythms', 'logarithms'], ['derivitives', 'derivatives'], ['cell resperation', 'cellular respiration'], ['french revoltion', 'french revolution'], ['photosinthesis', 'photosynthesis']];
    await step('get a plan', async () => {
      await makePlan(p, 'Finals', words.map(w => w[0]).join('\n'), { build: false });
      for (let i = 0; i < words.length; i++) { const yes = p.locator('.ik-spell').getByRole('button', { name: /^use /i }).first(); if (!await yes.count()) break; await yes.click(); await p.waitForTimeout(100); } // answer "Did you mean ...?" when the app asks
      await toSetup(p); await p.locator('#ik-build').click({ timeout: 4000 }); await p.waitForTimeout(400);
    });
    await step('study misspelled topics', async () => {
      const miss = await p.evaluate(ws => { const s = state.subjects[0]; return ws.filter(w => { const t = s.topics.find(x => x.toLowerCase() === w[0]); return t && hasPractice(s, w[1]) && !hasPractice(s, t); }).map(w => w[0]); }, words);
      if (miss.length) find('friction', 'misspelled-topic', `${miss.length} of ${words.length} misspelled topics got no practice, although the correct spelling has some: ${miss.join(', ')}.`);
    });
  },
  async 'syllabus-paster'({ page: p, step, find }) {
    const text = 'NUR 310 Pharmacology - Fall\nInstructor: Dr. K. Bell, Office hours Tue 2-4\nWeek 1 Pharmacokinetics and pharmacodynamics\nWeek 2 Autonomic nervous system drugs\nWeek 4 EXAM 1 (25%)\nWeek 6 Anticoagulants, antiplatelets\nWeek 8 NO CLASS - Fall break\nGrading: Exams 75%, quizzes 25%\nAcademic integrity: see handbook';
    await step('paste a syllabus', async () => {
      await makePlan(p, 'Pharmacology', text, { days: 60 });
      const topics = await p.evaluate(() => state.subjects[0].topics); const junk = topics.filter(t => /instructor|office hours|no class|grading|academic integrity|\d%/i.test(t));
      if (!topics.some(t => /pharmacokinetics/i.test(t))) find('bug', 'lost-topic', 'A real topic in the pasted syllabus never reached the schedule.');
      if (junk.length) find('friction', 'admin-topics', `Pasting a syllabus scheduled ${junk.length} lines that are not topics: ${junk.slice(0, 3).join('; ')}.`);
    });
  },
  async 'own-way-answers'({ page: p, step, find }) {
    await step('get a plan', () => makePlan(p, 'Algebra', 'quadratic formula, factoring'));
    await step('type answers their own way', async () => {
      await startFirst(p); if (!await p.locator('details.a-Practice[open]').count()) await p.locator('details.a-Practice > summary').click(); await p.getByRole('button', { name: /^Start (practice|test)$/ }).filter({ visible: true }).first().click(); await p.waitForTimeout(250);
      const qs = () => p.evaluate(() => { const s = state.subjects[0], a = Object.values(s.schedule).flat().find(x => x.type === 'Practice'); return { id: a.id, list: questionsFor(a, s).map(q => ({ kind: q.kind, q: q.q, ans: String(q.ans) })) }; });
      let set, i = -1; for (let k = 0; k < 10; k++) { set = await qs(); i = set.list.findIndex(q => q.kind === 'text' && /^Solve/.test(q.q) && /^-?\d+$/.test(q.ans)); if (i >= 0) break; const more = p.getByRole('button', { name: 'New set' }); if (!await more.count()) break; /* mini tests have no New set button */ await more.click(); await p.waitForTimeout(150); }
      if (i < 0) return; // no equation came up this time: nothing to judge
      const typed = 'x = ' + set.list[i].ans, box = p.locator(`#qa-${set.id}-${i}`); await box.fill(typed); await box.press('Enter'); await p.waitForTimeout(200);
      const right = await p.locator(`#qf-${set.id}-${i}`).innerText().catch(() => ''); if (!/^correct/i.test(right.trim())) find('bug', 'right-marked-wrong', `"${typed}" was typed for "${set.list[i].q}" and marked wrong, although the answer is ${set.list[i].ans}.`);
      const j = set.list.findIndex((q, n) => n !== i && q.kind === 'text'); if (j < 0) return; const bad = p.locator(`#qa-${set.id}-${j}`); await bad.fill('98765'); await bad.press('Enter'); await p.waitForTimeout(150);
      if (/^correct/i.test((await p.locator(`#qf-${set.id}-${j}`).innerText().catch(() => '')).trim())) find('bug', 'wrong-marked-right', `98765 was accepted as the answer to "${set.list[j].q}".`);
    });
  },
};
module.exports = { JOURNEYS, openFields, saved, planNames, secondsStudied };
