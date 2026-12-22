# Autonomous Development Mode

Kyle says "start autonomous mode" in the project chat, answers one card, and walks away. The team then finds, debates, researches, builds, tests and documents improvements until the stop time, working inside the usage window Kyle typed in. Approved by Kyle 2026-12-14 (task T-20261214-ryc7). Cost: $0. No AI calls inside StudyMeadow, no keys, no paid services.

It is built on the existing team: the ledger (`team/ledger.mjs`), the subagents in `.claude/agents/`, scheduled triggers, and one new script `team/autonomy.mjs` that keeps state and enforces the rules. The thinking and coding are done by Claude sessions; the script is the memory and the referee.

## Honest limits
- **The real usage meter cannot be read** by any session. Kyle types the percent used (or tokens, messages, credits plus an allowance) and the next reset, and can update them any time with `usage`. The planner trusts those numbers. If a reset time passes since the last update it assumes a fresh window and says so.
- **It runs in steps, not continuously.** Work happens while a session is awake. Between steps a scheduled wake-up (`create_trigger`) resumes from the saved state. Only the coordinator thread (project chat) can start worker threads, so the coordinator is the lead.
- **It cannot raise or bypass limits.** When the allowance is spent it checkpoints and waits for the reset.
- The dashboard is a snapshot at each checkpoint (about every 15 to 30 minutes), not a live video.
- Planner costs per task size (S/M/L as a share of one 5-hour window) are estimates in `autonomy.mjs`, like `TOKEN_BUDGETS.md`.

## Start it (the coordinator does this)
1. Ask Kyle for: usage used so far (%, or another unit with the allowance), next reset time (repeats every 5 h unless he says otherwise), stop time (2h / 5h / 10h / a clock time / a date and time, with his time zone), autonomy level (Supervised, Balanced, High). One card or one short question set.
2. `node team/autonomy.mjs start --used 40 --reset <ISO with zone> --stop 5h --autonomy balanced` (see `help`). Stop time is absolute.
3. Create one resume trigger per reset window and one at the stop time with `create_trigger`; record each with `autonomy.mjs trigger add <id> --at ... --purpose ...`. The trigger prompt is: "Autonomous mode wake-up. Read team/threads/6-autonomy.md, run `node team/autonomy.mjs tick`, follow its answer."
4. Convene (below), publish the dashboard as a **private** artifact, tell Kyle in one line it is running.

## The cycle (each wake-up)
`tick` answers one of: `work` (start this task), `continue` (resume the active task from its checkpoint), `wait` (allowance used: checkpoint and sleep until the reset), `finalize` (stop time near or passed), `idle` (mode is off).
DISCOVER (findings from each role) -> DISCUSS (one challenge round) -> RESEARCH (proportional: tier S none, tier M/L need a research note or a recorded skip) -> PRIORITIZE (score) -> PLAN -> DEVELOP (branch, small PR) -> TEST (`tests/run-all.js`) -> VERIFY (independent `qa-reviewer`) -> DOCUMENT -> REPEAT.
When the backlog has nothing worth doing, run discovery again; if that finds nothing, add catalog content (topics, vocabulary, practice) as one small PR.

## Convening and debate
Each role reviews the app from its angle and records findings: `autonomy.mjs finding add --role ux-engineer --title ... --kind ux ...`. Roles: the ten existing ones, `product-strategist` (new) and `lead` (the coordinator, acts as project manager). A finding needs a challenge from a **different** role (`support`, `oppose`, `merge`) before it can be accepted. Accepted findings become ledger tasks (`auto: yes`) with a score; rejected ones are written to `DECISIONS.md` and cannot be re-found. Research is stored with `research add` and searched with `research find` so nobody researches the same thing twice.

## Priority
`score = 5*severity + 6*security + 3*impact + 2*ux + 2*value + debt - 2*complexity - 2*risk` (each 0-5; complexity/risk 1-5). Security, data-integrity and severity-5 items are marked CRITICAL (+100) and go first. Dependencies (`depends_on`), blocked tasks and tasks waiting for approval are skipped, and `tick` says why.

## Permissions (cannot be bypassed)
- **Always needs Kyle at every level:** money or paid services (ask with the price), removing features, saved-data changes, data exposure, irreversible architecture, anything outside StudyMeadow, security-sensitive changes. The ledger also refuses to start such a task without an approval record with `decided_by`.
- **Supervised:** asks before every significant change (tier M or L). **Balanced:** does ordinary work alone, asks for high-impact changes. **High:** does everything else alone.
- Always: a branch and a PR, tests green, revertable commits, independent QA before a task is `done`. Never push to `main`. Never ask Kyle for keys or secrets.

## Checkpoints
State lives in `team/autonomy/state.json` (objective, active task, plan, next steps, decisions, known issues, test results, usage window, stop time, triggers, activity feed) plus `findings.json`, `research.json` and the ledger. Run `autonomy.mjs checkpoint ...` after each meaningful step and before waiting. Any new session resumes with `autonomy.mjs status` and `tick`. When allowance is nearly gone, finish or park the current step (commit to the branch, note the next step) rather than starting something big.

## Stop and report
At the stop time (or earlier if less than one small task fits) `tick` says `finalize`: checkpoint, then `autonomy.mjs stop`. That writes `team/autonomy/reports/<session>.md` (discovered, problems, research, features proposed, implemented, bugs fixed, tests, passed/failed, incomplete, needs approval, recommended next) and `team/autonomy/ROADMAP.md`, turns the mode inactive, and prints the trigger ids to delete with `delete_trigger`. Post the report to Kyle with the approvals-needed list.

## Dashboard
`autonomy.mjs dashboard` writes `team/autonomy/dashboard.html` (one self-contained page, follows light/dark, no outside requests, all text escaped). Publish it as a **private** artifact (`mcp__claude-artifacts__publish_version`, never shared) and republish at each checkpoint when `checkpoint` says `dashboard_due`. It shows status, time left, usage window, objective, active agents, backlog, done, blocked, bugs, proposed ideas, decisions, research, tests and the activity feed.

## Rollback
Everything here is files. To remove the mode: delete `team/autonomy.mjs`, `team/autonomy/`, `tests/autonomy.test.mjs`, the baseline key and the agent file in one revert PR. A running session is stopped with `autonomy.mjs stop --reason "..."`.
