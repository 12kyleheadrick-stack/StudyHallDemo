---
name: pre-pr-check
description: Run all StudyMeadow tests and the deploy-file check before opening or merging a PR.
---
0. `git status` first: note uncommitted work that is not yours and leave it alone.
1. `NODE_PATH=$(npm root -g) node tests/run-all.js index.html` runs e2e, library and proxy checks and compares counts with `tests/baseline.json` (exit 0 required). While fixing, re-run only the failing script.
2. If you added tests or library entries, raise the numbers in `tests/baseline.json`. Never lower them without Kyle's approval.
3. Check affected areas by hand if the change is visual (screenshots at 390px and desktop).
4. If a new runtime file was added, confirm it is in the list in `hosting/stage.js`.
5. If behavior changed, update PROJECT_CONTEXT.md and the matching root doc (SYSTEM_ARCHITECTURE.md etc.).
6. Re-run only failing checks while fixing. Report exact counts, not "tests pass".
