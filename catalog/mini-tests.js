/* StudyMeadow mini practice tests (flag `miniTests`): how many questions a topic's test has. Used by questionsFor() in app.js.
   Routine skills get long tests, multi-step problems get short ones, everything else gets DEFAULT. Reading-type topics use their hand-written
   questions, at most POOL_MAX, so their number follows what the library really has: nothing is made up to fill a test.
   A row is [part of the pattern of a generated math entry (QLIB in app.js, catalog/qlib-math.js), questions]. Each row must fit exactly one entry (tests/minitest.e2e.js).
   IMPORTANT once the flag is on for students: a saved test keeps only its marks, and the questions are made again from this table. Changing a number here
   would put those marks beside other questions, so a change needs a new version number in questionVersion() (app.js). */
(function (root) {
  'use strict';
  const span = (lo, hi) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
  /* Multiplication facts of these tables. Each fact comes once (`fact`), so one question never gives away another; a single table therefore has 12 questions, not 20. A missing factor is never asked for table 0, where every number fits. */
  function drills(tables, lo, hi) {
    const some = tables.filter(x => x > 0), pick = (r, l) => l[Math.floor(r() * l.length)], fact = (x, y) => Math.min(x, y) + 'x' + Math.max(x, y);
    const say = r => { const x = pick(r, tables), y = lo + Math.floor(r() * (hi - lo + 1)); return { q: x + ' x ' + y + ' = ?', ans: String(x * y), fact: fact(x, y) }; };
    const miss = r => { const x = pick(r, some), y = lo + Math.floor(r() * (hi - lo + 1)); return { q: x + ' x ? = ' + x * y, ans: String(y), fact: fact(x, y) }; };
    return some.length ? [say, miss] : [say];
  }
  root.MINI_TESTS = {
    DEFAULT: 8, POOL_MAX: 10,
    sizes: [
      /* quick drills */
      ['^times table practice$', 20], ['integers|negative numbers', 15], ['place value|decimal operations', 15], ['rounding|estimation', 15], ['square roots|squares', 15],
      ['order of operations', 12], ['whole number|regrouping', 12], ['^divisibility rules', 12], ['unit conversion|', 12], ['percent(s|ages?)', 12], ['ratios and proportions|', 12],
      ['^scientific notation', 12], ['exponent|power|radical', 12], ['evaluat|function notation', 12], ['variables and expressions|', 12], ['coordinate plane', 12],
      ['two-step|multi-step', 12], ['rational|fraction', 12], ['^angle practice$', 12], ['^slope practice$', 10], ['^radical practice$', 10], ['^line equation practice$', 10], ['^power rule practice$', 10],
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
    /* Times tables: the library has whole-number arithmetic, but no plain multiplication facts. The wording is tested in math and unnamed plans. */
    facts: { cat: { re: /^times table practice$/, drill: drills(span(2, 12), 2, 12) } }
  };
  /* "7 times table" drills that table, "times tables 6 to 9" and "6, 7 and 9 times tables" drill those, "up to 10" drills 2 to 10, and the plain name drills 2 to 12. null: not a times-table topic */
  const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
  const NUMS = "\\d{1,2}(?:['’]?s)?(?: ?(?:-|–|to|through|, ?and|and|&|,) ?\\d{1,2}(?:['’]?s)?)*";
  const NAME = new RegExp('^(?:the )?(?:(' + NUMS + ') )?(?:times tables?(?: facts)?|x tables?|multiplication(?: (?:facts|tables?))?)(?: (?:(?:for|of|from) )?(up to |through |to )?(?:the )?(' + NUMS + ')( and up| and above|\\+)?)?$');
  root.MINI_TESTS.facts.of = function (topic) {
    const square = s0 => { const end = (/ (within|to|up to|under) 100$/.exec(s0) || [''])[0], s = s0.slice(0, s0.length - end.length); return ( (s.match(/\b(\d+) ?x ?\1\b/g) || []).length === 1 ? s.replace(/^(\d+) ?x ?\1 (.+)$/, '$2 up to $1').replace(/(?:(?:up )?to |through )?\b(\d+) ?x ?\1$/, 'up to $1') : s.replace(/\b(\d+) ?x ?\1\b/g, '$1')) + end; }; /* "12 x 12 times tables": all tables up to 12 */
    const t = square(String(topic).toLowerCase().replace(/[()]/g, ' ').replace(/^(practi[cs]e|practi[cs]ing|learn(ing)?|memoriz(e|ing)|review) /, '').replace(/×/g, 'x').replace(/(\d+) ?x ?(tables?)/, '$1 x $2').replace(/-(times?) /, ' $1 ').replace(/(tables?|facts) ?[:–—-] ?/, '$1 ').replace(/ (to|up to) 144$/, '').replace(new RegExp('\\b(' + WORDS.join('|') + ')\\b', 'g'), w => WORDS.indexOf(w)).replace(/\s+/g, ' ').trim()), cap = / (within|to|up to|under) 100$/.test(t), m = NAME.exec(cap ? t.replace(/ (within|to|up to|under) 100$/, '') : t);
    if (!m) return null; const text = m[1] || m[3]; if (!text) return cap ? { re: root.MINI_TESTS.facts.cat.re, drill: drills(span(2, / under 100$/.test(t) ? 9 : 10), 2, 10) } : root.MINI_TESTS.facts.cat; /* "within 100": 10 x 10 at most */
    const set = new Set(); let last = null, range = false;
    text.replace(/(\d+)|(-|–|to|through)/g, (_, n, r) => { if (r) { range = true; return ''; } n = +n; if (range && last != null) span(Math.min(last, n), Math.max(last, n)).forEach(x => set.add(x)); else set.add(n); last = n; range = false; return ''; });
    /* "7 times table up to 10": the first number is the table, the second how far it goes */
    const far = m[1] && m[3] ? m[3].match(/\d+/g).map(Number) : [], lo = far.length > 1 ? Math.min(...far) : 1, top = far.length ? Math.max(1, ...far) : 12;
    if (!far.length && m[4] && last < 12) span(last, 12).forEach(x => set.add(x));
    const upTo = !far.length && m[2] && set.size === 1; if (upTo) span(Math.min(2, last), last).forEach(x => set.add(x)); /* "up to 5": neither number is above 5 */
    const hi = upTo ? Math.max(1, last) : top;
    return { re: root.MINI_TESTS.facts.cat.re, drill: drills([...set].sort((a, b) => a - b), lo, cap ? Math.max(lo, Math.min(hi, Math.floor((/ under 100$/.test(t) ? 99 : 100) / Math.max(1, ...set)))) : hi) };
  };
})(typeof window !== 'undefined' ? window : globalThis);
