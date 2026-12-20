// Keeps the ledger in step with Stripe. A notice, a returning student and the daily check all end up in syncSub, which looks the facts up again.
//   led(op, args) runs one ledger operation (premium.js). stripe is the object from stripeFor (stripe.js).
import { stripeFor } from './stripe.js';

const MIN = 60000, DAY = 86400000;
export const GRACE_DAYS = 7;                // extra days when a renewal has not been paid yet
/* When access through this subscription stops. 0: it gives none. */
export const factsEnd = f => !f.paid || f.refunded ? 0 : f.paid.to + (f.renews ? GRACE_DAYS * DAY : 0);

/* Looks one subscription up, stops charges that must not happen, then saves the facts. If anything fails nothing is saved, so it can be tried again. */
export async function syncSub(led, stripe, { uid, subId, now }) {
  let who = uid || (await led('owner', { subId })).uid;
  if (!who) { // first time: the subscription carries the reference of the payment page
    const first = await stripe.facts(subId); if (first.gone) return null; who = first.ref && (await led('owner', { ref: first.ref })).uid;
    if (!who) { if (first.facts.live) await led('note', { kind: 'unknown_subscription', now }); return null; }
  }
  const { ticket } = await led('ticket', { uid: who }), got = await stripe.facts(subId), { subs, closed } = await led('subs', { uid: who });
  const old = subs.find(x => x.subId === subId); if (got.gone && !old) return null;
  const { ticket: _, refundedAt: __, ...kept } = old || {}, ended = { live: false, renews: false, failed: false, processing: false };
  let f = got.gone ? { ...kept, ...ended } : got.facts;
  // After the paid time (and any extra days) Stripe must not be able to charge this subscription again.
  const action = !f.live ? null : closed || f.refunded || (f.paid ? now >= factsEnd(f) : !f.processing) ? 'end' : f.disputed && f.renews ? 'stop_renewing' : null;
  if (action === 'end') { await stripe.endNow(subId); f = { ...f, ...ended }; }
  if (action === 'stop_renewing') { await stripe.setRenew(subId, false); f = { ...f, renews: false }; }
  if (closed && f.paid && f.paid.from >= closed && !f.refunded) await led('note', { kind: 'paid_after_close', now });
  await led('facts', { uid: who, ticket, facts: f, now }); return { uid: who, facts: f };
}

/* What became of a payment page. An open page is left alone. */
export async function syncPage(led, stripe, { sessionId, now }) {
  const page = await stripe.pageResult(sessionId); if (page.open) return;
  const { uid } = await led('owner', { ref: page.ref }); if (page.subId) await syncSub(led, stripe, { uid, subId: page.subId, now });
  if (uid) await led('pageDone', { uid, ref: page.ref });
}

/* One round of the daily check, for notices that never arrived. One account can need 9 requests to Stripe and Cloudflare's Free plan allows 50 at a time. */
const PER_ROUND = 5;
export async function sweep(led, stripe, { now, after }) {
  const { items, next } = await led('due', { now, after, max: PER_ROUND });
  for (const i of items) try { if (i.subId) await syncSub(led, stripe, { ...i, now }); else await syncPage(led, stripe, { ...i, now }); } catch { await led('note', { kind: 'failed_lookup', now }); }
  return { next };
}

/* The ledger's alarm: the check with Stripe once a day, and the yearly cleanup every 30 days. Returns when to wake up again. */
export async function wake(storage, led, env, now) {
  const state = (await storage.get('alarm')) || {}; let next = null;
  if (now - (state.purged || 0) >= 30 * DAY) { await led('purge', { now }); state.purged = now; }
  if (env && env.STRIPE_KEY) next = (await sweep(led, stripeFor(env), { now, after: state.after || null })).next;
  state.after = next; await storage.put('alarm', state); return now + (next ? MIN : DAY);
}
