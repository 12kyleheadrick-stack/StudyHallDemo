#!/usr/bin/env node
// AI-team ledger: tasks, approvals, recommendations, blockers and notifications as one small Markdown file each.
// One file per record (unique ID, no shared file to edit) so several threads can add records without merge conflicts.
// Zero dependencies. Usage: node team/ledger.mjs help
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = process.env.TEAM_DIR || HERE;
const KINDS = {
  task: { dir: 'tasks', prefix: 'T', statuses: ['proposed', 'awaiting_approval', 'approved', 'in_progress', 'in_qa', 'rework', 'blocked', 'done', 'cancelled'], first: 'proposed', open: s => !['done', 'cancelled'].includes(s) },
  approval: { dir: 'approvals', prefix: 'A', statuses: ['pending', 'approved', 'rejected', 'expired'], first: 'pending', open: s => s === 'pending' },
  rec: { dir: 'recs', prefix: 'R', statuses: ['suggested', 'awaiting_approval', 'approved', 'rejected', 'implemented', 'obsolete'], first: 'suggested', open: s => ['suggested', 'awaiting_approval', 'approved'].includes(s) },
  blocker: { dir: 'blockers', prefix: 'B', statuses: ['open', 'resolved'], first: 'open', open: s => s === 'open' },
  note: { dir: 'notes', prefix: 'N', statuses: ['unread', 'read'], first: 'unread', open: s => s === 'unread' },
};
const REQUIRED = { task: ['title', 'owner'], approval: ['title', 'task', 'why', 'action', 'risk'], rec: ['title', 'why', 'benefit', 'complexity', 'cost', 'risk', 'priority'], blocker: ['title', 'impact', 'needs_user'], note: ['title'] };
const TIERS = ['S', 'M', 'L'];
const today = () => new Date().toISOString().slice(0, 10);
const die = m => { console.error('ERROR: ' + m); process.exit(1); };

export function parse(text) {
  const m = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(text); if (!m) throw new Error('missing front matter');
  const f = {}; for (const line of m[1].split('\n')) { const i = line.indexOf(':'); if (i > 0) f[line.slice(0, i).trim()] = line.slice(i + 1).trim(); }
  f.body = m[2].trim(); return f;
}
export function serialize(f) {
  const { body = '', ...rest } = f;
  return '---\n' + Object.entries(rest).map(([k, v]) => `${k}: ${String(v).replace(/\n/g, ' ')}`).join('\n') + '\n---\n' + body + (body ? '\n' : '');
}
const dirOf = k => path.join(ROOT, 'records', KINDS[k].dir);
export function loadAll(kind) {
  const d = dirOf(kind); if (!fs.existsSync(d)) return [];
  return fs.readdirSync(d).filter(n => n.endsWith('.md')).sort().map(n => { try { return { file: path.join(d, n), ...parse(fs.readFileSync(path.join(d, n), 'utf8')) }; } catch (e) { return { file: path.join(d, n), id: n.replace('.md', ''), kind, status: '??', title: 'UNREADABLE: ' + e.message }; } });
}
const find = id => { for (const k of Object.keys(KINDS)) { const r = loadAll(k).find(x => x.id === id); if (r) return r; } return null; };
const write = r => fs.writeFileSync(r.file, serialize(Object.fromEntries(Object.entries(r).filter(([k]) => k !== 'file'))));

export function create(kind, fields) {
  const K = KINDS[kind]; if (!K) die('unknown kind ' + kind);
  const id = `${K.prefix}-${today().replace(/-/g, '')}-${Math.random().toString(36).slice(2, 6)}`; // unique without coordination
  const r = { id, kind, status: K.first, created: today(), updated: today(), ...fields };
  for (const k of REQUIRED[kind]) if (!r[k]) die(`${kind} needs --${k}`);
  if (kind === 'task') { r.tier ||= 'M'; r.attempts ||= '0'; r.max_attempts ||= '2'; r.needs_approval ||= 'no'; r.qa_required ||= 'yes'; r.qa ||= 'none'; if (!TIERS.includes(r.tier)) die('tier must be S, M or L'); }
  if (kind === 'blocker') r.needs_user = r.needs_user === 'yes' ? 'yes' : 'no';
  fs.mkdirSync(dirOf(kind), { recursive: true }); r.file = path.join(dirOf(kind), id + '.md'); write(r); return r;
}

// Gates: approvals are never implicit, QA is required before done, retries are bounded.
export function setField(id, key, value) {
  const r = find(id); if (!r) die('no such record ' + id);
  const K = KINDS[r.kind];
  if (key === 'status') {
    if (!K.statuses.includes(value)) die(`${r.kind} status must be one of ${K.statuses.join(', ')}`);
    if (r.kind === 'task') {
      if (['in_progress', 'in_qa', 'done'].includes(value) && r.needs_approval === 'yes') {
        const a = loadAll('approval').filter(x => x.task === r.id);
        if (!a.some(x => x.status === 'approved')) die(`${r.id} needs an approved approval record before ${value} (silence is never approval)`);
      }
      if (value === 'done' && r.qa_required === 'yes' && r.qa !== 'pass') die(`${r.id} cannot be done: qa is "${r.qa}", needs "pass" from an independent review`);
    }
    if (r.kind === 'approval' && value === 'approved' && !r.decided_by) die('approval needs --decided_by (who said yes, with where/when) before approved');
  }
  if (r.kind === 'task' && key === 'qa' && !['none', 'pass', 'fail'].includes(value)) die('qa must be none, pass or fail');
  r[key] = value; r.updated = today();
  if (r.kind === 'task' && key === 'qa' && value === 'fail') r.status = 'rework';
  write(r); return r;
}
export function fail(id, reason) { // retry bookkeeping: count attempts, then raise a blocker instead of looping
  const r = find(id); if (!r || r.kind !== 'task') die('fail needs a task id');
  r.attempts = String(+r.attempts + 1); r.last_error = reason; r.updated = today();
  let b = null;
  if (+r.attempts > +r.max_attempts) { r.status = 'blocked'; b = create('blocker', { title: `${r.id} failed ${r.attempts} times`, impact: r.title, needs_user: 'no', tried: reason, task: r.id }); }
  else r.status = 'rework';
  write(r); return { task: r, blocker: b };
}

export function problems() {
  const out = []; const seen = new Set();
  for (const kind of Object.keys(KINDS)) for (const r of loadAll(kind)) {
    const K = KINDS[kind], tag = r.id || path.basename(r.file);
    if (seen.has(r.id)) out.push(`${tag}: duplicate id`); seen.add(r.id);
    if (path.basename(r.file) !== r.id + '.md') out.push(`${tag}: file name does not match id`);
    if (!K.statuses.includes(r.status)) out.push(`${tag}: bad status "${r.status}"`);
    for (const k of REQUIRED[kind]) if (!r[k]) out.push(`${tag}: missing ${k}`);
    if (kind === 'task') {
      if (['in_progress', 'in_qa', 'done'].includes(r.status) && r.needs_approval === 'yes' && !loadAll('approval').some(a => a.task === r.id && a.status === 'approved')) out.push(`${tag}: ${r.status} without approved approval`);
      if (r.status === 'done' && r.qa_required === 'yes' && r.qa !== 'pass') out.push(`${tag}: done without qa pass`);
      if (+r.attempts > +r.max_attempts + 1) out.push(`${tag}: retried past the limit`);
    }
    if (kind === 'approval' && r.status === 'approved' && !r.decided_by) out.push(`${tag}: approved without decided_by`);
  }
  return out;
}
export function stale(days = 3) {
  const cut = Date.now() - days * 864e5;
  return loadAll('task').filter(t => ['in_progress', 'in_qa', 'rework'].includes(t.status) && Date.parse(t.updated) < cut);
}
const line = r => `- **${r.id}** [${r.status}] ${r.title}` + (r.owner ? ` (owner: ${r.owner})` : '') + (r.priority ? ` priority ${r.priority}` : '');
export function statusText() {
  const T = loadAll('task'), by = s => T.filter(t => t.status === s);
  const sect = (h, arr) => `### ${h} (${arr.length})\n` + (arr.length ? arr.map(line).join('\n') : '_none_') + '\n';
  return `# Project status (generated ${today()}, do not edit by hand)\n\n` + sect('In progress', by('in_progress')) + sect('In QA', by('in_qa')) + sect('Needs rework', by('rework')) + sect('Awaiting approval', by('awaiting_approval')) + sect('Blocked', by('blocked')) + sect('Proposed / approved, not started', [...by('proposed'), ...by('approved')]) + sect('Done', by('done')) +
    `\nPending approvals: ${loadAll('approval').filter(a => a.status === 'pending').length}. Open blockers: ${loadAll('blocker').filter(b => b.status === 'open').length} (${loadAll('blocker').filter(b => b.status === 'open' && b.needs_user === 'yes').length} need Kyle). Open recommendations: ${loadAll('rec').filter(r => KINDS.rec.open(r.status)).length}. Unread notifications: ${loadAll('note').filter(n => n.status === 'unread').length}.\n`;
}
const detail = r => `### ${r.id}: ${r.title}\n` + Object.entries(r).filter(([k]) => !['file', 'body', 'id', 'title', 'kind'].includes(k)).map(([k, v]) => `- ${k}: ${v}`).join('\n') + (r.body ? '\n\n' + r.body : '') + '\n';
export function render() {
  const v = path.join(ROOT, 'views'); fs.mkdirSync(v, { recursive: true });
  const hdr = t => `# ${t}\n\n_Generated by \`node team/ledger.mjs render\` from team/records/. Do not edit by hand: edit or add records instead._\n\n`;
  const files = {
    'STATUS.md': statusText(),
    'APPROVALS.md': hdr('Approval queue') + '## Pending\n' + (loadAll('approval').filter(a => a.status === 'pending').map(detail).join('\n') || '_none_\n') + '\n## Decided\n' + (loadAll('approval').filter(a => a.status !== 'pending').map(line).join('\n') || '_none_') + '\n',
    'RECOMMENDATIONS.md': hdr('Recommendations') + ['suggested', 'awaiting_approval', 'approved', 'rejected', 'implemented', 'obsolete'].map(s => `## ${s}\n` + (loadAll('rec').filter(r => r.status === s).map(detail).join('\n') || '_none_\n')).join('\n'),
    'BLOCKERS.md': hdr('Blockers') + '## Open: need Kyle\n' + (loadAll('blocker').filter(b => b.status === 'open' && b.needs_user === 'yes').map(detail).join('\n') || '_none_\n') + '\n## Open: can be worked around\n' + (loadAll('blocker').filter(b => b.status === 'open' && b.needs_user !== 'yes').map(detail).join('\n') || '_none_\n') + '\n## Resolved\n' + (loadAll('blocker').filter(b => b.status === 'resolved').map(line).join('\n') || '_none_') + '\n',
    'NOTIFICATIONS.md': hdr('Notifications') + (loadAll('note').slice().reverse().map(n => `- [${n.status}] ${n.created} ${n.title}${n.link ? ' (' + n.link + ')' : ''}`).join('\n') || '_none_') + '\n',
  };
  for (const [n, t] of Object.entries(files)) fs.writeFileSync(path.join(v, n), t);
  return Object.keys(files);
}
// Context loading: which files a role should read, with a rough size (characters / 4 is an ESTIMATE of tokens, not a measurement).
export function context(role) {
  const roles = JSON.parse(fs.readFileSync(path.join(ROOT, 'roles.json'), 'utf8')); const r = roles[role]; if (!r) die('unknown role ' + role + '. Known: ' + Object.keys(roles).join(', '));
  const repo = path.resolve(ROOT, '..'); let chars = 0; const rows = [];
  for (const f of r.load) { const p = path.join(repo, f); const n = fs.existsSync(p) ? fs.statSync(p).size : -1; if (n > 0) chars += n; rows.push({ file: f, bytes: n }); }
  return { role, budget_tokens: r.budget, max_tokens: r.max, model: r.model, estimated_context_tokens: Math.round(chars / 4), files: rows, never_load: r.never };
}

function opts(argv) { const o = {}, rest = []; for (let i = 0; i < argv.length; i++) { if (argv[i].startsWith('--')) { o[argv[i].slice(2)] = argv[++i] ?? 'yes'; } else rest.push(argv[i]); } return { o, rest }; }
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  const [cmd, ...a] = process.argv.slice(2); const { o, rest } = opts(a);
  if (cmd === 'new') { const r = create(rest[0], o); console.log(r.id); }
  else if (cmd === 'set') { const r = setField(rest[0], rest[1], rest.slice(2).join(' ') || o.value || die('set <id> <field> <value> [--decided_by who]')); if (o.decided_by) setField(rest[0], 'decided_by', o.decided_by); console.log(`${r.id} ${rest[1]}=${rest.slice(2).join(' ')}`); }
  else if (cmd === 'approve') { setField(rest[0], 'decided_by', o.decided_by || die('approve <id> --decided_by "Kyle, thread/time"')); setField(rest[0], 'status', 'approved'); console.log(rest[0] + ' approved'); }
  else if (cmd === 'fail') { const x = fail(rest[0], rest.slice(1).join(' ') || 'unspecified'); console.log(`${x.task.id} attempts=${x.task.attempts} status=${x.task.status}` + (x.blocker ? ` blocker=${x.blocker.id}` : '')); }
  else if (cmd === 'list') { const ks = rest[0] ? [rest[0]] : Object.keys(KINDS); for (const k of ks) for (const r of loadAll(k)) if (!o.status || r.status === o.status) console.log(line(r)); }
  else if (cmd === 'status') console.log(statusText());
  else if (cmd === 'render') console.log('wrote views/' + render().join(', views/'));
  else if (cmd === 'validate') { const p = problems(); if (p.length) { p.forEach(x => console.log('PROBLEM ' + x)); process.exit(1); } console.log('ledger ok'); }
  else if (cmd === 'stale') { const s = stale(+o.days || 3); s.forEach(t => console.log(line(t) + ' last updated ' + t.updated)); if (!s.length) console.log('nothing stale'); }
  else if (cmd === 'context') console.log(JSON.stringify(context(rest[0] || die('context <role>')), null, 1));
  else console.log(`ledger commands:
  new <task|approval|rec|blocker|note> --title "..." [--owner x --tier S|M|L --needs_approval yes ...]
  set <id> <field> <value>        (status changes are gated: approval, QA, valid status)
  approve <id> --decided_by "Kyle, thread, time"
  fail <task-id> <reason>         (counts attempts; past max_attempts the task is blocked and a blocker is created)
  list [kind] [--status s] | status | stale [--days n] | render | validate | context <role>`);
}
