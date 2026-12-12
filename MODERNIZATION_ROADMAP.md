# Modernization roadmap (proposals for Kyle's approval)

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

## Not recommended
- **Adding an LLM** for vocabulary: would add cost, safety and accuracy work with no verified free API fit; the current library plus "add your own terms" is honest. Revisit only if students ask.
- **Frameworks or a build step:** no problem they would solve here yet.
- **Paid YouTube quota or Workers Paid plan:** not needed at this scale.
