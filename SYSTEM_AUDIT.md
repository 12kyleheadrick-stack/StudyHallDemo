# System audit (2026-12-12)

Baseline when the audit started: `tests/e2e.js` 183 passed, 0 failed; `tests/proxy.test.mjs` passed. Evidence is file/line from the repo at commit `dcdfa23`. Ranked by impact, then risk.

## Fixed in this change (low risk, reversible)
| # | Finding | Fix |
|---|---|---|
| 1 | **No CI ran the tests.** `deploy.yml` published on every push to `main` with no test step; tests were manual. | Added `.github/workflows/tests.yml` (PR + main). Free on public repos. |
| 2 | **The vocabulary/practice library had no automated checks.** A typo in an answer index would ship silently. | Added `tests/kb-integrity.js` (36 entries, 258 terms, 78 questions pass). |
| 3 | **Docs stale.** `PROJECT_CONTEXT.md` still said the proxy was undeployed (it is live) and the proxy comment gave an out-of-date quota. | Corrected, with source. |

## Open findings (need approval or a Worker deploy)
| # | Finding | Impact | Risk of fixing |
|---|---|---|---|
| 4 | *(Fixed in code 2026-12-13, deploy pending; see R1)* **The live Worker can be drained by anyone.** CORS only stops other websites' browsers, not `curl`. Each distinct `topic`/`subject` made up by a caller triggers an uncached YouTube search. Google's official page lists a default of **100 `search.list` calls per day** (see COST_OPTIMIZATION.md), so a script can turn video suggestions off for everyone for the rest of the day. | Medium (feature outage, no data or money loss) | Low-medium; needs Worker redeploy |
| 5 | *(Fixed in code 2026-12-13, deploy pending)* **Cache key wastes quota.** Key is `subject|topic|level` but the search query ignores level (`youtube-proxy.js` `search()`), so one topic can cost up to 3 searches. Also case/whitespace variants miss the cache. | Medium (stretches the 100/day by up to 3x) | Low; needs redeploy |
| 6 | **Single copy of user data, no reminders.** State lives only in `localStorage`; clearing site data, a new phone or a storage-full event loses it. Export is manual and not prompted. `save()` handles full storage by dropping file data URLs first, which is good. | High for an individual student | Low (a reminder is additive) |
| 7 | **(Fixed 2026-12-14, flag `pwa`.) No offline mode.** No manifest or service worker, although everything is static and local. | Medium for students on bad Wi-Fi | Low-medium |
| 8 | **`app.js` is one 200 KB file of very long lines** (974 lines). Reviews are slow and merge conflicts likely. | Maintainability | Medium (see roadmap) |
| 9 | **`legacy/` (76 KB) is dead code** and contains a YouTube scanner that duplicates the Worker's job. | Low | Deleting needs approval |
| 10 | **`vocabApi` hook is untested** and unused. | Low | Leave, document |
| 11 | **e2e is one script, not a runner**: no single-test run, no parallelism, failure output is mixed. | Dev speed | Low |

## Checked and fine
- Dynamic values go through `esc()`; `innerHTML` is only assigned built strings (26 sites). CSP is strict and tested against the proxy meta tag.
- Storage failure and corrupt-state paths exist (`loadCorrupt`, corrupt backup key).
- Video results validated client-side (`cleanVideo`), only `i.ytimg.com` thumbnails.
- Workflows use least privilege; simtest writes only to the `simtest-data` branch.

## Not verified
Real-device performance (Lighthouse), screen-reader behavior beyond the automated probes, and the live Worker's behavior under abuse were not exercised in this audit.

## Phase 4 checks · December 18, 2026

The 39 synthetic cases in tests/phase4.e2e.js compare selected, stored and chronological Watch activities. Additional engine cases cover exclusions and exam labels. See team/specs/phase4-intake.md for measurements and limitations. The original comparison used 30 cases. Eight more brought the comparison to 38. A separate file upload checks passive and conditional exam wording. Real student portals and physical devices are outside this check.
