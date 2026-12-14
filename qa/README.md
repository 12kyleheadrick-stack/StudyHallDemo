# QA audit system

A repeatable full audit of StudyHall. Playbook: `.claude/skills/full-qa-audit/SKILL.md` (say "run full-qa-audit"). Reports: `qa/reports/YYYY-MM-DD.md`, format in `qa/REPORT_TEMPLATE.md`.

Cheap parts that run on every PR (free): the normal suites, five persona sessions (`tests/personas.e2e.js`: first-time, everyday, impatient, edge-case, mobile), edge-case and failure tests (`tests/edge.e2e.js`), accessibility checks (`tests/a11y.e2e.js`, axe-core, tests only; known problems in `qa/a11y-known.json`), a small sweep smoke test (`tests/qa.e2e.js`) plus accessibility (axe-core, tests only), personas and edge-case tests. The screenshot sweep and the full audit are run on demand or weekly.

Test data only. Never real accounts, never production data. Things that cannot be tested here are listed under Limitations in each report.

## Screenshot sweep
`NODE_PATH=$(npm root -g) node qa/sweep.js --out /tmp/qa-shots/DATE/before` takes full-page screenshots of 9 screens x 20 themes x light/dark x 5 sizes (320, 430, 820, 1366, 1920 px wide) x empty/full data (about 3,000 images, 10-20 minutes) and reports horizontal scroll and console errors in `manifest.json`. Narrow it with `--themes`, `--sizes`, `--screens`, `--tones`, `--data`. After changes run again with `--out .../after`, then `node qa/compare.js before after` lists what changed so the changed images can be looked at.
Screenshots are not committed (too big); they live in `/tmp` for the run and the report names the paths it used.

## Known findings
Real problems the tests already found are not hidden: `tests/personas.e2e.js` lists them in `KNOWN` (printed as KNOWN, not failing) and `qa/a11y-known.json` lists accessibility ones. The next full audit fixes them and removes the entries. Currently: long unbroken quick-task text overflows the dashboard on phones; low contrast on the timer "More" button in light mode; 10 accessibility rule/screen pairs in total.
