#!/usr/bin/env node
// Calculus topics must get calculus content, not the content of an easier topic that shares a word with them.
//  1. description, practice and vocabulary for the topics that used to be wrong, in several plan names
//  2. topics that were right before stay exactly the same
//  3. every generated answer is worked out a second way here: the question TEXT is parsed and solved numerically
//  4. practice already started keeps its own questions and marks; saved cards and time are untouched
// Run: NODE_PATH=$(npm root -g) node tests/calculus.e2e.js [index.html]
const { chromium } = require('playwright'); const path = require('path');

/* ---------- second method: parse and solve numerically ---------- */
// Small expression reader: + - * / ^, implied multiplication, sqrt, sin, cos, tan, ln, e, pi, "sin^2 x".
function compile(src) {
  const tk = src.match(/\d+(?:\.\d+)?|sqrt|sin|cos|tan|ln|pi|[a-z]|[-+*\/^()]/g) || []; let i = 0;
  if (tk.join('') !== src.replace(/\s+/g, '')) throw new Error('cannot read: ' + src);
  const FN = { sqrt: Math.sqrt, sin: Math.sin, cos: Math.cos, tan: Math.tan, ln: Math.log };
  const add = () => { let a = mul(); while (tk[i] === '+' || tk[i] === '-') { const o = tk[i++], l = a, b = mul(); a = o === '+' ? v => l(v) + b(v) : v => l(v) - b(v); } return a; };
  const mul = () => { let a = neg(); for (;;) { if (tk[i] === '*' || tk[i] === '/') { const o = tk[i++], l = a, b = neg(); a = o === '*' ? v => l(v) * b(v) : v => l(v) / b(v); } else if (i < tk.length && !/^[-+)]$/.test(tk[i])) { const l = a, b = pow(); a = v => l(v) * b(v); } else return a; } };
  const neg = () => { if (tk[i] === '-') { i++; const a = neg(); return v => -a(v); } return pow(); };
  const pow = () => { const b = atom(); if (tk[i] === '^') { i++; const e = neg1(); return v => Math.pow(b(v), e(v)); } return b; };
  const neg1 = () => { if (tk[i] === '-') { i++; const a = atom(); return v => -a(v); } return atom(); };
  const atom = () => {
    const t = tk[i++];
    if (t === '(') { const a = add(); if (tk[i++] !== ')') throw new Error('bracket: ' + src); return a; }
    if (FN[t]) { let p = null; if (tk[i] === '^') { i++; p = Number(tk[i++]); } let arg; if (tk[i] === '(') arg = atom(); else { const c = /^\d/.test(tk[i]) ? Number(tk[i++]) : 1, n = tk[i++]; arg = v => c * v[n]; } return v => { const y = FN[t](arg(v)); return p == null ? y : Math.pow(y, p); }; }
    if (t === 'e') return () => Math.E; if (t === 'pi') return () => Math.PI;
    if (/^\d/.test(t)) return () => Number(t);
    if (/^[a-z]$/.test(t)) return v => { if (!(t in v)) throw new Error('unknown ' + t + ' in ' + src); return v[t]; };
    throw new Error('token ' + t + ' in ' + src);
  };
  const f = add(); if (i !== tk.length) throw new Error('left over in ' + src); return f;
}
const val = s => compile(s)({});
const fn = (s, v = 'x') => { const f = compile(s); return x => f({ [v]: x }); };
// x = a + (b-a)(3u^2 - 2u^3) removes square-root trouble at the ends; midpoint rule never touches the ends
const integ = (f, a, b, n = 20000) => { let s = 0; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; s += f(a + (b - a) * (3 * u * u - 2 * u * u * u)) * 6 * u * (1 - u); } return s * (b - a) / n; };
const d1 = (f, x, h = 1e-3) => (-f(x + 2 * h) + 8 * f(x + h) - 8 * f(x - h) + f(x - 2 * h)) / (12 * h);
const d2 = (f, x, h = 1e-2) => (-f(x + 2 * h) + 16 * f(x + h) - 30 * f(x) + 16 * f(x - h) - f(x - 2 * h)) / (12 * h * h);
const d3 = (f, x, h = 1e-2) => (f(x - 3 * h) - 8 * f(x - 2 * h) + 13 * f(x - h) - 13 * f(x + h) + 8 * f(x + 2 * h) - f(x + 3 * h)) / (8 * h * h * h);
const dn = (f, n) => n === 0 ? f(0) : n === 1 ? d1(f, 0) : n === 2 ? d2(f, 0) : d3(f, 0);
const N = Number, PI = Math.PI, fact = n => n < 2 ? 1 : n * fact(n - 1);
const series = (g, from, n = 4000) => { let s = 0; for (let i = from; i < n; i++) s += g(i); return s; };
// partial fractions: the number over (x + a) to the first power is the limit of (x + a)F(x) at x = -a
const residue = (F, at) => (F(at + 1e-5) * 1e-5 + F(at - 1e-5) * -1e-5) / 2;
// smallest distance from the centre where the terms stop shrinking
const radius = (term) => { let lo = 0, hi = 100; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (term(m, 401) < term(m, 400)) lo = m; else hi = m; } return lo; };

// For each topic: [question pattern, solver]. A question that fits no pattern of its own topic is a failure.
const INT = [/^Evaluate the integral from (\S+) to (\S+) of (.+) dx\.$/, m => integ(fn(m[3]), val(m[1]), val(m[2]))];
const INTPI = [/^The integral from (\S+) to (\S+) of (.+) dx equals pi times what number\?$/, m => integ(fn(m[3]), val(m[1]), val(m[2])) / PI];
const SLOPE = [/^f\(x\) = (.+)\. Find f'\((.+)\)\.$/, m => d1(fn(m[1]), val(m[2]))];
const SOLVE = {
  trigint: [INT, INTPI,
    [/velocity v\(t\) = (.+) meters per second\. How far does it travel from t = 0 to t = (\S+)\?/, m => integ(fn(m[1], 't'), 0, val(m[2]))],
    [/current is i\(t\) = (.+) amps\. The charge that passes from t = 0 to t = pi is pi times what number\?/, m => integ(fn(m[1], 't'), 0, PI) / PI]],
  trigsub: [INT, INTPI,
    [/^To simplify sqrt\((\d+) - x\^2\), substitute x = c sin\(u\)\. What positive number is c\?/, m => Math.sqrt(N(m[1]))],
    [/^To simplify sqrt\(x\^2 \+ (\d+)\), substitute x = c tan\(u\)\. What positive number is c\?/, m => Math.sqrt(N(m[1]))],
    [/window lies under y = (.+) from x = (\S+) to x = (\S+)\. Its area is pi times what number\?/, m => integ(fn(m[1]), N(m[2]), N(m[3])) / PI],
    [/garden bed lies under y = (.+) from x = 0 to x = (\d+)\. Its area is pi times what number\?/, m => integ(fn(m[1]), 0, N(m[2])) / PI]],
  trigder: [SLOPE,
    [/position is s\(t\) = (.+) centimeters\. What is its velocity at t = (\S+)\?/, m => d1(fn(m[1], 't'), val(m[2]))],
    [/height is h\(t\) = (.+) feet\. How fast is the height changing at t = (\S+)\?/, m => d1(fn(m[1], 't'), val(m[2]))]],
  partfrac: [
    [/^Write (.+) as A\/\(x \+ (\d+)\) \+ B\/\(x \+ (\d+)\)\. Find ([AB])\.$/, m => residue(fn(m[1]), -N(m[4] === 'A' ? m[2] : m[3]))],
    [/^Write (.+) as A\/\(x \+ (\d+)\) \+ B\/\(x \+ \d+\)\^2\. Find B\.$/, m => { const F = fn(m[1]), a = -N(m[2]), h = 1e-5; return (F(a + h) + F(a - h)) / 2 * h * h; }],
    [/simplified by writing (.+) as A\/x \+ B\/\(x \+ \d+\)\. What is A\?/, m => residue(fn(m[1]), 0)],
    [/growth model uses (.+), which splits into A\/x \+ B\/\((\d+) - x\)\. What is B\?/, m => -residue(fn(m[1]), N(m[2]))]],
  volume: [
    [/^The region under y = (.+) from x = 0 to x = (\d+) is rotated about the x-axis\. The volume is pi times what number\?/, m => integ(x => fn(m[1])(x) ** 2, 0, N(m[2]), 2000)],
    [/^The region between y = (\d+) and y = (\d+) from x = 0 to x = (\d+) is rotated about the x-axis\. The volume is pi times what number\?/, m => integ(() => N(m[1]) ** 2 - N(m[2]) ** 2, 0, N(m[3]), 2000)],
    [/^The region under y = (.+) from x = 0 to x = (\d+) is rotated about the y-axis\. Using shells, the volume is pi times what number\?/, m => integ(x => 2 * x * fn(m[1])(x), 0, N(m[2]), 2000)],
    [/cross-sections? at height x has area (.+) square meters, for x from 0 to (\d+)\. What is its volume/, m => integ(fn(m[1]), 0, N(m[2]), 2000)],
    [/cross-sections are squares with side (.+), for x from 0 to (\d+)\. Find the volume/, m => integ(x => fn(m[1])(x) ** 2, 0, N(m[2]), 2000)],
    [/bowl is made by rotating y = (.+), from x = 0 to x = (\d+), about the x-axis\. Its volume is pi times what number\?/, m => integ(x => fn(m[1])(x) ** 2, 0, N(m[2]), 2000)]],
  areabetween: [
    [/^Find the area between y = (.+) and y = (.+) from x = (\S+) to x = (\S+)\.$/, m => integ(x => Math.abs(fn(m[1])(x) - fn(m[2])(x)), val(m[3]), val(m[4]), 4000)],
    [/^Find the area enclosed by y = (\d+)x and y = x\^2\.$/, m => integ(x => N(m[1]) * x - x * x, 0, N(m[1]))],
    [/^Find the area enclosed by y = (\d+) and y = x\^2\.$/, m => integ(x => N(m[1]) - x * x, -Math.sqrt(m[1]), Math.sqrt(m[1]))],
    [/velocity (.+) and car B has velocity (.+), in meters per second\. How many meters ahead is car A after (\d+) seconds\?/, m => integ(t => fn(m[1], 't')(t) - fn(m[2], 't')(t), 0, N(m[3]))],
    [/Money comes in at (.+) dollars per day and goes out at (.+) dollars per day\. What is the total profit from t = 0 to t = (\d+)\?/, m => integ(t => fn(m[1], 't')(t) - fn(m[2], 't')(t), 0, N(m[3]))]],
  surfrev: [
    [/y = (.+) from x = (\S+) to x = (\S+) (?:is rotated|, rotated) about the x-axis.* pi times what number\?/, m => { const f = fn(m[1]), a = val(m[2]), b = val(m[3]); return integ(x => 2 * f(x) * Math.sqrt(1 + d1(f, x, 1e-4 * Math.min(1, x - a, b - x)) ** 2), a, b, 4000); }],
    [/lamp shade is made by rotating a straight segment of length (\d+) whose ends are (\d+) and (\d+) from the axis/, m => integ(s => 2 * (N(m[2]) + (N(m[3]) - N(m[2])) * s / N(m[1])), 0, N(m[1]))]],
  power: [
    [/^Find the radius of convergence of the sum of (.+)\.$/, m => { const f = compile(m[1]); const c = /\(x - (\d+)\)/.exec(m[1]); return radius((t, n) => Math.abs(f({ x: (c ? N(c[1]) : 0) + t, n: n / 4 }))); }],
    [/^The sum of (.+) converges on an open interval\. What is its (left|right) endpoint\?$/, m => { const f = compile(m[1]), c = N(/\(x - (\d+)\)/.exec(m[1])[1]); const R = radius((t, n) => Math.abs(f({ x: c + t, n: n / 4 }))); return m[2] === 'left' ? c - R : c + R; }],
    [/^Write 1\/\(1 - (\d*)x\) as a power series\. What is the coefficient of x\^(\d)\?$/, m => { const f = x => 1 / (1 - N(m[1] || 1) * x); return [null, d1(f, 0, 1e-4), d2(f, 0, 1e-3) / 2, d3(f, 0, 1e-3) / 6][m[2]]; }],
    [/adds (.+) for n = 0, 1, 2, \.\.\. at x = (\S+)\. What is the total\?/, m => { const f = compile(m[1]), x = val(m[2]); return series(n => f({ x, n }), 0, 300); }],
    [/ratio test on a power series gives the limit \|x - (\d+)\|\/(\d+)\. What is the (largest|smallest) endpoint/, m => N(m[1]) + (m[3] === 'largest' ? 1 : -1) * N(m[2])]],
  altern: [
    [/^Find the sum of \(-1\)\^n (.+) for n = 0, 1, 2, \.\.\.$/, m => { const f = compile(m[1]); return series(n => (n % 2 ? -1 : 1) * f({ n }), 0, 300); }],
    [/^Add the first (\d) terms of the alternating series (\d+) - (\d+)\/2 \+ \3\/3 - \3\/4 \+ \.\.\.$/, m => { let s = 0; for (let n = 1; n <= N(m[1]); n++) s += (n % 2 ? 1 : -1) * N(m[2]) / n; return s; }],
    [/stop the alternating series with terms (.+) \(n = 1, 2, 3, \.\.\.\) after (\d+) terms/, m => compile(m[1])({ n: N(m[2]) + 1 })],
    [/^Classify the alternating series with terms \(-1\)\^n (.+), n = 1, 2, 3, \.\.\. Enter 2/, m => { const f = compile(m[1]); if (!(f({ n: 1e8 }) < 1e-2)) return 0; const a = x => f({ n: x }); return integ(u => a(Math.exp(u)) * Math.exp(u), 20, 30, 2000) < 1 ? 2 : 1; }],
    [/step of (\d+) feet forward, then half as far back, then half of that forward, and so on forever/, m => series(n => N(m[1]) * Math.pow(-0.5, n), 0, 200)],
    [/guaranteed error of at most 1\/(\d+) for the alternating series with terms 1\/n \(n = 1, 2, 3, \.\.\.\)\. What is the smallest number of terms/, m => { let n = 1; while (1 / (n + 1) > 1 / N(m[1]) + 1e-12) n++; return n; }]],
  taylor: [
    [/^Find the coefficient of x\^(\d) in the Maclaurin series of (.+)\.$/, m => dn(fn(m[2]), N(m[1])) / fact(N(m[1]))],
    [/^f\(0\) = (\d+), f'\(0\) = (\d+) and f''\(0\) = (\d+)\. Use the degree 2 Maclaurin polynomial to estimate f\((\d+)\)\.$/, m => { let y = N(m[1]), v = N(m[2]); const n = 20000, h = N(m[4]) / n, a = N(m[3]); for (let i = 0; i < n; i++) { y += v * h + a * h * h / 2; v += a * h; } return y; }],
    [/degree 2 Maclaurin polynomial of e\^x at x = (\S+)\. What/, m => { const x = val(m[1]), f = Math.exp; return f(0) + d1(f, 0) * x + d2(f, 0) * x * x / 2; }],
    [/is at (\d+) meters, moving at (\d+) meters per second and speeding up at (\d+) meters per second squared\. Use a degree 2 Taylor polynomial to estimate its position after (\d+) seconds/, m => { const a = N(m[3]), v = N(m[2]); return N(m[1]) + integ(t => v + a * t, 0, N(m[4])); }]],
  logder: [SLOPE,
    [/^f\(x\) = log_(\d+)\(x\)\. Then f'\((\d+)\) is 1\/ln\(\1\) times what number\?$/, m => d1(x => Math.log(x) / Math.log(N(m[1])), N(m[2])) * Math.log(N(m[1]))],
    [/score is S\(t\) = (.+) after t weeks\. How fast is it rising, in points per week, at t = (\d+)\?/, m => d1(fn(m[1], 't'), N(m[2]))],
    [/cost is C\(x\) = (.+) thousand dollars for x units\. What is the marginal cost C'\(x\) at x = (\d+)\?/, m => d1(fn(m[1]), N(m[2]))]],
  expder: [SLOPE,
    [/has P\(t\) = (.+) cells after t hours\. How fast is it growing, in cells per hour, at t = 0\?/, m => d1(fn(m[1], 't'), 0)],
    [/mass is M\(t\) = (.+) grams\. What is M'\(0\)\?/, m => d1(fn(m[1], 't'), 0)]],
  linapp: [
    [/^Use the tangent line to (?:y|f\(x\)) = (.+) at x = (\d+) to estimate (?:its value|f) at x = (\S+)\.$/, m => { const f = fn(m[1]), a = N(m[2]); return f(a) + d1(f, a) * (N(m[3]) - a); }],
    [/^f\((\d+)\) = (\d+) and f'\(\1\) = (\d+)\. Use linear approximation to estimate f\((\S+)\)\.$/, m => N(m[2]) + N(m[3]) * (N(m[4]) - N(m[1]))],
    [/^Find the differential dy for y = (.+) when x = (\d+) and dx = (\S+)\.$/, m => d1(fn(m[1]), N(m[2])) * N(m[3])],
    [/square tile has side (\d+) cm, measured with an error of up to (\S+) cm\. Use differentials to estimate the largest error in its area/, m => d1(x => x * x, N(m[1])) * N(m[2])],
    [/At noon a car is at mile marker (\d+) and moving at (\d+) miles per hour\. Use linear approximation to estimate its mile marker (\S+) hours later/, m => N(m[1]) + N(m[2]) * N(m[3])]],
  antider: [
    [/^F'\(x\) = (.+) and F\((\S+)\) = (\d+)\. Find F\((\S+)\)\.$/, m => N(m[3]) + integ(fn(m[1]), val(m[2]), val(m[4]))],
    [/^An antiderivative of (.+) is c x\^(\d+)\. What is c\?$/, m => integ(fn(m[1]), 0, 1)],
    [/velocity is v\(t\) = (.+) meters per second and it starts at position (\d+)\. What is its position at t = (\d+)\?/, m => N(m[2]) + integ(fn(m[1], 't'), 0, N(m[3]))],
    [/Water flows into a tank at (.+) liters per minute\. The tank starts with (\d+) liters\. How much does it hold after (\d+) minutes\?/, m => N(m[2]) + integ(fn(m[1], 't'), 0, N(m[3]))]],
  partial: [
    [/^f\(x, y\) = (.+)\. Find the partial derivative with respect to ([xy]) at \((\d+), (\d+)\)\.$/, m => { const f = compile(m[1]), x = N(m[3]), y = N(m[4]); return m[2] === 'x' ? d1(t => f({ x: t, y }), x) : d1(t => f({ x, y: t }), y); }],
    [/^f\(x, y\) = (.+)\. Find the mixed partial derivative f_xy at \((\d+), (\d+)\)\.$/, m => { const f = compile(m[1]); return d1(y => d1(x => f({ x, y }), N(m[2]), 0.1), N(m[3]), 0.1); }],
    [/Cost is C\(x, y\) = (.+) dollars for x chairs and y tables\. At \((\d+), (\d+)\), how fast does cost rise as x increases/, m => { const f = compile(m[1]); return d1(x => f({ x, y: N(m[3]) }), N(m[2])); }],
    [/temperature of a plate is T\(x, y\) = (.+) degrees\. At \((\d+), (\d+)\), how fast does it change in the y direction/, m => { const f = compile(m[1]); return d1(y => f({ x: N(m[2]), y }), N(m[3])); }]],
};

/* ---------- the topics ---------- */
const WRONG = [['Trigonometric integrals', 'trigint'], ['Trigonometric substitution', 'trigsub'], ['Derivatives of trigonometric functions', 'trigder'], ['Partial fractions', 'partfrac'], ['Volumes', 'volume'], ['Areas between curves', 'areabetween'], ['Area of a surface of revolution', 'surfrev'], ['Power series', 'power'], ['Alternating series', 'altern'], ['Taylor and Maclaurin series', 'taylor'], ['Derivatives of logarithmic functions', 'logder'], ['Linear approximation', 'linapp'], ['Antiderivatives', 'antider'], ['Partial derivatives', 'partial']];
// the same topics as the app's own topic list and other textbooks name them
const ALSO = [['Trig substitution', 'trigsub'], ['Integration by partial fractions', 'partfrac'], ['Partial fraction decomposition', 'partfrac'], ['Volumes of revolution', 'volume'], ['Volumes by cylindrical shells', 'volume'], ['Area between curves', 'areabetween'], ['Arc length and surface area of revolution', 'surfrev'], ['Power series, Taylor and Maclaurin series', 'taylor'], ['Taylor polynomials', 'taylor'], ['Alternating series, absolute and conditional convergence', 'altern'], ['Derivatives of exponential and logarithmic functions', 'logder'], ['Derivatives of exponential functions', 'expder'], ['Tangent lines and linear approximation', 'linapp'], ['Differentials and linearization', 'linapp'], ['Antiderivatives and indefinite integrals', 'antider'], ['Partial derivatives and gradients', 'partial'], ['Section 7.4: Partial fractions', 'partfrac'], ['Derivatives of trig functions', 'trigder']];
const PLANS = ['MAC 2312 Calculus II', 'Calculus 1', 'Math'];
// [plan, topic, description starts, a pattern of the library entry] exactly as on main before this change
const SAME = [['MAC 2312 Calculus II', 'Limits', 'The value a function approaches', 'limit', 'Limit'], ['Calculus 1', 'Derivatives', 'How fast a function changes', 'difference quotient|derivative|rate of change|slope', 'Derivative'],
  ['MAC 2312 Calculus II', 'Integration by parts', null, 'integration by parts', null], ['MAC 2312 Calculus II', 'Improper integrals', null, 'improper integrals?', null], ['Calculus 1', 'Chain rule', null, 'chain rule', null], ['Calculus 1', 'Related rates', null, 'related rates', null],
  ['Algebra', 'Rational expressions', 'Fractions with polynomials', '^rational expression practice$', null], ['Algebra', 'Adding fractions', 'Work with fractions', 'rational|fraction', null], ['Geometry', 'Volumes', 'Area, perimeter', 'area|volume|surface|perimeter|geometry', null], ['Math', 'Volumes', 'Area, perimeter', 'area|volume|surface|perimeter|geometry', null], ['Pre-Calculus', 'Volumes', 'Area, perimeter', 'area|volume|surface|perimeter|geometry', null],
  ['Geometry', 'Surface area', 'Area, perimeter', 'area|volume|surface|perimeter|geometry', null], ['Trigonometry', 'Trigonometric functions', 'Relates angles', 'trig|unit circle|\\bsine\\b|cosine|\\bangles?\\b', 'Sine'], ['Algebra', 'Powers and exponents', 'Rules for multiplying', 'exponent|power|radical', 'Exponent'], ['Algebra', 'Logarithms', 'Logarithms undo', '\\blogs?\\b|logarithm|\\bln\\b', 'Logarithm'], ['Algebra', 'Linear equations', null, 'two-step|multi-step equations', null]];

(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext(); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + path.resolve(process.argv[2] || 'index.html') + '?flag=miniTests:off');
  let pass = 0, fail = 0; const ok = (n, c, d) => { if (c) { pass++; console.log('PASS ' + n); } else { fail++; console.log('FAIL ' + n + (d ? '  [' + String(d).slice(0, 400) + ']' : '')); } };
  const num = s => { const x = /^(-?[\d.]+)(?:\/(\d+))?$/.exec(s); return x ? N(x[1]) / N(x[2] || 1) : NaN; };
  const solve = (key, q) => { for (const [re, f] of SOLVE[key]) { const m = re.exec(q); if (m) return f(m); } return null; };
  const look = (plan, topic) => p.evaluate(([name, t]) => {
    const s = { id: 'x', name, topics: [t], difficulty: 'Moderate' }; const i = infoFor(t, s), k = kbFor(s, t); const qs = [];
    for (let set = 0; set < 6; set++) qs.push(...questionsFor({ topic: t, id: 'x', practiceSet: set }, s).filter(q => q.kind === 'text').map(q => [q.q, q.ans]));
    return { desc: i && i.desc, mod: i && i.module, key: i && i.key, qs, vocab: k && k.t[0][0], cat: (c => c && c.re.source)(materialOf(s, t).cat) };
  }, [plan, topic]);

  for (const [t, key] of WRONG.concat(ALSO)) {
    const bad = [];
    for (const plan of PLANS) {
      if (t === 'Volumes' && plan === 'Math') continue; // also a geometry topic: see SAME
      const r = await look(plan, t);
      if (r.mod !== 'Calculus' || !r.desc || !(r.key || []).length) bad.push(plan + ' description: ' + r.desc);
      const off = r.qs.filter(q => solve(key, q[0]) === null); if (!r.qs.length || off.length) bad.push(plan + ' practice: ' + (off[0] || 'none'));
      if (r.vocab) bad.push(plan + ' vocabulary: ' + r.vocab);
    }
    ok(t + ': calculus description and practice, no borrowed vocabulary', !bad.length, bad.join(' | '));
  }
  for (const [plan, t, desc, cat, term] of SAME) {
    const r = await look(plan, t);
    ok(`${t} in ${plan} is unchanged`, (desc ? String(r.desc).startsWith(desc) : r.desc === null) && r.cat === cat && (r.vocab || null) === term && r.qs.length > 0, JSON.stringify([r.desc, r.cat, r.vocab]));
  }
  ok('a non-math plan never gets the calculus entries', (await p.evaluate(() => ['Power series', 'Partial fractions', 'Volumes'].filter(t => questionsFor({ topic: t, id: 'x' }, { name: 'World History', topics: [] }).length || infoFor(t, { name: 'World History', topics: [] })))).length === 0);

  // every generator, many seeds: the stored answer equals the one solved from the text
  const all = await p.evaluate(list => list.map(([t, key]) => {
    const c = topicCat(t, { name: 'Calculus II', topics: [] }); const out = [];
    ['drill', 'word'].forEach(k => (c[k] || []).forEach((g, gi) => { for (const L of [5, 9, 12]) for (let i = 0; i < 25; i++) { const q = g(rng(key + k + gi + L + '/' + i), L); out.push([k + gi, q.q, q.ans]); } }));
    return { t, key, out, d: (c.drill || []).length, w: (c.word || []).length };
  }), WRONG.concat([['Derivatives of exponential functions', 'expder']]));
  for (const g of all) {
    const bad = [];
    for (const [id, q, a] of g.out) { let v; try { v = solve(g.key, q); } catch (e) { v = e.message; } if (v === null || typeof v === 'string' || !(Math.abs(v - num(a)) <= 1e-3 * Math.max(1, Math.abs(v)))) bad.push(`${id}: ${q} stored ${a}, solved ${v}`); }
    ok(`${g.t}: ${g.d} drills and ${g.w} word problems, every answer agrees with a numeric solution`, g.d >= 3 && g.w >= 2 && !bad.length, bad.length + ' bad: ' + bad[0]);
  }

  // saved work
  const saved = await p.evaluate(() => {
    const t = 'Partial fractions', s = { id: 'sv', name: 'Calculus II', topics: [t], difficulty: 'Moderate' }; const out = {};
    const txt = a => JSON.stringify(questionsFor(a, s).map(q => [q.q, q.ans])); const qs = a => questionsFor(a, s).filter(q => q.kind === 'text').map(q => q.q);
    const started = { id: 'b1', topic: t, started: true, correct: { 0: true } }, missed = { id: 'b1', topic: t, started: true, correct: {}, mMiss: { 1: true } }, fresh = { id: 'b1', topic: t, started: true, correct: {} };
    out.started = qs(started); out.missed = qs(missed); out.fresh = qs(fresh);
    const before = txt(fresh); fresh.correct[0] = true; fresh.qv = 1; out.stays = txt(fresh) === before;
    const kept = { id: 'n', type: 'Practice', topic: t }; keepProgress({ a: [Object.assign({ type: 'Practice' }, fresh)] }, { a: [kept] }); out.rebuilt = txt(kept) === before;
    return out;
  });
  ok('practice with answers from before keeps the questions those marks belong to', [saved.started, saved.missed].every(l => l.length && l.every(q => solve('partfrac', q) === null)), JSON.stringify(saved));
  ok('practice not answered yet gets the new questions', saved.fresh.length > 0 && saved.fresh.every(q => solve('partfrac', q) !== null));
  ok('answering a new question does not switch the set, also after the plan is rebuilt', saved.stays && saved.rebuilt, JSON.stringify(saved));

  // through the real screens: a saved plan with old cards, an old half-done practice block and recorded time
  const real = await p.evaluate(() => {
    const t = 'Trigonometric integrals', day = todayISO(); const mk = (id, o) => Object.assign({ id, type: 'Practice', topic: t, durationMin: 20, done: false, started: true, correct: {} }, o);
    const s = { id: 'cal1', name: 'Calculus II', topics: [t], difficulty: 'Moderate', materials: [], schedule: { [day]: [mk('old', { correct: { 0: true, 1: true }, actualSec: 600 }), mk('new')] }, cards: [{ id: 'c1', q: 'Sine', a: 'Opposite over hypotenuse', x: '', ex: '', t, auto: 1, src: 'library', key: (t + '|Sine').toLowerCase(), streak: 2, miss: 1 }] };
    state.subjects = [s]; state.currentSubjectId = s.id; save(); return JSON.parse(localStorage.studyHallDemo_v1).subjects[0].cards.length;
  }).catch(e => e.message);
  await p.reload();
  const after = await p.evaluate(() => {
    const s = state.subjects[0], l = Object.values(s.schedule)[0], o = l.find(a => a.id === 'old'), n = l.find(a => a.id === 'new');
    const r = { cards: s.cards.map(c => c.q + c.streak), old: o.correct, sec: o.actualSec };
    curSubject = () => s; const q = questionsFor(n, s); const d = document.createElement('div'); d.innerHTML = '<input id="qa-new-0"><span id="qf-new-0"></span>'; document.body.append(d); document.getElementById('qa-new-0').value = q[0].ans;
    checkQ('new', 0, 'text'); const n2 = Object.values(s.schedule)[0].find(a => a.id === 'new'); r.mark = n2.correct[0]; r.same = JSON.stringify(questionsFor(n2, s)) === JSON.stringify(q); r.q = q[0].q;
    newSet('old'); const o2 = Object.values(s.schedule)[0].find(a => a.id === 'old'); r.newSet = questionsFor(o2, s)[0].q; return r;
  });
  ok('a saved plan opens with its cards, marks and time, and gets no new wrong cards', real === 1 && after.cards.join() === 'Sine2' && after.old[0] && after.old[1] && after.sec === 600, JSON.stringify([real, after]));
  ok('a correct answer is marked and the questions stay put', after.mark === true && after.same && solve('trigint', after.q) !== null, JSON.stringify(after));
  ok('"New set" moves an old block to the calculus questions', solve('trigint', after.newSet) !== null, after.newSet);
  ok('no page errors', !errs.length, errs.join(' | '));
  console.log(`${pass} passed, ${fail} failed`);
  await b.close(); process.exit(fail ? 1 : 0);
})();
