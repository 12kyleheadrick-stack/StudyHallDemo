# Smart Study Planner — GitHub Pages (Base Build)

Base website. No prefilled data, no personal info, no color setting by default.
Starts on white (#FFFFFF). No confidence cards.

## What is included — checklist vs. the preview

- [x] Dashboard: overall progress, Subjects list, Add Subject / Add Plan, empty state
- [x] Planner side panel: week nav, Today / Tomorrow-Up Next, Quick Add, planned vs done, Collapse
- [x] View Schedule: title, Edit/Delete, progress, Stopwatch (Pause / Take a break / Reset / Break length), Logged today
- [x] Tabs: Schedule / Flashcards / Quizzes
- [x] Weeks: Today, prev/next, Week label, Days pills Mon-Sun, Load earlier weeks
- [x] Week divider, Day cards, Rest day, Task rows (Watch / Practice / Review, minutes, Start, Practice, checkbox)
- [x] Edit Plan: Plan name, Mode, End date, Difficulty, Prompt, Topics comma-separated + Add topics, topic list with "You typed:", Preferred Channels, Materials one box
- [x] Materials: drag & drop, file input, website link title+URL, files under 4 MB downloadable, larger name-only
- [x] Settings: Availability hours per day (0 = rest day), Themes, Preferred YouTubers (add/remove/reorder), Data (Export / Prepare import / Import JSON / Clear all)
- [x] Themes: RGB sliders, hex input, Apply color + hours, Auto accent for readability, presets (White/Dark/Mint/Blue/Yellow/Black), starts white
- [x] Flashcards: per-topic, click to flip
- [x] Quizzes / Practice: 5 questions per topic, different numbers every day (seeded by topic + date), harder topics get harder questions, Check answers
- [x] Stopwatch, Quick Add, Export/Import, Clear all
- [x] Topic cleaning: messy input like "evaluating with messy inputs" -> "Evaluating Functions", "fraction/exponent manipulation" -> "Working with Fractions", etc.
- [x] YouTube API better search (see VIDEO_SCANNER_README.md)
- [x] Confidence cards: REMOVED — no confidence check-in anywhere

## Deploy

This is a static site — no npm, no Vite build, so it cannot fail on `npm ci` / `tsc`.

1. Create a new repo on GitHub (e.g. `TheStudyHall`) — do NOT add a README in GitHub, leave it empty.
2. Upload ALL files in this folder to the repo (drag the whole folder, or use GitHub Desktop / git).
   Keep the structure: `index.html`, `style.css`, `app.js`, `videos.js`, `public/videos.json`, `.github/workflows/deploy.yml`
3. Go to repo → Settings → Pages → Source: **GitHub Actions**
4. Go to Actions → wait for **Deploy to GitHub Pages** to turn green (~30s)
5. Open `https://<your-username>.github.io/TheStudyHall/`

If you see an old 404 / old site: hard refresh `Ctrl + Shift + R`, and make sure Pages Source is GitHub Actions, not Deploy from a branch.

## Local test

Just open `index.html` in a browser (or `npx serve .` / `python -m http.server`). Data saves to localStorage.

## Data

All data lives in the browser (localStorage key `studyPlannerV2`). Export in Settings to back up.
