# Smart Study Planner (StudyHallDemo)

A static, single-file study planner. Everything lives in `index.html` (HTML + CSS + JS). No build step, no dependencies, no server. Data is stored only in the visitor's browser (`localStorage` key `studyHallDemo_v1`).

## Features
Dashboard with overall progress · Subjects/plans (topics, mode, end date, difficulty, topics per day, video/practice and vocab/concept balance, review amount) · Generated daily schedule (Watch / Practice / Vocab / Review) that respects end date, difficulty and mode · Planner side panel (week, today, up next, quick add, hours planned/done) · Topic-specific practice problems and quizzes (about 20 topic families, difficulty-aware) · Flashcards · Stopwatch · Course materials (files under 4 MB kept in IndexedDB, links, names) · YouTube search links and saved video links · Settings: availability per day, theme color · Export / Import (import adds plans, never overwrites) / Clear all.

## Run locally
Open `index.html` in a browser, or `python3 -m http.server`.

## Deploy
Push to `main`; `.github/workflows/deploy.yml` publishes the repo root to GitHub Pages (Settings → Pages → Source: GitHub Actions).

## Tests
`tests/` has Playwright scripts (`npm i -g playwright`): `node tests/e2e-workflows.js index.html run1`, `node tests/e2e-features.js index.html`, `node tests/e2e-storage-schedule-questions.js index.html`. They run real workflows against the page and print PASS/FAIL lines.

## More
`PROJECT_CONTEXT.md` documents architecture, data model and cautions. `legacy/` holds the earlier multi-file version (key `studyPlannerV2`, YouTube API scanner) which is no longer loaded.
