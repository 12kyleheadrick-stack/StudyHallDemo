// Link reader: SSRF protection, redirects, login/private pages, size limits, text extraction. No network (fake fetch).
import { checkUrl, googleExport, htmlToLines, readLink, handleLink, classify } from '../server/link-reader.js';
import worker, { bump } from '../server/youtube-proxy.js';
import assert from 'node:assert';
let n = 0; const t = (name, fn) => Promise.resolve().then(fn).then(() => { n++; console.log('PASS ' + name); }, e => { console.log('FAIL ' + name + ' [' + e.message + ']'); process.exitCode = 1; });
const hdr = h => ({ get: k => h[k] ?? h[k.toLowerCase()] ?? null });
const resp = (status, body, h = {}) => ({ status, ok: status >= 200 && status < 300, headers: hdr(h), body: null, arrayBuffer: async () => new TextEncoder().encode(body).buffer });
const page = (html, ct = 'text/html; charset=utf-8') => async () => resp(200, html, { 'Content-Type': ct });

await t('public https pages pass the address check', () => { assert.ok(checkUrl('https://www.khanacademy.org/math/calculus-1').ok); assert.ok(checkUrl('http://example.edu/syllabus.pdf').ok); assert.equal(checkUrl('http://example.edu/x').url.protocol, 'https:'); });
await t('a long paragraph is passed on whole, so Premium can read its end', () => assert.ok(htmlToLines('<p>' + 'word '.repeat(300) + 'meiosis</p>').lines[0].t.endsWith('meiosis')));
await t('internal and private addresses are refused', () => {
  for (const u of ['https://127.0.0.1/', 'https://10.0.0.5/a', 'https://192.168.1.1', 'https://169.254.169.254/latest/meta-data', 'https://2130706433/', 'https://0x7f.0.0.1/', 'https://0177.0.0.1/', 'https://[::1]/', 'https://[fd00::1]/', 'https://localhost/', 'https://printer.local/', 'https://db.internal/', 'https://intranet/', 'https://a.b.c.1/', 'https://user:pw@example.com/', 'https://example.com:8080/', 'https://exa mple.com/', 'file:///etc/passwd', 'ftp://example.com/x', 'javascript:alert(1)', 'https://xn--/', 'https://-bad.example.com/'])
    assert.equal(checkUrl(u).ok, false, u);
  assert.equal(checkUrl('not a url').reason, 'invalid');
});
await t('Google Docs links become text exports; Drive and Sheets are unsupported', () => {
  const g = googleExport(new URL('https://docs.google.com/document/d/1AbCdEfGhIjKlMnOp/edit?usp=sharing')); assert.equal(g.url.href, 'https://docs.google.com/document/d/1AbCdEfGhIjKlMnOp/export?format=txt');
  assert.equal(googleExport(new URL('https://docs.google.com/presentation/d/1AbCdEfGhIjKlMnOp/edit')).kind, 'pptx');
  assert.equal(googleExport(new URL('https://drive.google.com/file/d/abc/view')).reason, 'unsupported'); assert.equal(googleExport(new URL('https://docs.google.com/spreadsheets/d/abcdefghijk/edit')).reason, 'unsupported'); assert.equal(googleExport(new URL('https://example.com/')), null);
});
await t('an accessible page becomes headings and lines, scripts and menus removed', async () => {
  const html = '<html><head><title>Calculus I Syllabus &amp; Schedule</title><script>evil()</script></head><body><nav>Home About</nav><h1>Course topics</h1><h2>Limits and continuity</h2><p>We study limits &amp; the <b>squeeze</b> theorem.</p><ul><li>Derivatives</li><li>Chain rule</li></ul><footer>copyright</footer></body></html>';
  const r = await readLink('https://school.edu/syllabus', page(html)); assert.ok(r.ok); assert.equal(r.title, 'Calculus I Syllabus & Schedule');
  const txt = r.lines.map(l => l.t).join('|'); assert.ok(txt.includes('Limits and continuity') && txt.includes('squeeze') && txt.includes('Chain rule')); assert.ok(!/evil|Home About|copyright/.test(txt));
  assert.equal(r.lines.find(l => l.t === 'Course topics').h, 1); assert.equal(r.lines.find(l => l.t === 'Limits and continuity').h, 2);
});
await t('plain text, pdf and docx responses are classified', async () => {
  assert.equal(classify('text/plain', '/a'), 'text'); assert.equal(classify('application/pdf', '/a'), 'pdf'); assert.equal(classify('application/octet-stream', '/notes.docx'), 'docx'); assert.equal(classify('video/mp4', '/a'), null); assert.equal(classify('image/png', '/a.png'), null);
  const r = await readLink('https://school.edu/packet.pdf', async () => resp(200, '%PDF-1.4 fake', { 'Content-Type': 'application/pdf' })); assert.ok(r.ok && r.kind === 'pdf' && r.bytes.length > 5);
  const v = await readLink('https://school.edu/lecture', async () => resp(200, 'x', { 'Content-Type': 'video/mp4' })); assert.equal(v.reason, 'unsupported');
});
await t('private, login, missing and broken pages give honest reasons (nothing is pretended)', async () => {
  assert.equal((await readLink('https://school.edu/a', async () => resp(403, 'no'))).reason, 'private');
  assert.equal((await readLink('https://school.edu/a', async () => resp(401, 'no'))).reason, 'private');
  assert.equal((await readLink('https://school.edu/a', async () => resp(404, 'no'))).reason, 'not_found');
  assert.equal((await readLink('https://school.edu/a', async () => resp(500, 'no'))).reason, 'unreachable');
  assert.equal((await readLink('https://school.edu/a', async () => { throw new Error('dns'); })).reason, 'unreachable');
  assert.equal((await readLink('https://school.edu/a', async () => resp(302, '', { Location: 'https://accounts.google.com/signin' }))).reason, 'login');
  assert.equal((await readLink('https://docs.google.com/document/d/1AbCdEfGhIjKlMnOp/edit', async () => resp(302, '', { Location: 'https://accounts.google.com/ServiceLogin' }))).reason, 'private');
  assert.equal((await readLink('https://school.edu/portal', page('<html><body><h1>Sign in</h1><form><input type="password" name="p"></form></body></html>'))).reason, 'login');
});
await t('redirects are re-checked: a redirect to an internal address is refused, a safe one is followed', async () => {
  const f = async url => url.includes('start') ? resp(302, '', { Location: 'http://169.254.169.254/latest/meta-data' }) : resp(200, 'secret', { 'Content-Type': 'text/plain' });
  assert.equal((await readLink('https://school.edu/start', f)).reason, 'blocked');
  let calls = []; const g = async url => { calls.push(url); return url.includes('old') ? resp(301, '', { Location: '/new' }) : resp(200, 'Limits\nDerivatives', { 'Content-Type': 'text/plain' }); };
  const r = await readLink('https://school.edu/old', g); assert.ok(r.ok && calls.length === 2 && calls[1] === 'https://school.edu/new');
  const loop = async () => resp(302, '', { Location: '/again' }); assert.equal((await readLink('https://school.edu/x', loop)).reason, 'unreachable');
});
await t('oversized and slow responses are refused; no credentials are sent', async () => {
  assert.equal((await readLink('https://school.edu/big', async () => resp(200, 'x', { 'Content-Type': 'text/html', 'Content-Length': '99999999' }))).reason, 'too_large');
  assert.equal((await readLink('https://school.edu/big', async () => resp(200, 'x'.repeat(2_100_000), { 'Content-Type': 'text/plain' }))).reason, 'too_large');
  let seen; await readLink('https://school.edu/a', async (u, o) => { seen = o; return resp(200, 'hello world text', { 'Content-Type': 'text/plain' }); }); assert.ok(!('Cookie' in seen.headers) && !('Authorization' in seen.headers) && seen.redirect === 'manual');
  const slow = (u, o) => new Promise((_, rej) => o.signal.addEventListener('abort', () => rej(new Error('aborted')))); assert.equal((await readLink('https://school.edu/slow', slow, { timeoutMs: 30 })).reason, 'timeout');
});
await t('the Worker route: CORS, JSON, binary documents, rate limits, and the video route still works', async () => {
  const mem = () => { const m = new Map(); return { async match(r) { const v = m.get(r.url); return v === undefined ? undefined : new Response(v); }, async put(r, res) { m.set(r.url, await res.text()); } }; };
  globalThis.caches = { default: mem() }; const env = { ALLOWED_ORIGIN: 'https://x.github.io', YT_API_KEY: 'k', LINK_PER_IP_HOUR: '3' };
  globalThis.fetch = async (u) => String(u).includes('pdf') ? resp(200, '%PDF-1.4 abc', { 'Content-Type': 'application/pdf' }) : resp(200, '<html><title>T</title><h1>Limits</h1><p>' + 'word '.repeat(60) + '</p></html>', { 'Content-Type': 'text/html' });
  const call = (u, ip = '9.9.9.9') => worker.fetch(new Request('https://w.test/link?url=' + encodeURIComponent(u), { headers: { 'CF-Connecting-IP': ip } }), env);
  const a = await call('https://school.edu/p'); assert.equal(a.status, 200); assert.equal(a.headers.get('Access-Control-Allow-Origin'), 'https://x.github.io'); const j = await a.json(); assert.ok(j.ok && j.lines.length >= 2);
  const b = await call('https://school.edu/x.pdf'); assert.equal(b.headers.get('X-Source-Type'), 'pdf'); assert.ok((await b.arrayBuffer()).byteLength > 5);
  const c = await call('https://127.0.0.1/'); assert.deepEqual(await c.json(), { ok: false, reason: 'blocked' });
  const d = await worker.fetch(new Request('https://w.test/link'), env); assert.equal(d.status, 400);
  const e = await call('https://school.edu/p'); assert.equal(e.status, 429); assert.equal((await e.json()).reason, 'busy');
  assert.equal((await call('https://school.edu/p', '8.8.8.8')).status, 200);
  const v = await worker.fetch(new Request('https://w.test/?topic='), env); assert.equal(v.status, 400); // video route unchanged
});
console.log(n + ' passed');
