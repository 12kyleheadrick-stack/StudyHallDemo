---
name: pre-pr-check
description: Run all StudyHall tests and the deploy-file check before opening or merging a PR.
---
1. `NODE_PATH=$(npm root -g) node tests/e2e.js index.html` (expect 0 failed).
2. `NODE_PATH=$(npm root -g) node tests/kb-integrity.js index.html`.
3. `node tests/proxy.test.mjs`.
4. If a new runtime file was added, confirm `.github/workflows/deploy.yml` copies it.
5. If behavior changed, update PROJECT_CONTEXT.md and the matching root doc (SYSTEM_ARCHITECTURE.md etc.).
6. Re-run only failing checks while fixing. Report exact counts, not "tests pass".
