# Spec: days fill themselves (flag `autoDays`)

Tier M. Requested by Kyle on 2026-12-24. Cost: $0. The flag stays off until Kyle has approved phone and desktop screenshots.

- **Objective:** a student first agrees on the topics, then says when they can study, and only then gets days. There is no "topics per day" to choose: days fill from the work, and longer and harder topics get more time.
- **Out of scope:** the Premium reader's own grouping (Premium thread), changing any saved plan on load, an hours-per-day setting beyond the study calendar.

## What the student sees
1. **New plan (step 1 of 3):** subject, topics, files, links, class details, learning goal. No dates.
2. **Review your topics (step 2 of 3):** one flat list. No modules, weeks, days or schedule preview.
3. **Set up your schedule (step 3 of 3):** test date, study days, exact days and hours, how hard each topic is (a guess the student can change), more options. "Build my schedule" then makes the days.

## Rules for filling days
1. A normal study day holds one normal topic, about 1 hour (`autoBase`). A topic with more work than that gets more days, up to 7, divided as in `splitTopics`. An easy topic has a shorter day.
2. In these plans a hard topic gets 1.5 times the practice and review time (1.25 in other plans).
3. With a test date the day grows only as much as needed for everything to fit before the review day. Short topics then share a day.
4. With days and hours picked in the study calendar, those hours decide. A topic longer than a day is divided.
5. Plan order, High and Low priority, the Mastery lock, days off and the review day work as before.
6. The guess: Hard when the catalog puts a topic at least one course level above the middle of the plan, or when its name joins two or more known topics. Easy when at least one level below. Everything else is Normal.

## Saved plans
- No migration, and nothing runs on load. New plans get the optional field `autoFill: true`.
- A plan without it keeps its own number of topics per day. Edit plan shows a tick box, "Fill my days automatically", unticked. Only ticking it and saving gives the unfinished topics new days. Finished work, study time and answers stay.
- Saving an automatic plan without changing anything that affects the schedule leaves every day as it is (`fillKey`).
- A change that affects the schedule, such as another difficulty on a topic page, plans the unfinished topics again at the next save. As today, that also undoes moves made by hand.
- A topic that is in progress is not divided again to make room. If its days no longer fit before the test, its parts share days.
- Rollback: set the flag to false. Plans keep the days they have. An automatic plan is then planned at 1 topic a day the next time it is saved; answers, time and finished work stay.

## Acceptance check
`tests/autodays.e2e.js`: no minutes lost, order kept, nothing on the review day or after the test when it can fit, days off and picked days respected, saving again changes nothing, finished work and time never lost, old plans unchanged with the flag on, and the three steps on desktop and a 390px phone.
