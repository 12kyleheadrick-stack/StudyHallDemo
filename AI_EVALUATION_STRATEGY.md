# AI and content quality evaluation strategy

## What is true today
StudyHall makes **no AI model calls**. Vocabulary and practice come from hand-written libraries (`KB`: 36 topics, 258 terms, 78 questions; `QLIB`: generated math problems). Topics outside the library intentionally get nothing invented. Metrics such as token efficiency, tool-call accuracy or retrieval quality do not apply and are not tracked. If a model is ever added (the unused `vocabApi` hook), this file must be extended first.

What *can* be wrong, and what checks it:
| Quality dimension | Where it matters | Check | Status |
|---|---|---|---|
| Accuracy of terms and answer keys | `KB`, `QLIB` | `tests/kb-integrity.js`: structure, duplicate terms, answer index in range, distinct options, explanation present. It cannot judge scientific truth. | Added |
| Correct subject routing (no equations in History) | `subjectKind`, `kbFor` | Existing e2e assertions | Exists |
| Relevance of video suggestions | `score()` / `rank()` in the Worker | Unit tests in `tests/proxy.test.mjs` cover mechanics only. A golden set of topic -> expected-good titles is proposed (R3). | Partial |
| Reliability and error recovery | Proxy, storage | e2e covers proxy off, mocked failures, empty results | Exists |
| Safety | Videos for students | Worker uses `safeSearch=strict`, embeddable only; client validates ids and thumbnails | Exists |
| Latency | Video search | Cache hit path is cheap; no measurement stored | Gap |
| Real-user usefulness | Whole app | `simtest/` (scripted browsers, rule-based reviewers). Its output is simulated, not real feedback | Exists |

## Rules
- Never weaken an assertion, delete a case or move a threshold to turn a result green. Fix the cause or record it as a known failure.
- Baseline vs after: record test counts before a change (`pre-pr-check`) and report both. A drop in tests or cases is a regression to explain.
- Content changes (new `KB` entries) must pass `kb-integrity.js` and be reviewed by a human for factual accuracy; the test cannot.

## Proposed next evaluations (not built)
1. **R3 golden video set:** 20 topics with 2-3 known-good and known-bad titles each; assert `rank()` puts good first. Runs offline, free.
2. **Latency log:** record proxy `X-Cache` hit rate and response time from simtest runs.
3. **Expert review pass** of `KB` by a teacher for the library topics, tracked in a checklist.
