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
/* What went wrong with the last request of a topic, in words. fetchFn is wrapped here, so server/ needs no change and the Worker still tells nobody. */
const HELP = { 401: 'Anthropic does not accept this key. Make a new one in the Console and copy all of it.', 402: 'There is a billing problem in the Console.', 403: 'This key may not do this. Check its workspace in the Console.', 404: 'This key cannot use this model.' };
const words = (s, key) => String(s).split(key).join('[key]').replace(/sk-ant-[\w-]+/g, '[key]').replace(/\s+/g, ' ').slice(0, 400);
/* Every request goes through here. The limit of requests is for the whole account, so while one has to wait, no other starts, and the refused one is sent again afterwards: nothing that was paid for is lost. */
const LONGEST = 900; // seconds. Anthropic asks for more: stop and say so
const gate = (fetchFn, key, say, sleep) => { let pause = Promise.resolve(), over = ''; const stop = seen => { seen.stop = true; over = over || seen.problem; }; return seen => async (url, o) => {
  for (let tries = 1; ; tries++) {
    let p; do { p = pause; await p; } while (p !== pause);
    if (over) { seen.stop = true; seen.problem = 'not sent, because the test had stopped'; return new Response('{}', { status: 499 }); } // costs nothing
    const signal = AbortSignal.timeout(60000); let r; seen.problem = 'the answer was not in the right form'; seen.stop = false; // its own minute for every try, without the waiting
    try { r = await fetchFn(url, { ...o, signal }); } catch (e) { const lost = !signal.aborted; seen.problem = lost ? 'could not reach Anthropic: ' + words([e.message, e.cause && (e.cause.code || e.cause.message)].filter(Boolean).join(', '), key) : 'no answer in 60 seconds'; if (lost) stop(seen); throw e; }
    try {
      const j = await r.clone().json();
      if (r.ok) { if (j.stop_reason !== 'end_turn') seen.problem = 'the AI stopped early (' + j.stop_reason + ')'; }
      else seen.problem = 'HTTP ' + r.status + ' ' + words(((j.error || {}).type || '') + ': ' + ((j.error || {}).message || ''), key);
    } catch { if (!r.ok) seen.problem = 'HTTP ' + r.status; else if (signal.aborted) seen.problem = 'no answer in 60 seconds'; }
    if (r.ok) return r;
    if (HELP[r.status]) seen.problem += '. ' + HELP[r.status];
    if (r.status !== 429) { if (r.status < 500) stop(seen); return r; }
    const wait = Math.max(1, Math.ceil(+(r.headers.get('retry-after') || 20)) || 20);
    if (wait > LONGEST || tries >= 5) { if (wait > LONGEST) seen.problem += '. Anthropic asks to wait ' + Math.ceil(wait / 60) + ' minutes: run the test again then'; stop(seen); return r; }
    say('Too many requests for this account just now. Waiting ' + wait + ' seconds. (' + seen.problem + ')'); pause = Promise.all([pause, sleep(wait)]);
  }
}; };
/* Runs the topics, a few at a time. No set starts unless its highest price still fits. The first topic goes alone, and a problem that every request would have (key, credit, setting, network) stops the run. */
export async function run(key, topics, fetchFn = fetch, at = 6, say = console.log, sleep = s => new Promise(r => setTimeout(r, s * 1000))) {
  let spent = 0, held = 0, next = 0, stopped = ''; const rows = [], watched = gate(fetchFn, key, say, sleep);
  const one = async () => {
    const t = topics[next], ask = practiceAsk(t), worst = practiceWorst(ask); if (spent + held + worst > STOP) return false; next++; held += worst; const t0 = Date.now(), seen = {};
    const r = await writePractice({ ANTHROPIC_API_KEY: key }, ask, watched(seen)); held -= worst; spent += r.cost;
    const failed = !r.ok && !r.empty; if (failed && seen.stop) stopped = stopped || seen.problem;
    rows.push({ ...t, ok: r.ok, cost: r.cost, seconds: Math.round((Date.now() - t0) / 1000), ...(failed ? { problem: seen.problem } : {}), ...(r.counts || {}), questions: r.questions || [], dropped: r.dropped || [], unused: r.unused || [] }); // dropped: the second pass did not agree. unused: it did, but the set was too small, or already full
    say(rows.length + '/' + topics.length + '  ' + t.topic + ': ' + (r.ok ? r.questions.length + ' questions kept of ' + r.counts.written : r.empty ? 'no reliable set' : 'request failed, ' + seen.problem) + ', $' + (r.cost / 1e6).toFixed(4));
    return true;
  };
  const worker = async () => { while (next < topics.length && !stopped && await one()); };
  if (topics.length) await one(); // the first topic alone
  await Promise.all(Array.from({ length: at }, worker)); return { spentUsd: spent / 1e6, stopped, sets: rows.filter(r => r.ok).length, tried: rows.length, skipped: topics.length - rows.length, of: topics.length, kept: rows.reduce((n, r) => n + r.questions.length, 0), rows };
}
/* The key as pasted, without what a terminal can add around it (paste marks, Ctrl+V, quotes, spaces), and what is wrong with it. The key itself is never in the text. */
export function readKey(raw) {
  const key = String(raw).replace(/\u001b\[20[01]~/g, '').replace(/[^\x21-\x7e]/g, '').replace(/^["']+|["']+$/g, ''), parts = key.split('sk-ant-').length - 1;
  const wrong = !key ? 'Nothing was pasted. Copy the key again, then right-click in this window to paste it.' : parts > 1 ? 'The key was pasted ' + parts + ' times. Paste it once.' : !key.startsWith('sk-ant-') ? 'This is not an Anthropic key: it has to begin with sk-ant-. What arrived has ' + key.length + ' characters.' : key.startsWith('sk-ant-admin') ? 'This is an admin key. Make a normal API key in the Console.' : key.length < 60 ? 'Only a part of the key arrived (' + key.length + ' characters). Use the copy button in the Console when the key is made.' : '';
  return { key, wrong };
}
const hidden = question => new Promise(done => { const i = process.stdin; process.stdout.write(question); let s = ''; i.setRawMode(true); i.resume(); i.setEncoding('utf8'); i.on('data', d => { for (const c of d) { if (c === '\r' || c === '\n') { i.setRawMode(false); i.pause(); process.stdout.write('\n'); return done(s.trim()); } if (c === '\u0003') process.exit(1); s = c === '\u007f' || c === '\b' ? s.slice(0, -1) : s + c; } }); });
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : d; }, out = arg('out', 'practice-accuracy.json');
  if (!process.env.ANTHROPIC_API_KEY && !process.stdin.isTTY) { console.error('Run this in a terminal window, so it can ask for the key.'); process.exit(1); }
  const own = process.env.ANTHROPIC_API_KEY; if (own) console.log('Using the key in ANTHROPIC_API_KEY on this computer.');
  const { key, wrong } = readKey(own || await hidden('Paste the Anthropic API key (it stays hidden) and press Enter: ')); if (wrong) { console.error(wrong); process.exit(1); }
  console.log('Key received (' + key.length + ' characters). Trying one topic first.');
  const r = await run(key, TOPICS.slice(0, +arg('topics', 60))); writeFileSync(out, JSON.stringify(r, null, 1));
  if (r.stopped) console.log('\nStopped, because every other request would fail too: ' + r.stopped);
  console.log('\nSpent $' + r.spentUsd.toFixed(3) + ' at most. ' + r.sets + ' of ' + r.tried + ' topics tried got a set, ' + (r.skipped ? r.skipped + ' were not tried, ' : '') + r.kept + ' questions. Saved in ' + out);
  if (r.stopped) process.exitCode = 1;
}
