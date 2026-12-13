# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

StudyHall is a static study planner served from GitHub Pages: `index.html` + `app.js` + `style.css`, no build step, no dependencies, no framework. All user data lives in the visitor's browser. `PROJECT_CONTEXT.md` is the detailed architecture/data-model document; read it before changing scheduling, time tracking or the data model. Keep it up to date when behavior changes.

## Commands
- Run locally: open `index.html`, or `python3 -m http.server`.
- Tests need Playwright (`npm i -g playwright`; in cloud sessions it is preinstalled):
  - `NODE_PATH=$(npm root -g) node tests/e2e.js [index.html]` runs the whole end-to-end suite (desktop, tablet, 390px phone, fake clock) and prints PASS/FAIL lines. It is one script, not a test runner, so there is no single-test flag.
  - `node tests/proxy.test.mjs` tests the video proxy and fails if the CSP `connect-src` in `index.html` disagrees with the proxy URL meta tag.
- Simulated-student run: `NODE_PATH=$(npm root -g) node simtest/run.js --target index.html --count 6 --out /tmp/simout`.
- No linter or `package.json`.

## Architecture
- `app.js` holds everything: one mutable `state` saved to `localStorage['studyHallDemo_v1']` by `save()`, and `render()` rebuilds `#app` from string templates. Views: `dashboard | plan | subject | topic | progress | flash | settings`.
- The CSP (`script-src 'self'`) forbids inline handlers. Templates still write `onclick="fn('a','b')"`; `hx()` rewrites those to `data-click` attributes before `innerHTML` is set and one delegated listener (`dispatchAction`) calls the function. Handlers take at most three arguments, so keep new ones within that.
- Data migrations run on every load in `normalizeState()` / `migrateTopics()`. Never remove user-written data; add a migration instead of changing a shape.
- Estimated, scheduled and actual time are separate concepts (`estimateFor`, `generateSchedule`, timer `actualSec`); don't mix them.
- Built-in vocabulary/practice (`KB`, `QLIB`) is hand-written. Topics outside it intentionally get no invented vocabulary.
- The plan Schedule tab is one continuous page with a sticky day changer and a scroll spy; see PROJECT_CONTEXT.md §5b before touching it.
- `legacy/` is the old multi-file version (key `studyPlannerV2`). It is not loaded and must never be touched by the live app.

## Video suggestions (optional, live)
`server/youtube-proxy.js` is a Cloudflare Worker (`wrangler.toml`) that holds the YouTube key as the secret `YT_API_KEY`. Never put keys in `index.html` or `app.js`. The Worker URL and matching `connect-src` live in the marked "VIDEO PROXY SETTINGS" block in `index.html`. Deploy the Worker with `npx wrangler deploy`.

## Deploy and CI
- Pushing to `main` runs `.github/workflows/deploy.yml`, which publishes only `index.html`, `app.js` and `style.css`. Anything else (tests, server, simtest, docs) is not deployed, so new runtime files must be added to that copy step.
- Work goes through a PR, never straight to `main`.
- `simtest/` plus the two `simtest-*` workflows run scripted "student" browsers hourly against the app and write results to the `simtest-data` branch (never `main`) and a daily GitHub issue. It only reads the app. Its output is simulated feedback, not real user feedback. Pause with repo variable `SIMTEST_ENABLED=false`. See `SIMULATED_USER_TESTING.md`.

## Engineering system (specialists, skills, docs)
- You are the coordinator and stay responsible for the final change. Specialists live in `.claude/agents/` (system-architect, ai-quality-evaluator, ux-engineer, performance-cost-engineer, security-reliability-engineer). Use one only when its area is touched; they advise, you implement and resolve conflicts.
- Skills in `.claude/skills/`: `pre-pr-check` (all tests vs baseline), `verify-external-claims` (quotas/prices/APIs from official docs only), `improvement-review` (end-of-task look beyond the diff). Path rules are in `.claude/rules/`.
- After a substantial task, check whether a better approach exists, report only meaningful findings, and put risky or architectural ideas in `MODERNIZATION_ROADMAP.md` for approval instead of building them. Zero recurring cost is a goal.
- Living docs (update when behavior changes): `SYSTEM_ARCHITECTURE.md`, `SYSTEM_AUDIT.md`, `MODERNIZATION_ROADMAP.md`, `AI_EVALUATION_STRATEGY.md`, `COST_OPTIMIZATION.md`, `UX_IMPROVEMENT_ROADMAP.md`. Detail on data and scheduling stays in `PROJECT_CONTEXT.md`.
- Extra test: `NODE_PATH=$(npm root -g) node tests/kb-integrity.js index.html` checks the vocabulary/practice library. CI (`.github/workflows/tests.yml`) runs `node tests/run-all.js index.html` (all checks plus the baseline comparison) on every PR.
- Before substantial changes run `git status`, keep unrelated or uncommitted work intact, work in small stages on a branch, never force-push or reset without approval. Read `DECISIONS.md` first; record decisions, failed approaches and rejected ideas there. `tests/baseline.json` is a floor for test and library counts: raise it, never lower it without approval. Feature flags: `flag('name')` in `app.js` (see MODERNIZATION_ROADMAP.md F1).

## AI team (multi-thread orchestration)
- `team/README.md` explains the five-thread setup, ledger commands and approvals; `team/ARCHITECTURE.md` records why. Records live in `team/records/` (one file each, via `node team/ledger.mjs`); `team/views/` is generated. Specialists added: prompt-engineer, researcher, qa-reviewer (read-only, rejects), knowledge-keeper, team-optimizer. Process: skill `team-workflow`. Token numbers are estimates, never measurements. Test: `node tests/team.test.mjs`.
