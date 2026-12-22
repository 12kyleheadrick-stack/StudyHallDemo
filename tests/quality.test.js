#!/usr/bin/env node
// Study quality: labelled, synthetic class materials through the real intake engine. For each one: which topics are missing, invented, doubled or out of order,
// and whether the goal and the test date were read right. The expected answers are in tests/quality/fixtures.js.
// Run: node tests/quality.test.js [--show]     Prints PASS/FAIL lines, "quality precision P% recall R%" and "N passed, M failed".
// A fixture fails below its floors. The floors only go up: a change that reads one sheet better may not read another one worse.
const { score } = require('./quality/score.js'); const { fixtures } = require('./quality/fixtures.js');
const FLOOR = { precision: 1, recall: 1 }; /* a fixture may set its own lower floor: { floor: { precision: 0.9, recall: 0.9 } } with the reason next to it */
const show = process.argv.includes('--show'); let pass = 0, fail = 0, P = 0, R = 0, n = 0;
const line = (ok, name, why) => { ok ? pass++ : fail++; console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok || !why ? '' : '  [' + why + ']')); };
for (const f of fixtures) for (const route of f.route) {
  const s = score(f, route), floor = Object.assign({}, FLOOR, f.floor); P += s.precision; R += s.recall; n++;
  if (show) console.log('     ' + s.selected.join(' | '));
  line(s.recall >= floor.recall, s.id + ': every topic a teacher would expect is there', 'missing ' + s.missing.join(', '));
  line(s.precision >= floor.precision && !s.duplicate.length, s.id + ': nothing invented, no dates or rules as topics, nothing twice', [...s.invented, ...s.duplicate].join(' | '));
  line(!s.order.length, s.id + ': order of the class kept, basics first', s.order.join(' | '));
  line(!s.deadlineWrong && !s.goalWrong, s.id + ': test date and goal read right', s.deadlineWrong + ' ' + s.goalWrong);
  if (f.refuse) line(!s.selected.length && !!s.empty, s.id + ': the student is told that there is nothing to plan', s.selected.join(' | '));
  if (f.past) line(s.warnings.some(w => /already passed/.test(w)), s.id + ': a passed test date is pointed out', s.warnings.join(' | '));
  if (f.manyDates) line(s.warnings.some(w => /more than one test date/.test(w)), s.id + ': several test dates are listed instead of guessed', s.warnings.join(' | '));
}
console.log('quality precision ' + (100 * P / n).toFixed(1) + '% recall ' + (100 * R / n).toFixed(1) + '% over ' + n + ' readings of ' + fixtures.length + ' materials');
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
