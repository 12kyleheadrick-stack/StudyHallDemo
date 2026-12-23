# AI and content quality evaluation strategy

## What is true today
StudyMeadow makes **no AI model calls**. Vocabulary and practice come from hand-written libraries (`KB`: 63 topics, 474 terms, 159 questions; `QLIB`: generated math problems). Topics outside the library intentionally get nothing invented. Metrics such as token efficiency, tool-call accuracy or retrieval quality do not apply and are not tracked. If a model is ever added (the unused `vocabApi` hook), this file must be extended first.

What *can* be wrong, and what checks it:
| Quality dimension | Where it matters | Check | Status |
|---|---|---|---|
| Accuracy of terms and answer keys | `KB`, `QLIB` | `tests/kb-integrity.js`: structure, duplicate terms, answer index in range, distinct options, explanation present. It cannot judge scientific truth. | Added |
| Correct subject routing (no equations in History) | `subjectKind`, `kbFor` | Existing e2e assertions | Exists |
| Relevance of video suggestions | `server/video-rank.js` in the Worker | Golden set in `tests/videos.test.mjs` (offline), including the wrong videos reported on 2026-12-20 | Exists |
| Reliability and error recovery | Proxy, storage | e2e covers proxy off, mocked failures, empty results | Exists |
| Safety | Videos for students | Worker uses `safeSearch=strict`, embeddable only; client validates ids and thumbnails | Exists |
| Latency | Video search | Cache hit path is cheap; no measurement stored | Gap |
| Real-user usefulness | Whole app | `simtest/` (scripted browsers, rule-based reviewers). Its output is simulated, not real feedback | Exists |

## Rules
- Never weaken an assertion, delete a case or move a threshold to turn a result green. Fix the cause or record it as a known failure.
- Baseline vs after: record test counts before a change (`pre-pr-check`) and report both. A drop in tests or cases is a regression to explain.
- Content changes (new `KB` entries) must pass `kb-integrity.js` and be reviewed by a human for factual accuracy; the test cannot.

## Proposed next evaluations (not built)
1. **R3 golden video set (first version built 2026-12-20, `tests/videos.test.mjs`; grow it with each bad suggestion reported):** 20 topics with 2-3 known-good and known-bad titles each; assert `rank()` puts good first. Runs offline, free.
2. **Latency log:** record proxy `X-Cache` hit rate and response time from simtest runs.
3. **Expert review pass** of `KB` by a teacher for the library topics, tracked in a checklist.

## Evaluation infrastructure (design; what exists vs what waits for a model)
| Capability | Today | When a model-backed feature exists |
|---|---|---|
| Repeatable runs | `tests/run-all.js` runs e2e, library and proxy checks | Same runner gains an `evals` step |
| Baseline and regression detection | `tests/baseline.json` minimum counts; CI fails if counts drop or anything fails | Per-metric floors (accuracy, refusal rate, latency) in the same file |
| Historical records | CI uploads `test-record.json` (90 days) and writes a job summary | Dated JSON records appended on the `simtest-data` branch |
| Model and prompt comparison | Not applicable | One dataset (`evals/<task>.json`, real student-style inputs plus expected properties), run for each candidate `{provider, model, prompt}`; report accuracy, instruction following, hallucination (claims not in the source), consistency (3 runs), latency, tokens and estimated cost side by side |
| Judging | Deterministic assertions first | Deterministic checks and human spot checks first; model-as-judge only as a secondary signal, never alone |
| Rules | Never lower a baseline, drop a case or loosen a criterion to pass. Lowering needs Kyle's approval and a DECISIONS.md entry | Same |

## Measured baseline (2026-12-12, commit a957f82)
There is no model output to score, so the baseline is what exists. Compare future changes with these numbers.
| Measure | Value |
|---|---|
| End-to-end checks | 190 passed, 0 failed, about 30 s locally |
| Library | 63 entries, 474 terms, 159 questions, 0 structural problems |
| Proxy unit tests | pass |
| Page weight (gzip) | app.js 66.9 KB, style.css 4.7 KB, index.html 1.4 KB; about 73 KB total |
| Video suggestions | 44 topics checked on real results 2026-12-20, every first pick on topic (author's reading); latency and cache-hit rate not recorded (needs R1/E3) |
| Instruction following, consistency, hallucination, token use, tool accuracy, retrieval | Not applicable: no model, no tools, no retrieval |
| Human evaluation | Not done. Needed for: factual accuracy of library entries (a teacher review) and video picks |

## Phase 4 deterministic baseline

The 39 simulations in tests/lib/phase4-cases.js are regression cases for the local detector. They cover topic omissions, unsupported additions, duplicates, explicit exclusions and review before scheduling. The cases have been used during tuning. Evaluate unseen courses separately before making broader accuracy claims. Product AI remains off.
