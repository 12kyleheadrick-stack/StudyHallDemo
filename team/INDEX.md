# Knowledge index: what to read, and when

One page. Start here when you do not know which doc holds the answer. Every Markdown doc in the repo root, `team/` and `qa/` must be listed here (`node team/knowledge-check.mjs` says what is missing; CI posts a note on a pull request if not).

## Read first, every session
- `CLAUDE.md`: Kyle's standing rules, commands, architecture in brief. Always.
- `DECISIONS.md`: what was decided, failed or rejected, newest first. Before recommending anything or starting a substantial change.
- `overnight/notes.md`: night-shift log; the top section holds any blocking question for Kyle. Read after a night shift or when asked "what happened overnight".

## How the app works (read before changing the matching area)
- `PROJECT_CONTEXT.md`: data model, scheduling, time tracking, flags, intake. Before touching any of those; update it when behavior changes.
- `SYSTEM_ARCHITECTURE.md`: modules and how they fit together. Before structural changes.
- `README.md`: what the product is, short.
- `ACCOUNTS_AND_SYNC_PLAN.md`: Firebase accounts and sync design and limits. Before touching `accounts.js` or `sync.js`.
- `PRIVACY_POLICY_DRAFT.md`: source text of `privacy.html` (not lawyer-reviewed). When data handling changes.

## Plans, audits and money
- `MODERNIZATION_ROADMAP.md`: scored ideas; risky or architectural ideas go here for Kyle's approval.
- `UX_IMPROVEMENT_ROADMAP.md`: usability ideas and status.
- `SYSTEM_AUDIT.md`: the 2026-12-12 audit findings.
- `AI_EVALUATION_STRATEGY.md`: how content quality is checked; before changing the vocabulary or practice library.
- `LAUNCH_CHECKLIST.md`: the master launch-readiness list for Free and Premium (target January 10, 2027), with owners, evidence, QA results and blockers. Before any launch work; update its evidence table when a check moves.
- `PREMIUM_LAUNCH.md`: what Premium is, what is built, Kyle's limits and the steps to turn it on. Before touching Premium or payments.
- `STRIPE_SETUP.md`: Kyle's steps for setting up Stripe, sandbox first. When working on Stripe settings.
- `COST_OPTIMIZATION.md`: quotas, limits and recurring-cost risks. Before adding any service or workflow.

## Testing and QA
- `SIMULATED_USER_TESTING.md`: hourly simulated students (`simtest/`).
- `qa/README.md`, `qa/REPORT_TEMPLATE.md`: the repeatable full QA audit and its report format.
- `qa/GUIDE.md`: notes for checking the Meadow Guide. Before changing or reviewing it.
- `team/HOSTING_MOVE.md`: moving the site from GitHub Pages to Cloudflare: switch, checks, undo. Before touching hosting.
- `team/QA_CHECKLIST.md`: what an independent reviewer checks before work counts as done.

## The AI team
- `team/AUTONOMY.md`: Autonomous Development Mode (start it, usage windows, permissions, stop and report). Before running or changing it.
- `team/README.md`: how to use the five conversations and the ledger commands.
- `team/AGENTS.md`: who each specialist is and when to use one.
- `team/ARCHITECTURE.md`: why the team is built this way, and its limits.
- `team/TOKEN_BUDGETS.md`: cost tiers (estimates, never measurements).
- `team/SPEC_TEMPLATE.md`: one-page spec for medium and large tasks.
- `team/KNOWLEDGE.md`: verified facts about Claude plans and features, with dates.
- `team/LESSONS.md`: lessons from things that went wrong or right, with dates.
- `team/VIDEOS.md`: the reviewed video list.
- Ledger (`team/records/`, run `node team/ledger.mjs status`): tasks, approvals, recommendations, blockers, notes. Generated views in `team/views/` (open items for Kyle: `team/views/BLOCKERS.md`). Never hand-edit views.
- Thread charters: `team/threads/`.

## Keeping this current (automatic and manual)
- **Manual (after any medium or large task, or merged PR that decided or learned something):** run the `knowledge-keeper` subagent (step 7 of the `team-workflow` skill). It edits only `DECISIONS.md`, `team/KNOWLEDGE.md` and `team/LESSONS.md`.
- **Automatic, $0, no AI:** `.github/workflows/knowledge-check.yml` runs on every pull request. If a change touches several behavior files and no knowledge doc, or a doc is missing from this index, it posts one comment saying what to add. It never blocks a merge and never edits files. An AI cannot run inside GitHub without a paid key, so the writing stays with the session that did the work.
- **Turn the automation off:** set the repo variable `KNOWLEDGE_CHECK_ENABLED` to `false` (Settings, Secrets and variables, Actions, Variables), or delete `.github/workflows/knowledge-check.yml`. Nothing else depends on it.
- `team/SUPERVISOR_REPORT.md`: independent supervisor findings on the other AI threads and recent PRs, newest pass first. Read when asked whether the AIs are following the rules.
- `STUDYMEADOW_RENAME.md`: what the StudyMeadow rename changed and kept, Kyle's guide to buy studymeadow.app, and the plan for switching to it. Read before touching the domain, Worker origin or Firebase domains.

## Mobile team
- `team/mobile/README.md` and the lists next to it (`BUGS.md`, `UX_BACKLOG.md`, `FEATURE_ROADMAP.md`, `PERFORMANCE.md`, `COMPATIBILITY.md`, `RELEASES.md`, `DONE.md`, `RISKS.md`, `STORE_READINESS.md`): phone and tablet bugs, ranked work and benchmarks. Before changing anything for phones. Latest audit: `team/mobile/reports/`.
- `team/threads/7-mobile.md`: the Mobile Development Lead charter.

## Single chat (Claude leads, Codex reviews)
- `team/SINGLE_CHAT.md`: how Kyle works only in Claude Desktop and Claude asks Codex for independent reviews. Read before changing roles, review rules or the merge hook. Helper: `team/codex-review.mjs`. Skill: `.claude/skills/codex-review`.
