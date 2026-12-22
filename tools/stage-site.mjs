// Copies exactly the public site files into _site/ (git-ignored) for the Cloudflare static site.
// Usage: node tools/stage-site.mjs      then: npx wrangler deploy -c wrangler.site.toml
// The file list must match the "Stage site files only" step in .github/workflows/deploy.yml
// (tests/hosting.test.mjs checks that they agree).
import { cpSync, rmSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const FILES = ['index.html', 'app.js', 'sync.js', 'accounts.js', 'mastery.js', 'intake.js', 'premium.js', 'intake-ui.js',
  'admin.html', 'admin.js', 'admin.css', 'privacy.html', 'terms.html', 'style.css', 'sw.js', 'manifest.webmanifest'];
export const DIRS = ['icons', 'vendor', 'catalog'];

export function stage(root, out) {
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  for (const f of FILES) cpSync(join(root, f), join(out, f));
  for (const d of DIRS) cpSync(join(root, d), join(out, d), { recursive: true });
  if (existsSync(join(root, 'site-headers.txt'))) cpSync(join(root, 'site-headers.txt'), join(out, '_headers'));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  stage(root, join(root, '_site'));
  console.log('Staged', FILES.length, 'files and', DIRS.length, 'folders into _site/');
}
