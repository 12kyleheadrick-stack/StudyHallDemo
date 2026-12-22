// The Cloudflare static site must publish exactly what GitHub Pages publishes, and must not touch the live Worker.
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { FILES, DIRS } from '../tools/stage-site.mjs';
let pass = 0, fail = 0;
const t = (name, fn) => { try { fn(); pass++; console.log('PASS ' + name); } catch (e) { fail++; console.log('FAIL ' + name + ' :: ' + e.message); } };
const dep = readFileSync('.github/workflows/deploy.yml', 'utf8');
const cpLine = /cp ([^\n]+) _site\//.exec(dep)[1].trim().split(/\s+/).sort();
t('stage list matches the GitHub Pages deploy list', () => assert.deepEqual([...FILES].sort(), cpLine));
t('stage folders match the GitHub Pages deploy folders', () => { const d = [...dep.matchAll(/cp -r (\w+) _site\//g)].map(m => m[1]).sort(); assert.deepEqual([...DIRS].sort(), d); });
const site = readFileSync('wrangler.site.toml', 'utf8');
t('site config is assets-only (no script, no secrets, no KV, no durable objects)', () => {
  assert.ok(/\[assets\]/.test(site)); assert.ok(!/^main\s*=/m.test(site)); assert.ok(!/kv_namespaces|durable_objects|\[vars\]|ai\b/.test(site.replace(/#.*$/gm, '')));
  assert.ok(/directory\s*=\s*"\.\/_site"/.test(site));
});
t('site Worker has a different name from the live proxy', () => { const n = x => /^name = "([^"]+)"/m.exec(x)[1]; assert.notEqual(n(site), n(readFileSync('wrangler.toml', 'utf8'))); });
t('live proxy config still has no assets', () => assert.ok(!/\[assets\]/.test(readFileSync('wrangler.toml', 'utf8'))));
t('every staged file exists', () => FILES.concat(DIRS).forEach(f => assert.ok(existsSync(f), f)));
console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
