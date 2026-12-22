# Simulated-user testing

A system that, every hour, sends 5-10 scripted "students" through the real StudyMeadow app in a real browser (Playwright/Chromium), records what happened, writes AI-generated simulated reviews, has three simulated reviewers interpret them, and builds one daily report with a prioritized P0-P3 list. **It never changes the app.** It only reads it. You decide what to build.

> Everything the students "think" is AI-generated simulated feedback built from recorded evidence. It is not real student feedback and must never be used as testimonials.

## Harder sessions and stricter stars (2026-12-19)
Three of the students in every run follow a harder journey from `simtest/journeys.js`, rotating by the hour so a few runs cover all seven: missing a week, leaving the timer on for six days, two open tabs, keyboard only, misspelled topics, a pasted syllabus, and answers typed like `x = 8`. They check that the result is right (is the plan still there, is the study time believable, was the right answer accepted), not only that a button reacted. Every ordinary student now also checks that plans and study time are unchanged after a reload.

Stars have limits: lost work or no plan at all = 1 star, wrong results = at most 2, anything broken or giving up = at most 3, any friction = at most 4. Ratings before and after this date are not comparable: lower averages mean the simulator notices more. Try one run with `node simtest/run.js --target index.html --count 8`.

## What is real and what is simulated
| Layer | How it is produced | How much to trust it |
|---|---|---|
| Interactions, timings, errors, layout/accessibility probes | A real browser drives the page; the script records every step | **Observed fact** (bugs) |
| Friction ("could not find X", no feedback, tiny tap targets) | Observed in the same sessions | Observed, interpretation may vary |
| Star ratings, 12-question reviews, short reviews | Rule-based writing from the evidence, in the student's voice (`review.js`) | Simulated opinion; needs validation with real students |
| 3 reviewers (Experience / Product / Minimalism) | Rule-based lenses over the grouped evidence (`reviewers.js`) | Interpretation |

No external AI API is called and no money is spent. A student's *choices* (what to try, how sloppily to type) come from their persona and a seeded random generator, not from a language model. This keeps hourly runs free and reproducible, but it means students follow a persona's scripted goals rather than improvising. An LLM-driven upgrade is possible later (needs an API key and budget approval).

## Files
- `simtest/personas.js` - 15 core student types + 8 rarer/novel ones (keyboard-only, low-vision zoom, ESL, returning adult, distractible, tiny phone, tablet parent, night owl). Every run seeds a fresh group of 5-10 with invented names and synthetic ids (`SIM-...`). Messy typing (duplicates, blank lines, odd casing) is part of the persona.
- `simtest/run.js` - the runner. One new, empty browser context per student (nothing persists between students). Devices: desktop, phone, tiny phone, tablet, 200% zoom.
- `simtest/probes.js` - generic in-page checks: sideways scroll, tap-target size, unlabeled controls/fields, contrast, text size.
- `simtest/review.js`, `reviewers.js`, `knowledge.js` - reviews, reviewer lenses, and the table that explains each kind of finding (why it matters, fix, effort, risk).
- `simtest/report.js` - daily report builder.
- `.github/workflows/simtest-hourly.yml`, `simtest-daily-report.yml` - the schedule.

## Where things are stored
On the **`simtest-data`** branch (never `main`, so it cannot trigger a Pages deploy):
- `runs/<NY date>T<hour>/status.json` - run status (complete / partial / failed, errors)
- `runs/<...>/run.json` - everything from the run
- `runs/<...>/sessions/<id>.json` - one file per student: steps, timings, findings, probes, the 12-question review
- `runs/<...>/shots/` - first-screen and failure screenshots (small JPEGs)
- `reports/<NY date>.md` and `.json` - the daily report and its machine-readable summary (used for day-to-day comparison)

The 8 PM report is also posted as a GitHub issue titled "StudyMeadow simulated-user report YYYY-MM-DD", so GitHub emails/notifies you.

## Schedule (America/New_York)
- Hourly job: `12 * * * *` UTC, i.e. at :12 past every hour. Time zone does not matter for the hourly cadence; run folders are named with the New York hour.
- Daily report: two crons (00:03 and 01:03 UTC). A gate step only continues when it is 20:xx in New York, so it fires once per day around 8:03 PM year-round, including across daylight saving. GitHub cron can start a few minutes late. The report covers the day's runs up to the 19:12 run; the 20:12 run goes into the next day's report.
- GitHub only runs schedules from the **default branch**, so nothing runs until the workflow files are merged to `main`.

## Run it manually
```
npm i -g playwright && npx playwright install chromium
NODE_PATH=$(npm root -g) node simtest/run.js --target index.html --count 6
node simtest/report.js            # today's report (New York date)
```
`--target` may be a file, a local server URL, or the deployed site. `--seed 2026-12-12T15` repeats an earlier group exactly. Output goes to `simtest/data/` (git-ignored on main). In GitHub: Actions tab > "Simulated users (hourly)" > Run workflow.

## Pause, resume, change
- **Pause:** repo Settings > Secrets and variables > Actions > Variables > add `SIMTEST_ENABLED` = `false`. Resume: delete it or set `true`. (Or disable the two workflows in the Actions tab.)
- Change the count: edit `generateGroup` (`5 + Math.floor(rng()*6)`) or pass `--count`.
- Add a student type: add an entry in `ARCHETYPES` in `personas.js`.
- GitHub disables scheduled workflows after 60 days without repo activity; re-enable them in the Actions tab if that happens.

## Safety
- The app has no server and no accounts. All its data is `localStorage`/IndexedDB in the browser, and every student gets a fresh disposable context destroyed afterwards. Nothing touches real users' data. When a deployed URL is the target, the sessions still run only in the runner's own browser.
- No secrets are used (the built-in `GITHUB_TOKEN` only pushes to `simtest-data` and opens the daily issue).
- Overlap protection: a lock file locally; GitHub `concurrency` groups in CI. A crashed or timed-out student is recorded as incomplete in `status.json` and counted in the report, not hidden.
- Cost: public repo, standard GitHub-hosted runners are free. A run takes roughly 4-6 minutes, so about 2 hours of runner time per day.

## Troubleshooting
- *No report at 8 PM:* check the "daily report" run in the Actions tab. "skipping" lines are normal for the off-hour cron. "No simtest-data branch" means the hourly job has not produced any data yet.
- *Many "could not find X" findings after a redesign:* the student looks for controls by their visible words (`run.js`). If the app renamed a button, update the candidate words, otherwise the report will blame the app. Open a session file to see exactly what was missing.
- *Sessions "timed out after 150s":* look at the screenshot in `shots/` and the step list in the session file.
- *Lock file message "Another run is in progress":* delete `$TMPDIR/studyhall-simtest.lock` if a previous run was killed.

## Known limits
- Practice-answer correctness uses the app's own answer function for some answers (a student who "knows the material"), not reading the problem.
- Videos are only YouTube search links in the app; the test does not watch videos. Module reordering and import are not exercised.
- Contrast check ignores gradients/images; tap-target size is measured on phone-sized screens only.

## Accounts
The `accounts` flag is on by default since 2026-12-13, so simulated students see the Account card in Settings but never sign in or create accounts. Never let simtest sign up: real sign-ups would send emails and use Firebase quota. Test the account screens with `tests/accounts.e2e.js` (fake Firebase). Consider adding probes that sign-in never blocks first use and that the account card reads clearly at phone width.
