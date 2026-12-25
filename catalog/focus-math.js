/* StudyMeadow: generated practice for one algebra skill at a time, chosen by the '~name' rows of FOCUS (catalog/focus.js).
   Before this, "One-step equations" and "Difference of squares" shared the mixed set of a whole chapter.
   Same rules as catalog/qlib-math.js: a generator builds the question and its answer from the same random numbers (r: random, L: 5, 9 or 12 by level).
   n: questions in the mini test. Once students have answered a set, changing its generators, their order or n needs a new question version (app.js). */
(typeof window !== 'undefined' ? window : globalThis).QLIB_FOCUS = function (H) {
  const { fr, ri, sn, gcd } = H;
  const pick = (r, a) => a[Math.floor(r() * a.length)], S = String;
  const nz = (r, lo, hi) => { let v = 0; while (!v) v = ri(r, lo, hi); return v; };
  /* "3x", "x", "-x" */
  const t = (c, v) => (c === 1 ? '' : c === -1 ? '-' : c) + v;
  /* " + 3x", " - x", '' for 0 */
  const p = (c, v = '') => !c ? '' : (c < 0 ? ' - ' : ' + ') + (Math.abs(c) === 1 && v ? '' : Math.abs(c)) + v;
  const quad = (a, b, c, v = 'x') => t(a, v + '^2') + p(b, v) + p(c);
  const mc = (r, q, right, wrong) => { const o = [right].concat(wrong).map(x => [r(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]); return { kind: 'mc', q, opts: o, ans: o.indexOf(right) }; };
  const two = (a, b) => ({ ans: '(x' + p(a).replace(/ /g, '') + ')(x' + p(b).replace(/ /g, '') + ')', alts: ['(x' + p(b).replace(/ /g, '') + ')(x' + p(a).replace(/ /g, '') + ')'] });
  const sq = a => ({ ans: '(x' + p(a).replace(/ /g, '') + ')^2', alts: [two(a, a).ans] });
  const powers = [[2, 5], [3, 4], [4, 3], [5, 3], [10, 4]];
  const roots = [[2, 6], [3, 4], [4, 3], [5, 3], [6, 3]]; /* base, highest power */
  const TR = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15], [12, 16, 20], [7, 24, 25]];
  const M = {
'one-step equations': { n: 12, drill: [
  (r, L) => { const x = ri(r, 2, L + 8), a = ri(r, 2, L + 8); return { q: 'Solve x + ' + a + ' = ' + (x + a) + '.', ans: S(x) }; },
  (r, L) => { const x = ri(r, 2, L + 8), a = ri(r, 2, L + 8); return { q: 'Solve x - ' + a + ' = ' + (x - a) + '.', ans: S(x) }; },
  (r, L) => { const x = nz(r, -L, L), a = ri(r, 2, L); return { q: 'Solve ' + a + 'x = ' + a * x + '.', ans: S(x) }; },
  (r, L) => { const x = ri(r, 2, L), a = ri(r, 2, L); return { q: 'Solve x/' + a + ' = ' + x + '.', ans: S(a * x) }; }] },
'two-step equations': { n: 12, drill: [
  (r, L) => { const x = ri(r, 1, L), a = ri(r, 2, L), b = ri(r, 1, L + 5); return { q: 'Solve ' + a + 'x + ' + b + ' = ' + (a * x + b) + '.', ans: S(x) }; },
  (r, L) => { const x = nz(r, -L, L), a = ri(r, 2, L), b = ri(r, 1, L + 5); return { q: 'Solve ' + a + 'x - ' + b + ' = ' + (a * x - b) + '.', ans: S(x) }; },
  (r, L) => { const k = ri(r, 1, L), a = ri(r, 2, 8), b = ri(r, 1, L); return { q: 'Solve x/' + a + ' + ' + b + ' = ' + (k + b) + '.', ans: S(a * k) }; },
  (r, L) => { const x = ri(r, 1, L), a = ri(r, 2, L), b = ri(r, 1, L + 9); return { q: 'Solve ' + b + ' - ' + a + 'x = ' + (b - a * x) + '.', ans: S(x) }; }] },
'variables on both sides': { n: 10, drill: [
  (r, L) => { const x = ri(r, 1, L), c = ri(r, 2, L), d = ri(r, 1, 5), b = ri(r, 1, L); return { q: 'Solve ' + (c + d) + 'x + ' + b + ' = ' + c + 'x + ' + (d * x + b) + '.', ans: S(x) }; },
  (r, L) => { const x = nz(r, -L, L), c = ri(r, 2, L), d = ri(r, 1, 5), b = ri(r, 1, L), e = d * x - b; return { q: 'Solve ' + (c + d) + 'x - ' + b + ' = ' + c + 'x' + p(e) + '.', ans: S(x) }; },
  (r, L) => { const x = ri(r, 1, L), a = ri(r, 2, 6), c = ri(r, 1, 5), b = ri(r, 1, L); return { q: 'Solve ' + ((a + c) * x + b) + ' - ' + a + 'x = ' + t(c, 'x') + ' + ' + b + '.', ans: S(x) }; },
  (r, L) => { const x = ri(r, 1, L), a = ri(r, 3, 7), b = ri(r, 1, 6), c = ri(r, 1, a - 1); return { q: 'Solve ' + a + '(x + ' + b + ') = ' + t(c, 'x') + ' + ' + ((a - c) * x + a * b) + '.', ans: S(x) }; }] },
'like terms': { n: 12, drill: [
  (r, L) => { const a = ri(r, 2, L), b = ri(r, 2, L), c = ri(r, 2, L); return { q: 'Simplify ' + a + 'x + ' + b + 'x + ' + c + '.', ans: (a + b) + 'x+' + c, alts: [c + '+' + (a + b) + 'x'] }; },
  (r, L) => { const a = ri(r, 4, L + 6), b = ri(r, 2, a - 1), c = ri(r, 1, L), d = ri(r, 1, L); return { q: 'Simplify ' + a + 'x + ' + c + ' - ' + t(b, 'x') + ' + ' + d + '.', ans: t(a - b, 'x') + '+' + (c + d), alts: [(c + d) + '+' + t(a - b, 'x')] }; },
  (r, L) => { const a = ri(r, 2, L), b = ri(r, 2, L), c = ri(r, 2, L); return { q: 'Simplify ' + a + 'x + ' + b + 'y + ' + c + 'x. What is the coefficient of x?', ans: S(a + c) }; },
  (r, L) => { const a = ri(r, 2, L), b = ri(r, 2, L), c = ri(r, 2, L); return { q: 'Simplify ' + a + 'x^2 + ' + b + 'x + ' + c + 'x^2. What is the coefficient of x^2?', ans: S(a + c) }; }] },
'distributive property': { n: 12, drill: [
  (r, L) => { const a = ri(r, 2, L), b = ri(r, 1, L); return { q: 'Expand ' + a + '(x + ' + b + ').', ans: a + 'x+' + a * b, alts: [a * b + '+' + a + 'x'] }; },
  (r, L) => { const a = ri(r, 2, L), b = ri(r, 2, 6), c = ri(r, 1, L); return { q: 'Expand ' + a + '(' + b + 'x - ' + c + ').', ans: a * b + 'x-' + a * c }; },
  (r, L) => { const a = ri(r, 2, L), b = ri(r, 1, L); return { q: 'Expand -' + a + '(x - ' + b + '). What is the constant term?', ans: S(a * b) }; },
  (r, L) => { const a = ri(r, 2, L), b = ri(r, 1, L), c = ri(r, 1, L); return { q: 'Simplify ' + a + '(x + ' + b + ') + ' + t(c, 'x') + '.', ans: (a + c) + 'x+' + a * b, alts: [a * b + '+' + (a + c) + 'x'] }; }] },
'evaluating expressions': { n: 12, drill: [
  (r, L) => { const a = ri(r, 2, L), b = ri(r, 1, L), x = ri(r, 2, L); return { q: 'Evaluate ' + a + 'x + ' + b + ' when x = ' + x + '.', ans: S(a * x + b) }; },
  (r, L) => { const a = ri(r, 2, 6), b = ri(r, 1, L), x = -ri(r, 1, 6); return { q: 'Evaluate ' + a + 'x^2 - ' + b + ' when x = ' + x + '.', ans: S(a * x * x - b) }; },
  (r, L) => { const a = ri(r, 2, L), b = ri(r, 2, L), x = ri(r, 1, L), y = ri(r, 1, L); return { q: 'Evaluate ' + a + 'x - ' + b + 'y when x = ' + x + ' and y = ' + y + '.', ans: S(a * x - b * y) }; },
  (r, L) => { const a = ri(r, 2, 6), b = ri(r, 1, L), x = ri(r, 1, L); return { q: 'Evaluate ' + a + '(x + ' + b + ') when x = ' + x + '.', ans: S(a * (x + b)) }; }] },
'absolute value equations': { n: 10, drill: [
  (r, L) => { const a = ri(r, 1, L), b = ri(r, 1, L); return { q: 'Solve |x - ' + a + '| = ' + b + '. Give the larger solution.', ans: S(a + b) }; },
  (r, L) => { const a = ri(r, 1, L), b = ri(r, 1, L); return { q: 'Solve |x + ' + a + '| = ' + b + '. Give the smaller solution.', ans: S(-a - b) }; },
  (r, L) => { const a = ri(r, 2, 5), k = ri(r, 1, L), c = ri(r, 1, L); return { q: 'Solve ' + a + '|x| + ' + c + ' = ' + (a * k + c) + '. Give the positive solution.', ans: S(k) }; },
  (r, L) => { const a = ri(r, 1, L), b = pick(r, [-ri(r, 1, L), 0, ri(r, 1, L)]); return { q: 'How many solutions does |x - ' + a + '| = ' + b + ' have?', ans: b < 0 ? '0' : b ? '2' : '1' }; }] },
'absolute value inequalities': { n: 8, drill: [
  (r, L) => { const a = ri(r, 1, L), b = ri(r, 1, L); return { q: '|x - ' + a + '| < ' + b + ' means that x is between which two numbers? Give the larger one.', ans: S(a + b) }; },
  (r, L) => { const a = ri(r, 1, L), b = ri(r, 1, L); return { q: '|x + ' + a + '| < ' + b + ' means that x is between which two numbers? Give the smaller one.', ans: S(-a - b) }; },
  (r, L) => { const b = ri(r, 2, L + 3); return { q: 'How many integers x satisfy |x| < ' + b + '?', ans: S(2 * b - 1) }; },
  (r, L) => { const b = ri(r, 2, L + 3); return mc(r, 'Which is the solution of |x| > ' + b + '?', 'x < -' + b + ' or x > ' + b, ['-' + b + ' < x < ' + b, 'x > ' + b + ' only', 'No solution']); }] },
'absolute value functions': { n: 8, drill: [
  (r, L) => { const h = ri(r, 1, L), k = nz(r, -L, L); return { q: 'What is the x-coordinate of the vertex of y = |x - ' + h + '|' + p(k) + '?', ans: S(h) }; },
  (r, L) => { const h = ri(r, 1, L), k = nz(r, -L, L); return { q: 'What is the smallest value of y = |x + ' + h + '|' + p(k) + '?', ans: S(k) }; },
  (r, L) => { const a = ri(r, 2, 5), h = ri(r, 1, L), x = -ri(r, 1, 6); return { q: 'If f(x) = ' + a + '|x - ' + h + '|, find f(' + x + ').', ans: S(a * (h - x)) }; },
  (r, L) => { const a = ri(r, 2, 6), k = ri(r, 1, L); return { q: 'What is the slope of the right side of the graph of y = ' + a + '|x| + ' + k + '?', ans: S(a) }; }] },
'linear inequalities': { n: 10, drill: [
  (r, L) => { const a = ri(r, 2, L), b = ri(r, 1, L), x = ri(r, 1, L); return { q: 'Solve ' + a + 'x + ' + b + ' > ' + (a * x + b) + '. The answer is x > what number?', ans: S(x) }; },
  (r, L) => { const a = ri(r, 2, L), x = nz(r, -L, L); return { q: 'Solve -' + a + 'x < ' + -a * x + '. The answer is x > what number? (the sign flips)', ans: S(x) }; },
  (r, L) => { const a = ri(r, 1, L + 5), b = ri(r, 1, L + 5); return { q: 'Solve x - ' + a + ' ≤ ' + b + '. What is the largest value of x?', ans: S(a + b) }; },
  (r, L) => { const a = ri(r, 2, L), x = nz(r, -L, L); return mc(r, 'Solve -' + a + 'x > ' + -a * x + '.', 'x < ' + x, ['x > ' + x, 'x < ' + -x, 'x > ' + -x]); }] },
'compound inequalities': { n: 8, drill: [
  (r, L) => { const a = ri(r, 1, L), lo = nz(r, -L, L), hi = lo + ri(r, 2, L); return { q: 'Solve ' + (lo + a) + ' < x + ' + a + ' < ' + (hi + a) + '. The answer is x between which two numbers? Give the larger one.', ans: S(hi) }; },
  (r, L) => { const a = ri(r, 2, 5), b = ri(r, 1, L), lo = nz(r, -L, L), hi = lo + ri(r, 2, L); return { q: 'Solve ' + (a * lo + b) + ' < ' + a + 'x + ' + b + ' < ' + (a * hi + b) + '. The answer is x between which two numbers? Give the smaller one.', ans: S(lo) }; },
  (r, L) => { const lo = ri(r, -L, L), n = ri(r, 3, L + 3); return { q: 'How many integers x satisfy ' + lo + ' < x < ' + (lo + n) + '?', ans: S(n - 1) }; },
  (r, L) => { const a = ri(r, 1, L), b = a + ri(r, 2, L); return mc(r, 'Which number satisfies x < ' + a + ' or x > ' + b + '?', S(b + 1), [S(a), S(b), S(a + 1)]); }] },
'systems of inequalities': { n: 6, drill: [
  (r, L) => { const a = ri(r, 1, L), b = a + ri(r, 3, L + 2); return { q: 'x > ' + a + ' and x < ' + b + '. How many integers satisfy both?', ans: S(b - a - 1) }; },
  (r, L) => { const m = ri(r, 1, 3), b = ri(r, 1, 5), x = ri(r, 1, 4), y = m * x + b, c = x + y; return mc(r, 'Which point satisfies both y > ' + t(m, 'x') + ' + ' + b + ' and x + y < ' + (c + 4) + '?', '(' + x + ', ' + (y + 2) + ')', ['(' + x + ', ' + (y - 1) + ')', '(' + x + ', ' + (y + 6) + ')', '(' + (x + 1) + ', ' + y + ')']); },
  (r, L) => { const m = ri(r, 2, 6), b = ri(r, 1, L), x = ri(r, 1, 6); return { q: 'y ≥ ' + m + 'x + ' + b + ' and x ≥ ' + x + '. What is the smallest possible y?', ans: S(m * x + b) }; },
  (r, L) => { const m = ri(r, 2, 6), b = ri(r, 1, L), up = r() < 0.5, eq = r() < 0.5; return mc(r, 'How do you graph y ' + (eq ? up ? '≥' : '≤' : up ? '>' : '<') + ' ' + m + 'x + ' + b + '?', (eq ? 'Solid' : 'Dashed') + ' line, shade ' + (up ? 'above' : 'below'), [(eq ? 'Dashed' : 'Solid') + ' line, shade ' + (up ? 'above' : 'below'), (eq ? 'Solid' : 'Dashed') + ' line, shade ' + (up ? 'below' : 'above'), (eq ? 'Dashed' : 'Solid') + ' line, shade ' + (up ? 'below' : 'above')]); }] },
'substitution': { n: 6, drill: [
  (r, L) => { const x = ri(r, 1, L), m = ri(r, 2, 5); return { q: 'y = ' + m + 'x and x + y = ' + (x + m * x) + '. Find x.', ans: S(x) }; },
  (r, L) => { const x = ri(r, 1, L), m = ri(r, 2, 4), b = ri(r, 1, L), y = m * x + b; return { q: 'y = ' + m + 'x + ' + b + ' and x + y = ' + (x + y) + '. Find y.', ans: S(y) }; },
  (r, L) => { const y = ri(r, 1, L), b = ri(r, 1, L), a = ri(r, 2, 4), x = y + b; return { q: 'x = y + ' + b + ' and ' + a + 'x + y = ' + (a * x + y) + '. Find y.', ans: S(y) }; },
  (r, L) => { const x = ri(r, 1, L), b = ri(r, 1, L), a = ri(r, 3, 6), y = 2 * x - b; return { q: 'y = 2x - ' + b + ' and ' + a + 'x - y = ' + (a * x - y) + '. Find x.', ans: S(x) }; }] },
'elimination': { n: 6, drill: [
  (r, L) => { const x = ri(r, 1, L), y = ri(r, 1, L); return { q: 'x + y = ' + (x + y) + ' and x - y = ' + (x - y) + '. Find x.', ans: S(x) }; },
  (r, L) => { const x = ri(r, 1, L), y = ri(r, 1, L), a = ri(r, 2, 5), b = ri(r, 2, 5); return { q: a + 'x + ' + b + 'y = ' + (a * x + b * y) + ' and ' + a + 'x - ' + b + 'y = ' + (a * x - b * y) + '. Find y.', ans: S(y) }; },
  (r, L) => { const x = ri(r, 1, L), y = ri(r, 1, L), a = ri(r, 3, 6); return { q: a + 'x + y = ' + (a * x + y) + ' and 2x + y = ' + (2 * x + y) + '. Find x.', ans: S(x) }; },
  (r, L) => { const x = ri(r, 1, L), y = ri(r, 1, L), b = ri(r, 2, 4), k = ri(r, 2, 4); return { q: 'x + ' + b + 'y = ' + (x + b * y) + ' and ' + k + 'x - ' + b + 'y = ' + (k * x - b * y) + '. Find x.', ans: S(x) }; }] },
'negative exponents': { n: 10, drill: [
  r => { const b = ri(r, 2, 10), n = ri(r, 1, b > 5 ? 2 : 3); return { q: 'Evaluate ' + b + '^-' + n + '. Give a fraction.', ans: '1/' + b ** n }; },
  r => { const b = ri(r, 2, 10), n = ri(r, 1, b > 5 ? 2 : 3); return { q: 'Evaluate 1/' + b + '^-' + n + '.', ans: S(b ** n) }; },
  (r, L) => { const a = ri(r, 2, L), b = a + ri(r, 1, L); return { q: 'Simplify x^' + a + ' / x^' + b + ' and write it as x^n. What is n?', ans: S(a - b) }; },
  (r, L) => { const a = ri(r, 2, L), b = ri(r, 1, L); return { q: 'Simplify x^-' + a + ' * x^' + b + ' and write it as x^n. What is n?', ans: S(b - a) }; },
  r => { const a = ri(r, 2, 5), b = ri(r, 2, 5); return { q: 'Simplify (x^-' + a + ')^' + b + ' and write it as x^n. What is n?', ans: S(-a * b) }; }] },
'rational exponents': { n: 10, drill: [
  r => { const b = ri(r, 2, 12); return { q: 'Evaluate ' + b * b + '^(1/2).', ans: S(b) }; },
  r => { const b = ri(r, 2, 6); return { q: 'Evaluate ' + b ** 3 + '^(1/3).', ans: S(b) }; },
  r => { const [b, n, m] = pick(r, [[2, 3, 2], [3, 3, 2], [4, 3, 2], [2, 2, 3], [3, 2, 3], [4, 2, 3], [5, 2, 3], [2, 4, 3], [5, 3, 2], [10, 2, 3]]); return { q: 'Evaluate ' + b ** n + '^(' + m + '/' + n + ').', ans: S(b ** m) }; },
  r => { const m = ri(r, 2, 7), n = pick(r, [2, 3, 4, 5].filter(n => gcd(m, n) === 1)); return { q: 'x^(' + m + '/' + n + ') is which root of x^' + m + '? (2 for square root, 3 for cube root, and so on)', ans: S(n) }; },
  r => { const n = ri(r, 2, 6), a = ri(r, 1, 5), b = ri(r, 1, 5); return { q: 'Simplify x^(' + fr(a, n) + ') * x^(' + fr(b, n) + '). What is the exponent of x?', ans: fr(a + b, n) }; }] },
'radical functions': { n: 8, drill: [
  (r, L) => { const a = ri(r, 1, L), k = ri(r, 2, 8); return { q: 'If f(x) = √(x + ' + a + '), find f(' + (k * k - a) + ').', ans: S(k) }; },
  (r, L) => { const a = ri(r, 1, L + 5); return { q: 'f(x) = √(x - ' + a + '). What is the smallest x in the domain?', ans: S(a) }; },
  (r, L) => { const a = ri(r, 1, L), k = nz(r, -L, L); return { q: 'What is the smallest value of y = √(x - ' + a + ')' + p(k) + '?', ans: S(k) }; },
  r => { const k = nz(r, -5, 5), a = ri(r, 1, 9); return { q: 'If f(x) = ∛x + ' + a + ', find f(' + k ** 3 + ').', ans: S(k + a) }; }] },
'adding polynomials': { n: 10, drill: [
  (r, L) => { const a = ri(r, 2, L), b = ri(r, 1, L), c = ri(r, 2, L), d = ri(r, 1, L); return { q: 'Add: (' + a + 'x + ' + b + ') + (' + c + 'x + ' + d + ').', ans: (a + c) + 'x+' + (b + d), alts: [(b + d) + '+' + (a + c) + 'x'] }; },
  (r, L) => { const a = ri(r, 2, L), b = ri(r, 1, L), c = ri(r, 2, L), d = nz(r, -L, L); return { q: 'Add: (' + quad(a, b, 0) + ') + (' + quad(c, d, 0) + '). What is the coefficient of x?', ans: S(b + d) }; },
  (r, L) => { const a = ri(r, 2, L), b = ri(r, 1, L), c = ri(r, 2, L), d = ri(r, 1, L); return { q: 'Subtract: (' + quad(a, b, 0) + ') - (' + quad(c, -d, 0) + '). What is the coefficient of x?', ans: S(b + d) }; },
  (r, L) => { const a = ri(r, 2, L), b = ri(r, 1, L), c = ri(r, 2, L), d = ri(r, 1, L); return { q: 'Subtract: (' + quad(a, 0, b) + ') - (' + quad(c, 0, d) + '). What is the constant term?', ans: S(b - d) }; }] },
'multiplying polynomials': { n: 10, drill: [
  (r, L) => { const a = ri(r, 1, L), b = ri(r, 1, L); return { q: 'Multiply (x + ' + a + ')(x + ' + b + ').', ans: quad(1, a + b, a * b).replace(/ /g, '') }; },
  (r, L) => { const a = ri(r, 1, L), b = ri(r, 1, L); return { q: 'Multiply (x - ' + a + ')(x + ' + b + '). What is the constant term?', ans: S(-a * b) }; },
  (r, L) => { const a = ri(r, 2, 6), b = ri(r, 1, L), c = ri(r, 2, 6), d = ri(r, 1, L); return { q: 'Multiply (' + a + 'x + ' + b + ')(' + c + 'x + ' + d + '). What is the coefficient of x?', ans: S(a * d + b * c) }; },
  (r, L) => { const a = ri(r, 2, 6), b = ri(r, 2, 6), c = ri(r, 1, L); return { q: 'Multiply ' + a + 'x(' + b + 'x + ' + c + '). What is the coefficient of x^2?', ans: S(a * b) }; },
  (r, L) => { const a = ri(r, 1, 5), b = ri(r, 1, 6), c = ri(r, 1, 6); return { q: 'Multiply (x + ' + a + ')(x^2 + ' + t(b, 'x') + ' + ' + c + '). What is the coefficient of x^2?', ans: S(a + b) }; }] },
'special products': { n: 10, drill: [
  (r, L) => { const a = ri(r, 1, L); return { q: 'Expand (x + ' + a + ')^2.', ans: quad(1, 2 * a, a * a).replace(/ /g, '') }; },
  (r, L) => { const a = ri(r, 1, L); return { q: 'Expand (x - ' + a + ')^2.', ans: quad(1, -2 * a, a * a).replace(/ /g, '') }; },
  (r, L) => { const a = ri(r, 1, L); return { q: 'Multiply (x + ' + a + ')(x - ' + a + ').', ans: 'x^2-' + a * a }; },
  (r, L) => { const a = ri(r, 2, 6), b = ri(r, 1, L); return { q: 'Expand (' + a + 'x + ' + b + ')^2. What is the coefficient of x?', ans: S(2 * a * b) }; }] },
'common factors': { n: 10, drill: [
  (r, L) => { const [a, b] = pick(r, [[2, 3], [3, 4], [2, 5], [3, 5], [4, 5], [1, 3], [1, 4], [3, 7]]), g = ri(r, 2, L); return { q: 'What is the greatest common factor of ' + g * a + ' and ' + g * b + '?', ans: S(g) }; },
  (r, L) => { const [a, b] = pick(r, [[2, 3], [3, 4], [2, 5], [3, 5], [5, 2], [4, 3], [5, 3]]), g = ri(r, 2, L); return { q: 'Factor ' + g * a + 'x + ' + g * b + ' completely.', ans: g + '(' + a + 'x+' + b + ')', alts: [g + '(' + b + '+' + a + 'x)'] }; },
  (r, L) => { const [a, b] = pick(r, [[2, 3], [3, 4], [2, 5], [3, 5], [5, 2], [4, 3], [5, 3]]), g = ri(r, 2, L); return { q: 'Factor ' + g * a + 'x^2 - ' + g * b + 'x completely.', ans: g + 'x(' + a + 'x-' + b + ')' }; },
  r => { const a = ri(r, 2, 7), b = ri(r, 2, 7); return { q: 'The greatest common factor of x^' + a + ' and x^' + b + ' is x^n. What is n?', ans: S(Math.min(a, b)) }; }] },
'difference of squares': { n: 8, drill: [
  (r, L) => { const a = ri(r, 1, L + 3); return { q: 'Factor x^2 - ' + a * a + '.', ...two(-a, a) }; },
  (r, L) => { const [a, b] = pick(r, [[2, 1], [2, 3], [2, 5], [3, 1], [3, 2], [3, 5], [4, 1], [4, 3], [5, 2], [5, 3]]); return { q: 'Factor ' + a * a + 'x^2 - ' + b * b + '.', ans: '(' + a + 'x-' + b + ')(' + a + 'x+' + b + ')', alts: ['(' + a + 'x+' + b + ')(' + a + 'x-' + b + ')'] }; },
  (r, L) => { const a = ri(r, 2, L + 3); return { q: 'Solve x^2 - ' + a * a + ' = 0. Give the negative solution.', ans: S(-a) }; },
  (r, L) => { const a = ri(r, 1, L), c = a * a; return mc(r, 'Which of these is a difference of squares?', 'x^2 - ' + c, ['x^2 + ' + c, 'x^2 - ' + (c + 1), 'x^2 + ' + 2 * a + 'x + ' + c]); }] },
'factoring trinomials': { n: 10, drill: [
  (r, L) => { const a = ri(r, 1, L), b = ri(r, 1, L); return { q: 'Factor ' + quad(1, a + b, a * b) + '.', ...(a === b ? sq(a) : two(a, b)) }; },
  (r, L) => { const a = ri(r, 1, L), b = ri(r, 1, L); return { q: 'Factor ' + quad(1, -a - b, a * b) + '.', ...(a === b ? sq(-a) : two(-a, -b)) }; },
  (r, L) => { const a = ri(r, 1, L), b = a + ri(r, 1, 5); return { q: 'Factor ' + quad(1, b - a, -a * b) + '.', ...two(b, -a) }; },
  (r, L) => { const a = ri(r, 1, L), b = ri(r, 1, L), k = ri(r, 2, 4); return { q: k + 'x^2' + p(k * b + a, 'x') + p(a * b) + ' = (' + k + 'x + ' + a + ')(x + ?). Which number goes in place of the question mark?', ans: S(b) }; }] },
'quadratic formula': { n: 6, drill: [
  (r, L) => { const a = ri(r, 2, 4), m = ri(r, 1, L), n = -ri(r, 1, 6); return { q: 'Solve ' + quad(a, -a * m - n, m * n) + ' = 0 with the quadratic formula. Give the larger solution.', ans: S(m) }; }, /* (ax - n)(x - m) */
  (r, L) => { const m = ri(r, 1, L), n = ri(r, 1, L); return { q: 'Solve ' + quad(1, m + n, m * n) + ' = 0 with the quadratic formula. Give the larger solution.', ans: S(-Math.min(m, n)) }; },
  (r, L) => { const a = ri(r, 1, 4), b = ri(r, 1, L), c = nz(r, -6, 6); return { q: 'For ' + quad(a, b, c) + ' = 0, what number is under the square root in the quadratic formula?', ans: S(b * b - 4 * a * c) }; },
  (r, L) => { const a = ri(r, 2, 6), b = nz(r, -L, L), c = nz(r, -6, 6); return { q: 'For ' + quad(a, b, c) + ' = 0, what is the denominator in the quadratic formula?', ans: S(2 * a) }; }] },
'discriminant': { n: 8, drill: [
  (r, L) => { const a = ri(r, 1, 4), b = nz(r, -L, L), c = nz(r, -6, 6); return { q: 'What is the discriminant of ' + quad(a, b, c) + ' = 0?', ans: S(b * b - 4 * a * c) }; },
  (r, L) => { const a = ri(r, 1, 4), b = nz(r, -L, L), c = nz(r, -6, 6), d = b * b - 4 * a * c; return { q: 'How many real solutions does ' + quad(a, b, c) + ' = 0 have?', ans: d > 0 ? '2' : d ? '0' : '1' }; },
  (r, L) => { const k = ri(r, 1, L); return { q: 'x^2 + ' + 2 * k + 'x + c = 0 has exactly one real solution. What is c?', ans: S(k * k) }; },
  (r, L) => { const d = pick(r, [-ri(r, 1, 30), 0, ri(r, 1, 30)]); return mc(r, 'The discriminant of a quadratic equation is ' + d + '. What are its solutions?', d < 0 ? 'No real solutions' : d ? 'Two real solutions' : 'One real solution', ['No real solutions', 'Two real solutions', 'One real solution', 'Infinitely many solutions'].filter(x => x !== (d < 0 ? 'No real solutions' : d ? 'Two real solutions' : 'One real solution'))); }] },
'completing the square': { n: 8, drill: [
  (r, L) => { const k = nz(r, -L, L); return { q: 'Which number completes the square: x^2' + p(2 * k, 'x') + ' + ?', ans: S(k * k) }; },
  (r, L) => { const k = ri(r, 1, L), c = nz(r, -L, L); return { q: 'x^2 + ' + 2 * k + 'x' + p(c) + ' = (x + ' + k + ')^2 + q. What is q?', ans: S(c - k * k) }; },
  (r, L) => { const k = ri(r, 1, L), m = ri(r, 1, L); return { q: 'Solve (x - ' + k + ')^2 = ' + m * m + '. Give the larger solution.', ans: S(k + m) }; },
  (r, L) => { const k = ri(r, 1, L), m = ri(r, 1, L); return { q: 'Solve ' + quad(1, 2 * k, 0) + ' = ' + (m * m - k * k) + ' by completing the square. Give the larger solution.', ans: S(m - k) }; }] },
'graphing quadratics': { n: 8, drill: [
  (r, L) => { const a = ri(r, 1, 3), h = nz(r, -L, L), c = ri(r, 1, 9); return { q: 'What is the x-coordinate of the vertex of y = ' + quad(a, -2 * a * h, c) + '?', ans: S(h) }; },
  (r, L) => { const h = nz(r, -6, 6), k = nz(r, -L, L); return { q: 'What is the y-coordinate of the vertex of y = ' + quad(1, -2 * h, h * h + k) + '?', ans: S(k) }; },
  (r, L) => { const a = nz(r, -5, 5), b = nz(r, -L, L), c = nz(r, -L, L); return { q: 'Where does y = ' + quad(a, b, c) + ' cross the y-axis? Give the y-value.', ans: S(c) }; },
  (r, L) => { const a = nz(r, -5, 5), b = nz(r, -L, L), c = nz(r, -L, L); return mc(r, 'Which way does the graph of y = ' + quad(a, b, c) + ' open?', a > 0 ? 'Up' : 'Down', [a > 0 ? 'Down' : 'Up', 'Left', 'Right']); },
  (r, L) => { const m = ri(r, 1, L), n = m + 2 * ri(r, 1, 4); return { q: 'A parabola crosses the x-axis at ' + m + ' and ' + n + '. Its axis of symmetry is x = what number?', ans: S((m + n) / 2) }; }] },
'zeros of polynomials': { n: 8, drill: [
  (r, L) => { const a = ri(r, 1, L), b = a + ri(r, 1, L); return { q: 'What is the larger zero of f(x) = (x - ' + a + ')(x - ' + b + ')?', ans: S(b) }; },
  (r, L) => { const a = ri(r, 1, L), b = a + ri(r, 1, 6); return { q: 'What is the smallest zero of f(x) = x(x + ' + a + ')(x + ' + b + ')?', ans: S(-b) }; },
  (r, L) => { const a = ri(r, 1, L), m = ri(r, 2, 5), n = ri(r, 1, 4); return { q: 'What is the multiplicity of the zero x = ' + a + ' of f(x) = (x - ' + a + ')^' + m + '(x + ' + n + ')?', ans: S(m) }; },
  (r, L) => { const n = ri(r, 3, 8), a = ri(r, 2, L); return { q: 'At most how many real zeros can a polynomial of degree ' + n + ' have?', ans: S(n) }; },
  (r, L) => { const a = ri(r, 2, L); return { q: 'What is the positive zero of f(x) = x^3 - ' + a * a + 'x?', ans: S(a) }; }] },
'end behavior': { n: 8, drill: [
  (r, L) => { const a = nz(r, -6, 6), n = ri(r, 2, 7), up = a > 0; return mc(r, 'What does f(x) = ' + t(a, 'x^' + n) + ' do as x goes to infinity?', up ? 'It goes to infinity' : 'It goes to negative infinity', [up ? 'It goes to negative infinity' : 'It goes to infinity', 'It goes to 0', 'It levels off at ' + a]); },
  (r, L) => { const a = nz(r, -6, 6), n = ri(r, 2, 7), up = (a > 0) === (n % 2 === 0); return mc(r, 'What does f(x) = ' + t(a, 'x^' + n) + ' do as x goes to negative infinity?', up ? 'It goes to infinity' : 'It goes to negative infinity', [up ? 'It goes to negative infinity' : 'It goes to infinity', 'It goes to 0', 'It levels off at ' + a]); },
  (r, L) => { const n = ri(r, 4, 8), m = ri(r, 2, n - 1), a = ri(r, 2, 9), b = ri(r, 2, 9); return { q: 'Which power of x decides the end behavior of f(x) = ' + b + 'x^' + m + ' - ' + a + 'x^' + n + ' + ' + ri(r, 1, L) + '? Give the exponent.', ans: S(n) }; },
  (r, L) => { const n = ri(r, 3, 8), a = nz(r, -9, 9), b = ri(r, 2, 9); return { q: 'What is the leading coefficient of f(x) = ' + b + 'x^2' + p(a, 'x^' + n) + ' + 1?', ans: S(a) }; }] },
'rational root theorem': { n: 6, drill: [
  r => { const c = pick(r, [6, 8, 10, 12, 15, 18, 20]); return mc(r, 'Which number is NOT a possible rational zero of f(x) = x^3 + 2x^2 - 5x + ' + c + '?', S(c + 1), ['1', '-1', S(-c)]); },
  r => { const c = pick(r, [5, 7, 11, 13]), a = pick(r, [1, 2, 3]), k = ri(r, 2, 6); return { q: 'How many possible rational zeros (positive and negative) does the theorem list for f(x) = ' + t(a, 'x^3') + ' + ' + k + 'x + ' + c + '?', ans: a === 1 ? '4' : '8' }; },
  r => { const b = nz(r, -4, 4), k = ri(r, 1, 6); return { q: 'f(x) = x^3' + p(k, 'x') + p(-(b ** 3 + k * b)) + ' has one rational zero. What is it?', ans: S(b) }; }, /* x^3 + kx only goes up, so there is one real zero */
  r => { const q = pick(r, [2, 3, 5, 7]), c = pick(r, [1, 4, 6, 8, 9].filter(x => gcd(x, q) === 1)), k = ri(r, 1, 6); return mc(r, 'By the rational root theorem, the denominator of a zero of f(x) = ' + q + 'x^3 + ' + t(k, 'x') + ' + ' + c + ' must divide which number?', S(q), [S(q + 1), S(2 * q + 1), S(3 * q + 1)]); },
  r => { const z = ri(r, 1, 4), w = ri(r, 1, 4), v = ri(r, 1, 3), A = -(z + w - v), B = z * w - v * (z + w), C = z * w * v; return { q: 'The zeros of f(x) = x^3' + p(A, 'x^2') + p(B, 'x') + p(C) + ' are integers. What is the only negative zero?', ans: S(-v) }; }] },
'log properties': { n: 10, drill: [
  r => { const b = pick(r, [2, 3, 5, 10]), m = ri(r, 2, 9), n = ri(r, 2, 9); return { q: 'log_' + b + '(' + m + ') + log_' + b + '(' + n + ') = log_' + b + '(?). Which number goes in place of the question mark?', ans: S(m * n) }; },
  r => { const b = pick(r, [2, 3, 5, 10]), m = ri(r, 2, 9), n = ri(r, 2, 9); return { q: 'log_' + b + '(' + m * n + ') - log_' + b + '(' + n + ') = log_' + b + '(?). Which number goes in place of the question mark?', ans: S(m) }; },
  r => { const b = pick(r, [2, 3, 5, 10]), k = ri(r, 2, 8); return { q: 'log_' + b + '(x^' + k + ') = ? * log_' + b + '(x). Which number goes in place of the question mark?', ans: S(k) }; },
  r => { const b = pick(r, [2, 3, 5]), A = ri(r, 2, 8), B = ri(r, 2, 8); return { q: 'log_' + b + '(x) = ' + A + ' and log_' + b + '(y) = ' + B + '. What is log_' + b + '(xy)?', ans: S(A + B) }; },
  r => { const b = pick(r, [2, 3, 5]), A = ri(r, 2, 8), B = ri(r, 2, 8), k = ri(r, 2, 4); return { q: 'log_' + b + '(x) = ' + A + ' and log_' + b + '(y) = ' + B + '. What is log_' + b + '(x^' + k + '/y)?', ans: S(k * A - B) }; }] },
'log equations': { n: 8, drill: [
  r => { const [b, m] = pick(r, powers), n = ri(r, 1, m); return { q: 'Solve log_' + b + '(x) = ' + n + '.', ans: S(b ** n) }; },
  (r, L) => { const [b, m] = pick(r, powers), n = ri(r, 1, m), a = ri(r, 1, L); return { q: 'Solve log_' + b + '(x + ' + a + ') = ' + n + '.', ans: S(b ** n - a) }; },
  r => { const b = ri(r, 2, 9), n = ri(r, 2, 3); return { q: 'Solve log_x(' + b ** n + ') = ' + n + '.', ans: S(b) }; },
  (r, L) => { const b = pick(r, [2, 3, 5]), a = ri(r, 2, 6), x = ri(r, 2, L); return { q: 'Solve log_' + b + '(' + a + 'x) = log_' + b + '(' + a * x + ').', ans: S(x) }; }] },
'natural logs': { n: 8, drill: [
  (r, L) => { const k = nz(r, -L, L); return { q: 'Evaluate ln(e^' + (k < 0 ? '(' + k + ')' : k) + ').', ans: S(k) }; },
  (r, L) => { const k = ri(r, 2, L + 6); return { q: 'Evaluate e^(ln ' + k + ').', ans: S(k) }; },
  (r, L) => { const a = ri(r, 2, 9), b = ri(r, 2, 9); return { q: 'ln ' + a + ' + ln ' + b + ' = ln(?). Which number goes in place of the question mark?', ans: S(a * b) }; },
  (r, L) => { const k = ri(r, 2, L + 3), a = ri(r, 2, 6); return { q: 'If ln x = ' + k + ', then x = e^n. What is n?', ans: S(k) }; },
  (r, L) => { const a = ri(r, 2, 6), b = ri(r, 2, L); return { q: 'Evaluate ' + a + ' * ln(e^' + b + ').', ans: S(a * b) }; }] },
'exponential equations': { n: 8, drill: [
  r => { const [b, m] = pick(r, roots), n = ri(r, 1, m); return { q: 'Solve ' + b + '^x = ' + b ** n + '.', ans: S(n) }; },
  r => { const [b, m] = pick(r, roots), n = ri(r, 1, m), a = ri(r, 1, 6); return { q: 'Solve ' + b + '^(x + ' + a + ') = ' + b ** n + '.', ans: S(n - a) }; },
  r => { const b = ri(r, 2, 7), a = ri(r, 2, 4), x = ri(r, 1, 5); return { q: 'Solve ' + b + '^(' + a + 'x) = ' + b + '^' + a * x + '.', ans: S(x) }; },
  r => { const [b, m] = pick(r, roots), n = ri(r, 1, m), a = ri(r, 2, 6); return { q: 'Solve ' + a + ' * ' + b + '^x = ' + a * b ** n + '.', ans: S(n) }; },
  r => { const b = ri(r, 2, 9); return { q: 'Solve ' + b + '^x = 1/' + b * b + '.', ans: '-2' }; }] },
'inverse functions': { n: 8, drill: [
  (r, L) => { const a = ri(r, 2, 6), b = nz(r, -L, L), y = ri(r, 1, L); return { q: 'f(x) = ' + a + 'x' + p(b) + '. Find f^-1(' + (a * y + b) + ').', ans: S(y) }; },
  (r, L) => { const a = ri(r, 1, L), b = ri(r, 1, L); return { q: 'f is a one-to-one function and f(' + a + ') = ' + b + '. What is f^-1(' + b + ')?', ans: S(a) }; },
  (r, L) => { const a = ri(r, 2, 6), b = ri(r, 1, L); return mc(r, 'What is the inverse of f(x) = ' + a + 'x + ' + b + '?', '(x - ' + b + ')/' + a, ['(x + ' + b + ')/' + a, a + 'x - ' + b, 'x/' + a + ' - ' + b]); },
  (r, L) => { const a = ri(r, 2, 6), y = ri(r, 1, L), b = ri(r, 1, L); return { q: 'f(x) = x/' + a + ' + ' + b + '. Find f^-1(' + (y + b) + ').', ans: S(a * y) }; }] },
'composition': { n: 8, drill: [
  (r, L) => { const a = ri(r, 2, 6), b = ri(r, 1, L), c = ri(r, 2, 5), x = ri(r, 1, 5); return { q: 'f(x) = ' + a + 'x + ' + b + ' and g(x) = ' + c + 'x. Find f(g(' + x + ')).', ans: S(a * c * x + b) }; },
  (r, L) => { const a = ri(r, 2, 6), b = ri(r, 1, L), c = ri(r, 2, 5), x = ri(r, 1, 5); return { q: 'f(x) = ' + a + 'x + ' + b + ' and g(x) = ' + c + 'x. Find g(f(' + x + ')).', ans: S(c * (a * x + b)) }; },
  (r, L) => { const b = nz(r, -L, L), x = ri(r, 1, 6); return { q: 'f(x) = x^2 and g(x) = x' + p(b) + '. Find f(g(' + x + ')).', ans: S((x + b) ** 2) }; },
  (r, L) => { const a = ri(r, 2, 6), b = ri(r, 1, L), c = ri(r, 1, L); return { q: 'f(x) = ' + a + 'x + ' + b + ' and g(x) = x + ' + c + '. What is the constant term of f(g(x))?', ans: S(a * c + b) }; }] },
'arithmetic sequences': { n: 8, drill: [
  (r, L) => { const a = ri(r, 1, L), d = ri(r, 2, L); return { q: 'What is the next term: ' + [0, 1, 2, 3].map(i => a + i * d).join(', ') + ', ...?', ans: S(a + 4 * d) }; },
  (r, L) => { const a = ri(r, 10, 40), d = ri(r, 2, L); return { q: 'What is the common difference of ' + [0, 1, 2, 3].map(i => a - i * d).join(', ') + ', ...?', ans: S(-d) }; },
  (r, L) => { const a = ri(r, 1, L), d = ri(r, 2, L), n = ri(r, 8, 20); return { q: 'An arithmetic sequence starts at ' + a + ' with common difference ' + d + '. What is term ' + n + '?', ans: S(a + (n - 1) * d) }; },
  (r, L) => { const a = ri(r, 1, L), d = ri(r, 2, L), n = ri(r, 5, 10); return { q: 'What is the sum of the first ' + n + ' terms of ' + [0, 1, 2].map(i => a + i * d).join(', ') + ', ...?', ans: S(n * (2 * a + (n - 1) * d) / 2) }; }] },
'geometric sequences': { n: 8, drill: [
  r => { const a = ri(r, 1, 6), q = ri(r, 2, 5); return { q: 'What is the next term: ' + [0, 1, 2].map(i => a * q ** i).join(', ') + ', ...?', ans: S(a * q ** 3) }; },
  r => { const a = ri(r, 1, 6), q = ri(r, 2, 6); return { q: 'What is the common ratio of ' + [0, 1, 2].map(i => a * q ** i).join(', ') + ', ...?', ans: S(q) }; },
  r => { const a = ri(r, 1, 6), q = ri(r, 2, 3), n = ri(r, 4, 7); return { q: 'A geometric sequence starts at ' + a + ' with common ratio ' + q + '. What is term ' + n + '?', ans: S(a * q ** (n - 1)) }; },
  r => { const a = ri(r, 1, 6), q = ri(r, 2, 3), n = ri(r, 3, 5); return { q: 'What is the sum of the first ' + n + ' terms of ' + [0, 1, 2].map(i => a * q ** i).join(', ') + ', ...?', ans: S(a * (q ** n - 1) / (q - 1)) }; }] },
'sequences and series': { n: 8, drill: [
  (r, L) => { const a = ri(r, 1, L), d = ri(r, 2, L), n = ri(r, 6, 15); return { q: 'An arithmetic sequence starts at ' + a + ' with common difference ' + d + '. What is term ' + n + '?', ans: S(a + (n - 1) * d) }; },
  r => { const a = ri(r, 1, 6), q = ri(r, 2, 3), n = ri(r, 4, 6); return { q: 'A geometric sequence starts at ' + a + ' with common ratio ' + q + '. What is term ' + n + '?', ans: S(a * q ** (n - 1)) }; },
  (r, L) => { const a = ri(r, 1, L), d = ri(r, 2, L), n = ri(r, 5, 10); return { q: 'What is the sum of the first ' + n + ' terms of the arithmetic sequence ' + [0, 1, 2].map(i => a + i * d).join(', ') + ', ...?', ans: S(n * (2 * a + (n - 1) * d) / 2) }; },
  r => { const q = ri(r, 2, 5), a = (q - 1) * ri(r, 1, 5) * 2; return { q: 'What is the sum of the infinite geometric series with first term ' + a + ' and common ratio 1/' + q + '?', ans: fr(a * q, q - 1) }; },
  (r, L) => { const n = ri(r, 3, 6), k = ri(r, 1, 5); return { q: 'Evaluate the sum of (i + ' + k + ') for i = 1 to ' + n + '.', ans: S(n * (n + 1) / 2 + n * k) }; }] },
'ellipses': { n: 6, drill: [
  r => { const b = ri(r, 2, 6), a = b + ri(r, 1, 5); return { q: 'For x^2/' + a * a + ' + y^2/' + b * b + ' = 1, how long is the major axis?', ans: S(2 * a) }; },
  r => { const b = ri(r, 2, 6), a = b + ri(r, 1, 5); return { q: 'For x^2/' + b * b + ' + y^2/' + a * a + ' = 1, how long is the minor axis?', ans: S(2 * b) }; },
  r => { const [b, c, a] = pick(r, TR); return { q: 'For x^2/' + a * a + ' + y^2/' + b * b + ' = 1, how far is each focus from the center?', ans: S(c) }; },
  (r, L) => { const h = ri(r, 1, L), k = ri(r, 1, L), b = ri(r, 2, 4), a = b + ri(r, 1, 4); return { q: 'What is the x-coordinate of the center of (x - ' + h + ')^2/' + a * a + ' + (y + ' + k + ')^2/' + b * b + ' = 1?', ans: S(h) }; }] },
'hyperbolas': { n: 6, drill: [
  r => { const [a, b, c] = pick(r, TR); return { q: 'For x^2/' + a * a + ' - y^2/' + b * b + ' = 1, how far is each focus from the center?', ans: S(c) }; },
  r => { const a = ri(r, 2, 9), b = ri(r, 2, 9); return { q: 'For x^2/' + a * a + ' - y^2/' + b * b + ' = 1, what is the x-coordinate of the right vertex?', ans: S(a) }; },
  r => { const a = ri(r, 2, 9), b = ri(r, 2, 9); return { q: 'For x^2/' + a * a + ' - y^2/' + b * b + ' = 1, what is the slope of the rising asymptote?', ans: fr(b, a) }; },
  r => { const a = ri(r, 2, 9), b = ri(r, 2, 9), x = r() < 0.5; return mc(r, 'Which way does ' + (x ? 'x^2/' + a * a + ' - y^2/' + b * b : 'y^2/' + a * a + ' - x^2/' + b * b) + ' = 1 open?', x ? 'Left and right' : 'Up and down', [x ? 'Up and down' : 'Left and right', 'Up only', 'It is a closed curve']); }] },
'direct variation': { n: 8, drill: [
  (r, L) => { const k = ri(r, 2, L), x = ri(r, 2, L); return { q: 'y varies directly with x, and y = ' + k * x + ' when x = ' + x + '. What is the constant of variation?', ans: S(k) }; },
  (r, L) => { const k = ri(r, 2, L), x = ri(r, 2, L), z = x + ri(r, 1, 6); return { q: 'y varies directly with x, and y = ' + k * x + ' when x = ' + x + '. Find y when x = ' + z + '.', ans: S(k * z) }; },
  (r, L) => { const k = ri(r, 2, L), x = ri(r, 2, L), z = x + ri(r, 1, 6); return { q: 'y varies directly with x, and y = ' + k * x + ' when x = ' + x + '. Find x when y = ' + k * z + '.', ans: S(z) }; },
  (r, L) => { const p1 = ri(r, 2, L), n = ri(r, 2, 6), m = n + ri(r, 1, 6); return { q: 'The cost varies directly with the number of tickets. ' + n + ' tickets cost $' + n * p1 + '. How many dollars do ' + m + ' tickets cost?', ans: S(m * p1) }; }] },
'inverse variation': { n: 8, drill: [
  (r, L) => { const x = ri(r, 2, L), y = ri(r, 2, L); return { q: 'y varies inversely with x, and y = ' + y + ' when x = ' + x + '. What is the constant of variation?', ans: S(x * y) }; },
  (r, L) => { const x = ri(r, 2, 6), y = ri(r, 2, L), m = ri(r, 2, 4); return { q: 'y varies inversely with x, and y = ' + y * m + ' when x = ' + x + '. Find y when x = ' + x * m + '.', ans: S(y) }; },
  (r, L) => { const x = ri(r, 2, L), m = ri(r, 2, 4), y = ri(r, 2, 6); return { q: 'y varies inversely with x, and y = ' + y + ' when x = ' + x * m + '. Find x when y = ' + y * m + '.', ans: S(x) }; },
  r => { const w = ri(r, 2, 6), h = ri(r, 2, 8), m = ri(r, 2, 3); return { q: 'The time for a job varies inversely with the number of workers. ' + w + ' workers need ' + h * m + ' hours. How many hours do ' + w * m + ' workers need?', ans: S(h) }; }] },
'distance rate time': { n: 8, drill: [
  (r, L) => { const v = ri(r, 4, 14) * 5, h = ri(r, 2, 6); return { q: 'A car drives ' + v + ' miles per hour for ' + h + ' hours. How many miles does it go?', ans: S(v * h) }; },
  (r, L) => { const v = ri(r, 4, 14) * 5, h = ri(r, 2, 6); return { q: 'A train goes ' + v * h + ' miles in ' + h + ' hours. What is its speed in miles per hour?', ans: S(v) }; },
  (r, L) => { const v = ri(r, 4, 14) * 5, h = ri(r, 2, 8); return { q: 'How many hours does it take to go ' + v * h + ' miles at ' + v + ' miles per hour?', ans: S(h) }; },
  (r, L) => { const a = ri(r, 4, 12) * 5, b = ri(r, 4, 12) * 5, h = ri(r, 2, 5); return { q: 'Two cars leave the same place in opposite directions at ' + a + ' and ' + b + ' miles per hour. How many miles apart are they after ' + h + ' hours?', ans: S((a + b) * h) }; },
  (r, L) => { const b = ri(r, 4, 9) * 5, d = pick(r, [5, 10, 15, 20]), h = ri(r, 2, 5), head = d * h; return { q: 'A bus is ' + head + ' miles ahead and goes ' + b + ' miles per hour. A car follows at ' + (b + d) + ' miles per hour. How many hours until the car catches up?', ans: S(h) }; }] },
'mixtures': { n: 5, drill: [
  r => { const c = pick(r, [10, 20, 25, 30, 40, 50]), v = ri(r, 1, 6) * 20; return { q: 'How many mL of pure acid are in ' + v + ' mL of a ' + c + '% acid solution?', ans: S(c * v / 100) }; },
  r => { const a = pick(r, [10, 20, 30]), d = pick(r, [20, 40, 60]), v = ri(r, 1, 9); return { q: v + ' liters of a ' + a + '% solution are mixed with ' + v + ' liters of a ' + (a + d) + '% solution. What percent is the mixture?', ans: S(a + d / 2) }; },
  r => { const c = pick(r, [20, 30, 40, 50, 60]), v = ri(r, 1, 9); return { q: v + ' liters of water are added to ' + v + ' liters of a ' + c + '% salt solution. What percent salt is the mixture?', ans: S(c / 2) }; },
  r => { const a = ri(r, 2, 6), d = pick(r, [2, 4, 6]), n = ri(r, 1, 6); return { q: 'Nuts at $' + a + ' per pound and nuts at $' + (a + d) + ' per pound make ' + 2 * n + ' pounds of a mix worth $' + (a + d / 2) + ' per pound. How many pounds of the cheaper nuts are in it?', ans: S(n) }; },
  r => { const n = ri(r, 2, 9), d = ri(r, 2, 9); return { q: 'A jar has ' + (n + d) + ' coins, all nickels (5 cents) and dimes (10 cents), worth ' + (5 * n + 10 * d) + ' cents. How many dimes are there?', ans: S(d) }; }] },
'determinants': { n: 8, drill: [
  (r, L) => { const [a, b, c, d] = [0, 0, 0, 0].map(() => ri(r, 1, L)); return { q: 'What is the determinant of [[' + a + ', ' + b + '], [' + c + ', ' + d + ']]?', ans: S(a * d - b * c) }; },
  (r, L) => { const [a, b, c, d] = [0, 0, 0, 0].map(() => nz(r, -5, 5)); return { q: 'What is the determinant of [[' + a + ', ' + b + '], [' + c + ', ' + d + ']]?', ans: S(a * d - b * c) }; },
  (r, L) => { const a = ri(r, 1, 6), b = ri(r, 1, 6), k = ri(r, 2, 5); return { q: '[[' + a + ', ' + b + '], [' + k * a + ', x]] has determinant 0. What is x?', ans: S(k * b) }; },
  (r, L) => { const a = ri(r, 1, 5), b = ri(r, 1, 5), c = ri(r, 1, 5), x = ri(r, 1, 9), y = ri(r, 1, 9), z = ri(r, 1, 9); return { q: 'What is the determinant of [[' + a + ', ' + x + ', ' + y + '], [0, ' + b + ', ' + z + '], [0, 0, ' + c + ']]?', ans: S(a * b * c) }; }] },
'real numbers': { n: 10, drill: [
  r => { const n = pick(r, [2, 3, 5, 6, 7, 8, 10, 11]), k = ri(r, 2, 9); return mc(r, 'Which number is irrational?', '√' + n, ['√' + k * k, '-' + ri(r, 1, 9), pick(r, ['0.75', '0.5', '1.25', '3.14'])]); },
  r => { const k = ri(r, 2, 12), n = pick(r, [2, 3, 5, 6, 7, 10]); return mc(r, 'Which number is rational?', '√' + k * k, ['√' + n, 'π', '√' + pick(r, [11, 13, 14, 15])]); },
  r => { const n = ri(r, 1, 20); return mc(r, 'Which number is an integer but not a whole number?', '-' + n, [S(n), '0', '1/' + (n + 1)]); },
  r => { const n = pick(r, [2, 3, 5, 6, 7, 8, 10, 11, 12, 13, 14, 15, 17, 19, 20, 22, 24, 26, 30]); return { q: '√' + n + ' lies between two whole numbers in a row. What is the smaller one?', ans: S(Math.floor(Math.sqrt(n))) }; },
  r => { const n = ri(r, 1, 9), d = ri(r, 2, 9), k = pick(r, ['rational', 'irr', 'int']); return k === 'int' ? mc(r, 'What is the smallest group that -' + n + ' belongs to?', 'Integers', ['Whole numbers', 'Rational numbers', 'Irrational numbers']) : k === 'irr' ? mc(r, 'Which group does √' + pick(r, [2, 3, 5, 6, 7]) + ' belong to?', 'Irrational numbers', ['Rational numbers', 'Integers', 'Whole numbers']) : mc(r, 'What is the smallest group that ' + (n * d + 1) + '/' + d + ' belongs to?', 'Rational numbers', ['Integers', 'Whole numbers', 'Irrational numbers']); }] }
  };
  return Object.entries(M).map(([name, m]) => ({ focus: name, re: new RegExp('^focus: ' + name + '$'), n: m.n, drill: m.drill, word: null, info: null }));
};
