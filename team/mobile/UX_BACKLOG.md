---
name: mobile-ux-backlog
description: Mobile friction and design items ranked
---
# Mobile UX backlog
| ID | Sev | Idea | Why (student's view) | Status |
|---|---|---|---|---|
| UX-1 | S3 | Raise tap targets to 44 px on phones: schedule/topic checkboxes, day tiles, Privacy links | Misses on small targets while walking or one-handed | done 2026-12-15 except unlabeled checkboxes (30 px): day tiles, links and buttons are 44 px on touch screens |
| UX-2 | S3 | Check Plan "Upload files" input and Edit-plan flows at 320 px for steps and typing | Fewer steps to add a class | needs audit pass 2 |
| UX-3 | S2 | Tell iPhone/Android users how to install ("Add to Home Screen"), once, dismissible; also ask the browser to keep storage (`persist()`) | Installed apps keep data and open like an app | built 2026-12-15: storage request is on; the hint is behind flag `installHint`, off until Kyle approves the screenshot |
| UX-4 | S4 | Manifest shortcuts ("Today", "Start timer") | Two taps fewer to the timer from the home screen | open |
| UX-5 | S4 | Landscape phone: confirm timer and schedule are usable (nav is top bar there) | Study at a desk with phone sideways | needs real-device check |
| UX-6 | S4 | Opt into full-screen (`viewport-fit=cover`) with safe-area padding top and bottom | Looks native in the installed app | open, with MB-5 |
| UX-7 | S3 | Schedule tab on a phone still spends 36% of the screen on two sticky bars. Ideas: collapse the brand row, let the timer shrink to one line while scrolling, or un-stick the day changer after the first screen | done 2026-12-15 (Kyle: shrink): brand hidden in the sticky bar on phones, date picker moved onto the date-text row. 390 px phone now 27% (was 39%), 412 px 21%; 320 px phone 49% because the timer wraps to two rows |
| UX-8 | S3 | Flashcards appears twice: bottom nav (cards from ALL plans) and a tab inside a plan (THIS plan only). With one plan they look identical. Recommend keeping both: rename nav item "Review cards" with a due-count badge; rename the dropdown "All topics" to "This plan" in the plan tab | done 2026-12-15 (Kyle: yes): nav item and page heading are "Review cards" with a due-count badge; the dropdown says "This plan" in a plan and "All plans" on the Review cards page. Plan tab stays "Flashcards" |

Thread 7 check for T-20261216-yyyu: verify the effective hit area of topic and recall checkboxes on a real touch screen. One of 14 simulated sessions still flagged them after label-aware measurement. Check 99+ badges and the new books icon on a home screen.

Rule: anything that changes desktop too goes to Kyle.

### Thread 7 · 2026-12-17 implementation preview

T-20261217-6s8r covers MB-14 and follow-up work for UX-1, UX-2, UX-5 and UX-7 behind topicFirst. Check Edit and Settings from a scrolled dashboard, full topic labels, Materials visibility, completion targets, and week navigation from the date menu. Compare 320 × 568, 390 × 844, 820 × 1180 and 844 × 390 with the flag off and on. The preview passed independent QA at 4f373f7. Kyle approved default activation in A-20261217-1kcq. T-20261217-fol1 covers the rollout, including the old layout override and card alignment at 320, 390 and 430 px. Physical devices and Safari remain unverified.

### Phase 4 · December 17, 2026

UX-2 follow-up in [the first-plan audit](reports/2026-12-17.md). The local form prototype puts Upload files and Review topics on screen at all five tested sizes. Review MB-15 and MB-16 with the design. No rollout approved. UX-3 still needs an installation decision. UX-5 and UX-6 need physical devices.


### 2026-12-22 first-time student journey

Done behind `easyStart`: date and study hours above Review topics; timer on Today while in use; calm plan coverage line. Note: at 320 x 568 "Review topics" is now below the first screen. Still open: the move-date box stays open after a topic is ticked; emulation only, no real phones.
