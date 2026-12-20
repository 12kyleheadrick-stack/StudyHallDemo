# Spec: spread one topic over several days (proposed, needs Kyle's approval)

Tier M. Flag `splitTopics`, default off until Kyle approves screenshots. Cost: $0.

- **Objective:** a student can take 2 or 3 days for one topic, with the work shared evenly instead of all on the first day.
- **Deliverables:** a "Days for this topic" choice (1, 2 or 3) on each topic in the plan editor; a schedule that follows it; tests; updated docs.
- **Out of scope:** more than 3 days, dragging single activities, a plan-wide "one topic every 2 days" pace, automatic splitting.

## What the student sees
1 day stays the default, so existing plans do not change. For 2 days at the default settings:

| Day | Work |
|---|---|
| 1 | Video, first half of practice |
| 2 | Second half of practice, vocabulary, review |

With 3 days: video; practice; vocabulary and review. Cards read "Photosynthesis, day 1 of 2". A topic counts as done only when every day's work is done.

## Rules
1. Activities keep their order. They are divided where the days come out closest in estimated minutes. Only practice may be cut in two. Total time changes only by rounding to 5 minutes.
2. The days are study days in a row. Days off and the study calendar are respected.
3. Each day of a split topic counts as one topic toward "Topics per day" and toward the pace needed for the test date.
4. If the plan would run past the test date, a message says so and suggests fewer days. Nothing is shortened without asking.
5. With the study calendar, each part must fit that day's hours. This also fixes a topic that is longer than a short day.
6. Moving the topic moves its unfinished parts together and keeps their spacing. Today a move puts them all on one day.
7. Changing the number of days later keeps finished work, recorded time and saved videos.

## Data
Optional `topicMeta[topic].days` (2 or 3; missing means 1). Practice halves get optional `part` and `parts` on the schedule block. No migration. Turning the flag off stops new splits; plans already split keep their blocks until the plan is saved again.

## Risks
- `keepProgress` matches blocks by activity and topic, so two practice halves could swap progress. They must also match on `part`.
- `moveTopicEx` merges duplicate activities of a topic on one day, which would delete half of the practice. It must treat parts as different.
- `generateSchedule` treats a topic with a past video as started and only keeps its old dates. Missed parts must still show as overdue.
- The Mastery lock, recall (counted from a topic's first day), calendar export and account sync need checks with split topics.

## Acceptance check
- Flag off, or every topic at 1 day: schedules identical to the version before.
- 2 and 3 days: right days, right order, no lost or repeated activity, day totals as even as rule 1 allows.
- Done work, time and videos survive changing 2 to 1, 1 to 3, and moving a half-finished topic.
- Test date, days off, study calendar and Mastery lock each tested with a split topic.
- 390px phone and tablet checks, the full test run, and an independent QA pass. It changes saved schedules, so Kyle approves the release.

## Questions for Kyle
1. Where should the choice be? Assumed: next to each topic in the plan editor.
2. Is 3 days enough as the maximum? Assumed: yes.
