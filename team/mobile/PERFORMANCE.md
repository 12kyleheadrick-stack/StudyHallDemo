---
name: mobile-performance
description: Measured mobile benchmarks and targets
---
# Mobile performance
Measured with `qa/mobile-audit.js` (emulated iPhone 13 in Chromium, local server, cold first visit with the service worker blocked, 2026-12-15). Raw numbers: `reports/2026-12-15-audit-data.json`.
| Metric | Now | Target |
|---|---|---|
| Script requests on first load | 81 | under 15 |
| Script bytes on first load | 1.98 MB | under 600 KB |
| First render, fast network | 0.5 s | under 1 s |
| First render, emulated Slow 4G (1.6 Mbps, 150 ms) | 23 s | under 5 s |
| First render, emulated 3G (0.4 Mbps, 400 ms) | 74.6 s | under 12 s |
| Largest contentful paint, fast network | 0.6 s | under 2.5 s |
| Storage persisted (browser keeps data) | no | yes after install/nudge |
| Tap targets 44 px or larger, 390 px phone (pass rate) | Dashboard 77% (30/39), Plan 82% (42/51), Schedule 81% (59/73), Settings 91% (49/54) | 100% on primary actions |
| Inputs under 16 px | 0 | 0 |
| Horizontal overflow | 0 on all screens/devices | 0 |
Items: **P-1** load catalog files (1.55 MB, only used by topic intake) on demand instead of in `index.html`; keep script order rules and CSP; update deploy copy list only if files move. **P-2** service worker: serve the saved copy at once and refresh in the background (or fall back after about 3 s), keeping "new deploy shows up" via update on next launch. Both change desktop loading too (faster) and P-1 reopens DECISIONS F-011 (deferred pending network numbers; these are the numbers), so both go to Kyle for a yes first. Neither changes saved data.
