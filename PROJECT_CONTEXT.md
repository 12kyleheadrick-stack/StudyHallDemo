# PROJECT_CONTEXT.md — StudyHall (Smart Study Planner)

Reference for future sessions. Describes the code as it is, verified by the Playwright suite in `tests/e2e.js`.

## 1. What StudyHall does
A student adds a **plan** (a subject: name, optional test date, topics). StudyHall spreads the topics over the calendar days and gives each topic four sessions: **Watch, Practice, Vocab, Review**, each with an *estimated* duration. The dashboard shows today's work across all plans. Each topic has a page that walks Topic → Video → Practice → Review. Students tick work off, time it (stopwatch, Pomodoro, 10-minute start), write their own questions and flashcards, add homework and exams, and see progress and streaks.

## 2. Live code vs. legacy
The deployed app is **only `index.html`** (HTML, CSS and JS inlined; no other file is loaded). `legacy/` is the old multi-file app (key `studyPlannerV2`, YouTube API scanner); it is not served or used. `tests/e2e.js` is the test suite. `.github/workflows/deploy.yml` publishes the repo root to GitHub Pages on push to `main`.

## 3. Architecture
- Static, no build, no dependencies, **no network calls**. CSP meta tag: no network, no frames, inline scripts only.
- One global mutable `state`, saved wholesale to `localStorage['studyHallDemo_v1']` by `save()`. File bytes live in IndexedDB (`studyHallDemo_files`).
- `render()` rebuilds `#app.innerHTML` from string templates chosen by `state.view`: `dashboard | plan | subject | topic | progress | settings`. Handlers are inline `onclick`, so they must be global functions. Change = mutate → `save()` → `render()`.
- Transient UI state (not saved): `draft`, `weekOffset`, `selectedDayISO`, `subjectTab`, `topicTop`, `topicStep`, `movingId`, `asd` (assignment form), `tries` (wrong-answer counts), flash-card position.
- Typed text survives re-render only for input ids matching the `KEEP` regex; add new ids there.

## 4. Data model (all additions are optional; no storage key was changed)
```
state = { subjects:[Subject], quickTasks:[{id,text,done,date}], assignments:[Assignment2],
          activity:{ 'YYYY-MM-DD': {q:questions answered, c:cards reviewed, sec:seconds timed} },
          settings:{themeColor, autoAccent}, stopwatch:{...}, view, currentSubjectId }
Subject = { id, name, mode, endDate, difficulty, topics:[string], materials:[Material], cards:[Card],
            topicMeta:{ [topic]:{ seen, complete, desc, module, obj:[string], notes, missed:{question:answer} } },
            schedule:{ 'YYYY-MM-DD':[Block] }, scheduleNote, scheduleGoal, reviewAmount, learnBalance, vocabBalance, topicsPerDay, expanded }
Block  = { id, type:'Watch|Practice|Vocab|Review', topic ('Vocab: x' for Vocab), durationMin (ESTIMATE), done, doneAt?, actualSec?, savedVideo?, practiceSet?, started?, correct? }
Card   = { id, q, a, streak, miss, due:'YYYY-MM-DD'?, t:topic? }      // cards double as "your own questions" in the Practice step
Assignment2 = { id, sid, title, due, type:'Homework|Exam', topics:[string], done, doneAt? }
stopwatch = { elapsed(ms), loggedToday(sec), running, lastStart, breakEnd, focusEnd, focusLeft, focusKind:''|'pomodoro'|'quick', pomCount, task:{sid,aid}|null }
Material = { id, name, size, isFile, stored:'idb' } | { ..., dataUrl } (legacy, auto-migrated) | { id, name, url, isFile:false }
```
`normalizeState()` repairs shapes at startup and after import. **Migration:** the old `settings.availability` is deleted, and any block that an old version had shortened to fit hours (`baseMin` present, not done) gets its full estimate back; `baseMin`/`loadNote` are removed. Schedules and progress are untouched.
`topicMeta` is keyed by topic name, so renaming a topic in the plan editor drops its notes/module.

## 5. Time: three separate ideas
- **Estimated** (`durationMin`): how long a session is expected to take. Shown with `~`/"about" and `fmtMin()`. Set by the scheduler from the plan's balance/difficulty options. Never limits scheduling. A topic's estimate = sum of its blocks (`topicEst`); a plan's = `totalsFor`; a day's = `dayMinutes`. Each block counts once.
- **Scheduled**: the date key in `subject.schedule`. Students can move any block (`moveBlock`) or pull overdue work to today.
- **Actual**: `block.actualSec` and `activity[date].sec`, recorded by `credit()` whenever the timer stops running. The timer attaches to the session of the current topic step (`taskForView`). Progress compares estimated vs. actual for finished, timed sessions.
**There is no daily-availability concept anywhere** (no setting, no limit, no validation).

## 6. Scheduling (`generateSchedule`)
Starts today and fills every calendar day: `topicsPerDay` topics per day, each as Watch/Practice/Vocab/Review (order by `scheduleGoal`). With an end date the pace is raised (max 10/day) so everything finishes by it, and `scheduleNote` says so; if even 10/day cannot fit, topics run past the date and the note says that, nothing is dropped. `workloadNote` warns when the heaviest day exceeds 5 h of estimated work. Difficulty scales Practice/Vocab/Review minutes (Easy ×0.8, Hard ×1.25); mode `Review` shortens Watch. Days before today are kept as history; editing a plan regenerates upcoming days and carries over done/video/practice progress via `keepProgress` (manual moves of upcoming blocks are reset by a regenerate). Unfinished earlier work is never auto-moved: it appears in **Catch up** with "Move to today".

## 7. Learning structure
Subject (plan) → Module (optional; `topicMeta[topic].module`, or the module field when adding topics in the plan form, or a default from the maths families) → Topic → four steps on the topic page (`renderTopic`):
1. **Topic**: description (known maths families have one in `TOPIC_INFO`, otherwise the student's own), time estimate, goals.
2. **Video**: search links + paste-a-link + "mark watched" (see §8).
3. **Practice**: generated problems (`QLIB`, ~22 maths families) or a self-check list for other topics, plus the student's own questions.
4. **Review**: key points (known families), notes, missed questions, topic flashcards, a review quiz (maths families only), "mark complete".
Step state comes from the topic's block `done` flags (`topicProgress`); a step with no sessions counts as done; `topicMeta.complete` lets a student finish a topic anyway. Wrong answers: first miss → "try again"; second → the answer plus the topic's key points (`miss`). Misses are stored in `topicMeta.missed` and removed when answered correctly.
Flashcards use simple spaced review: known cards return after 1/3/7/14/30 days (`INTERVALS`), missed ones are due again today.
Progress page: topics completed, sessions, questions, cards, current/best streak (`streaks`, based on days with a completed session, answers, card reviews or timed study; today without activity does not break a streak), last-7-days bars, estimated vs. actual.

## 8. Video discovery — current state and what is needed
**Not live search.** Each Watch session offers search links (topic only) to YouTube/Reddit/Google and a field to paste a YouTube link (`normUrl`, `safeUrl`; non-YouTube or unsafe links are refused with a message). Nothing is embedded: the CSP blocks frames and network, and no video titles, durations or thumbnails are shown, because none are fetched. Real topic-specific discovery needs a server-side component holding a YouTube Data API key (the key must never be in `index.html`). Proposed design (not built, needs approval and accounts): a small serverless proxy (e.g. Cloudflare Worker) doing `search.list` + `videos.list`, ranking by topic match/length/channel/embeddable status, caching results; the page would then need CSP additions for `frame-src https://www.youtube-nocookie.com`, `img-src https://i.ytimg.com` and `connect-src <proxy>`. Quota: the default is 10,000 units/day and `search.list` is documented at 100 units per call (verify in the Google Cloud console). Until then the app shows no recommendations rather than made-up ones.

## 9. Other features
Assignments/exams (`state.assignments`, "Coming up" on the dashboard, exam topics selectable). Calendar export `buildICS()/exportICS()` (all-day events, titles with subject/activity/topic/`~N min`; open sessions from today on, plus homework/exams). Materials shown as cards. Themes (`applyTheme`, light themes get darker outlines). Export/Import JSON (`stateWithFiles`, additive import by id).

## 10. Run and test
Open `index.html` (file:// works) or `python3 -m http.server`. Tests: `npm i -g playwright`, then `NODE_PATH=$(npm root -g) node tests/e2e.js index.html` (Chromium; uses a fake clock for timers; ~145 checks across workflows, scheduling scenarios, data migration, desktop/tablet/phone widths).

## 11. Decisions
Single-file, no framework (requirement). Additive data only. No availability concept (requirement; replaces earlier hours-fitting). Practice is only auto-generated for topics the app can generate correctly; other topics get self-check plus the student's own questions rather than invented ones. Cards double as own questions to avoid two parallel lists.

## 12. Known limitations
- No live video search/embedding (needs external service + approval, §8).
- Auto-generated practice/descriptions/formulas exist only for the maths families; biology/history/English topics rely on the student's own content.
- Wrong-answer explanations are the topic's key points, not per-question worked solutions.
- Module descriptions, per-topic resources and topic importance weights are not implemented.
- Moves of upcoming sessions are lost if the plan is edited (schedule regenerates); renaming a topic drops its notes.
- Timer: if the tab is closed while running, the whole gap is counted when it is next stopped.
- Tested in Chromium only; real devices, Safari and screen readers unverified. `confirm()` is still used for destructive deletes.
- Files over 4 MB save the name only.

## 13. Recommendations
Phase 2/3 video proxy + embed (needs approval); PWA install/offline; reminders; rollover options; content packs for non-maths subjects.
