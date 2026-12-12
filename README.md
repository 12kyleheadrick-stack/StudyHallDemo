# Smart Study Planner (StudyHallDemo)

A static study planner made of three files: `index.html` (markup), `style.css` and `app.js`. No build step, no dependencies, no server. Data is stored only in the visitor's browser (`localStorage` key `studyHallDemo_v1`).

## Features
Today view across all plans (with catch-up: move unfinished work to today) · Plans with topics, optional modules and a test date · Generated schedule with an estimated time for every session · Topic pages that walk Topic → Video → Practice → Review · Subject-specific vocabulary and practice from a built-in library, self-check and your own questions otherwise · Flashcards with simple spaced review · Homework and exams with due dates · Progress page with streaks and weekly activity · Stopwatch, Pomodoro and 10-minute start with actual time per session · Course materials as cards · Calendar export (.ics) · Themes · Export/import. Topic-specific video suggestions are optional and need a small proxy that holds the API key (`server/`, see `PROJECT_CONTEXT.md` §8). Without it you get search links.

## Run locally
Open `index.html` in a browser (keep `app.js` and `style.css` next to it), or `python3 -m http.server`.

## Deploy
Push to `main`; `.github/workflows/deploy.yml` publishes only `index.html`, `app.js` and `style.css` to GitHub Pages (Settings → Pages → Source: GitHub Actions).

## Tests
`tests/e2e.js` is a Playwright suite (plus `tests/proxy.test.mjs` for the proxy) (`npm i -g playwright`, then `NODE_PATH=$(npm root -g) node tests/e2e.js index.html`). It drives the real page (desktop, tablet, 390px phone, fake clock for the timers) and prints PASS/FAIL lines.

## More
`PROJECT_CONTEXT.md` documents architecture, data model and cautions. `legacy/` holds the earlier multi-file version (key `studyPlannerV2`, YouTube API scanner) which is no longer loaded.
