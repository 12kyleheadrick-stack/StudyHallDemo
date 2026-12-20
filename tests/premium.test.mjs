// Premium reader: sign-in tokens, allowance, budget, the AI call and owner access. No network: fake Google keys and fake Anthropic.
// Usage: node tests/premium.test.mjs   -> prints "N passed, M failed"
import worker, { PremiumLedger } from '../server/youtube-proxy.js';
import { Ledger, cleanTopics, orderTopics, addMonths, worstCase, PLANS_PER_MONTH, MEMBER_CAP, MAX_BYTES, verifyToken, _resetKeys, access, TRIAL_CAP, SALE_ROOM } from '../server/premium.js';
import { Store, memberFacts, memberUser } from './lib/ledger-store.mjs';
import { readFileSync } from 'node:fs';
import assert from 'node:assert';
let n = 0, bad = 0;
const t = async (name, fn) => { try { await fn(); n++; console.log('PASS ' + name); } catch (e) { bad++; process.exitCode = 1; console.log('FAIL ' + name + ' [' + e.message + ']'); } };
const T0 = Date.UTC(2027, 0, 31, 12), W = 10000, BIG = 1e9;
const res = (l, uid, id, o = {}) => l.run('reserve', { uid, id, hash: 'h' + id, worst: W, budget: BIG, now: T0, dev: false, ...o });
const set = (l, uid, id, o = {}) => l.run('settle', { uid, id, ok: true, cost: 100, worst: W, startedAt: T0, now: T0, dev: false, ...o });
const trial = async () => { const s = new Store(), l = new Ledger(s); await l.run('trial', { uid: 'a', now: T0 }); return { s, l }; };
const member = async (...ids) => { const s = new Store(), l = new Ledger(s); for (const id of ids.length ? ids : ['a']) await s.put('user:' + id, memberUser(T0, addMonths(T0, 1))); return { s, l }; };
const D = 864e5, JAN31 = T0, FEB28 = Date.UTC(2027, 1, 28, 12);

await t('free accounts cannot use the AI reader, and are told about the trial', async () => {
  const r = await res(new Ledger(new Store()), 'a', 'x'); assert.equal(r.error, 'premium_required'); assert.equal(r.trialAvailable, true); });
await t('the trial can be claimed once per account', async () => { const { l } = await trial();
  for (const now of [T0, T0 + 90 * 864e5]) assert.equal((await l.run('trial', { uid: 'a', now })).error, 'trial_used'); });
await t('simultaneous claims start one trial', async () => { const s = new Store(), l = new Ledger(s);
  const r = await Promise.all([1, 2, 3].map(() => l.run('trial', { uid: 'a', now: T0 }))); assert.equal(r.filter(x => !x.error).length, 1); assert.equal(s.m.get('month:2027-01').trials, 1); });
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
  await l.run('purge', { now: later }); assert.deepEqual(s.m.get('user:a'), { trial: T0, jobs: {} }); assert.equal((await l.run('trial', { uid: 'a', now: later })).error, 'trial_used'); assert.equal((await l.run('status', { uid: 'a', now: later })).trialAvailable, false); });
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
await t('no trial after buying', async () => { const { l } = await member(); assert.equal((await l.run('trial', { uid: 'a', now: T0 })).error, 'already_premium');
  assert.equal((await l.run('trial', { uid: 'a', now: FEB28 + 8 * D })).error, 'trial_used'); assert.equal((await l.run('status', { uid: 'a', now: FEB28 + 8 * D })).trialAvailable, false); });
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
await t('trials and the owner stop at 80% of the budget, members do not', async () => { const { s, l } = await member('m'), budget = W * 10; await l.run('trial', { uid: 'a', now: T0 }); s.m.get('month:2027-01').spent = W * 8;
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

// ---- whole Worker, with real signatures ----
const RSA = { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' };
const pair = await crypto.subtle.generateKey(RSA, true, ['sign', 'verify']);
const jwk = { ...(await crypto.subtle.exportKey('jwk', pair.publicKey)), kid: 'k1' };
const enc = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const sec = () => Math.floor(Date.now() / 1000);
const token = async (c = {}, h = {}) => {
  const a = enc({ alg: 'RS256', kid: 'k1', ...h }) + '.' + enc({ aud: 'proj', iss: 'https://securetoken.google.com/proj', sub: 'stu', exp: sec() + 3000, iat: sec() - 10, auth_time: sec() - 10, email_verified: true, ...c });
  return a + '.' + Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', pair.privateKey, Buffer.from(a))).toString('base64url');
};
let ai = 0, keyHits = 0, reply = null, sent = null;
const good = { stop_reason: 'end_turn', usage: { input_tokens: 900, output_tokens: 200 }, content: [{ type: 'thinking', thinking: '' }, { type: 'text', text: JSON.stringify({ topics: [{ name: 'Photosynthesis', status: 'included', quote: 'knowing photosynthesis' }] }) }] };
globalThis.fetch = async (u, o) => {
  if (String(u).includes('/jwk/')) { keyHits++; return Response.json({ keys: [jwk] }, { headers: { 'Cache-Control': 'max-age=1000' } }); }
  assert.equal(String(u), 'https://api.anthropic.com/v1/messages'); ai++; sent = o;
  if (reply instanceof Error) throw reply; return reply instanceof Response ? reply.clone() : Response.json(reply || good);
};
const mkEnv = (o = {}) => { const store = new Store(), obj = new PremiumLedger({ storage: store });
  return { store, ALLOWED_ORIGIN: 'https://s.test', FIREBASE_PROJECT: 'proj', AI_ENABLED: 'true', AI_MONTHLY_BUDGET_USD: '1', ANTHROPIC_API_KEY: 'secret-key', ADMIN_UIDS: 'boss', PREMIUM: { idFromName: x => x, get: () => ({ fetch: (u, i) => obj.fetch(new Request(u, i)) }) }, ...o }; };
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
await t('the checked-in Worker settings use exactly the approved $5 monthly budget and hold no secrets', () => { const w = readFileSync(new URL('../wrangler.toml', import.meta.url), 'utf8');
  assert.ok(/^AI_ENABLED = "true"\r?$/m.test(w) && /^AI_MONTHLY_BUDGET_USD = "5"\r?$/m.test(w)); assert.ok(!/sk-ant|^ANTHROPIC_API_KEY|^ADMIN_UIDS/m.test(w)); });
console.log(n + ' passed, ' + bad + ' failed');
