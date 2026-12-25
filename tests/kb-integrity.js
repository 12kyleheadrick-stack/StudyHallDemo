// Content-quality checks for the hand-written vocabulary/practice library (KB).
// The library is the app's only "knowledge" source, so these are its evaluation:
// structure, duplicates, answer keys, and that every entry is reachable by its topic regex.
// Usage: NODE_PATH=$(npm root -g) node tests/kb-integrity.js [index.html]
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('file://' + path.resolve(process.argv[2] || 'index.html'));
  const kb = await p.evaluate(() => KB.map(e => ({ k: e.k, mod: e.mod, desc: e.desc, re: String(e.re), t: e.t, q: e.q || [], sample: (e.re.source.split('|')[0] || '') })));
  // a plan named after its field must still find the library entries for its topics ("Computer Science" once counted as a lab science and lost every CS entry)
  const lost = await p.evaluate(() => [['Computer Science', 'Recursion'], ['AP Computer Science A', 'Recursion'], ['Computer Science', 'Sorting algorithms'], ['Data Science', 'Recursion'], ['Political Science', 'The Constitution'], ['Biology', 'Mitosis']].filter(([n, t]) => !kbFor({ name: n, topics: [], difficulty: 'Moderate' }, t)).map(x => x.join(' / ')));
  // everyday names (catalog/kb-aliases.js): they find the entry in the right kind of plan and never leak into the wrong one
  const al = await p.evaluate(() => {
    const out = { unresolved: [], missing: [], leaked: [] };
    (window.KB_ALIASES || []).forEach(r => { if (!KB.some(e => e.re.test(r[1]) && e.k !== 'math') && !KB.some(e => e.re.test(r[1]))) out.unresolved.push(r[1]); });
    [['Computer Science', 'Loops'], ['Computer Science', 'Variables'], ['Biology', 'Cells'], ['Biology', 'Proteins'], ['Chemistry', 'Equilibrium'], ['Physics', 'Optics'], ['World History', 'Ancient Rome'], ['Economics', 'Monopoly'], ['Psychology', 'Stress'], ['AP Government', 'The Supreme Court']]
      .forEach(([n, t]) => { if (!kbFor({ name: n, topics: [] }, t)) out.missing.push(n + ' / ' + t); });
    [['Algebra', 'Functions'], ['Algebra', 'Variables'], ['Biology', 'Loops'], ['Chemistry', 'Stress'], ['My study plan', 'Stress on beams'], ['Physics', 'Monopoly']]
      .forEach(([n, t]) => { if (kbFor({ name: n, topics: [] }, t)) out.leaked.push(n + ' / ' + t); });
    return out;
  });
  // answer keys must not be guessable: after the app's own option shuffle the right answer is spread over A-D, never changes text, and is not mostly the longest option
  const shuf = await p.evaluate(() => { const pos = [0, 0, 0, 0, 0, 0], r = { total: 0, longest: 0, changed: 0, pos }; KB.forEach(e => (e.q || []).forEach(q => { const o = shuffleOpts(q, 'zz'); r.total++; if (o.opts[o.ans] !== q[1][q[2]]) r.changed++; if (o.opts.length === q[1].length && o.ans < 6) pos[o.ans]++; const L = o.opts.map(x => String(x).length), mx = Math.max(...L); if (L[o.ans] === mx && L.filter(x => x === mx).length === 1) r.longest++; })); return r; });
  // the same question stem in several entries is shown twice to a student; the count may only go down (21 on 2026-12-14, all with correct answers, so this is a ratchet, not a failure of content)
  const longPct = Math.round(100 * shuf.longest / shuf.total);
  const dupStems = await p.evaluate(() => { const m = {}; KB.forEach(e => (e.q || []).forEach(q => { const s = q[0].trim().toLowerCase(); m[s] = (m[s] || 0) + 1; })); return Object.values(m).filter(n => n > 1).length; });
  await b.close();
  const fails = [];
  if (dupStems > 21) fails.push('duplicate question stems across entries went up to ' + dupStems + ' (limit 21): reword or remove the new repeat');
  if (shuf.changed) fails.push('option shuffle changed the right answer text for ' + shuf.changed + ' questions');
  if (longPct > 25) fails.push('the right answer is the unique longest option in ' + longPct + '% of questions (limit 25, was 51 before the 2026-12-14 length rewrite (now 18)): make new right answers shorter or distractors longer');
  if (shuf.pos[0] / shuf.total > 0.35) fails.push('answer is option A in ' + Math.round(100 * shuf.pos[0] / shuf.total) + '% of questions after shuffle');
  if (al.unresolved.length) fails.push('alias rows point at no library entry: ' + al.unresolved.join('; '));
  if (al.missing.length) fails.push('everyday topic names find nothing: ' + al.missing.join('; '));
  if (al.leaked.length) fails.push('alias leaked into the wrong kind of plan: ' + al.leaked.join('; '));
  if (lost.length) fails.push('plan name hides library entries for: ' + lost.join('; ')); const bad = (m) => fails.push(m);
  if (kb.length < 30) bad('library shrank: ' + kb.length + ' entries');
  kb.forEach((e, i) => {
    const id = `entry ${i} (${e.k}/${e.re})`;
    if (!e.k || !e.mod) bad(id + ' missing kind or module');
    if (e.k !== 'math' && !e.desc) bad(id + ' missing description (only math entries may leave it empty)');
    if (!e.t.length) bad(id + ' has no terms');
    const seen = new Set();
    e.t.forEach(t => {
      if (!Array.isArray(t) || typeof t[0] !== 'string' || t[0].trim().length < 2 || t.slice(1, 3).some(s => typeof s !== 'string' || s.trim().length < 3)) bad(id + ' term needs term, definition and explanation: ' + JSON.stringify(t).slice(0, 60));
      const key = String(t[0]).toLowerCase(); if (seen.has(key)) bad(id + ' duplicate term ' + t[0]); seen.add(key);
      if (String(t[1]).trim().toLowerCase() === key) bad(id + ' definition just repeats the term ' + t[0]);
    });
    e.q.forEach(q => {
      const [text, opts, ans, why] = q;
      if (typeof text !== 'string' || !Array.isArray(opts) || opts.length < 3) bad(id + ' question needs text and 3+ options: ' + String(text).slice(0, 40));
      else {
        if (!Number.isInteger(ans) || ans < 0 || ans >= opts.length) bad(id + ' answer index out of range: ' + text.slice(0, 40));
        if (new Set(opts.map(o => String(o).toLowerCase())).size !== opts.length) bad(id + ' duplicate options: ' + text.slice(0, 40));
        if (typeof why !== 'string' || why.length < 10) bad(id + ' question has no explanation: ' + text.slice(0, 40));
      }
    });
  });
  console.log(`${kb.length} entries, ${kb.reduce((n, e) => n + e.t.length, 0)} terms, ${kb.reduce((n, e) => n + e.q.length, 0)} questions checked`);
  if (fails.length) { fails.forEach(f => console.log('FAIL ' + f)); process.exit(1); }
  console.log('knowledge library checks passed');
})();
