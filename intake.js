/* StudyMeadow topic intake engine: turns typed topics, file text and link text into a reviewable topic list.
   Everything here is deterministic and runs in the browser ($0, no AI service). It never invents a topic: a topic is "from your material"
   only when its wording (or a known alias of it) really appears in the text, and the quote is kept as evidence.
   Pure functions only (no DOM), so tests/intake.test.js can load this file in Node. The screens live in intake-ui.js. */
(function (root) {
'use strict';

/* ---------------- Course and subject context ---------------- */
const KIND_RE = [['study', /study skills|test prep|exam prep|college prep|\b(sat|act|gre|gmat|lsat|mcat|psat)\b ?(prep|test|exam|review|practice|course|class)|^\s*(sat|act|gre|gmat|lsat|mcat|psat)\s*$/i], ['math', /math|algebra|geometry|calculus|calc\b|trig|statistic|precalc|pre-calc|arithmetic/i], ['biology', /bio|anatomy|life science|ecology|genetic|physiolog|neuro|pharmac|nursing|medic|health|immunolog|microb|nutrition|kinesiolog/i],
  ['chemistry', /chem/i], ['eng', /engineer|statics|dynamics|circuit|materials science|thermodynamic|fluid mechanics/i], ['physics', /physic|mechanics/i], ['art', /art history|\bart\b|music|theat|architecture/i], ['gov', /govern|civics|politic|\bgov\b|criminal justice|criminolog|constitutional law|legal studies|pre-?law|\bparalegal/i], ['history', /histor/i], ['english', /english|literature|\bap lang|\bap lit\b|writing|language arts|\bela\b/i], ['lang', /spanish|french|german|latin\b|mandarin|chinese|japanese|arabic|russian|italian|foreign language|\basl\b|linguistic/i],
  ['earth', /earth|geolog|astronom|environmental|meteorolog|oceanograph|climate/i], ['business', /accounting|marketing|management|business|finance|entrepreneur|\bmba\b|corporate|invest/i], ['econ', /econom/i], ['psych', /psycholog|sociolog|anthropolog/i], ['cs', /computer|programming|coding|\bcs\b|software|python|data structures/i],
  ['geog', /geograph/i], ['phil', /philosoph|ethic|logic|religio|theolog/i]];
function kindOf(txt) { const t = String(txt || ''); const k = KIND_RE.find(x => x[1].test(t)); return k ? k[0] : 'other'; }
/* typical course level: 1 pre-algebra, 2 Algebra I, 3 Algebra II / geometry, 4 precalculus, 5 calculus. 0 = unknown */
function courseLevel(txt) {
  const t = String(txt || '').toLowerCase();
  if (/calc(ulus)?\b|\bap calc|\bbc\b|\bab\b/.test(t)) return 5;
  if (/pre-?calc|trigonometry|college algebra|analysis/.test(t)) return 4;
  if (/algebra\s*(ii|2|two)\b|geometry|algebra\s*ii/.test(t)) return 3;
  if (/algebra\s*(i|1|one)\b|algebra$/.test(t) || /\balgebra\b/.test(t)) return 2;
  if (/pre-?algebra|middle school|grade [5-8]\b|general math/.test(t)) return 1;
  return 0;
}

/* ---------------- Knowledge graph (hand-written; prerequisite edges are judgement calls, listed in DECISIONS.md) ---------------- */
const NODES = []; const BY = {};
function N(id, name, kind, lv, mod, pre, re, o) { const n = Object.assign({ id, name, kind, lv, mod, pre: pre ? pre.split(' ') : [], re, w: 0 }, o || {}); NODES.push(n); BY[id] = n; }
/* Catalog format (one topic per line, "|" separated): id | Name | level | Module | prerequisite ids (space separated) | extra aliases (";" separated) | flags (w = weak word, min=N)
   The topic's own name is always an alias. Matching is whole-word, case-insensitive, ignores a trailing plural "s", and treats a space as space or hyphen.
   Catalog files live in catalog/ and call StudyHallIntake.addCatalog(kind, text). Subjects are separate files so a subject can be loaded on demand later. */
/* A pasted line such as "Nervous system" or "The family" has its leading "the" stripped before matching, so a wording written "the nervous system" would never match it. Also accept the wording without "the" when at least two words remain (so "the staff" does not become the bare word "staff"). */
function withoutThe(al) { return al.concat(al.filter(a => /^the\s+\S+\s+\S/i.test(a)).map(a => a.replace(/^the\s+/i, ''))).filter((a, i, A) => A.indexOf(a) === i); }
function aliasRe(a) {
  const e = String(a).trim().toLowerCase().replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&').replace(/['\u2019]/g, "['\u2019]?").replace(/\s+/g, '[\\s-]+');
  return e + (/[a-z)]$/.test(e) && !/s$/.test(e) ? 's?' : '');
}
function addCatalog(kind, text) {
  let added = 0;
  String(text).split('\n').forEach(line => {
    line = line.trim(); if (!line || line[0] === '#') return; const p = line.split('|').map(x => x.trim());
    if (p.length < 5) throw new Error('catalog line needs 5+ fields: ' + line);
    let al = [p[1]].concat((p[5] || '').split(';').map(x => x.trim()).filter(Boolean));
    al = withoutThe(al);
    al.forEach(a => { if (!/^[a-z0-9].*[a-z0-9]$|^[a-z0-9]$/i.test(a)) throw new Error('alias must start and end with a letter or digit: "' + a + '" in ' + p[0]); }); /* whole-word matching (\\b) cannot work at a symbol */
    const o = {}; (p[6] || '').split(/\s+/).filter(Boolean).forEach(f => { if (f === 'w') o.w = 1; else if (/^min=\d+$/.test(f)) o.min = +f.slice(4); });
    if (BY[p[0]]) throw new Error('duplicate topic id ' + p[0]);
    N(p[0], p[1], kind, +p[2], p[3], p[4], new RegExp('\\b(?:' + al.map(aliasRe).join('|') + ')\\b', 'i'), o); added++;
    BY[p[0]].anchors = al.map(anchorOf); /* quick pre-check: a document can only match this topic if it contains one of these words */
  });
  return added;
}
/* Adds wording to topics that already exist (one line each: id | alias;alias;...). Used by catalog/z-aliases.js so the many ways a syllabus words a topic
   can grow without rewriting the original catalog lines. Unknown ids throw, so a typo cannot pass the tests. */
function addAliases(text) {
  let n = 0;
  String(text).split('\n').forEach(line => {
    line = line.trim(); if (!line || line[0] === '#') return; const p = line.split('|').map(x => x.trim()); const node = BY[p[0]];
    if (!node) throw new Error('addAliases: unknown topic id ' + p[0]);
    let al = (p[1] || '').split(';').map(x => x.trim()).filter(Boolean);
    /* A pasted line such as "The family" has its leading "the" stripped before matching, so an alias written "the open economy" would never match it. Also accept the alias without "the" when at least two words remain (so "the staff" does not become the bare word "staff"). */
    al = withoutThe(al);
    al.forEach(a => { if (!/^[a-z0-9].*[a-z0-9]$|^[a-z0-9]$/i.test(a)) throw new Error('alias must start and end with a letter or digit: "' + a + '" in ' + p[0]); });
    if (!al.length) return;
    setRe(node, (node.reBase || node.re.source) + '|\\b(?:' + al.map(aliasRe).join('|') + ')\\b');
    if (node.anchors) node.anchors = node.anchors.concat(al.map(anchorOf)); n++;
  });
  return n;
}
/* A topic's pattern is its wording alternatives plus, optionally, phrases that must NOT start a match ("martin luther king" must not find the Reformation). */
function setRe(node, base) { node.reBase = base; node.re = new RegExp((node.exSrc ? '(?!(?:' + node.exSrc + ')\\b)' : '') + '(?:' + base + ')', 'i'); node.rxi = node.rxg = null; }
/* Phrases a topic must not match (one line each: id | phrase;phrase). Used by catalog/z-aliases.js for false matches found while testing pasted lines. */
function addExclusions(text) {
  let n = 0;
  String(text).split('\n').forEach(line => {
    line = line.trim(); if (!line || line[0] === '#') return; const p = line.split('|').map(x => x.trim()); const node = BY[p[0]];
    if (!node) throw new Error('addExclusions: unknown topic id ' + p[0]);
    const ph = (p[1] || '').split(';').map(x => x.trim()).filter(Boolean); if (!ph.length) return;
    node.exSrc = (node.exSrc ? node.exSrc + '|' : '') + ph.map(aliasRe).join('|'); setRe(node, node.reBase || node.re.source); n++;
  });
  return n;
}
/* the longest run of letters/digits in an alias, without a plural s: the document must contain it as a whole word for the alias to match */
function anchorOf(a) { const runs = String(a).toLowerCase().match(/[a-z0-9]+/g) || ['']; const w = runs.reduce((x, y) => (y.length > x.length ? y : x), ''); return w.length > 3 ? w.replace(/s$/, '') : w; }
function wordSet(text) { const set = new Set(); (String(text).toLowerCase().match(/[a-z0-9]+/g) || []).forEach(w => { set.add(w); if (w.length > 3 && w.endsWith('s')) set.add(w.slice(0, -1)); }); return set; }
const rxOf = n => n.rxi || (n.rxi = new RegExp(n.re.source, 'i'));
const rxG = n => n.rxg || (n.rxg = new RegExp(n.re.source, 'gi'));
/* ===== Math ===== */
N('ints', 'Integers and negative numbers', 'math', 1, 'Arithmetic foundations', '', /integers?\b|negative numbers?|signed numbers?|adding negatives?|number line/i, { w: 1 });
N('orderops', 'Order of operations', 'math', 1, 'Arithmetic foundations', 'ints', /order of operations|pemdas|bodmas|gemdas|please excuse/i);
N('fractions', 'Working with fractions', 'math', 1, 'Arithmetic foundations', 'ints', /\bfractions?\b|common denominators?|mixed numbers?|improper fractions?|reciprocals?/i);
N('percents', 'Decimals and percents', 'math', 1, 'Arithmetic foundations', 'fractions', /\bdecimals?\b|\bpercent(age)?s?\b|\d\s?%/i, { w: 1 });
N('ratios', 'Ratios and proportions', 'math', 1, 'Arithmetic foundations', 'fractions', /\bratios?\b|proportion|unit rates?|cross.multipl/i);
N('sci', 'Scientific notation', 'math', 2, 'Arithmetic foundations', 'ints percents', /scientific notation|standard form|powers? of (10|ten)|\d\s?[x×]\s?10\^/i);
N('units', 'Unit conversion and dimensional analysis', 'math', 2, 'Arithmetic foundations', 'ratios', /dimensional analysis|unit conversions?|converting units|conversion factors?|significant figures|sig figs/i);
N('vars', 'Variables and expressions', 'math', 2, 'Algebra foundations', 'orderops', /\bvariables?\b|algebraic expressions?|evaluating expressions?|evaluate the expression/i, { w: 1 });
N('distrib', 'Distributive property', 'math', 2, 'Algebra foundations', 'vars', /distributive|distribut(e|ing) (the|a|over)/i);
N('simplify', 'Simplifying expressions', 'math', 2, 'Algebra foundations', 'distrib', /simplif(y|ying|ication) (the |each |an? )?(algebraic )?expressions?|like terms|combin(e|ing) like/i);
N('lineq', 'Solving linear equations', 'math', 2, 'Equations and inequalities', 'simplify fractions', /linear equations?|solv(e|ing) (for )?(x|equations?|the equation)|one.step equations?|two.step equations?|multi.step equations?|solve for\b/i);
N('rearr', 'Rearranging formulas', 'math', 2, 'Equations and inequalities', 'lineq', /literal equations?|rearrang(e|ing) (a )?formulas?|solve (the formula )?for (the )?(variable|\w)\b/i, { w: 1 });
N('ineq', 'Linear inequalities', 'math', 2, 'Equations and inequalities', 'lineq', /inequalit(y|ies)|compound inequalit/i);
N('abs', 'Absolute value', 'math', 2, 'Equations and inequalities', 'ints', /absolute value|\|x\s*[-+]\s*\d+\|/i);
N('words', 'Algebra word problems', 'math', 3, 'Equations and inequalities', 'lineq ratios', /word problems?|story problems?|applications? problems?|translat(e|ing) (words|sentences)/i);
N('coord', 'The coordinate plane', 'math', 2, 'Graphs and functions', 'ints', /coordinate (plane|grid)|ordered pairs?|plot(ting)? points|quadrants?|cartesian/i);
N('slope', 'Slope and rate of change', 'math', 2, 'Graphs and functions', 'fractions coord', /\bslopes?\b|rise over run|rate of change|average rate/i);
N('lines', 'Graphing linear equations', 'math', 2, 'Graphs and functions', 'slope lineq', /graphing (lines|linear)|slope.intercept|y\s*=\s*mx|point.slope|linear functions?|equation of (a|the) line/i);
N('systems', 'Systems of equations', 'math', 2, 'Equations and inequalities', 'lines', /systems? of (linear )?equations?|substitution method|elimination method|simultaneous equations?/i);
N('exps', 'Exponent rules', 'math', 2, 'Algebra foundations', 'orderops', /exponents?\b|laws of exponents|product of powers|quotient of powers|zero exponent|negative exponents?|power of a power/i, { w: 1 });
N('radicals', 'Radicals and roots', 'math', 2, 'Algebra foundations', 'exps', /radicals?|square roots?|cube roots?|nth roots?|rationaliz|√/i);
N('poly', 'Polynomials', 'math', 2, 'Polynomials', 'exps simplify', /polynomials?\b|monomials?|binomials?|trinomials?|degree of (a|the)|leading coefficient|\bFOIL\b|multiply(ing)? polynomials?/i);
N('factor', 'Factoring', 'math', 2, 'Polynomials', 'poly', /\bfactor(ing|ed|s)?\b|\bGCF\b|greatest common factor|difference of (two )?squares|factor by grouping/i);
N('quad', 'Quadratic equations', 'math', 2, 'Quadratics', 'factor lineq radicals', /quadratic(s| equations?| functions?)?\b|zero.product|parabola|\bx\^2\s*[+-]\s*\d*x\s*[+-]/i);
N('qformula', 'Quadratic formula', 'math', 3, 'Quadratics', 'quad', /quadratic formula|discriminant|-b\s*±|b\^2\s*-\s*4ac/i);
N('csquare', 'Completing the square', 'math', 3, 'Quadratics', 'quad', /completing the square|complete the square/i);
N('rational', 'Rational expressions', 'math', 3, 'Polynomials', 'factor fractions', /rational expressions?|complex fractions?|algebraic fractions?|simplif(y|ying) rational/i);
N('rationaleq', 'Rational equations', 'math', 3, 'Equations and inequalities', 'rational lineq', /rational equations?/i);
N('funcs', 'Understanding functions', 'math', 3, 'Graphs and functions', 'coord vars', /\bfunctions?\b|vertical line test|input.output|\brelations?\b/i, { w: 1 });
N('fnotation', 'Function notation and evaluation', 'math', 3, 'Graphs and functions', 'funcs', /function notation|evaluat(e|ing) (the )?functions?|\bf\s*\(\s*[-\w]+\s*\)|\bg\s*\(\s*x\s*\)|\bh\s*\(\s*x\s*\)/i);
N('domain', 'Domain and range', 'math', 3, 'Graphs and functions', 'funcs', /\bdomain\b|\brange of\b|\bdomain and range\b/i, { w: 1 });
N('graphs', 'Graph interpretation', 'math', 3, 'Graphs and functions', 'coord funcs', /graph interpretation|interpret(ing)? (a )?graphs?|reading (a )?graphs?|from the graph|the graph (of|shows)|x.intercepts?|y.intercepts?|intercepts?|sketch (the )?graph|asymptotes?/i);
N('transform', 'Function transformations', 'math', 3, 'Graphs and functions', 'fnotation graphs', /transformations?\b|horizontal shift|vertical shift|reflections?\b|stretch(es)?\b|compress/i, { w: 1 });
N('composite', 'Composite functions', 'math', 3, 'Graphs and functions', 'fnotation', /composite functions?|function composition|composition of functions|\bf\s*∘\s*g|\(\s*f\s*o\s*g\s*\)|\bf\s*\(\s*g\s*\(\s*x\s*\)\s*\)/i);
N('inverse', 'Inverse functions', 'math', 3, 'Graphs and functions', 'fnotation', /inverse functions?|\bf\^?\{?-1\}?\s*\(|find the inverse/i);
N('expfn', 'Exponential functions and equations', 'math', 3, 'Exponentials and logarithms', 'exps fnotation', /exponential (functions?|equations?|growth|decay)|compound interest|half.life|\be\^[\w(]/i, { w: 1 });
N('logs', 'Logarithms', 'math', 3, 'Exponentials and logarithms', 'expfn', /logarithms?|\blogs?\b|\bln\s*[(x\d]|\blog\s*[_(]/i, { w: 1 });
N('polyfn', 'Polynomial functions', 'math', 3, 'Polynomials', 'poly funcs factor', /polynomial functions?|end behavior|zeros of|roots of (a )?polynomial|rational root|synthetic division|remainder theorem/i);
N('trig', 'Right-triangle trigonometry', 'math', 3, 'Trigonometry', 'ratios', /\bsohcahtoa\b|right.triangle trig|trigonometric ratios?|\bsine\b|\bcosine\b|\btangent\b(?! line)|\btrigonometry\b/i, { w: 1 });
N('unitcircle', 'The unit circle and radians', 'math', 4, 'Trigonometry', 'trig', /unit circle|\bradians?\b|\bradian measure/i);
N('trigfn', 'Trigonometric functions and graphs', 'math', 4, 'Trigonometry', 'unitcircle funcs', /trig(onometric)? functions?|graphs? of (sin|cos|tan)|amplitude|\bperiod of\b|\b(sin|cos|tan|sec|csc|cot)\s*\(/i);
N('trigid', 'Trigonometric identities', 'math', 4, 'Trigonometry', 'trigfn', /trig(onometric)? identit|pythagorean identit|double.angle|sin\^2|sin²|cos²/i);
N('geo', 'Geometry formulas: area, perimeter, volume', 'math', 2, 'Geometry', 'vars', /\barea\b|perimeter|circumference|\bvolume\b|surface area/i, { w: 1, min: 4 });
N('pyth', 'Pythagorean theorem', 'math', 2, 'Geometry', 'radicals vars', /pythagorean theorem|a\^2\s*\+\s*b\^2|hypotenuse/i);
N('stats', 'Mean, median and mode', 'math', 1, 'Statistics', 'fractions', /\bmean\b|\bmedian\b|\bmode\b|\baverages?\b|standard deviation|\bquartiles?\b/i, { w: 1 });
N('prob', 'Probability basics', 'math', 2, 'Statistics', 'fractions', /probabilit(y|ies)|\bodds\b|permutations?|combinations?|independent events?/i);
/* Calculus */
N('limits', 'Limits', 'math', 5, 'Limits and continuity', 'fnotation graphs factor', /\blimits?\b|\blim\b|→|approaches|indeterminate|squeeze theorem|one.sided/i, { w: 1 });
N('limitinf', 'Limits at infinity and asymptotes', 'math', 5, 'Limits and continuity', 'limits', /limits? at infinity|infinite limits?|horizontal asymptote|vertical asymptote/i);
N('continuity', 'Continuity', 'math', 5, 'Limits and continuity', 'limits', /continu(ous|ity)|discontinuit|removable|intermediate value theorem/i);
N('deriv', 'Understanding derivatives', 'math', 5, 'Derivatives', 'limits slope', /derivatives?|differentiat(e|ion|ing)|\bd\s*\/\s*dx\b|\bdy\s*\/\s*dx\b|\bf\s*['′’]\s*\(|instantaneous (rate|velocity)|tangent line|difference quotient/i);
N('power', 'Power rule', 'math', 5, 'Derivatives', 'deriv exps', /power rule|d\s*\/\s*dx\s*[\[(]?\s*x\s*[\^²³]/i);
N('product', 'Product rule', 'math', 5, 'Derivatives', 'power', /product rule/i);
N('quotient', 'Quotient rule', 'math', 5, 'Derivatives', 'product', /quotient rule/i);
N('chain', 'Chain rule', 'math', 5, 'Derivatives', 'power composite', /chain rule/i);
N('trigderiv', 'Derivatives of trigonometric functions', 'math', 5, 'Derivatives', 'power trigfn', /derivatives? of (sin|cos|tan|sec|csc|cot|trig)|d\s*\/\s*dx\s*[\[(]?\s*(sin|cos|tan)/i);
N('explogderiv', 'Derivatives of exponential and logarithmic functions', 'math', 5, 'Derivatives', 'power expfn logs', /derivatives? of (e\^|ln|log|exponential|logarithm)|d\s*\/\s*dx\s*[\[(]?\s*(e\^|ln)/i);
N('implicit', 'Implicit differentiation', 'math', 5, 'Derivatives', 'chain', /implicit(ly)? (differentiation|derivative|function)/i);
N('higher', 'Higher-order derivatives', 'math', 5, 'Derivatives', 'deriv', /second derivative|higher.order derivative|\bf\s*(''|″)|concavity|inflection/i);
N('extrema', 'Critical points and extrema', 'math', 5, 'Applications of derivatives', 'deriv', /critical (points?|numbers?|values?)|extrema|extreme values?|local (max|min)|first derivative test|second derivative test|increasing and decreasing|curve sketching|absolute (max|min)(imum)?|global (max|min)/i);
N('related', 'Related rates', 'math', 5, 'Applications of derivatives', 'chain implicit', /related rates?/i);
N('optim', 'Optimization', 'math', 5, 'Applications of derivatives', 'extrema words', /optimi[sz]ation|maximi[sz]e|minimi[sz]e|largest possible|smallest possible|maximum (area|volume|profit)/i);
N('mvt', 'Mean Value Theorem', 'math', 5, 'Applications of derivatives', 'continuity deriv', /mean value theorem|rolle'?s theorem/i);
N('lhop', "L'Hôpital's rule", 'math', 5, 'Applications of derivatives', 'deriv limits', /l.?h[oô]pital/i);
N('antideriv', 'Antiderivatives and indefinite integrals', 'math', 5, 'Integrals', 'deriv', /antiderivatives?|indefinite integrals?|∫|\bintegrals?\b|integrate\b/i, { w: 1 });
N('defint', 'Definite integrals and area', 'math', 5, 'Integrals', 'antideriv', /definite integrals?|riemann|area under (the )?curve|\bint_/i);
N('ftc', 'Fundamental Theorem of Calculus', 'math', 5, 'Integrals', 'defint', /fundamental theorem of calculus|\bFTC\b/i);
N('usub', 'u-substitution', 'math', 5, 'Integrals', 'antideriv chain', /u.?substitution|u.?sub\b|substitution rule/i);
/* ===== Physics ===== */
N('kinematics', 'Kinematics', 'physics', 2, 'Motion', 'lineq slope graphs', /kinematic|displacement|\bvelocity\b|acceleration|free.fall|constant acceleration|position.time/i);
N('vectors', 'Vectors and components', 'physics', 3, 'Motion', 'trig', /\bvectors?\b|components? of|resultant|magnitude and direction/i);
N('projectile', 'Projectile motion', 'physics', 3, 'Motion', 'kinematics vectors quad', /projectile|launch angle|launched (at|from)|thrown (at|from)/i);
N('newton', "Newton's laws of motion", 'physics', 3, 'Forces', 'kinematics vectors', /newton|net force|free.body|\binertia\b|\bforces?\b/i, { w: 1 });
N('friction', 'Friction and inclined planes', 'physics', 3, 'Forces', 'newton', /friction|inclined? planes?|normal force|\bramps?\b/i);
N('workenergy', 'Work and energy', 'physics', 3, 'Energy', 'newton', /work and energy|work.energy theorem|kinetic energy|potential energy|work.energy|conservation of (mechanical )?energy|\bwork\s*=|\bjoules?\b|\bpower\s*=/i);
N('momentum', 'Momentum and collisions', 'physics', 3, 'Energy', 'newton', /momentum|impulse|collisions?/i);
N('circular', 'Circular motion', 'physics', 4, 'Forces', 'newton unitcircle', /centripetal|circular motion|angular (velocity|speed)|\bperiod\b.*\brevolution/i);
N('waves', 'Waves and sound', 'physics', 3, 'Waves', 'ratios', /\bwaves?\b|wavelength|frequency|amplitude|doppler/i, { w: 1 });
N('circuits', 'Electric circuits', 'physics', 3, 'Electricity', 'lineq', /circuits?|\bohm'?s law\b|\bvoltage\b|\bresistors?\b|\bcurrent\b|coulomb/i, { w: 1 });
/* ===== Chemistry ===== */
N('atoms', 'Atomic structure', 'chemistry', 1, 'Atoms and the periodic table', '', /atomic structure|\batoms?\b|isotopes?|subatomic|protons?|neutrons?|electrons?\b|bohr/i);
N('periodic', 'The periodic table and trends', 'chemistry', 2, 'Atoms and the periodic table', 'atoms', /periodic (table|trends?)|electron configurations?|ionization energy|electronegativity|valence/i);
N('bonding', 'Chemical bonding', 'chemistry', 2, 'Bonding', 'periodic', /chemical bonding|chemical bonds|ionic|covalent|\bbonds?\b|lewis (structures?|dot)|vsepr|molecular geometry/i, { w: 1 });
N('nomen', 'Naming compounds', 'chemistry', 2, 'Bonding', 'bonding', /nomenclature|naming compounds?|formulas? (of|for) compounds?|polyatomic/i);
N('balancing', 'Balancing chemical equations', 'chemistry', 2, 'Reactions', 'nomen', /balanc(e|ing) (chemical )?equations?|reaction types?|types of reactions?|synthesis reaction|combustion/i);
N('moles', 'Moles and stoichiometry', 'chemistry', 3, 'Quantities', 'balancing units ratios sci', /stoichiom|\bmoles?\b|molar mass|limiting (?:reagent|reactant)s?|avogadro|percent yield/i);
N('gases', 'Gas laws', 'chemistry', 3, 'Quantities', 'moles lineq', /gas laws?|boyle|charles'? law|ideal gas|\bPV\s*=\s*nRT|partial pressures?/i);
N('solutions', 'Solutions and molarity', 'chemistry', 3, 'Quantities', 'moles', /molarity|solutions?\b|solubility|concentration|dilution/i, { w: 1 });
N('acidbase', 'Acids and bases', 'chemistry', 3, 'Reactions', 'solutions logs', /\bacids?\b|\bbases\b|\bph\b|titration|buffers?/i);
N('thermo', 'Thermochemistry', 'chemistry', 3, 'Energy', 'balancing', /thermochem|enthalpy|calorimetry|specific heat|exothermic|endothermic/i);
N('equil', 'Chemical equilibrium', 'chemistry', 4, 'Reactions', 'moles', /equilibri|le chatelier|\bKeq\b|equilibrium constant/i);
/* ===== Biology ===== */
N('macromol', 'Macromolecules', 'biology', 1, 'Chemistry of life', '', /macromolecules?|carbohydrates?|\blipids?\b|\bproteins?\b|nucleic acids?|monomers?|polymers?|amino acids?/i, { w: 1 });
N('enzymes', 'Enzymes', 'biology', 2, 'Chemistry of life', 'macromol', /\benzymes?\b|active site|substrate|activation energy|catalyst/i);
N('cellstruct', 'Cell structure and organelles', 'biology', 1, 'Cell biology', 'macromol', /organelles?|cell structure|\bnucleus\b|mitochondri|ribosomes?|plasma membrane|cell theory|prokaryot|eukaryot/i);
N('transport', 'Membrane transport', 'biology', 2, 'Cell biology', 'cellstruct', /membrane transport|osmosis|diffusion|cell membrane|active transport|cell transport|tonicity|passive transport/i);
N('atp', 'ATP and energy transfer', 'biology', 2, 'Cell energy', 'macromol enzymes', /\batp\b|adenosine triphosphate|energy (transfer|currency)/i);
N('glycolysis', 'Glycolysis', 'biology', 2, 'Cell energy', 'atp', /glycoly|pyruvate/i);
N('cellresp', 'Cellular respiration', 'biology', 2, 'Cell energy', 'atp glycolysis', /\bcell(?:ular)?[ \t-]+respiration\b|krebs|citric acid cycle|electron transport|oxidative phosphorylation|fermentation/i);
N('photo', 'Photosynthesis', 'biology', 2, 'Cell energy', 'atp cellstruct', /photosynth|calvin cycle|chloroplasts?|light reactions?|chlorophyll/i);
N('mitosis', 'Mitosis and the cell cycle', 'biology', 2, 'Cell biology', 'cellstruct', /mitosis|cell cycle|cell division|interphase|cytokinesis/i);
N('meiosis', 'Meiosis', 'biology', 3, 'Genetics', 'mitosis', /meiosis|gametes?|sexual reproduction|crossing over/i);
N('dna', 'DNA structure and replication', 'biology', 2, 'Genetics', 'macromol', /\bdna\b|replication|double helix|nucleotides?/i);
N('protsyn', 'Transcription and translation', 'biology', 3, 'Genetics', 'dna', /transcription|translation|protein synthesis|gene expression|\bmrna\b|\btrna\b|\brna\b|codons?/i);
N('mendel', 'Mendelian genetics', 'biology', 3, 'Genetics', 'meiosis prob', /punnett|mendel|alleles?|heredity|inherit|dominant|recessive|genotype|phenotype/i);
N('evolution', 'Evolution and natural selection', 'biology', 3, 'Evolution', 'mendel', /natural selection|\bevolution|\badaptations?\b|darwin|speciation/i);
N('ecology', 'Ecology and ecosystems', 'biology', 2, 'Ecology', '', /ecolog|ecosystems?|food (webs?|chains?)|trophic|populations?|biomes?|carrying capacity/i, { w: 1 });

/* Broad entries: wording that names an area, not a topic. cands are node ids offered in order; the course level narrows them. */
const BROAD = [
  { re: /^(equations?|solving( equations?)?|solve equations?|equation stuff|equations? and stuff)$/i, kind: 'math', cands: ['lineq', 'quad', 'systems', 'expfn', 'rationaleq'], says: 'Equations' },
  { re: /^(graphs?|graphing|graph stuff)$/i, kind: 'math', cands: ['lines', 'graphs', 'transform', 'trigfn'], says: 'Graphing' },
  { re: /^(the )?(basics|basic math|math basics|arithmetic|pre-?algebra( stuff)?)$/i, kind: 'math', cands: ['orderops', 'fractions', 'percents', 'ratios'], says: 'Basics' },
  { re: /^(algebra( stuff)?|algebra skills)$/i, kind: 'math', cands: ['simplify', 'lineq', 'factor', 'quad', 'systems'], says: 'Algebra' },
  { re: /^(calc(ulus)?( stuff)?|calc (1|i)|calculus (1|i))$/i, kind: 'math', cands: ['limits', 'continuity', 'deriv', 'extrema', 'antideriv'], says: 'Calculus' },
  { re: /^(derivative rules?|differentiation rules?|rules for derivatives)$/i, kind: 'math', cands: ['power', 'product', 'quotient', 'chain'], says: 'Derivative rules' },
  { re: /^(derivatives? (topics?|stuff|techniques|skills|problems)|differentiation( topics?| stuff| techniques)?|calc(ulus)? derivatives?)$/i, kind: 'math', cands: ['diffdef', 'power', 'product', 'quotient', 'chain', 'implicit'], says: 'Derivatives', max: 6 },
  { re: /^(integration( topics?| stuff| methods| problems)?|integrals? (topics?|stuff|problems))$/i, kind: 'math', cands: ['antideriv', 'defint', 'usub', 'intparts', 'trigsub', 'partfrac'], says: 'Integration', max: 6 },
  { re: /^((infinite )?series( topics?| stuff)?|series and sequences)$/i, kind: 'math', cands: ['arithseq', 'geoseq', 'seriesum', 'infseries', 'convtests', 'powerseries'], says: 'Sequences and series', max: 6 },
  { re: /^(trig( stuff)?|angles and triangles)$/i, kind: 'math', cands: ['trig', 'unitcircle', 'trigfn', 'trigid'], says: 'Trigonometry' },
  { re: /^(exponents? and logs?|powers and logs?)$/i, kind: 'math', cands: ['exps', 'expfn', 'logs'], says: 'Exponents and logs' },
  { re: /^(cell energy( stuff)?|energy in cells?|cell power|how cells (get|make) energy|powerhouse( of the cell)?( stuff)?)$/i, kind: 'biology', cands: ['cellresp', 'atp', 'photo', 'glycolysis'], says: 'Cell energy' },
  { re: /^(cells?( stuff)?|cell biology)$/i, kind: 'biology', cands: ['cellstruct', 'transport', 'mitosis', 'cellresp'], says: 'Cells' },
  { re: /^(genetics( stuff)?|dna( and)? (stuff|genes)|heredity stuff|genes? stuff)$/i, kind: 'biology', cands: ['dna', 'protsyn', 'mendel', 'meiosis'], says: 'Genetics' },
  { re: /^(energy( stuff)?)$/i, kind: 'physics', cands: ['workenergy', 'momentum'], says: 'Energy' },
  { re: /^(motion( stuff)?|moving things)$/i, kind: 'physics', cands: ['kinematics', 'projectile', 'newton', 'circular'], says: 'Motion' },
  { re: /^(reactions?( stuff)?|chemical reactions?)$/i, kind: 'chemistry', cands: ['balancing', 'moles', 'acidbase', 'equil'], says: 'Reactions' },
  { re: /^(atoms?( and )?(stuff|molecules)?|chem(istry)? basics)$/i, kind: 'chemistry', cands: ['atoms', 'periodic', 'bonding'], says: 'Atoms and bonding' }
];

/* ---------------- Text helpers ---------------- */
const STOP = new Set('a an and are as at be by for from in into is it of on or the to with your my our their this that these those about over under using use learn study review'.split(' '));
const cap = s => { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1); };
/* Windows (\r\n) and old Mac (\r) line endings become \n. Every way in uses this before it looks at lines. */
const oneBreak = s => String(s == null ? '' : s).replace(/\r\n?/g, '\n');
const clean1 = s => String(s || '').replace(/\s+/g, ' ').trim();
function stem(w) { w = w.toLowerCase().replace(/[^a-z0-9]/g, ''); if (w.length > 4) w = w.replace(/(ing|ies|es|s|ed)$/, m => m === 'ies' ? 'y' : ''); return w; }
function tokens(s) { return clean1(s).replace(/(^|\s)([A-Za-z])(\+\+|#)(?=$|[\s,.;)])/g, (m, a, b, c) => a + b + (c === '#' ? 'sharp' : 'plus')).split(/[^A-Za-z0-9']+/).map(stem).filter(w => w && !STOP.has(w)); }
function sameTopic(a, b) {
  const x = tokens(a), y = tokens(b); if (!x.length || !y.length) return clean1(a).toLowerCase() === clean1(b).toLowerCase();
  const sx = new Set(x), sy = new Set(y); let inter = 0; sx.forEach(t => { if (sy.has(t)) inter++; });
  const small = Math.min(sx.size, sy.size), union = sx.size + sy.size - inter;
  return inter / union >= 0.8 || (small >= 2 && inter === small && inter / Math.max(sx.size, sy.size) >= 0.75);
}
function hash(str) { let h = 5381; const s = String(str); for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36) + '-' + s.length; }

/* ---------------- Typed lists ---------------- */
/* Handles commas, semicolons, line breaks, "1." / "1)" / "a)" numbering, bullets and "Topics: ..." prefixes. */
function parseList(text, options = {}) {
  let t = oneBreak(text).replace(/[•●◦▪‣⁃∙·]/g, '\n');
  t = t.replace(/^\s*(topics?|list|to study|study)\s*:\s*/i, '');
  // Keep list markers in coverage reviews. Look for at least two on the
  // same line, so a separate entry or a four-digit year cannot start a list.
  const bullet = /^[-*>\u2013\u2014\u2192]+\s+/;
  function splitNumbered(line) {
    if (options.coverage) line = line.trim().replace(bullet, '');
    const numbered = (line.match(/(^|\s)\(?\d{1,2}[.)]\s+\S/g) || []).length;
    if (numbered < 2) return line;
    return line.replace(/(^|\s)(\(?\d{1,2}[.)]\s+)/g, options.coverage ? '\n$2' : '\n');
  }
  t = options.coverage ? t.split('\n').map(splitNumbered).join('\n') : splitNumbered(t);
  const out = []; const seen = new Set();
  /* "Adding, subtracting and multiplying polynomials" is one topic */
  const DOING = '(?:add|subtract|multiply|divid|compar|order|round|simplify|factor|solv|graph|evaluat|expand|convert)ing', TIE = '\uE300'; t = t.replace(new RegExp('\\b' + DOING + '(?:, ' + DOING + ')+,? and ' + DOING + '(?= \\p{L})', 'giu'), m => m.replace(/,/g, TIE)); const untie = q => q.split(TIE).join(',');
  const parts = []; { let cur = '', depth = 0; for (const ch of t) { if (ch === '(') depth++; else if (ch === ')') depth = Math.max(0, depth - 1); if (ch === '\n' || ch === ';' || (ch === ',' && depth === 0)) { parts.push(cur); cur = ''; if (ch === '\n') depth = 0; } else cur += ch; } parts.push(cur); }
  parts.forEach(raw => {
    let x = clean1(untie(raw));
    if (!options.coverage) {
      x = x.replace(/^[-*>–—→]+\s*/, '').replace(/^\(?[a-z]\)\s+/i, '').replace(/^\(?\d{1,2}[.)]\s+/, '').replace(/^[-*]+\s*/, '');
      x = x.replace(/^["'“‘]+|["'”’]+$/g, '').replace(/[.:;]+$/, '').trim();
    } else x = x.replace(bullet, '');
    if (!x || (!options.coverage && (x.length < 2 || !/[A-Za-z]/.test(x)))) return;
    if (x.length > 120 && options.onLong) options.onLong(x);
    x = x.slice(0, 120); const k = x.toLowerCase(); if (seen.has(k) && !options.keepDuplicates) return; seen.add(k); out.push(options.coverage ? x : cap(x));
  });
  return out;
}

/* ---------------- Matching entries against the graph ---------------- */
function aliasHits(text, kinds) {
  const t = String(text || ''); const hits = [];
  NODES.forEach(n => { if (kinds && (!kinds.has(n.kind) || !scopeOk(n, kinds))) return; const m = t.match(rxOf(n)); if (m) hits.push({ node: n, len: m[0].length, at: m.index }); });
  return hits;
}
function kindsFor(ctxKind, scope) { if (ctxKind === 'other' || !ctxKind || ctxKind === 'study') return null; const ks = new Set(ctxKind === 'physics' || ctxKind === 'chemistry' ? [ctxKind, 'math'] : ctxKind === 'gov' ? ['gov', 'history'] : ctxKind === 'econ' ? ['econ', 'math'] : ctxKind === 'business' ? ['business', 'econ', 'math'] : ctxKind === 'eng' ? ['eng', 'physics', 'math'] : [ctxKind]); if (scope) ks.scope = scope; return ks; }
/* Which subjects may supply suggested prerequisites for a plan of this kind: its own, plus the ones it really builds on. Everything else is left out. */
const PRE_FAMILY = { math: ['math'], biology: ['biology', 'chemistry', 'math'], chemistry: ['chemistry', 'math'], physics: ['physics', 'math'], earth: ['earth', 'biology', 'chemistry', 'physics', 'math'], psych: ['psych', 'biology', 'math'], econ: ['econ', 'math'], business: ['business', 'econ', 'math'], cs: ['cs', 'math'], eng: ['eng', 'physics', 'math'], gov: ['gov', 'history'], history: ['history'] };
function prereqKinds(ctxKind) { return ctxKind && PRE_FAMILY[ctxKind] ? new Set(PRE_FAMILY[ctxKind]) : ctxKind && ctxKind !== 'other' && ctxKind !== 'study' ? new Set([ctxKind]) : null; }
/* history classes are either US or world: ids start with us_ or wh_, and the class name decides which set is used when it says so */
function histScope(txt) { const t = String(txt || ''); return /\b(world|global|european|ancient|medieval)\b/i.test(t) ? 'wh_' : /\bu\.?s\.?\b|american|united states|apush/i.test(t) ? 'us_' : ''; }
const scopeOk = (n, kinds) => !(kinds && kinds.scope && /^(us|wh)_/.test(n.id) && n.id.slice(0, 3) !== kinds.scope);

const SHEET_WORD = /^(?:(?:the|my|key|extra|mixed|cumulative|chapter|unit)\s+)*(?:reviews?|readings?|vocab(?:ulary)?|questions?|problems?|practice|packets?|guides?|sheets?|outlines?|summary|summaries|objectives?|topics?|terms|videos?|activit(?:y|ies)|materials?|content|overview|assessments?|corrections?|check(?:point)?s?|flash ?cards?|labs?|and (?:unit|chapter|section|module|lesson)?\s*\d+|through|thru|to)\b(?:\s+(?:\d+|sheets?|guides?|packets?|questions?|problems?|terms|list|words|due|only|part \w+))*\W*$/i;
const RES_WORDS = /\b(review packet|packet|worksheet|study guide|homework|home work|hw\s*#?\d*|problem set|pset|midterm|final exam|finals?|practice (test|exam|problems?|set)|quiz(zes)?\s*#?\d*|assignment|lab report|lab\s*\d+|syllabus|handout|slides?|exam|test|notes|project|essay|chapter\s*\d+|ch\.?\s*\d+|unit\s*\d+|section\s*\d+|module\s*\d+|lesson\s*\d+)\b/gi;
const FILLER = /^(i (really )?(need|want|have|got|am trying|am struggling|struggle|don'?t (understand|get|know)) ?(to|with|help with|help|on|about)?|help me (with|understand)?|help with|can you (teach|explain)( me)?|teach me|explain|how (do|does|to|can i)|what (is|are|does)|why (is|does|do)|learn(ing)?( about)?|study(ing)?( for| about)?|review(ing)?|understand(ing)?|about|the|my|some|stuff (about|on|with)|things (about|on|with)|topics? (on|about))\s+/i;
const TRAIL = /\s+(stuff|things?|and such|and stuff|etc\.?|or whatever|and so on)$/i;

function stripFiller(s, keepArticles) { let x = clean1(s).replace(/[?!.]+$/, ''); for (let i = 0; i < 5; i++) { const y = x.replace(FILLER, ''); if (y === x) break; if (keepArticles && /^(the|my|some|about)\s/i.test(x) && !/^(i |help |can |teach |explain|how |what |why |learn|study|review|understand)/i.test(x)) break; x = y; } return x.replace(TRAIL, '').trim(); }

/* Judge one typed entry. ctx = {kind, level, evidenceIds:Set (nodes seen in material/goal/other topics)}.
   Returns {status: ok|broad|resource|unclear, name, nodeIds, note, options[], conf}. The student's wording is kept whenever it is already a usable topic. */
function interpretEntry(entry, ctx) {
  ctx = ctx || {}; const kinds = kindsFor(ctx.kind || 'other', ctx.hscope); const orig = clean1(entry); const ev = ctx.evidenceIds || new Set();
  const res = { orig, name: cap(orig), status: 'ok', nodeIds: [], note: '', options: [], conf: 'low' };
  const core = stripFiller(orig); const asked = /\?\s*$/.test(orig) || /^(how|what|why|when|which|can|could|do|does|is|are)\b/i.test(orig);
  /* 1. broad area names */
  const lc = core.toLowerCase();
  const b = BROAD.find(x => x.re.test(lc) && (!kinds || kinds.has(x.kind) || ctx.kind === x.kind || !ctx.kind || ctx.kind === 'other'));
  if (b) {
    let cands = b.cands.slice(); const L = ctx.level || 0;
    const supported = cands.filter(id => ev.has(id));
    if (supported.length) { res.options = supported.map(id => ({ id, name: BY[id].name, pick: true, why: (ev instanceof Map && ev.get(id)) || 'Your material or goal mentions this.' })); res.note = 'This is broad. The rest of your plan points to these specific topics.'; res.conf = 'high'; }
    else {
      if (L) { const win = cands.filter(id => BY[id].lv <= L && BY[id].lv >= L - 1); if (win.length) cands = win; }
      cands = cands.slice(0, b.max || 4);
      res.options = cands.map(id => ({ id, name: BY[id].name, pick: false, why: 'A common ' + (ctx.course ? ctx.course + ' ' : '') + 'topic under ' + b.says.toLowerCase() + '.' }));
      res.note = 'This is broad and nothing in your materials narrows it down. Pick what you mean, or keep it as written.'; res.conf = 'low';
    }
    res.status = 'broad'; return res;
  }
  /* 2. matches a known topic (keep the student's own wording) */
  let hits = aliasHits(core, kinds); if (!hits.length && kinds) { hits = aliasHits(core, null); if (ctx.kind === 'math' && tokens(core).length < 2) hits = hits.filter(h => ['physics', 'econ', 'cs', 'eng'].includes(h.node.kind)); } /* one word from another subject ("induction", "integration") is not taken for a topic in this one */
  const strongHit = hits.some(h => h.len >= core.length * 0.8); /* "Project management" and "Cornell notes" are topics even though they contain a worksheet word */
  /* "Lesson 3: Order of operations" is a topic with its number; "Chapter 4 test" and "Unit 2 review" are not */
  const numbered = /^(?:unit|chapter|ch\.?|section|module|lesson)\s*\d+(?:[.-]\d+)?\s*[:.–—-]?\s*(?=\p{L})(.+)$/iu.exec(core), named = !!numbered && /\p{L}{3}/u.test(numbered[1]) && !RES_WORDS.test(numbered[1]) && !SHEET_WORD.test(numbered[1]); RES_WORDS.lastIndex = 0;
  const hasRes = !strongHit && !named && RES_WORDS.test(core); RES_WORDS.lastIndex = 0;
  const rest = clean1(core.replace(RES_WORDS, ' ').replace(/\b(for|on|the|of|and|review|a|an)\b/gi, ' ').replace(/[#:\-–\d]+/g, ' '));
  if (hasRes) {
    const h2 = rest.length >= 3 ? aliasHits(rest, kinds) : [];
    if (h2.length) { const best = h2.sort((a, c) => c.len - a.len)[0].node; return Object.assign(res, { status: 'ok', name: best.name, nodeIds: [best.id], conf: 'med', note: 'You wrote "' + orig + '", which sounds like a worksheet or test title. StudyMeadow used the topic named in it.', renamed: true }); }
    if (ev.size && ctx.hasMaterial) return Object.assign(res, { status: 'resource', conf: 'high', note: 'This looks like a title, not a topic. Your uploaded material is used for the real topics, so this is kept as a resource only.' });
    return Object.assign(res, { status: 'resource', conf: 'high', note: 'This looks like the title of a worksheet, packet or test, not a topic. StudyMeadow cannot see inside it unless you upload it or type what it covers.' });
  }
  if (hits.length) {
    hits.sort((a, c) => (c.len - a.len) || ((c.node.kind === ctx.kind) - (a.node.kind === ctx.kind))); const top = hits[0];
    const ids = hits.filter(h => (h.len >= top.len * 0.5 || h.node.mod === top.node.mod) && (ctx.kind !== 'math' || h.node.kind === top.node.kind)).map(h => h.node.id).slice(0, 3);
    const wordy = tokens(core).length > 7;
    if (wordy) { return Object.assign(res, { status: 'unclear', nodeIds: [top.node.id], conf: 'low', note: 'This reads like a description. StudyMeadow thinks it is about "' + top.node.name + '". Edit it or accept the suggestion.', options: [{ id: top.node.id, name: top.node.name, pick: true, why: 'Matched the words you used.' }] }); }
    const keep = !asked && core.length >= 3 && core === orig.replace(/[?!.]+$/, '') ;
    const origT = orig.replace(/[?!.]+$/, '').toLowerCase(); const sameWording = core.toLowerCase() === origT || core.toLowerCase() === origT.replace(/^(the|a|an)\s+/, ''); /* a leading "the" is not a different wording */
    if (asked || !sameWording) return Object.assign(res, { name: top.node.name, nodeIds: ids, conf: 'med', renamed: true, note: 'You wrote "' + orig + '". StudyMeadow read it as "' + top.node.name + '".' });
    return Object.assign(res, { name: cap(stripFiller(orig, true)), nodeIds: ids, conf: 'high', note: keep ? '' : '' });
  }
  /* 3. unknown wording */
  const words = tokens(core).length;
  if (!core || (words === 0 && !/[^\u0000-\u024f\u2000-\u2bff]/.test(core))) return Object.assign(res, { status: 'unclear', conf: 'low', note: 'StudyMeadow could not tell what this means.' });
  if (words > 8 || /\b(my teacher|said|we (did|learned|covered)|i think|something)\b/i.test(orig)) return Object.assign(res, { status: 'unclear', name: cap(core), conf: 'low', note: 'This reads like a description, and StudyMeadow does not recognise a topic in it. Edit it into a topic name, or keep it as written.' });
  return Object.assign(res, { name: cap(stripFiller(orig, true)), conf: 'unknown', note: '' });
}

/* ---------------- "Did you mean ...?" for a name the catalog does not know ---------------- */
/* The catalog's own wording is the dictionary. A word the catalog has never seen is replaced by its nearest catalog word, and the result is offered only when the
   corrected name then matches a topic. Nothing is renamed here: the review screen asks. Correct names from subjects outside the catalog must get nothing. */
let spellBook = null;
function spellWords() {
  if (spellBook && spellBook.size === NODES.length) return spellBook; /* catalog files add topics after this file loads */
  const words = new Set(), names = new Set();
  NODES.forEach(n => {
    /* whole words only: "magnet(ic|ism)" is written out as two words, and other cut-off stems are dropped */
    const src = n.re.source.toLowerCase().replace(/\[\\s-\]\+/g, ' ').replace(/\\[a-z]/g, ' ').replace(/([a-z]+)\(([a-z]+(?:\|[a-z]+)+)\)(\?)?(?![a-z(\[])/g, (m, a, ends, opt) => ' ' + ends.split('|').map(x => a + x).concat(opt ? a : []).join(' ') + ' ').replace(/[a-z]*\[[^\]]*\]\??[a-z]*/g, ' ').replace(/[a-z]+(?=\((?!\?:))|\)\??[a-z]+/g, ' ');
    (src.match(/[a-z]{4,}\??/g) || []).forEach(w => { if (w.endsWith('?')) { words.add(w.slice(0, -1)); words.add(w.slice(0, -2)); } else words.add(w); });
    (n.name.toLowerCase().match(/[a-z]{4,}/g) || []).forEach(w => { words.add(w); names.add(w); });
  });
  const byLen = {}; words.forEach(w => { if (w.length < 5) return; const e = { w, s: sound(w), named: names.has(w) }; (byLen[e.s.length] = byLen[e.s.length] || []).push(e); });
  return (spellBook = { size: NODES.length, words, byLen });
}
/* letters that sound alike are written alike, so "fotosinthesis" is close to "photosynthesis" */
function sound(w) { return w.replace(/ph/g, 'f').replace(/sh[uo]n/g, 'sion').replace(/ch|ck|[kq]/g, 'c').replace(/(?:t|s+|c)ion/g, 'sion').replace(/z/g, 's').replace(/y/g, 'i').replace(/(.)\1+/g, '$1'); }
const consonants = w => w.replace(/[aeiou]/g, '');
/* real words that sit one letter from a catalog word */
const NOT_TYPOS = new Set('etiology aetiology mixology compositing psychometrics braiding mediation'.split(' '));
const FOREIGN = /^(?:el|la|los|las|un|una|le|les|der|die|das|il|lo|gli)\s|(?:ci[oó]n|ciones|idad|idades|arios?|[bv]ios|[ai]ndo|mente|emas|jektive?n?)$/i;
const plainEnd = w => w.replace(/[aeo]?s?$/, '');
/* edits (insert, delete, replace, swap neighbours) between two words, giving up above max */
function edits(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1; let p2 = null, p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const c = [i]; let low = i; for (let j = 1; j <= b.length; j++) { let v = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (p2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1); c.push(v); if (v < low) low = v; } if (low > max) return max + 1; p2 = p; p = c; }
  return p[b.length];
}
function nearWords(word) {
  const book = spellWords(), s = sound(word), out = []; if (word.length < 5) return out;
  for (let len = s.length - 2; len <= s.length + 2; len++) (book.byLen[len] || []).forEach(e => {
    if (s[0] !== e.s[0]) return; const near = edits(s, e.s, 2), close = edits(word, e.w, 2), d = Math.min(near, close); if (d > 2) return; /* nearly every word stops here */
    if (NOT_TYPOS.has(word) || (plainEnd(e.w) === plainEnd(word) && e.w !== word + 'e' && e.w !== word.replace(/s$/, 'es'))) return; /* only the ending differs: a plural or another language ("planetas"), not a misspelling */
    const raw = close > 2 ? edits(word, e.w, 4) : close, vowelsOnly = consonants(s) === consonants(e.s);
    if (d === 2 && (word.length < 8 || !vowelsOnly)) return; /* two slips only when they are vowels: "cosmetology" is not "cosmology" */
    if (d && raw > 2) return; const short = word.length < 6 || (d > 0 && s.length < (vowelsOnly ? 7 : 8)); /* short words have too many real neighbours: see whole */
    out.push({ w: e.w, d: d + raw / 10 + (short ? 1 : 0), short, named: e.named });
  });
  return out.sort((a, b) => a.d - b.d || b.named - a.named || b.w.length - a.w.length).slice(0, 4);
}
/* Returns {name, nodeIds} or null. ctx = {kind, hscope} as in interpretEntry. */
function suggestSpelling(name, ctx) {
  ctx = ctx || {}; const orig = clean1(name); if (orig.length < 6 || orig.length > 80 || ctx.kind === 'lang' || FOREIGN.test(orig)) return null; /* words in another language are not misspelled English */
  const kinds = kindsFor(ctx.kind || 'other', ctx.hscope);
  const known = spellWords().words, parts = orig.split(/([A-Za-z]+)/); /* odd places hold the words */
  const isKnown = w => known.has(w) || known.has(w.replace(/s$/, '')) || STOP.has(w); let tries = [{ parts, fixed: [], whole: false }], strange = 0;
  for (let i = 1; i < parts.length; i += 2) { const w = parts[i].toLowerCase(); if (w.length < 4 || isKnown(w)) continue; const near = nearWords(w); if (!near.length) { strange++; continue; } tries = tries.flatMap(t => near.map(n => { const p = t.parts.slice(); p[i] = n.w; return { parts: p, fixed: t.fixed.concat(n.w), whole: t.whole || n.short }; })).slice(0, 16); }
  if (strange || !tries[0].fixed.length || aliasHits(orig, kinds).length) return null; /* nothing to correct, or the name is already a topic */
  for (const t of tries) {
    /* a short word counts only when the topic's wording is the whole name, so the other words back it up: "binary serch", but not "toners" */
    if (t.whole && parts.length < 5) continue;
    const fixed = t.parts.join(''), hits = aliasHits(fixed, kinds).filter(h => t.fixed.every(w => { const at = fixed.indexOf(w); return Math.min(at + w.length, h.at + h.len) - Math.max(at, h.at) >= w.length * 0.6; }) && (!t.whole || h.len >= fixed.length * 0.9)); /* the topic must be found in the corrected word itself */ if (hits.length) return { name: cap(fixed), nodeIds: hits.sort((a, b) => b.len - a.len).slice(0, 3).map(h => h.node.id) }; }
  return null;
}

/* ---------------- Goal prompt ---------------- */
const KNOWN_W = /\b(already (understand|know|get|have|mastered)|i (understand|know|get|am (good|comfortable|fine|confident))|comfortable with|good at|fine with|mastered|solid (on|with)|confident (in|with))\b/i;
const WEAK_W = /\b(struggle|struggling|weak|not (good|great) at|bad at|don'?t (understand|get|know|remember)|do not (understand|know)|trouble|hard time|need (help|work|practice)|confus|missing|forgot|rusty|behind|improve)\b/i;
const AREAS = [
  { re: /\b(basic|basics|fundamentals?|foundations?|introductory|intro)\b.*\b(algebra|math)\b|\b(basic|basics) (algebra|math)\b|\balgebra basics\b|\bbasic skills\b/i, nodes: () => NODES.filter(n => n.kind === 'math' && n.lv <= 2).map(n => n.id) },
  { re: /\b(the )?(basics|fundamentals|foundations?|introductory material|intro material)\b/i, nodes: ctxKind => NODES.filter(n => (n.kind === ctxKind || (ctxKind === 'other' && n.kind === 'math')) && n.lv <= (ctxKind === 'math' || ctxKind === 'other' ? 2 : 1)).map(n => n.id) },
  { re: /\balgebra\b/i, nodes: () => NODES.filter(n => n.kind === 'math' && n.lv <= 3 && /Algebra|Equations|Polynomials|Quadratics|Arithmetic/.test(n.mod)).map(n => n.id) },
  { re: /\bfractions?\b|\barithmetic\b/i, nodes: () => ['fractions', 'orderops', 'ints', 'percents'] }
];
function parseGoal(text, ctx) {
  ctx = ctx || {}; const t = clean1(text); const g = { text: t, direction: 'standard', known: [], weak: [], focus: {}, exam: false, conceptual: false, applied: false, reasons: [] };
  if (!t) return g;
  const clauses = t.split(/(?<=[.;!?])\s+|,\s*(?=but\b|and\b|so\b)|\bbut\b|\bhowever\b/i).map(clean1).filter(Boolean);
  const known = new Set(), weak = new Set(); const kinds = kindsFor(ctx.kind || 'other', ctx.hscope);
  clauses.forEach(c => {
    const isKnown = KNOWN_W.test(c), isWeak = WEAK_W.test(c);
    const ids = new Set(aliasHits(c, kinds).map(h => h.node.id)); AREAS.forEach(a => { if (a.re.test(c)) a.nodes(ctx.kind || 'other').forEach(id => ids.add(id)); });
    if (isKnown && !isWeak) ids.forEach(id => known.add(id)); else if (isWeak) aliasHits(c, kinds).forEach(h => weak.add(h.node.id));
  });
  weak.forEach(id => known.delete(id)); g.known = [...known]; g.weak = [...weak];
  const lc = t.toLowerCase();
  const adv = /\b(advanced|challenging|hard(er)? problems?|difficult problems?|skip (the )?(intro|basics|beginner|easy)|exam prep|exam preparation|already (understand|know|get) (the )?(basics?|fundamentals?|foundations?|intro))\b/.test(lc);
  const found = /(from (the )?(beginning|scratch|ground up|start)|foundation|prerequisite|beginner|build(ing)? up|build toward|gradually|fundamentals|catch up|start with the basics|assume i struggle|don'?t (understand|know) (the )?basics|never (learned|seen|taken)|\bbasics\b|rusty|(math|algebra|skills|background) (that )?i need|teach me the (math|algebra|skills))/.test(lc) || (/\bstruggle\b|\bweak\b/.test(lc) && /\b(algebra|basics|math)\b/.test(lc) && g.weak.length === 0 && !/\bbut\b/.test(lc)) || /teach(es)? me (everything|the skills)|skills (i|that i) need|what i need to know/.test(lc);
  if (adv && !/struggl/.test(lc)) { g.direction = 'advanced'; g.reasons.push('You said you already know the basics, so introductory topics StudyMeadow found are left out and no prerequisites are added.'); }
  else if (g.known.length && g.weak.length) { g.direction = 'targeted'; g.reasons.push('You said what you already understand and what you struggle with, so StudyMeadow skips what you know and focuses on what you named.'); }
  else if (found) { g.direction = 'foundations'; g.reasons.push('You asked to build up from the foundations, so StudyMeadow adds the prerequisite skills your topics rely on and teaches them first.'); }
  g.exam = /\b(exam|test|quiz|final|midterm|sat|act|ap)\b/.test(lc); g.conceptual = /\b(concepts?|understand why|not just memori[sz]e|actually understand|deeply|reasoning)\b/.test(lc);
  g.memorize = /\b(memori[sz]e|vocab(ulary)?|definitions?|flashcards?)\b/.test(lc) && !g.conceptual;
  g.applied = /\b(complete|solve|finish|do|work through|get through|ace|prepare for) (these|this|the|my) (\w+ )?(problems?|worksheet|assignment|packet|homework|questions?)\b|\bcomplete these\b|\bto (complete|solve|finish) (these|this)\b/.test(lc);
  if (g.exam) g.reasons.push('Exam mentioned: practice and review stay in every topic.');
  g.focusNodes = {}; [...g.weak].forEach(id => { g.focusNodes[id] = 1; });
  return g;
}

/* ---------------- Prerequisites and ordering ---------------- */
function ancestors(ids, depth, skip) {
  const out = new Map(); /* id -> {depth, via} */
  const walk = (id, d, via) => { if (d > depth) return; (BY[id] ? BY[id].pre : []).forEach(p => { if (!BY[p]) return; if (!out.has(p) || out.get(p).depth > d) out.set(p, { depth: d, via }); walk(p, d + 1, via); }); };
  ids.forEach(id => walk(id, 1, id)); skip && skip.forEach(x => out.delete(x)); return out;
}
/* Sort node ids so every prerequisite comes before what needs it; ties go easier first, then original order. */
function topoSort(ids, orderKey) {
  const set = new Set(ids); const deps = {}; ids.forEach(id => { deps[id] = new Set(); const stack = [...BY[id].pre]; const seen = new Set(); while (stack.length) { const p = stack.pop(); if (seen.has(p) || !BY[p]) continue; seen.add(p); if (set.has(p)) deps[id].add(p); else BY[p].pre.forEach(q => stack.push(q)); } });
  const idx = {}; NODES.forEach((n, i) => { idx[n.id] = i; });
  const out = []; const done = new Set(); let guard = 0, lastMod = null;
  while (out.length < ids.length && guard++ < 5000) {
    const ready = ids.filter(id => !done.has(id) && [...deps[id]].every(p => done.has(p)));
    let pool = ready.length ? ready : ids.filter(id => !done.has(id));
    const m = Math.min(...pool.map(id => BY[id].lv)); pool = pool.filter(id => BY[id].lv <= m + 1);
    pool.sort((a, b) => ((BY[b].mod === lastMod) - (BY[a].mod === lastMod)) || BY[a].lv - BY[b].lv || idx[a] - idx[b] || (orderKey[a] || 0) - (orderKey[b] || 0));
    const pick = pool[0]; out.push(pick); done.add(pick); lastMod = BY[pick].mod;
  }
  return out;
}
function prereqWarnings(orderedNames, nameToNodes) {
  /* orderedNames: study order; nameToNodes: name -> [ids]. Returns pairs where a topic comes before something it builds on. */
  const pos = {}; orderedNames.forEach((n, i) => (nameToNodes[n] || []).forEach(id => { if (pos[id] == null) pos[id] = i; }));
  const out = []; const ids = Object.keys(pos);
  ids.forEach(id => { const anc = ancestors([id], 6); anc.forEach((v, p) => { if (pos[p] != null && pos[p] > pos[id]) out.push({ topic: orderedNames[pos[id]], needs: orderedNames[pos[p]] }); }); });
  const seen = new Set(); return out.filter(w => { const k = w.topic + '>' + w.needs; if (seen.has(k) || w.topic === w.needs) return false; seen.add(k); return true; });
}

/* ---------------- Text from material -> topics ---------------- */
const ADMIN = /\b(grad(e|es|ing)|polic(y|ies)|syllabus|office hours?|attendance|late work|academic integrity|honou?r code|textbook|contact|calendar|schedule|supplies|rubric|points? (possible|each)|counts? for|worth|due date|extra credit|applications?|overview|resources?|assignments?|exams?)\b/i;
const GENERIC_SECTION = /^((first|second|third|another|alternative|simple|short|direct|formal)?\s*proofs?|statements?|history|see also|external links?|further reading|references?|notes|footnotes?|citations?|bibliography|sources?|etymology|background|special cases?|generali[sz]ations?|further generali[sz]ations?|intuitive explanation|explanation|definitions?|properties|uses|usage|contents?|navigation menu|examples?(:.*)?|example \d+.*|finding .*|solutions?|numerical solutions?|applications? in .*|in popular culture|legacy|criticism|related (topics|articles)|derivation|history and .*|overview)$/i;
const BAD_HEADING = /^(name|date|period|class|teacher|directions?|instructions?|example|examples|solution|solutions|answer|answers|answer key|problems?|practice|exercises?|review|quiz|test|homework|worksheet|notes|page|table of contents|contents|introduction|summary|conclusion|references|bibliography|appendix|index|figure|table|score|points?|show your work|do now|warm.?up|agenda|objectives?|learning objectives?|key terms?|vocabulary|questions?|section|part [a-z0-9]+|unit \d+|chapter \d+|lesson \d+)$/i;
// Separate teaching content from timetable columns and explicit exclusions.
// Keep the original line for citations, and never rewrite the source preview.
const WEEK_ROW = /^(?:weeks?|wk\.?|lecture)\s*\d+(?:\s*[-–]\s*\d+)?\s*[:|–—\t-]\s*(.+)$/i;
const BULLET = /^[-*•]\s+(.+)$/;
const DATE_CELL = /^(?:\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d{1,2}(?:,\s*\d{4})?)$/i;
const EXCLUSION = /^(?:not (?:covered |included )?(?:on|in|for) (?:the |this )?(?:exam|test|quiz|midterm|final)|do not study|excluded topics?)\b/i;
const LOGISTICS = /^(?:(?:extra|after[- ]school) (?:help|tutoring)|tutoring|course overview$|(?:course |grading |attendance |late work )polic(?:y|ies)|office hours?|instructor(?=\s*:)|grading (?:scale|breakdown)|academic integrity|(?:spring|winter|fall) break|no class(?:es)?|(?:required )?textbook|(?:reading \d+:\s*)?write (?:a |an )?(?:short )?reflection on (?:the |your )?(?:assigned |weekly )?(?:pages|reading))\b/i;
// Exam labels may introduce actual learning content as well as dates or marks.
// Keep the remainder as evidence even when it is not a clean standalone title.
const ASSESSMENT = /^(?:(?:midterm|final) )?(?:exam(?:ination)?|quiz|test|midterm|final)(?: \d+)?\b(?:\s*\([^)]{1,45}\))?(?: (?:review|topics|coverage|scope))?\s*(?:(?:will )?(?:covers?|includes?)\b\s*[:–—-]?|[:–—]| -|$)\s*/i;
// A test can be a statistical method. Look for an assessment label or
// a coverage predicate, not a standalone subject word.
const SCOPE_VERB = /\b(?:assess(?:es|ed)?|focus(?:es)? on|ask(?:s)? about|appear(?:s)? on|covers?|includes?|tests?|covered|included|tested|excludes?|excluded)\b/i;
const EXAM_SCHEDULE = /^(?:room [a-z]?\d+|monday|tuesday|wednesday|thursday|friday|saturday|sunday)(?:[ ,]+(?:(?:at )?\d{1,2}(?::\d\d)?(?: ?(?:am|pm))?|(?:in )?room [a-z]?\d+|(?:closed|open)[ -]book|\d+% of (?:the )?grade))*[.!]?$/i;
// These subject names use terms that also occur in assessment instructions.
const SUBJECT_TITLE = /^(?:if statements?|optional stopping theorem|without loss of generality|(?:random )?sampling without replacement|(?:gauss(?:ian)?|gauss-jordan) elimination|elimination reactions?|hypothesis test on (?:a |the )?(?:population )?(?:mean|proportion|variance))$/i;
const ASSESSMENT_CONTEXT = /\b(?:exam|quiz|midterm|final|test)(?: \d+)?\b/i;
const SCOPE_STATEMENT = /\b(?:is|are|be|was|were|(?:isn|aren|wasn|weren)['\u2019]t)\s+(?:not\s+)?(?:covered|included|tested|assessed|examined|featured|excluded)\b|\b(?:we|it|will|does|won['\u2019]t)\b.{0,80}\b(?:includes?|covers?|tests?|omits?|skips?)\b/i;
const NEGATIVE_LABEL = /\b(?:not (?:be )?(?:covered|included|tested|assessed|required|on (?:the |this )?(?:exam|test|quiz|midterm|final))|excluded|omitted|out of scope|do not study|don['\u2019]t study|you can skip|we are skipping)\b/i;
// Only standalone labels govern subsequent lines. Punctuation inside a
// heading's parenthetical note does not introduce an inline list.
function exclusionHeading(text) {
  const label = text.replace(/\s*\([^()]*\)\s*/g,' ').replace(/\s*:\s*$/, '').trim();
  if (/:\s*$/.test(text) && (OMIT_CLAUSE.test(label) || QUALIFIED.test(label)) &&
      /(?:cover|include|test|study|review|know|skip|omit|exclude|ignore|about|on|for|from|following|topics|material|questions|assessed|covered|included|tested)$/i.test(label)) return true;
  return /^(?:topics? )?(?:not (?:covered|included|tested|assessed|required)|excluded|omitted|out of scope|do not study)(?: topics?| material| (?:this|next) (?:semester|term|week|unit))?$/i.test(label) ||
    /^(?:topics? )?(?:not (?:covered |included |tested )?|excluded |omitted )(?:on|in|for|from) (?:the |this |our )?(?:(?:final|midterm) )?(?:exam|test|quiz|midterm|final)(?: \d+)?$/i.test(label);
}
const OMIT_CLAUSE = /\b(?:exclud(?:e[sd]?|ing)|omit(?:s|ted|ting)?|skip(?:s|ped|ping)?(?! lists?\b)|leaves? (?:.{1,90} )?out|left out|none|nothing|zero|besides|postponed|deferred|waived|exempt|off the (?:exam|test|list)|ruled out|ignore[ds]?|disregard|cannot|never|not(?!-)|out of scope|[a-z]+n['\u2019]t)\b/i;
const OTHER_EXAM = /\b(?:next|previous|last|later|future|earlier|another|different) (?:exam|quiz|test|midterm|final)\b/i;
const QUALIFIED = /\b(?:non[- ]?(?:examinable|assessed|testable|required)|(?:background|further|extra|supplementary) (?:reading|information|material) only|tentative\w*|time permitting|subject to change|moved to|rescheduled|off (?:the |this |our )?(?:syllabus|curriculum|agenda|schedule|table|list)|forget|minus|ran out|run out|out of time|time for|push(?:ed)?|put off|set aside|leave|delet\w*|discard\w*|scrap\w*|cut|cancel\w*|save[ds]? for|postpone\w*|reschedul\w*|after (?:the )?(?:exam|final|midterm|test|quiz)|no(?!-)|neither|nor|absent|missing|outside|beyond|irrelevant|unrelated|unimportant|instead|rather than|delay\w*|disregard|eliminat\w*|remov\w*|drop\w*|later term|next (?:term|semester|exam)|off limits|notwithstanding|except(?:ing)?|other than|without|optional|possibly|perhaps|probably|maybe|might|may|could|unless|if|unnecessary|unassessed|untested|unlikely|avoid|removed|dropped|cancelled|canceled)\b/i;
const AFFIRM_CLAUSE = /^(?:(?:the |this |our )?(?:(?:final|midterm) )?(?:exam|quiz|test|midterm|final|course)(?: \d+)?|we|it)?\s*(?:(?:will|does|do)\s+)?(?:covers?|includes?|tests?|assess(?:es)?|focus(?:es)? on|ask(?:s)? (?:questions )?about|is about|concentrate(?:s)? on|feature(?:s)?|emphasizes?)\s+(.+)$/i;
const PASSIVE_SCOPE = /^(.+?)\s+(?:will be|is|are)\s+(?:covered|included|tested|assessed|featured|examined)$/i;
function isScope(t) {
  return EXCLUSION.test(t) || /^(?:(?:covered|included|tested)\s*:|expect questions on |not (?:included|covered|tested)\s*:|(?:you (?:should|must|need to) )?(?:study|review)\s+.+\bbut\b|topics (?:covered|included)\s*:|you (?:are responsible for|will be asked about)|(?:we|it|you)\b.*\b(?:cover|include|test|skip)\w*\b)/i.test(t) ||
    (ASSESSMENT_CONTEXT.test(t) && (/\b(?:exam|quiz|midterm|final|test)\b.{0,60}\b(?:cover\w*|include\w*|omit\w*|exclude\w*|will|may|might|skip|on)\b|\b(?:the|this|our|on|for|in) (?:exam|quiz|midterm|final|test)\b(?! (?:statistic|velocity|step|value|result|score|case|stage|tube)\w*)/i.test(t) ||
      /^test(?: \d+)?\s+(?:on|includes?|covers?|excludes?|will|may|might|omits?|skips?|does|won['\u2019]t)\b/i.test(t))) ||
    (SCOPE_STATEMENT.test(t) && (OMIT_CLAUSE.test(t) || QUALIFIED.test(t) ||
      AFFIRM_CLAUSE.test(t) || PASSIVE_SCOPE.test(t.replace(/\.$/,'')) || /\b(?:but|and|while|whereas)\b|[,;]/i.test(t)));
}
// A substring hit in qualified prose is not evidence of exam coverage.
// Require every list item to be a complete catalog name or alias.
/* the same words are looked up many times while a long text is read */
let known = new Map(), knownFor = 0;
function explicitNode(label) {
  if (!label || label.length > 120) return false;
  if (knownFor !== NODES.length || known.size > 20000) { known = new Map(); knownFor = NODES.length; }
  if (!known.has(label)) known.set(label, findExplicit(label));
  return known.get(label);
}
function findExplicit(label) {
  label = label.replace(/^(?:the|an?)\s+/i,'');
  const lower = label.toLowerCase(), words = wordSet(label);
  if (/^dna (?:structure|replication)$/.test(lower)) return BY.dna;
  if (/^newton['\u2019]s laws$/.test(lower)) return BY.newton;
  if (/^mendel['\u2019]s laws$/.test(lower)) return BY.mendel;
  return NODES.find(n => {
    if (n.name.toLowerCase() === lower) return true;
    if (n.anchors && !n.anchors.some(a => words.has(a))) return false;
    const hit = rxOf(n).exec(label);
    if (!hit || hit.index) return false;
    // Catalog patterns include plurals and word stems. Complete the
    // last word only, never absorb an extra qualifier or another topic.
    const tail = lower.slice(hit[0].length);
    return !tail || /^(?:s|es)$/.test(tail) ||
      (/[a-z]{5}$/i.test(hit[0]) && /^[a-z]+$/.test(tail) && n.name.toLowerCase().includes(lower));
  });
}
// Prefer a whole catalog label over splitting its internal conjunction.
function topicListMatches(content) {
  const topics = [];
  for (const group of content.split(/\s*,\s*(?:and\s+)?/i)) {
    const items = group.split(/\s+and\s+/i);
    for (let i=0; i<items.length;) {
      let end = Math.min(items.length,i+4);
      while (end>i && !explicitNode(items.slice(i,end).join(' and '))) end--;
      if (end===i) return null;
      topics.push(items.slice(i,end).join(' and '));
      i = end;
    }
  }
  return topics;
}
// Keep topic lists intact. A second predicate starts a new clause.
function scopeParts(text) {
  const parts = [];
  const predicate = t => /\b(?:will|would|shall|is|are|does|do|was|were|has|have)\b/i.test(t) || AFFIRM_CLAUSE.test(t.trim()) || OMIT_CLAUSE.test(t) || (SCOPE_VERB.test(t) && !/\btests?\s*$/i.test(t.trim())) ||
    /\b(?:is|are|will be) on\b/i.test(t);
  for (const clause of text.split(/\b(?:but|whereas|while(?! loops?\b)|although|though|yet|however)\b|[;.]|,(?=\s*(?:not|never)\b)/i)) {
    let part = '', join = '', hasPredicate = false;
    for (const piece of clause.split(/(,\s*(?:and\s+)?|\s+and\s+)/i)) {
      if (!piece) continue;
      if (/^(?:,|\s+and\s+)/i.test(piece)) { join = piece; continue; }
      const next = predicate(piece);
      if (hasPredicate && next) {
        parts.push(part);
        part = '';
      }
      part += (part ? join : '') + piece;
      hasPredicate = hasPredicate || next;
    }
    if (part.trim()) parts.push(part);
  }
  return parts.map(p => p.trim().replace(/,$/, '').trim()).filter(Boolean);
}
function parseScope(text) {
  const kept = [], omitted = [], unclear = [], titles = [];
  let unresolved = false;
  // Remove complete parenthetical exceptions before splitting a list.
  const statement = text
    .replace(/^(?:the )?next (exam|midterm|quiz|test|final) (?=(?:will )?(?:cover|include))/i,'$1 ')
    .replace(/([;.])\s*(?:midterm|final|exam|test|quiz)(?: \d+)?\s*:\s*/ig,'$1 covers ')
    .replace(/\bnot only (.+?) but also /ig,'$1 and ')
    .replace(/,\s*(?:only|just)\s+([^.;]+?)(?:\s+(?:is|are|will be))?(?=[.;]|$)/i,
      (all,items) => topicListMatches(items) ? '; covers '+items : all)
    .replace(/\s*[(\[]([^()[\]]+)[)\]]/g, (all,note) => {
      if (/\b(?:calculators?|pencils?|pens?)\b/i.test(note) && !SCOPE_VERB.test(note)) return '';
      const exception = /^(.+?)\s+(?:(?:is|are|will be) )?(?:excluded|omitted|skipped|not (?:included|tested|assessed|covered|required|on .+))$/i.exec(note);
      if (!exception) return all;
      omitted.push(exception[1]);
      return '';
    })
    .replace(/\s*[(\[]\s*(?:but )?(?:not|no|except(?: for)?|excluding|omit|without)\s+([^()\[\]]+)[)\]]/ig, (all,label) => {
      if (!topicListMatches(label)) return all;
      omitted.push(label);
      return '';
    })
    .replace(/^expect questions on /i,'covers ')
    .replace(/\.\s*(?:homework|assignment) \d+ (?:is )?due [a-z]+\.?$/i,'.')
    .replace(/^(?:you (?:should|must|need to) )?(?:study|review)\s+/i,'covers ')
    .replace(/\s+without\s+([^.;]+)(?=\.?$)/i,(all,list)=>topicListMatches(list) ? ', not '+list : all)
    // Establish the end of the included list before splitting any of
    // its conjunctions. The exception may itself contain a list.
    .replace(/\s+(?:[-\u2013\u2014/]\s*)?(?:except(?: for)?|excluding|omitting)\s+/ig, ', not ')
    .replace(/\s+[-\u2013\u2014/]\s*(?=(?:not|excludes?|omits?|skips?)\b)/ig,'; ')
    .replace(/^topics (?:covered|included)\s*:\s*/i,'covers ')
    .replace(/^(?:you|students) (?:will be|are) (?:tested on|responsible for|asked about) /i,'covers ')
    .replace(/\.\s*(?:bring|use) (?:a |an |your )?(?:pencils?|pens?|calculators?)\.?$/i,'.')
    .replace(/\s*\(ch(?:apter)?\.?\s*\d+\)/ig, '')
    .replace(/\.\s*no calculators?(?: allowed)?\.?$/i, '.');
  for (const part of scopeParts(statement)) {
    if (OTHER_EXAM.test(part)) { unclear.push(part); continue; }
    const negative = /^(?:not|never)\s+(.+)$/i.exec(part);
    // An unknown excluded noun is independent of the included list.
    // A qualification about the assessment itself can cancel that list.
    if (negative && !/:\s*\S/.test(part) && /^(?:on (?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|\d+)|always|necessarily|definitely|certain\w*|sure|guaranteed|confirmed|final\w*|announced|posted|firm|known|likely|expected|decided|yet|until|this|all|every|any|(?:on|in|for) (?:the |this )?(?:exam|quiz|test|midterm|final)|if|unless|when|really|actually|anymore|after all|going to|at all)\b/i.test(negative[1])) unresolved = true;
    // A title beginning with "Never" after an active verb is uncertain.
    const predicateText = part.replace(/^(.*?\b(?:covers?|includes?|tests?)\s+)never\s+/i,'$1');
    if (EXCLUSION.test(part) || NEGATIVE_LABEL.test(part) || OMIT_CLAUSE.test(predicateText)) {
      // A negative token inside a longer affirmative or compound clause
      // does not prove that every mention in that clause was excluded.
      if (AFFIRM_CLAUSE.test(part) || /\band\b.*\b(?:will|does|is|are|was|were|[a-z]+n[\x27\u2019]t)\b/i.test(part) || /[()[\],:]|\b(?:only|just|instead|also|except)\b/i.test(part)) unclear.push(part);
      omitted.push(part);
      continue;
    }
    const bare = part.replace(/^(?:(?:included|covered) topics|topics (?:covered|included)|included|covered)\s*:\s*/i,'covers ').replace(/\s+on (?:the |this )?(?:final |midterm )?(?:exam|quiz|test|midterm|final)(?: \d+)?$/i, '');
    const match = AFFIRM_CLAUSE.exec(bare) || PASSIVE_SCOPE.exec(bare) ||
      (omitted.some(t=>/\b(?:covered|tested|included|on the exam)\b/i.test(t)) && /^(.+?) (?:is|are|will be)$/i.exec(bare)) ||
      /^(.+?)\s+(?:will be|is|are|(?:will )?(?:appear|show up|come up)s?) (?:on|in) (?:the |this )?(?:(?:final|midterm) )?(?:exam|quiz|test|midterm|final)(?: \d+)?$/i.exec(part);
    if (match) {
      const content = match[1].trim().replace(/^(?:only|both)\s+/i,'');
      const topics = topicListMatches(content);
      if (topics) { kept.push(...topics); continue; }
      if (!QUALIFIED.test(content) && (!SCOPE_VERB.test(content) || /\btests?$/i.test(content))) titles.push(content);
    }
    if (!match && !SCOPE_VERB.test(part)) unresolved = true;
    unclear.push(part);
  }
  if (unresolved || LOGISTICS.test(statement) || /\b(?:homework|office hours|assignment|reading packet)\b/i.test(statement)) {
    return {kept:[], unclear:unclear.concat(kept), omitted, titles};
  }
  // A broad catalog regex can match several different lessons. Compare
  // the actual terms, so excluding a subtopic cannot veto its parent.
  const key = t => t.toLowerCase().replace(/\bcellular respiration\b/g,'cell respiration')
    .replace(/^(?:the|an?)\s+/,'').replace(/^([a-z])(\+\+|#)(?![^\s])/,(m,a,b)=>a+(b==='#'?' sharp':' plus')).replace(/[^a-z0-9]+/g,' ').trim(); /* C, C++ and C# are three things */
  const disputed = omitted.concat(unclear).flatMap(t =>
    t.split(/\s*,\s*|\s+(?:and|or)\s+/i).map(term => {
      const subject = /^(.+?)\s+(?:is|are|will|was|were|[a-z]+n['\u2019]t)\b/i.exec(term);
      const object = subject && explicitNode(subject[1]) ? subject[1] : term.replace(/^.*?\b(?:covers?|includes?|excludes?|omits?|skips?|not|never|excluding|except)\s+/i,'')
        .replace(/^(?:be )?(?:cover|include|test|on)\s+/i,'')
        .replace(/\s+(?:is|are|will|was|were|won['\u2019]t)\b.*$/i,'');
      return key(object);
    }));
  const confirmed = kept.filter(topic => {
    const name = key(topic);
    const canonical = key(explicitNode(topic).name);
    const conflict = disputed.includes(name) || disputed.includes(canonical);
    if (conflict) unclear.push(topic);
    return !conflict;
  });
  return {kept:confirmed, omitted, unclear, titles, disputed};
}
function scopeQuote(text, topic) {
  // Preserve source spelling and whitespace even when scopeParts rebuilt a list.
  const words = topic.slice(0,140).split(/\s+/).map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const hit = new RegExp(words.join('\\s+'), 'i').exec(text);
  const start = hit ? Math.max(0, hit.index + hit[0].length - 140) : 0;
  return text.slice(start, start + 140);
}
// A restriction on an event, assignment or deadline is not evidence
// about the lesson. Classify each note separately so a reminder cannot
// hide an exclusion in the adjacent column.
function restrictsWeeklyTopic(note) {
  const t = note.trim();
  if (!t) return false;
  if (/^(?:last day to|drop deadline|office hours?|late work|review for|review (?:the )?(?:previous|last) exam|read (?:ch\.|chapter) \d|(?:do )?(?:problems?|exercises?) \d|not (?:graded|cumulative)|no class|(?:didn['\u2019]t|did not) meet|(?:lab:\s*)?(?:do not|don['\u2019]t) (?:bring|forget))\b/i.test(t)) return false;
  const event = /^(?:(?:no|optional) )?(?:quiz|test|lab(?: report)?|homework|assignment|reading|project(?: proposal)?|class|lecture|tutorial|workshop)(?: \d+)?\b/i;
  if (event.test(t) && !/\b(?:cover\w*|include\w*|exclud\w*|tested|assess\w*|on (?:the )?(?:exam|final|midterm))\b/i.test(t)) return false;
  return OTHER_EXAM.test(t) || OMIT_CLAUSE.test(t) || NEGATIVE_LABEL.test(t) ||
    (QUALIFIED.test(t) && !SUBJECT_TITLE.test(t)) ||
    /\b(?:later|after|next (?:week|unit|year)|defer\w*|off (?:the )?exam)\b/i.test(t);
}
function teachingLines(lines) {
  const out = [];
  const plain = lines.length <= 80 && lines.every(l => !l.h && !BULLET.test(l.t) && headingScore(l) &&
    !/\b(?:is|are|was|were|will|your|our|we|you|they|please|must|should|can|could|has|have)\b/i.test(l.t));
  const list = lines.length >= 2 && lines.length <= 80 && lines.every(l =>
    l.t.length <= 70 && l.t.split(/\s+/).length <= 7 && !/[.!?;:]$/.test(l.t) &&
    !/^(?:submit|bring|read|complete|due|write|email|turn in)\b/i.test(l.t.replace(BULLET,'$1')) &&
    (BULLET.test(l.t) || plain));
  // The public page reader flattens HTML table cells into spaces.
  const table = lines.filter(l => /^week\s+\d+\s+\S/i.test(l.t)).length >= 2;
  const topicsHeading = /^(?:(?:(?:key|exam|midterm|final|review|study|included|required|test|quiz)(?: \d+)? )?topics(?: (?:covered|included))?(?: (?:for|in|on) (?:the |this )?(?:exam|test|final|quiz|midterm)(?: \d+)?)?|(?:included |covered )?(?:on|in) (?:the |this )?(?:exam|test|quiz|final|midterm)|learning objectives)\s*:?$/i;
  const nextSection = /^(?:(?:next|new) (?:unit|chapter|module|lesson)|(?:unit|chapter|module|lesson|section)\s+\d+)\b/i;
  let excluded = null, topicList = false, skipped = 0, checkScope = false;
  for (const line of lines) {
    // An exclusion heading governs the following rows, even when it contains a scope verb.
    const reminder = /\b(?:(?:not|never|don[\x27\u2019]t) (?:to )?(?:forget|skip|miss|omit|ignore))\b.*:$/i.test(line.t);
    if (!reminder && exclusionHeading(line.t)) {
      topicList = false;
      const uncertain = !OMIT_CLAUSE.test(line.t) && QUALIFIED.test(line.t) && !/\bno\b/i.test(line.t);
      excluded = {depth:line.h, style:null, uncertain};
      if (uncertain) { checkScope = true; continue; }
      skipped++;
      continue;
    }
    const weekly = WEEK_ROW.exec(line.t) || (table && /^week\s+\d+\s+(.+)$/i.exec(line.t));
    const isBullet = BULLET.test(line.t);
    const assessment = !isBullet && ASSESSMENT.test(line.t);
    const bracketed = assessment && /^((?:(?:midterm|final) )?(?:exam|quiz|test|midterm|final)(?: \d+)?)\s*\((.+)\)\s*$/i.exec(line.t);
    const title = !isBullet && (reminder || topicsHeading.test(line.t) || (assessment && !bracketed && !line.t.replace(ASSESSMENT,'')));
    if (excluded) {
      // A structural exclusion ends at a peer heading. In unstructured text
      // consume only the adjacent run of list items, not the rest of the file.
      const style = isBullet ? 'bullet' : /^\d+[.)]\s/.test(line.t) ? 'number' : 'plain';
      const prose = style === 'plain' && (/[.?!]$/.test(line.t) || line.t.split(/\s+/).length > 9);
      const boundary = excluded.depth ? line.h && line.h <= excluded.depth :
        line.h || /:$/.test(line.t) || prose || (excluded.style && style !== excluded.style);
      if (weekly || title || assessment || nextSection.test(line.t) || boundary) excluded = null;
      else {
        excluded.style = style;
        if (excluded.uncertain) out.push({t:line.t.replace(BULLET,'$1'), h:0, original:line.t, reviewTitle:true, reviewOnly:true, scopeReview:true});
        else skipped++;
        continue;
      }
    }
    if (!isBullet) topicList = title;
    if (title) continue;
    const bullet = topicList && isBullet;
    let t = bracketed ? bracketed[1]+': '+bracketed[2] : line.t;
    if (weekly) {
      const cells = weekly[1].split(/\s*[|\t]\s*/);
      if (cells.length > 1 && DATE_CELL.test(cells[0])) cells.shift();
      // A trailing scope note qualifies the row regardless of delimiter.
      const notes = cells.slice(1).concat(cells[0].split(';').slice(1));
      if (notes.some(restrictsWeeklyTopic)) {
        checkScope = true;
        out.push({t:cells[0],h:0,original:line.t,reviewOnly:true,scopeReview:true,reviewTitle:true});
        continue;
      }
      t = cells[0].trim().replace(/\s+(?:chapters?|ch\.?|pages?|pp\.?)\s+\d+(?:[-–]\d+)?$/i,'');
    } else if (list || bullet) t = t.replace(BULLET, '$1');
    // Handle each weekly objective independently of adjacent quiz reminders.
    const objectives = weekly ? t.split(';',33) : [t];
    if (objectives.length>32) {
      checkScope = true;
      out.push({t,h:0,original:line.t,reviewOnly:true,scopeReview:true});
      continue;
    }
    for (let cell of objectives) {
      cell = cell.trim();
      if (!cell || /^(?:quiz|exam|midterm|final|test)(?: \d+)?(?: review)?(?: (?:on )?(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday))?[.!]?$/i.test(cell)) continue;
      if (/^(?:submit|bring|turn in)\b/i.test(cell) && !ASSESSMENT_CONTEXT.test(cell)) continue;
      const label = ASSESSMENT.test(cell);
      if (label) {
        const content = cell.replace(ASSESSMENT,'').trim();
        if (!content || DATE_CELL.test(content) || EXAM_SCHEDULE.test(content) ||
            /^(?:online|in[ -](?:person|class)|remote|virtual|take[ -]home|multiple[ -]choice|tbd|tba|(?:open|closed)[ -]book|cumulative)[.!]?$/i.test(content) ||
            /^\d+(?:\.\d+)?\s*%(?: of (?:the |your )?(?:course |final )?(?:grade|mark))?[.!]?$/i.test(content)) continue;
        cell = 'covers ' + content;
      }
      const body = cell.replace(BULLET,'$1');
      if (OTHER_EXAM.test(body) && !label && !isScope(body)) {
        checkScope = true;
        out.push({t:body,h:0,original:line.t,reviewOnly:true,scopeReview:true});
        continue;
      }
      if (label || (!SUBJECT_TITLE.test(body) && isScope(body))) {
        const {kept, omitted, unclear, titles=[], disputed=[]} = parseScope(body);
        for (const t of titles) out.push({t,h:0,original:line.t,reviewTitle:true,reviewOnly:true});
        if (omitted.length) {
          if (weekly) out.push({t:body,h:0,original:line.t,reviewTitle:true,reviewOnly:true});
          skipped++;
        }
        for (const topic of kept) {
          const name = explicitNode(topic).name.toLowerCase();
          const narrower = disputed.some(t => t && name.includes(t) && !topic.toLowerCase().includes(t));
          if (narrower) out.push({t:cap(topic), h:2, original:scopeQuote(line.t,topic), objective:true});
          else out.push({t:topic, h:0, original:scopeQuote(line.t,topic), reviewTitle:true, explicitScope:true});
        }
        if (unclear.length) {
          checkScope = true;
          out.push({t:unclear.join(' '), h:0, original:line.t, reviewOnly:true, scopeReview:true});
          if ((label || weekly || line.h || isBullet) && !omitted.length) out.push({t:label ? cell.slice(7) : cell, h:0, original:line.t, reviewTitle:true, reviewOnly:true});
        }
        continue;
      }
      // Unrecognized negatives and conditions cannot count as evidence.
      // Preserve the original title and let the student choose any matches.
      if (!LOGISTICS.test(body) && (OMIT_CLAUSE.test(body) || NEGATIVE_LABEL.test(body) ||
          (QUALIFIED.test(body) && !SUBJECT_TITLE.test(body)))) {
        checkScope = true;
        out.push({t:body, h:0, original:line.t, reviewOnly:true, scopeReview:true, reviewTitle:true});
        if (!weekly && NEGATIVE_LABEL.test(body)) skipped++;
        continue;
      }
      if (/^tests? of \S/i.test(cell) && !weekly && !bullet && !list && !line.h) {
        out.push({t:cell,h:0,reviewTitle:true,reviewOnly:true});
        continue;
      }
      if (EXCLUSION.test(cell) || LOGISTICS.test(cell) || /^(?:submit|bring|turn in)\b/i.test(cell) || /\bnot (?:covered |included )?(?:on|in) (?:this |the )?(?:exam|test|quiz)\b/i.test(cell)) continue;
      if (!weekly && !list && !bullet) { out.push(line); continue; }
      if (DATE_CELL.test(cell)) continue;
      if (headingScore({t:cell}, true)) out.push({t:cell, h:2, original:line.t, objective:true});
      else if (weekly) out.push({t:cell, h:0, original:line.t, reviewTitle:true});
      else out.push({t:cell, h:0, original:line.t});
    }
  }
  return {lines:out, skipped, checkScope};
}

function headingScore(line, explicit = false) {
  const t = line.t; if (!t || t.length < 3 || t.length > 90 || ADMIN.test(explicit ? t.replace(/\bpolic(?:y|ies)\b/ig, '') : t)) return 0;
  const label = explicit ? t.replace(/^(?:test|final)[ -](?=[a-z])/i, '') : t;
  RES_WORDS.lastIndex = 0; if (RES_WORDS.test(label.replace(/^(chapter|unit|section|module|lesson)\s*\d+\s*[:.-]?\s*/i, '')) && !/\b(and|of)\b/i.test(t) ) { RES_WORDS.lastIndex = 0; return 0; } RES_WORDS.lastIndex = 0; if (/[.?!]$/.test(t) || /^\d+[.)]?$/.test(t)) return 0;
  const words = t.split(/\s+/).length; if (words > 9 || words < 1) return 0;
  const cleaned = t.replace(/^((chapter|unit|section|module|lesson|topic|part)\s*)?[\dIVX]+([.:)-]\d+)*[.:)\s-]+/i, '').trim();
  if (!cleaned || BAD_HEADING.test(cleaned) || GENERIC_SECTION.test(cleaned) || /^\d/.test(cleaned) || /@|https?:/.test(cleaned)) return 0;
  if (/\b\d{3,}\b/.test(cleaned) && words > 4) return 0;
  return cleaned.length >= 3 ? 1 : 0;
}
function cleanHeading(t) { return cap(clean1(t).replace(/^((chapter|unit|section|module|lesson|topic|part)\s*)?[\dIVX]+([.:)-]\d+)*[.:)\s-]+/i, '').replace(/[:\-–]+$/, '').trim()); }

/* lines: [{t:text, h:0..3}] ; returns {found:[node hits], heads:[heading topics], modules:[...]} */
function analyzeLines(lines, srcName, ctx, opts) {
  ctx = ctx || {}; opts = opts || {};
  const plan = opts.outline, filtered = opts.coverage && (plan ? outlineLines(plan) : teachingLines(lines));
  if (filtered) lines = filtered.lines;
  const counts = Object.create(null);
  lines.forEach(l => { const k = l.t.toLowerCase(); counts[k] = (counts[k] || 0) + 1; });
  // Page furniture must not vote for a subject, count as body evidence or
  // exhaust the match limit before the real passage. Keep it for review below.
  const evidenceLines = opts.coverage ? lines.filter(l => !l.reviewOnly && (!l.h || l.objective || counts[l.t.toLowerCase()] <= 3)) : lines;
  const text = evidenceLines.map(l => l.t).join('\n').slice(0, 700000);
  let kinds = kindsFor(ctx.kind || 'other', ctx.hscope);
  /* One cheap pass over the whole text first: only topics whose wording appears somewhere are looked at line by line (the catalog has thousands) */
  const words = wordSet(text);
  const present = NODES.filter(n => (!kinds || (kinds.has(n.kind) && scopeOk(n, kinds))) && (!n.anchors || n.anchors.some(a => words.has(a))) && rxOf(n).test(text));
  if (!kinds) { /* unknown class: pick the subject the text itself points to */
    const tally = {}; present.forEach(n => { if (n.w) return; const m = text.match(rxG(n)); if (m) tally[n.kind] = (tally[n.kind] || 0) + m.length; });
    const top = Object.keys(tally).sort((a, b) => tally[b] - tally[a])[0]; if (top) { ctx = Object.assign({}, ctx, { kind: top }); kinds = kindsFor(top, ctx.hscope); }
  }
  const found = []; const inKinds = present.filter(n => !kinds || (kinds.has(n.kind) && scopeOk(n, kinds)));
  const headLines = evidenceLines.filter(l => l.h);
  inKinds.forEach(n => {
    const re = rxG(n); let count = 0, first = null; const quotes = [], body = [];
    for (const l of evidenceLines) { if (n.w && ADMIN.test(l.t) && !l.h) continue; re.lastIndex = 0; const c = (l.t.match(re) || []).length; if (c) { if (opts.coverage && !l.h && body.length < 2) body.push(l); count += c; if (quotes.length < 2) quotes.push((l.original || l.t).slice(0, 140)); if (!first) first = l; } if (count > 500) break; }
    const rx = rxOf(n); const inHeading = headLines.some(l => rx.test(l.t));
    const scale = Math.min(4, 1 + Math.floor(evidenceLines.length / 120)); if (count >= (inHeading || body.some(l=>l.explicitScope) ? 1 : Math.max(scale, n.min || 0, n.w ? 2 : 1))) found.push({ id: n.id, count, quotes, body, inHeading, src: srcName });
  });
  /* Headings that the graph does not know: keep as topics only when they look like topic names */
  const nodeMatched = l => inKinds.some(n => rxOf(n).test(l.t));
  const heads = []; let curMod = null;
  // The heading filter controls automatic picks, not what a student may review.
  // Keep usable titles even when no catalog entry exists or repeats are rare.
  let skippedTitles = 0;
  function recoverTitle(l) {
    if (!opts.coverage) return;
    const name = clean1(l.t);
    if (!name) return;
    if (name.length > 120 || /https?:|@/i.test(name) || !/\p{L}/u.test(name) || BAD_HEADING.test(name)) {
      skippedTitles++;
      return;
    }
    heads.push({ name, mod: curMod, src: srcName, filtered: true, quote: (l.original || l.t).slice(0, 140) });
  }
  // Uncertain mentions may be offered for review but never vote for a subject.
  const pending = lines.filter(l => l.scopeReview);
  if (pending.length) {
    const reviewText = pending.map(l=>l.t).join('\n').slice(0,700000);
    const reviewWords = wordSet(reviewText);
    for (const n of NODES) {
      if (kinds && (!kinds.has(n.kind) || !scopeOk(n,kinds))) continue;
      if (n.anchors && !n.anchors.some(a=>reviewWords.has(a))) continue;
      const rx = rxOf(n);
      if (!rx.test(reviewText) || found.some(f=>f.id===n.id)) continue;
      const line = pending.find(l=>rx.test(l.t));
      if (line) recoverTitle({t:n.name, original:scopeQuote(line.original,rx.exec(line.t)[0])});
    }
  }
  const hasH1 = lines.some(l => l.h === 1 && headingScore(l)); const hasSub = lines.some(l => l.h >= 2 && headingScore(l));
  lines.forEach(l => {
    if (l.reviewTitle) {
      // A direct match already carries this same citation and catalog label.
      if (found.some(f => f.body.includes(l) && (l.explicitScope || BY[f.id].name.toLowerCase() === l.t.toLowerCase()))) return;
      return recoverTitle(l);
    }
    if (!l.h) return;
    if (!l.trusted && !headingScore(l, l.objective)) return recoverTitle(l);
    // Preserve the entire label. A number can distinguish repeated labs and
    // the initial in a scientific name can look like a Roman numeral.
    const name = opts.coverage ? clean1(l.t) : cleanHeading(l.t);
    if (!name || (!l.trusted && BAD_HEADING.test(name))) return recoverTitle(l);
    if (!opts.coverage && counts[l.t.toLowerCase()] > 3) return; /* a heading that repeats on every page is a running header */
    if (hasH1 && hasSub && l.h === 1) { recoverTitle(l); curMod = name; return; }
    if (!opts.coverage && nodeMatched(l)) return;
    if (!opts.coverage && opts.strictHeads && found.length >= 4) return; /* long web pages: headings are page structure once the known topics were found */
    heads.push({ name, mod: l.mod || curMod, src: srcName, objective: l.objective, repeated: !l.objective && counts[l.t.toLowerCase()] > 3, quote: (l.original || l.t).slice(0, 140) });
  });
  // In a coverage review the proposal reconciles exact headings across sources.
  if (opts.coverage) return { found, heads, skippedTitles, outline: !!filtered.outline, checkScope:filtered.checkScope, excluded:filtered.skipped, kind: ctx.kind || 'other', lineCount: lines.length };
  /* merge duplicates and near-duplicates */
  const merged = []; heads.forEach(h => { const e = merged.find(x => sameTopic(x.name, h.name)); if (e) { e.count++; } else merged.push(Object.assign({ count: 1 }, h)); });
  return { found, heads: merged, kind: ctx.kind || 'other', lineCount: lines.length };
}

/* ---------------- A syllabus pasted into the Topics box ---------------- */
/* Typed names are the student's own choice, so nothing is judged until the text looks like a syllabus: three or more lines that carry a week or a date, or are
   course information, with at least one of the latter. Then the course information comes back unticked, never removed. The rules look for a label or a whole
   phrase, not a word: "Monetary policy", "Break-even analysis" and "Contact forces" are topics. */
const ROW_START = /^(?:(?:weeks?|wk\.?|lecture|class|session|day)\s*\d+(?:\s*[-–]\s*\d+)?(?=\W|$)|(?:\d{1,2}\/\d{1,2}(?:\/\d{2,4})?|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s+20\d\d)?)(?:\s*[-–]\s*(?:\d{1,2}\/\d{1,2}|(?:[a-z]{3,9}\.?\s+)?\d{1,2}))?(?=\W|$)|(?:mon|tues?|wed(?:nes)?|thu(?:rs)?|fri|sat(?:ur)?|sun)(?:day)?\b(?=[,.:\s]+(?:\d|[a-z]{3,9}\.?\s+\d)))[\s:.,|–—-]*/i;
const NO_CLASS = /^(?:(?:(?:fall|autumn|winter|spring|summer|mid-?term|thanksgiving|christmas|holiday|easter|semester)\s+(?:break|recess|holidays?|vacation)|reading (?:week|days?)|study (?:week|days?)|thanksgiving(?: day)?|labor day|memorial day|veterans['’]? day|presidents['’]? day|(?:mlk|martin luther king(?:,? jr\.?)?) day|(?:university|campus|school|college) (?:is )?closed)\s*(?:$|[-–—:(,.])|(?:holiday|break|recess)$|no (?:class(?:es)?|lectures?|labs?|school|meetings?)\s*(?:$|[-–—:(,.!]|on\b|due\b|today\b|this\b))|\bno class(?:es)?\s*[).!]*$/i;
const PERSON_OR_PLACE = /^(?:(?:course |lead )?instructors?|professors?|lecturers?|teachers?|teaching assistants?|tas?|graders?|e-?mail|phone|contact(?: info(?:rmation)?)?|offices?|rooms?|classrooms?|meeting times?|class times?|lecture times?|credits|credit hours|prerequisites?|co-?requisites?|crn|course (?:number|code|title|website)|website|zoom(?: link)?)\s*:\s*\S|^(?:instructor|professor|ta|e-?mail|phone)\s+[-–—]\s|^location\s*:.*(?:\b(?:room|hall|building|bldg|online|zoom|campus)\b|\d{2,})|^(?:office|student|drop-?in) (?:hours?|hrs?)\b|^(?:room|rm\.?)\s+[a-z]?-?\d+[a-z]?$|\S@\S+\.\S|\bhttps?:\/\/|\bwww\.\S/i;
const RULES_TEXT = /^(?:grades|grading)(?: (?:scale|breakdown|polic(?:y|ies)|distribution|criteria|weights?))?\s*(?::|$)|^(?:evaluation|assessments?)\b.*%|^(?:attendance|participation|late (?:work|assignments?|submissions?|homework)|extra credit) (?:is|are|will|must|may|counts?|loses?|not|\d)\b|^students? .*\baccommodations\b|^grad(?:e|ing) (?:scale|breakdown|polic(?:y|ies)|distribution)\b|^(?:attendance|participation|late (?:work|assignments?|submissions?|homework)|make-?up (?:work|exams?|tests?|quizzes)|extra credit|cell ?phones?|electronics|laptops?|class(?:room)?|course|department|university|college|academic (?:integrity|honesty|misconduct)|plagiarism|cheating|email|communication) polic(?:y|ies)\b|^(?:attendance|late (?:work|assignments?|submissions?|homework)|extra credit|accommodations|title ix)\s*:|^make-?up (?:exams?|tests?|quizzes|work)\b|^(?:academic (?:integrity|honesty|misconduct)|plagiarism|honou?r code)\s*(?:$|[:–—-])|^(?:disability|accessibility) (?:services?|statement|accommodations?|resources)\b|^(?:required|recommended|course|class|optional) (?:text ?books?|texts?|readings?|materials|supplies)\b|^text(?:s| ?books?)?\s*:|^(?:(?:course|class|lecture|weekly|tentative|reading) )*(?:syllabus|schedule|calendar|outline|description|overview)\s*:?$|^(?:course|class|learning|student learning) (?:objectives|outcomes|goals|requirements)\s*:?$|^(?:fall|autumn|winter|spring|summer)(?: (?:semester|term|quarter))?\s*['’]?(?:20)?\d\d$/i;
const GRADED = "(?:(?:unit |final |midterm |weekly |lab |class |term )*(?:exams?|quizz?(?:es)?|midterms?|finals?|tests?|homework|hw|assignments?|participation|attendance|labs?|lab reports?|reports?|projects?|project proposal|papers?|essays?|discussions?|discussion posts?|presentations?|portfolio))(?:\\s*#?\\d+)?";
const WEIGHT = new RegExp('^' + GRADED + '\\s*[:=(–—-]*\\s*\\d{1,3}(?:\\.\\d+)?\\s*%|^\\d{1,3}\\s*%\\s*[:=–—-]*\\s*' + GRADED + '\\s*$|^[A-F][+-]?\\s*[:=(–-]*\\s*\\d{2,3}(?:\\.\\d+)?\\s*(?:%|[-–]\\s*\\d{2,3}(?:\\.\\d+)?)\\s*%?\\)?$', 'i');
const DUE = new RegExp('^' + GRADED + '\\b.{0,30}\\bdue\\b(?! (?:to|process|diligence)\\b)', 'i');
const CLOCK = /\b\d{1,2}(?::\d\d)?\s*(?:[ap]\.?m\b|[-–]\s*\d{1,2}:\d\d)|\b\d{1,2}:\d\d\s*[-–]/i, MEETS = /\b(?:mon|tue|tues|wed|thu|thur|thurs|fri|sat|sun)(?:days?|nesdays?|sdays?|rsdays?|urdays?)?\b|\b(?:mwf|mw|tth|tr|tuth)\b|\b(?:room|rm|hall|building|bldg|office|class meets|lecture|lab|section)\b/i;
const COURSE_TITLE = /^[A-Z]{2,5}[- ]?\d{3,4}[A-Z]{0,2}\b|^[A-Z][A-Za-z& ]{2,40} [12]\d\d[A-Z]?$/, TEACHER = /^(?:Prof(?:essor|\.)|Dr\.) (?:[A-Z][A-Za-z.'’-]*)(?: [A-Z][A-Za-z.'’-]*){0,2}$/, TIME_ONLY = /^\d{1,2}(?::\d\d)?\s*(?:[-–]\s*\d{1,2}(?::\d\d)?\s*)?[ap]\.?m\.?$/i;
function courseInfoLine(line, at) {
  let t = clean1(line).replace(BULLET, '$1'), row = false; for (let i = 0; i < 3; i++) { const u = t.replace(ROW_START, ''); if (u === t || !u) break; t = u; row = true; }
  if (NO_CLASS.test(t) || WEIGHT.test(t) || DUE.test(t) || TIME_ONLY.test(t)) return { row, info: true };
  if (row) return { row, info: false }; /* a lesson of the week: "Week 3 Academic integrity and citation" */
  if ((at === 0 && COURSE_TITLE.test(t)) || (at < 5 && TEACHER.test(t))) return { row, info: true }; /* only at the top of the page: "Fahrenheit 451" is a book */
  /* the catalog is asked only about a line a rule picked: asking about every line is slow */
  return { row, info: (PERSON_OR_PLACE.test(t) || RULES_TEXT.test(t) || (CLOCK.test(t) && MEETS.test(t))) && !explicitNode(t) };
}
/* Returns the typed entries (lower case) that are course information. An entry that is also on a lesson line stays a topic. */
function courseInfoEntries(text) {
  const lines = oneBreak(text).split(/[\n•●◦▪‣⁃∙·]/).map(clean1).filter(Boolean);
  const judged = lines.map((l, i) => courseInfoLine(l, i)), info = judged.filter(j => j.info).length;
  const out = new Set(); if (!info || judged.filter(j => j.row || j.info).length < 3) return out;
  const keep = new Set(), key = s => s.toLowerCase(), entries = l => parseList(l, { coverage: true });
  lines.forEach((l, i) => entries(l).forEach((e, n) => { const own = n > 0 && !judged[i].info && courseInfoLine(e, 99).info; (judged[i].info || own ? out : keep).add(key(e)); }));
  keep.forEach(k => out.delete(k)); return out;
}

/* ---------------- Reading a pasted sheet as a list ---------------- */
/* A review sheet, a week table or a teacher's message is a list with other things around it: dates, rules, headings, notes, "not on the test".
   readOutline says what each line is, using its shape and its place, never the subject, so it works for classes the catalog does not know.
   Roles: topic (goes in the plan), group (a heading whose topics follow it), out (the text says it is not on the test), info (dates, rules, reminders), note
   (an explanation under a topic). Nothing is thrown away: whatever is not a topic can be offered unticked. `sure` means the text is clearly such a list. */
const EXAM_W = '(?:exams?|tests?|quiz(?:zes)?|midterms?|finals?|practicals?|examen|prueba|parcial)';
const EXAM_ANY = new RegExp('\\b' + EXAM_W + '\\b', 'i');
/* tests that are a subject, not an event: "hypothesis test", "test for convergence", "final velocity" */
const NOT_EVENT = /\b(?:hypothesis|t|z|f|chi[- ]squared?|derivative|ratio|root|comparison|integral|line|significance|diagnostic|blood|stress|intelligence|personality|software|integration|flame|acid|turing|litmus)[- ]tests?\b(?! (?:on|is|\d))|\bmidterm elections?\b|\bfinal (?:solution|velocity|value|state|step|draft|temperature|pressure)\b|\btests? (?:for|of|statistics?)\b|\bunit tests\b/i;
/* Day and month names in English, Spanish and French, written without accents. plainKey makes a word from the text match them: "SÁBADO" and "sabado" are one word. */
const MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12, enero: 1, febrero: 2, marzo: 3, abril: 4, mayo: 5, junio: 6, julio: 7, agosto: 8, septiembre: 9, setiembre: 9, octubre: 10, noviembre: 11, diciembre: 12,
  janvier: 1, fevrier: 2, mars: 3, avril: 4, mai: 5, juin: 6, juillet: 7, aout: 8, septembre: 9, octobre: 10, novembre: 11, decembre: 12 };
const DOW = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6, domingo: 0, lunes: 1, martes: 2, miercoles: 3, jueves: 4, viernes: 5, sabado: 6, dimanche: 0, lundi: 1, mardi: 2, mercredi: 3, jeudi: 4, vendredi: 5, samedi: 6 };
const plainKey = w => w.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), nameNo = (table, w) => { const k = plainKey(w); return table[k] != null ? table[k] : table[k.slice(0, 3)]; };
const WD = '(?:(?:sun|mon|tues?|wed(?:nes)?|thu(?:rs?)?|fri|sat(?:ur)?)(?:day)?|lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)';
const MONTH = '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
const MONTHS = '(?:' + MONTH + '|enero|febrero|marzo|abril|mayo|junio|julio|agosto|sep?tiembre|octubre|noviembre|diciembre|janvier|f[eé]vrier|mars|avril|mai|juin|juillet|ao[uû]t|septembre|octobre|novembre|d[eé]cembre)';
const DATE_RE = new RegExp('(?:(?:\\bon |\\bel |\\ble |\\bthis |, *)?\\b' + WD + '\\b\\.?,? *)?(?:\\bon )?(?:\\b(' + MONTH + ')\\.? (\\d{1,2})(?:st|nd|rd|th)?\\b(?:,? *(20\\d\\d)\\b)?|(?<![\\d./-])\\b(?:the )?(\\d{1,2})(?:st|nd|rd|th)? (?:de |of )?(' + MONTHS + ')\\b(?:,? (?:de )?(20\\d\\d)\\b)?|(?<![\\d./-])(\\d{1,2})\\/(\\d{1,2})(?:\\/(\\d{4}|\\d{2}))?(?![\\d/a-z]))|(?:\\bon |\\bthis |\\bel |\\ble )?\\b(' + WD + '|tomorrow|tmrw|tmr|today)\\b', 'ig');
/* "October 14 or 21", "Oct 14, 15 and 16", "14-16 octubre", "10/14-16": written out as whole dates, so none is lost. "October 14 - 10 questions" is one date. */
/* Full dates in numbers become M/D/YYYY: 10-14-26, 14.10.2026, 2026-10-14. The month comes first, except with dots (14.10.26) or when only the other order is a real date. "3.2.1" and "4.1.12" stay as they are: a two-digit year must be about now. */
function numberDates(t, today) {
  const Y = +String(today || '').slice(0, 4) || 0, real = (m, d) => m >= 1 && m <= 12 && d >= 1 && d <= 31;
  return t.replace(/(?<![\d./-])(20\d\d)([-/.])(\d{1,2})\2(\d{1,2})(?![\d/]|[.-]\d)/g, (a, y, x, m, d) => (real(+m, +d) ? +m + '/' + +d + '/' + y : a))
    .replace(/(?<![\d./-])(\d{1,2})([-./])(\d{1,2})\2(20\d\d|\d\d)(?![\d/]|[.-]\d)/g, (a, p, x, q, y) => {
      const year = y.length === 4 ? +y : 2000 + +y; if (x !== '/' && y.length === 2 && Math.abs(year - Y) > 1) return a;
      const first = x === '.' ? [+q, +p] : [+p, +q], other = [first[1], first[0]], md = real(...first) ? first : real(...other) ? other : null; return md ? md[0] + '/' + md[1] + '/' + year : a; });
}
const JOIN = '(?:\\s*[-–—/&]\\s*|,?\\s+\\(?(?:or|and|to|through|thru|until|o|y|al|ou|et|au)\\s+)', NTH = '(?:st|nd|rd|th)?', JOIN_NUM = JOIN.replace('/&', '&'), AFTER = '(?=\\s*(?:$|[).,;!?(]|:(?!\\d)|(?:in|at|on|covers?|covering|will|is|are|during|from|for)\\b))';
const LIST_MD = new RegExp('\\b(' + MONTH + ')\\.? (\\d{1,2}' + NTH + '(?:,\\s*\\d{1,2}' + NTH + ')*' + JOIN + '\\d{1,2})' + NTH + '\\b(?:,? *(20\\d\\d)\\b)?' + AFTER, 'ig');
const LIST_DM = new RegExp('(?<![\\d./-])\\b(\\d{1,2}(?:,\\s*\\d{1,2})*' + JOIN + '\\d{1,2}) (?:de )?(' + MONTHS + ')\\b(?: (?:de )?(20\\d\\d)\\b)?', 'ig');
const LIST_NUM = new RegExp('(?<![\\d./-])(\\d{1,2})\\/(\\d{1,2})' + JOIN_NUM + '(?:(\\d{1,2})\\b(?![/\\d])|(1[3-9]|2\\d|3[01])\\/(20\\d\\d|\\d\\d)\\b(?!\\/))' + AFTER, 'ig'); /* 10/14-16, 10/14-16/26 */
const SPAN_NUM = new RegExp('(?<![\\d./-])(\\d{1,2}\\/\\d{1,2})' + JOIN_NUM + '(?=\\d{1,2}\\/\\d{1,2}\\/(20\\d\\d|\\d\\d)\\b)', 'ig'); /* 10/14-10/16/26: the year is for both */
const SPAN_FULL = /(?<![\d./-])((?:20\d\d([-/.])\d{1,2}\2\d{1,2})|(?:\d{1,2}([-./])\d{1,2}\3(?:20\d\d|\d\d))|\d{1,2}\/\d{1,2})\s*[-–—]\s*(?=(?:20\d\d([-/.])\d{1,2}\4\d{1,2}|\d{1,2}([-./])\d{1,2}\5\d{2}|\d{1,2}\/\d{1,2})(?!\d))/g; /* the dash between two dates in numbers */
function wholeDates(t) {
  const each = (l, f) => l.match(/\d{1,2}/g).map(f).join(' or ');
  return t.replace(LIST_MD, (a, m, l, y) => each(l, d => m + ' ' + d + (y ? ' ' + y : '')))
    .replace(LIST_DM, (a, l, m, y, at) => (new RegExp('(?:\\b' + EXAM_W + '|#)\\s*$', 'i').test(t.slice(0, at)) && !/^\d+[-–—]\d/.test(l)) || /\b(?:ch(?:apters?|\.)?|units?|sections?|lessons?|pages?|pp?\.)\s*$/i.test(t.slice(0, at)) ? a : each(l, d => d + ' ' + m + (y ? ' ' + y : '')))
    .replace(LIST_NUM, (a, m, d, e, f, y) => { const end = y ? '/' + y : ''; return m + '/' + d + end + ' or ' + m + '/' + (e || f) + end; }).replace(SPAN_NUM, (a, d, y) => d + '/' + y + ' or ').replace(SPAN_FULL, '$1 or ');
}
const isoOf = (y, m, d) => { const x = new Date(Date.UTC(y, m - 1, d)); return x.getUTCMonth() === m - 1 && x.getUTCDate() === d ? x.toISOString().slice(0, 10) : null; };
const addDaysISO = (iso, n) => new Date(Date.parse(iso + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
/* A date in words -> ISO. Without a year it is the coming one, unless that day passed in the last two months. */
function dateOf(m, today) {
  let y, mo, d;
  if (m[1]) { mo = nameNo(MON, m[1]); d = +m[2]; y = m[3]; } else if (m[5]) { mo = nameNo(MON, m[5]); d = +m[4]; y = m[6]; } else if (m[7]) { mo = +m[7]; d = +m[8]; y = m[9]; }
  else {
    const w = m[10].toLowerCase(); if (w === 'today') return today; if (/^t(?:omorrow|mrw?)$/.test(w)) return addDaysISO(today, 1);
    const want = nameNo(DOW, w); if (want == null) return null; const now = new Date(today + 'T00:00:00Z').getUTCDay(); return addDaysISO(today, (want - now + 7) % 7 || (/^\s*this\b/i.test(m[0]) ? 0 : 7)); /* "this Friday" on a Friday is today */
  }
  if (y) return isoOf(+y < 100 ? 2000 + +y : +y, mo, d);
  const Y = +today.slice(0, 4), near = [Y - 1, Y, Y + 1].map(v => isoOf(v, mo, d)).filter(Boolean); return near.find(v => v >= addDaysISO(today, -60)) || null;
}
const BETWEEN = new RegExp('\u0001(?:(?:' + JOIN + '|\\s*,?\\s*)\u0001)+', 'ig');
/* Takes the dates out of a line. "every Friday", "Chapter 4/5" and "next Friday" are not dates that can be trusted.
   `all` also reads spans and short lists of days. Whatever goes wrong here means "no date": a date may never stop the review. */
function pullDates(text, today, noWeekday, all) {
  const names = []; text = String(text || '').normalize('NFC').replace(DAY_NAMES, m => '\uE000' + String.fromCharCode(0xE100 + names.push(m)) + '\uE000'); const back = t => t.replace(/\uE000([\uE100-\uF8FF])\uE000/g, (m, c) => names[c.charCodeAt(0) - 0xE101]);
  try { const r = readDates(text, today, noWeekday, all); return { dates: r.dates, rest: back(r.rest), raw: back(text) }; } catch (e) { return { dates: [], rest: clean1(back(text)) }; }
}
/* names that hold a day or look like a date */
/* speaks of a test, and not only of a t-test or a midterm election */
const isEvent = t => EXAM_ANY.test(t) && EXAM_ANY.test(t.replace(new RegExp(NOT_EVENT.source, 'ig'), ' '));
const DAY_NAMES = /\b(?:(?:good|black|bloody|red|ash|cyber|palm|easter|big|super) (?:sun|mon|tues|wednes|thurs|fri|satur)day|(?:in|on|of|around|orbit(?:s|ing)?|and|from) the sun\b|the sun(?=['’]s)|(?<=[,;] ?|\band )9\/11|9\/11(?= (?:attacks?|and|terror\w*|commission))|t(?:he)? sun also rises)/ig;
const NUMBERED_THING = new RegExp('(\\b(?:' + EXAM_W + '|units?|chapters?|ch\\.?|weeks?|labs?|lessons?|modules?|sections?) #?\\d{1,2}[a-z]?) (?=' + MONTH + '\\.? \\d{1,2}(?:st|nd|rd|th)?\\b(?! ?(?::\\d|[ap]\\.?m\\b)))', 'ig');
function readDates(text, today, noWeekday, all) {
  if (all && text.length <= 2000) text = wholeDates(text); /* one very long line is not a sentence about a test */
  text = text.replace(NUMBERED_THING, '$1, '); /* "Exam 2 March 5" is March 5, not 2 March */
  text = numberDates(text, today).replace(new RegExp('(\\d) *\\((?:' + WD + ')\\.?\\)', 'ig'), '$1'); /* "10/14 (Wed)" is one date */
  /* "Friday the 13th": the coming Friday that is a 13th */
  if (today) text = text.replace(new RegExp('\\b(' + WD + '),? the (\\d{1,2})(?:st|nd|rd|th)\\b', 'ig'), (a, w, d) => { const want = nameNo(DOW, w); for (let i = 0; i < 62; i++) { const x = addDaysISO(today, i); if (+x.slice(8) === +d && new Date(x + 'T00:00:00Z').getUTCDay() === want) return +x.slice(5, 7) + '/' + +d + '/' + x.slice(0, 4); } return 'the ' + d + 'th'; });
  const dates = []; const rest = text.replace(DATE_RE, (...a) => {
    const at = a[a.length - 2], before = text.slice(0, at); if ((a[10] && /\b(?:every|each|next|last)\s*$/i.test(before)) || /(?:\bch(?:apters?|\.)?|\bunits?|\bsections?|\blessons?|\bpages?|\bpp?\.|#)\s*$/i.test(before)) return a[0];
    if ((!all && /^\s*[-–]\s*\d/.test(text.slice(at + a[0].length))) || (noWeekday && a[10])) return a[0]; /* a span of days, or a weekday inside a row of the course calendar */
    const iso = today ? dateOf(a, today) : null; if (today && !iso) return a[0]; if (iso) dates.push(iso); return '\u0001';
  }); return { dates, rest: clean1(rest.replace(BETWEEN, ' ').replace(/\u0001/g, ' ')) };
}
const HEAD_CELL = /^(?:weeks?|dates?|days?|topics?(?: covered)?|(?:lecture|lesson|class|weekly) topics?|subjects?|content|lessons?|lectures?|units?|themes?|readings?|due|assignments?|homework|notes?|chapters?|activit(?:y|ies)|labs?|to do|#|no\.?|exam|exam dates?|week ?\/ ?dates?|(?:module )?descriptions?|(?:planned )?subject matter|assigned reading(?: ?\/ ?preparation)?|preparation|resources|pages?|quiz(?:zes)?|assessments?|what'?s due)$/i;
const TOPIC_CELL = /^(?:topics?(?: covered)?|(?:planned )?subject matter|(?:module )?descriptions?|(?:lecture|lesson|class|weekly) topics?|subjects?|content|themes?|material)$|^(?:lessons?|lectures?|units?)$/i;
const PLAIN_CELL = /^(?:\d{1,3}\.?|weeks? \d+(?: ?[-–] ?\d+)?|wk\.? \d+|weeks? of .{3,24})$/i;
const SIDE_CELL = new RegExp('^(?:(?:read|ch(?:apters?|\\.)?|pp?\\.|pages?|sections?|§|hw|homework|labs? (?:report|\\d)|quiz|exam|test|midterm|final|assignment|project|essay|paper)\\b.*|.*\\bdue\\b.*|[\\d., –-]+)$', 'i');
/* a label over a list, not a topic */
const LABEL = /^(?:things to do(?: .{0,20})?|(?:key |main |big |exam |test |review |study |important |weekly |course |other |more )?(?:topics?|concepts?|terms?|ideas?|skills?|schedule|objectives?|content)(?: (?:covered|included|list|to (?:know|study|review)))?|(?:key|main|important|major) (?:people|figures|events?|places|vocabulary|vocab|words|questions|facts|formulas?|dates)(?: and (?:people|figures|events?|places|terms|dates))?|notes?|class notes|assignments?|homework|to[- ]?do(?: (?:list|today|this week))?|reminders?|grading|grades|polic(?:y|ies)|readings?|vocabulary|vocab|grammar|gram[aá]tica|vocabulario|also|you (?:should|need to|must) (?:know|study|review)|(?:know|study|review|learn|focus on|be ready for|make sure you know)(?: (?:these|this|the following|all|how to))*(?: (?:for|on) (?:the |this |your )?(?:exam|test|quiz|midterm|final))?|(?:what(?:['’]s| is| will be)|things) (?:covered|included|tested|(?:on|for) (?:the |this )?(?:exam|test|quiz|midterm|final))|on (?:the |this )?(?:exam|test|quiz|midterm|final)|will be (?:covered|tested)|what to (?:know|study|review)|days?|dates?|weeks?)$/i;
const TASK = /^(?:e-?mail (?!marketing|etiquette)|ask (?:the |my |your |mr|ms|dr|prof|[A-Z])|buy (?!in\b|side)|bring|print (?:out|the|this|slides|notes)|submit|turn in|hand in|pick up|remind (?:me|\w+ to)|(?:text|call) (?:me|him|her|them|mom|dad)\b|don['’]?t forget|remember to|read (?:ch|sec|pages?|pp?\b|the|§|\d)|finish (?:the|my|hw|homework|reading)|complete (?:the |your |all )?(?:hw|homework|worksheet|reading|problems?)|do (?:problems?|exercises?|hw|homework|the)|see (?:you|me)|good luck|(?:hi|hello|hey)(?:[,!]| (?:everyone|everybody|all|class|guys|there|students))|dear |thanks|thank you|please|no (?:makeups?|make-ups?|phones?|calculators?|class|school|talking|late)|(?:phones?|calculators?|laptops?|notes|note ?cards?) (?:must|should|are|is|will|away|off|not|allowed)\b|late (?:work|homework)|practice (?:on |problems?\b|with |tests?\b|exams?\b|quiz)|slides? (?:are|is|will|on|in|posted)\b|hw\b|homework|hausaufgaben|tarea\b|deberes|devoirs|compiti|p\. ?\d|pp\. ?\d|(?:name|period|date|class|score|format) ?:|snow day|fall break|spring break|holidays?$|syllabus\b|review(?: day| session| week)?[.!]?$|labs? (?:report )?\d|office hours?)/i;
const SHEET_TITLE = /\b(?:study guide|review(?: sheet| guide| packet)?|notes|syllabus|blueprint|outline|schedule|info|sheet|checklist|week of .*|lecture(?: \S+)?)\s*(?:\(.*\))?$|\b(?:until|before|for) (?:the |our |my )?(?:exam|test|quiz|midterm|final)\b|\b(?:exam|test|quiz|midterm|final)s?(?: ?#?\d+)?(?: (?:topics|info|review.*|material))?\s*[!:]*$/i;
const TEST_FACT = /^(?:(?:an? |your |the |some |extra )?(?:(?:graphing |scientific )?calculators?|pencils?|pens?|erasers?|rulers?|note ?cards?|id|student id|snacks?|laptops?|chromebooks?|scantrons?|blue ?books?|(?:scratch |graph )?paper)|(?:(?:review|study|know|check|bring|use) )?(?:your|my|the) (?:notes?|homework|hw|slides?|(?:text)?books?|packets?|(?:study )?guides?|(?:review )?sheets?)|multiple[- ]choice|short answers?|essays?|true or false|(?:mon|tues|wednes|thurs|fri|satur|sun)day|in class|online|in person|remote|take[- ]home|cumulative|(?:open|closed)[- ](?:book|notes?)|(?:no|one|two|\d+) (?:page|sheet|side|index card|note ?card|calculator|note)s?\b.*|room \S+|\d+ ?(?:questions?|minutes?|mins?|points?|pts|%).*|[\d:]+ ?(?:am|pm)?|(?:unit|chapter|final|midterm)?)$/i;
const SELF_NAME = /\b(?:[Pp]rof(?:essor)?|[Tt]eacher) (?:said|says)\b|^Prof(?:\.|essor)? [A-Z][a-z]+$/;
const SELF = /^i(?:['’]ve| have| got)\b.*\b(?:tests?|exams?|quiz(?:zes)?|midterms?|finals?)\b|\b(?:(?:mon|tue|wed|thu|fri)[a-z]* ?[-–/] ?(?:mon|tue|wed|thu|fri|sat|sun)[a-z]*,? \d{1,2}|(?<![\d.])\d+ ?(?:questions?|minutes?|mins?|points?|pts)\b(?!-)|(?:open|closed)[- ](?:book|notes?)|posted (?:on|in|to)|canvas|quizlet|google classroom|each week|every (?:mon|tues|wednes|thurs|fri)day)\b/i;
const NEG = /^(?:it |the (?:exam|test|quiz|midterm|final) |this (?:exam|test|quiz) |we |you |students? |they |i )?(?:(?:will|do|does|is|are|would|did)(?: not|n['’]t)|won['’]t|don['’]t|not|excludes?|excluding|skip|ignore|no)\b(?:(?: be)? (?:entran?|need to|have to|going to|worry about|study|studying|know|covering|cover|include|including|covered|included|tested|test|responsible for|on|for|the|this|exam|quiz|midterm|final|test|required|worry|about|be)\b)*\s*:?\s*(.*)$/i;
const NEG_TAIL = /^(?!(?:you|students?|they) )(.{3,80}?),? (?:(?:is|are) not|isn['’]t|aren['’]t|(?:will not|won['’]t) be) (?:on|covered|included|tested|part of)\b/i;
const NOTE_MARK = /[=<>?]|!!|\+\/-|→|\b(?:means?|is|are|was|if|because|when|does|do|not|which|that|remember|missed|can|makes?|has|have|happens?|gives?|takes?|turns?|becomes?|contains?|needs?|ignore|always|never)\b|\bprob(?:ability)? of\b/i;
/* "no homework due" and "no quiz this week" say nothing about topics: the words go, with their day or their reason, and the rest of the line stays */
const NO_HOMEWORK = '\\bno (?:new )?(?:assignments?|homework|quiz(?:zes)?) (?:due|this week)\\b';
const noHomework = (t, today) => {
  if (!/\bno (?:class|school|new|assignments?|homework|quiz)/i.test(t)) return t;
  t = t.replace(new RegExp('\\s*\\((?:no (?:class|school)|' + NO_HOMEWORK + ')[^)]*\\)', 'ig'), '');
  return t.replace(new RegExp('([|\\t]?)([^|\\t]*?)[;,:(–—-]?[ ]*' + NO_HOMEWORK + '([^|\\t]*)', 'i'), (m, edge, before, after) => {
    after = after.replace(/^\s*(?:(?:on|until|till|by|before) )?(?:this week|next (?:week|class|time)|today|tonight|tomorrow|yet|either)\b/i, '').replace(/^\s*(?:because|due to|to|since|as|for)\b[^.;,]*/i, '');
    const cut = /^([^.;,]*)(.*)$/s.exec(after); if (cut[1].trim() && !EXAM_ANY.test(cut[1])) { const d = pullDates(cut[1], today, false, true); if (d.dates.length && !/\p{L}{3}/u.test(d.rest.replace(/^\W*(?:on|until|by)\b/i, ''))) after = cut[2]; else if (/^\s*(?:on )?(?:mon|tues|wednes|thurs|fri|satur|sun)days?\s*$/i.test(cut[1])) after = cut[2]; }
    before = before.replace(/(?:\s+with)?[\s;,:(–—-]+$|\s+with$/i, ''); after = after.replace(/^[\s.;,:)–—-]+/, '').replace(/^(?:and|but|so)\s+/i, '');
    return edge + before + (before.trim() && after ? '; ' : '') + after;
  });
};
/* how a note starts ("a legal minimum price", "when set above ...", "causes a surplus"). "caesar: crossed the rubicon" and "causes of the war" name their own topic */
const EXPLAINS = /^(?!.{1,40}[:=])(?:(?:an? |when |if |because )|(?:measures?|causes?|holds|makes?|shows?|helps?|controls?|occurs?|leads?|results?|increases|decreases|turns|keeps|allows|produces|happens)\b(?! (?:of|on|and|or|for|between|behind|over|leading|from|that|vs)\b)|.*(?:, like\b|→|\b(?:is|are|was|means)\b))/i;
const VERBAL = /\b(?:is|are|was|were|will|must|should|can|have|has|happen|happens|please|you|your|we|i)\b/i;
function rangeOf(text) { /* "chapters 4-7", "4, 5 and 7", "sections 3.1 to 3.6" */
  const out = []; text.replace(/(\d+)(?:\.(\d+))?(?:\s*(?:-|–|—|to|through|thru)\s*(\d+)(?:\.(\d+))?)?/gi, (m, a, b, c, d) => { out.push([+a, b ? +b : 0, c ? +c : +a, d ? +d : (b && !c ? +b : 999)]); return m; }); return out;
}
const inRange = (n, rs) => rs.some(r => (n[0] > r[0] || (n[0] === r[0] && (n[1] || 0) >= (n[1] ? r[1] : 0))) && (n[0] < r[2] || (n[0] === r[2] && (n[1] || 0) <= r[3])));
const CHAPTERS_ONLY = /^(?:chapters?|chs?\.?|units?|sections?|weeks?|modules?|lessons?)\s*\d+(?:\.\d+)?(?:\s*(?:-|–|—|,|&|to|through|thru|and)\s*\d+(?:\.\d+)?)*$/i;
/* left out: a section inside the range, or a chapter without section numbers that the range covers from start to end ("except 5.3" keeps chapter 5) */
const leftOut = (n, rs) => n[1] ? inRange(n, rs) : rs.some(r => (n[0] > r[0] || (n[0] === r[0] && r[1] <= 1)) && (n[0] < r[2] || (n[0] === r[2] && r[3] === 999)));
function numberOf(t) { const m = /^(?:ch(?:apter|\.)?|unit|section|module|lesson|week)\s*(\d+)(?:\.(\d+))?\b/i.exec(t) || /^(\d+)\.(\d+)\b/.exec(t); return m ? [+m[1], m[2] ? +m[2] : 0] : null; }
/* one topic, or several when the text runs them together */
/* "Skeletal, cardiac, smooth muscle": the last word belongs to all of them */
const SHARED_NOUN = text => { const p = text.split(/\s*,\s*(?:and |or )?/).filter(Boolean), last = p.pop() || ''; return p.length > 0 && / /.test(last) && p.every(q => /^\S+(?:al|ar|ic|ac|ary|ous|ive|ing|ed|ble|-\S+)$/i.test(q)); };
function splitTopics(text) {
  const parts = []; let cur = '', depth = 0; for (const ch of text) { if (ch === '(') depth++; else if (ch === ')') depth = Math.max(0, depth - 1); if ((ch === ',' || ch === ';') && !depth) { parts.push(cur); cur = ''; } else cur += ch; } parts.push(cur);
  const one = parts.length === 1;
  return parts.flatMap((p, i) => { let x = clean1(p).replace(/^(?:know|study|review|topics?)\s*:\s*/i, '').replace(/^(?:and|or|plus|also|then)\s+/i, '').replace(/^the (?=\S+ of\b)/i, '').replace(/[.!:]+$/, '').trim(); const two = /^(.+?) (?:and|&) (?:the )?(.+)$/i.exec(x); const last = i === parts.length - 1 && i > 0 && !/^\s*(?:and|or)\b/i.test(p) && !/ and .* and /i.test(x); /* "a, b and c" */
    return two && !explicitNode(x) && ((one && explicitNode(two[1]) && explicitNode(two[2])) || last) ? [two[1], two[2]] : [x]; }).filter(x => /\p{L}{2}|^\p{L}[+#]{1,2}$|^[CR]$|^9\/11$/u.test(x) && !/^the \d+(?:st|nd|rd|th)$/i.test(x)); /* C++ and C# are names too */
}
/* What a sentence says about the test: {on:[topics], off:[topics], ranges, except} or null */
function scopeOf(sentence, dated) {
  const s = clean1(sentence.replace(/\([^)]*\d+ ?(?:questions?|minutes?|mins?|points?|pts)[^)]*\)/ig, '')); const event = isEvent(s);
  if (/\bcovers? (?:all |only )?(?:of )?the following(?: \p{L}+){0,2}[.:]?$/iu.test(s)) return { on: [], off: [] }; /* the list comes next */
  const m = event && (new RegExp('\\b' + EXAM_W + '(?: \\d+)?\\b[^.:]{0,40}?(?:\\b(?:covers?|covering|will cover|includes?|including|about|over)\\b|\\bis on\\b|(?<!\\bdepending )(?<!\\b' + EXAM_W + '\\b[^.:]{0,40}(?:,| [-–—]) *[^\\s.:,][^.:]{0,40})\\bon\\b(?! (?:the|this|my|our)?\\s*' + EXAM_W + '\\b))\\s*:?\\s*(.+)$', 'i').exec(s) || (dated && new RegExp('\\b' + EXAM_W + '(?: \\d+)?\\s*:\\s*(.+)$', 'i').exec(s))) || (event && (/\b(?:need|have|want) to (?:know|study|learn|review|understand)\s+(?!for\b)(.+)$/i.exec(s) || new RegExp('\\b' + EXAM_W + '(?: \\d+)?,? ((?:chapters?|ch\\.?|units?|sections?) ?\\d.*)$', 'i').exec(s))) || /^covers\s+(.+)$/i.exec(s) || /^(?:and )?(?:it|this|that)(?:['’]s| is| will be| will)?\s*(?:cover(?:s|ing)?|includes?|on|about|over)\s+(.+)$/i.exec(s);
  if (!m || /\b(?:not|never|no|[a-z]+n['’]t)\b/i.test(s.slice(0, s.length - m[1].length))) return null; /* "will not cover x" is not a list of what is on it */
  let body = m[1].replace(FOR_TEST, '').replace(/\s+(?:is|are|will be)\s*[.!]?$/i, '').replace(/[.!]+$/, ''), off = [];
  const cut = /[,;(]?\s*\b(?:but (?:not|no|skip)|except(?: for)?|excluding|not including|not|without)\s+(.+?)\)?$/i.exec(body); if (cut) { off = [cut[1]]; body = body.slice(0, cut.index); }
  const named = /^(?:chapters?|ch\.?|units?|sections?)\s*\d+(?:\.\d+)?\s*[:,(–—-]?\s*(?=\p{L}{3})(?!and\b|through\b|except\b)(.+?)\)?$/iu.exec(body); if (named) body = named[1]; /* "chapter 7 cellular respiration" */
  const ch = /^(?:(?:chapters?|ch\.?|chs\.?|units?|sections?|modules?|lessons?|weeks?)\s*(?=\d)|\d+\.\d)/i.exec(body);
  if (ch) return { on: [], off: [], ranges: rangeOf(body), except: off.length ? rangeOf(off[0]) : [], offText: off.filter(x => !/^\D{0,12}\d/.test(x)) };
  if (/^(?:the )?(?:material|everything|all|what)\b/i.test(body)) return { on: [], off };
  return { on: splitTopics(body).filter(x => !TEST_FACT.test(x)), off: off.flatMap(splitTopics) };
}
/* "C++", "C#", "pH", "SN1": short, but a name */
const SHORT_NAME = /^(?=.*\p{L})[\p{L}\p{N}][\p{L}\p{N}+#'’.\/²³-]{0,7}(?: [\p{L}\p{N}][\p{L}\p{N}+#'’.\/²³-]{0,7}){0,2}$/u;
const PROSE_WORD = /\b(?:i|we|you|he|she|it|they|me|us|my|your|our|is|are|was|were|be|am|will|can|have|has|had|do|does|did|so|well|please|think|guess|hope|there|here|everyone|class|all|yesterday|today|tomorrow|floor|room)\b/i;
const DATED_ROW = /^([^:–—]{3,24}?)\s*(?::|\s[-–—])\s*(?=\p{L})/u; /* "Oct 7: Sonnets" is the topic Sonnets */
const GREETING = /^(?:(?:hi|hello|hey|dear|good (?:morning|afternoon|evening)|greetings|hola|buenos d[ií]as|bonjour|estimad[oa]s|querid[oa]s)\b[^,]{0,40}|(?:class|students|everyone|all|folks|team|families|parents)),?$/i;
const CLOSING = /^(?:(?:many )?thanks|thank you|thx|(?:all the )?best(?: wishes| of luck)?|(?:(?:kind|warm|best) )?regards|sincerely|respectfully|cheers|warmly|yours(?: truly| sincerely)?|take care|good luck|see you(?: all)?|gracias|(?:un )?saludos?|atentamente|merci|cordialement)(?: (?:so much|very much|again|all|everyone|everybody|class|in advance|soon|then|tomorrow|(?:on )?(?:mon|tues|wednes|thurs|fri)day|in class|studying|yours))*[,!.]*$/i;
/* A long file is read as a list too when most of it is rules and reminders: those lines are taken out first, so the topics after them are not cut off.
   Lines about a test, with a date, or that leave something out stay in. Returns the lines to read and whether that is everything that matters. */
const LIST_MAX = 400;
/* Before a sheet is read: take off what the layout adds to a line, by shape alone. Contents pages ("Limits . . . . 5"), page references, the date column before
   "Chapter 3 ...", an instruction after a label ("Ser and Estar: Fill in the blank."), a page header, "Learning Objective 2", "Test 1" between two parts, and a list of
   questions. Lines are marked, never dropped: `info` is offered unticked, `ask` is a question the sheet asks, `examDay` is a bare date under the title of a test. */
const INSTRUCTION = /^(?:review|be able to|be ready|know (?:how|when|what|the|your|all|these)|fill in|describe|explain|use|practi[cs]e|understand|identify|study|write|choose|complete|translate|conjugate|compare|define|label|memori[sz]e|solve|find|give|list|make sure|you (?:should|will|must|need))\b/i;
const TERM = '(?:spring|summer|fall|autumn|winter)(?: (?:semester|term|quarter))?,? 20\\d\\d';
const PAGE_HEAD = new RegExp('^(?:[\\p{L}\\p{N} &:#-]{0,50}\\b(?:practical|exam|test|quiz|midterm|final)(?: #?\\d+)? study list|[\\p{L}\\p{N} &:-]{0,40}\\b' + EXAM_W + '(?: \\d+)? (?:objectives|review|info(?:rmation)?|outline)(?: (?:slides|packet|sheet|guide|notes))?|gu[ií]a de estudio\\b.*|(?:sections? \\d{1,4}[A-Z]?,? *)?' + TERM + '|sections? 0\\d{1,3}|[\\p{L} ]{2,30} notes\\s*[-–—:,]\\s*(?:ch|chapter|unit|week|lecture)\\.? ?\\d+|(?:(?:tentative|course|class|weekly) )*(?:schedule|calendar|syllabus)(?:,? ' + TERM + ')?|(?:mr|mrs|ms|miss|mx|dr|prof|professor)\\.? \\p{L}[\\p{L}.\'’-]+(?: \\p{L}[\\p{L}.\'’-]+)?(?:[ ,]+(?:room|rm\\.?|period) ?\\w{1,5})+|(?:(?:final|midterm) )?' + EXAM_W + '(?: #?\\d+)?\\s*[:–—-]\\s*topics(?: (?:covered|list))?|(?:study )?(?:guide|review|outline|topics)(?: sheet)? for (?:the |our )?(?:\\p{L}+ )?' + EXAM_W + '(?: \\d+)?|[^.?!]{3,60}\\b' + TERM + '\\b[^.?!]*\\b' + EXAM_W + '(?: \\d+)?)$', 'iu');
const COURSE_CODE = /^(?:[A-Z]{2,5}[- ]?\d{3,4}[A-Z]?(?:\s*[:–—-]?\s+\p{Lu}[\p{L}&' ]{2,50}(?: \d)?)?|[A-Z][a-z]{1,3} ?\d{4}[A-Z]?)$/u;
/* "HTTP 404" and "Department of Justice" are topics too: a course code or a department counts as a header only at the very top, above a line that is surely one */
const SCHOOL_UNIT = /^(?:department|school|college|faculty|division) of [\p{L} ,&]{3,60}$/iu, SURE_HEAD = new RegExp('\\b' + TERM + '\\b|\\b' + EXAM_W + '\\b|\\b(?:syllabus|instructor|professor|office hours)\\b', 'i');
/* a footnote, a question from the FAQ, the header of a table that lost its columns */
const SIDE_NOTE = /^(?:\*{1,2}\p{Lu}.*\b(?:syllabus|subject to change|provided|posted|website|canvas)\b.*|as a rule of thumb\b.*|q\s*: .*\?.*|page \d+(?: of \d+)?|(?:(?:exam|test|due|class|week|day) ?\/? ?)?(?:dates?|weeks?|sections?|chapters?)(?: (?:exam|test|titles?|topics?|modules?|units?|chapters?|descriptions?|readings?|material|assignments?|homework|covered|due|subjects?)){1,6})$/iu;
/* "Reading 12: Write a short reflection." is homework, not a topic with advice */
const JOB = /^(?:readings?|assignments?|labs?|projects?|discussions?|journals?|essays?|papers?|problem sets?|activit(?:y|ies)|tasks?|steps?|parts?|questions?|weeks?|days?|units?|chapters?|lessons?|modules?)(?: #?\d+)?$/i;
const PART_MARK = new RegExp('^(?:(?:final|midterm) )?' + EXAM_W + '(?: #?\\d+)?$', 'i');
const RULE_WORDS = /%|\b(?:polic(?:y|ies)|make-?up|absen\w*|late|grad(?:e|es|ing)|allowed|calculators?|canvas|dropped|scores?|\d+ points?|required|request|arrive|bring|phones?|honor|dishonesty|cheat\w*|office|email|instructor|syllabus|registr\w*|format|multiple[- ]choice|questions?)\b/i;
const LEFT_OUT = /n['’]t\b|\b(?:not|no|never|exclud\w*|skip\w*|omit\w*|ignore|except|without|leave out)\b/i, OUT_WORDS = /\b(?:exclud\w*|skip\w*|omit\w*|ignore|leave out|cover\w*|tested|study|need|know|responsible)\b/i, OFF_ALONE = new RegExp('^\\W*(?:(?:it |this |(?:the |this )?' + EXAM_W + ' )?(?:is |was |has been )?(?:now )?)?(?:cancel+ed|postponed|called off)\\W*$', 'i'), CALLED_OFF = /(?<!(?:\bnot|n['’]t|\bnever|\bunless|\bif)(?: \p{L}+){0,2} )\b(?:cancel\w*|postponed|no longer|called off)\b/iu;
/* does this line call off the test named in `title`? "Lab cancelled" or "The quiz is cancelled" under a final do not */
const OTHER_OFF = /\b(?:homework|labs?|class(?:es)?|lectures?|assignments?|office hours|sessions?|readings?|projects?|essays?|meetings?|trips?|practice)\b[^.;,]{0,25}\b(?:cancel\w*|postponed|called off|no longer)\b/i;
/* "Exam 1 is cancelled", "The final has been postponed.": which test it names, wherever the line stands */
const NAMED_OFF = new RegExp('^\\W*(?:please note:? |note:? |reminder:? |update:? )?(?:the |our |this )?((?:\\p{L}+ ){0,3}?' + EXAM_W + '(?: exam)?(?: #?\\d{1,2}[a-z]?)?)(?: \\(?(?:on|of|from) [^.;,]{3,25}?)?,? ?(?:is|was|has been|will be|:|[-–—])? ?(?:now )?(?:cancel+ed|postponed|called off|(?:moved|rescheduled|changed|pushed back)(?= (?:to|until) (?!(?:room|rm|an?|the)\\b)))(?: (?:until|to|by|due|because|this)\\b[^.]*)?\\W*$', 'iu');
/* "Which topics are not on the exam?" asks about the test, not about the subject */
const ABOUT_TEST = new RegExp('\\b(?:the|this|our|your|my|next) (?:\\p{L}+ )?' + EXAM_W + '\\b', 'iu');
/* a date under one of these is the date of that, not of the test two lines up */
const OWN_DATE = /\b(?:office hours?|homework|hw|assignments?|labs?|projects?|essays?|papers?|presentations?|review|sessions?|deadline|registration|due|break|holidays?|recess|no (?:class|school)|field trip|readings?|class(?:es)? (?:starts?|begins?|ends?)|first (?:day|class)|last (?:day|class)|posted|updated|printed|created)\b(?!.*\b(?:exam|test|quiz|midterm|final)s?\b)/i;
const ITEM = /^\s*(?:[-*•●–—>]|\(?(?:\d{1,2}|[a-z]|[ivx]{2,4})[.)]|LO ?\d{1,2} ?[:.)–-])\s*(?=\S)/i, AIM_VERB = /^(?:explain|describe|compare|contrast|identify|define|discuss|analy[sz]e|evaluate|apply|calculate|compute|solve|interpret|summari[sz]e|outline|list|name|classify|distinguish|differentiate|predict|relate|trace|assess|examine|demonstrate|determine|derive|graph|draw|label|recogni[sz]e|understand|know|use|state|illustrate|justify|connect|construct|find)\b/i;
const STILL_ON = new RegExp('^\\W*(?:\\p{L}+ ){0,3}?' + EXAM_W + '(?: exam)?(?: #?\\d{1,2}[a-z]?)? (?:(?:is|was|has|will) not|(?:is|was|has|wo)n[\'’]t) (?:been |be )?(?:cancel+ed|postponed|called off)\\W*$', 'iu');
const testName = t => t.toLowerCase().replace(/#/g, '').replace(/\b(final|midterm)s? exam\b/g, '$1').replace(/\bfinals\b/g, 'final').trim();
const namedOff = t => { const m = NAMED_OFF.exec(t); return m && !/^(?:if|when|unless|no)\b/i.test(m[1]) && (/\b(?:cancel+ed|postponed|called off)\b/i.test(t) || /\d/.test(t.slice(t.toLowerCase().indexOf(m[1].toLowerCase()) + m[1].length))) ? testName(m[1]) : ''; };
const testNo = t => { const m = new RegExp('\\b' + EXAM_W + ' #?(\\d{1,2})\\b', 'i').exec(String(t)); return m ? m[1] : ''; };
const NO_TEST = new RegExp('^\\W*(?:there (?:is|will be) )?no (?:\\p{L}+ )?' + EXAM_W + '\\b', 'iu');
const callsOff = (t, title) => (!testNo(t) || !testNo(title) || testNo(t) === testNo(title)) && CALLED_OFF.test(t) && !OTHER_OFF.test(t) && (OFF_ALONE.test(t) || EXAM_ANY.test(t)) && ['quiz', 'midterm', 'final'].every(k => !t.toLowerCase().includes(k) || String(title).toLowerCase().includes(k));
/* "Final exam", "Midterm:", "Biology Exam 2" name a test. "Exam review session", "Exam policy" and "No exam" do not say when it is */
const TEST_TITLE = new RegExp('\\b' + EXAM_W + '(?: #?\\d{1,2}[a-z]?)?(?: date)?:?$', 'i'), NOT_TITLE = new RegExp(['^no\\b', '\\b(?:(?<!\\b(?:guide|sheet|packet|outline|checklist|topics?|materials?|concepts|content) )for|before|after|until|to|about)\\b.*\\b' + EXAM_W + '\\b', /* "Study group for the midterm", but "Guide for the Final Exam" is the sheet of that exam */
  '\\b(?:practice|sample|mock|old|past|make-?up|retake) ' + EXAM_W + '\\b', '\\b' + EXAM_W + '\\b.*\\b(?:make-?ups?|sessions?|grades|grading|registration|deadline|polic(?:y|ies)|posted|sign-?ups?|fees?|retakes?|corrections?|practice|prep(?:aration)?|tutoring|help|reviews?)\\b'].join('|'), 'i');
/* A long syllabus is mostly rules. When it has a class schedule (a table with a date or a week in front of each row), the schedule is what the class covers:
   only it is read, with the short lines that say when a test is. Returns null when there is no such table. */
function scheduleIn(lines, today) {
  /* a short file counts too when its layout shows a real table (rows put together from a PDF), not when it is only text with bars in it */
  if (lines.length < 60 && lines.filter(l => typeof l.row === 'string').length < 5) return null; lines = lines.slice();
  /* "Final exam" with its date on the next line */
  lines.forEach((l, i) => { const t = clean1(String(l.t)), n = lines[i + 1]; if (!n || typeof l.row === 'string' || /[\t|]/.test(l.t + n.t) || !TEST_TITLE.test(t) || NOT_TITLE.test(t) || NOT_EVENT.test(t) || t.split(' ').length > 6 || /[.?!]$/.test(t) || pullDates(t, today).dates.length) return; const d = pullDates(clean1(String(n.t)).replace(/^(?:date|when)\s*:?\s*/i, ''), today, false, true); if (d.dates.length && (!/\p{L}{2}/u.test(d.rest.replace(/\b(?:or|and|to|through)\b/gi, '')) || (d.rest.split(' ').length <= 6 && (CLOCK.test(d.rest) || /^(?:in |at )?(?:room|rm)\b/i.test(d.rest))))) { lines[i] = Object.assign({}, l, { t: t.replace(/:$/, '') + ': ' + clean1(String(n.t)), full: undefined }); lines[i + 1] = Object.assign({}, n, { t: '' }); } });
  const seen = new Map(), cells = l => { if (seen.has(l)) return seen.get(l); const r = typeof l.row === 'string' ? l.row : String(l.t), c = /[\t|]/.test(r) ? r.split(/\t|\|/).map(clean1).filter(Boolean) : []; seen.set(l, c); return c; };
  const timed = c => c.length >= 2 && c[0].length <= 30 && (/^(?:weeks?|wk\.?|class|lecture|session|day)\s*(?:of\b|\d)/i.test(c[0]) || /^(?:tb[ad]|finals?(?: week)?|exam week|last (?:week|day))$/i.test(c[0]) || pullDates(c[0].replace(/\s+\d{1,2}(?::\d\d)?\s*(?:[ap]\.?m\.?)?(?:\s*[-–—]\s*\d{1,2}(?::\d\d)?\s*(?:[ap]\.?m\.?)?)?$/i, m => /[:apm]/i.test(m) ? '' : m), today, false, true).dates.length > 0) && c.slice(1).some(x => /\p{L}{2}/u.test(x) && !CLOCK.test(x));
  /* every table whose header names a topic column; other tables (key dates, labs) are not a schedule */
  /* a row right under another one belongs to the table too, also with a bare "6" for the week or an empty date; a grading table or office hours do not */
  const ADMIN_ROW = /%|\bby appointment\b/i, NAMED_DAY = /^(?=.{3,30}$)(?:.*\b(?:class(?:es)?|weeks?|days?|sessions?|meeting|break|recess|holidays?|semester|term|finals?|midterms?|review|catch[- ]?up|make[- ]?up)|thanksgiving|easter|(?:early|mid|late)[- ]\p{L}+)$/iu, unsure = [];
  const NUMBERED = /^(?:\p{L}{1,8}\.? ?)?\d{1,2}(?:\s*(?:[-–—&,\/]|and|to)\s*\d{1,2})*$/u;
  const inside = i => { for (let j = i + 1; j < lines.length && j <= i + 12; j++) { const n = cells(lines[j]); if (isHead(n)) return false; if (timed(n) || (n.length >= 2 && NUMBERED.test(n[0]) && /\p{L}{2}/u.test(n[1]))) return true; } return false; };
  /* between two rows of the schedule every row counts ("Thanksgiving", "2-3"); after the last one it has to look like the rows above it */
  const follows = (q, head, i, last) => { if (q.length < 2 || q.length > head.length || q.every(x => HEAD_CELL.test(x)) || !q.some(x => /\p{L}{2}/u.test(x))) return false; if (inside(i)) return true; const end = x => /^\p{L}{2,}/u.exec(x[x.length - 1] || ''), a = end(q), b = end(cells(lines[last]));
    if (NAMED_DAY.test(q[0]) && /\p{L}{3}/u.test(q[1]) && !CLOCK.test(q[1]) && !ADMIN_ROW.test(q[1])) return true;
    if (ADMIN_ROW.test(q.join(' ')) || q.some(x => CLOCK.test(x)) || /^\d+ ?(?:points?|pts)$/i.test(q[1])) return false;
    return q.length < head.length || NUMBERED.test(q[0]) || (head.length > 2 && !!a && !!b && a[0] === b[0]); };
  /* a row with an empty date may have lost its other cells: "Microscopy" between two dated rows */
  const only = i => cells(lines[i])[0] || clean1(String(lines[i].t));
  const alone = i => { const t = only(i); let j = i + 1; while (j < lines.length && j < i + 5 && cells(lines[j]).length < 2) j++; return cells(lines[i]).length < 2 && /^[\p{Lu}\d]/u.test(t) && t.length < 70 && /\p{L}{2}/u.test(t) && !/[.?!:]$/.test(t) && !courseInfoLine(t, 9).info && !SURE_HEAD.test(t) && !/^(?:page|attendance|grading|policies|late work)\b|\bpage \d/i.test(t) && !CALLED_OFF.test(t) && (i === lines.length - 1 || (j < lines.length && timed(cells(lines[j])))); };
  const isHead = c => c.length >= 2 && c.some(x => TOPIC_CELL.test(x)) && c.every(x => HEAD_CELL.test(x));
  const keep = new Set(), named = []; let rows = 0;
  lines.forEach((l, h) => { const c = cells(l); if (!isHead(c)) return; const run = []; for (let i = h + 1, last = h; i < lines.length && i - last <= 12; i++) { const q = cells(lines[i]); if (isHead(q)) break; if (timed(q) || ((follows(q, c, i, last) || (run.length && alone(i))) && lines.slice(last + 1, i).every(x => !clean1(String(x.t))))) { /* an empty date means the date above */ if (run.length && !timed(q) && q.length < c.length && !TOPIC_CELL.test(c[0]) && !/^\d{1,2}$/.test(q[0] || '')) { const full = [cells(lines[last])[0], ...(q.length ? q : [only(i)])]; lines[i] = Object.assign({}, lines[i], { t: full.join('\t'), row: undefined }); } run.push(i); last = i; } else if (run.length && q.length >= 2 && i - last <= 6 && lines.slice(last + 1, i).every(x => cells(x).length >= 2) && !ADMIN_ROW.test(q.join(' ')) && !q.some(x => CLOCK.test(x)) && q.some(x => /\p{L}{3}/u.test(x))) unsure.push(q.join(' ').slice(0, 50)); } if (run.length) { keep.add(h); run.forEach(i => { if (!keep.has(i)) rows++; keep.add(i); const x = cells(lines[i])[c.findIndex(q => TOPIC_CELL.test(q))]; if (x && !NO_CLASS.test(x) && !/\bno (?:class|new)\b|\bbreak\b/i.test(x)) named.push(x); }); } });
  if (rows < 5) return null;
  /* topics listed somewhere else too: read the whole file the usual way */
  const other = lines.filter((l, i) => { const t = clean1(String(l.t)).replace(/^[-*•●–—]\s*|^\(?\d{1,2}[.)]\s*/g, ''); return !keep.has(i) && !cells(l).length && t.length < 70 && !/[.?!:]$/.test(t) && !!explicitNode(t); }).length;
  if (other >= 4 || lines.some((l, i) => !keep.has(i) && /^(?:exam|test|final|midterm|key|review)?\s*(?:topics|concepts)\b.{0,40}\b(?:exam|test|final|midterm|covered|know|review)\b/i.test(clean1(String(l.t))))) return null;
  lines.forEach((l, i) => { const t = clean1(String(l.t)); if (!keep.has(i) && EXAM_ANY.test(t) && t.split(' ').length <= 14 && !/\bdue\b/i.test(t) && pullDates(t, today).dates.length) keep.add(i); });
  /* what the syllabus leaves out counts too: "Mitosis is not on the exam", or a list under "Not on the exam:" */
  const words = t => (t.toLowerCase().match(/\p{L}{2,}/gu) || []).filter(w => !EXAM_ANY.test(w) && !/^(?:week|weeks|topic|topics|chapter|unit|review|class|with|from|this|that|your|will|not|the|and|for|but|are|is|be|been|on|in|of|to|by|as|at|an|or|no|if|it|its|we|you|he|she|do|does|did|don|won|isn|aren|so|up|my|our|all|any|can|may|has|have|had|was|were|ch|pp|out|new|use|how|why|who|what|when|then|than|they|them|also|only)$/.test(w)), taught = new Set(named.flatMap(words));
  const about = t => words(t).some(w => taught.has(w));
  lines.forEach((l, i) => { const t = clean1(String(l.t)); if (keep.has(i) || t.length > 300 || !LEFT_OUT.test(t) || !(EXAM_ANY.test(t) || OUT_WORDS.test(t))) return; if (about(t)) keep.add(i);
    if (/:$/.test(t)) { const list = []; for (let j = i + 1; j < lines.length && !keep.has(j) && !cells(lines[j]).length && String(lines[j].t).trim().length < 80 && !/[.?!:]$/.test(clean1(String(lines[j].t))); j++) list.push(j); if (list.some(j => about(String(lines[j].t)))) [i, ...list].forEach(j => keep.add(j)); } });
  lines.forEach((l, i) => { if (OFF_ALONE.test(clean1(String(l.t))) && lines.slice(Math.max(0, i - 2), i).some((q, k) => keep.has(Math.max(0, i - 2) + k))) keep.add(i); });
  lines.forEach((l, i) => { if (namedOff(clean1(String(l.t)))) keep.add(i); });
  /* "Also on Exam 1: lab safety rules", "The final also covers ...", "You should know the metric prefixes" */
  lines.forEach((l, i) => { const t = clean1(String(l.t)); if (keep.has(i) || cells(l).length || t.length > 200 || courseInfoLine(t, 9).info || RULE_WORDS.test(t)) return; if ((EXAM_ANY.test(t) && /^(?:also\b|(?:exam|test|final|midterm|quiz) topics)|\b(?:covers?|will cover|includes?|will include|also on)\b/i.test(t)) || /\b(?:should|must|need to|have to) (?:also )?(?:know|review|study)\b/i.test(t) || /^(?:my|our|the) (?:\p{L}+ )?(?:exam|test|final|midterm|quiz) (?:is|will be) (?:on|about) (?!\p{L}+day\b)\p{L}/iu.test(t) && !pullDates(t, today).dates.length) keep.add(i); });
  /* a list that says what a test covers, or what to know, is read with the schedule */
  const text = l => clean1(String(l.t)), item = i => { const l = lines[i]; if (!l || keep.has(i) || cells(l).length) return false; const t = text(l).replace(/^(?:[-*•●–—>]+|\(?\d{1,2}[.)])\s*/, ''); return t.length > 1 && t.length < 80 && /\p{L}{2}/u.test(t) && !/[.?!:]$/.test(t); };
  const topic = i => { const t = text(lines[i]).replace(/^(?:[-*•●–—>]+|\(?\d{1,2}[.)])\s*/, ''); return !EXAM_ANY.test(t) && !INSTRUCTION.test(t) && !VERBAL.test(t) && !/%|@|^no\b/i.test(t) && !courseInfoLine(t, 9).info; };
  lines.forEach((l, i) => { const t = text(l); if (cells(l).length || t.length > 90 || /[.?!]$/.test(t) || !(EXAM_ANY.test(t) || /\b(?:know|covers?|covered|topics?|concepts?)\b/i.test(t))) return; let j = i + 1; while (item(j)) j++; const list = []; for (let k = i + 1; k < j; k++) list.push(k); if ((list.length >= 2 || (list.length && /:$/.test(t) && /^\s*(?:[-*•●–—>]|\(?\d{1,2}[.)])/.test(String(lines[i + 1].t)))) && list.filter(topic).length >= list.length * 0.7) { keep.add(i); list.forEach(k => keep.add(k)); } });
  /* "Exam 1 objectives" / "1. Explain how limestone caves form.": the list under a line that names a test or the goals, also without numbers (a PDF loses its bullets) or running on to a second line */
  lines.forEach((l, i) => { const t = text(l), goals = /\b(?:objectives?|outcomes?|goals?|study guide|review (?:sheet|guide|topics)|(?:will|should) (?:be able to|know|learn))\b/i.test(t); if (cells(l).length || ITEM.test(String(l.t)) || t.length > 90 || !(goals || EXAM_ANY.test(t)) || /\b(?:rules?|polic(?:y|ies)|bring|grading|grades?|corrections?|procedures?|during|make-?ups?)\b/i.test(t) || LEFT_OUT.test(t) || (!goals && /[.!?]$/.test(t))) return;
    const fine = q => !/^(?:students|you|we|everyone|each student) (?:will|must|may|can(?:not)?) /i.test(q) && !/%|@|\bpoints?\b/i.test(q) && !RULE_WORDS.test(q) && !courseInfoLine(q.replace(/[.!]$/, ''), 9).info, list = []; let marks = false;
    for (let j = i + 1; j < lines.length && list.length < 60; j++) { const q = text(lines[j]), last = list[list.length - 1], before = last && text(lines[last[last.length - 1]]); if (!q) continue; if (cells(lines[j]).length || lines[j].h) break;
      if (ITEM.test(String(lines[j].t))) { if (list.length && !marks) break; marks = true; list.push([j]); }
      else if (last && last.length < 5 && (/^\p{Ll}/u.test(q) || (before.length >= 60 && !/[.?!;:]$/.test(before)))) last.push(j);
      else if (!marks && q.length < 220 && /^\p{Lu}/u.test(q) && !/[:?]$/.test(q) && (AIM_VERB.test(q) ? !/%|@|\bpoints?\b/i.test(q) : fine(q) && (VERBAL.test(q) || (goals && !/[.!]$/.test(q))))) list.push([j]); else break; }
    if (list.length < 2 || list.filter(k => { const q = text(lines[k[0]]).replace(ITEM, ''); return AIM_VERB.test(q) || (fine(q) && (goals || !/\b(?:is|are|will|must|may|can|cannot|should|counts?|use|hand|show|write)\b.*[.!]$/i.test(q))); }).length < list.length / 2) return; /* "There are three exams." is a rule, not a goal */
    keep.add(i); if (!pullDates(t, today).dates.length) lines[i] = Object.assign({}, l, { info: true, h: 0 }); list.forEach(k => { let q = k.map(x => text(lines[x])).join(' ').replace(ITEM, '').replace(/[.!;,]+$/, ''); const long = q.split(' ').length > 14 && AIM_VERB.test(q); if (q.split(' ').length > 14) { const cut = /^(.+?),? (?:including|such as|because|so that) (.*)$/iu.exec(q); if (cut && !/,? and (?:how|why|what|when|where)\b/i.test(cut[2]) && cut[1].split(' ').length >= 5) q = cut[1]; } /* only the examples go: a comma can stand before the subject itself */
      lines[k[0]] = Object.assign({}, lines[k[0]], { t: q, full: undefined }, long ? { ask: true, whole: true } : null); k.forEach((x, n) => { keep.add(x); if (n) lines[x] = Object.assign({}, lines[x], { t: '', full: undefined }); }); }); });
  /* "Extra topics: caves, reefs", "Unit 1: Plate boundaries" under each other, "my test is on caves and reefs, here is the syllabus:" */
  lines.forEach((l, i) => { const t = text(l), unit = k => lines[k] && !cells(lines[k]).length && /^(?:unit|chapter|module|part) \d{1,2}\s*[:–—-]\s*\p{L}/iu.test(text(lines[k])) && text(lines[k]).length < 80; if (keep.has(i) || cells(l).length) return;
    if (/^(?:\p{L}+ ){0,2}topics?\s*:\s*\p{L}/iu.test(t) || (unit(i) && (unit(i - 1) || unit(i + 1)))) keep.add(i);
    else { const said = /^((?:my|our|the) (?:\p{L}+ )?(?:exam|test|final|midterm|quiz) (?:is|will be) (?:on|about) .+?)[,.;]? (?:and )?(?:here(?:['’]s| is)|this is|see) (?:the|my|our) (?:\p{L}+ )?(?:syllabus|schedule)\b.*$/iu.exec(t); if (said && !pullDates(said[1], today).dates.length) { lines[i] = Object.assign({}, l, { t: said[1], full: undefined }); keep.add(i); } } });
  /* lists it does not use are named on the review screen, so nothing is left out without a word */
  const left = unsure; for (let i = 0; i < lines.length; i++) { let j = i; while (j < lines.length && item(j) && /^\s*(?:[-*•●–—>]|\(?\d{1,2}[.)])/.test(String(lines[j].t))) j++; if (j - i < 2 && i && keep.has(i - 1)) { j = i; while (j < lines.length && item(j) && topic(j)) j++; if (j - i < 3) j = i; } /* right under the schedule, also without bullets */
    if (j - i >= 2) { const all = []; for (let k = i; k < j; k++) all.push(k); if (all.filter(topic).length >= all.length * 0.7) left.push(i && !keep.has(i - 1) && text(lines[i - 1]).length <= 60 && !/[.?!]$/.test(text(lines[i - 1])) ? text(lines[i - 1]).replace(/:$/, '') : text(lines[i]).replace(/^(?:[-*•●–—>]+|\(?\d{1,2}[.)])\s*/, '') + ', …'); } i = Math.max(i, j - 1); }
  /* pasted text: every line stays. Only the sentences of the rules are taken as course information; what a student typed around the syllabus is read the usual way */
  const marked = lines.map((l, i) => { const t = text(l); return !keep.has(i) && !cells(l).length && !ITEM.test(String(l.t)) && /[.!](?: ?\([^()]*\))?$/.test(t) && t.split(' ').length >= 5 && !EXAM_ANY.test(t) && !/\b(?:know|study|review|topics?|covers?|learn|understand)\b/i.test(t) ? Object.assign({}, l, { info: true }) : l; }).filter(l => String(l.t).trim());
  /* a file ticks its schedule. The other lines are offered unticked, since most of them are rules and their headings */
  const near = lines.map((l, i) => keep.has(i) ? l : Object.assign({}, l, { info: true, h: 0 })).filter(l => String(l.t).trim());
  return Object.assign(near, { left, marked });
}
function tidySheet(lines, today) {
  /* "Final exam January 29" with "Cancelled" on the next line */
  lines = lines.map((l, i) => { const n = lines.slice(i + 1, i + 3).find(q => clean1(String(q.t))); return n && OFF_ALONE.test(clean1(String(n.t))) && callsOff(clean1(String(n.t)), String(l.t)) && EXAM_ANY.test(String(l.t)) && pullDates(clean1(String(l.t)), today).dates.length ? Object.assign({}, l, { off: true }) : l; });
  const clean = l => clean1(String(l.t)), marks = lines.filter(l => PART_MARK.test(clean(l))).length;
  const bare = t => t.replace(/^\s*(?:[-*>–—→•●◦▪‣⁃∙·]\s*)?(?:\(?(?:\d{1,3}|[a-z])[.)]\s+)?/i, '');
  const CAN = /^\s*(?:\[[\s1lI|\]]{1,4}can|(?:(?:\[ ?[xX✓]? ?\]|[☐☑□✓✔_]+)\s*)?(?:(?:\d{1,3}|[a-z])[.)]\s+)?(?:i can|i am able to|(?:students?|you) (?:can|will be able to|should be able to)|swbat))\s+(?=\p{L})/iu, cans = lines.filter(l => CAN.test(clean(l).replace(/^[-*>•]\s*/, ''))).length >= 3; /* "[ ] I can solve ..." */
  const asks = new Set(lines.map(clean).filter(t => /\?$/.test(t) && t.length < 160)).size, quizzed = asks >= 3 && asks >= lines.length / 2;
  /* the date, when the text is a date (and a time) and nothing else */
  const daysOnly = v => { const p = pullDates(clean1(v).replace(/\s*(?:\bat |@ ?)?\b\d{1,2}(?::\d\d)?\s*(?:[ap]\.?m\b\.?)(?:\s*[-–]\s*\d{1,2}(?::\d\d)?\s*[ap]\.?m\.?)?$/i, ''), today, false, true); return !/\p{L}{2}/u.test(p.rest.replace(/\b(?:or|and|to|through)\b/gi, '')) ? p.dates : []; }, dayOnly = v => daysOnly(v)[0] || '';
  /* a table that lost its columns (a photo, a copy from a PDF): "Aug 24-28 Nutrient cycles Ch. 3" */
  const MON = '(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?', FLAT = new RegExp('^(' + MON + ' \\d{1,2}(?: ?[-–—] ?(?:' + MON + ' )?\\d{1,2})?|\\d{1,2}/\\d{1,2}(?: ?[-–—] ?\\d{1,2}/\\d{1,2})?) (?=[\\p{L}(])(.+?)(?: ((?:ch|chs|chapters?|pp?|pages?|sections?|sec)\\.? ?\\d.*))?$', 'iu');
  const flat = lines.filter(l => !/[\t|]/.test(String(l.t)) && typeof l.row !== 'string' && FLAT.test(clean(l)) && !VERBAL.test(clean(l))).length >= 4;
  const tested = lines.some(l => EXAM_ANY.test(clean(l))), titled = lines.filter(q => /^(?:mr|mrs|ms|miss|mx|dr|prof|professor)\.? \p{L}/iu.test(clean(q))).length, periods = lines.filter(q => /(?:^|[\s,|–—-])(?:period|block|hour) \d{1,2}$/i.test(clean1(clean(q)))).length, eras = lines.some(q => /histor|\bapush\b|\bap (?:us|world|euro)|\bera\b|\bperiodic\b|\bchem/i.test(clean(q))), stations = lines.filter(l => /^\s*stations?\s*#?\d/i.test(clean(l))).length >= 3, noDay = v => clean1(pullDates(String(v), today, false, true).rest);
  const advised = lines.filter(l => { const m = /^[^:]{3,70}:\s+(\p{Lu}.*\.)$/u.exec(clean(l)); return m && INSTRUCTION.test(m[1]) && !JOB.test(bare(clean(l).split(':')[0])); }).length;
  const out = [], styled = lines.some(l => l.h); let touched = false;
  lines.forEach((l, at) => {
    if (l.row === null && at) { touched = true; return; } /* the rest of a table cell: it is already in the row above */
    const raw = typeof l.row === 'string' && l.row.includes(' | ') ? l.row : String(l.t); let t = raw; const x = {}, plain = clean(l);
    if (raw.length > 600) { out.push(raw === String(l.t) ? l : Object.assign({}, l, { t: raw, tidy: true })); if (raw !== String(l.t)) touched = true; return; } /* a paragraph, not a line of a sheet */
    if (flat && t === raw && !/[\t|]/.test(t) && !VERBAL.test(plain)) { const f = FLAT.exec(plain.replace(/\s*\(no (?:class|school)[^)]*\)/i, '')); if (f) t = [f[1], f[2], f[3]].filter(Boolean).join('\t'); else if (/^(?:dates?|weeks?) (?:topics?|subjects?|content)(?: \p{L}+){0,2}$/iu.test(plain)) t = plain.replace(/ /g, '\t'); }
    t = t.replace(/^\s*(?:he|she|(?:my |the |our )?(?:teacher|prof\w*)) (?:said|says) (?:that )?(?:there['’]?s |there is |there will be )?(?:no|not) (?=\p{L})/iu, m => tested ? 'Not on the test: ' : m); /* "she said no limiting reactants" */
    if (!/^\W*(?:homework|assignments?)\b/i.test(t)) t = t.replace(/^(.*\p{L}{3}.*?)\s*(?:\.\s?){3,}\s*(?:pp?|pages?)\.? ?\d.*$/iu, '$1').replace(/^(.*\p{L}{3}.*?)[\s,–—-]+pp?\. ?\d+(?:\s*[-–,]\s*\d+)*(?:\s*#.*)?$/iu, '$1');
    const aim = /^\s*(\d{1,2}\.\d{1,2}\.?\s+)?(?:(?:you|students) should |make sure you |be sure to )know what (?:the |a |an )?(\p{L}.{2,60}?) (?:is|are|means?)\b[^,;]*$/iu.exec(t); if (aim) { /* each "what X is" is a topic; "and how antibodies work" is one more, and "and why it matters" is about X */
      const names = [], rest = t.replace(/\bwhat (?:the |a |an )?(\p{L}[^,;.]{2,60}?) (?:is|are|means?)\b/giu, (m, n) => { names.push(n); return '\uE200'; }).split('\uE200').slice(1).flatMap(q => q.split(/[.;]\s+/)).map(q => clean1(q).replace(/^[\s,;.]*(?:and|or|but|as well as)?\s*/i, '').replace(/[\s.,;]+(?:and|or)?[\s.]*$/i, '')).filter(q => /\p{L}{3}/u.test(q) && !/^(?:(?:how|why|what|when|where|who|which)(?: to)?(?: \p{L}+)? )?(?:it|its|they|them|their|this|these|he|she|his|her|used|called)\b/iu.test(q) && !/^(?:for|in|on|of|to|about|how to \p{L}+$)\b/iu.test(q) && !/^(?:how|why|what|when|where|who) (?:(?:do|does|did|is|are|was|were) )?(?:it|they|he|she)\b/i.test(q));
      const all = (names.length ? names : [aim[2]]).concat(rest).map(cap); all.slice(0, -1).forEach(n => out.push(Object.assign({}, l, { t: n, full: undefined, tidy: true, ask: true }))); t = (all.length === 1 ? (aim[1] || '').replace(/\.\s*$/, ' ') : '') + all[all.length - 1]; x.ask = true; } /* "You should know what the tangent line problem is" */
    if (/^Ill\. /.test(t) && lines.some(q => /^II\. /.test(clean(q)))) t = t.replace('Ill.', 'III.'); /* a scan reads III as Ill */
    { const less = noHomework(t, today); if (!clean1(less) && clean1(t)) x.info = true; else t = less; } /* a line with nothing else stays as a note */
    t = t.replace(/^\s*(?:\[ ?[xX✓]? ?\]|[☐☑□✓✔])\s*(?=\S)/, '').replace(/^(.*\p{L}.*?)\s*(?:[-–—:,(]\s*)\d+\s*(?:questions?|items?)\)?\s*$/iu, '$1');
    /* who teaches it, which period, how the test looks, a day for review */
    { const now = clean1(t), top = at < 8 && lines.length > 3 && !EXAM_ANY.test(now) && !pullDates(now, today).dates.length, lead = /^(?:(.{2,50}?)[\s,|–—-]+)?(?:period|block|hour) \d{1,2}$/i.exec(now); if ((top && !explicitNode(now) && (/^(?:mr|mrs|ms|miss|mx|dr|prof|professor)\.? \p{Lu}[\p{L}.'’-]+(?: \p{Lu}[\p{L}.'’-]+)?$/iu.test(now) && titled === 1 && !lines.slice(0, at).some(q => EXAM_ANY.test(clean(q))) || (lead && periods === 1 && !eras && (!lead[1] || COURSE_TITLE.test(lead[1]) || /^(?:(?:ap|honou?rs|intro(?:duction)? to|college|cp|ib) )?(?:pre[- ]?)?(?:algebra|geometry|calculus|calc|trigonometry|statistics|stats|math(?:ematics)?|biology|bio|physics|anatomy|physiology|a ?& ?p|anatomy (?:and|&) physiology|psychology|economics|econ|english|spanish|french|health|science)(?: (?:[1-4]|i{1,3}|iv|ab|bc|[a-d]))?(?: honou?rs)?$/i.test(lead[1]))) || (at < 3 && /^.{3,60}[\s,|–—-]+(?:spring|summer|fall|autumn|winter)(?: (?:semester|term))?,? 20\d\d$/i.test(now)) || /^(?:unit|chapter|module) \d+ (?:study guide|review(?: sheet| guide)?)$/i.test(now)))
      || /^no (?:retakes?|re-?dos?|make-?ups?|late work|extensions)\b/i.test(now) || new RegExp('^(?:' + EXAM_W + ' )?format\\s*(?::|$)', 'i').test(now) || /^(?:(?:lesson|day|class|unit|week) ?\d+(?:[.-]\d+)?\s*[:.–—-]?\s*)?(?:(?:review|catch[- ]?up|work|study) (?:day|game|session|class)|(?:jeopardy|kahoot|quizlet|blooket)(?: (?:review|game))?|(?:test|exam|unit|class|chapter) review)[.!]?$/i.test(now)) x.info = true; }
    /* "The test is NOT on January 22. It is January 26." */
    { const m = /^(.*\b(?:test|exam|quiz|midterm|final)\b[^.]{0,20}?) (?:is not|isn['’]?t) (?:on )?([^.;]+?)[.;,]\s+(?:but )?(?:it['’]?s|it is|the (?:new|right|correct|real) (?:date|day) is) (?:on )?(.+)$/i.exec(clean1(t)); if (m && pullDates(m[2], today).dates.length === 1 && pullDates(m[3], today).dates.length === 1) t = m[1] + ' is on ' + m[3]; }
    /* "Quiz 1/20, Test 1/26", "Review Jan 25, test Jan 26": one line for each day */
    { const days = clean1(t).split(/\s*[,;]\s*(?:and )?(?=\p{L})/u).map(q => ({ q, p: pullDates(q, today) })), kind = d => d.p.dates.length === 1 && d.p.rest.split(' ').length <= 3 && (EXAM_ANY.test(d.p.rest) || /^review(?: day| session)?$/i.test(d.p.rest)) && !NOT_EVENT.test(d.p.rest);
      if (days.length > 1 && days.length < 5 && days.every(kind) && days.some(d => EXAM_ANY.test(d.p.rest))) { touched = true; days.forEach(d => out.push(Object.assign({}, l, { t: d.q, tidy: true, full: undefined }, EXAM_ANY.test(d.p.rest) ? {} : { info: true }))); return; } }
    /* "Week 1: Course overview; Solving linear equations" */
    t = t.replace(/^(.{0,24}?[:\t|]\s*|)(?:course overview|syllabus|orientation|introductions?|class policies|welcome)\s*;\s*(?=\p{L}{3})/iu, '$1');
    /* "Algebra I - Unit 6 Exponents and Exponential Functions" above its lessons is the title of the sheet */
    if (!at && lines.length > 4 && /^[^:–—-]{2,30}\s*[:–—-]\s*(?:unit|chapter|module) \d+\b/i.test(clean1(t)) && lines.slice(1).filter(q => /^(?:lesson |section )?\d{1,2}[-.]\d{1,2}\b/i.test(clean(q))).length >= 3) x.info = true;
    /* "Station 1-5: Bones of the skull", "Quadratic formula (15 pts)" */
    if (stations) { t = t.replace(/^\s*stations?\s*#?\d+(?:\s*(?:[-–—,&]|to|and)\s*\d+)*\s*[:.–—-]\s*(?=\p{L})/iu, ''); if (/^(?:stations?|station list|list of stations):?$/i.test(clean1(t)) || /\bper station\b/i.test(t)) x.info = true; }
    t = t.replace(/^(.*\p{L}{3}.*?)\s*[([]\s*\d+(?:\.\d+)?\s*(?:pts?|points?|marks?)\.?\s*(?:each)?\s*[)\]]\s*$/iu, '$1');
    /* "Part B: Calculator OK" says how the test works; "Endocrine system cont." is the topic of the class before */
    if (/^(?:part|section) (?:\d{1,2}|[a-z]|[ivx]+)\s*[:.–—-]\s*(?:(?:no|with(?:out)?|non)[- ]?\s*)?(?:a )?calculators?\b.{0,20}$/i.test(clean1(t))) x.info = true;
    { const more = /^(.*\p{L}{3}.*?)[\s,–—(-]+(?:cont(?:['’]?d|inued)?\.?|\(?continued)\)?\s*$/iu.exec(clean1(t)), last = v => clean1(v.split(/[\t|;]/).pop()).toLowerCase().replace(/^(?:the )/, ''); if (more) { const name = last(noDay(more[1])); if (lines.slice(0, at).some(q => { const b = noDay(clean(q)).toLowerCase(); return b === name || b.split(/\s*[\t|;]\s*/).some(c => c.replace(/^the /, '') === name); })) x.info = true; else t = more[1]; } }
    if (cans && CAN.test(clean1(t).replace(/^[-*>•]\s*/, ''))) { t = cap(clean1(t).replace(/^[-*>•]\s*/, '').replace(CAN, '').replace(/\.$/, '')); x.ask = true; }
    const inline = /^([^:]{0,80}:.*?|.*[!?.]\s+[^:]{0,40}:\s*)\(?1[.)]\s+(?=\S)(.*?\s\(?2[.)]\s+\S.*)$/.exec(t); if (inline && /\s\(?3[.)]\s+\S/.test(inline[2])) t = inline[1] + inline[2].replace(/\s+\(?\d{1,2}[.)]\s+(?=\S)/g, ', '); /* "Topics: 1) kinematics 2) ..." */
    t = t.replace(/^(.*\p{L}.*?)\s*(?:\.\s?){4,}\s*\d{0,4}\s*$|^(.*\p{L}.*?)\s*(?:\. ?){3}\s*\d{1,4}\s*$/u, (m, a, b) => { if (styled) x.h = l.h || 2; return a || b; });
    t = t.replace(/\s*[([](?:pp?\.|pgs?\.?|pages?)\s*\d+(?:\s*(?:[-–—,&]|to|and)\s*\d+)*[)\]](?=[.;,]?\s*$)/i, '');
    t = t.replace(/^(\s*)(chapter|unit|module|lesson)0*(\d)/i, '$1$2 $3').replace(/\b(chapter|unit|module|lesson)0+(\d)/i, '$1 $2');
    const col = /^\s*(?:(?:early|mid|late)[- ]?)?(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?[\s|]+(?:\d{1,2}[\s|]+)?((?:chapter|unit|module)\s*\d+\s*[:.–—-]?\s+\p{L}.*)$/iu.exec(t); if (col && !EXAM_ANY.test(col[1])) { t = col[1]; if (styled) x.h = 1; } /* "Jan 21 | Unit 1 Test" keeps its day */
    const told = /^(.{0,8}?\p{L}[^:]{2,60}):\s+(\p{Lu}.*)$/u.exec(t); let rest = ''; if (told && advised >= 3 && /\.$/.test(told[2]) && INSTRUCTION.test(told[2]) && !LABEL.test(bare(told[1])) && !EXAM_ANY.test(told[1]) && !NEG.test(bare(told[1])) && !INSTRUCTION.test(bare(told[1])) && told[1].split(/\s+/).length <= 9 && !/^(?:note|reminder|important|format|name|homework|hw|directions?|instructions?)\b/i.test(bare(told[1])) && !JOB.test(bare(told[1]))) { t = told[1]; rest = told[2]; } else if (told && /^\s*\d{1,2}[.)]/.test(told[1]) && !VERBAL.test(told[2])) t = t.replace(/\.\s*$/, '');
    const now = clean1(t);
    if ((at < 8 && lines.length > 3 && !explicitNode(now) && (PAGE_HEAD.test(now) || (at < 3 && (COURSE_CODE.test(now) || SCHOOL_UNIT.test(now)) && lines.slice(at + 1, at + 4).some(q => SURE_HEAD.test(clean(q)) && clean(q).split(' ').length <= 12)))) || /^(?:table of )?contents:?$/i.test(now) || /^(?:name|date|period|class)\b.*_{3,}|^name:?(?: (?:date|period|class|score):?)+$/i.test(now) || /^(?:learning |lesson )?(?:objectives?|outcomes?|targets?|goals?) #?\d+[.:]?$/i.test(now) || (styled && /^(?:agenda|outline|overview|(?:any )?questions\?*|thank you!*|thanks!*|recap|warm[- ]?up|exit ticket|references)$/i.test(now)) || (/^(?:week|wk\.?) ?\d+\s*[(:,–—-]?\s*\S/i.test(now) && dayOnly(now.replace(/^(?:week|wk\.?) ?\d+/i, ''))) || ((marks >= 2 || at > 2) && PART_MARK.test(now) && !(NOT_EVENT.test(now))) || (!/[\t|]/.test(t) && SIDE_NOTE.test(now))) x.info = true;
    if (at && at < 8 && lines.slice(Math.max(0, at - 3), at).some(q => { const b = clean(q); return EXAM_ANY.test(b) && b.split(' ').length <= 8 && !pullDates(b, today).dates.length; })) { const d = dayOnly(now.replace(/^(?:fecha|date|when|datum)\s*:?\s*/i, '')); if (d && /\p{L}{3}|\d\/\d+\/\d|\d{4}/u.test(now) && lines.slice(0, 10).filter(q => dayOnly(clean(q).replace(/^(?:fecha|date|when|datum)\s*:?\s*/i, ''))).length === 1) { if (lines.slice(Math.max(0, at - 3), at + 3).some(q => callsOff(clean(q), lines.slice(Math.max(0, at - 3), at).map(clean).filter(b => EXAM_ANY.test(b)).pop()) && clean(q).split(' ').length <= 12)) x.off = true; { x.examDay = d; x.examDays = daysOnly(now.replace(/^(?:fecha|date|when|datum)\s*:?\s*/i, '')); const title = lines.slice(Math.max(0, at - 3), at).map(clean).filter(q => EXAM_ANY.test(q)).pop(); if (NOT_TITLE.test(title) || [1, 2].some(k => at - k >= 0 && OWN_DATE.test(clean(lines[at - k])) && !lines.slice(at - k, at).some(q => EXAM_ANY.test(clean(q))))) x.off = true; x.examTitle = title; x.quizDay = /\bquiz/i.test(title) && !/\b(?:exam|test|midterm|final)\b/i.test(title); } } }
    if (OFF_ALONE.test(now)) x.info = true;
    if (quizzed && /\?$/.test(now) && now.length < 160) { x.ask = true; const q = /^(?:what|who) (?:is|are|was|were) (?:the )?(?:(?:significance|importance|purpose|role) of )?(?:the )?(.{3,60})\?$/i.exec(bare(now)); t = q && !/\b(?:and|did|do|does|when|that|which|it|they)\b/i.test(q[1]) ? cap(q[1]) : now.replace(/^(?:[-*>–—→]\s*)/, ''); }
    const n = clean1(t), same = n === plain && /[\t|]/.test(t) === /[\t|]/.test(String(l.t)) && !Object.keys(x).some(k => k !== 'h'); if (!same) touched = true;
    /* "1.8. Continuity. Know the definition and ...": the name first, then what is said about it */
    const lead = /^(\d{1,2}\.\d{1,2})\.\s+(\p{Lu}[^.:?!]{2,60})\.\s+(\p{Lu}.*)$/u.exec(n);
    if (lead && !VERBAL.test(lead[2]) && !/^know\b/i.test(lead[2]) && lead[2].split(' ').length <= 7) { touched = true; out.push(Object.assign({}, l, x, { t: lead[1] + ' ' + lead[2], tidy: true })); out.push(Object.assign({}, l, { t: lead[3].replace(/^know the definition,? and (?=be able to |know |use )/i, ''), h: 0, gap: false, tidy: true, full: undefined })); return; }
    out.push(same ? l : Object.assign({}, l, x, { t: /\t/.test(t) ? t : n, tidy: true })); if (rest) out.push(Object.assign({}, l, { t: rest, h: 0, gap: false, tidy: true, aside: true, full: undefined })); /* what the label said is kept as a note */
  });
  return touched ? out : lines;
}
function linesToRead(lines, today) {
  if (lines.length <= LIST_MAX) return { lines, all: true };
  const kept = [], had = new Set(), again = l => { const k = clean1(l.t).toLowerCase(); return k !== '' && (had.has(k) || !had.add(k)); }; let at = 0; /* the same rule on every page counts once */
  for (; at < lines.length && at < 10 * LIST_MAX && kept.length <= LIST_MAX; at += LIST_MAX) {
    const part = lines.slice(at, at + LIST_MAX), info = new Set(part); readOutline(part, today, lines.length).rows.forEach(r => { if (r.role !== 'info') info.delete(r.line); });
    const stay = part.filter(l => !info.has(l) || ((EXAM_ANY.test(l.t) || pullDates(l.t, today).dates.length || (/:\s*$/.test(l.t) && /\b(?:not|no|skip|except|ignore|exclud\w*|omit\w*|without|already|know)\b|n['’]t\b/i.test(l.t))) && !again(l)));
    if (!at && stay.length > part.length / 2) return { lines: lines.slice(0, LIST_MAX), all: false }; kept.push(...stay);
  }
  return at >= lines.length && kept.length <= LIST_MAX ? { lines: kept, all: true, cut: true } : { lines: lines.slice(0, LIST_MAX), all: false };
}
/* "bio test friday - mitosis, dna replication": a message in one line. The words that name the class, the test and the day are the opener; what is left are the topics.
   Returns the topics, or [] when the line has none ("bio test friday", "chem exam 10/14, bring a calculator"). */
const CLASS_WORD = '(?:ap|ib|honou?rs|intro|bio(?:logy)?|chem(?:istry)?|orgo|phys(?:ics)?|sci(?:ence)?|earth|env(?:ironmental)?|(?:pre-?)?calc(?:ulus)?(?: (?:ab|bc))?|alg(?:ebra)?|geo(?:m(?:etry)?|graphy)?|trig|stats?|statistics|maths?|(?:(?:us|world|euro|american|european|art) )?hist(?:ory)?|apush|apwh|(?:(?:us|american) )?gov(?:t|ernment)?|civics|econ(?:omics)?|macro|micro|psych(?:ology)?|soc(?:iology)?|anthro|philosophy|spanish|french|german|latin|italian|chinese|japanese|english|ela|lit(?:erature)?|lang|cs|comp ?sci|anatomy|anat|a&p|nursing|music theory|health)';
const FOR_TEST = new RegExp("\\s+for (?:(?:the|my|our|this|next|tomorrow['’]?s?|" + WD + "(?:['’]?s)?|" + CLASS_WORD + "|\\d+) )*" + EXAM_W + '\\s*[.!?]*$', 'i'); /* "plate tectonics for fridays quiz" */
const OPENER = new RegExp("^(?:" + CLASS_WORD + "|" + EXAM_W + "(?: \\d+)?|(?:unit|chapter|ch\\.?|module|lesson) \\d+|(?:next|this|coming) (?:week|weekend|" + WD + ")|\\d+|omg|ugh|help|hey|hi|plz|please|so|ok(?:ay)?|big|huge|i|i['’]?ve|we|have|got|there['’]?s|theres|is|its|it['’]?s|a|an|the|my|our|some|need|needs|gotta|gonna|want|wanna|to|study|studying|know|learn|review|cram|for|in|on|at|by|with|about|over|covering|covers?|includes?|coming|up|class|period \\d+|p\\d)(?=$|[\\s!.,?:])[\\s!.,?:]*", 'i');
const CLASS_LEAD = new RegExp('^' + CLASS_WORD + '(?:\\s+(?:' + CLASS_WORD + '|\\d{1,3}))*\\s*(?:\\s[-–—]+\\s|:\\s)\\s*(\\S.*)$', 'i');
const bareOpener = x => { let y = x; for (let i = 0; i < 30 && y; i++) { const z = y.replace(OPENER, ''); if (z === y) break; y = z; } return y; };
/* "mitosis meiosis", "federalism and checks and balances": only names the catalog knows, one after the other. Otherwise null. */
function namesInRow(text) {
  const w = text.replace(/[.!?]+$/, '').split(' '), out = []; if (w.length > 14) return null;
  for (let i = 0; i < w.length;) { let n = Math.min(5, w.length - i); while (n && !explicitNode(w.slice(i, i + n).join(' '))) n--; if (!n) { if (i && /^(?:and|&)$/i.test(w[i])) { i++; continue; } return null; } out.push(w.slice(i, i + n).join(' ')); i += n; }
  return out.length > 1 ? out : null;
}
/* "Make sure you know the water cycle, the rock cycle, and plate tectonics": a sentence that asks for a list. Returns every topic of the list, or null when it is not such a sentence. */
const THE_TEST = "(?:(?:the|this|our|your|my|next|" + WD + "(?:['’]?s)?|(?:unit|chapter) \\d+|" + CLASS_WORD + ") )*" + EXAM_W + '(?: \\d+)?';
const STUDY_VERB = "(?:know|study|review|learn|understand|go over|look over|focus on|brush up on)", ASK_ASIDE = '(?!(?:the |your |my |our |all )*(?:guides?|sheets?|packets?|notes?|slides?|books?|textbook|sessions?|days?|questions?|class|problems?|material|chapters?|units?|sections?|pages?|homework|hw)\\b|that\\b|for\\b|hard\\b|well\\b|with\\b|by\\b|about\\b)';
const ASKED = new RegExp('^(?:(?:for|on|before) ' + THE_TEST + ',? +)?(?:' +
  "(?:(?:please|pls|plz|also|so|just|and|then|remember to|be sure (?:to|you)|make sure (?:that )?(?:you can|you|to)|(?:you|we|students|everyone)(?:['’]ll| will| should| must| can| need to| have to| are expected to| are going to)*|i (?:need|have) to|(?:can|could) (?:u|you|someone)(?: please| pls)?|help me(?: to)?) +)*(?:(?:be able to|can) +(?=[a-z]{3})(?!(?:identify|list|name|label|recogni[sz]e|give|state) )|(?:to )?" + STUDY_VERB + '(?: *: *| +)(?! )' + ASK_ASIDE + '|be (?:tested on|ready for) +)' +
  '|(?:(?:the|our|key|main|important) )*(?:topics?|concepts)(?: (?:are|will be|include|covered are)(?: the following)?:?|:) +)', 'i');
const ASK_END = new RegExp('\\s+(?:before|for|on|by|in time for) ' + THE_TEST + '(?: (?:on|by))?\\s*$|\\s+(?:before|for|on|by)\\s*$', 'i');
const DAYS_TEST = new RegExp('\\b' + WD + "['’]?s? +(?=" + THE_TEST + '\\b)', 'ig'); /* "for Thursday's test" */
/* where the asking can start inside a sentence: "The test will be hard so make sure you ...", "Hi class, for the test please review ..." */
const ASK_START = new RegExp('(?:^|[,;] +|\\b(?:so|because|and|hi|hey|class|all|everyone) +|(?= (?:please|pls|plz|make sure|be sure|remember to|(?:you|we|students) (?:should|must|need to|have to|will need to)|(?:can|could) (?:u|you)|help me|be able to|' + STUDY_VERB + ') ) )', 'ig');
function askedFor(s, today) {
  if (/\?\s*$/.test(s)) return null;
  let x = pullDates(s.replace(DAYS_TEST, ''), today, false, true).rest.replace(/[.!\s]+$/, ''), off = [];
  const but = /,? (?:but (?:not|no|skip)|except(?: for)?|excluding|not including|(?:and )?not) (.+)$/i.exec(x); if (but) { off = splitTopics(but[1].replace(ASK_END, '')); x = x.slice(0, but.index); }
  if (/\b(?:not|no|except|without|skip)\b|n['’]t\b/i.test(x)) return null;
  let m = null, rest = ''; for (const at of [...x.matchAll(ASK_START)].map(a => a.index + a[0].length)) { const before = x.slice(0, at); if (at > 90 || (before.match(/,/g) || []).length > 1 || namedIn(before)) break; m = ASKED.exec(x.slice(at)); if (m) { rest = x.slice(at + m[0].length); break; } }
  if (!m) return null;
  const list = splitTopics(rest.replace(ASK_END, '')).map(t => t.replace(ASK_END, '').replace(new RegExp('^' + STUDY_VERB + ' +' + ASK_ASIDE, 'i'), '').replace(/^how to (?=[a-z]{3})/i, '')).map(t => { const own = t.replace(/^(?:use|apply) (?:the )?/i, ''); return own !== t && explicitNode(own) ? own : t; }).filter(t => !TASK.test(t) && !TEST_FACT.test(t) && !SELF.test(t));
  return list.length && list.every(t => t.split(' ').length <= 10 && !/^(?:chapters?|ch|units?|sections?|pages?|pp?)\.? ?\d/i.test(t) && (explicitNode(t) || !PROSE_WORD.test(t)) && !EXAM_ANY.test(t.replace(NOT_EVENT, ''))) && (list.length > 1 || explicitNode(list[0])) ? { on: list, off } : null;
}
/* does the text name a topic the catalog knows, in one to four words in a row? */
function namedIn(text) { const w = text.replace(/[^\p{L}\p{N}' -]/gu, ' ').split(/\s+/).filter(Boolean); for (let n = 4; n; n--) for (let i = 0; i + n <= w.length; i++) { const part = w.slice(i, i + n).join(' '); if (part.length > 3 && !new RegExp('^(?:' + CLASS_WORD + '|' + EXAM_W + ')$', 'i').test(part) && explicitNode(part)) return part; } return ''; }
const GLUED = new RegExp('(\\b(?:' + WD + '|' + EXAM_W + '|tomorrow|tmrw?)|\\d\\/\\d{1,2})-(?=\\p{L}{3})', 'igu'); /* "friday-mitosis" */
function messageTopics(c, today, typed) {
  if (c.length > 200) return [];
  c = c.replace(/^(.*[,;].*? for )(.*)$/i, (m, a, b) => a + b.replace(DAYS_TEST, '')).replace(GLUED, '$1 - ').replace(/\s+\+\s+/g, (m, at, all) => all.includes('=') ? m : ', '); const plain = pullDates(c, today, false, true).rest.replace(/[.!\s]+$/, ''), said = (/[,;]/.test(plain) ? plain.replace(ASK_END, '') : plain).split(/\s+[-–—]+(?:\s+|$)|:\s+|:$|[,;]\s*/).map(clean1).filter(Boolean), pieces = said.filter(x => !/^(?:but )?(?:no|not|skip|except|without)\s/i.test(x)), out = []; /* "no stoichiometry" */
  if (pieces.some(x => QUALIFIED.test(x) || /\b(?:not|no|except|without|skip)\b|n['’]t\b/i.test(x)) || (pieces.length < said.length && !pieces.some(x => EXAM_ANY.test(x)))) return [];
  pieces.forEach((x, i) => {
    let y = x, told = i > 0; if (i) x = y = x.replace(new RegExp('^' + STUDY_VERB + ' +' + ASK_ASIDE, 'i'), ''); if (isEvent(x)) { y = bareOpener(x.replace(new RegExp('\\s+for\\s+(?:' + CLASS_WORD + '\\s+|(?:the|my|our|a)\\s+|(?:unit|chapter) \\d+\\s+)*' + EXAM_W + '\\s*[.!?]*$', 'i'), '')); const alone = y.replace(new RegExp('\\s+(?:' + CLASS_WORD + '\\s+)*' + EXAM_W + '[.!?]*$', 'i'), ''); if (alone !== y) y = explicitNode(alone) ? alone : ''; told = /\b(?:on|about|over|covering|covers?|includes?|study|know|learn|review)\s+$/i.test(x.slice(0, x.length - y.length)); } else if (!bareOpener(x)) y = '';
    const item = (i > 0 || y !== x) && y.length <= 60 && /\p{L}|^9\/11$/u.test(y) && !/^\d+(?:[-–]\d+)?%? /.test(y); /* in a list: "pH", "2D shapes", "F = ma" */
    if ((/^\p{L}{2}/u.test(y) || item) && !/^(?:info|next|this|topics?|review|study|guide|sheet|packet|notes?|outline|schedule|part|section|version|date|time)\b/i.test(y)) out.push({ y, told, after: y !== x && EXAM_ANY.test(x.slice(0, x.length - y.length)) });
  });
  if (out.length > 1) out.forEach(o => { if (o.after) o.told = true; }); /* "french quiz friday passé composé, imparfait" */
  const names = out.flatMap((o, i) => { const known = namesInRow(o.y); if (known) return known.map(n => ({ n, told: true })); const pair = o.after && !explicitNode(o.y) && /^(.+?) (?:and|&) (.+)$/i.exec(o.y); if (pair && explicitNode(pair[1])) return [pair[1], pair[2]].map(n => ({ n, told: true })); const l = splitTopics(i === out.length - 1 && out.length > 1 && /\s(?:and|&)\s/.test(o.y) && !/^and\b/i.test(o.y) ? 'x, ' + o.y : o.y); return l.map(n => ({ n, told: o.told })); });
  if (!typed && !names.some(o => explicitNode(o.n))) return []; /* in a file, "Final exam: Bauhaus" stays a question for the student */
  return names.filter(o => (/\p{L}{3}/u.test(o.n) || (o.told && /^(?:\p{L}.*[\p{L}\p{N}+#]|\p{N}\p{L}|\p{L}$|9\/11$)/u.test(o.n))) && !isEvent(o.n) && !TASK.test(o.n) && !SELF.test(o.n) && !SELF_NAME.test(o.n) && !TEST_FACT.test(o.n) && !/^the \d+(?:st|nd|rd|th)$/i.test(o.n) && (explicitNode(o.n) || (o.told && o.n.split(' ').length <= 6 && !PROSE_WORD.test(o.n)))).map(o => o.n);
}
function readOutline(lines, today, total, cut, typed) {
  const rows = [], dates = [], off = [], scoped = []; let ranges = null, except = [], cols = null, rough = 0, tableRows = 0;
  const src = lines.map(l => ({ line: l, raw: l.t, t: clean1(String(l.t).replace(/^\s*[•●◦▪‣⁃∙·]/, '- ').replace(/\b(do|wo|is|are|does|did|was|were)nt\b/gi, "$1n't")), h: l.h || 0, gap: !!l.gap })).filter(l => l.t);
  /* text that came out as garbage (a bad scan, a damaged file): most lines have no readable word */
  const junk = src.filter(l => { if (SHORT_NAME.test(l.t)) return false; if (/[^\u0000-\u024f]/.test(l.t.replace(/[\u2000-\u2bff]/g, ''))) return false; const c = l.t.replace(/\s/g, ''); return !(l.t.match(/[A-Za-zÀ-ɏ]{3,}/g) || []).some(w => /[aeiouyà-ɏ]/i.test(w) || w === w.toUpperCase()) || (c.match(/[^A-Za-z0-9À-ɏ]/g) || []).length > c.length * 0.45; });
  const unreadable = src.length >= 3 && junk.length >= src.length * 0.6;
  const styled = src.some(l => l.h); /* a document with headings: a sentence under them is text, not a topic */
  const push = (role, name, l, x) => { name = clean1(name); if (name) rows.push(Object.assign({ role, name, line: l.line, quote: clean1(l.raw).slice(0, 140) }, x)); };
  let label = '', chapter = null, closed = false, under = 0, underBullet = false;
  /* a message: "Hi all," at the top, "Thanks," and a name at the end. Only known greetings and closings count, because what follows a closing is left out; a topic the catalog knows is kept even there. */
  const letter = (t, at) => (at === 0 ? GREETING : at > 1 ? CLOSING : /$^/).test(t);
  const weekOf = src.some(l => /\bweek of\b/i.test(l.t)); /* "Week of Oct 12", "Fri: Test": that Friday is not the coming one */
  /* "moved from 10/12 to 10/19" and "moved to 10/19 from 10/12" give the new day */
  /* "postponed to March 12" gives a new date, "cancelled" and "postponed" do not */
  const movedTo = p => p.dates.length > 0 && /\b(?:moved|changed|rescheduled|pushed(?: back)?|switched|postponed)\b(?:[^.;]*\b(?:to|until|till)\b|(?= from\b))/i.test(p.rest) && (p.dates.length > 1 || !/\bfrom\W*$/i.test(p.rest)) && !/\b(?:not|n['’]t|cancel\w*|called off)\b/i.test(p.rest);
  const newDay = p => { if (p.dates.length !== 2 || !(movedTo(p) || /\b(?:moved|changed|rescheduled|pushed(?: back)?|switched|postponed)\b.*\bfrom\b/i.test(p.rest))) return p.dates; const raw = String(p.raw || p.rest); return [p.dates[/\bfrom\b/i.test(raw) && !/\bfrom\b.*\b(?:to|until|till)\b/i.test(raw) ? 0 : 1]]; };
  const take = (asked, l) => { asked.on.forEach(x => scoped.push({ name: x, l })); asked.off.forEach(x => { off.push(x); push('out', x, l); }); };
  let offNow = false, nowAt = 0; const addDate = d => dates.push(Object.assign(d, { at: nowAt }, offNow ? { off: true } : {})); /* a called-off test still shows that this is a test sheet, but its date is not offered */
  const tested = (p, quiz) => newDay(p).forEach(date => addDate({ date, what: p.rest, quiz, moved: movedTo(p), off: CALLED_OFF.test(p.rest) && !OTHER_OFF.test(p.rest) && !movedTo(p) || NO_TEST.test(p.rest) })); /* every date of a line counts: two different ones are left to the student */
  if (src.some(l => l.line.tidy)) rough++;
  src.forEach((l, at) => {
    offNow = !!l.line.off; nowAt = at;
    if (l.line.info || namedOff(clean1(String(l.t))) || STILL_ON.test(clean1(String(l.t)))) { label = ''; if (l.line.info || !pullDates(clean1(String(l.t)), today).dates.length) return push('info', l.t, l); } if (l.line.examDay) { l.line.examDays.forEach(date => addDate({ date, what: l.t, title: l.line.examTitle, quiz: !!l.line.quizDay })); return push('info', l.t, l); }
    /* "Moved to March 12" under the line with the test and its old date */
    if (/^\W*(?:(?:it )?(?:is |was |has been )?(?:now )?)?(?:moved|changed|rescheduled|pushed(?: back)?|switched|postponed) (?:to|until|till) /i.test(l.t) && dates.length && dates[dates.length - 1].at === at - 1) { const p = pullDates(clean1(String(l.t)), today); if (p.dates.length === 1 && !/\p{L}{4}/u.test(p.rest.replace(/^\W*(?:(?:it )?(?:is |was |has been )?(?:now )?)?\p{L}+(?: back)? (?:to|until|till)\b/iu, ''))) { const old = dates[dates.length - 1]; old.off = true; addDate(Object.assign({}, old, { date: p.dates[0], off: false, moved: true })); return push('info', l.t, l); } }
    if (l.line.aside) return push('note', l.t, l, { bullet: true, sentence: true }); if (l.line.ask) return push(ABOUT_TEST.test(clean1(String(l.t))) && isEvent(l.t) ? 'info' : 'topic', l.t, l, { asked: true, whole: !!l.line.whole });
    if (closed && !explicitNode(l.t.replace(/^[-*>–—→]+\s+/, ''))) return push('info', l.t, l); if (letter(l.t, at)) { closed = at > 0; rough++; return push('info', l.t, l); }
    const bullet = /^(?:[-*>–—→]+)\s+/.test(l.t); let t = l.t.replace(/^(?:[-*>–—→]+)\s+/, '').replace(/^\(([^()]+)\)$/, '$1');
    /* tables: tabs or bars. The topic column is named in the header, or is the first cell that is not a date, a number or homework */
    const cells = /\t|\|/.test(l.raw) ? l.raw.split(/\t|\|/).map(clean1) : null;
    if (cells && cells.filter(Boolean).length) {
      const filled = cells.filter(Boolean); if (filled.length >= 2 && filled.every(c => HEAD_CELL.test(c)) && filled.some(c => TOPIC_CELL.test(c))) { cols = cells.findIndex(c => TOPIC_CELL.test(c)); push('info', filled.join(', '), l); rough++; return; }
      const pick = cols != null ? cells[cols] : cells.find(c => c && !PLAIN_CELL.test(c) && pullDates(c, today).rest && !SIDE_CELL.test(c));
      const when = c => pullDates(c, today, false, true), dayCol = when(filled[0]).dates.length ? 0 : PLAIN_CELL.test(filled[0]) || cols != null ? filled.findIndex(c => { const d = when(c); return d.dates.length && !d.rest; }) : -1; /* "Week | Date | Topic": the date may be in a later column */
      const rowDays = dayCol < 0 ? [] : when(filled[dayCol]).dates, rowDate = rowDays[0]; const event = filled.filter((c, i) => i !== dayCol).find(c => EXAM_ANY.test(c) && !NOT_EVENT.test(c) && (c.split(' ').length <= 5 || (c.split(' ').length <= 10 && movedTo(when(c)))));
      if (filled.length >= 2 && (cols != null || rowDate || PLAIN_CELL.test(filled[0]))) {
        tableRows++; const ownDay = event ? when(event).dates : []; const moved = !!event && movedTo(when(event)); if (event && (moved || !filled.some(c => callsOff(c, event)))) (moved ? newDay(when(event)) : ownDay.length === 1 && (!rowDays.length || (rowDays.length > 1 && ownDay[0] >= rowDays[0] && ownDay[0] <= rowDays[rowDays.length - 1])) ? ownDay : rowDays).forEach(date => addDate({ date, what: event, moved, quiz: /quiz/i.test(event) }));
        const limited = filled.filter(c => c !== pick).some(restrictsWeeklyTopic);
        if (!pick) return; const rule = c => TASK.test(c) || NO_CLASS.test(c) || /\bno class\b/i.test(c) || (EXAM_ANY.test(c) && !NOT_EVENT.test(c)) || courseInfoLine(c, 9).info;
        const parts = pick.split(/\s*;\s*/).filter(Boolean), lead = parts.length > 1 && /^(?:(?:course |class )?(?:(?:syllabus|introductions?|orientation|overview|policies|logistics|welcome)(?: (?:and|&) (?:syllabus|introductions?|policies|welcome))?))$/i.test(parts[0]) ? parts.slice(1) : parts; /* "Syllabus; Endocrine system" */
        if (rule(lead.join('; '))) return push('info', pick, l);
        return lead.forEach(p => push(limited ? 'out' : 'topic', p, l, { maybe: limited, table: true }));
      }
    } else if (cols != null && !cells) cols = null;
    const ch = /^(?:chapter|ch\.?|unit)\s*\d|^(?:week|module|lesson)\s*\d+\s*:?$/i.test(t) && !/\b(?:packet|worksheet|review(?! of)|guide|handout|homework)\b/i.test(t) ? numberOf(t) : null; if (ch) chapter = ch;
    const strict = courseInfoLine(l.raw, at);
    if (strict.info) { const p = pullDates(t, today, strict.row || weekOf, true); if (EXAM_ANY.test(p.rest) && !/\bdue\b/i.test(t)) tested(p, /quiz/i.test(p.rest)); label = ''; const asks = strict.row || l.h ? [] : String(t).split(/(?<=[.!?])\s+/).map(s => askedFor(s, today)).filter(Boolean); if (asks.length) { rough++; return asks.forEach(a => take(a, l)); } return push('info', t, l); }
    /* a line that only says when the test is: "Unit test 10/16" */
    if (!strict.row && !bullet) { const p = pullDates(t, today, weekOf, true); if (p.dates.length && !(EXAM_ANY.test(p.rest) && messageTopics(t, today, typed && src.length <= 3).length) && ((EXAM_ANY.test(p.rest) && !NOT_EVENT.test(p.rest)) || (/^(?:when|date)\b/i.test(p.rest) && src.some(x => EXAM_ANY.test(x.t)))) && p.rest.replace(/ in class$/i, '').split(' ').length <= 5 && !/[:,]\s*\S|[.!?]\s+[A-Za-zÀ-ɏ]{3}|\bon\b|\bcover/i.test(p.rest.replace(/^(?:when|date) ?:/i, ''))) { tested(p, /quiz/i.test(p.rest)); label = ''; return push('info', t, l); } }
    /* a heading that rules things out: "NOT on the test: a, b" */
    const colon = /^([^:]{2,60}):\s*(.*)$/.exec(t), head = colon ? colon[1] : t.replace(/:$/, '');
    /* a list under "Not on the test:" or "Homework:" ends at an empty line after it, or when its bullets stop */
    if (label && under && ((!bullet && underBullet) || l.gap)) label = '';
    if (label) { under++; underBullet = bullet; } else under = 0;
    if (exclusionHeading(t) && at + 1 < src.length) { rough++; label = 'out'; return push('info', t, l); }
    if (/:$/.test(t) && /\b(?:already know|(?:i am|i['’]m|im|i feel) (?:ok|okay|good|fine|comfortable|confident)|i know|don['’]t need)\b/i.test(t)) { rough++; label = 'out'; return push('info', t, l); }
    const ruled = colon && NEG.exec(head); if (ruled && !ruled[1] && (EXAM_ANY.test(head) || /\b(?:know|study|cover\w*|need|worry|includ\w*|test\w*|entran?)\b/i.test(head))) { rough++; if (colon[2]) splitTopics(colon[2]).forEach(x => { off.push(x); push('out', x, l); }); else { label = 'out'; push('info', t, l); } return; }
    /* sentences: when is the test, what is on it, what is not */
    const sentences = (EXAM_ANY.test(t) ? t.replace(/\s*(?:\bat |@ ?)?\b\d{1,2}(?::\d\d)?\s*[ap]\.?m\b(\.?)/ig, '$1 ') : t).split(/(?<=\d\.)\s+(?=[a-z]{3,})|(?<=[.!?])\s+(?=[A-ZÀ-Ý])|(?<=[!?]|\b(?!prof|chap|sect|mrs|etc|sec|vol|fig|approx|incl|jan|feb|mar\.|apr|jun|jul|aug|sep|oct|nov|dec)[a-z]{3,}\.)\s+/); let said = false; const spare = [];
    sentences.forEach(s => {
      const asked = strict.row || l.h ? null : askedFor(s, today); if (asked) { const p = pullDates(s, today, weekOf, true); if (EXAM_ANY.test(p.rest) && p.dates.length) tested(p, /quiz/i.test(p.rest)); said = true; take(asked, l); return; }
      const clauses = s.split(/,\s+(?=it['’]?s?\b|we\b|and it\b)/i); clauses.forEach(c => {
        const p = pullDates(c, today, strict.row || weekOf, true), event = isEvent(p.rest) && !/\b(?:practice|review session)\b/i.test(p.rest);
        if (event && p.dates.length && !/\bdue\b/i.test(c)) tested(p, /quiz/i.test(p.rest) && !/\b(?:exam|test|midterm|final)\b/i.test(p.rest));
        const sc = scopeOf(p.rest, p.dates.length > 0 || event), tail = NEG_TAIL.exec(c), no = !sc && NEG.exec(c);
        if (sc) { said = true; if (sc.ranges) { ranges = (ranges || []).concat(sc.ranges); except = except.concat(sc.except); } sc.on.forEach(x => scoped.push({ name: x, l })); sc.off.concat(sc.offText || []).flatMap(splitTopics).forEach(x => { off.push(x); push('out', x, l); }); return; }
        if (tail && !bullet) { said = true; splitTopics(tail[1]).forEach(x => { off.push(x); push('out', x, l); }); return; }
        if (no && no[1] && !bullet && /\b(?:cover\w*|study|need|worry|responsible|includ\w*|test\w*|exam|quiz|skip|know|entran?)\b/i.test(c.slice(0, c.length - no[1].length))) { said = true; splitTopics(no[1].replace(/\s+(?:this time|on (?:the|this) \w+|yet|today)[.!]?$/i, '')).forEach(x => { off.push(x); push('out', x, l); }); return; }
        const brief = event && !strict.row && !bullet ? messageTopics(c, today, typed && src.length <= 3) : [];
        if (brief.length) { said = true; brief.forEach(x => scoped.push({ name: x, l }));
          /* nothing vanishes: a part of the message that names a known topic and was not taken is offered, not ticked */
          c.split(/\s+[-–—]+\s+|[,;:]\s*/).forEach((x, i) => { const own = clean1(x).replace(/^and /i, '').replace(/[.!]+$/, ''), n = namedIn(x) || (i && own.split(' ').length <= 6 && /\p{L}/u.test(own) && !isEvent(own) && !PROSE_WORD.test(own) && !TASK.test(own) && !TEST_FACT.test(own) && !SELF.test(own) && !pullDates(own, today).dates.length ? own : ''); if (n && !brief.some(b => sameTopic(b, n) || namedIn(b) === n || clean1(x).toLowerCase().includes(b.toLowerCase()) || b.toLowerCase().includes(n.toLowerCase())) && !/^(?:but )?(?:no|not|skip|except|without) /i.test(x.trim())) push('out', n, l, { maybe: true }); });
          c.split(/[,;]\s*/).forEach(x => { const n = /^(?:but )?(?:no|not|skip|except|without) (.+)$/i.exec(x.trim()); if (n && explicitNode(n[1])) { off.push(n[1]); push('out', n[1], l); } }); return; }
        /* "eigenvalues, diagonalization -- test is monday": a list with the date in it keeps its topics */
        const mixed = event ? splitTopics(c.replace(/\s+(?:--|[–—])\s+/g, ', ')).map(x => x.replace(new RegExp('^' + STUDY_VERB + ' +' + ASK_ASIDE, 'i'), '')).filter(x => !EXAM_ANY.test(x) && !TASK.test(x) && !SELF.test(x) && !SELF_NAME.test(x) && !TEST_FACT.test(x) && pullDates(x, today).rest === x.normalize('NFC')) : [];
        if (mixed.length >= 2 && !/^[^,]*:/.test(c)) { said = true; mixed.forEach(x => scoped.push({ name: x, l })); return; }
        if (event && p.dates.length) { said = true; return; }
        if (p.dates.length && /\b(?:new|correct|updated) (?:(?:exam|test|quiz) )?(?:date|day)\b/i.test(p.rest)) { said = true; tested(p, false); return; }
        spare.push(c);
      });
    });
    if (said) spare.forEach(c => { const x = splitTopics(c); if ((x.length >= 3 || (x.length && x.some(explicitNode) && x.every(n => explicitNode(n) || (n.split(' ').length <= 4 && !PROSE_WORD.test(n))))) && !VERBAL.test(c) && !TASK.test(c)) x.filter(n => !TEST_FACT.test(n) && !SELF.test(n)).forEach(n => scoped.push({ name: n, l })); }); /* the list in the next sentence. One or two names count only when the catalog knows one of them and the rest reads like a name. */
    if (said) { rough++; label = ''; if (!scoped.some(s => s.l === l) && !rows.some(r => r.quote === clean1(l.raw).slice(0, 140))) push('info', t, l, { bullet }); return; }
    /* "Reminder 3: bring your book" */
    const nudge = /^(?:reminders?|note|nb|important|fyi)\s*#?\d*\s*[:–—-]\s*(.+)$/i.exec(t); if (nudge && TASK.test(nudge[1])) { rough++; return push('info', t, l, { bullet }); }
    /* "bio - mitosis, dna replication" */
    const lead = !bullet && !EXAM_ANY.test(t) && !l.h && !/%/.test(t) && CLASS_LEAD.exec(t), under1 = lead ? splitTopics(lead[1]).filter(x => !TASK.test(x) && !SELF.test(x) && !TEST_FACT.test(x) && !PROSE_WORD.test(x)) : [];
    if (under1.length >= 2 || (under1.length && src.length === 1)) { label = ''; rough++; return under1.forEach(x => scoped.push({ name: x, l })); }
    /* "Yes: a, b" and "No: c, d", "Calc topics: a, b" */
    const answer = colon && colon[2] && /^(?:(yes|on it|included)|(no|not|not included|left out)|[a-z]+ topics)$/i.exec(head); if (answer) { rough++; label = ''; return splitTopics(colon[2]).forEach(x => { if (answer[2]) off.push(x); push(answer[2] ? 'out' : 'topic', x, l, { bullet }); }); }
    if (at === 0 && src.length > 2 && /^[Ii]ntro(?:duction)? [Tt]o [A-Z]/.test(t) && EXAM_ANY.test(src[1].t)) { rough++; return push('info', t, l); } /* the name of the class, then its test */
    /* the title of the sheet */
    if (at === 0 && src.length > 2 && !bullet && (COURSE_TITLE.test(t) || (SHEET_TITLE.test(t) && !NOT_EVENT.test(t) && !/,/.test(t) && !explicitNode(t)))) { rough++; return push('info', t, l); }
    if (/^(?:not|don['’]t)\b/i.test(t) && label === '') { /* falls through as a note */ }
    if (LABEL.test(head) && (colon || !bullet)) { label = /assignment|homework|to[- ]?do|grading|polic|reading|grades/i.test(head) ? 'info' : ''; if (/^(?:assignments?|homework)$/i.test(head.trim()) && /^\W*(?:assignments?|homework)\b\W*[\p{L}\p{N}]/iu.test(String(l.raw))) { label = ''; rough++; return push('info', t, l); } /* "Homework p. 212 #1-20" is one line; only a bare "Homework:" starts a list */ if (colon && colon[2] && label !== 'info') return splitTopics(colon[2]).length > 1 && /^(?:topics|also|know|study|review)/i.test(head) ? splitTopics(colon[2]).forEach(x => push('topic', x, l, { bullet })) : push('topic', /^(?:also|know|study|review|topics?)/i.test(head) ? colon[2] : t, l, { bullet }); rough++; return push('info', t, l); }
    if (label === 'info' && !l.h && !/:$/.test(t)) return push('info', t, l);
    if (label === 'out' && !l.h && !/:$/.test(t) && t.split(' ').length <= 9) { off.push(t); return push('out', t, l); }
    const barred = /^(?:not|NOT|skip|SKIP|except|EXCEPT) (\S.{2,50})$/.exec(t); if (barred && src.some(x => EXAM_ANY.test(x.t))) { off.push(barred[1]); return push('out', barred[1], l); } /* "not conics" */
    if (strict.row) { const x = t.replace(ROW_START, '').replace(/^[\s:–—-]+/, ''); if (EXAM_ANY.test(x) && !NOT_EVENT.test(x) && x.split(' ').length <= 3 && !/\b(?:of|for|in)\b/i.test(x)) return push('info', t, l); }
    label = ''; const words = t.replace(/\([^)]*\)/g, '').split(/\s+/).length;
    if (!strict.row && (sentences.some(x => TASK.test(x)) || LOGISTICS.test(t) || SELF.test(t) || SELF_NAME.test(t))) { rough++; return push('info', t, l, { bullet }); }
    if (/\S\s*\((?:(?:it['’]?s )?(?:not|no longer) (?:on|in|included|covered|tested|this)\b|skip\b)[^)]*\)$/i.test(t)) { const x = t.replace(/\s*\([^()]*\)$/, ''); off.push(x); return push('out', x, l); } /* "related rates (not on it)" */
    /* how the test looks and what to hand in: "50 multiple choice, 2 short answer", "Review packet due Jan 25" */
    if (!strict.row && (/^\d+ (?:multiple[- ]choice|short[- ]answers?|true[\/ -]|matching|free[- ]response|fill[- ]in)/i.test(t) || /^(?:the |your )?(?:(?:review|study|unit|chapter|lab) )*(?:packets?|guides?|worksheets?|sheets?|assignments?|reports?|notebooks?)\b.{0,30}\bdue\b/i.test(t))) { rough++; return push('info', t, l, { bullet }); }
    const n = numberOf(t); if (/[.!?]$/.test(t) && words >= 4 && (styled || VERBAL.test(t) || /^be able to\b/i.test(t))) { return push('note', t, l, { bullet, sentence: true }); }
    if (words > 14) return push('note', t, l, { bullet, sentence: true });
    const dated = DATED_ROW.exec(t), week = (dated && pullDates(dated[1], today).dates.length ? dated : null) || /^(?:weeks?|wk\.?|lecture)\s*\d+(?:\s*[-–]\s*\d+)?\s*(?:\([^)]*\)\s*[:–—-]?|[:–—-])\s*(?=\p{L})/iu.exec(t), named = (week ? t.slice(week[0].length) : t).replace(/[.;:,]+$/, '');
    if (week && (NO_CLASS.test(named) || LOGISTICS.test(named) || TASK.test(named) || (EXAM_ANY.test(named) && !NOT_EVENT.test(named) && named.split(' ').length <= 4))) return push('info', t, l);
    { const each = !l.h && /,/.test(named) && !explicitNode(named) && !SHARED_NOUN(named) ? splitTopics(named) : []; if (each.length > 1 && (each.every(explicitNode) || (!bullet && each.length > 2 && each.some(explicitNode) && each.every(q => q.split(' ').length <= 2)))) { rough++; return each.forEach(q => push('topic', q, l, { bullet })); } } /* "Bones, joints, muscles" */
    push('topic', named, l, { typed: week ? t : '', bullet, h: l.h, n, chapter: n || (chapter ? [chapter[0], 0] : null), open: /:$/.test(t), head: !!ch });
  });
  /* headings: a line followed by bullets, or a chapter line followed by its sections. If most of the bullets are explanations, the heading is the topic. */
  { const over = new Map(); let top = null; rows.forEach(r => { if (r.bullet) over.set(r, top); else top = r; });
    const kids = rows.filter(r => r.bullet && r.role !== 'info' && r.role !== 'out' && over.get(r) && over.get(r).role === 'topic' && !over.get(r).open), words = kids.reduce((a, k) => a + k.name.split(' ').length, 0); /* headings with bullets that explain them, in small letters: "Price floors" / "- a legal minimum price" */
    const heads = rows.filter((r, i) => r.role === 'topic' && !r.bullet && !r.open && !r.head && /^\p{Lu}/u.test(r.name) && rows[i + 1] && rows[i + 1].bullet).length, small = k => /^\p{Ll}/u.test(k.name);
    /* the bullets under "Exam topics:", or under a heading whose own bullets are names, are topics whatever the rest of the sheet does */
    if (heads >= 2 && kids.length >= heads && words >= kids.length * 3.5 && kids.filter(small).length >= kids.length * 0.8 && kids.filter(k => EXPLAINS.test(k.name)).length >= kids.length * 0.6 && kids.filter(k => explicitNode(k.name)).length < kids.length / 4) { rough++; kids.forEach(k => { const own = kids.filter(q => over.get(q) === over.get(k)); if (own.filter(small).length >= own.length / 2) k.role = 'note'; }); } }
  let noted = 0, listedUnder = 0; [0, 1].forEach(second => rows.forEach((r, i) => { /* twice: when most headings of a sheet have notes under them, the others do too */
    if (r.role !== 'topic' || r.bullet || r.table) return; let j = i + 1; const kids = [];
    const sub = k => k.bullet || (r.head && !k.head && !k.table && k.role !== 'info' && (!k.n || k.n[1]));
    while (j < rows.length && sub(rows[j])) kids.push(rows[j++]);
    if (kids.length < (r.head || r.open ? 1 : 2) && !(kids.length && kids.every(k => NOTE_MARK.test(k.name)))) return;
    const told = kids.filter(k => k.role === 'note' || NOTE_MARK.test(k.name.replace(/\([^)]*\)/g, ''))).length;
    const plainHead = kids[0].bullet && !r.open && !r.head, isNotes = told >= kids.length / 2 || (told && explicitNode(r.name)); if (!second) { if (plainHead) isNotes ? noted++ : listedUnder++; return; }
    if (kids[0].bullet && !r.open && ((plainHead && noted >= 2 && noted > listedUnder) || told >= kids.length / 2 || (told && explicitNode(r.name)))) { rough++; kids.forEach(k => { if (k.role === 'topic') k.role = 'note'; }); } else { r.role = 'group'; if (r.head) rough++; kids.forEach(k => { k.mod = r.name; }); }
  }));
  /* "What I need to work on:" is a label even when its list has no bullets */
  let tail = rows.length; while (tail && rows[tail - 1].open && rows[tail - 1].role === 'topic') tail--; if (rows.length - tail < 3) tail = rows.length; /* "Vocabulary:", "Food:", "Travel:" at the end: names, not headings of nothing */
  const lead = rows[tail] && rows[tail + 1] && ((/^\W*\d/.test(rows[tail].quote) && !/^\W*\d/.test(rows[tail + 1].quote)) || /\b(?:vocab\w*|topics?|themes?|terms|words|units?|concepts?|categories|lists?)\b/i.test(rows[tail].name)); /* "7. Vocabulary:" above "Food:" and "Travel:" */
  rows.forEach((r, i) => { if (r.role === 'topic' && r.open && (i < tail || (i === tail && lead)) && rows.slice(i + 1).some(k => k.role === 'topic')) r.role = 'group'; });
  /* chapters on the test */
  off.forEach(x => { if (CHAPTERS_ONLY.test(x)) except = except.concat(rangeOf(x)); }); /* "chapters 3-5 are not on the exam" */
  if (ranges || except.length) rows.forEach(r => { if (r.chapter && (r.role === 'topic' || r.role === 'group') && ((ranges && !inRange(r.chapter, ranges)) || leftOut(r.chapter, except))) r.role = 'out'; });
  const listed = rows.filter(r => r.role === 'topic');
  /* a test statement adds its topics, unless it only sums up a list that is already there ("limits through chain rule") */
  scoped.forEach(s => { if (/\b(?:through|thru|up to)\b/i.test(s.name) && listed.length >= 2) return; if (!rows.some(r => r.role === 'topic' && sameTopic(r.name, s.name))) push('topic', s.name, s.l, { scoped: true }); });
  if (listed.length && scoped.length && src.some(l => l.line.tidy)) { const at = new Map(src.map((l, i) => [l.line, i])); rows.sort((a, b) => at.get(a.line) - at.get(b.line)); } /* a sentence between two sections stays between them */
  if (off.length) rows.forEach(r => { if (r.role === 'topic' && off.some(o => sameTopic(o, r.name) || sameTopic(o, r.name.replace(/^(?:ch(?:apter|\.)?\s*)?\d+(?:\.\d+)?[.):]*\s+/i, '')))) r.role = 'out'; });
  const topics = rows.filter(r => r.role === 'topic'), notes = rows.filter(r => r.role === 'note' && !r.bullet).length;
  /* the date of the test. Quizzes count only when there is nothing bigger; two different dates are left to the student. */
  src.map((l, at) => ({ g: namedOff(clean1(String(l.t))), at, plain: !movedTo(pullDates(clean1(String(l.t)), today)) })).filter(x => x.g).sort((a, b) => a.g.length - b.g.length || a.at - b.at).forEach(({ g, at, plain }) => { const hit = dates.filter(d => (!d.moved || (plain && at > d.at)) && (' ' + testName((d.title || '') + ' ' + (d.what || '')).replace(/[^\p{L}\d]+/gu, ' ') + ' ').includes(' ' + g + ' ')), bare = /^(?:exams?|tests?|midterms?|finals?|quiz(?:zes)?)$/.test(g);
    /* "Exam cancelled" with two exams on the sheet does not say which one: both dates are left to the student */
    if (bare && new Set(hit.map(d => d.date)).size > 1) hit.forEach(d => { d.off = false; }); else hit.forEach(d => { d.off = true; }); });
  const held = dates.filter(d => !d.off), big = held.some(d => !d.quiz) ? held.filter(d => !d.quiz) : held, days = [...new Set(big.map(d => d.date))], ahead = days.filter(d => !today || d >= today);
  const deadline = ahead.length === 1 ? big.find(d => d.date === ahead[0]) : null;
  /* headings with plain lines between them: a document, which the usual reading handles better than a list reading */
  const own = topics.filter(r => !r.table && !r.scoped && !r.bullet), document = own.filter(r => r.h).length >= 2 && own.some(r => !r.h) && (notes > 0 || src.length > 60);
  const sure = topics.length >= 2 && !document && (total || src.length) <= 400 && !src.some(l => l.t.length > 600) && !src.filter(l => !l.line.info && !/\b(?:cancel|postpone|called off)/i.test(l.t) && !/^(?:the |this )?(?:exam|test|quiz|midterm|final) (?:lasts|is|takes|will (?:be|last|take)) (?:about )?\d+ (?:minutes|hours)\b/i.test(l.t)).map(l => ({ t: pullDates(l.t, today).rest.replace(/\b(?:except|but (?:not|no)|excluding|not including|not on)\b.*$/i, '') })).some(l => EXAM_ANY.test(l.t) && (QUALIFIED.test(l.t) || OTHER_EXAM.test(l.t) || /\b(?:if|unless|when|might|may|possibly|probably|maybe)\b/i.test(l.t))) && (scoped.length > 1 || tableRows > 1 || topics.length >= 2 * notes);
  const messy = !!cut || rough > 0 || !!scoped.length || !!off.length || tableRows > 1 || rows.some(r => r.role === 'info');
  /* list: enough lines of its own to be read as a list; onlyInfo: nothing but dates and rules */
  const list = messy && ((sure && new Set(listed.map(x => x.name.toLowerCase())).size >= (src.length >= 3 && src.length <= 8 && !cut ? 2 : 3)) || /* a very short sheet can be two topics and a line about homework */ (rows.length > 2 && rows.every(r => r.role === 'info')));
  return { rows, topics, sure, scope: !!(scoped.length || off.length || ranges || dates.length), messy, list, unreadable, deadline, past: !ahead.length && days.length ? days.sort().pop() : '', dates: ahead.sort(), noChapters: !!ranges && !topics.length };
}
const ROLE_NOTE = { info: 'This looks like course information, not a topic. Select it if you want to study it.', out: 'Your text leaves this out. Select it if you need it.', group: 'This is a heading. Its topics are listed on their own. Select it if you also need it.', note: 'This looks like a note about a topic. Select it if you want it as a topic.' };
const dayName = iso => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
/* The same lines in the form analyzeLines works with: topics keep the wording and order of the sheet, the rest is offered unticked. */
function outlineLines(o) {
  const out = []; let skipped = 0;
  o.rows.forEach(r => {
    if (r.role === 'topic') out.push({ t: r.name, h: 2, objective: true, trusted: true, original: r.quote, mod: r.mod });
    else if (r.role === 'note') out.push({ t: r.name, h: 0, original: r.quote });
    else if (r.role !== 'info' || r.line.info) { if (r.role === 'out') skipped++; out.push({ t: r.name, h: 0, original: r.quote, reviewTitle: true, reviewOnly: true }); }
  });
  return { lines: out, skipped, checkScope: false, outline: true };
}

/* What subject a written request is about, and the names of the topics the app knows in it. Premium gets the names so it uses them where they fit. */
const CODING = /\b(?:java|javascript|typescript|python|c\+\+|c#|kotlin|sql|html|css|programm(?:er|ing)|cod(?:er|ing)|to code|software|web dev\w*)(?![\w+#])/i;
function topicNames(goal, about) {
  const texts = [goal, about].map(t => oneBreak(t || '').trim()).filter(Boolean); let kind = 'other';
  for (const t of texts) { kind = kindOf(t); if (kind === 'other' && CODING.test(t)) kind = 'cs'; if (kind === 'other') { const hit = aliasHits(t, null).sort((a, b) => b.len - a.len)[0]; if (hit) kind = hit.node.kind; } if (kind !== 'other') break; }
  const scope = histScope(texts.join(' ')), kinds = new Set([kind]); if (scope) kinds.scope = scope;
  return { kind, names: kind === 'other' ? [] : [...new Set(NODES.filter(n => n.kind === kind && scopeOk(n, kinds)).map(n => n.name))].slice(0, 500) };
}

/* A written request that StudyMeadow's own topic list answers completely (flag askFirst): "teach me macroeconomics", "genetics and ecology". Every word must be understood:
   "the first 2 weeks of macroeconomics" or "become a better programmer" is not in the list, so the answer is null and nothing is guessed. -> {topics: [{name, unit, id}], typed: [broad names to choose under], title} */
const CLASS_UNITS = [
  [/^(?:intro(?:duction)?(?:ductory)? (?:to )?|ap |principles of )?macro ?(?:economics|econ)?$/, 'econ', ['Economics: foundations', 'Basic concepts', 'Measuring the economy', 'AD-AS model', 'Money and banking', 'Fiscal policy', 'International economics', 'Long-run growth']],
  [/^(?:intro(?:duction)?(?:ductory)? (?:to )?|ap |principles of )?micro ?(?:economics|econ)$/, 'econ', ['Economics: foundations', 'Basic concepts', 'Economics: microeconomics', 'Supply and demand', 'Consumer theory', 'Firms and costs', 'Market structures', 'Factor markets', 'Market failure']]
];
const NOT_CLASS = /\b(?:an?|the|some) (?:macro|micro)(?! ?(?:class|course|unit|test|exam|quiz|midterm|final|econ))(?![\p{L}])/iu; /* "teach me a macro" can be a spreadsheet macro; "a macro class" is a class */
const ASK_LEAD = /^(?:please|pls|hi|hey|can you|could you|i want|i wanna|i need|i would like|i['’]?d like|i have|help me|to|me|make|build|create|give|teach|learn|study|understand|review|prepare for|practice|get ready for|(?:study )?(?:schedule|plan)|that|which|teaches|covers|with|on|for|about|a|an|the|my|some)\s+/i;
/* All that may follow "my test" for the rest to be about the date. Anything else, such as "on DNA only" or "except fiscal policy", changes which topics are meant, so then nothing is answered for free. */
const ASK_MONTH = '(?:jan|feb|mar|apr|may|june?|july?|aug|sept?|oct|nov|dec)(?:uary|ruary|ch|il|ust|ember|tember|ober)?\\.?', ASK_NUM = '(?:\\d{1,3}|an?|one|two|three|four|five|six|seven|eight|nine|ten|(?:a )?few|(?:a )?couple(?: of)?)';
/* A number counts only as part of a date ("in 2 weeks", "May 4", "the 20th"): "my exam 2" and "unit 3" name a part of the class. */
const ASK_STEP = new RegExp('^,?\\s+(?:' + ASK_NUM + '\\s+(?:days?|weeks?|months?)|(?:the )?\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+)?' + ASK_MONTH + '(?:,?\\s+20\\d\\d)?|' + ASK_MONTH + '(?:\\s+\\d{1,2}(?:st|nd|rd|th)?(?!\\d))?(?:,?\\s+20\\d\\d)?|(?:on|by) the \\d{1,2}(?:st|nd|rd|th)|\\d{1,2}[/-]\\d{1,2}(?:[/-]\\d{2,4})?|that|which|is|are|starts?|begins|coming|up|due|on|in|by|at|the|end|of|this|next|about|around|day|week|month|year|semester|spring|summer|fall|winter|today|tonight|tomorrow|(?:mon|tues|wednes|thurs|fri|satur|sun)day)(?![\\p{L}\\d])', 'iu');
/* Step by step and never back, so a long text costs no more than its length. */
const onlyDate = s => { for (let m; s; s = s.slice(m[0].length)) if (!(m = ASK_STEP.exec(s))) return false; return true; };
const ASK_TAIL = /\s+(?:class|course|unit|test|exam|quiz|midterm|final)$/i, ASK_WHEN = /[,.]?\s+(?:for|before|by) (?:(?:my|the|an?) )?(?:next |upcoming )?(?:class|course|unit|test|exam|quiz|midterm|final)(?![\p{L}\d])/giu;
const HOW_WORDS = '(?:(?:mostly|more|with more|lots of|a lot of) (?:practice|videos)(?: problems| questions)?(?: and (?:more )?(?:practice|videos))?|(?:and )?no studying on (?:weekends|(?:mon|tues|wednes|thurs|fri|satur|sun)days))';
const ASK_HOW = new RegExp(',? ' + HOW_WORDS + '$', 'iu'), ASK_HOW_ONLY = new RegExp('^' + HOW_WORDS + '$', 'iu'), ASK_ABOUT = /^(?:(?:my|the|i have (?:a|my|the)) (?:test|exam|final|quiz|midterm|class)|(?:it|class) (?:is|starts))(?![\p{L}\d])/iu;
const aside = t => { const m = ASK_ABOUT.exec(t); return ASK_HOW_ONLY.test(t) || !!m && onlyDate(t.slice(m[0].length)); };
const noWhen = s => { for (const m of s.matchAll(ASK_WHEN)) if (onlyDate(s.slice(m.index + m[0].length))) return s.slice(0, m.index); return s; };
const unitKey = (s, own) => (own ? s.toLowerCase().replace(/^.*?: /, '') : s.toLowerCase()).replace(/&/g, 'and').trim();
function catalogAsk(goal, today) {
  /* when the test is and how to study are read by goal.js: they say nothing about what the topics are */
  const said = oneBreak(goal || '').split(/(?<=[.!?;])\s+|\n+/).map(t => t.replace(/[.!?;\s]+$/, '').replace(ASK_HOW, '')).filter(t => t.trim() && !aside(t.trim())); if (said.length !== 1 || said[0].length > 160) return null;
  let x = clean1(pullDates(said[0], today, false, true).rest).replace(/[.!?,\s]+$/, ''); if (!x) return null;
  const lead = s => { for (let was = ''; was !== s;) { was = s; s = s.replace(ASK_LEAD, ''); } return s; };
  x = lead(noWhen(x)).replace(/\s+(?:on|in|by|due|is|coming|up)$/i, '').replace(ASK_TAIL, ''); if (!x || NOT_CLASS.test(said[0])) return null;
  const units = part => {
    const key = unitKey(part), cls = CLASS_UNITS.find(c => c[0].test(key)); if (cls) return cls[2].flatMap(m => NODES.filter(n => n.kind === cls[1] && n.mod === m));
    const hit = NODES.filter(n => n.mod && unitKey(n.mod, true) === key); return new Set(hit.map(n => n.kind)).size === 1 && hit.length > 2 && hit.length <= 40 ? hit : null;
  };
  const whole = units(x), parts = whole ? [x] : x.split(/\s*,\s*(?:and\s+)?|\s+(?:and|&)\s+/i).map(lead).filter(Boolean), nodes = [], typed = [];
  for (const part of parts) {
    const u = units(part); if (u) { nodes.push(...u); continue; }
    const same = NODES.filter(n => n.name.toLowerCase() === part.toLowerCase()); if (same.length === 1) { nodes.push(same[0]); continue; }
    if (interpretEntry(part, {}).status === 'broad' && BROAD.some(b => b.re.test(part.toLowerCase()) && part.split(' ').length <= 3)) { typed.push(cap(part)); continue; }
    return null;
  }
  const seen = new Set(), topics = nodes.filter(n => !seen.has(n.name.toLowerCase()) && seen.add(n.name.toLowerCase())).map(n => ({ name: n.name, unit: n.mod, id: n.id }));
  return topics.length > 60 ? null : { topics, typed, title: cap(x).slice(0, 60) };
}

/* ---------------- Whole proposal ---------------- */
let seq = 0; const nid = () => 'i' + (++seq) + Math.random().toString(36).slice(2, 5);
/* input = {typed:[strings], sources:[{name,kind,lines|error}], goal:'', course:'', subject:'', planName:''} -> {items, mods, goal, notes, warnings} */
function buildProposal(input) {
  input = Object.assign({}, input, { goal: input.goal && oneBreak(input.goal), typedText: input.typedText == null ? input.typedText : oneBreak(input.typedText), typed: (input.typed || []).map(oneBreak) });
  const coverage = input.coverage === true;
  const ctxText = [input.course, input.subject, input.planName].filter(Boolean).join(' '); let ctxKind = (input.ai && input.kindHint) || kindOf(ctxText);
  const level = courseLevel(input.course || '') || courseLevel(input.planName || '');
  const baseCtx = { kind: ctxKind, level, course: clean1(input.course), hscope: histScope(ctxText) };
  const ok = (input.sources || []).filter(s => s.lines && s.lines.length).map(s => coverage && !input.ai && s.kind !== 'link' ? (own => Object.assign({}, s, { schedule: !!own, left: own && own.left, lines: tidySheet(own || s.lines, input.today) }))(scheduleIn(s.lines, input.today)) : s);
  /* what each source looks like as a list; web pages are articles, so they are read the usual way */
  const read = ok.map(s => coverage && !input.ai && s.kind !== 'link' ? linesToRead(s.lines, input.today) : null);
  const outlines = read.map((r, i) => { if (!r) return null; const o = readOutline(r.lines, input.today, r.all ? r.lines.length : ok[i].lines.length, r.cut); if (!r.all) { o.list = false; o.partial = true; } if (ok[i].partial) o.partial = true; return o; }); /* a list that was not read to its end is not the whole file */
  const typedLines = coverage && input.typedText != null ? input.typedText.replace(/([^\n])[•●◦▪‣⁃∙·]/g, '$1\n').split('\n').flatMap(l => /[\t|(]/.test(l) ? [l] : l.split(';')).map((t, i, all) => ({ t, h: 0, gap: i > 0 && !all[i - 1].trim() })).filter(l => l.t.trim()) : [], pasted = scheduleIn(typedLines, input.today), tidied = tidySheet(pasted ? pasted.marked : typedLines, input.today);
  const sheet = typedLines.length ? readOutline(tidied, input.today, 0, false, true) : null, asSheet = sheet && (sheet.unreadable || sheet.scope || (sheet.messy && typedLines.length >= 3));
  const analyses = input.ai ? [] : ok.map((s, i) => {
    const o = outlines[i], go = outline => analyzeLines(o && o.unreadable ? [] : (o && read[i].cut ? read[i].lines : s.lines).map(l => l.info ? Object.assign({}, l, { h: 0, reviewOnly: true, reviewTitle: true }) : l), s.name, baseCtx, { strictHeads: s.kind === 'link', coverage, outline });
    if (o && o.list) return go(o);
    const usual = go(null); return o && o.sure && o.scope && !usual.found.length && !usual.heads.some(h => !h.filtered) ? go(o) : usual; /* a sentence the usual reading got nothing from */
  });
  if (ctxKind === 'other' && analyses.length) { const ks = analyses.map(a => a.kind).filter(k => k && k !== 'other'); if (ks.length) { ctxKind = ks[0]; baseCtx.kind = ctxKind; } }
  const matEv = new Map(); /* node id -> {count, quotes[], srcs[]} */
  const headTopics = [];
  analyses.forEach(a => { a.found.forEach(f => { const e = matEv.get(f.id) || { count: 0, quotes: [], srcs: [] }; e.count += f.count; f.quotes.forEach(q => { if (e.quotes.length < 3) e.quotes.push({ src: f.src, q }); }); if (!e.srcs.includes(f.src)) e.srcs.push(f.src); matEv.set(f.id, e); }); a.heads.forEach(h => headTopics.push(h)); });
  if (input.ai && ctxKind === 'other') { ctxKind = kindOf(ok.map(s => s.name + ' ' + s.lines.slice(0, 5).map(l => l.t).join(' ')).join(' ')); baseCtx.kind = ctxKind; }
  if (ctxKind === 'other' && !input.ai) { /* no course named: the goal's words, then what most typed topics belong to, say which subject this plan is */
    let k = kindOf(input.goal || ''); if (k === 'other') { const tally = {}; let n = 0; parseList((input.typed || []).join('\n'), {}).forEach(t => { const bd = BROAD.find(x => x.re.test(stripFiller(t).toLowerCase())), hs = aliasHits(t, null).sort((a, c) => c.len - a.len); if (bd || hs.length) { n++; const kd = bd ? bd.kind : hs[0].node.kind; tally[kd] = (tally[kd] || 0) + 1; } }); const best = Object.keys(tally).sort((a, c) => tally[c] - tally[a])[0]; if (best && best !== 'study' && tally[best] >= 2 && tally[best] * 2 > n) k = best; }
    if (k !== 'other' && k !== 'study') { ctxKind = k; baseCtx.kind = k; }
  }
  const goal = parseGoal(input.goal, baseCtx);
  const goalHits = aliasHits(input.goal || '', kindsFor(ctxKind, baseCtx.hscope)).map(h => h.node.id);
  let clipped = false;
  const roles = new Map(); /* typed entry -> its row in the pasted sheet */
  const onLong = () => { clipped = true; };
  if (asSheet) sheet.rows.forEach(r => { if (r.name.length > 120 && r.role === 'topic') onLong(); (r.role === 'out' || r.scoped || (r.role === 'topic' && (r.whole || /:|^[^,]* [-–—] /.test(r.name))) ? [r.name.slice(0, 120)] : parseList(r.name, { coverage: true, onLong })).forEach(n => { const k = n.toLowerCase(), had = roles.get(k); if (!had || (had.r.role !== 'topic' && r.role === 'topic')) roles.set(k, { n, r }); }); });
  const typed = asSheet ? [...roles.values()].map(x => x.n) : parseList((input.typed || []).join('\n'), { coverage, onLong: () => { clipped = true; } });
  const courseInfo = asSheet ? new Set([...roles].filter(([, x]) => sheet.unreadable || x.r.role !== 'topic').map(([k]) => k)) : coverage ? courseInfoEntries(input.typedText != null ? input.typedText : (input.typed || []).join('\n')) : new Set();
  const typedKnown = new Set(); typed.filter(t => !courseInfo.has(t.toLowerCase())).forEach(t => aliasHits(t, kindsFor(ctxKind, baseCtx.hscope)).forEach(h => typedKnown.add(h.node.id)));
  const evidence = new Map(); typedKnown.forEach(id => evidence.set(id, 'Another topic in your plan is about this.')); goalHits.forEach(id => evidence.set(id, 'Your learning goal mentions this.')); matEv.forEach((e, id) => evidence.set(id, 'Your uploaded material mentions this (' + e.count + ' time' + (e.count === 1 ? '' : 's') + ').'));
  const hasMaterial = ok.length > 0;
  const ctx = Object.assign({}, baseCtx, { evidenceIds: evidence, hasMaterial });
  const items = []; const notes = []; const warnings = [];
  ok.forEach(s => { if (s.schedule) warnings.push('We used the class schedule in ' + s.name + ' and left the rest of the file unticked. Remove the weeks that are not on your test, and look through the lines that are not topics for anything else you need.' + (s.left && s.left.length ? ' It also has lists or rows we did not use: ' + s.left.slice(0, 4).map(x => '"' + x + '"').join(', ') + (s.left.length > 4 ? ' and ' + (s.left.length - 4) + ' more' : '') + '. Add any of them you need.' : '')); });
  if (pasted) warnings.push('Your text has a class schedule. Remove the weeks that are not on your test, and tick anything else you need.');
  if (coverage && clipped) warnings.push('Some typed topics exceeded 120 characters. Split long entries before continuing.');
  // A catalog node describes a subject area. Several distinct objectives can use it.
  const exact = new Map();
  const add = it => {
    if (coverage) {
      const key = it.name.toLowerCase();
      const prior = exact.get(key);
      if (!prior) { exact.set(key, it); items.push(it); return it; }
      if (it.from) { if (!prior.from) prior.from = []; prior.from.push(...it.from); }
      prior.count = (prior.count || 0) + (it.count || 0);
      // A real heading outweighs a repeated header, in either file order.
      if (prior.origin === 'material' && !prior.include && it.include) {
        prior.include = true; prior.note = it.note;
      }
      return prior;
    }
    const dup = items.find(x => sameTopic(x.name, it.name) || (it.nodeIds && it.nodeIds[0] && x.nodeIds && x.nodeIds[0] === it.nodeIds[0] && x.status !== 'broad')); if (dup) { if (it.from) dup.from = (dup.from || []).concat(it.from).slice(0, 4); if (it.count) dup.count = (dup.count || 0) + it.count; if (dup.origin !== 'typed' && it.origin === 'typed') { dup.origin = 'typed'; } return dup; } items.push(it); return it; };
  /* 0. topics already in the plan being edited: kept as they are, never removed or renamed here */
  (input.existing || []).forEach(e => { const r = interpretEntry(e.name, ctx); items.push({ id: nid(), name: e.name, orig: e.name, origin: 'existing', locked: true, status: 'ok', include: true, nodeIds: r.status === 'ok' ? r.nodeIds : [], note: '', conf: 'high', count: 0, from: [], modName: e.module || '' }); });
  if (coverage) items.forEach(i => exact.set(i.name.toLowerCase(), i));
  /* 1. typed entries */
  typed.forEach(t => {
    if (courseInfo.has(t.toLowerCase())) {
      add({ id: nid(), name: cap(t), orig: t, origin: 'typed', status: 'ok', include: false, nodeIds: [], aside: !!asSheet, note: asSheet ? (sheet.unreadable ? 'StudyMeadow could not read this.' : ROLE_NOTE[roles.get(t.toLowerCase()).r.role]) : ROLE_NOTE.info, conf: 'low', count: 0, from: [] });
      return;
    }
    const r = interpretEntry(t, ctx);
    if (coverage) r.name = cap(t);
    if (coverage && !/\p{L}/u.test(t)) {
      r.status = 'unclear'; r.name = t; r.note = 'Check this entry before including it.';
    }
    /* listed on a sheet as a topic: long or unknown wording is still what the class covers */
    if (asSheet && sheet.sure && (r.status === 'unclear' || (r.status === 'resource' && roles.get(t.toLowerCase()).r.scoped && !/\d/.test(t)) || (r.status === 'resource' && /^(?:ch(?:apter|\.)?|unit|section|module|lesson) ?\d[\d.]*\W+\p{L}{3}/iu.test(t) && !/\b(?:packet|worksheet|review|guide|handout|test|exam|quiz|notes|homework)\b/i.test(t))) && /\p{L}{3}/u.test(t)) { r.status = 'ok'; r.note = ''; }
    if (r.status === 'resource') { items.push({ id: nid(), name: r.name, orig: t, origin: 'typed', status: 'resource', include: false, nodeIds: [], note: r.note, conf: 'high' }); return; }
    if (r.status === 'broad') { items.push({ id: nid(), name: r.name, orig: t, origin: 'typed', status: 'broad', include: true, nodeIds: [], note: r.note, options: r.options, conf: r.conf }); return; }
    if (r.status === 'unclear') { items.push({ id: nid(), name: r.name, orig: t, origin: 'typed', status: 'unclear', include: false, nodeIds: r.nodeIds || [], note: r.note, options: r.options, conf: 'low' }); return; }
    if (coverage && r.renamed) {
      // Preserve qualifiers even when several questions suggest the same short name.
      r.name = t; r.renamed = false; r.note = 'Check the wording before building your plan.';
    }
    const mat = !coverage && r.nodeIds.map(id => matEv.get(id)).find(Boolean);
    add({ id: nid(), name: r.name, orig: t, origin: r.renamed ? 'interpreted' : 'typed', status: 'ok', include: true, nodeIds: r.nodeIds, note: r.note, conf: r.conf, mod: asSheet ? roles.get(t.toLowerCase()).r.mod : undefined, typed: (asSheet && roles.get(t.toLowerCase()).r.typed) || undefined, count: mat ? mat.count : 0, from: mat ? mat.quotes.map(q => ({ src: q.src, quote: q.q })) : [] });
  });
  // Topics read by the Premium reader replace the rule-based reading of the same files. The student still reviews every one.
  // The file's own order (seq) and units (modName) win. The catalog may only link a topic to its own subject: "integration" is not chemistry in a calculus course.
  const ownKinds = kindsFor(ctxKind, baseCtx.hscope);
  if (input.ai) input.ai.forEach((t, i) => {
    const r = interpretEntry(t.name, ctx); r.nodeIds = (r.nodeIds || []).filter(id => !ownKinds || ownKinds.has(BY[id].kind));
    if (input.suggested) { const same = NODES.find(n => n.name.toLowerCase() === t.name.toLowerCase() && (!ownKinds || ownKinds.has(n.kind))); if (same) { r.status = 'ok'; r.nodeIds = [same.id]; } } // the AI was given these names, so an equal name is that topic
    const own = { seq: i, modName: t.unit || (input.suggested ? 'Suggested topics' : 'From your material') };
    const it = add({ ...own, premium: 1, id: nid(), name: t.name, orig: t.name, origin: input.suggested ? 'suggested' : 'material', status: 'ok', include: t.status === 'included', nodeIds: r.status === 'ok' ? r.nodeIds : [], conf: t.status === 'uncertain' ? 'low' : 'high', count: 1,
      note: t.status === 'excluded' ? 'Your material seems to leave this out. Select it if you need it.' : t.status === 'uncertain' ? 'Your material is unclear about this. Select it if you need it.' : '', from: t.quote ? [{ src: t.src, quote: t.quote }] : [] });
    if (it.seq == null && !it.locked) { it.seq = i; it.modName = it.modName || own.modName; }
  });
  // Prefer specific headings over generic catalog labels for the same evidence.
  const related = new Set();
  const bodyEvidence = new Map();
  if (coverage) {
    for (const analysis of analyses) {
      for (const match of analysis.found) {
        if (!match.body.length) continue;
        if (!bodyEvidence.has(match.id)) bodyEvidence.set(match.id, []);
        for (const line of match.body) bodyEvidence.get(match.id).push({ src: match.src, line });
      }
    }
    // Never automatically resolve an ambiguous entry via a matching heading.
    for (const item of items) {
      const key = item.name.toLowerCase();
      if (item.status !== 'resource' && !exact.has(key)) exact.set(key, item);
      for (const id of item.nodeIds || []) related.add(id);
    }
    const headingLimit = 400;
    let distinct = 0, overflow = 0;
    // Spend the review limit on likely objectives before optional slide titles.
    const optional = h => !!(h.filtered || h.repeated);
    headTopics.sort((a, b) => Number(optional(a)) - Number(optional(b)));
    for (const h of headTopics) {
      // Reconcile literal synonyms only. Keep qualifiers and the original quotations.
      const alias = /^cell(?:ular)?[ -]respiration$/i.test(h.name) &&
        (exact.get('cell respiration') || exact.get('cellular respiration') || exact.get('cell-respiration') || exact.get('cellular-respiration'));
      if (alias && alias.status === 'ok' && !alias.locked) h.name = alias.name;
      const key = h.name.toLowerCase();
      if (!exact.has(key) && ++distinct > headingLimit) { overflow++; continue; }
      const ids = (exact.get(key) || interpretEntry(h.name, ctx)).nodeIds || [];
      if (!optional(h)) ids.forEach(id => related.add(id));
      add({ id: nid(), name: h.name, orig: h.name, origin: 'material', status: 'ok',
        include: !optional(h), nodeIds: ids, note: h.filtered ? 'Check this heading. Select it if it is a topic.' : h.repeated ? 'Possible running header. Select it if it is a topic.' : '', conf: 'med', count: 1,
        from: [{ src: h.src, quote: h.quote }], mod: h.mod });
    }
    const selectedIds = new Set(items.filter(i => i.include && i.status === 'ok').flatMap(i => i.nodeIds || []));
    // One passage may trigger both the selected topic and a more specialized
    // catalog entry via the same phrase. Offer that entry as an optional extra.
    for (const [id, refs] of bodyEvidence) {
      if (!selectedIds.has(id) && !refs.some(r => r.line.t.toLowerCase().includes(BY[id].name.toLowerCase())) && BY[id].pre.some(parent => {
        const parentRefs = selectedIds.has(parent) && bodyEvidence.get(parent);
        return parentRefs && refs.every(r => parentRefs.some(p => p.line === r.line) ||
          // Bonding examples often mention ions without teaching atomic number.
          (id === 'cd_subatomic' && selectedIds.has('bonding') && /^ions?$/i.test((r.line.t.match(rxG(BY[id])) || []).join(' '))));
      })) related.add(id);
    }
    /* on a sheet read as a list the student's own wording is the topic; the catalog's broader names are only offered */
    const read = analyses.filter(a => a.outline), other = new Set(analyses.filter(a => !a.outline).flatMap(a => a.found.map(f => f.id)));
    read.forEach(a => a.found.forEach(f => { if (!other.has(f.id)) related.add(f.id); }));
    if (overflow) warnings.push(overflow + (overflow === 1 ? ' heading exceeds' : ' headings exceed') + ' the review limit. Split your material into smaller files and review them separately.');
    analyses.forEach((a, i) => {
      if (a.checkScope) warnings.push('Check the topics in ' + ok[i].name + '. Select any uncertain topics you need.');
      if (a.excluded) warnings.push('We skipped material marked as excluded in ' + ok[i].name + '. Check where the list ends and add any missing topics.');
      if (a.skippedTitles) warnings.push('We skipped ' + a.skippedTitles + (a.skippedTitles === 1 ? ' heading in ' : ' headings in ') + ok[i].name + '. Check the original for missing topics and add them manually.');
    });
    for (const source of input.ai ? [] : ok) {
      if (source.lines.length >= (source.kind === 'link' ? 20000 : 60000) || source.lines.some(l => l.t.length >= 400) ||
          source.lines.reduce((n, l) => n + l.t.length + 1, 0) > 700000) {
        warnings.push(source.name + ' reached a reading limit. Check for missing text or add smaller sections.');
      }
    }
  }
  /* 2. topics found in material, via the graph */
  const targetsKnown = new Set(goal.known);
  matEv.forEach((e, id) => {
    if (related.has(id) && !bodyEvidence.has(id)) return;
    // Body evidence always produces its own catalog match. Only merge a short
    // label like Mitosis when the catalog and the passage both use that word.
    const n = BY[id];
    const short = coverage && !related.has(id) && /^(\w+) and /i.exec(n.name);
    const label = short && exact.get(short[1].toLowerCase());
    const name = label && label.origin === 'material' && label.nodeIds.length === 1 && label.nodeIds[0] === id &&
      bodyEvidence.get(id)?.every(ref => new RegExp('\\b' + short[1] + '\\b', 'i').test(ref.line.t)) ? label.name : n.name;
    const it = { id: nid(), name, orig: name, origin: 'material', status: 'ok', include: true, nodeIds: [id], note: '', conf: e.count > 1 ? 'high' : 'med', count: e.count, from: e.quotes.map(q => ({ src: q.src, quote: q.q })) };
    if (related.has(id)) {
      // A generic passage does not establish evidence for any narrower objective.
      it.from = bodyEvidence.get(id).map(ref => ({ src: ref.src, quote: (ref.line.original || ref.line.t).slice(0, 140) }));
      it.count = it.from.length;
      const same = exact.get(it.name.toLowerCase());
      if (!same || !same.include) {
        it.include = false;
        it.note = 'Related material. Select this broader topic if you also need it.';
      }
    }
    add(it);
  });
  /* 3. headings the graph does not know (kept in document order, merged when they repeat) */
  if (!coverage) headTopics.slice(0, 40).forEach(h => { if (items.some(x => x.nodeIds && x.nodeIds.length && sameTopic(x.name, h.name))) return; add({ id: nid(), name: h.name, orig: h.name, origin: 'material', status: 'ok', include: true, nodeIds: [], note: 'A heading in your material. StudyMeadow has no extra information about this topic.', conf: 'med', count: h.count, from: [{ src: h.src, quote: h.quote }], mod: h.mod }); });
  if (!coverage && headTopics.length > 40) warnings.push((headTopics.length - 40) + ' more headings were not turned into topics. Add any you need.');
  /* 4. topics named in the goal that nothing else covered */
  goalHits.forEach(id => { if (items.some(x => x.nodeIds && x.nodeIds.includes(id))) return; if (targetsKnown.has(id) && !goal.weak.includes(id)) return; const n = BY[id]; add({ id: nid(), name: n.name, orig: n.name, origin: 'goal', status: 'ok', include: true, nodeIds: [id], note: 'You named this in your learning goal.', conf: 'med', count: 0, from: [] }); });
  /* 5. direction: skips and prerequisites */
  applyDirection({ items }, goal, ctx, 'auto');
  // A single explicit course outline or list already supplies a study order.
  // Leave mixed sources and directed plans to the prerequisite sorter.
  const sourceOrder = coverage && ok.length === 1 && !typed.length && !goal.text &&
    (input.ai ? input.ai.filter(t => t.status === 'included') : headTopics.filter(h => h.objective && !h.filtered && !h.repeated)).length >= 2;
  /* the day of the test, when the text gives exactly one. It is offered, never set by itself. */
  const all = outlines.concat(sheet, coverage && goal.text ? readOutline([{ t: goal.text, h: 0 }], input.today) : null).filter(Boolean);
  const days = input.today ? [...new Set(all.flatMap(o => o.dates))].sort() : [], past = all.map(o => o.past).filter(Boolean)[0]; /* every source counts, so a source with one date cannot hide another one with several */
  const partial = all.some(o => o.partial) || ok.some(s => s.partial); /* a later part that was not read may have another date */
  const only = days.length === 1 && !partial ? all.map(o => o.deadline).find(d => d && d.date === days[0]) : null;
  if (input.today && !days.length && past && !partial) warnings.push('The test date in your material (' + dayName(past) + ') has already passed. Set a new date if you still have a test coming up.');
  if (days.length > 1) warnings.push('Your material gives more than one test date: ' + days.slice(0, 5).map(dayName).join(', ') + '. Set the date of the test you are studying for.');
  outlines.forEach((o, i) => { if (o && o.unreadable) warnings.push('StudyMeadow could not read the text in ' + ok[i].name + '. Try a clearer copy, or type the topics.'); });
  if (all.some(o => o.noChapters)) warnings.push('Your text says which chapters are on the test, but not what is in them. Add the chapter titles or topics, or upload the table of contents.');
  const nothing = coverage && !items.some(i => i.status === 'broad' || i.status === 'unclear' || (i.include && i.status === 'ok'));
  const empty = !nothing || all.some(o => o.noChapters) ? '' : !ok.length && sheet && sheet.rows.every(r => EXAM_ANY.test(r.name) && (r.role === 'info' || !bareOpener(r.name))) ? 'What is on your test? Add the topics it covers, like “Mitosis, Photosynthesis”.' : sheet && sheet.unreadable ? 'StudyMeadow could not read this text. Try a clearer copy, or type the topics yourself, like “Mitosis, Photosynthesis”.'
    : items.length ? 'StudyMeadow is not sure which of these are study topics, so nothing is ticked. Tick the ones you need, or add what your class or test covers.' : 'StudyMeadow did not find any study topics here. Add what your class or test covers, like “Mitosis, Photosynthesis”.';
  return { items, goal, sourceOrder, empty, deadline: only ? { date: only.date, what: only.what } : null, ctx: { kind: ctxKind, level, course: baseCtx.course }, notes, warnings, matIds: [...matEv.keys()] };
}

/* Recompute the parts that depend on the learning direction: skipped intro topics and suggested prerequisites. Student-made edits are never touched
   (only items with auto:true are added/removed/toggled). */
function applyDirection(rv, goal, ctx, direction, depthExtra) {
  const dir = direction === 'auto' ? goal.direction : direction; goal.direction = dir;
  const items = rv.items;
  for (let i = items.length - 1; i >= 0; i--) if (items[i].auto === 'prereq') items.splice(i, 1);
  items.forEach(it => { if (it.auto === 'skip') { it.include = true; it.auto = ''; it.note = it.note0 || it.note; it.skippedWhy = ''; } });
  const live = items.filter(i => i.include && i.nodeIds && i.nodeIds.length && i.status === 'ok');
  const targetIds = [...new Set(live.flatMap(i => i.nodeIds))];
  const known = new Set(goal.known); const have = new Set(items.filter(i => i.include || i.status === 'ok').flatMap(i => i.nodeIds || []));
  /* known skills: not suggested again, and material topics at that level are marked as skipped */
  if (dir === 'advanced' || dir === 'targeted') {
    const maxLv = Math.max(0, ...targetIds.map(id => BY[id].lv));
    items.forEach(it => {
      if (!['material', 'suggested', 'goal'].includes(it.origin) || !it.include || !it.nodeIds.length) return; const n = BY[it.nodeIds[0]];
      const skip = dir === 'advanced' ? (n.lv <= maxLv - 3 && maxLv >= 4) || (n.lv <= 2 && maxLv >= 3) : known.has(n.id);
      if (skip && !(goal.weak || []).includes(n.id)) { it.include = false; it.auto = 'skip'; it.note0 = it.note; it.skippedWhy = dir === 'advanced' ? 'Skipped because you said you already know the basics. Tick it to add it back.' : 'Skipped because you said you already understand this. Tick it to add it back.'; }
    });
  }
  const keepTargets = items.filter(i => i.include && i.nodeIds && i.nodeIds.length && i.status === 'ok').flatMap(i => i.nodeIds);
  if (dir === 'advanced') return items;
  const depth = dir === 'foundations' ? 9 : 1 + (depthExtra || 0);
  const anc = ancestors([...new Set(keepTargets)], depth, new Set(keepTargets));
  const maxT = Math.max(0, ...keepTargets.map(id => BY[id].lv));
  const fam = ctx && prereqKinds(ctx.kind);
  anc.forEach((info, id) => {
    const n = BY[id]; if (known.has(id) || have.has(id)) return; if (fam && !fam.has(n.kind)) return; /* a topic typed from another subject must not pull that subject's basics into this plan */ if (dir === 'standard' && n.lv >= maxT && n.kind === BY[info.via].kind && n.lv > maxT) return;
    if (ctx && ctx.level && dir !== 'foundations' && n.lv < ctx.level - 2 && info.depth > 1) return;
    const dependent = BY[info.via].name; const direct = BY[id].pre.length >= 0;
    items.push({ id: nid(), name: n.name, orig: n.name, origin: 'prereq', status: 'ok', include: dir === 'foundations' || dir === 'targeted', auto: 'prereq', nodeIds: [id], conf: 'med', count: 0, from: [],
      note: info.depth === 1 ? 'Suggested because ' + dependent + ' builds directly on it.' : 'Suggested because ' + dependent + ' needs it, a few steps down the chain.', depth: info.depth });
  });
  return items;
}

/* Put items in study order and group them into modules. Returns [{name, items:[...]}]. */
function arrange(items, opts) {
  opts = opts || {};
  /* Premium read the order and units from the student's file: keep them. Prerequisites come first in one module, then typed topics. */
  if (items.some(i => i.seq != null)) {
    const rest = items.filter(i => i.seq == null && i.origin !== 'applied'), ranked = items.filter(i => i.rank != null && i.status === 'ok').sort((a, b) => a.rank - b.rank), pre = rest.filter(i => i.origin === 'prereq' && i.status === 'ok' && !ranked.includes(i) && i.nodeIds && i.nodeIds.length); /* rank: skills Premium named for the goal, easiest first, also when the file lists them later; the topic map may not know them */
    const ids = topoSort([...new Set(pre.map(i => i.nodeIds[0]))], {}), first = rest.filter(i => i.origin === 'existing'), typed = rest.filter(i => !pre.includes(i) && !ranked.includes(i) && !first.includes(i) && i.status !== 'resource');
    const seq = [...first, ...ranked, ...ids.flatMap(id => pre.filter(i => i.nodeIds[0] === id)), ...typed, ...items.filter(i => i.seq != null && !ranked.includes(i)).sort((a, b) => a.seq - b.seq), ...items.filter(i => i.seq == null && i.origin === 'applied')];
    const mods = [], times = {}; let last = null;
    seq.forEach(it => { const name = (it.seq != null && ranked.includes(it) ? 'Prerequisites' : it.modName) || (it.origin === 'prereq' ? 'Prerequisites' : it.origin === 'applied' ? 'Apply it' : 'Your topics'); if (name !== last) { times[name] = (times[name] || 0) + 1; mods.push({ name: times[name] > 1 ? name + ' (continued)' : name, items: [] }); last = name; } mods[mods.length - 1].items.push(it); });
    return mods;
  } const order = {}; items.forEach((it, i) => { order[it.id] = i; });
  const nodeItems = items.filter(i => i.nodeIds && i.nodeIds.length && i.status !== 'broad' && i.status !== 'resource');
  const plain = items.filter(i => !nodeItems.includes(i));
  const keyOf = {}; nodeItems.forEach((it, i) => { keyOf[it.nodeIds[0]] = keyOf[it.nodeIds[0]] != null ? keyOf[it.nodeIds[0]] : i; });
  const ids = [...new Set(nodeItems.map(i => i.nodeIds[0]))];
  const sorted = opts.keepOrder ? ids : topoSort(ids, keyOf);
  const nodeSeq = []; sorted.forEach(id => nodeItems.filter(i => i.nodeIds[0] === id).forEach(i => nodeSeq.push(i)));
  const seq2 = opts.keepOrder ? items.filter(i => i.status !== 'resource') : nodeSeq.concat(plain.filter(i => i.status !== 'resource'));
  /* modules: consecutive topics that share a module name form one module, so the module list always matches the study order */
  const modOf = it => it.modName || (opts.keepOrder ? (it.mod || (it.origin === 'material' ? 'From your material' : 'Your topics')) : null) || (it.nodeIds && it.nodeIds.length && BY[it.nodeIds[0]] ? BY[it.nodeIds[0]].mod : (it.mod || (it.origin === 'applied' ? 'Apply it' : it.origin === 'typed' || it.origin === 'interpreted' ? 'Your topics' : 'From your material')));
  const seq3 = seq2.filter(i => i.origin !== 'applied').concat(seq2.filter(i => i.origin === 'applied'));
  const mods = []; const used = {};
  seq3.forEach(it => { const name = modOf(it); const last = mods[mods.length - 1]; if (last && last.base === name) { last.items.push(it); return; } used[name] = (used[name] || 0) + 1; mods.push({ base: name, name: used[name] > 1 ? name + ' (continued)' : name, items: [it] }); });
  mods.forEach(m => { delete m.base; });
  return mods;
}

// Inspect the actual activity dates, including split sessions, without changing a plan.
function compareSchedule(topics, schedule, deadline, complete, today) {
  const rows = new Map((topics || []).map(t => [t, { last: '', video: false, missed: false }]));
  for (const [day, blocks] of Object.entries(schedule || {})) {
    if (!Array.isArray(blocks)) continue;
    for (const block of blocks) {
      if (!block || typeof block.topic !== 'string') continue;
      const name = block.type === 'Vocab' ? block.topic.replace(/^Vocab: /, '') : block.topic;
      const row = rows.get(name);
      if (!row) continue;
      if (day < today && !block.done) row.missed = true;
      if (day > row.last) row.last = day;
      if (block.type === 'Watch' && (block.savedVideo || (block.video && block.video.id))) row.video = true;
    }
  }
  const result = { completed: [], planned: [], late: [], missed: [], unplaced: [], videos: 0 };
  for (const [name, row] of rows) {
    const group = complete(name) ? 'completed' : !row.last ? 'unplaced'
      : row.missed ? 'missed' : deadline && row.last > deadline ? 'late' : 'planned';
    result[group].push(name);
    if (row.video) result.videos++;
  }
  return result;
}

const API = { oneBreak, topicNames, catalogAsk, TOPIC_CELL, compareSchedule, readOutline, addCatalog, addAliases, addExclusions, kindOf, courseLevel, NODES, BY, BROAD, parseList, interpretEntry, parseGoal, analyzeLines, buildProposal, applyDirection, arrange, ancestors, topoSort, prereqWarnings, sameTopic, hash, stripFiller, aliasHits, tokens, suggestSpelling, courseInfoEntries };
root.StudyHallIntake = API;
if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
