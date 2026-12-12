# YouTube API — Better Search System

## Two ways it works

### 1. In the browser (instant)
- Settings → YouTube API — paste a YouTube Data API v3 key → Save key → Test key
- Key is stored in localStorage only, never in the repo.
- When a key is saved, the app searches YouTube for each topic:
  - Preferred channels first, in your priority order (Settings → Preferred YouTubers)
  - Then a general search for the same topic
  - Exact-topic filter: title must share a keyword with the topic, or be from a preferred channel
  - Takes max 3 per topic, deduped
  - No fake IDs, no cross-topic fallback, no video shown unless verified
- Without a key: topics show "Practice-only" + a field to paste a verified watch link.
  Paste a link → app verifies it via YouTube oEmbed → only then it is saved.

### 2. Weekly scanner (GitHub Action, for everyone)
- Workflow: `.github/workflows/video-scanner.yml` — runs Mondays 09:00 UTC, or manually via Actions → Run workflow
- Script: `scripts/scan-videos.mjs` — same rules as the browser search
- Input: `public/topics.json` — edit this list to add topics to scan
- Output: `public/videos.json` — committed back to the repo, served to all visitors

### Setup for the scanner
1. Google Cloud Console → Create project → Enable **YouTube Data API v3** → Credentials → Create API Key
2. GitHub repo → Settings → Secrets and variables → Actions → New repository secret
   - Name: `YT_API_KEY`
   - Value: your API key
3. Actions → Weekly YouTube Video Scan → Run workflow → check `public/videos.json` updated

### Quota
YouTube Data API v3 default quota is 10,000 units/day. One search = 100 units. Scanning 7 topics × ~5 queries = ~3,500 units — fits in one weekly run.

### Files
- `videos.js` — `searchYouTube()`, `addVerifiedVideo()`, `loadVideosJson()`
- `public/videos.json` — starts as `{}` (empty — no fake videos)
- `public/topics.json` — topics the scanner checks
