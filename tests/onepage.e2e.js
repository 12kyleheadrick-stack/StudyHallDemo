#!/usr/bin/env node
// One page per topic (flag onePage) and the wording of generated questions (tidyQ).
// Run: NODE_PATH=$(npm root -g) node tests/onepage.e2e.js [index.html]
const { start, emptyState, counter } = require('./lib/qa.js');
(async () => {
  const qa = await start(process.argv[2]); const c = counter(), ok = c.ok;
  const seed = () => { const s = emptyState(); s.subjects = [{ id: 'p1', name: 'Algebra 1', topics: ['Factoring', 'Exponent rules', 'Quadratic formula'], cards: [], materials: [], mode: 'Exam', difficulty: 'Moderate', topicsPerDay: 1, topicMeta: {}, schedule: {}, endDate: new Date(Date.now() + 20 * 864e5).toISOString().slice(0, 10) }]; return s; };
  const open = async (q, opts, type) => { const p = await qa.newPage(q, seed(), opts); await qa.prime(p); await p.evaluate(t => openTopic('p1', 'Factoring', t), type || null); await p.waitForTimeout(900); return p; };
  for (const [name, vp] of [['desktop', { width: 1280, height: 900 }], ['tablet', { width: 820, height: 1180 }], ['phone', { width: 390, height: 844 }], ['small phone', { width: 320, height: 568 }]]) {
    const p = await open('', { viewport: vp });
    const r = await p.evaluate(() => ({ open: [...document.querySelectorAll('.tc-page .tc-sec')].map(x => x.open), nav: [...document.querySelectorAll('.one-nav button')].map(x => x.dataset.sec), over: document.documentElement.scrollWidth - innerWidth, cut: [...document.querySelectorAll('.one-nav button')].some(b => b.scrollWidth > b.clientWidth + 1), h: Math.min(...[...document.querySelectorAll('.one-nav button')].map(b => b.offsetHeight)) }));
    ok(name + ': every activity is open at once', r.open.length === 4 && r.open.every(Boolean), JSON.stringify(r.open));
    ok(name + ': the bar lists all four', r.nav.join() === 'Watch,Practice,Vocab,Review', r.nav.join());
    ok(name + ': nothing sticks out sideways and no label is cut', r.over <= 0 && !r.cut, JSON.stringify(r)); ok(name + ': the buttons are easy to tap', r.h >= 44, r.h);
    for (const k of ['Review', 'Vocab', 'Practice']) {
      await p.click('.one-nav [data-sec=' + k + ']'); await p.waitForTimeout(150);
      const g = await p.evaluate(k => { const nav = document.querySelector('.one-nav').getBoundingClientRect(), e = document.getElementById('sec-' + k).getBoundingClientRect(); return { view: state.view, gap: e.top - nav.bottom, top: e.top, on: document.querySelector('.one-nav .on').dataset.sec }; }, k);
      ok(name + ': ' + k + ' jumps on the same page, not hidden under the bars', g.view === 'topic' && g.on === k && g.gap >= -1 && g.top < vp.height * .75, JSON.stringify(g));
    }
    await p.context().close();
  }
  let p = await open('', { viewport: { width: 1280, height: 900 } }, 'Practice');
  ok('Start on Practice lands on Practice with it marked', await p.evaluate(() => { const t = document.getElementById('sec-Practice').getBoundingClientRect().top; return t > 0 && t < 450 && document.querySelector('.one-nav .on').dataset.sec === 'Practice'; }));
  await p.evaluate(() => { secGo('Review'); }); await p.waitForTimeout(800); const y0 = await p.evaluate(() => document.getElementById('sec-Review').getBoundingClientRect().top);
  await p.evaluate(() => { videoState[vKey(curSubject(), topicTop)] = { status: 'ok', items: [1, 2, 3, 4].map(i => ({ id: 'abcdefghij' + i, title: 'Video ' + i, channel: 'c', sec: 600 })) }; render(); });
  const y1 = await p.evaluate(() => document.getElementById('sec-Review').getBoundingClientRect().top); ok('videos arriving above do not move the reader', Math.abs(y1 - y0) < 3, y0 + ' -> ' + y1);
  ok('the bar keeps its mark after a redraw', await p.evaluate(() => !!document.querySelector('.one-nav .on')));
  // flashcards in place
  await p.evaluate(() => secGo('Vocab')); await p.click('.one-flash button:has-text("Show answer")'); await p.click('.one-flash button:has-text("Got it")');
  ok('a flashcard is graded without leaving the topic', await p.evaluate(() => state.view === 'topic' && topicTop === 'Factoring' && curSubject().cards.filter(x => x.t === 'Factoring' && x.streak === 1).length === 1));
  ok('other topics\' cards stay out', await p.evaluate(() => flashDeck([curSubject()], 'p1||Factoring').every(x => x.c.t === 'Factoring')));
  // collapsing one is remembered while on the page
  await p.click('#sec-Vocab > summary'); await p.waitForTimeout(100); await p.evaluate(() => render()); ok('an activity closed by the student stays closed', await p.evaluate(() => !document.getElementById('sec-Vocab').open && document.getElementById('sec-Practice').open));
  await p.click('.one-nav [data-sec=Vocab]'); ok('the bar opens it again', await p.evaluate(() => document.getElementById('sec-Vocab').open));
  // the timer follows the activity in use
  await p.focus('#sec-Practice button'); ok('the timer counts for the activity in use', await p.evaluate(() => { const k = taskForView(); return lastSec === 'Practice' && !!k; }));
  // next topic
  ok('the next topic is offered in schedule order', /Exponent rules/.test(await p.textContent('.one-next')));
  await p.evaluate(() => setTopicComplete(curSubject(), 'Exponent rules', true)); await p.evaluate(() => render()); ok('finished topics are skipped', /Quadratic formula/.test(await p.textContent('.one-next')));
  await p.click('.one-next button'); await p.waitForTimeout(200); ok('it opens at the top with everything open', await p.evaluate(() => topicTop === 'Quadratic formula' && scrollY === 0 && [...document.querySelectorAll('.tc-page .tc-sec')].every(x => x.open)));
  await p.evaluate(() => { const s = curSubject(); s.topics.forEach(t => setTopicComplete(s, t, true)); render(); }); ok('a finished plan says so', /Every topic in this plan is done/.test(await p.textContent('.one-next'))); await p.context().close();
  // notes on a phone held sideways: an activity stays readable above them
  p = await open('', { viewport: { width: 844, height: 390 } }); await p.evaluate(() => scrollTo(0, 0)); await p.click('#ntBtn'); await p.waitForTimeout(200);
  const land = await p.evaluate(() => { const n = document.querySelector('.nt').getBoundingClientRect(), v = [...document.querySelectorAll('.tc-page .tc-sec')].map(e => e.getBoundingClientRect()).find(r => r.bottom > document.querySelector('.topbar').offsetHeight + 80); return [Math.round(v.top), Math.round(n.top)]; }); ok('phone on its side: an activity shows above the open notes', land[0] >= 0 && land[0] < land[1] - 40, land.join()); await p.context().close();
  // a topic without built-in material
  const s1 = seed(); s1.subjects[0].topics = ['Zzqx obscure topic']; p = await qa.newPage('', s1); await qa.prime(p); await p.evaluate(() => openTopic('p1', 'Zzqx obscure topic', 'Practice')); await p.waitForTimeout(800);
  ok('no built-in practice: no second Back button, and a way to the vocabulary on this page', await p.locator('#noPractice button').count() === 1 && /Go to vocabulary/.test(await p.textContent('#noPractice'))); await p.click('#noPractice button');
  ok('that button stays on the page', await p.evaluate(() => state.view === 'topic' && document.querySelector('.one-nav .on').dataset.sec === 'Vocab')); await p.click('#sec-Vocab details.more summary'); await p.fill('#vcFront', 'Zed'); await p.fill('#vcBack', 'A letter'); await p.click('#sec-Vocab button:has-text("Add term")');
  ok('an added term is a flashcard here at once', /Zed/.test(await p.textContent('.one-flash .flash'))); await p.context().close();
  // rollback
  p = await open('?flag=onePage:off'); ok('off: the old page is untouched', await p.evaluate(() => !document.querySelector('.one-nav,.one-next,.one-flash') && document.querySelectorAll('.tc-page .tc-sec[open]').length === 1));
  // wording of generated questions
  const T = [['Find the limit of (x^2 + 1x)/x.', 'Find the limit of (x^2 + x)/x.'], ['y = 1x^2 - 6x + 1', 'y = x^2 - 6x + 1'], ['the discriminant of 2x^2 + 0x + 5.', 'the discriminant of 2x^2 + 5.'], ['Is f(x) = 3x^1 even?', 'Is f(x) = 3x even?'], ['x^10 and x^1.5 and 11x', 'x^10 and x^1.5 and 11x'], ['(x + 0)^2 + (y + 1)^2 = 81.', 'x^2 + (y + 1)^2 = 81.'], ['It is 1 units longer.', 'It is 1 unit longer.'], ['one side x + 1 feet', 'one side x + 1 feet'], ['11 units and 2.1 units', '11 units and 2.1 units'], ['(i^0 = 1, i^1 = i)', '(i^0 = 1, i^1 = i)'], ['1 liters of water are added to 1 liters of juice', '1 liter of water is added to 1 liter of juice'], ['Compute 10 + 0.5', 'Compute 10 + 0.5']];
  const got = await p.evaluate(a => a.map(x => tidyQ(x[0])), T); T.forEach((t, i) => ok('wording: ' + t[0], got[i] === t[1], got[i]));
  const squeeze = await p.evaluate(() => { const e = QLIB.find(x => /squeeze/.test(x.re.source)), bad = []; for (let i = 0; i < 200; i++) { const q = e.drill[0](rng('sq' + i), 9), m = /^(\d+)x - (\d+)(?: \+ (\d+))? <= f\(x\) <= x\^2(?: \+ (\d+))? near x = (\d+)/.exec(q.q); if (!m) { bad.push(q.q); continue; } const [, a, b, k, k2, c] = m.map(v => Number(v || 0)); for (const x of [c - .5, c - .01, c + .01, c + .5]) if (a * x - b + k > x * x + k2 + 1e-9) bad.push(q.q); if (c * c + k2 !== Number(q.ans) || a * c - b + k !== Number(q.ans)) bad.push(q.q + ' => ' + q.ans); } return bad; });
  ok('squeeze theorem: the bounds are possible and meet at the answer', squeeze.length === 0, squeeze[0]);
  ok('no script errors', qa.errors.length === 0, qa.errors.join(' | ')); await qa.stop(); process.exit(c.done());
})();
