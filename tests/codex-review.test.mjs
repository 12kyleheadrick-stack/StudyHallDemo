// Tests for team/codex-review.mjs (Claude leads, Codex reviews). Uses a fake Codex and a temp git repo:
// no network, no ChatGPT usage. Usage: node tests/codex-review.test.mjs  -> prints "N passed, M failed"
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const script = path.join(repoRoot, 'team/codex-review.mjs');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'codex-review-'));
const work = path.join(tmp, 'repo'); fs.mkdirSync(work);
const capture = path.join(tmp, 'capture.json');
let pass = 0, fail = 0; const t = (name, cond, extra = '') => { if (cond) pass++; else { fail++; console.log('FAIL ' + name + ' ' + extra); } };

// A stand-in for codex.exe. Behaviour comes from FAKE_MODE.
const fake = path.join(tmp, 'fake-codex.mjs');
fs.writeFileSync(fake, `
import fs from 'node:fs';
const a = process.argv.slice(2), mode = process.env.FAKE_MODE || 'pass';
if (a[0] === 'login') { if (mode === 'signedout') { console.error('Not logged in'); process.exit(1); } console.log(mode === 'apikey' ? 'Logged in using an API key' : 'Logged in using ChatGPT'); process.exit(mode === 'apikey' ? 1 : 0); }
if (a[0] === 'exec' && a.includes('--help')) { console.log('--ignore-user-config --ephemeral --sandbox --no-subagents --output-last-message'); process.exit(0); }
const input = fs.readFileSync(0, 'utf8');
fs.writeFileSync(process.env.FAKE_CAPTURE, JSON.stringify({ args: a, input, hasApiKey: !!process.env.OPENAI_API_KEY, cwd: process.cwd() }));
const out = a[a.indexOf('-o') + 1];
if (mode === 'failthenlimit') { const f = process.env.FAKE_STATE; if (!fs.existsSync(f)) { fs.writeFileSync(f, '1'); fs.writeFileSync(out, 'VERDICT: FAIL\\nbug'); process.exit(0); } console.error('usage limit reached'); process.exit(1); }
if (mode === 'limit') { console.error('You have hit your usage limit. Try again at 9:14 PM.'); process.exit(1); }
if (mode === 'crash') { console.error('boom'); process.exit(7); }
const text = mode === 'fail' ? 'VERDICT: FAIL\\n- file.js:3 bug' : mode === 'noverdict' ? 'Looks fine to me.' : mode === 'blocked' ? 'VERDICT: BLOCKED\\nNeed more context' : 'VERDICT: PASS\\nNo defects.';
fs.writeFileSync(out, text);
`);
const fakeGh = path.join(tmp, 'fake-gh.mjs');
fs.writeFileSync(fakeGh, `
const a = process.argv.slice(2), prs = JSON.parse(process.env.FAKE_PRS || '{}');
const target = a[2] && !a[2].startsWith('--') ? a[2] : '@current';
const pr = prs[target];
if (!pr) { console.error('no pull requests found for ' + target); process.exit(1); }
if (a[1] === 'view') console.log(JSON.stringify({ baseRefName: pr.base || 'main', headRefOid: pr.head, files: pr.files.map(path => ({ path })) }));
else if (a[1] === 'diff') console.log(pr.diff || '');
`);
const env = (extra = {}) => ({ ...process.env, MEADOW_CODEX_CMD: JSON.stringify([process.execPath, fake]), MEADOW_GH_CMD: JSON.stringify([process.execPath, fakeGh]), FAKE_CAPTURE: capture, OPENAI_API_KEY: 'must-not-reach-codex', ...extra });
const cli = (args, extra = {}, input) => { const r = spawnSync(process.execPath, [script, ...args], { cwd: work, env: env(extra), encoding: 'utf8', input }); return { code: r.status, out: (r.stdout || '') + (r.stderr || '') }; };
const git = (...a) => { const r = spawnSync('git', a, { cwd: work, encoding: 'utf8' }); if (r.status) throw new Error(a.join(' ') + ': ' + r.stderr); return r.stdout.trim(); };

git('init', '-q', '-b', 'main'); git('config', 'user.email', 't@example.com'); git('config', 'user.name', 't'); git('config', 'core.autocrlf', 'false');
fs.writeFileSync(path.join(work, 'README.md'), 'hi\n'); git('add', '.'); git('commit', '-qm', 'base');
git('update-ref', 'refs/remotes/origin/main', git('rev-parse', 'HEAD')); // stands in for the pushed main
const commitFile = (rel, text, msg = 'change') => { fs.mkdirSync(path.dirname(path.join(work, rel)), { recursive: true }); fs.writeFileSync(path.join(work, rel), text); git('add', '.'); git('commit', '-qm', msg); return git('rev-parse', 'HEAD'); };
const reviews = () => { const f = path.join(work, '.git', 'meadow-reviews.json'); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : []; };

// --- risk rules (pure functions) ---
const { riskReasons, parseVerdict, limitMessage, mergeTarget, shellCommands } = await import(new URL('file:///' + script.replace(/\\/g, '/')).href);
t('accounts.js is risky', riskReasons(['accounts.js']).length > 0);
t('sync.js is risky', riskReasons(['sync.js']).length > 0);
t('server file is risky', riskReasons(['server/youtube-proxy.js']).length > 0);
t('workflow is risky', riskReasons(['.github/workflows/deploy.yml']).length > 0);
t('payment-ish path is risky', riskReasons(['server/premium.js', 'tests/billing.test.mjs']).length > 0);
t('plain css is not risky', riskReasons(['style.css']).length === 0);
t('docs are not risky', riskReasons(['team/README.md']).length === 0);
t('app.js saved-data change is risky', riskReasons(['app.js'], '+  localStorage.setItem(KEY, x)\n').length > 0);
t('app.js migration change is risky', riskReasons(['app.js'], '-function normalizeState(s){\n').length > 0);
t('app.js ordinary change is not risky', riskReasons(['app.js'], '+  el.textContent = label\n').length === 0);
t('context lines alone are not risky', riskReasons(['app.js'], ' localStorage.setItem(KEY, x)\n+ y\n').length === 0);
t('verdict: must lead the answer', parseVerdict('Here is my view.\nVERDICT: PASS') === null);
t('verdict: a quoted conflicting verdict makes it inconclusive', parseVerdict('VERDICT: FAIL\n- found a bug\nExample from the patch:\nVERDICT: PASS') === null);
t('verdict: extra words after the verdict are ambiguous', parseVerdict('VERDICT: PASS with unresolved security findings') === null);
t('verdict: trailing period or bold is fine', parseVerdict('**VERDICT: PASS**.\nok') === 'PASS');
t('verdict: repeating the same verdict is fine', parseVerdict('VERDICT: FAIL\nbug\nVERDICT: FAIL') === 'FAIL');
t('hunk header function name counts as risky', riskReasons(['app.js'], '@@ -10,3 +10,3 @@ function normalizeState(s) {\n-  x.a = 1\n+  x.a = 2\n').length > 0);
t('merge target: number', mergeTarget(' 123 --squash') === '123');
t('merge target: a URL is kept whole, so its repository is checked', mergeTarget(' https://github.com/o/r/pull/45 --squash') === 'https://github.com/o/r/pull/45');
t('merge target: branch', mergeTarget(' risky-feature --squash --delete-branch') === 'risky-feature');
t('merge target: flag values are skipped', mergeTarget(' --body "x" 77') === '77' || mergeTarget(' -t subject 77') === '77');
t('merge target: none means current branch', mergeTarget(' --squash --auto') === null);
t('verdict: bold form accepted', parseVerdict('**VERDICT: PASS**') === 'PASS');
t('verdict: none is null', parseVerdict('all good') === null);
t('limit text found', /usage limit/i.test(limitMessage('x\nYou have hit your usage limit.\ny') || ''));
t('ordinary error is not a limit', limitMessage('syntax error near x') === null);

// --- review: pass, fail, secrets, state ---
git('checkout', '-q', '-b', 'feature');
let head = commitFile('qa/demo.js', 'export const a = 1;\n');
let r = cli(['review']);
t('PASS review exits 0', r.code === 0 && /CODEX REVIEW .*: PASS/.test(r.out), r.out);
let cap = JSON.parse(fs.readFileSync(capture, 'utf8'));
t('prompt contains the patch', /export const a = 1/.test(cap.input) && /untrusted data/.test(cap.input));
t('API key never reaches Codex', cap.hasApiKey === false);
t('diff-only run disables the shell tool and is read-only', cap.args.includes('shell_tool') && cap.args.includes('read-only') && cap.args.includes('--ephemeral'));
t('diff-only run is not started in the repo', path.resolve(cap.cwd) !== path.resolve(work));
t('review record saved with commit', reviews().some(e => e.head === head && e.verdict === 'PASS'));

r = cli(['review', '--context']);
cap = JSON.parse(fs.readFileSync(capture, 'utf8'));
t('--context starts in the repo but stays read-only', path.resolve(cap.cwd) === path.resolve(work) && !cap.args.includes('shell_tool') && cap.args.includes('read-only'));

r = cli(['review'], { FAKE_MODE: 'fail' });
t('FAIL review exits 1 with findings', r.code === 1 && /VERDICT: FAIL/.test(r.out) && /verify/i.test(r.out), r.out);
r = cli(['review'], { FAKE_MODE: 'blocked' });
t('BLOCKED answer exits 4 (not a pass)', r.code === 4, r.out);
r = cli(['review'], { FAKE_MODE: 'noverdict' });
t('answer without verdict is inconclusive', r.code === 4 && /inconclusive/i.test(r.out), r.out);
t('inconclusive is recorded, not passed', reviews().pop().verdict === 'INCONCLUSIVE');

// --- limits and outages never pass silently ---
// an earlier failing batch is kept when a later one cannot finish
for (const n of [1, 2, 3]) fs.writeFileSync(path.join(work, 'two' + n + '.js'), 'z'.repeat(40000) + '\n');
git('add', '.'); git('commit', '-qm', 'two batches');
r = cli(['review'], { FAKE_MODE: 'failthenlimit', FAKE_STATE: path.join(tmp, 'batch-state') });
t('FAIL then LIMITED keeps the FAIL on record', r.code === 3 && reviews().some(e => e.verdict === 'FAIL' && /earlier batch/.test(e.note || '') && /bug/.test(e.findings || '')), r.out);
t('FAIL then LIMITED still prints the findings that finished', /Findings from the batches that finished/.test(r.out) && /bug/.test(r.out), r.out);
git('reset', '-q', '--hard', 'HEAD~1');
r = cli(['review'], { FAKE_MODE: 'limit' });
t('usage limit exits 3 and says nothing was skipped', r.code === 3 && /allowance/i.test(r.out) && /no paid fallback/i.test(r.out), r.out);
t('limit is recorded as LIMITED', reviews().pop().verdict === 'LIMITED');
r = cli(['review'], { FAKE_MODE: 'crash' });
t('Codex crash exits 4', r.code === 4 && /NOT DONE/.test(r.out), r.out);
r = cli(['review'], { FAKE_MODE: 'signedout' });
t('signed-out Codex is blocked', r.code === 4 && /not signed in/i.test(r.out), r.out);
r = cli(['review'], { FAKE_MODE: 'apikey' });
t('API-key sign-in is refused (would be paid)', r.code === 4 && /API-key/i.test(r.out), r.out);

// --- input safety ---
commitFile('notes.txt', 'token sk' + '-abcdefghijklmnopqrstuvwxyz0123456789\n', 'oops');
r = cli(['review']);
t('patch with a key is not sent', r.code === 2 && /key or token/.test(r.out), r.out);
git('reset', '-q', '--hard', 'HEAD~1');
commitFile('.env', 'A=1\n', 'env');
r = cli(['review']);
t('.env is never sent', r.code === 2 && /Not sending/.test(r.out), r.out);
git('reset', '-q', '--hard', 'HEAD~1');
fs.writeFileSync(path.join(work, 'qa/demo.js'), 'export const a = 2;\n');
r = cli(['review']);
t('uncommitted edits to reviewed files are refused', r.code === 2 && /Uncommitted/.test(r.out), r.out);
git('checkout', '-q', '--', 'qa/demo.js');
fs.writeFileSync(path.join(work, 'stray.txt'), 'x');
r = cli(['review']);
t('untracked files are refused by default', r.code === 2 && /Untracked/.test(r.out), r.out);
r = cli(['review', '--ignore-untracked']);
t('--ignore-untracked proceeds', r.code === 0, r.out);
fs.rmSync(path.join(work, 'stray.txt'));
git('checkout', '-q', 'main'); r = cli(['review']); t('nothing to review on main', r.code === 2 && /No committed changes/.test(r.out), r.out); git('checkout', '-q', 'feature');
commitFile('big.js', 'x'.repeat(95000) + '\n', 'big');
r = cli(['review']); t('oversized single file is refused', r.code === 2 && /more than/.test(r.out), r.out);
git('reset', '-q', '--hard', 'HEAD~1');
for (const n of [1, 2, 3]) fs.writeFileSync(path.join(work, 'part' + n + '.js'), ('// ' + n + '\n').repeat(2) + 'y'.repeat(40000) + '\n');
git('add', '.'); git('commit', '-qm', 'parts');
r = cli(['review']);
t('large change is split into batches and still reviewed', r.code === 0 && /2 batch/.test(r.out), r.out);
git('reset', '-q', '--hard', 'HEAD~1');

// --- gate: risky changes need a passing review of the exact commit ---
head = commitFile('accounts.js', 'export const x = 1;\n', 'risky');
r = cli(['gate']);
t('gate closes for risky change with no review', r.code === 2 && /MERGE BLOCKED/.test(r.out), r.out);
r = cli(['review']); t('risky review passes', r.code === 0 && /risky:/.test(r.out), r.out);
r = cli(['gate']); t('gate opens after PASS on the same commit', r.code === 0 && /PASS recorded/.test(r.out), r.out);
head = commitFile('README.md', 'hi again\n', 'docs after review');
r = cli(['gate']); t('gate closes again after a new commit', r.code === 2, r.out);
r = cli(['review'], { FAKE_MODE: 'fail' }); r = cli(['gate']);
t('latest FAIL cancels an earlier PASS', r.code === 2, r.out);
r = cli(['waive', 'short']); t('waive needs a real reason', r.code === 2, r.out);
r = cli(['waive', 'Kyle said skip the review while Codex is limited until tomorrow']);
t('waiver is recorded and shows in the gate', r.code === 0 && cli(['gate']).out.includes('WAIVED'), r.out);
git('checkout', '-q', 'main'); git('checkout', '-q', '-b', 'docs-only'); commitFile('team/notes.md', 'x\n', 'docs');
r = cli(['gate']); t('gate is open for non-risky change', r.code === 0 && /no Codex review required/.test(r.out), r.out);

// partial review must not clear a bigger change
git('checkout', '-q', 'main'); git('checkout', '-q', '-b', 'partial');
commitFile('accounts.js', 'export const z = 1;\n', 'risky part'); commitFile('team/other.md', 'doc\n', 'doc part');
r = cli(['review', 'team/other.md']); t('partial review of the doc passes', r.code === 0, r.out);
r = cli(['gate']); t('partial review does not clear the unreviewed risky file', r.code === 2, r.out);
r = cli(['review']); r = cli(['gate']); t('full review clears the same change', r.code === 0, r.out);
git('checkout', '-q', 'feature');

// --- merge hook ---
const hook = command => cli(['hook-merge-guard'], {}, JSON.stringify({ tool_input: { command } }));
r = hook('git status'); t('hook ignores unrelated commands', r.code === 0 && r.out === '', r.out);
git('checkout', '-q', 'feature'); const riskyHead = commitFile('sync.js', 'export const y = 1;\n', 'risky again');
const prs = (head, files = ['sync.js']) => ({ FAKE_PRS: JSON.stringify({ '@current': { head, files }, 'named-branch': { head, files }, 77: { head, files } }) });
r = cli(['hook-merge-guard'], prs(riskyHead), JSON.stringify({ tool_input: { command: 'gh pr merge --squash' } }));
t('hook blocks gh pr merge of an unreviewed risky PR', r.code === 2 && /MERGE BLOCKED/.test(r.out), r.out);
cli(['review']);
r = cli(['hook-merge-guard'], prs(riskyHead), JSON.stringify({ tool_input: { command: 'gh pr merge --squash --delete-branch' } }));
t('hook demands the head be pinned even after a pass', r.code === 2 && /--match-head-commit/.test(r.out), r.out);
r = cli(['hook-merge-guard'], prs(riskyHead), JSON.stringify({ tool_input: { command: 'gh pr merge --squash --match-head-commit ' + riskyHead } }));
t('hook allows it after a passing full review with the head pinned', r.code === 0, r.out);
r = cli(['hook-merge-guard'], prs(riskyHead), JSON.stringify({ tool_input: { command: 'gh pr merge --squash --match-head-commit ' + 'b'.repeat(40) } }));
t('hook refuses a pin to a different commit', r.code === 2, r.out);
r = cli(['hook-merge-guard'], prs(riskyHead), JSON.stringify({ tool_input: { command: 'gh pr merge --squash --match-head-commit ' + riskyHead.slice(0, 7) } }));
t('a short commit prefix is not accepted as the pin', r.code === 2 && /40-character/.test(r.out), r.out);
r = cli(['hook-merge-guard'], prs(riskyHead), JSON.stringify({ tool_input: { command: 'git checkout risky-feature && gh pr merge --squash --match-head-commit ' + riskyHead } }));
t('a branch change before an unnamed merge is refused', r.code === 2 && /Name the PR number/.test(r.out), r.out);
r = cli(['hook-merge-guard'], prs(riskyHead), JSON.stringify({ tool_input: { command: 'cd repo && gh pr merge 77 --squash --match-head-commit ' + riskyHead } }));
t('a named PR is fine after cd', r.code === 0, r.out);
const otherHead = 'a'.repeat(40);
r = cli(['hook-merge-guard'], prs(otherHead), JSON.stringify({ tool_input: { command: 'gh pr merge --squash' } }));
t('hook uses the head GitHub reports, not the local checkout', r.code === 2, r.out);
r = cli(['hook-merge-guard'], prs(otherHead), JSON.stringify({ tool_input: { command: 'gh pr merge named-branch --squash' } }));
t('hook checks a named branch through gh, not the current branch', r.code === 2 && /MERGE BLOCKED/.test(r.out), r.out);
r = cli(['hook-merge-guard'], prs(riskyHead), JSON.stringify({ tool_input: { command: 'gh pr merge 77 --squash --match-head-commit ' + riskyHead + ' && gh pr merge named-branch --squash --match-head-commit ' + riskyHead } }));
t('hook allows two merges that are both reviewed', r.code === 0, r.out);
r = cli(['hook-merge-guard'], { FAKE_PRS: JSON.stringify({ 77: { head: riskyHead, files: ['sync.js'] }, 'named-branch': { head: otherHead, files: ['sync.js'] } }) }, JSON.stringify({ tool_input: { command: 'gh pr merge 77 --squash; gh pr merge named-branch --squash' } }));
t('hook checks every merge in a chained command', r.code === 2, r.out);
r = cli(['hook-merge-guard'], { FAKE_PRS: JSON.stringify({ 77: { head: riskyHead, files: ['sync.js'], base: 'release' } }) }, JSON.stringify({ tool_input: { command: 'gh pr merge 77 --squash' } }));
t('hook blocks a risky PR aimed at a branch other than main', r.code === 2 && /targets/.test(r.out), r.out);
r = cli(['hook-merge-guard'], prs(riskyHead), JSON.stringify({ tool_input: { command: 'gh pr merge 77 --repo owner/other --squash' } }));
t('hook blocks merges in another repository', r.code === 2 && /another repository/.test(r.out), r.out);
r = cli(['hook-merge-guard'], { FAKE_PRS: '{}' }, JSON.stringify({ tool_input: { command: 'gh pr merge 123 --squash' } }));
t('hook fails closed when the PR cannot be checked', r.code === 2 && /MERGE BLOCKED/.test(r.out), r.out);
r = cli(['hook-merge-guard'], prs(riskyHead, ['style.css']), JSON.stringify({ tool_input: { command: 'gh pr merge --squash' } }));
const guardRun = (command, headOf = riskyHead, pr77 = null) => cli(['hook-merge-guard'], { FAKE_PRS: JSON.stringify({ 77: pr77 || { head: headOf, files: ['style.css'] }, 88: { head: otherHead, files: ['sync.js'] } }) }, JSON.stringify({ tool_input: { command } }));
r = guardRun('gh pr merge --subject "Fix 77 now" 88 --squash');
t('quoted words cannot change which PR is checked', r.code === 2 && /MERGE BLOCKED/.test(r.out), r.out);
r = cli(['hook-merge-guard'], prs(riskyHead), JSON.stringify({ tool_input: { command: 'gh pr merge 77 --body "--match-head-commit ' + riskyHead + '" --squash' } }));
t('a pin written inside the body text does not count', r.code === 2 && /--match-head-commit/.test(r.out), r.out);
r = cli(['hook-merge-guard'], prs(riskyHead), JSON.stringify({ tool_input: { command: 'gh pr merge 77 --squash --match-head-commit=' + riskyHead } }));
t('--match-head-commit=SHA counts', r.code === 0, r.out);
r = cli(['hook-merge-guard'], prs(riskyHead), JSON.stringify({ tool_input: { command: 'echo "ok && done"; gh pr merge 77 --squash' } }));
t('quotes with && inside do not hide a later merge', r.code === 2, r.out);
r = cli(['hook-merge-guard'], prs(riskyHead), JSON.stringify({ tool_input: { command: 'git status && (gh pr merge 77 --squash)' } }));
t('a merge inside parentheses is still checked', r.code === 2, r.out);
t('shellCommands splits chained commands', JSON.stringify(shellCommands('a b && c "d && e"; f')) === JSON.stringify([['a', 'b'], ['c', 'd && e'], ['f']]));
r = cli(['hook-merge-guard'], prs(riskyHead, ['style.css']), JSON.stringify({ tool_input: { command: 'gh pr merge --squash' } }));
t('hook lets a low-risk PR through', r.code === 0, r.out);
// a recorded FAIL blocks even a low-risk PR, and a waiver (Kyle's decision) overrides it
git('checkout', '-q', 'main'); git('checkout', '-q', '-b', 'cssfail'); const cssHead = commitFile('style.css', 'a{}\n', 'css');
cli(['review'], { FAKE_MODE: 'fail' });
r = cli(['hook-merge-guard'], { FAKE_PRS: JSON.stringify({ '@current': { head: cssHead, files: ['style.css'] } }) }, JSON.stringify({ tool_input: { command: 'gh pr merge --squash' } }));
t('a recorded FAIL blocks even a low-risk PR', r.code === 2 && /not resolved/.test(r.out), r.out);
cli(['waive', 'Kyle said to merge it anyway, the finding is a false alarm']);
r = cli(['hook-merge-guard'], { FAKE_PRS: JSON.stringify({ '@current': { head: cssHead, files: ['style.css'] } }) }, JSON.stringify({ tool_input: { command: 'gh pr merge --squash' } }));
t('a waiver from Kyle overrides the FAIL', r.code === 0, r.out);
git('checkout', '-q', 'feature');
// without a pushed origin/main the base cannot be trusted, so the review is feedback only
const mainSha = git('rev-parse', 'refs/remotes/origin/main'); git('update-ref', '-d', 'refs/remotes/origin/main');
git('checkout', '-q', 'main'); git('checkout', '-q', '-b', 'nobase'); commitFile('accounts.js', 'export const q = 1;\n', 'risky nobase');
r = cli(['review']); t('review without origin/main still runs', r.code === 0, r.out);
r = cli(['gate']); t('review against an unpushed main does not clear the gate', r.code === 2, r.out);
git('update-ref', 'refs/remotes/origin/main', mainSha);
// a narrower review can not clear a bigger change
git('checkout', '-q', 'main'); git('checkout', '-q', '-b', 'narrow');
commitFile('accounts.js', 'export const one = 1;\n', 'first risky'); commitFile('accounts.js', 'export const two = 2;\n', 'second risky');
r = cli(['review', '--base', 'HEAD~1']); t('review from a later base passes as partial', r.code === 0, r.out);
r = cli(['gate']); t('review from a later base does not clear the gate', r.code === 2, r.out);
r = cli(['review']); t('full review passes', r.code === 0);
cli(['review', 'accounts.js'], { FAKE_MODE: 'fail' }); r = cli(['gate']);
t('a later partial FAIL blocks even after a full PASS', r.code === 2, r.out);
git('checkout', '-q', 'feature');
r = cli(['hook-merge-guard'], {}, 'not json'); t('hook fails closed on malformed input', r.code === 2 && /BLOCKED/.test(r.out), r.out);

// --- checkpoints ---
r = cli(['status', '--brief']); t('status works with no checkpoint', r.code === 0 && /No checkpoint saved/.test(r.out), r.out);
r = cli(['save', 'Task A', 'tests pass', 'open PR']); t('save works', r.code === 0, r.out);
r = cli(['save', 'only one']); t('save needs three parts', r.code === 2);
r = cli(['status', '--brief']); t('status shows checkpoint and reviews', /Task A/.test(r.out) && /Next: open PR/.test(r.out) && /Review R-/.test(r.out), r.out);
cli(['touch']); r = cli(['status', '--brief']); t('touch keeps the task text', /Task A/.test(r.out), r.out);
r = cli(['nonsense']); t('unknown command is refused', r.code === 2);
r = cli(['doctor']); t('doctor passes with a healthy fake', r.code === 0 && /Ready/.test(r.out), r.out);

fs.rmSync(tmp, { recursive: true, force: true });
console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
