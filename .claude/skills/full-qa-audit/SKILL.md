---
name: full-qa-audit
description: Run Kyle's full-stack QA audit (visual, functional, accessibility, security, code) on StudyMeadow, fix findings, verify, and write the dated report in qa/reports/.
---
# Full QA audit (StudyMeadow)

Kyle's standard: production quality, not "it runs". Test data only, never real accounts or production data. $0. No new runtime dependencies. Do not weaken or skip a test to get green. If something cannot be tested (live Firebase sign-in, real Worker outage), write it under Limitations; never mark it passed.

## Before you start
1. Read `CLAUDE.md`, `PROJECT_CONTEXT.md`, `DECISIONS.md`, the previous report in `qa/reports/` and `qa/README.md`. Run `git status`; leave unrelated work alone.
2. Give Kyle a time estimate (first run 4-8 hours across sessions, later runs 1-2 hours). Do not auto-start; Kyle says go.
3. Work on a branch. One PR per group of related findings, merge when `tests/run-all.js` is green (standing rule). Ask first for data migrations, removed features, saved-data changes or design-direction changes.

## Round 1: gather evidence (read-only; specialists report, one thread edits)
Run the automated sweeps first, then the specialists on what they found.
- Existing checks: `NODE_PATH=$(npm root -g) node tests/run-all.js index.html`.
- Screenshot sweep: `node qa/sweep.js` (views x 20 themes x light/dark x 5 sizes x empty/full data) into `/tmp/qa-shots/<date>/before`. Look at the images, do not just count them.
- Accessibility: `node tests/a11y.e2e.js index.html` (axe-core, test-only).
- Personas and edge cases: `node tests/personas.e2e.js index.html` and `node tests/edge.e2e.js index.html`.
- Specialists (use only if their area has findings; they advise, one thread applies fixes): `ux-engineer` (usability, a11y, selected-tab states), `security-reliability-engineer` (CSP, escaping, import, storage), `system-architect` (duplication, state, scheduling), `ai-quality-evaluator` (library content), and a visual QA pass over the screenshots. `qa-reviewer` is the independent reviewer after fixes.

## Screen checklist (check every item in every theme, light and dark, 5 sizes)
Views: dashboard, plan (Schedule tab, Edit plan, add/intake), subject, topic, progress, flash (flashcards, practice), settings, accounts dialogs, backup/import, mastery lock prompts, move-topic.
Per screen: selected tab/underline visible in both tones; hover/focus/pressed/disabled states; buttons and secondary buttons; inputs and placeholders; borders and dividers; cards, menus, dialogs; text contrast (AA); icons; surface hierarchy; scrollbars; alignment and spacing (a few px off, radii, heights); typography and wrapping/truncation; empty states; error messages; no horizontal scroll at 320 px; touch targets 44 px on phones; no layout shift on interaction.
Functional: every nav item, button, link, toggle, dropdown, modal, form; import/export; settings persist after reload; create/edit/delete with recovery; keyboard (Tab order, Esc closes dialogs, visible focus); reduced-motion.
Code: duplication, dead code, fragile conditions, unhandled promises, race conditions, data validation, escaping of user text (`esc()`), CSP intact.

## Round 2: fix
Classify: Critical (security, data loss, broken core), High (major failure), Medium (noticeable UI/usability/edge), Low (polish). Fix defects before cosmetics, but fix Low too. Per fix: root cause, smallest robust change, check other themes/sizes for shared UI, add a test that fails before and passes after, verify in a real browser, run the failing check again. No CSS patches that hide a symptom. Shared UI problems get a shared fix, not per-theme exceptions. New visual work behind a flag unless it is a plain bug fix.

## Round 3: repeat
Re-run the sweeps (`after` folder), diff against `before`, run `qa-reviewer` on the diff and running result. Repeat until no meaningful finding is left or the rest is documented as blocked.

## Finish
- Write `qa/reports/YYYY-MM-DD.md` from `qa/REPORT_TEMPLATE.md` (Kyle's 14 points; every finding marked verified fixed, fixed but not fully verified, or open; every claim backed by a test name or screenshot path).
- Raise `tests/baseline.json` for new tests. Update `PROJECT_CONTEXT.md` and the living docs if behavior changed; log decisions in `DECISIONS.md`.
- Tell Kyle in a few lines: condition before, counts by severity, what was fixed, what is open, rollback (revert the PRs).
