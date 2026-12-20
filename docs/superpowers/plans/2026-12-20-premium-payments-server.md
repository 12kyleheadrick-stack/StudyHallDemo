# Premium Payments, Part 1: Server Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The existing Cloudflare Worker can sell, track, cancel and end Premium memberships through Stripe, with sales switched off.

**Architecture:** The `Ledger` in `server/premium.js` stays the only store and decides access from plain facts. `server/stripe.js` turns Stripe's records into those facts, `server/membership.js` looks facts up and saves them, and `server/billing.js` holds the routes. Stripe notices only trigger a fresh lookup.

**Tech Stack:** Cloudflare Worker (plain ES modules, no packages), one SQLite-backed Durable Object, Stripe REST API with `fetch`, Node for tests.

**Spec:** `docs/superpowers/specs/2026-12-19-premium-payments-design.md` (sections 5, 7, 9 and 11)

**Where this fits:** this is step 2 of the spec's section 12. Steps 3 (app), 5 (hosting), 6 (terms) and 7 (launch) each get their own plan. They depend on Stripe approving the account, and this one doesn't.

## Global Constraints

- Worktree `C:\workspace\MeadowPayments`, branch `claude/premium-payments`. Don't touch `C:\workspace\MeadowSetup`.
- $0: no real Stripe or Anthropic calls. Every test passes a fake `fetchFn` and uses made-up accounts.
- No keys in files or chat. Secret names: `STRIPE_KEY`, `STRIPE_WEBHOOK_SECRET`. Ordinary settings: `SALES_ENABLED = "false"`, `STRIPE_PRICE_ID = ""`.
- `AI_MONTHLY_BUDGET_USD` stays `"5"`. Raising it needs Kyle's yes.
- Trial: 7 × 24 hours, 3 plans, $0.10 of AI. Premium: 20 plans, $0.75 of AI per Premium month and per UTC calendar month. Extra days after a missed renewal: 7.
- Stripe API version header: `2025-03-31.basil`.
- Money is in millionths of a dollar and times are in milliseconds. Stripe uses seconds, so only `server/stripe.js` converts.
- Never send or store a name, email, account id or card detail with Stripe. Stripe gets a random reference only.
- `/ai/status`, `/ai/plan` and `/ai/trial` keep their current answer shapes, because the live app uses them.
- No new Durable Object class or migration. No new packages.
- Test style: one `await t('plain sentence', async () => {...})` per behavior, printing PASS/FAIL, as in `tests/premium.test.mjs`. `tests/baseline.json` counts only go up.

## Review Focus

1. A student pays and closes the tab before returning: the Stripe notice alone must turn Premium on. (Task 5)
2. Stripe is down or answers with an error halfway through a lookup: nothing is revoked, cancelled or saved. (Task 4)
3. A student deletes their account with a payment page still open, then pays on it: the subscription is cancelled. (Task 4)
4. A refund of an older month while the current month is paid: access doesn't change. (Task 3)
5. A paid month that starts on January 31: dates come from Stripe's invoice and are never recalculated, so the student gets exactly 20 plans between the two dates. (Task 1)

## File Structure

| File | Responsibility |
|---|---|
| `server/premium.js` (modify) | Ledger: access, limits, budget, stored facts. Also the AI routes, as now |
| `server/stripe.js` (create) | The only file that calls Stripe or reads its answers. Imports nothing |
| `server/membership.js` (create) | Look up one subscription, act on it, save it. Daily sweep. Imports `stripe.js` only |
| `server/billing.js` (create) | `/premium/*` and `/stripe/webhook` routes |
| `server/youtube-proxy.js` (modify) | Sends those paths to `billing.js` |
| `admin.js` (modify) | Shows members, warning level and problems |
| `.github/workflows/premium-check.yml` (create) | Daily warning to Kyle |
| `tests/lib/ledger-store.mjs` (create) | The fake `Store`, moved out of `tests/premium.test.mjs`, shared by both suites |
| `tests/billing.test.mjs` (create) | Stripe, membership and billing routes |

---

### Task 1: Trial and access rules

**Files:**
- Modify: `server/premium.js`
- Create: `tests/lib/ledger-store.mjs`
- Test: `tests/premium.test.mjs`

**Interfaces:**
- Produces:
  - Constants: `TRIAL_PLANS = 3`, `TRIAL_DAYS = 7`, `TRIAL_CAP = 100000`, `GRACE_DAYS = 7`, `SALE_ROOM = 20 * worstCase(MAX_BYTES)` (306000), `MEMBERS_ONLY = 0.8`
  - `Facts`: `{subId, customer, live: boolean, renews: boolean, paid: {from, to} | null, refunded: boolean, disputed: boolean, failed: boolean, processing: boolean}`
  - User record gains `subs: {[subId]: Facts & {ticket}}` and `cal: {key, spent, held}`
  - `factsEnd(f: Facts): number`: `0` if refunded or unpaid, else `paid.to`, plus 7 days if `renews`
  - `access(u, now): {state: 'none'|'trial'|'member'|'ended', from, until, end, renews, failed, processing, limit, cap}`. `until` is the paid or trial date and `end` is when access stops
  - Test helpers in `ledger-store.mjs`: `Store`, `memberFacts(from, to, over = {}): Facts`, `memberUser(from, to, over = {})` (a stored user record with one subscription, `s1`)

- [ ] **Step 1: Move `Store` to `tests/lib/ledger-store.mjs`** with the two helpers, and import it. Run `node tests/premium.test.mjs`. Expected: `34 passed, 0 failed`.

- [ ] **Step 2: Write the failing tests**

```js
const D = 864e5, JAN31 = Date.UTC(2027, 0, 31, 12), FEB28 = Date.UTC(2027, 1, 28, 12);
await t('the trial lasts exactly 7 days and 3 plans', async () => { const { l } = await trial();
  for (const id of ['a1', 'a2', 'a3']) { assert.ok((await res(l, 'a', id)).ok); await set(l, 'a', id); }
  assert.equal((await res(l, 'a', 'a4')).error, 'limit');
  assert.equal((await l.run('status', { uid: 'a', now: T0 + 7 * D - 1 })).tier, 'trial');
  assert.equal((await l.run('status', { uid: 'a', now: T0 + 7 * D })).tier, 'free'); });
await t('a one-month claim made under the old offer keeps its end date', () => {
  const u = { tier: 'trial', trial: T0, start: T0, until: addMonths(T0, 1), jobs: {} };
  assert.equal(access(u, T0 + 20 * D).state, 'trial'); });
await t('access follows the paid month', () => { const at = (over, now) => access(memberUser(JAN31, FEB28, over), now).state;
  assert.equal(at({}, JAN31), 'member');
  assert.equal(at({}, FEB28 + 7 * D - 1), 'member', 'extra days while renewing');
  assert.equal(at({}, FEB28 + 7 * D), 'ended');
  assert.equal(at({ renews: false }, FEB28 - 1), 'member');
  assert.equal(at({ renews: false }, FEB28), 'ended', 'cancelled: no extra days');
  assert.equal(at({ refunded: true }, JAN31 + D), 'ended');
  assert.equal(at({ paid: null, processing: true }, JAN31), 'none'); });
await t('buying ends the trial for good', () => {
  const u = { ...memberUser(T0, T0 + D, { renews: false }), tier: 'trial', trial: T0, start: T0, until: T0 + 7 * D };
  assert.equal(access(u, T0 + 2 * D).state, 'ended'); });
await t('with two subscriptions the one that lasts longest counts', () => { const u = memberUser(JAN31, FEB28, { refunded: true });
  u.subs.s2 = { ...memberFacts(JAN31, FEB28), subId: 's2', ticket: 1 }; assert.equal(access(u, JAN31 + D).state, 'member'); });
```

Also add these in the same style:
  - `exactly 20 plans between two paid dates, from January 31`: 20 succeed across `JAN31`..`FEB28 - 1`, the 21st gives `limit`. After saving `paid: {from: FEB28, to: Date.UTC(2027, 2, 31, 12)}` there are 20 again, minus any plan read at or after `FEB28`.
  - `extra days add no plans`: 20 used before `FEB28`, then `limit` at `FEB28 + D`.
  - `a trial never uses more than 10 cents`: with `worst: 60000`, the second reserve gives `member_cap`.
  - `75 cents also holds per calendar month`: $0.75 spent on March 1 in one paid month, then a new paid month from March 20 gives `member_cap` on March 21 and succeeds on April 1.
  - `trials and the owner stop at 80% of the budget, members don't`: budget `W * 10` with `W * 8` spent. A trial and `dev: true` get `budget`, and a member succeeds twice.

- [ ] **Step 3: Run `node tests/premium.test.mjs`.** Expected: the new tests FAIL.

- [ ] **Step 4: Implement** `factsEnd` and `access` as pure exported functions, then make `view`, `op_trial` and `op_reserve` use `access`. If any subscription has a paid month, the trial is ignored. `view` keeps its current fields, with `tier` `'trial'`, `'premium'` or `'free'`. Plans count from `access.from`. `op_settle` adjusts `cal` only if `cal.key` is the month the call started in, like `money` does.

- [ ] **Step 5: Update the older tests that assumed a free month.** Use `memberUser` where a test needs 20 plans, the full member cap or the whole budget. Keep every assertion about limits and money, and don't delete a test. Replace `a longer membership gets 20 new plans each month` with the January 31 test.

- [ ] **Step 6: Run `node tests/premium.test.mjs`.** Expected: 0 failed, and more passed than the 34 before. Raise `premiumPassed` to the new count.

- [ ] **Step 7: Commit** `Premium: 7-day trial and access from paid dates`

---

### Task 2: Budget, warnings and stored memberships

**Files:**
- Modify: `server/premium.js`
- Test: `tests/premium.test.mjs`

**Interfaces:**
- Consumes: Task 1
- Produces:
  - `budgetLevel({used, budget, members, salesWanted}): {level: 'ok'|'soon'|'now', reason: string, suggestUsd: number}`
  - Ledger operations, called as `run(op, args)`. `sales` means selling is switched on and AI is on:

| op | args | returns |
|---|---|---|
| `premium` | `{uid, now, dev, budget, sales}` | `{state: 'none'\|'trial'\|'member'\|'extra'\|'ended'\|'developer', plansOpen, until, graceUntil, renews, failed, processing, limit, used, remaining, resets, trialAvailable, canBuy}` |
| `page` | `{uid, now, ref, budget, sales}` | `{ref, expires, url?}` or `{error: 'already_member'\|'keep_premium'\|'processing'\|'sales_paused'\|'too_many'}` |
| `pageSaved` | `{uid, ref, sessionId, url}` | `{}` |
| `pageDone` | `{uid, ref}` | `{}` |
| `owner` | `{ref?, subId?}` | `{uid, page}` or `{}` |
| `ticket` | `{uid}` | `{ticket}` |
| `facts` | `{uid, ticket, facts, now}` | `{saved: boolean}` |
| `closed` | `{uid, now}` | `{}` |
| `subs` | `{uid}` | `{subs: Facts[], page, closed}` |
| `due` | `{now, after, max}` | `{items: [{uid, subId?, sessionId?, ref?}], next: string\|null}` |
| `note` | `{kind: 'notice'\|'failed_lookup'\|'unknown_subscription', now}` | `{}` |
| `tries` | `{uid, now}` | `{ok: boolean}` |

- [ ] **Step 1: Write the failing tests**

```js
const USD = 1e6, lvl = (used, members = 0, budget = 5 * USD) => budgetLevel({ used, budget, members, salesWanted: true }).level;
await t('Kyle is warned before the AI money runs out', () => {
  assert.equal(lvl(2.49 * USD), 'ok'); assert.equal(lvl(2.5 * USD), 'soon'); assert.equal(lvl(3.99 * USD), 'soon'); assert.equal(lvl(4 * USD), 'now');
  assert.equal(lvl(0, 10), 'ok'); assert.equal(lvl(0, 11), 'soon', '11 members at the $5 budget');
  assert.equal(lvl(0, 11, 10 * USD), 'ok');
  assert.equal(budgetLevel({ used: 0, budget: 5 * USD, members: 11, salesWanted: true }).suggestUsd, 10); });
await t('there is no member limit while there is AI money', async () => { const s = new Store(), l = new Ledger(s);
  for (let i = 0; i < 200; i++) await s.put('user:m' + i, memberUser(T0, T0 + 30 * D));
  const p = await l.run('premium', { uid: 'new', now: T0, budget: 5 * USD, sales: true }); assert.equal(p.canBuy, true); });
await t('buying pauses when less than one member\'s 20 plans is left, and ended trials stay open', async () => { const s = new Store(), l = new Ledger(s);
  await s.put('user:a', { tier: 'trial', trial: T0 - 9 * D, start: T0 - 9 * D, until: T0 - 2 * D, jobs: {} });
  const look = () => l.run('premium', { uid: 'a', now: T0, budget: 5 * USD, sales: true });
  const spend = n => s.put('month:2027-01', { spent: n, held: 0, calls: 0, plans: 0, failed: 0, trials: 0 });
  await spend(5 * USD - SALE_ROOM); let p = await look(); assert.deepEqual([p.state, p.plansOpen, p.canBuy], ['ended', false, true]);
  await spend(5 * USD - SALE_ROOM + 1); p = await look(); assert.deepEqual([p.state, p.plansOpen, p.canBuy], ['extra', true, false]); });
await t('two tabs share one payment page', async () => { const l = new Ledger(new Store()), a = { uid: 'a', now: T0, budget: 5 * USD, sales: true };
  const [x, y] = await Promise.all([l.run('page', { ...a, ref: 'r1' }), l.run('page', { ...a, ref: 'r2' })]);
  assert.equal(x.ref, 'r1'); assert.equal(y.ref, 'r1'); assert.equal(x.expires, T0 + 31 * 6e4); assert.equal(y.expires, x.expires); });
await t('an older lookup never replaces a newer one', async () => { const l = new Ledger(new Store());
  const one = (await l.run('ticket', { uid: 'a' })).ticket, two = (await l.run('ticket', { uid: 'a' })).ticket, put = (ticket, over) => l.run('facts', { uid: 'a', ticket, now: T0, facts: memberFacts(T0, T0 + 30 * D, over) });
  assert.equal((await put(two, { renews: false })).saved, true); assert.equal((await put(one, {})).saved, false);
  assert.equal((await l.run('premium', { uid: 'a', now: T0, budget: USD, sales: true })).renews, false); });
```

Also add in the same style:
  - `page` refusals: a renewing member gives `already_member`; cancelled but paid gives `keep_premium`; `processing` facts give `processing`; `sales: false` gives `sales_paused`; the 11th new page in a day gives `too_many`.
  - An expired page is replaced by a new reference, and a trial may buy.
  - `op_trial` gives `sales_paused` when buying is closed or when `used + TRIAL_CAP > 0.8 * budget`. Pass `budget` and `sales` in the existing trial helper.
  - `premium` for a member in the extra days: `until` is the paid date, `graceUntil` is 7 days later, `plansOpen` is true.
  - A member whose membership ended is `ended` with plans closed, even while buying is paused. Only ended trials become `extra`.
  - `due` pages through 20 subscriptions with `max: 8` without repeating or skipping one. It leaves out records that aren't live, and includes a payment page whose time has passed.
  - `tries` allows 60 a day.
  - `op_purge` keeps members and removes `ref:` and `sub:` index entries together with their user.
  - `random activity never passes the budget`: a seeded generator runs 3,000 steps of trial, paid month, reserve and settle (with cost from 0 to `worst`) across 30 accounts and three calendar months. After each step assert `spent + held <= budget` for every month and at most $0.75 per member per calendar month.

- [ ] **Step 2: Run `node tests/premium.test.mjs`.** Expected: the new tests FAIL.

- [ ] **Step 3: Implement.** Points the tests don't settle:
  - `used` is the month's `spent + held`. `canBuy` means `sales` and `budget - used >= SALE_ROOM`, and the account isn't a renewing member, processing, or cancelled with paid time left.
  - Level `now` if `used >= 0.8 * budget`, or if `salesWanted` and `budget - used < SALE_ROOM`. Level `soon` if `used >= 0.5 * budget` or `members * SALE_ROOM >= budget * 2 / 3`. `suggestUsd` is `max(members * SALE_ROOM * 1.5, used * 2)` rounded up to the next $5, and at least $5 above the current budget when the level isn't `ok`.
  - Index keys: `ref:<ref>` and `sub:<subId>`, each holding the account id. Store the last notice and failed-lookup count under `billing`.
  - `stats` adds `level`, `reason`, `suggestUsd`, `inGrace`, `cancelled`, `lastNotice` and `problems` (strings without account ids; two live renewing subscriptions on one account is a problem). Pass `budget` and `sales` into it.

- [ ] **Step 4: Run `node tests/premium.test.mjs` and `node tests/proxy.test.mjs`.** Expected: 0 failed. Raise `premiumPassed`.

- [ ] **Step 5: Commit** `Premium: memberships, budget warnings and no member limit`

---

### Task 3: Reading Stripe

**Files:**
- Create: `server/stripe.js`, `tests/billing.test.mjs`
- Modify: `tests/run-all.js` (append the suite last, as `billing`, with count `billingPassed`), `tests/baseline.json`

**Interfaces:**
- Consumes: the `Facts` shape
- Produces:
  - `stripeFor(env, fetchFn): Stripe` with `isLive: boolean` (true if the key contains `_live_`) and these methods:
    - `facts(subId): Promise<{facts: Facts, ref: string} | {gone: true}>`
    - `createPage({ref, expires, site}): Promise<{sessionId, url}>`
    - `pageResult(sessionId): Promise<{ref, subId: string | null, open: boolean}>`
    - `closePage(sessionId)`, `setRenew(subId, on: boolean)`, `endNow(subId)`, `cardPage(customer, site): Promise<string>`
    - `subjectOf(event): Promise<{sessionId?} | {subId?} | {}>`
  - `verifySignature(raw: string, header: string, secret: string, nowMs: number): Promise<boolean>`
  - Any Stripe answer other than success throws, except 404 in `facts`
  - A `FakeStripe` class in the test file that holds subscriptions, invoices and charges, answers by URL, and logs calls. Tasks 4 and 5 use it

- [ ] **Step 1: Write the failing tests** for:
  - **Signature:** correct passes. These fail: one changed body character, wrong secret, 301 seconds old, 301 seconds in the future, missing header. Two `v1` entries with only the second correct passes.
  - **Facts, one test per row:**

| Stripe holds | Expected facts |
|---|---|
| active, newest invoice paid | `paid` equals that line's `period` × 1000, `renews: true` |
| active, renewal invoice `draft`, last month paid | `paid` is last month, `failed: false` |
| past_due, renewal `open` with `attempt_count: 1` | `paid` is last month, `failed: true` |
| `incomplete`, or active with no paid invoice | `paid: null`, `processing: true` |
| `cancel_at_period_end: true`, or `cancel_at` set | `renews: false` |
| `canceled` with a paid invoice | `live: false`, `renews: false`, `paid` kept |
| charge of the newest paid month `refunded: true` | `refunded: true` |
| same charge with only `amount_refunded: 100` | `refunded: false` |
| older month refunded, newest not | `refunded: false` |
| dispute `needs_response` / `lost` / `won` | `disputed: true` / `refunded: true` / neither |
| a proration line beside the month's line | the proration is ignored |
| subscription answers 404 | `{gone: true}` |
| invoices answer 500 | throws |

  - **`createPage` sends** `mode=subscription`, `managed_payments[enabled]=true`, the price with quantity 1, `client_reference_id` and `subscription_data[metadata][ref]` equal to `ref`, `expires_at` in seconds, `success_url` = `<site>/?premium=return`, `cancel_url` = `<site>/?premium=cancelled`, an `Idempotency-Key` of `ref`, and the pinned version. It does **not** send `payment_method_types`, `automatic_tax`, `adaptive_pricing`, `custom_text` or `customer_email`.
  - **`subjectOf`:** a checkout notice gives the session id, a subscription notice gives its id, an invoice notice gives `parent.subscription_details.subscription`, a refund or dispute notice finds the subscription through its payment intent, and anything else gives `{}`.
  - **`endNow`** on a subscription that is already gone or cancelled doesn't throw.

- [ ] **Step 2: Run `node tests/billing.test.mjs`.** Expected: FAIL, `server/stripe.js` not found.

- [ ] **Step 3: Implement `server/stripe.js`.** Endpoints, checked on December 20, 2026:
  - Subscription: `GET /v1/subscriptions/{id}`. `live` means the status is not `canceled` or `incomplete_expired`.
  - Invoices: `GET /v1/invoices?subscription=&limit=12`. The month is the line whose `parent.subscription_item_details.proration` is false. The newest paid month is the paid invoice with the latest `period.end`.
  - Refund and dispute: `GET /v1/invoice_payments?invoice=&status=paid`, then `GET /v1/payment_intents/{id}?expand[]=latest_charge` (`refunded`, `disputed`), then `GET /v1/disputes?payment_intent=` only if disputed.
  - From a payment intent back to an invoice: `GET /v1/invoice_payments?payment[type]=payment_intent&payment[payment_intent]=`.
  - Renewal: `POST /v1/subscriptions/{id}` with `cancel_at_period_end`. End now: `DELETE /v1/subscriptions/{id}`. Close a page: `POST /v1/checkout/sessions/{id}/expire`. Card: `POST /v1/billing_portal/sessions` with `flow_data[type]=payment_method_update`.
  - Compare signatures with `crypto.subtle.verify`, so there is no hand-written comparison.
  - The Stripe pages read for this plan don't list every sub-field used here (`subscription_data[metadata]`, `attempt_count`, `latest_charge`). The sandbox run in step 4 of the spec confirms them, so list them in a comment at the top of the file.

- [ ] **Step 4: Run `node tests/billing.test.mjs`.** Expected: 0 failed. Set `billingPassed`.

- [ ] **Step 5: Commit** `Premium: read membership facts from Stripe`

---

### Task 4: Keeping memberships in step

**Files:**
- Create: `server/membership.js`
- Modify: `server/premium.js` (the `PremiumLedger` shell, and where `factsEnd` lives)
- Test: `tests/billing.test.mjs`

**Interfaces:**
- Consumes: Task 2 operations, `stripeFor`, `factsEnd`
- Produces, where `led = (op, args) => Promise<result>`:
  - `syncSub(led, stripe, {uid?, subId, now}): Promise<{uid, facts} | null>`
  - `syncPage(led, stripe, {sessionId, now}): Promise<void>`: finds the subscription behind a page, syncs it and marks the page done
  - `sweep(led, stripe, {now, after}): Promise<{next: string | null}>`: at most 7 items, because one item can need 6 of the 50 outside requests Cloudflare's Free plan allows

- [ ] **Step 1: Write the failing tests** for:
  - A renewal that arrives on extra day 3 gives a new month from the original renewal date.
  - 7 days past the paid date and unpaid: `endNow` is called once and Premium is over.
  - Cancelled through Link during the extra days: `endNow` is called and access ends.
  - Full refund: `endNow` is called and access ends right away. Partial refund: no action.
  - Open dispute: `setRenew(id, false)` is called and access continues. Lost dispute: `endNow`.
  - A payment that arrives after Premium ended gives Premium for the month that was paid.
  - Stripe no longer has the subscription: paid time is kept and renewal is off.
  - **Invoices answer 500: `syncSub` throws, nothing is saved, nothing is cancelled, and the member still has access.**
  - **An account marked `closed` with a live subscription: `endNow` is called.**
  - A subscription without a known reference: returns null and adds the problem `unknown_subscription`.
  - `sweep` finds a paid payment page whose notice never came, continues from `next`, and goes on after one item fails.
  - The alarm runs daily. A pending alarm 30 days away is brought forward to within 24 hours when a page is opened. The yearly cleanup still runs every 30 days. The alarm doesn't throw when `STRIPE_KEY` is missing.

- [ ] **Step 2: Run `node tests/billing.test.mjs`.** Expected: the new tests FAIL.

- [ ] **Step 3: Implement.** `syncSub` takes a ticket, looks up facts, decides one action, performs it, then saves. The action rule is:

```js
// After the paid time (and any extra days) Stripe must not be able to charge this subscription again.
const action = !f.live ? null
  : closed || f.refunded || (f.paid && now >= factsEnd(f)) ? 'end'
  : f.disputed && f.renews ? 'stop_renewing' : null;
```

  To avoid an import cycle, move `factsEnd` to `server/membership.js` and re-export it from `server/premium.js`. After `'end'`, save `live: false, renews: false`. After `'stop_renewing'`, save `renews: false`. If the action fails, throw without saving, so Stripe or the sweep tries again.

  `PremiumLedger` gets `constructor(ctx, env)`. Its alarm runs `sweep` with `this.ledger.run`. If `next` is set it runs again after one minute, otherwise after a day.

- [ ] **Step 4: Run `node tests/billing.test.mjs` and `node tests/premium.test.mjs`.** Expected: 0 failed. Raise `billingPassed`.

- [ ] **Step 5: Commit** `Premium: follow payments, refunds and cancellations`

---

### Task 5: Routes

**Files:**
- Create: `server/billing.js`
- Modify: `server/premium.js` (export `readBody` and `ledgerCall`; `/ai/trial` and `/admin/stats` pass `budget` and `sales`), `server/youtube-proxy.js`, `wrangler.toml`
- Test: `tests/billing.test.mjs`, `tests/premium.test.mjs`

**Interfaces:**
- Consumes: Tasks 2 to 4, `verifyToken`
- Produces:
  - `handleBilling(req, env, cors, {fetchFn, clock, originOk, origin}): Promise<Response>`
  - `salesOn(env): boolean`, in `server/premium.js`: AI is on, `SALES_ENABLED === 'true'`, and the Stripe key, webhook secret and price are set
  - Routes used later by the app:

| Route | Sign-in | Verified email | Answer |
|---|---|---|---|
| `GET /premium/status` | yes | no | the `premium` operation's result |
| `POST /premium/checkout` | yes | yes | `{url}` |
| `POST /premium/cancel` | yes | no | status, or `{nothing: true}` |
| `POST /premium/resume` | yes | yes | status |
| `POST /premium/card` | yes | yes | `{url}` |
| `POST /premium/refresh` | yes | no | status |
| `POST /premium/leave` | yes | no | `{ok: true}` |
| `POST /stripe/webhook` | signature | | `{ok: true}` |
| `GET /premium/health` | none | | `{level: 'ok'\|'soon'\|'now'\|'off', problems: boolean}` |

- [ ] **Step 1: Write the failing tests**, calling the Worker's `fetch` as `tests/premium.test.mjs` does:
  - **A signed notice alone turns Premium on**, with no visit to `/premium/refresh`.
  - The same notice twice, and two notices in the wrong order, give the same result.
  - Webhook refusals: bad signature 400, over 256 KB 413, `livemode` not matching the key 400. If a lookup fails the answer is 500, so Stripe retries. A notice about an unrelated object answers 200.
  - Every `/premium/*` route except `health` gives 403 from another site, and 401 without a sign-in.
  - Status, cancel and leave work with AI off, sales off and an unverified email. Checkout with a verified email then gives `sales_paused`.
  - Checkout by two tabs returns one address and creates one session. If Stripe fails, the next try reuses the same reference.
  - A checkout address that isn't `https` on `stripe.com` or a subdomain of it is refused with 502.
  - Cancel: access continues to the paid date. During the extra days it ends right away. It also closes an open payment page. With no subscription it answers `{nothing: true}`.
  - If Stripe fails during cancel, the answer is 502, so the app stops the account deletion.
  - Resume works while paid time is left. After that it gives `ended`.
  - Leave ends every live subscription, closes an open page and marks the account closed.
  - Refresh finds the subscription through the saved page. The 61st try in a day gives 429.
  - Nothing sent to Stripe contains the account id or email. Check every logged `FakeStripe` request.
  - `health` contains only the two fields, and gives `off` when AI is off.
  - `wrangler.toml` has `SALES_ENABLED = "false"`, an empty `STRIPE_PRICE_ID`, a budget of `"5"`, and no `sk_`, `rk_` or `whsec_`.

- [ ] **Step 2: Run both suites.** Expected: the new tests FAIL.

- [ ] **Step 3: Implement.** The Worker sends `/premium/*` and `/stripe/webhook` to `handleBilling` before any YouTube code. `ref` is `crypto.randomUUID()`. `site` is the request's own allowed origin. `health` is kept in Cloudflare's cache for 10 minutes. Don't log anything. Add `sales_paused: 503`, `already_member: 409`, `keep_premium: 409`, `processing: 409` and `ended: 409` to the status codes.

- [ ] **Step 4: Run `node tests/billing.test.mjs`, `node tests/premium.test.mjs` and `node tests/proxy.test.mjs`.** Expected: 0 failed. Raise the counts.

- [ ] **Step 5: Commit** `Premium: payment routes, with sales off`

---

### Task 6: Dashboard and warnings to Kyle

**Files:**
- Modify: `admin.js`, `tests/dashboard.e2e.js`
- Create: `.github/workflows/premium-check.yml`

**Interfaces:**
- Consumes: the new `stats` fields (Task 2) and `GET /premium/health` (Task 5)

- [ ] **Step 1: Write the failing dashboard tests:**
  - With `level: 'soon', suggestUsd: 10`, the page shows `Add AI money soon`, the reason, and `Suggested: $10 a month`. With `'now'` it shows `Add AI money now`. With `'ok'` neither appears.
  - It shows paying members, `In the 7 extra days`, `Cancelled, still paid`, and `Last Stripe notice`.
  - Problems are listed, and their text is escaped (try `<img src=x>`).
  - `Free months` now reads `Trials` everywhere on the page.
  - Figures from the old Worker, without the new fields, still display without an error.

- [ ] **Step 2: Run `node tests/dashboard.e2e.js index.html`.** Expected: the new tests FAIL.

- [ ] **Step 3: Implement in `admin.js`.** The warning goes above the figures with `role="status"`. It ends with: `To add money: raise the monthly amount, and make sure the Anthropic account has that much credit.`

- [ ] **Step 4: Run it again.** Expected: 0 failed. Raise `dashboardPassed`.

- [ ] **Step 5: Create `premium-check.yml`.** It runs daily at `17 14 * * *` and on request, with `contents: read` and `issues: write` only. It reads the Worker address from the `studyhall-video-api` meta tag in `admin.html` and calls `/premium/health`. It opens an issue only if none with that title is already open:

| Answer | Issue title |
|---|---|
| `soon` | `Premium: add AI money soon` |
| `now` | `Premium: add AI money now` |
| `problems: true` | `Premium: something needs a look` |
| No valid answer three times, 30 seconds apart | `Premium: the server did not answer` |

  The body is only `Open your dashboard for the details: https://studymeadow.app/admin.html`. The repo is public, so no figures go in it. `ok` and `off` do nothing.

- [ ] **Step 6: Test the workflow's script in Bash** against a local Node server that gives each answer, with `gh` replaced by a script that records its arguments. Expected: one issue per row above, and none when it is already open.

- [ ] **Step 7: Commit** `Premium: warn Kyle when AI money is running low`

---

### Task 7: Documents, full check and release

**Files:**
- Modify: `CLAUDE.md`, `PROJECT_CONTEXT.md`, `PREMIUM_LAUNCH.md`, `COST_OPTIMIZATION.md`, `SYSTEM_ARCHITECTURE.md`, `DECISIONS.md`

- [ ] **Step 1: Update the documents.** `DECISIONS.md` records Kyle's December 20 answers, including no member limit, the warnings, and that each budget increase needs a yes. `PREMIUM_LAUNCH.md` gets the list of notices to turn on in Stripe (`checkout.session.completed`, `checkout.session.expired`, `customer.subscription.created`, `.updated`, `.deleted`, `invoice.paid`, `invoice.payment_failed`, `charge.refunded`, `charge.dispute.created`, `.updated`, `.closed`) and the restricted key's permissions (write: Checkout Sessions, Subscriptions, Customer portal; read: Invoices, Payment Intents, Charges, Disputes).
- [ ] **Step 2: Run everything:** `NODE_PATH=$(npm root -g) node tests/run-all.js index.html`. Expected: exit code 0, no regressions.
- [ ] **Step 3: Independent QA** with the `qa-reviewer` agent, plus `security-reliability-engineer` on `server/stripe.js`, `server/billing.js` and `server/membership.js`. Fix confirmed findings and rerun Step 2.
- [ ] **Step 4: Open a PR** in plain language: payments server part, sales off, nothing visible to students. Merge when checks pass.
- [ ] **Step 5: Deploy the Worker** with `npx wrangler deploy` from the merged `main`. Then check that `/premium/health` answers, video search still works, and `/premium/status` from the site's origin without a sign-in gives 401. Undo: `npx wrangler rollback`.
- [ ] **Step 6: Tell Kyle in one line what went live.** The next plan covers the app part, after Stripe approves the account.
