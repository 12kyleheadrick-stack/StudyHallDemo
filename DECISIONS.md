# Decision and knowledge log

## 2026-12-25 - AI practice questions (flag `aiPractice`, off)
- Kyle asked for practice that AI writes on the fly, with answers checked before a student sees them, and approved building it switched off, a test of about 60 topics for under $1, and $1.50 of AI a month per member for it (on top of $0.75 for plans; the shared budget did not change).
- Chosen: Haiku writes, a second blind request solves, only matching answers are kept. Rejected for now: Sonnet as the checker (about ten times the cost), and typed answers (hard to compare safely).
- AI sets do not count for the Mastery lock, so a wrong answer can never block a student. Reports go by email, so no question text is stored on our server.
- The same AI can be wrong twice. Nothing is turned on before the accuracy test (`qa/practice-accuracy.mjs`, target: at most 1 wrong answer in 100) and Kyle's yes. Undo: the flag, or `PRACTICE_ENABLED = "false"` and a deploy.

## 2026-12-25 - The request is the front door (flag `askFirst`, on)
- Kyle's new direction: "an app where students can prompt a schedule fit whatever they need and use whatever they need to make it". Premium covers anything beyond the basic catalog; the student always edits the list first.
- A request the catalog answers completely is free and never leaves the device. A half-understood request ("the first 2 weeks of ...", "but not ...") is never answered from the catalog, because a wrong list is worse than asking.
- On for everyone since 2026-12-25: Kyle, after seeing the screenshots in chat, said "switch it on for students". A request that is not in the free list says "Premium, not open yet" and sends nothing. `aiTopics` and `aiPractice` stay off until Premium is sold, because each use costs AI money.
- The older suites test the longer form with the flag pinned off, because Edit plan and the way back still use it. Undo: `askFirst:false` in `FLAG_DEFAULTS`.

## 2026-12-25 · Notes beside each topic (flag `noteSide`, on)
- One text per topic, always at hand while studying: beside the steps on a wide screen (it can be hidden, and stays hidden on that device), a sheet from the bottom edge under 1000px, and a Notes tab per plan with search and print. The box leaves the Review step.
- Rejected: notes per step (one topic's notes in four places), and a separate notebook page only (too far from the video).
- Notes are never a scheduled step and add no time. Opening and closing changes the page in place and never redraws it, because a redraw would restart a playing video.
- Notes of a topic that left the plan are listed at the end of the tab, where they can be deleted after a question.
- Turned on for everyone on 2026-12-25: Kyle asked for finished work to go on for students without a separate approval. Not tried on a real phone or tablet yet; the on-screen keyboard was only simulated.
- Rollback: set `noteSide` to false. No data changes.

## 2026-12-25 · Notes on a topic can no longer get lost
- Kyle approved notes beside each topic (mockups, "Yes, build it"), with the three ways the existing notes box lost work fixed first. This entry is that fix; the new screens follow behind a flag.
- Before: text was stored only when the box was left, so closing the tab lost it; anything past 2,000 characters was cut without a word; the same note edited on two devices or tabs kept one version.
- Now: typing goes into the plan at once and into storage within half a second, and right away when the page is hidden or left. The limit is 20,000 characters per topic; an addition that does not fit is stopped before it enters the box, with a message under it, and nothing is cut. Two exceptions, so that nothing gets lost: text moved by dragging inside the box, and letters composed by a keyboard helper, may go slightly past the limit. Notes changed on both sides are merged by line (`mergeText` in sync.js): every line written since the common copy stays, and a line both sides rewrote stays in both versions. The same new line counts once only where both sides changed the same part of the text; the same words written in two different places stay twice. When it is unclear, the merge keeps a line too many rather than one too few. One known exception: one side adds a line in front of another, and the other side replaces that other line with several lines, one of them with the same words (`mergeText('X\nA\nB', 'Y\nX\nB', 'A\nB')`). The words are then there once. Keeping both would double a line that both sides typed whenever one of them also changed the next line, which is more common. Also known: a line one side removed is removed, so if a note holds two versions of a paragraph and each device deletes a different one before they sync, both are gone.
- Chosen: a line one side removed is removed even if the other side has it unchanged. A line both rewrote appears twice on purpose: a double line is easy to tidy, a lost one is gone.
- Found by the independent review and fixed before release: text typed in a view-only account plan could land in the guest's copy of the same plan at sign-out (a box now belongs to the saved plans it was filled from); notes with thousands of short lines doubled at each conflict; text added elsewhere while a plan was view only was replaced when it opened again.
- Known and accepted: one long paragraph changed on two devices is there twice after the merge.
- Same field (`topicMeta[topic].notes`), no migration. Rollback: revert the commit (an older version still cuts a long note to 2,000 characters when that note is edited in it, also on a device that has not updated yet).

## 2026-12-25 · Topics from a written request (flag `aiTopics`, off)
- Kyle asked that a student can write "the first 2 weeks of macroeconomics" or "become a better Java programmer" and get topics that make sense.
- Part of Premium: same sign-in, 20 plans, $0.75 per member and monthly total. A separate flag, so it can be shown or undone without touching the file reader.
- Suggested topics are saved with the unfinished review, because the first version lost a paid answer on reload (found by independent QA). A plan name taken from an answer gives way to the next answer or file.
- 2026-12-25 Kyle raised the AI limit per member from $0.75 to $2.25 a month for AI practice (monthly total unchanged). It is not in the code yet: plans keep their own $0.75, and practice gets a separate $1.50 when it is built, so practice can never use up plans.
- The AI gets the app's own topic names for that subject and is told to prefer them. It returns only names in an order. Books, links and advice are not asked for and addresses are dropped, because nothing here could check them.
- The page says that AI chose the topics, how it read the request, that it has not seen the class, and how many topics the app has no entry for.
- With files the file reader is used, never both. Rejected: mixing them, because "never add topics the material does not name" is the rule for files.
- Not tested yet with the real AI: that needs the Worker deployed from Kyle's PC and the owner account.

## 2026-12-24 · Skills the goal asks for come before the class order (flag `aiPlans`, off)
- Kyle chose "Fix it now" after a try with the real AI: "algebra first, then limits" still put Limits before Factoring, because a skill that the class lists itself kept its week.
- When Premium names skills for a goal they come first in the order it gives (`goal.skills`, at most 20). One that the files list is marked `listed` by the server and moved, not added twice. Goals that name no skills keep the class order.
- The note about missing files no longer shows when added skills already answer the goal. What is really missing, such as an exam that is not in the files, is now said also when skills were added.
- `goal.basics` still has only the skills to add, so tabs and Workers from before this change keep working with the newer other one, in any order.

## 2026-12-24 · Premium reads the goal in the same request (flags `aiPlans`, off, and `oneSetup`, on)
- Kyle's choice: one AI request sees files, goal and study choices, says plainly when the files do not have what was asked, and never makes up topics.
- The request without a goal is unchanged, so the topic reading that was already tuned stays the same. With a goal, extra rules and answer fields are added (`GOAL_RULES`, `cleanGoal` in `server/premium.js`).
- Topics are still judged by the material alone. The goal only decides which are ticked. The one place for something the files do not name is `basics` ("the algebra in these topics"): each skill must point to a listed topic, and it is shown as a suggested prerequisite.
- If the answer keeps nothing, nothing is left out and the page says so. Typed topics always stay.
- Reading again with a changed goal uses another plan (the dialog says so). Changing only a study choice does not.
- Not tested yet with the real AI: that needs the Worker deployed from Kyle's PC and the owner account. Rollback: either flag off; an older Worker ignores the new fields and the free rules are used.

## 2026-12-24 · One setup: which exam, how you like to study, the basics behind a topic (flag `oneSetup`, on since 2026-12-24, 3:47 PM NY, when Kyle said "unhide it")
- Kyle's bug: "Ive already passed exam 1 and im studying for exam 2" kept the whole syllabus. Two causes, fixed for everyone: "passed" cancelled both exams when there was no comma, and a week table with only two columns was not read as a table.
- Kyle's choice: one setup screen with files, goal and study style. Free asks "Which exam are you studying for?" instead of guessing; an exam named in the goal is picked already and can be changed. Premium will later send files, goal and preferences in one AI request (not part of this change).
- "The algebra in these calculus topics" uses the prerequisite map. If the map knows nothing, nothing is unticked and the page says so. No topics are made up.
- Not done: exam parts are not saved in the plan, so changing the exam later means adding the syllabus again. That would change saved data and needs its own decision.
- Rollback: set `oneSetup` to false in `FLAG_DEFAULTS`; for the two fixes, revert the PR.

## 2026-12-24 · The goal box steers the plan (flag `goalSteer`, on since 2026-12-24)

- Kyle asked that students can describe what the schedule should do, for example "teach me weeks 6-8 only".
- Free browser rules, and the page shows what was understood. Rejected for now: sending the goal to the Premium AI reader, because it changes the consent wording and needs Kyle's yes.
- Topics outside the asked part are unticked, not deleted. Without week numbers in the material nothing is guessed.
- The first review found negations read backwards ("everything but week 3" kept only week 3). `scopes` now reads the words right before each part, and an unclear sentence is read as nothing: a missing choice costs a click, a wrong one costs the exam.
- In Edit plan a choice made on the same screen wins over a changed goal, and "exam in 1 week" counts from the day it was written (`goal.at`).
- Second review: the reader took unclear parts as "Only ...". Now a part counts only with a clear wish next to it ("teach me", "only", an exam about it, or a goal that is just the range), and the words after it count too ("chapters 1-3 are done"). A later edit applies only what the goal now says differently.
- Known limits: English only; weeks and chapters in one wish cannot both be followed (the box says so); "focus on" is read as "only" unless the goal also says to cover everything.

## 2026-12-24 · Days fill themselves (flag `autoDays`, on)

- Kyle asked for: only topics on the review screen, days only after all schedule choices, no "topics per day", and more time for longer and harder topics.
- Saved plans are not rewritten. A new optional field marks plans that fill their own days; older plans keep their pace until the student ticks a box in Edit plan. Rejected: switching every plan at its next save, because renaming a plan would then move all its topics.
- A normal day is one normal topic (about an hour) and grows only when a test date needs it. Rejected: one fixed number of minutes for all settings, which cut every topic in two for students who chose more practice.
- How hard a topic is starts as a guess from the catalog's course levels, shown on the setup step so the student can change it. Nothing else is guessed.
- Saving without a change that matters leaves the days alone (`fillKey`), so topics moved by hand stay.
- Two independent QA rounds failed the first versions. Dividing topics without being asked made an old weakness common: replanning dropped the answers of extra practice parts. Now a block with answers or recorded time is never dropped (`resumeParts`, `keepProgress`), also with the flag off, so a topic put on fewer days can show several practice parts on one day. `copyProgress` also carries first tries and misses.
- Turned on 2026-12-24 after Kyle approved the screenshots. Rollback: set `autoDays` to false; plans made meanwhile open and save as ordinary plans. The suites for plans with a pace of their own and for the review with modules (`e2e`, `move`, `split`, `calendar`, `quality-plan`, `intake`) run with the flag off, so the way back stays tested. `phase4`, `premium`, `student` and `autodays` run the new steps.
- Week and day names from a class sheet are never saved as modules. Unit names are, because video search uses them.
- A topic with any finished block is planned around it (`resumeParts`), also when it was never divided: a finished video used to move with its unfinished practice. Found by Codex; 400 random plans now check it.
- By Kyle's request there is no topics-per-day control for older plans either. They keep their saved pace, the box under "Days" says what it is, and ticking it lets the days fill themselves. Not a lost setting: nothing saved changes.

## 2026-12-22 · Study quality: pasted sheets, test dates and honest notes (launch check C2)

- 46 synthetic class materials with a teacher's answers now run on every PR (`tests/quality.test.js`), with floors for missing and invented topics. The answers were written before the app was run on them. Two sets were scored once before any fix for them. The first got 59% precision and 75% recall (old reader: 51% and 56%). After its general fixes, the second got 90% and 92% (old reader: 54% and 64%). Expect about that on a new sheet. The 100% on the full set only guards against going backwards.
- A pasted sheet is read line by line by shape and place (`readOutline`). Lines that are not topics go in a closed list on the review screen instead of between the topics. Nothing is dropped.
- A test date in the text is offered with one tap, never set by itself. Several dates or a passed date give a warning.
- With a test tomorrow, all new topics go on today. Before, half of them landed on the day of the test. This follows Kyle's rule that the due date stays free.
- Too much work before a test: the note gives the total and says to use High priority and remove known topics. It no longer advises a later date, because a test cannot be moved.
- The reserved review day is shown as "Review day" instead of "Nothing scheduled" (flag `reviewDay`).
- Not done: plans do not move each other's topics when a day is too full together. The student is told which day.
- After the Codex review: finished work no longer counts toward the "heaviest day" note; "except 3-5" and "chapters 3-5 are not on the exam" leave out every chapter in the range; dates from all sources count together, so two different test dates always give a warning and no suggestion.
- After the second Codex review: every date in a sentence counts, and so do spans ("October 14-16"). Days and months are read in English, Spanish and French, with or without accents. A date that cannot be read means "no date" and never stops the review. The note about a day that is too full together with other plans is worked out when shown (`togetherNote`) and no longer saved, so it cannot go stale.
- After the third Codex review and 22 more made-up student messages: dates in numbers are read in every common form (10/14/26, 10-14-26, 14.10.26, 2026-10-14). Only known greetings and closings ("Thanks,") end a message. A "Not on the test" or "Homework" list ends at an empty line or when its bullets stop. The heavy-day warning is worked out when shown (`planNote`); one saved by an older version is kept in the data but not shown.
- After the fourth Codex review: with a test tomorrow and a topic spread over two days, only its second part lands on the day of the test. Windows line endings are read like any other (`oneBreak`). In a file of more than 400 lines that is mostly rules and reminders, those are taken out first (`linesToRead`), so the topics after them still reach the review.
- After the fifth Codex review: the note about too much work or a raised pace is shown above the Build button before the plan is made, not only in the closed preview. A file that was not read to its end suggests no test date. One or two topics after the test date count when the catalog knows one of them. "No: buffers" and "NOT fermentation" leave topics out.
- One-line messages ("bio test friday - mitosis, dna replication") are read by `messageTopics`: the words for the class, the test and the day are taken off, the rest are the topics. 48 such messages run on every PR (`tests/quality/oneliners.js`) with the number the older version offered; the app may never offer fewer. A message without topics asks "What is on your test?". A file that was only partly read never suggests a date.
- Rollback: revert the PR. `reviewDay` can be turned off alone. No saved plan changes on load and no new field is saved in a plan.
## 2026-12-22 · A launch-day smoke test of the live site

- `qa/live-smoke.js` opens the real site as a guest on a phone and a desktop size and checks the things checklist item D4 asks for: a plan, a ticked topic after a reload, offline, no outside requests or cookies, no paid offer, error page, privacy and terms. It runs in about 40 seconds and changes nothing on a server.
- Not in CI: it tests what is live, not the pull request. Sign-in, video search and an installed phone app stay checks by hand.
- Rollback: delete the file.
## 2026-12-22 · Saved work tested together (launch check C1)

New suite `tests/together.e2e.js`: a guest and two accounts through backups, two tabs, two devices, sign-outs, late replies, a full browser, a changed clock and the timer. It found these, each now fixed:

- Two tabs or devices editing the same plan: the later one overwrote changes only the other had made (name, end date, added topics, notes, practice answers, an assignment's due date). The merge now compares field by field with the last common copy. The same field changed on both sides still takes the newer change.
- Sign-out: the running timer was not recorded in the account, edits made while the sign-out was saving were lost on a shared computer, and a task or assignment without a plan, or work a full browser could not store, was dropped without asking.
- Signing out while a file or backup was being read could leave the file on a shared computer or put the plans into the guest plans. A file attached during a sync was reported as added but was lost.
- A backup too big for the browser stayed in memory, so every later change failed to save. It is now undone and the student is told.
- A device with a clock far ahead won every later conflict. A timer went negative when the clock was set back.

Two independent reviews found more, all fixed:

- Notes, marks or card details filled in on both sides where the common copy had nothing yet. An empty box counts as not filled in.
- Schedules merge by topic, not by day or by field. A topic planned again on one side (split, moved) comes whole from that side, and ticks and time of the other side are put on it. Practice marks combine only when both sides had the same questions. Rejected: merging blocks field by field, which put marks on the wrong questions and lost half of a split practice.
- Unticking something on one device came back when the other device edited the same plan, and a new question set or video on a topic moved elsewhere was dropped. Both also happened before this work. Each group of fields now comes from the side that changed it.
- The older merge could leave one block on two days, and the first version of this work kept the earlier copy and dropped the work on the later one. Copies are now combined, not dropped, on the day the app itself uses.
- A topic removed on one device while another had just ticked one of its blocks could come back with only that block, and then count as finished. It now comes back whole. The same holds when the removal is the newer change: keeping only the finished blocks as a record was tried and rejected, because the app marks no topic as done that is not in the list, so Today showed it as open work. A removed topic nobody studied meanwhile stays removed. One block id used on two devices for different topics or types is two blocks. New items no longer move to the end of a list when two devices sync, and a topic order changed on the older side is kept.
- A backup that did not fit left its attached files in the browser, and a file with an id already in use overwrote the stored one. Both are fixed. The account a restore belongs to is noted once, at its start, and checked again before every file is written.
- Devices kept writing to the cloud forever when lists or keys only differed in order. They now settle on one order; an order the student chose still wins.
- Undoing a too big backup erased what another tab had just saved. Signing out during a restore with many files left files on a shared computer.
- Sign-out waited forever for a server that never answers. After 15 seconds it offers "Sign out anyway". The request itself is not cut off, because a big upload on a slow line can take longer than that.
- Deleting the last item without a connection on a shared computer was lost without a question.

Chosen: a topic removed on one side while the other side also edited that plan can come back. A returned topic is better than a lost one. With no common copy, topics of both sides are kept.
Decided by Kyle on 2026-12-22: when the same study block, or the same day, is studied on two devices while offline, the app keeps the larger time, not the sum. Time is never counted twice; the cost is that some real minutes can be left out. Adding would only be right if the same minutes could never be on both sides, and two tabs share one timer.
No stored shape changed, no migration. Rollback: revert the commit.
## 2026-12-22 · First-time student: date and hours up front, timer on Today
- What (flag `easyStart`, on): the test date and "Study days and hours" (was "Study calendar") sit above "Review topics" on a new plan; the timer bar also shows on Today while it has time on it or a break is going; a plan with nothing wrong says "All N topics are on your schedule" in place of the box of counts. Also: the video error no longer shows the browser's raw message, and the new-plan form is centred on an upright tablet.
- Why: students missed the date and hours, lost sight of a running stopwatch, and read "0 missed · 0 unplaced" as a problem.
- Left off: `copyList` (recommend turning on) and `countdown` (recommend not yet: its daily amount counts days off and says "on track" from overdue topics only).
- Rollback: `easyStart:false` in FLAG_DEFAULTS, or `?flag=easyStart:off` on one device; no saved data changes.

## 2026-12-22 · Backup in plain words
- What: the Settings "Data" card is now "Back up your plans": "Save a backup file", "Restore from a backup file" (a file chooser with a confirm), pasting text tucked away. No "JSON/export/import" wording for students. File name and format unchanged; restoring still only adds. The flag `copyList` list now shows only deleted plans, by name (flag still off).
- A web page cannot see whether the student cancelled the browser's Save window, so the message says the browser is saving the file, asks to check it, and says to save again if it was cancelled. The reminder still counts from that moment. Each account has its own backup date.
- Why: a 14-year-old could not tell what Export, Prepare import or Import JSON did.
- Rollback: revert this commit (wording and one new restore button; no saved-data change).
## 2026-12-22 · Sign-up no longer asks people to agree to draft terms
- Kyle keeps the terms a draft until the lawyer review and asked for a quiet change. The line "you agree to the privacy policy and terms" is gone. The one tick box now says "I am 18 or older and have read the privacy policy". The terms page and its draft notice are unchanged.
- When the terms take effect, sign-up must ask for agreement again, also from people who already have an account.
- Rollback: revert the change in `accounts.js`.
## 2026-12-22 · "Get back a deleted plan" is on (flag `copyList`)
- Kyle saw the screenshots and said to turn it on. Settings lists plans deleted in the last 30 days that a safety copy still holds. Bring back only adds that plan and its homework.
- An independent review found, and this fixes: attached files are gone for good when a plan is deleted, so they are left out and the student is told; a plan that does not fit in a full browser is undone; the delete question no longer says "cannot be undone" when a copy exists.
- Known limits: a plan made and deleted on the same day has no copy yet, and a shared computer keeps no copies, so there is no list there.
- Rollback: `copyList:false` in FLAG_DEFAULTS, or `?flag=copyList:off` on one device; no saved data changes.

## 2026-12-23 · Premium is part of the January 10 launch; last two payment findings fixed

- Kyle decided that Premium must be there on launch day. This replaces "launch Free first". Prices, selling and any spending increase still need his yes.
- Kyle approved raising the total AI limit from $5 to **$25 a month**, from launch day on (decision card, December 23). `wrangler.toml` stays at $5 until the go-live change. At the highest price $25 has room for 434 trials or 40 members. Stripe's fees on $4.99 are about $0.65, so about $4.34 is left per member.
- Both open Codex findings of PR #299 are fixed: a payment made in one month and confirmed in the next sets aside two sets of plans, and "Stripe does not have it" never clears a warning.
- An independent review and Codex found more, all fixed with tests: a renewal paid late in the next calendar month, a second payment on an account that is already a member, short reads that fail, tabs with equally old answers, and a changed Stripe key that made paid subscriptions look gone. A random test over five months checks that every member can read every plan.
- Rejected: treating every "not found" from Stripe as an error. A student may ask Stripe to erase their data, and must then still be able to delete the account here.
- Known and accepted: a student whose subscription ended can still pay the old bill afterwards. They get that month, as before, but its AI money may already be promised to someone else. The monthly limit still holds. At real prices (about a fifth of the highest) it is unlikely to be felt, but in the worst case (all money promised, reads near the highest price) another member has fewer plans or none until money frees up; the dashboard warns at half and at 80%. Before selling, check in the Stripe sandbox whether an ended subscription's bill can still be paid.
- Five more Codex rounds the same day, each real finding fixed with a test: a slow lookup no longer turns renewal off after a dispute was won, a trial that runs into next month counts the student's own open payment page, and failed reads made before a purchase do not block the plans just paid for. Rejected with a test as proof: "an ended subscription in a dispute frees its budget". Only the renewal it can never have is freed, its paid month stays set aside.
- New optional field `looked`: which payments the lookups checked, each with the number of that lookup, so overlapping lookups can be put in order however many there are.
- Known and accepted: a payment page that Stripe does not know, seen with a key that is right, is let go after a day.
- One new optional field in the ledger's subscription facts: `began`, when the subscription was made. Without it the start counts as an earlier month, which only sets more money aside.
- Selling stays off, nothing deployed. Rollback: revert the PR.

## 2026-12-22 · Payments: the list of things to fix before selling

- All six points of the December 20 review are fixed. Details: PREMIUM_LAUNCH.md, "Fixed before selling".
- Kyle's rule "no member limit" stays. New students wait only when the AI money is all set aside, and he is warned while 3 more can still join.
- A member's failed reads use up their own room first, never the plans of others. Rejected: stopping reads after fewer failures, because that would lock a paying student out for the rest of the month.
- The daily check now looks at 3 accounts a round instead of 5, to stay under 50 requests with older disputes. It takes more rounds, one minute apart.
- Second review, same day: a member whose renewal lapsed also holds room while their new payment page is open. Two members with failed reads no longer wait for each other: each one's own failed reads are taken off what the other must leave alone. The dashboard names every affected subscription. All older disputed payments are remembered; three are checked at a time, and renewal stays off until every one is settled. Two lookups side by side add to one list: each settles only the payments it checked itself.
- Third review: a member Stripe gave up on keeps the place while a payment is disputed (`gaveUp`), because the 7 extra days come back when the dispute is won. A subscription that Stripe can still charge keeps its place until Stripe says it ended, also when it is cancelled or disputed. The cost: a place can stay taken a little longer when a check with Stripe keeps failing.
- Refunds owed to deleted accounts and unknown subscriptions stay on Kyle's list until they are solved. The limit of 500 and the 90 and 30 day limits are gone for them, the yearly cleanup leaves them alone, and all of them are checked every day.
- Another tab's news about Premium counts at once: every decision in `premium-state.js` first reads what is saved.
- New optional fields in the ledger only: `gaveUp`, `lapsed`, `watch`, `cal.wasted`, and `items` in the `billing` record. Old records are read as they are, and an older Worker ignores the new fields.
- Selling stays off, nothing deployed. Rollback: revert the PR, or `npx wrangler rollback` if it was deployed. A member in the extra days after Stripe gave up would then lose the rest of them.

## 2026-12-22 · Premium places: next month's AI money is promised only once

- What: buying and trials now also check next month. Each renewing member and open payment page keeps $0.612 there: 20 plans before a renewal and 20 after it, at the highest price. At $5 a month, 8 members can join instead of 16.
- Why: with 16 members, 314 of 320 readings after the renewals were refused in a test. A paying student must get what was sold. The budget itself was never passed.
- Alternative: raise the budget. That costs money, so it stays Kyle's choice. More money opens more places at once.
- Kyle's warnings come earlier: "soon" at 6 members at $5 instead of 11. The dashboard says when next month is the reason that buying is paused.
- No saved ledger data changes shape. The `claims` record is made from the saved accounts. Nothing was deployed and selling stays off.
- Rollback: revert the PR. If it was deployed: `npx wrangler rollback`. After a later new deploy the ledger makes `claims` anew by itself before the first sale or trial.

## 2026-12-22 · Premium allowances: disputes keep their place, and what counts as a plan

- A member who cancels, has a disputed payment and wins the dispute can turn renewal back on. Their next month's AI money now stays set aside until the paid month ends or the dispute is lost. Before, it could be sold to someone else. The cost: one place fewer during an open dispute.
- A failed reading from last month that reports late no longer resets this month's count of failed readings.
- One plan is used per reading that finds topics, also if the draft is discarded. The app now says so before a reading. Refunding discarded drafts was rejected: the AI cost is real, and it would allow unlimited readings.
- Selling stays off. Rollback: revert the PR. Nothing was deployed and no saved study data is involved.

## 2026-12-22 · View-only Premium plans (flag `premiumPay`, off)

- A plan made with Premium becomes view only when Premium ends: it can be read, exported and deleted, and nothing else is written to it. Time earned before the end is saved once. Free plans are never affected.
- A renewing member stays open offline until 7 days after the paid date. A trial or a cancelled membership closes on its known end date. Editing returns when the server confirms Premium.
- No saved plan is changed or removed by this. The last membership answer is kept beside the plans, per account, and is removed at a shared-computer sign-out.
- One timer change is not behind the flag, because it protects recorded time on every plan: signing out stops the running timer and saves its time before the last sync.
- Tried and taken out: saving the time so far when the device clock is set back. It guessed at each change, so a clock that went forward 3 hours and back again turned 20 minutes into more than 3 hours. The timer measures from its start time as before, which corrects itself when the clock is corrected.
- Later, not in this change: time already on a running timer is lost if the device clock is set back and stays back. This was so before. A real fix needs a timer that does not depend on the device clock.
- The latest device time seen is kept with the membership answer. Setting the clock back does not reopen an ended plan offline: it asks to connect. Any answer from the server resets it, so a clock that was wrong for a while never keeps a member out once online.
- A browser can hold an older `app.js` beside newer files for a short time after an update. Calls from `mastery.js`, `intake-ui.js` and `accounts.js` to functions new in this change are guarded, so an ordinary plan can still be edited then.
- Not decided here: a former paying member who wants Premium back while buying is paused stays view only until buying opens. Only ended trials stay open then (design, row 8).
- Deleting an account locks the account card in that tab until it ends. Independent QA found that a sign-out during the wait lost the plans. The wait for the Premium question (up to 5 seconds, 20 once Premium is on) made this easy to hit.
- The review tool sends a too-large diff with fewer unchanged lines when Codex can open the files (`--context`), because `app.js` has very long lines. Every changed line is still sent, and the 90,000 limit and the merge gate are unchanged.
- Before turning it on: deploy the Worker first, so `/premium/status` sends `now`. Without it a member is asked to connect after 7 days.
- Rollback: leave `premiumPay` false, which opens every plan, or revert the PR. A revert also removes the sign-out timer change. Saved plans need no change either way.
## 2026-12-22 · studymeadow.app switched to Cloudflare

- Kyle asked for the whole move and signed in to Cloudflare for it. The live site is now the files-only Worker `studymeadow-site`; GitHub Pages stays on as the undo copy.
- We used a Worker route plus one proxied DNS record, not a "custom domain". The dashboard refuses a custom domain until the GitHub records are deleted. This way nothing is deleted, there was no gap, and undo is one switch.
- Cloudflare's automatic visitor analytics is turned off, because the privacy policy says we use none. It had only reached the "not found" page and was blocked there.
- The privacy page now names Cloudflare as the host.
- Rollback: `team/HOSTING_MOVE.md`, "Undo".

## 2026-12-22 · Cloudflare hosting prepared, not switched

- What: the site can be published to a files-only Cloudflare Worker, `studymeadow-site`, next to GitHub Pages. One file list (`hosting/stage.js`) feeds both. studymeadow.app still points at GitHub. Steps and undo: `team/HOSTING_MOVE.md`.
- Why: GitHub Pages does not allow selling, so the move must happen before the first sale. $0 on the Free plan.
- `html_handling` is "none" plus five rewrites in `_redirects`. Cloudflare's default redirects `/index.html` to `/`, and in a browser test the installed app then did not open offline.
- Pages and top-level scripts are rechecked on every load; `catalog/`, `icons/` and `vendor/` keep GitHub's ten minutes.
- `Referrer-Policy` must keep sending the site address, because the Firebase key only accepts requests from it. No CSP header: the scan-reader worker would inherit it.
- The domain sits in a second config. A normal deploy leaves a connected domain alone, so the GitHub token needs no domain rights.
- The Codex review rule now also covers `hosting/` and every `wrangler*.toml`, because the publish list moved out of `.github/`.
- Rollback: revert the PR. GitHub Pages publishes the same files either way. `npx wrangler@4.176.2 delete -c wrangler.site.toml` removes the test copy, only while the domain is not connected.

## 2026-12-21 · Premium student screens: plan approved, and the mark on Premium plans

- Kyle has not applied for Stripe Managed Payments yet. He chose to build the screens now, with the parts that depend on Stripe last. Plan: `docs/superpowers/plans/2026-12-21-premium-student-screens.md`.
- A plan made with Premium topics gets one optional field, `premium: {at: <milliseconds>}`. Plans that already exist are never marked. A damaged mark counts as none, so a mistake leaves a plan open rather than locked.
- Merging (account sync and two open tabs) keeps the earliest valid mark from either side, whichever side wins.
- Adding Premium topics from the edit screen of a free plan makes a separate plan called "<name> (Premium)". The free plan is not touched, so it can never become view only.
- This follows the flag `aiPlans`, not `premiumPay`. Rollback: revert the PR. Marks already saved do nothing by themselves.

## 2026-12-21 Meadow Guide preview

Kyle approved the phone and tablet screenshots and chose to require all six shortcuts plus How it works. Finishing after only the welcome screen would hide three shortcuts that appear with the first plan. Keep `meadowGuide` off by default under A-20261221-vicw. The preview works offline and only highlights existing controls.

## 2026-12-20 · Premium sandbox run: Change card, and email links

- Change card opens Stripe's full customer portal. The shorter "payment_method_update" page only changes the customer's card, and Stripe refuses to let us set the card of a Managed Payments subscription ourselves.
- Email confirmation links said "expired or already used" because the Firebase browser key did not allow `https://studyhall-app.firebaseapp.com/*`, where Google's confirmation page lives. Nothing had used the link first, as we thought on 2026-12-13. Kyle added the address and the same links then worked. Keep it on the key's list.

## 2026-12-20 · Calculus topics get calculus content

"Partial fractions" in a Calculus plan showed fraction arithmetic, because the first pattern that matched one word of the name won. Fifteen hand-written calculus entries (`first: 1` in `catalog/qlib-math.js`) are now looked up by full topic name before anything else. Each has a description and practice.

- A matched topic gets no library vocabulary. No cards is better than the wrong cards; hand-written calculus vocabulary is a possible next step.
- "Volumes" is also a geometry topic, so it counts as calculus only when the plan name says calculus.
- Wrong cards already saved in a plan were left alone. Removing them touches saved data and needs Kyle's yes.
- Practice already answered keeps its old questions until "New set" or "Retry", because marks are stored by question number. New answers set an optional field `qv` on the block to tell the two apart.
- `tests/calculus.e2e.js` reads the text of each question and solves it numerically, separately from the generator.
- Rejected: moving the calculus entries to the front of the list (most of these topics had no entry), and checking the plan name for every topic ("Partial fractions" is the same topic in a plan called "Math").
- Still matched by a loose word, not fixed here: Power rule, Logarithmic differentiation, Derivatives of inverse trig functions, Definite integrals and area, Second-order linear differential equations, Laplace transforms, Convergence tests.

## 2026-12-20 · Video suggestions: better search, and wrong topics are refused

Kyle reported useless suggestions on a Calculus II plan. Causes: the whole plan name ("MAC 2312 Calculus II syllabus") went into the YouTube search, the ranking only sorted and never refused a result, and YouTube's own relevance order was thrown away. Now `server/video-rank.js` cleans the plan name and topic, and a result is shown only if its title and description are about the topic. No match gives an empty list with search links, never a random video. Same cost: one search per topic, 25 candidates instead of 12. No AI.

Measured on real results for 44 topics in about 20 subjects: every first pick was on topic (read by the author, not by a teacher). When each topic was given the other topics' results, 143 of 47,300 were accepted, mostly from the same chapter. Raw YouTube results are not stored in the repo, because YouTube's terms limit how long they may be kept.

The app replaces a saved video only when the app picked it, nothing was watched and it is no longer suggested. A video the student chose is never replaced. Rejected: replacing every old video, because some were chosen by hand. Rollback: `npx wrangler rollback` for the Worker, revert the PR for the app.

## 2026-12-20 · Premium payments design approved, server part built

Kyle approved the design with two changes: no member limit, because he adds AI money as membership grows, and a warning when it is time. Each budget increase above $5 a month still needs his yes, and so does going live with real charges. Kyle left Stripe details to the builder.

Premium follows paid invoices, not Stripe's subscription status, because Stripe moves a subscription to the next month before it is paid. Notices only start a new lookup. Rejected: trusting the contents of a notice (they arrive late, twice and out of order), one shared limit of $0.75 per Premium month only (a member could use it twice in one calendar month), and a fixed number of member spots (Kyle's choice).

When the AI money is nearly gone, buying pauses by itself and ended trials stay open, so nobody pays for something that does not work or is locked out with no way to pay. The last 20% of the budget is for paying members.

## 2026-12-18 · Phase 4 release approval

Kyle approved the integrated screenshots and the combined website release via PR after checks pass (A-20261218-9bv0). Enable planFlow by default for new plans. The flag restores the previous form when off. Revert the PR to roll back both the detector and the interface. Keep the Worker, product AI, install hint, storage formats and existing schedules unchanged.

In eight additional simulations, one exam sentence lost a required topic when another topic was excluded. T-20261218-22uo now separates explicit affirmative clauses, retains their source evidence and warns when an exclusion is detected. Independent QA found that substring matches could select excluded or conditional topics and passive inclusions were missed. Require complete catalog labels or aliases in mixed clauses, including passive lists. Leave qualified alternatives such as "instead of" for manual review. A second review found that splitting before checking qualifications could reverse an exclusion. Validate complete statements before selecting topics, preserve explicit clauses joined by conjunctions, and keep the included label in long quotes. Course-specific wording, unclear negations and heading order still need student review.

## 2026-12-17 Enable Topic first

Kyle approved the integrated Phase 3 preview with Review.html open (T-20261217-fol1, A-20261217-1kcq). Enable topicFirst by default with design2 and retain the previous dashboard behind the off override. Use the usual independent QA and PR checks. No data migration, new services or spending. The old sidebar test still covers rollback. The default layout test checks Today, the plan grid and both follow-up cards.

## 2026-12-17 Topic first design implementation

Kyle approved the Phase 2 prototype for implementation (T-20261217-6s8r, A-20261217-sh45). Use the Topic first dashboard, form return navigation, compact timer, date controls and accessible plan tabs. Retain the current landscape and real scheduling behavior. Keep topicFirst off by default pending review of the integrated screenshots and independent QA. This approval does not authorize a release or any spend.

## 2026-12-16 Landscape and offline topic coverage

Kyle approved the reviewed offline coverage feature with the landscape across screens (A-20261217-td06). Keep the illustrated welcome, shared background on all presets and a static Meadow backdrop on the privacy page. Show the preview before building and the actual coverage on the schedule. Keep distinct topic wording, including list numbers. No AI calls, subscription changes or migration. See PROJECT_CONTEXT.md for rollback and draft handling.

## Working background | 16 December 2026

Kyle approved the Meadow background for the website and installed app, explicitly including Edit plan. Keep the approved welcome artwork separate and respect alternative themes.

## Meadow default | 15 December 2026

Kyle approved the final screenshots at a0ab8f7 for the website and installable mobile app. Enable Meadow by default, preserve existing theme choices and keep the flag for rollback. This approves the visuals only.

## Logo and wordmark standard | 21 December 2026

Kyle reviewed three simplified icon options (bigger daisy on green, three thicker books, flat books) and chose to keep the original drawing. icons/meadow-books.svg stays the only logo and app icon: header, browser tab and install icons. Do not redraw or simplify it. The name is Poppins Bold with "Meadow" in green: #7fd99a with white "Study" on dark backgrounds, #1f7a55 with dark "Study" on light backgrounds. The header is dark in every theme, so it always uses the light green. Applied to the header and the welcome title only; the name in sentences stays plain text. With the themes, meadow or design2 flag off, the whole name is one color.

## Welcome illustration | 15 December 2026

Kyle requested that the scene use a separate, outline-free drawing of the books among foreground grass, cropped at the lower right. The official app logo stays unchanged.

## StudyMeadow identity | 15 December 2026

Kyle designated the four stacked books and daisy as the official app logo. Use icons/meadow-books.svg as the master for the header, favicon and install icons. Keep the red book and bookmark, blue, green and orange books, cream pages and daisy. The leaf mark is retired. Use Poppins Bold headings and Nunito Regular body text with system fallback. A subject is the area studied, a plan schedules it and topics are its individual units. Preserve other themes. The meadow welcome uses pine and oak trees, clouds, grass and the books. No house, path or corner lines.

Read this before recommending anything. Do not re-propose a rejected or deferred idea unless there is new evidence, and say what the new evidence is. Add an entry whenever a decision is made, an approach fails, or a recommendation is declined. Newest first. Status: **Done**, **Proposed** (waiting for Kyle), **Deferred**, **Rejected**, **Failed**.

| Date | Topic | Status | What and why |
|---|---|---|---|
| 2026-12-15 | Mobile Application Development Team (Thread 7) | Built in repo; first audit done, no app code changed | Kyle approved the spec (T-20261215-hpri): team owns the phone website and installable app only; store work stays on hold; audits monthly; Mobile Lead decides phone-only changes. First audit's top item (slow first load) was later corrected: see the lazy-loading row above. Emulation only, no real phones. |
| 2026-12-15 | Phone tap targets and "Add to Home Screen" hint with storage persistence (Kyle: yes to both) | Done (PR); hint flagged off | Touch-screen-only CSS: day tiles, links and buttons reach 44 px, checkboxes 30 px (unlabeled ones could not reach 44 without custom checkboxes). App now calls `navigator.storage.persist()` once when plans exist (flag `persistStorage`, on; it reads and changes no saved data). Install hint (flag `installHint`, off) shows on phones in a browser tab, dismissible, remembered in its own localStorage key. Round 2's hidden app name now applies only while the timer shows (it left an empty bar on the dashboard). |
| 2026-12-15 | Lazy-loading the topic catalog for faster phone start (Mobile audit P-1) | Deferred again, with a correction | Kyle said go, then a re-check found the "23 s on Slow 4G" claim was overstated: the test server sent files uncompressed, while the live site sends gzip over HTTP/2 (about 0.7 MB). 1.14 MB of the 1.55 MB is vocabulary/practice read by topic pages, so lazy loading is riskier than first thought. Revisit only if a real phone shows a slow first visit. |
| 2026-12-15 | Shorter phone top bars; Flashcards nav item renamed "Review cards" (Kyle approved both) | Done (PR) | Phone (520 px and under): app name hidden in the sticky bar, date picker shares a row with the date text; sticky bars 39% to 27% of a 390 px screen. All sizes: nav item and its page are "Review cards" with a due-count badge; card dropdown says "This plan" inside a plan and "All plans" on that page; the in-plan tab keeps the name Flashcards. Reason: two places showed the same player with different scope. |
| 2026-12-15 | Phone-only layout fixes from Kyle's real iPhone screenshots (scroll-to-top over nav, day changer on non-Schedule tabs, tab row, date fields, video button heights, welcome wrapping) | Done (PR), CSS inside `@media(max-width:520px)` only | Verified in Chromium emulation; date-field overflow and hero wrapping could not be reproduced there and need Kyle's phone to confirm. Not done: shrinking the two sticky bars further (UX-7) and the Flashcards nav/tab naming (UX-8): both change desktop or the main screen, so they wait for Kyle. |
| 2026-12-14 | 74 catalog scripts load as separate blocking requests (82 total, 1.9 MB) | Rejected (autonomous mode) | Deferred to MODERNIZATION_ROADMAP: needs real-network measurement; touches CSP/deploy (found by performance-cost-engineer; finding F-011). Do not re-propose without new evidence. |
| 2026-12-14 | Autonomous Development Mode (team/autonomy.mjs, team/AUTONOMY.md) | Done, Kyle approved the spec (T-20261214-ryc7, A-20261214-yg2j) | Built on the team ledger and scheduled triggers, not inside the student app (StudyHall has no AI; in-app AI would cost money). State, usage-window planner, autonomy gate, findings/debate, research notes, private dashboard and final report are one zero-dependency script plus files. Usage is typed by Kyle (the meter cannot be read); runs in scheduled steps, not continuously. $0. Rollback: revert the PR. |
| 2026-12-14 | Team knowledge index and PR knowledge check | Done | Added `team/INDEX.md` (one page: each knowledge doc and when to read it) and `.github/workflows/knowledge-check.yml` + `team/knowledge-check.mjs`. On every PR it posts one advisory comment if several behavior files changed with no knowledge doc, or a doc is missing from the index. Chose this over a workflow that opens PRs with AI-written updates: that needs a paid API key (rejected, $0 rule), and a bot-opened PR would not trigger the tests. Writing stays with `knowledge-keeper` via the `team-workflow` skill step 7. Never blocks a merge. Off: repo variable `KNOWLEDGE_CHECK_ENABLED=false`, or delete the workflow. Rollback: revert the PR. |
| 2026-12-14 | Due-flashcards nudge on the Today card (flag `dueNudge`, UX U6) | Done (night shift) | One line on the dashboard Today card: "N cards due for review" plus a Study cards button, shown only for cards that were studied before and whose review date has come. Never-studied cards are not counted (every plan auto-adds vocabulary cards, so counting them would nag on day one). Computed from existing card data, nothing stored. Off: `dueNudge:false`. |
| 2026-12-14 | Installable offline app (PWA, flag `pwa`, roadmap R4 / UX U2) | Done (night shift) | Added `manifest.webmanifest`, `icons/`, and `sw.js`. The worker is network-first: online, every file is fetched fresh and a copy kept, so a new deploy shows at once and no stale-cache problem exists; offline, the last copy is used. It ignores other sites, Firebase, the video proxy and `vendor/tesseract` (11 MB), never touches localStorage. CSP changed on purpose: `manifest-src 'self'` and `'self'` added to `img-src` (proxy.test.mjs checks both). Flag off (`?flag=pwa:off` or FLAG_DEFAULTS.pwa=false) unregisters the worker and deletes its caches on the next load. deploy.yml copies the new files. Tested with a real offline reload in Chromium (tests/pwa.e2e.js); not tested on real phones or Safari. Rollback: set `pwa:false`, or revert the PR. |
| 2026-12-14 | Everyday topic names find existing library entries (`catalog/kb-aliases.js`) | Done (night shift, PR below) | Found by probing 239 typical student topic names: 103 had no vocabulary or practice even though entries existed, because entry patterns match the catalog's wording ("Variables and data types") and a typed "Variables" stays as typed. Fix: alias rows [plan-name pattern, sample of the entry, short names...]; an alias applies only in a plan whose name, course or subject area matches, so "Functions" never opens the CS entry in an algebra plan. No new content written. Uncovered names after the fix: 14 of 239 (see overnight/notes.md). Also fixed the same night: a plan named "Computer Science" or "Political Science" was classed as a lab science and lost its entries (PR #141). |
| 2026-12-14 | Repeatable full QA audit system (`qa/`, skill `full-qa-audit`) | Built in 5 PRs (#127, #129, #131, personas/edge PR, weekly workflow); Kyle approved the spec (T-20261214-0vms, A-20261214-r1ak): weekly full audit, no automatic first run, axe-core test-only | Added tools, all free and used only in tests, never loaded by the site: **axe-core** 4.x (Deque, MPL-2.0; file-level license, we do not modify or ship it) installed like Playwright (`npm i -g axe-core`, in CI `npm i playwright axe-core`), no package.json. Playwright (Apache-2.0) was already used. Known accessibility problems live in `qa/a11y-known.json` so new ones fail CI but old ones do not block unrelated PRs. Weekly slot: GitHub Action `qa-weekly.yml`, Sundays 9 AM New York, free (public repo), posts an issue, no AI calls; pause with `QA_WEEKLY_ENABLED=false`. The Claude-run fix audit stays on demand (a scheduled Claude run would use Kyle's usage). Rollback: revert the QA PRs. Not built: pixel-diff images (compare lists changed files by hash, a person looks at them), committing screenshots (too big). |
| 2026-12-13 | Keep topic order when moving days | Done (PR), Kyle approved the spec | Moving later shifts all later topics forward; moving earlier pulls earlier topics up, or is refused with "Finish X first" while the Mastery lock is on; a cascade past the plan end date moves nothing and says why; days before today are refused. Order = `subject.topics` (what the lock uses). Existing plans are not rewritten on load. Rejected: shifting earlier topics back by the same days (could land before today and leaves needless gaps). Rollback: revert the PR. |
| 2026-12-13 | Design refresh behind flag `design` (impeccable skill) | Done: built in 6 PRs, Kyle saw the screenshots and said yes, `FLAG_DEFAULTS.design` is true (2026-12-13) | Kyle approved (T-20261213-nul5): every visual change is scoped to `html.design`, default off, one marked DESIGN TOKENS block in style.css, one PR per area. Kept the incumbent identity (calm navy accent, the user's chosen theme color). Choices Kyle may want to change: body text 15 to 16px, radius 8 to 10px, accent `#1F5F8C` on dark and `#0B4A75` on light, heading tracking -0.015em, system fonts only. Rejected: a downloaded or self-hosted font (new dependency, CSP, page weight), a new color palette (the user theme picker already owns background colors). Rollback: set `FLAG_DEFAULTS.design` to false (or revert any one area PR). |
| 2026-12-13 | Impeccable design skill vendored (`.claude/skills/impeccable`) | Done | Kyle said yes. Read the code first: no data collection or hidden instructions; its launcher downloads a checksum-verified engine from the project's GitHub releases only when the skill runs; account uploads need sign-in plus opt-in. Left out upstream hooks (`settings.json`) and agents. Cost $0. Rollback: revert the PR. See `.claude/skills/impeccable/VENDORED.md`. |
| 2026-12-13 | AI team system (5 threads, roles, ledger, approvals, token tiers) | Done in repo; threads 2-5 not yet started | Kyle asked for a multi-AI orchestration system and said to build overnight. Built on the existing project chat, repo and PR flow instead of a new tool: ledger script with one file per record, gates for approval and QA, 5 new subagents, skill, charters. Rejected: agent teams as base (experimental, token heavy), external API orchestrator (paid keys), Notion/Slack bus (new accounts), shared TASKS.md files (merge conflicts). Not built: scheduled weekly recommendations (uses plan usage, needs Kyle's yes), phone alerts, local models. Rollback: delete `team/`, five agent files, skill `team-workflow`. See team/ARCHITECTURE.md. |
| 2026-12-13 | Topic intake, file/link reading, goal-based planning (flag `intake`) | Done in repo; link route needs a Worker redeploy | Chose a $0 deterministic design over an LLM: hand-written topic/prerequisite graph, client-side file text extraction, Worker only fetches links. Vendored pdf.js 3.11.174 (lazy, Apache-2.0) because a hand-written PDF parser would be unreliable. Review screen is mandatory for new plans. A real AI layer stays a future option behind the same review screen and is NOT enabled: it would cost money (ask Kyle first). Prerequisite edges and module names are judgement calls in `intake.js`. |
| 2026-12-13 | Student accounts and cross-device sync | LIVE for the public (2026-12-13), accounts 18+ only, guest mode stays the main product | Plan in ACCOUNTS_AND_SYNC_PLAN.md: Firebase Auth + Firestore on the free Spark plan via REST, $0 to about 10,000 students, guest mode kept, flag `accounts`. Kyle approved Phase 1 only: `sync.js` (merge, blob, engine, mock-backend tests), inert and flag-gated. Phase 2 (UI behind the flag, tested against a fake Firebase) built after his Go; Kyle then chose: guest mode stays the main product, accounts require 18+ (lowers children's-privacy risk), and accounts launch on the web first with `FLAG_DEFAULTS.accounts` as the off switch. No lawyer review has been done. App stores deferred (Apple $99/yr, Google $25 need Kyle's yes). Alternatives: Supabase (auto-pauses after a week idle), Cloudflare D1 with own auth (most security work, email needs paid plan or a provider). |
| 2026-12-12 | Compatibility checklist, validation methods, scorecard | Done | Added to MODERNIZATION_ROADMAP.md; second requirements list overlapped the first, so only the missing parts were added. |
| 2026-12-13 | Backup reminder (UX U1) | Done | Dashboard card for guests only, after 7 days without an export; snooze 3 days; Settings shows last backup date. Bookkeeping in its own key `studyHallDemo_backup`, not study data. Signed-in students are skipped because they sync. Rollback: set `FLAG_DEFAULTS.backupReminder` false. |
| 2026-12-12 | Feature flags (`flag()` in app.js) | Done | Tiny built-in helper: defaults, `?flag=name:on|off`, percent rollout by a per-browser bucket. A paid or hosted flag service was rejected: no server exists, nothing to roll out to centrally. No flag is in use yet. |
| 2026-12-12 | Regression baseline (`tests/baseline.json`, `tests/run-all.js`) | Done | CI fails if a test or library count drops below the recorded minimum, so tests cannot be removed quietly. Raise the numbers when adding tests. |
| 2026-12-12 | Provider-independent AI layer | Deferred | App makes no model calls. An adapter layer with one provider is speculative. Designed in MODERNIZATION_ROADMAP.md (E1); build only when a first AI feature is approved. |
| 2026-12-12 | Client-side telemetry / analytics | Rejected | Would collect study data of students (often minors) and needs a collector. Use Worker logs and CI records instead (see roadmap). Reconsider only with an opt-in design and Kyle's approval. |
| 2026-12-12 | Adding an LLM for vocabulary | Rejected for now | Cost, accuracy and safety work with no verified free fit. The hand-written library plus "add your own terms" stays. |
| 2026-12-12 | Six specialist agents | Done as five | API modernization merged into system-architect, evaluation kept separate as ai-quality-evaluator; too small a codebase for six. |
| 2026-12-12 | CI test workflow, library checks (PR #21) | Done | First CI run caught a real 1px mobile overflow (fixed: `.day-head .grow`). Found because CI fonts differ from local ones; test locally with `font-family: 'DejaVu Sans'` when layout tests are flaky. |
| 2026-12-13 | Secret-scan test allows the public Firebase web key | Done | `tests/e2e.js` still forbids any `AIza...` key in the front end except the one in the `studyhall-firebase` meta tag (a public identifier restricted to the site origin). Not a weakening of the rule for other keys. |
| 2026-12-13 | Worker deployed and settings | Done | Deployed version 5e014843 from Kyle's PC via Remote Control (cloud sandbox cannot reach Cloudflare). wrangler.toml now pins preview_urls=false and observability off so a deploy never flips dashboard settings. Rule from Kyle: deploy freely if easy to roll back and free; ask before anything that costs money. Rollback: `npx wrangler rollback`. |
| 2026-12-13 | Worker hardening (quota, cache key, abuse) | Done in repo, deploy pending | Kyle said to go ahead with repo changes. Code merged, Worker not deployed: Kyle runs `npx wrangler deploy`. Cache key changed from v1 to v2, so existing cached results are simply re-fetched once. |
| 2026-12-13 | Claude Code hooks (PR #22) | Done | Merged after Kyle said to go ahead with repo changes. Remove `.claude/settings.json` to undo. |
| 2026-12-12 | Video suggestions live (PRs #17-18) | Done | Cloudflare Worker + YouTube Data API; key is a Worker secret. |

## Topic catalog (2026-12-13)
- Kyle chose to stay with a rule-based catalog of a few thousand topics ($0, no AI) and keep room for a possible paid tier later (upload documents, an AI model builds the schedule). Nothing paid is built or approved.
- Catalog rows live in `catalog/*.js` (one text line per topic, format in intake.js `addCatalog`), one file per subject area so a subject can be loaded on demand later. Built so far: math, physics, chemistry, biology and anatomy, earth and environmental science, US and world history, government, economics, psychology and sociology, computer science (545 topics). Priority is study-heavy classes; English was left for later because it is less study-heavy.
- Rejected: auto-requiring two mentions for topics with long alias lists (it dropped real syllabus lines such as "GDP, inflation, the Fed"). Instead very common single words were removed from alias lists.
- History topics use the id prefix `us_` or `wh_`; the class name (World, US, American...) picks which set is used when it says so. Government classes also read history topics but prefer government ones on a tie.
- Not done: scanned PDFs (OCR) and loading catalog files on demand. A paid AI tier would replace only the "find topics" step and feed the same review screen.

## Scanned PDFs and photos (2026-12-13)
- Chosen: free in-browser OCR (Tesseract.js 7 + English data, Apache-2.0/MIT) vendored in `vendor/tesseract/` (about 11 MB, downloaded only when a scan or photo is added). Nothing is uploaded anywhere. Up to 30 pages per scan; English only; pictures (.png .jpg .webp) are accepted too.
- CSP changed on purpose: `script-src 'self' 'wasm-unsafe-eval'` (needed to run the reader's WebAssembly; inline scripts and eval stay blocked) and `connect-src ... 'self'` (the reader loads its own language file from this site). `tests/proxy.test.mjs` now checks these exact values.
- Rejected for now: paid cloud OCR or AI vision (better with handwriting, but costs money per page; would need Kyle's yes). Other languages need more data files (about 3 MB each).

## Catalog batch 2 (2026-12-13)
- Added business and accounting, life sciences and health (biochemistry, microbiology, immunology, neuroscience, pharmacology, nursing, nutrition), engineering, geography, philosophy and religion, art history and music: 739 topics in total. New subject areas (`kind`): business, eng, geog, art, phil. Class names pick the area in `KIND_RE` (order matters: first match wins).
- Catalog aliases must start and end with a letter or digit (whole-word matching cannot work at a symbol); `addCatalog` throws otherwise. Very common single words are left out of alias lists on purpose.
- Still not covered: English and language classes, and deeper levels in every subject (the next batches).

## Catalog batch 3 (2026-12-13)
- 975 topics. Added college mathematics and mathematical statistics, deeper physics, chemistry (general, organic, inorganic, physical, analytical), biology and earth science, regional world history (Latin America, East Asia, South Asia, Middle East, Africa, Russia, Europe), more US history themes, landmark cases and documents, English and writing, world languages, and study skills and test prep (SAT, ACT, AP, graduate exams). New areas: lang, study (a "study" class such as "SAT Prep" reads every area). English stays light on purpose.
- Speed: every topic carries "anchor" words, and a document is first checked for them (a word set), so thousands of topics stay quick (4,000 lines in about 0.4 s with 975 topics).
- A literary essay prompt now correctly maps to English topics; the "no false positives" test uses a school newsletter instead.

## Known limitations (kept current)
Single device, no sync. Library covers 63 topics (2026-12-13). About 100 new video searches a day. No offline mode. `app.js` is one large file. See SYSTEM_AUDIT.md.

## API and platform migration history
- 2026-12: Google's YouTube quota page lists a default of 100 `search.list` calls a day; older material said 100 units each of 10,000. Code comment and docs updated.

## Unrecognised-topics report (2026-12-13)
- Kyle asked for the catalog to grow from real use. Built: an opt-in checkbox on the review screen (off by default, only shown when typed topics matched nothing). When ticked, Build sends the plain names (max 12) to Worker `POST /gaps`; it stores a count per cleaned name in KV `GAPS` (free tier, 120-day expiry, 500 writes/day cap (free KV allows 1,000), per-visitor hourly cap). No IP, account, file, link or goal is stored. Emails, links, long numbers and sentences are dropped server-side.
- Inert until a KV namespace is bound (wrangler.toml comment explains; needs `npx wrangler kv namespace create GAPS` from the PC, free). Without it the route answers 204 and stores nothing.
- Review happens by me reading the list; nothing auto-publishes into the catalog. Privacy draft updated (section 3); still not lawyer-reviewed.
- Rejected: auto-adding crowd topics (spam/wrong content); logging in Worker Logs (cost unclear).
- Deployed 2026-12-13: Worker version 391d5d86-d6de-4371-b9e6-f8d306db721d with KV namespace GAPS (id in wrangler.toml, not a secret). Previous version 5a7cafaa-8c94-472a-b2bc-30451764000f. Rollback: `npx wrangler rollback`. Checks passed: /gaps 204 and stored, search 200, /link ok.

## Remembered topic names (2026-12-13)
- Kyle: "bring it to the app" (idea first built on the PC branch claude/intake-edit-plan, which is not on GitHub; rebuilt here from its description). When a student renames a typed topic, accepts a suggestion or keeps one as written, the original wording and choice are saved in localStorage `studyHallDemo_names` (device only, max 300, oldest dropped; not in plans, backups, accounts, or sent anywhere). Next time the same typed wording gets that name and is not flagged. Only typed topics, never file/link topics. Settings > Data shows the count and a Forget button.

- 2026-12-13 (later): Review now brings back topics from earlier days ("Bring back from earlier days"). Chosen: compute it from the existing schedule at gaps of 1, 3, 7, 14 and 30 days (max 3 a day, missed-question topics first, only topics the student actually started) instead of adding new blocks to the saved schedule. Why: no migration, works on every existing plan, follows moved topics, nothing user-written changes; only the tick is stored (`subject.recall`). Not counted in day totals or the heavy-day warning (about 5 min each). Rejected for now: new "Recall" block type (touches totals, move, sync, progress everywhere); adapting gaps to quiz results (needs per-topic scores first).

- 2026-12-13 (later): Recall timing now follows the plan. With an end date, a review gap is used only if it is at most 40% of the days left (rule of thumb from spacing research that the best gap is a fraction of the time until the test; not measured on StudyHall students). Topics with missed questions come back at 1, 2, 4, 8, 16, 30 days. Not done: pushing strong topics later (no reliable "got it" signal yet), a 3-question quick check in the box, moving a due recall off a rest day.

## Overnight catalog growth (2026-12-13)
- Built `tests/coverage.js` (sample course outlines scored against the catalog; PR #60). Network limits kept the cloud sandbox from textbook sites, so the sample is hand-collected from standard public outlines. A "held-out" sample (`h2-*.txt`) is written after the fixes for the first sample, to avoid grading the catalog on lines it was tuned to.
- Extra wording goes in `catalog/z-aliases.js` via `addAliases` (no edits to old catalog lines). The `evolution` pattern now needs a word start so "revolution" and "devolution" stop matching it.
- Batch 1 (PR below): sociology in depth, anthropology, linguistics, criminal justice, law (+76 topics, 1,051 total). Class names such as "Criminal Justice" and "Constitutional Law" now pick the government area; "Business Law" still reads as business.
- Tried and rejected: tightening the "look in every subject" fallback (accept a cross-subject match only if it covers half the entry). It broke good matches such as "The carbon cycle and nitrogen cycle" in an environmental class. Left as is; wrong matches are caught on the mandatory review screen, and new in-subject topics remove most of them.
- Deferred idea (recommendation, free): a fuzzy word-overlap fallback for lines that match no alias would catch many more phrasings than hand-written wording, but it risks wrong matches; needs its own design and a precision test.
- Batch 2 (2026-12-13): computer science depth and data science, test-prep sections, study skills, language-specific grammar (Spanish, French, German, Mandarin, Japanese), project management and a few business and personal-finance topics, first aid (+92 topics, 1,143 total). Language-specific topics carry only wording that is specific to that language, so a generic "preterite" in a Spanish class still maps to the generic past-tense topic and plans do not get two topics for one idea.
- A worksheet word ("project", "notes", "test") no longer turns an entry into a resource when the entry as a whole is a known topic ("Project management", "Cornell notes"). A bare "foundations" alias on civil engineering was removed (it hijacked "MCAT ... foundations").
- Batch 3 (2026-12-13): a third, fresh sample (`h3-*.txt`: AP unit titles, university textbook chapters) scored 93.6% before any fixes, which is the honest number at that point. Fixed with ~120 extra phrasings (economics and psychology textbook chapter names, AP Biology and AP Environmental unit titles, history events) plus 12 new topics: AP English skills (claims and reasoning, AP Language essays, tone and syntax, literary argument, narrator and point of view, short fiction, subjects and predicates) and general pathology (cell injury, inflammation, hemodynamics, neoplasia, genetic disease). 1,155 topics.
- Observed but left alone: book titles ("The Great Gatsby") are deliberately not mapped to a topic by the matcher; a student typing a title gets the "keep as written" path.
- Vocabulary and practice, second set (2026-12-13): +27 hand-written entries (KB now 63 entries, 474 terms, 159 questions) in `catalog/kb-vocabulary.js`, appended after the original KB so existing matching is unchanged. Chosen over an AI-written library (rejected earlier: cost, accuracy). Existing plans pick up vocabulary cards for matching topics through the normal path (additive). Subject kinds used: biology, chemistry, physics, history (also covers government and economics because of how class names are read), psychology. Not done: entries for languages, math beyond the original, and the many deeper catalog topics.

## Small UX fixes from the simulated students (2026-12-13)
- Fixed: very long plan or topic names scrolled the page sideways (up to 2,600 px on the dashboard); they now wrap. A phone-size test guards it.
- Fixed: unlabeled upload input, link box and the settings colour fields now have accessible names.
- Video service daily limit (HTTP 429/503) now shows a calm "resting for now" message with search links instead of a generic error and retry button.
- privacy.html now says that pasted links go to StudyHall's reader service (not stored or logged, per server/link-reader.js) and describes the optional unrecognised-topic report. The intake screen links to it. NOT lawyer-reviewed.
- simtest/run.js: the Today-task selector now includes `.trow2` (the redesign renamed it). Other simulator findings ("no Start practice button", stopwatch not on Today) look like simulator drift or ideas, not verified app bugs.
- Parked: bigger tap targets for skip link and nav; stopwatch on the Today screen.

## Practice questions for uncovered topics (2026-12-13)
- Goal: give the 742 catalog topics with no built-in practice hand-written questions, in batches, one file per subject group (`catalog/kb-practice-*.js`, pushed onto `window.KB_EXTRA`). Rule-based, $0, no AI. A topic is skipped rather than written with doubtful facts.
- Batch 1: history (64 entries, +71 covered topics, 413 -> 484). Each entry has 3 terms and 3 questions (the app also makes vocabulary-matching questions from 3+ terms, so a topic gets 6+ questions).
- Batch 2: computer science (38 entries, 53 topics, 484 -> 537 covered).
- Batch 3: government, law and criminal justice (28 entries, 42 topics, 537 -> 579 covered). These use kind `history` because a "Government" plan name maps to it.
- Batch 4: earth and space science (21 entries, 32 topics) and psychology, sociology, anthropology (25 entries, 46 topics): 579 -> 657 covered. Psychology entries use kind `psychology`; earth entries use `earth`.
- Batch 5: biology (27 entries, 43 topics: macromolecules, membranes, plants, animals, anatomy, biotech): 657 -> 700 covered. Nursing, pharmacology and first-aid topics are deliberately NOT covered: wrong answers there could affect health, so they need expert-reviewed content.
- Batch 6: physics (19 entries) and chemistry (21 entries): 700 -> 776 covered.
- The e2e "library sanity" check required 5+ terms per entry; it is now 3+ (the real minimum the practice builder needs). The definition/explanation/answer-key checks are unchanged. Reason: padding entries to 5 terms would mean inventing filler terms.
- Answer positions are shuffled by a deterministic script when entries are added, so the right answer is not always the first option.
- `kindOk` now lets a general "Science" plan use `earth` entries too.

## Mastery lock (2026-12-13, Kyle approved the spec)
- Built as its own file `mastery.js` behind flag `masterylock`, default OFF. Rollback: flip the flag (saved settings stay, nothing is deleted) or revert the PR. Cost $0, no new service or key, CSP unchanged (the existing `frame-src` for youtube-nocookie is enough; no YouTube script loaded).
- Video "watched" = about 90% of real play time from the iframe's postMessage events. Rejected: the "I watched it" honor button (Kyle chose the player), YouTube's iframe_api script (would need `script-src` for youtube.com).
- Safest defaults where the spec was open: (1) a topic whose video cannot be embedded or was never picked cannot be checked off, and a parent can approve it with the PIN; (2) a topic with no practice questions needs only the video; (3) a topic with no video block in its plan needs no video; (4) practice counts first-try answers only (otherwise 100% is reachable by guessing); (5) unchecking a not-mastered topic needs the PIN, so a mis-click does not strand a student; (6) already checked-off topics stay checked when the lock is turned on.
- Rejected: parent accounts / server-side lock (cost and scope), email recovery (needs a service). Recovery is a one-time code.
- Known limit: PIN lives on the device; clearing browser data removes it. Not verified against the live YouTube player from the cloud sandbox: ask for a one-time real check before turning the flag on for everyone.

- 2026-12-13 (later): Kyle said "turn it on". `FLAG_DEFAULTS.masterylock` is now true, so the Settings card shows for everyone. The lock itself still does nothing until a parent sets a PIN. Rollback: set it back to false (saved settings stay). Live YouTube player tracking still not verified in a real browser.

## Second visual overhaul "design2" (2026-12-13, Kyle approved the spec)
- Goal: a full look-and-layout overhaul, no new features, no space or placeholders for future features. Flag `design2`, default OFF for everyone until Kyle has seen before/after screenshots (desktop, tablet, 390px phone, light and dark) and says yes. Flag off = exactly today's look (including the `design` refresh, which is ON for everyone since PR #91). Turning `design2` on also sets the `design` class, so the earlier refresh is the base and design2 rules sit after it. Rollback: `?flag=design2:off`, or never switch the default on; to remove, revert the PRs. $0, system fonts, no new dependency, CSP unchanged.
- Inspirations (ideas only, nothing copied: no logo, icon, wording or exact color): Canvas and similar learning tools (a dark global header, a page background with white content cards, a card grid for courses, a to-do/coming-up side column, a tab row inside a course), Linear and Notion (hairline borders, calm density, strong headings), Material/Apple guidance (44px touch targets, bottom tab bar on phones).
- Order, one PR each: tokens and typography, header/nav shell, dashboard, plan/schedule, subject/topic, flashcards/practice, progress/settings.
- Chosen: keep the user's theme color (light or dark base still comes from them); design2 only changes the page background shade, accent, corners (6px/8px), borders (hairline, no shadows), type scale and layout.
- Rejected: a left sidebar nav on desktop (the schedule's sticky day changer and scroll spy measure the header height; a side rail would need new maths and risks the schedule), icon fonts or SVG sprite for nav icons (extra assets for no clear gain), changing the theme color picker.
- design2 built (2026-12-13): the seven PRs are merged or open but the flag stays OFF. Secondary features that moved: Coming up and Quick tasks went to the dashboard's side column (still the same features); settings cards flow in two columns on wide screens; phone navigation moved to a bottom tab bar. Nothing was added or removed. Kyle must see the before/after screenshots (project files `design2/`) before the default is switched: set `FLAG_DEFAULTS.design2=true` in app.js (rollback: set false).
- 2026-12-13: Kyle approved the design2 screenshots ("yes"); `FLAG_DEFAULTS.design2=true`. Rollback: set it to false (nothing saved changes). The older e2e and design tests pin `design2:off` so they keep checking the previous look; tests/design2.e2e.js covers the new one.

## Themes replace the color picker (2026-12-14, Kyle approved the spec)
- Goal: replace the free color picker (hex box, RGB sliders, swatches, "auto accent") with 20 fixed themes plus a Light / Dark / Auto switch (Auto is the default). Flag `themes`, default OFF until Kyle has seen before/after screenshots and says yes. Flag off = today's picker and each person's old color, exactly.
- Kyle's picks: remove the picker completely (no "Custom" option); every theme has a light and a dark version with a separate switch; open palettes keep their names, brand-inspired themes get our own names and no logos.
- Inspirations (ideas only; only the general mood of a main color, nothing copied): Nord, Dracula and Gruvbox and Solarized (open palettes, names kept); Periwinkle (Discord-style blurple), Grape (Twitch purple), Blush (Instagram pink), Crimson (Netflix red), Coral (Airbnb), Ember (Reddit orange), Sunflower (a warm yellow), Lagoon (teal), Midnight Green (Spotify green), Parrot (Duolingo green), Code Slate (GitHub dark/light gray-blue), Paper (Notion warm neutral), Espresso (coffee brown), Graphite (Apple-style monochrome), Ocean (a strong blue), StudyHall (our own default navy). Exact hex values are our own and were generated to pass contrast.
- Where the colors live: one THEMES block at the end of style.css, two lines per theme (`:is(html.themes,.thm)[data-theme=X][data-tone=light|dark]`). It sets the same variables the app already used (`--bg --card --panel --border --input --text --muted --danger --accent --accent-strong --accent-light`, plus `--d2-nav --d2-nav-muted` for design2's header). The `.thm` preview cards in Settings reuse the same lines, so a preview can never drift from the real theme. The names list is `THEME_LIST` in app.js.
- Saved data (additive only): `settings.theme` (theme id) and `settings.themeMode` ('auto' | 'light' | 'dark'). `themeColor` and `autoAccent` are never changed or deleted, so turning the flag off brings the old look back exactly.
- Migration (`ensureTheme()`, runs once at render when the flag is on and a field is missing): a custom color is classed dark or light with the old rule (luminance < 0.18), the mode is set to that, and the theme is the one whose background in that mode is closest in RGB. The default color (#121214) maps to StudyHall; someone who already has plans or tasks keeps a dark look (mode `dark`), a brand-new person gets `auto`.
- Contrast: every theme in both tones is generated so text >= 7:1, muted, danger and link text >= 4.5:1 on background, card, panel, input and page, white on buttons >= 4.5:1, design2 header text >= 4.5:1. tests/themes.e2e.js checks all 40 combinations with design2 on and off.
- Rejected: keeping the picker as "Custom" (Kyle chose removal), one-tone themes (Kyle chose light+dark per theme), runtime color math (hand-tuned generated values are predictable), loading brand fonts or logos.
- 2026-12-14: Kyle approved the screenshots ("yes"); `FLAG_DEFAULTS.themes=true`. Also fixed: only the first `?flag=` in a URL was read; now all are. Older e2e/design tests pin `themes:off` so they keep checking the old picker. Rollback: `FLAG_DEFAULTS.themes=false` or `?flag=themes:off`.
- 2026-12-14: Kyle found the vivid accents (crimson was the example) straining. Softened to ~55% color strength, backgrounds ~70%, for periwinkle, grape, blush, crimson, coral, ember, sunflower, midnight-green, parrot, espresso. Left as they were: studyhall, nord, dracula, ocean, gruvbox, solarized, lagoon, code-slate, paper, graphite. Only those 20 lines in the THEMES block changed; contrast tests still pass. Rollback: revert the PR.

## Generated practice for the uncovered math topics (2026-12-14, night shift window 1)
- Goal: the 165 math catalog topics with no practice questions get QLIB-style generated questions, no invented vocabulary. Result: 157 covered, 8 left on purpose (geometric proofs, constructions, proof techniques, proof writing, topology, complex analysis, history of math, test prep: numbers cannot test them honestly).
- Chosen: a new file `catalog/qlib-math.js` (`window.QLIB_EXTRA(helpers)`) instead of 92 new entries inside `app.js`. Reason: other threads edit `app.js`, and a separate file avoids merge conflicts; `app.js` gets a 1-line hook that appends the entries after the older QLIB entries so existing matches keep priority. Same loading and deploy path as the other `catalog/` files.
- Chosen: every answer is a whole number, decimal or fraction (the answer check accepts 1/2 or 0.5). Yes/no questions ask for 1 or 0. No text answers, so a correct student is never marked wrong for wording.
- Chosen: regexes anchored to the catalog topic names. Loose words (`polar`, `logic`, `vector`, `distribut`, `rates`, `interest`, `decimal`) matched chemistry, CS and economics topics and stole `Related rates` and `distributions`; `tests/qlib.test.js` now fails if an entry takes over a non-math topic or a math topic with hand-written questions.
- Rejected: reusing the 5-question concept text for these topics (already added by `questionsFor`); an `info` panel per topic (would be invented vocabulary, parked); text answers like `(x+2)(x+3)` (matching is brittle).
- Known limit: the test checks that answers are clean numbers and that the check accepts them, not that each formula is mathematically right. About 100 sample questions were read by hand and every answer recomputed or checked; a wrong formula in the rest is still possible. Report any wrong answer and fix that generator.
- Rollback: delete the `<script src="catalog/qlib-math.js">` tag in `index.html` (the `app.js` hook does nothing without it). Nothing saved changes.

## Rename to StudyMeadow (2026-12-14, Kyle chose the name)
- Goal: the app is called StudyMeadow everywhere a student sees a name. studymeadow.com is taken; studymeadow.app is free but NOT bought yet (needs Kyle's yes, about $8.20 first year). Details and the switch plan: STUDYMEADOW_RENAME.md.
- Chosen: rename visible text only. Kept storage keys, theme id, calendar ids, cache name, repo, Worker and Firebase ids as they are so no saved data or URL breaks.
- Header now says "StudyMeadow" in one piece (the old "Smart" part was hidden on phones, which would have left "Meadow").
- Known risk for later: moving to a custom domain starts students on an empty browser store; a backup notice must ship before the domain is connected.
- Rollback: revert the PR; nothing saved changed.

## 2026-12-14: Domain-move backup notice
Browser storage is per address, so plans saved on the github.io address will not appear on studymeadow.app. Added a dismissible dashboard notice (only on *.github.io, guests with plans, snooze 1 day) that offers the existing backup download. It reads/writes no study data, only a snooze key in the existing backup bookkeeping entry. Remove after the move period.

## 2026-12-14: Autonomous mode run 1 (afternoon, Balanced)
Shipped (all via PR, independent QA before merge): save-failure notice stays on screen with a backup button, first corrupt-state backup is kept (#199); test countdown on plan cards behind flag `countdown`, default OFF until Kyle approves screenshots (#200); print layout for plans and schedule (#201); hand-written practice options shuffled once so the right answer is no longer A 43% of the time (#202); library check that duplicate question stems may not increase beyond 21 (#203).
Rejected / deferred (do not re-find): flashcard keyboard shortcuts (low value vs. input-focus clash risk); moving the Firebase refresh token out of localStorage (CSP + `esc()` mitigate, no fix needed); bundling the 74 catalog scripts (touches CSP, deploy copy and script order; needs a real-network measurement first, see roadmap); nursing/pharmacology vocabulary (earlier decision: needs expert-reviewed content, ask Kyle).
Needs Kyle's yes: `save()` drops uploaded file data (keeps the name) when browser storage is full; a real fix means moving files to IndexedDB, which touches saved user data.
Known and not fixed: the right answer is the longest option in about half of the hand-written questions (needs rewriting, not shuffling).
Lessons: QA caught a units bug, an NaN date and weak tests on #200 and dark backgrounds printing on #201 that the author's own tests missed, so keep the independent review. The autonomy script cannot change the stop time once started.

## 2026-12-14 (evening): file trimming when storage is full is mostly moot
The earlier finding that `save()` drops uploaded file contents when browser storage is full only applies to files still held in localStorage. On every load `migrateFiles()` moves file data to IndexedDB (`studyHallDemo_files`) and keeps just a `stored:'idb'` marker, and new uploads go to IndexedDB first. So the trimming only happens in browsers that block IndexedDB (some private modes), where the file was never in IndexedDB. No saved-data change was made; the full-storage warning now stays on screen with a backup button (#199). Revisit only if real users hit it.
Also: nursing/pharmacology vocabulary was added on Kyle's request (#206). Its fact-check was done from the reviewer's knowledge of introductory texts, not live sources, so it is study material, not medical advice (each entry says so). The right answer is the unique longest option in about 50% of hand-written questions; a ratchet test (limit 51%) stops it getting worse while per-subject rewrites are planned (roadmap G2).

## 2026-12-14 (night): phone tap-target audit found nothing new
A measured 390 px audit listed controls under 44 px (`.xbtn`, `.tlink`, `.btn-small`), but the app already enlarges them under `@media (pointer:coarse)` (style.css, "Touch screens" block), and a default Playwright browser is not coarse-pointer, so those counts are not what a real phone shows. Remaining real gaps are small native checkboxes (14 to 22 px) and `.day-pill` at 43 px wide when seven pills share a 390 px row. Not changed: dense-layout risk, and new visual work waits for Kyle's screenshot approval. If revisited, measure with `isMobile: true, hasTouch: true`. No horizontal overflow and no unlabeled form fields were found at 390 px.

## 2026-12-14: Worker accepts several origins
`ALLOWED_ORIGIN` is now a comma-separated list. The request's Origin is echoed only if listed, otherwise the first entry is returned (browser blocks it). wrangler.toml lists studymeadow.app and the github.io origin. Takes effect only after a Worker deploy (npx wrangler deploy from the PC; rollback npx wrangler rollback). Drop the github.io entry after the move period.

## New welcome page, flag `welcome2` (2026-12-14, Kyle approved the spec and the headline)
- Goal: the first screen a new student sees should say the app is for anyone who wants a learning schedule, not only exam students. Copy is Kyle's: "StudyMeadow" and "A day-by-day study plan made by us for you". Off by default; on only after Kyle approves before/after screenshots (`/mnt/project-files/welcome2/`). Rollback: leave `FLAG_DEFAULTS.welcome2` false (or `?flag=welcome2:off`).
- Patterns borrowed (ideas only; no logos, images or copy). Source: general knowledge of these products' public first-run screens, NOT live-checked pages, so treat as design inspiration, not citations:
  - Duolingo, Khan Academy: one clear promise in a line, one big main action, a gentle second option ("try a sample") for people who are not ready to commit.
  - Notion, Todoist: show a small picture of the real product (a task list) instead of describing it, so the value is clear in 3 seconds. Here: a static "Today" example card, marked "Example".
  - Quizlet: three short benefit steps rather than a long manual; detail lives one click away. Here: 3 cards, the full 7-step guide kept behind "How it works".
  - Canvas, Notion: reassurance about data and cost near the main button. Here: "Free. No account needed. Your data stays in your browser."
  - Layout: two columns on wide screens (promise left, preview right), a single column on phones with the buttons above the preview.
- Chosen: only existing theme variables, system fonts, inline SVG icons, no new dependency, no stored data. Buttons call the same `goAdd()` / `addSamplePlan()` as before.
- Kyle's rule on new features: only if clearly useful. Added none; the preview is static and the cards reuse existing text. Rejected as bloat: animated hero, testimonials or user counts (would be invented), a sign-up prompt, a "choose your goal" quiz, any image or illustration download.
- Tests: `tests/welcome.e2e.js` (copy, buttons, three screen sizes, axe in all 20 themes in light and dark, flag-off screen unchanged).
- 2026-12-14 (autonomous mode): Right-answer-is-longest rewrite done in 7 PRs (#210-#216): wrong options lengthened per subject, right answers and questions unchanged (checked by a structural compare and reviewer reads, which caught a swapped answer and ~20 arguably-correct distractors). Unique-longest share 53% to 18%; ratchet in tests/kb-integrity.js lowered to 25%. New entries must keep wrong options similar in length to the right one.

- 2026-12-14 (Kyle approved): days off per plan built as flag `studyDays`, default off (spec team/specs/G3-study-days.md). Kyle chose: re-flow unfinished, not-yet-started blocks on save; moving a topic onto a day off by hand is allowed but the planner never schedules there; per plan only, no global default.
- 2026-12-15: Kyle approved the welcome2 screenshots ("Yes, turn it on"); `FLAG_DEFAULTS.welcome2=true`. Older tests that clicked "+ New plan" on the empty screen now click "Create my plan" (or either). Rollback: `FLAG_DEFAULTS.welcome2=false` or `?flag=welcome2:off`.
- 2026-12-15: days-off part (a) only: planner, pace math, editor. Move shifting by study days and recall gaps (spec part b) are deliberately deferred; do them before turning `studyDays` on. QA found and we fixed: skip counter leaking after many days off, false "finishes by" note when no study day is in range, stray select tag.
- 2026-12-15: days-off part (b) done: moving later shifts followers to the next study day, recall spacing counts study days and skips days off. Flag `studyDays` still off until Kyle approves screenshots of the editor row.
- 2026-12-15: Kyle approved the Study days screenshots ("i want it to turn on"); `FLAG_DEFAULTS.studyDays=true`. Rollback: set it false.


## Navigation and theme previews (2026-12-16)
- Match the active navigation button and aria-current to the actual view. Keep the existing Dashboard return action inside plans.
- Preserve all 20 palettes and saved IDs. Keep the StudyMeadow thumbnail green even when another palette is active and refresh previews when Auto changes tone. The new Appearance layout and copy are enabled with `themePicker` after Kyle’s approval. Set it false to restore the earlier layout.
- Progress uses actual timer seconds for the total and seven-day chart. Math questions show superscripts without changing answer checking or saved data.

## Landscape across themes (2026-12-16)
- Keep the existing sky and hills across all preset palettes and app views. Use each palette background where no custom sky colors are defined. The illustrated welcome keeps its own scene. The meadowBackdrop override still turns off the shared scenery.

- 2026-12-17: The unrecognised-topics list (KV `GAPS`) was empty, so no catalog topics were added. Made the opt-in on the review screen clearer (still off by default, anonymous, names only). Rejected: a live counter in the weekly QA report, because reading KV from GitHub Actions needs a Cloudflare API token stored as a secret (or a new authenticated Worker route); the QA issue instead carries a one-line reminder of how to check. Revert: revert the PR.

## 2026-12-18 · Phase 4 local implementation

Kyle asked to implement the prototype and test topic quality with simulated course materials. A-20261218-qsm2 covers local work. Deployment and enabling planFlow by default remain undecided.

The compact new-plan view is opt-in. Students must review topics before saving. Preserve a single explicit course outline in source order by default. Mixed inputs and learning goals can call for prerequisite ordering.

Earlier attempts treated exam headings as administrative text and lost actual assessed material. Selecting every short remainder also picked up exam formats. The current approach requires catalog evidence or explicit selection for titles following exam labels. Ambiguous labels stay available for review. A short statistics PDF also exposed that counting lines can misidentify the normal font size. Use text volume to refine that estimate.

## 2026-12-18 - Phase 4 assessment wording

Independent QA rejected 8c336a4. Filtering whole lines by negative keywords lost course titles and let unfamiliar qualifications select topics. Split weekly cells first, require complete affirmative catalog matches for assessment statements and keep ambiguous matches unchecked for review. Keep the original citation and the exclusion heading boundary. The form and detector still ship together under A-20261218-9bv0.

Independent QA rejected 00625f6 despite passing simulations. A quiz reminder could swallow a whole weekly row. Split semicolon-separated weekly objectives before checking assessment wording. Keep ordinary titles available, recognize explicit midterm, final and passive statements, and keep known omissions out of uncertain evidence. Check the new wording against both layouts.

Independent QA rejected 0c94042. Separate contrasting clauses and comma-linked predicates while preserving lists. Recognize negative labels and parenthetical exclusions, and restart a list at a positive topic heading. Repeat the checks with the website catalogs available.

Independent QA rejected 36b4932. Treat short midterm and final labels as assessments. Keep uncertain negative instructions and ambiguous course titles unchecked. Match articles and compound topic names, and recognize annotated exclusion headings before processing bullets.

Independent QA rejected 4f2d217. A catalog match can refer to a subtopic. Compare the included and excluded terms, retain uncertain matches for review, check exclusions in later weekly columns and separate parenthetical exceptions before splitting a list.

Independent QA rejected a6fd0aa. Parse parenthetical exclusions and explicit alternatives before splitting lists. Preserve uncertain section entries for review and distinguish weekly reminders from deferred material.

Diff review of 35dd08a identified additional exclusion headings, statistics titles and administrative reminders. Reproduced nine cases and added regression checks. Formal QA did not return a verdict before the plan limit.

Independent QA rejected 458e385. Establish boundaries between lists before splitting individual topics. Treat weekly restrictions consistently after semicolons and in columns, keep other exams unchecked, and read topics enclosed in an exam label.

Independent QA rejected e202e19. Unknown exclusions should not invalidate a separate affirmative list. Recognize catalog word stems and plurals, check weekly cancellations and separate adjacent exam statements.

Independent QA rejected 9289b5c. Distinguish clauses by their verbs and check each weekly note separately. A cancelled quiz does not cancel a lesson. Recognize additional science aliases.

## 2026-12-18 - Phase 4 release criteria

Kyle confirmed on December 18, 2026 that the app has no users yet. For this combined release and both Phase 4 tasks, this decision supersedes earlier detector acceptance criteria. Only four findings block release during QA.

- A topic disappears without being offered for review.
- The app crashes.
- Data is lost.
- An existing test fails.

A topic offered with the wrong checkbox state is a known limitation. Leave it for later. Stop pursuing rare exam wording. After the d49767d omission, Kyle authorized one fix and one final independent review. If that review fails, stop and ask Kyle. A pass still requires the normal green PR process and live verification.

Known limitations from QA include extra suggestions from weak matches (Mean Value Theorem also suggests mean, median and mode), combined topics that include an excluded subtopic (DNA structure and replication), and unchecked material in mixed or parenthesized exam statements. Weekly reference-only material can be preselected and a cancelled quiz can appear for review. Students must check the list before scheduling.

## Phase 4 release exceptions for dropped topics

Kyle accepts missing topics in these four cases as known limitations for this release only. Defer fixes for these cases.

- "You can't pass this exam without knowing photosynthesis"
- "The test includes t tests and the normal distribution; ANOVA is extra credit reading only"
- "Thermochemistry. Chemical bonding." under a unit heading
- "mean value thm"

The detector may omit topics from the review list in these cases. Students may need to add them manually. Other omissions remain subject to the release criteria above.

## 2026-12-18 - Release owner and wider wording exception

Kyle transferred the Phase 4 release from Codex to Claude Code and accepted all missed-topic wording in the detector as a known limitation for this release. This replaces the four-case list above. Students can add a missed topic by hand on the review screen. A crash, lost data or a failing existing test still blocks release. No further detector wording fixes belong in this release.

## 2026-12-18 - Premium syllabus reader, 20 plans a month, developer dashboard

Kyle asked to start building the Haiku reader, set Premium to 20 study plans a month, asked for a popup on the free syllabus reader (it may be wrong, we are sorry, Premium is better, 1 month free) and asked for a developer account and dashboard. The 20 replaces the earlier plan of 5.

- Claude Haiku 5.5 instead of Sonnet 5.5. On 32 made-up cases Haiku was right 96 of 96 times, Sonnet 32 of 32 and the rule-based detector 5 of 32, at about one sixteenth of Sonnet's price.
- Everything ships switched off. Turning it on needs an approved monthly amount, approved screenshots and the privacy text in PREMIUM_LAUNCH.md.
- The limit and the budget live in one Durable Object. KV and the Cache API cannot count reliably when two requests arrive together.
- Firebase custom claims and the student's own Firestore record were rejected for the allowance. Claims need a server key, and students can edit their own record.
- The first dashboard shows totals only and can change nothing, because it is protected by a password sign-in.
- New plan now opens the older form if a browser mixes cached files from two versions (found in the Phase 4 review).
- The review also found that a file with tens of thousands of exam sentences can freeze the detector. Real syllabi are not affected. Left for later.

## 2026-12-19 - Premium: $0.75 per member, screenshots and privacy policy approved

Kyle set the most one Premium member may cost to $0.75 of AI a month, approved the popup and dashboard screenshots, and agreed to update the privacy policy. The cap runs on the member's Premium month, like the 20 plans, so one free month cannot use two caps. The owner account is not a member and only obeys the total budget. Kyle then approved a total of $5 of AI a month for everyone together, continuing each month until changed, and approved merging the Premium code switched off once independent review passes. The setting stays 0 until Premium is turned on.

## 2026-12-19 - One place to add files on a new plan

Kyle noticed two places to add files on the New plan screen. The Course materials section under Customize is gone there. Files and links added beside Topics were already kept in the plan's Materials tab when the plan is built, and files dropped anywhere on the page now join that same list. The edit screen and Materials tab are unchanged, because that is where saved materials are managed. Boxes under Customize no longer stick out past the right edge.

## 2026-12-19 - Premium: units, order and wrapped tables

Kyle's first live test (a 5-page Calculus II syllabus) gave wrong module names, a random order and clear topics marked unclear. Causes: PDF table rows were flattened, so the quotation check failed on wrapped cells; units were never read; the built-in catalog then guessed subjects ("integration" matched chemistry) and sorted by them.

- The order and units now come from the material. A stated schedule wins over chapter numbers; without one, the lowest section number comes first.
- An exact topic name in the material counts as evidence when the AI's quotation is slightly off.
- With real Haiku the same syllabus was right 4 of 4 times (27 topics, units and order), both ordering cases 2 of 2, and the 10 earlier cases 10 of 10. These runs used the one-time test budget, about $0.02.
- The simpler review screen (`calmReview`) was built behind a flag. Kyle approved it for everyone, free users included, the same day. `FLAG_DEFAULTS.calmReview=false` brings the old screen back.

## 2026-12-19 - Premium reader instructions tuned on harder made-up syllabi

Kyle approved up to $3 of the one-time test credit. Haiku cannot be trained through Anthropic's API, so only the instructions in `server/premium.js` changed. Every case was made up.

- Fixed: review sheets for an exam that is not cumulative ticked older topics; "part 1 / part 2" lectures became two topics; a course description without topics produced words like "power"; chapter-only schedules could lose the chapter number.
- New rule: topics only for some students (honors, graduate) are listed as unsure.
- Tried and dropped: "always separate topics joined by and". It split single topics such as "Basis and dimension". The rule now goes by meaning.
- The test set and runner are in `C:/workspace/StudyMeadow-AI-Test/tune`, outside this repo. Compare old and new instructions there, on cases neither has seen, before changing them again.
- The Claude account allows only a limited number of reads at the same moment (24 at once was too many). Check that limit before Premium opens to students.

## 2026-12-19 - Harder simulated students, typed answers and the Enter key

Kyle asked for the four bugs found by the hand-played student test to be fixed and for the hourly simulator to be tougher.

- Enter on Build my schedule did nothing because the Enter shortcut caught every id starting with `ik-`. It now catches only the add-a-topic and link boxes.
- Right answers written as `x = 8`, `1,000`, `1 1/2`, `50%` or `12 cm` were marked wrong. `1 1/2` was also read as 11/2. A unit or letter counts only if the question itself uses it, so `8x` and `12 kg` stay wrong. Rounded answers such as 0.33 for 1/3 stay wrong on purpose.
- The simulator averaged 5.0 stars while missing all four bugs, so it now has journeys that check results and limits on the stars. On the code before the fixes it reports all four.
- The lost plans with two open tabs and the forgotten timer change what is saved, so they are a separate PR that waits for Kyle.

## 2026-12-20: Two open tabs no longer overwrite each other (issue #257)
- Cause: `save()` wrote this tab's whole state, so a tab that had not seen the other tab's new plans or quick tasks erased them.
- Fix: before writing, `save()` re-reads the stored data and adds plans, quick tasks and assignments (by id) that another tab created and this tab never saw. Items this tab knew about and deleted stay deleted. No data shape or migration changed.
- Not covered: two tabs editing the same item (last save wins), and a deletion made in one tab while the other tab still shows the item (it can come back on that tab's next save).

## 2026-12-19 - Two open tabs and the forgotten timer (waits for Kyle)

- Two tabs: the last tab to save used to erase what the other one had saved, including whole plans. Reused the tested merge from account sync rather than writing a second one, so the guard in `tests/sync.test.js` now allows `app.js` to use the pure merge only. Flag `tabSync`.
- Timer: chosen limit is 4 hours without a tap or key press. A shorter limit would cut real study from a book with the phone locked. The alternative, asking the student how long they studied, needs a new screen and Kyle's approval.
- Old wrong totals are left alone: the app cannot tell which ones were real.
- #258 (another session, same day) kept whole plans and tasks added in another tab. This merge replaces its code, because it did not cover two tabs changing the same plan, the timer or settings. Its tests in tests/edge.e2e.js are kept and pass.

## 2026-12-19 - A syllabus pasted into the Topics box

- Cause: typed text never went through the clean-up that uploaded files get, so office hours, breaks and grading rules were scheduled as topics.
- Chosen: a separate check for pasted text that only unticks lines. Rejected: sending pasted text through the upload reader. It keeps comma lists as one topic, drops lines without showing them and would rename what the student typed.
- The check stays off for short lists, because a typed name is the student's own choice. Rules match labels and whole phrases, not single words, so "Monetary policy" and "Break-even analysis" stay topics. If a rule is ever wrong, the line is still on the screen and one tick restores it.
- "Week 1" at the start of a topic name is kept as typed. Removing it would be a silent rename.

## 2026-12-19 - "Did you mean ...?" for misspelled topics (approved by Kyle 2026-12-20)

- Plain closest-name matching over whole topic names was not enough: it turns correct names into wrong ones (cosmetology into cosmology). Chosen: correct word by word, then suggest only if the corrected name is a real topic.
- Measured on names not used while writing the rules: 25 of 31 unrecognised misspellings got the right suggestion, 6 got none and none were wrong; 3 of 164 correct names outside the catalog got a needless suggestion. Those three are now exceptions and tests, so a new list should be used for the next measurement.
- Missing a misspelling is cheaper than a silly question, so short single words are left alone.
- Kyle approved the screenshots on 2026-12-20, so the flag `spellHint` is on for everyone. Rollback: set its default to false.

## 2026-12-19 - Missed days: spread the work out (approved by Kyle 2026-12-20)

- Problem: after six missed days, "Move all to today" put seven topics (about 7 hours) on one day although the due date was 15 days away, and the message said one topic had moved.
- The message now counts every topic that moved. This part is on for everyone.
- New choice "Spread over my remaining days", behind the flag `spreadMissed`. Kyle approved the screenshots on 2026-12-20, so it is on for everyone. It uses plan order, not High priority first, because moves and the Mastery lock use plan order.
- When the work does not fit at the normal pace, the days are filled evenly rather than past the due date, and the student is told if a day reaches 5 hours. Refusing to move anything would leave the student with the same overdue list.
- Kyle decided on 2026-12-20: the last day before the due date stays free for review only, for spreading and for new plans. New plans: see the next entry.
- How that was read (not Kyle's words): the due date itself stays free too, earlier days get more topics before the review day is used, and if the day before is a day off the last study day before it becomes the review day. Only when no earlier study day is left are the remaining days used, and the student is told.

## 2026-12-20 - Study calendar: pick days and hours (flag `studyCal`)

- Kyle approved the look and asked for it to go live the same day, so the flag is on.
- Kyle asked for a calendar in the add and edit plan screens where students pick study days and the hours for each.
- Picked days are the only study days in that period. Rejected: treating them as extra hours on top of the normal pace, because "I picked Tuesday" would still put work on Monday.
- Topics that do not fit go after the last picked day with a message. Rejected: overfilling the chosen days (ignores the hours) and dropping topics.
- Spare time is shared evenly over the picked days, so the first days are not filled up first.
- A topic stays on one day unless the student gives it more days (see the next entry), so one longer than the day's hours goes over.
- Compared with main on 540 generated plans without picked days: every schedule was identical. Rollback: set the flag default to false; saved days are kept but ignored.
- "Spread over my remaining days" uses the picked days and their hours when there are any to come. Without that it put missed work on days the student had not picked. The review day is not kept free there, because the student chose each day.
- QA re-check (2026-12-20): keeping finished topics in place first made today's hours look free again, so every later save added another topic to today. Finished work now counts toward today's hours and today's even share, so saving without changes leaves the plan alone. Known and left as is: a topic that is only partly finished moves as a whole to the next picked day, with its ticks and recorded time.

## 2026-12-20 - New plans keep the last day before the due date free for review (approved by Kyle 2026-12-20)

- Kyle decided the rule. `generateSchedule` and `spreadPlan` share one helper, `learnDays`, so both read it the same way.
- The pace is raised before the review day is used. At the limit of 10 topics a day the review day is used before anything goes past the due date, because a late topic is worse than a lost review day.
- Saved plans are not rebuilt on load. Saving an edit to an existing plan rebuilds it, so its topics can move earlier then.
- No flag: rollback is reverting the PR. Plans already built stay as they are.
- Picked calendar days (`studyCal`) are left as the student chose them; the review day applies to topics placed after them.

## 2026-12-20 - One topic over several days (flag `splitTopics`)

- Kyle approved the screenshots on 2026-12-20 and asked for it to go live: `splitTopics` is on. Rollback: set its default to false in `FLAG_DEFAULTS`; saved `topicMeta[topic].days` is then ignored and nothing is lost.
- Third QA re-check (2026-12-20, PASS): a topic that Spread squeezed onto fewer days goes back to its chosen days at the next save, even if no new days opened. This follows the spec (nothing is shortened without asking); the note then says the topic runs past the date. Known and left as is: in rare plans with several split topics finished out of order, the first unchanged save after that can still shift an unfinished block by a day; the next save leaves it alone and nothing is lost. The version before these fixes did this more often.
- Merged with the review-day rule: a split topic first tries to finish before the review day; if it cannot even at 10 topics a day, it may use the review day and the note says no day is left for review; only after that does it run past the due date.

- Kyle approved the spec and set the maximum at 7 days instead of 3.
- With up to 7 days, cutting only practice is not enough, so vocabulary and review may be cut too, but only when needed. The video is never cut. Pieces are at least 5 minutes, and a message says when a topic has too little work for the days asked.
- Each practice part starts with a different question set where the library has enough questions.
- A topic already started on an earlier day keeps its days. Dividing the rest again would move work the student may have planned around.
- Ticking a split topic marks one day, not the whole topic. Otherwise the first tick would finish days that have not been studied.
- Compared with main on 1,080 generated and moved plans without split topics: identical with the flag off and on.

- An independent QA review failed the first version: the Mastery lock could be passed by ticking practice days, re-adding a started topic lost its remaining work, progress could move between practice parts, and days chosen on the first New plan screen were dropped. The first design rebuilt every part and copied progress over by position. Replaced by: finished blocks never move or change, and only the unfinished rest is divided again (`resumeParts`). Every finding has a test in `tests/split.e2e.js`.

## 2026-12-21 - Payment server speed (speed edits approved by Kyle)

- Kyle approved small speed edits on the test server. A paid Cloudflare plan or a rebuild would need a separate yes. The edits cut the calls to Stripe and to our own ledger (Cancel renewal and Keep Premium 22 to 12).
- Measured on the test server with Kyle's own clicks: medians of 1 to 3 ms and a highest of 7 ms, with 0 of 43 finished requests over 10 ms. Before: medians of 4 to 11 ms, and 3 of 36 over. The two runs were on different days, so part of the difference may be chance.
- So there is no measured reason to buy Workers Paid or to move the payment work into the ledger. Look again if a new student's checkout, which is not measured yet, goes over 10 ms.
- Kyle saw these numbers and said yes. The live server was updated on December 21, 2026 (version `437a0e09-2de5-4756-a7bf-8bdf178f2f1c`). Rollback: `npx wrangler rollback b7da3385-d7b2-4944-8ea5-1710bd99d44e`.

## 2026-12-22 - One chat for Kyle: Claude leads, Codex reviews in the background (approved by Kyle 2026-12-22)

- Kyle found the multi-AI workflow overwhelming and asked to work only in Claude Desktop. Claude Code is lead developer and coordinator; Codex is an independent read-only reviewer that Claude runs itself. Kyle relays nothing.
- Built on supported pieces only: a helper script (`team/codex-review.mjs`), a project skill (`codex-review`), CLAUDE.md wording, and three project hooks (SessionStart prints the shared checkpoint, Stop refreshes it, PreToolUse blocks `gh pr merge` of a high-risk change that has no passing Codex review of its head commit). Workflow: `team/SINGLE_CHAT.md`.
- Costs $0: Codex uses the signed-in ChatGPT subscription only (`OPENAI_*`/`CODEX_*` variables are removed, API-key sign-in is refused). On a usage limit or outage the review is recorded as LIMITED or UNAVAILABLE, never as a pass; only Kyle can waive it.
- Rejected: a desktop shortcut or launcher (`StudyMeadow.cmd`, needs the user to start it, bypassed when opening the normal Desktop app); having Kyle paste prompts between chats; letting Codex edit files; sending the whole repo to Codex by default (`--context` is opt-in); falling back to paid API billing.
- Rejected: auto-approving the helper through a `permissions.allow` rule in project settings. Permission settings stay Kyle's to change.
- Tests: `tests/codex-review.test.mjs` (fake Codex, temp repo). A live round trip with a deliberately buggy synthetic file was run on 2026-12-22: Codex returned FAIL with two correct findings, and the fixed commit returned PASS in diff-only mode (a later run in repo-read mode found one more issue in the same file).
- Model routing (Kyle, same day): the right model for each part, not one model for everything. Opus 5.6 for architecture and important decisions, Opus 5.5 for features, Sonnet 5.5 for everyday work, Haiku for small fixes with a bigger model checking them, Fable 5.2 for second opinions on the hardest questions, Codex as reviewer. Default effort. Table in `team/SINGLE_CHAT.md`. This supersedes the earlier "Sonnet by default, Opus 5.6 only if truly needed" setting for work done in this repo.
- Codex reviewed this change many times (18+ rounds by the last count) in full-size rounds, never reaching a PASS, and found real problems in each early round and increasingly contrived ones later (merge guard bypasses through quoting, partial reviews, stale heads, cross-repo merges, and others). A separate independent Opus QA pass then said FAIL on the merge guard (apostrophe and `bash -c` bypasses, PowerShell not covered, the Stop hook able to return a blocking exit code, Codex context mode able to read secrets, contradictory verdicts, renames). The guard was rewritten to accept only one plain `gh pr merge NUMBER` form, the Stop and SessionStart hooks now always exit 0, Codex runs with a minimal environment and a clean copy of tracked files, and each case has a test. Findings we deliberately did not act on: (1) a waiver from Kyle overrides a recorded FAIL, because waiving is his explicit decision; (2) the "origin is a fork of another repo" case (origin is assumed to be this repo's real remote); (3) the "saved-data code is risky" check is a heuristic on changed lines and hunk headers, so a change deep inside a long function can be missed. The path rules and Claude's own judgment cover that; the skill says so. Known false alarms: any command text that mentions merging a PR (a PR body, a commit message) is refused by the guard; use `--body-file` or `-F`.
- Rollback: delete the three hooks from `.claude/settings.json`. Nothing else depends on them.
- Accepted limit (2026-12-22): a Codex PASS stays valid for the same commit if main moves on later, as long as the base it was reviewed against is still part of main. Requiring the exact current merge base would force a new review after every unrelated merge. Revisit if two risky PRs ever interact.

## 2026-12-22: Waiver for the single-chat PR (decided while Kyle was away)
- The PR that adds the review tool and its merge guard (#288) could not get a Codex PASS. Codex reviewed it live in 11 rounds; every real defect it found was fixed and tested (177 checks). Each round then returned new, narrower items instead of a PASS.
- Independent read-only QA passed commit 4fd6820. Later commits only add fixes for Codex findings and tests.
- Kyle's words, 2026-12-22 08:25: "I trust whats being setup and you guys can merge and do what you need to do without my approval. Just dont dont do anything i definitely wouldnt approve of." On that basis the PR is merged with a recorded waiver instead of a Codex PASS.
- Open Codex findings left for a follow-up, and why they count as far-fetched:
  - Secret filter is case-sensitive (a lowercase `authorization: bearer` header slips through). Needs someone to commit a real token in that spelling.
  - A saved-data change hidden by marking `app.js` binary in `.gitattributes` escapes risk detection. Needs deliberate tampering with git attributes.
  - Most guard bypass tests omit the commit pin, and the context-exclusion test does not assert that `.dev.vars`, `.netrc` and `auth.json` are absent. These are test-strength gaps, not live defects.
  - A fake Codex set through `MEADOW_CODEX_CMD` can write a PASS; a PASS stays valid after main moves on. Both need local control of the environment, or are the accepted limit noted above.
  - QA notes: `touch` can wait about 6 seconds on a held lock; `.github/copilot-instructions.md` is not removed from the review copy.
- Nothing here touches app code, saved student data, Cloudflare or Firebase. Rollback: remove the `hooks` block in `.claude/settings.json`, or revert the PR.

## 2026-12-22 - Account sync could delete every plan (fixed)

Kyle allowed work on saved data as long as it makes the data safer and never leaks it.

- Bug: sync compares this device with the last agreed copy (the "base"). A plan that is in the base but not on the device counts as deleted by the student. The base was stored before the plans themselves were, and it was trusted even when the device's plans were missing or damaged. Reproduced on main: a full browser, or a damaged or missing account copy, followed by a reload, deleted every plan from the account and so from all devices. Two tabs syncing at the same moment could delete a plan that had just arrived from another device. "Use my account copy only" after a background sync did the same (found by the reviewer).
- Fix: the base moves only after the plans are stored on the device, one sync round keeps one base through its retries, a tab reads what other tabs stored before it syncs, and the base is dropped when the device's own copy is missing or unreadable, or when the student chooses the account copy. Without a base sync only adds. Nothing syncs in the background while that choice is open.
- Bases stored by the old code have no `v`. Anything it names that the device lacks is treated as lost, not deleted, because old damage looks the same as a deletion. This covers whole plans, tasks and assignments, not cards inside a plan. So a deletion made just before this update, and not yet synced, can come back once. Rejected: dropping old bases whole, because then an older copy on a laptop could replace a newer edit from a phone.
- Cost of the choice: on a browser that is full, a deletion made on another device can come back after a reload. A plan that returns is better than a plan that is gone.
- Not chosen: refusing to sync when many plans disappear at once. Students do delete everything on purpose, and the cause is now fixed.
- Plans over the cloud size limit (900,000 characters) now give a clear message instead of "Offline or busy" forever.
- No stored shape changed and there is no migration, so rollback is reverting the PR.
- Tests: `tests/datasafety.e2e.js` and three engine tests in `tests/sync.test.js`; they fail on the code before the fix.

## 2026-12-22 - Shared computers, full browsers and "Clear all data"

- Leak fixed: on a shared computer attached files went to IndexedDB, and remembered topic names, video results and the copy of damaged plans went to localStorage. All of them stayed after sign-out, against the privacy page. They now stay in the tab's sessionStorage, and sign-out removes everything of ours there. Files left by earlier shared sessions are removed at the next start once they are a week old and nothing names them.
- A full browser used to erase attached files from memory to make room. Now the saved video results go first, the files stay in memory until the page closes, and the student is told and offered a backup. Leaving the page with something unsaved asks first.
- Unused files get a week before removal, because another tab may still be building the plan they belong to. When signed in, unused files are removed only after the first sync, because the plans that name them may still be on their way.
- "Clear all data" left copies of the plans behind and removed files of other accounts on the device. Both fixed. When signed in, the question now says the plans also go from the account. Study time stays in the account until the account is deleted.
- No stored shape changed. Rollback: revert the PR.

## 2026-12-22 - Complete restores and automatic safety copies

- Importing a backup brought back plans and quick tasks only. Assignments and study time were silently left out, which matters for guests moving to studymeadow.app. Import now adds them too. It only adds: nothing already here is changed, and each day keeps the larger study time.
- Flag `safetyCopies` (on): once a day the saved plans are copied to a separate IndexedDB database (`studyHallDemo_safety`) on the same device. If the saved plans are missing or unreadable at the next start, the newest copy is brought back with a message. Last 5 days of use, at most 30 days (a school break), never on a shared computer, never sent. A signed-in verified account uses its cloud copy instead.
- Trade-off: a deleted plan stays in those copies for up to 30 days. The privacy page says so, and Clear all data and account deletion remove the copies.
- A backup with empty slots inside a plan could make every later start a blank page. Such slots are now dropped when plans load, and a failed import is undone.
- Flag `copyList` (off until Kyle approves the screenshots): a list in Settings to bring back a plan deleted by mistake.
- The privacy page also said the video search receives only the topic. It also receives the module, level and plan name, so the text now says that.
- Rollback: set `safetyCopies` to false (existing copies stay unused), or revert the PR. The stored plans have the same shape as before.
- 2026-12-22 Study plan quality, last review round: `C++` and `C#` count as separate topics in a sentence; a table's date may be in a later column; "this Friday" on a Friday is today, plain "Friday" is next week; when new topics land on the test day itself the plan note says how many. A picked day may run 10% over its hours on purpose (`PICK_SLACK`). Kyle allowed merging PRs 293, 294 and 297 this once without a full Codex pass, after fixes and a separate Claude review. Rollback: revert the PR.
- 2026-12-22 Saved work, last review round: a topic removed on one device stays removed when another device only edited something else in that plan (it still comes back whole if it was studied there meanwhile), and its unfinished blocks go with it. A backup file that only points at a file stored in this browser does not get that file. A backup in which a file could not be read says so and does not count as a backup. Rollback: revert the PR; the saved format is unchanged.
- 2026-12-22 Reading messages: a sentence that asks for topics ("make sure you know a, b and c") is read by `askedFor` in `intake.js`. Checked with 4,680 generated sentences, with symbols, formulas and names such as "Good Friday Agreement" (`tests/quality/sentences.js`): every topic is ticked and nothing else, where the version before ticked extra greetings or sentence parts in many of them. A known topic that the message reader leaves out is offered unticked instead of disappearing. A cancelled test date is ignored.
- 2026-12-22 Unseen study materials (launch check C2): 25 new made-up sheets, laid out like sheets that real teachers put online, plus one real public college syllabus. First runs were poor where the old samples were perfect (contents pages, "I can" lists, question lists, test blueprints, tables that lost their columns, long syllabi). `tidySheet` in `intake.js` now takes the layout off each line before anything is read, by shape alone and never by subject. `scheduleIn` reads only the class schedule of a long syllabus and says so. A photo in which hardly a line is found is read again without its table borders (`withoutLines` in `intake-ui.js`). The sheets are in `tests/quality/unseen*.js` and run with the others. The syllabus is not in the repo. Rollback: revert the PR; nothing saved changes.
- 2026-12-22 Overdue card and long videos (phone report): on a 390px phone the Overdue rows put plan name, topic, time and button in one flex row, so names broke word by word; rows now stack (name on the full width, then time and button). A topic showed "About 3 h 42 min" because its saved video was a 3 h 42 min lecture and Watch time followed the video length. Moving a topic to today does not change its minutes (tested), and an overdue topic counts in Overdue, not in Today, until moved. Watch time now follows the video up to 90 min (`videoWatchMin`); the video keeps its real length. For plans already saved with a long video, nothing stored is rewritten: `blockMin` shows (and totals) a Watch block planned at more than 90 min as 90, watched or not and whatever video is attached, so finishing it or replacing its video never changes a total. An earlier version rewrote the saved number on load; Codex found five rounds of two-device sync edge cases with that, so it was dropped for a read-time cap (no saved-data change). A new automatic pick prefers a video of 90 min or less. An already saved long video is not swapped (the review found that could drop a lecture the student had started); only its planned time is capped. Not done: the Worker's ranking still allows a long lecture when nothing else matches (a Worker deploy from Kyle's PC would be needed). Rollback: revert the PR.
- 2026-12-23 Right material for every topic (Kyle: "go, algebra and a&p"): in a sample of 120 topics with practice, 12 got another subject ("The endocrine system" in AP Psychology got algebra, because "system" is an algebra word there). Cause: material was matched by single words, and plans whose name is not in `KINDS` accepted math. Now the topic map decides the subject first (`materialOf`, `catalog/material.js`). On the 2,130 course-outline lines in `tests/coverage`, topics with practice went from 962 to about 1,990, mostly because everyday wordings now reach entries that already existed. Thirteen new generated practice sets (slope, line equations, rational expressions and equations, asymptotes, variation, angles, circles, power rule, polynomial operations, polynomial division, radical equations, binomial expansion). An independent review rejected the first version: it took the first entry of ANY allowed subject, so "Intermolecular forces" in Chemistry got Newton's laws, and "Function of the kidney" in a plan called Finals got algebra. Now subjects are searched in order, own subject first, and `tests/material.test.js` checks that. Known costs: opening a large plan set is slower (review measured 437 to 605 ms on reload with 10 plans of 40 topics), and while one device still runs the old version, marks both devices put on the same practice block between syncs keep only one side if the two versions show different questions there (with the same questions they combine, because `versionToStore` then stores the old version number). Accepted limit: a tab that was left open since before the release still runs the old rules, does not know `qv` 2 and can show such marks beside its own questions until it is reloaded, and marks made there in that time stay on the wrong questions; every online load fetches the new version (`sw.js` is network first), the calculus change had the same limit, and no change in the new version can teach an old tab the new questions. Practice answered before this change was compared with the live version for 3,424 topics in 12 plans (two question sets each, with and without `qv` 1): every question is the same, and `tests/legacy-questions.json` keeps a sample of that check. Marks with `qv` 1 keep the calculus questions they were earned on; the Codex review found that the first version reused that number. 16 advanced or proof topics that used to get practice for a different skill (Laplace transforms got two-equation systems) now honestly get none; they are listed in `tests/qlib.test.js`. Existing cards are never removed, so a plan made earlier can still hold a wrong-subject card. Rejected: tightening each word pattern one by one, because every new wording would need another one. Rollback: revert the PR; saved data is unchanged apart from the existing `qv` mark on answered practice.
- 2026-12-23 More unseen class sheets, for Algebra and A&P (Kyle's alpha classes): 14 new made-up sheets, labelled before their first run. On the first run 7 of the first 8 and 3 of the next 6 had a mistake. Fixed in `tidySheet` and `interpretEntry`: "Lesson 3: Order of operations" was taken for the title of a worksheet (881 of 6,576 tries with a lesson, chapter, unit or section number in front of a catalog topic, on the live site too; 19 now, all with a worksheet word in their own name), lab stations, points after a topic, "Part A: No calculator", "cont.", "dont need to know" without the apostrophe, and "covers the following sections". Not done: a topic with a section number ("5.1 Power rule") can get slightly different practice than without it (14 of 564 topics); changing that later would move questions of answered practice, so it needs the `qv` care.
- 2026-12-24 Mini practice tests (Kyle; flag `miniTests`, on since Kyle approved the screenshots on 2026-12-24): the fixed set of 5 becomes a test whose length fits the topic: 3 or 4 for long multi-step math, 8 by default, 10 to 20 for quick drills (`catalog/mini-tests.js`). Reading-type topics use only their hand-written questions, so 5 to 10. Nothing is made up; the general "Concept" filler questions are gone from these tests, and no question appears twice. A times-table drill was added for mini tests only; each multiplication fact comes once in a test, so a single table has 12 questions and several tables have up to 20. 2 tries, then the answer shows; with the Mastery lock 3 tries, then the question is marked wrong and the answer shows. Only first tries count toward the lock's pass mark (Kyle first pressed "any right answer within 3 tries" on the card, then wrote that it was the wrong answer; read as the other option). An independent review found this could be walked around with "Same questions again", so with the lock on a test with any miss continues only with another set; topics whose library is not larger than a test (772 of 828) can be taken again, with the questions and choices in another order, and 56 more topics have only a few extra questions, so their next test repeats most of the last one (there is nothing else to ask, and refusing would lock the topic for good). When two devices each answered a part, the end of the test shows Finish test. A test is finished when every question is over, right or wrong; with the lock also the pass mark is needed. Saved data: question version `qv` 3 (4 for a topic split over days, half the length) and `mMiss[i]` may hold the number of wrong tries (3 = answer shown) where it held `true`; old code only checks that it is set. Practice with marks from before keeps its questions. Once the flag is on, changing a size changes the questions under saved marks, so it needs a new `qv`. Known limits: on a library topic split over three days the third part often repeats the first; a tab still running the old version shows `qv` 3 marks beside other questions until reloaded (same limit as `qv` 2); two devices answering the same question between syncs keep one device's count of tries; under the lock, a 3 or 4 question test needs every first try right at an 80% pass mark. Written essay answers are not graded. Rejected: storing the questions or their number in the plan (more synced data), and counting any right answer within 3 tries toward the lock (guessing among 4 choices would pass). Rollback: set `miniTests` to false.
- 2026-12-24 Premium reader, topic groups (Kyle: "each topic is labeled a new week of work. Fix that please"): the prompt told the AI to use the material's own unit name, so a syllabus laid out by week gave groups called "Week 1", also shown under each topic in the plan. The prompt now asks for subject groups, and `subjectUnit` in `server/premium.js` removes the usual week, day, lecture, exam and date labels if the AI still gives one, by a fixed list of patterns, so an odd label can get through (a group with nothing else takes the name of its first topic). Plans already saved keep their names. Exam weeks stay out of the topics; the sample gives week numbers, not dates, so there is no test date to fill in. Rollback: revert the PR and deploy the Worker.
- 2026-12-25 Day list redesign (Kyle: screen too busy, too boxy, too much green, wanted Canvas-style): flag `listDay`, on at Kyle's request after he picked the teal color from three mockups. Day = collapsible header, topic = bold subheading, steps = plain rows each with a Start button, one thin color bar, full desktop width (date column left). Light tone gets pale cards. Old card layout stays when the flag is off (tests pin it off). `simpleDay` (one-row cards) was the first try and stays off. Rollback: `?flag=listDay:off` or set the default false.
- 2026-12-25 Review checkpoints (Kyle: the review is confusing, break it up, every few days with the past few days of material, between modules/days, needed to pass with the parental lock, 75%; "only put lock on for students with the parental lock"): flag `reviewStops`, on since Kyle approved it by card the same day, without a Codex review (his choice for this PR; an independent Claude QA pass was done twice). They are computed from the schedule instead of being saved as blocks, so existing plans get them without a migration. Topic practice keeps its own 80% lock mark; checkpoints have a separate one. Rollback: set the flag to false.
- 2026-12-25 First sync safety (Codex found holes in the combine question): (the automatic check after the email link is tapped is PR #330, not this one.) Nothing uploads while the "combine or add plans" question is open or the first account check is unfinished (PR #334); a startup read that never answers is dropped after 30 s and retried; if an account copy appears between the first look and the first sync, `sync()` takes a `guard` and the student is asked instead of being merged silently. Tried and rejected: waiving Codex (needs Kyle's yes). Known and left: signing out or reloading while the question is open still skips it on the live site.

## 2026-12-25 - Launch check, batch 1
- Finishing the last step on the topic page now completes the topic at once (`settleTopic`, before: only topics split over days; the others counted only after a reload). Undoing a step opens it again. With the Mastery lock on, steps alone still never complete a topic.
- The bottom bar and top navigation open a page at its top. "Up next" leaves out finished topics.
- Day list: the date column on computers is drawn on the day, so it is as tall as the day. The scroll-to-top button sits in the middle there: on the right it covered the Start buttons, on the left the topic checkboxes.
- Only an undo opens a finished topic again. Doing a step never does: a topic removed from a plan and added again is still finished but has new, open steps (found by the independent review).
- Left as is: two devices each finish one of the last two steps after an undo. Every step is kept, but the topic needs one tick by hand.


## 2026-12-25 - Launch check, batch 2: radicals
- Topics such as "Simplifying radicals" got exponent-rule questions (x^2 * x^5, bacteria), because one library entry served both. They now get their own generated practice, chosen by the wording (simplify, add, multiply, divide or a mix).
- Practice already answered keeps its old questions: new question versions 5 and 6, used only for these topics (saved marks hold no questions, see `questionVersion`).
- Left as is: "Joints" and "Muscle contraction" share one hand-written set, as do "Tissue types" and "Anatomical terminology". Right subject, but broad. Splitting them also needs a new question version, so do it together with other content work.

## 2026-12-25 - Launch check, batch 3: practice that fits the topic
- Problem: one set served a whole chapter. "Joints" and "Muscle contraction" had the same questions, "Heart" and "Blood typing" too, and "One-step equations" got multi-step ones.
- Fix: `FOCUS` (`catalog/focus.js`) picks a closer set after `materialOf()` chose the subject and the broad set. 20 new anatomy sets (120 terms, 80 questions) and 47 generated algebra sets, one per skill; existing narrower library entries are used where there was one. `materialOf()` itself did not change, except that fluid balance and the pancreas now have material.
- Topics that name several things ("Heart and blood vessels") or a whole system keep the broad set.
- Saved work: answered practice keeps its questions and its marks. New practice uses question versions 5 and 6. A topic that already has flashcards keeps those and gets no second set.
- Undo: do not revert the version 5 and 6 code, because marks earned on a closer set would then sit beside the broad questions. To switch it off, give tests without answers versions 3 and 4 again in `questionVersion`. A tab still open on the old page has the same mismatch until it reloads (known and accepted).
- Found by the independent review and fixed: generated math reached a chemistry topic ("Mixtures and separation techniques"), and combined topics ("Brain and spinal cord") lost half their content.
- Rejected: changing the rows of `materialOf()` (every saved test and card would move), and loosening word patterns.
- Tested by putting generated answers back into their questions with a separate small calculator (`tests/focus.test.js`), not only by shape.

## 2026-12-25 - Launch check, batch 4: Chemistry and Biology practice that fits the topic
- The same change as batch 3 for Chemistry and Biology. New hand-written sets in `catalog/focus-science.js`, and calculations in `catalog/focus-chem.js` (moles, limiting reactants, gas laws, pH, half-life and so on).
- A chemistry calculation set may stand in for a hand-written broad set. That is allowed only for the subjects in its `kinds`, so algebra sets still never reach a chemistry topic.
- No new question version was needed: a chemistry or biology test answered since batch 3 was stored as version 3 or 4, because there was no closer set to differ from.
- Common topics that had no practice have some now (rows in `catalog/material.js`): succession, dihybrid crosses, flowers, unit conversions in chemistry, resonance, pOH, heat of formation, light and spectra.
- Whole-chapter topics ("Acids and bases", "Photosynthesis") and topics that name several things keep the broad set.
- Every calculated answer is worked out a second time in `tests/focus.test.js` from the text of the question alone.
- Found by the independent review and fixed: typing "+2" for a charge or "40 g" for a mass was marked wrong (`units` in `typedNum`), 13 topics got a wrong set ("Mass-energy equivalence" matched "valence"), and rows in `catalog/material.js` changed old practice of topics that already had some. Those rows now match only names that had nothing; a comparison with the live version over question versions 0 to 4 shows no other change.

## 2026-12-26 - No "Sync now" button; saving to the account is automatic
- Kyle: "remove the sync feature". Read as the button and the word: students did not know what it meant. Plans still save to the account by themselves, because without that an account would lose plans between devices.
- What the button was needed for now happens alone: a failed save is tried again (30 s, then doubling, up to 10 minutes), coming back online saves at once, steady typing is saved at least every 3 minutes, and other devices' changes arrive on coming back to a tab (after a minute) or every 5 minutes in an open tab. An open tab stops asking after 30 minutes without a touch, to stay well inside the free Firestore limit.
- Signing out still saves first. If that fails and work would be lost (shared computer, or a full browser), the student can try again, stay signed in, or sign out anyway. "Try again" shows only when a save is possible; otherwise the message says why (email not confirmed, a question to answer).
- Undo: revert the pull request. No saved data changed shape. Tests: `tests/autosave.e2e.js`.
- Older faults on the live site, found by the independent review and fixed with it: a sign-up whose verification email could not be sent left the tab on the guest's plans (they later went up unasked, and on a shared computer stayed behind); a reload at "Add the plans on this device?" lost the question; a save could start while an account was being deleted; a second save during "Combine both" brought the question back and stopped saving.
- Two new optional fields in the stored sign-in (not in the plans): `askGuest` (that question still waits for an answer) and `unsent` (the confirmation email could not be sent).
- After the second review: signing out or coming back to the tab asks the account at once after a long outage; the app opens at an unanswered "add this device's plans?" question; an answer in one tab closes it in the others; background saves never redraw over a playing video or an open editor; requests give up after 25 seconds. When the server ends a sign-in (for example a changed password), the card asks for the password and goes on, instead of saying "offline" for good.

## 2026-12-26 - Profile menu and sign-in screens (flag `profileMenu`, on)
- Kyle: a profile icon at the top right with everything in a dropdown, and signing in "like other apps". Kyle saw the screenshots and chose to switch it on (2026-12-26).
- The menu replaces the Settings tab. Themes and sound are inside the menu itself; longer things (backup, deleting the account) stay on the Settings page and the menu opens it at the right place.
- Sign-in is a page, not a pop-up: it holds the confirm-email and combine steps too, and works with password managers. The rules did not change (18+, shared computer, email confirmed before anything uploads). `accounts.js` stays the only code that touches accounts.
- Not included: "Sign in with Google". It needs changes in the Firebase console and in the security policy of the page.
- Undo: set the flag to false. The suites that sign in through the old account card (accounts, datasafety, autosave, together, premium-pay) run with the flag off, so that way back stays tested; `tests/profile.e2e.js` covers the new screens.
- Undo: set the flag to false.
## 2026-12-26 - Simulated-user report of 12-25 (issue #343): checked on the app first
- Most of the "top five" were out-of-date checks in `simtest/`, not app problems. Practice now says "Start test" (mini tests), the Today card already has a "Start" timer button, a finished Today shows "Completed" instead of Start, `ik-goal` has `aria-labelledby`, and a topic list left undecided (for example "lecture 3 notes") correctly saves no plan. The simulator was fixed to match; it still reports what a student would really not find.
- Real finding: the day-list arrows are 32px on phones. New flag `tap44` makes them 44px under 600px wide; on by default at Kyle's standing rule for finished no-cost work. Rollback: set its default to false (or `?flag=tap44:off`).
- Rejected: adding a second stopwatch or a second "Start practice" button to satisfy the old checks.

## 2026-12-26 - A second tab stops asking "Combine both?" once the first tab has answered
- **Problem:** the autosave test failed now and then in CI. The cause was in the app: with StudyMeadow open in two tabs, the second tab kept asking about combining plans after the first had answered, or asked it needlessly when it read the account between the first tab's upload and its note that plans are combined. It saved nothing until answered. No plans were lost.
- **Decision:** when that note (the base) appears in storage, a tab that still asks closes the question and saves normally (`accounts.js`, storage listener). A longer wait in the test was rejected: it would have hidden the fault.

## 2026-12-28 - One page per topic, civil engineering practice, question wording
- Kyle: "everytime you click onto a activity you load into a new page and have to leave the page to go to the other activities". The four activities were on one page, but three were closed behind a small "+", flashcards opened the plan's Flashcards tab, and nothing led to the next topic. Flag `onePage` (on): everything is open, a bar stays at the top and jumps between the activities, flashcards are answered in place, and the next unfinished topic is offered at the end. A redraw (videos arriving) keeps the reader's place. The second "Back to plan" button in an empty practice box is gone on this page. Suites that test the old way pin the flag off. Undo: `?flag=onePage:off` or set the default to false.
- Wrong practice found with real civil engineering course lists: Poisson's ratio got school ratios, Bernoulli's equation got differential equations, pipe flow and Reynolds number got collisions, shear strength of soil got farming. Soils, surveying, structures, concrete, aggregate demand and supply, and Laplace transforms had none or were left out. 21 new hand-written sets in `catalog/focus-civil.js`; every number is worked out again in `tests/civil.test.js`.
- FOCUS rows can now name the plan they need (4th value), and such a row may replace generated math. Practice answered before keeps its questions (versions 2 to 4 unchanged for these topics, tested). Over the 2,130 outline lines in `tests/coverage`, only topics that had no material, the two corrected Fluids topics and the reworded questions below differ from the version before.
- Corrected: the squeeze theorem question had bounds that cannot both hold left of the point (its answer changes with it); "Apartheid ended under Mandela" (the laws were repealed before he was president); a question on early humans and fire with two right answers; three unclear wordings.
- `tidyQ` cleans "1x^2", "x^1", "+ 0" and "1 units" only when a question is shown. The stored question, its key and its answer do not change.
- Checked by hand: one sample of every generated math question outside the focus sets, and the answer of almost all hand-written questions. Not every wrong option was read.
