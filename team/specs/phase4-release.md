# Phase 4 website release

T-20261218-miy7 · A-20261218-9bv0 · Thread 7. Kyle approved the integrated screenshots and the combined form and detector release on December 18, 2026, subject to the normal tested PR process. Follow-up T-20261218-22uo covers a confirmed omission when an exam excludes one topic but explicitly includes another.

- New plans use the compact form by default. A clean profile sees upload, link and review controls. The planFlow off override restores the previous form. Existing plan editing uses its current controls.
- Reviews remain mandatory. The detector is independent of the presentation switch.
- Repeat the file and link simulations and the Chromium and WebKit journeys on the default path. Run the full suite, accessibility and team checks. Require independent QA of the exact candidate before the PR.
- Publish the website through the existing PR and Pages workflow once green. Verify the deployed assets and a synthetic guest session. No Cloudflare deployment, AI, spending, account changes, saved-data migration or install prompt changes. Revert the release PR to roll back both components.

## Final release criteria

Kyle confirmed on December 18, 2026 that the app has no users yet. For this combined release and both Phase 4 tasks, this decision supersedes earlier detector acceptance criteria. Only four findings block release during QA.

- A topic disappears without being offered for review.
- The app crashes.
- Data is lost.
- An existing test fails.

A topic offered with the wrong checkbox state is a known limitation. Leave it for later. Stop pursuing rare exam wording. After the d49767d omission, Kyle authorized one fix and one final independent review. If that review fails, stop and ask Kyle. A pass still requires the normal green PR process and live verification.

Known limitations from QA include extra suggestions from weak matches (Mean Value Theorem also suggests mean, median and mode), combined topics that include an excluded subtopic (DNA structure and replication), and unchecked material in mixed or parenthesized exam statements. Weekly reference-only material can be preselected and a cancelled quiz can appear for review. Students must check the list before scheduling.

## Revised December 18, 2026

Kyle accepted all missed-topic wording as a known limitation for this release and transferred the release to Claude Code. A missing topic no longer blocks release. These still block it: a crash, lost data, or a failing existing test.
