# Overnight notes

## Questions for Kyle (top)
None yet. Nothing is blocked.

## WARNINGS (unfinished, half-done or not verified) - kept current through the night
- Live site not checked: the cloud sandbox cannot reach github.io, so deploys were confirmed only by green Actions runs. Open the site once and confirm it loads.
- PWA (flag `pwa`) and the due-cards nudge (flag `dueNudge`) are new and only tested in headless Chromium, not on a real phone or with "Add to home screen". The offline fix (#168) now saves the app files at install, passed an independent review, and was mutation-tested, but real-phone offline use is still untested.
- Practice content for new topics was written by me and fact-checked by an independent AI reviewer, not by a human teacher; skim a few entries if you want a human check.
- Ledger task m03y item 4 shipped as topics per day, not hours per day (no hours setting exists).
- Not done on purpose: nursing, pharmacology and first-aid practice (health risk, needs expert content); SAT/ACT/GRE exam prep (needs current official facts); languages: grammar basics only for 19 language topics (Spanish, French, German, Mandarin, Japanese, linguistics) were added, about 20 language topics still have none, and no native speaker checked them; math practice for 8 topics (proofs, constructions, topology, complex analysis, math history, test prep).
- Phone tap padding on text links (#188) and the flag-off smoke test were checked in headless Chromium only; the layout change on a real phone is unseen.
- Last full run-all on main at 9:15 AM: all checks pass, no regressions. Practice batches 16 and 17 add health and neuroscience topics as descriptive textbook facts only (AI fact-checked, no human check).
- QA sweeps this morning covered all 20 themes, light and dark, but only some sizes per theme (phone-large, laptop, desktop, tablet, phone-small in parts: about 1,700 screenshots, 0 layout problems or console errors). Not every theme was checked at every size, and no human looked at most images (an AI reviewer viewed about 10, and I viewed 5). The weekly Sunday run covers the full matrix.

## HOW TO REVERT anything from tonight
- Features have flags in `FLAG_DEFAULTS` (app.js): `pwa`, `dueNudge`. Set the default to false in a PR to turn them off.
- Everything else is one PR each: revert that PR on GitHub (Revert button). PR numbers and what they did are in the sections below and in qa/reports/2026-12-14.md.
- Knowledge check comment bot: repo variable KNOWLEDGE_CHECK_ENABLED=false.

## Window 1 (starts 9:42 PM ET, stops 12:30 AM ET)
Thread: "Night shift window 1 tasks" (light load).

### Task 1: accessibility and layout bugs
Already done before this thread started (PR #136: timer "More" contrast, label mismatches, long task names). Skipped.

### Task 2: practice questions for uncovered math topics
- Found 165 math catalog topics with no practice questions.
- Added `catalog/qlib-math.js`: 92 generator entries that cover 157 of them (see DECISIONS.md "Generated practice for the uncovered math topics").
- Left without practice on purpose (8): Geometric proofs, Geometric constructions, Proof techniques, Complex analysis, Topology, History and applications of mathematics, Standardized test math, Proof writing.
- New test `tests/qlib.test.js` (7 checks, 99,540 generated questions) is part of `run-all.js`; baseline `qlibPassed` = 7.

### Minor calls made
- Put the generators in a new file instead of `app.js` so other threads' edits to `app.js` do not conflict. `app.js` only gets a 2-line hook.
- Answers are numbers or fractions only, yes/no questions use 1 or 0.
- Skipped an `info` panel (key ideas box) for these topics: it would be hand-written vocabulary, which Kyle said not to invent.
- The wide first regexes stole other topics (Related rates, distributions, chemistry/CS topics); tightened them to the catalog topic names and made the test fail on any theft.
- A coefficient of 1 prints as `x` not `1x` in all generated questions.

### Blocked / failed
Nothing so far.

### Unfinished at 12:30 AM
(updated at the end of the window)


## Night shift, continuous run (started 03:17 UTC Dec 14)
Kyle's final prompt replaced the earlier backlog. Tasks 1 and 2 were already done (PRs #136, #137).

### Task 3: first full QA audit (report only)
- All suites green, sweep 2,600 images, 0 layout problems, 0 console errors. Report: qa/reports/2026-12-14.md.
- One Low finding (QA-1): joint distributions drill can show an impossible covariance. Fix is next.
- Calls made: no specialist agents (usage at 61% when Kyle checked); visual review was a sample.
- Note: local `main` in this sandbox was stale/diverged, so work happens on branches cut from origin/main.

### Fix: phone dashboard cards had different widths (found by looking at the sweep images)
- Cause: `.layout{align-items:flex-start}` stayed on when the layout turned into a column on phones, so each card shrank to its own content width (Today card 369 px, plans 344, Coming up 249 px). Fix: `align-items:stretch` in the phone rule (style.css). Shared fix, also affects subject pages slightly (they now fill the column). Test: 3 checks in tests/personas.e2e.js (320/390/430 px), confirmed failing before.
### Reviewer pass on qlib-math.js (agent, then verified by test)
- Reviewed all generators; formulas are right, but 4 question ranges could give impossible questions: third angle of a triangle (about 1 in 240), "how many take neither" in two set questions (answer could be -1), and Var(X+Y) with a covariance larger than allowed. Fixed in PR (overnight/qlib-validity); test in tests/qlib.test.js now fails on negative counts, non-positive third angle and impossible covariance (confirmed it failed before the fix).
- Left alone (optional wording): chord wording line ~505, "from rest position 0" line ~359.

### Fix: plans named "Computer Science" / "Political Science" lost their practice and vocabulary
- Found by checking 76 common student topic names against the library. The plan-name classifier (`KINDS` in app.js) treated any name with "science" as a lab science, so CS entries (kind `cs`) and government entries were rejected for those plans: "Recursion", "Sorting algorithms" and "The Constitution" showed "No built-in practice" in a plan named "Computer Science" / "Political Science".
- Fix: two new `KINDS` rows before the generic `science` row (political/social science -> history; computer/data/information science, programming, coding, software -> mixed `other`). Test in tests/kb-integrity.js (confirmed failing before).
- Still open from that check (real gaps, content not bugs): Cells, Proteins, Homeostasis, Equilibrium, Electrons, Gravity, Light, Ancient Rome/Egypt, Opportunity cost, Monopoly, Stress, Variables, Loops, Functions, Arrays, Big O notation, Integrals have no practice/vocab for a plan with the standard subject name. Queued for the content batches.

### Fix: students type short topic names; the library only matched catalog wording
- Probed 239 typical topic names (Cells, Loops, Monopoly, Stress, The Supreme Court ...) per plan name: 103 had no vocabulary/practice although the entry existed. Added `catalog/kb-aliases.js` (65 alias rows) + a small resolver in app.js and `kbFor`. Now 14 of 239 uncovered (Sound, Gravity, Therapy, Taxes, Economic systems, Roaring Twenties, Electrons, Solutions, Intermolecular forces, Binary, Digestive system, Integrals, Vectors/Statistics in math). Those need real new entries.
- Safety: an alias only works when the plan name/course/subject area matches (e.g. /psych/ for Stress). Test in tests/kb-integrity.js: aliases resolve, 10 everyday names are found, 6 look-alike cases do NOT leak (Algebra / Functions, Biology / Loops ...).
- How to revert: revert the PR (no flag; the change only adds matches where there were none).

### Aliases round 2 (second probe, 282 more everyday topic names)
- Second probe: 169 of 282 names had no practice/vocab; after 128 more alias rows and 5 loosened math patterns: 36 left (mostly topics with no entry yet: Vietnam-era topics aside, e.g. Great Migration, Korean War, Lincoln, Apartheid, Russian Revolution, Entropy, VSEPR, Polymers, Chemical naming, Marginal analysis, Game theory, Productivity, Labor markets, Pendulums, Rotational motion, Vision, Nature vs nurture, Python, APIs, Circles, Parabolas). These are real content gaps for the next batches.
- Math: "Percentages", "Ratios", "Decimals", "Permutations/Combinations" now match the generated practice (patterns widened, anchored; the theft test still passes). New qlib check (baseline qlibPassed 8).
- Revert: revert the PR; no data or layout changes.

### New feature: installable offline app (flag `pwa`) - HOW TO REVERT
- What: students can "Add to home screen" and open the app with no connection after one online visit (manifest, icons, network-first service worker `sw.js`). Roadmap item R4 / UX U2, previously approved as an idea.
- Revert quickly: set `pwa:false` in `FLAG_DEFAULTS` (app.js) - on next load every browser unregisters the worker and deletes its caches. Or revert the PR. Test: tests/pwa.e2e.js (9 checks, real offline reload).
- Not tested here: real phones, Safari, install prompt UI.

### New feature: flashcards-due nudge on Today (flag `dueNudge`) - HOW TO REVERT
- What: the dashboard Today card shows "N cards due for review" with a "Study cards" button, only when studied cards have reached their review date (UX roadmap U6). New cards are not counted.
- Revert: set `dueNudge:false` in `FLAG_DEFAULTS` (app.js) or revert the PR. Tests: tests/dashboard.e2e.js (6 checks).

### Content: 23 new hand-written entries for common topics that had none (catalog/kb-practice-gaps.js)
- Sound, Pendulums/SHM, Rotational motion, Entropy and Gibbs free energy, VSEPR, Naming compounds, Intermolecular forces, Great Migration, Korean War, Abraham Lincoln, Apartheid, Russian Revolution, Game theory, Labor markets, Productivity, Marginal analysis, Taxes, Economic systems, Nature vs nurture, Mutations, Cell communication, Digestive system, APIs (92 questions, 23 entries; library now 614 entries / 2,548 terms / 1,835 questions).
- Independent fact check by a reviewer agent: two issues (a true distractor in the water/methane boiling point question; "rises in a recession" wording), both fixed. All other entries passed. Still worth a human skim before exams season.
- Of 521 probed everyday topic names: 272 had nothing at the start of the night, 16 now (Multiplier effect, Capitalism, Native Americans, Polymers, Binary, Python, Complexity, Citizenship, Berlin Wall, Alexander the Great, Chinese Revolution, Integrals, Vectors, Statistics, Circles, Parabolas).
- Revert: revert the PR (adds a file and one script tag only).

## Fresh coverage sample h4 (economics, study skills, Spanish/French, APES)
- Honest score before aliases: 89% (91/102). After 13 alias rows: 100% (tuned against, so optimistic). Overall 99.0%. Only aliases added, no saved-data or layout changes. Revert: PR for this batch.

## Triage of open recommendations (team/views)
- DONE: R-84a4 privacy policy link for guests: added to Settings > Data (tiny link, no flag needed, easy revert). Intake screens already had it.
- SKIP (needs Kyle or not worth it now): R-aued per-topic check (touches saved data shape, needs Kyle's approval); R-1pl7 local model trial (PC setup, Kyle); R-3751 no standing Thread 4 (a process choice for Kyle); B-htfr phone push alerts (Kyle's account step).
- LATER, low value: R-4ld5 archive DECISIONS.md (13 KB, still under the 20 KB trigger).
- UX roadmap leftovers: U3 first-run sample plan (medium, changes onboarding: left for Kyle's call), U4/U5 partly covered by the QA audit.

## 11 more gap entries (kb-practice-gaps2.js)
- Multiplier effect, Capitalism, Native Americans, Polymers, Binary, Python, Complexity (Big O), Citizenship, Berlin Wall, Alexander the Great, Chinese Revolution. 44 questions. Left out: Integrals, Vectors, Statistics, Circles, Parabolas (math generators, a different path). No catalog topic was stolen from existing entries (probed). Revert: revert the PR.

## Tap targets (touch screens only)
- Probe at 390 px with touch: checkboxes were 14-22 px (settings confirmations, recalled, topic-done); buttons were fine. Added `@media (pointer:coarse){#app input[type=checkbox]{min-width:24px;min-height:24px}}` (WCAG 2.2 minimum), plus a personas test that fails without it. Mouse/desktop unchanged. Plain inline links (17 px tall) left alone: WCAG exempts inline links. Revert: revert the PR.

## Edge-case round 2 (tests only)
- Probed: markup in plan/topic names, 120/160-letter unbroken names at 320 px, storage-full on save, 300-topic plan (55 ms to schedule). All already handled correctly, so no app change; locked in 3 new edge tests (edgePassed 24). Nothing to revert but the tests.

## Study skills + English practice (kb-practice-english-study.js)
- 25 hand-written entries, 100 questions: 10 study-skills topics (techniques, notes/SQ3R, time management, test taking, mindset, research skills, procrastination, study plans, timed essays, scientific method/lab report) and 15 English (parts of speech, subjects/predicates, sentence types, agreement, punctuation, word roots, tone/diction/syntax, literary elements, poetry, drama/Shakespeare, writing process, essay structure, citation, rhetoric, media literacy). Study plans: 12 of 34 catalog topics now covered, English 24 of 30. Left out on purpose: SAT/ACT/GRE/MCAT/etc. exam prep (formats change, needs current official facts) and literature surveys (list-heavy, easy to get wrong). Revert: revert the PR.
- Independent fact check found 2 ambiguous questions (CRAAP, semicolon); both fixed before merge.

## Core gaps batch (kb-practice-core-gaps.js)
- 17 entries, 68 questions: economics (scarcity/opportunity cost, market failures, international trade, economic growth, personal finance), history (Scientific Revolution/Enlightenment, Mexican Revolution, Neolithic), biology (endocrine, urinary, skin, endomembrane, amino acids/proteins), earth (solar system, Earth's layers), art basics, reading music. Independent fact check: no wrong keys; one date wording widened (10,000-12,000 years). Revert: revert the PR.

## Bug found by the independent QA of ledger task m03y (fixed)
- Pressing Start on a different Today task while the timer was already running kept the timer on the OLD task, so study time was credited to the wrong topic. Now the timer moves to the new task (the old one is credited up to that moment). Test added (e2ePassed 255) and verified to fail without the fix. Revert: revert the PR.
- The same QA confirmed the other five m03y items. Note for Kyle: item 4 shipped as a topics-per-day control, not hours per day (no hours setting exists).
- Ledger: T-20261213-m03y closed as done (qa pass recorded after the reviewer re-checked the fix). Test name fixed and a credit check added (e2ePassed 256).

## Team index and knowledge check (from the coordinator's draft, PR reused)
- team/INDEX.md, .github/workflows/knowledge-check.yml, team/knowledge-check.mjs. Free, no AI, advisory PR comment only. Turn off: repo variable KNOWLEDGE_CHECK_ENABLED=false or delete the workflow. Temp files now go to $RUNNER_TEMP so the check does not flag its own output.

## Arts and business batch (kb-practice-arts-business.js)
- 13 entries, 52 questions: music theory (scales/keys, intervals, chords, form, music history), art history (prehistoric/ancient, Baroque/Rococo/Neoclassicism, Romanticism/Realism/Impressionism, modern art), business (project management, HR, market research, product/brand/pricing). Independent fact check: no errors; three wording tweaks applied. Revert: revert the PR.

## Second audit pass (partial)
- See the "Second pass" section of qa/reports/2026-12-14.md: 468 screenshots, 0 problems. The full 20-theme sweep was not rerun (weekly Sunday run covers it).

## Aliases round 3 and science/law batch
- 14 alias names added to existing kb-aliases rows so catalog names find existing entries (production costs, labor markets, Republican China, Scientific Revolution, thermodynamics of chemical systems, taxonomy, energy flow, bacterial structure, light, kinetics). Plus 7 new entries in kb-practice-science-law.js (collision theory, nuclear decay, power/efficiency, diffraction/interference, atomic models, the court system, criminal justice): 28 questions. Non-math catalog topics still without built-in practice: about 160, mostly nursing/pharmacology/first aid (left out on purpose), biochemistry/neuroscience depth, engineering, languages. Revert: revert the PR.

## Fresh coverage sample h5 and an alias bug fix
- New sample (Algebra 2, AP Stats, AP Chem, AP Physics 1, Sociology, World Geography, CS Principles, Philosophy, Art History, Music Theory; 95 lines) honestly scored about 89% before any change.
- BUG found: aliases written with a leading "the" (about 30 existing ones, e.g. "the open economy", "the eye and vision") never matched a pasted line, because the line's leading "the" is stripped before matching. `addAliases` in intake.js now also accepts the alias without "the" when at least two words remain. Test added (catalogPassed 40), verified to fail without the fix. Overall coverage 98.5% -> 99.2% (tuned, so optimistic).
- Still missed on purpose: single ambiguous words (Intervals, Kinetics, Thermodynamics, Energy, Religion, Education), sociology chapters (no sociology topics in the catalog), vocational math, Philosophy of religion. Revert: revert the PR.

## Intake probe of messy pasted lines (aliases for abbreviations)
- Probed 45 typical student lines ("Ch. 7 - Cellular respiration", "WW2", "MLK", "Unit 4 test: ..."). Most map well. Added abbreviations ww1/ww2/wwi/wwii/mlk as aliases (6 lines in z-aliases.js).
- Known small false positives left (not fixed, low risk): "Martin Luther King Jr." also suggests the Reformation topic ("Martin Luther" alias); "Spanish verbs" in a language plan suggests English Parts of speech; "Newton's laws" also suggests the Scientific Revolution. The review screen lets the student untick them. Idea for later: per-alias exclusions in intake.js.

## Per-topic exclusions (intake.js `addExclusions`)
- New small feature of the matcher: `I.addExclusions` (used at the end of catalog/z-aliases.js) lists phrases a topic must NOT match. Fixes "Martin Luther King Jr." also suggesting the Reformation and "Newton's laws" also suggesting the Scientific Revolution. Fixed in the next PR: "Spanish verbs" no longer suggests English Parts of speech (language aliases added). Revert: revert the PR.

## Language-plan wording
- 7 alias lines so language plans find language topics for lines like "Spanish verbs", "irregular verbs", "noun gender", "asking questions", "le futur", "avoir et etre" instead of English grammar or nothing. Multi-word on purpose. Revert: revert the PR.

## Short topic names (second alias bug and 30 short wordings)
- BUG: a topic's own name starting with "The" (for example "The nervous system", "The Progressive Era") never matched its bare form ("Nervous system"), because the pasted line's leading "the" is removed before matching. The earlier fix covered extra aliases only; `addCatalog` now does the same (shared helper `withoutThe`).
- A 270-line probe of typical short topic names across six subjects missed 33; after the fix and 29 specific short wordings it misses 6 (not tuned further: single common words like "money", "sound", "taxes", "fluids" stay out on purpose because they would attach to unrelated lines). Checked for leaks: across all 1,659 coverage lines the cross-subject suggestions went from 228 to 226 (three wrong ones removed). Revert: revert the PR.

## PWA offline fix (independent QA found offline-after-one-visit failed)
- sw.js now precaches index.html and the scripts/styles it references on install; cache writes use waitUntil; flag-off unregisters only this app's worker (app.js pwaInit). New test in tests/pwa.e2e.js (fails on old sw.js, passes now). Revert: flag `pwa` off, or revert the PR.

## Practice batch 7 (catalog/kb-practice-gaps3.js, 30 entries)
- Neuroscience (membrane potentials, synapses, senses, motor), biochemistry (proteins, lipids, nucleic acids, glucose/fat metabolism, bioenergetics), nutrition, bone and brain basics, 7 engineering topics, strategy/organization/operations/international business, medieval philosophy, philosophy of science, aesthetics, Louisiana Purchase. Independent fact check: no errors, 2 wording fixes applied. Revert: revert the PR (only adds content).

## Fresh sample h6 (tests/coverage/h6-fresh.txt, 173 lines, 14 college/AP courses)
- First score about 91% (16 misses), after 10 alias rows 97%+ on this sample, whole corpus 99.1%. Left unmapped on purpose (no matching catalog topic): contemporary world fiction, bankruptcy, food and water microbiology, the Sun. Revert: revert the PR (wording only).

## Practice batch 8 (catalog/kb-practice-gaps4.js, 17 entries)
- Medieval art, postwar art, architecture, jazz/modes, functional harmony, IUPAC naming, amines, Age of Revolutions, colonial Latin America, People's Republic of China, modern Middle East, first party system, landmark cases, population growth, 19th/20th century philosophy, entrepreneurship, literary theory. Independent fact check: one ambiguity fixed (added "In the 1790s"). Revert: revert the PR.

## Timer: untied running timer now follows Start (found by independent review of #154/#168)
- Pressing Start on a Today task while a timer ran with no topic left the timer untied, so the time was not logged to the topic. Now it is tied to that topic. Outdated code comment fixed. PWA fix #168 got an independent PASS (offline check mutation-tested). Revert: revert the PR.

## Fresh sample h7 (tests/coverage/h7-fresh.txt, 110 lines, 10 high school courses)
- First score about 90%, now 99.1% over the whole corpus after 11 alias rows. Left unmatched on purpose: "Substance abuse prevention" (no catalog topic; health topics are out of scope for hand-written content). Revert: revert the PR.

## Practice batch 9: language grammar basics (catalog/kb-practice-languages.js, 11 entries)
- Spanish (ser/estar, preterite/imperfect, por/para, reflexive, perfect), French (gender/articles, passé composé/imparfait), German cases, Mandarin pinyin/tones, Japanese scripts and particles. Independent fact check: no errors; 4 precision fixes applied. A human native-speaker check was not done. Revert: revert the PR.

## Practice batch 10 (catalog/kb-practice-gaps5.js, 9 entries)
- Reading skills, genres, American and British/world literature surveys, economic geography, engineering design process, units and significant figures, chemical engineering, civil basics. Independent fact check: one ambiguous question reworded ("SI base unit of mass"). Revert: revert the PR.

## Practice batch 11 (catalog/kb-practice-linguistics.js, 9 entries) and a formatting probe
- Linguistics (phonetics, morphology, syntax, semantics/pragmatics, acquisition, sociolinguistics, historical), Spanish object pronouns and gustar, German word order. Independent fact check: four wording precision fixes applied. No native-speaker check. Revert: revert the PR.
- Probe: 8 topics x 19 pasted-line formats ("Chapter 3:", "3.2", "Unit 4 -", bullets, caps, page ranges, "HW due Fri", "Test on", "Review"): 152/152 mapped to the right topic (146 by strict comparison, the 6 others returned the same topic in a different order). No change needed.

## Practice batch 12 (catalog/kb-practice-gaps6.js, 11 entries)
- 19th/20th-century Latin America, trade networks, comparative empires, historical thinking, American Revolution ideas, early modern Europe, world religions overview, applied ethics, professional writing, geography of health and food. All history topics now have built-in practice. Independent fact check: no errors; one neutral-wording tweak (Hinduism). Revert: revert the PR.

## Practice batch 13 (catalog/kb-practice-gaps7.js, 13 entries)
- Marketing promotion, distribution, business statistics, business communication, insurance, real estate, intro to law, geometric optics, numerical methods, combined loading, biochemistry for chemistry students, global art, 20th-century music. Independent fact check: one question reworded (fixed-rate mortgage). Left uncovered: investments/consolidated statements, acoustics, religion theory/sacred texts, most nursing/health topics, exam prep, remaining language grammar (French verbs/tenses/subjunctive, Spanish subjunctive, German past, Mandarin grammar, Japanese verbs). Revert: revert the PR.

## Practice batch 14 (catalog/kb-practice-gaps8.js, 11 entries)
- French verbs/future-conditional/subjunctive/negation, Spanish subjunctive and commands, German past and Konjunktiv, Mandarin grammar, Japanese verb forms, brain and cranial nerves, nitrogen metabolism, exercise physiology. Independent fact check: no problems found. No native-speaker check. Revert: revert the PR.

## Collapsed boxes: marker and spacing (found in the 8-theme desktop sweep, 624 screenshots, 0 layout problems)
- Dashboard "How it works" and "Add homework or an exam" boxes looked empty and the title sat 12px low (extra top padding, no disclosure marker). Under design2 they now show the same + / minus marker as topic sections and the title is centered. Borderless "Topic settings" link unchanged. Two tests in tests/design2.e2e.js (fail before, pass after). Revert: revert the PR, or `design2` flag off.

## Phone checkboxes and quick-task placeholder (found by an independent visual review of the other 12 themes, 624 screenshots, 0 layout problems)
- On phones the Settings checkboxes ("shared computer", "I am 18 or older", "Auto accent", "import adds plans", "clearing deletes all data") put the box on one line and the label text on the next, so it was unclear which box a label belonged to (the 18+ box gates account creation). Fixed (label no longer wraps). The Quick tasks placeholder was cut off as "...press En" in the narrow dashboard column; it now reads "Add a quick task" (Enter still works). Two tests in tests/personas.e2e.js. The placeholder test was first written wrongly (it measured with the default font, so it could never fail); an independent review caught it and it was fixed afterwards and verified to fail on the old text. Revert: revert the PR.
- Progress "Last 7 days" with no data now says "Nothing yet: finish a study session and the bars fill in." (test in personas A; revert the PR to undo).

## Practice batch 15 (catalog/kb-practice-gaps9.js, 8 entries)
- French y/en and relative pronouns, French pronunciation, Spanish family/food/travel vocabulary, acoustics, investments and consolidation, cognitive neuroscience, hormonal control of metabolism, controlling microbes. Independent fact check: no problems. (The first run failed the library check because a term was named "y": too short; renamed.) Revert: revert the PR.

## Fresh sample h8 (tests/coverage/h8-fresh.txt, 128 lines, 15 college courses) plus alias rows
- First score about 80% on the new lines (25 misses): thermodynamics, organic chemistry, philosophy intro, music theory, art history, statistics, geography. 21 alias rows added; whole corpus 99.0%. Still unmatched on purpose or by design: "What is philosophy?" (the matcher strips "what is" and a one-word alias would be too broad), "Structure and bonding" (organic), public speaking topics (no catalog topic), philosophy of religion, and the older leftovers. Revert: revert the PR (wording only).


### Flag-off smoke test and link tap targets (09:00 AM)
- Each of the 9 flags turned off one at a time (`?flag=<name>:off`), 390 px, full and empty data, every screen: no blank screens, no sideways scroll, no console errors. So every flag revert path works.
- Plain text links (Privacy policy, "Search YouTube for this topic", Khan Academy, CrashCourse) were 17 px tall on phones. `style.css` now adds tap padding on touch screens only (no layout shift). Revert: delete the last rule in `style.css`. Test in `tests/personas.e2e.js` (fails without the rule).

### Practice batch 16 (`catalog/kb-practice-gaps10.js`, 6 entries)
Public health and epidemiology, biomechanics, motor learning, sacred texts, religious studies theory, reproductive system. Fact-checked by an AI reviewer (two wording fixes applied), not a human teacher. Revert: delete the file and its script tag in index.html.

### Fresh sample h9 (`tests/coverage/h9-fresh.txt`, high school and intro courses, 94 lines)
Before aliases, 7 of the lines in the sample missed (Spanish clothing/weather, personal finance budgeting/car/renting, digestive organs). Added 3 alias rows in `catalog/z-aliases.js`. Corpus now 99.1% on 2,130 lines.

### Practice batch 17 (`catalog/kb-practice-gaps11.js`, 3 entries)
Neural development, neurological and psychiatric disorders, hemodynamic disorders. AI fact-check PASS, no human review. Descriptive only, no medical advice. Revert: delete the file and its script tag.
