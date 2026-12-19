# Premium syllabus reader: what exists and how to turn it on

Built December 18, 2026. Everything is off. Nothing here spends money until every step under "Turning it on" is done.

## Kyle's decisions
- Premium includes **20 study plans a month**. This replaces the 5 a month in the earlier planning notes.
- Students who use the free syllabus reader see a popup: it can be wrong, we are sorry, we are working on it, and Premium gives better results. The offer is 1 month free.
- Kyle needs a developer account and a dashboard.

## How it works
- `premium.js` shows the popup and calls the Worker. `server/premium.js` checks the Firebase sign-in, the plan allowance and the budget, then asks Claude Haiku 5.5.
- The student reviews every topic before anything is scheduled. Excluded and uncertain topics are listed unselected.
- A plan counts only when topics come back. Failed reads are free to the student, up to 20 a month. Reviewing the same files again does not use another plan.
- The free month can be claimed once per account and ends by itself. The month runs from the day it started.
- Before each call the Worker reserves the highest possible price in one place. If it does not fit the monthly cap, no call is made.
- The Worker stores an account id, dates, counts and cost. It does not store or log course text. It also keeps a random request id and a fingerprint (hash) of the text, which cannot be turned back into text, to avoid charging twice. A year after Premium ends everything is removed except the date of the free month, so it cannot be claimed twice.
- Accounts are 18+, so Premium is too.

## Cost (measured with made-up material, December 18, 2026)
| | Cost |
|---|---|
| Short syllabus | about $0.0003 |
| About 25 pages | about $0.0025 |
| Highest possible for one read | under $0.02 |
| A member using all 20 plans | usually under $0.05 a month. The most one account can cost is about $0.80 (20 plans, one repeat of each, 20 failed reads, all at the highest price) |

Cloudflare: the ledger uses a SQLite Durable Object, which the Workers Free plan includes.

## Turning it on
1. Kyle approves the popup screenshots and a monthly AI amount.
2. Update `privacy.html` with the text below in the same PR that turns the flag on.
3. Kyle, on the Windows PC: create an API key in the Claude Console with a spending limit, then run `npx wrangler secret put ANTHROPIC_API_KEY`. Never paste the key in chat or in a file.
4. Kyle: run `npx wrangler secret put ADMIN_UIDS` with the owner's account id from Firebase (Authentication, Users, User UID). The dashboard works after this step and a deploy, even with AI off.
5. Set `AI_ENABLED = "true"` and `AI_MONTHLY_BUDGET_USD` to the approved amount in `wrangler.toml`, then run `npx wrangler deploy`.
6. Test on the live site with `?flag=aiPlans:on` before changing the default.
7. Set `aiPlans` to true in `FLAG_DEFAULTS`. `detectorNotice` alone shows the apology without the Premium offer and can go live earlier.

At the first deploy, check CPU time per request in Cloudflare. One read measured about 6 ms on a PC, and the Workers Free plan allows 10 ms. If reads fail with error 1102, keep Premium off and ask Kyle before choosing a paid plan.

The first deploy with the ledger may not be undoable with `npx wrangler rollback`, because it adds a Durable Object. Check Cloudflare's documentation before that deploy.

Undo: set `AI_ENABLED` to "false" and deploy, or set the flag to false. The free reader keeps working either way.

## Developer dashboard
`admin.html` on the live site. It is read-only, hidden from search and not linked. It shows AI spending against the cap, plans read, failures, free months and members. The Worker checks the owner's account id, so finding the page gives no access. Sign-in lasts about an hour, or until the page is closed or reloaded. The owner account has no plan limit but still obeys the cap.

## Privacy text to publish when Premium goes live
> **Premium reader (optional).** If you choose Premium for a study plan, the text of the files and links you added, and your class name if you entered one, is sent to our service on Cloudflare and to Anthropic, whose AI reads it and returns a list of topics. We do not store that text. Anthropic deletes it within 30 days, or keeps it longer if it is flagged for breaking its usage rules or if the law requires it. We keep your account id, the dates of your Premium month how many plans you used, and a fingerprint of the text that cannot be turned back into it. A year after Premium ends we delete these, except the date of your free month. Files are never sent unless you press a Premium button.

## Not built yet
- Payments. After the free month there is nothing to buy, so the popup makes no mention of a price.
- A stronger owner sign-in such as a passkey. Add it before the dashboard can change anything or show student records.
- Removing the Premium record when a student deletes their account. Build this before launch, or say clearly in the privacy policy that it stays for a year.
