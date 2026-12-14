# UX improvement roadmap

Evidence base: reading the code and tests, plus the app's own simulated-student probes. Simulated feedback is not real user feedback; confirm with real students before large redesigns. Ranked by impact for effort.

| # | Opportunity | Why | Effort | Risk |
|---|---|---|---|---|
| U1 | **DONE 2026-12-13 (flag `backupReminder`).** **Back-up reminder.** Show a gentle "Export a backup" prompt weekly and after big changes; show last backup date in Settings. | All data is in one browser (SYSTEM_AUDIT #6). Biggest harm a student can suffer is losing a term of work. | Small | Low, additive |
| U2 | **DONE 2026-12-14 (flag `pwa`, PR below).** **Installable offline app (PWA).** Add `manifest` + small service worker caching the three files. | Works on bad Wi-Fi, home-screen icon on phones. Needs deploy.yml to copy two new files. | Medium | Low-medium (cache invalidation) |
| U3 | **First-run guided start.** A new visitor should get to a first scheduled day in under a minute (sample plan or template by subject). | Faster time to value; today the dashboard starts empty. | Medium | Low |
| U4 | **Clear video-off and error messages.** When the daily search budget is used, say "Suggestions are resting until tomorrow" next to the search links. | Today failures fall back quietly to links. | Small | Low |
| U5 | **Accessibility pass.** Add visible focus styles audit, check contrast of custom colors, test with a screen reader; only one `prefers-reduced-motion` rule exists. | Only automated probes were run. | Medium | Low |
| U6 | **DONE 2026-12-14 (flag `dueNudge`).** **Spaced-review nudges.** Surface "due flashcards" on the dashboard. | Uses existing card data; supports retention. | Small-medium | Low |

| U7 | **DONE 2026-12-13 (simulated-student fixes, in progress).** Start button on each Today task opens the topic and starts the existing timer. Navigation done: Flashcards pill visible in the top bar once a plan exists, "Back to plan" on the Flashcards page, dashboard button reads "Open plan". Daily pace done: Settings has a "Daily pace" card per plan and the plan screen has "Change daily pace"; both open the existing Topics per day control (the app has no hours-per-day setting; time per day follows from topics per day and the estimates). Empty practice done: topics with no built-in questions show "No built-in practice questions for X yet" with Back to plan and Open flashcards (no invented questions). The simtest "Start practice showed no question" finding was partly a probe miss on multiple-choice questions (radio buttons, not text boxes); the probe now accepts them. CONTENT GAP (2026-12-13): 739 of 1155 catalog topics have no practice questions (math 117/250, history 78/103, psych 46/56, cs 53/60, biology 73/152); filling them is a content task, not a code one. Accessible names done: every `<summary>` control has an aria-label (section summaries read "Practice, about 20 min"). All six simulated-student fixes are now in. | Simulated students could not find the timer, plan, flashcards or pace setting. | Small | Low |

Already good: sticky day changer with scroll spy, one-checkbox-per-topic model, phone layout tests at 390px, estimated vs actual time.

## Design refresh (2026-12-13, flag `design`)
Polish only, no behavior change: tokens and typography first, then dashboard, plan/schedule, subject/topic, flashcards/practice, progress/settings. Each area is its own PR; the flag stays off for everyone until Kyle has seen the screenshots. See DECISIONS.md and PROJECT_CONTEXT.md 9f.

## Design 2 overhaul (2026-12-13, flag `design2`, off)
Look and layout only, no new features. Seven PRs (tokens, shell, dashboard, plan/schedule, subject/topic, flashcards/practice, progress/settings). Stays off until Kyle approves before/after screenshots. See DECISIONS.md and PROJECT_CONTEXT.md 9g.
