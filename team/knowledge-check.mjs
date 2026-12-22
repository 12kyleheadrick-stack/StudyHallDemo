#!/usr/bin/env node
// Knowledge check: no AI, no secrets, node only. Two jobs:
//   1. INDEX: every Markdown doc in the repo root, team/ and qa/ must be listed in team/INDEX.md.
//   2. NUDGE: if a change touches behavior files but none of the knowledge docs, say so.
// Usage: node team/knowledge-check.mjs [baseRef] [headRef]   (refs optional; without them only the INDEX check runs)
// Always exits 0 (advice, not a gate). Prints Markdown; prints nothing when all is well.
import { readFileSync, readdirSync, existsSync } from 'fs';
import { execFileSync } from 'child_process';
const [base, head] = process.argv.slice(2);
const index = readFileSync('team/INDEX.md', 'utf8');
const docs = [...readdirSync('.').filter(f => f.endsWith('.md')), ...['team', 'qa'].flatMap(d => existsSync(d) ? readdirSync(d).filter(f => f.endsWith('.md')).map(f => d + '/' + f) : [])];
const unlisted = docs.filter(f => f !== 'team/INDEX.md' && !index.includes('`' + f + '`'));
const out = [];
if (unlisted.length) out.push('**Not in `team/INDEX.md`:** ' + unlisted.map(f => '`' + f + '`').join(', ') + '. Add one line each (what it is, when to read it).');
if (base && head) {
  const files = execFileSync('git', ['diff', '--name-only', base + '...' + head], { encoding: 'utf8' }).split('\n').filter(Boolean);
  const behavior = files.filter(f => /^(app|sync|accounts|mastery|intake|intake-ui|sw)\.js$|^server\/|^catalog\/|^\.github\/workflows\/|^index\.html$|^style\.css$|^wrangler[\w.]*\.toml$|^hosting\//.test(f));
  const knowledge = files.filter(f => /^(DECISIONS|PROJECT_CONTEXT)\.md$|^team\/(KNOWLEDGE|LESSONS|INDEX)\.md$|^overnight\/notes\.md$|^[A-Z_]+\.md$/.test(f));
  if (behavior.length >= 2 && !knowledge.length)
    out.push('**Knowledge-keeper due.** This change touches ' + behavior.length + ' behavior files (e.g. `' + behavior.slice(0, 3).join('`, `') + '`) but no knowledge doc. If it decides something, fails or changes how the app works, add a row to `DECISIONS.md` (and update `PROJECT_CONTEXT.md` for behavior). If it is routine, ignore this note.');
}
if (out.length) console.log(out.join('\n\n'));
