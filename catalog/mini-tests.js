/* StudyMeadow mini practice tests (flag `miniTests`): how many questions a topic's test has. Used by questionsFor() in app.js.
   Routine skills get long tests, multi-step problems get short ones, everything else gets DEFAULT. Reading-type topics use their hand-written
   questions, at most POOL_MAX, so their number follows what the library really has: nothing is made up to fill a test.
   A row is [part of the pattern of a generated math entry (QLIB in app.js, catalog/qlib-math.js), questions]. Each row must fit exactly one entry (tests/minitest.e2e.js).
   IMPORTANT once the flag is on for students: a saved test keeps only its marks, and the questions are made again from this table. Changing a number here
   would put those marks beside other questions, so a change needs a new version number in questionVersion() (app.js). */
(function (root) {
  'use strict';
  root.MINI_TESTS = {
    DEFAULT: 8, POOL_MAX: 10,
    sizes: [
      /* quick drills */
      ['^times table practice$', 20], ['integers|negative numbers', 15], ['place value|decimal operations', 15], ['rounding|estimation', 15], ['square roots|squares', 15],
      ['order of operations', 12], ['whole number|regrouping', 12], ['^divisibility rules', 12], ['unit conversion|', 12], ['percent(s|ages?)', 12], ['ratios and proportions|', 12],
      ['^scientific notation', 12], ['exponent|power|radical', 12], ['evaluat|function notation', 12], ['variables and expressions|', 12], ['coordinate plane', 12],
      ['two-step|multi-step', 12], ['rational|fraction', 12], ['^angle practice$', 12], ['^slope practice$', 10], ['^line equation practice$', 10], ['^power rule practice$', 10],
      ['^polynomial operation practice$', 10], ['types of numbers', 10],
      /* several steps each */
      ['system|simultaneous', 6], ['^rational equation practice$', 6], ['^radical equation practice$', 6], ['^polynomial division practice$', 6], ['quotient rule', 6], ['anti-?derivative', 6],
      /* long problems */
      ['mixture, work', 4], ['law of sines|', 4], ['standard deviation', 4], ['conditional probability|', 4], ['chi-square', 4], ['confidence interval|', 4], ['hypothesis|p-value', 4],
      ['bayesian', 4], ['markov|', 4], ['^game theory', 4], ['implicit differentiation', 4], ['related rates', 4], ['^optimization(', 4], ['concavity|', 4], ['u-substitution|', 4],
      ['integration by parts', 4], ['.*(trig(onometric)? integrals?', 4], ['partial[- ]fraction', 4], ['volumes? (of', 4], ['between (the |two )?(curves', 4], ['improper integrals?', 4],
      ['differential equation|', 4], ['(taylor|maclaurin)', 4], ['power series|', 4], ['alternating series|', 4], ['multiple integrals', 4], ['vector calculus', 4], ['eigen', 4],
      ['mathematical induction', 4], ['trig(onometric)?[- ]sub', 3], ['surfaces? (areas? )?of', 3]
    ],
    /* Times tables: the library has whole-number arithmetic, but no plain multiplication facts. `topic` is tested on the student's wording, in math and unnamed plans. */
    facts: { topic: /^(the )?((\d{1,2}(s|'s)? )?times tables?( facts)?|multiplication (facts|tables?))( (for |of )?(\d{1,2}(s|'s)?)?( ?(-|to|and|through) ?\d{1,2}s?)?)?$/i,
      cat: { re: /^times table practice$/, drill: [
        (r, L) => { const a = 2 + Math.floor(r() * 11), b = 2 + Math.floor(r() * 11); return { q: a + ' x ' + b + ' = ?', ans: String(a * b) }; },
        (r, L) => { const a = 2 + Math.floor(r() * 11), b = 2 + Math.floor(r() * 11); return { q: a + ' x ? = ' + a * b, ans: String(b) }; }] } }
  };
  /* "7 times table" drills that table; "times tables 6 to 9" drills those; the plain name drills 2 to 12 */
  const F = root.MINI_TESTS.facts;
  F.of = function (topic) {
    if (!F.topic.test(topic)) return null;
    const n = (String(topic).match(/\d+/g) || []).map(Number).filter(x => x >= 1 && x <= 12); if (!n.length) return F.cat;
    const lo = Math.min(...n), hi = n.length > 1 ? Math.max(...n) : lo, a = r => lo + Math.floor(r() * (hi - lo + 1)), b = r => 1 + Math.floor(r() * 12);
    return { re: F.cat.re, drill: [r => { const x = a(r), y = b(r); return { q: x + ' x ' + y + ' = ?', ans: String(x * y) }; }, r => { const x = a(r), y = b(r); return { q: x + ' x ? = ' + x * y, ans: String(y) }; }] };
  };
})(typeof window !== 'undefined' ? window : globalThis);
