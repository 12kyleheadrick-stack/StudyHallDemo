---
name: mobile-performance
description: Measured mobile benchmarks and targets
---
# Mobile performance
Measured with `qa/mobile-audit.js` (emulated iPhone 13 in Chromium, local server, cold first visit with the service worker blocked, 2026-12-15). Raw numbers: `reports/2026-12-15-audit-data.json`.
| Metric | Now | Target |
|---|---|---|
| Script requests on first load | 81 | under 15 |
| Script bytes on first load | 1.98 MB uncompressed, about 0.7 MB gzip on the wire | under 600 KB uncompressed |
| First render, fast network | 0.5 s | under 1 s |
| First render, emulated Slow 4G (1.6 Mbps, 150 ms) | 16.7 s with gzip, 23 s without; both on HTTP/1.1, which is worse than the live HTTP/2 site, so treat as an upper bound | needs a real-phone number |
| First render, emulated 3G (0.4 Mbps, 400 ms) | 48 s with gzip, 75 s without; same caveat | needs a real-phone number |
| Largest contentful paint, fast network | 0.6 s | under 2.5 s |
| Storage persisted (browser keeps data) | no | yes after install/nudge |
| Tap targets 44 px or larger, 390 px phone (pass rate) | Dashboard 77% (30/39), Plan 82% (42/51), Schedule 81% (59/73), Settings 91% (49/54) | 100% on primary actions |
| Inputs under 16 px | 0 | 0 |
| Horizontal overflow | 0 on all screens/devices | 0 |
Items: **P-1** (deferred) load catalog files on demand. The case for it was overstated: see BUGS MB-1. Also, 1.14 MB of the 1.55 MB is vocabulary and practice used by topic pages, not intake, so lazy loading it would change how topic pages read it; not worth the risk without a real-phone measurement showing a problem. **P-2** service worker: serve the saved copy at once and refresh in the background; still reasonable, goes to Kyle first because it affects desktop loading. Neither changes saved data.
