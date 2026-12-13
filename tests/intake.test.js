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
t('A: a topic the graph does not know is still accepted as written (no invented meaning)', () => { const r = I.interpretEntry('Hyperbolic tessellations', { kind: 'math', level: 5 }); assert.strictEqual(r.status, 'ok'); assert.deepStrictEqual(r.nodeIds, []); assert.strictEqual(r.conf, 'unknown'); });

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
  assert.ok(p.items.every(i => i.nodeIds.every(id => ['history', 'general'].includes(I.BY[id].kind))), 'history text matched ' + names(p.items)); assert.ok(names(p.items).includes('The Cold War'), String(names(p.items)));
  assert.ok(p.items.filter(i => i.origin !== 'prereq').every(i => i.from.length && i.from[0].quote), 'every heading topic keeps its source quote');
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

// ---------- catalog files (catalog/*.js) ----------
t('catalog: every subject has a real set of topics, and every topic is matched by its own name', () => {
  const by = {}; I.NODES.forEach(n => { by[n.kind] = (by[n.kind] || 0) + 1; });
  ['math', 'biology', 'chemistry', 'physics', 'earth', 'history', 'english', 'econ', 'cs', 'general', 'psych', 'soc', 'phil', 'business', 'arts', 'lang', 'health'].forEach(k => assert.ok(by[k] >= 10, k + ' has only ' + (by[k] || 0)));
  assert.ok(I.NODES.length >= 800, 'catalog size ' + I.NODES.length);
  assert.strictEqual(new Set(I.NODES.map(n => n.name.toLowerCase())).size, I.NODES.length, 'two topics share a name');
  I.NODES.filter(n => n.cat).forEach(n => assert.ok(n.re.test(n.name), n.id + ': its own name does not match its wording'));
});
t('catalog: wording is specific (no topic matches a short everyday sentence)', () => {
  const plain = ['The quick brown fox jumps over the lazy dog.', 'Please turn to page 12 and read the next section carefully.', 'Name: ______ Date: ______ Period: __'];
  I.NODES.filter(n => !n.w).forEach(n => plain.forEach(s => assert.ok(!n.re.test(s), n.id + ' matched: ' + s)));
});
t('catalog: unknown phrases are rejected cleanly (a bad row is an error, not a silent skip)', () => {
  assert.throws(() => I.addCatalog('math', 'x|Only two|1'), /6 fields/);
  assert.throws(() => I.addCatalog('math', 'ints|Duplicate id|1|M||x'), /duplicate/);
});
const course = (course, text) => { const lines = text.split(/\n/).map(s => ({ t: s, h: 0 })); const p = I.buildProposal({ typed: [], sources: [{ name: 'doc', lines }], goal: '', course, subject: '' }); return p.items.filter(i => i.include && i.status === 'ok' && i.origin === 'material').map(i => i.name); };
t('catalog: a biology document gives biology topics', () => { const r = course('AP Biology', 'Cellular respiration and ATP.\nGlycolysis happens in the cytoplasm.\nThe immune system uses antibodies and T cells.'); assert.ok(r.includes('Glycolysis') && r.includes('Immune system'), r.join('|')); });
t('catalog: an English document gives writing topics, not math', () => { const r = course('English 9', 'Write a thesis statement for your essay.\nUse a simile or a metaphor in the poem.'); assert.ok(r.includes('The essay: thesis, structure and evidence') && r.every(n => !/equation|function/i.test(n)), r.join('|')); });
t('catalog: an economics document gives economics topics', () => { const r = course('Economics', 'When demand rises the equilibrium price rises.\nInflation and GDP are measured every quarter.'); assert.ok(r.includes('Demand and supply') && r.includes('Inflation and unemployment') && r.includes('GDP and economic growth'), r.join('|')); });
t('catalog: an environmental science document does not pull in chemistry topics from the word "acid rain"', () => { const r = course('Environmental Science', 'The greenhouse effect drives climate change.\nAcid rain harms forests.'); assert.ok(r.includes('Climate and climate change') && !r.includes('Acids and bases'), r.join('|')); });
t('catalog: a computer science document gives programming topics', () => { const r = course('Intro to Python', 'Variables and data types.\nA for loop and a while loop repeat code.\nDebugging finds errors.'); assert.ok(r.includes('Loops and iteration') && r.includes('Debugging and testing'), r.join('|')); });
t('catalog: prerequisites come first in every subject (a dependent topic is never ordered before its prerequisite)', () => {
  ['history', 'biology', 'cs', 'english', 'econ', 'earth'].forEach(k => { const ids = I.NODES.filter(n => n.kind === k).map(n => n.id); const arr = I.arrange(ids.map(id => ({ id, name: I.BY[id].name, nodeIds: [id], include: true, status: 'ok', origin: 'material' })), { keepOrder: false }).flatMap(m => m.items.map(i => i.id)); const pos = {}; arr.forEach((id, i) => { pos[id] = i; }); ids.forEach(id => I.BY[id].pre.forEach(p => { if (pos[p] !== undefined) assert.ok(pos[p] < pos[id], k + ': ' + p + ' should come before ' + id); })); });
});
t('catalog: ordinary school-life prose does not turn into topics (only a few generic ones at most)', () => {
  const prose = 'Welcome back to school everyone. This week the library is open after lunch and the bus schedule has changed. Please bring a pencil, a notebook and your lunch money. Remember to turn in your permission slip by Friday so that you can join the field trip. The principal would like to thank all the families who helped at the fall festival.';
  const hits = I.NODES.filter(n => n.re.test(prose)).map(n => n.name); assert.ok(hits.length <= 2, 'matched: ' + hits.join('|'));
});
t('catalog: a psychology document gives psychology topics', () => { const r = course('AP Psychology', 'Pavlov studied classical conditioning.\nThe hippocampus is important for memory.\nPiaget described the preoperational stage.'); assert.ok(r.includes('Learning: classical and operant conditioning') && r.includes('Memory') && r.includes('Lifespan development'), r.join('|')); });
t('catalog: sociology, business, nursing and Spanish documents each find their own subject', () => {
  let r = course('Intro to Sociology', 'Durkheim and Marx shaped the sociological imagination.\nSocial stratification and social mobility.'); assert.ok(r.includes('The sociological perspective') && r.includes('Social class and inequality'), r.join('|'));
  r = course('Financial Accounting', 'The accounting equation is assets equal liabilities plus equity.\nPrepare the balance sheet and the income statement.'); assert.ok(r.includes('Accounting basics and the accounting equation') && r.includes('Financial statements'), r.join('|'));
  r = course('Nursing Fundamentals', 'Measure vital signs and practice hand hygiene.\nDosage calculations for drug safety.'); assert.ok(r.includes('Nursing fundamentals') && r.includes('Pharmacology basics'), r.join('|'));
  r = course('Spanish 2', 'Practice the preterite and the imperfect.\nUse ser and estar correctly.'); assert.ok(r.includes('Imperfect and the imparfait') && r.includes('Ser and estar, être and avoir'), r.join('|'));
});
t('catalog: a first-year college organic chemistry document gives organic topics', () => { const r = course('Organic Chemistry', 'SN1 and SN2 reactions depend on the leaving group.\nStereochemistry: enantiomers and diastereomers.\nInterpreting proton NMR chemical shift.'); assert.ok(r.includes('Substitution and elimination reactions') && r.includes('Stereochemistry') && r.includes('Spectroscopy: IR, NMR and mass spectrometry'), r.join('|')); });
t('catalog: college calculus III and linear algebra documents find multivariable and matrix topics', () => {
  let r = course('Calculus III', 'Compute the double integral in polar coordinates.\nFind the gradient and use Lagrange multipliers.'); assert.ok(r.includes('Multiple integrals') && r.includes('Optimization in several variables'), r.join('|'));
  r = course('Linear Algebra', 'Find the eigenvalues and eigenvectors.\nUse Gaussian elimination and compute the determinant.'); assert.ok(r.includes('Eigenvalues and eigenvectors') && r.includes('Vectors and systems of linear equations'), r.join('|'));
});
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
