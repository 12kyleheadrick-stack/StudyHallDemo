# Decision and knowledge log

Read this before recommending anything. Do not re-propose a rejected or deferred idea unless there is new evidence, and say what the new evidence is. Add an entry whenever a decision is made, an approach fails, or a recommendation is declined. Newest first. Status: **Done**, **Proposed** (waiting for Kyle), **Deferred**, **Rejected**, **Failed**.

| Date | Topic | Status | What and why |
|---|---|---|---|
| 2026-12-13 | Student accounts and cross-device sync | LIVE for the public (2026-12-13), accounts 18+ only, guest mode stays the main product | Plan in ACCOUNTS_AND_SYNC_PLAN.md: Firebase Auth + Firestore on the free Spark plan via REST, $0 to about 10,000 students, guest mode kept, flag `accounts`. Kyle approved Phase 1 only: `sync.js` (merge, blob, engine, mock-backend tests), inert and flag-gated. Phase 2 (UI behind the flag, tested against a fake Firebase) built after his Go; Kyle then chose: guest mode stays the main product, accounts require 18+ (lowers children's-privacy risk), and accounts launch on the web first with `FLAG_DEFAULTS.accounts` as the off switch. No lawyer review has been done. App stores deferred (Apple $99/yr, Google $25 need Kyle's yes). Alternatives: Supabase (auto-pauses after a week idle), Cloudflare D1 with own auth (most security work, email needs paid plan or a provider). |
| 2026-12-12 | Compatibility checklist, validation methods, scorecard | Done | Added to MODERNIZATION_ROADMAP.md; second requirements list overlapped the first, so only the missing parts were added. |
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

## Known limitations (kept current)
Single device, no sync. Library covers 36 topics. About 100 new video searches a day. No offline mode. `app.js` is one large file. See SYSTEM_AUDIT.md.

## API and platform migration history
- 2026-12: Google's YouTube quota page lists a default of 100 `search.list` calls a day; older material said 100 units each of 10,000. Code comment and docs updated.
