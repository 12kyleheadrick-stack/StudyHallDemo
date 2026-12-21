# Premium Student Screens Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the student side of StudyMeadow Premium behind the flag `premiumPay`, which stays off.

**Architecture:** A pure file, `premium-state.js`, decides whether Premium plans are open. `premium-pay.js` asks the server, remembers its last answer and draws the Settings card and dialogs. `app.js` has one function, `planPaused(s)`, that every plan-changing action checks. The only change to saved plans is one optional field.

**Tech Stack:** Plain browser JavaScript, no build step. Playwright and Node for tests.

**Spec:** `docs/superpowers/specs/2026-12-19-premium-payments-design.md` (sections 4, 7.2, 7.9, 8 and 11)

**Status:** December 21, 2026. Kyle has not applied for Managed Payments yet. He chose to build now, with the parts that depend on Stripe last. If Stripe refuses, Task 5 is the part to redo.

## Order and approvals

| PR | What | Changes the live site? | Kyle |
|---|---|---|---|
| 1 | Mark on plans made with Premium | Sync and two-tab code keeps the mark. No existing plan is marked | **Yes needed before merge** |
| 2 | Pause rules and offline rules | No, flag off | Told in one line |
| 3 | Trial popup, Settings card, view-only screens, trial reminder | No, flags off | Screenshots before students see it |
| 4 | Account deletion turns off renewal first | **Yes, for every account** | **Yes needed before merge** |
| 5 | Buying, return from Stripe, Change card | No, flag off | Screenshots before students see it |

Each PR gets an independent QA review before merge.

## Global Constraints

- `premiumPay` defaults to `false` and does nothing unless `aiPlans` and `accounts` are on too. Turning it off reopens every plan.
- Saved plans get one new optional field: `premium: {at: <milliseconds>}`. Existing plans are never marked, and an unmarked plan can never become marked.
- A malformed mark is ignored, which leaves the plan open.
- Trial: 7 days, 3 plans, no card. Then $4.99 a month plus tax where it applies, 20 plans a month.
- Offline: renewing members stay open 7 days past the paid date. Trials and cancelled plans pause on their known end date.
- The return address from Stripe never turns Premium on.
- The app opens only `https` addresses on `stripe.com` or its subdomains.
- No inline handlers, at most three handler arguments, no CSP change.
- A new runtime file goes in `index.html` (before `app.js`) and in the copy step of `.github/workflows/deploy.yml`.
- Counts in `tests/baseline.json` never go down. New suites are added to `tests/run-all.js` and the baseline.
- Screens are checked at 390px, 820px and 1280px, with keyboard and axe.
- Test accounts and plans are made up. No live server deploy, no flag turned on, no real charge.

## Review Focus

1. The device clock is wrong: a paying member whose clock is 10 days fast stays open right after the server says so. (Task 2)
2. The plan pauses while its editor, a quiz or the timer is open: nothing typed or earned is written after the pause, and earlier time is saved. (Task 2)
3. A file is dropped anywhere on the page while a paused plan is open or is the last plan: the file is not added to it. (Task 2)
4. The student adds Premium topics from the edit screen of a free plan: the free plan stays byte for byte the same. (Task 1)
5. Signing out, or signing in to another account, while a server answer is on its way: the late answer is dropped. (Task 2)

---

### Task 1 (PR 1): The mark on plans made with Premium

**Files:** Modify `sync.js`, `app.js` (`tabMerge`), `intake.js` (Premium topics near line 976), `intake-ui.js` (`startReview`, `ikBuild`), `premium.js` (`gate`), `DECISIONS.md`, `PROJECT_CONTEXT.md`. Test `tests/sync.test.js`, `tests/premium.e2e.js`.

**Interfaces produced:**
- `StudyHallSync.premiumMark(s) -> {at:number}|null`. Valid only if `premium` is a plain object and `at` is a finite number above 0.
- `StudyHallSync.keepMarks(out, a, b) -> array`. Returns `out` with the earliest valid mark found for each plan id in `a` or `b`. Never changes its inputs.
- Review items from a Premium reading carry `premium: 1`. A topic the student typed that Premium also found does not.

- [ ] Write failing tests in `tests/sync.test.js`: a mark on only one side survives when both sides changed, whichever side wins; when only the unmarked side changed since the base; with no base. Two marks keep the earlier `at`. `{at:'x'}`, `[]`, `true` and `{at:-1}` give `null`. Unmarked plans merge exactly as before.
- [ ] Write failing tests in `tests/premium.e2e.js`:
  - A plan built with a selected Premium topic has `premium.at`. One built with every Premium topic unticked, with typed topics only, or with the free reader has no `premium` key.
  - The mark is there after renaming every Premium topic in the review, and after reload plus "Resume review".
  - It survives an edit, export then import, an account sync and a second open tab.
  - From the edit screen of a free plan, the dialog says a separate plan will be made before any `/ai/plan` call. After building there are two plans, the new one is marked, and the old one's JSON is unchanged.
  - From the edit screen of a marked plan, the topics join that plan.
  - A saved state from today loads with identical `subjects`.
- [ ] Run `node tests/sync.test.js` and `node tests/premium.e2e.js index.html`. The new checks fail.
- [ ] Implement. `merge()` and `tabMerge()` pass their plan lists through `keepMarks`. `ikBuild` sets the mark only on a new plan with an included `premium` item. For an unmarked plan in edit mode, `startReview` turns the draft into a new one named `<plan name> (Premium)`, with no topics, materials or topic days from the old plan. This follows `aiPlans`, not `premiumPay`, so a free plan can never be marked.
- [ ] Dialog text: "Premium will make a separate plan called “Biology 101 (Premium)”. “Biology 101” stays as it is. Changes you have not saved there are not kept."
- [ ] `DECISIONS.md`: change the last line of "2026-12-21 - Payment server speed" to say Kyle approved it and the live server was updated on December 21 (version 437a0e09-2de5-4756-a7bf-8bdf178f2f1c, rollback b7da3385-d7b2-4944-8ea5-1710bd99d44e). Record Kyle's choice to build before Stripe's approval, and the task in the team ledger.
- [ ] Run both suites and `node tests/run-all.js index.html`, raise the baseline, commit, open the PR, get the QA review, then ask Kyle before merging.

### Task 2 (PR 2): Pause and offline rules

**Files:** Create `premium-state.js`, `premium-pay.js`, `tests/premium-state.test.js`, `tests/premium-pay.e2e.js`. Modify `app.js`, `mastery.js`, `accounts.js`, `intake-ui.js` (`ikBuild`), `server/premium.js` (`op_premium` also returns `now: a.now`), `index.html`, `deploy.yml`, `tests/run-all.js`.

**Interfaces produced:**
- `StudyMeadowPremiumState.decide({signedIn, answer, firstFail, now}) -> {open, reason, until}`. `reason` is `''`, `'signin'`, `'ended'` or `'connect'`. `until` is the next time the result can change, or 0.
- `answer` is the server's status plus `at`, the device time it arrived. The server's `now` corrects a wrong clock.
- `StudyHallPay`: `on()`, `open()`, `answer()`, `check(why) -> Promise`, `accountChanged()`.
- `planPaused(s) -> boolean` and `refusePaused(s) -> boolean` in `app.js`. The second also shows the shared message.
- `StudyHallAccounts.uid()` and `.store()`. The answer is kept at `studyHallDemo_premium_<uid>`.

- [ ] Write failing tests for `decide`, one per row of design 8.2: `plansOpen` true and false; trial and cancelled just before and at `until`; renewing just before and at `graceUntil`; "open because buying is paused" at 7 days; never answered at 7 days from `firstFail`; not signed in. Also a clock 10 days fast and 10 days slow with a fresh answer, a month end, and a damaged stored answer (treated as never answered).
- [ ] Write the failing browser test "press everything": a paused, marked plan with a split topic, practice, cards, notes, files, missed questions and overdue work. Click every control on the dashboard, plan tabs, topic page, flashcards, Settings and timer menu, then call each guarded function directly. The plan's JSON must not change. Then the server says open, and the same actions work.
- [ ] Write failing tests for: the same plan unmarked, and with `premiumPay` off, is never paused; reading, export, calendar export, import and delete still work; assignments and quick tasks linked to a paused plan still work; Review Focus 2, 3 and 5; Mastery video progress and parent approval do not write to a paused plan.
- [ ] Implement `planPaused` and put `if(refusePaused(s))return` first in each action that changes a plan:
  - Editing: `goEdit`, `editPace`, `savePlan` (edit), `ikBuild` (edit), `saveMeta`
  - Topics: `toggleTopic`, `toggleTopicDay`, `toggleAssign`, `setStage`, `toggleRecall`, `clearMissed`
  - Moving: `showMove`, `moveTopicEx`, `spreadPlan`, `moveAllToToday`
  - Practice: `startPractice`, `newSet`, `retryPractice`, `checkQ`, `startQuiz`, `checkQuiz`, and the own-question check if it exists
  - Cards and files: `addCard`, `cardGrade`, `delCard`, `generateMoreVocab`, `handleFiles` into a plan, `addMaterialNameSubject`, `addWebsiteLinkSubject`, `removeMaterialSubject`
  - Video and timer: `chooseVideo`, `loadVideos` (no search and no automatic swap), `startTopicTimer`, `mlApprove`, Mastery `credit`
  - `setDay`, `gotoDay` and `toggleDay` keep working but do not store the opened day on a paused plan.
- [ ] Leave out paused plans in `dayTopics`, `overdueTopics` without a plan, dashboard recall, "Up next", due-card counts and the "All plans" card deck. Data migrations, sync and import keep running on them.
- [ ] Timer: when its plan pauses, save the time up to the pause, stop, and say "Your timer stopped because this plan is now view only. Your time was saved." Starting it later runs without a plan.
- [ ] Check with the server when signed in and: the app opens, it returns to the screen after an hour, Settings opens, a payment finishes, or a known end time passes. Never while drawing. A shared-computer sign-out removes the stored answer.
- [ ] Run the new suites, `node tests/premium.test.mjs`, `node tests/billing.test.mjs` and the full run. Raise the baseline, commit, PR, QA review, merge.

### Task 3 (PR 3): Trial, Settings card and view-only screens

**Files:** Modify `premium.js`, `premium-pay.js`, `app.js`, `style.css`, `PREMIUM_LAUNCH.md`. Test `tests/premium.e2e.js`, `tests/premium-pay.e2e.js`.

**Interfaces consumed:** `StudyHallPay`, `planPaused`. **Produced:** `StudyHallPay.card() -> html`, `StudyHallPay.buy()` (until Task 5 it says "Buying is not open yet").

- [ ] Write failing tests for the trial popup using the exact words in design section 4, with the end date worked out from today. No text in the app offers a free month or 20 trial plans. "Your free Premium month has ended" becomes "Your Premium has ended." and "already used its free month" becomes "already used its free trial." A trial at its limit says "all 3 plans in your trial".
- [ ] Write failing tests for the Settings card, one per row of the design table, plus: signed out, email not confirmed, payment processing, server not reachable (shows the last answer and says so), and the owner account.
- [ ] Cancel asks once and names the date and the number of plans that become view only. During the 7 extra days it says Premium ends right away. Test both, and test that a failed cancel says nothing was changed.
- [ ] Paused plan: "View only" beside its name on the dashboard, plan and topic pages, with the design's text and two buttons. Signed out: "Sign in to use Premium". Offline too long: "Connect to the internet so we can check your Premium." Controls that are off are hidden, and notes stay readable.
- [ ] The edit screen of a marked plan says "This plan was made with Premium. Topics you add here become view only with it."
- [ ] Dashboard: one line during the last 48 hours of a trial, "Your Premium trial ends on December 26."
- [ ] Run suites, take screenshots of every state at the three sizes, raise the baseline, commit, PR, QA review, merge, show Kyle the screenshots.

### Task 4 (PR 4): Deleting an account

**Files:** Modify `accounts.js`, `PROJECT_CONTEXT.md`. Test `tests/accounts.e2e.js`.

- [ ] Write failing tests: the calls happen in the order cancel, cloud plans, sign-in, leave. If cancel fails, times out after 20 seconds or is refused, **nothing is deleted** and the message says to try again or email us. `{nothing:true}` continues. If cloud or sign-in deletion fails, `leave` is not called. If `leave` fails, the account is still reported as deleted. All of this runs with the flags off.
- [ ] Implement `POST /premium/cancel` before the deletion and `POST /premium/leave` after it, using the token taken before the sign-in was deleted. Remove the stored Premium answer.
- [ ] With `premiumPay` on, the confirmation adds "Paid time that is left is lost, and plans made with Premium on this device become view only."
- [ ] Confirm the live server answers a cancel request without a Stripe key as "nothing to cancel" (`tests/billing.test.mjs`), because this goes live for every account.
- [ ] Run suites, raise the baseline, commit, PR, QA review, then ask Kyle before merging.

### Task 5 (PR 5): Buying, coming back and Change card

**Files:** Modify `premium-pay.js`, `app.js` (start-up), `style.css`, `PREMIUM_LAUNCH.md`. Test `tests/premium-pay.e2e.js`.

- [ ] Write failing tests for the buying screen with the exact words in design section 4. "Terms and refunds" opens `privacy.html` for now. The real text must exist before selling.
- [ ] Test that only an `https` Stripe address is opened, that a double press sends one checkout request, and that each server refusal has a plain message: `already_member`, `keep_premium`, `processing`, `ended`, `sales_paused`, `too_many`, `verify_email`.
- [ ] If files are waiting to be read, warn "You will need to add your files again" before leaving the page.
- [ ] Coming back: remove `?premium=` from the address, open Settings and show "Confirming your payment". Ask `/premium/refresh` after 0, 3, 7, 12, 20 and 30 seconds, then show "Stripe is still confirming. This will update by itself." Test that `?premium=return` with a server that says `none` never opens a plan. `?premium=cancelled` says nothing was charged.
- [ ] Change card shows these steps before the Stripe page opens: 1. Click your plan. 2. Click "Change payment method". 3. Add the new card. 4. Select it. 5. Click Save. Then "Adding a card alone changes nothing."
- [ ] Run suites, take screenshots, raise the baseline, commit, PR, QA review, merge, show Kyle the screenshots.

## Not in this plan

Terms and privacy text, moving the hosting, the "Fix before selling" list, and measuring a new student's checkout. The live server also needs the small `now` field from Task 2 before the flag is turned on. That deploy needs Kyle's yes.
