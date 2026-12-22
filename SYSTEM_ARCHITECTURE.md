# System architecture

Short map of the whole platform. Details of data and scheduling are in `PROJECT_CONTEXT.md`; this file does not repeat them.

## Offline schedule coverage

The browser compares reviewed objectives against a temporary schedule, then reads the saved schedule for the final report. The coverage flag controls both displays and the expanded intake rules. The privacy page uses the same local landscape and fonts without JavaScript. Its policy allows only same-origin styles, fonts and images.

## Components
| Part | What it is | Runs where | Recurring cost |
|---|---|---|---|
| `index.html`, `app.js` (~200 KB, one file), `style.css` | The whole app: one `state` object, `render()` rebuilds `#app` from strings | Visitor's browser | $0 (Cloudflare static files; standby on GitHub Pages) |
| Browser storage | `localStorage['studyHallDemo_v1']` (state), IndexedDB `studyHallDemo_files` (course files), `studyHallDemo_videoCache_v1` (video results, 7 days) | Visitor's device only | $0 |
| `server/youtube-proxy.js` | Cloudflare Worker: searches YouTube, ranks results, caches 7 days. Holds the secret `YT_API_KEY` | Cloudflare edge | $0 on free tiers (see COST_OPTIMIZATION.md) |
| `tests/` | Playwright end-to-end suite, proxy unit tests, knowledge-library checks | Dev machine and `tests.yml` CI | $0 |
| `simtest/` + 2 workflows | Hourly scripted "students", daily GitHub issue report | GitHub Actions | $0 (public repo) |
| `legacy/` | Earlier multi-file version, not loaded | Nowhere | $0 |

## Flow
```
Visitor -> Cloudflare Worker `studymeadow-site`, files only (index.html, app.js, style.css)
        -> browser storage (all user data)
        -> [optional] Worker -> YouTube Data API (video suggestions only)
```
Topic intake (intake.js, intake-ui.js, catalog/*.js topic files, vendor/pdfjs) runs in the browser; the Worker also has a `/link` route that fetches one public page for it. There is no database for study data and **no AI model calls**. Vocabulary and practice come from the hand-written library `KB`/`QLIB`. `STUDYHALL_CONFIG.vocabApi` is an unused hook whose contract was never tested against a real service.

## Feature flags and experiments
`flag(name)` in `app.js`: defaults in `FLAG_DEFAULTS`, per-browser override with `?flag=name:on|off|default`, percent rollout by a stable browser bucket. Stored under separate keys (`studyHallDemo_flags`, `studyHallDemo_bucket`), never in study data. The default Topic first dashboard requires both `design2` and `topicFirst`. The latter can be disabled independently to restore the previous dashboard and date controls.

The `meadowGuide` flag defaults off. It adds [dashboard shortcuts](qa/GUIDE.md) that focus visible controls. Browser-local progress lives in `studyMeadow_guide` and stays outside plans, backups and account sync.

## Deploy and safety
- Push to `main` -> `deploy.yml` publishes only the files listed in `hosting/stage.js` to GitHub Pages; `publish-cloudflare.yml` sends the same files to Cloudflare (the live site) (`team/HOSTING_MOVE.md`). PRs run `tests.yml`.
- CSP: `script-src 'self'`, `default-src 'none'`, `connect-src` only the Worker, images only `i.ytimg.com`, frames only `youtube-nocookie.com`.
- The key never leaves the Worker. The Worker answers only with CORS for the Pages origin.

## Must be preserved
Local-only data, no build step, saved-data compatibility (`normalizeState` migrations), the CSP, the four activity types per topic, `legacy/` untouched.

## Constraints that shape every proposal
No build step means no imports or bundling; `script-src 'self'` allows native ES modules from the same origin. One browser, one device, about 5 MB `localStorage` (browser dependent).

## Phase 4 intake

With `aiPlans` enabled, a separate plan carries its original and suggested names in the local review draft only. The intake screen checks the saved review before a Premium request and again when the result arrives. Confirmation covers only the version shown. The account and guest storage keys are unchanged.

The new-plan renderer in app.js defaults to newPlanHTML in intake-ui.js. Source text for comparison stays in the active draft. The PDF reader estimates body size from both line count and text volume. intake.js separates course objectives from timetable columns and flags ambiguous exam titles for review. Link simulation passes local responses to the existing server/link-reader.js handler. No server contract changed.

## Premium payments (server part, selling off)
Stripe notice, returning student or daily alarm -> `membership.js` `syncSub` -> `stripe.js` looks up the subscription, its invoices and refunds -> plain facts saved in the `PremiumLedger` Durable Object -> `access()` in `premium.js` answers every route and the dashboard.
- A notice is only a nudge, so repeated, late or out-of-order notices are harmless. Each lookup takes a number first, and an older one never overwrites a newer one.
- If Stripe cannot be reached nothing changes: nobody loses access and nothing is cancelled.
- `stripe.js` is the only file that knows Stripe. Another payment company would replace that file.
