# UX improvement roadmap

## Meadow preview and roadmap | 15 December 2026

**Decision being tested.** Can someone see where to begin, then find today's work without reading the whole page? Two real reports take priority over scripted ratings. One described a dull wall of words and wanted icons and visual direction. One wanted a recognizable green landscape and sparse clouds without losing other themes. Neither person has evaluated this preview yet.

**Scope.** Local preview on codex/meadow-preview, base 8e1ed05, task T-20261216-yyyu. Kyle approved the screenshots in A-20261216-k5zy. Open index.html on the default theme for the approved design on web and installed mobile. Use ?flag=meadow:off for comparison and ?flag=meadow:default to reset. Independent QA is required before release. The logo asset, plan form labels and practice fix are independent of the visual switch. The dashboard heading changes with the theme. No payments, analytics, new accounts, migrations or scheduling changes.

| Order | Work | How we decide |
|---|---|---|
| 1. Built for review | Welcome, identity and orientation | Compare the original and preview at the same width. Visible main text fell from 139 to 85 whitespace-separated words. One filled creation action, a secondary sample, a checked example, labeled icons and three short benefits. The landscape stays out of practice. Keep all 20 choices. |
| 2. Built for review | Today and practice | Subject above topic, prominent first unlocked Start, accessible labels retained. A wrong answer followed by a correct one elsewhere keeps the first hint. Retry clears both. Check across an empty and populated plan. |
| 3. Next | Test the hierarchy with people | Ask the two original reviewers and three new students to create a subject with two topics, start a session and resume tomorrow. Alternate which version appears first. Record first click, unassisted completion and what drew their eyes. Target at least four of five finding the right first action unaided. Ask separately how welcoming each page feels. No personal study data. |
| 4. Next | Study on a short or empty day | Three scripts looked for hours and two needed a plan to reach the timer. Start from the existing timeBox experiment. Offer an unlocked 10-minute activity inside a longer topic and a general timer when there is no open row. Do not quietly rewrite schedules. |
| 5. Validate | Small controls, self-check and quick tasks | On a physical phone try the topic and recall checkboxes, including their labels. Enlarge confirmed misses. Identify independent self-checks before students open practice. Test surfacing quick entry for returning users before building a separate task mode. |

### What the simulations actually show

Before activation we ran node simtest/run.js --target index.html --count 14 --seed 2026-12-15T7 --out <fresh-directory> and repeated with --meadow. Both now use Meadow. To reproduce the old layout, use --target index.html?flag=meadow:off. Fourteen distinct scripted personas ran in each of three passes, including six desktop, six phone, one small phone and one zoomed layout. All finished. Compare by task, not stars. The harness changed, so lower complaint counts cannot isolate the redesign's effect.

| Signal | Baseline | Final | Interpretation |
|---|---:|---:|---|
| Timer missing | 14 | 0, plus 2 indirect routes | The old probe searched for an absent toolbar and an exact Start name. Follow the actual topic button and verify Pause. |
| Flashcard navigation | 6 | 0 | The old script asked for Open while the button says Open plan. It now returns to Dashboard first. |
| Feedback missing | 2 | 0 | Verified in Algebra by entering a wrong answer then a correct one. The intermediate run still showed both reports until the app fix. |
| Practice entry missing | 1 | 0, plus 1 self-check | A self-check is a different outcome from a missing button. Keep it visible in reports. |
| Small targets | 5 | 1 | The probe now includes visible associated labels. A 40px heuristic is a review signal, not a compliance test. |
| Hours / quick task preference | 3 / 2 | 3 / 2 | These reflect the scripted goals. Validate with people before adding settings. |
| Network denials | 8 | 13 | Local sandbox blocked external requests. Live service behavior remains unverified. |

### Research applied

- [W3C guidance on icons](https://www.w3.org/WAI/WCAG2/supplemental/patterns/o1p07-icons-used/) and [GOV.UK image guidance](https://design-system.service.gov.uk/styles/images/) support familiar icons beside visible text. Decorative art is hidden from assistive technology.
- [GOV.UK button guidance](https://design-system.service.gov.uk/components/button/) supports a single primary action. Create takes precedence over the sample, and the first eligible topic gets the strongest Start treatment.
- [Sundararajan and Adesope's meta-analysis](https://eric.ed.gov/?id=EJ1263249) found irrelevant details can interfere with learning. That supports a cautious choice to reserve scenery for welcome. It does not predict how students will rate this design.
- [W3C target sizing](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum) distinguishes 24px minimum with exceptions from 44px enhanced targets. Check [text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) in both modes.
- [Font delivery](https://web.dev/articles/font-best-practices) informed the use of two local Latin WOFF2 files totaling 24,132 bytes. [Manifest guidance](https://web.dev/learn/pwa/web-app-manifest) informed the extra margin on the maskable icon. No font service calls at runtime.

### Review checklist

Check visible CTA at 320, 390, 820 and desktop widths, readable contrast in light and dark, long names, a 99+ card badge, a real offline reload, a switch away from StudyMeadow, and unchanged plan creation. Run node tests/run-all.js index.html with Chromium, Playwright and axe-core. Kyle approved the final screenshots. Chromium emulation does not replace device testing.

## Earlier roadmap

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

## Phase 4 first-plan trial

The planFlow preview brings typing, upload and link entry together. Optional controls fold away. Students can compare extracted lines, edit selections and return to Today after creation. Test with the command in team/mobile/BUGS.md. Physical device checks and the decision to enable the interface remain open.
