// Unrecognised-topics counter (Worker /gaps): what is accepted, what is dropped, and that nothing happens without storage.
import { cleanGapName, cleanGapList, handleGaps } from '../server/gaps.js';
import worker from '../server/youtube-proxy.js';
import assert from 'node:assert';
let n = 0; const t = (name, fn) => Promise.resolve().then(fn).then(() => { n++; console.log('PASS ' + name); }, e => { console.log('FAIL ' + name + ' [' + e.message + ']'); process.exitCode = 1; });
const kv = () => { const m = new Map(); return { m, get: async k => m.get(k) ?? null, put: async (k, v) => { m.set(k, v); } }; };
const req = (body, method = 'POST') => new Request('https://x.invalid/gaps', { method, headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '1.2.3.4' }, body: method === 'POST' ? JSON.stringify(body) : undefined });
await t('plain topic names are kept, lowercased and trimmed', () => { assert.equal(cleanGapName('  Krebs  Cycle '), 'krebs cycle'); assert.equal(cleanGapName("Newton's 2nd law (F=ma)") === null, true); assert.equal(cleanGapName('Eigenvalues & eigenvectors'), 'eigenvalues & eigenvectors'); });
await t('emails, links, long numbers, sentences and junk are dropped', () => {
  for (const s of ['mail me at a@b.com', 'https://school.edu/x', 'www.site.com stuff', 'student id 12345678', 'call 555 123 4567 now', 'ab', '', null, 'x'.repeat(61), 'one two three four five six seven eight nine', '!!!???', '12-34', '<script>alert(1)</script>'])
    assert.equal(cleanGapName(s), null, String(s));
});
await t('a list is de-duplicated, capped at 12 and ignores a bad body', () => { assert.deepEqual(cleanGapList({ names: ['Krebs cycle', 'krebs cycle', 'a@b.com'] }), ['krebs cycle']); assert.equal(cleanGapList({ names: Array.from({ length: 40 }, (_, i) => 'topic number ' + 'abcdefghijklmnopqrstuvwxyz'[i % 26] + 'x')}).length <= 12, true); assert.deepEqual(cleanGapList(null), []); assert.deepEqual(cleanGapList({ names: 'x' }), []); });
await t('without a KV binding the route stores nothing and answers 204', async () => { const r = await handleGaps(req({ names: ['krebs cycle'] }), {}, {}); assert.equal(r.status, 204); });
await t('with KV it counts each name once per request', async () => { const env = { GAPS: kv() }; await handleGaps(req({ names: ['Krebs cycle', 'Krebs cycle', 'Glycolysis'] }), env, {}); await handleGaps(req({ names: ['krebs cycle'] }), env, {}); assert.equal(env.GAPS.m.get('g:krebs cycle'), '2'); assert.equal(env.GAPS.m.get('g:glycolysis'), '1'); assert.equal(env.GAPS.m.size, 2); });
await t('stores only the cleaned name, never the address or anything else', async () => { const env = { GAPS: kv() }; await handleGaps(req({ names: ['Krebs cycle', 'a@b.com'], email: 'a@b.com', ip: '1.2.3.4' }), env, {}); const all = JSON.stringify([...env.GAPS.m]); assert.ok(!/1\.2\.3\.4|a@b/.test(all)); });
await t('GET is refused, oversize and invalid JSON are refused', async () => { const env = { GAPS: kv() }; assert.equal((await handleGaps(req(null, 'GET'), env, {})).status, 405); const big = new Request('https://x.invalid/gaps', { method: 'POST', headers: { 'Content-Length': '99999' }, body: '{}' }); assert.equal((await handleGaps(big, env, {})).status, 413); const bad = new Request('https://x.invalid/gaps', { method: 'POST', body: '{nope' }); assert.equal((await handleGaps(bad, env, {})).status, 400); assert.equal(env.GAPS.m.size, 0); });
await t('the per-visitor limit stops a flood', async () => { const env = { GAPS: kv() }; const c = new Map(); const edge = { match: async r => c.get(r.url) || undefined, put: async (r, v) => { c.set(r.url, new Response(await v.text())); } };
  const h = { edge, bump: async (e, key, ttl) => { const r = new Request('https://c.invalid/' + key); const hit = await e.match(r); const k = (hit ? parseInt(await hit.clone().text(), 10) : 0) + 1; await e.put(r, new Response(String(k))); return k; } };
  for (let i = 0; i < 20; i++) await handleGaps(req({ names: ['topic number ' + 'abcdefghij'[i % 10] + 'qq'] }), env, {}, h); assert.ok(env.GAPS.m.size <= 6); });
await t('the Worker routes /gaps and allows POST in CORS preflight, without needing the YouTube key', async () => {
  const r = await worker.fetch(new Request('https://x.invalid/gaps', { method: 'POST', body: '{"names":["krebs cycle"]}' }), { ALLOWED_ORIGIN: 'https://o.invalid' }); assert.equal(r.status, 204);
  const p = await worker.fetch(new Request('https://x.invalid/gaps', { method: 'OPTIONS' }), { ALLOWED_ORIGIN: 'https://o.invalid' }); assert.match(p.headers.get('Access-Control-Allow-Methods'), /POST/); });
await t('total KV writes per day are capped by name, and a failing KV never throws', async () => {
  const env = { GAPS: kv(), GAPS_WRITES_PER_DAY: '5' }; const c = new Map(); const edge = { match: async r => c.get(r.url) || undefined, put: async (r, v) => { c.set(r.url, new Response(await v.text())); } };
  const h = { edge, bump: async (e, key) => { const r = new Request('https://c.invalid/' + key); const hit = await e.match(r); const k = (hit ? parseInt(await hit.clone().text(), 10) : 0) + 1; await e.put(r, new Response(String(k))); return k; } };
  let puts = 0; const orig = env.GAPS.put; env.GAPS.put = async (...a) => { puts++; return orig(...a); };
  for (let i = 0; i < 4; i++) { const r = await handleGaps(new Request('https://x.invalid/gaps', { method: 'POST', headers: { 'CF-Connecting-IP': '9.9.9.' + i }, body: JSON.stringify({ names: ['alpha topic', 'beta topic', 'gamma topic', 'delta topic'] }) }), env, {}, h); assert.equal(r.status, 204); }
  assert.ok(puts <= 5, 'puts ' + puts);
  const bad = { GAPS: { get: async () => { throw new Error('limit'); }, put: async () => { throw new Error('limit'); } } };
  assert.equal((await handleGaps(req({ names: ['krebs cycle'] }), bad, {})).status, 204); });
console.log('passed ' + n);
