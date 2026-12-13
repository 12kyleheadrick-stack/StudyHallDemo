---
name: team-lessons
description: Lessons learned by the AI team; add one line per lesson with date and evidence
---
# Lessons learned
Only add lessons backed by something that happened. Newest first.

- 2026-12-13: Kyle first wanted approval before building, then changed to "build overnight". Intent can change mid-task: re-read the newest message, and let the relay note say which instruction wins.
- 2026-12-13: The sandbox cannot reach YouTube; link and date checks were done through the built-in browser pane on Kyle's PC. Verify external claims at the source, not from search snippets.
- 2026-12-13: Test 6 performed for real: a planted change (qa gate loosened, retry counter frozen) was given to an independent reviewer subagent with only the requirements and the diff. It returned FAIL, named both defects with line numbers, and noticed that `ledger validate` alone would not catch them. The tests also failed (33 passed, 6 failed). Lesson: reviewers must run the tests, not just validate; the change was reverted (never committed).
