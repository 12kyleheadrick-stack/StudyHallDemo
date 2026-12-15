---
name: mobile-bugs
description: Mobile bugs and defects with severity and status
---
# Mobile bugs
| ID | Sev | Platform | What | Evidence | Status |
|---|---|---|---|---|---|
| MB-1 | S2 | all phones, slow data | First visit loads 81 scripts (about 2.0 MB) before anything shows | Emulated (Chromium, cold first visit, no service worker): Slow 4G first render 23.2 s, 3G 74.6 s, no throttle 0.5 s. Raw: `reports/2026-12-15-audit-data.json` `throttled` | open (fix = PERFORMANCE P-1) |
| MB-2 | S2 | all phones, weak signal | Service worker is network-first for every file, so each launch waits on a bad connection before using its saved copy | `sw.js` fetch handler (code read, not yet measured) | open (P-2) |
| MB-3 | S2 | iPhone Safari (browser tab, not installed) | Guest data lives in localStorage with no persistence request; Safari may clear a site's storage after a week unused (to confirm from WebKit's own post) | `navigator.storage.persisted()` = false (audit data `metrics.storagePersisted`); no `persist()` call in app code | open (UX-3 install nudge + persist request; no data shape change) |
| MB-4 | S3 | phones | Many tap targets under 44 px: 9 on Plan, 9 on Dashboard (390px; day tiles), 14 on a subject's schedule (topic checkboxes, "Recalled" boxes, topic links), 5 on Settings (checkboxes, Privacy link) | `qa/mobile-audit.js` run 2026-12-15 | open (UX-1) |
| MB-5 | S4 | iPhone | CSS uses `env(safe-area-inset-bottom)` but the page never opts in with `viewport-fit=cover`, so that padding is always 0 | `index.html:5`, `style.css:553` | open (safe only together with top padding; UX-6) |
| MB-6 | S4 | iPhone Safari | `#tabpanel` padding uses `100vh`, which is taller than the visible area while the address bar shows | `style.css:246` | open |
Not bugs (checked, fine; phone tap flow in `flow`: nav tabs, subject, flashcards tab, stopwatch start/stop all pass): no horizontal overflow on any screen at 320, 390, 412, 820 px or landscape; no text inputs under 16 px (no iOS focus zoom); no page errors; stopwatch uses timestamps, so backgrounding the app does not lose time; theme-color follows the chosen theme.
