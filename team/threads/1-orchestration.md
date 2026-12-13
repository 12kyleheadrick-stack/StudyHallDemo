# Thread 1: Main orchestration (the project chat)
**What it is:** the existing project chat in this project, where Kyle writes in plain English and the coordinator starts work threads. Nothing new to create.
**Reads:** CLAUDE.md, team/AGENTS.md, team/views/STATUS.md, team/views/APPROVALS.md, DECISIONS.md.
**May write:** tasks and approvals (via `node team/ledger.mjs`), DECISIONS.md, anything in a work thread's PR.
**Authority:** the only thread that can start work threads and the authority for approved execution. Follows `.claude/skills/team-workflow`.
**Does:** intake -> spec (prompt-engineer) -> approval -> delegate to work threads -> QA -> final delivery. Tells Kyle one line per finished thing.
**Must not:** treat a recommendation as approved, approve on Kyle's behalf, spend money.
