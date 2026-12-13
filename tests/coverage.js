#!/usr/bin/env node
// Catalog coverage check: how many lines of real course outlines does the topic catalog recognise?
// Corpus: tests/coverage/*.txt. A line "@ Course name | Subject" starts a course; every other line is one syllabus or
// textbook-contents line written the way a student would copy it. The corpus is hand-collected from standard public course
// outlines (AP course descriptions, common textbook chapter lists). It is a sample, not a measurement of all students.
// Usage: node tests/coverage.js [--list] [--min=N]   (--list prints every unmapped line; --min fails below N percent)
const fs = require('fs'); const path = require('path');
const I = require('../intake.js');
fs.readdirSync(path.join(__dirname, '..', 'catalog')).filter(f => /\.js$/.test(f)).sort().forEach(f => require('../catalog/' + f));
const args = process.argv.slice(2); const list = args.includes('--list'); const minArg = args.find(a => a.startsWith('--min=')); const min = minArg ? +minArg.slice(6) : 0;
const dir = path.join(__dirname, 'coverage'); const courses = []; let cur = null;
fs.readdirSync(dir).filter(f => /\.txt$/.test(f)).sort().forEach(f => fs.readFileSync(path.join(dir, f), 'utf8').split('\n').forEach(l => {
  l = l.trim(); if (!l || l[0] === '#') return;
  if (l[0] === '@') { const p = l.slice(1).split('|').map(x => x.trim()); cur = { course: p[0], subject: p[1] || '', file: f, lines: [], miss: [] }; courses.push(cur); } else if (cur) cur.lines.push(l);
}));
const byKind = {}; let tot = 0, hit = 0;
courses.forEach(c => {
  const kind = I.kindOf(c.course + ' ' + c.subject); const hs = /history/i.test(kind) ? '' : '';
  const ctx = { kind, course: c.course, subject: c.subject, hscope: /^history$/.test(kind) ? undefined : undefined };
  c.n = 0; c.h = 0;
  c.lines.forEach(line => {
    const r = I.interpretEntry(line, { kind, course: c.course, hscope: /world|european|ancient/i.test(c.course) ? 'wh_' : /\bus\b|u\.s\./i.test(c.course) ? 'us_' : '' });
    c.n++; if (r.nodeIds && r.nodeIds.length) c.h++; else c.miss.push(line);
  });
  tot += c.n; hit += c.h; const k = byKind[kind] || (byKind[kind] = { n: 0, h: 0 }); k.n += c.n; k.h += c.h;
});
const pct = (h, n) => n ? (100 * h / n).toFixed(0) + '%' : '-';
courses.forEach(c => { console.log(pct(c.h, c.n).padStart(5) + '  ' + c.course + '  (' + c.h + '/' + c.n + ')'); if (list) c.miss.forEach(m => console.log('        miss: ' + m)); });
console.log('--- by subject area');
Object.keys(byKind).sort((a, b) => byKind[a].h / byKind[a].n - byKind[b].h / byKind[b].n).forEach(k => console.log(pct(byKind[k].h, byKind[k].n).padStart(5) + '  ' + k + '  (' + byKind[k].h + '/' + byKind[k].n + ')'));
const total = 100 * hit / tot; console.log('TOTAL ' + hit + '/' + tot + ' = ' + total.toFixed(1) + '%  (' + I.NODES.length + ' topics)');
if (total < min) { console.log('FAIL coverage ' + total.toFixed(1) + '% is below the minimum ' + min + '%'); process.exit(1); }
