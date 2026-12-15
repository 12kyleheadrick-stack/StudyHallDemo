# Spec: G3 Study days / days off per plan (proposed, needs Kyle's approval)

Tier M. Flag `studyDays`, default off. Estimate: about 2-3 hours, 60k-80k tokens (an estimate, not a measurement). Could be split in two PRs: (a) helper, generateSchedule, editor; (b) move and recall.

## Goal
A plan can skip chosen weekdays (for example no Saturday). Topics are placed only on study days, end-date math counts only study days, and the app says so when the pace rises.

## Change list (app.js unless noted)
- New optional `subject.offDays` (weekday numbers 0-6, 0 = Sunday). Absent or empty means today's behavior exactly. No migration; rollback is the flag default.
- Helpers `studyDay(s,iso)`, `nextStudyDay`, `studyDaysBetween` (weekday read at noon UTC like `daysBetween`). If all 7 days are off, treat as none and block saving in the editor.
- `generateSchedule`: count and placement loops skip off days (skips must not consume the guard); pace note says "study days only".
- `moveTopicEx`: later-moves shift by study days and never land on an off day; an explicit move to an off day is refused with a message ("That is one of your days off. Pick a study day."). Earlier-move and Mastery-lock rules unchanged.
- `recallFor` / `recallGaps`: gaps counted in study days when offDays is set; no recall box on an off day.
- `savePlan` and the plan editor: a "Study days" row of 7 checkboxes, shown only when the flag is on. Takes effect when the plan is saved.
- Done and past blocks never move; started topics keep their future dates even if those fall on an off day.
- Check `sync.js` merge carries the new optional field.

## Tests (new tests/studydays.e2e.js, baseline raised)
Flag off or empty offDays gives deep-equal schedules on 3 fixtures; no Saturday blocks over 4 weeks; end-date pace from study days with a note; all-7-off refused; done/started untouched; move shifts by study days and refuses off days; recall on off days; existing move/recall tests unchanged; editor keyboard use and persistence; full run-all.

## Risks
Move and recall regressions at off-day edges; weekly-varying availability not covered; overlap with the unfinished `countdown` flag (calendar days).

## Questions for Kyle
1. Re-flow unfinished, not-yet-started future blocks when a plan is saved with new days off (assumed yes, started topics keep dates)?
2. Moving a topic onto an off day: refuse (assumed) or allow as a one-off?
3. Per plan only (assumed), or also a default for new plans?
