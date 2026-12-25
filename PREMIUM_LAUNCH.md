# Premium syllabus reader: what exists and how to turn it on

Built December 18, 2026. The Worker with the ledger was deployed with AI off on December 19, 2026. Kyle then approved turning AI on with the $5 monthly total, for testing on the owner account. The offer stays hidden from students until `aiPlans` is true (step 7).

## Kyle's decisions
- Premium includes **20 study plans a month**. This replaces the 5 a month in the earlier planning notes.
- Students who use the free syllabus reader see a popup: it can be wrong, we are sorry, we are working on it, and Premium gives better results. The offer is 1 month free.
- Kyle needs a developer account and a dashboard.
- December 19, 2026: one Premium member may cost at most **$0.75 of AI per Premium month** (`MEMBER_CAP` in `server/premium.js`). Kyle approved the popup and dashboard screenshots and the privacy policy update.
- December 19, 2026: at most **$5 of AI a month for everyone together**, every month until Kyle changes it. Set `AI_MONTHLY_BUDGET_USD = "5"` when Premium is turned on. The per-member cap alone does not limit the total, because anyone with a new account can claim a free month.

- December 20, 2026: the free month is replaced by a **7-day trial with 3 plans** and no card. Then $4.99 a month with 20 plans. Plans made with Premium become view only when it ends. The full design is `docs/superpowers/specs/2026-12-19-premium-payments-design.md`.
- December 20, 2026: **no member limit**. Kyle adds AI money as membership grows and is warned when it is time. Each increase above $5 a month still needs Kyle's yes.

## Payments: what exists (server only, selling off)
- `server/stripe.js` reads Stripe, `server/membership.js` keeps the ledger in step with it, `server/billing.js` has the routes. The ledger in `server/premium.js` decides who has Premium, from paid invoices only.
- Nothing can be bought or tried until `SALES_ENABLED` is "true" and the Stripe key, webhook secret and price are set. Trials need this too, so nobody gets a trial without a way to continue.
- [Stripe setup and sandbox checklist](STRIPE_SETUP.md). Settings has billing controls behind `billing` (off). Keep both billing and aiPlans off pending separate launch approval.
- **Warnings to Kyle:** the dashboard, and a daily check (`.github/workflows/premium-check.yml`) that opens a GitHub issue. "Soon" at half of the month's AI money, at two-thirds of next month's, or when only 3 more students can join, whichever comes first (at $5: after 5 members). "Now" at 80%, or when new students have to wait. The check runs once a day, so a day with many new members can go past "soon".
- **To raise the AI budget (needs Kyle's yes to the amount):** change `AI_MONTHLY_BUDGET_USD` in `wrangler.toml` and the test that checks it, add credit in the Anthropic account, then deploy.

### Money set aside (built December 21, 2026, local only, not deployed)
- A sale or a trial may only use AI money that is not promised yet. Set aside for this calendar month: every member's unused plans at the highest price ($0.0153 each), $0.31 for a renewal that falls before the next month (UTC), also after cancelling while the student can still resume, and while a payment is disputed, because the dispute can be won (resuming is never blocked, so its place must not be sold), the unused plans of running trials, and $0.31 for each payment page or slow payment. Two students can no longer both take the last place.
- A payment page keeps its place until Stripe says it is over. One that Stripe never made lets go after 31 minutes. Refunded and ended memberships let go at once. A deleted account stops being a member after a day, and its place goes with it.
- A running read that is shorter than the longest keeps the rest of its $0.0153 set aside until it is done, because a failed read gives the plan back.
- A member in the 7 extra days after a month change sets aside $0.612: the late payment and the next renewal can both fall in this month. A second payment on its way keeps its own room, also while the account is a member. No account ever counts for more than its $0.75 a calendar month.
- A payment that began in an earlier month and is still unconfirmed sets aside $0.612, not $0.31: paid on January 31, it renews on February 28, so February can hold two sets of plans (December 23, 2026).
- Trials need everything set aside plus their $0.10 to fit below 80%. A trial or owner read never uses money that is set aside for members.
- The free repeat of a lost answer waits (`repeat_reserved`) if it could take money or daily calls from plans not used yet, or from the next paid month when that can start this month (also while renewal is off). The app then says that trying again uses a plan.
- A student whose own $0.75 for this calendar month has no room for 20 more plans, or who had 20 failed reads this month, cannot buy again until next month (`buy_later`).
- `remaining` shows only plans that would be accepted today at the highest price. `short` says why there are fewer.
- **Next month counts too (December 22, 2026).** One member can read 20 plans before a renewal and 20 after it in the same calendar month, $0.612 at the highest price. A sale needs that much free next month as well, after the same amount for every renewing member and open payment page. Members at the highest price: $5: 8. $15: 24. $20: 32. Raising the budget opens more places at once.
- Before this, 16 members could join at $5 on January 20. When all of them read 20 plans before and 20 after their February renewal at the highest price, 314 of the last 320 readings were refused. Now 8 can join and all their readings work.
- **What counts as a plan:** each reading that finds topics. A failed reading does not count. A draft the student discards does count, and so does a reading of changed files for the same plan. So 20 a month means 20 successful readings, which can be fewer than 20 finished plans. The app says this before each reading.
- **Not covered:** failed reads are not set aside. They cost real money and can use up that member's own $0.75 and plans, but not the plans of other members. A lower budget in a later month also breaks the promise, so lower it only while there are few members.
- **There is no member limit** (Kyle, December 20). The numbers above are only how far the AI money goes at the highest price. When it is all set aside, new students wait until Kyle adds money, and he is warned before that. Members who already pay keep everything. A normal long syllabus costs about $0.003, a fifth of the highest price, so real spending is much lower.
- One small ledger record, `claims`, holds these figures. It is made by itself from the saved accounts and made anew every day.
- **After a rollback and a new deploy:** nothing to do. The older Worker does not keep `claims` up to date, so the ledger makes it anew before the first sale, trial or reading after every start. Reading 500 accounts takes about 20 ms on a PC, so status checks do not do this. `node qa/allowance-simulation.mjs` shows the numbers and times.

### When Premium ends (built, flag `premiumPay` off)
- Only plans made with Premium become view only. They can still be read, exported, imported and deleted. Free plans always work. Nothing saved is removed or changed, and editing returns when the server confirms Premium.
- Offline: a renewing member keeps working until 7 days after the paid date. A trial or cancelled membership ends on its known date.
- It works only while `premiumPay`, `aiPlans` and `accounts` are all on.
- **Order to turn it on:** 1) deploy the Worker, so `/premium/status` sends the server time `now`. 2) Check that a signed-in account gets it. 3) Turn `premiumPay` on, after `aiPlans` and Kyle's yes. 4) In the same change that turns `billing` on, set `premiumSold` to true in `app.js` (line 4). A test fails if this is forgotten. Never set it back to false.
- **To stop selling later:** turn `billing` off, but leave `premiumPay` on while anyone has a subscription. `premiumSold` stays true, so no account can be deleted without a confirmed stop of its renewal.
- **Undo (only while nobody has a subscription):** set `premiumPay` to false first. Only then roll the Worker back, because without `now` the app cannot read the answer and closes plans after 7 days.

### Test server
- `wrangler.test.toml` is a separate copy of the Worker, `studymeadow-test`, with its own ledger and the Stripe sandbox price. Nothing on it reaches the live server.
- Its `ANTHROPIC_API_KEY` is a made-up value, so it cannot spend AI money. Sandbox keys go only here, always with `-c wrangler.test.toml`.
- `qa/practice/` is its practice page, at https://studymeadow-test.12kyleheadrick.workers.dev. It buys, cancels, keeps and changes the card with made-up cards. The real site never has it. Its address must be on the allowed list of the Firebase key.
- Remove it with `npx wrangler delete -c wrangler.test.toml`.

### Sandbox results (December 20, 2026)
- Passed with made-up cards: buying, sales tax, declined card, failed renewal, paying the failed bill with another card, full refund, Cancel renewal, Keep Premium, cancelling in Stripe, and the server steps of deleting an account. Stripe's notices reached the ledger within about 3 seconds.
- Found and fixed: Change card opened a page that said "Payment method added", but the subscription kept charging the old card. It now opens Stripe's full portal, where the student clicks the plan, "Change payment method", adds the card, selects it and clicks Save. Adding alone changes nothing, so the app must say so. A renewal then charged the new card.
- **CPU time, before the speed edits (December 20):** checkout, refresh, card, resume, cancel and Stripe's notices had medians of 4 to 11 ms, and 3 of 36 requests went over 10 ms (highest 12). The Free plan allows 10 ms.
- **CPU time, after the speed edits (#279, December 21, test server):** 0 of 43 finished requests went over 10 ms. Main server, median / highest: Refresh 3 / 7 (17 requests), Buy when already a member 2 / 3 (3), Change card 1 / 1 (3), Cancel renewal 3 / 4 (5), Keep Premium 3 / 4 (5), Stripe's notices 3 / 6 (10). The ledger is counted separately: 1 ms or less in all 104 calls. Five more refreshes were cut off by the browser and are left out.
- **CPU time, still not measured:** a new student's real checkout, the first notice after a purchase, and a busy day. A new purchase needs a new test account. Small samples: measure again after the first live deploy, and before selling.
- Not tried: cancelling on Link's own page, disputes, and the 7 extra days in real time (automatic tests cover the last two).

### Stripe settings for later (Kyle enters keys himself, never in chat)
- Notices to send to `/stripe/webhook`, with API version 2025-03-31.basil or later: `checkout.session.completed`, `checkout.session.expired`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.paid`, `invoice.payment_failed`, `charge.refunded`, `charge.dispute.created`, `charge.dispute.updated`, `charge.dispute.closed`.
- Restricted key. Write: Checkout Sessions, Subscriptions, Customer portal. Read: Invoices, Payment Intents, Charges, Disputes, Prices.
- Retries: 1 week, then cancel the subscription.
- Check in the sandbox: ending a subscription also stops its open and draft invoices; the results above cover the rest.
- Known gaps for the app part: a subscription Stripe ended early cannot be kept or bought again until its paid month is over (`keep_premium`, then `ended`). Part refunds and refunds of older months are visible in Stripe only.
- Secrets: `npx wrangler secret put STRIPE_KEY` and `npx wrangler secret put STRIPE_WEBHOOK_SECRET`. The price id goes in `STRIPE_PRICE_ID`.
- Undo: set `SALES_ENABLED` to "false" and deploy. Members keep Premium and can still cancel. Existing subscriptions are charged until they are cancelled in Stripe.

### Fixed before selling (December 22, 2026, not deployed)
- Every charged deleted account and unknown subscription is listed on the dashboard, not only the latest. An entry goes away when it is solved: a full refund, an ended subscription, or a student found. Both kinds are looked at every day until then, without a limit on number or age. A part refund does not clear one.
- "Stripe does not have it" only counts when the key can also see our own price. A key of another Stripe account or mode finds nothing while students are still charged, so then nothing is cleared, freed, cancelled or sold, and the daily check warns Kyle every day.
- A payment page that Stripe never made no longer blocks the cleanup of a record.
- An expired page that Stripe does not know gives an error (`processing`), never the old address. After a day the student can start again.
- Renewal stays off while any payment is disputed or lost, also an older one. Up to 3 disputed payments per subscription are looked at each time.
- If Stripe gives up on a renewal early, the student still has all 7 days and can subscribe again at once. This uses Stripe's `cancellation_details.reason`, tried only with made-up records: check it in the sandbox.
- After a failed read, a member can no longer use AI money set aside for other members. Their own unused plans give way first, and the app shows the lower number.

## How it works
- `premium.js` shows the popup and calls the Worker. `server/premium.js` checks the Firebase sign-in, the plan allowance and the budget, then asks Claude Haiku 5.5.
- The AI also returns each topic's unit and whether the material states a study order. A stated order (such as a weekly schedule) is kept; otherwise the lowest section number comes first.
- The student reviews every topic before anything is scheduled. Excluded and uncertain topics are listed unselected.
- A plan counts only when topics come back. Failed reads are free to the student, up to 20 a month. Reviewing the same files again does not use another plan.
- The trial can be claimed once per account, lasts 7 times 24 hours and ends by itself. It may use at most $0.10 of AI. Trials and the owner account stop at 80% of the monthly budget, and the rest is for paying members.
- Before each call the Worker reserves the highest possible price in one place. If it does not fit the monthly cap, no call is made.
- The Worker stores an account id, dates, counts and cost. It does not store or log course text. It also keeps a random request id and a fingerprint (hash) of the text, which cannot be turned back into text, to avoid charging twice. A year after Premium ends everything is removed except the date of the trial, so it cannot be claimed twice.
- Accounts are 18+, so Premium is too.

## Topics from a written request (flag `aiTopics`, off; needs `aiPlans`)
- "Suggest topics for me" under the goal box: the student writes what they want to learn, without files, and gets a topic list on the same review screen. It counts as one of the 20 plans and uses the same ledger and caps. The highest possible price is below that of a file read.
- The Worker must be deployed with this version first. An older Worker refuses the request (`invalid`) before any cost.
- To turn on: deploy, try real requests with the owner account (`?flag=aiPlans:on&flag=aiTopics:on`), Kyle's yes to the screenshots, then set `aiTopics` to true together with or after `aiPlans`. Undo: set it to false.

## Cost (measured with made-up material, December 18, 2026)
| | Cost |
|---|---|
| Short syllabus | about $0.0005 |
| 5-page syllabus with 27 topics | about $0.002 |
| About 25 pages | about $0.003 |
| Highest possible for one read | under $0.02 |
| A member using all 20 plans | usually under $0.05 a month. The server stops at $0.75 per member per Premium month, and per calendar month. 20 plans at the highest price cost about $0.31, so normal use never reaches it |

Cloudflare: the ledger uses a SQLite Durable Object, which the Workers Free plan includes.

## Turning it on
1. Approvals: done December 19, 2026 (total of $5 a month, $0.75 per member, popup and dashboard screenshots).
2. Privacy policy: done, `privacy.html` covers the Premium reader. It has not been reviewed by a lawyer.
3. Kyle, on the Windows PC: create an API key in the Claude Console with a spending limit, then run `npx wrangler secret put ANTHROPIC_API_KEY`. Never paste the key in chat or in a file.
4. Kyle: run `npx wrangler secret put ADMIN_UIDS` with the owner's account id from Firebase (Authentication, Users, User UID). The dashboard works after this step and a deploy, even with AI off.
5. Set `AI_ENABLED = "true"` and `AI_MONTHLY_BUDGET_USD` to the approved amount in `wrangler.toml`, then run `npx wrangler deploy`.
6. Test on the live site with `?flag=aiPlans:on` before changing the default.
7. Set `aiPlans` to true in `FLAG_DEFAULTS`. `detectorNotice` alone shows the apology without the Premium offer and can go live earlier.

At the first deploy, check CPU time per request in Cloudflare. One read measured about 6 ms on a PC, and the Workers Free plan allows 10 ms. If reads fail with error 1102, keep Premium off and ask Kyle before choosing a paid plan.

The first deploy with the ledger may not be undoable with `npx wrangler rollback`, because it adds a Durable Object. Check Cloudflare's documentation before that deploy.

Undo: set `AI_ENABLED` to "false" and deploy, or set the flag to false. The free reader keeps working either way.

## Developer dashboard
`admin.html` on the live site. It is read-only, hidden from search and not linked. It shows AI spending against the cap, plans read, failures, trials, members, warnings and payment problems. The Worker checks the owner's account id, so finding the page gives no access. Sign-in lasts about an hour, or until the page is closed or reloaded. The owner account has no plan limit but still obeys the cap.

## Not built yet
- Finish the separate view-only plan and account deletion review before launch.
- A stronger owner sign-in such as a passkey. Add it before the dashboard can change anything or show student records.
- Removing the Premium record automatically when a student deletes their account. The privacy policy says it stays for about a year.
