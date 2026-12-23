// Keeps the ledger in step with Stripe. A notice, a returning student and the daily check all end up in syncSub, which looks the facts up again.
//   led(op, args) runs one ledger operation (premium.js). stripe is the object from stripeFor (stripe.js).
import { stripeFor } from './stripe.js';

const MIN = 60000, DAY = 86400000;
export const GRACE_DAYS = 7;                // extra days when a renewal has not been paid yet
/* When access through this subscription stops. 0: it gives none. */
export const factsEnd = f => !f.paid || f.refunded ? 0 : f.paid.to + (f.renews || f.lapsed ? GRACE_DAYS * DAY : 0); // lapsed: Stripe gave up on the renewal before the extra days were over

/* Renewal can be turned back on only while a paid month lasts. */
export const canResume = (f, now) => !f.disputed && mayResume(f, now);
/* The same, now or after a dispute is won. The ledger keeps room for the next month while this is so. */
export const mayResume = (f, now) => f.live && !!f.paid && !f.refunded && now < f.paid.to;

/* Looks one subscription up, stops charges that must not happen, then saves the facts. If anything fails nothing is saved, so it can be tried again.
   renew: what the student just asked for (true or false). It is done between the lookup and the saving, so one lookup is enough,
   unless another lookup began meanwhile: that one may have read Stripe before the change, so then everything is looked up once more.
   again: how often that may happen. The daily check allows none, to stay within its number of requests; the next notice or check covers it. */
export async function syncSub(led, stripe, { uid, subId, pi, now, renew, again = 1 }) {
  let { uid: who, ticket, watch } = await led('ticket', { uid, subId });
  if (!who) { // first time: the subscription carries the reference of the payment page
    const first = await stripe.refOf(subId); if (first && first.ref) ({ uid: who, ticket } = await led('ticket', { ref: first.ref }));
    if (!who) { if (first) await led(first.live ? 'note' : 'solved', { kind: 'unknown_subscription', about: subId, now }); return null; } // solved only when Stripe says it ended. A subscription Stripe cannot find changes nothing: an earlier warning stays
  }
  const got = await stripe.facts(subId, pi, watch), { subs, closed } = await led('subs', { uid: who });
  const old = subs.find(x => x.subId === subId); if (got.gone && !old) return null;
  const { ticket: _, refundedAt: __, looked: ___, ...kept } = old || {}, ended = { live: false, renews: false, failed: false, processing: false };
  let f = got.gone ? { ...kept, ...ended, gone: true } : got.facts; if (got.gone && old.live) await led('note', { kind: 'gone_subscription', about: subId, now });
  // This lookup was slow: newer ones checked the same payments and saw the dispute won. Acting on the old answer would turn renewal off again.
  if (old && !old.disputed && got.facts && got.facts.disputed && got.facts.watch.every(x => (old.looked || {})[x] > ticket)) {
    if (again) return syncSub(led, stripe, { uid: who, subId, pi, now, renew, again: again - 1 });
    if (renew !== undefined) throw new Error('overtaken twice'); return { uid: who, facts: old }; // what the student asked for is never dropped without an error
  }
  // After the paid time (and any extra days) Stripe must not be able to charge this subscription again.
  let changed = false, action = !f.live ? null : closed || f.refunded || (f.paid ? now >= factsEnd(f) : !f.processing) ? 'end' : f.disputed && f.renews ? (now >= f.paid.to ? 'end' : 'stop_renewing') : null;
  // Past the paid month Stripe is trying to charge the next one, and only ending the subscription stops that.
  if (f.live && !action && renew === false && f.renews) action = f.paid && now < f.paid.to ? 'stop_renewing' : 'end';
  if (canResume(f, now) && !action && renew === true && !f.renews) { f = { ...f, renews: await stripe.setRenew(subId, true) }; changed = true; }
  if (action === 'end') { await stripe.endNow(subId); f = { ...f, ...ended }; changed = true; }
  if (action === 'stop_renewing') { f = { ...f, renews: await stripe.setRenew(subId, false) }; changed = true; }
  if (closed && f.paid && !f.refunded && !(old && old.paid && old.paid.to >= f.paid.to)) await led('note', { kind: 'paid_after_close', about: subId, now }); // money we did not know about when the account was deleted
  const { newer, missed } = await led('facts', { uid: who, ticket, facts: f, now }); if (((changed && newer) || missed) && again) return syncSub(led, stripe, { uid: who, subId, pi, now, again: again - 1 });
  return { uid: who, facts: f };
}

/* What became of a payment page. An open page is left alone. */
export async function syncPage(led, stripe, { sessionId, uid: whose, now, again }) {
  const page = await stripe.pageResult(sessionId);
  if (!page) { // Stripe does not know the page. Give it a day, then let the student start again
    const mine = whose && (await led('subs', { uid: whose })).page; if (mine && mine.sessionId === sessionId && now - mine.expires > DAY) await led('pageDone', { uid: whose, ref: mine.ref });
    await led('note', { kind: 'failed_lookup', about: sessionId, now }); return;
  }
  if (page.open) return;
  const { uid } = await led('owner', { ref: page.ref }); if (page.subId) await syncSub(led, stripe, { uid, subId: page.subId, now, again });
  if (uid) await led('pageDone', { uid, ref: page.ref });
}

/* One round of the daily check, for notices that never arrived. One account can need 9 requests to Stripe, or 15 with older disputes, and Cloudflare's Free plan allows 50 at a time. */
const PER_ROUND = 3;
export async function sweep(led, stripe, { now, after }) {
  const { items, next } = await led('due', { now, after, max: PER_ROUND });
  for (const i of items) try { if (i.subId) await syncSub(led, stripe, { ...i, now, again: 0 }); else await syncPage(led, stripe, { ...i, now, again: 0 }); } catch { await led('note', { kind: 'failed_lookup', about: i.subId || i.sessionId, now }); }
  return { next };
}

/* The ledger's alarm: the check with Stripe once a day, then the cleanups, which must never stop the check. Returns when to wake up again. */
export async function wake(storage, led, env, now) {
  const state = (await storage.get('alarm')) || {}; let next = null;
  if (env && env.STRIPE_KEY) { next = (await sweep(led, stripeFor(env), { now, after: state.after || null })).next; if (!next) state.checked = now; }
  state.after = next; await storage.put('alarm', state); if (next) return now + MIN;
  try { await led('forget', { now }); if (now - (state.purged || 0) >= 30 * DAY) { await led('purge', { now }); state.purged = now; await storage.put('alarm', state); } } catch { /* tried again tomorrow */ }
  return now + DAY;
}
