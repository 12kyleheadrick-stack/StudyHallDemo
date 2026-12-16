#!/usr/bin/env node
// Dashboard extras: the flashcards-waiting nudge on the Today card (flag `dueNudge`).
// Run: NODE_PATH=$(npm root -g) node tests/dashboard.e2e.js [index.html]
const Q = require('./lib/qa'); const t = Q.counter();
(async () => {
  const qa = await Q.start(process.argv[2]);
  const mk = (cards) => { const s = Q.fullState(); s.subjects[0].cards = cards; s.subjects[1].cards = []; return s; };
  const today = new Date(); const iso = d => { const x = new Date(today.getTime() + d * 86400000); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
  const card = (id, due) => Object.assign({ id, front: 'f' + id, back: 'b' + id }, due ? { due } : {});
  let p = await qa.newPage('', mk([card('a', iso(-2)), card('b', iso(0)), card('c', iso(5)), card('d'), card('e')]), { viewport: { width: 1000, height: 1000 } });
  t.ok('default dashboard groups plans under Your subjects', await p.locator('.main h2').first().innerText() === 'Your subjects');
  await p.evaluate(() => openSubject(state.subjects[0].id));
  await p.evaluate(() => document.fonts.ready);
  for (const width of [1061, 1121, 1200]) {
    await p.setViewportSize({width, height: 900});
    t.ok('Meadow header fits the timer and navigation in one row at ' + width, await p.evaluate(() => {
      const [brand, timer, nav] = ['.brand', '#timer', '.nav'].map(sel => document.querySelector(sel).getBoundingClientRect());
      return timer.width > 0 && brand.right <= timer.left && timer.right <= nav.left && nav.right <= innerWidth;
    }));
  }
  await p.evaluate(() => go('dashboard'));
  const txt = async () => (await p.evaluate(() => { const n = document.querySelector('[aria-label="Flashcards waiting"]'); return n ? n.innerText : ''; })).replace(/\s+/g, ' ');
  t.ok('Today shows how many cards are due for review (studied before, date reached)', /^2 cards due for review/.test(await txt()), await txt());
  await p.click('[aria-label="Flashcards waiting"] button'); await p.waitForTimeout(150);
  t.ok('the Study cards button opens the flashcards page', await p.evaluate(() => state.view) === 'flash');
  await p.context().close();
  p = await qa.newPage('', mk([card('a', iso(3)), card('b', iso(9))]));
  t.ok('nothing is shown when no studied card is due (new cards alone do not nag)', (await txt()) === '');
  await p.context().close();
  p = await qa.newPage('', mk([])); t.ok('no cards at all: no nudge', (await txt()) === ''); await p.context().close();
  p = await qa.newPage('?flag=dueNudge:off', mk([card('a', iso(-1))])); t.ok('flag off: the nudge is gone', (await txt()) === ''); await p.context().close();
  p = await qa.newPage('', mk([])); await p.evaluate(() => { state.view = 'settings'; render(); });
  t.ok('Settings links the privacy policy for guests too', await p.evaluate(() => !!document.querySelector('#app a[href="privacy.html"]')));
  await p.context().close();
  p = await qa.newPage('?flag=meadow:on', Q.emptyState());
  const id = await p.evaluate(() => {
    goAdd(); draft.name = 'Algebra'; draft.topics = ['Factoring']; savePlan();
    const s = state.subjects[0], a = topicBlocks(s,s.topics[0]).Practice[0].a;
    openTopic(s.id,s.topics[0],'Practice'); startPractice(a.id);
    return a.id;
  });
  const fields = p.locator('[id^="qa-"]'), hints = p.locator('[id^="qf-"]');
  await fields.first().fill('idk'); await fields.first().press('Enter');
  const answer = await p.evaluate(id => String(questionsFor(findBlock(id).a)[1].ans), id);
  await fields.nth(1).fill(answer); await fields.nth(1).press('Enter');
  t.ok('a correct answer preserves the hint on the earlier missed question',
    /Not quite/.test(await hints.first().innerText()) && /Correct/.test(await hints.nth(1).innerText()));
  await p.evaluate(id => retryPractice(id), id);
  t.ok('retry clears both the hint and score', (await hints.allTextContents()).every(x => !x));
  await fields.first().fill('idk');
  await fields.first().press('Enter'); await fields.first().press('Enter');
  const revealed = /The answer is/.test(await hints.first().innerText());
  const isolated = await p.evaluate(id => {
    const count = missCount(id+'-0',{q:'A different question',ans:42});
    const key = id+'-0';
    const first = {q:'Choose the larger number',ans:0,opts:['4','2']};
    miss(key,null,first);
    const separate = missCount(key,first) === 1 &&
      missCount(key,{...first,opts:['6','3']}) === 0;
    newSet(id);
    return count === 0 && separate && missCount(key,first) === 0;
  }, id);
  t.ok('a different question or new set cannot inherit a revealed answer',
    revealed && isolated && !(await hints.first().innerText()));

  await p.context().close();
  for (const [width,tone] of [[390,'dark'], [390,'light'], [820,'light'], [820,'dark'], [1366,'dark'], [1366,'light']]) {
    const s = Q.fullState();
    s.settings.themeMode = tone;
    const tab = await qa.newPage('', s, {viewport:{width,height:844}});
    await qa.prime(tab);
    const scene = selector => tab.evaluate(sel => {
      const bg = getComputedStyle(document.body,'::before');
      const panel = getComputedStyle(document.querySelector(sel));
      return bg.pointerEvents === 'none' && bg.position === 'fixed' &&
        bg.backgroundImage.includes('meadow-hills.svg') && panel.backgroundImage.includes('meadow-hills.svg') &&
        document.documentElement.scrollWidth <= innerWidth;
    },selector);
    t.ok('quiet Meadow dashboard at '+width, await scene('.d2-dash>.side>.card:first-child'));
    await tab.evaluate(() => openSubject(state.subjects[0].id));
    t.ok('quiet Meadow schedule at '+width, await scene('.d2-hero'));
    await tab.locator('.d2-hero').getByRole('button', {name:'Edit',exact:true}).click();
    t.ok('Edit plan keeps the background outside the form at '+width, await tab.evaluate(() => {
      const bg = getComputedStyle(document.body,'::before');
      return document.querySelector('h1').innerText === 'Edit plan' &&
        document.querySelector('#planName').value === state.subjects[0].name &&
        bg.pointerEvents === 'none' && bg.backgroundImage.includes('meadow-sky.svg') &&
        bg.backgroundImage.includes('meadow-hills.svg') &&
        getComputedStyle(document.querySelector('.card.form')).backgroundImage === 'none' &&
        document.documentElement.scrollWidth <= innerWidth;
    }));
    await tab.evaluate(() => setTheme('ocean'));
    t.ok('Ocean keeps the landscape in Edit plan at '+width, await tab.evaluate(() =>
      getComputedStyle(document.body,'::before').backgroundImage.includes('meadow-hills.svg')));
    t.ok('Nord keeps scenery across pages and subject tabs at '+width+' '+tone, await tab.evaluate(() => {
      setTheme('nord');
      const visible = () => document.documentElement.dataset.theme === 'nord' &&
        getComputedStyle(document.body,'::before').backgroundImage.includes('meadow-hills.svg');
      for (const page of ['dashboard','flash','progress','settings']) {
        go(page);
        if (!visible()) return false;
      }
      const subject = state.subjects[0];
      openSubject(subject.id);
      for (const id of ['schedule','flashcards','quizzes','materials']) {
        document.getElementById('tab-'+id).click();
        if (!visible() || document.getElementById('tab-'+id).getAttribute('aria-selected') !== 'true') return false;
      }
      openTopic(subject.id,subject.topics[0],'Practice');
      return visible();
    }));
    await tab.context().close();
  }
  const fallback = await qa.newPage('?flag=meadowBackdrop:off', Q.fullState());
  t.ok('background rollback leaves the Meadow theme in place', await fallback.evaluate(() =>
    document.documentElement.classList.contains('meadow') &&
    !getComputedStyle(document.body,'::before').backgroundImage.includes('meadow-hills.svg')));
  await fallback.context().close();
  t.ok('no page errors', qa.errors.length === 0, qa.errors.join(' | '));
  await qa.stop(); process.exit(t.done());
})();
