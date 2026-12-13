# Token and cost rules

**Measured vs estimated.** Claude Code gives no per-agent token counter that can be written to a file. Real usage is only visible to Kyle at claude.ai/settings/usage (and `/usage` or `/cost` inside Claude Code, for the current session). Every number in this repo is an **estimate** used to decide when to stop and ask. `ledger context <role>` prints an estimate (characters / 4) of what a role would load; it is not a measurement.

## Why it matters on Claude Pro
Subscription usage is shared across chat, Claude Code, scheduled tasks and every project thread, and projects "use your plan faster than a single session" (code.claude.com/docs/en/claude-projects.md). Agent teams "use significantly more tokens than a single session" (agent-teams.md). So: fewer, smaller, shorter.

## Task tiers (set `--tier` on every task)
| Tier | Looks like | Estimate | Approach | Needs Kyle's OK? |
|---|---|---|---|---|
| S | Question, tiny edit, lookup | up to ~20k | one session, no subagents, no QA agent (run tests) | no |
| M | Feature or doc, a few files | ~20k-80k | one session, 1-2 subagents sequentially, QA agent on the diff | no |
| L | Multi-part project, research plus build | ~80k-250k | split into M tasks, ledger entries, QA per part | **yes, one approval record before starting** |
| >L or "run for hours/overnight" | | over ~250k | | yes, and say what it is expected to cost in plan share |

Money: any paid API, subscription, usage credits or hosted service is always an approval with the price, never a default. Nothing in this system needs one.

## Rules
1. Subagents before agent teams. Agent teams (experimental, many times the tokens) only for parallel independent exploration, only with approval.
2. Sequential beats parallel unless pieces are independent. Parallel only if it saves wall-clock time Kyle cares about.
3. Load only the role's files (roles.json). Never paste whole histories; hand off with a record (`team/records/`) or a 10-line summary.
4. Reuse: check `team/KNOWLEDGE.md` and `DECISIONS.md` before researching again.
5. Stop conditions: task done, budget max reached (stop, summarise, ask), same error twice (`ledger fail`), or the answer is already known.
6. Models: sonnet for routine work, opus for architecture, hard debugging, independent QA, risky decisions. Haiku-class models for tiny mechanical tasks where a subagent allows `model: haiku`.
7. `/compact` with focus instructions at ~60% context; `/clear` between unrelated tasks; keep CLAUDE.md short.
8. One approval per task, not per step. Reversible, free steps proceed (Kyle's standing rule).

## Approval thresholds (edit here to change them)
- Any cost > $0 or any API key: always ask.
- Tier L or over: ask once before starting.
- Deleting or overwriting user data, force-push, production changes that are hard to roll back, security settings: always ask.
- Everything else reversible and free: proceed and report.
