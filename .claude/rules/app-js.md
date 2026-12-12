---
paths: ["app.js", "index.html", "style.css"]
---
- No inline handlers or inline scripts (CSP `script-src 'self'`). Templates may write `onclick="fn('a')"`; `hx()` converts them. Max three arguments.
- Escape every dynamic value with `esc()` (HTML) or `jsq()` (inside handler strings).
- Never change a saved-data shape; add a migration in `normalizeState()`/`migrateTopics()`.
- Keep estimated, scheduled and actual time separate. Do not invent vocabulary for topics outside `KB`.
- Change in `index.html` to the proxy URL must update `connect-src` too (tests/proxy.test.mjs checks).
