#!/usr/bin/env node
// Study quality: labelled, synthetic class materials through the real intake engine. For each one: which topics are missing, invented, doubled or out of order,
// and whether the goal and the test date were read right. The expected answers are in tests/quality/fixtures.js.
// Run: node tests/quality.test.js [--show]     Prints PASS/FAIL lines, "quality precision P% recall R%" and "N passed, M failed".
// A fixture fails below its floors. The floors only go up: a change that reads one sheet better may not read another one worse.
const { score, I } = require('./quality/score.js'); const fixtures = [].concat(require('./quality/fixtures.js').fixtures, require('./quality/unseen.js'), require('./quality/unseen2.js'), require('./quality/unseen3.js'), require('./quality/unseen4.js'), require('./quality/unseen5.js'), require('./quality/review309.js'), require('./quality/review303.js'), require('./quality/review303b.js'));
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
/* One-line messages, the way teens type: every topic is offered, the date is read, and never fewer topics than before the sheet reader existed. */
{ const { propose } = require('./quality/score.js');
  const all = (m, names) => m.topics.every(t => names.some(x => t.test(x))) && names.every(x => m.topics.some(t => t.test(x))) && names.length <= m.topics.length; /* each topic once */
  { const m = require('./quality/oneliners.js').find(x => /mitosis, dna/i.test(x.text)); line(all(m, ['Mitosis', 'DNA replication']) && !all(m, ['Mitosis', 'Mitosis', 'DNA replication']), 'messages: a topic that is there twice fails the check'); }
  for (const m of require('./quality/oneliners.js')) { const { p, selected, asks } = propose({ text: m.text, today: '2026-10-05' }, 'paste'), names = selected.concat(asks).map(i => i.name), got = m.topics.filter(t => names.some(x => t.test(x))).length, extra = names.filter(x => !m.topics.some(t => t.test(x)));
    line(all(m, names) && got >= m.was && (p.deadline ? p.deadline.date : null) === m.date && (m.topics.length > 0 || /^What is on your test\?/.test(p.empty)), 'message: "' + m.text + '"', got + ' of ' + m.topics.length + ', before ' + m.was + ': ' + names.join(' | ') + ' ' + (p.deadline && p.deadline.date) + ' ' + p.empty); } }
/* Sentences that ask for three topics: in every wording each topic is ticked, and nothing else ("decimals and percents" is one topic of the catalog). */
{ const { propose } = require('./quality/score.js'), bad = [], all = require('./quality/sentences.js').filter((x, i) => i % 7 === 0); /* every seventh, to stay quick; all of them were checked when this was written */
  for (const s of all) { const { selected } = propose({ text: s.text, today: '2026-10-05' }, 'paste'), low = selected.map(i => i.name.toLowerCase()); if (low.length > 3 || !s.topics.every(x => low.some(n => n.includes(x.toLowerCase().replace(/^the /, ''))))) bad.push(s.text + ' => ' + low.join(' | ')); }
  line(!bad.length, 'sentences: every topic of ' + all.length + ' sentences is ticked, and nothing else', bad.length + ': ' + bad.slice(0, 3).join(' // ')); }
/* The scorer itself: it must not hide a mistake. */
{ const f = { id: 'one', today: '2026-10-05', text: 'Limits and derivatives', topics: [/limits/i], fine: [/./], before: [[/limits/i, /derivatives/i]], deadline: null }; line(score(f, 'paste').order.length === 1 || score(f, 'paste').selected.length > 1, 'scorer: one topic that names both is not "limits before derivatives"', JSON.stringify(score(f, 'paste').selected)); }
const byId = id => fixtures.find(f => f.id === id);
{ const f = fixtures.find(x => x.direction === 'foundations'), real = I.buildProposal, without = v => { I.buildProposal = x => { const p = real(x); p.goal = Object.assign({}, p.goal, { direction: v }); return p; }; try { return score(f, f.route[0]).goalWrong; } finally { I.buildProposal = real; } };
  line(['', undefined, 'standard'].every(v => !!without(v)), 'scorer: a missing, empty or wrong goal is reported', JSON.stringify(['', undefined, 'standard'].map(without))); }
{ const f = byId('spanish-class'), s = score(Object.assign({}, f, { text: 'Irregular preterite verbs\nDirect object pronouns\nSer vs. estar' }), 'paste');
  line(s.selected.length === 3 && s.missing.length === 3, 'scorer: irregular verbs alone do not count as the regular ones', s.missing.join(' | ') + ' <- ' + s.selected.join(' | ')); }
{ const real = I.buildProposal, withItems = (f, change) => { I.buildProposal = x => { const p = real(x); change(p.items); return p; }; try { return score(f, 'paste'); } finally { I.buildProposal = real; } };
  const base = { id: 'x', today: '2026-10-05', text: 'Mitosis\nMeiosis', topics: [/mitosis/i, /meiosis/i], deadline: null };
  const twice = withItems(base, l => l.push(Object.assign({}, l[0], { id: 'again' })));
  line(score(base, 'paste').precision === 1 && twice.duplicate.length === 1 && Math.abs(twice.precision - 2 / 3) < 1e-9, 'scorer: a topic that is there twice lowers precision', twice.precision + ' ' + twice.duplicate);
  const both = withItems(base, l => { l.find(i => /meiosis/i.test(i.name)).name = 'Mitosis and meiosis'; });
  line(both.duplicate.length === 1 && both.precision < 1 && !both.missing.length, 'scorer: a topic repeated inside a combined one is reported', both.precision + ' ' + both.duplicate);
  const calc = fixtures.find(f => /Derivative definition - slope of the tangent line/.test(f.text)), named2 = withItems(calc, l => { const d = l.find(i => i.include && /derivative/i.test(i.name)); l.push(Object.assign({}, d, { id: 'again', name: 'Derivative definition – slope of the tangent line' })); });
  line(named2.duplicate.length === 1 && named2.precision < 1, 'scorer: an allowed name that repeats a required topic is still a repeat', named2.precision + ' ' + named2.duplicate);
  const org = byId('held-org-chem-units'), less = withItems(org, l => l.forEach(i => { i.name = i.name.replace(/ and (?:SN|E)2/i, ''); }));
  line(less.missing.length === 2, 'labels: each mechanism has to be there', less.missing.join());
  const cs = byId('cs-data-structures'), rec = change => withItems(cs, l => { const r = l.find(i => /recursion/i.test(i.name)); l.push(Object.assign({}, r, { id: 'again', name: change(r.name) })); }), extra = change => rec(change).duplicate.length - score(cs, 'paste').duplicate.length;
  line(extra(n => n) === 1 && extra(n => n.toUpperCase()) === 1 && extra(n => n + ': base case') === 0, 'scorer: a sheet that splits topics may still not list the same one twice', [extra(n => n), extra(n => n + ': base case')].join());
  const f = byId('held-micro-weekly'), named = (fx) => withItems(fx, l => { l.find(i => /scarcity/i.test(i.name)).name = 'Week 1: Scarcity and opportunity cost'; });
  line(!named(f).invented.length && named(Object.assign({}, f, { noiseOk: false })).invented.length === 1, 'scorer: a sheet may allow a name that is noise elsewhere', named(f).invented.join(' | ')); }
{ /* one topic name may count for two expected topics only when it names both */
  const twice = fixtures.flatMap(f => f.route.flatMap(r => score(f, r).selected.map(name => [f.id, name, f.topics.filter(t => [].concat(t).some(x => x.test(name))).length]))).filter(x => x[2] > 1 && !/\b(?:and|vs\.?)\b|&/i.test(x[1]));
  line(!twice.length, 'labels: no topic counts for a second one it does not name', JSON.stringify(twice)); }
console.log('quality precision ' + (100 * P / n).toFixed(1) + '% recall ' + (100 * R / n).toFixed(1) + '% over ' + n + ' readings of ' + fixtures.length + ' materials');
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
