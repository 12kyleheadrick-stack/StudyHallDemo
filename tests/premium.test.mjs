// Premium reader: sign-in tokens, allowance, budget, the AI call and owner access. No network: fake Google keys and fake Anthropic.
// Usage: node tests/premium.test.mjs   -> prints "N passed, M failed"
import worker, { PremiumLedger } from '../server/youtube-proxy.js';
import { Ledger, cleanTopics, orderTopics, addMonths, worstCase, PLANS_PER_MONTH, MEMBER_CAP, MAX_BYTES, verifyToken, _resetKeys, access, TRIAL_CAP, SALE_ROOM, budgetLevel, salesOn } from '../server/premium.js';
import { Store, memberFacts, memberUser } from './lib/ledger-store.mjs';
import premiumState from '../premium-state.js';
import { enc, jwk, sec, token } from './lib/tokens.mjs';
import { readFileSync } from 'node:fs';
import assert from 'node:assert';
let n = 0, bad = 0;
const t = async (name, fn) => { try { await fn(); n++; console.log('PASS ' + name); } catch (e) { bad++; process.exitCode = 1; console.log('FAIL ' + name + ' [' + e.message + ']'); } };
const T0 = Date.UTC(2027, 0, 31, 12), W = 10000, BIG = 1e9, SALE = { budget: BIG, sales: true };
const res = (l, uid, id, o = {}) => l.run('reserve', { uid, id, hash: 'h' + id, worst: W, budget: BIG, now: T0, dev: false, ...o });
const set = (l, uid, id, o = {}) => l.run('settle', { uid, id, ok: true, cost: 100, worst: W, startedAt: T0, now: T0, dev: false, ...o });
const trial = async () => { const s = new Store(), l = new Ledger(s); await l.run('trial', { uid: 'a', now: T0, ...SALE }); return { s, l }; };
const member = async (...ids) => { const s = new Store(), l = new Ledger(s); for (const id of ids.length ? ids : ['a']) await s.put('user:' + id, memberUser(T0, addMonths(T0, 1))); return { s, l }; };
const D = 864e5, JAN31 = T0, FEB28 = Date.UTC(2027, 1, 28, 12);

await t('free accounts cannot use the AI reader, and are told about the trial', async () => {
  const r = await res(new Ledger(new Store()), 'a', 'x'); assert.equal(r.error, 'premium_required'); assert.equal(r.trialAvailable, true); });
await t('the trial can be claimed once per account', async () => { const { l } = await trial();
  for (const now of [T0, T0 + 90 * 864e5]) assert.equal((await l.run('trial', { uid: 'a', now, ...SALE })).error, 'trial_used'); });
await t('simultaneous claims start one trial', async () => { const s = new Store(), l = new Ledger(s);
  const r = await Promise.all([1, 2, 3].map(() => l.run('trial', { uid: 'a', now: T0, ...SALE }))); assert.equal(r.filter(x => !x.error).length, 1); assert.equal(s.m.get('month:2027-01').trials, 1); });
await t('exactly 20 plans a month, even when requested at once', async () => { const { l } = await member(); assert.equal(PLANS_PER_MONTH, 20);
  const r = await Promise.all(Array.from({ length: 30 }, (_, i) => res(l, 'a', 'j' + i))); assert.equal(r.filter(x => x.ok).length, 20); assert.equal(r.find(x => x.error).error, 'limit'); });
await t('a failed read gives the plan back but its cost still counts', async () => { const { s, l } = await member(); await res(l, 'a', 'x');
  assert.equal((await set(l, 'a', 'x', { ok: false, cost: 70 })).remaining, 20); const m = s.m.get('month:2027-01'); assert.deepEqual([m.spent, m.held, m.failed, m.plans], [70, 0, 1, 0]); });
await t('a lost answer can be fetched once more without using another plan', async () => { const { l } = await member();
  for (let i = 0; i < 2; i++) { assert.ok((await res(l, 'a', 'x')).ok); assert.equal((await set(l, 'a', 'x')).remaining, 19); } assert.equal((await res(l, 'a', 'x')).error, 'conflict'); });
await t('one request id cannot be reused for other text, or run twice at once', async () => { const { l } = await trial(); await res(l, 'a', 'x');
  assert.equal((await res(l, 'a', 'x')).error, 'in_progress'); assert.equal((await res(l, 'a', 'x', { hash: 'other' })).error, 'conflict'); });
await t('the budget is never passed, across accounts and at once', async () => { const { l } = await member(...'abcdefgh');
  const r = await Promise.all([...'abcdefgh'].map(u => res(l, u, 'x', { budget: W * 3 }))); assert.equal(r.filter(x => x.ok).length, 3); assert.equal(r.filter(x => x.error === 'budget').length, 5); });
await t('a call that never reports back stays counted at its highest price', async () => { const { l } = await member('a', 'b');
  const now = Date.UTC(2027, 1, 10), later = now + 6 * 36e5; assert.ok((await res(l, 'a', 'x', { budget: W, now })).ok); assert.equal((await res(l, 'b', 'y', { budget: W, now: later })).error, 'budget'); assert.equal((await l.run('status', { uid: 'a', now: later })).remaining, 20, 'the plan itself comes back'); });
await t('one account cannot drain the budget: 20 failed reads a month, 40 calls a day', async () => { const { l } = await trial();
  for (let i = 0; i < 20; i++) { assert.ok((await res(l, 'a', 'f' + i)).ok); await set(l, 'a', 'f' + i, { ok: false }); } assert.equal((await res(l, 'a', 'f21')).error, 'too_many_failed'); assert.ok((await res(l, 'a', 'f22', { now: T0 + 864e5 })).ok, 'next month works');
  const d = new Ledger(new Store()); for (let i = 0; i < 40; i++) assert.ok((await res(d, 'd', 'x' + i, { dev: true })).ok); assert.equal((await res(d, 'd', 'x41', { dev: true })).error, 'too_many'); });
await t('one member never costs more than $0.75 in a Premium month, even at once and across a calendar month', async () => { const { l } = await member(); assert.equal(MEMBER_CAP, 750000); const worst = 100000;
  const r = await Promise.all(Array.from({ length: 12 }, (_, i) => res(l, 'a', 'c' + i, { worst }))); assert.equal(r.filter(x => x.ok).length, 7); assert.equal(r.filter(x => x.error === 'member_cap').length, 5);
  for (let i = 0; i < 7; i++) await set(l, 'a', 'c' + i, { worst, cost: worst }); const feb = Date.UTC(2027, 1, 10); assert.equal((await res(l, 'a', 'd', { worst, now: feb })).error, 'member_cap', 'a new calendar month does not reset it');
  assert.ok((await res(l, 'a', 'e', { worst: 50000, now: feb })).ok, 'exactly 75 cents fits'); });
await t('cheap reads release the money set aside, and the cap resets with the Premium month', async () => { const { s, l } = await member(); const worst = 700000;
  for (let i = 0; i < 5; i++) { assert.ok((await res(l, 'a', 'c' + i, { worst })).ok); await set(l, 'a', 'c' + i, { worst, cost: 10 }); } assert.deepEqual(s.m.get('user:a').money, { from: T0, spent: 50, held: 0 });
  assert.ok((await res(l, 'a', 'x', { worst })).ok); assert.equal((await res(l, 'a', 'y', { worst })).error, 'member_cap'); const next = addMonths(T0, 1), u = s.m.get('user:a'); u.subs.s1.paid = { from: next, to: addMonths(T0, 2) }; assert.ok((await res(l, 'a', 'z', { worst, now: next })).ok);
  await set(l, 'a', 'x', { worst, cost: worst, now: next }); assert.deepEqual(s.m.get('user:a').money, { from: next, spent: 0, held: worst }, 'a late result from last month does not touch this month'); });
await t('20 of the largest possible plans fit under the member cap', () => assert.ok(20 * worstCase(MAX_BYTES) < MEMBER_CAP));
await t('a year after Premium ends only the used trial is remembered', async () => { const { s, l } = await trial(); await res(l, 'a', 'x'); await set(l, 'a', 'x'); const later = T0 + 400 * 864e5; await l.run('purge', { now: T0 + 300 * 864e5 }); assert.ok(s.m.get('user:a').until);
  await l.run('purge', { now: later }); assert.deepEqual(s.m.get('user:a'), { trial: T0, jobs: {} }); assert.equal((await l.run('trial', { uid: 'a', now: later, ...SALE })).error, 'trial_used'); assert.equal((await l.run('status', { uid: 'a', now: later })).trialAvailable, false); });
await t('months keep the day, or use the last day of a shorter month', () => {
  assert.equal(new Date(addMonths(T0, 1)).toISOString().slice(0, 10), '2027-02-28'); assert.equal(new Date(addMonths(T0, 2)).toISOString().slice(0, 10), '2027-03-31'); });
await t('the trial lasts exactly 7 days and 3 plans', async () => { const { l } = await trial();
  for (const id of ['a1', 'a2', 'a3']) { assert.ok((await res(l, 'a', id)).ok); await set(l, 'a', id); } assert.equal((await res(l, 'a', 'a4')).error, 'limit');
  assert.equal((await l.run('status', { uid: 'a', now: T0 + 7 * D - 1 })).tier, 'trial'); assert.equal((await l.run('status', { uid: 'a', now: T0 + 7 * D })).tier, 'free');
  assert.equal((await res(l, 'a', 'a5', { now: T0 + 7 * D })).error, 'premium_required'); });
await t('a one-month claim made under the old offer keeps its end date', () => { const u = { tier: 'trial', trial: T0, start: T0, until: addMonths(T0, 1), jobs: {} };
  assert.equal(access(u, T0 + 20 * D).state, 'trial'); assert.equal(access(u, addMonths(T0, 1)).state, 'ended'); });
await t('access follows the paid month', () => { const at = (over, now) => access(memberUser(JAN31, FEB28, over), now).state;
  assert.equal(at({}, JAN31), 'member'); assert.equal(at({}, FEB28 + 7 * D - 1), 'member', 'extra days while renewing'); assert.equal(at({}, FEB28 + 7 * D), 'ended');
  assert.equal(at({ renews: false }, FEB28 - 1), 'member'); assert.equal(at({ renews: false }, FEB28), 'ended', 'cancelled: no extra days');
  assert.equal(at({ refunded: true }, JAN31 + D), 'ended'); assert.equal(at({ paid: null, processing: true }, JAN31), 'none'); assert.equal(access(null, T0).state, 'none'); });
await t('buying ends the trial for good', () => { const u = { ...memberUser(T0, T0 + D, { renews: false }), tier: 'trial', trial: T0, start: T0, until: T0 + 7 * D };
  assert.equal(access(u, T0 + 2 * D).state, 'ended'); });
await t('a payment that is still processing does not end the trial', () => { const u = { ...memberUser(0, 0, { paid: null, processing: true }), tier: 'trial', trial: T0, start: T0, until: T0 + 7 * D };
  assert.equal(access(u, T0 + D).state, 'trial'); assert.equal(access(u, T0 + D).processing, true); });
await t('no trial after buying', async () => { const { l } = await member(); assert.equal((await l.run('trial', { uid: 'a', now: T0, ...SALE })).error, 'already_premium');
  assert.equal((await l.run('trial', { uid: 'a', now: FEB28 + 8 * D, ...SALE })).error, 'trial_used'); assert.equal((await l.run('status', { uid: 'a', now: FEB28 + 8 * D })).trialAvailable, false); });
await t('with two subscriptions the one that lasts longest counts', () => { const u = memberUser(JAN31, FEB28, { refunded: true });
  u.subs.s2 = { ...memberFacts(JAN31, FEB28), subId: 's2', ticket: 1 }; assert.equal(access(u, JAN31 + D).state, 'member'); });
await t('exactly 20 plans between two paid dates, from January 31', async () => { const { s, l } = await member(), MAR31 = Date.UTC(2027, 2, 31, 12);
  for (let i = 0; i < 20; i++) { const now = i < 10 ? JAN31 + i : FEB28 - 1; assert.ok((await res(l, 'a', 'j' + i, { now })).ok); await set(l, 'a', 'j' + i, { startedAt: now, now }); }
  assert.equal((await res(l, 'a', 'k', { now: FEB28 - 1 })).error, 'limit'); assert.equal((await l.run('status', { uid: 'a', now: FEB28 - 1 })).resets, FEB28);
  s.m.get('user:a').subs.s1.paid = { from: FEB28, to: MAR31 }; assert.equal((await l.run('status', { uid: 'a', now: FEB28 })).remaining, 20); assert.equal((await l.run('status', { uid: 'a', now: MAR31 - 1 })).remaining, 20); });
await t('extra days add no plans, and plans read then count toward the new month', async () => { const { s, l } = await member();
  for (let i = 0; i < 19; i++) { await res(l, 'a', 'j' + i); await set(l, 'a', 'j' + i); } const now = FEB28 + D; assert.ok((await res(l, 'a', 'k', { now })).ok); await set(l, 'a', 'k', { startedAt: now, now });
  assert.equal((await res(l, 'a', 'm', { now })).error, 'limit'); s.m.get('user:a').subs.s1.paid = { from: FEB28, to: FEB28 + 31 * D }; assert.equal((await l.run('status', { uid: 'a', now })).remaining, 19); });
await t('a trial never uses more than 10 cents', async () => { const { l } = await trial(); assert.equal(TRIAL_CAP, 100000); assert.ok((await res(l, 'a', 'x', { worst: 60000 })).ok); assert.equal((await res(l, 'a', 'y', { worst: 60000 })).error, 'member_cap'); assert.ok((await res(l, 'a', 'z', { worst: 40000 })).ok); });
await t('75 cents also holds per calendar month', async () => { const s = new Store(), l = new Ledger(s), mar = d => Date.UTC(2027, 2, d, 12), worst = 750000; await s.put('user:a', memberUser(mar(1) - 20 * D, mar(20)));
  assert.ok((await res(l, 'a', 'x', { worst, now: mar(1) })).ok); await set(l, 'a', 'x', { worst, cost: worst, startedAt: mar(1), now: mar(1) }); s.m.get('user:a').subs.s1.paid = { from: mar(20), to: Date.UTC(2027, 3, 20, 12) };
  const r = await res(l, 'a', 'y', { now: mar(21) }); assert.equal(r.error, 'member_cap'); assert.equal(r.resets, Date.UTC(2027, 3, 1)); assert.ok((await res(l, 'a', 'z', { worst, now: Date.UTC(2027, 3, 1) })).ok); });
await t('trials and the owner stop at 80% of the budget, members do not', async () => { const { s, l } = await member('m'), budget = W * 10; await l.run('trial', { uid: 'a', now: T0, ...SALE }); s.m.get('month:2027-01').spent = W * 8;
  assert.equal((await res(l, 'a', 'x', { budget })).error, 'budget'); assert.equal((await res(l, 'd', 'x', { budget, dev: true })).error, 'budget');
  assert.ok((await res(l, 'm', 'x', { budget })).ok); assert.ok((await res(l, 'm', 'y', { budget })).ok); assert.equal((await res(l, 'm', 'z', { budget })).error, 'budget'); });
await t('the room kept for a new member is 20 plans at the highest price', () => assert.equal(SALE_ROOM, 306000));
await t('the developer account has no plan limit but obeys the budget', async () => { const l = new Ledger(new Store());
  assert.ok((await res(l, 'd', 'x', { dev: true })).ok); assert.equal((await res(l, 'd', 'y', { dev: true, budget: W })).error, 'budget'); });
await t('answers without a real quotation are left for the student to decide', () => {
  const c = cleanTopics([{ name: 'Mitosis', status: 'included', quote: 'covers  MITOSIS' }, { name: 'Invented', status: 'included', quote: 'nowhere' }, { name: '<img src=x>', status: 'included', quote: 'mitosis' }, { name: 'mitosis', status: 'excluded', quote: 'no mitosis' }, { name: '!!' }, null], [{ text: 'x' }, { text: 'Exam covers\nmitosis. no mitosis' }]);
  assert.equal(c.length, 3); assert.equal(c[0].src, 1); assert.equal(c[0].status, 'uncertain'); assert.equal(c[1].status, 'uncertain'); assert.equal(c[1].quote, ''); assert.ok(!/[<>]/.test(c[2].name)); });
await t('an exact topic name in the material counts as evidence, and table marks or dash styles do not matter', () => {
  const src = [{ text: '7 | Feb 22\u201325 | 11.3 Integral test; 11.4 Comparison tests | Quiz 4' }, { text: 'Seriesology' }], one = x => cleanTopics([{ status: 'included', unit: 'Chapter 11', section: '11.4', ...x }], src)[0];
  assert.equal(one({ name: 'Comparison tests', quote: '11.4 Quiz 4 Comparison tests' }).status, 'included'); assert.equal(one({ name: 'Comparison tests', quote: 'made up' }).quote, 'Comparison tests');
  assert.equal(one({ name: 'Integral test', quote: 'Feb 22-25 11.3 Integral test' }).status, 'included'); assert.ok(!one({ name: 'Integral test', quote: '25 | 11.3 Integral test' }).quote.includes('|'));
  assert.equal(one({ name: 'Series', quote: 'made up' }).status, 'uncertain', 'part of a longer word is not evidence'); assert.equal(one({ name: 'Comparison tests', status: 'excluded', quote: 'made up' }).status, 'uncertain');
  assert.equal(one({ name: 'Integral test', section: '<b>1', quote: '11.3' }).section, ''); });
await t('topics follow the stated order, or the lowest section number first', () => {
  const r = (section, status = 'included', unit = 'Chapter ' + section.split('.')[0]) => ({ name: 'T' + section, section, status, unit }), ids = (list, o) => orderTopics(list, o).map(x => x.name.slice(1)).join(' ');
  const list = [r('7.1'), r('6.2'), r('11.10'), r('11.2')]; assert.equal(ids(list, 'stated'), '7.1 6.2 11.10 11.2'); assert.equal(ids(list, 'numbers'), '6.2 7.1 11.2 11.10');
  assert.equal(orderTopics([{ name: 'B', section: '', status: 'included' }, { name: 'A', section: '', status: 'included' }], 'numbers').map(x => x.name).join(''), 'BA', 'no numbers: as written');
  assert.equal(ids([r('1.1'), r('2.1'), r('1.2', 'excluded'), r('9.1', 'uncertain')], 'stated'), '1.1 1.2 2.1 9.1', 'left-out topics stay with their unit'); });
await t('the highest possible price of one read is under 2 cents', () => assert.ok(worstCase(MAX_BYTES) < 20000));

// ---- budget, warnings and stored memberships ----
const USD = 1e6, SELL = { now: T0, budget: 5 * USD, sales: true }, lvl = (used, members = 0, budget = 5 * USD) => budgetLevel({ used, budget, members, salesWanted: true }).level;
const spend = (s, n) => s.put('month:2027-01', { spent: n, held: 0, calls: 0, plans: 0, failed: 0, trials: 0 });
const look = (l, uid, o = {}) => l.run('premium', { uid, ...SELL, ...o });
await t('the offline clock uses the same server time as the membership check', async () => {
  const { l } = await member();
  const now = T0 + D;
  const status = await look(l, 'a', { now });
  assert.equal(status.now, now);
  assert.equal(status.graceUntil, addMonths(T0, 1) + 7 * D);
});
await t('browser accepts real membership responses after JSON transport', async () => {
  const { s, l } = await trial();
  for (const [state, user, args] of [
    ['none', null, {}], ['trial', 'a', {}], ['member', memberUser(T0, FEB28), {}],
    ['member', memberUser(T0, FEB28, { failed: true }), { now: FEB28 + D }],
    ['member', memberUser(T0, FEB28, { renews: false }), {}],
    ['ended', memberUser(T0, FEB28, { refunded: true, refundedAt: T0 }), {}],
    ['ended', 'a', { now: T0 + 7 * D }], ['extra', 'a', { now: T0 + 7 * D, sales: false }],
    ['developer', null, { dev: true }]
  ]) {
    if (user && typeof user === 'object') await s.put('user:m', user);
    const uid = user === 'a' ? 'a' : user ? 'm' : 'free';
    const status = JSON.parse(JSON.stringify(await look(l, uid, { now: T0, ...args })));
    assert.equal(status.state, state);
    const session = premiumState.createSession(() => T0);
    session.accountChanged(uid, null);
    await session.check(async () => status);
    assert.deepEqual(session.answer(), { ...status, at: T0 });
    assert.equal(session.decision().open, status.plansOpen);
  }
});
await t('Kyle is warned before the AI money runs out', () => {
  assert.equal(lvl(2.49 * USD), 'ok'); assert.equal(lvl(2.5 * USD), 'soon'); assert.equal(lvl(3.99 * USD), 'soon'); assert.equal(lvl(4 * USD), 'now');
  assert.equal(lvl(0, 10), 'ok'); assert.equal(lvl(0, 11), 'soon', '11 members at the $5 budget'); assert.equal(lvl(0, 11, 10 * USD), 'ok'); assert.equal(lvl(0.7 * USD, 0, USD), 'now', 'buying is paused');
  const b = budgetLevel({ used: 0, budget: 5 * USD, members: 11, salesWanted: true }); assert.equal(b.suggestUsd, 10); assert.ok(b.reason.includes('11 members'));
  assert.equal(budgetLevel({ used: 2.5 * USD, budget: 5 * USD, members: 1, salesWanted: true }).suggestUsd, 10); assert.equal(budgetLevel({ used: 30 * USD, budget: 36 * USD, members: 90, salesWanted: true }).suggestUsd, 60); assert.equal(lvl(0, 0, 0), 'ok'); });
await t('there is no member limit while there is AI money', async () => { const s = new Store(), l = new Ledger(s), SELL = { now: T0, budget: 201 * SALE_ROOM, sales: true };
  for (let i = 0; i < 200; i++) await s.put('user:m' + i, memberUser(T0, T0 + 30 * D)); assert.equal((await look(l, 'new', SELL)).canBuy, true); assert.ok((await l.run('page', { uid: 'new', ref: 'r', ...SELL })).ref); });
await t('buying pauses when less than 20 plans of AI money is left, and ended trials stay open', async () => { const s = new Store(), l = new Ledger(s);
  await s.put('user:a', { tier: 'trial', trial: T0 - 9 * D, start: T0 - 9 * D, until: T0 - 2 * D, jobs: {} }); const see = async uid => { const p = await look(l, uid); return [p.state, p.plansOpen, p.canBuy]; };
  await spend(s, 5 * USD - SALE_ROOM); assert.deepEqual(await see('a'), ['ended', false, true]); await spend(s, 5 * USD - SALE_ROOM + 1); assert.deepEqual(await see('a'), ['extra', true, false]);
  await s.put('user:b', memberUser(T0 - 40 * D, T0 - 10 * D)); assert.deepEqual(await see('b'), ['ended', false, false], 'a past member is not an ended trial'); assert.deepEqual(await see('c'), ['none', false, false]); });
await t('a trial starts only while buying is open and its 10 cents fit below 80%', async () => { const s = new Store(), l = new Ledger(s), go = (uid, o) => l.run('trial', { uid, ...SELL, ...o });
  assert.equal((await go('a', { sales: false })).error, 'sales_paused'); await spend(s, 3.9 * USD + 1); assert.equal((await go('a')).error, 'sales_paused'); assert.equal((await look(l, 'a')).trialAvailable, false); assert.equal((await l.run('status', { uid: 'a', ...SELL })).trialAvailable, false);
  await spend(s, 3.9 * USD); assert.equal((await look(l, 'a')).trialAvailable, true); assert.equal((await go('a')).tier, 'trial'); assert.equal((await look(l, 'a')).trialAvailable, false); });
await t('status tells a member when they renew and how long an unpaid renewal lasts', async () => { const s = new Store(), l = new Ledger(s), to = T0 - D; await s.put('user:a', memberUser(T0 - 31 * D, to, { failed: true }));
  const p = await look(l, 'a'); assert.deepEqual([p.state, p.plansOpen, p.until, p.graceUntil, p.renews, p.failed, p.canBuy, p.limit, p.remaining], ['member', true, to, to + 7 * D, true, true, false, 20, 20]);
  await s.put('user:a', memberUser(T0 - D, T0 + 29 * D, { renews: false })); const q = await look(l, 'a'); assert.deepEqual([q.renews, q.graceUntil, q.canBuy], [false, 0, false]); assert.equal((await look(l, 'a', { dev: true })).state, 'developer'); });
await t('two tabs share one payment page', async () => { const l = new Ledger(new Store()), [x, y] = await Promise.all(['r1', 'r2'].map(ref => l.run('page', { uid: 'a', ref, ...SELL })));
  assert.equal(x.ref, 'r1'); assert.equal(y.ref, 'r1'); assert.equal(x.expires, T0 + 31 * 6e4); assert.equal(y.expires, x.expires);
  await l.run('pageSaved', { uid: 'a', ref: 'r1', sessionId: 'cs_1', url: 'https://x' }); const z = await l.run('page', { uid: 'a', ref: 'r3', ...SELL, now: T0 + 30 * 6e4 }); assert.deepEqual([z.ref, z.url], ['r1', 'https://x']);
  const later = { uid: 'a', ref: 'r4', ...SELL, now: T0 + 40 * 6e4 }; assert.equal((await l.run('page', later)).ref, 'r1', 'it may have been paid, so it stays until Stripe has been asked'); await l.run('pageDone', { uid: 'a', ref: 'r1' }); assert.equal((await l.run('page', later)).ref, 'r4'); assert.deepEqual([(await l.run('owner', { ref: 'r4' })).uid, (await l.run('owner', { ref: 'nope' })).uid], ['a', undefined]); });
await t('a page Stripe never created is replaced after 30 seconds, because Stripe needs 30 minutes before it expires', async () => { const l = new Ledger(new Store()), go = (ref, now) => l.run('page', { uid: 'a', ref, ...SELL, now });
  await go('r1', T0); assert.equal((await go('r2', T0 + 20000)).ref, 'r1'); const p = await go('r3', T0 + 31000); assert.equal(p.ref, 'r3'); assert.equal(p.expires, T0 + 31000 + 31 * 6e4); });
await t('no new payment page while an old subscription could still charge, or while sales are off', async () => { const s = new Store(), l = new Ledger(s), go = (uid, o = {}) => l.run('page', { uid, ref: 'r', ...SELL, ...o }); await s.put('user:a', memberUser(T0 - 40 * D, T0 - 10 * D)); assert.equal((await go('a')).error, 'processing');
  await go('b'); await l.run('pageSaved', { uid: 'b', ref: 'r', sessionId: 'cs', url: 'u' }); assert.equal((await go('b')).url, 'u'); assert.equal((await go('b', { sales: false })).error, 'sales_paused'); });
await t('the yearly cleanup leaves someone alone who is buying again', async () => { const s = new Store(), l = new Ledger(s); await s.put('user:a', { tier: 'trial', trial: T0 - 400 * D, start: T0 - 400 * D, until: T0 - 393 * D, jobs: {} }); await l.run('page', { uid: 'a', ref: 'r', ...SELL }); await l.run('purge', { now: T0 }); assert.ok(s.m.get('user:a').page && s.m.has('ref:r'));
  await s.put('user:b', memberUser(T0 - 430 * D, T0 - 400 * D)); await l.run('purge', { now: T0 }); assert.ok(s.m.get('user:b').subs, 'still live at Stripe'); });
await t('paying members without AI are a problem Kyle hears about', async () => { const s = new Store(), l = new Ledger(s), ask = async ai => (await l.run('stats', { ...SELL, ai })).problems.length; assert.equal(await ask(false), 0); await s.put('user:a', memberUser(T0, T0 + 30 * D)); assert.equal(await ask(true), 0); assert.equal(await ask(false), 1); });
await t('who cannot open a payment page', async () => { const s = new Store(), l = new Ledger(s), go = (uid, o = {}) => l.run('page', { uid, ref: 'r' + Math.random(), ...SELL, ...o });
  await s.put('user:a', memberUser(T0, T0 + 30 * D)); await s.put('user:b', memberUser(T0, T0 + 30 * D, { renews: false })); await s.put('user:c', memberUser(0, 0, { paid: null, processing: true })); await s.put('user:e', { tier: 'trial', trial: T0, start: T0, until: T0 + 7 * D, jobs: {} });
  assert.equal((await go('a')).error, 'already_member'); assert.equal((await go('b')).error, 'keep_premium'); assert.equal((await go('c')).error, 'processing'); assert.equal((await go('d', { sales: false })).error, 'sales_paused'); assert.ok((await go('e')).ref, 'a trial may buy');
  for (let i = 0; i < 10; i++) assert.ok((await go('f', { now: T0 + i * 32 * 6e4 })).ref); assert.equal((await go('f', { now: T0 + 330 * 6e4 })).error, 'too_many'); });
await t('an older lookup never replaces a newer one', async () => { const l = new Ledger(new Store()), one = (await l.run('ticket', { uid: 'a' })).ticket, two = (await l.run('ticket', { uid: 'a' })).ticket, put = (ticket, over) => l.run('facts', { uid: 'a', ticket, now: T0, facts: memberFacts(T0, T0 + 30 * D, over) });
  assert.equal((await put(two, { renews: false })).saved, true); assert.equal((await put(one, {})).saved, false); assert.equal((await look(l, 'a')).renews, false); assert.equal((await l.run('owner', { subId: 's1' })).uid, 'a'); });
await t('after a full refund the end date is the refund day', async () => { const l = new Ledger(new Store()), put = async (now, over) => l.run('facts', { uid: 'a', ticket: (await l.run('ticket', { uid: 'a' })).ticket, now, facts: memberFacts(T0, T0 + 30 * D, over) });
  await put(T0, {}); await put(T0 + D, { refunded: true, live: false }); await put(T0 + 5 * D, { refunded: true, live: false }); const p = await look(l, 'a', { now: T0 + 6 * D }); assert.deepEqual([p.state, p.until], ['ended', T0 + D]); });
await t('the daily check goes through every live subscription and unfinished page once', async () => { const s = new Store(), l = new Ledger(s); for (let i = 0; i < 20; i++) await s.put('user:u' + i, memberUser(T0, T0 + D, { subId: 's' + i }));
  await s.put('user:x1', memberUser(T0, T0 + D, { subId: 'old', live: false })); await l.run('page', { uid: 'x2', ref: 'r', ...SELL, budget: BIG }); await l.run('pageSaved', { uid: 'x2', ref: 'r', sessionId: 'cs_1', url: 'u' });
  const seen = []; let after = null, rounds = 0; do { const d = await l.run('due', { now: T0 + 32 * 6e4, after, max: 8 }); assert.ok(d.items.length <= 8); seen.push(...d.items.map(x => x.subId || x.sessionId)); after = d.next; } while (after && ++rounds < 9);
  assert.equal(seen.length, 21); assert.equal(new Set(seen).size, 21); assert.ok(seen.includes('cs_1') && !seen.includes('old')); assert.ok(!(await l.run('due', { now: T0, after: null, max: 99 })).items.some(x => x.sessionId), 'an open page is left alone');
  await l.run('pageDone', { uid: 'x2', ref: 'r' }); assert.equal((await l.run('subs', { uid: 'x2' })).page, null); assert.equal((await l.run('owner', { ref: 'r' })).uid, undefined); });
await t('an account may ask Stripe for news 60 times a day', async () => { const { l } = await member(); for (let i = 0; i < 60; i++) assert.equal((await l.run('tries', { uid: 'a', now: T0 })).ok, true); assert.equal((await l.run('tries', { uid: 'a', now: T0 })).ok, false); assert.equal((await l.run('tries', { uid: 'a', now: T0 + D })).ok, true); });
await t('the yearly cleanup keeps members and removes every trace of old subscriptions', async () => { const s = new Store(), l = new Ledger(s), late = T0 + 500 * D; for (const [uid, id, to] of [['a', 's1', T0 + D], ['b', 's2', late + D]]) await l.run('facts', { uid, ticket: 1, now: T0, facts: memberFacts(T0, to, { subId: id, live: id === 's2' }) });
  await l.run('purge', { now: late }); assert.deepEqual(s.m.get('user:a'), { trial: T0, jobs: {} }); assert.ok(!s.m.has('sub:s1')); assert.ok(s.m.get('user:b').subs.s2 && s.m.has('sub:s2')); });
await t('the owner sees members, warnings and problems, never account ids', async () => { const s = new Store(), l = new Ledger(s), two = memberUser(T0, T0 + 30 * D); two.subs.s2 = { ...memberFacts(T0, T0 + 30 * D), subId: 's2', ticket: 2 };
  await s.put('user:secretA', two); await s.put('user:secretB', memberUser(T0 - 31 * D, T0 - D)); await s.put('user:secretC', memberUser(T0, T0 + D, { renews: false })); for (const kind of ['notice', 'failed_lookup', 'unknown_subscription']) await l.run('note', { kind, now: T0 });
  await spend(s, 4 * USD); const st = await l.run('stats', SELL); assert.deepEqual([st.activePremium, st.inGrace, st.cancelled, st.lastNotice, st.level, st.suggestUsd], [3, 1, 1, T0, 'now', 10]); assert.equal(st.problems.length, 3); assert.ok(!/secret|s2/.test(JSON.stringify(st)));
  assert.equal((await l.run('stats', { ...SELL, now: T0 + 40 * D })).problems.length, 1, 'old lookup problems go away by themselves'); });
await t('selling needs the switch, AI and every Stripe setting', () => { const on = { AI_ENABLED: 'true', ANTHROPIC_API_KEY: 'k', AI_MONTHLY_BUDGET_USD: '5', PREMIUM: {}, SALES_ENABLED: 'true', STRIPE_KEY: 'k', STRIPE_WEBHOOK_SECRET: 'w', STRIPE_PRICE_ID: 'p' }; assert.equal(salesOn(on), true);
  for (const k of Object.keys(on)) assert.equal(salesOn({ ...on, [k]: '' }), false, k); assert.equal(salesOn({ ...on, SALES_ENABLED: 'false' }), false); });
await t('random activity never passes the budget, or 75 cents for one account', async () => { let seed = 7; const rnd = n => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 2147483648 * n); };
  const s = new Store(), l = new Ledger(s), budget = 3 * USD, open = [], paid = {}, mine = {}; let now = T0 - 20 * D, ok = 0, refused = 0; const add = (k, n) => { mine[k] = (mine[k] || 0) + n; };
  for (let i = 0; i < 3000; i++) { now += rnd(80 * 6e4); const uid = 'u' + rnd(30), dev = uid === 'u29', kind = rnd(20), base = { uid, now, dev, budget };
    if (kind === 0) await l.run('trial', { ...base, sales: true });
    else if (kind === 1) { paid[uid] = { from: now, to: now + 30 * D }; await l.run('facts', { uid, now, ticket: i + 1, facts: memberFacts(now, now + 30 * D, { subId: 's' + uid }) }); }
    else if (kind < 12) { const worst = 6000 + rnd(60000), r = await l.run('reserve', { ...base, id: 'j' + i, hash: 'h', worst }); if (r.ok) { ok++; open.push({ uid, dev, id: 'j' + i, worst, startedAt: now }); } else refused++; }
    else if (open.length) { const j = open.splice(rnd(open.length), 1)[0], price = rnd(j.worst + 1); add(j.uid + '|' + new Date(j.startedAt).toISOString().slice(0, 7), price); await l.run('settle', { ...j, now, ok: rnd(4) > 0, cost: price }); }
    for (const [k, m] of s.m) if (k.startsWith('month:')) assert.ok(m.spent + m.held <= budget, k + ' at step ' + i); }
  for (const [k, v] of Object.entries(mine)) if (!k.startsWith('u29')) assert.ok(v <= 750000, k + ' spent ' + v); assert.ok(ok > 200 && refused > 200 && [...s.m.keys()].filter(k => k.startsWith('month:')).length >= 3, ok + ' ' + refused); });

// ---- money set aside for reads that were already promised (T-20261222-sp7i) ----
const READ = worstCase(MAX_BYTES), JAN = d => Date.UTC(2027, 0, d, 12), FEB = d => Date.UTC(2027, 1, d, 12), rooms = n => n * SALE_ROOM;
const fresh = () => { const s = new Store(); return { s, l: new Ledger(s) }; };
const join = (l, uid, from, to, over = {}, now = from) => l.run('ticket', { uid }).then(({ ticket }) => l.run('facts', { uid, ticket, now, facts: memberFacts(from, to, { subId: 's' + uid, ...over }) }));
const page = (l, uid, now, budget, ref = 'r' + uid) => l.run('page', { uid, ref, now, budget, sales: true });
const saved = (l, uid) => l.run('pageSaved', { uid, ref: 'r' + uid, sessionId: 'cs' + uid, url: 'u' });
const view = (l, uid, now, budget) => l.run('premium', { uid, now, budget, sales: true });
/* One read from start to finish. Returns the refusal, or null. */
const readOnce = async (l, uid, id, now, { budget = BIG, worst = READ, price = worst, ok = true } = {}) => { const a = { uid, id, hash: id, now, worst, budget, sales: true }, r = await l.run('reserve', a); if (r.ok) await l.run('settle', { ...a, startedAt: now, cost: price, ok }); return r.error || null; };

await t('two buyers at once with room for one: one payment page', async () => { const { l } = fresh(), r = await Promise.all(['a', 'b'].map(u => page(l, u, JAN(5), rooms(1)))); assert.ok(r[0].ref); assert.equal(r[1].error, 'sales_paused');
  assert.equal((await view(l, 'b', JAN(5), rooms(1))).canBuy, false); assert.equal((await view(l, 'a', JAN(5), rooms(1))).canBuy, true, 'their own page does not stand in their way'); });
await t('the same buyer twice holds room once, also after the page is saved', async () => { const { l } = fresh(), b = rooms(2); await page(l, 'a', JAN(5), b); await saved(l, 'a'); assert.equal((await page(l, 'a', JAN(5) + 6e4, b, 'other')).ref, 'ra'); assert.ok((await page(l, 'b', JAN(5) + 6e4, b)).ref); assert.equal((await page(l, 'c', JAN(5) + 6e4, b)).error, 'sales_paused'); });
await t('an abandoned page keeps its room until Stripe says it is over', async () => { const { l } = fresh(), b = rooms(1), late = JAN(5) + 2 * D; await page(l, 'a', JAN(5), b); await saved(l, 'a'); assert.equal((await page(l, 'b', late, b)).error, 'sales_paused', 'it may have been paid'); await l.run('pageDone', { uid: 'a', ref: 'ra' }); assert.ok((await page(l, 'b', late, b)).ref); });
await t('a page Stripe never created gives its room back when its time has passed', async () => { const { l } = fresh(), b = rooms(1); await page(l, 'a', JAN(5), b); assert.equal((await page(l, 'b', JAN(5) + 31 * 6e4 - 1, b)).error, 'sales_paused'); assert.ok((await page(l, 'b', JAN(5) + 31 * 6e4, b)).ref); });
await t('from page to payment to member the room is held once, with no gap', async () => { const { l } = fresh(), now = JAN(5), one = rooms(1), two = rooms(2), only = async label => { assert.equal((await view(l, 'z', now, two - 1)).canBuy, false, label + ': not dropped'); assert.equal((await view(l, 'z', now, two)).canBuy, true, label + ': not counted twice'); };
  await page(l, 'a', now, one); await saved(l, 'a'); await only('page'); await join(l, 'a', 0, 0, { paid: null, processing: true }, now); await only('page and slow payment'); await l.run('pageDone', { uid: 'a', ref: 'ra' }); await only('slow payment');
  await join(l, 'a', now, FEB(5)); await only('member'); const v = fresh(); await page(v.l, 'a', now, one); await saved(v.l, 'a'); await join(v.l, 'a', now, FEB(5)); assert.equal((await view(v.l, 'z', now, two)).canBuy, true, 'page and member'); assert.equal((await view(v.l, 'z', now, two - 1)).canBuy, false); });
await t('a renewal before the end of the month needs room too, one after it does not', async () => { const at = async (to, over, now = JAN(10)) => { const { l } = fresh(); await join(l, 'a', JAN(1), to, over); let n = 1; while (!(await view(l, 'z', now, rooms(n))).canBuy) n++; return n - 1; };
  assert.equal(await at(JAN(20)), 2); assert.equal(await at(Date.UTC(2027, 1, 1) - 1), 2, 'the last millisecond of January'); assert.equal(await at(Date.UTC(2027, 1, 1)), 1, 'the first of February'); assert.equal(await at(FEB(10)), 1);
  assert.equal(await at(JAN(20), { renews: false }), 1, 'cancelled: no renewal'); assert.equal(await at(FEB(10), {}, FEB(1)), 2, 'in February its renewal counts'); assert.equal(await at(JAN(20), {}, JAN(24)), 2, 'an unpaid renewal can still be paid'); assert.equal(await at(JAN(20), {}, JAN(30)), 0, 'not for ever'); });
await t('a used read turns from set aside into its real price', async () => { const { l } = fresh(); await join(l, 'a', JAN(5), FEB(5)); await readOnce(l, 'a', 'x', JAN(6), { worst: 10000, price: 1000 }); const need = 19 * READ + 1000 + SALE_ROOM; assert.equal((await view(l, 'z', JAN(6), need)).canBuy, true); assert.equal((await view(l, 'z', JAN(6), need - 1)).canBuy, false);
  await l.run('reserve', { uid: 'a', id: 'y', hash: 'y', now: JAN(6), worst: 10000, budget: BIG }); assert.equal((await view(l, 'z', JAN(6), need - READ + 10000)).canBuy, true, 'a running read is counted once'); assert.equal((await view(l, 'z', JAN(6) + 3 * 6e4, need + 10000 - 1)).canBuy, false, 'a lost read gives the plan back'); });
await t('refunded, ended and deleted accounts give their room back', async () => { const now = JAN(6), b = rooms(1), free = async (l, at = now) => (await view(l, 'z', at, b)).canBuy; const r = fresh(); await join(r.l, 'a', JAN(5), FEB(5)); assert.equal(await free(r.l), false); await join(r.l, 'a', JAN(5), FEB(5), { refunded: true, live: false, renews: false }, now); assert.equal(await free(r.l), true);
  const d = fresh(); await join(d.l, 'a', JAN(5), FEB(5)); await d.l.run('closed', { uid: 'a', now }); await join(d.l, 'a', JAN(5), FEB(5), { live: false, renews: false }, now); assert.equal(await free(d.l), false, 'an old tab can still read'); assert.equal(await free(d.l, now + D), true);
  const u = fresh(); await join(u.l, 'a', 0, 0, { paid: null, processing: true }, now); assert.equal(await free(u.l), false); await join(u.l, 'a', 0, 0, { paid: null, live: false, renews: false }, now); assert.equal(await free(u.l), true); });
await t('a disputed member keeps the plans of the paid month, and no renewal', async () => { const { l } = fresh(); await join(l, 'a', JAN(1), JAN(20), { disputed: true, renews: false }); assert.equal((await view(l, 'z', JAN(5), rooms(2))).canBuy, true); assert.equal((await view(l, 'z', JAN(5), rooms(2) - 1)).canBuy, false); assert.equal((await view(l, 'z', JAN(21), rooms(1))).canBuy, true); });
await t('trials wait for members, and a member waits for the plans of running trials', async () => { const { l } = fresh(), now = JAN(5), go = (uid, budget) => l.run('trial', { uid, now, budget, sales: true }), b = 1000000; await join(l, 'm', now, FEB(5)); await join(l, 'n', now, FEB(5)); assert.ok(!(await go('a', b)).error, '612,000 and 100,000 fit below 80%');
  assert.equal((await go('b', b)).error, undefined, '45,900 of the first trial is set aside, not 100,000'); assert.equal((await view(l, 'c', now, b)).trialAvailable, false); assert.equal((await go('c', b)).error, 'sales_paused'); assert.equal((await l.run('status', { uid: 'c', now, budget: b, sales: true })).trialAvailable, false);
  const need = rooms(3) + 6 * READ; assert.equal((await view(l, 'z', now, need)).canBuy, true); assert.equal((await view(l, 'z', now, need - 1)).canBuy, false); assert.equal((await view(l, 'z', now + 7 * D, rooms(3))).canBuy, true, 'an ended trial holds nothing'); });
await t('trial and owner reads never take money set aside for members', async () => { const { s, l } = fresh(), now = JAN(5), budget = rooms(2); await l.run('trial', { uid: 'a', now, budget: BIG, sales: true }); await join(l, 'm', now, FEB(5)); await join(l, 'n', now, FEB(5)); assert.equal(await readOnce(l, 'a', 'x', now, { budget }), 'budget');
  assert.equal((await l.run('reserve', { uid: 'boss', id: 'x', hash: 'x', now, worst: READ, budget, dev: true })).error, 'budget'); const st = await l.run('status', { uid: 'a', now, budget, sales: true }); assert.deepEqual([st.remaining, st.short.why], [0, 'budget']); for (let i = 0; i < 20; i++) for (const u of ['m', 'n']) assert.equal(await readOnce(l, u, 'j' + i, now, { budget }), null); assert.ok(s.m.get('month:2027-01').spent <= budget); });
await t('across a renewal all 40 plans fit, and repeats use only what is left over', async () => { for (const price of [READ, 4500, 1000]) { const { s, l } = fresh(); await join(l, 'a', JAN(1), JAN(16)); let repeats = 0; const refused = new Set();
    for (const [p, now] of [[0, JAN(15)], [1, JAN(16)]]) { if (p) await join(l, 'a', JAN(16), FEB(16)); for (let i = 0; i < 20; i++) { const id = p + '-' + i; assert.equal((await l.run('status', { uid: 'a', now, budget: 5e6 })).remaining, 20 - i); assert.equal(await readOnce(l, 'a', id, now, { budget: 5e6, price }), null, id); const e = await readOnce(l, 'a', id, now, { budget: 5e6, price }); if (e) refused.add(e); else repeats++; } }
    assert.ok(s.m.get('user:a').cal.spent <= MEMBER_CAP); assert.deepEqual([...refused], price === READ ? ['repeat_reserved', 'member_cap'] : [], 'at the very end the 75 cents are used up'); assert.equal(repeats, price === READ ? 9 : 40); } });
await t('a repeat does not take the shared money of other members', async () => { const { l } = fresh(), now = JAN(5), budget = rooms(2) + READ - 1; await join(l, 'a', now, FEB(5)); await join(l, 'b', now, FEB(5)); assert.equal(await readOnce(l, 'a', 'x', now, { budget }), null); assert.equal(await readOnce(l, 'a', 'x', now, { budget }), 'repeat_reserved'); assert.equal(await readOnce(l, 'a', 'x', now, { budget: budget + 1 }), null, 'one more unit is enough'); });
await t('a repeat also waits for the plans of the paid month, and of a trial', async () => { const { l } = fresh(), jan = JAN(25), feb = FEB(2); await join(l, 'a', JAN(20), FEB(20), { renews: false }); for (let i = 0; i < 19; i++) await readOnce(l, 'a', 'f' + i, jan, { ok: false }); for (let i = 0; i < 10; i++) for (let k = 0; k < 2; k++) assert.equal(await readOnce(l, 'a', 'j' + i, jan + D), null);
  for (let i = 0; i < 10; i++) { assert.equal(await readOnce(l, 'a', 'k' + i, feb), null); assert.equal(await readOnce(l, 'a', 'k' + i, feb), i < 9 ? 'repeat_reserved' : 'member_cap'); }
  const v = fresh(), budget = 1000000; await v.l.run('trial', { uid: 't', now: jan, budget, sales: true }); assert.equal(await readOnce(v.l, 't', 'x', jan, { budget }), null); v.s.m.get('month:2027-01').spent = 0.8 * budget - 3 * READ + 1; assert.equal(await readOnce(v.l, 't', 'x', jan, { budget }), 'repeat_reserved'); for (const id of ['y', 'z']) assert.equal(await readOnce(v.l, 't', id, jan, { budget }), null); });
await t('failed reads can use up the money, and then no plan is shown that would be refused', async () => { const { l } = fresh(); await join(l, 'a', JAN(1), JAN(16)); for (let i = 0; i < 20; i++) await readOnce(l, 'a', 'f' + i, JAN(15), { ok: false }); for (let i = 0; i < 20; i++) assert.equal(await readOnce(l, 'a', 'j' + i, JAN(15) + 1), 'too_many_failed');
  const v = fresh(); await join(v.l, 'a', JAN(1), JAN(16)); for (let i = 0; i < 19; i++) await readOnce(v.l, 'a', 'f' + i, JAN(14), { ok: false }); for (let i = 0; i < 20; i++) assert.equal(await readOnce(v.l, 'a', 'j' + i, JAN(15)), null); await join(v.l, 'a', JAN(16), FEB(16)); let shown, done = 0;
  while ((shown = await v.l.run('status', { uid: 'a', now: JAN(17), budget: BIG })).remaining) { assert.equal(await readOnce(v.l, 'a', 'k' + done++, JAN(17)), null); } assert.equal(done, 10); assert.equal(await readOnce(v.l, 'a', 'last', JAN(17)), 'member_cap'); assert.deepEqual(shown.short, { why: 'member_cap', resets: Date.UTC(2027, 1, 1) }); assert.equal(shown.used, 10); assert.equal((await v.l.run('status', { uid: 'a', now: FEB(1), budget: BIG })).remaining, 10); });
await t('no plan is shown when the shared budget is empty, and settling says the same', async () => { const { l } = fresh(); await join(l, 'a', JAN(5), FEB(5)); const see = b => l.run('status', { uid: 'a', now: JAN(5), budget: b }); assert.equal((await see(3 * READ)).remaining, 3); assert.equal((await see(3 * READ)).short.why, 'budget'); assert.equal((await see(rooms(1))).short, undefined); assert.equal((await view(l, 'a', JAN(5), 0)).remaining, 0);
  const a = { uid: 'a', id: 'x', hash: 'x', now: JAN(5), worst: READ, budget: 3 * READ }; await l.run('reserve', a); assert.equal((await l.run('settle', { ...a, startedAt: a.now, ok: true, cost: READ })).remaining, 2); });
await t('accounts saved before this change count without a migration', async () => { const { s, l } = fresh(); await s.put('user:m', memberUser(JAN(1), JAN(20))); await s.put('user:t', { tier: 'trial', trial: JAN(5), start: JAN(5), until: JAN(12), jobs: {} }); await s.put('user:p', { jobs: {}, page: { ref: 'r', at: JAN(5), expires: JAN(5) + 31 * 6e4, sessionId: 'cs', url: 'u' } }); await s.put('user:old', { trial: 1, jobs: {} });
  const need = rooms(4) + 3 * READ; assert.equal((await view(l, 'z', JAN(6), need)).canBuy, true); assert.equal((await view(l, 'z', JAN(6), need - 1)).canBuy, false); });
await t('what is set aside is one small record, rebuilt every day', async () => { const { s, l } = fresh(); for (let i = 0; i < 50; i++) await s.put('user:m' + i, memberUser(JAN(5), FEB(5), { subId: 's' + i })); await view(l, 'z', JAN(6), rooms(51)); let lists = 0; const list = s.list; s.list = function (o) { lists++; return list.call(this, o); };
  assert.equal((await view(l, 'z', JAN(6), rooms(51))).canBuy, true); await readOnce(l, 'm1', 'x', JAN(6)); await page(l, 'z', JAN(6), rooms(51)); await saved(l, 'z'); assert.equal(lists, 0, 'no request reads every account'); await s.put('claims', new Map()); assert.equal((await view(l, 'y', JAN(6), rooms(1) + READ)).canBuy, true, 'a damaged record'); await l.run('forget', { now: JAN(6) }); assert.equal((await view(l, 'y', JAN(6), rooms(51))).canBuy, false, 'repaired'); await l.run('forget', { now: FEB(20) }); assert.equal(s.m.get('claims').size, 1, 'only the page'); });
await t('random activity: whoever was let in gets all plans of the month, at any price', async () => { let seed = 11; const rnd = n => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 2147483648 * n); }; let sold = 0, full = 0, waits = 0, renewed = 0, tried = 0;
  for (let round = 0; round < 12; round++) { const { s, l } = fresh(), budget = rooms(4) + rnd(rooms(5)), sub = {}, trials = new Set(), left = {}, last = {}; let now = JAN(2); if (round % 2) for (const u of ['x', 'y']) { sub[u] = { from: JAN(1), to: JAN(6 + rnd(6)) }; await join(l, u, sub[u].from, sub[u].to); left[u] = 20; }
    for (let i = 0; i < 900; i++) { now += rnd(40 * 6e4); const u = 'u' + rnd(25), kind = rnd(12);
      for (const [m, c] of Object.entries(sub)) if (now >= c.to) { sub[m] = { from: c.to, to: c.to + 31 * D }; await join(l, m, sub[m].from, sub[m].to, {}, now); left[m] = 20; renewed++; }
      if (kind === 0 && !sub[u]) { const p = await page(l, u, now, budget); if (p.error) full++; else { await saved(l, u); if (rnd(3)) { sub[u] = { from: now, to: now + 31 * D }; await join(l, u, now, sub[u].to); left[u] = 20; trials.delete(u); sold++; } await l.run('pageDone', { uid: u, ref: 'r' + u }); } }
      else if (kind === 1 && !sub[u]) { if (!(await l.run('trial', { uid: u, now, budget, sales: true })).error) { trials.add(u); tried++; } }
      else { const all = Object.keys(sub), who = kind < 4 ? [...trials][rnd(trials.size)] : all[rnd(all.length)]; if (!who) continue; const price = rnd(5) ? READ : rnd(READ), again = last[who] && now - last[who].at < 30 * 6e4 && rnd(2);
        if (again) { const e = await readOnce(l, who, last[who].id, now, { budget, price }); if (e === 'repeat_reserved') waits++; continue; } if (sub[who] && !left[who]) continue; const e = await readOnce(l, who, 'j' + i, now, { budget, price }); if (sub[who]) { assert.equal(e, null, 'round ' + round + ' step ' + i); left[who]--; } if (!e) last[who] = { id: 'j' + i, at: now }; } }
    for (const m of Object.keys(sub)) { assert.equal((await l.run('status', { uid: m, now, budget })).remaining, left[m]); for (; left[m]; left[m]--) assert.equal(await readOnce(l, m, 'end' + left[m], now, { budget }), null, 'the rest of ' + m); } assert.ok(now < Date.UTC(2027, 1, 1)); assert.ok(s.m.get('month:2027-01').spent <= budget); }
  assert.ok(sold > 20 && full > 20 && waits > 0 && renewed > 5 && tried > 5, [sold, full, waits, renewed, tried].join()); });
await t('repeats keep money for the next paid month, also while renewal is off', async () => { for (const way of ['resume', 'lapse and buy']) { const { l } = fresh(), b = 5e6; await join(l, 'a', JAN(1), JAN(20), { renews: false }); let repeats = 0; for (let i = 0; i < 20; i++) { const at = JAN(3 + Math.floor(i / 5)); assert.equal(await readOnce(l, 'a', 'o' + i, at, { budget: b }), null); if (!await readOnce(l, 'a', 'o' + i, at, { budget: b })) repeats++; } assert.equal(repeats, 9);
    if (way === 'resume') await join(l, 'a', JAN(1), JAN(20), {}, JAN(10)); else { await join(l, 'a', JAN(1), JAN(20), { live: false, renews: false }, JAN(20)); assert.equal((await view(l, 'a', JAN(20), b)).canBuy, true); } await join(l, 'a', JAN(20), FEB(20), way === 'resume' ? {} : { subId: 's2' }); for (let i = 0; i < 20; i++) assert.equal(await readOnce(l, 'a', 'n' + i, JAN(21), { budget: b }), null, way + i); } });
await t('nobody is sold plans that their own calendar limits would refuse', async () => { const { l } = fresh(); await join(l, 'a', JAN(5), FEB(5)); for (let i = 0; i < 20; i++) for (let k = 0; k < 2; k++) await readOnce(l, 'a', 'o' + i, JAN(6 + i % 4)); await join(l, 'a', JAN(5), FEB(5), { refunded: true, live: false, renews: false }, JAN(12)); assert.equal((await view(l, 'a', JAN(12), BIG)).canBuy, false); assert.deepEqual(await page(l, 'a', JAN(12), BIG), { error: 'buy_later', from: Date.UTC(2027, 1, 1) }); assert.equal((await view(l, 'a', FEB(1), BIG)).canBuy, true); assert.ok((await page(l, 'a', FEB(1), BIG)).ref);
  const v = fresh(); await v.l.run('trial', { uid: 'f', now: JAN(5), ...SALE }); for (let i = 0; i < 20; i++) await readOnce(v.l, 'f', 'x' + i, JAN(5), { ok: false, price: 10 }); assert.equal((await view(v.l, 'f', JAN(6), BIG)).canBuy, false, 'reading is paused after 20 failed reads'); assert.equal((await page(v.l, 'f', JAN(6), BIG)).error, 'buy_later'); });
await t('the 40 calls a day limit what is shown, and repeats leave calls for unused plans', async () => { const { l } = fresh(), now = JAN(6); await join(l, 'a', JAN(5), FEB(5)); const see = at => l.run('status', { uid: 'a', now: at, budget: BIG }), cheap = { worst: 9000, price: 10 }; for (let i = 0; i < 10; i++) for (let k = 0; k < 2; k++) await readOnce(l, 'a', 'o' + i, now, cheap); for (let i = 0; i < 9; i++) await readOnce(l, 'a', 'f' + i, now, { ...cheap, ok: false });
  assert.equal((await see(now)).remaining, 10); assert.equal((await see(now)).short, undefined); assert.equal(await readOnce(l, 'a', 'o10', now, cheap), null); assert.equal(await readOnce(l, 'a', 'o10', now, cheap), null, '40 calls: 30 used, 9 plans left'); assert.equal(await readOnce(l, 'a', 'o11', now, cheap), null); assert.equal(await readOnce(l, 'a', 'o11', now, cheap), 'repeat_reserved');
  await readOnce(l, 'a', 'g', now, { ...cheap, ok: false }); const s = await see(now); assert.deepEqual([s.remaining, s.short], [7, { why: 'too_many', resets: Date.UTC(2027, 0, 7) }]); for (let i = 0; i < 7; i++) assert.equal(await readOnce(l, 'a', 'z' + i, now, cheap), null); assert.equal((await see(now)).remaining, 0); assert.equal((await see(now + D)).remaining, 1); });
await t('a deleted account cannot buy or start a trial, and stops being a member after a day like its claim', async () => { const { l } = fresh(), now = JAN(6); await l.run('closed', { uid: 'c', now }); const c = await view(l, 'c', now, BIG); assert.deepEqual([c.canBuy, c.trialAvailable], [false, false]); assert.equal((await l.run('status', { uid: 'c', now, ...SALE })).trialAvailable, false); assert.equal((await l.run('trial', { uid: 'c', now, ...SALE })).error, 'ended');
  await join(l, 'a', JAN(5), FEB(5)); await l.run('closed', { uid: 'a', now }); const one = rooms(1); assert.equal((await view(l, 'a', now + D - 1, one)).remaining, 20); assert.equal((await view(l, 'z', now + D - 1, one)).canBuy, false); const e = await view(l, 'a', now + D, one); assert.deepEqual([e.state, e.remaining, e.canBuy], ['ended', 0, false]); assert.equal(await readOnce(l, 'a', 'x', now + D), 'premium_required'); assert.equal((await view(l, 'z', now + D, one)).canBuy, true); });
await t('opening the dashboard repairs the record after a rollback', async () => { const { s, l } = fresh(), b = rooms(2); await join(l, 'a', JAN(5), FEB(5)); await s.put('user:old', memberUser(JAN(5), FEB(5))); assert.equal((await view(l, 'z', JAN(6), b)).canBuy, true, 'the older Worker did not know the record'); await l.run('stats', { now: JAN(6), budget: b, sales: true }); assert.equal((await view(l, 'z', JAN(6), b)).canBuy, false); });
await t('Kyle is told when buying is paused because the money is promised', async () => { const { l } = fresh(); for (let i = 0; i < 3; i++) await join(l, 'm' + i, JAN(5), FEB(5)); const st = b => l.run('stats', { now: JAN(6), budget: b, sales: true }); const x = await st(rooms(4) - 1); assert.deepEqual([x.level, x.committed], ['now', rooms(3)]); assert.ok(/paused/.test(x.reason) && /set aside/.test(x.reason)); assert.ok(x.suggestUsd * USD >= rooms(4)); assert.ok(!/set aside/.test((await st(rooms(9))).reason)); });

// ---- whole Worker, with real signatures ----
let ai = 0, keyHits = 0, reply = null, sent = null;
const good = { stop_reason: 'end_turn', usage: { input_tokens: 900, output_tokens: 200 }, content: [{ type: 'thinking', thinking: '' }, { type: 'text', text: JSON.stringify({ topics: [{ name: 'Photosynthesis', status: 'included', quote: 'knowing photosynthesis' }] }) }] };
globalThis.fetch = async (u, o) => {
  if (String(u).includes('/jwk/')) { keyHits++; return Response.json({ keys: [jwk] }, { headers: { 'Cache-Control': 'max-age=1000' } }); }
  assert.equal(String(u), 'https://api.anthropic.com/v1/messages'); ai++; sent = o;
  if (reply instanceof Error) throw reply; return reply instanceof Response ? reply.clone() : Response.json(reply || good);
};
const mkEnv = (o = {}) => { const store = new Store(), obj = new PremiumLedger({ storage: store });
  return { store, ALLOWED_ORIGIN: 'https://s.test', FIREBASE_PROJECT: 'proj', AI_ENABLED: 'true', AI_MONTHLY_BUDGET_USD: '1', ANTHROPIC_API_KEY: 'secret-key', ADMIN_UIDS: 'boss', SALES_ENABLED: 'true', STRIPE_KEY: 'rk_test_x', STRIPE_WEBHOOK_SECRET: 'whsec_x', STRIPE_PRICE_ID: 'price_x', PREMIUM: { idFromName: x => x, get: () => ({ fetch: (u, i) => obj.fetch(new Request(u, i)) }) }, ...o }; };
const call = async (env, p, { tok, body, origin = 'https://s.test' } = {}) => {
  const r = await worker.fetch(new Request('https://w.test' + p, { method: body ? 'POST' : 'GET', headers: { Origin: origin, ...(tok ? { Authorization: 'Bearer ' + tok } : {}) }, body: body && JSON.stringify(body) }), env); return { status: r.status, j: await r.json() }; };
const plan = (o = {}) => ({ requestId: 'request-1', consent: true, course: 'Biology', sources: [{ text: "You can't pass this exam without knowing photosynthesis" }], ...o });

await t('switched off by default: no key, no budget or no switch means no call', async () => { const tok = await token();
  for (const o of [{ AI_ENABLED: 'false' }, { AI_MONTHLY_BUDGET_USD: '0' }, { AI_MONTHLY_BUDGET_USD: 'lots' }, { ANTHROPIC_API_KEY: '' }, { PREMIUM: undefined }]) assert.equal((await call(mkEnv(o), '/ai/plan', { tok, body: plan() })).j.error, 'off'); assert.equal(ai, 0); });
await t('forged, expired, foreign and unsigned tokens are refused', async () => { const env = mkEnv(), g = await token(), p = g.split('.');
  const boss = enc({ aud: 'proj', iss: 'https://securetoken.google.com/proj', sub: 'boss', exp: sec() + 99, iat: 1, auth_time: sec(), email_verified: true });
  const list = [undefined, 'x', 'a.b.c', p[0] + '.' + p[1] + '.' + 'A'.repeat(p[2].length), p[0] + '.' + boss + '.' + p[2], await token({ exp: sec() - 1 }), await token({ aud: 'other' }), await token({ iss: 'https://evil' }), await token({ sub: '' }), await token({}, { alg: 'none' }), await token({}, { alg: 'HS256' })];
  for (const [i, tok] of list.entries()) assert.equal((await call(env, '/ai/status', { tok })).status, 401, 'case ' + i); assert.equal((await call(env, '/ai/status', { tok: g })).status, 200); });
await t('unknown key ids do not cause a download per request', async () => { _resetKeys(); keyHits = 0; const tok = await token({}, { kid: 'nope' }); for (let i = 0; i < 5; i++) assert.equal((await call(mkEnv(), '/ai/status', { tok })).status, 401); assert.equal(keyHits, 1); _resetKeys(); });
await t('unconfirmed email and other websites are refused', async () => {
  assert.equal((await call(mkEnv(), '/ai/status', { tok: await token({ email_verified: false }) })).j.error, 'verify_email'); assert.equal((await call(mkEnv(), '/ai/status', { tok: await token(), origin: 'https://evil.test' })).status, 403); });
await t('a read needs consent and a trial, then returns topics and the count', async () => { const env = mkEnv(), tok = await token();
  assert.equal((await call(env, '/ai/plan', { tok, body: plan({ consent: false }) })).status, 400); assert.equal((await call(env, '/ai/plan', { tok, body: plan() })).status, 402); assert.equal(ai, 0);
  assert.equal((await call(env, '/ai/trial', { tok, body: {} })).j.remaining, 3); const r = await call(env, '/ai/plan', { tok, body: plan() });
  assert.equal(r.status, 200); assert.deepEqual(r.j.topics, [{ name: 'Photosynthesis', unit: '', section: '', status: 'included', quote: 'knowing photosynthesis', src: 0 }]); assert.equal(r.j.usage.remaining, 2); assert.equal(ai, 1);
  assert.equal(sent.headers['x-api-key'], 'secret-key'); assert.ok(!JSON.stringify(r.j).includes('secret-key')); assert.equal(JSON.parse(sent.body).model, 'claude-haiku-5-5');
  assert.ok(!/photosynthesis|Biology/i.test(JSON.stringify([...env.store.m])), 'course text must not be stored'); });
await t('oversized text is refused before any cost', async () => { const env = mkEnv(), tok = await token(), before = ai; await call(env, '/ai/trial', { tok, body: {} });
  for (const text of ['x'.repeat(MAX_BYTES + 1), '\u6f22'.repeat(MAX_BYTES / 2), 'x'.repeat(MAX_BYTES * 3), '\ufdfa'.repeat(20000)]) assert.equal((await call(env, '/ai/plan', { tok, body: plan({ sources: [{ text }] }) })).status, 413); assert.equal(ai, before); });
await t('refusals, cut-off answers, errors and timeouts never use up a plan', async () => { const env = mkEnv(), tok = await token(); await call(env, '/ai/trial', { tok, body: {} }); let i = 0;
  for (const x of [{ ...good, stop_reason: 'refusal' }, { ...good, stop_reason: 'max_tokens' }, { ...good, content: [{ type: 'text', text: 'not json' }] }, new Response('', { status: 429 }), new Response('', { status: 529 }), new Error('timeout')]) { reply = x; const r = await call(env, '/ai/plan', { tok, body: plan({ requestId: 'request-f' + i++ }) }); assert.equal(r.status, 502); assert.equal(r.j.usage.remaining, 3); }
  reply = null; const m = [...env.store.m].find(([k]) => k.startsWith('month:'))[1]; assert.equal(m.held, 0); assert.equal(m.failed, 6); assert.ok(m.spent > 0); });
await t('a slow upload is counted when it finishes, not when it starts', async () => { const env = mkEnv(), tok = await token({ exp: sec() + 5e6 }); let now = Date.now(); const real = Date.now; Date.now = () => now;
  try { await env.store.put('user:stu', memberUser(now, addMonths(now, 1))); const go = [], open = [];
    for (let i = 0; i < 25; i++) { let finish; const gate = new Promise(r => { finish = r; }); const text = JSON.stringify(plan({ requestId: 'request-s' + i })); const body = new ReadableStream({ async start(c) { c.enqueue(new TextEncoder().encode(text.slice(0, 9))); await gate; c.enqueue(new TextEncoder().encode(text.slice(9))); c.close(); } });
      go.push(finish); open.push(worker.fetch(new Request('https://w.test/ai/plan', { method: 'POST', duplex: 'half', headers: { Origin: 'https://s.test', Authorization: 'Bearer ' + tok }, body }), env)); await new Promise(r => setTimeout(r, 2)); now += 121000; }
    go.forEach(f => f()); const st = (await Promise.all(open)).map(r => r.status); assert.equal(st.filter(x => x === 200).length, 20); assert.equal(st.filter(x => x === 429).length, 5);
  } finally { Date.now = real; } });
await t('closing the page does not leave the price unsettled', async () => { const env = mkEnv(), tok = await token(); await call(env, '/ai/trial', { tok, body: {} }); const kept = []; await worker.fetch(new Request('https://w.test/ai/plan', { method: 'POST', headers: { Origin: 'https://s.test', Authorization: 'Bearer ' + tok }, body: JSON.stringify(plan()) }), env, { waitUntil: p => kept.push(p) }); assert.equal(kept.length, 1); await kept[0]; assert.equal([...env.store.m].find(([k]) => k.startsWith('month:'))[1].held, 0); assert.ok(env.store.alarm > Date.now(), 'cleanup is scheduled'); });
await t('an outage of the key service is not hammered', async () => { _resetKeys(); const f = globalThis.fetch; let hits = 0; globalThis.fetch = async () => { hits++; return new Response('', { status: 500 }); }; const tok = await token(); try { for (let i = 0; i < 5; i++) assert.equal((await call(mkEnv(), '/ai/status', { tok })).status, 502); assert.equal(hits, 1); } finally { globalThis.fetch = f; _resetKeys(); } });
await t('sign-ins that overlap a key download all work, also when the keys expire', async () => { const ok = k => { let n = 0; return async () => { n++; await new Promise(r => setTimeout(r, 30)); return k(n); }; }, good = () => Response.json({ keys: [jwk] }, { headers: { 'Cache-Control': 'max-age=100' } });
  _resetKeys(); const tok = await token(), now = Date.now(), three = (f, at) => Promise.all([1, 2, 3].map(() => verifyToken(tok, 'proj', f, at).then(x => !!x, e => e.message)));
  assert.deepEqual(await three(ok(good), now), [true, true, true]); assert.deepEqual(await three(ok(good), now + 200000), [true, true, true]);
  const down = async () => new Response('', { status: 500 }); for (const at of [400000, 401000]) await assert.rejects(verifyToken(tok, 'proj', down, now + at), /keys/, 'an outage is an error, not a refused sign-in'); assert.ok(await verifyToken(tok, 'proj', good, now + 411000)); _resetKeys(); });
await t('the dashboard opens only for the owner, after a recent sign-in, with totals only', async () => { const env = mkEnv({ AI_ENABLED: 'false' }), boss = await token({ sub: 'boss' });
  assert.equal((await call(env, '/admin/stats', { tok: await token() })).status, 403); assert.equal((await call(env, '/admin/stats')).status, 401);
  assert.equal((await call(env, '/admin/stats', { tok: await token({ sub: 'boss', email_verified: false }) })).status, 403); assert.equal((await call(env, '/admin/stats', { tok: await token({ sub: 'boss', auth_time: sec() - 50000 }) })).status, 401);
  assert.equal((await call(mkEnv({ ADMIN_UIDS: '' }), '/admin/stats', { tok: boss })).status, 403); const r = await call(env, '/admin/stats', { tok: boss }); assert.equal(r.status, 200); assert.equal(r.j.aiOn, false); assert.ok(!/user:|stu/.test(JSON.stringify(r.j))); });
await t('the test server has its own name and ledger, shares no storage with the live one and holds no secrets', () => { const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8'), w = read('wrangler.test.toml'), live = read('wrangler.toml');
  const name = x => /^name = "([^"]+)"/m.exec(x)[1]; assert.notEqual(name(w), name(live)); assert.ok(!/script_name|kv_namespaces|^\s*id = /m.test(w)); assert.ok(!/\[assets\]/.test(live) && !/qa\/|practice/.test(read('.github/workflows/deploy.yml')), 'the practice page is only on the test server'); assert.ok(!/studymeadow\.app|github\.io/.test(/^ALLOWED_ORIGIN = .*$/m.exec(w)[0]));
  assert.ok(!/sk-ant|[sr]k_(live|test)_|whsec_|^(ANTHROPIC_API_KEY|ADMIN_UIDS|STRIPE_KEY|STRIPE_WEBHOOK_SECRET) *=/m.test(w)); });
await t('the checked-in Worker settings use exactly the approved $5 monthly budget and hold no secrets', () => { const w = readFileSync(new URL('../wrangler.toml', import.meta.url), 'utf8');
  assert.ok(/^AI_ENABLED = "true"\r?$/m.test(w) && /^AI_MONTHLY_BUDGET_USD = "5"\r?$/m.test(w)); assert.ok(!/sk-ant|^ANTHROPIC_API_KEY|^ADMIN_UIDS/m.test(w));
  assert.ok(/^SALES_ENABLED = "false"\r?$/m.test(w) && /^STRIPE_PRICE_ID = ""\r?$/m.test(w), 'selling stays off until Kyle says yes'); assert.ok(!/[sr]k_(live|test)_|whsec_|^STRIPE_(KEY|WEBHOOK_SECRET) *=/m.test(w)); });
console.log(n + ' passed, ' + bad + ' failed');
