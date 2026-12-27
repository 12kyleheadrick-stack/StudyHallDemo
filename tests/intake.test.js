// Engine tests for topic extraction, interpretation, goals and prerequisite ordering (no browser).
// Usage: node tests/intake.test.js     Prints PASS/FAIL lines and "N passed, M failed".
const I = require('../intake.js'); const assert = require('assert');
let pass = 0, fail = 0; const t = (name, fn) => { try { fn(); pass++; console.log('PASS ' + name); } catch (e) { fail++; console.log('FAIL ' + name + ' [' + String(e.message).split('\n')[0].slice(0, 220) + ']'); } };
const L = arr => arr.map(x => (typeof x === 'string' ? { t: x, h: 0 } : x));
const names = items => items.map(i => i.name);
const order = (p, opts) => I.arrange(p.items.filter(i => i.include && i.status === 'ok'), opts).flatMap(m => m.items.map(i => i.name));
const calcWs = L(['Calculus Worksheet', '1. Find d/dx of x^3 + 2x', '2. Differentiate f(x)=sin(3x^2) using the chain rule', '3. Find lim x→2 (x^2-4)/(x-2)', '4. A ladder slides down a wall. Use related rates to find how fast the top moves.', '5. Maximize the area of a rectangle with perimeter 100. Show the optimization.', '6. Find the critical points of f(x)=x^3-3x', '7. Simplify (x^2-1)/(x+1) and evaluate f(3)']);
const foundGoal = 'Create a schedule that teaches me the foundational algebraic skills I need to complete these calculus problems. Assume I struggle with algebra and need to build up to calculus.';

// ---------- A. typed lists ----------
t('A: commas, line breaks, numbers, bullets and semicolons all split correctly', () => {
  assert.deepStrictEqual(I.parseList('Limits, Continuity; Derivatives\n- Chain rule\n• Related rates\n3) Optimization'), ['Limits', 'Continuity', 'Derivatives', 'Chain rule', 'Related rates', 'Optimization']);
  assert.deepStrictEqual(I.parseList('1. Limits 2. Continuity 3. Derivatives'), ['Limits', 'Continuity', 'Derivatives']);
  assert.deepStrictEqual(I.parseList('Topics: factoring, FACTORING, Factoring.'), ['Factoring']);
  assert.deepStrictEqual(I.parseList('a) mitosis\nb) meiosis'), ['Mitosis', 'Meiosis']); assert.deepStrictEqual(I.parseList('  \n ,, ;'), []);
});
t('A: clear topics are kept exactly as the student wrote them', () => {
  const ctx = { kind: 'math', level: 5, course: 'Calculus I', evidenceIds: new Set() };
  ['Limits', 'Derivatives', 'Chain rule', 'Integration by parts', 'Related rates'].forEach(x => { const r = I.interpretEntry(x, ctx); assert.ok(r.status === 'ok' && r.name === x, x + ' -> ' + r.name + ' ' + r.status); });
});
t('A: a topic the graph does not know is still accepted as written (no invented meaning)', () => { const r = I.interpretEntry('Integration by parts', { kind: 'math', level: 5 }); assert.strictEqual(r.status, 'ok'); assert.deepStrictEqual(r.nodeIds, []); assert.strictEqual(r.conf, 'unknown'); });

// ---------- B. vague wording ----------
t('B: "Equations" in Algebra II offers linear, quadratic, systems and exponential, to be confirmed', () => {
  const r = I.interpretEntry('Equations', { kind: 'math', level: 3, course: 'Algebra II', evidenceIds: new Set() });
  assert.strictEqual(r.status, 'broad'); assert.deepStrictEqual(r.options.map(o => o.name), ['Solving linear equations', 'Quadratic equations', 'Systems of equations', 'Exponential functions and equations']); assert.ok(r.options.every(o => !o.pick), 'nothing is picked without evidence');
});
t('B: the same broad word uses material evidence to narrow the choice', () => {
  const r = I.interpretEntry('Equations', { kind: 'math', level: 3, evidenceIds: new Set(['quad', 'systems']) }); assert.deepStrictEqual(r.options.map(o => o.id), ['quad', 'systems']); assert.ok(r.options.every(o => o.pick));
});
t('B: "Cell energy stuff" in AP Biology suggests respiration, ATP, photosynthesis and glycolysis', () => {
  const r = I.interpretEntry('Cell energy stuff', { kind: 'biology', course: 'AP Biology', evidenceIds: new Set() }); assert.strictEqual(r.status, 'broad');
  assert.deepStrictEqual(r.options.map(o => o.name).sort(), ['ATP and energy transfer', 'Cellular respiration', 'Glycolysis', 'Photosynthesis']);
  const r2 = I.interpretEntry('Cell energy stuff', { kind: 'biology', evidenceIds: new Set(['photo']) }); assert.deepStrictEqual(r2.options.map(o => o.id), ['photo']);
});
t('B: a question and a description are read as the topic they are about, with a note', () => {
  const q = I.interpretEntry('What is the quadratic formula?', { kind: 'math', level: 3 }); assert.ok(/Quadratic formula/.test(q.name) && q.renamed && /You wrote/.test(q.note));
  const d = I.interpretEntry('I need help with word problems', { kind: 'math', level: 2 }); assert.strictEqual(d.name, 'Algebra word problems'); assert.ok(d.renamed);
});
t('B: valid topics are not renamed just because another name sounds fancier', () => { ['Factoring', 'Slope', 'Exponents', 'Mitosis', 'The Cold War'].forEach(x => { const r = I.interpretEntry(x, { kind: 'other' }); assert.strictEqual(r.name, x, x + ' became ' + r.name); assert.ok(!r.renamed); }); });
t('B: a rambling description is not accepted as a topic', () => { const r = I.interpretEntry('my teacher said we did some stuff about graphs and it was hard to understand honestly', { kind: 'math', level: 3 }); assert.strictEqual(r.status, 'unclear'); });
t('B: "Chapter 4 Review Packet" is a resource, never a topic with invented content', () => {
  const r = I.interpretEntry('Chapter 4 Review Packet', { kind: 'math', level: 5, course: 'Calculus I', evidenceIds: new Set() }); assert.strictEqual(r.status, 'resource'); assert.deepStrictEqual(r.nodeIds, []); assert.ok(/cannot see inside/.test(r.note));
  const r2 = I.interpretEntry('Chapter 4 Review Packet', { kind: 'math', hasMaterial: true, evidenceIds: new Set(['deriv']) }); assert.strictEqual(r2.status, 'resource'); assert.ok(/uploaded material/.test(r2.note));
  const r3 = I.interpretEntry('Derivatives Review Packet', { kind: 'math', level: 5 }); assert.strictEqual(r3.status, 'ok'); assert.strictEqual(r3.name, 'Understanding derivatives');
});
t('B: "Derivatives" is understood as a topic that has prerequisites', () => { const r = I.interpretEntry('Derivatives', { kind: 'math', level: 5 }); assert.deepStrictEqual(r.nodeIds, ['deriv']); const a = [...I.ancestors(['deriv'], 9).keys()]; ['limits', 'slope', 'fnotation', 'factor', 'exps'].forEach(x => assert.ok(a.includes(x), x)); });

// ---------- C/D/E. material ----------
t('C: a calculus worksheet yields only topics whose wording is in the worksheet, each with a real quote', () => {
  const p = I.buildProposal({ typed: [], sources: [{ name: 'calc.pdf', lines: calcWs }], goal: '', course: 'Calculus I', subject: 'Mathematics' });
  const mat = p.items.filter(i => i.origin === 'material'); const want = ['Limits', 'Understanding derivatives', 'Chain rule', 'Related rates', 'Optimization', 'Critical points and extrema'];
  want.forEach(w => assert.ok(names(mat).includes(w), 'missing ' + w + ' in ' + names(mat)));
  const text = calcWs.map(l => l.t).join('\n'); mat.forEach(i => { assert.ok(i.from.length && i.from.every(f => f.src === 'calc.pdf' && text.includes(f.quote.slice(0, 40))), 'no evidence for ' + i.name); });
  ['Quadratic formula', 'Logarithms', 'Integrals', 'Antiderivatives and indefinite integrals', 'Mean Value Theorem', 'Photosynthesis'].forEach(x => assert.ok(!names(p.items).includes(x), 'invented ' + x));
});
t('C: topics from a non-math document are never mixed with math ones, and a history essay yields no science or math topics', () => {
  const hist = L([{ t: 'The Cold War', h: 1 }, 'The Cold War began after World War II as the United States and the Soviet Union competed for influence.', { t: 'Containment', h: 2 }, 'The policy of containment aimed to stop the spread of communism.', { t: 'The Cuban Missile Crisis', h: 2 }, 'In 1962 the world came close to nuclear war.']);
  const p = I.buildProposal({ typed: [], sources: [{ name: 'cold-war.docx', lines: hist }], goal: '', course: 'US History', subject: 'History' });
  assert.ok(p.items.every(i => !i.nodeIds.length), 'history text matched ' + names(p.items)); assert.ok(names(p.items).includes('Containment') && names(p.items).includes('The Cuban Missile Crisis'), names(p.items));
  assert.ok(p.items.every(i => i.from.length && i.from[0].quote), 'every heading topic keeps its source quote');
});
t('D: repeated and overlapping headings collapse into single topics', () => {
  const lines = []; for (let i = 0; i < 6; i++) { lines.push({ t: 'Practice Problems', h: 2 }); lines.push({ t: 'Page ' + i, h: 0 }); lines.push({ t: 'Chain Rule', h: 2 }); lines.push({ t: 'Use the chain rule to differentiate.', h: 0 }); }
  lines.push({ t: 'The Chain Rule', h: 2 }); lines.push({ t: 'Cell Membrane Transport', h: 2 }); lines.push({ t: 'Membrane Transport of Cells', h: 2 }); lines.push({ t: 'Name', h: 2 }); lines.push({ t: 'Directions', h: 2 }); lines.push({ t: 'Chapter 4', h: 1 });
  const p = I.buildProposal({ typed: ['chain rule', 'Chain Rule'], sources: [{ name: 'a.pdf', lines }, { name: 'b.pdf', lines }], goal: '', course: '', subject: '' });
  assert.strictEqual(names(p.items).filter(n => /chain rule/i.test(n)).length, 1, names(p.items).join('|')); assert.ok(!names(p.items).some(n => /practice problems|^name$|directions|^chapter/i.test(n)), names(p.items).join('|'));
  assert.ok(names(p.items).filter(n => /membrane/i.test(n)).length <= 1, names(p.items).join('|'));
  assert.strictEqual(I.hash('abc'), I.hash('abc'));
});
t('E: calculus worksheet + "teach me the algebra I need" builds a relevant prerequisite chain, in order', () => {
  const p = I.buildProposal({ typed: [], sources: [{ name: 'calc.pdf', lines: calcWs }], goal: foundGoal, course: 'Calculus I', subject: 'Mathematics' });
  assert.strictEqual(p.goal.direction, 'foundations'); assert.ok(p.goal.applied, 'recognised that the student wants to complete the problems');
  const o = order(p); const at = n => { const i = o.indexOf(n); assert.ok(i >= 0, 'missing ' + n); return i; };
  const chain = ['Order of operations', 'Working with fractions', 'Simplifying expressions', 'Solving linear equations', 'Understanding functions', 'Function notation and evaluation', 'Limits', 'Understanding derivatives', 'Chain rule', 'Related rates'];
  ['Exponent rules', 'Simplifying expressions'].forEach(x => assert.ok(at(x) < at('Factoring'), x + ' before Factoring')); assert.ok(at('Factoring') < at('Limits'));
  for (let i = 1; i < chain.length; i++) assert.ok(at(chain[i - 1]) < at(chain[i]), chain[i - 1] + ' should come before ' + chain[i]);
  ['Quadratic formula', 'Logarithms', 'Radicals and roots', 'Systems of equations', 'Probability basics', 'Completing the square', 'Photosynthesis'].forEach(x => assert.ok(!o.includes(x), 'unneeded ' + x));
  assert.ok(o.length >= 18 && o.length <= 32, 'size ' + o.length); assert.strictEqual(I.prereqWarnings(o, Object.fromEntries(p.items.map(i => [i.name, i.nodeIds]))).length, 0);
  p.items.filter(i => i.origin === 'prereq').forEach(i => assert.ok(/Suggested because/.test(i.note), i.name));
});
t('E: every included topic has all its prerequisites earlier in the list (invariant)', () => {
  for (const course of ['Calculus I', 'Algebra II', 'Physics']) { const p = I.buildProposal({ typed: ['Derivatives', 'Projectile motion', 'Quadratic equations'], sources: [], goal: 'start from the beginning, I struggle with the basics', course }); const o = order(p); const ntm = Object.fromEntries(p.items.map(i => [i.name, i.nodeIds])); assert.strictEqual(I.prereqWarnings(o, ntm).length, 0, course); }
});
t('E: a physics assignment + "teach me the math I need" schedules the math before the physics', () => {
  const ph = L([{ t: 'Projectile Motion Assignment', h: 1 }, 'A ball is launched at 30 degrees above the horizontal with speed 20 m/s. Resolve the velocity into components and find the range of the projectile.', 'Use kinematics equations and solve the quadratic for time.']);
  const p = I.buildProposal({ typed: [], sources: [{ name: 'physics.pdf', lines: ph }], goal: 'Teach me the math I need to solve this physics assignment, I am rusty on the basics.', course: 'Physics', subject: 'Physics' });
  const o = order(p); assert.ok(o.indexOf('Right-triangle trigonometry') >= 0 && o.indexOf('Right-triangle trigonometry') < o.indexOf('Vectors and components') && o.indexOf('Vectors and components') < o.indexOf('Projectile motion'), o.join('|')); assert.ok(o.indexOf('Solving linear equations') < o.indexOf('Kinematics'), o.join('|'));
});

// ---------- goal handling (J, K and the six example prompts) ----------
t('K: a beginner/foundations goal adds prerequisites (pre-ticked); no goal only offers direct ones, unticked', () => {
  const g = I.buildProposal({ typed: ['Derivatives'], sources: [], goal: 'Start with the prerequisites I am missing and gradually build toward the difficult topics.', course: 'Calculus I' }); assert.strictEqual(g.goal.direction, 'foundations');
  const pre = g.items.filter(i => i.origin === 'prereq'); assert.ok(pre.length >= 8 && pre.every(i => i.include), pre.length);
  const n = I.buildProposal({ typed: ['Derivatives'], sources: [], goal: '', course: 'Calculus I' }); const np = n.items.filter(i => i.origin === 'prereq'); assert.deepStrictEqual(names(np).sort(), ['Limits', 'Slope and rate of change']); assert.ok(np.every(i => !i.include));
});
t('J: an advanced goal skips introductory material the material mentions (visibly) and adds no prerequisites', () => {
  const lines = L(['Review packet', 'Solve the equation 2x + 3 = 11 (solving linear equations).', 'Simplify the expression 3(x+2) - x.', 'Find the derivative of f(x) = x^3 using the power rule.', 'Use the chain rule on sin(3x).', 'Find the critical points and the maximum value (optimization).']);
  const p = I.buildProposal({ typed: [], sources: [{ name: 'packet.pdf', lines }], goal: 'I already understand the basics, so focus on advanced problems and exam preparation.', course: 'Calculus I' });
  assert.strictEqual(p.goal.direction, 'advanced'); assert.ok(p.goal.exam);
  const skipped = p.items.filter(i => !i.include && i.skippedWhy); assert.ok(skipped.length >= 2 && names(skipped).includes('Solving linear equations'), names(skipped).join('|'));
  assert.ok(p.items.every(i => i.origin !== 'prereq'), 'no prerequisites for an advanced plan'); assert.ok(p.items.find(i => i.name === 'Chain rule').include);
  skipped.forEach(i => assert.ok(/Tick it to add it back/.test(i.skippedWhy)));
});
t('J: switching direction in the review screen re-adds skipped topics (nothing silently lost)', () => {
  const lines = L(['Solve the equation 2x + 3 = 11 (solving linear equations).', 'Find the derivative of f(x) = x^3 using the power rule.']);
  const p = I.buildProposal({ typed: [], sources: [{ name: 'p.pdf', lines }], goal: 'I already understand the basics, advanced only', course: 'Calculus I' }); assert.ok(p.items.some(i => i.skippedWhy));
  I.applyDirection(p, p.goal, p.ctx, 'standard'); assert.ok(p.items.filter(i => i.origin === 'material').every(i => i.include) && !p.items.some(i => i.skippedWhy));
});
t('goal prompt: "understand basic algebra but struggle with word problems" -> targeted, known skills skipped, word problems added', () => {
  const g = I.parseGoal('I understand basic algebra but struggle with word problems. Focus on the skills I need to improve.', { kind: 'math' }); assert.strictEqual(g.direction, 'targeted'); assert.deepStrictEqual(g.weak, ['words']); assert.ok(g.known.includes('lineq') && g.known.includes('fractions') && !g.known.includes('words'));
  const p = I.buildProposal({ typed: ['Systems of equations', 'Solving linear equations'], sources: [], goal: 'I understand basic algebra but struggle with word problems. Focus on the skills I need to improve.', course: 'Algebra I' });
  assert.ok(names(p.items).includes('Algebra word problems') && p.items.find(i => i.name === 'Algebra word problems').include, names(p.items).join('|')); assert.ok(p.items.find(i => i.name === 'Solving linear equations').include, 'what the student typed is never dropped');
});
t('goal prompt: the other example prompts are read sensibly', () => {
  const g = (s, k) => I.parseGoal(s, { kind: k || 'math' });
  assert.strictEqual(g('I have a biology exam coming up. Build a schedule that teaches me the material from the beginning.', 'biology').direction, 'foundations'); assert.ok(g('I have a biology exam coming up. Build a schedule that teaches me the material from the beginning.', 'biology').exam);
  const c = g('I need to learn the concepts in this review packet, not just memorize the answers.'); assert.ok(c.conceptual && !c.memorize && c.direction === 'standard');
  assert.strictEqual(g('Teach me everything I need to know to complete these calculus problems, including the foundational algebra skills.').direction, 'foundations'); assert.ok(g('Teach me everything I need to know to complete these calculus problems, including the foundational algebra skills.').applied);
  assert.strictEqual(g('').direction, 'standard');
});
t('goal prompt: a topic only the goal names is added, marked as coming from the goal', () => { const p = I.buildProposal({ typed: ['Limits'], sources: [], goal: 'I also keep getting stuck on the chain rule', course: 'Calculus I' }); const c = p.items.find(i => i.name === 'Chain rule'); assert.ok(c && c.origin === 'goal'); });

// ---------- I/H. combining and editing ----------
t('I: typed, material, goal and prerequisites combine without duplicates and keep their origin labels', () => {
  const p = I.buildProposal({ typed: ['Chain rule', 'Equations', 'Chapter 4 Review Packet'], sources: [{ name: 'calc.pdf', lines: calcWs }], goal: foundGoal, course: 'Calculus I' });
  const nm = names(p.items.filter(i => i.status === 'ok')); assert.strictEqual(new Set(nm.map(x => x.toLowerCase())).size, nm.length, 'duplicates: ' + nm.join('|'));
  assert.strictEqual(p.items.find(i => i.name === 'Chain rule').origin, 'typed'); assert.ok(p.items.find(i => i.name === 'Chain rule').from.length, 'typed topic also found in the material');
  assert.strictEqual(p.items.find(i => i.orig === 'Chapter 4 Review Packet').status, 'resource'); assert.strictEqual(p.items.find(i => i.orig === 'Equations').status, 'broad');
  assert.ok(['typed', 'material', 'prereq'].every(o => p.items.some(i => i.origin === o)));
});
t('H: arranging puts modules in a sensible order and respects keepOrder for plain typed lists', () => {
  const p = I.buildProposal({ typed: ['Derivatives', 'Limits', 'Factoring'], sources: [], goal: '', course: 'Calculus I' });
  const mods = I.arrange(p.items.filter(i => i.include)); assert.deepStrictEqual(mods.flatMap(m => m.items.map(i => i.name)), ['Factoring', 'Limits', 'Derivatives'], 'prerequisite order when reordering is allowed');
  const kept = I.arrange(p.items.filter(i => i.include), { keepOrder: true }); assert.deepStrictEqual(kept.flatMap(m => m.items.map(i => i.name)), ['Derivatives', 'Limits', 'Factoring']); assert.strictEqual(kept.length, 1);
  const w = I.prereqWarnings(['Derivatives', 'Limits', 'Factoring'], { Derivatives: ['deriv'], Limits: ['limits'], Factoring: ['factor'] }); assert.ok(w.length >= 2 && w.some(x => x.topic === 'Derivatives' && x.needs === 'Limits'));
});
t('the knowledge graph has no cycles or unknown prerequisites', () => {
  const seen = new Set(), stack = new Set(); const visit = id => { if (stack.has(id)) throw new Error('cycle at ' + id); if (seen.has(id)) return; stack.add(id); I.BY[id].pre.forEach(p => { if (!I.BY[p]) throw new Error('unknown prerequisite ' + p + ' of ' + id); visit(p); }); stack.delete(id); seen.add(id); };
  I.NODES.forEach(n => visit(n.id)); assert.ok(I.NODES.length >= 100, 'graph size ' + I.NODES.length); assert.strictEqual(new Set(I.NODES.map(n => n.id)).size, I.NODES.length);
});
t('library names line up with the hand-written vocabulary where it exists (so vocabulary appears automatically)', () => {
  const fs = require('fs'); const app = fs.readFileSync(require('path').join(__dirname, '..', 'app.js'), 'utf8'); const res = [...app.matchAll(/^\{k:'(\w+)',re:\/(.+?)\/i,mod:/gm)].map(m => [m[1], new RegExp(m[2], 'i')]);
  const want = { 'Mitosis and the cell cycle': 'biology', 'Cellular respiration': 'biology', 'Photosynthesis': 'biology', 'DNA structure and replication': 'biology', 'Limits': 'math', 'Understanding derivatives': 'math', 'Factoring': 'math', 'Logarithms': 'math', 'Quadratic equations': 'math', 'Domain and range': 'math' };
  Object.keys(want).forEach(n => assert.ok(res.some(r => r[0] === want[n] && r[1].test(n)), n + ' has no matching library entry'));
});

t('real web pages: section headings like See also / History / Proofs are not topics, and passing mentions in a long page are ignored', () => {
  const lines = []; for (let i = 0; i < 500; i++) lines.push({ t: 'This section explains many things in ordinary words about the idea and how it is used in practice ' + i, h: 0 });
  ['See also', 'External links', 'First proof', 'Intuitive explanation', 'History', 'Statement', 'Special cases', 'Example: arithmetic operations'].forEach(h => lines.push({ t: h, h: 2 }));
  lines.push({ t: 'We use the quadratic formula once.', h: 0 }); for (let i = 0; i < 6; i++) lines.push({ t: 'the chain rule is used with the derivative of a composite function', h: 0 });
  const p = I.buildProposal({ typed: [], sources: [{ name: 'page', kind: 'link', lines }], goal: '', course: 'Calculus I' });
  assert.ok(p.items.every(i => !/see also|external|proof|history|statement|special|example|intuitive/i.test(i.name)), names(p.items).join('|')); assert.ok(names(p.items).includes('Chain rule') && !names(p.items).includes('Quadratic formula'));
});
t('goal: "starting from the basics" means foundations', () => { assert.strictEqual(I.parseGoal('Teach me what I need to understand this page, starting from the basics', { kind: 'math' }).direction, 'foundations'); assert.strictEqual(I.parseGoal('I already know the basics', { kind: 'math' }).direction, 'advanced'); });
const coverage = opts => I.buildProposal({ ...opts, coverage: true });
const objectives = ['C3', 'C4', 'CAM'].map(x => 'Photosynthesis in ' + x + ' plants');
const file = (name, topics) => ({ name, lines: topics.map(t => ({ t, h: 2 })) });
t('coverage: keep distinct qualifiers in typed topics, headings and repeated evidence', () => {
  const sources = Array.from({length: 6}, (_, i) => file('Guide ' + i, objectives));
  const p = coverage({ course: 'Biology', typed: objectives, sources });
  assert.deepStrictEqual(names(p.items.filter(i => i.include)), objectives);
  assert.deepStrictEqual(p.items[1].from.map(f => f.src), sources.map(f => f.name));
  assert.deepStrictEqual(names(coverage({ course: 'Biology', sources }).items.filter(i => i.include)), objectives);
});
t('coverage: the original heading cap is reversible and overflow is visible', () => {
  const topics = Array.from({length: 401}, (_, i) => 'Zorvian belmora vesk ' + i);
  const input = { sources: [file('Outline', topics)] };
  const p = coverage(input);
  assert.deepStrictEqual(names(p.items), topics.slice(0, 400));
  assert.match(p.warnings.join(' '), /1 heading/);
  assert.equal(I.buildProposal(input).items.length, 40);
});
t('coverage: warn about clipped input and retain ambiguous choices', () => {
  const p = coverage({ typed: ['I think my teacher said something unfamiliar'], sources: [file('Long', ['a'.repeat(400)])] });
  assert.match(p.warnings.join(' '), /Long reached a reading limit/);
  assert.ok(p.items.some(i => i.status === 'unclear' && !i.include));
});
t('coverage: count a split topic once at its last date, separating completed and missing', () => {
  const schedule = { '2026-12-01': [{topic:'A',type:'Watch',savedVideo:'x'}, {topic:'B'}],
    '2026-12-03': [{type:'Vocab',topic:'Vocab: A'}, {topic:'C'}] };
  const before = JSON.stringify(schedule);
  assert.deepStrictEqual(I.compareSchedule(['A','B','C','D'],schedule,'2026-12-02',t => t === 'C'),
    {completed:['C'],planned:['B'],late:['A'],missed:[],unplaced:['D'],videos:1});
  assert.equal(JSON.stringify(schedule),before);
});
t('coverage: unfinished past work and malformed blocks never inflate planned counts', () => {
  const c = I.compareSchedule(['A','B'], { '2026-01-01': [{topic:'A'},{type:'Vocab'},null], '2026-01-02':null }, '2026-01-20', () => false, '2026-01-03');
  assert.deepStrictEqual(c.missed,['A']); assert.deepStrictEqual(c.unplaced,['B']); assert.equal(c.planned.length,0);
});
t('coverage: retain single letters and non-Latin titles, including pending entries', () => {
  const typed = ['C','R','\u5149\u5408\u4f5c\u7528','Mitosis'];
  assert.deepStrictEqual(coverage({typed}).items.filter(i => i.origin === 'typed').map(i => i.orig), typed);
});
t('coverage: body evidence does not duplicate a specific objective in new or edited plans', () => {
  const name = objectives[1], sources = [{name:'Notes',lines:L(['Photosynthesis occurs during the day. Photosynthesis is important.'])}];
  for (const opts of [{typed:[name]}, {existing:[{name}]}]) {
    const p = coverage({...opts,course:'Biology',sources});
    assert.deepStrictEqual(names(p.items.filter(i=>i.include)), [name]);
    assert.equal(p.items[0].from.length, 0);
    assert.ok(p.items.some(i=>!i.include && i.name==='Photosynthesis' && i.from.some(f=>f.src==='Notes')));
  }
});
t('coverage: matching material cannot silently resolve a broad decision', () => {
  const p = coverage({typed:['Calculus'],sources:[file('Notes',['Calculus'])]});
  assert.equal(p.items.filter(i=>i.name==='Calculus').length,1);
  assert.equal(p.items[0].status,'broad');
});
t('coverage: repeated page headers are reviewable without adding workload', () => {
  const p = coverage({sources:[file('Notes',Array(20).fill('Zorvian belmora'))]});
  assert.equal(p.items.length,1); assert.equal(p.items[0].include,false); assert.equal(p.items[0].from.length,20);
});
t('coverage: running headers yield to real headings and prose in either order', () => {
  const header = file('Headers',Array(10).fill('Mitosis'));
  for (const evidence of [file('Guide',['Mitosis']), {name:'Text',lines:L(['Mitosis is important.'])}]) {
    for (const sources of [[evidence,header],[header,evidence]]) {
      const p = coverage({sources,course:'Biology'});
      assert.deepStrictEqual(names(p.items.filter(i=>i.include)), ['Mitosis']);
    }
  }
});
t('coverage: a C3 heading never credits C4 or CAM', () => {
  const p = coverage({course:'Biology', typed:objectives, sources:[file('Guide',[objectives[0]])]});
  assert.deepStrictEqual(p.items.filter(i=>i.include).map(i=>i.from.length),[1,0,0]);
});
t('coverage: a repeated header plus prose stays optional alongside a specific objective', () => {
  const source = file('Header',Array(5).fill('Photosynthesis'));
  source.lines.push({t:'Photosynthesis occurs during the day.',h:0});
  const guide = file('Guide',[objectives[1]]);
  for (const input of [{typed:[objectives[1]],sources:[source]}, {sources:[source,guide]}, {sources:[guide,source]}]) {
    const p = coverage({course:'Biology',...input});
    assert.deepStrictEqual(names(p.items.filter(i=>i.include)),[objectives[1]]);
    assert.ok(p.items.some(i=>i.name==='Photosynthesis' && !i.include));
  }
});
t('coverage: aliases and matches past the quote limit never auto-add a repeated header', () => {
  for (const text of ['The Calvin cycle fixes carbon dioxide in the stroma.', 'In the study '.repeat(16) + 'photosynthesis occurs.']) {
    const source = file('Header', Array(5).fill('Photosynthesis'));
    source.lines.push({t:text,h:0});
    const p = coverage({course:'Biology',typed:[objectives[1]],sources:[source]});
    assert.deepStrictEqual(names(p.items.filter(i=>i.include)),[objectives[1]]);
    assert.ok(p.items.some(i=>i.name==='Photosynthesis' && !i.include));
  }
});
t('coverage: compound running headers cannot suppress independent body topics or quotes', () => {
  const h = file('Header',Array(5).fill('Mitosis and meiosis'));
  const text = 'Meiosis produces four haploid cells. Meiosis has two rounds.';
  const body = {name:'Notes',lines:L([text])};
  for (const sources of [[body],[h,body],[body,h],[{name:'Combined',lines:h.lines.concat(body.lines)}]]) {
    const p = coverage({course:'Biology',typed:['Mitosis in onion root tips'],sources});
    const row = p.items.find(i=>i.name==='Meiosis');
    assert.ok(row && row.include && row.from.some(f=>f.quote===text));
    assert.ok(!p.items.some(i=>i.name==='Mitosis and meiosis' && i.include));
  }
});
t('coverage: a narrower running header cannot take credit for a different example', () => {
  const header = 'Mitosis in onion root tips';
  const source = file('Study notes',Array(5).fill(header));
  source.lines.push({h:0,t:'Mitosis in human cells.'});
  const p = coverage({course:'Biology',sources:[source]});
  assert.ok(p.items.some(i=>i.include && i.from.some(f=>f.quote==='Mitosis in human cells.')));
  assert.ok(p.items.some(i=>i.name===header && !i.include && i.from.every(f=>f.quote===header)));
});
t('coverage: mixed unknown headers never replace the body topic, regardless of excerpt order', () => {
  const title = 'Meiosis and zorvian belmora';
  const header = file('Headers',Array(5).fill(title));
  const a = 'Meiosis produces four haploid cells.', b = 'Meiosis has two rounds of division.', c = title + ' is on Friday.';
  for (const lines of [[a,c],[c,a],[a,b,c],[c,a,b]]) {
    const body = {name:'Notes',lines:L(lines)};
    for (const sources of [[body,header],[header,body],[{name:'Guide',lines:header.lines.concat(body.lines)}]]) {
      const p = coverage({course:'Biology',sources});
      assert.deepStrictEqual(names(p.items.filter(i=>i.include)),['Meiosis']);
      assert.ok(p.items.some(i=>i.name==='Meiosis' && i.from.some(f=>f.quote===a)));
      assert.ok(p.items.some(i=>i.name===title && !i.include));
    }
  }
});
t('coverage: warn at the link reader line limit without lowering the file limit', () => {
  const lines = Array(20000).fill({h:0,t:'test'});
  const limited = (kind, lines) => coverage({sources:[{name:'Site',kind,lines}]}).warnings.some(x=>x.includes('Site reached a reading limit'));
  assert.ok(limited('link',lines));
  assert.ok(!limited('link',lines.slice(1)));
  assert.ok(!limited('file',lines));
});
t('coverage: filtered repeated slide titles remain reviewable with original quotes', () => {
  for (const t of ['What is meiosis?', 'Meiosis notes', 'Overview of meiosis', 'What is zorvian belmora?']) {
    const deck = {name:'Deck',lines:Array.from({length:4},()=>[{t,h:2},{t:'See the diagram on this slide.',h:0}]).flat()};
    const guide = file('Guide',['Mitosis']);
    for (const sources of [[deck],[deck,guide],[guide,deck]]) {
      const p = coverage({course:'Biology',sources});
      const row = p.items.find(i=>i.name===t);
      assert.ok(row && !row.include && row.from.length===4 && row.from.every(f=>f.quote===t));
    }
  }
});
t('coverage: repeated top-level slide titles remain available alongside subsections', () => {
  const lines = Array.from({length:4},(_,i)=>[{h:1,t:'Meiosis'},{h:2,t:'Zorvian belmora '+i}]).flat();
  const p = coverage({course:'Biology',sources:[{name:'Deck',lines}]});
  assert.ok(p.items.some(i=>i.name==='Meiosis' && !i.include && i.from.length===4));
  assert.equal(p.items.filter(i=>i.include).length,4);
});
t('coverage: optional titles survive any repeat count, even beside a narrower typed topic', () => {
  for (const phrase of ['meiosis','zorvian belmora']) {
    for (const title of ['What is '+phrase+'?', 'Overview of '+phrase, phrase+' notes']) {
      for (const n of [1,2,3,4,10]) {
        for (const typed of [[],['Meiosis in plants']]) {
          const p = coverage({course:'Biology', typed, sources:[file('Slides',Array(n).fill(title))]});
          const row = p.items.find(i=>i.name===title);
          assert.ok(row && !row.include && row.from.length===n && row.from.every(f=>f.quote===title), title+' x'+n);
        }
      }
    }
  }
});
t('coverage: filtered titles cannot crowd out real headings and skipped titles are reported', () => {
  const slides = Array.from({length:400},(_,i)=>'What is zorvian '+i+'?');
  const guide = file('Guide',['Meiosis', 'a'.repeat(125)]);
  for (const sources of [[file('Slides',slides),guide],[guide,file('Slides',slides)]]) {
    const p = coverage({course:'Biology',sources});
    assert.ok(p.items.some(i=>i.name==='Meiosis' && i.include));
    assert.match(p.warnings.join(' '),/1 heading exceeds the review limit/);
    assert.match(p.warnings.join(' '),/skipped 1 heading in Guide/);
  }
});
t('coverage: numbering never consumes a meaningful prefix', () => {
  const labels = ['IV medications','Medications','X-rays','Rays','I statements','Statements','X and Y','II. Causes','3-D models'];
  const expected = labels;
  for (const order of [labels,labels.slice().reverse()]) {
    const p = coverage({sources:[file('Outline',order)]});
    for (const title of expected) assert.ok(p.items.some(i=>i.name===title),title);
  }
});
t('coverage: numbered siblings and scientific initials retain their exact source labels', () => {
  const titles = Array.from({length:50},(_,i)=>(i+1)+'. Lab session').concat(['V. cholerae','X. laevis','I. Causes','II. Causes']);
  for (const order of [titles,titles.slice().reverse()]) {
    const p = coverage({sources:[file('Guide',order)]});
    for (const title of titles) assert.ok(p.items.some(i=>i.name===title && i.from.length===1 && i.from[0].quote===title),title);
  }
});
t('coverage: typed numbering survives batch, inline, single and repeated parsing', () => {
  const labs = Array.from({length:50},(_,i)=>(i+1)+'. Lab session');
  for (const sep of ['\n',' ', ', ', '; ']) {
    const result = I.parseList(labs.join(sep),{coverage:true});
    assert.deepStrictEqual(result,labs);
    assert.deepStrictEqual(names(coverage({typed:result}).items.filter(i=>i.include)),labs);
  }
  for (const title of ['2. Lab session','(2) Lab session','a) Lab session','V. cholerae','X. laevis']) {
    assert.deepStrictEqual(I.parseList(title,{coverage:true}),[title]);
  }
  assert.deepStrictEqual(I.parseList('1. Lab session\n2. Lab session'),['Lab session']);
});
t('coverage: years remain part of a numbered title while prefixed inline lists split', () => {
  const parse = text => I.parseList(text,{coverage:true});
  const dates = ['1. Treaty of Paris (1783) terms','3. Events of 1945. Aftermath in Japan'];
  assert.deepStrictEqual(parse(dates.join('\n')),dates);
  const list = ['1. Mitosis','2. Meiosis','3. Cytokinesis'];
  for (const prefix of ['- ', '* ', 'Unit 3: ', 'Topics: ']) {
    const got = parse(prefix+list.join(' '));
    assert.deepStrictEqual(got,prefix==='Unit 3: '?['Unit 3:',...list]:list);
    assert.deepStrictEqual(parse(got.join('\n')),got);
  }
});
t('coverage: pasted dash and arrow bullets do not become their own objectives', () => {
  for (const mark of ['\u2013','\u2014','\u2192']) {
    const text = '  '+mark+' 1. Mitosis 2. Meiosis\n'+mark+' DNA, '+mark+' RNA';
    assert.deepStrictEqual(I.parseList(text,{coverage:true}),['1. Mitosis','2. Meiosis','DNA','RNA']);
  }
});
t('coverage: standalone math and logic operators remain available as topics', () => {
  for (const line of ['+, -, *, /', '<, >, =', '\u2227, \u2228, \u2192', '->']) {
    assert.deepStrictEqual(I.parseList(line+'  ',{coverage:true}),line.split(', '));
  }
});
t('coverage: dates and optional readings stay out of weekly objectives, original lines remain cited', () => {
  const row = 'Week 3 | 9/15 | Mitosis; Meiosis | Read Chapter 4';
  const p = coverage({course:'Biology',sources:[{name:'Autumn',lines:L([row,'Week 4: Final exam'])}]});
  assert.deepStrictEqual(names(p.items.filter(i=>i.include)),['Mitosis','Meiosis']);
  assert.ok(p.items.filter(i=>i.include).every(i=>i.from[0].quote===row));
});
t('coverage: explicit exclusions stop at the next week and do not erase previously included topics', () => {
  const p = coverage({course:'Biology',sources:[{name:'Exam',lines:L([
    'Week 2: Mitosis','Not on this exam:','Meiosis','Week 3: Cell respiration','Photosynthesis (not on this exam)'
  ])}]});
  assert.deepStrictEqual(names(p.items.filter(i=>i.include)),['Mitosis','Cell respiration']);
});
t('coverage: duplicate short and full labels keep both sources without merging specific objectives', () => {
  const a = {name:'Syllabus',lines:L(['Week 1: Cell respiration','Week 2: Mitosis in plants'])};
  const b = file('Deck',['Cellular respiration','Mitosis in animals']);
  for (const sources of [[a,b],[b,a]]) {
    const selected = coverage({course:'Biology',sources}).items.filter(i=>i.include);
    assert.strictEqual(selected.length,3);
    const found = selected.find(i=>/respiration/i.test(i.name));
    assert.deepStrictEqual(found.from.map(f=>f.src).sort(),['Deck','Syllabus']);
    assert.ok(selected.some(i=>i.name==='Mitosis in plants') && selected.some(i=>i.name==='Mitosis in animals'));
  }
});
t('coverage: assignment instructions and short prose do not become new objectives', () => {
  for (const lines of [['- Submit by Friday','- Bring your notes'],['You should be ready','We will discuss it']]) {
    const p = coverage({sources:[{name:'Notice',lines:L(lines)}]});
    assert.ok(!p.items.some(i=>i.include));
  }
});
t('coverage: plain-text exclusions stop at assessment headings and warn the student', () => {
  for (const heading of ['Topics covered on this exam:', 'Topics on the final:', 'Midterm topics:', 'Exam 2 topics:', 'On this exam:']) {
    const p = coverage({course:'Biology',sources:[{name:'Handout',lines:L([
      'Not on this exam:', 'Meiosis',heading,'- Photosynthesis','- Cell respiration'
    ])}]});
    assert.deepStrictEqual(names(p.items.filter(i=>i.include)),['Photosynthesis','Cell respiration'],heading);
    assert.match(p.warnings.join(' '),/excluded in Handout/);
  }
});
t('coverage: an unformatted exclusion does not consume subsequent paragraphs', () => {
  for (const list of [['Meiosis','Mitosis'],['- Meiosis','- Mitosis'],['1. Meiosis','2. Mitosis']]) {
    const p = coverage({course:'Biology',sources:[{name:'Guide',lines:L([
      'Excluded topics:', ...list, 'We will focus on photosynthesis in the lab.'
    ])}]});
    assert.deepStrictEqual(names(p.items.filter(i=>i.include)),['Photosynthesis']);
  }
});
t('coverage: exams distinguish logistics from assessed topics with the same prefix', () => {
  const cases = [
    ['Final exam: photosynthesis and cellular respiration', ['Cellular respiration','Photosynthesis']],
    ['Midterm exam covers meiosis and DNA replication.', ['DNA structure and replication','Meiosis']],
    ['Final exam review: Photosynthesis', ['Photosynthesis']],
    ['Week 9: Final exam: Photosynthesis', ['Photosynthesis']],
    ['Final exam: December 13 at 09:00', []],
    ['Midterm exam: 25% of the course grade', []]
  ];
  for (const [line,topics] of cases) {
    const p = coverage({course:'Biology',sources:[{name:'Exam',lines:L(['Week 1: Mitosis',line])}]});
    const picks=p.items.filter(i=>i.include);
    assert.deepStrictEqual(names(picks).sort(),['Mitosis',...topics].sort(),line);
    assert.ok(picks.filter(i=>i.name!=='Mitosis').every(i=>i.from.some(f=>f.quote===line)),line);
  }
});
t('coverage: a final exam heading restarts custom bullet lists without stripping subject words', () => {
  const p = coverage({course:'Design',sources:[{name:'Final',lines:L([
    'Not on this exam:', 'Maps', 'Final exam topics:', '- Test driven development','- Final assembly'
  ])}]});
  assert.deepStrictEqual(names(p.items.filter(i=>i.include)),['Test driven development','Final assembly']);
});
t('coverage: compound or ambiguous exam titles remain reviewable with source evidence', () => {
  for (const title of ['Tactile signage and accessible paths','Time-lapse photography','Weight distribution','Bauhaus, De Stijl']) {
    for (const h of [0,2]) {
      const line = 'Final exam (Dec 13): '+title;
      const p = coverage({course:'Studio',sources:[{name:'Exam',lines:[{t:line,h}]}]});
      const match = p.items.find(i=>i.name===title);
      assert.ok(match && !match.include && match.status==='ok',title);
      assert.ok(match.from.some(f=>f.src==='Exam' && f.quote===line));
    }
  }
});
t('coverage: exam format and negations do not create assignments', () => {
  for (const text of ['online','in person','take-home','in class','multiple choice','does not include meiosis','will not cover meiosis','not including meiosis','excluding DNA replication']) {
    const p = coverage({course:'Biology',sources:[{name:'Exam',lines:L(['Final exam: '+text])}]});
    assert.ok(!p.items.some(i=>i.include),text);
  }
  const p = coverage({course:'Biology',sources:[{name:'Final',lines:L(['Final exam: Photosynthesis, not meiosis'])}]});
  assert.deepStrictEqual(names(p.items.filter(i=>i.include)),['Photosynthesis']);
});
t('coverage: exam labels alone cannot select unknown titles or negated prose', () => {
  for (const line of ['Final exam: Bring a calculator','Midterm exam: second floor','The final exam will not cover meiosis.',"The test won't include photosynthesis."]) {
    const p = coverage({course:'Biology',sources:[{name:'Notice',lines:L([line])}]});
    assert.ok(!p.items.some(i=>i.include),line);
  }
});
t('mixed assessment clauses: keep explicit inclusions with original evidence in either order', () => {
  for (const text of [
    'The final exam will not cover meiosis but will cover photosynthesis.',
    'The test covers photosynthesis, but does not include meiosis.',
    'We will include photosynthesis; we will not include meiosis.',
    'The exam won’t cover meiosis. It will cover photosynthesis.'
  ]) {
    const p = coverage({course:'Biology',sources:[{name:'Scope',lines:L([text])}]});
    const picks = p.items.filter(i=>i.include);
    assert.deepStrictEqual(names(picks),['Photosynthesis'],text);
    assert.strictEqual(picks[0].from[0].quote,text);
    assert.ok(p.warnings.some(w=>w.includes('excluded')));
  }
});
t('mixed assessment clauses: never infer inclusion from contrast alone', () => {
  for (const text of [
    'The final exam will not cover meiosis or photosynthesis.',
    'We will not cover meiosis but might discuss photosynthesis.',
    'We will not cover meiosis but will not cover photosynthesis either.',
    'We will not cover meiosis but will cover neither photosynthesis nor mitosis.'
  ]) {
    const p = coverage({course:'Biology',sources:[{name:'Scope',lines:L([text])}]});
    assert.deepStrictEqual(names(p.items.filter(i=>i.include)),[],text);
  }
});
for (const [text, expected] of [
  ['The exam will not cover meiosis but will cover no photosynthesis.', []],
  ['The exam will not cover meiosis. It will cover everything other than photosynthesis.', []],
  ['The exam will not cover meiosis but will cover photosynthesis instead of mitosis.', []],
  ['The exam will not cover meiosis but will cover photosynthesis only if we finish the unit.', []],
  ['Meiosis will not be covered but photosynthesis will be covered.', ['Photosynthesis']],
  ['Photosynthesis will be covered but meiosis will not be covered.', ['Photosynthesis']],
  ['Meiosis is not covered but photosynthesis is covered.', ['Photosynthesis']],
  ['Meiosis will not be tested but photosynthesis will be tested if time permits.', []],
  ['Photosynthesis and meiosis will be included, but mitosis will not be included.', ['Photosynthesis','Meiosis']]
]) {
  t('mixed assessment scope: ' + text, () => {
    const p = coverage({course:'Biology',sources:[{name:'Scope',lines:L([text])}]});
    const selected = p.items.filter(i=>i.include);
    assert.deepStrictEqual(names(selected).sort(), expected.slice().sort());
    for (const item of selected) assert.strictEqual(item.from[0].quote, text);
    assert.ok(p.warnings.some(w=>w.includes('excluded')));
  });
}
t('mixed scope keeps an exact finance topic even when it contains the word time', () => {
  require('../catalog/business.js');
  const text = 'We will not cover bonds but will cover time value of money.';
  const p = coverage({course:'Finance',sources:[{name:'Scope',lines:L([text])}]});
  assert.deepStrictEqual(names(p.items.filter(i=>i.include)), ['Time value of money']);
});
t('mixed scope keeps one catalog item and the original quote for an alias', () => {
  const text = 'We will not cover meiosis but will cover cell respiration.';
  const p = coverage({course:'Biology',sources:[{name:'Scope',lines:L([text])}]});
  assert.deepStrictEqual(names(p.items.filter(i=>i.include)), ['Cellular respiration']);
  const cited = p.items.filter(i=>i.from.some(f=>f.quote===text));
  assert.deepStrictEqual(names(cited), ['Cellular respiration']);
});
t('contracted exclusions cannot vote for a topic', () => {
  for (const negative of ["won't cover","don't include","didn't test","shouldn't cover","can't test","wasn't covered","weren't included","aren't tested"]) {
    const subject = /ed$/.test(negative) ? 'Meiosis ' + negative : 'We ' + negative + ' meiosis';
    const text = subject + ' but photosynthesis will be covered.';
    const p = coverage({course:'Biology',sources:[{name:'Scope',lines:L([text])}]});
    assert.deepStrictEqual(names(p.items.filter(i=>i.include)), ['Photosynthesis'],text);
  }
});
t('judge the entire scope before accepting a positive clause', () => {
  for (const text of [
    'Meiosis will not be covered. Photosynthesis will be covered, but only if time permits.',
    'The exam will cover photosynthesis but not on this test; it will not cover meiosis.',
    'All topics but photosynthesis will be covered. Meiosis will not be tested.',
    'All topics but photosynthesis will be covered.',
    'The exam will not cover photosynthesis but will cover photosynthesis.',
    'The exam covers photosynthesis but photosynthesis is not included.',
    'Photosynthesis will not be covered but the exam covers photosynthesis.',
    'The test will cover photosynthesis but not on this test.',
    'Meiosis will not be covered. Photosynthesis will be covered; only if time permits.',
    'The exam will not cover meiosis. It covers photosynthesis. Unless we run out of time.',
    'The exam will cover photosynthesis only if time permits.',
    'The exam will cover no photosynthesis.',
    'Office hours will not cover meiosis but will cover mitosis.',
    'Homework 3 does not include meiosis. It covers mitosis.',
    'The exam never covers photosynthesis.',
    'The exam cannot cover photosynthesis.',
    'The exam excludes photosynthesis.'
  ]) {
    const p = coverage({course:'Biology',sources:[{name:'Scope',lines:L([text])}]});
    assert.deepStrictEqual(names(p.items.filter(i=>i.include)),[],text);
  }
});
t('each explicit clause needs a predicate, including conjunctions and passive exam labels', () => {
  for (const text of [
    'The exam covers photosynthesis and does not cover meiosis.',
    'The exam does not cover meiosis and covers photosynthesis.',
    'Meiosis will not be covered while photosynthesis will be covered on the exam.',
    'Photosynthesis will be covered whereas meiosis will not be covered.',
    'The exam excludes meiosis but covers photosynthesis.',
    'The exam never covers meiosis but covers photosynthesis.',
    'The exam cannot cover meiosis but will cover photosynthesis.',
    'The exam will not cover meiosis but will cover photosynthesis; it will cover photosynthesis.'
  ]) {
    const p = coverage({course:'Biology',sources:[{name:'Scope',lines:L([text])}]});
    const picks = p.items.filter(i=>i.include);
    assert.deepStrictEqual(names(picks),['Photosynthesis'],text);
    assert.strictEqual(picks[0].from[0].quote,text);
    assert.ok(p.warnings.some(w=>w.includes('excluded')));
  }
});
t('a long mixed scope quotes the included topic within the existing evidence limit', () => {
  const text = 'The exam will not cover ' + 'advanced topics, '.repeat(8) + 'but will cover photosynthesis.';
  const p = coverage({course:'Biology',sources:[{name:'Scope',lines:L([text])}]});
  const quote = p.items.find(i=>i.include).from[0].quote;
  assert.ok(quote.includes('will cover photosynthesis') && text.includes(quote) && quote.length<=140);
});
t('short negatives cannot select an omitted topic or contradict its alias', () => {
  for (const [text,expected] of [
    ['The exam covers photosynthesis but not meiosis.', ['Photosynthesis']],
    ['The exam covers photosynthesis, not meiosis.', ['Photosynthesis']],
    ['The exam will cover photosynthesis but not mitosis or meiosis.', ['Photosynthesis']],
    ['The exam will cover photosynthesis but never meiosis.', ['Photosynthesis']],
    ['The exam covers photosynthesis, not on this test.', []],
    ['The exam does not actually cover photosynthesis.', []],
    ['The exam will not cover cellular respiration but will cover cell respiration.', []],
    ['The exam will not cover cell respiration but will cover cellular respiration.', []]
  ]) {
    const p = coverage({course:'Biology',sources:[{name:'Scope',lines:L([text])}]});
    assert.deepStrictEqual(names(p.items.filter(i=>i.include)),expected,text);
    assert.ok(p.warnings.some(w=>w.includes('excluded')));
  }
});
t('long original quotes survive rebuilt conjunctions and spaces', () => {
  const text = 'The exam excludes ' + 'other units, '.repeat(13) + 'but covers photosynthesis   AND   meiosis.';
  const selected = scopeCase(text).items.filter(i=>i.include);
  assert.deepStrictEqual(names(selected).sort(),['Meiosis','Photosynthesis']);
  for (const i of selected) {
    const quote = i.from[0].quote;
    assert.ok(quote.length<=140 && text.includes(quote) && quote.toLowerCase().includes(i.name.toLowerCase()));
  }
});
t('a separate negative predicate after and cannot erase the affirmative', () => {
  const p = scopeCase("The exam covers photosynthesis and meiosis isn't on it.");
  assert.deepStrictEqual(names(p.items.filter(i=>i.include)),['Photosynthesis']);
});
t('a qualification without a topic cannot confirm the preceding clause', () => {
  const p = scopeCase('The exam covers photosynthesis but not always.');
  assert.ok(!p.items.some(i=>i.include));
  assert.ok(names(p.items).includes('Photosynthesis'));
});
for (const [row, topics] of [
  ['Campus wayfinding; Tactile signage; quiz Friday',['Campus wayfinding','Tactile signage']],
  ['Pedestrian desire lines; midterm review',['Pedestrian desire lines']],
  ['Confidence intervals; quiz on regression',['Confidence intervals']],
  ['Photosynthesis; quiz Friday',['Photosynthesis']],
  ...['How the skin covers and protects the body','How zoning covers mixed use',
    'Materials tested in the studio','Chi-square test (not exact test)',
    'Covered call strategy','Covered interest parity','Cross-examination',
    'Physical examination of the abdomen','Quiz strategies'].map(t=>[t,[t]])
]) t('retain weekly titles: '+row, () => {
  const p = scopeCase('Week 3: '+row,'Urban design');
  if (row.includes(';')) assert.deepStrictEqual(names(p.items.filter(i=>i.include)),topics);
  else assert.ok(names(p.items).includes(row));
  assert.doesNotMatch(p.warnings.join(' '),/excluded/);
});
for (const text of [
  'The midterm will cover photosynthesis but not meiosis.',
  'The final includes photosynthesis but not meiosis.',
  'Photosynthesis will be on the exam but meiosis will not.',
  'You will be tested on photosynthesis but not on meiosis.',
  'The midterm covers photosynthesis.',
  'The exam covers photosynthesis. Bring a pencil.',
  'Topics covered: photosynthesis',
  'This course covers photosynthesis.'
]) t('affirmative scope: '+text, () => {
  assert.deepStrictEqual(names(scopeCase(text).items.filter(i=>i.include)),['Photosynthesis']);
});
t('review uncertain material separately from an explicit exclusion', () => {
  const p = scopeCase('We will not cover meiosis but might discuss photosynthesis.');
  assert.ok(names(p.items).includes('Photosynthesis') && !names(p.items).includes('Meiosis'));
});
t('topic names containing negative words stay reviewable', () => {
  for (const title of ['not-for-profit accounting','skip lists and hash tables','Relief printing']) {
    const p = scopeCase('Final exam: '+title,'Studio');
    assert.ok(p.items.some(i=>!i.include && i.name===title));
    assert.doesNotMatch(p.warnings.join(' '),/excluded/);
  }
});
t('explicit study exclusions are not evidence', () => {
  for (const text of ["Don't study photosynthesis.",'You can skip photosynthesis.','We are skipping photosynthesis this term.']) {
    assert.ok(!scopeCase(text).items.some(i=>i.include));
  }
});
t('multi-topic statements keep all confirmed matches despite supply reminders', () => {
  for (const text of ['The exam covers photosynthesis and mitosis. Bring a pencil.',
    'Topics covered: photosynthesis, mitosis','This course covers photosynthesis, mitosis and meiosis.']) {
    const p = scopeCase(text);
    const expected = ['Mitosis and the cell cycle','Photosynthesis'];
    if (text.includes('meiosis')) expected.unshift('Meiosis');
    assert.deepStrictEqual(names(p.items.filter(i=>i.include)).sort(),expected);
    assert.strictEqual(p.warnings.length,0);
  }
});
t('a date after not on qualifies the exam, not another topic', () => {
  assert.ok(!scopeCase('The exam covers photosynthesis but not on Friday.').items.some(i=>i.include));
});
function scopeCase(text, course='Biology') {
  return coverage({course,sources:[{name:'Scope',lines:L([text])}]});
}
for (const text of [
  "The exam will cover mitosis but photosynthesis won't be on it.",
  "Meiosis was excluded but photosynthesis will be covered.",
  "The exam omits photosynthesis but covers mitosis.",
  "The exam skips photosynthesis but covers mitosis.",
  "The exam leaves out photosynthesis but covers mitosis.",
  "The exam covers mitosis and will probably cover photosynthesis.",
  "The exam covers mitosis, and photosynthesis when time permits.",
  "The quiz covers mitosis and could include photosynthesis.",
  "Final exam: mitosis and possibly photosynthesis"
]) t('check uncertain scope: '+text, () => {
  const p = scopeCase(text);
  const risk = text.startsWith('Meiosis') ? 'Meiosis' : 'Photosynthesis';
  assert.ok(!names(p.items.filter(i=>i.include)).includes(risk));
  assert.ok(p.warnings.length);
  if (/probably|permits|could|possibly/.test(text)) assert.ok(names(p.items).includes(risk));
});
for (const text of [
  "Week 4 | Photosynthesis | Test 1, no class Friday",
  "Exam 1 covers photosynthesis and meiosis. No calculators.",
  "The exam covers photosynthesis (ch. 4) but not meiosis.",
  "The exam covers photosynthesis but not the lab practical."
]) t('retain positive evidence: '+text, () => {
  const p = scopeCase(text);
  const expected = text.includes('and meiosis') ? ['Meiosis','Photosynthesis'] : ['Photosynthesis'];
  assert.deepStrictEqual(names(p.items.filter(i=>i.include)).sort(),expected);
  if (!text.includes('but not')) assert.doesNotMatch(p.warnings.join(' '),/excluded/);
});
for (const text of [
  "Week 7: Hypothesis tests (no calculator)",
  "Week 5: Regression (includes diagnostics, not residual plots)",
  "Tests of independence if counts are small",
  "Week 2: Hypothesis tests without calculators",
  "Week 6: Statistical tests if samples are small",
  "Use the ratio test if the series has factorials."
]) t('ordinary teaching content: '+text, () => {
  const p = scopeCase(text,text.startsWith('Use')?'Calculus':'Statistics');
  assert.doesNotMatch(p.warnings.join(' '),/excluded/);
  if (!text.startsWith('Use')) assert.ok(p.items.some(i=>i.name===text.replace(/^Week \d+: /,'')));
});
for (const text of [
  'Photosynthesis will be covered, meiosis will not be covered.',
  'Meiosis will not be covered, photosynthesis will be covered.',
  'Photosynthesis is on the final, mitosis is not.',
  'The exam covers photosynthesis, although meiosis is not included.',
  'Final exam: photosynthesis (not meiosis)',
  'Not covered: meiosis. Photosynthesis is included.',
  'Not on the exam: meiosis, but photosynthesis is included.',
  'Excluded topics: meiosis; included topics: photosynthesis.',
  'Do not study meiosis but the exam covers photosynthesis.',
  'The exam covers photosynthesis but not chapter 7.',
  'Only photosynthesis will be covered, not meiosis.',
  'Photosynthesis is included on the final but meiosis is excluded.',
  'Not included: meiosis. Included: photosynthesis.',
  'Exam: photosynthesis - not meiosis',
  'The exam covers photosynthesis except meiosis.',
  'You should study photosynthesis but not meiosis.',
  'The exam covers photosynthesis. Homework 3 is due Friday.',
  'The exam covers kinematics, momentum will not be covered.'
]) t('separate assessment clauses: '+text, () => {
  const physics = text.includes('kinematics');
  const p = scopeCase(text, physics ? 'Physics' : 'Biology');
  const picks = p.items.filter(i=>i.include);
  assert.deepStrictEqual(names(picks),[physics ? 'Kinematics' : 'Photosynthesis']);
  assert.strictEqual(picks[0].from[0].quote,text);
});
for (const text of [
  'Topics not covered: photosynthesis, meiosis', 'Topics not included: photosynthesis',
  'Not covered: photosynthesis', 'Not tested: photosynthesis', 'Photosynthesis (not covered)',
  'Photosynthesis - excluded', 'Photosynthesis not on the final', 'Topics not covered: momentum'
]) t('negative labels: '+text, () => {
  const p = scopeCase(text,text.includes('momentum') ? 'Physics' : 'Biology');
  assert.ok(!p.items.some(i=>i.include));
  assert.match(p.warnings.join(' '),/excluded/);
});
t('a positive list heading ends an exclusion', () => {
  const p = coverage({course:'Biology',sources:[{name:'Exam',lines:L([
    'Topics not covered:', '- Meiosis', 'Topics covered:', '- Photosynthesis'
  ])}]});
  assert.ok(!names(p.items).some(n=>/meiosis|topics covered/i.test(n)));
  assert.deepStrictEqual(names(p.items.filter(i=>i.include)),['Photosynthesis']);
});
for (const text of ['What we test in a null hypothesis','Students will run a t test','Costs are included in pricing',
  'Gaussian elimination','Sampling without replacement','Hypothesis test on a population mean']) {
  t('weekly title without assessment scope: '+text, () => {
    const p = scopeCase('Week 4: '+text,'Statistics');
    assert.ok(p.items.some(i=>i.name===text));
    assert.strictEqual(p.warnings.length,0);
  });
}
for (const text of [
  'Midterm: photosynthesis, not meiosis','Midterm: photosynthesis (not meiosis)',
  'Final: no meiosis','Midterm 1: everything except photosynthesis',
  'Midterm: mitosis and possibly photosynthesis','Midterm: kinematics (not momentum)',
  'Midterm: chain rule (not optimization)','The exam covers the chain rule but not integrals.',
  'You are responsible for meiosis but not photosynthesis.'
]) t('assessment introductions: '+text, () => {
  const course = text.includes('kinematics') ? 'Physics' : text.includes('chain rule') ? 'Calculus' : 'Biology';
  const actual = names(scopeCase(text,course).items.filter(i=>i.include));
  if (text.includes('possibly')) assert.ok(!actual.includes('Photosynthesis'));
  else assert.deepStrictEqual(actual, text.includes('no meiosis') || text.includes('except') ? [] :
    [course==='Physics' ? 'Kinematics' : course==='Calculus' ? 'Chain rule' : text.startsWith('You') ? 'Meiosis' : 'Photosynthesis']);
});
for (const text of [
  'You are not responsible for photosynthesis.', 'You will not be asked about photosynthesis.',
  "You don't need to know photosynthesis.", 'No need to study photosynthesis.',
  'Omit photosynthesis.', 'Photosynthesis will be skipped.', 'Ignore photosynthesis.',
  'Everything except photosynthesis.', 'Photosynthesis is optional.', 'Possibly photosynthesis.'
]) t('non-affirmative study instruction: '+text, () => {
  const p = scopeCase(text);
  assert.ok(!p.items.some(i=>i.include) && p.warnings.length);
});
for (const text of ['People excluded from the vote','Territories not included in the treaty',
  'Variables omitted from the model','Land excluded from development']) {
  t('ambiguous weekly title: '+text, () => {
    const p = scopeCase('Week 3: '+text,'History');
    assert.ok(p.items.some(i=>i.name===text));
    assert.doesNotMatch(p.warnings.join(' '),/excluded/);
  });
}
for (const text of ['Not on the exam (extra reading and labs):','Not on the exam (reading, labs)',
  'Topics not covered on this exam:', 'Not on the exam','Excluded from the final:', 'Not covered this semester:', 'Omitted material']) {
  t('exclusion heading: '+text, () => {
    for (const h of [0,2]) {
      const p = coverage({course:'Biology',sources:[{name:'Exam',lines:L([{t:text,h},'- Meiosis','Topics covered:', '- Photosynthesis'])}]});
      assert.deepStrictEqual(names(p.items.filter(i=>i.include)),['Photosynthesis']);
    }
  });
}
t('keep complete compound names inside a list', () => {
  const p = scopeCase('The exam covers photosynthesis and mitosis and the cell cycle.');
  assert.deepStrictEqual(names(p.items.filter(i=>i.include)).sort(),['Mitosis and the cell cycle','Photosynthesis']);
});
t('offer an unknown affirmative title when a separate clause excludes something else', () => {
  const p = scopeCase('The final covers correlation but not regression.','Statistics');
  assert.ok(p.items.some(i=>i.name.toLowerCase()==='correlation' && !i.include));
});
for (const text of [
  'The exam covers photosynthesis but not the Calvin cycle.',
  'The final exam will not cover the Calvin cycle but will cover photosynthesis.',
  'Final exam: photosynthesis (not the Calvin cycle)',
  'The exam covers mitosis but not cytokinesis.',
  'The exam covers photosynthesis and cellular respiration but not the Krebs cycle.',
  'Final exam: photosynthesis, meiosis (not mitosis)',
  'Final exam: photosynthesis and meiosis (excluding mitosis)',
  'The exam covers photosynthesis, meiosis (except mitosis)',
  'Covered: photosynthesis. Not covered: meiosis.',
  'Expect questions on photosynthesis but none on meiosis.'
]) t('separate a related exception: '+text, () => {
  const p = scopeCase(text);
  const expected = text.includes('cytokinesis') ? ['Mitosis and the cell cycle'] : ['Photosynthesis'];
  if (text.includes('cellular respiration')) expected.push('Cellular respiration');
  if (text.includes('meiosis (')) expected.push('Meiosis');
  assert.deepStrictEqual(names(p.items.filter(i=>i.include)).sort(),expected.sort());
});
for (const text of ['Nothing on meiosis.', 'There will be zero questions on meiosis.', 'Everything besides meiosis.',
  'Meiosis is postponed until next term.', 'Leave meiosis out.', 'Week 8 | Meiosis | Not on the exam',
  'Week 8 | Meiosis | not tested', 'Week 8 | Meiosis | Excluded from exam', 'Week 8 | Meiosis | Skip']) {
  t('no automatic pick: '+text, () => {
    const p = scopeCase(text);
    assert.ok(!p.items.some(i=>i.include) && p.warnings.length);
  });
}
t('negative sentence heading governs the list below it', () => {
  const p = coverage({course:'Biology',sources:[{name:'Exam',lines:L([
    'The final exam will not cover:', '- Meiosis', 'Topics covered:', '- Photosynthesis'
  ])}]});
  assert.deepStrictEqual(names(p.items.filter(i=>i.include)),['Photosynthesis']);
});
t('contradictory evidence stays reviewable', () => {
  const p = scopeCase('The exam will cover cell respiration but will not cover cellular respiration.');
  assert.ok(p.items.some(i=>i.name==='Cellular respiration' && !i.include));
});
for (const text of [
  'The exam covers photosynthesis (no meiosis).',
  'The exam covers photosynthesis (meiosis excluded).',
  'Final exam: photosynthesis, mitosis, cellular respiration (meiosis not tested)',
  'The final covers photosynthesis and mitosis (meiosis not included).',
  'The exam does not cover photosynthesis or meiosis, only mitosis.',
  "The exam won't include meiosis, just photosynthesis.",
  'Meiosis is not on the exam, only photosynthesis is.',
  'The exam covers not only photosynthesis but also meiosis.',
  "The exam covers photosynthesis (you won't need a calculator)."
]) t('keep explicit alternatives: '+text, () => {
  const p=scopeCase(text), expected=[];
  if (!text.includes('only mitosis')) expected.push('Photosynthesis');
  if (text.includes('mitosis')) expected.push('Mitosis and the cell cycle');
  if (text.includes('respiration')) expected.push('Cellular respiration');
  if (text.includes('also')) expected.push('Meiosis');
  assert.deepStrictEqual(names(p.items.filter(i=>i.include)).sort(),expected.sort());
});
for (const text of ['Meiosis is off the syllabus.', 'Meiosis has been taken off the syllabus.', 'Forget about meiosis.', 'Everything from unit 3 minus meiosis.',
  'We ran out of time for meiosis.', 'Meiosis material has been pushed to the next unit.',
  'Week 12 | Meiosis | covered after the final']) t('no positive evidence: '+text, () => {
  const p = scopeCase(text);
  assert.ok(!p.items.some(i=>i.include) && p.warnings.length);
});
for (const note of ['Last day to drop','Drop deadline Friday','Quiz 2 cancelled','Office hours cancelled','No quiz','Lab not required','Review for next exam','Reading due after class','Project proposal due after spring break','Optional lab','Quiz after lecture',"Read ch. 3 if you haven't",'Homework not due','Lab report after break','Late work not accepted','Quiz 1 | Not graded','Lab: do not bring food',
  'Do problems 1-9, skip 7',"Don't forget the lab",'Not cumulative']) {
  t('administrative note: '+note, () => {
    const p=scopeCase('Week 6 | Photosynthesis | '+note);
    assert.deepStrictEqual(names(p.items.filter(i=>i.include)),['Photosynthesis']);
  });
}
for (const label of ['Topics that may be covered:', 'Topics you may be asked about:', 'Optional topics:']) {
  t('uncertain section: '+label, () => {
    const p=coverage({course:'Biology',sources:[{name:'Exam',lines:L([label,'- Meiosis','Topics covered:', '- Photosynthesis'])}]});
    assert.ok(p.items.some(i=>i.name==='Meiosis' && !i.include));
    assert.deepStrictEqual(names(p.items.filter(i=>i.include)),['Photosynthesis']);
  });
}
for (const text of ['Final exam: Room 204, 2:00pm','Midterm exam: Monday in room 204, closed book, 30% of grade',
  'Final exam: Thursday 2pm, room B12, closed book']) {
  t('exam logistics only: '+text, () => {
    const p=scopeCase(text);
    assert.strictEqual(p.items.length,0);
    assert.strictEqual(p.warnings.length,0);
  });
}
for (const text of [
  'The exam covers photosynthesis and mitosis excluding meiosis and DNA replication.',
  'Final exam - photosynthesis and mitosis - excludes meiosis',
  'The exam covers photosynthesis and mitosis / not meiosis',
  'Exam 2 (photosynthesis and mitosis)',
  'The exam covers photosynthesis and mitosis (but not meiosis).',
  'The exam covers mitosis and photosynthesis without meiosis.',
  'The exam covers photosynthesis and mitosis except for meiosis and DNA replication.'
]) t('preserve full exam list: '+text,()=>{
  assert.deepStrictEqual(names(scopeCase(text).items.filter(i=>i.include)).sort(),['Mitosis and the cell cycle','Photosynthesis']);
});
for (const note of ['if time permits','time permitting','tentative','moved to next semester','will be covered next semester','pushed to next week','cancelled','removed from syllabus','no longer on the exam','dropped','not on the exam','not tested','excluded from the final','will not be on the final','skip','optional','next exam']) {
  for (const sep of ['; ',' | ']) t('weekly scope: '+sep+note,()=>{
    const p=scopeCase('Week 8: Meiosis'+sep+note);
    assert.ok(!p.items.some(i=>i.include) && p.warnings.length);
  });
}
for (const text of ['Meiosis will be covered on a later exam.', 'Meiosis was on the last exam.']) {
  t('different exam: '+text,()=>assert.ok(!scopeCase(text).items.some(i=>i.include)));
}
for (const text of ['Do not forget to study the following:', 'Topics you should never skip:', 'Be sure not to miss these topics:']) {
  t('affirmative reminder: '+text,()=>{
    const p=coverage({course:'Biology',sources:[{name:'Exam',lines:L([text,'- Meiosis','- Photosynthesis'])}]});
    assert.ok(['Meiosis','Photosynthesis'].every(n=>names(p.items).includes(n)));
    assert.doesNotMatch(p.warnings.join(' '),/excluded/);
  });
}
for(const [course,text,expected] of [
 ['Biology','Meiosis is not covered; photosynthesis is.',['Photosynthesis']],
 ['Biology','The exam covers both photosynthesis and mitosis but not meiosis.',['Photosynthesis','Mitosis and the cell cycle']],
 ['Biology','The exam covers mitosis but not plant hormones.',['Mitosis and the cell cycle']],
 ['Calculus','Exam 1 covers limits and continuity, excluding epsilon-delta proofs.',['Limits','Continuity']],
 ['Calculus','The exam covers the chain rule, not proofs.',['Chain rule']],
 ['Chemistry','Midterm: stoichiometry, gas laws, thermochemistry',['Moles and stoichiometry','Gas laws','Thermochemistry']],
 ['Biology','Exam 1 covers mitosis and cell membranes.',['Mitosis and the cell cycle','Membrane transport']],
 ['Biology','Exam 1 does not cover meiosis but covers cell membranes.',['Membrane transport']],
 ['Algebra','The exam covers proportions.',['Ratios and proportions']],
 ['Biology','The exam covers mitosis. Photosynthesis will be on the next exam.',['Mitosis and the cell cycle']],
 ['Biology','Midterm: mitosis; final: photosynthesis',['Mitosis and the cell cycle','Photosynthesis']],
 ['Biology','The next exam covers photosynthesis.',['Photosynthesis']]
]) t('independent exam evidence: '+text,()=>{
  assert.deepStrictEqual(names(scopeCase(text,course).items.filter(i=>i.include)).sort(),expected.sort());
});
for (const text of [
 'The exam will focus on photosynthesis and will not cover meiosis.',
 'The exam will not cover meiosis and will focus on photosynthesis.',
 "The exam is about photosynthesis and won't cover meiosis.",
 'The exam will assess photosynthesis and will not assess meiosis.',
 'Photosynthesis will appear on the exam and meiosis will not.',
 'The exam will ask about photosynthesis and will not cover meiosis.',
 'Photosynthesis will be assessed but meiosis will not.'
]) t('alternative scope predicate: '+text,()=>assert.deepStrictEqual(names(scopeCase(text).items.filter(i=>i.include)),['Photosynthesis']));
for(const [course,text] of [['Biology',"Mendel's laws"],['Physics',"Newton's laws"],['Biology','DNA structure'],['Chemistry','limiting reactants']]) {
 t('subject alias: '+text,()=>assert.ok(scopeCase('The exam covers '+text+'.',course).items.some(i=>i.include)));
}
for(const text of ['Meiosis is non-examinable.','Meiosis is background reading only.', 'The exam covers meiosis, not finalized.', 'The exam covers meiosis, not likely.']) {
 t('no firm scope: '+text,()=>assert.ok(!scopeCase(text).items.some(i=>i.include)));
}
t('excluded noun outside the Statistics catalog',()=>{
  require('../catalog/math.js');
  const p=scopeCase('The exam covers confidence intervals but not regression.','Statistics');
  assert.deepStrictEqual(names(p.items.filter(i=>i.include)),['Confidence intervals']);
});
// Match the production catalog order for scope collisions.
for(const [,src] of require('fs').readFileSync(require('path').join(__dirname,'../index.html'),'utf8').matchAll(/src="(catalog\/[^"]+\.js)"/g)) require('../'+src);
for(const text of ['The exam will not cover chi-square tests but will cover t tests.', 'The exam covers t tests but not ANOVA.', 'The exam covers the normal distribution.']) {
 t('retain named methods: '+text,()=>assert.ok(scopeCase(text,'Statistics').items.some(i=>/t tests|normal distribution/i.test(i.name))));
}
{
  const row = (name, unit, status) => ({ name, unit, status: status || 'included', quote: name, src: 'calc.pdf' });
  const ai = [row('Strategy for integration', 'Chapter 7: Integration'), row('Approximate integration', 'Chapter 7: Integration'), row('Volumes', 'Chapter 6: Volumes'), row('Strategy for testing series', 'Chapter 11: Series'), row('Power series', 'Chapter 11: Series', 'uncertain'), row('Polar coordinates', 'Chapter 10: Polar')];
  const make = more => I.buildProposal({ ai, coverage: true, typed: [], goal: '', course: '', subject: '', planName: 'Plan', sources: [{ name: 'calc.pdf', kind: 'file', lines: L(['MAC 2312 Calculus II syllabus', 'Volumes']) }], ...more });
  const mods = (p, o) => I.arrange(p.items.filter(i => i.include || i.origin === 'material'), o);
  t('Premium: modules are the units of the file, in its order, with or without a goal', () => {
    for (const goal of ['', 'I want to master these and pass the final']) for (const keepOrder of [true, false]) assert.deepStrictEqual(mods(make({ goal }), { keepOrder }).map(m => m.name).filter(n => n !== 'Prerequisites'), ['Chapter 7: Integration', 'Chapter 6: Volumes', 'Chapter 11: Series', 'Chapter 10: Polar']); });
  t('Premium: a calculus topic is never linked to another subject', () => make().items.filter(i => i.origin === 'material').forEach(i => i.nodeIds.forEach(id => assert.strictEqual(I.BY[id].kind, 'math', i.name + ' -> ' + id))));
  t('Premium: prerequisites come first in one module, and typed topics before the file', () => { const m = mods(make({ goal: foundGoal, typed: ['My own topic'] }), {}); assert.deepStrictEqual(m.slice(0, 3).map(x => x.name), ['Prerequisites', 'Your topics', 'Chapter 7: Integration']); assert.strictEqual(m.filter(x => /Prerequisites/.test(x.name)).length, 1); });
}
// ---------- Pasted syllabus: lines that are not topics come back unticked ----------
{
  const paste = (text, more = {}) => coverage({ typed: I.parseList(text, { coverage: true }), typedText: text, planName: 'My class', ...more });
  const ticked = p => p.items.filter(i => i.origin === 'typed' && i.include && i.status === 'ok').map(i => i.name);
  const NUR = 'NUR 310 Pharmacology - Fall\nInstructor: Dr. K. Bell, Office hours Tue 2-4\nWeek 1 Pharmacokinetics and pharmacodynamics\nWeek 2 Autonomic nervous system drugs\nWeek 4 EXAM 1 (25%)\nWeek 5 ACE inhibitors, ARBs, beta blockers\nWeek 6 Anticoagulants, antiplatelets\nWeek 8 NO CLASS - Fall break\nGrading: Exams 75%, quizzes 25%\nAcademic integrity: see handbook';
  t('Pasted syllabus: only the real topics stay ticked (reported case)', () => assert.deepStrictEqual(ticked(paste(NUR)), ['Week 1 Pharmacokinetics and pharmacodynamics', 'Week 2 Autonomic nervous system drugs', 'Week 5 ACE inhibitors', 'ARBs', 'Beta blockers', 'Week 6 Anticoagulants', 'Antiplatelets']));
  t('Pasted syllabus: every left-out line is still listed, unticked, with a reason', () => { const p = paste(NUR); ['NUR 310 Pharmacology - Fall', 'Instructor: Dr. K. Bell', 'Office hours Tue 2-4', 'Week 8 NO CLASS - Fall break', 'Grading: Exams 75%', 'Quizzes 25%', 'Academic integrity: see handbook'].forEach(n => { const i = p.items.find(x => x.name === n); assert.ok(i && i.status === 'ok' && !i.include && /not a topic/.test(i.note), n + ' ' + JSON.stringify(i)); }); });
  t('Pasted syllabus: left-out lines suggest no prerequisites', () => { const p = paste('Week 1 Mitosis\nWeek 2 Meiosis\nPrerequisites: calculus, organic chemistry\nOffice hours: Mon 3 pm'); assert.ok(!p.items.some(i => i.origin === 'prereq' && /limit|alkane|function/i.test(i.name)), names(p.items).join('|')); });
  t('Pasted syllabus: works the same when the entries were added to the list first', () => { const typed = I.parseList(NUR, { coverage: true }); const p = coverage({ typed, planName: 'My class' }); assert.ok(!ticked(p).some(n => /instructor|office hours|no class|grading|integrity|\d%/i.test(n)), ticked(p).join('|')); assert.strictEqual(ticked(p).length, 7); });
  t('Pasted syllabus: commas inside an admin line do not leave pieces behind', () => assert.deepStrictEqual(ticked(paste('Week 1 Supply and demand\nWeek 2 Elasticity\nRequired textbook: Principles of Economics, Mankiw, 9th edition\nInstructor: J. Ortiz, Room 204, jortiz@school.edu\nAttendance: required, three absences lower your grade')), ['Week 1 Supply and demand', 'Week 2 Elasticity']));
  t('Pasted syllabus: breaks, holidays, class times, weights and due dates are left out', () => {
    const junk = ['Fall 2026', 'MWF 10:00-10:50 am, Room 12', 'Office hours by appointment', 'Email: ta@school.edu', 'TA: Sam Reed', 'Homework 20%', 'Final exam: 30%', 'A 90-100%', 'Late work policy: 10% off per day', 'Make-up exams need a note', 'Extra credit: up to 5 points', 'Spring break', 'Nov 26 Thanksgiving break', 'Week 9: No class', 'Week 10 - Reading week', 'Project proposal due Oct 3', 'Course schedule', 'Learning outcomes', 'Disability services: see website', 'Academic honesty policy', 'Honor code', 'Text: Earth Science', 'Attendance is mandatory.', 'Late work loses 10% per day', 'Office hrs: M/W 1-2', 'Location: Science Hall 110', 'Assessment: exams 60%', 'Students needing accommodations should email me', 'Quiz 1, 8:00 am'.split(', ')[1]];
    const p = paste(['Week 1 Plate tectonics', 'Week 2 Volcanoes', ...junk].join('\n')); assert.deepStrictEqual(ticked(p), ['Week 1 Plate tectonics', 'Week 2 Volcanoes']);
  });
  t('Pasted syllabus: real topics that look like admin words stay ticked', () => {
    const real = ['Monetary policy', 'Fiscal policy', 'Foreign policy of the Cold War', 'Break-even analysis', 'Accommodation and assimilation', 'Contact forces', 'Grading of timber', 'Class struggle', 'Title IX', 'Schedule I drugs', 'Room temperature superconductors', 'Percent change', '25% dilutions', 'Labor Day strikes', 'Spring constant', 'Fall of Rome', 'Winter 1942', 'Final velocity', 'Project management', 'Test of significance', 'Attendance centers', 'Professor effect', 'Office ergonomics', 'DNA 101', 'Breaks in DNA', 'Text structure', 'Instructor-led training', 'Location theory', 'Credit risk', 'Semester conversion', 'Fahrenheit 451', 'Assessment: respiratory', 'Location: absolute and relative', 'Credit: types and sources', 'School choice policy', 'Dr. Jekyll and Mr. Hyde', 'Professor Moriarty and Holmes', 'Teachers - strikes of 1968', 'Due process', 'Project finance and due diligence', 'Attendance patterns in schools'];
    const got = ticked(paste(['Instructor: Dr. Lee', 'Office hours: Mon 3-4', 'Grading: Exams 60%', ...real.map((x, i) => 'Week ' + (i + 1) + ' ' + x)].join('\n'))); real.forEach((x, i) => { const n = 'Week ' + (i + 1) + ' ' + x; const r = I.interpretEntry(n, { kind: 'other' }); assert.ok(got.includes(n) || r.status !== 'ok', 'lost: ' + n); });
    const bare = ticked(paste(['Instructor: Dr. Lee', 'Office hours: Mon 3-4', 'Grading: Exams 60%', ...real].join('\n'))); real.forEach(x => { const r = I.interpretEntry(x, { kind: 'other' }); assert.ok(bare.includes(x) || r.status !== 'ok', 'lost: ' + x); });
  });
  t('Pasted syllabus: a weekly topic about integrity or plagiarism is a lesson, not a rule', () => assert.deepStrictEqual(ticked(paste('Instructor: A. Poe\nOffice hours: Tue 1-2\nWeek 1 Academic integrity and citation\nWeek 2 Plagiarism\nAcademic integrity: see handbook')), ['Week 1 Academic integrity and citation', 'Week 2 Plagiarism']));
  t('Pasted syllabus: a name that is also a weekly topic stays ticked', () => assert.deepStrictEqual(ticked(paste('Week 1 Vectors, Derivatives\nWeek 2 Integrals\nPrerequisites: trigonometry, Derivatives\nGrading: Exams 60%')), ['Week 1 Vectors', 'Derivatives', 'Week 2 Integrals']));
  t('Pasted syllabus: a course title and teacher at the top are left out', () => assert.deepStrictEqual(ticked(paste('Accounting 101\nProfessor Maria Chen\nWeek 1 The accounting equation\nWeek 2 Adjusting entries\nWeek 3 Inventory')), ['Week 1 The accounting equation', 'Week 2 Adjusting entries', 'Week 3 Inventory']));
  t('Short typed lists are read exactly as before', () => {
    for (const text of ['Limits, Derivatives, Integrals', 'Week 1 cells\nWeek 2 mitosis', 'Attendance: required\nMitosis', 'Homework 3 due Friday\nMitosis', 'Spring break\nGrading', 'stoichiometry, gas laws, redox', 'Week 1 Mitosis\nWeek 2 Meiosis\nWeek 3 DNA\nWeek 4 RNA']) {
      const plain = I.parseList(text, { coverage: true }).filter(x => I.interpretEntry(x, { kind: 'other' }).status === 'ok'); assert.ok(plain.length); plain.forEach(x => assert.ok(paste(text).items.some(i => i.orig === x && i.include), text + ' -> ' + x)); assert.ok(!paste(text).items.some(i => /course information/.test(i.note)), text);
    }
  });
  t('Pasted syllabus: the older review (coverage off) is unchanged', () => assert.ok(I.buildProposal({ typed: I.parseList(NUR), typedText: NUR, planName: 'My class' }).items.some(i => /^Instructor/.test(i.name) && i.include)));
  /* Codex review of PR 294 */
  const T0 = '2026-10-05', chapters = Array.from({ length: 6 }, (_, i) => ['Mitosis', 'Photosynthesis', 'Osmosis', 'Natural selection', 'Food webs', 'Genetic drift'][i]).map((x, i) => 'Chapter ' + (i + 1) + '\n- ' + x).join('\n');
  const inScope = line => { const p = I.buildProposal({ coverage: true, typed: I.parseList(line + '\n' + chapters, { coverage: true }), typedText: line + '\n' + chapters, planName: 'Bio', today: T0 }); return ticked(p).join('|'); };
  t('Chapters on the test: every chapter inside a left-out range is left out, also the ones without section numbers', () => {
    assert.strictEqual(inScope('Exam covers chapters 1\u20136 except 3\u20135'), 'Mitosis|Photosynthesis|Genetic drift');
    assert.strictEqual(inScope('Exam covers chapters 1-6 except chapters 3 to 5'), 'Mitosis|Photosynthesis|Genetic drift');
    assert.strictEqual(inScope('Exam covers chapters 1-6 except 3, 4 and 5'), 'Mitosis|Photosynthesis|Genetic drift');
    assert.strictEqual(inScope('Exam covers chapters 1-6 except 3.2-5.1'), 'Mitosis|Photosynthesis|Osmosis|Food webs|Genetic drift');
    assert.strictEqual(inScope('Exam covers chapters 1-6 except 5.3'), 'Mitosis|Photosynthesis|Osmosis|Natural selection|Food webs|Genetic drift');
  });
  t('Chapters on the test: a sentence that leaves chapters out counts too', () => {
    for (const x of ['Exam covers chapters 1-6. Chapters 3-5 are not on the exam.', 'Exam covers chapters 1-6\nNot on the exam: chapters 3-5', 'Exam on October 14\nChapters 3-5 are not on the exam.']) assert.strictEqual(inScope(x), 'Mitosis|Photosynthesis|Genetic drift', x);
    assert.strictEqual(inScope('Exam covers chapters 1-6. Section 5.3 is not on the exam.'), 'Mitosis|Photosynthesis|Osmosis|Natural selection|Food webs|Genetic drift');
  });
  t('Weeks on the test: a bare "Week 3" line heads its topics the way a chapter line does', () => {
    const x = 'Midterm covers weeks 1-6 except weeks 3-5\n' + chapters.replace(/Chapter/g, 'Week'), p = I.buildProposal({ coverage: true, typed: I.parseList(x, { coverage: true }), typedText: x, planName: 'Bio', today: T0 }); assert.strictEqual(ticked(p).join('|'), 'Mitosis|Photosynthesis|Genetic drift');
  });
  const dated = (...texts) => I.buildProposal({ coverage: true, typed: [], typedText: '', sources: texts.map((x, i) => ({ name: 's' + i + '.txt', kind: 'file', lines: x.split('\n').map(l => ({ t: l, h: 0 })) })), planName: 'Bio', today: T0 });
  const many = 'Exam 1: October 14\nExam 2: November 11\nMitosis\nMeiosis\nOsmosis', one = 'Exam on October 14\nFood webs\nGenetic drift\nPhotosynthesis', asks = p => p.warnings.filter(w => /more than one test date/.test(w));
  t('Test date: one source with several dates is not hidden by another source with one', () => {
    for (const p of [dated(many, one), dated(one, many)]) { assert.strictEqual(p.deadline, null); assert.strictEqual(asks(p).length, 1); assert.ok(/Oct 14.*Nov 11/.test(asks(p)[0]), asks(p)[0]); }
    assert.strictEqual(dated(one, one).deadline.date, '2026-10-14'); assert.strictEqual(asks(dated(one, one)).length, 0);
    assert.strictEqual(dated(one, 'Exam on September 14\nEnzymes\nDiffusion\nCell theory').deadline.date, '2026-10-14');
  });
  const typedPlan = (x, today) => I.buildProposal({ coverage: true, typed: I.parseList(x, { coverage: true }), typedText: x, planName: 'Class', today: today === undefined ? T0 : today });
  const strip = x => x.normalize('NFD').replace(/[\u0300-\u036f]/g, ''), dayOf = x => { const p = typedPlan(x + '\nMitosis\nMeiosis'); return p.deadline && p.deadline.date; };
  t('Test date: Spanish and French days and months are read with and without accents, in capitals and from split accents', () => {
    const days = { domingo: 11, lunes: 12, martes: 6, 'miércoles': 7, jueves: 8, viernes: 9, 'sábado': 10, dimanche: 11, lundi: 12, mardi: 6, mercredi: 7, jeudi: 8, vendredi: 9, samedi: 10 };
    const months = ['enero janvier', 'febrero février', 'marzo mars', 'abril avril', 'mayo mai', 'junio juin', 'julio juillet', 'agosto août', 'septiembre septembre setiembre', 'octubre octobre', 'noviembre novembre', 'diciembre décembre'];
    const forms = w => [w, strip(w), w.toUpperCase(), strip(w).toUpperCase(), w.normalize('NFD')];
    Object.keys(days).forEach(w => forms(w).forEach(f => assert.strictEqual(dayOf('Examen el ' + f), '2026-10-' + String(days[w]).padStart(2, '0'), f)));
    months.forEach((l, i) => l.split(' ').forEach(w => forms(w).forEach(f => assert.strictEqual(dayOf('Examen 14 ' + f + ' 2027'), '2027-' + String(i + 1).padStart(2, '0') + '-14', f))));
  });
  t('Test date: every date in a sentence counts, so two dates or a span of days are never cut down to one', () => {
    for (const [x, a, b] of [['Exam on October 14 or October 21', 'Oct 14', 'Oct 21'], ['Exam on October 14 or 21', 'Oct 14', 'Oct 21'], ['The exam is on October 14 or October 21 and covers mitosis and meiosis.', 'Oct 14', 'Oct 21'], ['Exam October 14\u201316', 'Oct 14', 'Oct 16'], ['Exam: 10/14-10/16', 'Oct 14', 'Oct 16'], ['Examen 14-16 octubre', 'Oct 14', 'Oct 16'], ['Exam Oct 14 to 16', 'Oct 14', 'Oct 16'], ['Exam on Friday or Monday', 'Oct 9', 'Oct 12'], ['Final exam 10/14 or 10/21', 'Oct 14', 'Oct 21']]) {
      const p = typedPlan(x + '\nMitosis\nMeiosis'); assert.strictEqual(p.deadline, null, x); assert.ok(asks(p).length === 1 && asks(p)[0].includes(a) && asks(p)[0].includes(b), x + ' -> ' + p.warnings); assert.ok(ticked(p).includes('Mitosis') && !ticked(p).some(n => /oct|exam|\d/i.test(n)), x + ' -> ' + ticked(p));
    }
    for (const x of ['Exam on Wednesday, October 14', 'Exam on October 14, 10 am', 'Exam on October 14, 2 essays', 'Exam October 14 - 10 questions', 'Exam 10/14 and 10/14']) assert.strictEqual(dayOf(x), '2026-10-14', x);
  });
  t('Test date: no text about dates can stop the review', () => {
    let seed = 7; const pick = l => l[(seed = (seed * 1103515245 + 12345) % 2147483648) % l.length];
    const bits = ['Exam', 'examen', 'quiz', 'test', 'on', 'el', 'le', 'or', '-', '\u2013', '/', ',', 'the', 'de', 'sabado', 's\u00e1bado', 'S\u00c1BADO', 'mi\u00e9rcoles', 'miercoles', 'samedi', 'f\u00e9vrier', 'fevrier', 'ao\u00fbt', 'aout', 'mar', 'Sept.', 'thurs', 'wednes', 'Friday the 13th', 'Friday the 32nd', 'sabado the 13th', '0', '00', '31', '30', '29', '99', '2/30', '0/0', '13/13', '2/29/2027', '99/99/99', '10/14', '2026', '2099', 'tomorrow', 'today', '\n', '\t', '|', ':', '.', 'Mitosis', 'o\u0301'];
    for (let i = 0; i < 1500; i++) { const x = Array.from({ length: 1 + i % 9 }, () => pick(bits)).join(pick([' ', ' ', ''])); for (const today of [T0, '2028-02-29', '']) { let p; assert.doesNotThrow(() => { p = typedPlan(x, today); }, JSON.stringify(x) + ' on ' + today); if (p.deadline) assert.ok(/^20\d\d-\d\d-\d\d$/.test(p.deadline.date), JSON.stringify(x)); } }
    for (const today of ['nonsense', '2026-99-99', '0000-00-00', null]) { const p = typedPlan('Exam on Friday the 13th\nExam tomorrow\nMitosis\nMeiosis', today); assert.strictEqual(p.deadline, null); assert.ok(ticked(p).includes('Mitosis')); }
  });
  t('Test date: every way to write a date, input -> exact dates', () => {
    const d = '2026-10-', table = {
      'Exam 10/14': [d + 14], 'Exam 10/14/26': [d + 14], 'Exam 10/14/2026': [d + 14], 'Exam 10-14-26': [d + 14], 'Exam 10-14-2026': [d + 14], 'Exam 14.10.26': [d + 14], 'Exam 14.10.2026': [d + 14], 'Exam 2026-10-14': [d + 14], 'Exam 2026/10/14': [d + 14], 'Exam 14/10/2026': [d + 14], 'Exam 1/5/27': ['2027-01-05'],
      'Exam 10/14/26 at 10:30': [d + 14], 'Exam (10/14/26)': [d + 14], 'Exam 10/14/26, room 204': [d + 14], 'Exam 10/14/26.': [d + 14], 'Exam: Wed 10/14/26': [d + 14], 'Exam 10/14, 10-11 am': [d + 14],
      'Exam 10/14-16': [d + 14, d + 16], 'Exam 10/14-10/16': [d + 14, d + 16], 'Exam 10/14/26-10/16/26': [d + 14, d + 16], 'Exam 10/14/26 - 10/16/26': [d + 14, d + 16], 'Exam 10/14-10/16/26': [d + 14, d + 16], 'Exam 10/14-16/26': [d + 14, d + 16], 'Exam 10/14/2026 or 10/21/2026': [d + 14, d + 21], 'Exam 10-14-26 to 10-16-26': [d + 14, d + 16],
      'Exam 14.10.26-16.10.26': [d + 14, d + 16], 'Exam 14.10.2026 \u2013 16.10.2026': [d + 14, d + 16], 'Exam 2026-10-14 to 2026-10-16': [d + 14, d + 16], 'Exam 2026-10-14\u20132026-10-16': [d + 14, d + 16], 'Exam Oct 14-16, 2026': [d + 14, d + 16], 'Exam October 14, 2026': [d + 14],
      'Exam sections 3.2.1 and 4.1.12': [], 'Exam chapters 10-14': [], 'Exam 3-5 pages': [], 'Exam 2/30/27': [], 'Exam 555-10-1426': [] };
    Object.keys(table).forEach(x => assert.deepStrictEqual(I.readOutline([{ t: x }, { t: 'Mitosis' }, { t: 'Meiosis' }], T0).dates, table[x], x));
  });
  t('Test date: a table row with two dates or a span is not cut down to the first', () => {
    const row = x => I.readOutline(['Date | Topic', '10/7 | Mitosis', '10/9 | Meiosis', x + ' | Exam 1'].map(l => ({ t: l })), T0).dates; assert.deepStrictEqual(row('10/14/26'), ['2026-10-14']); assert.deepStrictEqual(row('10/14 or 10/21'), ['2026-10-14', '2026-10-21']); assert.deepStrictEqual(row('10/14-10/16'), ['2026-10-14', '2026-10-16']);
  });
  t('Lists: a topic with a comma after it is not the end of a message', () => {
    for (const l of [['Mitosis', 'Osmosis', 'Enzymes', 'Meiosis,', 'Photosynthesis', 'Food webs'], ['Mitosis,', 'Osmosis', 'Enzymes', 'Photosynthesis'], ['Mitosis', 'Osmosis', 'Enzymes', 'Zorb folding,', 'Photosynthesis']]) assert.deepStrictEqual(ticked(typedPlan(l.join('\n'))).map(x => x.replace(/,$/, '')), l.map(x => x.replace(/,$/, '')));
    for (const [hi, bye, name] of [['Hi all,', 'Thanks,', 'Ms. Lee'], ['Dear students,', 'Best regards,', 'Dr. Okafor'], ['Good morning class,', 'Sincerely,', 'Tom Reyes'], ['Hey everyone,', 'Thank you so much,', 'J. Park']]) assert.deepStrictEqual(ticked(typedPlan([hi, 'The exam covers:', 'Mitosis', 'Osmosis', 'Enzymes', bye, name].join('\n'))), ['Mitosis', 'Osmosis', 'Enzymes'], hi);
    assert.ok(ticked(typedPlan('Hi all,\nThe exam covers:\nMitosis\nOsmosis\nThanks,\nMs. Lee\nPhotosynthesis')).includes('Photosynthesis'));
  });
  t('Hostile messages: what a student pastes is read the way a person would', () => {
    const is = (x, want, date) => { const p = typedPlan(x); assert.deepStrictEqual(ticked(p).map(n => n.toLowerCase()), want.map(n => n.toLowerCase()), x); if (date !== undefined) assert.strictEqual(p.deadline && p.deadline.date, date, x); };
    is('Not on the exam:\n- ionic bonding\n\nCovalent bonding\nLewis structures\nVSEPR\nExam 10/20/26', ['Covalent bonding', 'Lewis structures', 'VSEPR'], '2026-10-20');
    is('Not on the exam:\nionic bonding\npolarity\n\nCovalent bonding\nLewis structures\nVSEPR', ['Covalent bonding', 'Lewis structures', 'VSEPR']);
    is('Exam on October 14\nHomework:\n- read pages 4-9\nCovalent bonding\nLewis structures\nVSEPR', ['Covalent bonding', 'Lewis structures', 'VSEPR']);
    is('Quiz Wed 10/14 on sections 2.1-2.3\n2.1 Slope\n2.2 Intercepts\n2.3 Point-slope form\n2.4 Parallel lines', ['2.1 Slope', '2.2 Intercepts', '2.3 Point-slope form'], '2026-10-14');
    is('my anatomy test got moved from 10/12 to 10/19\n- cranial nerves\n- the eye\n- the ear,\n- reflex arcs\nthx', ['Cranial nerves', 'The eye', 'The ear', 'Reflex arcs'], '2026-10-19');
    is('Midterm is 11/2 or 11/4 depending on section. Covers supply and demand, elasticity, and market structures. No calculators.', ['Supply and demand', 'Elasticity', 'Market structures'], null);
    is('Test Friday (Oct 9)! Know: photosynthesis, cellular respiration, ATP\nBring a pencil, notes ok\nGood luck,\nCoach B', ['Photosynthesis', 'Cellular respiration', 'ATP'], '2026-10-09');
    is('Examen parcial: 15/10/2026\nTemas:\n1. La c\u00e9lula\n2. Fotos\u00edntesis\n3. ADN y ARN\nNo entra: la mitosis', ['1. La c\u00e9lula', '2. Fotos\u00edntesis', '3. ADN y ARN'], '2026-10-15');
    is('calc quiz tmrw:\n- chain rule\n- implicit differentiation\n- related rates (not on it this time)', ['Chain rule', 'Implicit differentiation'], '2026-10-06');
    is('Things to do this weekend\nHomework:\nfinish worksheet 4\n\nStudy for bio test monday:\nPunnett squares\nDihybrid crosses\nPedigrees', ['Punnett squares', 'Dihybrid crosses', 'Pedigrees'], '2026-10-12');
    is('Week of Oct 12-16\nMon: Slope-intercept form\nTue: Standard form\nWed: Systems by graphing\nFri: Test', ['Slope-intercept form', 'Standard form', 'Systems by graphing'], null);
    is('URGENT!!! chem test 10/9 7:45am. gas laws, molarity, limiting reagents & percent yield', ['Gas laws', 'Molarity', 'Limiting reagents', 'Percent yield'], '2026-10-09');
    is('Physics midterm covers everything from ch 1-4 except projectile motion\n1 Kinematics\n2 Vectors\n3 Projectile motion\n4 Newton\'s laws', ['1 Kinematics', '2 Vectors', '4 Newton\'s laws'], null);
    is('my anatomy test got moved to 10/19 from 10/12\n- cranial nerves\n- the eye', ['Cranial nerves', 'The eye'], '2026-10-19');
    is('Intro to Sociology\nMidterm: Thursday Oct. 22nd, 9:30-10:45, Hall B\nCulture\nSocialization\nGroups & organizations\nNot: deviance', ['Culture', 'Socialization', 'Groups & organizations'], '2026-10-22');
    is("Chem 2 - What's on Test 3?\nYes: equilibrium, gas laws, acids and bases\nNo: buffers, titrations\nWhen? Oct 30", ['Equilibrium', 'Gas laws', 'Acids and bases'], '2026-10-30');
    is('Please study for your exam on the 20th of October:\n* Photosynthesis\n* Cellular respiration\n* NOT fermentation', ['Photosynthesis', 'Cellular respiration'], '2026-10-20');
    is('Reminder: Algebra 2 test next Tuesday 10/13.\nTopics\nComplex numbers\nQuadratic formula\nCompleting the square', ['Complex numbers', 'Quadratic formula', 'Completing the square'], '2026-10-13');
    is('teacher said we need to know the water cycle, rock cycle, and plate tectonics for fridays quiz', ['The water cycle', 'Rock cycle', 'Plate tectonics']);
    is('i have 2 tests next week\nmitosis\ndna replication\nthe cold war', ['Mitosis', 'DNA replication', 'The cold war'], null);
    is('Calc topics: limits, derivatives, integrals\nFinal on Dec 15', ['Limits', 'Derivatives', 'Integrals'], '2026-12-15');
    is('Exam on October 14\nIntroduction to limits\nNot-for-profit accounting\nNo-cloning theorem', ['Introduction to limits', 'Not-for-profit accounting', 'No-cloning theorem'], '2026-10-14');
    is('Oct 7: Romeo and Juliet Act 1\nOct 9: Romeo and Juliet Act 2\nOct 14: Sonnets\nOct 16: Test', ['Romeo and Juliet Act 1', 'Romeo and Juliet Act 2', 'Sonnets'], '2026-10-16');
  });
  const chosen = p => p.items.filter(i => i.include && i.status === 'ok').map(i => i.name); /* `ticked` only looks at typed text */
  const { textToLines } = require('./quality/score.js'), upload = x => I.buildProposal({ coverage: true, typed: [], typedText: '', sources: [{ name: 'notes.txt', kind: 'file', lines: textToLines(x) }], planName: 'Class', today: T0 });
  t('Line endings: Windows and old Mac text is read like any other, pasted, typed or from a file', () => {
    for (const x of ['Not on the exam:\nMitosis\nMeiosis\n\nOsmosis', 'Exam on October 14\nHomework:\nread pages 4-9\nfinish worksheet 4\n\nOsmosis\nEnzymes\nFood webs', 'Hi all,\nThe exam covers:\n- Osmosis\n- Enzymes\n\nThanks,\nMs. Lee']) for (const nl of ['\r\n', '\r']) {
      const y = x.replace(/\n/g, nl), show = p => JSON.stringify([chosen(p), p.items.filter(i => !i.include).map(i => i.name), p.deadline, p.warnings]); assert.strictEqual(show(typedPlan(y)), show(typedPlan(x)), JSON.stringify(y)); assert.strictEqual(show(upload(y)), show(upload(x)), 'file ' + JSON.stringify(y));
      assert.deepStrictEqual(I.parseList(y, { coverage: true }), I.parseList(x, { coverage: true })); assert.deepStrictEqual(I.courseInfoEntries ? [...I.courseInfoEntries(y)] : 0, I.courseInfoEntries ? [...I.courseInfoEntries(x)] : 0);
      const g = z => JSON.stringify(I.buildProposal({ coverage: true, typed: ['Osmosis'], typedText: 'Osmosis', goal: z, planName: 'c', today: T0 }).goal); assert.strictEqual(g(y).replace(/\\r/g, ''), g(x));
    }
    const p = typedPlan('Not on the exam:\r\nMitosis\r\nMeiosis\r\n\r\nOsmosis'); assert.deepStrictEqual(ticked(p), ['Osmosis']);
  });
  t('Long files: topics after hundreds of lines of rules and reminders still reach the review', () => {
    const rules = ['Homework is due every Friday.', 'Late work is not accepted.', 'Office hours: Mon 3-4', 'Attendance: required', 'Bring a pencil', 'Grading: Exams 60%'], pre = n => Array.from({ length: n }, (_, i) => rules[i % 6]), remind = n => Array.from({ length: n }, (_, i) => 'Reminder ' + (i + 1) + ': bring your book');
    for (const T of [['Mitosis', 'Osmosis', 'Zorb folding'], ['Photosynthesis', 'Food webs', 'Genetic drift']]) for (const before of [pre(397), pre(398), pre(399), pre(400), pre(401), pre(1200), remind(400)]) assert.deepStrictEqual(chosen(upload(before.concat(T).join('\n'))), T, before.length + ' ' + T);
    const far = n => upload(['Exam on October 14 covers chapters 1-4'].concat(pre(n), ['Chapter 1: Mitosis', 'Chapter 2: Osmosis', 'Chapter 3: Food webs', 'Chapter 4: Photosynthesis', 'Chapter 5: Genetic drift', 'Not on the exam:', '- Enzymes']).join('\n')), got = chosen(far(500)); /* what the first page says about the test still counts */
    assert.deepStrictEqual(got, chosen(far(6))); assert.ok(got.length === 4 && !/drift|Enzymes/.test(got.join()), got.join()); assert.strictEqual(far(500).deadline.date, '2026-10-14');
    assert.ok(/could not read/.test(upload(Array.from({ length: 500 }, (_, i) => 'x#%&' + i + ' ;;~ 3@@!').join('\n')).warnings.join()));
  });
  t('Long files: a file that is not read to its end gives no test date', () => {
    const many = Array.from({ length: 450 }, (_, i) => 'Zorb folding part ' + (i + 1)), a = upload(['Exam on October 14'].concat(many, ['Exam on November 11']).join('\n')); assert.strictEqual(a.deadline, null); assert.strictEqual(upload(['Exam on October 14'].concat(many).join('\n')).deadline, null);
    assert.ok(!/already passed/.test(upload(['Exam on September 14'].concat(many, ['Exam on November 11']).join('\n')).warnings.join())); assert.strictEqual(upload(['Exam on October 14'].concat(many.slice(0, 300)).join('\n')).deadline.date, '2026-10-14');
  });
  t('A sentence after the test date: one or two topics count, ordinary words do not', () => {
    const got = x => ticked(typedPlan(x)).map(n => n.toLowerCase()).sort().join('|');
    assert.strictEqual(got('Exam October 14. Mitosis, meiosis.'), 'meiosis|mitosis'); assert.strictEqual(got('Exam October 14. Mitosis and meiosis.'), 'meiosis|mitosis'); assert.strictEqual(got('Exam October 14. Photosynthesis.'), 'photosynthesis'); assert.strictEqual(got('Exam October 14. Mitosis, zorb folding.'), 'mitosis|zorb folding');
    for (const x of ['Good luck, everyone.', 'See you there, class.', 'Sleep well, eat breakfast.', 'It is worth a lot, so be ready.', 'We talked about photosynthesis yesterday, I think.', 'Room 204, second floor.', 'I am so nervous, help.']) { assert.strictEqual(got('Exam October 14. ' + x), '', x); assert.strictEqual(typedPlan('Exam October 14. ' + x).deadline.date, '2026-10-14'); }
  });
  t('Short names like C++ and pH are topics, not a bad scan', () => {
    for (const l of [['C++', 'C#', 'SQL'], ['R', 'Go', 'Java'], ['SN1', 'SN2', 'E1', 'E2']]) { const p = typedPlan(l.join('\n')); assert.deepStrictEqual(ticked(p), l); assert.ok(!p.warnings.length && !p.empty, p.empty); }
    assert.ok(/could not read/.test(typedPlan('x#%& ;;~ 3@@!\n~~|| 4$$ ##\n%%% ^^ &&& ((').empty));
  });
  t('Very long names in a sheet: the student is told when a name was cut', () => {
    const long = ['alpha', 'beta'].map(x => 'Zorb: ' + 'folding-of-paper-shapes-'.repeat(6) + x), p = typedPlan('Exam October 14\n' + long.join('\n')); assert.ok(p.warnings.some(w => /120 characters/.test(w)) || long.every(x => ticked(p).includes(x)), JSON.stringify(p.items.map(i => i.name)));
    assert.ok(!typedPlan('Exam October 14\nZorb: folding\nMitosis').warnings.some(w => /120/.test(w)));
  });
  t('Short names in a sentence, a date column that is not first, and "this Friday" on a Friday', () => {
    assert.deepStrictEqual(ticked(typedPlan('Exam covers C++, C#, Java')), ['C++', 'C#', 'Java']);
    for (const text of ['Week\tDate\tTopic\n1\t10/7/2026\tMitosis\n2\t10/14/2026\tMidterm\n3\t10/21/2026\tOsmosis', 'Week | Topic | Date\n1 | Mitosis | 10/7/2026\n2 | Midterm | 10/14/2026\n3 | Osmosis | 10/21/2026']) { const p = typedPlan(text); assert.strictEqual(p.deadline && p.deadline.date, '2026-10-14', text); assert.deepStrictEqual(ticked(p), ['Mitosis', 'Osmosis']); }
    const on = text => I.buildProposal({ coverage: true, typed: [], typedText: text, planName: 'Bio', today: '2026-10-09', sources: [] }).deadline;
    assert.strictEqual(on('Exam this Friday on mitosis').date, '2026-10-09'); assert.strictEqual(on('Exam Friday on mitosis').date, '2026-10-16');
  });
  t('A sentence that asks for a list gives every topic of it', () => {
    const file = text => I.buildProposal({ coverage: true, typed: [], typedText: '', planName: 'Bio', today: T0, sources: [{ name: 'a.txt', kind: 'file', lines: text.split('\n').map(x => ({ t: x, h: 0 })) }] });
    for (const [text, want] of [
      ['For the exam, study ionic bonds, covalent bonds, and metallic bonds.', 'ionic bonds|covalent bonds|metallic bonds'], ['For the exam, review fractions, decimals, and percents.', 'fractions|decimals|percents'],
      ['For the test you should be able to explain how natural selection works, describe the evidence for evolution, and define speciation.', 'explain how natural selection works|describe the evidence for evolution|define speciation'],
      ['Hi all! Test Thursday. Make sure you know the water cycle, the rock cycle, and plate tectonics. Good luck!', 'the water cycle|the rock cycle|plate tectonics'], ['Test Friday. Topics are limits, derivatives, and the chain rule.', 'limits|derivatives|the chain rule'],
      ['You need to be able to solve quadratic equations, graph parabolas, and factor trinomials for the quiz Tuesday.', 'solve quadratic equations|graph parabolas|factor trinomials'], ['Make sure to review photosynthesis, the Calvin cycle, and cellular respiration before the test on Friday.', 'photosynthesis|the calvin cycle|cellular respiration'],
      ["Hi class, for Thursday's test please review the water cycle, erosion, and weathering.", 'the water cycle|erosion|weathering'], ['For the test you should know mean, median, mode, and range, but not standard deviation.', 'mean|median|mode|range'],
      ['The test will be hard so make sure you understand limits, derivatives, and integrals.', 'limits|derivatives|integrals'], ['can u help me review meiosis, mitosis, and punnett squares for my bio test friday', 'meiosis|mitosis|punnett squares'],
      ['Test on Oct 14. Please study: ratios, proportions, percents. Tutoring is Tuesday at lunch.', 'ratios|proportions|percents'], ['chem test on the 14th, stoichiometry and moles', 'stoichiometry|moles'], ['Final Solution\nKristallnacht\nNuremberg Laws', 'final solution|kristallnacht|nuremberg laws'], ['Midterm elections\nThe Electoral College\nGerrymandering', 'midterm elections|the electoral college|gerrymandering']]) assert.strictEqual(ticked(typedPlan(text)).join('|').toLowerCase(), want, text);
    assert.strictEqual(typedPlan('The test on October 14 is cancelled. The new date is October 16. Study area, perimeter, and volume.').deadline.date, '2026-10-16');
    for (const text of ['Review your notes, your homework, and the slides before the test.', 'Remember to bring a pencil, a calculator, and your notecard to the exam on Friday.', 'Please review your notes, homework, and chapter 5 for the quiz.']) { assert.deepStrictEqual(ticked(typedPlan(text)), [], text); assert.ok(!ticked(file(text)).length, text); }
  });
  t('A numbered lesson title is a topic, the name of a sheet is not', () => {
    const st = x => I.interpretEntry(x, { kind: 'math', course: 'Algebra 1' }).status;
    for (const x of ['Lesson 3: Order of operations', 'Lesson 6-3: Power of a power', 'Chapter 4: Completing the square', 'Section 5.1 Systems of equations', 'Unit 2 - Rise over run']) assert.notStrictEqual(st(x), 'resource', x);
    for (const x of ['Lesson 3', 'Chapter 4 test', 'Unit 2 review', 'Lesson 3 homework', 'Chapter 4: Test review', 'Unit 3: Final exam', 'Chapter 5 questions', 'Unit 2 vocabulary', 'Chapter 4 and 5', 'Unit 3 review sheet']) assert.strictEqual(st(x), 'resource', x);
  });
  t('A source that was only partly read gives no test date', () => {
    const p = partial => I.buildProposal({ coverage: true, typed: [], typedText: '', planName: 'Bio', today: T0, sources: [{ name: 'a.pdf', kind: 'file', partial, lines: ['Exam on October 14', 'Mitosis', 'Osmosis', 'Enzymes'].map(x => ({ t: x, h: 0 })) }] }); assert.strictEqual(p(false).deadline.date, '2026-10-14'); assert.strictEqual(p(true).deadline, null);
  });
}
// ---------- Calculus plans stay in calculus (2026-12-26: a Calculus 2 prerequisite plan got biology prerequisites) ----------
t('Z: "Induction" in a calculus plan with no course named is not read as embryonic induction', () => {
  const p = I.buildProposal({ typed: ['Derivative topics', 'Induction', 'Integration', 'Series', 'Limits at infinity'], sources: [], goal: "I want to learn the prerequisite concepts to calculus 2 so I'm ready for class January 11th", course: '', subject: '' });
  assert.ok(!p.items.some(i => (i.nodeIds || []).some(id => I.BY[id].kind === 'biology' || I.BY[id].kind === 'chemistry')), names(p.items).join(' | '));
});
t('Z: without a goal, the other typed calculus topics decide the subject', () => {
  const p = I.buildProposal({ typed: ['Derivative topics', 'Induction', 'Integration', 'Series'], sources: [], goal: '', course: '', subject: '' });
  assert.ok(!p.items.some(i => (i.nodeIds || []).some(id => I.BY[id].kind === 'biology')), names(p.items).join(' | '));
});
t('Z: broad calculus words list several specific topics to pick from', () => {
  const ctx = { kind: 'math', level: 0, course: 'Calculus 2', evidenceIds: new Set() };
  const d = I.interpretEntry('Derivative topics', ctx); assert.strictEqual(d.status, 'broad'); assert.ok(d.options.length >= 5 && d.options.some(o => o.id === 'chain') && d.options.some(o => o.id === 'product'));
  const g = I.interpretEntry('Integration', ctx); assert.strictEqual(g.status, 'broad'); assert.ok(g.options.some(o => o.id === 'usub') && g.options.some(o => o.id === 'intparts'));
  const r = I.interpretEntry('Series', ctx); assert.strictEqual(r.status, 'broad'); assert.ok(r.options.some(o => o.id === 'convtests'));
});
t('Z: a single word from another subject is not matched inside a math plan', () => {
  const r = I.interpretEntry('Induction', { kind: 'math', level: 5, course: 'Calculus 2', evidenceIds: new Set() });
  assert.deepStrictEqual(r.nodeIds, []);
});
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
