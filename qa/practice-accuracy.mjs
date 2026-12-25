// Accuracy test of AI practice (server/practice.js) with the real AI: 60 topics, the same two requests the Worker makes. Approved by Kyle on 2026-12-25 for under $1.
// Usage: node qa/practice-accuracy.mjs [--topics 60] [--out practice-accuracy.json]     It asks for the Anthropic API key and does not show, save or send it anywhere but to Anthropic.
// It stops before the total could pass $0.90. The result file holds the questions, for checking by hand. Nothing about students is in it.
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { practiceAsk, practiceWorst, writePractice } from '../server/practice.js';
export const STOP = 900000; // millionths of a dollar
export const TOPICS = Object.entries({
  Mathematics: ['Synthetic division', 'Systems of three linear equations', 'Completing the square', 'Law of cosines', 'Matrix multiplication', 'Eigenvalues of 2 by 2 matrices', 'Conditional probability and Bayes theorem', 'Binomial distribution', 'Integration by parts', 'Modular arithmetic', 'Geometric series', 'Confidence intervals'],
  Science: ['Limiting reactants', 'Buffer solutions', 'Hess’s law', 'Projectile motion', 'Torque and rotational equilibrium', 'Series and parallel circuits', 'Hardy-Weinberg equilibrium', 'Meiosis and nondisjunction', 'Action potentials', 'Radioactive half-life', 'Plate boundaries', 'Stellar life cycles'],
  'History and civics': ['Causes of World War I', 'The Meiji Restoration', 'The Peace of Westphalia', 'Reconstruction after the Civil War', 'The Haitian Revolution', 'Federalism in the US Constitution', 'Marbury v. Madison', 'Decolonization of Africa', 'The Silk Road', 'The New Deal', 'Checks and balances', 'The Congress of Vienna'],
  'Economics and business': ['Price elasticity of demand', 'Comparative advantage', 'Money multiplier', 'Nominal and real GDP', 'Monopoly pricing', 'Double-entry bookkeeping', 'Straight-line depreciation', 'Net present value', 'Nash equilibrium', 'Consumer and producer surplus', 'Break-even analysis', 'Externalities and Pigouvian taxes'],
  'Programming and skills': ['Java inheritance and polymorphism', 'Java string immutability', 'Python list comprehensions', 'Recursion', 'Big O notation', 'SQL joins', 'Binary search', 'JavaScript closures', 'Two’s complement', 'Reading guitar tablature', 'Spanish preterite and imperfect', 'Logical fallacies']
}).flatMap(([course, list]) => list.map((topic, i) => ({ topic, course, level: ['Easy', 'Moderate', 'Hard'][i % 3] })));
/* Runs the topics, a few at a time. No set starts unless its highest price still fits. */
export async function run(key, topics, fetchFn = fetch, at = 6, say = console.log) {
  let spent = 0, held = 0, next = 0; const rows = [];
  const worker = async () => { while (next < topics.length) {
    const t = topics[next], ask = practiceAsk(t), worst = practiceWorst(ask); if (spent + held + worst > STOP) return; next++; held += worst; const t0 = Date.now();
    const r = await writePractice({ ANTHROPIC_API_KEY: key }, ask, fetchFn); held -= worst; spent += r.cost;
    rows.push({ ...t, ok: r.ok, cost: r.cost, seconds: Math.round((Date.now() - t0) / 1000), ...(r.counts || {}), questions: r.questions || [], dropped: r.dropped || [], unused: r.unused || [] }); // dropped: the second pass did not agree. unused: it did, but the set was too small, or already full
    say(rows.length + '/' + topics.length + '  ' + t.topic + ': ' + (r.ok ? r.questions.length + ' questions kept of ' + r.counts.written : r.empty ? 'no reliable set' : 'request failed') + ', $' + (r.cost / 1e6).toFixed(4));
  } };
  await Promise.all(Array.from({ length: at }, worker)); return { spentUsd: spent / 1e6, sets: rows.filter(r => r.ok).length, tried: rows.length, skipped: topics.length - rows.length, of: topics.length, kept: rows.reduce((n, r) => n + r.questions.length, 0), rows };
}
const hidden = question => new Promise(done => { const i = process.stdin; process.stdout.write(question); let s = ''; i.setRawMode(true); i.resume(); i.setEncoding('utf8'); i.on('data', d => { for (const c of d) { if (c === '\r' || c === '\n') { i.setRawMode(false); i.pause(); process.stdout.write('\n'); return done(s.trim()); } if (c === '\u0003') process.exit(1); s = c === '\u007f' || c === '\b' ? s.slice(0, -1) : s + c; } }); });
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : d; }, out = arg('out', 'practice-accuracy.json');
  if (!process.env.ANTHROPIC_API_KEY && !process.stdin.isTTY) { console.error('Run this in a terminal window, so it can ask for the key.'); process.exit(1); }
  const key = process.env.ANTHROPIC_API_KEY || await hidden('Paste the Anthropic API key (it stays hidden) and press Enter: ');
  const r = await run(key, TOPICS.slice(0, +arg('topics', 60))); writeFileSync(out, JSON.stringify(r, null, 1));
  console.log('\nSpent $' + r.spentUsd.toFixed(3) + '. ' + r.sets + ' of ' + r.tried + ' topics tried got a set, ' + (r.skipped ? r.skipped + ' were skipped to stay under the limit, ' : '') + r.kept + ' questions. Saved in ' + out);
}
