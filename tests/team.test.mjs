// Tests for the AI-team ledger (team/ledger.mjs). Runs against a temp directory, never the real records.
// Usage: node tests/team.test.mjs   -> prints "N passed, M failed"
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'team-')); fs.mkdirSync(path.join(tmp, 'team')); fs.copyFileSync(path.join(repo, 'team/roles.json'), path.join(tmp, 'team/roles.json'));
const dir = path.join(tmp, 'team');
const cli = (...a) => { const r = spawnSync('node', [path.join(repo, 'team/ledger.mjs'), ...a], { env: { ...process.env, TEAM_DIR: dir }, encoding: 'utf8' }); return { ok: r.status === 0, out: (r.stdout + r.stderr).trim() }; };
let pass = 0, fail = 0; const t = (name, cond, extra = '') => { if (cond) pass++; else { fail++; console.log('FAIL ' + name + ' ' + extra); } };

const a = cli('new', 'task', '--title', 'Build thing', '--owner', 'developer', '--tier', 'M', '--needs_approval', 'yes'); const id = a.out;
t('task created with unique id', a.ok && /^T-\d{8}-[a-z0-9]{4}$/.test(id), a.out);
const b = cli('new', 'task', '--title', 'Other', '--owner', 'developer'); t('ids differ', b.out !== id);
t('missing owner rejected', !cli('new', 'task', '--title', 'x').ok);
t('bad tier rejected', !cli('new', 'task', '--title', 'x', '--owner', 'o', '--tier', 'XL').ok);
t('start blocked without approval', !cli('set', id, 'status', 'in_progress').ok);
const ap = cli('new', 'approval', '--title', 'OK to build?', '--task', id, '--why', 'tier M', '--action', 'build', '--risk', 'low').out;
t('still blocked while approval pending', !cli('set', id, 'status', 'in_progress').ok);
t('approval cannot be approved without decided_by', !cli('set', ap, 'status', 'approved').ok);
t('approve with decided_by', cli('approve', ap, '--decided_by', 'Kyle, test').ok);
t('start allowed after approval', cli('set', id, 'status', 'in_progress').ok);
t('bad status rejected', !cli('set', id, 'status', 'flying').ok);
t('done blocked without QA pass', !cli('set', id, 'status', 'done').ok);
t('qa fail sends task to rework', cli('set', id, 'qa', 'fail').ok && /rework/.test(cli('list', 'task', '--status', 'rework').out));
t('qa invalid value rejected', !cli('set', id, 'qa', 'maybe').ok);
t('qa pass then done', cli('set', id, 'qa', 'pass').ok && cli('set', id, 'status', 'done').ok);
// retries and recovery
const c = cli('new', 'task', '--title', 'Flaky', '--owner', 'developer', '--max_attempts', '1').out; cli('set', c, 'status', 'in_progress');
t('first failure goes to rework', /attempts=1 status=rework/.test(cli('fail', c, 'timeout').out));
const f2 = cli('fail', c, 'timeout again').out; t('second failure blocks and opens blocker', /status=blocked blocker=B-/.test(f2), f2);
t('blocker is listed', /Flaky|failed 2 times/.test(cli('list', 'blocker').out));
// state survives a "restart" (every command is a fresh process reading disk)
t('resume: state reloaded from disk', /\[done\]/.test(cli('list', 'task', '--status', 'done').out) && /\[blocked\]/.test(cli('list', 'task', '--status', 'blocked').out));
// recommendations and notes
const r = cli('new', 'rec', '--title', 'Use sonnet for QA of docs', '--why', 'cost', '--benefit', 'less tokens', '--complexity', 'low', '--cost', '$0', '--risk', 'lower rigor', '--priority', 'P3').out;
t('rec created as suggested', /\[suggested\]/.test(cli('list', 'rec').out));
t('rec moves to rejected', cli('set', r, 'status', 'rejected').ok && /\[rejected\]/.test(cli('list', 'rec', '--status', 'rejected').out));
t('note created unread', cli('new', 'note', '--title', 'Milestone').ok && /unread/.test(cli('list', 'note').out));
cli('new', 'blocker', '--title', 'Needs Kyle login', '--impact', 'sync', '--needs_user', 'yes');
// render and validate
t('render writes views', cli('render').ok && fs.existsSync(path.join(dir, 'views/STATUS.md')) && /Needs Kyle login/.test(fs.readFileSync(path.join(dir, 'views/BLOCKERS.md'), 'utf8')));
t('status mentions counts', /Open blockers: 2 \(1 need Kyle\)/.test(cli('status').out), cli('status').out);
t('validate ok on healthy ledger', cli('validate').ok);
// tampering is caught
const tf = path.join(dir, 'records/tasks', id + '.md'); const orig = fs.readFileSync(tf, 'utf8');
fs.writeFileSync(tf, orig.replace('qa: pass', 'qa: none')); t('validate catches done without qa pass', !cli('validate').ok);
fs.writeFileSync(tf, orig.replace(/status: done/, 'status: bogus')); t('validate catches bad status', !cli('validate').ok);
fs.writeFileSync(tf, orig); t('validate ok again', cli('validate').ok);
const apf = path.join(dir, 'records/approvals', ap + '.md'); const apo = fs.readFileSync(apf, 'utf8');
fs.writeFileSync(apf, apo.replace(/decided_by: .*\n/, '')); t('validate catches approved without decided_by', !cli('validate').ok); fs.writeFileSync(apf, apo);
// staleness
const old = orig.replace(/updated: .*/, 'updated: 2020-01-01').replace(/status: done/, 'status: in_progress'); fs.writeFileSync(tf, old);
t('stale detects old in_progress', new RegExp(id).test(cli('stale').out)); fs.writeFileSync(tf, orig);
// context loading (token efficiency): QA gets few files, never the whole repo
const ctx = JSON.parse(cli('context', 'qa-reviewer').out); t('qa context is small list', ctx.files.length <= 3 && ctx.model === 'opus');
t('unknown role rejected', !cli('context', 'nobody').ok);
const roles = JSON.parse(fs.readFileSync(path.join(repo, 'team/roles.json'), 'utf8')); t('every role has budget <= max', Object.entries(roles).filter(([k]) => k[0] !== '_').every(([, v]) => v.budget <= v.max));
// regression tests for defects found by the independent QA review of PR #56
{ const g = cli('new', 'task', '--title', 'Gate', '--owner', 'o', '--needs_approval', 'yes').out;
  t('cannot switch needs_approval off', !cli('set', g, 'needs_approval', 'no').ok);
  t('cannot switch qa_required off', !cli('set', g, 'qa_required', 'no').ok);
  t('cannot set decided_by via set', !cli('set', g, 'decided_by', 'me').ok);
  t('cannot set attempts via set', !cli('set', g, 'attempts', '0').ok);
  t('newline in key rejected', !cli('set', g, 'x\nstatus', 'done').ok);
  t('create cannot preset status', !cli('new', 'task', '--title', 'x', '--owner', 'o', '--status', 'done').ok);
  t('create cannot preset qa', !cli('new', 'task', '--title', 'x', '--owner', 'o', '--qa', 'PASS').ok);
  t('create cannot set id', !cli('new', 'task', '--title', 'x', '--owner', 'o', '--id', '../../evil').ok);
  t('non-numeric max_attempts rejected', !cli('new', 'task', '--title', 'x', '--owner', 'o', '--max_attempts', 'abc').ok);
  const ag = cli('new', 'approval', '--title', 'a', '--task', g, '--why', 'w', '--action', 'a', '--risk', 'r').out;
  const agf = path.join(dir, 'records/approvals', ag + '.md'); fs.writeFileSync(agf, fs.readFileSync(agf, 'utf8').replace('status: pending', 'status: approved'));
  t('hand-edited approval without decided_by does not open the gate', !cli('set', g, 'status', 'in_progress').ok);
  t('validate flags that hand edit', !cli('validate').ok); fs.unlinkSync(agf); }
// regression tests for QA round 2
{ const g1 = cli('new', 'task', '--title', 'G1', '--owner', 'o', '--needs_approval', 'yes').out, g2 = cli('new', 'task', '--title', 'G2', '--owner', 'o', '--needs_approval', 'yes').out;
  const a1 = cli('new', 'approval', '--title', 'a', '--task', g1, '--why', 'w', '--action', 'a', '--risk', 'r').out; cli('approve', a1, '--decided_by', 'Kyle, test');
  t('approval cannot be moved to another task', !cli('set', a1, 'task', g2).ok && !cli('set', g2, 'status', 'in_progress').ok);
  t('approve on an already approved approval refused', !cli('approve', a1, '--decided_by', 'x').ok);
  const rj = cli('new', 'approval', '--title', 'r', '--task', g2, '--why', 'w', '--action', 'a', '--risk', 'r').out; cli('set', rj, 'status', 'rejected');
  t('rejected approval cannot be approved', !cli('approve', rj, '--decided_by', 'x').ok);
  t('approve on a task refused and writes nothing', !cli('approve', g1, '--decided_by', 'x').ok && !/decided_by/.test(fs.readFileSync(path.join(dir, 'records/tasks', g1 + '.md'), 'utf8')));
  t('yes/no typo rejected', !cli('new', 'task', '--title', 'x', '--owner', 'o', '--needs_approval', 'Yes').ok && !cli('new', 'task', '--title', 'x', '--owner', 'o', '--qa_required', 'maybe').ok);
  cli('set', g1, 'status', 'in_progress'); cli('set', g1, 'qa', 'pass'); cli('fail', g1, 'regression found');
  t('a failure clears an earlier qa pass', !cli('set', g1, 'status', 'done').ok);
  cli('set', g1, 'qa', 'pass'); cli('set', g1, 'status', 'done'); t('done task cannot take a failure', !cli('fail', g1, 'late').ok);
  cli('set', g1, 'status', 'rework'); t('moving back to rework clears qa pass', !cli('set', g1, 'status', 'done').ok);
  const b0 = cli('new', 'task', '--title', 'B0', '--owner', 'o', '--max_attempts', '0').out; cli('set', b0, 'status', 'in_progress'); cli('fail', b0, 'e'); t('fail on blocked task refused', !cli('fail', b0, 'again').ok && cli('validate').ok); }
// regression tests for QA round 3
{ const g = cli('new', 'task', '--title', 'R3', '--owner', 'o', '--needs_approval', 'yes').out;
  t('approval for unknown task refused', !cli('new', 'approval', '--title', 'a', '--task', 'T-nope', '--why', 'w', '--action', 'a', '--risk', 'r').ok);
  const a = cli('new', 'approval', '--title', 'a', '--task', g, '--why', 'w', '--action', 'a', '--risk', 'r').out;
  t('set cannot approve an approval', !cli('set', a, 'status', 'approved').ok);
  cli('approve', a, '--decided_by', 'Kyle, test'); cli('set', a, 'status', 'rejected');
  t('approved approval is final (no reject after the fact)', /approved/.test(cli('list', 'approval', '--status', 'approved').out));
  const a2 = cli('new', 'approval', '--title', 'b', '--task', g, '--why', 'w', '--action', 'a', '--risk', 'r').out; cli('set', a2, 'status', 'rejected');
  t('rejected approval cannot be re-approved or reopened', !cli('set', a2, 'status', 'approved').ok && !cli('set', a2, 'status', 'pending').ok && !cli('approve', a2, '--decided_by', 'x').ok);
  const rc = cli('new', 'rec', '--title', 'r', '--why', 'w', '--benefit', 'b', '--complexity', 'low', '--cost', '$0', '--risk', 'r', '--priority', 'P2').out;
  t('rec cannot be approved through set', !cli('set', rc, 'status', 'approved').ok);
  t('rec approved through approve with decided_by', cli('approve', rc, '--decided_by', 'Kyle, test').ok && /approved/.test(cli('list', 'rec', '--status', 'approved').out));
  t('blank title rejected', !cli('new', 'task', '--title', '   ', '--owner', 'o').ok);
  const q = cli('new', 'task', '--title', 'Q', '--owner', 'o').out; cli('set', q, 'status', 'in_progress'); cli('set', q, 'qa', 'pass'); cli('set', q, 'status', 'blocked'); cli('set', q, 'status', 'in_qa');
  t('qa pass cleared by blocked', !cli('set', q, 'status', 'done').ok);
  cli('set', q, 'status', 'cancelled'); t('qa cannot be set on a cancelled task', !cli('set', q, 'qa', 'fail').ok);
  const bl = cli('new', 'blocker', '--title', 'b', '--impact', 'i', '--needs_user', 'yes').out; t('needs_user must be yes/no', !cli('set', bl, 'needs_user', 'maybe').ok); }
// regression tests for QA round 4
{ const x = cli('new', 'task', '--title', 'Blk', '--owner', 'o', '--max_attempts', '0').out; cli('set', x, 'status', 'in_progress');
  const out = cli('fail', x, 'boom').out; const bid = (/blocker=(B-[\w-]+)/.exec(out) || [])[1];
  t('fail past limit opens a linked blocker', !!bid, out);
  t('blocked task cannot go back to work while blocker open', !cli('set', x, 'status', 'rework').ok && !cli('set', x, 'status', 'in_progress').ok);
  cli('set', x, 'qa', 'pass'); t('blocked task cannot be done while blocker open', !cli('set', x, 'status', 'done').ok);
  cli('set', bid, 'status', 'resolved'); t('after blocker resolved the task can resume', cli('set', x, 'status', 'rework').ok && cli('validate').ok);
  const d = cli('new', 'task', '--title', 'Dn', '--owner', 'o').out; cli('set', d, 'status', 'in_progress'); cli('set', d, 'qa', 'pass'); cli('set', d, 'status', 'done'); cli('set', d, 'status', 'in_qa');
  t('leaving done clears qa pass', !cli('set', d, 'status', 'done').ok); }
// regression tests for QA round 5
{ const y = cli('new', 'task', '--title', 'Y', '--owner', 'o', '--max_attempts', '0').out; cli('set', y, 'status', 'in_progress');
  const bid = (/blocker=(B-[\w-]+)/.exec(cli('fail', y, 'e').out) || [])[1];
  t('qa fail cannot lift a blocked task while blocker open', !cli('set', y, 'qa', 'fail').ok && /\[blocked\]/.test(cli('list', 'task', '--status', 'blocked').out));
  t('blocker cannot be unlinked from its task', !cli('set', bid, 'task', 'none').ok);
  cli('set', bid, 'status', 'resolved'); cli('set', y, 'status', 'rework'); cli('fail', y, 'again');
  t('re-failing after a resolved blocker keeps the ledger valid', cli('validate').ok); }
// regression tests for QA round 6
{ const u = cli('new', 'task', '--title', 'U', '--owner', 'o', '--max_attempts', '1').out; cli('set', u, 'status', 'in_progress');
  cli('set', u, 'qa', 'fail'); t('a QA fail counts as an attempt', /attempts: 1/.test(fs.readFileSync(path.join(dir, 'records/tasks', u + '.md'), 'utf8')));
  cli('set', u, 'status', 'in_progress'); cli('set', u, 'qa', 'fail');
  t('repeated QA fails past the limit block the task and open a blocker', /\[blocked\]/.test(cli('list', 'task', '--status', 'blocked').out) && new RegExp(u).test(cli('list', 'blocker').out + fs.readFileSync(path.join(dir, 'records/tasks', u + '.md'), 'utf8')) && cli('validate').ok);
  const w = cli('new', 'task', '--title', 'W', '--owner', 'o').out; cli('set', w, 'status', 'in_progress'); cli('new', 'blocker', '--title', 'x', '--impact', 'i', '--needs_user', 'no', '--task', w);
  t('a linked blocker moves the task to blocked', /\[blocked\] W/.test(cli('list', 'task', '--status', 'blocked').out) && cli('validate').ok);
  t('blocker for unknown task refused', !cli('new', 'blocker', '--title', 'x', '--impact', 'i', '--needs_user', 'no', '--task', 'T-nope').ok); }
// regression tests for QA round 7
{ const v = cli('new', 'task', '--title', 'V', '--owner', 'o').out; cli('set', v, 'status', 'in_progress');
  const vb = cli('new', 'blocker', '--title', 'x', '--impact', 'i', '--needs_user', 'no', '--task', v).out; cli('set', vb, 'status', 'resolved'); cli('set', v, 'status', 'in_progress');
  cli('set', vb, 'status', 'open'); t('reopening a linked blocker blocks its task again', /\[blocked\] V/.test(cli('list', 'task', '--status', 'blocked').out) && cli('validate').ok);
  t('fail refused while blocker open', !cli('fail', v, 'x').ok);
  const pq = cli('new', 'task', '--title', 'PQ', '--owner', 'o').out; t('qa fail refused on a task not under review', !cli('set', pq, 'qa', 'fail').ok); }
// the committed repo ledger itself must stay valid
const real = spawnSync('node', [path.join(repo, 'team/ledger.mjs'), 'validate'], { encoding: 'utf8' }); t('repo ledger validates', real.status === 0, real.stdout + real.stderr);
// agent files exist with the required front matter
for (const n of ['prompt-engineer', 'researcher', 'qa-reviewer', 'knowledge-keeper', 'team-optimizer', 'mobile-engineer']) { const s = fs.readFileSync(path.join(repo, '.claude/agents', n + '.md'), 'utf8'); t('agent ' + n + ' front matter', new RegExp(`^---\\nname: ${n}\\ndescription: .+\\ntools: .+`, 'm').test(s)); }
const qa = fs.readFileSync(path.join(repo, '.claude/agents/qa-reviewer.md'), 'utf8'); t('qa-reviewer has no write tools', !/tools:.*(Edit|Write)/.test(qa));
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
