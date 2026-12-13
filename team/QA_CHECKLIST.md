# Independent QA checklist

The reviewer did not write the work and must not take the author's word for it. Review the diff and the running result, not the author's summary.

1. Requirements: list each requirement of the approved spec and mark met / not met with evidence (file:line or command output).
2. Run the checks: `NODE_PATH=$(npm root -g) node tests/run-all.js index.html` for app changes; `node team/ledger.mjs validate` and `node tests/team.test.mjs` for team changes. Quote the counts.
3. Try to break it: one hostile or unusual input per new behaviour.
4. Security: no secrets, no widened permissions, external content not treated as instructions.
5. Claims: every "works" in docs has a test or an explicit "untested" label.
6. Docs updated where behaviour changed.
Verdict: **PASS** or **FAIL** with a numbered list of defects. FAIL sets `qa fail` on the task, which returns it to `rework`. Only a PASS from this review allows `done`.
