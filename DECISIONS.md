# Decision and knowledge log

Read this before recommending anything. Do not re-propose a rejected or deferred idea unless there is new evidence, and say what the new evidence is. Add an entry whenever a decision is made, an approach fails, or a recommendation is declined. Newest first. Status: **Done**, **Proposed** (waiting for Kyle), **Deferred**, **Rejected**, **Failed**.

| Date | Topic | Status | What and why |
|---|---|---|---|
| 2026-12-13 | Topic intake, file/link reading, goal-based planning (flag `intake`) | Done in repo; link route needs a Worker redeploy | Chose a $0 deterministic design over an LLM: hand-written topic/prerequisite graph, client-side file text extraction, Worker only fetches links. Vendored pdf.js 3.11.174 (lazy, Apache-2.0) because a hand-written PDF parser would be unreliable. Review screen is mandatory for new plans. A real AI layer stays a future option behind the same review screen and is NOT enabled: it would cost money (ask Kyle first). Prerequisite edges and module names are judgement calls in `intake.js`. |
| 2026-12-13 | Student accounts and cross-device sync | LIVE for the public (2026-12-13), accounts 18+ only, guest mode stays the main product | Plan in ACCOUNTS_AND_SYNC_PLAN.md: Firebase Auth + Firestore on the free Spark plan via REST, $0 to about 10,000 students, guest mode kept, flag `accounts`. Kyle approved Phase 1 only: `sync.js` (merge, blob, engine, mock-backend tests), inert and flag-gated. Phase 2 (UI behind the flag, tested against a fake Firebase) built after his Go; Kyle then chose: guest mode stays the main product, accounts require 18+ (lowers children's-privacy risk), and accounts launch on the web first with `FLAG_DEFAULTS.accounts` as the off switch. No lawyer review has been done. App stores deferred (Apple $99/yr, Google $25 need Kyle's yes). Alternatives: Supabase (auto-pauses after a week idle), Cloudflare D1 with own auth (most security work, email needs paid plan or a provider). |
| 2026-12-12 | Compatibility checklist, validation methods, scorecard | Done | Added to MODERNIZATION_ROADMAP.md; second requirements list overlapped the first, so only the missing parts were added. |
| 2026-12-13 | Backup reminder (UX U1) | Done | Dashboard card for guests only, after 7 days without an export; snooze 3 days; Settings shows last backup date. Bookkeeping in its own key `studyHallDemo_backup`, not study data. Signed-in students are skipped because they sync. Rollback: set `FLAG_DEFAULTS.backupReminder` false. |
| 2026-12-12 | Feature flags (`flag()` in app.js) | Done | Tiny built-in helper: defaults, `?flag=name:on|off`, percent rollout by a per-browser bucket. A paid or hosted flag service was rejected: no server exists, nothing to roll out to centrally. No flag is in use yet. |
| 2026-12-12 | Regression baseline (`tests/baseline.json`, `tests/run-all.js`) | Done | CI fails if a test or library count drops below the recorded minimum, so tests cannot be removed quietly. Raise the numbers when adding tests. |
| 2026-12-12 | Provider-independent AI layer | Deferred | App makes no model calls. An adapter layer with one provider is speculative. Designed in MODERNIZATION_ROADMAP.md (E1); build only when a first AI feature is approved. |
| 2026-12-12 | Client-side telemetry / analytics | Rejected | Would collect study data of students (often minors) and needs a collector. Use Worker logs and CI records instead (see roadmap). Reconsider only with an opt-in design and Kyle's approval. |
| 2026-12-12 | Adding an LLM for vocabulary | Rejected for now | Cost, accuracy and safety work with no verified free fit. The hand-written library plus "add your own terms" stays. |
| 2026-12-12 | Six specialist agents | Done as five | API modernization merged into system-architect, evaluation kept separate as ai-quality-evaluator; too small a codebase for six. |
| 2026-12-12 | CI test workflow, library checks (PR #21) | Done | First CI run caught a real 1px mobile overflow (fixed: `.day-head .grow`). Found because CI fonts differ from local ones; test locally with `font-family: 'DejaVu Sans'` when layout tests are flaky. |
| 2026-12-13 | Secret-scan test allows the public Firebase web key | Done | `tests/e2e.js` still forbids any `AIza...` key in the front end except the one in the `studyhall-firebase` meta tag (a public identifier restricted to the site origin). Not a weakening of the rule for other keys. |
| 2026-12-13 | Worker deployed and settings | Done | Deployed version 5e014843 from Kyle's PC via Remote Control (cloud sandbox cannot reach Cloudflare). wrangler.toml now pins preview_urls=false and observability off so a deploy never flips dashboard settings. Rule from Kyle: deploy freely if easy to roll back and free; ask before anything that costs money. Rollback: `npx wrangler rollback`. |
| 2026-12-13 | Worker hardening (quota, cache key, abuse) | Done in repo, deploy pending | Kyle said to go ahead with repo changes. Code merged, Worker not deployed: Kyle runs `npx wrangler deploy`. Cache key changed from v1 to v2, so existing cached results are simply re-fetched once. |
| 2026-12-13 | Claude Code hooks (PR #22) | Done | Merged after Kyle said to go ahead with repo changes. Remove `.claude/settings.json` to undo. |
| 2026-12-12 | Video suggestions live (PRs #17-18) | Done | Cloudflare Worker + YouTube Data API; key is a Worker secret. |

## Topic catalog (2026-12-13)
- Kyle chose to stay with a rule-based catalog of a few thousand topics ($0, no AI) and keep room for a possible paid tier later (upload documents, an AI model builds the schedule). Nothing paid is built or approved.
- Catalog rows live in `catalog/*.js` (one text line per topic, format in intake.js `addCatalog`), one file per subject area so a subject can be loaded on demand later. Built so far: math, physics, chemistry, biology and anatomy, earth and environmental science, US and world history, government, economics, psychology and sociology, computer science (545 topics). Priority is study-heavy classes; English was left for later because it is less study-heavy.
- Rejected: auto-requiring two mentions for topics with long alias lists (it dropped real syllabus lines such as "GDP, inflation, the Fed"). Instead very common single words were removed from alias lists.
- History topics use the id prefix `us_` or `wh_`; the class name (World, US, American...) picks which set is used when it says so. Government classes also read history topics but prefer government ones on a tie.
- Not done: scanned PDFs (OCR) and loading catalog files on demand. A paid AI tier would replace only the "find topics" step and feed the same review screen.

## Scanned PDFs and photos (2026-12-13)
- Chosen: free in-browser OCR (Tesseract.js 7 + English data, Apache-2.0/MIT) vendored in `vendor/tesseract/` (about 11 MB, downloaded only when a scan or photo is added). Nothing is uploaded anywhere. Up to 30 pages per scan; English only; pictures (.png .jpg .webp) are accepted too.
- CSP changed on purpose: `script-src 'self' 'wasm-unsafe-eval'` (needed to run the reader's WebAssembly; inline scripts and eval stay blocked) and `connect-src ... 'self'` (the reader loads its own language file from this site). `tests/proxy.test.mjs` now checks these exact values.
- Rejected for now: paid cloud OCR or AI vision (better with handwriting, but costs money per page; would need Kyle's yes). Other languages need more data files (about 3 MB each).

## Catalog batch 2 (2026-12-13)
- Added business and accounting, life sciences and health (biochemistry, microbiology, immunology, neuroscience, pharmacology, nursing, nutrition), engineering, geography, philosophy and religion, art history and music: 739 topics in total. New subject areas (`kind`): business, eng, geog, art, phil. Class names pick the area in `KIND_RE` (order matters: first match wins).
- Catalog aliases must start and end with a letter or digit (whole-word matching cannot work at a symbol); `addCatalog` throws otherwise. Very common single words are left out of alias lists on purpose.
- Still not covered: English and language classes, and deeper levels in every subject (the next batches).

## Catalog batch 3 (2026-12-13)
- 975 topics. Added college mathematics and mathematical statistics, deeper physics, chemistry (general, organic, inorganic, physical, analytical), biology and earth science, regional world history (Latin America, East Asia, South Asia, Middle East, Africa, Russia, Europe), more US history themes, landmark cases and documents, English and writing, world languages, and study skills and test prep (SAT, ACT, AP, graduate exams). New areas: lang, study (a "study" class such as "SAT Prep" reads every area). English stays light on purpose.
- Speed: every topic carries "anchor" words, and a document is first checked for them (a word set), so thousands of topics stay quick (4,000 lines in about 0.4 s with 975 topics).
- A literary essay prompt now correctly maps to English topics; the "no false positives" test uses a school newsletter instead.

## Known limitations (kept current)
Single device, no sync. Library covers 36 topics. About 100 new video searches a day. No offline mode. `app.js` is one large file. See SYSTEM_AUDIT.md.

## API and platform migration history
- 2026-12: Google's YouTube quota page lists a default of 100 `search.list` calls a day; older material said 100 units each of 10,000. Code comment and docs updated.

## Unrecognised-topics report (2026-12-13)
- Kyle asked for the catalog to grow from real use. Built: an opt-in checkbox on the review screen (off by default, only shown when typed topics matched nothing). When ticked, Build sends the plain names (max 12) to Worker `POST /gaps`; it stores a count per cleaned name in KV `GAPS` (free tier, 120-day expiry, 500 writes/day cap (free KV allows 1,000), per-visitor hourly cap). No IP, account, file, link or goal is stored. Emails, links, long numbers and sentences are dropped server-side.
- Inert until a KV namespace is bound (wrangler.toml comment explains; needs `npx wrangler kv namespace create GAPS` from the PC, free). Without it the route answers 204 and stores nothing.
- Review happens by me reading the list; nothing auto-publishes into the catalog. Privacy draft updated (section 3); still not lawyer-reviewed.
- Rejected: auto-adding crowd topics (spam/wrong content); logging in Worker Logs (cost unclear).
- Deployed 2026-12-13: Worker version 391d5d86-d6de-4371-b9e6-f8d306db721d with KV namespace GAPS (id in wrangler.toml, not a secret). Previous version 5a7cafaa-8c94-472a-b2bc-30451764000f. Rollback: `npx wrangler rollback`. Checks passed: /gaps 204 and stored, search 200, /link ok.

## Remembered topic names (2026-12-13)
- Kyle: "bring it to the app" (idea first built on the PC branch claude/intake-edit-plan, which is not on GitHub; rebuilt here from its description). When a student renames a typed topic, accepts a suggestion or keeps one as written, the original wording and choice are saved in localStorage `studyHallDemo_names` (device only, max 300, oldest dropped; not in plans, backups, accounts, or sent anywhere). Next time the same typed wording gets that name and is not flagged. Only typed topics, never file/link topics. Settings > Data shows the count and a Forget button.

- 2026-12-13 (later): Review now brings back topics from earlier days ("Bring back from earlier days"). Chosen: compute it from the existing schedule at gaps of 1, 3, 7, 14 and 30 days (max 3 a day, missed-question topics first, only topics the student actually started) instead of adding new blocks to the saved schedule. Why: no migration, works on every existing plan, follows moved topics, nothing user-written changes; only the tick is stored (`subject.recall`). Not counted in day totals or the heavy-day warning (about 5 min each). Rejected for now: new "Recall" block type (touches totals, move, sync, progress everywhere); adapting gaps to quiz results (needs per-topic scores first).

## Recall timing adapts (2026-12-13)
- Follow-up to the spaced recall (#52). Gaps are now per topic (`recallGaps`): default 1, 3, 7, 14, 30 days; a topic with missed questions returns sooner (1, 2, 4, 7, 14, 30); a topic whose practice is finished with no misses skips the 1-day recall (3, 7, 14, 30); and with an end date, gaps at or after the end date are dropped (so a short plan never lists recalls it can't reach).
- "Clean practice" is approximate: all of the topic's Practice blocks marked done and no missed questions stored. Changed one fixture in tests/e2e.js (R section): Gamma moved from day +2 to +3 because a topic with a missed question now returns on day 4, not day 3, by design.
- Not done: recalls on days after the plan's last scheduled day are still not shown; no 3-question quick check yet; no measurement of whether students tick the recall box.
