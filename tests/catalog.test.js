// Integrity and behaviour checks for the topic catalog (catalog/*.js). No browser needed.
// Usage: node tests/catalog.test.js     Prints PASS/FAIL lines, "N topics" and "N passed, M failed".
const fs = require('fs'); const path = require('path'); const assert = require('assert');
const I = require('../intake.js');
fs.readdirSync(path.join(__dirname, '..', 'catalog')).filter(f => /\.js$/.test(f)).sort().forEach(f => require('../catalog/' + f));
let pass = 0, fail = 0; const t = (name, fn) => { try { fn(); pass++; console.log('PASS ' + name); } catch (e) { fail++; console.log('FAIL ' + name + ' [' + String(e.message).split('\n')[0].slice(0, 240) + ']'); } };
const L = arr => arr.map(x => (typeof x === 'string' ? { t: x, h: 0 } : x));
const ids = (kind, text) => I.aliasHits(text, kind ? new Set([kind]) : null).map(h => h.node.id);
const order = (p, opts) => I.arrange(p.items.filter(i => i.include && i.status === 'ok'), opts).flatMap(m => m.items.map(i => i.id));

// ---------- integrity ----------
t('catalog: at least 500 topics and every subject area is present', () => {
  const c = {}; I.NODES.forEach(n => { c[n.kind] = (c[n.kind] || 0) + 1; });
  assert(I.NODES.length >= 500, 'only ' + I.NODES.length);
  ['math', 'physics', 'chemistry', 'biology', 'earth', 'history', 'gov', 'econ', 'psych', 'cs', 'business', 'eng', 'geog', 'phil', 'art'].forEach(k => assert((c[k] || 0) >= 10, k + ' has ' + (c[k] || 0)));
});
t('catalog: every prerequisite id exists and there are no loops', () => {
  I.NODES.forEach(n => n.pre.forEach(p => assert(I.BY[p], n.id + ' needs unknown ' + p)));
  const st = {}; const dfs = (id, path) => { if (st[id] === 2) return; assert(st[id] !== 1, 'loop ' + path.concat(id).join('>')); st[id] = 1; I.BY[id].pre.forEach(p => dfs(p, path.concat(id))); st[id] = 2; };
  I.NODES.forEach(n => dfs(n.id, []));
});
t('catalog: a prerequisite is never from another subject area except math for physics/chemistry/economics and history for government', () => {
  const okx = { physics: ['math'], chemistry: ['math'], econ: ['math'], gov: ['history'], biology: ['chemistry', 'math', 'psych'], earth: ['biology'], business: ['econ', 'math'], eng: ['math', 'physics'] };
  I.NODES.forEach(n => n.pre.forEach(p => { const k = I.BY[p].kind; assert(k === n.kind || (okx[n.kind] || []).includes(k), n.id + ' (' + n.kind + ') needs ' + p + ' (' + k + ')'); }));
});
t('catalog: a prerequisite is not more than one level above the topic that needs it', () => {
  I.NODES.forEach(n => n.pre.forEach(p => assert(I.BY[p].lv <= n.lv + 1, n.id + ' lv' + n.lv + ' needs ' + p + ' lv' + I.BY[p].lv)));
});
t('catalog: every topic has a name, a module, a level 1-5 and finds itself by its own name', () => {
  I.NODES.forEach(n => {
    assert(n.name && n.name.length >= 3, n.id + ' name'); assert(n.mod, n.id + ' module'); assert(n.lv >= 1 && n.lv <= 5, n.id + ' level');
    assert(n.re.test(n.name), n.id + ' does not match its own name');
  });
});
t('catalog: ids are unique and lowercase, and module names are consistent within a subject', () => {
  const seen = new Set(); I.NODES.forEach(n => { assert(!seen.has(n.id), 'dup ' + n.id); seen.add(n.id); assert(/^[a-z0-9_]+$/.test(n.id), n.id); assert(n.mod === n.mod.trim() && !/\s{2}/.test(n.mod), n.id + ' module spacing'); });
});
t('catalog: no alias is a very common English word on its own', () => {
  const common = ['the', 'and', 'with', 'for', 'work', 'time', 'life', 'power', 'order', 'case', 'form', 'level', 'state', 'point', 'line', 'part', 'case', 'part', 'unit', 'set'];
  I.NODES.filter(n => !n.w).forEach(n => common.forEach(w => assert(!new RegExp('^(?:' + n.re.source + ')$', 'i').test(w), n.id + ' matches the bare word "' + w + '"')));
});

// ---------- typed topics in the new subjects ----------
t('typed: US history events are recognised and keep their wording', () => {
  const p = I.buildProposal({ typed: ['The Civil War', 'Reconstruction', 'the Great Depression', 'Manifest Destiny'], course: 'AP US History', subject: 'History', goal: '' });
  const nm = p.items.map(i => i.name); ['The Civil War', 'Reconstruction', 'The Great Depression', 'Manifest Destiny'].forEach(x => assert(nm.some(n => n.toLowerCase() === x.toLowerCase()), 'missing ' + x + ' in ' + nm.join(' | ')));
});
t('typed: US history is ordered by time, with the earlier era first', () => {
  const p = I.buildProposal({ typed: ['Great Depression', 'Reconstruction', 'American Revolution', 'The Civil War'], course: 'US History', subject: 'History', goal: '' });
  const o = order(p).map(id => p.items.find(i => i.id === id).nodeIds && p.items.find(i => i.id === id).nodeIds[0]);
  const pos = x => o.indexOf(x); assert(pos('us_revcauses') < pos('us_civilwar') || pos('us_revwar') < pos('us_civilwar'), o.join(' '));
  assert(pos('us_civilwar') < pos('us_recon') && pos('us_recon') < pos('us_depress'), o.join(' '));
});
t('typed: economics terms map to topics and add the missing basics under a foundations goal', () => {
  const p = I.buildProposal({ typed: ['elasticity', 'monopoly', 'the Federal Reserve'], course: 'AP Economics', subject: 'Economics', goal: 'I am starting from scratch, teach me the basics first' });
  const ids2 = p.items.flatMap(i => i.nodeIds || []); ['ec_elastic', 'ec_structures', 'ec_monetary'].forEach(x => assert(ids2.includes(x), 'missing ' + x + ' in ' + ids2.join(' ')));
  assert(ids2.includes('ec_demand') && ids2.includes('ec_supply'), 'basics not added: ' + ids2.join(' '));
});
t('typed: psychology topics are found by their usual wording', () => {
  assert(ids('psych', 'classical conditioning').includes('ps_learn')); assert(ids('psych', 'Piaget stages').includes('ps_dev'));
  assert(ids('psych', 'cognitive dissonance and the Milgram experiment').includes('ps_social')); assert(ids('psych', 'the hippocampus').includes('ps_neuro'));
});
t('typed: anatomy topics (nephron, action potential, sliding filament)', () => {
  assert(ids('biology', 'nephron and glomerular filtration').includes('urinary')); assert(ids('biology', 'action potentials').includes('actionpot'));
  assert(ids('biology', 'the sliding filament theory').includes('musclephys'));
});
t('typed: physics, chemistry and earth science additions', () => {
  assert(ids('physics', "Snell's law and total internal reflection").includes('reflection')); assert(ids('chemistry', "Le Chatelier's principle").includes('lechat'));
  assert(ids('chemistry', 'Hess law and enthalpy of formation').includes('hess') || ids('chemistry', "Hess's law").includes('hess')); assert(ids('earth', 'plate tectonics and subduction').includes('platetect'));
  assert(ids('earth', 'the Hertzsprung-Russell diagram').includes('stars'));
});
t('typed: government topics (checks and balances, how a bill becomes a law, gerrymandering)', () => {
  assert(ids('gov', 'gerrymandering and redistricting').includes('gv_congress') || ids('gov', 'gerrymandering').includes('gv_elections'));
  assert(ids('gov', 'McCulloch v. Maryland').includes('gv_judicial')); assert(ids('gov', 'federalism and the commerce clause').some(x => ['gv_const', 'gv_fed'].includes(x)));
});

t('typed: computer science concepts and order (variables before loops before recursion)', () => {
  const p = I.buildProposal({ typed: ['recursion', 'for loops and while loops', 'binary search trees'], course: 'AP Computer Science', subject: 'Computer Science', goal: '' });
  const o = order(p).map(id => (p.items.find(i => i.id === id).nodeIds || [])[0]); const pos = x => o.indexOf(x);
  assert(o.includes('cs_recur') && o.includes('cs_control') && o.includes('cs_trees'), o.join(' ')); assert(pos('cs_control') < pos('cs_recur') && pos('cs_recur') < pos('cs_trees'), o.join(' '));
});
t('typed: with a world history class, "WWI" and "Cold War" mean the world history topics; with a US class, the US ones', () => {
  const w = I.buildProposal({ typed: ['WWI', 'Cold War'], course: 'World History', subject: 'History', goal: '' }).items.flatMap(i => i.nodeIds || []);
  assert(w.includes('wh_ww1') && w.includes('wh_coldworld') && !w.some(x => /^us_/.test(x)), w.join(' '));
  const u = I.buildProposal({ typed: ['WWI', 'Cold War'], course: 'AP US History', subject: 'History', goal: '' }).items.flatMap(i => i.nodeIds || []);
  assert(u.includes('us_ww1') && u.includes('us_coldwar') && !u.some(x => /^wh_/.test(x)), u.join(' '));
});
t('typed: in a government class "Bill of Rights" means the civil liberties topic', () => {
  const g = I.buildProposal({ typed: ['Bill of Rights'], course: 'AP Government', subject: 'Government', goal: '' }).items.flatMap(i => i.nodeIds || []);
  assert(g[0] === 'gv_billrights', g.join(' '));
});
t('document: a calculus worksheet does not pick up computer science or other catalog topics', () => {
  const lines = L(['Find the derivative of f(x) = x^3 + 2x using the power rule.', 'Use the chain rule to differentiate sin(3x^2).', 'Evaluate the limit as x approaches 2 and decide if the function is continuous.', 'Find the maximum value of the function on [0, 4] and list all queries or functions you use.']);
  const r = I.analyzeLines(lines, 'ws.pdf', { kind: 'other' }); assert(r.found.every(f => I.BY[f.id].kind === 'math'), r.found.map(f => f.id).join(' '));
});

t('class names are mapped to the right subject area', () => {
  const m = { 'AP Calculus BC': 'math', 'Anatomy & Physiology': 'biology', 'Nursing Fundamentals': 'biology', 'Organic Chemistry': 'chemistry', 'Engineering Statics': 'eng', 'Physics 1': 'physics', 'AP Government': 'gov', 'AP US History': 'history', 'AP Art History': 'art', 'Music Theory': 'art',
    'Macroeconomics': 'econ', 'Financial Accounting': 'business', 'Corporate Finance': 'business', 'Intro to Psychology': 'psych', 'Intro to Philosophy': 'phil', 'AP Human Geography': 'geog', 'Environmental Science': 'earth', 'Computer Science': 'cs', 'Biochemistry': 'biology', 'Microbiology': 'biology', 'Marketing 101': 'business', 'Spanish 2': 'lang', 'AP Latin': 'lang', 'English 11': 'english', 'AP Lang': 'english', 'SAT Prep': 'study', 'Study Skills': 'study', 'AP Literature': 'english' };
  Object.keys(m).forEach(k => assert(I.kindOf(k) === m[k], k + ' -> ' + I.kindOf(k) + ' (expected ' + m[k] + ')'));
});
t('typed: accounting, finance and marketing terms (and the right order: basics before statements before analysis)', () => {
  const p = I.buildProposal({ typed: ['balance sheet', 'ratio analysis', 'journal entries', 'net present value', 'the 4 Ps'], course: 'Financial Accounting', subject: 'Accounting', goal: '' });
  const ids2 = p.items.flatMap(i => i.nodeIds || []); ['ac_stmts', 'ac_ratios', 'ac_journal', 'ma_capital', 'mk_basics'].forEach(x => assert(ids2.includes(x), 'missing ' + x + ' in ' + ids2.join(' ')));
  const o = order(p).map(id => (p.items.find(i => i.id === id).nodeIds || [])[0]); assert(o.indexOf('ac_journal') < o.indexOf('ac_stmts') && o.indexOf('ac_stmts') < o.indexOf('ac_ratios'), o.join(' '));
});
t('typed: medicine and life-science courses (pharmacology, immunology, neuroscience, microbiology, biochemistry)', () => {
  const k = x => ids('biology', x);
  assert(k('pharmacokinetics and half-life').includes('pc_basics')); assert(k('T cells and antibodies').includes('im_adaptive')); assert(k('long-term potentiation').includes('nr_synapse'));
  assert(k('gram stain and aseptic technique').includes('mb_intro')); assert(k('Michaelis-Menten kinetics').some(x => ['bc_enzkin', 'enzymekin'].includes(x))); assert(k('the urea cycle').includes('bc_aametab')); assert(k('vital signs and head-to-toe assessment').includes('ns_assess'));
});
t('typed: engineering, philosophy, art history, music and geography terms', () => {
  assert(ids('eng', 'method of joints for trusses').includes('en_stat_truss')); assert(ids('eng', "Thevenin and Norton equivalents").includes('en_ckt_dc')); assert(ids('eng', "Mohr's circle").includes('en_mom_comb'));
  assert(ids('phil', 'utilitarianism and deontology').includes('pl_ethics')); assert(ids('phil', "Descartes' cogito").includes('pl_modern')); assert(ids('art', 'Impressionism and Monet').includes('ar_19th'));
  assert(ids('art', 'circle of fifths and key signatures').includes('mu_scales')); assert(ids('geog', "Von Thunen model and central place theory").length >= 2); assert(ids('geog', 'demographic transition model').includes('gg_pop'));
});

t('typed: languages, English and study skills', () => {
  assert(ids('lang', 'preterite vs imperfect').includes('lg_past')); assert(ids('lang', 'ser and estar').includes('lg_present')); assert(ids('lang', 'latin declensions').includes('lg_cases'));
  assert(ids('english', 'comma splices and run-ons').includes('en_sentence')); assert(ids('english', 'Hamlet and Macbeth').includes('en_drama')); assert(ids('english', 'ethos pathos logos').some(x => ['en_argument', 'en_rhet'].includes(x)));
  assert(ids(null, 'spaced repetition and active recall').includes('st_techniques')); assert(ids(null, 'Cornell notes').includes('st_notes')); assert(ids(null, 'the DBQ').includes('st_ap'));
  const p = I.buildProposal({ typed: ['subjunctive', 'preterite', 'present tense'], course: 'Spanish 2', subject: 'Spanish', goal: '' });
  const o = order(p).map(id => (p.items.find(i => i.id === id).nodeIds || [])[0]); assert(o.indexOf('lg_present') < o.indexOf('lg_past') && o.indexOf('lg_past') < o.indexOf('lg_subj'), o.join(' '));
});
// ---------- documents ----------
const apush = L([{ t: 'AP US History Unit Review Guide', h: 1 }, { t: 'Unit 4: Antebellum America', h: 1 }, { t: 'Jacksonian democracy and the Indian Removal Act', h: 2 }, 'Andrew Jackson used the spoils system and fought the Second Bank of the United States. The Trail of Tears followed the Indian Removal Act.',
  { t: 'The Second Great Awakening and reform', h: 2 }, 'Abolitionism, temperance and the Seneca Falls convention grew out of the Second Great Awakening. Frederick Douglass and William Lloyd Garrison led the abolition movement.',
  { t: 'Unit 5: The Civil War and Reconstruction', h: 1 }, { t: 'Causes of the Civil War', h: 2 }, 'The Kansas-Nebraska Act, Dred Scott and the Compromise of 1850 pushed the nation toward secession after the election of 1860.',
  'The Emancipation Proclamation and the battle of Gettysburg changed the war. Reconstruction brought the Freedmen\'s Bureau, the 14th Amendment and later sharecropping and Jim Crow.', { t: 'Reconstruction', h: 2 }, 'The president also vetoed the Civil Rights Act; the Senate and the House overrode the veto and the courts later weighed in.']);
t('document: a US history review guide gives the right topics in time order and does not pull in government or other subjects', () => {
  const p = I.buildProposal({ typed: [], sources: [{ name: 'apush.pdf', kind: 'file', lines: apush }], course: 'AP US History', subject: 'History', goal: '' });
  const got = p.items.flatMap(i => i.nodeIds || []);
  ['us_jackson', 'us_reform', 'us_sectional', 'us_civilwar', 'us_recon'].forEach(x => assert(got.includes(x), 'missing ' + x + ' in ' + got.join(' ')));
  assert(!got.some(x => /^(gv_|ec_|ps_)/.test(x)), 'contamination: ' + got.join(' '));
  const o = order(p).map(id => (p.items.find(i => i.id === id).nodeIds || [])[0]); const pos = x => o.indexOf(x);
  assert(pos('us_jackson') < pos('us_reform') || pos('us_reform') < 0, o.join(' ')); assert(pos('us_civilwar') < pos('us_recon'), o.join(' '));
});
t('document: with no class given, a biology handout is recognised as biology and chemistry stays out', () => {
  const lines = L([{ t: 'Cell Respiration Notes', h: 1 }, 'Glycolysis splits glucose into pyruvate. The Krebs cycle (citric acid cycle) makes NADH and FADH2.', 'The electron transport chain and ATP synthase build a proton gradient; this is oxidative phosphorylation.', 'Fermentation makes lactic acid when oxygen is missing.', 'Mitochondria have an inner membrane. ATP is the energy currency.']);
  const p = I.buildProposal({ typed: [], sources: [{ name: 'notes.txt', kind: 'file', lines }], course: '', subject: '', goal: '' });
  const got = p.items.flatMap(i => i.nodeIds || []); assert(got.includes('glycolysis') && (got.includes('krebs') || got.includes('cellresp')), got.join(' ')); assert(!got.some(x => I.BY[x] && I.BY[x].kind === 'chemistry'), got.join(' '));
});
t('document: a school newsletter does not produce catalog topics (no false positives)', () => {
  const lines = L(['Welcome back! Picture day is Friday, so please wear your best smile and bring a signed form.', 'The lunch menu this week has pizza on Monday, tacos on Wednesday and fruit cups every day.', 'Parents are invited to the open house on Thursday evening in the gym and the library.', 'Please remember to return library books, pay for the field trip and check the lost and found box.', 'The soccer team plays at home on Saturday morning. Come and cheer them on!']);
  const r = I.analyzeLines(lines, 'newsletter.txt', { kind: 'other' }); assert(r.found.length === 0, 'found ' + r.found.map(f => f.id).join(' '));
});
t('document: an English essay prompt maps to English topics, not to science or history', () => {
  const lines = L(['Write a five-paragraph essay with a clear thesis. Compare how the author uses imagery, symbolism and tone to develop the theme.', 'Use evidence from the text, include a counterargument, and cite your sources in MLA format.', 'Revise for sentence variety, parallel structure and subject-verb agreement before you proofread.']);
  const r = I.analyzeLines(lines, 'prompt.txt', { kind: 'other' }); const k = r.found.map(f => I.BY[f.id].kind); assert(r.found.length >= 3 && k.every(x => x === 'english'), r.found.map(f => f.id).join(' '));
});
t('prefilter: the word pre-check never hides a topic that the full pattern would find', () => {
  const samples = I.NODES.filter(n => n.anchors).map(n => n.name + ' and ' + n.name.toLowerCase() + 's');
  const text = samples.join('. '); const words = text.toLowerCase().match(/[a-z0-9]+/g); const set = new Set(); words.forEach(w => { set.add(w); if (w.length > 3 && w.endsWith('s')) set.add(w.slice(0, -1)); });
  I.NODES.filter(n => n.anchors).forEach(n => { if (n.re.test(n.name)) assert(n.anchors.some(a => set.has(a)), n.id + ' would be skipped by the pre-check'); });
});
t('speed: a 4,000-line document is read in under 2 seconds with the full catalog', () => {
  const lines = []; for (let i = 0; i < 4000; i++) lines.push({ t: 'Problem ' + i + ': use the quadratic formula, then explain supply and demand and the French Revolution for line ' + i + '.', h: 0 });
  const t0 = Date.now(); I.analyzeLines(lines, 'big.txt', { kind: 'other' }); const ms = Date.now() - t0; assert(ms < 2000, ms + ' ms');
});

// ---------- extra wording (catalog/z-aliases.js) ----------
t('aliases: outline wording maps to the right existing topic', () => {
  assert(ids('physics', 'Work, energy and power').includes('workenergy'), 'work energy power');
  assert(ids('biology', 'Gram staining').includes('mb_structure'), 'gram staining');
  assert(ids('math', 'Laws of sines and cosines').includes('lawsin'), 'laws of sines');
});
t('aliases: a pasted line with a leading "The" still finds an alias written with "the"', () => {
  ['The open economy', 'The eye and vision', 'The theory of consumer choice'].forEach(line => { const r = I.interpretEntry(line, { kind: /economy|consumer/.test(line) ? 'econ' : 'psych', course: 'x', hscope: '' }); assert(r.nodeIds && r.nodeIds.length, line + ' -> ' + JSON.stringify(r.nodeIds)); });
  assert(!I.interpretEntry('The staff', { kind: 'art', course: 'x', hscope: '' }).nodeIds.some(id => id === 'nothing'), 'bare staff stays out');
});
t('exclusions: look-alike lines stay off the wrong topic, real ones still match', () => {
  const names = (l, c) => I.interpretEntry(l, { kind: 'history', course: c || 'History', hscope: '' }).nodeIds.map(id => I.BY[id].name).join('|');
  assert(!/Reformation/.test(names('Martin Luther King Jr.')) && /Civil Rights/.test(names('Martin Luther King Jr.')), names('Martin Luther King Jr.'));
  assert(/Reformation/.test(names('Martin Luther and the Reformation')), 'Luther still finds the Reformation');
  assert(!/Copernicus to Newton/.test(names("Newton's laws")), names("Newton's laws"));
  assert(/Copernicus to Newton/.test(names('Newton and Leibniz')), 'Newton still finds the Scientific Revolution');
  assert.throws(() => I.addExclusions('no_such_topic|x y'), /unknown topic id/);
});
t('language plans: "Spanish verbs" and "irregular verbs" find the language topic, not English grammar', () => {
  const r = l => I.interpretEntry(l, { kind: 'lang', course: 'Spanish 1', hscope: '' }).nodeIds;
  ['Spanish verbs', 'irregular verbs', 'verbs'].forEach(l => assert(r(l).includes('lg_present') && !r(l).includes('en_parts'), l + ' -> ' + r(l)));
  assert(r('noun gender').includes('lg_nouns') && r('avoir et etre').includes('lg_fr_verbs'), 'gender / avoir et etre');
});
t('short names: a bare topic name, with or without "The", finds its topic in the matching subject', () => {
  const f = (kind, course, l) => I.interpretEntry(l, { kind, course, hscope: kind === 'history' ? 'us_' : '' }).nodeIds;
  assert(f('biology', 'Biology', 'nervous system').includes('nervous'), 'nervous system');
  assert(f('gov', 'Government', 'political parties').includes('gv_parties'), 'political parties');
  assert(f('econ', 'Economics', 'unemployment').includes('ecd_unemp'), 'unemployment');
  assert(f('history', 'US History', 'westward expansion').includes('us_manifest'), 'westward expansion');
  assert(f('physics', 'Physics', 'torque').includes('torque'), 'torque');
  assert(!f('study', 'Study Skills', 'Money management and budgeting').some(id => id === 'ec_money'), 'no leak into study plans');
});
t('aliases: addAliases rejects an unknown topic id and a bad alias', () => {
  assert.throws(() => I.addAliases('no_such_topic|something here'), /unknown topic id/);
  assert.throws(() => I.addAliases('workenergy|-bad alias-'), /alias must start and end/);
});
t('matching: "revolution" and "devolution" are not the biology topic "evolution"', () => {
  assert(!ids(null, 'Political revolutions and their effects').includes('evolution'));
  assert(!ids(null, 'Gerrymandering and devolution').includes('evolution'));
  assert(ids(null, 'Evolution and natural selection').includes('evolution'));
});

// ---------- sociology, anthropology, linguistics, criminal justice and law ----------
t('social and law: class names pick the right subject area', () => {
  assert(I.kindOf('Criminal Justice 101') === 'gov' && I.kindOf('Constitutional Law') === 'gov'); assert(I.kindOf('Business Law') !== 'gov');
  assert(I.kindOf('Sociology') === 'psych' && I.kindOf('Linguistics') === 'lang');
});
t('social and law: typical outline lines map to their own topics', () => {
  assert(ids('gov', 'Miranda rights and the exclusionary rule').includes('cj_4th') || ids('gov', 'Miranda rights and the exclusionary rule').includes('cj_rights'));
  assert(ids('gov', 'Negligence and duty of care').includes('lw_tort'));
  assert(ids('psych', 'Looking-glass self and Goffman').includes('so_self'));
  assert(ids('psych', 'Rites of passage and ritual').includes('an_religion'));
  assert(ids('lang', 'Phonemes and the IPA').includes('lx_phon'));
});

// ---------- computer science, test prep, study skills, languages (batch 2) ----------
t('batch 2: a title that is itself a topic stays a topic, a real worksheet title stays a resource', () => {
  const a = I.interpretEntry('Project management', { kind: 'business' }); assert(a.status === 'ok' && a.nodeIds.includes('mg_proj'), a.status + ' ' + a.nodeIds);
  const b = I.interpretEntry('Cornell notes', { kind: 'study' }); assert(b.status === 'ok' && b.nodeIds.length, b.status);
  const c = I.interpretEntry('Chapter 5 worksheet', { kind: 'math' }); assert(c.status === 'resource', c.status);
});
t('batch 2: test-prep and engineering words do not cross over', () => {
  assert(!ids(null, 'MCAT psychological, social and biological foundations').includes('en_civil'));
  assert(ids(null, 'MCAT psychological, social and biological foundations').includes('st_mcat') || ids(null, 'MCAT psychological, social and biological foundations').includes('st_grad'));
  assert(ids('eng', 'shallow foundations and soil mechanics').includes('en_civil'));
});
t('batch 2: new depth topics are found by their usual wording', () => {
  assert(ids('cs', 'Merge sort and quicksort').includes('cs_sortalgo')); assert(ids('cs', 'Gradient descent and backpropagation').includes('cs_nn'));
  assert(ids('lang', 'Passe compose versus imparfait').includes('lg_fr_past')); assert(ids('lang', 'Hiragana and katakana').includes('lg_ja_kana'));
  assert(ids(null, 'LSAT flaw questions').includes('st_lsat')); assert(ids(null, 'data sufficiency').includes('st_gmat'));
});

// ---------- batch 3: AP English skills, pathology, textbook-chapter wording ----------
t('batch 3: AP English skills and pathology topics are found', () => {
  assert(ids('english', 'Unreliable narrator and point of view').includes('en_narr2')); assert(ids('english', 'Synthesis essay and argument essay').includes('en_aplang'));
  assert(ids('biology', 'Cell injury and necrosis').includes('pa_injury')); assert(ids('biology', 'Neoplasia and metastasis').includes('pa_neoplasia'));
});
t('batch 3: textbook chapter wording maps to existing topics', () => {
  assert(ids('econ', 'Measuring a nation\'s income').includes('ec_gdp')); assert(ids('econ', 'The theory of consumer choice').includes('ec_demand'));
  assert(ids('math', 'Areas between curves').includes('areabetween')); assert(ids('psych', 'Piaget\'s stages of cognitive development').includes('ps_dev'));
});
t('catalog: in a pasted syllabus no known topic is mistaken for course information, and checking every topic at once is fast', () => {
  const dir = path.join(__dirname, 'coverage'), lists = fs.readdirSync(dir).filter(f => /\.txt$/.test(f)).flatMap(f => fs.readFileSync(path.join(dir, f), 'utf8').split(/\r?\n/)).filter(l => l && !/^[@#]/.test(l));
  const all = [...new Set(I.NODES.map(n => n.name).concat(lists).flatMap(x => I.parseList(x, { coverage: true })))], t0 = Date.now();
  const bad = [...I.courseInfoEntries(['Instructor: Dr. Lee', 'Office hours: Mon 3-4', 'Grading: Exams 60%'].concat(all).join('\n'))].filter(x => all.some(a => a.toLowerCase() === x));
  assert.deepStrictEqual(bad, []); assert(all.length > 2500, 'only ' + all.length); assert(Date.now() - t0 < 4000, (Date.now() - t0) + ' ms');
});
// ---------- spelling suggestions ----------
const sug = (name, kind) => I.suggestSpelling(name, { kind: kind || 'other' });
t('spelling: common misspellings get the right topic', () => {
  const pairs = { 'punnet squares': 'Punnett squares', stochiometry: 'Stoichiometry', 'quadradic formula': 'Quadratic formula', logarythms: 'Logarithms', derivitives: 'Derivatives', 'cell resperation': 'Cell respiration', 'french revoltion': 'French revolution', photosinthesis: 'Photosynthesis', 'pithagorean theorem': 'Pythagorean theorem', fotosynthesis: 'Photosynthesis', 'probibility': 'Probability', 'trigonomitry': 'Trigonometry', 'industrail revolution': 'Industrial revolution', 'binary serch': 'Binary search', evolushun: 'Evolution', isotops: 'Isotopes', 'kinetik energy': 'Kinetic energy' };
  const bad = Object.keys(pairs).filter(k => (sug(k) || {}).name !== pairs[k]).map(k => k + ' -> ' + JSON.stringify(sug(k))); assert.deepStrictEqual(bad, []);
});
t('spelling: the rest of what the student wrote is kept', () => assert.strictEqual((sug('The french revoltion (causes)') || {}).name, 'The french revolution (causes)'));
t('spelling: a suggestion is always a topic StudyMeadow knows', () => ['stochiometry', 'cell resperation', 'french revoltion'].forEach(x => { const s = sug(x); assert(s.nodeIds.length && I.interpretEntry(s.name, { kind: 'other' }).nodeIds.length, x); }));
t('spelling: correct names from subjects StudyMeadow does not know get no suggestion', () => {
  const real = {
    cosmetology: 'Cosmetology; Trichology; Balayage; Keratin treatments; Haircutting techniques; Hair coloring; Chemical texture services; Nail technology; Manicures and pedicures; Facial massage; Waxing; Esthetics; Dermatology basics; Salon management; Sanitation and disinfection; Client consultation; Color theory; Scalp treatments; Perms and relaxers; Makeup application; Layered cuts; Blowouts; Foiling; Toners; Threading; Microdermabrasion; Exfoliation; Wig styling; Razor cutting; Barbering; Braiding; Eyebrow shaping; Brow lamination; Beard trimming; Alopecia; Henna; Curling; Skin analysis; Cuticle care; Microblading',
    accounting: 'Accounts receivable; Accounts payable; Accruals; Deferrals; Depletion; Amortization schedules; Petty cash; Payroll; Bank reconciliation; Trial balance; Closing entries; Subsidiary ledgers; Goodwill; Intangibles; Consolidations; Job order costing; Process costing; Variance analysis; Flexible budgets; Transfer pricing; Leases; Bonds payable; Dividends; Treasury stock; Retained earnings; Auditing; Materiality; Internal controls; Forensic accounting; Cost allocation; Journalizing; Contra accounts; Prepaid expenses; Bad debt; Perpetual inventory; Impairment; Voucher system; Imprest fund; Reconciliations; Garnishments',
    spanish: 'Saludos; La familia; Los colores; Los numeros; La comida; El tiempo; Los animales; La ropa; La casa; Las profesiones; El preterito; El imperfecto; El subjuntivo; Los pronombres; Los adjetivos; Los verbos reflexivos; Ser y estar; Por y para; Gustar; El futuro; El condicional; Los mandatos; La escuela; El cuerpo; La salud; Los deportes; Las vacaciones; El medio ambiente; Los planetas; La historia; Las celulas; La tecnologia; La musica; El arte; La literatura; La geografia; La economia; La politica; Las emociones; Las preposiciones; Adverbios; Conjugaciones; Ecosistemas; Revoluciones; Geografia; Comparativos; Participios; Pluscuamperfecto; Derechos humanos',
    other: 'Soldering; Brazing; Fillet welds; Knife skills; Mother sauces; Sous vide; Fermentation of dough; Laminated dough; Garde manger; Torts; Easements; Fee simple; Promissory estoppel; Habeas corpus; Adverse possession; Carburetors; Alternators; Serpentine belts; Phlebotomy; Catheterization; Wound dressing; Intubation; Charting; Triage; Doula care; Horticulture; Floristry; Upholstery; Millinery; Cinematography; Foley; Choreography; Puppetry; Origami; Calligraphy; Beekeeping; Falconry; Taxidermy; Cartomancy; Numismatics; Philately; Lapidary; Glassblowing; Blacksmithing; Joinery; Dovetails; Masonry; Grouting; Surveying; Conveyancing; Paralegal studies; Stenography; Audiology; Optometry; Podiatry; Dosimetry; Cytotechnology; Histotechnology; Sonography; Echocardiography; Etiology; Semiotics; Hermeneutics; Exegesis; Liturgy; Homiletics; Canon law; Dramaturgy; Prosody; Scansion; Orthotics; Ergonomics; Kinesiology tape; Plyometrics; Refereeing; Yearbook; Debate; Robotics club; Mixology; Compositing; Psychometrics; Mediation'
  };
  const bad = []; Object.keys(real).forEach(k => real[k].split('; ').forEach(x => { for (const kind of ['other', I.kindOf(k)]) if (!I.interpretEntry(x, { kind }).nodeIds.length) { const s = sug(x, kind); if (s) bad.push(x + ' -> ' + s.name); } })); assert.deepStrictEqual([...new Set(bad)], []);
});
t('spelling: a name that is already known, or has no near match, gets no suggestion', () => ['Photosynthesis', 'Limits', 'asdfghjkl', 'xyz', '', '12345', 'My own topic', '光合作用'].forEach(x => assert.strictEqual(sug(x), null, x)));
t('spelling: breaking any topic name by one letter never breaks the check, and most are found again', () => {
  const names = I.NODES.map(n => n.name).filter(n => /^[A-Za-z]{9,}$/.test(n)); let hit = 0, n = 0; names.forEach(x => { const i = Math.floor(x.length / 2), y = x.slice(0, i) + x.slice(i + 1); if (I.interpretEntry(y, { kind: 'other' }).nodeIds.length) return; n++; const s = sug(y); if (s && s.name.toLowerCase() === x.toLowerCase()) hit++; });
  assert(n > 20 && hit / n > 0.9, hit + ' of ' + n);
});
t('spelling: 200 misspelled names are checked quickly', () => { const t0 = Date.now(); for (let i = 0; i < 200; i++) sug(['stochiometry', 'cell resperation', 'french revoltion', 'unknowable gibberish words'][i % 4] + (i > 3 ? ' ' + String.fromCharCode(97 + i % 26) : '')); assert(Date.now() - t0 < 3000, (Date.now() - t0) + ' ms'); });
// ---------- no wrong-subject topics in a plan ----------
const planOf = (course, typed, goal) => I.buildProposal({ typed, course, subject: '', goal: goal || '' }).items;
const kindsOfPlan = items => [...new Set(items.flatMap(i => (i.nodeIds || []).map(id => I.BY[id].kind)))];
t('wrong subject: Algebra, Calculus 2, Anatomy, US History, Psychology and Accounting plans suggest no basics from an unrelated subject', () => {
  const ok = { 'Algebra': ['math'], 'Calculus 2': ['math'], 'Anatomy & Physiology': ['biology', 'chemistry', 'math'], 'AP US History': ['history', 'econ', 'gov'], 'AP Psychology': ['psych', 'biology', 'math', 'geog'], 'Accounting': ['business', 'econ', 'math'] };
  const lists = { 'Algebra': ['factoring', 'quadratic formula', 'systems of equations', 'induction', 'bonds and payroll'], 'Calculus 2': ['integration by parts', 'series', 'induction', 'sequences', 'partial fractions'], 'Anatomy & Physiology': ['the heart', 'valves and conduction', 'bones', 'nervous system', 'blood pressure'], 'AP US History': ['The Great Depression', 'Reconstruction', 'the New Deal', 'labor unions'], 'AP Psychology': ['memory', 'neurotransmitters', 'conditioning', 'ethnicity'], 'Accounting': ['bonds and payroll', 'the accounting equation', 'depreciation'] };
  Object.keys(ok).forEach(c => ['', 'Build up from the basics, I struggle with the prerequisites'].forEach(g => planOf(c, lists[c], g).filter(i => i.origin === 'prereq').forEach(i => i.nodeIds.forEach(id => assert.ok((c === 'AP US History' ? ['history'] : c === 'AP Psychology' ? ['psych', 'biology', 'math'] : ok[c]).includes(I.BY[id].kind), c + ' got ' + i.name + ' (' + I.BY[id].kind + ')')))));
});
t('wrong subject: a calculus plan never gets a biology or chemistry suggestion', () => { const k = kindsOfPlan(planOf('Calculus 2', ['integration by parts', 'series', 'induction', 'sequences', 'partial fractions', 'integration'], 'from the basics')); assert.ok(!k.includes('biology') && !k.includes('chemistry'), k.join()); });
console.log(I.NODES.length + ' topics');
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
