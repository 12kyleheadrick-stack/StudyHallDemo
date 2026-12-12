# PROJECT_CONTEXT.md — StudyHallDemo / Smart Study Planner

Reference for future development sessions. Verified against the code on 2026-12-12 (not against the READMEs).

## 1. What is live vs. legacy (read this first)
The deployed app is **only `index.html`** (HTML, CSS and JS inlined; loads no other file). The earlier multi-file generation (`app.js`, `videos.js`, `style.css`, scanner, old READMEs; key `studyPlannerV2`, YouTube API key) was moved to `legacy/` and is not served by any page. Do not assume anything in `legacy/` describes the live app.

## 2. Architecture
- Static site, no build step, no dependencies, no network calls. Deployed by `.github/workflows/deploy.yml` (uploads the repo root to GitHub Pages on push to `main`).
- Single global mutable `state` object, persisted wholesale to `localStorage['studyHallDemo_v1']` by `save()`.
- Rendering: `render()` rebuilds `#app.innerHTML` from string templates (`renderDashboard / renderPlan / renderSubject / renderSettings`) chosen by `state.view` (`dashboard|plan|subject|settings`). Handlers are inline `onclick="fn(...)"` attributes, so every handler must be a global function. Any state change = mutate, `save()`, `render()`.
- Transient UI state (not persisted): `draft` (plan being edited), `weekOffset`, `selectedDayISO`, `subjectTab`, `flashIndex`, `flashFlipped`, `dragCounter`.
- Note: `state.view` and `state.currentSubjectId` ARE persisted (view is reset to `dashboard` at startup).

## 3. Data model (`studyHallDemo_v1`)
```
state = { subjects:[Subject], quickTasks:[{id,text,done,date}], settings:{availability:{Monday..Sunday: hours}, themeColor:'#rrggbb', autoAccent:bool},
          logged:{} (unused), stopwatch:{elapsed(ms),loggedToday(sec),running,lastStart(ms epoch)}, view, currentSubjectId }
Subject = { id, name, mode, endDate, difficulty, topics:[string], materials:[Material], schedule:{ 'YYYY-MM-DD':[Assignment] },
            scheduleGoal, reviewAmount(Light|Moderate|Heavy), learnBalance, vocabBalance, topicsPerDay(1-10), expanded:{date:bool} }
Assignment = { id, type:'Watch|Practice|Vocab|Review', topic, durationMin, done, savedVideo?, practiceSet?, started?, correct?{qi:true}, drillCount?, wordCount? }
Material = { id, name, size, isFile, dataUrl|null }  or  { id, name, url, isFile:false }
```
Legacy values still possible in stored data and handled in `goEdit`: reviewAmount `None`/`Extra Heavy`, old vocabBalance names, learnBalance/vocabBalance `'Balanced - Inbetween'`.

## 4. Key functions
- Startup: `load()` → `normalizeState()` (fills defaults, repairs bad shapes; also run after import) → `render()`.
- `generateSchedule(s)`: starts **today**, walks days with availability > 0, places `topicsPerDay` topics per day, each as Watch/Practice/Vocab/Review blocks whose minutes come from `learnMinutesFor / vocabMinutesFor / reviewMinutesFor`. Max 400 days. Ignores `endDate`, `difficulty`, `mode`.
- `questionsFor(a)`: deterministic questions seeded by `topic|assignment id|practiceSet` (`rng`, `hashStr`); 5 questions mixing drill / word / concept by `drillCount`/`wordCount`. Used by Practice blocks and the Quizzes tab.
- `handleFiles`: files < 4 MB become base64 `dataUrl` in localStorage; larger = name only.
- `safeUrl(u)`: returns '' for any non-http(s) scheme (blocks `javascript:`/`data:`); use it for every user-supplied URL rendered as href or opened.
- `applyTheme()` derives CSS variables from `themeColor`. `pickSwatch`/`applySettings` change it.
- Stopwatch: `state.stopwatch` (wall-clock based, survives reload). A 1 s interval updates only `#swTime`.

## 5. External services
None are called by the live app. Only outbound links (YouTube/Reddit/Google search URLs, user-pasted links). Legacy files call the YouTube Data API (key was stored in localStorage `studyPlannerV2`, never in repo; no secrets found in the repo).

## 6. Testing
No test suite. Open `index.html` (file:// works) or `python3 -m http.server`. Workflows to check after any change: create plan with topics → view schedule → tick task → practice check → save video link → add material/link → stopwatch start/pause (type in a field while it runs) → flashcards → quiz (try a topic with an apostrophe) → settings colour + hours → export/import → reload persistence. Playwright is available in the cloud sandbox; a visual diff of the empty dashboard, plan form, populated dashboard and settings was byte-identical before/after the 2026-12-12 changes.

## 7. Known limitations (remaining)
1. Files are stored as base64 in localStorage (~5 MB quota). `save()` now drops only the newest files (name kept) until it fits and tells the user; the real fix would be IndexedDB.
2. Schedule generation ignores `endDate`, `difficulty`, `mode`; practice questions are generic templates (not topic-specific math).
3. Full `render()` rebuilds the page; typed text in ids matching `KEEP` (video link, practice answers, material/link fields, topics, quick add, import box) is preserved, other inputs are not.
4. CSP is a meta tag allowing inline scripts (needed by inline handlers); it blocks all network/connect and external resources.
5. Deploy env name fixed to `github-pages` but not yet observed on a real run.

## 8. Must not change without approval
Storage key and the shapes above; visual design (colors, spacing, fonts, pill/card styles); texts of controls; Export format (raw `state` JSON); schedule/practice generation outputs for existing plans; the single-file, no-build structure.

## 9. Guidelines
Small diffs; run the workflows in §6 before and after; keep handlers global; escape every user string with `esc()` in templates and never put user text inside a JS string in an `onclick` (use indexes/ids); wrap user URLs with `safeUrl`.

## 10. Change log (this takeover)
Second pass (approved): editing a plan keeps done/video/practice progress (`keepProgress`); Import adds plans and skips existing ids; local-date `todayISO`; planner hours done + working Collapse; day pills expand the day; stopwatch logged-today resets daily (`rollDay`); quota fallback no longer drops all files; typed text survives re-render; keyboard/ARIA pass (`a11y`); CSP meta; legacy files moved to `legacy/`; tests in `tests/`.

First pass:
Defensive/safe fixes in `index.html`: `normalizeState` (import no longer crashes on partial data), corrupt-storage backup (`studyHallDemo_v1_corrupt_backup`), stopwatch ticks no longer re-render the page (typing no longer lost), quiz start by index (apostrophes), `safeUrl` for links/videos/materials, `<option value="Balanced">` fix, invalid hex ignored, `window.open(...,'noopener')`. `deploy.yml` environment name fixed.
