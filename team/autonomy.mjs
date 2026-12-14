#!/usr/bin/env node
// Autonomous Development Mode: state, usage-aware planner, findings/debate, research notes, dashboard, final report.
// Built on the team ledger (team/ledger.mjs). Zero dependencies, $0, no network, no AI calls: it is bookkeeping and rules.
// A Claude session does the thinking and the coding; this script keeps the facts honest (what fits, what is allowed, what was done).
// Usage: node team/autonomy.mjs help
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadAll, create, setField } from './ledger.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = process.env.TEAM_DIR || HERE;
const DIR = path.join(ROOT, 'autonomy');
const F = { state: path.join(DIR, 'state.json'), findings: path.join(DIR, 'findings.json'), research: path.join(DIR, 'research.json'), roadmap: path.join(DIR, 'ROADMAP.md'), dash: path.join(DIR, 'dashboard.html'), reports: path.join(DIR, 'reports'), decisions: path.join(ROOT, '..', 'DECISIONS.md') };
export const now = () => (process.env.AUTONOMY_NOW ? new Date(process.env.AUTONOMY_NOW) : new Date());
const die = m => { console.error('ERROR: ' + m); process.exit(1); };
const MIN = 60000;

// ---- constants (planning ESTIMATES, not measurements: a session cannot read the real usage meter) -----------------------
export const LEVELS = ['supervised', 'balanced', 'high'];
export const TIER_COST = { S: { pct: 3, min: 20 }, M: { pct: 10, min: 60 }, L: { pct: 25, min: 180 } }; // share of one 5-hour window and wall minutes
export const RESERVE_PCT = 15;   // always keep this much for coordination, QA review and the final report
export const STOP_MARGIN_MIN = 20; // checkpoint + final report time kept before the stop time
export const DASH_EVERY_MIN = 15;
export const ROLES = ['lead', 'product-strategist', 'system-architect', 'ai-quality-evaluator', 'ux-engineer', 'performance-cost-engineer', 'security-reliability-engineer', 'prompt-engineer', 'researcher', 'qa-reviewer', 'knowledge-keeper', 'team-optimizer', 'developer'];
export const KINDS = ['bug', 'security', 'data_integrity', 'feature', 'improvement', 'ux', 'performance', 'debt', 'automation', 'content', 'research'];
// Anything in these categories needs Kyle's yes at every autonomy level. An agent cannot talk its way past this list.
export const HARD = ['money', 'delete_feature', 'saved_data', 'data_exposure', 'irreversible', 'out_of_scope', 'security_sensitive'];

// ---- state ---------------------------------------------------------------------------------------------------------------
export const blank = () => ({ status: 'inactive', session: '', started: '', stop_at: '', autonomy: 'balanced', usage: null, objective: '', active_task: '', plan: '', next_steps: [], known_issues: [], agents_active: [], decisions: [], test_results: [], activity: [], triggers: [], checkpoints: 0, last_checkpoint: '', last_dashboard: '', last_report: '' });
export function load() { try { return { ...blank(), ...JSON.parse(fs.readFileSync(F.state, 'utf8')) }; } catch { return blank(); } }
export function save(s) { fs.mkdirSync(DIR, { recursive: true }); const t = F.state + '.tmp'; fs.writeFileSync(t, JSON.stringify(s, null, 2) + '\n'); fs.renameSync(t, F.state); }
const readJ = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
const writeJ = (f, v) => { fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(f, JSON.stringify(v, null, 2) + '\n'); };
export function log(s, type, text, role = 'lead') { s.activity.push({ at: now().toISOString(), type, role, text: String(text).slice(0, 300) }); if (s.activity.length > 300) s.activity.splice(0, s.activity.length - 300); }
const isoMin = d => d.toISOString().slice(0, 16).replace('T', ' ') + ' UTC';

// ---- time and usage ------------------------------------------------------------------------------------------------------
// stop spec: "2h" / "90m" (from now), an ISO date-time with a zone ("2026-12-15T07:00:00-05:00"), or "HH:MM" (next time that clock shows, in --utc_offset, default Z).
export function parseStop(spec, at = now(), utcOffset = 'Z') {
  spec = String(spec || '').trim(); let d;
  let m = /^(\d+(?:\.\d+)?)\s*(h|m)$/i.exec(spec);
  if (m) d = new Date(at.getTime() + +m[1] * (m[2].toLowerCase() === 'h' ? 60 : 1) * MIN);
  else if (/^\d{1,2}:\d{2}$/.test(spec)) {
    if (!/^(Z|[+-](0\d|1[0-4]):[0-5]\d)$/.test(utcOffset)) die('utc_offset must look like -05:00 or Z');
    const [h, mi] = spec.split(':').map(Number); if (h > 23 || mi > 59) die('bad clock time ' + spec);
    const off = utcOffset === 'Z' ? 0 : (utcOffset[0] === '-' ? -1 : 1) * (+utcOffset.slice(1, 3) * 60 + +utcOffset.slice(4, 6));
    const local = new Date(at.getTime() + off * MIN); d = new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate(), h, mi) - off * MIN);
    if (d <= at) d = new Date(d.getTime() + 24 * 60 * MIN);
  } else if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(Z|[+-]\d{2}:\d{2})$/.test(spec)) d = new Date(spec);
  else die('stop must be like 2h, 5h, 10h, 18:30 (with --utc_offset) or 2026-12-15T07:00:00-05:00');
  if (isNaN(d)) die('stop time is not a real date');
  if (d <= at) die('stop time is in the past');
  if (d - at > 30 * 24 * 60 * MIN) die('stop time is more than 30 days away');
  return d;
}
// Usage is whatever Kyle typed. limit_type: percent (default), tokens, messages, credits, other. For non-percent types give --allowance and --used.
export function usedPct(u) { if (!u) return 100; if (u.limit_type !== 'percent' && u.allowance > 0) return Math.min(100, Math.max(0, u.used / u.allowance * 100)); return Math.min(100, Math.max(0, +u.used_pct)); }
// The window keeps repeating every window_hours from next_reset. If a reset happened since Kyle last typed the numbers, assume a fresh window (flagged).
export function windowInfo(u, at = now()) {
  const every = Math.max(0.5, +u.window_hours || 5) * 60 * MIN; let reset = new Date(u.next_reset); const first = reset.getTime();
  let n = 0; while (reset <= at) { reset = new Date(reset.getTime() + every); n++; }
  const prevReset = new Date(reset.getTime() - every);
  const resetSinceUpdate = prevReset > new Date(u.updated) && first <= at.getTime();
  const used = resetSinceUpdate ? 0 : usedPct(u);
  return { next_reset: reset, minutes_to_reset: Math.round((reset - at) / MIN), windows_passed: n, assumed_reset: resetSinceUpdate, used_pct: Math.round(used), remaining_pct: Math.round(100 - used), usable_pct: Math.max(0, Math.round(100 - used - RESERVE_PCT)) };
}

// ---- rules: approval gate, scoring, planner --------------------------------------------------------------------------------
export function gate(level, item) {
  const cats = String(item.categories || '').split(',').map(x => x.trim()).filter(Boolean);
  const hard = cats.filter(c => HARD.includes(c));
  if (hard.length) return { needs_approval: true, why: 'always needs Kyle: ' + hard.join(', ') };
  if (!LEVELS.includes(level)) die('autonomy must be ' + LEVELS.join(', '));
  if (level === 'supervised' && item.tier !== 'S') return { needs_approval: true, why: 'supervised: significant change (tier ' + item.tier + ')' };
  if (level === 'balanced' && item.high_impact === 'yes') return { needs_approval: true, why: 'balanced: high-impact change' };
  return { needs_approval: false, why: level + ': ordinary work inside the standing rules' };
}
export function score(i) {
  const n = k => Math.max(0, Math.min(5, +i[k] || 0));
  let s = 5 * n('sev') + 6 * n('sec') + 3 * n('impact') + 2 * n('ux') + 2 * n('value') + n('debt') - 2 * Math.max(1, +i.complexity || 3) - 2 * Math.max(1, +i.risk || 2);
  const critical = n('sec') >= 4 || i.kind === 'security' || i.kind === 'data_integrity' || n('sev') >= 5;
  if (critical) s += 100; return { score: s, critical };
}
// Decide whether an item may START now. Returns { go, reason, wait_until? }. Never starts work that cannot finish before the stop time or fit in the allowance.
export function decide(s, item, at = now()) {
  if (s.status !== 'running') return { go: false, reason: 'mode is ' + s.status };
  const cost = TIER_COST[item.tier || 'M']; if (!cost) return { go: false, reason: 'unknown tier ' + item.tier };
  const stop = new Date(s.stop_at); const minsToStop = (stop - at) / MIN;
  if (minsToStop < cost.min + STOP_MARGIN_MIN) return { go: false, reason: `would not finish and checkpoint before the stop time (${Math.max(0, Math.round(minsToStop))} min left, needs about ${cost.min + STOP_MARGIN_MIN})` };
  const w = windowInfo(s.usage, at);
  if (cost.pct > w.usable_pct) {
    const resetOk = (w.next_reset - stop) / MIN < -(cost.min + STOP_MARGIN_MIN); // a fresh window opens early enough to still do it
    return { go: false, reason: `not enough allowance in this window (about ${w.usable_pct}% usable after the ${RESERVE_PCT}% reserve, needs about ${cost.pct}%)`, wait_until: resetOk ? w.next_reset.toISOString() : '' };
  }
  return { go: true, reason: `fits: about ${cost.pct}% of ${w.usable_pct}% usable, about ${cost.min} min of ${Math.round(minsToStop)} left` };
}
export function backlog() {
  return loadAll('task').filter(t => t.auto === 'yes' && ['proposed', 'approved', 'rework', 'awaiting_approval', 'in_progress', 'blocked'].includes(t.status)).map(t => ({ ...t, ...score(t) })).sort((a, b) => b.score - a.score || a.id.localeCompare(b.id));
}
// What should the next step be? Used by every scheduled wake-up.
export function tick(s, at = now()) {
  if (s.status !== 'running') return { action: 'idle', reason: 'autonomous mode is ' + s.status };
  const stop = new Date(s.stop_at);
  if (at >= stop) return { action: 'finalize', reason: 'stop time reached: checkpoint, write the report, go inactive. Start nothing new.' };
  if ((stop - at) / MIN < TIER_COST.S.min + STOP_MARGIN_MIN) return { action: 'finalize', reason: 'less than one small task left before the stop time: finish the report now' };
  const w = windowInfo(s.usage, at); const active = loadAll('task').find(t => t.id === s.active_task && t.status === 'in_progress');
  if (active) return { action: 'continue', task: active.id, title: active.title, window: brief(w), note: w.usable_pct < 5 ? 'allowance nearly used: checkpoint now and wait for the reset' : 'resume this task from the last checkpoint' };
  const skipped = [];
  for (const t of backlog()) {
    if (t.status === 'blocked') { skipped.push({ id: t.id, reason: 'blocked' }); continue; }
    if (t.depends_on && loadAll('task').find(x => x.id === t.depends_on)?.status !== 'done') { skipped.push({ id: t.id, reason: 'waits for ' + t.depends_on }); continue; }
    const g = gate(s.autonomy, { tier: t.tier, categories: t.categories, high_impact: t.high_impact });
    if (g.needs_approval && !loadAll('approval').some(a => a.task === t.id && a.status === 'approved' && a.decided_by)) { skipped.push({ id: t.id, reason: 'needs Kyle: ' + g.why }); continue; }
    const d = decide(s, { tier: t.tier }, at); if (d.go) return { action: 'work', task: t.id, title: t.title, tier: t.tier, score: t.score, why: d.reason, window: brief(w), skipped };
    skipped.push({ id: t.id, reason: d.reason, wait_until: d.wait_until });
  }
  const fb = decide(s, { tier: 'S' }, at);
  const waits = skipped.filter(x => x.wait_until).map(x => x.wait_until).sort()[0];
  if (waits) return { action: 'wait', until: waits, reason: 'next task needs a fresh allowance: checkpoint, then wake at the reset', window: brief(w), skipped };
  if (fb.go) return { action: 'work', fallback: true, task: '', title: 'Nothing worthwhile left in the backlog: run discovery again (new findings), and if it finds nothing, add catalog content (topics, vocabulary, practice) as one small PR', tier: 'S', why: fb.reason, window: brief(w), skipped };
  return { action: 'wait', until: w.next_reset.toISOString(), reason: fb.reason, window: brief(w), skipped };
}
const brief = w => ({ used_pct: w.used_pct, usable_pct: w.usable_pct, minutes_to_reset: w.minutes_to_reset, next_reset: w.next_reset.toISOString(), assumed_reset: w.assumed_reset });

// ---- findings, debate, rejected ideas ----------------------------------------------------------------------------------------
const norm = t => String(t).toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
const rejectedRows = () => { try { return fs.readFileSync(F.decisions, 'utf8').split('\n').filter(l => /rejected|deferred/i.test(l)).map(norm); } catch { return []; } };
export function addFinding(o) {
  if (!ROLES.includes(o.role)) die('role must be one of ' + ROLES.join(', ')); if (!o.title) die('--title is required'); o.title = String(o.title).replace(/\s+/g, ' ').trim(); if (!KINDS.includes(o.kind)) die('kind must be one of ' + KINDS.join(', '));
  const all = readJ(F.findings, []); const key = norm(o.title);
  const dup = all.find(f => norm(f.title) === key && f.status !== 'rejected');
  if (dup) die(`already found as ${dup.id} (${dup.status}): add a challenge to it instead of a duplicate`);
  const rej = all.find(f => norm(f.title) === key && f.status === 'rejected'); if (rej) die(`${rej.id} was rejected (${rej.reason}). Re-propose only with new evidence: use --evidence and a new title`);
  if (key.length > 12 && rejectedRows().some(l => l.includes(key)) && !o.evidence) die('DECISIONS.md already records this idea as rejected or deferred. Give --evidence of what changed, or drop it');
  const f = { id: 'F-' + String(all.length + 1).padStart(3, '0'), role: o.role, title: o.title, kind: o.kind, area: o.area || 'app', details: o.details || '', tier: o.tier || 'M', sev: +o.sev || 0, sec: +o.sec || 0, impact: +o.impact || 0, ux: +o.ux || 0, value: +o.value || 0, debt: +o.debt || 0, complexity: +o.complexity || 3, risk: +o.risk || 2, categories: o.categories || '', high_impact: o.high_impact || 'no', evidence: o.evidence || '', status: 'new', challenges: [], created: now().toISOString() };
  if (!['S', 'M', 'L'].includes(f.tier)) die('tier must be S, M or L'); all.push(f); writeJ(F.findings, all); return f;
}
export function challenge(id, o) {
  if (!ROLES.includes(o.by)) die('--by must be a team role'); if (!['support', 'oppose', 'merge'].includes(o.verdict)) die('--verdict must be support, oppose or merge'); if (!o.reason) die('--reason is required');
  const all = readJ(F.findings, []); const f = all.find(x => x.id === id); if (!f) die('no such finding ' + id); if (f.status === 'accepted' || f.status === 'rejected') die(`${id} is already ${f.status}`);
  if (o.by === f.role) die('a role cannot challenge its own finding');
  f.challenges.push({ by: o.by, verdict: o.verdict, reason: o.reason, at: now().toISOString() }); f.status = 'challenged'; writeJ(F.findings, all); return f;
}
export function accept(id, session) {
  const all = readJ(F.findings, []); const f = all.find(x => x.id === id); if (!f) die('no such finding ' + id);
  if (f.status === 'accepted') die(`${id} is already accepted as ${f.ledger_id}`); if (f.status === 'rejected') die(`${id} was rejected`);
  if (!f.challenges.length) die(`${id} has not been challenged by another role yet: one challenge round is required`);
  if (f.challenges.some(c => c.verdict === 'oppose') && !f.challenges.some(c => c.verdict === 'support')) die(`${id} is opposed and nobody supports it: reject it or answer the objection with another challenge`);
  const s = load(); const g = gate(s.autonomy, f); const sc = score(f);
  const extra = { tier: f.tier, needs_approval: g.needs_approval ? 'yes' : 'no', auto: 'yes', finding: f.id, session: session || s.session || 'none', kind_of_work: f.kind, area: f.area, sev: f.sev, sec: f.sec, impact: f.impact, ux: f.ux, value: f.value, debt: f.debt, complexity: f.complexity, risk: f.risk, categories: f.categories || 'none', high_impact: f.high_impact, priority_score: sc.score, found_by: f.role };
  const t = create('task', { title: f.title, owner: 'developer', ...extra });
  f.status = 'accepted'; f.ledger_id = t.id; f.approval_note = g.why; writeJ(F.findings, all); return { finding: f, task: t, gate: g, ...sc };
}
export function reject(id, reason) {
  if (!reason) die('--reason is required'); const all = readJ(F.findings, []); const f = all.find(x => x.id === id); if (!f) die('no such finding ' + id); if (f.status === 'accepted') die(`${id} is already accepted`);
  f.status = 'rejected'; f.reason = reason; writeJ(F.findings, all);
  try {
    const clean = x => String(x).replace(/[|\r\n]+/g, ' ').replace(/\s+/g, ' ').trim(); const row = `| ${now().toISOString().slice(0, 10)} | ${clean(f.title)} | Rejected (autonomous mode) | ${clean(reason)} (found by ${f.role}; finding ${f.id}). Do not re-propose without new evidence. |`;
    const lines = fs.readFileSync(F.decisions, 'utf8').split('\n'); const sep = lines.findIndex(l => /^\|[-| ]+\|$/.test(l));
    if (sep < 0) die('DECISIONS.md has no table to record the rejection in'); lines.splice(sep + 1, 0, row); fs.writeFileSync(F.decisions, lines.join('\n'));
  } catch (e) { if (e.code !== 'ENOENT') throw e; }
  return f;
}

// ---- research notes (so nobody researches the same thing twice) ---------------------------------------------------------------
export function addResearch(o) {
  if (!o.topic || !o.summary) die('--topic and --summary are required'); const all = readJ(F.research, []);
  const r = { id: 'RS-' + String(all.length + 1).padStart(3, '0'), topic: o.topic, tags: String(o.tags || '').split(',').map(x => x.trim().toLowerCase()).filter(Boolean), summary: o.summary, sources: String(o.sources || '').split(' ').filter(x => /^https?:\/\//.test(x)), decision: o.decision || '', task: o.task || '', by: o.by || 'researcher', at: now().toISOString().slice(0, 10) };
  all.push(r); writeJ(F.research, all); return r;
}
export function findResearch(q) { const w = norm(q).split(' ').filter(x => x.length > 2); return readJ(F.research, []).filter(r => w.some(x => norm(r.topic + ' ' + r.tags.join(' ') + ' ' + r.summary).includes(x))); }
// Tier M/L work needs a research note (or an explicit, recorded skip); tier S does not.
export function begin(taskId, o) {
  const s = load(); if (s.status !== 'running') die('autonomous mode is ' + s.status);
  const t = loadAll('task').find(x => x.id === taskId); if (!t) die('no such task ' + taskId);
  if (t.tier !== 'S' && !readJ(F.research, []).some(r => r.task === taskId) && !o.skip_research) die(`tier ${t.tier} work needs a research note first: node team/autonomy.mjs research add --task ${taskId} ... (or --skip_research "why" for a trivial one)`);
  if (!['proposed', 'approved', 'rework', 'in_progress'].includes(t.status)) die(`${taskId} is ${t.status}: it cannot start`);
  if (s.active_task && s.active_task !== taskId && loadAll('task').some(x => x.id === s.active_task && x.status === 'in_progress')) die(`${s.active_task} is still active: finish or checkpoint it first`);
  const g = gate(s.autonomy, { tier: t.tier, categories: t.categories, high_impact: t.high_impact });
  if (g.needs_approval && !loadAll('approval').some(a => a.task === taskId && a.status === 'approved' && a.decided_by)) die(`${taskId} needs Kyle's approval first (${g.why})`);
  const d = decide(s, { tier: t.tier }, now()); if (!d.go) die('not starting: ' + d.reason);
  if (t.status === 'proposed' || t.status === 'rework' || t.status === 'approved') setField(taskId, 'status', 'in_progress'); // the ledger enforces the approval gate here
  s.active_task = taskId; s.objective = o.objective || t.title; if (o.skip_research) log(s, 'research', `research skipped for ${taskId}: ${o.skip_research}`); log(s, 'start', `started ${taskId}: ${t.title}`, 'developer'); save(s); return s;
}

// ---- activation, usage, checkpoints, stop ------------------------------------------------------------------------------------
export function start(o) {
  const s0 = load(); if (s0.status === 'running') die('autonomous mode is already running (stop it first, or use checkpoint/usage to update it)');
  const at = now(); const level = o.autonomy || 'balanced'; if (!LEVELS.includes(level)) die('autonomy must be ' + LEVELS.join(', '));
  if (!o.reset) die('--reset (next usage reset, ISO time with zone) is required'); const reset = new Date(o.reset); if (isNaN(reset)) die('--reset is not a real date-time'); if (reset <= at) die('--reset must be in the future (give the next reset)');
  const stop = parseStop(o.stop, at, o.utc_offset || 'Z'); const type = o.limit_type || 'percent';
  const wh = o.window_hours === undefined ? 5 : +o.window_hours; if (!(wh >= 0.5 && wh <= 24)) die('--window_hours must be between 0.5 and 24');
  if (!['percent', 'tokens', 'messages', 'credits', 'other'].includes(type)) die('--limit_type must be percent, tokens, messages, credits or other');
  const u = { limit_type: type, window_hours: wh, next_reset: reset.toISOString(), updated: at.toISOString() };
  if (type === 'percent') { if (o.used === undefined || isNaN(+o.used)) die('--used (percent of your usage already spent, 0-100) is required'); u.used_pct = +o.used; if (!(u.used_pct >= 0 && u.used_pct <= 100)) die('--used must be 0-100'); }
  else { if (!(+o.allowance > 0) || o.used === undefined || !(+o.used >= 0)) die('for ' + type + ' give --allowance (total per window, a number above 0) and --used (a number, 0 or more)'); u.allowance = +o.allowance; u.used = +o.used; }
  const s = { ...blank(), status: 'running', session: 'AM-' + at.toISOString().slice(0, 16).replace(/[-:T]/g, ''), started: at.toISOString(), stop_at: stop.toISOString(), autonomy: level, usage: u, objective: 'Convene the team: discover, debate, build the backlog', next_steps: ['Convene: every role writes findings (node team/autonomy.mjs finding add ...)', 'One challenge round, then accept or reject each finding', 'Pick the top task with: node team/autonomy.mjs tick'] };
  log(s, 'start', `activated: stop ${isoMin(stop)}, autonomy ${level}, ${windowInfo(u, at).used_pct}% used, next reset ${isoMin(reset)}`); save(s); return s;
}
export function setUsage(o) {
  const s = load(); if (s.status !== 'running') die('autonomous mode is ' + s.status); const u = s.usage;
  if (o.used !== undefined) { if (u.limit_type === 'percent') { if (o.used === '' || isNaN(+o.used)) die('--used must be 0-100'); u.used_pct = +o.used; if (!(u.used_pct >= 0 && u.used_pct <= 100)) die('--used must be 0-100'); } else { if (!(+o.used >= 0)) die('--used must be a number, 0 or more'); u.used = +o.used; } }
  if (o.reset) { const d = new Date(o.reset); if (isNaN(d)) die('--reset is not a real date-time'); u.next_reset = d.toISOString(); }
  if (o.allowance && u.limit_type !== 'percent') { if (!(+o.allowance > 0)) die('--allowance must be above 0'); u.allowance = +o.allowance; }
  u.updated = now().toISOString(); log(s, 'usage', `usage updated by Kyle: ${windowInfo(u).used_pct}% used, next reset ${isoMin(new Date(u.next_reset))}`); save(s); return s;
}
export function checkpoint(o) {
  const s = load(); if (s.status !== 'running') die('autonomous mode is ' + s.status);
  for (const k of ['objective', 'plan']) if (o[k]) s[k] = o[k];
  if (o.active_task !== undefined) s.active_task = o.active_task === 'none' ? '' : o.active_task;
  if (o.next) s.next_steps = o.next.split(';').map(x => x.trim()).filter(Boolean);
  if (o.agents !== undefined) s.agents_active = o.agents.split(',').map(x => x.trim()).filter(Boolean);
  if (o.issue) s.known_issues.push({ text: o.issue, at: now().toISOString() });
  if (o.decision) { s.decisions.push({ text: o.decision, at: now().toISOString() }); log(s, 'decision', o.decision, o.role || 'lead'); }
  if (o.note) log(s, o.type || 'note', o.note, o.role || 'lead');
  s.checkpoints++; s.last_checkpoint = now().toISOString(); save(s); return s;
}
export function addResult(o) {
  const s = load(); if (!o.suite) die('--suite is required'); s.test_results.push({ suite: o.suite, passed: +o.passed || 0, failed: +o.failed || 0, task: o.task || s.active_task, at: now().toISOString() });
  if (s.test_results.length > 100) s.test_results.shift(); log(s, 'test', `${o.suite}: ${+o.passed || 0} passed, ${+o.failed || 0} failed`, 'qa-reviewer'); save(s); return s;
}
export function addTrigger(id, o) { const s = load(); if (s.status !== 'running') die('autonomous mode is ' + s.status); s.triggers.push({ id, purpose: o.purpose || 'resume', at: o.at || '' }); save(s); return s; }
export function stop(o = {}) {
  const s = load(); if (s.status !== 'running' && s.status !== 'finalizing') die('autonomous mode is ' + s.status);
  const at = now(); s.status = 'inactive'; s.active_task = ''; s.agents_active = []; const unfinished = backlog().filter(t => (t.session === s.session && t.status !== 'proposed') || t.status === 'in_progress');
  log(s, 'stop', `stopped (${o.reason || 'stop time'}); ${unfinished.length} task(s) left unfinished`);
  const rep = report(s, at, o.reason || (at >= new Date(s.stop_at) ? 'stop time reached' : 'stopped early'));
  fs.mkdirSync(F.reports, { recursive: true }); const file = path.join(F.reports, s.session + '.md'); fs.writeFileSync(file, rep); s.last_report = path.relative(path.join(ROOT, '..'), file);
  fs.writeFileSync(F.roadmap, roadmapText(s)); const toDelete = s.triggers.map(t => t.id); s.triggers = []; s.finished = at.toISOString(); save(s);
  return { report: file, delete_triggers: toDelete };
}

// ---- report and roadmap ------------------------------------------------------------------------------------------------------
const li = a => a.length ? a.map(x => '- ' + x).join('\n') : '_none_';
export function report(s, at = now(), why = '') {
  const F0 = readJ(F.findings, []).filter(f => f.created >= s.started); const R = readJ(F.research, []).filter(r => r.at >= s.started.slice(0, 10));
  const T = loadAll('task').filter(t => t.session === s.session); const done = T.filter(t => t.status === 'done'); const bugs = done.filter(t => ['bug', 'security', 'data_integrity'].includes(t.kind_of_work));
  const open = T.filter(t => !['done', 'cancelled'].includes(t.status)); const wait = [...loadAll('approval').filter(a => a.status === 'pending' && T.some(t => t.id === a.task)).map(a => `${a.id}: ${a.title}`), ...T.filter(t => t.status === 'awaiting_approval' || (t.needs_approval === 'yes' && t.status === 'proposed')).map(t => `${t.id}: ${t.title} (${t.approval_note || 'needs your yes'})`)];
  const passed = s.test_results.reduce((n, x) => n + x.passed, 0), failed = s.test_results.reduce((n, x) => n + x.failed, 0);
  return `# Autonomous development report: ${s.session}\n\n- Ran ${isoMin(new Date(s.started))} to ${isoMin(at)} (planned stop ${isoMin(new Date(s.stop_at))}; ${why}).\n- Autonomy level: ${s.autonomy}. Checkpoints: ${s.checkpoints}. Usage numbers were typed by Kyle; the team could not read the real meter.\n\n## What the team discovered\n${li(F0.map(f => `${f.id} [${f.kind}, by ${f.role}] ${f.title} (${f.status})`))}\n\n## Problems identified\n${li(F0.filter(f => ['bug', 'security', 'data_integrity', 'debt', 'performance'].includes(f.kind)).map(f => `${f.id} ${f.title}`).concat(s.known_issues.map(i => i.text)))}\n\n## Research conducted\n${li(R.map(r => `${r.id} ${r.topic}: ${r.summary}${r.decision ? ' => ' + r.decision : ''}`))}\n\n## Features proposed\n${li(F0.filter(f => ['feature', 'improvement', 'ux', 'automation', 'content'].includes(f.kind)).map(f => `${f.id} ${f.title} (${f.status})`))}\n\n## Implemented\n${li(done.map(t => `${t.id} ${t.title}`))}\n\n## Bugs fixed\n${li(bugs.map(t => `${t.id} ${t.title}`))}\n\n## Tests performed\n${li(s.test_results.map(x => `${x.suite}: ${x.passed} passed, ${x.failed} failed${x.task ? ' (' + x.task + ')' : ''}`))}\n\n## Passed and failed\nTotal ${passed} passed, ${failed} failed across ${s.test_results.length} recorded run(s).\n\n## Still incomplete\n${li(open.map(t => `${t.id} [${t.status}] ${t.title}`))}\n\n## Needs your approval\n${li(wait)}\n\n## Recommended next\n${li(backlog().slice(0, 5).map(t => `${t.id} (score ${t.score}) ${t.title}`).concat(s.next_steps))}\n\n_The roadmap for the next session is team/autonomy/ROADMAP.md._\n`;
}
export function roadmapText(s) {
  return `# Autonomous mode roadmap (generated at stop, do not edit by hand)\n\nLast session: ${s.session}. Report: ${s.last_report || 'pending'}.\n\n## Next up (highest score first)\n${li(backlog().map(t => `${t.id} [${t.status}] score ${t.score}, tier ${t.tier}: ${t.title}${t.needs_approval === 'yes' ? ' (needs Kyle)' : ''}`))}\n\n## Next steps recorded at the last checkpoint\n${li(s.next_steps)}\n\n## Known issues\n${li(s.known_issues.map(i => i.text))}\n\n_When nothing here is worth doing, the fallback is adding catalog content._\n`;
}

// ---- dashboard (one self-contained private page; publish it as a private artifact at each checkpoint) ------------------------------
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export function dashboardData(s = load(), at = now()) {
  const T = loadAll('task').filter(t => t.auto === 'yes'); const sess = T.filter(t => !s.session || t.session === s.session); const fnd = readJ(F.findings, []); const res = readJ(F.research, []);
  const w = s.usage && s.status === 'running' ? windowInfo(s.usage, at) : null; const left = s.status === 'running' ? Math.max(0, Math.round((new Date(s.stop_at) - at) / MIN)) : 0;
  return { generated: at.toISOString(), status: s.status, session: s.session, autonomy: s.autonomy, minutes_left: left, stop_at: s.stop_at, window: w && brief(w), objective: s.objective, active_task: s.active_task, plan: s.plan, agents: s.agents_active, decisions: s.decisions.slice(-8).reverse(), research: res.slice(-8).reverse(), done: sess.filter(t => t.status === 'done'), pending: backlog().filter(t => t.status !== 'blocked'), blocked: sess.filter(t => t.status === 'blocked'), bugs: fnd.filter(f => ['bug', 'security', 'data_integrity'].includes(f.kind) && f.status !== 'rejected'), proposed: fnd.filter(f => f.status === 'new' || f.status === 'challenged'), tests: s.test_results.slice(-10).reverse(), activity: s.activity.slice(-40).reverse(), next_steps: s.next_steps, checkpoints: s.checkpoints, last_checkpoint: s.last_checkpoint, report: s.last_report };
}
export function dashboardHtml(d = dashboardData()) {
  const list = (a, f) => a.length ? '<ul>' + a.map(x => '<li>' + f(x) + '</li>').join('') + '</ul>' : '<p class="m">none yet</p>';
  const card = (h, body, wide) => `<section class="c${wide ? ' w' : ''}"><h2>${h}</h2>${body}</section>`;
  const run = d.status === 'running'; const hh = Math.floor(d.minutes_left / 60), mm = d.minutes_left % 60;
  const pct = d.window ? d.window.used_pct : 0;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Autonomous mode dashboard</title><style>
:root{color-scheme:light dark;--bg:#f6f7f4;--card:#fff;--ink:#1d2420;--mut:#5d6a62;--line:#dfe4dc;--ok:#1f7a4d;--warn:#a15c00;--bad:#b3261e;--acc:#2f6f5e}
@media(prefers-color-scheme:dark){:root{--bg:#141815;--card:#1c221e;--ink:#e8ede9;--mut:#9aa89f;--line:#2c352f;--ok:#5fcf98;--warn:#e0a44a;--bad:#ff8a80;--acc:#6fc4ad}}
*{box-sizing:border-box}body{margin:0;font:15px/1.5 system-ui,-apple-system,Segoe UI,sans-serif;background:var(--bg);color:var(--ink)}
header{padding:20px 24px 8px}h1{margin:0;font-size:22px}.m{color:var(--mut);margin:4px 0}.pill{display:inline-block;padding:2px 10px;border-radius:99px;border:1px solid var(--line);font-size:13px;font-weight:600}
.on{color:var(--ok)}.off{color:var(--mut)}main{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:14px;padding:14px 24px 32px}
.c{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:14px 16px}.w{grid-column:1/-1}h2{margin:0 0 8px;font-size:14px;text-transform:uppercase;letter-spacing:.04em;color:var(--mut)}
ul{margin:0;padding-left:18px}li{margin:3px 0}.big{font-size:26px;font-weight:700}.bar{height:8px;background:var(--line);border-radius:6px;overflow:hidden;margin:6px 0}.bar i{display:block;height:100%;background:var(--acc)}
.bad{color:var(--bad)}.ok{color:var(--ok)}code{font-size:12px;background:var(--bg);padding:1px 5px;border-radius:4px}
</style></head><body><header><h1>Autonomous mode <span class="pill ${run ? 'on' : 'off'}">${esc(d.status)}</span></h1><p class="m">Snapshot ${esc(d.generated)} (updated at each checkpoint, about every 15 to 30 minutes; it is not second-by-second). Session ${esc(d.session || 'none')}. Autonomy: ${esc(d.autonomy)}. Usage figures are what Kyle typed, not a meter reading.</p></header><main>
${card('Time and allowance', run ? `<div class="big">${hh}h ${mm}m left</div><p class="m">Stops ${esc(d.stop_at)}</p>${d.window ? `<div class="bar"><i style="width:${pct}%"></i></div><p class="m">${d.window.used_pct}% used, about ${d.window.usable_pct}% usable after reserve. Next reset in ${d.window.minutes_to_reset} min (${esc(d.window.next_reset)})${d.window.assumed_reset ? '. A reset passed since the last numbers, so a fresh window is assumed.' : ''}</p>` : ''}` : '<p class="m">Inactive.' + (d.report ? ` Last report: <code>${esc(d.report)}</code>` : '') + '</p>')}
${card('Current objective', `<p>${esc(d.objective || 'none')}</p><p class="m">Active task: ${esc(d.active_task || 'none')}</p>${d.plan ? `<p class="m">Plan: ${esc(d.plan)}</p>` : ''}<p class="m">Agents working: ${esc(d.agents.join(', ') || 'none right now')}</p>`)}
${card('Next steps', list(d.next_steps, esc))}
${card('Backlog (highest value first)', list(d.pending.slice(0, 12), t => `<b>${esc(t.id)}</b> ${esc(t.title)} <span class="m">[${esc(t.status)}, tier ${esc(t.tier)}, score ${t.score}${t.critical ? ', CRITICAL' : ''}${t.needs_approval === 'yes' ? ', needs Kyle' : ''}]</span>`))}
${card('Done this session', list(d.done, t => `<b>${esc(t.id)}</b> ${esc(t.title)}`))}
${card('Blocked', list(d.blocked, t => `<b>${esc(t.id)}</b> ${esc(t.title)}`))}
${card('Bugs and risks found', list(d.bugs, f => `${esc(f.id)} ${esc(f.title)} <span class="m">(${esc(f.kind)}, ${esc(f.status)})</span>`))}
${card('Newly proposed (not yet decided)', list(d.proposed, f => `${esc(f.id)} ${esc(f.title)} <span class="m">(${esc(f.kind)} by ${esc(f.role)}, ${f.challenges.length} challenge(s))</span>`))}
${card('Decisions', list(d.decisions, x => esc(x.text)))}
${card('Research', list(d.research, r => `<b>${esc(r.topic)}</b>: ${esc(r.summary)}${r.decision ? ' <span class="m">=> ' + esc(r.decision) + '</span>' : ''}`))}
${card('Tests', list(d.tests, x => `${esc(x.suite)}: <span class="ok">${x.passed} passed</span>, <span class="${x.failed ? 'bad' : 'm'}">${x.failed} failed</span>`))}
${card('Activity feed', list(d.activity, a => `<span class="m">${esc(a.at.slice(11, 16))}</span> [${esc(a.role)}] ${esc(a.text)}`), true)}
</main></body></html>`;
}

// ---- command line --------------------------------------------------------------------------------------------------------------
function opts(argv) { const o = {}, rest = []; for (let i = 0; i < argv.length; i++) { if (argv[i].startsWith('--')) o[argv[i].slice(2)] = argv[++i] ?? 'yes'; else rest.push(argv[i]); } return { o, rest }; }
const out = v => console.log(typeof v === 'string' ? v : JSON.stringify(v, null, 1));
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  const [cmd, sub, ...a] = process.argv.slice(2); const isGroup = ['finding', 'research', 'trigger'].includes(cmd);
  const { o, rest } = opts(isGroup ? a : [sub, ...a].filter(x => x !== undefined));
  if (cmd === 'start') { const s = start(o); out({ ok: true, session: s.session, stop_at: s.stop_at, window: brief(windowInfo(s.usage)) }); }
  else if (cmd === 'usage') { const s = setUsage(o); out(brief(windowInfo(s.usage))); }
  else if (cmd === 'status') { const s = load(); out({ status: s.status, session: s.session, autonomy: s.autonomy, stop_at: s.stop_at, objective: s.objective, active_task: s.active_task, checkpoints: s.checkpoints, window: s.usage && s.status === 'running' ? brief(windowInfo(s.usage)) : null, backlog: backlog().slice(0, 5).map(t => `${t.id} ${t.score} ${t.title}`) }); }
  else if (cmd === 'tick') out(tick(load()));
  else if (cmd === 'plan') { const s = load(); out(decide(s, { tier: o.tier || rest[0] || 'M' })); }
  else if (cmd === 'gate') out(gate(o.autonomy || load().autonomy, o));
  else if (cmd === 'checkpoint') { const s = checkpoint(o); out({ ok: true, checkpoints: s.checkpoints, dashboard_due: !s.last_dashboard || (now() - new Date(s.last_dashboard)) / MIN >= DASH_EVERY_MIN }); }
  else if (cmd === 'begin') { begin(rest[0] || die('begin <task-id>'), o); out({ ok: true, active_task: rest[0] }); }
  else if (cmd === 'result') out({ ok: !!addResult(o) });
  else if (cmd === 'finding' && sub === 'add') out(addFinding(o));
  else if (cmd === 'finding' && sub === 'challenge') out(challenge(rest[0] || die('finding challenge F-001 --by role --verdict support --reason "..."'), o));
  else if (cmd === 'finding' && sub === 'accept') out(accept(rest[0] || die('finding accept F-001')));
  else if (cmd === 'finding' && sub === 'reject') out(reject(rest[0] || die('finding reject F-001 --reason "..."'), o.reason));
  else if (cmd === 'finding' && sub === 'list') for (const f of readJ(F.findings, [])) console.log(`${f.id} [${f.status}] ${f.kind} (${f.role}) ${f.title}${f.ledger_id ? ' -> ' + f.ledger_id : ''}`);
  else if (cmd === 'research' && sub === 'add') out(addResearch(o));
  else if (cmd === 'research' && sub === 'find') out(findResearch(rest.join(' ') || o.q || die('research find <words>')));
  else if (cmd === 'trigger' && sub === 'add') out({ ok: !!addTrigger(rest[0] || die('trigger add <trigger-id> --at ISO --purpose "..."'), o) });
  else if (cmd === 'dashboard') { const s = load(); fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(F.dash, dashboardHtml()); s.last_dashboard = now().toISOString(); save(s); out('wrote ' + path.relative(process.cwd(), F.dash) + ' (publish it as a private artifact)'); }
  else if (cmd === 'stop') out(stop(o));
  else if (cmd === 'validate') { const s = load(); const p = []; if (s.status === 'running') { if (!s.stop_at || isNaN(new Date(s.stop_at))) p.push('running without a stop time'); if (!s.usage) p.push('running without usage info'); } if (!LEVELS.includes(s.autonomy)) p.push('bad autonomy level'); p.forEach(x => console.log('PROBLEM ' + x)); if (p.length) process.exit(1); console.log('autonomy state ok'); }
  else console.log(`autonomous mode commands (state in team/autonomy/):
  start --used 40 --reset 2026-12-14T23:00:00-05:00 --stop 5h|18:30|ISO [--utc_offset -05:00 --autonomy supervised|balanced|high --limit_type percent|tokens|messages|credits --allowance N --window_hours 5]
  usage [--used N] [--reset ISO]          Kyle updates the numbers
  tick                                     what to do next: work / continue / wait / finalize / idle
  plan --tier S|M|L                        does a task of that size fit right now?
  finding add --role R --title T --kind K [--sev 0-5 --sec --impact --ux --value --debt --complexity 1-5 --risk 1-5 --tier --categories money,... ]
  finding challenge F-001 --by R --verdict support|oppose|merge --reason "..."
  finding accept F-001 | finding reject F-001 --reason "..." | finding list
  research add --topic T --summary S [--task T-... --tags a,b --sources "https://..." --decision D] | research find <words>
  begin T-...  [--skip_research "why"]     start a task (ledger approval gate and the planner both apply)
  checkpoint [--objective --plan --next "a;b" --agents "x,y" --decision "..." --issue "..." --note "..."]
  result --suite name --passed N --failed M
  trigger add <id> --at ISO --purpose "..." | dashboard | stop [--reason "..."] | status | validate | gate --tier M --categories money`);
}
