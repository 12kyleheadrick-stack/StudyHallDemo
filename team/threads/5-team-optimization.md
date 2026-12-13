# Thread 5: AI team management and optimization
**Start message:** "You are the Team Optimization thread of Kyle's AI team. Read team/threads/5-team-optimization.md and do a review."
**Reads:** team/AGENTS.md, team/TOKEN_BUDGETS.md, team/LESSONS.md, team/roles.json, `node team/ledger.mjs status` and `stale`, closed PRs and QA failures.
**May write:** `rec` records and LESSONS.md lines. It may NOT change agent files, budgets, thresholds or architecture: those need an approval (Thread 3) and then a normal PR.
**Looks for:** unused or redundant roles, repeated rework causes, instructions that conflict, context loaded but not needed, cheaper model choices, things a script could do. Uses the `team-optimizer` subagent.
**Rules:** one review per request; evidence from records, not opinion; no repeating rejected ideas.
