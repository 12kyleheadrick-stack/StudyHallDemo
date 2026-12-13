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
const c = cli('new', 'task', '--title', 'Flaky', '--owner', 'developer', '--max_attempts', '1').out;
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
// the committed repo ledger itself must stay valid
const real = spawnSync('node', [path.join(repo, 'team/ledger.mjs'), 'validate'], { encoding: 'utf8' }); t('repo ledger validates', real.status === 0, real.stdout + real.stderr);
// agent files exist with the required front matter
for (const n of ['prompt-engineer', 'researcher', 'qa-reviewer', 'knowledge-keeper', 'team-optimizer']) { const s = fs.readFileSync(path.join(repo, '.claude/agents', n + '.md'), 'utf8'); t('agent ' + n + ' front matter', new RegExp(`^---\\nname: ${n}\\ndescription: .+\\ntools: .+`, 'm').test(s)); }
const qa = fs.readFileSync(path.join(repo, '.claude/agents/qa-reviewer.md'), 'utf8'); t('qa-reviewer has no write tools', !/tools:.*(Edit|Write)/.test(qa));
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
