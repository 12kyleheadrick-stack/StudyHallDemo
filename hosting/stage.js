#!/usr/bin/env node
// Copies the public site files into a folder, ready to publish. This list is the ONLY place that says what goes live;
// both the GitHub Pages and the Cloudflare workflow use it. A new runtime file must be added here.
// Usage: node hosting/stage.js <folder> [--cloudflare]     (_site and _site_cloudflare in the repo are rebuilt, any other must be empty; --cloudflare also adds _headers, _redirects and 404.html)
// Stops with an error if a page, sw.js, the manifest, the styles or the scripts load a local file that was not copied.
const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const SITE = ['index.html', 'app.js', 'sync.js', 'accounts.js', 'profile.js', 'mastery.js', 'intake.js', 'goal.js', 'premium.js', 'premium-state.js', 'premium-pay.js', 'intake-ui.js', 'admin.html', 'admin.js', 'admin.css', 'privacy.html', 'terms.html', 'about.html', 'robots.txt', 'sitemap.xml', 'style.css', 'sw.js', 'manifest.webmanifest', 'icons', 'vendor', 'catalog'];
const CLOUDFLARE = ['_headers', '_redirects', '404.html']; // from hosting/

function filesIn(dir, rel = '') {
  return fs.readdirSync(path.join(dir, rel), { withFileTypes: true }).flatMap(e => e.isDirectory() ? filesIn(dir, rel + e.name + '/') : [rel + e.name]).sort();
}
// Every local file the site names, as [file that names it, file named]. A name ending in / is a folder.
function references(dir) {
  const out = []; const read = f => fs.existsSync(path.join(dir, f)) ? fs.readFileSync(path.join(dir, f), 'utf8') : '';
  const add = (from, name) => { const n = name.split(/[?#]/)[0].replace(/^\.?\//, ''); if (n && !/^[a-z][a-z0-9+.-]*:|^\/\//i.test(name)) out.push([from, n]); };
  for (const f of ['index.html', 'admin.html', 'privacy.html', 'terms.html', 'about.html']) {
    if (!read(f)) out.push(['the site', f]);
    for (const m of read(f).matchAll(/<(?:script|link|img|a)\b[^>]*?\s(?:src|href)="([^"]+)"/g)) add(f, m[1]);
  }
  for (const m of read('style.css').matchAll(/url\(\s*["']?([^"')]+)/g)) add('style.css', m[1]);
  for (const m of read('admin.css').matchAll(/url\(\s*["']?([^"')]+)/g)) add('admin.css', m[1]);
  const manifest = JSON.parse(read('manifest.webmanifest') || '{}'); (manifest.icons || []).forEach(i => add('manifest.webmanifest', i.src)); if (manifest.start_url) add('manifest.webmanifest', manifest.start_url);
  for (const m of read('sw.js').matchAll(/'([\w./-]+\.(?:js|css|html|svg|png|woff2|webmanifest))'/g)) add('sw.js', m[1]);
  for (const f of ['app.js', 'intake-ui.js', 'admin.js']) for (const m of read(f).matchAll(/["'`]((?:vendor|icons|catalog)\/[\w./-]*|sw\.js)/g)) add(f, m[1]);
  return out;
}
function missing(dir) {
  return references(dir).filter(([, n]) => !fs.existsSync(path.join(dir, n))).map(([from, n]) => `${from} loads ${n}, which is not staged`);
}
function stage(out, cloudflare) {
  if (['_site', '_site_cloudflare'].some(n => path.resolve(out) === path.join(ROOT, n))) fs.rmSync(out, { recursive: true, force: true }); // our own git-ignored output, always rebuilt
  if (fs.existsSync(out) && fs.readdirSync(out).length) throw new Error(`${out} is not empty. Delete it first, so no old file is published.`);
  fs.mkdirSync(out, { recursive: true });
  for (const f of SITE) fs.cpSync(path.join(ROOT, f), path.join(out, f), { recursive: true });
  if (cloudflare) for (const f of CLOUDFLARE) fs.cpSync(path.join(__dirname, f), path.join(out, f));
  const gaps = missing(out); if (gaps.length) throw new Error(gaps.join('\n'));
  return filesIn(out);
}
module.exports = { SITE, CLOUDFLARE, stage, references, missing, filesIn };
if (require.main === module) {
  const args = process.argv.slice(2); const out = args.find(a => !a.startsWith('--')); const odd = args.find(a => a.startsWith('--') && a !== '--cloudflare');
  if (!out || odd) { console.error('Usage: node hosting/stage.js <folder> [--cloudflare]'); process.exit(2); }
  try { console.log(`${stage(path.resolve(out), args.includes('--cloudflare')).length} files staged in ${out}`); } catch (e) { console.error(e.message); process.exit(1); }
}
