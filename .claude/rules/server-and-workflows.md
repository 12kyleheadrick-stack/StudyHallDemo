---
paths: ["server/**", "wrangler.toml", ".github/workflows/**"]
---
- Secrets only as Worker secrets or GitHub secrets. Never in the repo, logs or chat.
- Changing server/ does not deploy it; a Worker deploy is a production change that needs Kyle's approval.
- Workflows: least-privilege `permissions`, never deploy from tests, simtest only reads the app.
- New runtime files must be added to the list in `hosting/stage.js`.
