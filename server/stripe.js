// The only file that talks to Stripe or reads its answers. It turns Stripe's records into the plain facts the ledger keeps
// (see "Who has Premium" in premium.js), so another payment company could replace it. Secret: STRIPE_KEY. Setting: STRIPE_PRICE_ID.
// Stripe is told a random reference, never a name, an email or an account id.
// Endpoints and fields were checked against docs.stripe.com on 2026-12-20. The sandbox run on 2026-12-20 confirmed
// what the pages did not spell out: subscription_data[metadata], attempt_count, latest_charge, and cancelling under Managed Payments.

const API = 'https://api.stripe.com/v1/', VERSION = '2025-03-31.basil', TIMEOUT = 15000, MAX_AGE = 300, WATCHED = 3;
const ENDED = ['canceled', 'incomplete_expired'], UNPAID = ['past_due', 'unpaid'], SETTLED = ['won', 'warning_closed', 'prevented'];
const ms = s => s * 1000, renewing = s => !ENDED.includes(s.status) && !s.cancel_at_period_end && !s.cancel_at;

/* Stripe signs "time.body" with the shared secret. The body must be exactly what arrived. */
export async function verifySignature(raw, header, secret, nowMs) {
  if (!secret || typeof header !== 'string') return false;
  const parts = header.split(',').map(p => p.split('=')), time = (parts.find(p => p[0] === 't') || [])[1], marks = parts.filter(p => p[0] === 'v1' && /^[0-9a-f]{64}$/.test(p[1] || '')).slice(0, 5);
  if (!/^\d+$/.test(time || '') || Math.abs(nowMs / 1000 - time) > MAX_AGE) return false;
  const enc = new TextEncoder(), key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']), body = enc.encode(time + '.' + raw);
  for (const [, mark] of marks) if (await crypto.subtle.verify('HMAC', key, Uint8Array.from(mark.match(/../g), x => parseInt(x, 16)), body)) return true;
  return false;
}

export function stripeFor(env, fetchFn = fetch) {
  /* allow: error codes that mean "already so". They give null. Any other error throws, so an outage never looks like an answer. */
  async function call(method, path, params = {}, { allow = [], key } = {}) {
    const text = new URLSearchParams(params).toString(), body = method === 'POST' ? text : undefined;
    const headers = { Authorization: 'Bearer ' + env.STRIPE_KEY, 'Stripe-Version': VERSION, ...(body === undefined ? {} : { 'Content-Type': 'application/x-www-form-urlencoded' }), ...(key ? { 'Idempotency-Key': key } : {}) };
    const r = await fetchFn(API + path + (method === 'GET' && text ? '?' + text : ''), { method, headers, body, signal: AbortSignal.timeout(TIMEOUT) });
    if (allow.includes(r.status)) return null; if (!r.ok) throw new Error('stripe ' + r.status + ' ' + method + ' ' + path.split('/')[0]); return r.json();
  }
  const at = id => encodeURIComponent(id);
  /* Reads one record. null: Stripe does not have it. A key of another account or mode does not have it either, while the student is still charged.
     So "not there" only counts when this key can see our own price. Otherwise it throws, and nothing is changed, sold or cleared. */
  async function find(path) {
    const x = await call('GET', path, {}, { allow: [404] }); if (x) return x;
    if (!env.STRIPE_PRICE_ID || !(await call('GET', 'prices/' + at(env.STRIPE_PRICE_ID), {}, { allow: [404] }))) throw new Error('stripe key does not match the price'); return null;
  }
  /* The subscription's own line of an invoice, not a correction line. */
  const monthOf = inv => { const l = ((inv.lines && inv.lines.data) || []).find(x => x.parent && x.parent.subscription_item_details && !x.parent.subscription_item_details.proration); return l ? { from: ms(l.period.start), to: ms(l.period.end) } : null; };
  /* Whether a payment was given back or is disputed. */
  async function payment(pi) {
    const charge = (await call('GET', 'payment_intents/' + at(pi), { 'expand[]': 'latest_charge' })).latest_charge || {}, out = { refunded: !!charge.refunded, open: false, lost: false };
    if (charge.disputed) for (const d of (await call('GET', 'disputes', { payment_intent: pi })).data) { if (d.status === 'lost') out.lost = true; else if (!SETTLED.includes(d.status)) out.open = true; }
    return out;
  }
  async function paymentsOf(inv) {
    const all = [], ids = []; for (const p of (await call('GET', 'invoice_payments', { invoice: inv.id, status: 'paid' })).data) if (p.payment && p.payment.payment_intent) { ids.push(p.payment.payment_intent); all.push(await payment(p.payment.payment_intent)); }
    return { refunded: all.some(x => x.refunded), open: all.some(x => x.open), lost: all.some(x => x.lost), ids, disputed: ids.filter((_, i) => all[i].open || all[i].lost) };
  }
  return {
    /* The payment page reference of a subscription, and whether it could still be charged. null: Stripe does not have it. */
    async refOf(subId) { const s = await find('subscriptions/' + at(subId)); return s && { ref: (s.metadata && s.metadata.ref) || '', live: !ENDED.includes(s.status) }; },
    isLive: /_live_/.test(env.STRIPE_KEY || ''),
    /* pi: a payment that a notice was about. It can be older than the two months checked here. watch: older payments that were disputed at the last look. */
    async facts(subId, pi, watch = []) {
      // Five invoices are plenty: one a month, and an unpaid one ends the subscription within 7 days.
      const s = await find('subscriptions/' + at(subId)); if (!s) return { gone: true };
      const invoices = (await call('GET', 'invoices', { subscription: subId, limit: '5' })).data, live = !ENDED.includes(s.status);
      const paid = invoices.filter(i => i.status === 'paid').map(inv => ({ inv, month: monthOf(inv) })).filter(x => x.month).sort((a, b) => b.month.to - a.month.to);
      const now = paid[0] ? await paymentsOf(paid[0].inv) : {}, before = paid[1] ? await paymentsOf(paid[1].inv) : {}; // a student may dispute last month's charge after the next one
      const seen = [...(now.ids || []), ...(before.ids || [])], disputed = [...(now.disputed || []), ...(before.disputed || [])];
      // looked: every payment checked now, so the ledger can settle just these (op_facts).
      // At most WATCHED older ones a time. The others stay on the list as disputed, in front, so the next check looks at them.
      const older = watch.filter(id => id !== pi && !seen.includes(id)), waiting = older.slice(WATCHED);
      for (const id of [...(pi && !seen.includes(pi) ? [pi] : []), ...older.slice(0, WATCHED)]) { const x = await payment(id); if (x.open || x.lost) disputed.push(id); }
      disputed.unshift(...waiting);
      const given = !!(now.refunded || now.lost), open = !!now.open || disputed.some(id => !(now.ids || []).includes(id));
      return { ref: (s.metadata && s.metadata.ref) || '', facts: { subId, customer: typeof s.customer === 'string' ? s.customer : '', ...(s.created > 0 ? { began: ms(s.created) } : {}), live, renews: renewing(s), paid: paid[0] ? paid[0].month : null,
        refunded: given, disputed: open, ...(disputed.length ? { watch: disputed } : {}), looked: [...seen, ...(pi && !seen.includes(pi) ? [pi] : []), ...older.slice(0, WATCHED)],
        // Stripe gave up on the renewal by itself. The student still gets the extra days (membership.js).
        // While a payment is disputed those days are off, and they come back if it is won (gaveUp keeps the place).
        ...(s.status === 'canceled' && s.cancellation_details && s.cancellation_details.reason === 'payment_failed' ? (open ? { gaveUp: true } : { lapsed: true }) : {}), failed: live && invoices.some(i => i.status === 'open' && i.attempt_count > 0), processing: live && !paid.length && !UNPAID.includes(s.status) } };
    },
    async createPage({ ref, expires, site }) {
      const c = await call('POST', 'checkout/sessions', { mode: 'subscription', 'managed_payments[enabled]': 'true', 'line_items[0][price]': env.STRIPE_PRICE_ID, 'line_items[0][quantity]': '1', client_reference_id: ref, 'subscription_data[metadata][ref]': ref,
        expires_at: String(Math.floor(expires / 1000)), success_url: site + '/?premium=return', cancel_url: site + '/?premium=cancelled' }, { key: ref });
      return { sessionId: c.id, url: c.url };
    },
    async pageResult(id) { const c = await find('checkout/sessions/' + at(id)); return c && { ref: c.client_reference_id || '', subId: (c.subscription && c.subscription.id) || c.subscription || null, open: c.status === 'open' }; },
    async closePage(id) { await call('POST', 'checkout/sessions/' + at(id) + '/expire', {}, { allow: [400, 404] }); }, // 400: it was already used or closed
    /* Answers whether it now renews, from Stripe's own reply. */
    async setRenew(id, on) { return renewing(await call('POST', 'subscriptions/' + at(id), { cancel_at_period_end: String(!on) })); },
    async endNow(id) { await call('DELETE', 'subscriptions/' + at(id), {}, { allow: [404] }); }, // 404: it has already ended
    /* The full portal, on purpose. Its short "payment_method_update" page changes the customer's card, but a Managed Payments subscription keeps charging its own (sandbox, 2026-12-20). */
    async cardPage(customer, site) { return (await call('POST', 'billing_portal/sessions', { customer, return_url: site + '/?premium=card' })).url; },
    /* Which record a notice is about. Only ids are used: the facts are always looked up again. */
    async subjectOf(event) {
      const o = (event && event.data && event.data.object) || {};
      if (o.object === 'checkout.session') return { sessionId: o.id }; if (o.object === 'subscription') return { subId: o.id };
      const subOf = inv => { const d = inv && inv.parent && inv.parent.subscription_details; return d && d.subscription ? { subId: d.subscription } : {}; };
      if (o.object === 'invoice') { const s = subOf(o); return s.subId || !o.id ? s : subOf(await call('GET', 'invoices/' + at(o.id))); } /* a notice can have an older shape */
      if (!['charge', 'refund', 'dispute'].includes(o.object) || !o.payment_intent) return {};
      const p = (await call('GET', 'invoice_payments', { 'payment[type]': 'payment_intent', 'payment[payment_intent]': o.payment_intent })).data[0]; const s = p ? subOf(await call('GET', 'invoices/' + at(p.invoice))) : {}; return s.subId ? { ...s, pi: o.payment_intent } : {};
    }
  };
}
