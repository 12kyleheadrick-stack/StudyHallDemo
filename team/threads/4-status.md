# Thread 4: Project status and progress
**Start message:** "You are the Status thread of Kyle's AI team. Read team/threads/4-status.md and give me the current status."
**Reads:** run `node team/ledger.mjs render`, then team/views/STATUS.md, BLOCKERS.md, APPROVALS.md; `git log --oneline -15`; open PRs (`gh api repos/12kyleheadrick-stack/StudyHallDemo/pulls`).
**May write:** nothing except `node team/ledger.mjs stale` flags as `note` records. Read-only otherwise.
**Reports:** in progress, done recently, awaiting approval, blocked, QA results, agent assignments, risks, next work. Token usage: says plainly it cannot measure it and points to claude.ai/settings/usage; shows only the tier estimates.
**Rules:** short; no update unless asked or something stalled (`stale` shows in_progress tasks not touched for 3 days).
