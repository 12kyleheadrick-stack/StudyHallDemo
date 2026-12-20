import worker, { search, rank, parseDuration, normalizeParams, validTopic, cacheKeyFor, pacificDate, allowNewSearch } from '../server/youtube-proxy.js';
import assert from 'node:assert';
assert.equal(parseDuration('PT18M5S'), 1085); assert.equal(parseDuration('PT1H2M'), 3720);
const fake = async url => {
  const u = String(url);
  if (u.includes('/search')) return { ok: true, json: async () => ({ items: [{ id: { videoId: 'aaaaaaaaaaa' } }, { id: { videoId: 'bbbbbbbbbbb' } }] }) };
  return { ok: true, json: async () => ({ items: [
    { id: 'aaaaaaaaaaa', snippet: { title: 'Cat compilation', channelTitle: 'X', description: '' }, contentDetails: { duration: 'PT1M' }, status: { embeddable: true } },
    { id: 'bbbbbbbbbbb', snippet: { title: 'Mitosis explained', channelTitle: 'Bio', description: 'cells' }, contentDetails: { duration: 'PT10M' }, status: { embeddable: true } }] }) };
};
const r = await search({ YT_API_KEY: 'k' }, { subject: 'Biology', topic: 'Mitosis', level: 'Moderate' }, fake);
assert.equal(r[0].id, 'bbbbbbbbbbb'); assert.equal(r[0].durationSec, 600); assert.ok(r[0].thumb.startsWith('https://i.ytimg.com/'));
assert.equal(rank([], 'x').length, 0);

// ---- abuse and quota guard ----
assert.equal(cacheKeyFor(normalizeParams({ subject: ' Biology ', topic: 'Mitosis  ', level: 'Easy' })), cacheKeyFor(normalizeParams({ subject: 'biology', topic: 'MITOSIS', level: 'Hard' })), 'case, spacing and level must share one cache entry');
assert.equal(normalizeParams({ topic: 'x', level: 'weird' }).level, '');
for (const ok of ['Cell Division', 'Quadratic Formula', "Newton's Laws", 'Solve x^2 + 3x = 0', 'Événement']) assert.ok(validTopic(ok), ok);
for (const bad of ['', 'a', '<script>alert(1)</script>', 'x'.repeat(81), 'a\nb', '${x}', 'a|b']) assert.ok(!validTopic(bad), JSON.stringify(bad));
assert.equal(pacificDate(new Date('2026-12-13T07:59:00Z')), '2026-12-12'); assert.equal(pacificDate(new Date('2026-12-13T08:01:00Z')), '2026-12-13');
const mem = () => { const m = new Map(); return { async match(r) { const v = m.get(r.url); return v === undefined ? undefined : new Response(v) }, async put(r, res) { m.set(r.url, await res.text()) } }; };
{ const e = mem(); const now = new Date('2026-12-12T20:00:00Z'); let ok = 0;
  for (let i = 0; i < 12; i++) if ((await allowNewSearch(e, { DAILY_SEARCH_BUDGET: '100' }, '1.1.1.1', now)).ok) ok++;
  assert.equal(ok, 10, 'one address gets 10 new searches an hour');
  assert.ok((await allowNewSearch(e, {}, '2.2.2.2', now)).ok, 'another address is unaffected');
  const e2 = mem(); let n = 0; for (let i = 0; i < 90; i++) if ((await allowNewSearch(e2, { DAILY_SEARCH_BUDGET: '5' }, 'ip' + i, now)).ok) n++;
  assert.equal(n, 5, 'the daily budget stops new searches'); }
{ // whole handler with a fake cache and fake YouTube
  const store = mem(); globalThis.caches = { default: store }; let upstream = 0;
  globalThis.fetch = async url => { upstream++; return fake(url); };
  const call = (q, ip = '9.9.9.9') => worker.fetch(new Request('https://w.test/?' + new URLSearchParams(q), { headers: { 'CF-Connecting-IP': ip } }), { YT_API_KEY: 'k', ALLOWED_ORIGIN: 'https://x.github.io' });
  const a = await call({ subject: 'Biology', topic: 'Mitosis', level: 'Easy' }); assert.equal(a.status, 200); assert.equal(a.headers.get('X-Cache'), 'miss');
  assert.equal(upstream, 2, 'one search + one videos.list');
  const b = await call({ subject: 'biology', topic: 'MITOSIS', level: 'Hard' }); assert.equal(b.headers.get('X-Cache'), 'hit'); assert.equal(upstream, 2, 'different case/level must not search again');
  assert.equal((await b.json()).items[0].id, 'bbbbbbbbbbb', 'client contract unchanged: ranked items');
  { const two = o => worker.fetch(new Request('https://w.test/?subject=Biology&topic=Mitosis', { headers: { Origin: o, 'CF-Connecting-IP': '9.9.9.9' } }), { YT_API_KEY: 'k', ALLOWED_ORIGIN: 'https://new.example, https://old.example' });
    assert.equal((await two('https://old.example')).headers.get('Access-Control-Allow-Origin'), 'https://old.example', 'a listed origin is echoed');
    assert.equal((await two('https://new.example')).headers.get('Access-Control-Allow-Origin'), 'https://new.example');
    assert.equal((await two('https://evil.example')).headers.get('Access-Control-Allow-Origin'), 'https://new.example', 'an unlisted origin gets the first listed one, not itself'); }
  assert.equal((await call({ topic: '<script>' })).status, 400);
  assert.equal((await call({ topic: '' })).status, 400);
  for (let i = 0; i < 12; i++) await call({ subject: 'S', topic: 'Topic ' + i }, '3.3.3.3');
  const busy = await call({ subject: 'S', topic: 'Another topic' }, '3.3.3.3'); assert.equal(busy.status, 429); assert.equal((await busy.json()).error, 'busy');
  assert.equal((await call({ subject: 'Biology', topic: 'Mitosis' }, '3.3.3.3')).status, 200, 'cached topics still work for a limited address');
}
{ // the search is worded from the cleaned plan name, shared between plan names, and only useful fields reach the browser
  let asked = ''; const spy = async url => { if (String(url).includes('/search')) asked = new URL(url).searchParams.get('q'); return fake(url); };
  const out = await search({ YT_API_KEY: 'k' }, normalizeParams({ subject: 'BSC 2010 Biology I syllabus', topic: '3.2 Mitosis' }), spy); assert.equal(asked, 'Mitosis biology 1');
  assert.equal(out.length, 1, 'the cat video is refused, not ranked last'); assert.deepEqual(Object.keys(out[0]).sort(), ['channel', 'description', 'durationSec', 'embeddable', 'id', 'thumb', 'title']);
  const k = (subject, topic, module) => cacheKeyFor(normalizeParams({ subject, topic, module }));
  assert.equal(k('MAC 2312 Calculus II syllabus', 'Partial fractions', 'Chapter 7'), k('Calculus 2', '7.4 Partial Fractions', ''), 'plans for the same course share one search'); assert.notEqual(k('Calculus 2', 'Series'), k('Calculus 1', 'Series'));
  assert.ok(validTopic(normalizeParams({ topic: 'Newton\u2019s laws \u2013 part two' }).topic), 'curly quotes and long dashes from pasted text are accepted');
  assert.ok(validTopic(normalizeParams({ topic: 'The causes and the long term consequences of the French Revolution for the people of Europe' }).topic), 'a long topic is shortened, not refused'); }
// index.html: the proxy URL meta and the CSP connect-src must agree (empty = off, no connect-src).
import { readFileSync } from 'node:fs';
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const api = (/<meta name="studyhall-video-api" content="([^"]*)">/.exec(html) || [])[1];
assert.notEqual(api, undefined, 'video api meta missing');
const csp = /Content-Security-Policy" content="([^"]*)"/.exec(html)[1];
if (api.trim()) { assert.ok(/^https:\/\/[\w.-]+$/.test(api.trim().replace(/\/+$/, '')), 'proxy URL must be an https origin'); assert.ok(csp.includes('connect-src ' + api.trim().replace(/\/+$/, '')), 'CSP connect-src must include the proxy origin'); }
else assert.ok(!/connect-src https:\/\/[^ ;]*workers\.dev/.test(csp), 'connect-src has a workers.dev host but no proxy URL');
// accounts: the Firebase hosts the app calls must be in connect-src, and nothing else beyond the proxy.
for (const h of ['https://identitytoolkit.googleapis.com', 'https://securetoken.googleapis.com', 'https://firestore.googleapis.com']) assert.ok(csp.includes(h), 'CSP connect-src missing ' + h);
const allowed = new Set([api.trim().replace(/\/+$/, ''), 'https://identitytoolkit.googleapis.com', 'https://securetoken.googleapis.com', 'https://firestore.googleapis.com', "'self'"].filter(Boolean)); /* 'self' = this site's own files: the scan reader loads its language data from vendor/tesseract */
assert.ok(/script-src 'self' 'wasm-unsafe-eval';/.test(csp), "script-src must be exactly 'self' plus 'wasm-unsafe-eval' (needed by the scan reader; no unsafe-inline or unsafe-eval)");
assert.ok(csp.includes("font-src 'self';"), 'Only bundled fonts are permitted');
assert.ok(/manifest-src 'self';/.test(csp) && /img-src 'self' data: blob:/.test(csp), "CSP must allow the app's own manifest and icons (manifest-src 'self', img-src 'self')");
const cs = (/connect-src ([^;]*)/.exec(csp) || [, ''])[1].split(/\s+/).filter(Boolean); for (const h of cs) assert.ok(allowed.has(h), 'unexpected connect-src host ' + h);
const fb = JSON.parse((/<meta name="studyhall-firebase" content='([^']*)'>/.exec(html) || [, '{}'])[1]); assert.ok(fb.apiKey && fb.projectId, 'firebase meta missing');
assert.ok(!/(^|[^\w])(sk_|AAAA[\w-]{20,}:)/.test(html), 'secret-looking value in index.html');
console.log('proxy tests passed');
