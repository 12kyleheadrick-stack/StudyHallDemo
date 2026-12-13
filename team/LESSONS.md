---
name: team-lessons
description: Lessons learned by the AI team; add one line per lesson with date and evidence
---
# Lessons learned
Only add lessons backed by something that happened. Newest first.

- 2026-12-13: Kyle first wanted approval before building, then changed to "build overnight". Intent can change mid-task: re-read the newest message, and let the relay note say which instruction wins.
- 2026-12-13: The sandbox cannot reach YouTube; link and date checks were done through the built-in browser pane on Kyle's PC. Verify external claims at the source, not from search snippets.
- 2026-12-13: Test 6 performed for real: a planted change (qa gate loosened, retry counter frozen) was given to an independent reviewer subagent with only the requirements and the diff. It returned FAIL, named both defects with line numbers, and noticed that `ledger validate` alone would not catch them. The tests also failed (33 passed, 6 failed). Lesson: reviewers must run the tests, not just validate; the change was reverted (never committed).
- 2026-12-13: Independent QA of the merged system (PR #56) returned FAIL with 7 defects: gate fields could be changed through `set`, `new` accepted preset status/qa, newline in a key forged a status line, a non-numeric retry limit disabled retries, docs overclaimed, and my own task was merged unreviewed. All fixed in the follow-up PR with regression tests. Lesson: the author's own tests (39 passing) missed what a hostile reviewer found in 45 seconds; always run a hostile review before calling gates enforced.
- 2026-12-13: QA round 2 on the fixes found 5 more CLI gaps (approval re-pointed to another task, yes/no typos disabling gates, stale qa pass surviving a rework, fail on blocked tasks, approve on wrong/rejected records). Fixed with tests. Two rounds were needed: do not stop after the first review pass on gate logic.
- 2026-12-13: Rounds 3 to 5 of independent QA each found new ways round the retry/approval/blocker gates through the CLI (11 more fixes, 77 tests). No round has returned PASS yet, so the build's QA task stays open. Honest state: the ledger is a strong guardrail against mistakes, not a security boundary; a fresh QA round is needed after any further gate change.
- 2026-12-13: Rounds 6 and 7 found only edge cases where `validate` already reported the inconsistent state (blocker linking and reopening, QA fail not counting an attempt). Fixed with tests (84). Findings shrank from gate bypasses to bookkeeping gaps; no PASS recorded yet.
