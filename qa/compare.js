#!/usr/bin/env node
// Compares two sweep folders by file hash and lists changed, added and removed screenshots (review the changed ones by eye).
// Usage: node qa/compare.js BEFORE_DIR AFTER_DIR
const fs = require('fs'); const path = require('path'); const crypto = require('crypto');
const [a, b] = process.argv.slice(2); if (!a || !b) { console.error('usage: node qa/compare.js BEFORE_DIR AFTER_DIR'); process.exit(2); }
const hashes = d => Object.fromEntries(fs.readdirSync(d).filter(f => f.endsWith('.png')).map(f => [f, crypto.createHash('sha1').update(fs.readFileSync(path.join(d, f))).digest('hex')]));
const A = hashes(a), B = hashes(b); const changed = Object.keys(A).filter(f => B[f] && B[f] !== A[f]), added = Object.keys(B).filter(f => !A[f]), removed = Object.keys(A).filter(f => !B[f]);
console.log(`${changed.length} changed, ${added.length} added, ${removed.length} removed, ${Object.keys(A).length - changed.length - removed.length} identical`);
changed.forEach(f => console.log('changed  ' + f)); added.forEach(f => console.log('added    ' + f)); removed.forEach(f => console.log('removed  ' + f));
