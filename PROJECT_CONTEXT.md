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
Material = { id, name, size, isFile, stored:'idb' }   // file bytes live in IndexedDB db 'studyHallDemo_files', store 'files', key = material id
         | { id, name, size, isFile, dataUrl|null }  // legacy/fallback: base64 inside localStorage (auto-migrated to IDB at startup)
         | { id, name, url, isFile:false }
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
1. Files: stored in IndexedDB (files < 4 MB; larger = name only, by design/UI text). If IndexedDB is unavailable the old localStorage path is used and `save()` drops only the newest files on quota errors. GC at startup deletes IDB entries not referenced by any material (skipped when the stored data was corrupt or empty). Export embeds file data as `dataUrl`; import moves it into IDB *before* saving (never writes it to localStorage).
2. Practice/quiz questions: `QLIB` has generators for ~22 topic families matched by regex on the topic name (factoring, logs, exponents, trig, domain, limits, systems, quadratics, fractions, inequalities, difference quotient, sums, geometry, intercepts, composition/inverse, transformations, even/odd, piecewise, models, evaluating functions, exponential). Unknown topics fall back to the older generic templates. Difficulty (Easy/Moderate/Hard) changes number ranges. Add a family = add an entry to `QLIB` (each generator returns `{q,ans,alts?,val?}`, or `{kind:'mc',q,opts,ans:index}`) and test with a fuzz loop.
3. Answer checking (`sameAnswer`): numbers/fractions compare by value; text answers are normalised (spaces, parentheses, `*`, √) and may list `alts`.
4. Scheduler: one block set per topic per study day; days come from availability (> 0). End date: if topics will not fit at the chosen topics-per-day, the pace is raised (max 10) and a note is shown; difficulty scales Practice/Vocab/Review minutes (Easy x0.8, Hard x1.25); mode 'Review' halves Watch minutes. Availability *hours* still only decide which days are study days (they do not shrink block minutes).
5. Full `render()` rebuilds the page; typed text in ids matching `KEEP` is preserved, other inputs are not.
6. CSP is a meta tag allowing inline scripts (inline handlers need it); it blocks all network and external resources.
7. Deploy env name fixed to `github-pages` but not yet observed on a real run.

## 8. Must not change without approval
Storage key and the shapes above; visual design (colors, spacing, fonts, pill/card styles); texts of controls; Export format (raw `state` JSON); schedule/practice generation outputs for existing plans; the single-file, no-build structure.

## 9. Guidelines
Small diffs; run the workflows in §6 before and after; keep handlers global; escape every user string with `esc()` in templates and never put user text inside a JS string in an `onclick` (use indexes/ids); wrap user URLs with `safeUrl`.

## 10. Change log (this takeover)
Phase 1 of the learning-modules work (Topic -> Video -> Practice -> Review): new `topic` view (`renderTopic`, `openTopic(sid,topic,blockType)`, `setStep`) built from each topic's existing Watch/Practice/Vocab+Review blocks, so the schedule is unchanged; step completion is derived from those blocks' `done` flags (Topic step = `topicMeta[t].seen`). New "Topics" tab on the plan page (grouped by module, 4 progress dots). Block titles on the plan page and dashboard link to the topic at the matching step. Additive data: `subject.topicMeta[topic]={seen,desc,module,obj[],notes,missed{question:answer}}`, `card.t` (topic of a flashcard). Wrong practice/quiz answers are recorded in `missed` and removed when answered correctly. Known maths families carry `info` (module, description, key formulas) via `TOPIC_INFO`; other topics get no invented description. Video step is still search links + paste-a-link (live search/embedding are Phases 2-3). `topicMeta` is keyed by topic name, so renaming a topic in the plan editor drops its notes.
Fourth pass (UX study fixes; design system rewrite of the `<style>` block): Dashboard is now a cross-plan **Today** list (grouped by plan, nearest due date first, tick in place, Quick tasks with Enter, Up next, unfinished-from-earlier-days notice, day nav below tasks) with "Your plans" beside it. Plan page is Today-first with tabs Schedule/Flashcards/Quizzes/Materials and a one-row stopwatch. Plan form = name, date, topics (typed text is auto-added on save; inline errors) with a "Customize" fold. `fitHours()` caps each date at the entered hours across ALL plans (blocks keep `baseMin`; `loadNote` explains shortening); `generateSchedule` keeps past days as history and re-plans from today; changing hours in Settings re-plans upcoming days. Topics with no matching `QLIB` family get a self-check list, not generated questions (`topicCat`). Enter submits answers/links/tasks/cards; wrong answers reveal the solution on the 2nd miss (in-memory `tries`); `alert()` replaced by toasts. Flashcards: user-written cards (`subject.cards=[{id,q,a,streak,miss}]`, misses first). "Take a break" = 5-min countdown (`stopwatch.breakEnd`) with chime; "Logged today" ticks live. Light themes now get visible outlines. Data additions are all optional/additive (`cards`, `baseMin`, `breakEnd`, `loadNote`); no storage key changed. Tests consolidated into `tests/e2e.js` (89 checks).
Third pass (approved): files moved to IndexedDB with automatic migration of existing localStorage files, export/import embed files; scheduler honours end date, difficulty, mode (+ pace note); topic-specific practice/quiz question library with lenient answer checking. Tests: `tests/e2e-storage-schedule-questions.js`.

Second pass (approved): editing a plan keeps done/video/practice progress (`keepProgress`); Import adds plans and skips existing ids; local-date `todayISO`; planner hours done + working Collapse; day pills expand the day; stopwatch logged-today resets daily (`rollDay`); quota fallback no longer drops all files; typed text survives re-render; keyboard/ARIA pass (`a11y`); CSP meta; legacy files moved to `legacy/`; tests in `tests/`.

First pass:
Defensive/safe fixes in `index.html`: `normalizeState` (import no longer crashes on partial data), corrupt-storage backup (`studyHallDemo_v1_corrupt_backup`), stopwatch ticks no longer re-render the page (typing no longer lost), quiz start by index (apostrophes), `safeUrl` for links/videos/materials, `<option value="Balanced">` fix, invalid hex ignored, `window.open(...,'noopener')`. `deploy.yml` environment name fixed.
