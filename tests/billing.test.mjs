// Payments: reading Stripe, keeping memberships in step, and the payment routes. No network: FakeStripe answers every call.
// Usage: node tests/billing.test.mjs   -> prints "N passed, M failed"
import { stripeFor, verifySignature } from '../server/stripe.js';
import { syncSub, syncPage, sweep } from '../server/membership.js';
import { Ledger, PremiumLedger } from '../server/premium.js';
import { Store } from './lib/ledger-store.mjs';
import assert from 'node:assert';
let n = 0, bad = 0;
const t = async (name, fn) => { try { await fn(); n++; console.log('PASS ' + name); } catch (e) { bad++; process.exitCode = 1; console.log('FAIL ' + name + ' [' + e.message + ']'); } };
const D = 864e5, MIN = 6e4, T0 = Date.UTC(2027, 0, 31, 12), MONTH = 30 * D, KEYS = { STRIPE_KEY: 'rk_test_made_up', STRIPE_WEBHOOK_SECRET: 'whsec_made_up', STRIPE_PRICE_ID: 'price_1' };

/* Holds made-up Stripe records and answers by address, like the real service. Times inside are seconds. */
class FakeStripe {
  constructor() { this.subs = new Map(); this.invoices = []; this.charges = new Map(); this.disputes = []; this.sessions = new Map(); this.calls = []; this.down = null; this.n = 0; this.fetch = (u, o) => this.answer(u, o); }
  /* A paid (or not) month of a subscription. Returns its invoice. */
  bill(sub, from, to, { status = 'paid', attempts = status === 'paid' ? 1 : 0, lines = [] } = {}) {
    const id = 'in_' + ++this.n, pi = 'pi_' + this.n, line = { period: { start: from / 1000, end: to / 1000 }, parent: { type: 'subscription_item_details', subscription_item_details: { subscription: sub, proration: false } } };
    const inv = { id, object: 'invoice', status, attempt_count: attempts, parent: { type: 'subscription_details', subscription_details: { subscription: sub } }, lines: { data: [...lines, line] }, pi };
    this.invoices.unshift(inv); this.charges.set(pi, { refunded: false, amount_refunded: 0, disputed: false }); return inv;
  }
  pay(inv) { inv.status = 'paid'; inv.attempt_count++; }
  sub(id, ref, over = {}) { const s = { id, object: 'subscription', status: 'active', cancel_at_period_end: false, cancel_at: null, customer: 'cus_' + id, metadata: { ref }, ...over }; this.subs.set(id, s); return s; }
  /* The student pays on an open payment page. */
  checkout(sessionId, from, id = 'sub_' + ++this.n) { const c = this.sessions.get(sessionId); c.status = 'complete'; c.subscription = id; this.sub(id, c.client_reference_id); this.bill(id, from, from + MONTH); return id; }
  async answer(url, o = {}) {
    const u = new URL(url), method = o.method || 'GET', path = u.pathname.replace('/v1/', ''), q = method === 'POST' ? new URLSearchParams(o.body || '') : u.searchParams, p = Object.fromEntries(q); this.calls.push({ method, path, p, headers: o.headers, raw: url + ' ' + (o.body || '') });
    assert.equal(u.origin, 'https://api.stripe.com'); assert.equal(o.headers.Authorization, 'Bearer rk_test_made_up'); assert.equal(o.headers['Stripe-Version'], '2025-03-31.basil');
    if (this.down && this.down.test(method + ' ' + path)) return Response.json({ error: { type: 'api_error' } }, { status: 500 });
    const no = (status = 404) => Response.json({ error: { type: 'invalid_request_error' } }, { status }), list = data => Response.json({ object: 'list', data }), [what, id, act] = path.split('/');
    if (what === 'subscriptions') { const s = this.subs.get(id); if (!s) return no(); if (method === 'DELETE') { if (s.status === 'canceled') return no(); s.status = 'canceled'; } if (method === 'POST') { if (s.status === 'canceled') return no(400); s.cancel_at_period_end = p.cancel_at_period_end === 'true'; } return Response.json(s); }
    if (what === 'invoices') return id ? Response.json(this.invoices.find(i => i.id === id)) : list(this.invoices.filter(i => i.parent.subscription_details.subscription === p.subscription).slice(0, +p.limit));
    if (what === 'invoice_payments') return list(this.invoices.filter(i => i.status === 'paid' && (p.invoice ? i.id === p.invoice : i.pi === p['payment[payment_intent]'])).map(i => ({ invoice: i.id, status: 'paid', payment: { type: 'payment_intent', payment_intent: i.pi } })));
    if (what === 'payment_intents') return this.charges.has(id) ? Response.json({ id, latest_charge: p['expand[]'] === 'latest_charge' ? this.charges.get(id) : 'ch_1' }) : no();
    if (what === 'disputes') return list(this.disputes.filter(d => d.payment_intent === p.payment_intent));
    if (path === 'checkout/sessions' && method === 'POST') { const key = o.headers['Idempotency-Key'], had = [...this.sessions.values()].find(c => c.key === key); if (had) return Response.json(had); const c = { id: 'cs_' + ++this.n, object: 'checkout.session', status: 'open', url: this.pageUrl || 'https://checkout.stripe.com/c/pay/' + this.n, client_reference_id: p.client_reference_id, subscription: null, key }; this.sessions.set(c.id, c); return Response.json(c); }
    if (path.startsWith('checkout/sessions/')) { const c = this.sessions.get(act); if (!c) return no(); if (path.endsWith('/expire')) { if (c.status !== 'open') return no(400); c.status = 'expired'; } return Response.json(c); }
    if (path === 'billing_portal/sessions') return Response.json({ url: 'https://billing.stripe.com/p/session/1' });
    return no();
  }
  done(method, path) { return this.calls.filter(c => c.method === method && c.path.startsWith(path)); }
}
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sign = async (raw, secret, at) => hex(await crypto.subtle.sign('HMAC', await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), new TextEncoder().encode(Math.floor(at / 1000) + '.' + raw)));
const header = async (raw, at = T0, secret = 'whsec_made_up') => 't=' + Math.floor(at / 1000) + ',v1=' + await sign(raw, secret, at);

/* ---------- Reading Stripe ---------- */
await t('a notice is accepted only with Stripe’s signature and a recent time', async () => { const raw = '{"id":"evt_1","n":"é"}', ok = (h, body = raw, now = T0) => verifySignature(body, h, 'whsec_made_up', now), good = await header(raw);
  assert.equal(await ok(good), true); assert.equal(await ok(good, raw.replace('1', '2')), false); assert.equal(await ok(await header(raw, T0, 'other')), false); assert.equal(await ok(good, raw, T0 + 301000), false); assert.equal(await ok(good, raw, T0 - 301000), false); assert.equal(await ok(good, raw, T0 + 299000), true);
  assert.equal(await ok('t=' + T0 / 1000 + ',v1=' + 'ab'.repeat(32) + ',v0=x,v1=' + good.split('v1=')[1]), true, 'the second of two signatures'); for (const h of ['', null, 'x', 't=1', 'v1=ab', good.slice(0, -1), 't=' + T0 / 1000 + ',v1=zz']) assert.equal(await ok(h), false); assert.equal(await verifySignature(raw, good, '', T0), false); });
const read = async (setup, id = 'sub_1') => { const s = new FakeStripe(); s.sub('sub_1', 'ref-1'); setup(s, s.subs.get('sub_1')); return stripeFor(KEYS, s.fetch).facts(id); };
const PAID = { from: T0, to: T0 + MONTH };
const rows = [
  ['a paid month', s => s.bill('sub_1', T0, T0 + MONTH), { paid: PAID, live: true, renews: true, failed: false, processing: false, refunded: false, disputed: false, customer: 'cus_sub_1', subId: 'sub_1' }],
  ['the newest of several paid months', s => { s.bill('sub_1', T0, T0 + MONTH); s.bill('sub_1', T0 - MONTH, T0); }, { paid: PAID }],
  ['a renewal that Stripe has not tried yet', s => { s.bill('sub_1', T0, T0 + MONTH); s.bill('sub_1', T0 + MONTH, T0 + 2 * MONTH, { status: 'draft' }); }, { paid: PAID, failed: false }],
  ['a renewal whose card failed', (s, x) => { x.status = 'past_due'; s.bill('sub_1', T0, T0 + MONTH); s.bill('sub_1', T0 + MONTH, T0 + 2 * MONTH, { status: 'open', attempts: 1 }); }, { paid: PAID, failed: true, renews: true, live: true }],
  ['a first payment that is unfinished', (s, x) => { x.status = 'incomplete'; s.bill('sub_1', T0, T0 + MONTH, { status: 'open' }); }, { paid: null, processing: true }],
  ['a slow first payment that Stripe calls active', s => s.bill('sub_1', T0, T0 + MONTH, { status: 'open' }), { paid: null, processing: true }],
  ['a slow first payment that failed', (s, x) => { x.status = 'past_due'; s.bill('sub_1', T0, T0 + MONTH, { status: 'open', attempts: 1 }); }, { paid: null, processing: false, failed: true, live: true }],
  ['cancelled at the end of the month', (s, x) => { x.cancel_at_period_end = true; s.bill('sub_1', T0, T0 + MONTH); }, { paid: PAID, renews: false, live: true }],
  ['cancelled for a set date', (s, x) => { x.cancel_at = 9; s.bill('sub_1', T0, T0 + MONTH); }, { renews: false }],
  ['an ended subscription', (s, x) => { x.status = 'canceled'; s.bill('sub_1', T0, T0 + MONTH); }, { live: false, renews: false, paid: PAID, processing: false }],
  ['a first payment that ran out', (s, x) => { x.status = 'incomplete_expired'; }, { live: false, processing: false, paid: null }],
  ['a full refund', s => { s.charges.get(s.bill('sub_1', T0, T0 + MONTH).pi).refunded = true; }, { refunded: true, paid: PAID }],
  ['a part refund', s => { s.charges.get(s.bill('sub_1', T0, T0 + MONTH).pi).amount_refunded = 100; }, { refunded: false }],
  ['a refund of an older month', s => { s.charges.get(s.bill('sub_1', T0 - MONTH, T0).pi).refunded = true; s.bill('sub_1', T0, T0 + MONTH); }, { refunded: false, paid: PAID }],
  ['a month’s price beside a correction line', s => s.bill('sub_1', T0, T0 + MONTH, { lines: [{ period: { start: 1, end: 9e9 }, parent: { subscription_item_details: { proration: true } } }] }), { paid: PAID }]
];
for (const status of ['needs_response', 'under_review', 'lost', 'won']) rows.push(['a dispute that is ' + status, s => { const pi = s.bill('sub_1', T0, T0 + MONTH).pi; s.charges.get(pi).disputed = true; s.disputes.push({ payment_intent: pi, status }); }, { disputed: ['needs_response', 'under_review'].includes(status), refunded: status === 'lost' }]);
for (const status of ['needs_response', 'lost']) rows.push(['last month’s payment has a dispute that is ' + status, s => { const pi = s.bill('sub_1', T0 - MONTH, T0).pi; s.charges.get(pi).disputed = true; s.disputes.push({ payment_intent: pi, status }); s.bill('sub_1', T0, T0 + MONTH); }, { disputed: true, refunded: false }]);
for (const [name, setup, want] of rows) await t('reads: ' + name, async () => { const r = await read(setup); assert.equal(r.ref, 'ref-1'); assert.deepEqual(Object.fromEntries(Object.keys(want).map(k => [k, r.facts[k]])), want); });
await t('a subscription Stripe no longer has is gone, but an outage is an error', async () => { assert.deepEqual(await read(() => {}, 'sub_9'), { gone: true });
  for (const down of [/GET subscriptions/, /GET invoices/, /GET invoice_payments/, /GET payment_intents/]) await assert.rejects(read(s => { s.bill('sub_1', T0, T0 + MONTH); s.down = down; }), /stripe/); });
await t('the payment page request has what Managed Payments needs, and nothing it refuses', async () => { const s = new FakeStripe(), p = await stripeFor(KEYS, s.fetch).createPage({ ref: 'ref-1', expires: T0 + 31 * MIN, site: 'https://studymeadow.app' }), c = s.calls[0];
  assert.deepEqual(p, { sessionId: 'cs_1', url: 'https://checkout.stripe.com/c/pay/1' }); assert.equal(c.headers['Idempotency-Key'], 'ref-1');
  assert.deepEqual(c.p, { mode: 'subscription', 'managed_payments[enabled]': 'true', 'line_items[0][price]': 'price_1', 'line_items[0][quantity]': '1', client_reference_id: 'ref-1', 'subscription_data[metadata][ref]': 'ref-1', expires_at: String(T0 / 1000 + 1860), success_url: 'https://studymeadow.app/?premium=return', cancel_url: 'https://studymeadow.app/?premium=cancelled' }); });
await t('a payment page outcome names its reference and subscription', async () => { const s = new FakeStripe(), x = stripeFor(KEYS, s.fetch), { sessionId } = await x.createPage({ ref: 'ref-1', expires: T0, site: 'https://s.test' });
  assert.deepEqual(await x.pageResult(sessionId), { ref: 'ref-1', subId: null, open: true }); const id = s.checkout(sessionId, T0); assert.deepEqual(await x.pageResult(sessionId), { ref: 'ref-1', subId: id, open: false }); await x.closePage(sessionId); });
await t('each notice leads to one subscription', async () => { const s = new FakeStripe(), x = stripeFor(KEYS, s.fetch); s.sub('sub_1', 'r'); const inv = s.bill('sub_1', T0, T0 + MONTH), of = object => x.subjectOf({ data: { object } });
  assert.deepEqual(await of({ object: 'checkout.session', id: 'cs_1' }), { sessionId: 'cs_1' }); assert.deepEqual(await of({ object: 'subscription', id: 'sub_1' }), { subId: 'sub_1' }); assert.deepEqual(await of(inv), { subId: 'sub_1' }); assert.equal(s.calls.length, 0);
  for (const object of ['charge', 'dispute', 'refund']) assert.deepEqual(await of({ object, payment_intent: inv.pi }), { subId: 'sub_1' }); assert.deepEqual(await of({ object: 'charge', payment_intent: 'pi_other' }), {}); assert.deepEqual(await of({ object: 'charge', payment_intent: null }), {});
  for (const o of [{ object: 'customer', id: 'cus_1' }, { object: 'invoice', parent: null }, {}]) assert.deepEqual(await of(o), {}); assert.deepEqual(await x.subjectOf({}), {}); });
await t('renewal can be turned off and on, and ending twice is harmless', async () => { const s = new FakeStripe(), x = stripeFor(KEYS, s.fetch), sub = s.sub('sub_1', 'r'); await x.setRenew('sub_1', false); assert.equal(sub.cancel_at_period_end, true); await x.setRenew('sub_1', true); assert.equal(sub.cancel_at_period_end, false);
  await x.endNow('sub_1'); assert.equal(sub.status, 'canceled'); await x.endNow('sub_1'); await x.endNow('sub_gone'); s.down = /DELETE/; await assert.rejects(x.endNow('sub_1'), /stripe/); await assert.rejects(x.setRenew('sub_1', true), /stripe/); });
await t('the card page returns to the site, and live keys are recognised', async () => { const s = new FakeStripe(), x = stripeFor(KEYS, s.fetch); assert.equal(await x.cardPage('cus_1', 'https://s.test'), 'https://billing.stripe.com/p/session/1'); assert.deepEqual(s.calls[0].p, { customer: 'cus_1', return_url: 'https://s.test/?premium=card', 'flow_data[type]': 'payment_method_update' });
  assert.equal(x.isLive, false); assert.equal(stripeFor({ STRIPE_KEY: 'rk_live_x' }).isLive, true); });

/* ---------- Keeping memberships in step ---------- */
/* One paying member, found through the reference of a payment page. */
const world = async (over = {}) => { const s = new FakeStripe(), store = new Store(), l = new Ledger(store), led = (op, a) => l.run(op, a), x = stripeFor(KEYS, s.fetch); await led('page', { uid: 'a', ref: 'ref-1', now: T0, budget: 1e9, sales: true }); s.sub('sub_1', 'ref-1', over); const inv = s.bill('sub_1', T0, T0 + MONTH);
  return { s, store, led, x, inv, sync: (now, subId = 'sub_1') => syncSub(led, x, { subId, now }), see: now => led('premium', { uid: 'a', now, budget: 1e9, sales: true }) }; };
const ended = s => s.done('DELETE', 'subscriptions/').length;
await t('a paid subscription turns Premium on', async () => { const w = await world(), r = await w.sync(T0); assert.equal(r.uid, 'a'); const p = await w.see(T0); assert.deepEqual([p.state, p.until, p.renews], ['member', T0 + MONTH, true]); assert.equal(ended(w.s), 0); });
await t('a renewal paid on extra day 3 continues from the original date', async () => { const w = await world(); await w.sync(T0); const inv = w.s.bill('sub_1', T0 + MONTH, T0 + 2 * MONTH, { status: 'open', attempts: 1 }), day3 = T0 + MONTH + 3 * D;
  await w.sync(day3); let p = await w.see(day3); assert.deepEqual([p.state, p.failed, p.until], ['member', true, T0 + MONTH]); w.s.pay(inv); await w.sync(day3); p = await w.see(day3); assert.deepEqual([p.failed, p.until, p.remaining], [false, T0 + 2 * MONTH, 20]); assert.equal(ended(w.s), 0); });
await t('7 days without payment end Premium, and Stripe is told once to stop charging', async () => { const w = await world(); await w.sync(T0); w.s.bill('sub_1', T0 + MONTH, T0 + 2 * MONTH, { status: 'open', attempts: 3 }); const end = T0 + MONTH + 7 * D;
  await w.sync(end - 1); assert.equal(ended(w.s), 0); await w.sync(end); await w.sync(end + D); assert.equal(ended(w.s), 1); assert.equal((await w.see(end)).state, 'ended'); });
await t('cancelled through Link: Premium lasts for the paid month and cannot be charged after it', async () => { const w = await world(); await w.sync(T0); w.s.subs.get('sub_1').cancel_at_period_end = true; await w.sync(T0 + D); assert.equal((await w.see(T0 + MONTH - 1)).state, 'member'); assert.equal((await w.see(T0 + MONTH)).state, 'ended'); assert.equal(ended(w.s), 0); });
await t('cancelled through Link during the extra days: it ends right away', async () => { const w = await world(); await w.sync(T0); w.s.bill('sub_1', T0 + MONTH, T0 + 2 * MONTH, { status: 'open', attempts: 1 }); w.s.subs.get('sub_1').cancel_at_period_end = true; const now = T0 + MONTH + D; await w.sync(now); assert.equal(ended(w.s), 1); assert.equal((await w.see(now)).state, 'ended'); });
await t('a full refund ends Premium and the subscription, a part refund changes nothing', async () => { const w = await world(), c = w.s.charges.get(w.inv.pi); await w.sync(T0); c.amount_refunded = 100; await w.sync(T0 + D); assert.equal((await w.see(T0 + D)).state, 'member'); assert.equal(ended(w.s), 0);
  c.refunded = true; await w.sync(T0 + 2 * D); assert.equal((await w.see(T0 + 2 * D)).state, 'ended'); assert.equal(ended(w.s), 1); assert.equal(w.s.subs.get('sub_1').status, 'canceled'); });
await t('a dispute turns renewal off, and a lost one ends Premium', async () => { const w = await world(); await w.sync(T0); w.s.charges.get(w.inv.pi).disputed = true; w.s.disputes.push({ payment_intent: w.inv.pi, status: 'needs_response' }); await w.sync(T0 + D); await w.sync(T0 + D);
  assert.equal(w.s.done('POST', 'subscriptions/').length, 1); assert.equal(w.s.subs.get('sub_1').cancel_at_period_end, true); let p = await w.see(T0 + D); assert.deepEqual([p.state, p.renews], ['member', false]); w.s.disputes[0].status = 'lost'; await w.sync(T0 + 2 * D); assert.equal((await w.see(T0 + 2 * D)).state, 'ended'); assert.equal(ended(w.s), 1); });
await t('money that arrives after Premium ended still gives the month that was paid', async () => { const w = await world(); await w.sync(T0); const inv = w.s.bill('sub_1', T0 + MONTH, T0 + 2 * MONTH, { status: 'open', attempts: 2 }), late = T0 + MONTH + 8 * D; await w.sync(late); assert.equal((await w.see(late)).state, 'ended');
  w.s.pay(inv); await w.sync(late + D); const p = await w.see(late + D); assert.deepEqual([p.state, p.until, p.renews], ['member', T0 + 2 * MONTH, false]); });
await t('a slow first payment is not Premium yet, and a failed one is ended so the student can try again', async () => { const w = await world(); w.inv.status = 'open'; w.inv.attempt_count = 0; await w.sync(T0); let p = await w.see(T0); assert.deepEqual([p.state, p.processing, p.canBuy], ['none', true, false]); w.inv.attempt_count = 1; w.s.subs.get('sub_1').status = 'past_due'; await w.sync(T0 + D); assert.equal(ended(w.s), 1); p = await w.see(T0 + D); assert.deepEqual([p.processing, p.canBuy], [false, true]); });
await t('when Stripe has erased the subscription, the paid time stays and renewal is off', async () => { const w = await world(); await w.sync(T0); w.s.subs.delete('sub_1'); await w.sync(T0 + D); const p = await w.see(T0 + D); assert.deepEqual([p.state, p.renews, p.until], ['member', false, T0 + MONTH]); });
await t('an outage in the middle of a lookup changes nothing', async () => { const w = await world(); await w.sync(T0); const now = T0 + MONTH + 8 * D, before = JSON.stringify(w.store.m.get('user:a').subs);
  for (const down of [/GET subscriptions/, /GET invoices/, /GET invoice_payments/, /GET payment_intents/]) { w.s.down = down; await assert.rejects(w.sync(now), /stripe/); } assert.equal(JSON.stringify(w.store.m.get('user:a').subs), before); assert.equal(ended(w.s), 0); assert.equal((await w.see(T0 + D)).state, 'member');
  w.s.down = /DELETE/; await assert.rejects(w.sync(now), /stripe/); w.s.down = null; await w.sync(now); assert.equal(ended(w.s), 2, 'a failed ending is tried again'); assert.equal(w.s.subs.get('sub_1').status, 'canceled'); });
await t('a deleted account cannot be charged again, and Kyle is told if money arrived after it closed', async () => { const w = await world(); await w.led('closed', { uid: 'a', now: T0 - D }); await w.sync(T0); assert.equal(ended(w.s), 1); const st = await w.led('stats', { now: T0, budget: 1e9, sales: true }); assert.equal(st.problems.length, 1); assert.ok(/deleted account/i.test(st.problems[0]));
  const v = await world(); await v.sync(T0); await v.led('closed', { uid: 'a', now: T0 + D }); await v.sync(T0 + D); assert.equal(ended(v.s), 1); assert.equal((await v.led('stats', { now: T0, budget: 1e9, sales: true })).problems.length, 0); });
await t('a subscription nobody here owns is left alone and reported', async () => { const w = await world(); w.s.sub('sub_x', 'ref-other'); w.s.bill('sub_x', T0, T0 + MONTH); assert.equal(await w.sync(T0, 'sub_x'), null); assert.equal(await w.sync(T0, 'sub_none'), null); assert.equal(ended(w.s), 0); assert.ok(/belongs to no account/.test((await w.led('stats', { now: T0, budget: 1e9, sales: true })).problems[0])); });
/* A payment page that was really opened at (fake) Stripe. */
const pageOf = async (w, uid, ref, now = T0) => { const p = await w.led('page', { uid, ref, now, budget: 1e9, sales: true }), c = await w.x.createPage({ ref, expires: p.expires, site: 'https://s.test' }); await w.led('pageSaved', { uid, ref, ...c }); return c.sessionId; };
await t('a payment page leads to its subscription, also when the same notice comes twice', async () => { const w = await world(), id = await pageOf(w, 'b', 'ref-b'), see = () => w.led('premium', { uid: 'b', now: T0, budget: 1e9, sales: true }); await syncPage(w.led, w.x, { sessionId: id, now: T0 }); assert.ok((await w.led('subs', { uid: 'b' })).page, 'still open'); w.s.checkout(id, T0);
  for (let i = 0; i < 2; i++) { await syncPage(w.led, w.x, { sessionId: id, now: T0 }); assert.equal((await see()).state, 'member'); assert.equal((await w.led('subs', { uid: 'b' })).page, null); } });
await t('an abandoned page is forgotten', async () => { const w = await world(), id = await pageOf(w, 'b', 'ref-b'); await w.x.closePage(id); await syncPage(w.led, w.x, { sessionId: id, now: T0 }); assert.equal((await w.led('subs', { uid: 'b' })).page, null); });
await t('the daily check finds payments whose notice never came, and goes on after a failure', async () => { const w = await world(); await w.sync(T0); const now = T0 + D; for (let i = 0; i < 12; i++) { const uid = 'p' + String(i).padStart(2, '0'); w.s.checkout(await pageOf(w, uid, 'ref-' + uid), T0); } w.s.down = /GET checkout\/sessions\/cs_2$/;
  let after = null, rounds = 0; do { w.s.calls.length = 0; after = (await sweep(w.led, w.x, { now, after })).next; assert.ok(w.s.calls.length <= 50, w.s.calls.length + ' requests'); } while (after && ++rounds < 20); assert.ok(rounds >= 2);
  const st = await w.led('stats', { now, budget: 1e9, sales: true }); assert.equal(st.activePremium, 12); assert.ok(/check with Stripe failed/.test(st.problems[0])); });
await t('the server wakes up once a day, and within a day of a new payment page', async () => { const store = new Store(), s = new FakeStripe(), real = [globalThis.fetch, Date.now]; let now = T0; globalThis.fetch = s.fetch; Date.now = () => now;
  try { const o = new PremiumLedger({ storage: store }, KEYS), call = (op, args) => o.fetch(new Request('https://l/', { method: 'POST', body: JSON.stringify({ op, args }) })).then(r => r.json()); store.alarm = T0 + 30 * D; await call('page', { uid: 'a', ref: 'ref-1', now, budget: 1e9, sales: true }); assert.equal(store.alarm, T0 + D);
    for (let i = 0; i < 9; i++) { await call('page', { uid: 'm' + i, ref: 'r' + i, now, budget: 1e9, sales: true }); s.sub('sub_m' + i, 'r' + i); s.bill('sub_m' + i, T0, T0 + MONTH); await syncSub((op, a) => o.ledger.run(op, a), stripeFor(KEYS, s.fetch), { subId: 'sub_m' + i, now }); }
    await store.put('user:old', { trial: T0 - 400 * D, start: T0 - 400 * D, until: T0 - 393 * D, jobs: {}, day: 1 }); now = T0 + D; await o.alarm(); assert.equal(store.alarm, now + MIN, 'more accounts are waiting'); assert.equal(store.m.get('user:old').day, undefined, 'yearly cleanup ran'); let rounds = 0; while (store.alarm === now + MIN && rounds++ < 9) { now = store.alarm; await o.alarm(); } assert.equal(store.alarm, now + D);
    await store.put('user:old', { trial: T0 - 400 * D, start: T0 - 400 * D, until: T0 - 393 * D, jobs: {}, day: 1 }); now += D; await o.alarm(); assert.equal(store.m.get('user:old').day, 1, 'cleanup runs every 30 days'); now += 31 * D; await o.alarm(); assert.equal(store.m.get('user:old').day, undefined);
    const bare = new PremiumLedger({ storage: new Store() }, {}); await bare.alarm(); assert.equal(bare.storage.alarm, now + D); s.down = /./; await o.alarm(); assert.ok(store.alarm > now, 'an outage never stops the alarm');
  } finally { [globalThis.fetch, Date.now] = real; } });

console.log(n + ' passed, ' + bad + ' failed');
