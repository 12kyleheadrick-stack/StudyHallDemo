# QA audit system

A repeatable full audit of StudyHall. Playbook: `.claude/skills/full-qa-audit/SKILL.md` (say "run full-qa-audit"). Reports: `qa/reports/YYYY-MM-DD.md`, format in `qa/REPORT_TEMPLATE.md`.

Cheap parts that run on every PR (free): the normal suites plus accessibility (axe-core, tests only), personas and edge-case tests. The screenshot sweep and the full audit are run on demand or weekly.

Test data only. Never real accounts, never production data. Things that cannot be tested here are listed under Limitations in each report.
