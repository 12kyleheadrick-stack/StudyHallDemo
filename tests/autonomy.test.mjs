// Tests for Autonomous Development Mode (team/autonomy.mjs). Runs against a temp directory with a fake clock, never the real records.
// Usage: node tests/autonomy.test.mjs   -> prints "N passed, M failed"
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'auto-')); const dir = path.join(tmp, 'team'); fs.mkdirSync(dir);
fs.writeFileSync(path.join(tmp, 'DECISIONS.md'), '# Decisions\n\n| Date | Topic | Status | What |\n|---|---|---|---|\n| 2026-12-12 | Client side telemetry | Rejected | no |\n| 2026-12-13 | Streak badges | Done | shipped |\n\n## Later notes\n- a bullet section after the table\n');
let NOW = '2026-12-15T10:00:00Z';
const run = (script, ...a) => { const r = spawnSync('node', [path.join(repo, 'team', script), ...a], { env: { ...process.env, TEAM_DIR: dir, AUTONOMY_NOW: NOW }, encoding: 'utf8' }); return { ok: r.status === 0, out: (r.stdout + r.stderr).trim() }; };
const au = (...a) => run('autonomy.mjs', ...a); const led = (...a) => run('ledger.mjs', ...a);
const J = r => { try { return JSON.parse(r.out); } catch { return {}; } };
let pass = 0, fail = 0; const t = (name, cond, extra = '') => { if (cond) pass++; else { fail++; console.log('FAIL ' + name + ' ' + extra); } };

// ---- Phase 1: state, stop time, usage windows, planner ----
t('inactive by default', J(au('status')).status === 'inactive');
t('tick idle when inactive', J(au('tick')).action === 'idle');
t('start needs reset', !au('start', '--used', '10', '--stop', '5h').ok);
t('start rejects past stop', !au('start', '--used', '10', '--reset', '2026-12-15T13:00:00Z', '--stop', '2026-12-15T09:00:00Z').ok);
t('start rejects bad stop text', !au('start', '--used', '10', '--reset', '2026-12-15T13:00:00Z', '--stop', 'soon').ok);
t('negative window rejected', !au('start', '--used', '10', '--reset', '2026-12-15T13:00:00Z', '--stop', '5h', '--window_hours', '-1').ok);
t('non-numeric used rejected (percent)', !au('start', '--used', 'abc', '--reset', '2026-12-15T13:00:00Z', '--stop', '5h').ok);
t('non-numeric used rejected (tokens)', !au('start', '--limit_type', 'tokens', '--allowance', '100', '--used', 'abc', '--reset', '2026-12-15T13:00:00Z', '--stop', '5h').ok);
t('absurd utc offset rejected', !au('start', '--used', '10', '--reset', '2026-12-15T13:00:00Z', '--stop', '18:00', '--utc_offset', '+99:99').ok);
t('start rejects used over 100', !au('start', '--used', '140', '--reset', '2026-12-15T13:00:00Z', '--stop', '5h').ok);
t('start rejects unknown autonomy', !au('start', '--used', '10', '--reset', '2026-12-15T13:00:00Z', '--stop', '5h', '--autonomy', 'wild').ok);
t('start rejects reset in the past', !au('start', '--used', '10', '--reset', '2026-12-15T09:00:00Z', '--stop', '5h').ok);
t('token limits need an allowance', !au('start', '--limit_type', 'tokens', '--used', '5', '--reset', '2026-12-15T13:00:00Z', '--stop', '5h').ok);
const s1 = au('start', '--used', '40', '--reset', '2026-12-15T13:00:00Z', '--stop', '5h', '--autonomy', 'balanced'); t('start ok', s1.ok, s1.out);
t('stop time is now + 5h', J(s1).stop_at === '2026-12-15T15:00:00.000Z', s1.out);
t('cannot start twice', !au('start', '--used', '10', '--reset', '2026-12-15T13:00:00Z', '--stop', '5h').ok);
t('state file written', fs.existsSync(path.join(dir, 'autonomy/state.json')));
t('window math: 40% used leaves 45% usable', J(s1).window.usable_pct === 45 && J(s1).window.minutes_to_reset === 180, s1.out);
t('small task fits', J(au('plan', '--tier', 'S')).go === true);
t('medium task fits', J(au('plan', '--tier', 'M')).go === true);
au('usage', '--used', '82'); const pl = J(au('plan', '--tier', 'M')); t('medium refused when allowance is low', pl.go === false && /allowance/.test(pl.reason), JSON.stringify(pl));
t('refused task waits for the reset when it can still finish', /^2026-12-15T13:00/.test(pl.wait_until), JSON.stringify(pl));
au('usage', '--used', '40');
NOW = '2026-12-15T14:00:00Z'; const late = J(au('plan', '--tier', 'M')); t('refuses work that cannot finish before the stop time', late.go === false && /stop time/.test(late.reason), JSON.stringify(late));
t('small task still fits in the last hour', J(au('plan', '--tier', 'S')).go === true);
t('a reset since the last numbers assumes a fresh window', J(au('status')).window.assumed_reset === true && J(au('status')).window.used_pct === 0, au('status').out);
NOW = '2026-12-15T14:50:00Z'; t('tick finalizes when less than one small task is left', J(au('tick')).action === 'finalize', au('tick').out);
NOW = '2026-12-15T15:00:01Z'; t('tick finalizes at the stop time', J(au('tick')).action === 'finalize');
NOW = '2026-12-15T10:00:00Z';
// repeating windows
au('usage', '--reset', '2026-12-15T09:00:00Z'); t('stale reset time rolls forward by 5 h windows', J(au('status')).window.next_reset === '2026-12-15T14:00:00.000Z', au('status').out); au('usage', '--reset', '2026-12-15T13:00:00Z');
// stop time formats
const sTok = tmpStart(['--limit_type', 'tokens', '--allowance', '200', '--used', '50', '--stop', '2h']); t('token quota converted to percent', J(sTok).window?.used_pct === 25, sTok.out);
const sClock = tmpStart(['--used', '10', '--stop', '23:30', '--utc_offset', '-05:00']); t('HH:MM stop uses the given offset (23:30 EST = 04:30Z next day)', J(sClock).stop_at === '2026-12-16T04:30:00.000Z', sClock.out);
const sIso = tmpStart(['--used', '10', '--stop', '2026-12-16T07:00:00-05:00']); t('ISO date-time stop', J(sIso).stop_at === '2026-12-16T12:00:00.000Z', sIso.out);
function tmpStart(extra) { const s = au('status'); // run in a fresh dir so the main session stays running
  const d2 = fs.mkdtempSync(path.join(os.tmpdir(), 'auto2-')); fs.mkdirSync(path.join(d2, 'team')); const r = spawnSync('node', [path.join(repo, 'team/autonomy.mjs'), 'start', '--reset', '2026-12-15T13:00:00Z', ...extra], { env: { ...process.env, TEAM_DIR: path.join(d2, 'team'), AUTONOMY_NOW: NOW }, encoding: 'utf8' }); const st = spawnSync('node', [path.join(repo, 'team/autonomy.mjs'), 'status'], { env: { ...process.env, TEAM_DIR: path.join(d2, 'team'), AUTONOMY_NOW: NOW }, encoding: 'utf8' }); fs.rmSync(d2, { recursive: true, force: true }); return { ok: r.status === 0, out: r.status === 0 ? JSON.stringify({ stop_at: JSON.parse(r.stdout).stop_at, window: JSON.parse(st.stdout).window }) : r.stderr }; }

// ---- Phase 2: permissions gate (autonomy levels) ----
const g = (lvl, ...x) => J(au('gate', '--autonomy', lvl, ...x));
t('hard limits need Kyle at every level', ['supervised', 'balanced', 'high'].every(l => g(l, '--tier', 'S', '--categories', 'money').needs_approval));
t('each hard category is gated', ['delete_feature', 'saved_data', 'data_exposure', 'irreversible', 'out_of_scope', 'security_sensitive'].every(c => g('high', '--tier', 'S', '--categories', c).needs_approval));
t('supervised asks for medium work', g('supervised', '--tier', 'M').needs_approval);
t('supervised lets a small fix through', !g('supervised', '--tier', 'S').needs_approval);
t('balanced does ordinary work alone', !g('balanced', '--tier', 'M').needs_approval);
t('balanced asks for high-impact work', g('balanced', '--tier', 'L', '--high_impact', 'yes').needs_approval);
t('high does ordinary large work alone', !g('high', '--tier', 'L', '--high_impact', 'yes').needs_approval);

// ---- Phase 3: convene, debate, backlog, research ----
const add = (role, title, kind, ...x) => au('finding', 'add', '--role', role, '--title', title, '--kind', kind, ...x);
t('finding rejects unknown role', !add('wizard', 'x', 'bug').ok);
t('finding rejects unknown kind', !add('ux-engineer', 'x', 'chaos').ok);
const f1 = J(add('ux-engineer', 'Timer button is hard to hit on phones', 'ux', '--ux', '4', '--impact', '3', '--tier', 'S', '--complexity', '1')); t('finding created', f1.id === 'F-001', JSON.stringify(f1));
t('duplicate finding refused', !add('qa-reviewer', 'timer button is hard to hit on phones!', 'ux').ok);
const f2 = J(add('security-reliability-engineer', 'Saved data leaks into the share link', 'security', '--sec', '5', '--tier', 'M', '--categories', 'data_exposure')); 
const f3 = J(add('product-strategist', 'Add a study streak calendar', 'feature', '--value', '3', '--tier', 'M', '--complexity', '3'));
const f4 = J(add('system-architect', 'Rewrite the app in a framework', 'improvement', '--tier', 'L', '--complexity', '5', '--risk', '5'));
t('accept needs a challenge first', !au('finding', 'accept', 'F-001').ok);
t('role cannot challenge itself', !au('finding', 'challenge', 'F-001', '--by', 'ux-engineer', '--verdict', 'support', '--reason', 'x').ok);
t('challenge needs a reason', !au('finding', 'challenge', 'F-001', '--by', 'qa-reviewer', '--verdict', 'support').ok);
au('finding', 'challenge', 'F-001', '--by', 'qa-reviewer', '--verdict', 'support', '--reason', 'reproduced at 390px');
au('finding', 'challenge', 'F-002', '--by', 'qa-reviewer', '--verdict', 'support', '--reason', 'confirmed in the share code');
au('finding', 'challenge', 'F-003', '--by', 'performance-cost-engineer', '--verdict', 'support', '--reason', 'cheap, local only');
au('finding', 'challenge', 'F-004', '--by', 'researcher', '--verdict', 'oppose', '--reason', 'no CSP-safe framework build step, huge regression risk');
t('opposed with no supporter cannot be accepted', !au('finding', 'accept', 'F-004').ok);
const a1 = J(au('finding', 'accept', 'F-001')); t('accepted finding becomes a ledger task', /^T-/.test(a1.task?.id || ''), JSON.stringify(a1).slice(0, 200));
const a2 = J(au('finding', 'accept', 'F-002')); t('security finding is critical and ranked first', a2.critical === true && a2.score > a1.score, JSON.stringify([a1.score, a2.score]));
t('data exposure task needs approval', a2.task.needs_approval === 'yes' && a2.gate.needs_approval);
const a3 = J(au('finding', 'accept', 'F-003'));
t('double accept refused', !au('finding', 'accept', 'F-001').ok);
const rj = au('finding', 'reject', 'F-004', '--reason', 'framework rewrite rejected: no build step by design'); t('reject records to DECISIONS.md', rj.ok && /Rewrite the app in a framework/.test(fs.readFileSync(path.join(tmp, 'DECISIONS.md'), 'utf8')));
const dec = fs.readFileSync(path.join(tmp, 'DECISIONS.md'), 'utf8'); t('rejection goes inside the table, not after the bullets', dec.indexOf('Rewrite the app in a framework') < dec.indexOf('## Later notes'));
t('rejected idea cannot be re-found', !add('researcher', 'Rewrite the app in a framework', 'improvement').ok);
t('idea already in DECISIONS.md is refused without evidence', !add('researcher', 'Client side telemetry', 'feature').ok);
t('an idea recorded as Done is not treated as rejected', add('researcher', 'Streak badges for every topic', 'feature').ok && add('researcher', 'Streak badges', 'feature').ok);
t('...but allowed with new evidence', add('researcher', 'Client side telemetry', 'feature', '--evidence', 'new privacy-safe counter design').ok);
t('ledger stays valid with autonomy tasks', led('validate').ok, led('validate').out);
const tk = J(au('tick')); t('tick picks the critical security task? no: it needs approval, so it is skipped', tk.action === 'work' && tk.task === a3.task.id || tk.task === a1.task.id, JSON.stringify(tk));
t('tick reports why the security task was skipped', (tk.skipped || []).some(x => x.id === a2.task.id && /needs Kyle/.test(x.reason)), JSON.stringify(tk.skipped));
t('tick prefers higher score (ux fix over streak calendar)', tk.task === a1.task.id, JSON.stringify(tk));
// research gate
t('tier M refuses to begin without research', !au('begin', a3.task.id).ok);
t('tier S can begin without research', au('begin', a1.task.id).ok);
au('research', 'add', '--topic', 'Streak calendar approaches', '--summary', 'Plain CSS grid, data from existing study log, no library needed', '--task', a3.task.id, '--tags', 'streak,calendar', '--decision', 'build with CSS grid');
t('research notes are findable by keyword', /Streak calendar/.test(au('research', 'find', 'calendar').out) && au('research', 'find', 'zebra').out.trim() === '[]');
t('tick continues the active task', J(au('tick')).action === 'continue');
t('newline in a title cannot break the decisions table', (() => { add('developer', 'Evil | title\n| 2099-01-01 | Fake | Done | x |', 'bug'); const id = au('finding', 'list').out.split('\n').pop().split(' ')[0]; au('finding', 'reject', id, '--reason', 'no\n| x |'); return !/^\| 2099/m.test(fs.readFileSync(path.join(tmp, 'DECISIONS.md'), 'utf8')); })());
t('a second task cannot silently replace the active one', !au('begin', a2.task.id, '--skip_research', 'x').ok && /still active/.test(au('begin', a2.task.id, '--skip_research', 'x').out));
au('checkpoint', '--active_task', 'none');
const hard = led('new', 'task', '--title', 'Delete flashcards feature', '--owner', 'developer', '--tier', 'S', '--auto', 'yes', '--categories', 'delete_feature').out;
t('begin refuses a hard-limit task that was made without the approval flag', !au('begin', hard).ok && /Kyle/.test(au('begin', hard).out), au('begin', hard).out);
t('needs-approval task cannot begin without approval', !au('begin', a2.task.id, '--skip_research', 'x').ok);
const apv = led('new', 'approval', '--title', 'Fix share link leak', '--task', a2.task.id, '--why', 'security', '--action', 'patch', '--risk', 'low').out; led('approve', apv, '--decided_by', 'Kyle, test');
t('after Kyle approves, the security task can start', au('begin', a2.task.id, '--skip_research', 'security fix, no design choice').ok, au('begin', a2.task.id, '--skip_research', 'x').out);

// ---- Phase 4/5: checkpoints, results, dashboard, stop, report ----
t('checkpoint saves objective, plan and next steps', au('checkpoint', '--objective', 'Fix share link', '--plan', 'patch then test', '--next', 'run tests;open PR', '--agents', 'developer,qa-reviewer', '--decision', 'Strip names before sharing', '--note', 'halfway', '--issue', 'share link includes the topic list').ok);
const stt = JSON.parse(fs.readFileSync(path.join(dir, 'autonomy/state.json'), 'utf8')); t('state is on disk, not in chat memory', stt.objective === 'Fix share link' && stt.next_steps.length === 2 && stt.known_issues.length === 1 && stt.checkpoints >= 1);
au('result', '--suite', 'all checks', '--passed', '1400', '--failed', '0');
t('dashboard writes a page', au('dashboard').ok && fs.existsSync(path.join(dir, 'autonomy/dashboard.html')));
const html = fs.readFileSync(path.join(dir, 'autonomy/dashboard.html'), 'utf8');
t('dashboard shows backlog, activity, tests, objective and time', ['Backlog', 'Activity feed', '1400 passed', 'Fix share link', 'left', 'Bugs and risks found', 'Research'].every(x => html.includes(x)));
add('developer', '<script>alert(1)</script> injected title', 'bug'); au('dashboard'); t('dashboard escapes finding text', !fs.readFileSync(path.join(dir, 'autonomy/dashboard.html'), 'utf8').includes('<script>alert'));
t('dashboard has no external requests', !/https?:\/\//.test(fs.readFileSync(path.join(dir, 'autonomy/dashboard.html'), 'utf8')));
t('checkpoint resumes after a restart (fresh process reads disk)', J(au('status')).objective === 'Fix share link' && J(au('status')).active_task === a2.task.id);
t('ledger still refuses done without QA pass', !led('set', a1.task.id, 'status', 'done').ok);
NOW = '2026-12-15T12:00:00Z'; const st = au('stop', '--reason', 'test stop'); t('stop works', st.ok, st.out);
const stj = J(st); const rp = fs.existsSync(stj.report || '') ? fs.readFileSync(stj.report, 'utf8') : '';
t('report has every section Kyle asked for', ['discovered', 'Problems identified', 'Research conducted', 'Features proposed', 'Implemented', 'Bugs fixed', 'Tests performed', 'Passed and failed', 'Still incomplete', 'Needs your approval', 'Recommended next'].every(x => rp.includes(x)), rp.slice(0, 200));
t('report lists the test run', /all checks: 1400 passed, 0 failed/.test(rp));
t('roadmap written for the next session', /Next up/.test(fs.readFileSync(path.join(dir, 'autonomy/ROADMAP.md'), 'utf8')));
t('mode inactive after stop', J(au('status')).status === 'inactive' && J(au('tick')).action === 'idle');
t('nothing can begin after stop', !au('begin', a3.task.id, '--skip_research', 'x').ok);
t('stop twice refused', !au('stop').ok);
t('validate ok', au('validate').ok);
// fallback: empty backlog falls back to content work
const d3 = fs.mkdtempSync(path.join(os.tmpdir(), 'auto3-')); fs.mkdirSync(path.join(d3, 'team')); const env3 = { ...process.env, TEAM_DIR: path.join(d3, 'team'), AUTONOMY_NOW: '2026-12-15T10:00:00Z' };
spawnSync('node', [path.join(repo, 'team/autonomy.mjs'), 'start', '--used', '10', '--reset', '2026-12-15T13:00:00Z', '--stop', '5h'], { env: env3 }); const fb = JSON.parse(spawnSync('node', [path.join(repo, 'team/autonomy.mjs'), 'tick'], { env: env3, encoding: 'utf8' }).stdout);
t('empty backlog: run discovery, then catalog content', fb.action === 'work' && fb.fallback === true && /catalog/.test(fb.title), JSON.stringify(fb));
spawnSync('node', [path.join(repo, 'team/autonomy.mjs'), 'usage', '--used', '95'], { env: env3 }); const w2 = JSON.parse(spawnSync('node', [path.join(repo, 'team/autonomy.mjs'), 'tick'], { env: env3, encoding: 'utf8' }).stdout);
t('allowance exhausted: wait for the reset, start nothing', w2.action === 'wait' && /^2026-12-15T13:00/.test(w2.until), JSON.stringify(w2));
fs.rmSync(d3, { recursive: true, force: true });
// the committed repo state must be inactive and valid, and the new agent must exist
const real = spawnSync('node', [path.join(repo, 'team/autonomy.mjs'), 'validate'], { encoding: 'utf8' }); t('repo autonomy state validates', real.status === 0, real.stdout + real.stderr);
t('repo state is committed inactive', JSON.parse(fs.readFileSync(path.join(repo, 'team/autonomy/state.json'), 'utf8')).status === 'inactive');
t('product-strategist agent exists', /^---[\s\S]*name: product-strategist[\s\S]*---/.test(fs.readFileSync(path.join(repo, '.claude/agents/product-strategist.md'), 'utf8')));
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
