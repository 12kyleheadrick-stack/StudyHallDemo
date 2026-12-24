#!/usr/bin/env node
// Goal reader (goal.js): what the student writes -> what the plan does. Run: node tests/goal.test.js
const G = require('../goal.js'); let pass = 0, fail = 0; const T = '2026-12-24'; // a Thursday
const ok = (n, c, d) => { if (c) { pass++; console.log('PASS ' + n); } else { fail++; console.log('FAIL ' + n + '  ' + JSON.stringify(d)); } };
const short = g => { const o = {}; if (g.scope) o.only = G.scopeText(g.scope); if (g.skip) o.skip = G.scopeText(g.skip); if (g.exam) o.exam = g.exam; if (g.review) o.review = 1; if (g.balance) o.bal = g.balance; if (g.date) o.date = g.date; if (g.off) o.off = g.off.join(''); return o; };
const rows = [
  /* Kyle's own words */
  ['I want it to teach me the week through 6-8 material only', { only: 'weeks 6 to 8' }],
  ['I want to be prepared for exam 1. Im reviewing and its in 1 week. Ive already learned it but i want to watch more videos on the topics and more practice problems', { exam: 1, review: 1, bal: 'More of Both', date: '2026-12-31' }],
  ['teach me weeks 6-8 only', { only: 'weeks 6 to 8' }],
  ['I already learned it, give me more videos and practice for exam 1 in a week', { exam: 1, review: 1, bal: 'More of Both', date: '2026-12-31' }],
  /* which part */
  ['Just chapter 5', { only: 'chapter 5' }], ['Chapters 3, 4 and 7 please', { only: 'chapters 3, 4 and 7' }], ['units 2 & 3', { only: 'units 2 and 3' }], ['chapter 3 to chapter 5', { only: 'chapters 3 to 5' }],
  ['everything up to week 4', { only: 'weeks 1 to 4' }], ['Skip week 3', { skip: 'week 3' }], ['Everything except chapters 1 and 2', { skip: 'chapters 1 and 2' }], ['weeks 1-6 except week 4', { only: 'weeks 1 to 3, 5 and 6' }],
  ['I already know chapters 1-3, teach me chapters 4-6', { only: 'chapters 4 to 6' }], ['I already know chapters 1 to 3', { skip: 'chapters 1 to 3' }], ['I already learned weeks 6-8 but want more practice', { only: 'weeks 6 to 8', review: 1, bal: 'More Practice' }],
  ['wk 6 through 8', { only: 'weeks 6 to 8' }], ['Focus on modules 2-4', { only: 'modules 2 to 4' }],
  /* when, not what */
  ['My exam is in week 8', {}], ['My midterm is in 10 days', { date: '2027-01-03' }], ['I have two weeks to study', { date: '2027-01-07' }], ['Test tomorrow, cram it', { date: '2026-12-25' }], ['I have a final in a month', { date: '2027-01-24' }], ['be ready within 3 weeks', { date: '2027-01-14' }],
  ['I missed 2 weeks of class', {}], ['I was sick for a week', {}], ['I learned this 3 weeks ago', { review: 1 }], ['Skip week 3, week 5', { skip: 'weeks 3 and 5' }], ['The exam has 20 questions', {}], ['it is worth 2 weeks of homework', {}],
  /* videos and practice */
  ['More videos', { bal: 'More Videos' }], ['lots of practice problems', { bal: 'More Practice' }], ['only practice questions', { bal: 'Mostly Practice' }], ['no videos, just practice', { bal: 'Mostly Practice' }], ['I don\'t want videos', { bal: 'More Practice' }], ['mostly videos', { bal: 'Mostly Videos' }],
  ['videos and practice problems', {}], ['I understand basic algebra but struggle with word problems. Focus on the skills I need to improve.', {}],
  /* review or new */
  ['Just a quick review of everything', { review: 1 }], ['I need to learn the concepts in this review packet, not just memorize the answers.', {}], ['I never learned this', {}], ['I haven\'t learned it yet, teach me from the beginning', {}], ['I already understand the basics, so focus on advanced problems and exam preparation.', { bal: 'More Practice' }], ['help me brush up on fractions', { review: 1 }],
  /* days */
  ['only on weekends', { off: '12345' }], ['no weekends', { off: '06' }], ['weekdays only', { off: '06' }], ['I can\'t study on Fridays', { off: '5' }], ['not on Tuesday and Thursday', { off: '24' }], ['test on Friday', { date: '2026-12-25' }], ['I have tests on Fridays', {}],
  /* negations: the second independent review found these read backwards */
  ['everything but week 3', { skip: 'week 3' }], ['all weeks but week 3', { skip: 'week 3' }], ['no week 3', { skip: 'week 3' }], ['No chapter 4 please', { skip: 'chapter 4' }], ['don\'t teach me weeks 1-5', { skip: 'weeks 1 to 5' }], ['dont include chapter 2', { skip: 'chapter 2' }],
  ['exclude chapter 4', { skip: 'chapter 4' }], ['omit chapter 4', { skip: 'chapter 4' }], ['remove chapter 4', { skip: 'chapter 4' }], ['not week 3', { skip: 'week 3' }], ['I don’t need chapters 1 and 2', { skip: 'chapters 1 and 2' }],
  ['don\'t skip week 3', {}], ['I don\'t have to skip week 3', {}], ['I did not finish week 3', {}], ['I haven\'t finished chapter 2', {}], ['I don\'t understand chapter 5', {}], ['not just week 3', {}], ['I finished chapter 2 but not chapter 3', { skip: 'chapter 2' }], ['I know chapters 1-3 but not 4', { skip: 'chapters 1 to 3' }],
  ['I do not want videos, just week 3', { only: 'week 3', bal: 'More Practice' }],
  /* several parts */
  ['units 1 and 2, chapter 7', {}], ['chapters 3-5 and units 2', {}], ['skip week 1 and do week 2', { only: 'week 2' }], ['skip week 1 through 3 and teach me week 4', { only: 'week 4' }], ['skip week 1 and also week 5', { skip: 'weeks 1 and 5' }],
  ['weeks 6-8 but not 7', { only: 'weeks 6 and 8' }], ['chapters 3-5 but skip 4', { only: 'chapters 3 and 5' }], ['chapters 1-3 and 5', { only: 'chapters 1 to 3 and 5' }], ['weeks 1-8 except 3 and 4', { only: 'weeks 1, 2 and 5 to 8' }],
  ['from week 6 onward', { only: 'week 6 onward' }], ['week 6 and up', { only: 'week 6 onward' }], ['starting from chapter 4', { only: 'chapter 4 onward' }], ['chapters 4+', { only: 'chapter 4 onward' }], ['everything after week 5', { only: 'week 6 onward' }], ['everything before chapter 4', { only: 'chapters 1 to 3' }],
  ['I alredy know weeks 1-3, start at week 4', { only: 'week 4 onward' }], ['Focus on chapter 5 but cover everything', {}], ['more time on chapter 3', {}], ['start with chapter 3', {}], ['weks 6-8', { only: 'weeks 6 to 8' }], ['chaptr 5 only', { only: 'chapter 5' }], ['weeks six to eight', { only: 'weeks 6 to 8' }], ['chapter five', { only: 'chapter 5' }], ['the first 3 chapters', { only: 'chapters 1 to 3' }],
  ['my test on weeks 1-4 is in 5 days', { only: 'weeks 1 to 4', date: '2026-12-29' }], ['The exam is on chapters 4-6', { only: 'chapters 4 to 6' }], ['my test is on week 8', {}], ['test after week 5', {}], ['we are in chapter 5', {}], ['chapter 2 section 1', { only: 'chapter 2' }], ['weeks 6-8, 2 hours a day', { only: 'weeks 6 to 8' }],
  /* real dates */
  ['my test is january 5', { date: '2027-01-05' }], ['exam on 1/5', { date: '2027-01-05' }], ['my final is Dec 30th', { date: '2026-12-30' }], ['quiz jan. 12', { date: '2027-01-12' }], ['exam is this friday', { date: '2026-12-25' }], ['exam is next friday', { date: '2027-01-01' }], ['my exam is next week', { date: '2026-12-28' }], ['2 weeks until my exam', { date: '2027-01-07' }], ['I learnt this in 2 weeks, exam in 3 weeks', { review: 1, date: '2027-01-14' }], ['exam on 13/45', {}], ['test on Feb 30', {}], ['I may 5 times review', {}], ['chapter 5, exam on 1/12', { only: 'chapter 5', date: '2027-01-12' }],
  /* balance, exam number, days */
  ['no practice on weekends', { off: '06' }], ['not just videos, also practice', {}], ['more than just videos', {}], ['I failed exam 1, get me ready for exam 2', { exam: 2 }], ['exams 1 and 2', {}], ['only study monday and wednesday', { off: '02456' }], ['I can only study on tuesdays and thursdays', { off: '01356' }],
  /* nothing to steer */
  ['', {}], ['Teach me everything I need to know to complete these calculus problems, including the foundational algebra skills.', {}], ['I have a biology exam coming up. Build a schedule that teaches me the material from the beginning.', {}], ['<img src=x onerror=alert(1)>', {}], ['week', {}], ['5 chapters', {}], ['World War 2', {}], ['Section 8 housing policy', { only: 'section 8' }]
];
for (const [t, want] of rows) { const got = short(G.read(t, T)); ok('"' + t.slice(0, 80) + '"', JSON.stringify(Object.entries(got).sort()) === JSON.stringify(Object.entries(want).sort()), { got, want }); }
const unseen = []; for (const [t] of rows) { const g = G.read(t, T), n = Object.keys(short(g)).length; if (g.chips.length !== n) unseen.push(t); }
ok('every choice is shown to the student', !unseen.length, unseen);
const L = s => s.split('\n').map(t => ({ t })), kept = (s, goal) => { const r = G.inScope(L(s), G.read(goal, T)); return r && s.split('\n').filter((_, i) => r.keep[i]).join('/'); };
const S = 'Biology 101\nWeek 5: Enzymes\nWeek 6: Photosynthesis\nLight reactions\nWeek 7 - Respiration\nWeek 8 Mitosis\nWeek 9: Meiosis\nWeek 10: Review';
ok('weeks: headings, with the lines under them', kept(S, 'weeks 6-8 only') === 'Week 6: Photosynthesis/Light reactions/Week 7 - Respiration/Week 8 Mitosis', kept(S, 'weeks 6-8 only'));
ok('leave out: everything else stays, also the title', kept(S, 'skip week 6') === 'Biology 101/Week 5: Enzymes/Week 7 - Respiration/Week 8 Mitosis/Week 9: Meiosis/Week 10: Review', kept(S, 'skip week 6'));
ok('a table with a Week column', kept('Week\tTopic\n5\tEnzymes\n6\tPhotosynthesis\n7-8\tCells\n9\tMeiosis', 'weeks 6 to 8') === '6\tPhotosynthesis/7-8\tCells', kept('Week\tTopic\n5\tEnzymes\n6\tPhotosynthesis\n7-8\tCells\n9\tMeiosis', 'weeks 6 to 8'));
ok('chapters by section number', kept('4.1 Slope\n5.1 Factoring\n5.2 Quadratics\n6.1 Roots', 'chapter 5') === '5.1 Factoring/5.2 Quadratics');
ok('chapters inside a week table', kept('Week 1 | Ch. 2 Atoms\nWeek 2 | Ch. 3 Bonds\nWeek 3 | Ch. 4 Gases', 'chapter 3') === 'Week 2 | Ch. 3 Bonds');
ok('no such numbers: null, so nothing is guessed', G.inScope(L('Enzymes\nMitosis'), G.read('weeks 6-8', T)) === null);
ok('other numbers only: nothing is kept, and the caller is told which there are', (r => !r.some && r.seen.join() === '1,2')(G.inScope(L('Week 1: A\nWeek 2: B'), G.read('weeks 6-8', T))));
const X = 'Week 1: Atoms\nWeek 2: Bonds\nWeek 3: Exam 1\nWeek 4: Gases\nWeek 5: Acids\nWeek 6: Exam 2\nWeek 7: Salts';
ok('exam 1: what comes before it', kept(X, 'prepare for exam 1') === 'Week 1: Atoms/Week 2: Bonds', kept(X, 'prepare for exam 1')); ok('exam 2: what comes between', kept(X, 'help me with test 2') === 'Week 4: Gases/Week 5: Acids', kept(X, 'help me with test 2'));
ok('a study guide titled Exam 1 is used whole', G.inScope(L('Exam 1 study guide\nAtoms\nBonds\nGases'), G.read('exam 1', T)) === null);
const t0 = Date.now(); for (const s of ['week '.repeat(120), 'chapter 1, '.repeat(55), '1'.repeat(600), 'only just '.repeat(60), 'more '.repeat(120)]) G.read(s, T); ok('odd text is read quickly', Date.now() - t0 < 300, Date.now() - t0);
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
