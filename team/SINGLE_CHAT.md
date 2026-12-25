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
5. A PreToolUse hook (Bash and PowerShell) runs `team/codex-review.mjs hook-merge-guard` before any command whose text mentions a PR merge. It does not try to understand shell: a merge must be written as one plain command, `gh pr merge NUMBER --squash --delete-branch --match-head-commit FULL_SHA`, and anything else that mentions a merge (quoted, chained, `bash -c`, the API, another repo, a branch name instead of a number) is refused. It reads the PR from GitHub, not the local checkout. For high-risk changes (accounts, sync, `server/`, workflows, payments, saved-data code, CSP) it refuses until the head commit has a full PASS (or an explicit waiver from Kyle), and requires `--match-head-commit <full sha>` on every merge, risky or not, so a later push cannot slip in. Reviews of selected files or with `--base` are feedback only and cannot clear the gate. A FAIL on a commit blocks it until a later full PASS of that same commit or Kyle's explicit waiver. Not high-risk: no review needed, but every merge still has to be that one plain command with the checked commit pinned. The hook fails closed if it cannot check.

## Which model does what (Kyle, 2026-12-22: the right model for each part, bigger models oversee smaller ones)
Claude picks the model per piece of work when it starts a subagent (the Agent tool's `model` setting, or a full model id in an agent's definition). The aliases `opus`, `sonnet`, `haiku`, `fable` follow Anthropic's latest (Opus 5.6, Sonnet 5.5, Haiku 5.5, Fable 5.2 at setup); Opus 5.5 is pinned by its full id `claude-opus-5-5` where the tool accepts one. If a model is not offered, use the next one up, never an API key.
| Work | Model | Overseen by |
|---|---|---|
| Architecture, data model, scheduling and sync design, accounts, payments, security, saved-data decisions, hard debugging, formal QA of tier M/L work, deciding when specialists disagree | **Opus 5.6** (`opus`) | Codex review, Kyle for product, spending and release |
| Features, larger refactors, tests for them, UX and mobile work, research | **Opus 5.5** (`claude-opus-5-5`), or Sonnet 5.5 for the simpler ones | Opus 5.6 reviews anything that touches architecture or saved data; qa-reviewer on tier M/L |
| Everyday coding, docs, catalog content, knowledge-keeper, prompt-engineer | **Sonnet 5.5** (`sonnet`) | A bigger model spot-checks the result |
| Small bug fixes, renames, copy changes, formatting, mechanical edits | **Haiku 5.5** (`haiku`) | Always checked by a bigger model (Sonnet or Opus) and by the tests before it counts as done |
| A second opinion on the hardest design question or a large audit | **Fable 5.2** (`fable`) | The lead decides |
| Independent review of changes | **Codex** (different vendor) | The lead verifies its findings |
Rules: a small model never has the last word on anything touching accounts, sync, payments, security or saved data. Haiku and Sonnet work is accepted only after tests pass and a bigger model has looked at the diff. Effort stays at the default that the effortless plugin picks; no high, xhigh or max unless Kyle asks. The model of Kyle's own Desktop chat is set in the app (a tool call cannot switch it): the main chat coordinates and hands heavy thinking to the right subagent. Out of allowance on one model: drop to the next, say so, never switch to API billing.

## How much review a change gets (Kyle, 2026-12-23)
- **Saved data, accounts, sync, security, payments:** full independent QA and a full Codex pass. If Codex keeps failing it, ask Kyle; never pass it yourself.
- **Everything else:** at most two Codex rounds. Fix what matters, then pass minor leftovers with a note in the PR. If a review goes in circles on something important, ask Kyle before spending more on it.
- Keep pull requests small, so they pass in one go.
- The merge guard still decides by file and content. When it asks for a full pass on a low-risk change, Kyle's typed "merge without Codex" is what clears it.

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
- Codex sees the diff only unless `--context` is used. Then it can read a throwaway copy of the committed files (not `legacy/`, `vendor/`, env, key or secret-named files, or anything untracked), read-only, which sends more code to OpenAI under Kyle's subscription. Codex always runs with a minimal environment: no GitHub, Cloudflare or API tokens. The clean copy limits what Codex is pointed at; it is not a hard wall, because the read-only sandbox may still let it read other folders by absolute path.
- **Not yet proven in a live Desktop session.** The hooks were run exactly as configured from a script and the helper was exercised live against Codex, but the first real Desktop session in a folder that has these files is the real test. If a hook misbehaves, delete it from `.claude/settings.json`; the skill and CLAUDE.md still work by instruction.
- If `team/codex-review.mjs` is missing on a checked-out branch, the guard hook fails open (the hook command errors with exit 1, which Claude Code does not treat as a block).
- A waiver is Kyle's decision and overrides everything, including a FAIL.
- The "saved-data code" check is a heuristic on changed lines and hunk headers; the path list and Claude's judgment cover the rest.
- Files with more than about 90,000 characters of change are refused; larger changes go in several batches (max 4).
- The merge hook protects against forgetting. It is not a security boundary against someone with shell access.
- The hooks use `node "${CLAUDE_PROJECT_DIR:-.}/team/codex-review.mjs"`, which needs the sh-style shell Claude Code uses on Windows.
- `team/review-with-claude.mjs` (Codex asks Claude) is not part of this workflow.
