# StudyHall: project context

A static study planner for GitHub Pages. No build step, no framework, no runtime dependencies. All data stays in the visitor's browser.

## 1. Files
| File | Role |
|---|---|
| `index.html` | Markup shell, Content-Security-Policy, sticky top bar (brand, timer, nav), `#app`, confirm dialog, scroll-to-top button |
| `app.js` | Everything else: state, scheduling, vocabulary library, practice, video discovery, timer, rendering |
| `style.css` | Styles, themes, mobile rules |
| `mastery.js` | Optional Mastery lock (flag `masterylock`), see 9g |
| `server/youtube-proxy.js` | Optional video-search proxy (not deployed to Pages) |
| `tests/e2e.js`, `tests/proxy.test.mjs` | Test suites (not deployed) |
| `.github/workflows/deploy.yml` | Publishes only `index.html app.js style.css` |
| `legacy/` | Old multi-file version, no longer loaded |

## 2. How the page works
A single mutable `state` object is saved to `localStorage['studyHallDemo_v1']` by `save()`. `render()` rebuilds `#app` from string templates. Views: `dashboard | plan | subject | topic | progress | flash | settings`.
The CSP forbids inline handlers (`script-src 'self'`). Templates still write `onclick="fn('a','b')"`, and `hx()` rewrites those to `data-click` / `data-a/b/c` attributes before `innerHTML` is set; one delegated listener (`dispatchAction`) calls the function. Handlers take at most three arguments. Focus is restored after each render. Files (materials) live in IndexedDB. `studyPlannerV2` belongs to `legacy/` and is never touched.

## 3. Data model
`state = { subjects[], quickTasks[], assignments[], activity{date:{sec,...}}, settings{themeColor}, stopwatch{...}, logged{} }`.
Subject → Module → Topic → Activities:
- `subject.topics[]`, `subject.moduleOf` style module names and `subject.moduleDesc{}` group topics; `subject.schedule{ISO date: [block]}` holds blocks (`Watch`, `Practice`, `Vocab`, `Review`) with `durationMin` (estimate), `done`, `actualSec`, and for video `video{id,title,channel,durationSec,thumb,embeddable}`.
- `subject.topicMeta[topic]`: `complete` (the one checkbox per topic), `difficulty`, `priority` (High/Low), notes, missed practice questions.
- `subject.cards[]`: flashcards. Auto vocabulary has `auto:1`, `key:'topic|term'`, `x` (explanation), `t` topic, `m` module. Custom vocabulary `v:1`, own practice questions `pq:1`. `subject.vocabGone[]` lists deleted auto terms, which are never recreated.
Migrations are in `normalizeState()` / `migrateTopics()` and run on load: a legacy daily-hours setting is deleted, shortened sessions get their full estimate back, topics whose blocks were all done become `complete`. Nothing user-written is removed.

## 4. Time
Three different times are kept apart:
- **Estimated** (`estimateFor`): Watch = real video length when one is chosen, else a default by level; Practice scaled by level and priority; Vocab by term count (rounded up to 5 min, 5 to 30); Review by the review amount. Always shown as "about" or "est.". Topic, module, day and dashboard totals are sums.
- **Scheduled**: which day a block sits on (`generateSchedule`).
- **Actual**: the timer's recorded seconds, credited to `activity[date].sec` and to the topic block's `actualSec`.

## 5. Scheduling
`generateSchedule(s)` starts today, places `topicsPerDay` topics a day, orders High priority first, raises the pace (max 10 a day) if the end date is close, and writes `scheduleNote` for: more topics than days, an end date in the past, or a heaviest day over about 5 hours. Every topic gets all four activities. Topics already started keep their future sessions and their progress. Sessions can be moved or rescheduled from the topic and dashboard views.

**Spaced recall.** `recallFor(s,d)` (app.js) computes, for any day, up to 3 topics from earlier days that are due for another look: a topic comes back 1, 3, 7, 14 and 30 days after its first scheduled day (`RECALL_GAPS`). Gaps come from `recallGaps(s,t,first)`: topics with missed questions use 1, 2, 4, 8, 16, 30 days; with an end date a gap is used only if it is at most 40% of the days left (a 10-day plan reviews at 1 and 3 days). A box only shows on days that have topics (a due day that is a rest day is skipped). Topics with missed questions come first. A past topic is brought back only if at least one of its sessions was done. The box "Bring back from earlier days" shows on the dashboard day panel and in each day of the plan's Schedule tab; each item opens the topic's Review section. Nothing is added to the saved schedule, so it follows moved topics and works on existing plans; about 5 min each, not counted in day totals. Ticks are stored in the optional `subject.recall{'topic|ISO date':1}`.

## 5b. Navigation
Practice with no built-in questions (`hasPractice` false): the block `#noPractice` says so plainly, keeps the 3-step self-check, and offers Back to plan and Open flashcards. Questions are never invented.

Daily pace: there is no hours-per-day setting. The pace is the plan's existing `topicsPerDay`. Settings ("Daily pace" card, one row per plan) and the plan screen ("Change daily pace") both call `editPace(id)`, which opens the plan editor with Customize open. No new saved field.

Top bar: the Flashcards pill shows once at least one plan exists; the Flashcards page starts with "Back to plan" (the plan you came from, or the only plan; otherwise "Back to dashboard"). The dashboard's plan button is labelled "Open plan".

Plan tabs: Schedule, Flashcards, Quizzes, Materials (there is no Topics tab and no "Today's work" block; the Schedule tab's topic cards carry the topic checkbox, Move, and the Video / Practice / Vocabulary / Review links that open the topic page). Clicking a topic row on the Dashboard calls `openInSchedule(sid, topic)`: it opens that plan's Schedule tab on the selected day (or the topic's first day), scrolls to the card and highlights it briefly (`.tc-flash`). Back from a topic page returns to its card the same way. Module descriptions are no longer editable in the UI (stored data is kept).
Plan page: the Schedule tab is ONE continuous page listing every day from the plan's first to last scheduled date (`scheduleTab`; rest days included; a small week label such as "Week 2 of 7 · Dec 14 – Dec 20" opens each week). The day/week changer (`.daynav`) is sticky under the top bar and is bounded to the plan: `planBounds(s)` gives min/max, `clampDay` clamps every jump (date picker `min`/`max`, previous arrows disabled on the first day, next arrows on the last, `gotoDay` and `renderSubject` clamp too). `shiftDay`, `pickDay` and Today call `goDay()`, which updates the changer in place (no re-render, so keyboard focus stays) and smooth-scrolls (`scrollToDay(true)`, instant with reduced motion) that day's `section.day[data-day]` to just below the top bar and changer (`--tbh` + `--dnh`, kept current by a ResizeObserver; extra space under the schedule lets the last day reach the top). Scroll spy: a passive scroll listener (`onSchedScroll` -> `spyUpdate`, one `requestAnimationFrame` per frame) sets `selectedDayISO` to the day at the top and repaints the changer (`paintDayNav`), paused while a programmatic smooth scroll runs (`spyLock`, released on `scrollend`). Opening a plan or the Schedule tab jumps to the selected day when it is not the first one (`jumpOnRender`).
Dashboard layout: wide left column = Your plans, Coming up, Quick tasks, Up next, week strip; narrow right column = the selected day's topics (heading, progress, catch-up, topic list). On phones the day's topics come first, then the wide column.

## 6. Timer

Today screen: every unfinished topic row has a **Start** button (`startTopicTimer`). It opens the topic page and starts the one existing timer tied to that topic; if the timer is already running it is left running. There is no second timer and no new saved data.
In the sticky top bar between the brand and nav. Start / Pause / Resume, Break (5 min), Reset (clears the display, the time stays in today's total), More: Pomodoro (25 min), 10-minute quick start. On phones the brand shortens to "Study Planner". Starting from a topic page logs time to that topic.

**3 AM reset (stopwatch only).** `swRollover()` (called on load, on every timer click and every second) clears the stopwatch display, any break and any Pomodoro/quick-start countdown when the most recent local 3 AM is newer than `stopwatch.resetAt` (new field, set by the function). A timer running across 3 AM has its time up to 3 AM credited to the previous day's `activity`, then keeps running from zero. Recorded time, progress and streaks still roll over at midnight as before. Tests: e2e section S6.

## 7. Vocabulary, practice, flashcards
- **Offline library `KB`** (top of `app.js`): hand-written entries for 63 topics (Biology, Chemistry, Physics, History, English, Math), 258 terms, each with definition, plain-language explanation and sometimes a multiple-choice question with a `why`. Topics not in the library get **no invented vocabulary**; the page says so and the student can add terms. This is not AI generation.
- `subjectKind` / `kbFor` decide the subject. Math problem generators (`QLIB`) only run for math or unknown plans, so History or Biology never get equations.
- Practice: immediate feedback, a nudge on the first miss, the idea explained plus the answer on the second, Enter submits, Retry / New set, missed questions collected for review, own questions.
- Flashcards tab: topic dropdown (all topics and each topic that has cards) replaces "Next Topic".
- Optional `window.STUDYHALL_CONFIG.vocabApi`: client POST contract exists (`generateMoreVocab`) but is **not verified against a real service**.

## 8. Video discovery (optional)
Without configuration the topic page shows search links (YouTube, Khan Academy, CrashCourse) and a note saying live suggestions are off. To turn suggestions on:
1. Deploy `server/youtube-proxy.js` as a Cloudflare Worker (`wrangler.toml` is included): `npx wrangler secret put YT_API_KEY`, then `npx wrangler deploy`. `ALLOWED_ORIGIN` is set in `wrangler.toml`. Never put the key in `index.html` or `app.js`. The proxy caches each topic for 7 days with the free Cloudflare Cache API.
2. In `index.html`, the marked "VIDEO PROXY SETTINGS" block: put the Worker URL in the `studyhall-video-api` meta tag and add the same origin as `connect-src` in the CSP. `tests/proxy.test.mjs` fails if the two disagree. (`window.STUDYHALL_CONFIG.videoApi` still overrides, for tests.)
The client validates every item (`cleanVideo`: 11-character id, thumbnails only from `https://i.ytimg.com/`), caches results 7 days in `studyHallDemo_videoCache_v1` (max 60), embeds via `youtube-nocookie.com`, and falls back to links on errors, empty results or non-embeddable videos. Quota: the proxy caches; the free daily search budget is small, see COST_OPTIMIZATION.md. Other docs: SYSTEM_ARCHITECTURE.md, SYSTEM_AUDIT.md, MODERNIZATION_ROADMAP.md, AI_EVALUATION_STRATEGY.md, UX_IMPROVEMENT_ROADMAP.md.

## 9. Run and test
Open `index.html` (or `python3 -m http.server`). Tests: `npm i -g playwright`, then `NODE_PATH=$(npm root -g) node tests/e2e.js` and `node tests/proxy.test.mjs`, `node tests/kb-integrity.js index.html` (library checks). The video tests use a mocked service and a temporary copy of `index.html` with an extended CSP.

## 9b. Feature flags and regression baseline
`flag(name)` (see SYSTEM_ARCHITECTURE.md) gates experimental features. `node tests/run-all.js index.html` runs every test script and fails if a count drops below `tests/baseline.json`; raise the baseline when you add tests. Decisions are logged in `DECISIONS.md`.

## 9c. Accounts and sync (behind flag `accounts`, off by default)
`sync.js` = pure merge/encode/engine; `accounts.js` = Firebase REST client, Settings card, shared-computer mode; `app.js` has `STORE`/`STORE_KEY` (which storage and key hold the state) and the `ACC` hooks. With the flag off nothing runs and no request is made. Details, rollback and what is not built: ACCOUNTS_AND_SYNC_PLAN.md sections 13-14. Tests: `node tests/sync.test.js`, `node tests/accounts.e2e.js` (fake Firebase). Deploy copies both files.

## 9d. Topic intake, goals and the review screen (flag `intake`, on by default; `?flag=intake:off` restores the old form)

**Unrecognised-topics report.** Opt-in checkbox on the review screen (localStorage `studyHallDemo_shareGaps`, default off). On Build, names of typed topics with no catalog match go to Worker `POST /gaps` (`server/gaps.js`), which counts cleaned names in the optional KV binding `GAPS`; no binding = no-op. Used to decide which topics to add to `catalog/*.js`; nothing is auto-added.
New plans start from the form (subject, class, typed topics, files, links, goal) and the button is **Review topics**. Nothing is saved or scheduled until the student presses **Build my schedule** on the review screen (`state.view==='review'`). Files: `intake.js` (pure engine, loadable in Node), `intake-ui.js` (file/link reading, form panel, review screen), `vendor/pdfjs/` (pdf.js 3.11.174, Apache-2.0, loaded only when a PDF is added), `server/link-reader.js` (the Worker's `/link` route).
- **No AI, $0.** Understanding is deterministic: a hand-written graph of ~100 topics (math arithmetic to calculus, physics, chemistry, biology) with aliases and prerequisite edges (`NODES`), plus `BROAD` entries for vague wording. A topic is "from your material" only if its wording really appears; the quote and file are kept (`topicMeta[t].from`). Headings the graph does not know become topics only if they look like topic names (stoplist, admin words, running headers removed, near-duplicates merged). Subjects outside the graph get heading-based topics with no extra knowledge.
- Files read in the browser: PDF (pdf.js), .docx and .pptx (built-in zip reader + DecompressionStream), .txt/.md/.csv. Not supported (clear message): scans/image-only PDFs (no OCR), old .doc/.ppt, other types. Limits: 25 MB, first 250 PDF pages.
- Links: browser calls `<video proxy URL>/link?url=` (same Worker, same CSP origin). The Worker allows only public https pages, blocks IPs/internal names/ports/credentials, re-checks redirects, caps size and time, rate-limits per visitor, never forwards cookies. Google Docs/Slides "anyone with the link" are fetched as text/pptx. Until the Worker is redeployed the client says link reading is not switched on yet.
- Interpretation (`interpretEntry`): keeps valid wording; broad words ("Equations") become tick-to-confirm suggestions narrowed by class level and by evidence in material/goal/other topics; questions and descriptions are reworded with a visible note; worksheet/packet titles become a resource (saved as a material, not scheduled) unless a topic is named in them.
- Goal (`parseGoal`): direction foundations | targeted | advanced | standard, known and weak skills, exam, conceptual/memorize, "complete these problems". It decides which prerequisites are added (all ancestors vs direct only, unticked), which intro topics are skipped (listed, tick to restore), study order (prerequisites first, module-cohesive), a final "Apply it" step per uploaded file, and sets watching/vocabulary balance only when those were left at Balanced. The review screen shows exactly what the goal changed and lets the student switch direction.
- Saved shape: additive only. Plan gets optional `course`, `subjectArea`, `goal{text,direction,reasons,tweaks,at}`; `topicMeta[t]` gets optional `src`, `why`, `from[]`, `nodes[]`; `topicMeta[t].module` is the existing module field. Old plans open unchanged. An unfinished review is kept in `studyHallDemo_intake_v1` (topics only, no file text) and offered on the dashboard.
- Edit plan has the same panel (button **Review new topics**): existing topics appear locked as "Already in your plan" (no remove/rename), new topics are proposed beside them, nothing changes until **Update my plan**, and existing progress and sessions are kept by the normal edit-save path. An unfinished edit review is not resumed.
- Tests: `tests/intake.test.js` (engine), `tests/intake.e2e.js` (scenarios A-K in a real browser with real pdf.js, generated PDF/DOCX/PPTX, mocked link Worker), `tests/link.test.mjs` (SSRF, redirects, limits).

**Scans and photos.** A PDF with almost no text layer is rendered page by page with pdf.js and read by Tesseract.js in the browser (`ocrPdf` in intake-ui.js, files in vendor/tesseract). Up to 30 pages; progress text shows in the source row; the note says scans can have mistakes. Images (.png .jpg .jpeg .webp) go through `ocrImage`. Test: tests/ocr.e2e.js builds a picture-only PDF from rendered text.

**Topic catalog.** `catalog/*.js` adds topics to the engine with `StudyHallIntake.addCatalog(kind, text)`. One line per topic: `id | Name | level | Module | prerequisite ids | extra wording (;) | flags (w = weak word, min=N)`. The name is always matched, a trailing plural is ignored and a space matches a hyphen. Subjects (`kind`): math, physics, chemistry, biology (includes human anatomy, medicine and health), earth, history (ids `us_`/`wh_`), gov, econ, business (accounting and finance), psych, cs, eng, geog, art (art history and music), phil (philosophy and religion), english, lang (world languages), study (study skills and test prep; a class with this kind reads every area). Speed: `addCatalog` stores anchor words per topic and `analyzeLines` checks a document's word set first, then runs the full pattern only for topics that pass. `tests/catalog.test.js` checks ids, prerequisite loops, level order, no very common bare words and sample documents (including that essay prose finds nothing). To add a subject: add a file, a `<script>` line in index.html, and a kind pattern in `KIND_RE`. `analyzeLines` first tests every topic once against the whole text and only reads the matching ones line by line, so thousands of topics stay fast (4,000 lines in about 0.3 s).

## 9f. Design refresh (flag `design`, ON by default since 2026-12-13; `FLAG_DEFAULTS.design=false` rolls back)
- Look-only refresh, one PR per area: tokens and typography (done), dashboard (done), plan/schedule (done), subject/topic (done), flashcards/practice (done), progress/settings (done; all six built, flag still off), plan/schedule, subject/topic, flashcards/practice, progress/settings. `?flag=design:off` shows the old look, `:default` clears the override. Flag off = the pre-refresh look.
- `applyTheme()` sets `<html class="design">` and `data-tone="dark|light"` (from the user's own theme color). Every new rule in `style.css` is scoped `html.design ...` and the variables live in one block marked DESIGN TOKENS at the end of the file. The user's theme color still sets background, cards and text; the design flag only changes the accent (`--d-accent-on-dark/-light`), radius, type, shadows and motion. No saved data changes. Test: `tests/design.e2e.js`.

## 9g. Mastery lock (flag `masterylock`, ON by default since 2026-12-13; the lock itself stays off until a parent sets a PIN and turns it on; `?flag=masterylock:off` or `FLAG_DEFAULTS.masterylock=false` removes it)
- `mastery.js` (own file, loaded always, started by `app.js` only when the flag is on; `app.js` talks to it through `MAS`). Optional parent-style lock: with it on, a topic cannot be checked off until its video has played about 90% in the embedded player AND the best first-try practice score is at least the pass mark (80% default). The next topic in `subject.topics` stays locked (cannot be opened, timer cannot start) until the one before it is checked off. Topics already checked off stay checked.
- Saved data (all new, optional, nothing existing changes): `state.settings.masteryLock = {on, pct, pin:{s,h}, rec:{s,h}}` (PBKDF2-SHA256, 100k iterations, random salt; PIN and recovery code are never stored in plain text) and `topicMeta[t].mastery = {best, vids:{videoId:{sec,dur}}, parent}`; practice blocks get `mFirst`/`mMiss` (first-try tracking for the current set). Turning the flag off ignores all of it but deletes nothing.
- Video: progress comes from the YouTube iframe's own `postMessage` events (`enablejsapi=1`; no YouTube script is loaded, CSP unchanged). Only real play time counts: a jump bigger than the wall clock allows (a skip), pausing, buffering and seeking earn nothing. Messages are accepted only from `https://www.youtube-nocookie.com` and only from the player of the topic's chosen video. Progress updates the page in place, never via `render()` (that would restart the video). NOT verified against the live YouTube player from the cloud sandbox; the tests simulate the events.
- Practice: a question counts only if answered right on the first try; the best percentage over all sets and retries is kept. Topics with no practice questions (or no Practice block) need only the video. Topics with no Watch block need no video.
- No usable video (none picked, or not embeddable): the topic cannot be checked off and the box says why. A parent can approve that topic with the PIN (`mastery.parent`).
- PIN: 4 to 6 digits. Turning the lock off, changing the pass mark, making a new recovery code, changing the PIN and un-checking a not-mastered topic need the PIN. Recovery code (12 characters, shown once) resets a forgotten PIN and is replaced by a new one. Five wrong tries in a row make the box wait 30 s (in memory only).
- Honest limit: it is a PIN on this device. Clearing browser data, or using another browser, removes it. Real protection would need parent accounts (not built).
- Test: `tests/mastery.e2e.js` (68 checks, `masteryPassed` in the baseline).

## 9e. Backup reminder
Flag `backupReminder` (on). Guests only (not signed in): `backupBannerHTML()` on the dashboard after 7 days with no export (`exportData` records `last`); `backupSnooze()` waits 3 days; Settings > Data shows `backupLine()`. State is in localStorage key `studyHallDemo_backup` (`since`, `last`, `snoozeUntil`), separate from study data.

## 10. Known limitations
- The video proxy is deployed and verified live (PRs #17-18). Its YouTube quota is small (Google's page lists a default of 100 `search.list` calls a day, see COST_OPTIMIZATION.md); hardening is proposed in MODERNIZATION_ROADMAP.md R1.
- Topic intake covers the graph's subjects well and everything else only by headings; no OCR; link reading needs the Worker redeployed.
- Vocabulary covers only the hand-written library; other topics need the student's own terms.
- Single device, no sync. Export/import is manual.
- Practice questions for non-math subjects exist only for library topics.
- Contrast on the preset themes is auto-adjusted (`applyTheme`), but custom colours rely on that adjustment.

## Catalog coverage check (2026-12-13)
`node tests/coverage.js [--list]` feeds hand-collected course outline lines (`tests/coverage/*.txt`, "@ Course | Subject" headers) through the same matcher a typed topic uses and prints the share mapped to a catalog topic, per course and per subject area. `--list` prints the lines that map to nothing: those are the next topics or aliases to write. The corpus is a sample written from standard public outlines (AP course descriptions, common textbook chapter lists), not a measurement of all students, and a "mapped" line is not proof the mapping is the best one. `tests/run-all.js` records `coveragePct` and CI fails if it falls below `tests/baseline.json`; raise the baseline when the score rises.

Score history: the first sample (files without the `h2-` prefix) scored 88%; after its misses were fixed with extra wording in `catalog/z-aliases.js` it scored 98%, which only shows the fixes worked, not that coverage is 98%. A second sample (`h2-*.txt`, written afterwards) scored about 86% before its own fixes. Always judge new topics against lines that were NOT used to write them. `StudyHallIntake.addAliases` adds wording to an existing topic id without editing its catalog line.

## Vocabulary library, second set (2026-12-13)
`catalog/kb-vocabulary.js` sets `window.KB_EXTRA`; `app.js` appends it to `KB` (first matching entry wins, so the original 36 entries keep priority). It adds 27 entries (216 terms, 81 questions): cell structure, enzymes, ecology, nervous system, circulation, immune system, thermochemistry, equilibrium, gas laws, circuits, momentum, kinematics, thermal physics, Civil War, Reconstruction, Great Depression and New Deal, Constitution, Civil Rights, Renaissance and Reformation, supply and demand, GDP and inflation, monetary and fiscal policy, and psychology (memory, conditioning, development, brain, disorders). Entry regexes are written against catalog topic names and checked so they do not catch look-alikes ("supply chain", "English Civil War", "Great Depression" vs depression as a disorder). New entries also give vocabulary cards to existing plans whose topics match, through the normal `ensureVocab` path; nothing is removed or reshaped. Only well-established textbook facts are used: no invented figures.

## 9g. Design 2 (flag `design2`, OFF by default; second overhaul on top of `design`)
- `applyTheme()` sets `<html class="design2">` (and also `design`) when `flag('design2')`. All rules live at the end of `style.css`, scoped `html.design2 ...`, tokens in the block marked DESIGN 2 TOKENS (`--d2-*`). Flag off: no design2 rule matches, so the look equals the current `design` look. Test: `tests/design2.e2e.js` (baseline key `design2Passed`).
- Look-and-layout only; saved data is untouched. Turn on locally with `?flag=design2:on`, off with `:off`, clear with `:default`.
- Areas, one PR each: 1 tokens/typography, 2 header/nav shell, 3 dashboard, 4 plan/schedule, 5 subject/topic, 6 flashcards/practice, 7 progress/settings.
