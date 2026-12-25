#!/usr/bin/env node
// Checks for the generated math practice in catalog/qlib-math.js (QLIB_EXTRA).
// It cannot know the right answer independently, so it checks what can go wrong mechanically:
//  - every generator runs for many seeds and levels without throwing
//  - question and answer text is clean (no NaN, undefined, Infinity) and every answer is a number or fraction
//  - the answer check accepts the stored answer
//  - every math topic in the catalog now has practice, except the few listed below on purpose
//  - the new entries never take over a topic outside math, or a math topic that already had hand-written questions
// Run: NODE_PATH=$(npm root -g) node tests/qlib.test.js [index.html]
const { chromium } = require('playwright'); const path = require('path');
// Topics left without generated practice on purpose: they are proofs, drawing tasks or history, which numbers cannot test.
const SKIP = ['geoproof', 'construct', 'prooftech', 'm_complex', 'm_topology', 'm_history', 'm_testprep', 'mp_proof',
  // These once got practice for a different skill (congruent triangles got the Pythagorean theorem, Laplace transforms got two-equation systems). catalog/material.js gives them none until they have their own.
  'congruence', 'md_triproof', 'md_trianglecenters', 'm_geomdiff', 'invderiv', 'invtrigderiv', 'm_ode2', 'ml_ode2', 'm_laplace', 'ml_laplace', 'm_pde', 'm_limit', 'm_timeseries', 'md_geomdist', 'm_oprs', 'mp_optim'];
(async () => {
  const b = await chromium.launch(); const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + path.resolve(process.argv[2] || 'index.html') + '?flag=miniTests:off');
  let pass = 0, fail = 0; const ok = (n, c, d) => { if (c) pass++; else { fail++; console.log('FAIL ' + n + (d ? '  [' + String(d).slice(0, 300) + ']' : '')); } };
  const r = await p.evaluate((SKIP) => {
    const out = { bad: [], gens: 0, qs: 0, entries: 0, uncovered: [], stolen: [], shadowed: [] };
    const extra = window.QLIB_EXTRA({ gcd, fr, ri, sn }); out.entries = extra.length;
    const base = QLIB.length - extra.length; out.base = base;
    const dirty = /NaN|undefined|Infinity|\bnull\b|\[object/;
    extra.forEach((e, ei) => {
      ['drill', 'word'].forEach(k => (e[k] || []).forEach((g, gi) => {
        for (const L of [5, 9, 12]) for (let seed = 0; seed < 60; seed++) {
          out.gens++; const id = ei + '/' + k + gi + '/L' + L + '/s' + seed + ' ' + e.re;
          try {
            const q = g(rng(id), L); out.qs++;
            if (!q || typeof q.q !== 'string' || typeof q.ans !== 'string' || !q.q.length || !q.ans.length) { out.bad.push(id + ' missing q/ans'); continue; }
            if (dirty.test(q.q) || dirty.test(q.ans)) out.bad.push(id + ' dirty text: ' + q.q + ' => ' + q.ans);
            if (isNaN(numVal(q.ans))) out.bad.push(id + ' answer is not a number or fraction: ' + q.ans);
            if (!sameAnswer(q.ans, q)) out.bad.push(id + ' answer check rejects its own answer: ' + q.ans);
            if (q.q.length > 400) out.bad.push(id + ' question too long');
            // validity: counts can't be negative, a triangle's third angle must be positive, a covariance can't exceed sqrt(Var x Var)
            const av = numVal(q.ans);
            if (/^how many\b|\bhow many\b[^.?]*\?$/i.test(q.q) && av < 0) out.bad.push(id + ' negative count: ' + q.q + ' => ' + q.ans);
            if (/third angle/.test(q.q) && !(av > 0)) out.bad.push(id + ' impossible triangle: ' + q.q + ' => ' + q.ans);
            const cv = /Var\(X\) = (\d+), Var\(Y\) = (\d+) and Cov\(X, Y\) = (-?\d+)/.exec(q.q);
            if (cv && cv[3] * cv[3] > cv[1] * cv[2]) out.bad.push(id + ' impossible covariance: ' + q.q);
          } catch (err) { out.bad.push(id + ' threw ' + err.message); }
        }
      }));
    });
    const math = StudyHallIntake.NODES.filter(n => n.kind === 'math'); const s = { name: 'Mathematics', topics: [], difficulty: 'Moderate' };
    math.forEach(n => { if (!hasPractice(s, n.name) && SKIP.indexOf(n.id) < 0) out.uncovered.push(n.id + ' ' + n.name); });
    // an extra must never be the match for a non-math topic in a plan with no subject name, nor for a math topic that already had hand-written KB questions
    StudyHallIntake.NODES.forEach(n => {
      const c = topicCat(n.name); const idx = c ? QLIB.indexOf(c) : -1;
      if (idx >= base) { if (n.kind !== 'math') { if (mathAllowed({ name: 'My study plan' }, n.name)) out.stolen.push(n.kind + ': ' + n.name); } else if (kbFor(s, n.name)) out.shadowed.push(n.name); }
    });
    // a plan question set is complete: 5 questions, 4 generated ones with distinct text most of the time
    const sample = math.filter(n => SKIP.indexOf(n.id) < 0).slice(0, 400); let short = 0;
    sample.forEach(n => { const qs = questionsFor({ topic: n.name, id: 'x', level: 'Moderate', practiceSet: 0 }, s); if (qs.length !== 5) short++; });
    out.short = short; out.checked = sample.length;
    out.everyday = ['Percentages', 'Ratios', 'Decimals', 'Permutations', 'Combinations'].filter(t => !hasPractice(s, t));
    return out;
  }, SKIP);
  ok('there are generated practice entries', r.entries >= 60, r.entries);
  ok(`generators ran ${r.gens} times without a bad question or answer`, r.bad.length === 0, r.bad.slice(0, 5).join(' | '));
  ok('every math topic has practice, except the proof/drawing/history topics listed on purpose', r.uncovered.length === 0, r.uncovered.join('; '));
  ok('new entries never take over a non-math topic', r.stolen.length === 0, r.stolen.slice(0, 6).join('; '));
  ok('new entries never replace hand-written questions on a topic that already had them', r.shadowed.length === 0, r.shadowed.slice(0, 6).join('; '));
  ok('each covered topic gives a full set of 5 questions', r.short === 0, r.short);
  ok('everyday math names (Percentages, Ratios, Decimals, Permutations) have practice', r.everyday.length === 0, r.everyday.join(', '));
  ok('no page errors while loading', errs.length === 0, errs.join(' | '));
  console.log(`${r.entries} entries, ${r.qs} questions generated`);
  console.log(`${pass} passed, ${fail} failed`);
  await b.close(); process.exit(fail ? 1 : 0);
})();
