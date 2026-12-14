# Overnight notes

## Questions for Kyle (top)
None yet. Nothing is blocked.

## Window 1 (starts 9:42 PM ET, stops 12:30 AM ET)
Thread: "Night shift window 1 tasks" (light load).

### Task 1: accessibility and layout bugs
Already done before this thread started (PR #136: timer "More" contrast, label mismatches, long task names). Skipped.

### Task 2: practice questions for uncovered math topics
- Found 165 math catalog topics with no practice questions.
- Added `catalog/qlib-math.js`: 92 generator entries that cover 157 of them (see DECISIONS.md "Generated practice for the uncovered math topics").
- Left without practice on purpose (8): Geometric proofs, Geometric constructions, Proof techniques, Complex analysis, Topology, History and applications of mathematics, Standardized test math, Proof writing.
- New test `tests/qlib.test.js` (7 checks, 99,540 generated questions) is part of `run-all.js`; baseline `qlibPassed` = 7.

### Minor calls made
- Put the generators in a new file instead of `app.js` so other threads' edits to `app.js` do not conflict. `app.js` only gets a 2-line hook.
- Answers are numbers or fractions only, yes/no questions use 1 or 0.
- Skipped an `info` panel (key ideas box) for these topics: it would be hand-written vocabulary, which Kyle said not to invent.
- The wide first regexes stole other topics (Related rates, distributions, chemistry/CS topics); tightened them to the catalog topic names and made the test fail on any theft.
- A coefficient of 1 prints as `x` not `1x` in all generated questions.

### Blocked / failed
Nothing so far.

### Unfinished at 12:30 AM
(updated at the end of the window)


## Night shift, continuous run (started 03:17 UTC Dec 14)
Kyle's final prompt replaced the earlier backlog. Tasks 1 and 2 were already done (PRs #136, #137).

### Task 3: first full QA audit (report only)
- All suites green, sweep 2,600 images, 0 layout problems, 0 console errors. Report: qa/reports/2026-12-14.md.
- One Low finding (QA-1): joint distributions drill can show an impossible covariance. Fix is next.
- Calls made: no specialist agents (usage at 61% when Kyle checked); visual review was a sample.
- Note: local `main` in this sandbox was stale/diverged, so work happens on branches cut from origin/main.

### Fix: phone dashboard cards had different widths (found by looking at the sweep images)
- Cause: `.layout{align-items:flex-start}` stayed on when the layout turned into a column on phones, so each card shrank to its own content width (Today card 369 px, plans 344, Coming up 249 px). Fix: `align-items:stretch` in the phone rule (style.css). Shared fix, also affects subject pages slightly (they now fill the column). Test: 3 checks in tests/personas.e2e.js (320/390/430 px), confirmed failing before.
### Reviewer pass on qlib-math.js (agent, then verified by test)
- Reviewed all generators; formulas are right, but 4 question ranges could give impossible questions: third angle of a triangle (about 1 in 240), "how many take neither" in two set questions (answer could be -1), and Var(X+Y) with a covariance larger than allowed. Fixed in PR (overnight/qlib-validity); test in tests/qlib.test.js now fails on negative counts, non-positive third angle and impossible covariance (confirmed it failed before the fix).
- Left alone (optional wording): chord wording line ~505, "from rest position 0" line ~359.
