# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

StudyMeadow is a static study planner at studymeadow.app, served from Cloudflare (GitHub Pages holds the standby copy). There is no build step, no `package.json`, no framework and no runtime dependency beyond the files in this repo. Guest mode (all data in the visitor's browser) is the main product; optional accounts sync through Firebase. `PROJECT_CONTEXT.md` is the detailed architecture/data-model document: read it before changing scheduling, time tracking, flags or the data model, and keep it up to date when behavior changes.

## Kyle's standing rules
- Every change goes through a PR, never straight to `main`. When tests and checks pass, merge it yourself and tell Kyle in one line what went live. Ask first if tests fail, or the change is large or risky (data migrations, deleting features, anything touching saved user data).
- $0 is the default. Free, easily reversible steps (including Worker deploys) need no approval; say how to roll back. Anything that would spend money, now or later, goes to Kyle as a question with the cost.
- Never put keys in `index.html` or the JS, and never ask Kyle to paste secrets or API keys in chat.
- Keep PR descriptions plain-language.

## Commands
- Run locally: open `index.html`, or `python3 -m http.server`.
- All checks (what CI runs on every PR): `NODE_PATH=$(npm root -g) node tests/run-all.js index.html`. It runs every suite below and fails if any check fails or any count drops below `tests/baseline.json`.
- Single suites (Playwright is preinstalled in cloud sessions; elsewhere `npm i -g playwright`). None has a single-test flag; each prints PASS/FAIL lines:
  - `node tests/e2e.js index.html`: main end-to-end suite (desktop, tablet, 390px phone, fake clock).
  - Feature e2e: `tests/{accounts,intake,ocr,design,design2,mastery,move,premium,datasafety,together,quality-plan,autodays,notes}.e2e.js`.
  - Node-only: `tests/{sync,intake,catalog,quality}.test.js`, `tests/{proxy,videos,link,gaps,team,premium,billing}.test.mjs`, `tests/kb-integrity.js index.html` (vocabulary/practice library), `tests/coverage.js` (catalog coverage vs `tests/coverage/*.txt`).
  - `tests/proxy.test.mjs` fails if the CSP in `index.html` differs from the exact expected values.
- Simulated-student run: `NODE_PATH=$(npm root -g) node simtest/run.js --target index.html --count 6 --out /tmp/simout`.

## Files and architecture
- `index.html` (shell, CSP, script order), `style.css`, `app.js` (state, scheduling, timer, KB/QLIB, rendering). Separate modules loaded before `app.js`: `sync.js` (merge/sync engine), `accounts.js` (Firebase Auth + Firestore over REST, no SDK), `mastery.js` (Mastery lock), `intake.js` (pure topic-intake engine), `goal.js` (reads the goal box, pure rules) and `intake-ui.js` (its screens), `catalog/*.js` (topic catalog and extra vocabulary/practice), `vendor/` (pdf.js, Tesseract OCR). `privacy.html` is the privacy policy page.
- State: one mutable `state` saved to `localStorage['studyHallDemo_v1']` by `save()`; `render()` rebuilds `#app` from string templates. Views: `dashboard | plan | subject | topic | progress | flash | settings`.
- The CSP forbids inline handlers (`script-src 'self' 'wasm-unsafe-eval'`). Templates still write `onclick="fn('a','b')"`; `hx()` rewrites them to `data-click` attributes and one delegated listener (`dispatchAction`) calls the function. Handlers take at most three arguments. Adding a script, host or frame means updating the CSP and `tests/proxy.test.mjs` together.
- Data migrations run on every load in `normalizeState()` / `migrateTopics()`. Never remove user-written data; add new optional fields or a migration instead of changing a shape.
- Estimated, scheduled and actual time are separate concepts (`estimateFor`, `generateSchedule`, timer `actualSec`); don't mix them. The stopwatch display resets at 3 AM local time; recorded time is never lost.
- Moving topics (`moveTopic` and friends) keeps plan order: later topics shift with it, and with the Mastery lock on a topic can't move before an unfinished earlier one.
- The plan Schedule tab is one continuous page with a sticky day changer and a scroll spy; see PROJECT_CONTEXT.md §5b before touching it.
- Which material a topic gets is decided by `materialOf()` with the tables in `catalog/material.js` (recognized topic and subject first, words second). Fix a wrong match there and add a row to `tests/material.test.js`; don't loosen a word pattern. A topic that lands on a set that is right but too broad ("Heart" on all of circulation) gets a row in `catalog/focus.js` (chemistry and biology: `catalog/focus-science.js`), with a sample in `tests/focus.test.js`.
- Built-in vocabulary/practice (`KB`, `QLIB`, plus `window.KB_EXTRA` from `catalog/kb-*.js`) is hand-written. Topics outside it intentionally get no invented content. Catalog rows use `addCatalog` / `addAliases` in `intake.js`; `catalog/z-aliases.js` must load after the topic files.
- Intake, OCR, catalog matching and the Mastery lock are rule-based and run in the browser. The only AI call is the optional Premium syllabus reader (`premium.js`, `server/premium.js`), which is off: read `PREMIUM_LAUNCH.md` first. Turning it on or raising its budget needs Kyle. Payments (`server/{billing,membership,stripe}.js`) are built but selling is off (`SALES_ENABLED`); turning it on needs a separate yes from Kyle.
- `legacy/` is the old multi-file version (key `studyPlannerV2`). It is not loaded and must never be touched (a hook blocks edits).

## Feature flags
`flag('name')` in `app.js`; defaults in `FLAG_DEFAULTS` (currently on: `planFlow`, `topicFirst`, `meadow`, `meadowBackdrop`, `studyDays`, `studyCal`, `splitTopics`, `design`, `design2`, `accounts`, `intake`, `backupReminder`, `masterylock`, `themes`, `pwa`, `dueNudge`, `persistStorage`, `calmReview`, `safetyCopies`, `reviewDay`, `copyList`, `autoDays`, `goalSteer`, `miniTests`, `oneSetup`, `reviewStops`, `noteSide` (notes beside the steps, a sheet on phones, Notes tab; `?flag=noteSide:off` to roll back), `listDay` (Canvas-style day list, teal default; `?flag=listDay:off` to roll back; `simpleDay` is the older card version, off); off for local preview: `meadowGuide`; off until Kyle approves screenshots: `installHint`, `detectorNotice`, `aiPlans`, `aiTopics` (Premium topics from a written request, needs `aiPlans`), `premiumPay`). Override with `?flag=name:on|off|default` (the choice is remembered in `localStorage.studyHallDemo_flags`; `default` clears it). New visual work goes behind a flag that stays off until Kyle approves screenshots; rollback is setting its default to false. Design tokens live in the marked `DESIGN TOKENS` / `DESIGN 2 TOKENS` blocks in `style.css` (bundled Poppins and Nunito with system fallbacks for Meadow).

## Cloudflare Worker (video search, link reading, topic gaps)
`server/youtube-proxy.js` (+ `server/video-rank.js`, `server/link-reader.js`, `server/gaps.js`) is one Worker configured in `wrangler.toml`: YouTube search, `/link` (reads pasted links for intake) and `/gaps` (opt-in unmatched-topic counts in KV `GAPS`). The YouTube key is the Worker secret `YT_API_KEY`. The Worker URL and matching `connect-src` live in the marked "VIDEO PROXY SETTINGS" block in `index.html`. The cloud sandbox cannot reach Cloudflare, so `npx wrangler deploy` runs from Kyle's Windows PC (`C:\Coding`); rollback is `npx wrangler rollback`.

## Accounts (Firebase)
Accounts are live for adults (18+); guest mode stays the default. Firebase project `studyhall-app` on the free Spark plan; rules in `server/firestore.rules`; the browser API key is a public identifier restricted to the GitHub Pages origin. Never enable a paid plan (Blaze) without Kyle's yes. Plan and limits: `ACCOUNTS_AND_SYNC_PLAN.md`; policy text: `PRIVACY_POLICY_DRAFT.md` / `privacy.html` (not lawyer-reviewed).

## Deploy and CI
- Pushing to `main` runs `.github/workflows/deploy.yml`, which publishes only `index.html`, the JS modules listed above, `sw.js`, `manifest.webmanifest`, `icons/`, `privacy.html`, `style.css`, `vendor/` and `catalog/`. The list lives in `hosting/stage.js`; a new runtime file must be added there and to the script tags in `index.html`.
- `.github/workflows/publish-cloudflare.yml` publishes the same files to the files-only Cloudflare Worker `studymeadow-site` (`wrangler.site.toml`); **this is the live site** (since 2026-12-22, by the route `studymeadow.app/*`). GitHub Pages stays on as the undo copy: do not turn it off or clear its custom domain. Undo and settings: `team/HOSTING_MOVE.md`.
- `.github/workflows/tests.yml` runs `tests/run-all.js` on every PR.
- `simtest/` plus the two `simtest-*` workflows run scripted "student" browsers hourly and write results to the `simtest-data` branch (never `main`) and a daily GitHub issue. It only reads the app; its output is simulated feedback, not real users. Its selectors can lag behind redesigns. Pause with repo variable `SIMTEST_ENABLED=false`. See `SIMULATED_USER_TESTING.md`.

## Engineering system
- Before substantial changes: read `DECISIONS.md`, run `git status`, keep unrelated work intact, work in small stages on a branch, never force-push or reset without approval. Record decisions, failed approaches and rejected ideas in `DECISIONS.md`.
- `tests/baseline.json` is a floor for test and library counts: raise it when you add tests or content, never lower it without Kyle's approval.
- Specialists in `.claude/agents/`: system-architect, ai-quality-evaluator, ux-engineer, performance-cost-engineer, security-reliability-engineer, prompt-engineer, researcher, qa-reviewer (read-only, can reject), knowledge-keeper, team-optimizer. Use one only when its area is touched; they advise, you implement.
- Skills in `.claude/skills/`: `pre-pr-check`, `verify-external-claims` (quotas/prices/APIs from official docs only), `improvement-review`, `team-workflow`, `impeccable` (vendored design skill, see its `VENDORED.md`). Path rules: `.claude/rules/`. Hooks: `.claude/settings.json`.
- After a substantial task, report only meaningful improvement findings; risky or architectural ideas go in `MODERNIZATION_ROADMAP.md` for approval.
- Living docs (update when behavior changes): `SYSTEM_ARCHITECTURE.md`, `SYSTEM_AUDIT.md`, `MODERNIZATION_ROADMAP.md`, `AI_EVALUATION_STRATEGY.md`, `COST_OPTIMIZATION.md`, `UX_IMPROVEMENT_ROADMAP.md`. Data and scheduling detail stays in `PROJECT_CONTEXT.md`.

## Single chat, Codex reviews in the background (since 2026-12-22)
Kyle works only in this Claude Desktop chat. You are lead developer and coordinator: run the specialist subagents yourself and ask Codex for independent read-only reviews with `node team/codex-review.mjs review` (skill `codex-review`, workflow `team/SINGLE_CHAT.md`). Never make Kyle relay anything between AIs. Save a checkpoint (`node team/codex-review.mjs save ...`) at task start, milestones and before stopping; a new session prints it automatically. Risky PRs (accounts, sync, payments, `server/`, workflows, saved-data code) cannot merge without a passing Codex review of the head commit: a hook enforces it. If Codex is limited or down, nothing is skipped silently and nothing paid is used: wait, or Kyle says "merge without Codex" and you record `waive`. Qa-reviewer and the other approval gates still apply. Pick the model per job and have bigger models oversee smaller ones: Opus 5.6 (`opus`) for architecture, data-model, security, accounts, payments and formal QA decisions; Opus 5.5 for features; Sonnet 5.5 for everyday coding, docs and research; Haiku 5.5 (`haiku`) for small bug fixes and mechanical tasks, always checked by a bigger model and the tests; Fable 5.2 (`fable`) for second opinions on the hardest questions; Codex as the independent reviewer (table in `team/SINGLE_CHAT.md`). Default effort, never API billing. This replaces any older "Codex leads" or Cursor wording.

## AI team (multi-thread orchestration)
`team/README.md` explains the threads, ledger commands and approvals; `team/ARCHITECTURE.md` records why. Tier M/L work starts with a spec Kyle approves (`team/SPEC_TEMPLATE.md`), recorded with `node team/ledger.mjs` (task + approval with `decided_by`). Records live in `team/records/`; `team/views/` is generated by `node team/ledger.mjs render`, never hand-edited. Done needs an independent QA pass. Token numbers are estimates, never measurements.

## Mobile team (Thread 7)
Phone/tablet website, the installable app (`manifest.webmanifest`, `sw.js`, `icons/`), phone breakpoints in `style.css` and the future store wrapper belong to the Mobile Development Lead: `team/threads/7-mobile.md`, lists in `team/mobile/`, measuring script `qa/mobile-audit.js`. Any thread that finds a mobile issue logs it in `team/mobile/BUGS.md` or `UX_BACKLOG.md` instead of fixing it alone. Every PR that touches UI must pass the 390px phone and tablet checks before merge, and shared screens get a mobile review. Phone-only changes: the Mobile Lead decides; anything that also changes desktop goes to Kyle. No native iOS/Android code exists; store work is on hold.
