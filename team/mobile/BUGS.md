---
name: mobile-bugs
description: Mobile bugs and defects with severity and status
---
# Mobile bugs
| ID | Sev | Platform | What | Evidence | Status |
|---|---|---|---|---|---|
| MB-1 | S3 (was S2, corrected) | all phones, slow data | First visit loads 81 scripts (1.98 MB uncompressed). The live site sends them gzip-compressed over HTTP/2 (about 0.7 MB on the wire, checked with response headers on 2026-12-15), so the earlier "23 s on Slow 4G" figure came from an uncompressed HTTP/1.1 test server and OVERSTATED the wait | Emulated Slow 4G with gzip but HTTP/1.1: 16.7 s; 3G 48 s; both still pessimistic (the live site is HTTP/2). Measuring the live site from the cloud goes through a slow proxy (10 s even unthrottled), so no clean real-network number exists yet | open, low priority; needs a real phone measurement before any work |
| MB-2 | S2 | all phones, weak signal | Service worker is network-first for every file, so each launch waits on a bad connection before using its saved copy | `sw.js` fetch handler (code read, not yet measured) | open (P-2) |
| MB-3 | S2 | iPhone Safari (browser tab, not installed) | Guest data lives in localStorage with no persistence request; Safari may clear a site's storage after a week unused (to confirm from WebKit's own post) | `navigator.storage.persisted()` = false (audit data `metrics.storagePersisted`); no `persist()` call in app code | fixed in code 2026-12-15: the app asks the browser to keep its data (flag `persistStorage`, on); install hint built behind flag `installHint` (off until Kyle sees a screenshot) |
| MB-4 | S3 | phones | Many tap targets under 44 px: 9 on Plan, 9 on Dashboard (390px; day tiles), 14 on a subject's schedule (topic checkboxes, "Recalled" boxes, topic links), 5 on Settings (checkboxes, Privacy link) | `qa/mobile-audit.js` run 2026-12-15 | fixed for everything except unlabeled checkboxes (now 30 px; links, day tiles and buttons 44 px) 2026-12-15; touch screens only |
| MB-5 | S4 | iPhone | CSS uses `env(safe-area-inset-bottom)` but the page never opts in with `viewport-fit=cover`, so that padding is always 0 | `index.html:5`, `style.css:553` | open (safe only together with top padding; UX-6) |
| MB-6 | S4 | iPhone Safari | `#tabpanel` padding uses `100vh`, which is taller than the visible area while the address bar shows | `style.css:246` | open |
Not bugs (checked, fine; phone tap flow in `flow`: nav tabs, subject, flashcards tab, stopwatch start/stop all pass): no horizontal overflow on any screen at 320, 390, 412, 820 px or landscape; no text inputs under 16 px (no iOS focus zoom); no page errors; stopwatch uses timestamps, so backgrounding the app does not lose time; theme-color follows the chosen theme.

## Found on a real iPhone (Kyle's screenshots, iPhone Safari, studymeadow.app, 2026-12-15)
| ID | Sev | What | Status |
|---|---|---|---|
| MB-7 | S3 | Edit plan: due-date field wider than its card (iPhone only; not reproducible in Chromium emulation) | fixed in code (appearance reset, min-width 0); needs Kyle's phone to verify |
| MB-8 | S3 | Round scroll-to-top button covered the last bottom-nav item (Settings) | fixed in code; emulation verified (button now 8 px above the bar) |
| MB-9 | S3 | Day changer showed on Flashcards, Quizzes and Materials tabs and stayed sticky; timer bar plus day changer was 39% of a 664 px screen | fixed in code: hidden outside Schedule (Flashcards tab now 14%); Schedule still 36%, see UX-7 |
| MB-10 | S4 | Tab row: last tab (Materials) ran to the screen edge | fixed in code; verified (ends 30 px inside) |
| MB-11 | S4 | Play here and Open on YouTube buttons had different heights | fixed in code (same inline-flex 44 px); not checked live (needs the video proxy) |
| MB-12 | S4 | Welcome text left one short line ("by when") | fixed in code (plain wrapping on those two lines); likely cause `text-wrap:pretty`; needs Kyle's phone to verify |
| MB-13 | S4 | Day-changer date field looked like a plain text box | fixed in code (calendar icon, same field) |
| MB-14 | S4 | Dashboard Today list: long plan and topic names (e.g. "US History — The Constitution") break into odd columns on a phone | seen in emulation while testing; existed before; open |

## December 17 · First-plan audit

- MB-15 · S3 · Open. Building a plan leaves Start above the viewport in 12 of 12 portrait phone runs. Reset to Today on creation and preserve Edit return behavior.
- MB-16 · S3 · Open. Three Biology lines produce three typed topics and two file topics. Verify coverage and help students compare the original before saving. See [the audit](reports/2026-12-17.md).

### Phase 4 follow-up · T-20261218-zhm8

MB-15 and MB-16 passed the emulated release checks in T-20261218-miy7. New plans now use the compact form, source comparison and return to Today by default. Use `?flag=planFlow:off` to try the previous layout. Clear the override with `?flag=planFlow:default`. Editing uses the existing interface. The detector changes apply to material analysis independently of the visual flag. No existing schedule is reprocessed.

- Run `node tests/phase4.e2e.js index.html` to compare selected, saved and scheduled topics using synthetic files and intercepted link requests. The reader runs locally. A fixture match does not guarantee coverage of an unseen syllabus. Review uncertain titles and missing topics manually. The comparison shows the first 30 extracted lines per source during the current session.
- Run `node qa/phase4-mobile.cjs index.html OUTPUT_DIRECTORY --journeys-only` for Chromium and WebKit emulation. Repeat with `--previous-layout` to check rollback. Check the same journeys on physical phones before closing device-specific issues. The install hint and cache policy are unchanged.
