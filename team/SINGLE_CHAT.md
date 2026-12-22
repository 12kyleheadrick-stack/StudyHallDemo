# Single-chat workflow (Kyle works only in Claude Desktop)

Approved by Kyle on 2026-12-22. Replaces the Cursor "Codex leads, Claude reviews" setup and the experimental `StudyMeadow.cmd` launcher.

## Roles
- **Claude Code (the Desktop chat Kyle opens)**: lead developer and coordinator. Plans, writes code and tests, runs specialist subagents (`.claude/agents/`), asks Codex for reviews, verifies findings, fixes, opens and merges PRs under the standing rules, keeps the ledger and DECISIONS.md. Never approves its own work.
- **Specialist subagents** (qa-reviewer, security-reliability-engineer, ux-engineer and so on): started fresh with the diff and criteria, read-only reviewers. Used only where their area is touched.
- **Codex**: independent read-only reviewer, run by Claude through `node team/codex-review.mjs`. It returns findings to Claude, never to Kyle, and never edits files.
- **Kyle**: product, spending, Stripe, release and saved-data decisions. He is not a messenger between AIs.

## How a review happens
1. Claude commits the change and runs its own tests.
2. `node team/codex-review.mjs review [--context] [files]` sends the committed diff (against main) to Codex with the ChatGPT subscription login. It runs `codex exec` in a read-only sandbox, with no plugins and no sub-agents, and with `OPENAI_*`/`CODEX_*` variables removed so an API key can never be used. Files that look like secrets or keys, binary files and `legacy/` are never sent.
3. Codex answers `VERDICT: PASS|FAIL|BLOCKED` plus findings. The result is recorded in the shared git folder (`meadow-reviews.json`) against the exact commit.
4. Claude verifies each finding, fixes the real ones, commits, and reviews again.
5. A PreToolUse hook runs `team/codex-review.mjs hook-merge-guard` before any `gh pr merge`. For high-risk changes (accounts, sync, `server/`, workflows, payments, saved-data code, CSP) it refuses until the head commit has a full PASS (or an explicit waiver from Kyle), and requires `--match-head-commit <that sha>` on the merge so a later push cannot slip in. Reviews of selected files or with `--base` are feedback only and cannot clear the gate; a FAIL always blocks. Not high-risk: no extra step. The hook fails closed if it cannot check.

## Which model does what (Kyle, 2026-12-22: "the appropriate model for each part")
Claude picks the model per piece of work when it starts a subagent (the Agent tool's `model` setting; the aliases `opus`, `sonnet`, `fable` follow Anthropic's latest, 5.6, 5.5 and 5.2 at setup).
- **Opus 5.6 (`opus`)**: architecture and data-model decisions, scheduling and sync design, accounts, payments and security review, `qa-reviewer` on tier M/L work, hard debugging, and the final call when specialists disagree. Keep each run focused. Effort stays at the default level that the effortless plugin picks; no high, xhigh or max unless Kyle asks.
- **Sonnet 5.5 / Opus 5.5 (`sonnet`)**: everyday coding, tests, docs, catalog content, UX and mobile checks, research, simulations, knowledge-keeper, prompt-engineer.
- **Fable 5.2 (`fable`)**: a second opinion on the hardest design questions and large audits, where a different model family of thinking adds value. Not for routine work.
- **Codex**: the independent reviewer of changes (above). It is a different vendor, so it catches different mistakes.
- The model of Kyle's own Desktop chat is set in the app (it cannot be switched from inside a tool call): the main chat is the coordinator; heavy thinking is delegated to the right subagent. If a model is out of allowance, drop to the next one down and say so; never switch to API billing.

## Limits and outages (no silent skipping, no paid fallback)
- Codex usage limit: exit code 3, recorded as LIMITED, message says nothing was skipped. Claude keeps working on other things, saves a checkpoint and retries after the reset. If it blocks a merge, Kyle gets one line with the choice to wait or to say "merge without Codex" (Claude then records `waive` with his words). Independent qa-reviewer is required in any case.
- Codex signed out or missing, API-key sign-in, no VERDICT line, crash or timeout: exit 4, counts as not reviewed.
- Claude usage limit: the checkpoint (`meadow-handoff.json`) survives; a new session loads it automatically.
- No API keys, credits, overage or extra subscriptions are ever used. $0.

## Shared status and handoff
`team/codex-review.mjs save|status|touch` keep one checkpoint and the review log in the repo's common `.git` folder, so every worktree and new session sees the same state. A SessionStart hook prints it when a session opens; a Stop hook refreshes branch and commit after each turn (task text is kept). The checkpoint is a hint, not truth: Claude checks `git status`, worktrees and the ledger. It is local and never pushed.

## Kyle's daily use
Open Claude Desktop, pick StudyMeadow, say "Work through today's approved priorities. Handle development, testing and independent review. Bring me anything that needs my decision." Nothing else is needed. No terminal, launcher or second app.

## Known limits
- Codex sees the diff only unless `--context` is used (then it can read the repository read-only, which sends more code to OpenAI under Kyle's subscription).
- Files with more than about 90,000 characters of change are refused; larger changes go in several batches (max 4).
- The merge hook protects against forgetting. It is not a security boundary against someone with shell access.
- The hooks use `node "${CLAUDE_PROJECT_DIR:-.}/team/codex-review.mjs"`, which needs the sh-style shell Claude Code uses on Windows.
- `team/review-with-claude.mjs` (Codex asks Claude) is not part of this workflow.
