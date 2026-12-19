#!/usr/bin/env node
// Bugs found by the hand-played simulated students on 2026-12-19, as tests: typed answer formats, Enter on "Build my schedule".
// Run: NODE_PATH=$(npm root -g) node tests/student.e2e.js [index.html]
const Q = require('./lib/qa'); const t = Q.counter();
const build = async (p, name, topics) => {
  await p.evaluate(() => goAdd()); await p.fill('#planName', name); await p.fill('#topicsInput', topics);
  await p.getByRole('button', { name: /review topics/i }).first().click(); await p.waitForSelector('#ik-build');
};
(async () => {
  const qa = await Q.start(process.argv[2]);
  let p;

  // ---- typed answers
  p = await qa.newPage('', Q.fullState());
  const ans = (u, q) => p.evaluate(([u, q]) => sameAnswer(u, q), [u, q]);
  const yes = [['x = 8', '8', 'Solve x^2 - 64 = 0.'], ['x=8', '8', 'Solve 3x + 1 = 25.'], ['X = -4', '-4', 'Solve x + 4 = 0.'], ['1,000', '1000', 'How many?'], ['$1,250.50', '1250.5', 'What is the cost?'], ['50%', '0.5', 'What is the probability?'], ['50%', '50', 'What percent is this?'], ['1 1/2', '3/2', 'Add.'], ['-2 1/4', '-9/4', 'Add.'], ['12 cm', '12', 'How long is the side in cm?'], ['7 tickets', '7', 'Each ticket costs $3. How many can you buy?'], ['0.5', '1/2', 'Add.'], ['8', '8', 'Solve.'], ['$12', '12', 'Cost?']];
  for (const [u, an, qq] of yes) t.ok('answers: "' + u + '" is accepted when the answer is ' + an, await ans(u, { ans: an, q: qq }));
  const no = [['x = 7', '8', 'Solve x^2 - 64 = 0.'], ['y = 8', '8', 'Solve x^2 - 64 = 0.'], ['1 1/2', '11/2', 'Add.'], ['2 pi', '2', 'Find it in terms of pi.'], ['8x', '8', 'Solve 2x = 16.'], ['50%', '50', 'How many apples?'], ['12 kg', '12', 'How long is the side in cm?'], ['1,00', '100', 'How many?'], ['7 thousand', '7', 'How many thousand?'], ['', '0', 'How many?'], ['x =', '0', 'Solve x = 0.']];
  for (const [u, an, qq] of no) t.ok('answers: "' + u + '" is not accepted when the answer is ' + an + ' (' + qq + ')', !(await ans(u, { ans: an, q: qq })));
  await p.context().close();

  // ---- keyboard
  for (const key of ['Enter', 'Space']) { p = await qa.newPage('', null); await build(p, 'Stats', 'mean median mode, standard deviation'); await p.focus('#ik-build'); await p.keyboard.press(key); await p.waitForTimeout(300); t.ok('keyboard: ' + key + ' on "Build my schedule" builds it', await p.evaluate(() => state.subjects.length === 1 && state.view === 'dashboard')); await p.context().close(); }
  p = await qa.newPage('', null); await build(p, 'Stats', 'mean median mode'); await p.evaluate(() => { const i = document.querySelector('[id^="ik-add-"]'); for (let d = i.closest('details'); d; d = d.parentElement.closest('details')) d.open = true; });
  await p.locator('[id^="ik-add-"]').first().fill('variance'); await p.locator('[id^="ik-add-"]').first().press('Enter'); await p.waitForTimeout(200);
  t.ok('keyboard: Enter in "Add a topic" still adds the topic', await p.locator('input[aria-label="Include Variance"], input[aria-label="Include variance"]').count() === 1); await p.context().close();

  t.ok('no page errors in these sessions', qa.errors.length === 0, qa.errors.slice(0, 2).join(' | '));
  await qa.stop(); process.exit(t.done());
})().catch(e => { console.log('FAIL suite stopped: ' + e.message.split('\n')[0]); process.exit(1); });
