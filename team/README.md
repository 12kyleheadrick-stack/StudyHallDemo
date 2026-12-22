# Kyle's AI team: how to use it
Plain version. Design and reasons: ARCHITECTURE.md. Roles: AGENTS.md. Budgets: TOKEN_BUDGETS.md. Facts: KNOWLEDGE.md. Open items for Kyle: views/BLOCKERS.md.

## The five conversations
1. **Orchestration**: the project chat. Say what you want. Small things just get done.
2. **Recommendations**: ask "any suggestions?" Output is `rec` records, never executed without your yes.
3. **Approvals**: shows what waits on you as decision cards. Silence never approves.
4. **Status**: ask "status?" for in progress, done, blocked, waiting.
5. **Team optimization**: ask "review the team" to find waste. It proposes, you approve.
6. **Autonomy** and 7. **Mobile**: Thread 6 runs Autonomous Development Mode; Thread 7 owns everything on phones and tablets (`team/mobile/`). Other threads route mobile issues there and pass a mobile check before merging UI changes.
Charters (what each reads and may write): `team/threads/`. They share information only through the repo files and project memory, not by reading each other's chat.

## Commands (any thread, from the repo root)
```
node team/ledger.mjs help
node team/ledger.mjs new task --title "..." --owner developer --tier M --needs_approval yes
node team/ledger.mjs new approval --title "..." --task T-... --why "..." --action "..." --risk "..."
node team/ledger.mjs approve A-... --decided_by "Kyle, approvals thread, 2026-12-14 09:10"
node team/ledger.mjs set T-... qa pass        # only an independent review sets this
node team/ledger.mjs fail T-... "what broke"   # bounded retries, then a blocker
node team/ledger.mjs status | stale | validate | render | context qa-reviewer
```
Statuses: task proposed, awaiting_approval, approved, in_progress, in_qa, rework, blocked, done, cancelled. Record kinds live in `team/records/`; views in `team/views/` are generated (`render`), never hand-edited.

## Examples
- "Add a dark-mode toggle to StudyMeadow." -> spec, one approval, a work thread, QA, PR, one line from the coordinator.
- "What's waiting on me?" -> Approvals thread card(s).
- "Why did that cost so much?" -> Status thread: says tokens are not measurable per agent, shows the tier estimate, points to claude.ai/settings/usage.

## Resuming after a session ends
State is files in git. A new session reads `CLAUDE.md`, runs `node team/ledger.mjs status`, and continues. Nothing depends on a live process.

## Adding or changing an agent
Add `.claude/agents/<name>.md` (front matter: name, description, tools, model), add a row to `team/AGENTS.md` and `team/roles.json`, run `node tests/team.test.mjs`. Changing budgets or thresholds is an approval item.

## Troubleshooting
`ledger validate` prints each problem. A task stuck `blocked`: read `views/BLOCKERS.md`. Merge conflict in `views/`: rerun `render`, never hand-merge. Tests: `node tests/team.test.mjs`.

## Costs
$0 added. Uses your Pro plan allowance like any session.
