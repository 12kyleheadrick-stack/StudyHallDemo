// Launch check, December 25, 2026: the things a student does on day one, and the faults that check found.
// Usage: NODE_PATH=$(npm root -g) node tests/launch.e2e.js [index.html]. Made-up plans only, no network.
const Q = require('./lib/qa'); const { ok, done } = Q.counter(); const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const qa = await Q.start(process.argv[2]);
  const seed = () => { const s = Q.fullState(); s.subjects = [s.subjects[0]]; s.settings.theme = 'studyhall'; s.settings.themeMode = 'light'; return s; };
  const open = async (w, h, st) => { const p = await qa.newPage('', st || seed(), { viewport: { width: w, height: h }, hasTouch: w < 1000 }); p.setDefaultTimeout(8000); await qa.prime(p); return p; };
  const today = "state.subjects[0].schedule[todayISO()][0].topic";

  /* finishing every step on the topic page finishes the topic */
  let p = await open(390, 844);
  await p.evaluate(`openTopic(state.subjects[0].id, ${today})`);
  const t = await p.evaluate(today);
  const st = () => p.evaluate(t => ({ done: topicDone(state.subjects[0], t), chk: document.querySelector('.tc-page .tc-chk')?.checked }), t);
  await p.evaluate(() => { setStage('Watch', true); setStage('Practice', true); setStage('Vocab', true); });
  ok('three of four steps done: the topic stays open', !(await st()).done);
  await p.evaluate(() => setStage('Review', true)); await sleep(100);
  ok('the last step completes the topic at once', (await st()).done && (await st()).chk === true, JSON.stringify(await st()));
  ok('the student is told', /Completed: /.test(await p.evaluate(() => document.body.innerText)));
  await p.evaluate(() => go('dashboard')); await sleep(100);
  ok('Today counts it', /1 of \d+ done/.test(await p.innerText('#app')), (await p.innerText('#app')).slice(0, 80));
  await p.evaluate(t => { openTopic(state.subjects[0].id, t); setStage('Review', false); }, t);
  ok('undoing a step opens the topic again', !(await st()).done);
  await p.evaluate(() => { document.querySelector('.tc-page .tc-chk').click(); }); await sleep(100);
  ok('the topic checkbox still completes everything', (await st()).done);

  /* with the Mastery lock on, the steps alone never complete a topic that is not mastered, also after a reload */
  const lock = await p.evaluate(t => {
    state.settings.masteryLock = { on: true, pin: { s: 'AA==', h: 'x' } }; const s = state.subjects[0];
    setTopicComplete(s, t, false); const o = topicBlocks(s, t); [].concat(o.Watch, o.Practice, o.Vocab, o.Review).forEach(x => { x.a.done = true; });
    settleTopic(s, t); const a = topicDone(s, t); migrateTopics(s); const b = topicDone(s, t);
    setTopicComplete(s, t, false); openSubject(s.id); const txt = document.querySelector('.ml-chip').innerText; delete state.settings.masteryLock; return { a, b, txt };
  }, t);
  ok('Mastery lock: steps alone do not complete a topic', !lock.a && !lock.b, JSON.stringify(lock));
  ok('Mastery lock: an unopened topic says what to do, not that a video is missing', /^Needs: watch the video, then score 80% on practice$/.test(lock.txt), lock.txt);

  /* "Up next" lists work that is still open */
  const nx = await p.evaluate(() => { const s = state.subjects[0]; s.topics.forEach(t => setTopicComplete(s, t, false)); const ds = Object.keys(s.schedule).sort().filter(d => d > todayISO() && s.schedule[d].length); const first = [...new Set(s.schedule[ds[0]].map(a => a.topic))]; first.forEach(t => setTopicComplete(s, t, true)); return { next: nextDayAfter(todayISO(), [s]), d0: ds[0], d1: ds[1], html: upNextHTML([s], false), first }; });
  ok('Up next skips a day that is already finished', nx.next === nx.d1 && nx.first.every(t => !nx.html.includes('>' + t + '<')), JSON.stringify(nx).slice(0, 300));

  /* the bottom bar opens a page at its top */
  await p.evaluate(() => { openSubject(state.subjects[0].id); window.scrollTo(0, 1200); }); await sleep(100);
  await p.click('#navDash'); await sleep(150);
  ok('Dashboard opens at the top', await p.evaluate(() => scrollY) === 0, await p.evaluate(() => scrollY));
  await p.evaluate(() => window.scrollTo(0, 9999)); await p.click('#navProg'); await sleep(150);
  ok('Progress opens at the top', await p.evaluate(() => scrollY) === 0);

  /* phone day list: the date line and the round button */
  const ph = await p.evaluate(() => { openSubject(state.subjects[0].id); const heads = [...document.querySelectorAll('.day-ld>.day-head')]; return heads.map(h => { const a = h.querySelector('.ld-tog').getBoundingClientRect(), b = h.querySelector('.day-title').getBoundingClientRect(); return Math.abs((a.top + a.bottom) / 2 - (b.top + b.bottom) / 2) < 30 && b.left >= a.right - 1; }); });
  ok('phone: the arrow stays on the date line, also for Tomorrow', ph.length > 1 && ph.every(Boolean), JSON.stringify(ph));
  await p.evaluate(() => window.scrollTo(0, 1200)); await sleep(400);
  const tt = await p.locator('#toTop').boundingBox(), go = await p.locator('.ld-go').first().boundingBox();
  ok('phone: the scroll-to-top button is not over the Start buttons', tt.x + tt.width < go.x, JSON.stringify([tt, go]));
  ok('phone: nothing scrolls sideways', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await p.context().close();

  /* desktop day list: the date column is as tall as the day, and the date is only as tall as its text */
  p = await open(1440, 900);
  const dk = await p.evaluate(() => { openSubject(state.subjects[0].id); const d = document.querySelector('.day-ld'), h = d.querySelector('.day-head'), l = h.lastElementChild; return { bg: getComputedStyle(h).backgroundColor, rail: /linear-gradient/.test(getComputedStyle(d).backgroundImage), extra: h.getBoundingClientRect().bottom - l.getBoundingClientRect().bottom, tall: l.getBoundingClientRect().height }; });
  ok('desktop: one full-height date column', dk.rail && /, 0\)|transparent/.test(dk.bg) && dk.extra < 20 && dk.tall < 70, JSON.stringify(dk));
  await p.context().close();

  ok('no errors on any page', qa.errors.length === 0, qa.errors.join(' | '));
  await qa.stop(); process.exit(done());
})();
