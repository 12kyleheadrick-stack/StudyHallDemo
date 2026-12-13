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
const RESERVED = ['id', 'kind', 'status', 'created', 'updated', 'file', 'body', 'attempts', 'decided_by']; // never settable from the command line except through their own gated commands
const GATE_FIELDS = ['needs_approval', 'qa_required', 'max_attempts', 'tier']; // fixed when the task is created; changing one is a deliberate hand edit reviewed in git
const KEY_RE = /^[a-z][a-z0-9_]*$/;
const NUM_FIELDS = ['attempts', 'max_attempts'];
const today = () => new Date().toISOString().slice(0, 10);
const die = m => { console.error('ERROR: ' + m); process.exit(1); };

export function parse(text) {
  const m = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(text); if (!m) throw new Error('missing front matter');
  const f = {}; for (const line of m[1].split('\n')) { const i = line.indexOf(':'); if (i > 0) f[line.slice(0, i).trim()] = line.slice(i + 1).trim(); }
  f.body = m[2].trim(); return f;
}
export function serialize(f) {
  const { body = '', ...rest } = f;
  return '---\n' + Object.entries(rest).filter(([k]) => KEY_RE.test(k)).map(([k, v]) => `${k}: ${String(v).replace(/\n/g, ' ')}`).join('\n') + '\n---\n' + body + (body ? '\n' : '');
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
  for (const k of Object.keys(fields)) { fields[k] = String(fields[k]).trim(); if (!fields[k]) die(`--${k} is empty`); if (!KEY_RE.test(k)) die(`bad field name "${k}"`); if (RESERVED.includes(k)) die(`--${k} cannot be set when creating a ${kind}`); if (kind === 'task' && k === 'qa') die('--qa cannot be set when creating a task'); }
  const r = { ...fields, id, kind, status: K.first, created: today(), updated: today() };
  for (const k of REQUIRED[kind]) if (!r[k]) die(`${kind} needs --${k}`);
  if (kind === 'approval' && !loadAll('task').some(x => x.id === r.task)) die(`approval --task ${r.task} is not an existing task`);
  if (kind === 'task') { for (const k of NUM_FIELDS) if (r[k] !== undefined && !/^\d+$/.test(r[k])) die(`${k} must be a whole number`); r.tier ||= 'M'; r.attempts ||= '0'; r.max_attempts ||= '2'; r.needs_approval ||= 'no'; r.qa_required ||= 'yes'; r.qa ||= 'none'; if (!TIERS.includes(r.tier)) die('tier must be S, M or L'); }
  for (const k of ['needs_approval', 'qa_required']) if (kind === 'task' && !['yes', 'no'].includes(r[k])) die(`${k} must be yes or no`);
  if (kind === 'blocker') r.needs_user = r.needs_user === 'yes' ? 'yes' : 'no';
  if (kind === 'blocker' && r.task) { const tk = loadAll('task').find(x => x.id === r.task); if (!tk) die(`blocker --task ${r.task} is not an existing task`); if (['done', 'cancelled'].includes(tk.status)) die(`task is ${tk.status}`); if (tk.status !== 'blocked') { tk.status = 'blocked'; tk.updated = today(); if (tk.qa === 'pass') tk.qa = 'none'; write(tk); } }
  fs.mkdirSync(dirOf(kind), { recursive: true }); r.file = path.join(dirOf(kind), id + '.md'); write(r); return r;
}

// Gates: approvals are never implicit, QA is required before done, retries are bounded.
export function setField(id, key, value, internal = false) {
  const r = find(id); if (!r) die('no such record ' + id);
  const K = KINDS[r.kind];
  if (!KEY_RE.test(key)) die(`bad field name "${key}"`);
  if (['id', 'kind', 'created', 'updated', 'file', 'body', 'attempts'].includes(key)) die(`${key} cannot be changed with set`);
  if (GATE_FIELDS.includes(key) && r.kind === 'task') die(`${key} is fixed at creation; changing it is a hand edit that must go through review (git history is the audit trail)`);
  if (['approval', 'blocker'].includes(r.kind) && key === 'task') die('a record cannot be re-pointed at another task: create a new one');
  if (key === 'decided_by' && !internal) die('decided_by is set only by the approve command');
  value = String(value).trim(); if (!value) die('empty value');
  if (r.kind === 'blocker' && key === 'needs_user' && !['yes', 'no'].includes(value)) die('needs_user must be yes or no');
  if (r.kind === 'task' && ['done', 'cancelled'].includes(r.status) && key === 'qa') die(`task is ${r.status}; reopen it with status rework first`);
  if (r.kind === 'approval' && key === 'status' && !internal && !['rejected', 'expired'].includes(value)) die('an approval becomes approved only through the approve command; set can only reject or expire a pending one');
  if (r.kind === 'approval' && key === 'status' && r.status !== 'pending' && !internal) die(`approval is ${r.status}; it is final. Create a new approval to revisit`);
  if (r.kind === 'rec' && key === 'status' && value === 'approved' && !internal) die('a recommendation becomes approved only through the approve command');
  if (key === 'status') {
    if (!K.statuses.includes(value)) die(`${r.kind} status must be one of ${K.statuses.join(', ')}`);
    if (r.kind === 'task') {
      if (!['blocked', 'cancelled'].includes(value) && loadAll('blocker').some(b => b.task === r.id && b.status === 'open')) die(`${r.id} has an open blocker; resolve it first (set <blocker-id> status resolved)`);
      if (['in_progress', 'in_qa', 'done'].includes(value) && r.needs_approval === 'yes') {
        const a = loadAll('approval').filter(x => x.task === r.id);
        if (!a.some(x => x.status === 'approved' && x.decided_by)) die(`${r.id} needs an approved approval record before ${value} (silence is never approval)`);
      }
      if (value === 'done' && r.qa_required === 'yes' && r.qa !== 'pass') die(`${r.id} cannot be done: qa is "${r.qa}", needs "pass" from an independent review`);
    }
    if (r.kind === 'approval' && value === 'approved' && !r.decided_by && !internal) die('approval needs --decided_by (who said yes, with where/when) before approved');
  }
  if (r.kind === 'task' && key === 'qa' && !['none', 'pass', 'fail'].includes(value)) die('qa must be none, pass or fail');
  if (r.kind === 'task' && key === 'status' && r.status === 'done' && value !== 'done') r.qa = 'none';
  if (r.kind === 'task' && key === 'status' && ['rework', 'in_progress', 'proposed', 'approved', 'awaiting_approval', 'blocked', 'cancelled'].includes(value) && r.qa === 'pass') r.qa = 'none'; // changed work needs a new review
  r[key] = value; r.updated = today();
  if (r.kind === 'blocker' && key === 'status' && value === 'open' && r.task) { const tk = loadAll('task').find(x => x.id === r.task); if (tk && !['done', 'cancelled', 'blocked'].includes(tk.status)) { tk.status = 'blocked'; tk.updated = today(); if (tk.qa === 'pass') tk.qa = 'none'; write(tk); } }
  if (r.kind === 'task' && key === 'qa' && value === 'fail' && !['in_progress', 'in_qa', 'rework', 'done'].includes(r.status)) die(`qa fail only applies to work under review, task is ${r.status}`);
  if (r.kind === 'task' && key === 'qa' && value === 'fail') { if (loadAll('blocker').some(b => b.task === r.id && b.status === 'open')) die(`${r.id} has an open blocker; resolve it first`); bump(r, 'independent QA review failed'); }
  write(r); return r;
}
function bump(r, reason) { // one failed attempt: count it, go to rework, or block and open a linked blocker past the limit
  r.attempts = String(+r.attempts + 1); r.last_error = reason; r.updated = today(); let b = null;
  if (+r.attempts > +r.max_attempts) { r.status = 'blocked'; b = create('blocker', { title: `${r.id} failed ${r.attempts} times`, impact: r.title, needs_user: 'no', tried: reason, task: r.id }); } else r.status = 'rework';
  return b;
}
export function fail(id, reason) { // retry bookkeeping: count attempts, then raise a blocker instead of looping
  const r = find(id); if (!r || r.kind !== 'task') die('fail needs a task id');
  if (loadAll('blocker').some(b => b.task === r.id && b.status === 'open')) die(`${r.id} has an open blocker; resolve it first`);
  if (!['approved', 'in_progress', 'in_qa', 'rework'].includes(r.status)) die(`cannot record a failure on a task that is ${r.status}`);
  if (r.qa === 'pass') r.qa = 'none';
  const b = bump(r, reason);
  write(r); return { task: r, blocker: b };
}

export function problems() {
  const out = []; const seen = new Set();
  for (const kind of Object.keys(KINDS)) for (const r of loadAll(kind)) {
    const K = KINDS[kind], tag = r.id || path.basename(r.file);
    if (seen.has(r.id)) out.push(`${tag}: duplicate id`); seen.add(r.id);
    if (path.basename(r.file) !== r.id + '.md') out.push(`${tag}: file name does not match id`);
    for (const k of Object.keys(r)) if (k !== 'file' && k !== 'body' && !KEY_RE.test(k)) out.push(`${tag}: bad field name "${k}"`);
    if (!K.statuses.includes(r.status)) out.push(`${tag}: bad status "${r.status}"`);
    for (const k of REQUIRED[kind]) if (!r[k]) out.push(`${tag}: missing ${k}`);
    if (kind === 'task') {
      if (['in_progress', 'in_qa', 'done'].includes(r.status) && r.needs_approval === 'yes' && !loadAll('approval').some(a => a.task === r.id && a.status === 'approved' && a.decided_by)) out.push(`${tag}: ${r.status} without approved approval`);
      if (!['blocked', 'cancelled'].includes(r.status) && loadAll('blocker').some(b => b.task === r.id && b.status === 'open')) out.push(`${tag}: ${r.status} while it has an open blocker`);
      if (r.status === 'done' && r.qa_required === 'yes' && r.qa !== 'pass') out.push(`${tag}: done without qa pass`);
      for (const k of ['needs_approval', 'qa_required']) if (!['yes', 'no'].includes(r[k])) out.push(`${tag}: ${k} must be yes or no`);
      for (const k of NUM_FIELDS) if (!/^\d+$/.test(r[k] ?? '')) out.push(`${tag}: ${k} is not a whole number`);
      if (+r.attempts > +r.max_attempts && r.status !== 'blocked' && !loadAll('blocker').some(b => b.task === r.id)) out.push(`${tag}: retried past the limit with no blocker recorded`);
    }
    if (kind === 'approval' && !loadAll('task').some(x => x.id === r.task)) out.push(`${tag}: approval points at unknown task ${r.task}`);
    if (kind === 'rec' && ['approved', 'implemented'].includes(r.status) && !r.decided_by) out.push(`${tag}: ${r.status} recommendation without decided_by`);
    if (kind === 'blocker' && !['yes', 'no'].includes(r.needs_user)) out.push(`${tag}: needs_user must be yes or no`);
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
  else if (cmd === 'set') { const r = setField(rest[0], rest[1], rest.slice(2).join(' ') || o.value || die('set <id> <field> <value> [--decided_by who]')); console.log(`${r.id} ${rest[1]}=${rest.slice(2).join(' ')}`); }
  else if (cmd === 'approve') { const ap = find(rest[0]); if (!ap || !['approval', 'rec'].includes(ap.kind)) die('approve needs an approval or recommendation id'); const ok = ap.kind === 'approval' ? ['pending'] : ['suggested', 'awaiting_approval']; if (!ok.includes(ap.status)) die(`${ap.kind} is ${ap.status}; only ${ok.join(' or ')} can be approved (create a new record to revisit)`); const who = o.decided_by || die('approve <id> --decided_by "Kyle, thread/time"'); setField(rest[0], 'decided_by', who, true); setField(rest[0], 'status', 'approved', true); console.log(rest[0] + ' approved'); }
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
