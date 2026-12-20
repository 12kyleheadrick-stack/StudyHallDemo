# StudyMeadow Premium payments: design

December 19, 2026. Status: **approved by Kyle on December 20, 2026**, with his changes to decisions 3 and 8. Going live still needs a separate yes.

Sections 1 to 5 are for Kyle. Sections 6 to 13 are the rules the builder works from.

Labels: **[Decided]** Kyle decided it. **[Proposed]** shown to Kyle earlier with no objection, and approved with this document. **[New]** first raised here.

## 1. Why, and what success looks like

Premium reads a student's course files with AI. On 32 made-up test cases it got every one right, and the free reader got 5. It needs to pay for itself and be fair to students. Without a limit, a student could set up every class in the first week, cancel, and keep everything.

It works if:
- A student can try Premium without a card, pay, cancel and come back without help from Kyle.
- Nobody is charged by surprise, and nobody loses study data.
- AI spending cannot pass the monthly amount Kyle has set ($5 today), and Kyle is warned early enough to raise it before a paying student notices.
- Guest mode and free plans work exactly as they do now.

It has failed, even if the code works, if a paying student is locked out because our server or Stripe is down, a deleted account keeps being charged, or a free plan ever pauses.

Not included: yearly prices, coupons, school licenses, extra-plan purchases, gift subscriptions, emails sent by us, refunds issued by our code, and any attempt to stop a technical person from bypassing the pause.

## 2. The offer

| | Free | Trial | Premium |
|---|---|---|---|
| Price | $0 | $0, no card | $4.99 a month, renews |
| Length | no limit | 7 days, ends by itself | until cancelled |
| Plans read with AI | 0 | 3 | 20 a month |
| Who | everyone | verified accounts, 18+, once | verified accounts, 18+ |
| When it ends | | plans made with Premium become view only | same |

All **[Decided]**. The trial replaces the free month. Trial plans count as plans made with Premium.

## 3. Decisions for Kyle

Kyle approved these on December 20, 2026. Rows 3 and 8 are his changes. He left Stripe details to the builder's judgment.

| # | Question | Recommendation | Why, and the alternative |
|---|---|---|---|
| 1 | What happens when Premium topics are added to a plan made without Premium? | Premium makes a **separate new plan**. The free plan is not touched. The screen says so before anything is read. | Keeps your rule that free plans never pause, with one mark per plan. If the topics joined the free plan and never paused, a student could type one topic, add the whole class with Premium, then cancel. Pausing only some topics in a plan is possible but confusing and much harder to build. |
| 2 | What if the student is offline, or our server can't be reached? | Trial or cancelled: pauses on the known end date, even offline. Renewing: stays open 7 days past the paid date, then asks the student to connect. If we have never had an answer: stays open for 7 days. | A paying student is never locked out by our outage on the day before an exam. The cost is at most 7 free days. |
| 3 | How many members can join? | **No member limit.** Kyle adds AI money as membership grows, and is warned when it is time. | Each $4.99 sale leaves about $4.33 after fees, and one member can never use more than $0.75 of AI a month, so members pay for the increase. Warnings are in 7.7. The monthly amount never rises by itself: each increase needs Kyle's yes. |
| 4 | What if Stripe doesn't approve Managed Payments? | **Don't sell yet.** Ask Stripe what is missing, then look at another company that handles sales tax, such as Paddle. | Selling through ordinary Stripe would make you responsible for sales tax and disputes. That is possible later with an accountant, but not as an automatic backup. |
| 5 | What is the refund policy? **[New]** | Full refund if asked within 14 days of the **first** payment, or any time we charged by mistake. After that, cancelling stops the next charge and there are no part-month refunds, unless the law says otherwise. | Simple and friendly. Stripe can also refund a student within 60 days on its own, and that can't be turned off completely. You lose the roughly $0.66 fee on each refund, and in some places the sales tax too. |
| 6 | Is sales tax added to $4.99 or included in it? **[New]** | **Added on top** where it applies. The screen says "$4.99 a month, plus tax where it applies". | Usual in the US, and your share stays the same. Stripe also shows students in other countries a price in their own currency, which can't be turned off. |
| 7 | How much AI can one trial use? **[New]** | At most **$0.10**. | Three plans at the highest price cost about $0.05, so a normal trial never reaches it. |
| 8 | What if buying is paused when a trial ends? | There are no spots to run out of. Buying pauses only if the month's AI money is nearly gone or Kyle turns sales off. During that time, ended trials **keep their plans open**. | Nobody loses their plans with no way to pay. If Kyle adds money when warned, this never happens. |

## 4. What students see

These are sketches of the content. Real screens come to Kyle as screenshots before any student sees them.

**Starting the trial** (replaces the free month popup)

```
Want more accurate topics?
The free reader can miss topics. Premium reads your files with AI.

Free for 7 days, with up to 3 plans. No card needed.
It ends by itself on December 26.
After that, plans made with Premium become view only
unless you continue for $4.99 a month (plus tax where
it applies). Nothing is deleted.

[Start 7 free days]  [Use the free reader]  [Go back]
```

**Buying** (from Settings, or when the trial has ended)

```
StudyMeadow Premium
$4.99 a month, plus tax where it applies

- 20 plans a month read with AI
- Renews every month until you cancel
- Cancel any time in Settings. You keep Premium to the
  end of the month you paid for.
- When Premium ends, plans made with it become view only.
  Nothing is deleted.

You pay on Stripe's secure page. Your statement will
show LINK.COM*. Terms and refunds

[Continue to payment]  [Not now]
```

**A paused plan**

```
Biology 101                                  View only
Your Premium ended on December 26. You can still see
your topics, schedule, notes and progress.
[Continue for $4.99 a month]   [Export a backup]
```

**The Premium card in Settings**

| Situation | What it says | Buttons |
|---|---|---|
| Never tried | What Premium is, 7 days free | Start 7 free days, Buy Premium |
| On trial | Ends December 26, 2 of 3 plans left | Buy Premium ("Your paid month starts today and your trial ends") |
| Member | Renews January 19, 14 of 20 plans left | Cancel Premium, Update card |
| Cancelled | Premium lasts until January 19. You won't be charged again | Keep Premium |
| Card failed | Your card didn't work. Update it by January 26 to keep Premium | Update card, Cancel Premium |
| Ended | Ended January 19, 3 plans are view only | Buy Premium |
| Buying paused | New memberships are paused right now. Your plans stay open | none |

Cancel asks once ("Premium will stay on until January 19, then 3 plans become view only") and then does it. There is no survey and no counter-offer.

In the last 2 days of a trial, the dashboard shows one line with the end date.

### What view only means

| Still works | Off until Premium is back |
|---|---|
| Open the plan and read topics, schedule, notes and past progress | Check off topics or recall boxes |
| Read flashcards, replay the saved video, download files | Run the timer on this plan |
| Export a backup or calendar, import a backup | Move topics, rebuild days, edit the plan, change its pace |
| Delete the plan | Edit notes, add files or cards, grade cards, do practice or quizzes, pick another video |
| Assignments and quick tasks, even if linked to the plan | |

Kyle decided the main items. The rest follow one rule **[New]**: reading works, and anything that changes the plan is off, except deleting it.

Paused plans don't appear in Today, catch-up, recall or "Up next", so nobody is told to do work they can't check off. When Premium returns, missed days appear in the existing catch-up box.

If the timer is running on a plan when it pauses, the timer stops, the time up to that moment is saved, and the student is told.

## 5. Facts checked today that change the plan

From the official Stripe, GitHub and Cloudflare pages, December 19, 2026. Recheck prices before launch.

1. **The $0.75 limit alone would not protect the $5.** A member's month starts on their signup day, but the $5 runs by calendar month. Someone could use $0.75 at the end of one Premium month and $0.75 at the start of the next, all in March. The fix is to apply the $0.75 to each calendar month as well. Normal use never notices: 20 plans at the highest price cost about $0.31.
2. **Under Managed Payments, Stripe's Link service is the seller.** Students can cancel or ask for a refund there without StudyMeadow. Our server has to notice and follow.
3. **Support needs an answer within 48 hours.** If Stripe forwards a question to your support email and nobody replies in that time, it may refund without asking. This is an ongoing job for Kyle.
4. **Disputes cost a fee** even though Stripe handles them. Stripe may also turn on paid dispute prevention tools. Check both prices before launch.
5. **Fees** match the earlier figure: 2.9% + $0.30, plus 3.5%, plus 0.7%, or about $0.66 per sale. Stripe's pages don't clearly say whether the 0.7% applies here. This assumes it does.
6. **Still not confirmed:** whether an individual qualifies, whether it is in preview, and whether test payments work before approval. Stripe's pages don't say. Applying is free, so it comes first.
7. **GitHub Pages rules** don't allow running an online business or selling software there, so the move must happen before the first sale.
8. **Cloudflare redirects `index.html` to `/` by default.** That could break opening StudyMeadow offline, so section 10 has a check for it.

## 6. Approaches considered

| | What it is | Trade-off |
|---|---|---|
| **A. Chosen [Proposed]** | Stripe's hosted payment page with Managed Payments. Our Cloudflare server asks Stripe for the facts and decides who has Premium. | Highest fee (about 13% of $4.99), but no tax filing, and card numbers never touch us. Depends on Stripe's approval. |
| B | Ordinary Stripe Checkout | Saves about $0.17 a sale. Kyle handles sales tax and disputes. |
| C | A Stripe payment link with Kyle turning Premium on by hand | Almost nothing to build. Slow for students, and cancellations get missed. |

The pause runs in the browser, because that is where plans live **[Proposed]**. Moving plans to a server to enforce it would end offline use and guest privacy.

## 7. Server rules

### 7.1 Where it lives
- Payment code goes in new files in the existing Worker. Membership stays in the existing `PremiumLedger` object, so no new Cloudflare storage class or migration is needed.
- `server/stripe.js` is the only file that calls Stripe or reads its answers. The ledger stores plain facts (paid through, renewing, ended), so another payment company could replace it.
- One ledger function works out access. Every route and the dashboard use it.

### 7.2 Routes

| Route | Does |
|---|---|
| `GET /premium/status` | Returns `state` (`none`, `trial`, `member`, `extra`, `ended`), `plansOpen`, `until`, `renews`, plan counts, `trialAvailable`, `canBuy` |
| `POST /premium/checkout` | Returns a Stripe payment page address |
| `POST /premium/cancel`, `POST /premium/resume` | Turns renewal off or back on |
| `POST /premium/card` | Returns a Stripe page for updating the card |
| `POST /premium/refresh` | Asks Stripe for this account's facts now. Used after returning from payment |
| `POST /premium/leave` | Ends the subscription now. Used only after account deletion |
| `POST /stripe/webhook` | Receives Stripe's notices |

- All `/premium/*` routes use the existing sign-in and origin checks. Trials, buying, resuming and the card page also need a verified email. Checking status, cancelling and leaving don't, so nobody is ever stuck with a subscription. `refresh` and `checkout` are limited per account.
- `/premium/*` and the webhook work while AI is off. Today `/ai/status` answers `off` when AI is off, so membership must not depend on it.
- The webhook has no sign-in or origin. It checks Stripe's signature over the exact raw body (HMAC-SHA256, any valid `v1` entry, at most 5 minutes old, constant-time comparison) and refuses large bodies and notices whose `livemode` doesn't match this server.

### 7.3 Settings
- `SALES_ENABLED` (off by default) stops **new** purchases only. Existing members, cancellations and notices keep working.
- Sales also stop when AI is off, when no budget is set, or when less than $0.31 of the month's AI money is left (one new member's 20 plans at the highest price).
- Secrets, entered by Kyle with `wrangler secret put`: a restricted Stripe key with only the permissions needed, and the webhook signing secret. The price id is an ordinary setting. Stripe's API version is pinned at `2025-03-31.basil` or later.

### 7.4 Stripe notices are only a nudge
Stripe can send notices twice, late or out of order. A notice never carries a decision. For any relevant one, the server looks up the subscription, its invoices and refunds at Stripe, then rewrites the ledger from that.

- Take a ticket number from the ledger before each lookup. Save the result only if no later ticket has already been saved.
- Reply with success only after saving. Otherwise return an error so Stripe tries again (up to 3 days when live).
- Once a day the ledger's alarm looks up every subscription that hasn't ended, in small batches, to catch missed notices. The current alarm runs every 30 days for cleanup, and both jobs must keep running.
- Notices to listen for: checkout completed and expired; subscription created, updated and deleted; invoice paid and payment failed; refunds; disputes.
- If Stripe no longer has the subscription, treat it as cancelled and keep the paid time. Stripe deletes these records when a student asks it to erase their data.

### 7.5 When Premium is on
**Premium follows paid invoices, never the subscription's own dates or status.** Stripe moves a subscription to its next month before that month is paid, and some payment methods show "active" before the money arrives. The invoice's line for the subscription gives the paid month's start and end.

| What happened | Result |
|---|---|
| First invoice paid | Premium on. The month and the 20 plans start at the paid period. Any trial ends |
| Renewal paid | New month, 20 new plans |
| Renewal not paid yet | Access continues up to 7 days past the paid date. No new plans or AI allowance are added, but leftovers still work. The "card failed" message appears only after Stripe reports a failure, because Stripe normally takes about an hour to charge a renewal |
| Paid during those 7 days | New month from the original renewal date. Plans read during the extra days count toward it |
| 7 days pass unpaid | Premium ends, and the server cancels the subscription so no later charge arrives |
| Cancelled here or through Link | Premium lasts to the end of the paid month, then ends with no extra days |
| Cancelled during the 7 extra days | Ends right away, and the confirmation says so |
| Current month fully refunded | Premium ends right away, and the server cancels the subscription. Stripe doesn't promise to do that itself |
| Partly refunded, or an older month refunded | Recorded only. Access doesn't change |
| Dispute opened | Renewal is turned off and the paid month continues. If the dispute is lost, treat it as a full refund |
| Money arrives after Premium ended | Premium turns on for the month that was paid. Money received always gives Premium |

In Stripe's settings, retries are set to 1 week and then cancel. Our own 7-day limit applies whatever Stripe does.

### 7.6 Buying
- Refuse if the account is already a paying member. If cancelled but still paid, offer "Keep Premium" instead.
- One open payment page per account. Asking again returns the same page, so two tabs can't create two subscriptions. If two ever exist, the dashboard flags it for Kyle. Code never refunds.
- The page stays open for just over 30 minutes (Stripe's minimum). While a first payment is processing, a second purchase is refused.
- The session uses Managed Payments, subscription mode and the one price. It must not send the settings Managed Payments refuses: payment method types, automatic tax, adaptive pricing, or custom text beside the pay button.
- Stripe receives a random reference, not the account id or email. The student types their email on Stripe's page. The ledger links the reference to the account.

### 7.7 The budget and the warnings
- There is no member limit. The monthly budget setting stays a hard stop, and only Kyle raises it.
- **Warnings.** The dashboard shows a level, the reason and a suggested new amount. A free daily GitHub check opens an issue for each level once a month, which emails Kyle the way the simulated-user report does. The issue is public, so it contains no figures.

| Level | When |
|---|---|
| Add money soon | Half the month's AI money is used, or members could use two-thirds of it if all of them read 20 plans at the highest price ($0.31 each). At $5 that is 11 members |
| Add money now | 80% of the month's AI money is used, or buying is paused because of it |

- The last 20% of the budget is for paying members only. Trials and the owner account stop reading there, and no new trial starts.
- Member limit: $0.75 per Premium month **and** per calendar month (UTC), kept through a refund and repurchase.
- Trial limit: $0.10 each.
- Existing rules stay: the highest price is reserved before each call, 20 failed reads a month, 40 tries a day.
- If the money does run out, Premium reading pauses for everyone until Kyle adds more or the next month starts. Plans stay open, and a refused reading doesn't use up a plan.
- Raising the amount takes two steps: the budget setting, and enough credit in the Anthropic account.

### 7.8 Trial
7 × 24 hours from pressing the button, 3 plans, once per account, and not available after buying. A trial starts only while buying is open. Claims made under the old one-month offer keep their end date and count as used. Only test accounts could have one, since students have never seen the offer.

### 7.9 Deleting an account
1. The app asks the server to turn off renewal. The server answers "nothing to cancel" for accounts without a subscription. If the server can't be reached, **nothing is deleted**, and the student is told to try again or email us. This applies to every account, even with the flag off, because the app can't know about a purchase made on another device.
2. Cloud plans and the sign-in are deleted, as today.
3. The app calls `leave`, which ends the subscription. If this step fails, renewal is already off, so no charge can follow.

This order means a failed deletion never costs the student the month they paid for. The confirmation says that remaining paid time is lost and that Premium plans kept on the device become view only. If Kyle deletes an account by hand, the subscription is cancelled in Stripe first.

### 7.10 Records
For each member the ledger keeps the random reference, Stripe's customer and subscription ids, paid dates, how it ended, and monthly AI spending. No name, email, address or card details. The existing one-year cleanup applies. After an account is deleted, its id is kept for a day even if it never used Premium, so an old tab cannot buy. The privacy page must say so.

## 8. App rules

### 8.1 The Premium mark (changes saved data)
- A plan gets one new optional field, `premium: {at: <time>}`. Nothing else changes, and existing plans are never marked.
- It is added when a plan is built with at least one topic that came from a Premium reading. The app follows those topics through renaming and through "Resume review", both of which lose that information today.
- It survives editing, backup, import, account sync and two open tabs. In a merge, if either copy has the mark, the result has it.
- Free topics added later to a Premium plan pause with it, and the edit screen says so.
- A malformed mark is ignored, which leaves the plan open.

### 8.2 Is this plan paused?
One function answers for the whole app. A plan is paused only if the payments flag is on, the plan has the mark, and Premium is known to be over:

| What the app knows | Marked plans |
|---|---|
| Server says `plansOpen` | Open |
| Server says not open | View only |
| Can't reach the server; last answer was a trial or cancelled | Open until the known end |
| Can't reach the server; last answer was renewing | Open until 7 days past the paid date |
| Can't reach the server; last answer was "open because buying is paused" (decision 8) | Open for 7 days from that answer |
| Can't reach the server; never had an answer | Open for 7 days from the first failed check |
| Not signed in | View only, with "Sign in to use Premium" |

- The last answer is stored per account beside the plans, not inside them, and is removed with a shared-computer sign-out.
- Any account with Premium opens any marked plan, including an imported one.
- The app checks when it opens, when it returns to the screen after an hour, after payment, when Settings opens, and at a known end time. It only checks when signed in, and never during normal drawing.

### 8.3 Blocking changes
- Every action that changes a plan checks the pause first and shows one shared message. Hiding buttons is not enough, because actions are also reached from the dashboard, Settings, flashcards and the timer.
- The app's own upkeep (data migrations, sync, backup import) still runs on paused plans. Sync never drops changes made on another device.
- The timer can still run without a plan, or on another plan.

### 8.4 Paying and returning
- The app goes to the address only if it is an `https` Stripe page. The security policy doesn't change, because this is an ordinary page change.
- If files are waiting to be read, the app first warns that they must be added again, since they are held only in memory.
- On return, Settings shows "Confirming your payment" and asks the server for up to 30 seconds, then "Stripe is still confirming. This will update by itself." The return address never turns Premium on.
- An installed iPhone app may return in Safari. The next check in the app picks up the change.

### 8.5 Flag
New flag `premiumPay`, off by default. It covers buying, pausing, the new trial wording and the Settings card, and it needs `aiPlans`. Turning it off reopens every plan. Both flags go on together at launch, so no student gets a trial without a way to continue.

## 9. Dashboard, privacy and terms

- **Dashboard** (still read-only): paying members, the warning level with its reason and suggested amount, members in the 7 extra days, cancellations, the last Stripe notice received, and a Problems list (two subscriptions, failed lookups). "Free months" becomes "Trials".
- **Privacy page:** what Stripe and Link receive, what we keep (7.10), Cloudflare instead of GitHub as host, and "trial" instead of "free month". Remove "StudyMeadow is free" where it is no longer true.
- **Terms:** price and tax, monthly renewal, how to cancel, 7 extra days, view only, limits, the refund policy, 18+, and at least 30 days' notice of a price change. Link them from the buying screen and Stripe's settings.
- The page says important changes are announced in the app before they take effect, so an in-app notice comes first. None of this text has been reviewed by a lawyer, and that is Kyle's choice before launch.

## 10. Moving the site to Cloudflare

- A second, files-only Worker serves the site. It runs no code, so visits are free and a server problem can't take the site down.
- GitHub still publishes automatically after each merge, using a Cloudflare token limited to this job. Kyle creates it and enters it in GitHub's secrets page. The publish step copies the same list of files as today.
- The address stays `studymeadow.app`, so guest plans stay where they are.
- **Before switching**, check on a test address: the first visit followed by going offline still opens the app; an already installed copy still opens; `privacy.html` and `admin.html` work; and Cloudflare adds no scripts or email hiding to pages.
- **Switch:** note the current DNS records, move the domain, then check sign-in, sync, video search, the dashboard, `www`, and an existing guest plan.
- **Undo:** put the DNS records back. GitHub's copy stays ready for 14 days, then is replaced by a short "we moved" page. Simulated-student runs and docs get the new address.
- The old `github.io` address now forwards to `studymeadow.app`. Check that this still works after the switch.

## 11. Testing

Everything here costs $0 and uses made-up accounts and plans.

**A separate test copy.** A test Worker with its own ledger, Stripe sandbox keys and web address, which also serves a copy of the site. It never shares records with the live one, and it doubles as practice for the hosting move. It is hidden from search. Kyle adds its address to the allowed list for the Firebase key, which is free.

**Automatic tests, with a fake Stripe:**
- Every row in 7.5, plus notices that are repeated, late, out of order, badly signed, or from the wrong mode.
- Budget: buying pauses and reopens at the right amounts, each warning level, the last 20% kept for members, and a month change. Random activity never passes the budget.
- Every row in 8.2, including wrong clocks and month ends.
- A check that presses every control on a paused plan and confirms the saved plan didn't change, then restores Premium and confirms everything works.
- The mark surviving edit, rename, resume, backup, import, sync and two tabs. Plans saved today load unchanged.
- Account deletion failing at each step.
- All new screens at 390px phone, tablet and desktop, with keyboard and screen reader checks.

**By hand in the Stripe sandbox:** buy, cancel, keep, failed card, update card, refund, cancel through Link, and delete the account. This also confirms what the documentation leaves open: that cancelling from our button works under Managed Payments, the payment page's address, which dispute notices arrive, and that each request stays within Cloudflare's free 10 ms.

Existing test counts never go down. An independent QA review is required before each release.

## 12. Order of work

| Step | What | Needs from Kyle |
|---|---|---|
| 1 | Create the Stripe account and apply for Managed Payments | About 30 minutes. Say whether it was approved. No keys in chat |
| 2 | Build the server part, with sales off | Nothing. If Stripe says no, stop and use decision 4 |
| 3 | Build the app part, with the flag off | A yes before release, because of the mark on saved plans |
| 4 | Run the test copy | Sandbox keys entered by Kyle, then approval of the screenshots |
| 5 | Move hosting | A yes, the GitHub token, and a few minutes for the switch |
| 6 | Publish the terms, refund policy, privacy changes and in-app notice | Approval of the wording |
| 7 | Go live: live keys, sales on, flags on | **A separate yes.** Includes one real $4.99 purchase and refund as a check, which loses about $0.66 in fees |

Step 2 can start while Stripe reviews the account, but nothing after it should. Before step 7, also recheck all fees, confirm the Anthropic account has enough credit for the monthly amount, set the support email, turn on Stripe's renewal and failed-card emails, and choose whether Stripe may approve refunds without asking.

**Undo after launch:** turn `SALES_ENABLED` off to stop new sales, or the flag off to reopen every plan. Existing members keep being billed until cancelled in Stripe, so a full shutdown means cancelling and refunding them there.

## 13. Left to the builder

Function names, ledger field names, retry timing, exact layout within the existing design, how the offline page issue in section 10 is fixed, and how tests are split across files. Also update `CLAUDE.md`, `PROJECT_CONTEXT.md`, `PREMIUM_LAUNCH.md`, `COST_OPTIMIZATION.md` and `DECISIONS.md` as each step ships.

## Sources

- Stripe: [How Managed Payments works](https://docs.stripe.com/payments/managed-payments/how-it-works), [eligibility](https://docs.stripe.com/payments/managed-payments/eligibility), [unsupported settings](https://docs.stripe.com/payments/managed-payments/update-checkout), [its price](https://stripe.com/managed-payments/pricing), [general prices](https://stripe.com/pricing), [webhooks](https://docs.stripe.com/webhooks), [subscription statuses](https://docs.stripe.com/billing/subscriptions/overview), [renewal timing](https://docs.stripe.com/billing/subscriptions/webhooks), [retries](https://docs.stripe.com/billing/revenue-recovery/smart-retries), [refunds](https://docs.stripe.com/refunds)
- [GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)
- Cloudflare: [static files](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/), [page addresses](https://developers.cloudflare.com/workers/static-assets/routing/advanced/html-handling/), [limits](https://developers.cloudflare.com/workers/platform/limits/)
