// Synthetic only. Run with node qa/allowance-simulation.mjs.
import assert from 'node:assert/strict';
import { Ledger, SALE_ROOM, MONTH_ROOM, MEMBER_CAP, PLANS_PER_MONTH, cost } from '../server/premium.js';
import { Store, memberUser } from '../tests/lib/ledger-store.mjs';
import { capacity, canRepeat, price } from './allowance-model.mjs';

const now = Date.UTC(2027, 0, 15), day = 86400000;
const budget = 5000000;
const ledger = new Ledger(new Store());
const applicants = ['A', 'B'];
const pages = await Promise.all(applicants.map(uid =>
  ledger.run('page', { uid, ref: 'page'+uid, now, sales: true, budget: MONTH_ROOM })));
console.log('Current ledger pages with room for one:', pages.filter(p => p.ref).length);

// Serialize check and reservation together, as Ledger.run does.
const funds = { budget: SALE_ROOM, spent: 0, held: 0, commitments: 0 };
const pending = new Set();
function admit(uid) {
  if (pending.has(uid)) return true;
  if (!capacity(funds).sale) return false;
  pending.add(uid);
  funds.commitments += SALE_ROOM;
  return true;
}
assert.deepEqual(await Promise.all(applicants.map(async uid => admit(uid))), [true,false]);
assert.equal(admit('A'), true);
assert.equal(funds.commitments, SALE_ROOM);
assert.equal(capacity(funds).trial, false);
assert.equal(capacity({ ...funds, budget: budget, commitments: budget - SALE_ROOM + 1 }).sale, false);

async function simulate(protectedReads, actual) {
  const store = new Store(), l = new Ledger(store);
  let calendarUsed = 0, originals = 0, repeats = 0;
  for (let period = 0; period < 2; period++) {
    const at = now + period * day;
    const user = memberUser(Date.UTC(2026, 11, 16), now + day);
    if (period) {
      const old = await l.user('student');
      user.subs.s1.paid = { from: at, to: at + 31*day };
      Object.assign(user, { cal: old.cal, jobs: old.jobs });
    }
    await store.put('user:student', user);
    let periodUsed = 0;
    for (let i = 0; i < PLANS_PER_MONTH; i++) {
      const id = period + '-' + i;
      for (const repeat of [false,true]) {
        if (repeat && protectedReads && !canRepeat({
          remaining: PLANS_PER_MONTH-i-1, renewalThisMonth: !period,
          calendarUsed, periodUsed, free: budget-calendarUsed-(2*PLANS_PER_MONTH-originals)*price
        })) continue;
        const a = { uid: 'student', now: at, id, hash: id, worst: price, budget };
        const r = await l.run('reserve', a);
        if (r.error === 'repeat_reserved') continue; // the ledger keeps this money for plans not used yet
        if (!r.ok) return { originals, repeats, calendarUsed, error: r.error, displayed: (await l.run('status', a)).remaining };
        await l.run('settle', { ...a, startedAt: at, cost: actual, ok: true });
        calendarUsed += actual;
        periodUsed += actual;
        if (repeat) repeats++; else originals++;
      }
    }
  }
  return { originals, repeats, calendarUsed };
}
// Before T-20261222-sp7i: 2 pages, and 25 originals with 15 still displayed.
const real = await simulate(false, price);
console.log('Current ledger across renewal', real);
assert.equal(pages.filter(p => p.ref).length, 1);
assert.equal(real.originals, 40);
for (const actual of [price, cost(25000,4000), cost(5000,1000)]) {
  const result = await simulate(true, actual);
  assert.equal(result.originals, 40);
  assert.ok(result.calendarUsed <= MEMBER_CAP);
  console.log('Protected at', actual, result);
}
for (const dollars of [5,15,20]) {
  console.log({ dollars, singlePeriod: Math.floor(dollars*1e6/SALE_ROOM),
    twoPeriods: Math.floor(dollars*1e6/(2*SALE_ROOM)) });
}

// How many members the real ledger lets in before it pauses sales. Nobody reads anything, which is the most expensive case still possible.
const join = (l, uid, from, to, at) => l.run('facts', { uid, ticket: 1, now: at, facts: { subId: 's' + uid, customer: '', live: true, renews: true, paid: { from, to }, refunded: false, disputed: false, failed: false, processing: false } });
const allowed = async (l, budget) => (await l.run('premium', { uid: 'next', now, budget, sales: true })).canBuy;
for (const dollars of [5, 15, 20]) {
  const admitted = async (from, to) => { const l = new Ledger(new Store()); let n = 0; while (await allowed(l, dollars * 1e6)) await join(l, 'm' + n++, from, to, now); return n; };
  console.log({ dollars, allBoughtThisMonth: await admitted(now, now + 31 * day), allRenewLaterThisMonth: await admitted(now - 26 * day, now + 5 * day) });
}

// Time per operation with 500 accounts, 40 stored reads each. A PC, not Cloudflare. structuredClone stands in for storage.
{
  const store = new Store(), l = new Ledger(store), many = 500, at = { now, budget: 1e9, sales: true };
  for (let i = 0; i < many; i++) { const u = memberUser(now - 10 * day, now + 20 * day, { subId: 's' + i }); for (let j = 0; j < 40; j++) u.jobs['request-' + i + '-' + j] = { hash: 'a'.repeat(32), state: 'done', at: now - (j < 10 ? 1 : 20) * day, replays: 0, from: now - 10 * day }; await store.put('user:firebase-account-id-' + i, u); }
  const time = async (name, n, fn) => { const ms = []; for (let i = 0; i < n; i++) { const t = performance.now(); await fn(i); ms.push(performance.now() - t); } ms.sort((a, b) => a - b); console.log(name.padEnd(34), 'median', ms[n >> 1].toFixed(2), 'ms, highest', ms[n - 1].toFixed(2), 'ms'); };
  await time('first request, makes the record', 1, () => l.run('status', { uid: 'x', ...at }));
  await time('status', 300, () => l.run('status', { uid: 'x', ...at }));
  await time('payment page', 300, i => l.run('page', { uid: 'new' + i, ref: 'r' + i, ...at }));
  await time('reserve', 300, i => l.run('reserve', { uid: 'firebase-account-id-' + i, id: 'q', hash: 'q', worst: price, ...at }));
  await time('settle', 300, i => l.run('settle', { uid: 'firebase-account-id-' + i, id: 'q', worst: price, cost: 1000, ok: true, startedAt: now, ...at }));
  await time('daily cleanup and recount', 5, () => l.run('forget', { now }));
  await time('reading every account instead', 20, () => l.run('stats', at));
  console.log('size of the record', JSON.stringify([...store.m.get('claims')]).length, 'characters for', store.m.get('claims').size, 'accounts');
}
