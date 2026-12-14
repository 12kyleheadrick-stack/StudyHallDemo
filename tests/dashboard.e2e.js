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
  t.ok('no page errors', qa.errors.length === 0, qa.errors.join(' | '));
  await qa.stop(); process.exit(t.done());
})();
