# Modernization roadmap (proposals for Kyle's approval)

## Classification (maintained here)
| Category | Meaning | Items |
|---|---|---|
| **Immediate** | Fix a present defect, waste or gap | R1 Worker hardening, R3 golden video set, UX U1 backup reminder, U4 video-off message |
| **Strategic** | Better architecture or replacing a limited design | R2 curated videos, R4 offline/PWA, R5 ES modules, R6 storage, E1 provider layer, E3 observability |
| **Emerging** | Newer capabilities worth watching, not yet justified | E4 below |
Check DECISIONS.md before adding an item. Done items move to DECISIONS.md.

Nothing here is implemented unless marked. Each item lists the fields requested. Costs verified against official pages on 2026-12-12 (see COST_OPTIMIZATION.md).

## Compatibility assessment (required before any replacement)
Copy this into the PR description and fill it in. A change that improves one part and breaks another is not done.
| Question | StudyHall answer to check |
|---|---|
| Dependent components | Which of `state`, `generateSchedule`, `render` views, timer, `KB`/`QLIB`, flashcards use it? (`grep` the function and its data) |
| API contracts | Worker request `?subject&topic&level&desc` and response `{items:[{id,title,channel,thumb,durationSec,description,embeddable}]}`; `cleanVideo` on the client; `vocabApi` POST shape |
| Stored data | `studyHallDemo_v1` shape (migrations only), IndexedDB `studyHallDemo_files`, `studyHallDemo_videoCache_v1`, `studyHallDemo_flags/bucket` |
| Frontend | CSP, `hx()` handler rewrite (max 3 args), focus restore, phone layout at 390px |
| Integrations | GitHub Pages deploy file list, Cloudflare Worker + secret, simtest locators (text-based), tests |
| User workflows | Make plan -> schedule -> topic page -> practice -> flashcards -> progress; export/import; timer |
| Regressions | `node tests/run-all.js index.html` against `tests/baseline.json`, simtest hourly run after merge |
After the change: run the full suite, then watch the next simtest run for new P0/P1 items.

## Validation method per kind of change
| Change | Evidence required before claiming success |
|---|---|
| API / Worker | `tests/proxy.test.mjs` plus a live call after deploy; response shape unchanged |
| Content or AI quality | Same dataset before and after (library check, golden video set R3, later `evals/`); report both numbers |
| Performance | Before/after numbers: page weight (baseline below), e2e time, cache hit rate |
| UX | A scripted workflow in e2e or simtest plus a before/after screenshot; real student feedback where possible |
| Cost / quota | Actual usage: search calls per day versus the budget (needs R1 counter), Actions minutes |
| Architecture | Full regression suite, simtest run, manual phone check |
No improvement is reported as "measured" without one of these.

## Prioritization scorecard
Each item scored 1 (low) to 3 (high) for value (UX, AI/content quality, reliability, performance, cost savings) and 1 to 3 for burden (complexity, security risk, compatibility risk, upkeep). Do items with high value and low burden first. Do not build something only because it is newer.
| Item | Value | Burden | Call |
|---|---|---|---|
| R1 Worker hardening | 3 (reliability, cost) | 2 (redeploy) | Do first, needs approval |
| U1 backup reminder | 3 (data safety) | 1 | Do next |
| R3 golden video set | 2 | 1 | Cheap, do with R1 |
| R2 curated videos | 3 (quota, quality) | 2 | After R1 |
| R4 offline/PWA | 2 | 2 | Later |
| R5 ES modules | 1 now | 3 | Wait until it hurts |
| R6 IndexedDB state | 1 now | 3 (user data) | Only if storage limit is hit |
| E1 provider layer | 0 today | 2 | Only with a first AI feature |

## R1. Harden the video Worker (code merged, NOT deployed: run `npx wrangler deploy`)
**Status:** implemented in `server/youtube-proxy.js` with tests. Topic validated (2-80 characters, letters/digits and basic punctuation), cache key `v2|subject|topic` lowercased with no level (ranking by level now happens per request on cached candidates), each IP gets 10 new searches an hour, and a daily budget of 80 new searches (Pacific day, matching Google's reset) returns HTTP 429 `{error:'busy'}`, which the app already handles by showing search links. Limits are best-effort because the free Cache API counts per data centre; tune with `DAILY_SEARCH_BUDGET` and `IP_SEARCHES_PER_HOUR` in `wrangler.toml` `[vars]`. After deploying, check one live call (header `X-Cache: miss` then `hit`). Original proposal:
- **Existing:** CORS-only protection; cache key `subject|topic|level`; any caller can force uncached searches.
- **Limits:** about 100 new searches/day total; one script can exhaust it; level in the key triples searches.
- **Proposal:** normalize key (lowercase, trimmed, no level; rank per request), reject topics over a length or with odd characters, add a daily search counter and per-IP rate limit using the free Cache API (or KV, free limits above), return a clear `{error:'busy'}` that the client shows as a friendly note (UX U4).
- **Requirements:** edit `server/youtube-proxy.js`, tests in `tests/proxy.test.mjs`, redeploy with `npx wrangler deploy`.
- **Cost:** $0. **Gain:** same quota serves far more students; drain by scripts blocked.
- **Compat risk:** none for the client contract. **Testing:** proxy unit tests plus one live check. **Complexity:** small-medium. **Needs your approval to deploy.**

## R2. Pre-curated videos for library topics
- **Existing:** every visitor triggers live searches for the topics in `KB`.
- **Proposal:** a reviewed static `videos.json` (id, title, channel, duration) for the 36 library topics, loaded by the client first; Worker only for other topics. Kyle or a teacher approves each pick (better quality than ranking).
- **Cost:** $0 and zero quota for common topics. **Needs:** new runtime file added to `deploy.yml`, a refresh script reusing the Worker code (`legacy/scripts/scan-videos.mjs` did something similar). **Risk:** links can rot; add a monthly check workflow. **Complexity:** medium.

## R3. Golden-set ranking evaluation
See AI_EVALUATION_STRATEGY.md. Complexity small, no cost, no runtime change.

## R4. PWA / offline (UX U2)
Manifest + service worker via native browser features; no library. Risk: stale cache after deploys, solved with a versioned cache name. Complexity medium. Tests: offline reload in Playwright.

## R5. Split `app.js` into native ES modules (architectural, only if the file keeps growing)
- **Existing:** one 200 KB file. **Proposal:** `<script type="module">` with files such as `state.js`, `schedule.js`, `kb.js`, `views/*.js`. CSP `script-src 'self'` allows same-origin modules; no build step needed.
- **Risks:** inline `onclick` strings resolve through globals today, so each handler must be registered explicitly; `deploy.yml` must copy the new files; load order bugs. **Gain:** reviewability, targeted tests. **Complexity:** large. **Do not start without approval**, and do it as small PRs with the e2e suite as the safety net.

## R6. Storage hardening
Optionally move state from `localStorage` (about 5 MB, synchronous) to IndexedDB, keeping a mirror and a migration. **Touches saved user data: approval required.** Only worth it if users hit the storage limit; today's fallback drops file data URLs first.

## R7. `legacy/` cleanup
Archive via a git tag then remove, or keep. Deleting needs approval; no runtime effect either way.

## E1. Provider-independent AI layer (design only; build with the first AI feature)
- **Existing:** no model calls; one data provider (YouTube) behind the Worker; an unused `vocabApi` hook.
- **Why not build now:** an interface with one implementation and no consumer is guesswork, and would add code to ship and test with no user benefit.
- **Design to follow when needed (all in the Worker, never in the browser, so keys stay secret):** `providers/<name>.js` adapters each exporting `{ name, capabilities, call(request) }`; one request/response shape `{task, input, options}` -> `{output, usage:{inputTokens,outputTokens}, latencyMs, provider, model}`; one error shape `{kind: 'rate_limit'|'timeout'|'bad_output'|'unavailable', retryable}`; a routing table in config (task -> ordered providers) with fallback on retryable errors; `capabilities` (for example structured output, streaming, max context) checked before routing so a provider-specific feature is used when present instead of being hidden behind the lowest common denominator; provider-specific options passed through in `options.providerExtras`.
- **Same pattern fits video today:** a `VideoSource` interface with `youtube` and `curated-static` (R2) implementations and fallback from one to the other. That is the first real second provider and the point where the abstraction pays off.
- **Evaluate any provider through E2 before it ships.**

## E2. Evaluation and benchmarking infrastructure
Design in AI_EVALUATION_STRATEGY.md. Today's pieces: `tests/run-all.js` + `tests/baseline.json` (regression floor), CI test records kept 90 days as artifacts, `kb-integrity.js`. Next: R3 golden set, and an `evals/` folder (datasets as JSON, one runner, results appended as dated JSON records to the `simtest-data` branch) created together with the first model-backed feature.

## E3. Observability (free, no student data)
- **Have:** CI test records, simtest hourly runs, GitHub job summary.
- **Worker:** Cloudflare Workers Logs and `X-Cache` header counts. Cloudflare's page lists retention of 7 days and head-based sampling (`head_sampling_rate`), but does not state what the Free plan includes, and says billing follows Cloudflare Observability pricing from 2026-12-01. **Verify in the Cloudflare dashboard before relying on it**; `wrangler tail` (live, free) works for debugging in the meantime. Log only: route, cache hit/miss, upstream status, latency. Never log topics paired with anything identifying.
- **Browser:** no telemetry. Errors are visible through the existing e2e/simtest runs. If real-user error reports are ever needed, make it an opt-in "copy diagnostic info" button, not automatic sending.
- **Not applicable:** database performance, background jobs, token use (none exist).
- **Worth adding:** daily count of search calls versus the 100 budget, shown by the R1 guard.

## E4. Emerging opportunities (watch list, nothing adopted)
- **Workers AI free allocation:** Cloudflare lists 10,000 Neurons/day free, overage $0.011 per 1,000 ([pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/), 2026-12-11). Would make a first AI feature (for example extra vocabulary for topics outside the library) possible at $0 at small scale, but quality and safety for students must pass E2 first. Not adopted.
- **Chrome built-in AI APIs** (Summarizer, Prompt API and others): listed on Chrome's page; status and browser support per API were not verified (see developer.chrome.com/docs/ai/built-in-apis). Runs on the student's device, so no cost or data leaving the browser, but support is limited to some browsers. Revisit when stable across browsers.
- **Native ES modules, service workers, View Transitions:** browser-native, fit the no-build rule (R4, R5).

## F1. Feature flags (done, see DECISIONS.md)
`flag(name)` in `app.js`. Use it for any unfinished or experimental feature: add `FLAG_DEFAULTS.name = false`, wrap the entry point with `if(flag('name'))`, test with `?flag=name:on`. Roll out gradually with `{percent: 10}`; roll back by changing the default or sending `?flag=name:off`. Limits: it is client-side, so a flag cannot hide code from a determined user, and a rollback needs a deploy for everyone (the URL override only helps one browser). Do not use flags for anything touching saved-data shape.

## G1. Fewer, bigger catalog requests (proposed, not started)
A cold load makes about 82 requests (74 of them `catalog/*.js`, 1.5 MB) and the service worker precaches all of it. A generated bundle in `deploy.yml`, or lazy-loading the `kb-practice-*` files, could cut requests. It touches the CSP, the deploy copy step, script order (`z-aliases.js` last) and `tests/proxy.test.mjs`, so measure on a real network first (autonomous run 2026-12-14, measured on localhost only).

## G2. Rewrite hand-written answers that are the longest option (done 2026-12-14, #210-#219)
About half of the hand-written questions have the right answer as the unique longest option. Shuffling fixed the position bias (#202) but not this; it needs content edits (shorten the right answer or lengthen distractors), best done per subject with the library test extended to cap the share.

## G3. Study days / days off per plan (built 2026-12-15, #225-#226, flag `studyDays` off until screenshots approved)
The scheduler puts topics on every consecutive day; there is no way to say "not Saturday". Idea: optional `subject.offDays` (weekday numbers) behind a flag, skipped in `generateSchedule`, end-date math counting only study days, a note when the pace rises. Additive, no migration, but it touches scheduling, move rules and recall, so it is a size M-L change and needs a spec Kyle approves.

## G4. "I have N minutes" on Today (built 2026-12-15, flag `timeBox` off until screenshots approved)
Derived suggestion of which unfinished blocks fit 15/30/60 minutes. Nothing stored. Overlaps the timer quick start, value unproven.

## G5. First-run example plan (already covered: "Try a sample plan" on the welcome page)
"Try an example" chips on the empty dashboard that open the intake review screen pre-filled from a catalog subject; the student still presses Build.

## Not recommended
- **Adding an LLM** for vocabulary: would add cost, safety and accuracy work with no verified free API fit; the current library plus "add your own terms" is honest. Revisit only if students ask.
- **Frameworks or a build step:** no problem they would solve here yet.
- **Paid YouTube quota or Workers Paid plan:** not needed at this scale.

## Phase 4 local checkpoint

T-20261218-zhm8 implements the new-plan prototype behind planFlow. The topic detector is independent of that visual flag. The next release decision should cover both the design and the intake behavior. Keep existing schedules, offline caching and install prompts unchanged.
