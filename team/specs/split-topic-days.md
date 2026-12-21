# Spec: spread one topic over several days (approved by Kyle 2026-12-20, maximum 7 days)

Tier M. Flag `splitTopics`, on since 2026-12-20 (Kyle approved the screenshots). Cost: $0.

- **Objective:** a student can take 2 to 7 days for one topic, with the work shared evenly instead of all on the first day.
- **Deliverables:** a "Days for this topic" choice (1 to 7) on each topic in the plan editor and in the review step of a new plan; a schedule that follows it; tests; updated docs.
- **Out of scope:** more than 7 days, dragging single activities, a plan-wide "one topic every 2 days" pace, automatic splitting.

## What the student sees
1 day stays the default, so existing plans do not change. For 2 days at the default settings:

| Day | Work |
|---|---|
| 1 | Video, first half of practice |
| 2 | Second half of practice, vocabulary, review |

With 3 days: video; practice; vocabulary and review. With more days, practice is cut further, then vocabulary and review. Cards read "Photosynthesis, day 1 of 2". A topic counts as done only when every day's work is done.

## Rules
1. Activities keep their order. They are divided where the days come out closest in estimated minutes. The video is never cut. Practice is cut first; vocabulary and review only when there are more days than that allows. The smallest piece is 5 minutes and total time does not change. A topic with too little work uses fewer days, with a message.
2. The days are study days in a row. Days off and the study calendar are respected.
3. Each day of a split topic counts as one topic toward "Topics per day" and toward the pace needed for the test date.
4. If the plan would run past the test date, a message says so and suggests fewer days. Nothing is shortened without asking.
5. With the study calendar, each part must fit that day's hours. This also fixes a topic that is longer than a short day.
6. Moving the topic moves its unfinished parts together and keeps their spacing. Today a move puts them all on one day.
7. Changing the number of days later keeps finished work, recorded time and saved videos. A topic already started on an earlier day keeps its days.

## Data
Optional `topicMeta[topic].days` (2 to 7; missing means 1). Blocks of a split topic get `sd`; cut activities also get `part` and `parts`. No migration. Turning the flag off stops new splits; plans already split keep their blocks until the plan is saved again.

## Risks
- `keepProgress` matches blocks by activity and topic, so two practice halves could swap progress. They must also match on `part`.
- `moveTopicEx` merges duplicate activities of a topic on one day, which would delete half of the practice. It must treat parts as different.
- `generateSchedule` treats a topic with a past video as started and only keeps its old dates. Missed parts must still show as overdue.
- The Mastery lock, recall (counted from a topic's first day), calendar export and account sync need checks with split topics.

## Acceptance check
- Flag off, or every topic at 1 day: schedules identical to the version before.
- 2 to 7 days: right days, right order, no lost or repeated activity, day totals as even as rule 1 allows.
- Done work, time and videos survive changing 2 to 1, 1 to 3, and moving a half-finished topic.
- Test date, days off, study calendar and Mastery lock each tested with a split topic.
- 390px phone and tablet checks, the full test run, and an independent QA pass. It changes saved schedules, so Kyle approves the release.

## Answers from Kyle
1. Where the choice goes: next to each topic, as proposed.
2. Maximum: 7 days.
