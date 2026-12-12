# Smart Study Planner (StudyHallDemo)

A static study planner made of three files: `index.html` (markup), `style.css` and `app.js`. No build step, no dependencies, no server. Data is stored only in the visitor's browser (`localStorage` key `studyHallDemo_v1`).

## Features
Dashboard with overall progress · Subjects/plans (topics, mode, end date, difficulty, topics per day, video/practice and vocab/concept balance, review amount) · Generated daily schedule (Watch / Practice / Vocab / Review) that respects end date, difficulty and mode · Planner side panel (week, today, up next, quick add, hours planned/done) · Topic-specific practice problems and quizzes (about 20 topic families, difficulty-aware) · Flashcards · Stopwatch · Course materials (files under 4 MB kept in IndexedDB, links, names) · YouTube search links and saved video links · Settings: availability per day, theme color · Export / Import (import adds plans, never overwrites) / Clear all.

## Run locally
Open `index.html` in a browser (keep `app.js` and `style.css` next to it), or `python3 -m http.server`.

## Deploy
Push to `main`; `.github/workflows/deploy.yml` publishes only `index.html`, `app.js` and `style.css` to GitHub Pages (Settings → Pages → Source: GitHub Actions).

## Tests
`tests/e2e.js` is one Playwright suite (`npm i -g playwright`, then `NODE_PATH=$(npm root -g) node tests/e2e.js index.html`). It drives the real page (desktop, 390px phone, fake clock for the break timer) and prints PASS/FAIL lines.

## More
`PROJECT_CONTEXT.md` documents architecture, data model and cautions. `legacy/` holds the earlier multi-file version (key `studyPlannerV2`, YouTube API scanner) which is no longer loaded.
