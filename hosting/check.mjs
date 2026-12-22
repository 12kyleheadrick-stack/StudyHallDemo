#!/usr/bin/env node
// Read-only check of a published copy of the site: every file arrives unchanged, page addresses do not redirect, unknown addresses give 404, headers are right.
// Usage: node hosting/check.mjs <address> <staged folder> [--wait]     (staged folder: node hosting/stage.js <folder> --cloudflare)
// --wait retries for up to a minute, for a copy that was published seconds ago.
import { readFileSync } from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const { filesIn, CLOUDFLARE } = createRequire(import.meta.url)('./stage.js');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const PAGES = { '/': 'index.html', '/index': 'index.html', '/privacy': 'privacy.html', '/terms': 'terms.html', '/admin': 'admin.html' };

export async function check(base, dir) {
  const bad = []; let checked = 0; const hidden = /\.workers\.dev$/.test(new URL(base).hostname);
  const want = (ok, text) => { checked++; if (!ok) bad.push(text); };
  const get = p => fetch(new URL(p, base), { redirect: 'manual', headers: { 'cache-control': 'no-cache' } });
  const one = async ([address, file]) => {
    const r = await get(address), h = r.headers, body = Buffer.from(await r.arrayBuffer());
    want(r.status === 200, `${address}: status ${r.status}, expected 200`);
    want(body.equals(readFileSync(path.join(dir, file))), `${address}: content differs from ${file}`);
    const type = TYPES[path.extname(file)]; if (type) want((h.get('content-type') || '').startsWith(type), `${address}: type ${h.get('content-type')}, expected ${type}`);
    want(h.get('x-content-type-options') === 'nosniff' && h.get('x-frame-options') === 'DENY' && h.get('referrer-policy') === 'strict-origin-when-cross-origin', `${address}: a safety header is missing`);
    want(hidden === /noindex/.test(h.get('x-robots-tag') || ''), `${address}: X-Robots-Tag is "${h.get('x-robots-tag')}"`);
    const cache = h.get('cache-control') || ''; const slow = /^(catalog|icons|vendor)\//.test(file);
    want(slow ? cache === 'public, max-age=600' : /no-cache|max-age=0/.test(cache), `${address}: Cache-Control is "${cache}"`);
    if (file.endsWith('.html')) want(/no-transform/.test(cache), `${address}: Cache-Control lacks no-transform`);
  };
  const list = [...Object.entries(PAGES), ...filesIn(dir).filter(f => !CLOUDFLARE.includes(f)).map(f => ['/' + f, f])];
  for (let i = 0; i < list.length; i += 8) await Promise.all(list.slice(i, i + 8).map(one));
  for (const p of ['/no-such-page', '/deep/no-such.js', '/CLAUDE.md', '/wrangler.toml', '/server/billing.js', '/_headers', '/_redirects']) { const r = await get(p); await r.arrayBuffer(); want(r.status === 404, `${p}: status ${r.status}, expected 404`); }
  return { checked, bad };
}
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  const [base, dir] = process.argv.slice(2).filter(a => !a.startsWith('--')); if (!base || !dir) { console.error('Usage: node hosting/check.mjs <address> <staged folder> [--wait]'); process.exit(2); }
  const end = Date.now() + (process.argv.includes('--wait') ? 60000 : 0); let r;
  for (;;) { try { r = await check(base, dir); } catch (e) { r = { checked: 0, bad: [String(e.cause?.message || e.message)] }; } if (!r.bad.length || Date.now() > end) break; await new Promise(f => setTimeout(f, 5000)); }
  r.bad.forEach(b => console.log('FAIL ' + b)); console.log(`${base}: ${r.checked} checks, ${r.bad.length} failed`); process.exitCode = r.bad.length ? 1 : 0;
}
