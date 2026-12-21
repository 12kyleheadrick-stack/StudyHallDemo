# Develop Meadow Guide in Cursor

From the project root in Cursor's terminal run `node qa/guide-preview.js`.
This uses Playwright from the project environment or the sibling MeadowTools folder.
It opens an offline Chromium window with a temporary profile and a sample Algebra plan.
Closing the window discards the profile. Your source edits stay on disk.

1. In Cursor, find `mountMeadowGuide` in `app.js`. The first list defines each shortcut's label, target and search synonyms. The styles start at `.meadow-guide` in `style.css`.
2. Try adding the synonym `grades` to Progress. Save, refresh the preview, open Meadow Guide and type `grades`. Enter should highlight Progress. A second Enter opens it. Remove the synonym if you were just practicing.
3. Run `node qa/guide-preview.js --empty` for a first visit or `node qa/guide-preview.js --off` for the original dashboard. Use separate terminals to compare windows.
4. Run the checks below in PowerShell on Kyle's machine. Check your diff for unrelated work before preparing a PR. The approved preview stays off by default.

```powershell
$env:NODE_PATH = "C:\workspace\MeadowTools\node_modules"
$env:PLAYWRIGHT_BROWSERS_PATH = "C:\workspace\MeadowTools\browsers"
node tests/dashboard.e2e.js index.html
node tests/run-all.js index.html
```

Use Tab to reach the guide, Enter to expand it, then Tab into search. Type `flashcards` and press Enter. Review cards should have a visible outline while the dashboard stays open.

The guide counts all six shortcuts and How it works. A first visit offers three shortcuts. Creating a plan makes Today, Quick tasks and Review cards available. When How it works comes last, close the section or the guide to finish. To reset progress, close the preview and start it again or run `localStorage.removeItem('studyMeadow_guide')` in the preview console and refresh.
