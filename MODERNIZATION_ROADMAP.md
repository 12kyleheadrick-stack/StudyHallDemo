# Modernization roadmap (proposals for Kyle's approval)

## Classification (maintained here)
| Category | Meaning | Items |
|---|---|---|
| **Immediate** | Fix a present defect, waste or gap | R1 Worker hardening, R3 golden video set, UX U1 backup reminder, U4 video-off message |
| **Strategic** | Better architecture or replacing a limited design | R2 curated videos, R4 offline/PWA, R5 ES modules, R6 storage, E1 provider layer, E3 observability |
| **Emerging** | Newer capabilities worth watching, not yet justified | E4 below |
Check DECISIONS.md before adding an item. Done items move to DECISIONS.md.

Nothing here is implemented unless marked. Each item lists the fields requested. Costs verified against official pages on 2026-12-12 (see COST_OPTIMIZATION.md).

## R1. Harden the video Worker (recommended first)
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

## Not recommended
- **Adding an LLM** for vocabulary: would add cost, safety and accuracy work with no verified free API fit; the current library plus "add your own terms" is honest. Revisit only if students ask.
- **Frameworks or a build step:** no problem they would solve here yet.
- **Paid YouTube quota or Workers Paid plan:** not needed at this scale.
