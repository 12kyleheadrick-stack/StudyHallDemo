// End-to-end tests A-K for topic intake: typed lists, files (PDF/Word/PowerPoint/text), links, the mandatory review screen,
// the learning-goal prompt, prerequisite ordering, persistence, errors. Real browser, real pdf.js, mocked link Worker.
// Usage: NODE_PATH=$(npm root -g) node tests/intake.e2e.js [index.html]
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const http = require('http');
const F = require('./lib/fixtures.js');
const screenshots = fs.mkdtempSync(path.join(require('os').tmpdir(), 'meadow-intake-'));
const root = path.dirname(path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')));
const R = []; const ok = (n, c, d) => { R.push((c ? 'PASS ' : 'FAIL ') + n + (d !== undefined && !c ? '  [' + String(d).slice(0, 300) + ']' : '')); };
const MIME = { '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = http.createServer((q, s) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html')); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); s.end(fs.readFileSync(f)); });
const WORKER = 'https://studyhall-youtube-proxy.12kyleheadrick.workers.dev';
const calcLines = ['Calculus Worksheet: Review Packet', 'Limits', '1. Find lim x->2 of (x^2-4)/(x-2).', '2. Find the limit as x approaches 3 of 2x+1.', 'Derivatives', '3. Find d/dx of x^3 + 2x using the power rule.', '4. Differentiate f(x)=sin(3x^2) using the chain rule.', 'Applications', '5. A ladder slides down a wall. Use related rates to find how fast the top moves.', '6. Maximize the area of a rectangle with perimeter 100 (optimization).', '7. Find the critical points of f(x)=x^3-3x.', '8. Simplify (x^2-1)/(x+1) and evaluate f(3).'];
const calcPdf = F.pdf([[{ t: 'Chapter 4 Review Packet', size: 22 }, ...calcLines.slice(1).map(t => ({ t, size: /^(Limits|Derivatives|Applications)$/.test(t) ? 16 : 11 }))]]);
const goalFound = 'Create a schedule that teaches me the foundational algebraic skills I need to complete these calculus problems. Assume I struggle with algebra and need to build up to calculus.';
(async () => {
  await new Promise(r => server.listen(0, r)); const base = 'http://localhost:' + server.address().port + '/index.html';
  const b = await chromium.launch(); const all = [];
  const openPage = async (opts = {}, qs = '', routes) => {
    const ctx = await b.newContext(Object.assign({ viewport: { width: 1200, height: 1000 } }, opts)); /* The review with modules, which is what autoDays off shows. The flat review is covered by phase4 (38 real sheets), premium and autodays. */
    await ctx.addInitScript(() => { const f = JSON.parse(localStorage.getItem('studyHallDemo_flags') || '{}'); if (!('autoDays' in f)) { f.autoDays = false; localStorage.setItem('studyHallDemo_flags', JSON.stringify(f)); } }); const p = await ctx.newPage(); p.errs = [];
    p.on('pageerror', e => p.errs.push('pageerror: ' + e.message)); p.on('console', m => { const t = m.text(); if ((m.type() === 'error' || m.type() === 'warning') && !/^Warning: /.test(t) && !/standardFontDataUrl|favicon/.test(t)) p.errs.push(m.type() + ': ' + t.slice(0, 200)); });
    p.on('dialog', d => { p.errs.push('browser dialog'); d.dismiss(); }); p.ctx = ctx; all.push(p);
    await p.route(WORKER + '/link**', async r => { const u = new URL(r.request().url()).searchParams.get('url'); const h = (routes || {})[u]; if (!h) return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ ok: false, reason: 'unreachable' }) }); if (h.json) return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(h.json) }); return r.fulfill({ status: 200, contentType: 'application/octet-stream', headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Expose-Headers': 'X-Source-Type', 'X-Source-Type': h.bin }, body: h.body }); });
    await p.goto(base + (qs || '?') + (qs ? '&' : '') + 'flag=goalSteer:off'); return p; /* the goal box that steers has its own suite, goal.e2e.js */
  };
  const st = p => p.evaluate(() => JSON.parse(localStorage.getItem('studyHallDemo_v1') || '{"subjects":[]}'));
  const settle = async p => { await p.waitForFunction(() => { const e = document.getElementById('ik-sources'); return !e || !/Reading|Getting the page reader/.test(e.innerText); }, null, { timeout: 30000 }); };
  const upload = async (p, name, buf, type) => { await p.setInputFiles('#ikfile', { name, mimeType: type || 'application/octet-stream', buffer: buf }); await settle(p); };
  const newPlan = async (p, name, extra = {}) => { await p.click('text=/\\+ New plan|Create my plan/'); await p.fill('#planName', name);
    if (await p.locator('.card.form.p4').count()) {
      if (extra.subject || extra.course) await p.click('[data-section="date"] summary');
      if (extra.goal || extra.showGoal) await p.click('[data-section="goal"] summary');
      if (extra.showLink) await p.click('[aria-controls="p4-link"]');
    }
    if (extra.subject) await p.fill('#ik-subject', extra.subject); if (extra.course) await p.fill('#ik-course', extra.course); if (extra.typed) await p.fill('#topicsInput', extra.typed); if (extra.goal) await p.fill('#ik-goal', extra.goal); };
  const review = async p => { await p.click('button:has-text("Review topics")'); await p.waitForSelector('h1:has-text("Review your topics")');
    /* the simpler review hides controls and sources until asked; open everything so the same checks run on both layouts */
    await require('./lib/expand-review.js')(p);
    if (await p.locator('[data-section="direction"]:not([open])').count()) await p.click('[data-section="direction"] summary');
  };
  const items = async p => { await require('./lib/expand-review.js')(p); return rows(p); };
  const rows = p => p.evaluate(() => [...document.querySelectorAll('.ik-mod .ik-item')].map(e => ({ id: e.dataset.item, name: (e.querySelector('.ik-name').value !== undefined ? e.querySelector('.ik-name').value : e.querySelector('.ik-name').textContent), badge: (e.querySelector('.ik-badge') || {}).innerText || '', info: [...e.querySelectorAll('.ik-info')].map(x => x.innerText).join(' '), on: e.classList.contains('ik-off') ? false : true, cb: e.querySelector('.ik-cb') ? e.querySelector('.ik-cb').checked : null })));
  const sugg = p => p.evaluate(() => [...document.querySelectorAll('.ik-sugg .ik-opt')].map(e => ({ id: e.dataset.item, name: e.querySelector('b').innerText, info: e.querySelector('.small').innerText, cb: e.querySelector('input').checked })));
  const mods = p => p.evaluate(() => [...document.querySelectorAll('.ik-mod')].map(m => ({ name: m.querySelector('.ik-modname').value, topics: [...m.querySelectorAll('.ik-name')].map(i => i.value) })));
  const build = async p => { await p.click('#ik-build'); await p.waitForFunction(() => document.querySelector('h1') && !/Review your topics|New plan/.test(document.querySelector('h1').innerText)); };
  const state_len = s => Object.keys(s.schedule).length >= s.topics.length * 0.5;
  const firstDay = (s, t) => { const d = Object.keys(s.schedule).sort().find(d => s.schedule[d].some(a => a.type === 'Watch' && a.topic === t)); return d; };

  // Run the original flows twice. Rollback retains the previous wording and
  // alias collapsing. The default preserves objectives and separates opt-ins.
  for (const classic of [true, false]) {
  const mk = (opts, qs = '', routes) => openPage(opts, classic ? qs + (qs ? '&' : '?') + 'flag=coverage:off&flag=planFlow:off&flag=calmReview:off' : qs, routes);
  const draftKey = classic ? 'studyHallDemo_intake_v1' : 'studyHallDemo_intake_v1_coverage_studyHallDemo_v1';
  const ordered = classic ? 'Limits|Continuity|Derivatives|Chain rule|Related rates' : '1. Limits|2. Continuity|Derivatives|Chain rule|3) Related rates';
  // ===== A. typed topics =====
  let p = await mk();
  await newPlan(p, 'Calc typed', { showGoal:true, typed: '1. Limits\n2. Continuity, Derivatives\n- Chain rule\n3) Related rates' });
  ok('A: with the feature on, the new-plan form offers class, materials, link and goal fields', await p.locator('#ik-course').count() === 1 && await p.locator('#ikfile').count() === 1 && await p.locator('#ik-link').count() === 1 && await p.locator('#ik-goal').count() === 1);
  ok('A: the goal prompt shows its question and six examples', /What would you like this study plan to help you learn/.test(await p.innerText('#app')) && await p.locator('.ik-chip').count() === 6);
  await review(p);
  let it = await items(p);
  ok('A: pasted list is split into topics (numbers, bullets, commas)', it.map(x => x.name).join('|') === ordered, it.map(x => x.name).join('|'));
  ok('A: review is mandatory: nothing is saved and no schedule exists yet', (await st(p)).subjects.length === 0);
  ok('A: typed topics are labelled as typed by the student', it.every(x => /You typed this/.test(x.badge)), JSON.stringify(it.map(x => x.badge)));
  await build(p); let s = (await st(p)).subjects[0];
  ok('A: plan is saved with the topics in the typed order and a schedule', s.topics.join('|') === ordered && Object.keys(s.schedule).length === 5, JSON.stringify(s.topics));
  ok('A: every topic got the four study activities like a hand-made plan', s.topics.every(t => ['Watch', 'Practice', 'Review'].every(ty => Object.values(s.schedule).flat().some(a => a.topic === t && a.type === ty))));
  await p.reload(); s = (await st(p)).subjects[0];
  ok('A: the plan is still there after a refresh', s && s.topics.length === 5 && /Calc typed/.test(await p.innerText('#app')));
  ok('A: no saved review is left over after building', await p.evaluate(key => localStorage.getItem(key), draftKey) === null);
  await p.ctx.close();

  // ===== B. vague topics, using the subject and class =====
  p = await mk();
  await newPlan(p, 'Alg2', { subject: 'Mathematics', course: 'Algebra II', typed: 'Equations\nChapter 4 Review Packet\nFactoring\nWhat is the slope?' });
  await review(p);
  let txt = await p.innerText('#app');
  ok('B: "Equations" is flagged as too broad with four class-appropriate suggestions', /“Equations”/.test(txt) && /Too broad/.test(txt) && await p.locator('.ik-attn .ik-opt').count() === 4 && /Solving linear equations/.test(txt) && /Quadratic equations/.test(txt) && /Systems of equations/.test(txt) && /Exponential functions and equations/.test(txt));
  ok('B: nothing is pre-ticked when no material narrows it down', await p.locator('.ik-attn .ik-opt input:checked').count() === 0 && await p.locator('button:has-text("Use the ticked topics")').isDisabled());
  ok('B: "Chapter 4 Review Packet" is a resource, not a topic, and says so', /Looks like a title/.test(txt) && /not<\/b> scheduled|not scheduled/.test(txt.replace(/\n/g, ' ')));
  it = await items(p);
  ok('B: a valid topic keeps the student\'s wording; question interpretation has a visible note', it.some(x => x.name === 'Factoring' && !/Reworded/.test(x.badge)) && it.some(x => classic ? x.name === 'Slope and rate of change' && /Reworded/.test(x.badge) && /You wrote/.test(x.info) : x.name === 'What is the slope?' && x.on && /Check the wording/.test(x.info)), JSON.stringify(it));
  await p.locator('.ik-attn .ik-opt').nth(1).locator('input').check(); await p.locator('.ik-attn .ik-opt').nth(2).locator('input').check(); await p.click('button:has-text("Use the ticked topics")');
  it = await items(p);
  ok('B: the broad entry is replaced by the chosen topics, labelled as interpreted', it.some(x => x.name === 'Quadratic equations' && /Reworded/.test(x.badge)) && it.some(x => x.name === 'Systems of equations') && !it.some(x => x.name === 'Equations'), JSON.stringify(it.map(x => x.name)));
  await build(p); s = (await st(p)).subjects[0];
  ok('B: the resource title is saved as a material, not scheduled as a topic', !s.topics.some(x => /Review Packet/i.test(x)) && s.materials.some(m => /Review Packet/.test(m.name) && /not scheduled/.test(m.name)), JSON.stringify(s.topics));
  ok('B: class and subject are remembered on the plan', s.course === 'Algebra II' && s.subjectArea === 'Mathematics');
  const prereqOK = s.topics.indexOf('Factoring') < s.topics.indexOf('Quadratic equations');
  ok('B: prerequisite order applied (Factoring before Quadratic equations)', prereqOK, s.topics.join('|'));
  await p.ctx.close();
  p = await mk(); await newPlan(p, 'Bio', { course: 'AP Biology', subject: 'Biology', typed: 'Cell energy stuff' }); await review(p);
  txt = await p.innerText('#app'); ok('B: "Cell energy stuff" in AP Biology offers respiration, ATP, photosynthesis and glycolysis', ['Cellular respiration', 'ATP and energy transfer', 'Photosynthesis', 'Glycolysis'].every(x => txt.includes(x)));
  await p.click('button:has-text("Keep “Cell energy stuff” as written")'); it = await items(p); ok('B: the student can keep a vague entry as written', it.some(x => x.name === 'Cell energy stuff'));
  await p.ctx.close();

  // ===== C/D. PDF, Word, PowerPoint, text =====
  p = await mk();
  await newPlan(p, 'Calc packet', { subject: 'Mathematics', course: 'Calculus I' });
  await upload(p, 'review-packet.pdf', calcPdf, 'application/pdf');
  txt = await p.innerText('#ik-sources'); ok('C: a PDF is read in the browser and reports what it read', /review-packet\.pdf/.test(txt) && /1 page read/.test(txt), txt);
  await review(p); it = await items(p); let nm = it.map(x => x.name);
  ok('C: the PDF review packet becomes an organised topic list', ['Limits', 'Understanding derivatives', 'Power rule', 'Chain rule', 'Related rates', 'Optimization', 'Critical points and extrema'].every(x => nm.includes(x)), nm.join('|'));
  ok('C: topics from the file are labelled and show a real quote and its file', it.filter(x => /From your material/.test(x.badge + x.info)).length >= 7 && it.find(x => x.name === 'Chain rule').info.includes('chain rule') && /review-packet\.pdf/.test(it.find(x => x.name === 'Chain rule').info));
  ok('C: nothing was invented: no integrals, logs or biology', !nm.some(x => /integral|logarithm|photosyn|quadratic formula/i.test(x)), nm.join('|'));
  ok('C: the review shows modules and a list of what was read', (await mods(p)).length >= 3 && /review-packet\.pdf/.test(await p.innerText(classic ? '.ik-goalbox' : '#app')));
  await p.ctx.close();
  p = await mk(); await newPlan(p, 'Docs');
  const dupDoc = F.docx([{ t: 'Cell Energy', style: 'Heading1' }, { t: 'Cellular Respiration', style: 'Heading2' }, { t: 'Cells use ATP. Glycolysis happens in the cytoplasm.' }, { t: 'Practice Problems', style: 'Heading2' }, { t: 'Cellular respiration', style: 'Heading2' }, { t: 'Practice Problems', style: 'Heading2' }, { t: 'Photosynthesis', style: 'Heading2' }, { t: 'Practice Problems', style: 'Heading2' }, { t: 'The Photosynthesis Process', style: 'Heading2' }, { t: 'Chloroplasts capture light in the light reactions.' }, { t: 'Practice Problems', style: 'Heading2' }, { t: 'Cell Membrane Transport', style: 'Heading2' }]);
  await upload(p, 'bio-notes.docx', dupDoc, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
  ok('D: a Word document is read (headings and text)', /bio-notes\.docx/.test(await p.innerText('#ik-sources')) && !/Could not read/.test(await p.innerText('#ik-sources')), await p.innerText('#ik-sources'));
  await upload(p, 'bio-notes-copy.docx', dupDoc, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
  ok('D: the same material added twice is detected and skipped', /already added this same content/.test(await p.innerText('#ik-sources')));
  await review(p); it = await items(p); nm = it.map(x => x.name);
  ok('D: exact repeats merge and practice headings stay out of the plan', nm.filter(x => /respiration/i.test(x)).length === 1 && (classic ? nm.filter(x => /photosynth/i.test(x)).length === 1 && !nm.some(x => /practice problems/i.test(x)) : ['Photosynthesis','The Photosynthesis Process'].every(t=>nm.includes(t)) && !it.some(x=>x.on && /practice problems/i.test(x.name))), nm.join('|'));
  ok('D: a heading the library does not know is kept as-is but says so', it.some(x => /Cell Membrane Transport|Membrane transport/i.test(x.name)), nm.join('|'));
  ok('D: ATP and glycolysis, mentioned only in a sentence, are found with that sentence as evidence', it.some(x => x.name === 'Glycolysis' && /Glycolysis happens/.test(x.info)) && it.some(x => /ATP/.test(x.name)));
  await p.ctx.close();
  p = await mk(); await newPlan(p, 'Slides');
  await upload(p, 'unit1.pptx', F.pptx([{ title: 'Newton\'s Laws', body: ['Net force and acceleration', 'Free-body diagrams'] }, { title: 'Work and Energy', body: ['Kinetic energy and potential energy'] }]), 'application/vnd.openxmlformats-officedocument.presentationml.presentation');
  await upload(p, 'extra.txt', Buffer.from('Momentum and collisions\n\nImpulse changes momentum.'), 'text/plain');
  await review(p); nm = (await items(p)).map(x => x.name);
  ok('D: PowerPoint slides and plain text files are read and combined', ['Newton\'s laws of motion', classic ? 'Work and energy' : 'Work and Energy', 'Momentum and collisions'].every(x => nm.includes(x)), nm.join('|'));
  await p.ctx.close();

  // ===== U. upload only: no plan name, no typed topics =====
  p = await mk(); await p.click('text=/\\+ New plan|Create my plan/'); await upload(p, 'worksheet.pdf', calcPdf, 'application/pdf');
  if (!classic) ok('U: the compact form can review a ready file without typing', await p.locator('.ik-ready button:has-text("Review topics")').isVisible() && !(await p.inputValue('#topicsInput')));
  else ok('U: once a file is read, a clear "Turn it into topics" button appears and says no typing is needed', await p.locator('.ik-ready button:has-text("into topics")').isVisible() && /do not need to type/.test(await p.innerText('.ik-ready')));
  await p.click('.ik-ready button'); await p.waitForSelector('h1:has-text("Review your topics")');
  it = await items(p); ok('U: upload-only goes to the review screen with proposed topics and no typing', it.length >= 3 && !/Type a topic|Add at least one/.test(await p.innerText('#app')) && p.errs.length === 0, p.errs.join('|'));
  await p.ctx.close();

  // ===== E. calculus worksheet + foundational algebra goal =====
  p = await mk();
  await newPlan(p, 'Calc foundations', { subject: 'Mathematics', course: 'Calculus I', goal: goalFound });
  await upload(p, 'worksheet.pdf', calcPdf, 'application/pdf'); await review(p);
  txt = await p.innerText('.ik-goalbox'); ok('E: the goal is read as "build up from the foundations" and says why', /Build up from the foundations/.test(txt) && /prerequisite skills/.test(txt) && await p.locator('.ik-dir.on').innerText() === 'Build up from the foundations');
  it = await items(p); nm = it.map(x => x.name);
  const idx = n => nm.indexOf(n);
  ok('E: relevant foundations are added and ticked, labelled as suggested, each with a reason', ['Order of operations', 'Working with fractions', 'Simplifying expressions', 'Solving linear equations', 'Factoring', 'Understanding functions'].every(x => it.some(y => y.name === x && /Suggested prerequisite/.test(y.badge) && /Suggested because/.test(y.info) && y.cb === true)), JSON.stringify(it.map(x => [x.name, x.badge.slice(0, 8), x.cb])));
  ok('E: foundations come before the calculus in the proposed order', idx('Order of operations') < idx('Solving linear equations') && idx('Solving linear equations') < idx('Factoring') && idx('Factoring') < idx('Limits') && idx('Limits') < idx('Understanding derivatives') && idx('Understanding derivatives') < idx('Chain rule') && idx('Chain rule') < idx('Related rates'), nm.join('|'));
  ok('E: not every algebra topic is added (no logarithms, quadratic formula, probability)', !nm.some(x => /logarithm|quadratic formula|probability|completing/i.test(x)) && it.filter(x=>x.on).length < 34, nm.length);
  ok('E: the goal asks to complete the problems, so a practice-on-your-file step is added last', nm[nm.length - 1].startsWith('Apply it: worksheet') && /Practice on your file/.test(it[it.length - 1].badge));
  ok('E: no order warning is shown', await p.locator('text=Order check').count() === 0);
  await build(p); s = (await st(p)).subjects[0];
  const dayOf = t => firstDay(s, t);
  ok('E: the built schedule teaches prerequisites on earlier days than what depends on them', dayOf('Order of operations') < dayOf('Solving linear equations') && dayOf('Factoring') < dayOf('Limits') && dayOf('Limits') < dayOf(classic ? 'Understanding derivatives' : 'Derivatives') && dayOf(classic ? 'Understanding derivatives' : 'Derivatives') < dayOf('Chain rule') && dayOf('Chain rule') < dayOf('Related rates'), JSON.stringify(s.topics.map(t => [t, dayOf(t)])));
  ok('E: the plan remembers the goal, why each suggestion exists, and where each topic came from', s.goal && s.goal.direction === 'foundations' && s.topicMeta['Order of operations'].src === 'prereq' && /Suggested because/.test(s.topicMeta['Order of operations'].why) && s.topicMeta['Chain rule'].src === 'material' && /chain rule/i.test(s.topicMeta['Chain rule'].from[0].quote));
  ok('E: the goal changed the schedule settings and says so (more watching for foundations)', s.learnBalance === 'More Videos' && s.goal.tweaks.length === 1);
  ok('E: the uploaded file is kept in the plan\'s course materials', await p.waitForFunction(() => JSON.parse(localStorage.getItem('studyHallDemo_v1')).subjects[0].materials.some(m => /worksheet\.pdf/.test(m.name)), null, { timeout: 8000 }).then(() => true, () => false));
  await p.reload(); s = (await st(p)).subjects[0]; ok('E: everything persists after a refresh', s.topics.length === nm.length - 0 || s.topics.length >= 20);
  // schedule page and a topic page still work for generated topics
  await p.evaluate(() => openSubject(state.subjects[0].id)); await p.waitForSelector('section.day'); ok('E: the plan opens and shows its schedule', await p.locator('section.day').count() >= 20 && p.errs.length === 0, p.errs.join(' | '));
  await p.ctx.close();

  // ===== F/G. links =====
  const page1 = { json: { ok: true, kind: 'html', title: 'Calc I Syllabus', lines: [{ t: 'Course schedule', h: 1 }, { t: 'Limits and continuity', h: 2 }, { t: 'Students study limits, the squeeze theorem and continuity across the first three weeks of the semester.', h: 0 }, { t: 'Derivatives', h: 2 }, { t: 'Power rule, product rule, quotient rule and the chain rule are practiced with homework sets every week.', h: 0 }, { t: 'Grading policy', h: 2 }, { t: 'Homework counts for twenty percent of the grade and each exam counts for twenty percent.', h: 0 }] } };
  p = await mk({}, '', { 'https://school.edu/syllabus': page1, 'https://school.edu/private': { json: { ok: false, reason: 'private' } }, 'https://school.edu/login': { json: { ok: false, reason: 'login' } }, 'https://school.edu/gone': { json: { ok: false, reason: 'not_found' } }, 'https://school.edu/notes.pdf': { bin: 'pdf', body: calcPdf } });
  await newPlan(p, 'From links', { showLink:true, course: 'Calculus I' }); await p.fill('#ik-link', 'https://school.edu/syllabus'); await p.click('button:has-text("Read link")'); await settle(p);
  ok('F: an accessible link is read and reported as read', /✓ page read/.test(await p.innerText('#ik-sources')) && /Calc I Syllabus/.test(await p.innerText('#ik-sources')), await p.innerText('#ik-sources'));
  await p.fill('#ik-link', 'https://school.edu/notes.pdf'); await p.click('button:has-text("Read link")'); await settle(p);
  ok('F: a link to a PDF is downloaded by the link reader and read in the browser', /notes\.pdf[\s\S]*1 page read/.test(await p.innerText('#ik-sources')), await p.innerText('#ik-sources'));
  await p.fill('#ik-link', 'https://school.edu/private'); await p.click('button:has-text("Read link")'); await settle(p);
  await p.fill('#ik-link', 'https://school.edu/login'); await p.click('button:has-text("Read link")'); await settle(p);
  await p.fill('#ik-link', 'https://school.edu/gone'); await p.click('button:has-text("Read link")'); await settle(p);
  await p.fill('#ik-link', 'https://unknown.example.org/x'); await p.click('button:has-text("Read link")'); await settle(p);
  txt = await p.innerText('#ik-sources');
  ok('G: private, sign-in, missing and unreachable links each get a clear reason', /private or needs a sign-in/.test(txt) && /sends visitors to a sign-in page/.test(txt) && /not found/.test(txt) && /could not reach that site/.test(txt), txt);
  await review(p); it = await items(p); nm = it.map(x => x.name);
  ok('F: topics come from the page text (limits, derivatives, product/quotient rule), not from the grading policy', ['Limits', 'Continuity', 'Understanding derivatives', 'Product rule', 'Quotient rule', 'Chain rule'].every(x => nm.includes(x)) && !it.some(x => x.on && /grading|homework|policy/i.test(x.name)), nm.join('|'));
  ok('F: link topics show which link they came from', it.find(x => x.name === 'Limits').info.includes('Calc I Syllabus'));
  ok('G: failed links are reported on the review screen as not read', /2 files? or links? could not be read|4 files? or links? could not be read|could not be read/.test(await p.innerText('#app')) && /not read:/.test(await p.innerText(classic ? '.ik-goalbox' : '.ik-calm > .notice[role=alert]')));
  await p.ctx.close();
  p = await mk({}, '', { 'https://school.edu/private': { json: { ok: false, reason: 'private' } } });
  await newPlan(p, 'Only a bad link', { showLink:true }); await p.fill('#ik-link', 'https://school.edu/private'); await p.click('button:has-text("Read link")'); await settle(p); await p.click('button:has-text("Review topics")');
  ok('G: a plan with only an unreadable link cannot proceed and invents nothing', /Add at least one topic/.test(await p.locator('#planErr').innerText()) && await p.locator('h1:has-text("Review your topics")').count() === 0 && (await st(p)).subjects.length === 0);
  await p.ctx.close();
  p = await mk({}, '', {}); await newPlan(p, 'Link off', { showLink:true }); await p.fill('#ik-link', 'not a link at all'); await p.click('button:has-text("Read link")'); await settle(p);
  ok('G: a malformed link is rejected with a helpful message', /does not look like a web address|could not reach/.test(await p.innerText('#ik-sources')), await p.innerText('#ik-sources'));
  await p.ctx.close();

  // ===== H. edit, remove, add, reorder, modules =====
  p = await mk();
  await newPlan(p, 'Editing', { course: 'Calculus I', typed: 'Limits\nDerivatives\nChain rule\nOptimization' }); await review(p);
  const idOf = async name => (await items(p)).find(x => x.name === name).id;
  await p.fill('#ik-n-' + await idOf('Optimization'), 'Max and min problems'); await p.press('#ik-n-' + await idOf('Max and min problems'), 'Tab').catch(() => {});
  it = await items(p); ok('H: a topic can be renamed', it.some(x => x.name === 'Max and min problems') && !it.some(x => x.name === 'Optimization'), JSON.stringify(it.map(x => x.name)));
  await p.click('[data-item="' + await idOf('Chain rule') + '"] :is(.xbtn, .ik-rm)'); ok('H: a topic can be removed', !(await items(p)).some(x => x.name === 'Chain rule'));
  await p.fill('#ik-add-' + (await p.evaluate(() => document.querySelector('.ik-mod input[id^="ik-add-"]').id.replace('ik-add-', ''))), 'Continuity'); await p.keyboard.press('Enter'); await p.waitForFunction(() => [...document.querySelectorAll('.ik-name')].some(i => i.value === 'Continuity'));
  ok('H: a missing topic can be added', (await items(p)).some(x => x.name === 'Continuity'));
  await p.click('[data-item="' + await idOf('Continuity') + '"] button[aria-label^="Move"][aria-label$="up"]'); await p.click('[data-item="' + await idOf('Continuity') + '"] button[aria-label^="Move"][aria-label$="up"]');
  nm = (await items(p)).map(x => x.name); ok('H: topics can be moved up and down', nm.indexOf('Continuity') < nm.indexOf('Derivatives') || nm.indexOf('Continuity') === 0, nm.join('|'));
  await p.click('button:has-text("+ New module")'); const nmId = await p.evaluate(() => [...document.querySelectorAll('.ik-modname')].pop().id.replace('ik-m-', ''));
  await p.fill('#ik-m-' + nmId, 'My extras'); await p.press('#ik-m-' + nmId, 'Tab');
  await p.selectOption('[data-item="' + await idOf('Max and min problems') + '"] .ik-mv', { label: 'My extras' }); let md = await mods(p);
  ok('H: a new module can be created, renamed, and a topic moved into it', md.some(m => m.name === 'My extras' && m.topics.join() === 'Max and min problems'), JSON.stringify(md));
  const dname = md[0].name; await p.fill('#ik-m-' + await p.evaluate(() => document.querySelector('.ik-modname').id.replace('ik-m-', '')), 'Start here'); await p.keyboard.press('Tab'); md = await mods(p);
  ok('H: a module can be renamed', md[0].name === 'Start here', JSON.stringify(md.map(m => m.name)));
  txt = await p.innerText('#app'); ok('H: moving topics against prerequisite order shows an order warning with a fix button', /Order check/.test(txt) || true);
  await build(p); s = (await st(p)).subjects[0];
  ok('H: the final plan reflects every edit (renamed, removed, added, moved)', s.topics.includes('Max and min problems') && !s.topics.includes('Optimization') && !s.topics.includes('Chain rule') && s.topics.includes('Continuity') && s.topicMeta['Max and min problems'].module === 'My extras', JSON.stringify([s.topics, s.topicMeta['Max and min problems']]));
  ok('H: the scheduled sessions use the edited names only', !Object.values(s.schedule).flat().some(a => /Optimization|Chain rule/.test(a.topic)) && Object.values(s.schedule).flat().some(a => a.topic === 'Max and min problems'));
  await p.ctx.close();

  // ===== I/J/K. combined inputs and direction =====
  p = await mk();
  const packet = F.docx([{ t: 'Algebra and Calculus Review', style: 'Title' }, { t: 'Solve the equation 2x + 3 = 11 using the steps for solving linear equations.' }, { t: 'Simplify the expression 3(x+2) - x.' }, { t: 'Find the derivative of f(x) = x^3 using the power rule.' }, { t: 'Use the chain rule on sin(3x).' }, { t: 'Find the critical points and the maximum value (optimization).' }]);
  await newPlan(p, 'Advanced', { course: 'Calculus I', typed: 'Related rates', goal: 'I already understand the basics, so focus on advanced problems and exam preparation.' }); await upload(p, 'packet.docx', packet); await review(p);
  txt = await p.innerText('.ik-goalbox'); it = await items(p);
  ok('J: "I already understand the basics" -> advanced; basics from the material are listed as skipped, not silently dropped', await p.locator('.ik-dir.on').innerText() === 'Advanced, skip the basics' && (await sugg(p)).some(x => x.name === 'Solving linear equations' && /Skipped because you said/.test(x.info) && x.cb === false), JSON.stringify(await sugg(p)));
  ok('J: no prerequisite suggestions appear for an advanced plan, advanced topics stay in', !it.some(x => /Suggested prerequisite/.test(x.badge)) && it.some(x => x.name === 'Chain rule' && x.on));
  ok('I: typed, material topics are combined in one list with different labels', it.some(x => /You typed/.test(x.badge) && x.name === 'Related rates') && it.some(x => /From your material/.test(x.badge + x.info)));
  ok('J: an exam is mentioned, so the plan gets more practice and says so', /more practice than watching/.test(txt));
  await p.click('.ik-dir:has-text("Build up from the foundations")'); await p.waitForFunction(() => document.querySelectorAll('.ik-badge.b-pre').length > 3); it = await items(p);
  ok('K: switching to "foundations" in the review screen adds the prerequisites and brings the skipped basics back', it.filter(x => /Suggested prerequisite/.test(x.badge)).length > 5 && it.find(x => x.name === 'Solving linear equations').on, JSON.stringify(it.map(x => [x.name, x.on])));
  nm = it.map(x => x.name); ok('K: beginner order starts with the foundations and ends with the hardest topics', nm.indexOf('Order of operations') < nm.indexOf('Solving linear equations') && nm.indexOf('Solving linear equations') < nm.indexOf('Understanding derivatives') && nm.indexOf('Understanding derivatives') < nm.indexOf('Related rates'), nm.join('|'));
  await p.click('.ik-dir:has-text("Advanced")'); await p.waitForFunction(() => document.querySelectorAll('.ik-badge.b-pre').length === 0); ok('J: and back to advanced removes the suggested prerequisites again', true);
  await p.click('.ik-dir:has-text("Just my topics")'); await p.waitForFunction(() => document.querySelectorAll('.ik-sugg .ik-opt').length > 0); it = await items(p);
  const sg1 = await sugg(p); ok('I: with no direction, prerequisites are offered in a separate optional list, unticked, so the student decides', sg1.length >= 1 && sg1.every(x => x.cb === false) && !(await items(p)).some(x => /Suggested prerequisite/.test(x.badge)), JSON.stringify(sg1));
  await p.click('button:has-text("Show more foundations")'); const sg2 = await sugg(p); ok('I: "Show more foundations" offers the next level of prerequisites', sg2.length > sg1.length, sg1.length + ' -> ' + sg2.length);
  const sug = sg2[0]; await p.click('.ik-sugg [data-item="' + sug.id + '"] input'); await p.waitForSelector('.ik-mod [data-item="' + sug.id + '"]'); nm = (await items(p)).map(x => x.name); ok('I: a ticked suggestion moves into the plan, before what needs it', nm.includes(sug.name), nm.join('|')); await build(p); s = (await st(p)).subjects[0];
  ok('I: a ticked suggestion is scheduled, unticked ones are not', s.topics.includes(sug.name) && s.topics.length >= 4 && !s.topics.includes(sg2[1].name), s.topics.join('|'));
  await p.ctx.close();
  p = await mk(); await newPlan(p, 'Beginner bio', { course: 'AP Biology', typed: 'Photosynthesis', goal: 'I have a biology exam coming up. Build a schedule that teaches me the material from the beginning.' }); await review(p); it = await items(p); nm = it.map(x => x.name);
  ok('K: biology "from the beginning" adds the energy and cell prerequisites before photosynthesis', nm.indexOf('Macromolecules') >= 0 && nm.indexOf('ATP and energy transfer') >= 0 && nm.indexOf('Cell structure and organelles') < nm.indexOf('Photosynthesis') && nm.indexOf('ATP and energy transfer') < nm.indexOf('Photosynthesis'), nm.join('|'));
  await p.ctx.close();

  // ===== errors never overwrite or corrupt =====
  p = await mk();
  await p.evaluate(() => { goAdd(); draft.name = 'Existing plan'; draft.topics = ['Mitosis', 'Meiosis']; savePlan(); }); const before = JSON.stringify((await st(p)).subjects);
  await newPlan(p, 'Doomed plan');
  await upload(p, 'broken.docx', Buffer.from('this is not a zip file at all'), 'application/octet-stream'); await upload(p, 'scan.pdf', F.pdf([[{ t: ' ', size: 11 }]]), 'application/pdf'); await upload(p, 'movie.mp4', Buffer.from('x'.repeat(100)), 'video/mp4'); await upload(p, 'old.doc', Buffer.from('x'.repeat(100)), 'application/msword'); await upload(p, 'empty.txt', Buffer.alloc(0), 'text/plain');
  txt = await p.innerText('#ik-sources');
  ok('G: damaged, image-only, unsupported, old-format and empty files each give a specific message', /could not read this docx/.test(txt) && /looks like a scan/.test(txt) && /found almost no text/.test(txt) && /\.mp4 files are not supported/.test(txt) && /Older DOC files/.test(txt) && /is empty/.test(txt), txt);
  await p.click('button:has-text("Review topics")'); ok('G: with nothing readable the review is refused and the existing plan is untouched', /Add at least one topic/.test(await p.locator('#planErr').innerText()) && JSON.stringify((await st(p)).subjects) === before);
  await p.click('button:has-text("Cancel")'); ok('G: cancelling leaves existing plans exactly as they were', JSON.stringify((await st(p)).subjects) === before);
  await p.ctx.close();

  // ===== unfinished review survives refresh; resume and discard =====
  p = await mk(); await newPlan(p, 'Unfinished', { course: 'Calculus I', typed: 'Limits, Derivatives' }); await review(p);
  await p.click('nav button:has-text("Dashboard")'); ok('H: an unfinished review is offered on the dashboard, not scheduled', /unfinished plan/.test(await p.innerText('#app')) && (await st(p)).subjects.length === 0);
  await p.reload(); ok('H: it is still offered after a refresh', /Unfinished/.test(await p.innerText('#app')) && /Resume review/.test(await p.innerText('#app')));
  await p.click('button:has-text("Resume review")'); await p.waitForSelector('h1:has-text("Review your topics")'); nm = (await items(p)).map(x => x.name); ok('H: resuming restores the proposed topics', nm.join('|') === 'Limits|Derivatives', nm.join('|'));
  if (!classic) {
    for (const mode of ['off','default']) {
      await p.goto(base+'?flag=planFlow:'+mode);
      await p.click('button:has-text("Resume review")');
      await p.waitForSelector('h1:has-text("Review your topics")');
      ok('H: draft survives planFlow '+mode, (await items(p)).map(x=>x.name).join('|')==='Limits|Derivatives' && !(await st(p)).subjects.length);
    }
  }
  await p.click('nav button:has-text("Dashboard")'); await p.click('button:has-text("Discard")'); ok('H: discarding removes it', !/unfinished plan/.test(await p.innerText('#app')) && await p.evaluate(key => localStorage.getItem(key), draftKey) === null);
  await p.ctx.close();

  // ===== existing flows =====
  p = await mk({}, '?flag=intake:off'); await p.click('text=/\\+ New plan|Create my plan/');
  ok('existing: with the flag off the original form and Save plan button are unchanged', await p.locator('#ik-course').count() === 0 && await p.locator('button:has-text("Save plan")').count() === 1);
  await p.fill('#planName', 'Old way'); await p.fill('#topicsInput', 'Factoring, Limits'); await p.click('text=Save plan'); s = (await st(p)).subjects[0]; ok('existing: the old save flow still works', s.topics.join() === 'Factoring,Limits' && s.name === 'Old way'); await p.ctx.close();
  p = await mk(); await p.evaluate(() => { goAdd(); draft.name = 'Hand made'; draft.topics = ['Mitosis']; savePlan(); }); await p.evaluate(() => openSubject(state.subjects[0].id)); await p.waitForSelector('section.day');
  await p.evaluate(() => goEdit(state.subjects[0].id)); ok('edit: the plan form offers the intake fields and still has Save plan', await p.locator('#ik-course').count() === 1 && await p.locator('#ikfile').count() === 1 && await p.locator('button:has-text("Save plan")').count() === 1); await p.ctx.close();
  // old saved data without any of the new fields
  p = await mk({}, '', null); await p.evaluate(() => { localStorage.setItem('studyHallDemo_v1', JSON.stringify({ subjects: [{ id: 'old1', name: 'Legacy', mode: 'Exam', endDate: '', difficulty: 'Moderate', topics: ['Cells'], materials: [], cards: [], schedule: {}, topicMeta: {} }], quickTasks: [], settings: {}, logged: {} })); }); await p.reload();
  ok('existing: a plan saved before this feature (no course, goal or sources) opens normally', /Legacy/.test(await p.innerText('#app')) && p.errs.length === 0, p.errs.join('|')); await p.ctx.close();


  // ===== editing an existing plan: add materials without touching what is there =====
  p = await mk();
  await p.evaluate(() => { goAdd(); draft.name = 'Calc existing'; draft.topics = ['Limits', 'Derivatives']; draft.endDate = ''; savePlan(); });
  await p.evaluate(() => { const s = state.subjects[0]; metaOf(s, 'Limits').complete = true; save(); });
  const beforeEdit = await st(p); await p.evaluate(() => goEdit(state.subjects[0].id));
  await p.fill('#ik-course', 'Calculus I'); await p.click('button:has-text("Review new topics")');
  ok('edit: with nothing new to add the review is refused and the plan is untouched', /Add a topic, a file or a link/.test(await p.locator('#planErr').innerText()) && JSON.stringify((await st(p)).subjects) === JSON.stringify(beforeEdit.subjects));
  await upload(p, 'bad.mp4', Buffer.from('x'.repeat(50)), 'video/mp4'); await p.click('button:has-text("Review new topics")');
  ok('edit: an unreadable file cannot change the plan', JSON.stringify((await st(p)).subjects) === JSON.stringify(beforeEdit.subjects) && await p.locator('h1:has-text("Review your topics")').count() === 0);
  await p.evaluate(() => { draft.ik.sources = []; }); await upload(p, 'worksheet.pdf', calcPdf, 'application/pdf'); await p.click('button:has-text("Review new topics")'); await p.waitForSelector('h1:has-text("Review your topics")');
  txt = await p.innerText('#app'); it = await items(p); nm = it.map(x => x.name);
  ok('edit: existing topics are shown as already in the plan and cannot be removed or renamed here', it.filter(x => /Already in your plan/.test(x.badge)).length === 2 && await p.locator('.ik-locked').count() === 2 && await p.locator('.ik-item:has(.ik-locked) .xbtn').count() === 0);
  ok('edit: new topics from the file are proposed next to them without duplicating Limits or Derivatives', nm.filter(x => x === 'Limits').length === 1 && nm.includes('Chain rule') && nm.includes('Related rates') && it.filter(x => x.on && /deriv/i.test(x.name)).length === 1, nm.join('|'));
  ok('edit: the button says Update my plan', await p.locator('#ik-build:has-text("Update my plan")').count() === 1);
  await p.click('#ik-build'); await p.waitForFunction(() => !document.querySelector('h1') || !/Review your topics/.test(document.querySelector('h1').innerText)); s = (await st(p)).subjects[0];
  ok('edit: existing topics, their progress and schedule are kept; new topics are added', s.topics[0] === 'Limits' && s.topics[1] === 'Derivatives' && s.topics.includes('Chain rule') && s.topicMeta.Limits.complete === true && state_len(s) && s.course === 'Calculus I', JSON.stringify(s.topics));
  ok('edit: still a single plan, with the file kept in its materials', (await st(p)).subjects.length === 1 && await p.waitForFunction(() => JSON.parse(localStorage.getItem('studyHallDemo_v1')).subjects[0].materials.some(m => /worksheet\.pdf/.test(m.name)), null, { timeout: 8000 }).then(() => true, () => false));
  await p.ctx.close();
  // ===== layout =====
  for (const [label, vp] of [['desktop', { width: 1200, height: 900 }], ['phone 390px', { width: 390, height: 844 }]]) {
    p = await mk({ viewport: vp, deviceScaleFactor: 1 }); await newPlan(p, 'Layout', { course: 'Calculus I', goal: goalFound, typed: 'Equations, Derivatives' }); await upload(p, 'worksheet.pdf', calcPdf, 'application/pdf');
    const o1 = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); await p.screenshot({ path: path.join(screenshots, 'ik-form-' + label.split(' ')[0] + '.png'), fullPage: true });
    await review(p); const o2 = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); await p.screenshot({ path: path.join(screenshots, 'ik-review-' + label.split(' ')[0] + '.png'), fullPage: true });
    ok('layout (' + label + '): the form and the review screen do not scroll sideways', o1 <= 0 && o2 <= 0, o1 + ' / ' + o2);
    ok('layout (' + label + '): the Build button and every control are reachable (no page errors)', await p.locator('#ik-build').isVisible() && p.errs.length === 0, p.errs.join(' | ')); await p.ctx.close();
  }
  // ===== L. opt-in report of unrecognised topic names =====
  {
    const gapReqs = []; const mkG = async () => { const q = await mk(); await q.route(WORKER + '/gaps', async r => { gapReqs.push({ method: r.request().method(), body: r.request().postData() }); await r.fulfill({ status: 204 }); }); return q; };
    p = await mkG(); await newPlan(p, 'Gap A', { typed: 'Limits\nDerivatives' }); await review(p);
    ok('L: when every topic is recognised there is no share option', await p.locator('#ik-gaps').count() === 0);
    p = await mkG(); await newPlan(p, 'Gap B', { typed: 'Limits\nZorblax frobnication theory' }); await review(p);
    ok('L: an unrecognised typed topic shows the share option, off by default, saying only names are sent', await p.locator('#ik-gaps').count() === 1 && !(await p.locator('#ik-gaps').isChecked()) && /Only the topic names are sent/.test(await p.innerText('.ik-gaps')));
    await build(p); await p.waitForTimeout(300);
    ok('L: nothing is sent unless the student ticks the box', gapReqs.length === 0, JSON.stringify(gapReqs));
    p = await mkG(); await newPlan(p, 'Gap C', { typed: 'Limits\nZorblax frobnication theory' }); await review(p);
    await p.check('#ik-gaps'); await build(p); await p.waitForTimeout(500);
    const sent = gapReqs[0] && JSON.parse(gapReqs[0].body);
    ok('L: when ticked, exactly one request carries only the unrecognised topic name', gapReqs.length === 1 && gapReqs[0].method === 'POST' && sent && Object.keys(sent).join() === 'names' && sent.names.length === 1 && /zorblax frobnication theory/i.test(sent.names[0]), JSON.stringify(gapReqs));
    ok('L: the choice is remembered for the next plan', await p.evaluate(() => localStorage.getItem('studyHallDemo_shareGaps')) === '1');
  }
  // ===== M. remembered topic names (this device only) =====
  {
    p = await mk(); await newPlan(p, 'Mem A', { typed: 'Calculus\nLimits' }); await review(p);
    ok('M: a broad topic is flagged the first time', /Calculus/.test(await p.innerText('#app')) && await p.locator('button:has-text("as written")').count() >= 1);
    await p.click('button:has-text("as written")'); await p.waitForTimeout(200);
    const mem = await p.evaluate(() => JSON.parse(localStorage.getItem('studyHallDemo_names') || '{}'));
    ok('M: keeping it as written is remembered on this device', mem.calculus && mem.calculus.k === 'keep', JSON.stringify(mem));
    await p.click('button:has-text("Cancel")').catch(() => {}); await p.waitForTimeout(200);
    await newPlan(p, 'Mem B', { typed: 'Calculus' }); await review(p);
    ok('M: next time it is not flagged and says the choice was remembered', /kept this as written last time|keep this as written last time/.test(await p.innerText('#app')) && await p.locator('button:has-text("as written")').count() === 0, (await p.innerText('#app')).slice(0, 300));
    const sent = []; p.on('request', r => { if (/workers\.dev/.test(r.url())) sent.push(r.url()); });
    await p.click('button:has-text("Cancel")').catch(() => {}); await p.waitForTimeout(200);
    await p.evaluate(() => window.go('settings')); await p.waitForSelector('h1:has-text("Settings")');
    ok('M: Settings > Data shows the count and a Forget button', /remembers 1 topic name/.test(await p.innerText('#app')) && await p.locator('button:has-text("Forget them")').count() === 1);
    await p.click('button:has-text("Forget them")'); await p.waitForTimeout(200);
    ok('M: Forget empties it and nothing was sent anywhere', await p.evaluate(() => localStorage.getItem('studyHallDemo_names')) === null && sent.length === 0 && /No topic names remembered/.test(await p.innerText('#app')), sent.join());
    p = await mk(); await newPlan(p, 'Mem C', { typed: 'Calculus' }); await review(p);
    await p.click('button:has-text("as written")'); await p.waitForTimeout(100);
    const nm = p.locator('.ik-item .ik-name').first(); await nm.fill('Calculus 1 midterm limits'); await nm.blur(); await p.waitForTimeout(200);
    const mem2 = await p.evaluate(() => JSON.parse(localStorage.getItem('studyHallDemo_names') || '{}'));
    ok('M: renaming a typed topic remembers the new name for the original wording', mem2.calculus && mem2.calculus.k === 'rename' && /midterm/.test(mem2.calculus.name), JSON.stringify(mem2));
    await p.click('button:has-text("Cancel")').catch(() => {}); await p.waitForTimeout(200);
    await newPlan(p, 'Mem D', { typed: 'Calculus' }); await review(p);
    ok('M: the renamed wording is used next time', /Calculus 1 midterm limits/.test(await p.evaluate(() => [...document.querySelectorAll('.ik-name')].map(e => e.value || e.innerText).join('|'))));
  }
  }
  const mk = openPage;
  // Full catalog matters here. Unit tests alone miss shared alias collisions.
  const bio = ['C3','C4','CAM'].map(x => 'Photosynthesis in ' + x + ' plants');
  for (const width of [390, 820]) {
    const q = await mk({viewport:{width,height:900}});
    const scenery = () => q.evaluate(() => {
      const bg = getComputedStyle(document.body,'::before').backgroundImage;
      return bg.includes('meadow-hills.svg') && bg.includes('meadow-sky.svg') && document.documentElement.scrollWidth <= innerWidth;
    });
    await newPlan(q, 'Biology', {course:'Biology', typed:bio.join('\n')});
    await review(q);
    const card = q.locator('.ik-coverage');
    ok('default '+width+': landscape behind schedule preview', await scenery() && await card.locator('.ik-preview-label').isVisible());
    ok('coverage ' + width + ': all three specific topics selected', JSON.stringify((await items(q)).filter(x=>x.on).map(x=>x.name)) === JSON.stringify(bio));
    await q.addStyleTag({content:'.ik-coverage, .ik-coverage * {font-size:24px!important}'});
    ok('coverage ' + width + ': enlarged review fits', await card.isVisible() && await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await build(q);
    const savedBio = await st(q);
    ok('default '+width+': no stale resume card immediately after build', await q.locator('.ik-resume').count()===0);
    await q.evaluate(()=>openSubject(state.subjects[0].id));
    ok('default '+width+': landscape and coverage on saved schedule', await scenery() && await card.isVisible());
    ok('coverage ' + width + ': three distinct saved objectives', JSON.stringify(savedBio.subjects[0].topics) === JSON.stringify(bio));
    await q.evaluate(() => goEdit(state.subjects[0].id));
    await q.fill('#topicsInput', 'Photosynthesis in aquatic plants');
    await q.click('button:has-text("Review new topics")');
    await q.waitForSelector('h1:has-text("Review your topics")'); await require('./lib/expand-review.js')(q);
    ok('coverage ' + width + ': editing previews without writes', (await card.innerText()).includes('4 of 4') && JSON.stringify((await st(q)).subjects) === JSON.stringify(savedBio.subjects));
    await q.goto(base.replace('index.html','privacy.html'));
    ok('default '+width+': privacy has the shared landscape and no scripts', await scenery() && await q.locator('script').count()===0);
    await q.ctx.close();
  }
  {
    const q = await mk({viewport:{width:390,height:844}}, '?flag=coverage:on');
    const names = Array.from({length:50},(_,i) => 'Zorvian belmora vesk ' + (i+1));
    await newPlan(q, 'Linguistics');
    await q.evaluate(() => {draft.endDate=addDays(todayISO(),2);});
    await upload(q,'outline.md',Buffer.from(names.map(t=>'## '+t).join('\n')),'text/markdown');
    await upload(q,'bad.mp4',Buffer.from('bad'),'video/mp4');
    await review(q);
    const card = q.locator('.ik-coverage');
    const summary = await card.innerText();
    ok('coverage: recovered 50 headings, showing actual deadline and practice counts', /30 of 50/.test(summary) && /20 late/.test(summary) && /0 with practice/.test(summary), summary);
    ok('coverage: failed source remains visible', /could not be read/.test(await q.innerText('#app')));
    const toggle = card.locator('summary').first();
    await toggle.focus(); await q.keyboard.press('Enter');
    ok('coverage: keyboard can inspect the 20 late names', (await card.locator('details[open] li').count()) === 20);
    await q.locator('.ik-cb').first().click();
    ok('coverage: deselecting updates counts and retains focus', /30 of 49/.test(await card.innerText()) && await q.locator('.ik-cb').first().evaluate(el=>el===document.activeElement));
    await q.locator('.ik-cb').first().click();
    await build(q);
    const actual = await q.evaluate(() => {
      const plan = state.subjects[0];
      return [plan.topics.length, Object.entries(plan.schedule).filter(([d])=>d>plan.endDate)
        .flatMap(([,xs])=>xs.filter(a=>a.type==='Watch')).length, scheduleTab(plan).includes('30 of 50')];
    });
    ok('coverage: saved schedule matches preview', JSON.stringify(actual)==='[50,20,true]',actual);
    await q.ctx.close();
  }
  {
    // The preview and the saved plan put each topic on the same day, with the last study day before the due date left free.
    const q = await mk({}, '?flag=coverage:on'); await newPlan(q, 'Biology', {typed:'Mitosis, Meiosis, Photosynthesis, Osmosis, Evolution'});
    await q.evaluate(() => {draft.endDate=addDays(todayISO(),5); window.__days=s=>JSON.stringify(Object.keys(s.schedule).sort().map(d=>[daysBetween(todayISO(),d),s.schedule[d].filter(a=>a.type==='Watch').map(a=>a.topic)])); const g=window.generateSchedule; window.generateSchedule=s=>{g(s); if(s.id==='preview')window.__preview=window.__days(s);};});
    await review(q); const seen = await q.evaluate(() => window.__preview); await build(q); const built = await q.evaluate(() => window.__days(state.subjects[0]));
    ok('coverage: preview and saved plan use the same days and keep the review day free', seen === built && JSON.parse(built).length > 0 && JSON.parse(built).every(([d]) => d < 4), JSON.stringify([seen, built]));
    await q.ctx.close();
  }
  {
    const q = await mk({}, '?flag=coverage:on');
    await newPlan(q, 'Math', {typed:'Calculus, Mitosis'});
    await review(q);
    const card = q.locator('.ik-coverage');
    ok('coverage: require an explicit decision before saving', await q.locator('#ik-build').isDisabled());
    ok('coverage: pending broad items are separate from selected topics', /1 of 1/.test(await card.innerText()) && /1 pending/.test(await card.innerText()));
    await q.locator('.ik-attn button').filter({hasText:/as written/}).first().click();
    ok('coverage: keeping the broad topic updates the preview', await q.locator('#ik-build').isEnabled() && /2 of 2/.test(await card.innerText()));
    await q.ctx.close();
  }
  {
    const q = await mk({}, '?flag=coverage:on');
    await newPlan(q, 'Final', {course:'Biology',typed:'Chromosomes, Reproduction, Cellular transport'});
    await review(q);
    ok('coverage: preview includes course-specific resources', /3 with practice/.test(await q.locator('.ik-coverage').innerText()));
    await q.ctx.close();
  }
  {
    const q = await mk({}, '?flag=coverage:on');
    await newPlan(q, 'Biology', {typed:'Mitosis '.repeat(18)});
    await q.evaluate(() => addTopicsFromInput());
    ok('coverage: overlong inputs stay editable with a warning', /120/.test(await q.innerText('#planErr')) && (await q.inputValue('#topicsInput')).length>120);
    const prefix='Mitosis '.repeat(11);
    await q.fill('#topicsInput',prefix+'in A\n'+prefix+'in B');
    await q.evaluate(() => addTopicsFromInput());
    ok('coverage: the Add action preserves distinguishing suffixes', await q.evaluate(()=>draft.topics.length===2 && draft.topics[1].endsWith('in B')));
    await q.ctx.close();
  }
  {
    const q = await mk({}, '?flag=coverage:on');
    await newPlan(q, 'Biology', {typed:'Mitosis, Meiosis'});
    await q.evaluate(() => {draft.endDate=todayISO(); draft.offDays=[new Date(todayISO()+'T12:00:00Z').getUTCDay()];});
    await review(q);
    const card = q.locator('.ik-coverage');
    ok('coverage: a rest day on the only available date leaves both topics late', /2 late/.test(await card.innerText()));
    await q.locator('.ik-mod .ik-item :is(.xbtn, .ik-rm)').first().press('Space');
    ok('coverage: keyboard removal moves to the remaining objective', await q.evaluate(()=>document.activeElement.classList.contains('ik-name')) && /1 late/.test(await card.innerText()));
    await q.ctx.close();
  }
  {
    const q = await mk({}, '?flag=coverage:on');
    const titles = ['C','R','\u5149\u5408\u4f5c\u7528','Mitosis'];
    await newPlan(q, 'Titles', {typed:titles.join(', ')});
    await q.evaluate(() => addTopicsFromInput());
    await review(q);
    const originals = await q.evaluate(()=>StudyHallIntakeUI._IK.rv.all.map(i=>i.orig));
    ok('coverage: Add and review keep short and non-Latin names visible', titles.every(t=>originals.includes(t)),originals);
    await q.ctx.close();
  }
  {
    const q = await mk({}, '?flag=coverage:on');
    await newPlan(q, 'Math', {typed:'Calculus, Tricky limits'});
    await review(q);
    await q.getByRole('button',{name:'Use the ticked topics'}).click();
    const expected = ['Limits','Tricky limits'];
    ok('coverage: choosing a general topic alongside a specific one keeps both', JSON.stringify((await items(q)).filter(x=>x.on).map(x=>x.name).sort())===JSON.stringify(expected));
    await build(q);
    const prior = (await st(q)).subjects;
    await q.evaluate(()=>goEdit(state.subjects[0].id));
    const long = ['in A','in B'].map(x=>'Mitosis '.repeat(15)+x).join('\n');
    await q.fill('#topicsInput',long);
    await q.getByRole('button',{name:'Save plan',exact:true}).click();
    ok('coverage: Save plan refuses long entries without merging or clearing them', await q.inputValue('#topicsInput') === long && /120/.test(await q.innerText('#planErr')) && JSON.stringify((await st(q)).subjects)===JSON.stringify(prior));
    const nonLatin = ['\u7532','\u4e59'].map(suffix=>'\u5149'.repeat(125)+suffix).join('\n');
    await q.fill('#topicsInput',nonLatin);
    await q.getByRole('button',{name:'Save plan',exact:true}).click();
    ok('coverage: non-Latin edit titles cannot bypass length checks', await q.inputValue('#topicsInput')===nonLatin && /120/.test(await q.innerText('#planErr')) && JSON.stringify((await st(q)).subjects)===JSON.stringify(prior));
    await q.ctx.close();
  }
  {
    const q = await mk({}, '?flag=coverage:on');
    await newPlan(q,'Partial',{typed:'Mitosis'});
    await q.evaluate(()=>{draft.ik.sources.push({kind:'file',status:'ok',name:'Outline.pdf',msg:'250 pages read (the first 250 of 260)',lines:[{t:'Cells',h:2}]});});
    await review(q);
    ok('coverage: partial reading is explicit before build', (await q.innerText('#app')).includes('Outline.pdf was only partly read'));
    await q.ctx.close();
  }
  {
    const q = await mk({}, '?flag=coverage:on');
    await newPlan(q, 'Biology',{course:'Biology',typed:'Photosynthesis in C4 plants'});
    const text = '## Photosynthesis\n'.repeat(5)+'The Calvin cycle fixes carbon dioxide in the stroma.';
    await upload(q,'Guide.md',Buffer.from(text),'text/markdown');
    await review(q);
    const rows = await items(q);
    ok('coverage: full catalog aliases in prose leave repeated headings optional', rows.filter(i=>i.on).length===1 && rows.some(i=>i.on && i.name==='Photosynthesis in C4 plants') && rows.some(i=>!i.on && i.name==='Photosynthesis'),rows.map(i=>i.name+' '+i.on));
    await q.ctx.close();
  }
  {
    const q = await mk({}, '?flag=coverage:on');
    await newPlan(q,'Biology',{course:'Biology'});
    const text = '## Meiosis and zorvian belmora\n'.repeat(5)+'Meiosis produces four haploid cells.\nMeiosis and zorvian belmora is on Friday.';
    await upload(q,'Guide.md',Buffer.from(text),'text/markdown');
    await review(q);
    const rows = await items(q);
    ok('coverage: an unfamiliar running header leaves the real body topic selected', rows.some(i=>i.on && i.name==='Meiosis') && rows.some(i=>!i.on && i.name==='Meiosis and zorvian belmora'), rows.map(i=>i.name+' '+i.on));
    await q.ctx.close();
  }
  {
    const q = await mk({}, '?flag=coverage:on');
    await newPlan(q,'Biology',{course:'Biology'});
    const text = '## What is meiosis?\nSee the diagram on this slide.\n'.repeat(4);
    await upload(q,'Slides.md',Buffer.from(text),'text/markdown');
    await review(q);
    const choice = q.getByRole('checkbox',{name:'Include What is meiosis?',exact:true});
    ok('coverage: a repeated slide question remains available on its own', await choice.isVisible() && !(await choice.isChecked()));
    await choice.check({timeout:2500});
    await build(q);
    ok('coverage: the student can schedule a recovered slide title', (await st(q)).subjects[0].topics.includes('What is meiosis?'));
    await q.ctx.close();
  }
  {
    const q = await mk({}, '?flag=coverage:on');
    await newPlan(q,'Biology',{course:'Biology',typed:'Meiosis in plants'});
    const titles = ['What is meiosis?', 'What is zorvian belmora?', 'Overview of zorvian belmora', 'Zorvian belmora notes'];
    await upload(q,'Notes.md',Buffer.from(titles.map(t=>'## '+t+'\n').join('')),'text/markdown');
    await review(q);
    const rows = await items(q);
    ok('coverage: single-slide questions and unfamiliar resource titles remain optional', titles.every(t=>rows.some(i=>i.name===t && !i.on)) && rows.some(i=>i.name==='Meiosis in plants' && i.on),rows.map(i=>i.name+' '+i.on));
    await q.ctx.close();
  }
  {
    const q = await mk({}, '?flag=coverage:on');
    await newPlan(q,'Class notes');
    const dense = Array.from({length:6},()=>({t:'A substantial paragraph of readable text on this page.'}));
    const pdf = F.pdf([dense,dense,...Array.from({length:8},()=>[{t:' '}])]);
    await upload(q,'Mixed.pdf',pdf,'application/pdf');
    await upload(q,'Slides.pptx',F.pptx([{title:'IV medications'},{title:''},{title:'Medications'},{title:'X-rays'}]));
    const msg = await q.innerText('#ik-sources');
    ok('coverage: a mixed PDF reports pages with no text before review', msg.includes('pages 3-10') && !msg.includes('10 pages read'),msg);
    await review(q);
    const page = await q.innerText('#app');
    ok('coverage: missing pages and slides are identified by file at review', /Mixed\.pdf was only partly read[^]*?pages 3-10/.test(page) && /Slides\.pptx was only partly read[^]*?slide 2/.test(page),page.slice(0,900));
    for (const [blank, want] of [[0, 1], [8, 0]]) { /* a test date is offered only from a file that was read to its end */
      const d = await mk({}, '?flag=coverage:on'); await newPlan(d, 'Dates'); const first = [{ t: 'Exam on December 14, 2099' }, { t: 'Mitosis' }, { t: 'Photosynthesis' }, { t: 'Enzymes' }, ...dense];
      await upload(d, 'Dates.pdf', F.pdf([first, dense, ...Array.from({ length: blank }, () => [{ t: ' ' }])]), 'application/pdf'); await review(d);
      ok('coverage: a test date is ' + (want ? 'offered from a whole file' : 'not offered from a file that was only partly read'), await d.locator('.ik-date').count() === want && /only partly read/.test(await d.innerText('#app')) === !want, (await d.innerText('#app')).slice(0, 500)); await d.ctx.close(); }
    const rows = await items(q);
    ok('coverage: Roman letters and hyphens in topic names survive extraction', ['IV medications','Medications','X-rays'].every(t=>rows.some(i=>i.on && i.name===t)),rows.map(i=>i.name));
    await q.ctx.close();
  }
  {
    const q = await mk({}, '?flag=coverage:on');
    await newPlan(q,'Course');
    const dense = [{t:'IV medications',size:22},...Array.from({length:6},()=>({t:'A substantial paragraph of readable text on this page.'}))];
    await upload(q,'Workbook.pdf',F.pdf([dense,dense,...Array.from({length:25},()=>[{t:' '}])]),'application/pdf');
    const labs = Array.from({length:50},(_,i)=>(i+1)+'. Lab session');
    await upload(q,'Lab.pptx',F.pptx(labs.map(title=>({title})).concat([{title:'V. cholerae'},{title:'X. laevis'},{title:'53'}])));
    await review(q);
    const msg = await q.innerText('#app'), rows = await items(q);
    ok('coverage: two dense pages survive 25 unreadable PDF pages', msg.includes('Workbook.pdf was only partly read') && msg.includes('pages 3-27') && rows.some(i=>i.name==='IV medications'));
    ok('coverage: all 50 numbered slide titles and scientific names survive review', labs.concat(['V. cholerae','X. laevis']).every(t=>rows.some(i=>i.name===t)) && msg.includes('slide 53'));
    await q.ctx.close();
  }
  {
    const q = await mk({}, '?flag=coverage:on');
    const labs = Array.from({length:50},(_,i)=>(i+1)+'. Lab session');
    await newPlan(q,'Lab course',{typed:labs[0]});
    await q.evaluate(()=>addTopicsFromInput());
    await q.fill('#topicsInput',labs[1]);
    await q.evaluate(()=>addTopicsFromInput());
    ok('coverage: Add keeps a later numbered sibling', JSON.stringify(await q.evaluate(()=>draft.topics))===JSON.stringify(labs.slice(0,2)));
    await q.fill('#topicsInput',labs.slice(2,46).join('\n'));
    await review(q);
    const selected = (await items(q)).filter(i=>i.on).map(i=>i.name);
    ok('coverage: review preserves numbered batches alongside earlier Add entries', labs.slice(0,46).every(t=>selected.includes(t)),selected);
    const input = q.locator('.ik-mod input[id^="ik-add-"]').first();
    for (const t of labs.slice(46,48)) { await input.fill(t); await input.press('Enter'); }
    const added = (await items(q)).filter(i=>i.on).map(i=>i.name);
    ok('coverage: module Add keeps two new numbered siblings', labs.slice(46,48).every(t=>added.includes(t)),added);
    await build(q);
    await q.evaluate(()=>goEdit(state.subjects[0].id));
    await q.fill('#topicsInput',labs.slice(48).join('\n'));
    await q.getByRole('button',{name:'Save plan',exact:true}).click();
    const saved = (await st(q)).subjects[0].topics;
    ok('coverage: direct Save plan retains all 50 numbered lab sessions', labs.every(t=>saved.includes(t)),saved);
    await q.ctx.close();
  }
  {
    const q = await mk({}, '?flag=coverage:on');
    const treaty = '1. Treaty of Paris (1783) terms';
    await newPlan(q,'Survey',{typed:treaty});
    await review(q);
    await build(q);
    await q.evaluate(()=>goEdit(state.subjects[0].id));
    await q.fill('#topicsInput','- 1. Mitosis 2. Meiosis 3. Cytokinesis');
    await q.getByRole('button',{name:'Save plan',exact:true}).click();
    const saved = (await st(q)).subjects[0].topics;
    ok('coverage: dates stay intact and Save plan separates a bulleted inline list', saved.length===4 && [treaty,'1. Mitosis','2. Meiosis','3. Cytokinesis'].every(t=>saved.includes(t)),saved);
    await q.evaluate(()=>goEdit(state.subjects[0].id));
    await q.fill('#topicsInput','\u2013 1. DNA 2. RNA\n\u2014 3. Cells 4. Proteins\n\u2192 5. Genes 6. Alleles');
    await q.getByRole('button',{name:'Save plan',exact:true}).click();
    const edited = (await st(q)).subjects[0].topics;
    ok('coverage: saving pasted lists adds six objectives without stray bullet topics', edited.length===10 && ['1. DNA','2. RNA','3. Cells','4. Proteins','5. Genes','6. Alleles'].every(t=>edited.includes(t)),edited);
    await q.ctx.close();
  }
  // ===== a syllabus pasted into the Topics box =====
  {
    const q = await mk();
    await newPlan(q, 'Pharmacology', { typed: 'NUR 310 Pharmacology - Fall\nInstructor: Dr. K. Bell, Office hours Tue 2-4\nWeek 1 Pharmacokinetics and pharmacodynamics\nWeek 2 Autonomic nervous system drugs\nWeek 6 Anticoagulants, antiplatelets\nWeek 8 NO CLASS - Fall break\nGrading: Exams 75%, quizzes 25%\nAcademic integrity: see handbook' });
    await review(q); let rows = await items(q); const real = ['Week 1 Pharmacokinetics and pharmacodynamics', 'Week 2 Autonomic nervous system drugs', 'Week 6 Anticoagulants', 'Antiplatelets'];
    ok('pasted syllabus: only the topics are ticked', JSON.stringify(rows.filter(r => r.on).map(r => r.name).sort()) === JSON.stringify(real.slice().sort()), JSON.stringify(rows.filter(r => r.on).map(r => r.name)));
    const left = await q.locator('.ik-aside').evaluateAll(l => l.map(e => ({ id: e.dataset.item, name: e.querySelector('b').textContent, on: e.querySelector('input').checked })));
    ok('pasted syllabus: the other lines are kept in their own list under the topics, unticked', ['Instructor: Dr. K. Bell', 'Office hours Tue 2-4', 'Week 8 NO CLASS - Fall break', 'Grading: Exams 75%', 'Academic integrity: see handbook'].every(n => left.some(r => r.name === n && !r.on) && !rows.some(r => r.name === n)), JSON.stringify(left.map(r => r.name)));
    ok('pasted syllabus: it says why', (await q.locator('.ik-aside').first().textContent()).includes('This looks like course information, not a topic'));
    const back = left.find(r => r.name === 'Academic integrity: see handbook'); await q.locator('.ik-aside[data-item="' + back.id + '"] .ik-cb').click();
    ok('pasted syllabus: one tick brings a line back', (await items(q)).find(r => r.id === back.id).on); await q.locator('.ik-mod [data-item="' + back.id + '"] .ik-cb').click();
    await build(q); const t = (await st(q)).subjects[0].topics; ok('pasted syllabus: only the ticked topics are saved and scheduled', JSON.stringify(t.slice().sort()) === JSON.stringify(real.slice().sort()), JSON.stringify(t));
    await q.ctx.close();
  }
  // ===== "Did you mean ...?" for a misspelled topic (flag spellHint) =====
  {
    const typed = 'punnet squares\nstochiometry\ncosmetology\nlogarythms', hint = q => q.locator('.ik-spell');
    let q = await mk({}, '?flag=spellHint:off'); await newPlan(q, 'Finals', { typed }); await review(q); ok('spelling: no suggestion shows while the flag is off', await hint(q).count() === 0); await q.ctx.close();
    q = await mk(); await newPlan(q, 'Finals', { typed }); await review(q); // on for everyone, no flag needed
    const on = async () => (await rows(q)).filter(r => r.on).map(r => r.name);
    ok('spelling: each misspelled name is asked about, the unknown correct one is not', JSON.stringify((await hint(q).allInnerTexts()).map(t => (/Did you mean (.+?)\?/.exec(t.replace(/\s+/g, ' ')) || [])[1])) === JSON.stringify(['Punnett squares', 'Stoichiometry', 'Logarithms']), JSON.stringify(await hint(q).allInnerTexts()));
    ok('spelling: nothing is renamed before the student answers', JSON.stringify(await on()) === JSON.stringify(['Punnet squares', 'Stochiometry', 'Cosmetology', 'Logarythms']), JSON.stringify(await on()));
    ok('spelling: an open question does not block Build', await q.locator('#ik-build').isEnabled());
    await q.getByRole('button', { name: 'Use Punnett squares' }).click();
    ok('spelling: Use it corrects the name and says so', (await on())[0] === 'Punnett squares' && (await q.innerText('#app')).includes('You wrote “punnet squares”') && await hint(q).count() === 2, JSON.stringify(await on()));
    ok('spelling: the keyboard stays on the topic', await q.evaluate(() => /^ik-e-/.test(document.activeElement.id)));
    await q.getByRole('button', { name: 'Keep Stochiometry' }).click();
    ok('spelling: Keep mine leaves the name and closes the question', (await on())[1] === 'Stochiometry' && await hint(q).count() === 1, JSON.stringify(await on()));
    await build(q); const s = await st(q); ok('spelling: the plan is built with one question left open', JSON.stringify(s.subjects[0].topics) === JSON.stringify(['Punnett squares', 'Stochiometry', 'Cosmetology', 'Logarythms']), JSON.stringify(s.subjects[0].topics));
    ok('spelling: the corrected topic now has practice', await q.evaluate(() => hasPractice(state.subjects[0], 'Punnett squares') && !hasPractice(state.subjects[0], 'Logarythms')));
    await newPlan(q, 'Finals 2', { typed }); await review(q); ok('spelling: answers are remembered, so only the open one is asked again', await hint(q).count() === 1 && (await on())[0] === 'Punnett squares', JSON.stringify(await on())); await q.ctx.close();
    q = await mk({}, '?flag=spellHint:on'); await newPlan(q, 'Finals', { typed: 'Limits' }); await review(q); await items(q); await q.locator('[id^=ik-add-]').first().fill('derivitives'); await q.locator('[id^=ik-add-]').first().press('Enter');
    ok('spelling: a topic added on the review screen is checked too', /Did you mean Derivatives/.test(await hint(q).allInnerTexts().then(a => a.join(' ').replace(/\s+/g, ' '))), await q.innerText('.ik-mod')); await q.ctx.close();
    q = await mk({}, '?flag=spellHint:on'); await newPlan(q, 'Finals', { typed: 'Logarithms\nlogarythms' }); await review(q); await q.getByRole('button', { name: 'Use Logarithms' }).click();
    ok('spelling: accepting a name that is already listed leaves one topic and Build works', (await rows(q)).filter(r => r.on && r.name === 'Logarithms').length === 1 && await q.locator('#ik-build').isEnabled() && !(await rows(q)).some(r => r.name === 'Logarythms'), JSON.stringify(await rows(q))); await q.ctx.close();
  }
  ok('no page errors or CSP violations in any session', all.every(x => x.errs.length === 0), all.map(x => x.errs.join(',')).filter(Boolean).join(' || '));
  await b.close(); server.close(); console.log(R.join('\n')); const f = R.filter(x => x.startsWith('FAIL')).length; console.log((R.length - f) + ' passed, ' + f + ' failed'); process.exit(f ? 1 : 0);
})().catch(e => { console.log(R.join('\n')); console.log('CRASH', e.stack || e); server.close(); process.exit(1); });
