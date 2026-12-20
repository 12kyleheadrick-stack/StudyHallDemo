// Payment routes (part of the same Cloudflare Worker as the video proxy). Who has Premium is decided in premium.js; Stripe is read in stripe.js.
//   GET  /premium/status    -> this account's Premium
//   POST /premium/checkout  -> {url} of Stripe's payment page
//   POST /premium/cancel    -> turns renewal off; {nothing:true} if there is no subscription. Also step 1 of deleting an account
//   POST /premium/resume    -> turns renewal back on while the paid month lasts
//   POST /premium/card      -> {url} of Stripe's page for changing the card
//   POST /premium/refresh   -> asks Stripe for news, then answers like status. Used after returning from payment
//   POST /premium/leave     -> ends the subscription now. Last step of deleting an account
//   GET  /premium/health    -> {level, problems}: whether Kyle has something to do. No figures, no sign-in
//   POST /stripe/webhook    -> Stripe's notices. A notice only starts a new lookup; nothing in it is believed
// New purchases need SALES_ENABLED = "true" and every setting in salesOn (premium.js). Everything else works while sales or AI are off,
// so a member is never stuck with a subscription.

import { verifyToken, ledgerCall, readBody, moneyArgs, aiReady, toCheck } from './premium.js';
import { stripeFor, verifySignature } from './stripe.js';
import { syncSub, syncPage } from './membership.js';

const ROUTES = { status: 'GET', health: 'GET', checkout: 'POST', cancel: 'POST', resume: 'POST', card: 'POST', refresh: 'POST', leave: 'POST' };
const VERIFIED = ['checkout', 'resume', 'card'], COUNTED = ['checkout', 'resume', 'card', 'refresh'], MAX_NOTICE = 262144; // COUNTED: 60 a day. Cancelling is never limited
const CODES = { already_member: 409, keep_premium: 409, processing: 409, ended: 409, sales_paused: 503, too_many: 429 };
const stripeUrl = u => { try { const x = new URL(u); return x.protocol === 'https:' && (x.hostname === 'stripe.com' || x.hostname.endsWith('.stripe.com')); } catch { return false; } };

export async function handleBilling(req, env, cors, { fetchFn = fetch, clock = Date.now, originOk = false, origin = '' } = {}) {
  const now = clock(), path = new URL(req.url).pathname, led = (op, args) => ledgerCall(env, op, args), money = moneyArgs(env);
  const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
  const fail = error => json({ error }, CODES[error] || 400);
  if (path === '/stripe/webhook') return notice();
  const name = path.slice('/premium/'.length), method = Object.hasOwn(ROUTES, name) && ROUTES[name];
  if (!method) return json({ error: 'not_found' }, 404); if (req.method !== method) return json({ error: 'method' }, 405); if (!env.PREMIUM) return json({ error: 'off' }, 503);
  try {
    if (name === 'health') return await health();
    if (!originOk) return json({ error: 'origin' }, 403);
    const who = await verifyToken((/^Bearer (.+)$/.exec(req.headers.get('Authorization') || '') || [])[1], env.FIREBASE_PROJECT, fetchFn, now);
    if (!who) return json({ error: 'sign_in' }, 401); if (!who.verified && VERIFIED.includes(name)) return json({ error: 'verify_email' }, 403);
    const dev = who.verified && String(env.ADMIN_UIDS || '').split(',').map(x => x.trim()).filter(Boolean).includes(who.uid);
    if (COUNTED.includes(name) && !(await led('tries', { uid: who.uid, now })).ok) return fail('too_many');
    return await { status, checkout, cancel, resume, card, refresh, leave }[name](who.uid, dev);
  } catch { return json({ error: 'upstream' }, 502); }

  async function status(uid, dev) { return json(await led('premium', { uid, dev, now, ...money })); }

  async function checkout(uid) {
    const stripe = stripeFor(env, fetchFn), { page } = await led('subs', { uid });
    // Never sell twice: first ask Stripe what became of the last page and of every subscription that could still be charged. If Stripe cannot say, there is no sale.
    if (page && page.sessionId) { if (page.expires <= now) await stripe.closePage(page.sessionId); await syncPage(led, stripe, { uid, sessionId: page.sessionId, now }); }
    for (const { subId } of await openSubs(uid)) await syncSub(led, stripe, { uid, subId, now });
    const p = await led('page', { uid, now, ref: crypto.randomUUID(), ...money }); if (p.error) return fail(p.error); if (p.url) return json({ url: p.url });
    const c = await stripe.createPage({ ref: p.ref, expires: p.expires, site: origin }); if (!stripeUrl(c.url)) return json({ error: 'upstream' }, 502);
    if (!(await led('pageSaved', { uid, ref: p.ref, ...c })).saved) { await stripe.closePage(c.sessionId); return json({ error: 'upstream' }, 502); } return json({ url: c.url });
  }

  /* Closes a payment page that is still open, or picks up what was just paid on it. */
  async function settlePage(uid, stripe) { const { page } = await led('subs', { uid }); if (page && page.sessionId) { await stripe.closePage(page.sessionId); await syncPage(led, stripe, { uid, sessionId: page.sessionId, now }); } }
  async function openSubs(uid) { return (await led('subs', { uid })).subs.filter(f => toCheck(f, now)); }

  async function cancel(uid, dev) {
    const stripe = stripeFor(env, fetchFn); await settlePage(uid, stripe); const live = await openSubs(uid); if (!live.length) return json({ nothing: true });
    for (const { subId } of live) {
      const f = (await syncSub(led, stripe, { uid, subId, now })).facts; if (!f.live || !f.renews) continue;
      // Past the paid month Stripe is trying to charge the next one, and only ending the subscription stops that.
      if (f.paid && now < f.paid.to) await stripe.setRenew(subId, false); else await stripe.endNow(subId); await syncSub(led, stripe, { uid, subId, now });
    }
    return status(uid, dev);
  }

  async function resume(uid, dev) {
    const stripe = stripeFor(env, fetchFn); let done = false;
    for (const { subId } of await openSubs(uid)) {
      const f = (await syncSub(led, stripe, { uid, subId, now })).facts; if (!f.live || !f.paid || f.refunded || f.disputed || now >= f.paid.to) continue;
      if (!f.renews) { await stripe.setRenew(subId, true); await syncSub(led, stripe, { uid, subId, now }); } done = true; break;
    }
    return done ? status(uid, dev) : fail('ended');
  }

  async function card(uid) { const f = (await openSubs(uid)).filter(x => x.live).pop(); if (!f || !f.customer) return fail('ended'); const url = await stripeFor(env, fetchFn).cardPage(f.customer, origin); return stripeUrl(url) ? json({ url }) : json({ error: 'upstream' }, 502); }

  async function refresh(uid, dev) {
    const stripe = stripeFor(env, fetchFn), { page } = await led('subs', { uid }); if (page && page.sessionId) await syncPage(led, stripe, { uid, sessionId: page.sessionId, now });
    for (const { subId } of await openSubs(uid)) await syncSub(led, stripe, { uid, subId, now }); return status(uid, dev);
  }

  /* The account is marked first. If Stripe fails now, the daily check ends the subscription. */
  async function leave(uid) { const stripe = stripeFor(env, fetchFn); await led('closed', { uid, now }); await settlePage(uid, stripe); for (const { subId } of await openSubs(uid)) await syncSub(led, stripe, { uid, subId, now }); return json({ ok: true }); }

  async function health() {
    const h = await led('health', { now, ...money }); return json({ level: aiReady(env) ? h.level : 'off', problems: h.problems });
  }

  async function notice() {
    if (req.method !== 'POST') return json({ error: 'method' }, 405); if (!env.PREMIUM || !env.STRIPE_KEY || !env.STRIPE_WEBHOOK_SECRET) return json({ error: 'off' }, 503);
    const raw = await readBody(req, MAX_NOTICE); if (raw === null) return json({ error: 'too_long' }, 413);
    if (!(await verifySignature(raw, req.headers.get('Stripe-Signature'), env.STRIPE_WEBHOOK_SECRET, now))) return json({ error: 'signature' }, 400);
    const stripe = stripeFor(env, fetchFn); let event; try { event = JSON.parse(raw); } catch { return json({ error: 'invalid' }, 400); } if (!event || event.livemode !== stripe.isLive) return json({ error: 'mode' }, 400);
    try {
      await led('note', { kind: 'notice', now }); const about = await stripe.subjectOf(event);
      if (about.sessionId) await syncPage(led, stripe, { sessionId: about.sessionId, now }); if (about.subId) await syncSub(led, stripe, { subId: about.subId, pi: about.pi, now }); return json({ ok: true });
    } catch { return json({ error: 'upstream' }, 500); } // Stripe sends it again later
  }
}
