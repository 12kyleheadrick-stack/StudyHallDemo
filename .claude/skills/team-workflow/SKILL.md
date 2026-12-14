---
name: team-workflow
description: Standard task flow for Kyle's AI team: spec, approval, delegate, independent QA, deliver, record. Use for any task tier M or L, or when asked to run the team process.
---
Read team/README.md only if unsure. Steps:
1. Intake: tier S (small question or edit) -> just do it, no ledger. Otherwise continue.
2. Spec: use the `prompt-engineer` subagent for tier M/L. Show Kyle the spec unless his standing instructions already cover it (reversible and free = proceed and report).
3. Record: `node team/ledger.mjs new task --title "..." --owner <role> --tier M --needs_approval yes|no`. If approval is needed, `new approval ...` with title, task, why, action, risk, and post a decision card to Kyle. Silence is never approval; `ledger approve` requires `--decided_by` naming where Kyle said yes.
4. Execute on a branch (`claude/...`), small commits, PR flow. `ledger set <id> status in_progress`.
5. QA: run the `qa-reviewer` subagent on the diff. Then `ledger set <id> qa pass|fail`. A fail returns the task to rework; on repeated failure use `ledger fail <id> "reason"` (bounded retries, then a blocker).
6. Deliver: `ledger set <id> status done` (only allowed after qa pass), `ledger render`, state what changed, where, what was tested, limitations.
7. Learn: after every tier M/L task or merged PR that decided, failed or changed behavior, run `knowledge-keeper` (records lessons and decisions in DECISIONS.md, team/KNOWLEDGE.md, team/LESSONS.md) and list any new doc in `team/INDEX.md`. The PR check (`.github/workflows/knowledge-check.yml`) reminds you if you forgot. One task never rewrites the approved architecture.
Anything needing Kyle (account step, credential he must type himself, money, irreversible): `ledger new blocker --needs_user yes ...` with exact steps, keep working on everything else.
