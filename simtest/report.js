#!/usr/bin/env node
'use strict';
// Daily report. Usage: node simtest/report.js [--date YYYY-MM-DD] [--data simtest/data]
// Reads data/runs/<date>T*/ (hourly runs) and data/reports/*.json (earlier days) and writes
// data/reports/<date>.md + <date>.json. Default date = today in America/New_York.
const fs = require('fs'), path = require('path');
const { K, DEFAULT } = require('./knowledge');
const { review } = require('./reviewers');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const date = arg('date', new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date()));
const data = path.resolve(arg('data', path.join(__dirname, 'data')));
const runsDir = path.join(data, 'runs'), repDir = path.join(data, 'reports'); fs.mkdirSync(repDir, { recursive: true });
const rd = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const runs = (fs.existsSync(runsDir) ? fs.readdirSync(runsDir).filter(d => d.startsWith(date + 'T')).sort() : []).map(d => { const dir = path.join(runsDir, d); const run = fs.existsSync(path.join(dir, 'run.json')) ? rd(path.join(dir, 'run.json')) : null; const status = fs.existsSync(path.join(dir, 'status.json')) ? rd(path.join(dir, 'status.json')) : null; return { dir: d, run, status }; });
const good = runs.filter(r => r.run);
const traces = good.flatMap(r => r.run.traces.map(t => ({ ...t, runDir: r.dir })));
const attempted = runs.reduce((a, r) => a + (r.status ? r.status.attempted : (r.run ? r.run.count : 0)), 0);
const completedN = traces.filter(t => !t.incomplete).length;
const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
const pct = (n, d) => d ? Math.round(100 * n / d) + '%' : 'n/a';
const norm = t => t.replace(/\b(Rosa|[A-Z][a-z]+)'s\b/g, 'the student\'s').replace(/\d+/g, '#').replace(/"[^"]*"/g, m => m).slice(0, 70);

// ---- group findings by issue key
const groups = {};
for (const t of traces) for (const f of t.findings) {
  const key = f.kind + '|' + (f.kind === 'cannot-find' ? (f.text.match(/"([^"]+)"/) || [])[1] : f.kind === 'step-failed' || f.kind === 'click-failed' ? norm(f.text.replace(/^While trying to /, '')) : f.area || '');
  const g = groups[key] = groups[key] || { key, kind: f.kind, sev: f.sev, area: f.area, text: f.text, count: 0, personas: new Set(), types: 0, typeSet: new Set(), devices: new Set(), sessions: [] };
  g.count++; g.personas.add(t.persona.name); g.typeSet.add(t.persona.key); g.devices.add(t.device); g.sessions.push(t.persona.id);
}
const G = Object.values(groups); G.forEach(g => g.types = g.typeSet.size);
const info = g => K[g.kind] || DEFAULT;
const N = traces.length;
function priority(g) {
  const b = info(g).base; const multi = g.types >= 2 || g.count >= 3;
  if (info(g).layer === 'env') return 'P3';
  if (b === 'P0') return 'P0';
  if (b === 'P1') return 'P1';
  if (g.kind === 'cannot-find') return multi ? 'P1' : 'P2';
  if (b === 'P2') return g.types >= 3 ? 'P1' : multi ? 'P2' : 'P3';
  return multi ? 'P2' : 'P3';
}
G.forEach(g => g.p = priority(g));
const order = { P0: 0, P1: 1, P2: 2, P3: 3 };
G.sort((a, b) => order[a.p] - order[b.p] || b.types - a.types || b.count - a.count);

// ---- compare with earlier days
const prev = fs.existsSync(repDir) ? fs.readdirSync(repDir).filter(f => /^\d{4}-\d\d-\d\d\.json$/.test(f) && f < date + '.json').sort() : [];
const prevData = prev.map(f => rd(path.join(repDir, f)));
const last = prevData[prevData.length - 1];
const trend = g => { if (!last) return 'new (no earlier day)'; const p = (last.issues || []).find(i => i.key === g.key); if (!p) return 'NEW today'; const d = g.count / Math.max(N, 1) - p.count / Math.max(last.sessions, 1); return d > 0.05 ? `worse (${p.count}/${last.sessions} -> ${g.count}/${N})` : d < -0.05 ? `improving (${p.count}/${last.sessions} -> ${g.count}/${N})` : `unchanged (${p.count}/${last.sessions} -> ${g.count}/${N})`; };
const streak = g => { let n = 1; for (let i = prevData.length - 1; i >= 0; i--) { if ((prevData[i].issues || []).some(x => x.key === g.key)) n++; else break; } return n; };

// ---- features and likes
const feat = {}; for (const t of traces) for (const s of t.steps) { const x = feat[s.name] = feat[s.name] || { n: 0, ok: 0, ms: 0, clicks: 0, friction: 0 }; x.n++; x.ok += s.ok ? 1 : 0; x.ms += s.ms; x.clicks += s.clicks; x.friction += s.newFindings ? 1 : 0; }
const liked = {}; for (const t of traces) if (t.review && t.review.favoriteFeature) liked[t.review.favoriteFeature] = (liked[t.review.favoriteFeature] || 0) + 1;
const disliked = {}; for (const g of G) if (g.sev !== 'idea') disliked[info(g).area] = (disliked[info(g).area] || 0) + g.count;
const byType = {}; for (const t of traces) { const x = byType[t.persona.label] = byType[t.persona.label] || { n: 0, r: 0 }; x.n++; x.r += t.review.rating; }
const rev = review(traces, G);
const fmt = n => n.toFixed(1);
const ratingAvg = avg(traces.filter(t => !t.incomplete).map(t => t.review.rating));
const yDist = [1, 2, 3, 4, 5].map(r => `${r}★: ${traces.filter(t => t.review.rating === r && !t.incomplete).length}`).join('  ');

const L = [];
const NYT = 'America/New_York';
L.push(`# StudyMeadow simulated-user report — ${date}`, '',
  '> **All opinions below are AI-generated simulated feedback from scripted students driving the real app in a browser. They are not real student reviews and must not be used as testimonials.**', '',
  `**Testing period:** ${date}, ${good.length ? good[0].dir.split('T')[1] + ':00 to ' + good[good.length - 1].dir.split('T')[1] + ':59' : 'no runs'} (${NYT}). Hourly runs recorded: ${runs.length}${runs.some(r => !r.run) ? `, of which ${runs.filter(r => !r.run).length} produced no results` : ''}.`);
if (!traces.length) { L.push('', '**No simulated sessions were recorded for this day.** Check the hourly workflow (see SIMULATED_USER_TESTING.md, Troubleshooting).'); }
L.push('', '## 1. Summary numbers',
  `- Simulated students who attempted testing: **${attempted}** (${new Set(traces.map(t => t.persona.id)).size} distinct identities)`,
  `- Completed their session: **${completedN}** (${pct(completedN, attempted)}); gave up part-way: ${traces.filter(t => t.gaveUp).length}; crashed/timed out: ${traces.filter(t => t.incomplete).length}`,
  `- Average simulated rating: **${fmt(ratingAvg)} / 5** (${yDist})`,
  `- Runs by status: ${['complete', 'partial', 'failed'].map(s => `${s} ${runs.filter(r => r.status && r.status.status === s).length}`).join(', ')}; missing ${runs.filter(r => !r.status).length}`,
  `- Devices: ${Object.entries(traces.reduce((a, t) => (a[t.device] = (a[t.device] || 0) + 1, a), {})).map(([k, v]) => `${k} ${v}`).join(', ') || 'n/a'}`);

L.push('', '## 2. Top five changes recommended next', '_Ordered by priority, then by how many different student types hit the issue._');
G.filter(g => g.sev !== 'idea').slice(0, 5).forEach((g, i) => L.push(`${i + 1}. **[${g.p}] ${info(g).title}** — ${info(g).fix} _(seen in ${g.count} sessions, ${g.types} student types; ${info(g).layer === 'bug' ? 'confirmed technical bug' : 'observed friction, still needs validation'})_`));
if (!G.length) L.push('_No issues recorded._');

L.push('', '## 3. Features tested', '| Feature / step | Sessions | Completed | Hit friction | Avg time | Avg actions |', '|---|---|---|---|---|---|');
Object.entries(feat).forEach(([k, v]) => L.push(`| ${k} | ${v.n} | ${pct(v.ok, v.n)} | ${pct(v.friction, v.n)} | ${(v.ms / v.n / 1000).toFixed(1)}s | ${(v.clicks / v.n).toFixed(1)} |`));
L.push('', '_Not exercised by any scripted student today: video links (only opened as search links), module-level reordering, and import. Absence of complaints there is not evidence they work._');

L.push('', '## 4. Most liked and most disliked');
L.push('**Most liked (favorite feature named in simulated reviews):** ' + (Object.entries(liked).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => `${k} (${v})`).join(', ') || 'none recorded'));
L.push('', '**Most disliked areas (issue count):** ' + (Object.entries(disliked).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => `${k} (${v})`).join(', ') || 'none recorded'));

L.push('', '## 5. Confirmed technical bugs (observed in real browser sessions)');
const bugs = G.filter(g => info(g).layer === 'bug');
if (!bugs.length) L.push('None observed today.'); else bugs.forEach(g => L.push(`- **[${g.p}] ${info(g).title}** in *${g.area}*. ${g.count} session(s). Example: ${g.text} _Evidence: ${g.sessions.slice(0, 3).join(', ')}_`));

L.push('', '## 6. Observed friction (real interaction evidence, interpretation may vary)');
const ux = G.filter(g => info(g).layer === 'ux'); if (!ux.length) L.push('None observed today.'); else ux.slice(0, 12).forEach(g => L.push(`- ${info(g).title} — ${g.count}x across ${g.types} student type(s) on ${[...g.devices].join('/')}. ${g.text}`));

const envs = G.filter(g => info(g).layer === 'env'); if (envs.length) { L.push('', '### Test-environment notes (not counted as app bugs)'); envs.forEach(g => L.push(`- ${info(g).title}: ${g.count} session(s). ${info(g).why}`)); }
L.push('', '## 7. Simulated opinions and preferences (AI-generated, unvalidated)');
const op = G.filter(g => info(g).layer === 'opinion'); if (!op.length) L.push('None today.'); else op.forEach(g => L.push(`- ${info(g).title} — ${g.count} session(s). ${info(g).why}`));

L.push('', '## 8. Notable simulated reviews', '_AI-generated simulated feedback._', '');
const sorted = [...traces].filter(t => !t.incomplete).sort((a, b) => a.review.rating - b.review.rating);
for (const t of [...sorted.slice(0, 3), ...sorted.slice(-2)].filter((t, i, a) => a.indexOf(t) === i)) L.push(`**${t.persona.name} (${t.persona.age}), ${t.persona.label}, ${t.device}, ${t.review.short}**`, `> Biggest frustration: ${t.review.biggestFrustration || 'none'}  `, `> Favorite feature: ${t.review.favoriteFeature || 'none noted'} · Would continue: ${t.review.wouldContinue} · Full 12-question review: \`runs/${t.runDir}/sessions/${t.persona.id}.json\``, '');
L.push('### Ratings by student type', '| Student type | Sessions | Avg rating |', '|---|---|---|');
Object.entries(byType).sort((a, b) => a[1].r / a[1].n - b[1].r / b[1].n).forEach(([k, v]) => L.push(`| ${k} | ${v.n} | ${fmt(v.r / v.n)} |`));
const split = Object.entries(byType).filter(([, v]) => v.r / v.n >= 4); const low = Object.entries(byType).filter(([, v]) => v.r / v.n <= 3);
if (split.length && low.length) L.push('', `**Conflicting experiences:** ${split.map(x => x[0]).slice(0, 3).join('; ')} rated it well, while ${low.map(x => x[0]).slice(0, 3).join('; ')} did not.`);

L.push('', '## 9. Recurring issues and patterns', '_Each issue: what, who, how many, why it matters, which area, a suggested solution, and how it is trending against yesterday._', '');
G.filter(g => g.sev !== 'idea' || g.count > 1).slice(0, 15).forEach(g => L.push(`- **${info(g).title}** (${g.p}) · Area: ${info(g).area} · Mentioned by ${g.count}/${N} sessions (${g.types} types: ${[...g.typeSet].slice(0, 4).join(', ')}; students: ${[...g.personas].slice(0, 4).join(', ')}) · Why it matters: ${info(g).why} · Suggested: ${info(g).fix} · Trend: ${trend(g)}${streak(g) > 1 ? ` · seen ${streak(g)} days running` : ''}`));

L.push('', '## 10. Product reviewers\' interpretation', '_Three simulated reviewers, AI-generated, based only on the evidence above. Interpretation, not fact._', '');
for (const r of rev.reviewers) L.push(`**${r.reviewer}** (${r.lens})`, ...r.points.map(p => `- ${p}`), '');
L.push(`**Combined:** ${rev.combined}`);

L.push('', '## 11. Small improvements worth making (effort S, low risk)');
const small = G.filter(g => /^S/.test(info(g).effort) && info(g).risk.startsWith('Low')); small.slice(0, 8).forEach(g => L.push(`- ${info(g).fix} (${info(g).title}; ${g.p})`)); if (!small.length) L.push('None.');
L.push('', '## 12. Larger improvements worth considering (effort M/L or higher risk)');
const big = G.filter(g => !/^S/.test(info(g).effort) || !info(g).risk.startsWith('Low')); big.slice(0, 6).forEach(g => L.push(`- ${info(g).fix} (${info(g).title}; effort ${info(g).effort}; risk: ${info(g).risk})`)); if (!big.length) L.push('None.');
L.push('', '## 13. New feature suggestions (held to the anti-bloat rules)', 'This system recommends improving existing features first. Anything below is a candidate that still needs validation, and each was checked for whether it would add menus, settings or duplicates.', '');
const feats = G.filter(g => ['todo-first', 'procrastination', 'abandon', 'no-deadline', 'no-hours'].includes(g.kind)); feats.forEach(g => L.push(`- ${info(g).fix} — ${info(g).title}. Complexity risk: ${info(g).risk}. Needs validation: ${g.types < 2 ? 'yes, single student type' : 'moderate'}.`)); if (!feats.length) L.push('None proposed today.');

L.push('', '## 14. Prioritized improvement list');
for (const P of ['P0', 'P1', 'P2', 'P3']) {
  const t = { P0: 'Critical', P1: 'High', P2: 'Medium', P3: 'Low / optional' }[P]; const items = G.filter(g => g.p === P);
  L.push('', `### ${P} — ${t}`); if (!items.length) { L.push('_None._'); continue; }
  items.slice(0, 10).forEach(g => L.push(`**${info(g).title}**`, `1. What should change: ${info(g).fix}`, `2. Why: ${info(g).why}`, `3. Who benefits: ${[...g.typeSet].join(', ')}`, `4. Frequency: ${g.count}/${N} sessions (${pct(g.count, N)}), ${g.types} student type(s)`, `5. Difficulty: ${info(g).effort}`, `6. Expected benefit: ${info(g).benefit}`, `7. Complexity / side-effect risk: ${info(g).risk}`, `8. Evidence level: ${info(g).layer === 'bug' ? 'confirmed technical bug' : info(g).layer === 'ux' ? 'observed friction' : 'simulated opinion, needs validation'}`, ''));
}

L.push('', '## 15. Comparison with previous days');
if (!prevData.length) L.push('This is the first recorded day; trends start tomorrow.'); else {
  L.push(`| Day | Sessions | Avg rating | P0 | P1 | Bugs |`, '|---|---|---|---|---|---|');
  [...prevData.slice(-6), { date, sessions: N, avgRating: ratingAvg, counts: { P0: G.filter(g => g.p === 'P0').length, P1: G.filter(g => g.p === 'P1').length }, bugCount: bugs.length }].forEach(d => L.push(`| ${d.date} | ${d.sessions} | ${fmt(d.avgRating)} | ${d.counts.P0} | ${d.counts.P1} | ${d.bugCount} |`));
  const fixed = (last.issues || []).filter(i => !G.some(g => g.key === i.key)).slice(0, 5); if (fixed.length) L.push('', 'No longer seen since the last report: ' + fixed.map(i => i.title).join('; '));
}
L.push('', '---', '_How to read this: bugs are things a script observed failing. Friction is what a scripted student could not do or find. Opinions are simulated preferences. Reviewer interpretation is a lens, not evidence. Nothing here changes the app; you decide what to build._');
fs.writeFileSync(path.join(repDir, date + '.md'), L.join('\n'));
fs.writeFileSync(path.join(repDir, date + '.json'), JSON.stringify({ date, sessions: N, attempted, avgRating: ratingAvg, bugCount: bugs.length, counts: { P0: G.filter(g => g.p === 'P0').length, P1: G.filter(g => g.p === 'P1').length, P2: G.filter(g => g.p === 'P2').length, P3: G.filter(g => g.p === 'P3').length }, issues: G.map(g => ({ key: g.key, kind: g.kind, title: info(g).title, p: g.p, count: g.count, types: g.types })) }, null, 1));
console.log(`Report written: ${path.join(repDir, date + '.md')} (${N} sessions)`);
