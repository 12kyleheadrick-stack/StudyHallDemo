# PROJECT_CONTEXT.md — StudyHallDemo / Smart Study Planner

Reference for future development sessions. Verified against the code on 2026-12-12 (not against the READMEs).

## 1. What is live vs. legacy (read this first)
The deployed app is **only `index.html`**: HTML, CSS and ~80 lines of dense JS inlined in one file. It loads no other file.
`app.js`, `videos.js`, `style.css`, `public/*.json`, `scripts/scan-videos.mjs`, `README.md` and `VIDEO_SCANNER_README.md` are an **earlier generation** (storage key `studyPlannerV2`, YouTube API key, preferred YouTubers, weekly scanner). `index.html` does not reference them, so they are dead code today. Do not delete them without owner approval; do not assume the READMEs describe the live app (they don't: no YouTube API key, no preferred YouTubers, no "Break length", no `video-scanner.yml` exists).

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

## 7. Known bugs / limitations (not fixed — need owner approval)
1. **Editing a plan regenerates the whole schedule**: all `done` flags, saved videos and practice scores are lost.
2. **Import replaces ALL data** although the checkbox says "import adds plans". "Prepare import" fills the box with the current state.
3. Files are stored as base64 in localStorage (~5 MB quota). On quota error `save()` silently drops the file contents of **every** material and keeps going.
4. Planner panel: "hrs done" is hard-coded to 0.0 and its progress bar to 0%; "Collapse" button only re-renders; day pills in the subject view just re-render.
5. `todayISO()` uses UTC (`toISOString`), so in the evening in US timezones "today" is already tomorrow. Fix = build the date from local parts.
6. Stopwatch "Logged today" never resets at midnight; `logged` and `autoAccent` are stored but have no effect.
7. Any full `render()` (checkbox, button, etc.) discards unsaved text typed in other inputs.
8. Day cards other than today are collapsed by default; day pills are `div`s (not keyboard accessible); inputs lack labels.
9. No CSP; handlers are inline so a strict CSP would need a refactor.
10. Deploy: the workflow's environment name was corrupted (`【entity-github¦…】-pages`) and is now `github-pages` — unverified until the next push to `main`.

## 8. Must not change without approval
Storage key and the shapes above; visual design (colors, spacing, fonts, pill/card styles); texts of controls; Export format (raw `state` JSON); schedule/practice generation outputs for existing plans; the single-file, no-build structure.

## 9. Guidelines
Small diffs; run the workflows in §6 before and after; keep handlers global; escape every user string with `esc()` in templates and never put user text inside a JS string in an `onclick` (use indexes/ids); wrap user URLs with `safeUrl`.

## 10. Change log (this takeover)
Defensive/safe fixes in `index.html`: `normalizeState` (import no longer crashes on partial data), corrupt-storage backup (`studyHallDemo_v1_corrupt_backup`), stopwatch ticks no longer re-render the page (typing no longer lost), quiz start by index (apostrophes), `safeUrl` for links/videos/materials, `<option value="Balanced">` fix, invalid hex ignored, `window.open(...,'noopener')`. `deploy.yml` environment name fixed.
