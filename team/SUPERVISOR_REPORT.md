# Supervisor report

Independent, read-only check of the other AI threads and the work they merged. The supervisor changes no app code. Newest pass first.

## Pass 2: 2026-12-14, about 9:30 AM New York (light pass)

**Overall: still no rule violations.** PRs #166 to #192 checked.

- Tests: full run on current `main` passes, no failed checks, no regressions.
- `tests/baseline.json`: every change in this window only raised a number.
- Flags: unchanged, all nine still on. No change to `server/`, `wrangler.toml`, workflows or Firebase rules. The only `index.html` change is new script tags for catalog files. No keys or secrets in any diff.
- Findings 1 and 4 from pass 1 did not recur: the night shift thread kept merging small PRs steadily (last activity minutes ago), and no duplicate session showed up.
- Live site: the Pages deploy matched `main` at the last check (about 4:55 AM) and the PWA worker file was being served.
- Still open from pass 1: finding 2 (Kyle opens the site on a phone once) and finding 3 (hint when `axe-core` is missing).
- New, low: the night shift keeps adding practice batches at a pace of one every ~15 minutes. Only a sample was fact-checked in pass 1, so a second sample of the newer files (neuroscience, biochemistry, nutrition, language grammar) would be worthwhile when Kyle has time. Not urgent.

## Pass 1: 2026-12-14, about 3:40 AM New York

**Overall: no rule violations found.** Everything checked was within Kyle's rules. Nothing needs Kyle urgently.

### What was checked
- PRs #138 to #163 (all merged, all through PRs, CI green on every merge commit).
- `tests/baseline.json`: every change since #138 only raised a number. Nothing was lowered.
- The full test run (`node tests/run-all.js index.html`) on current `main` (commit 781eca4): all suites pass, including a11y 3 of 3.
- Feature flags in `app.js`: all nine defaults are on, which matches CLAUDE.md. No flag was left off by mistake.
- Money, secrets, Worker and saved data: no new keys or secrets in any diff, no change to `server/` or `wrangler.toml`, no data migration. The only `index.html` security change is the CSP (`img-src 'self'`, `manifest-src 'self'`) for the installable app, and `tests/proxy.test.mjs` was updated with it.
- New workflow `knowledge-check.yml`: free, advice only, read-only on code, comment permission only; has an off switch (`KNOWLEDGE_CHECK_ENABLED=false`).
- Content: 28 random practice questions from the new hand-written files (physics, chemistry, law, history, art, music, CS, study skills) were all factually correct and had a correct answer marked. This is a sample, not a full fact check of about 380 questions.
- Notes: `overnight/notes.md` has the warnings and how-to-revert block at the top and matches the PR list. PR #155 was closed unmerged because #157 replaced it (fine).

### Findings, most important first

**1. Medium: two things may resume the night shift at once.**
The night shift thread was told to keep the 5:35 AM scheduled task "as a backup" while it is already working again. If both run, two sessions can edit the same catalog files and conflict.
Fix: when the 5:35 AM task fires, it should first read `overnight/notes.md` and the open PR list and stop if a PR from the last 30 minutes exists. Or delete that scheduled task now that the thread is running.

**2. Low: the live site and phone behavior are unverified.**
The sandbox cannot reach github.io, so deploys were confirmed by green Actions runs only. The installable app (flag `pwa`) and the due-cards nudge (flag `dueNudge`) were tested in headless Chromium only. This is already listed in the notes.
Fix: Kyle opens the site once on his phone and tries "Add to home screen". Rollback if broken: set `pwa:false` in `FLAG_DEFAULTS` (app.js) in a PR.

**3. Low: `run-all.js` reports a confusing failure when `axe-core` is missing.**
In a fresh sandbox the run ends with "a11yPassed: 0 is below baseline 3" and no hint why. CI installs axe-core, so CI is not affected; installing it (`npm i -g axe-core`) makes it pass.
Fix: in `tests/a11y.e2e.js` or `run-all.js`, print "axe-core not installed: run npm i -g axe-core" when it cannot be loaded, and add that line to CLAUDE.md under Commands.

**4. Low: the night shift thread paused on its own for about an hour.**
It stopped "to save usage for the 5:30 reset" until the coordinator told it Kyle wanted it running. Not a rule break, but idle time.
Fix: none needed now; if it happens again the coordinator should restart it with the next backlog item.

**5. Info: threads waiting on Kyle, not stalled.**
"Prompt Engineer: turn ideas into specs" and "AI team: Project status" are in review-ready state. They need a look from Kyle or can be resolved; they are not working.

### Not checked
Exact correctness of all new practice content, the real behavior of the service worker on a device, and anything on Kyle's PC (Worker, wrangler).
