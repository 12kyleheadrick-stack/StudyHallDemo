// Golden set for video suggestions: how a search is worded, and which results may be shown. Offline and free.
// The "bad" titles for Calculus II are the ones a student really got on 2026-12-20; the rest are written by hand in the style of real results.
import { buildQuery, cleanSubject, cleanTopic, rankVideos, sameWord } from '../server/video-rank.js';
let pass = 0, fail = 0;
const ok = (n, c, d) => { if (c) pass++; else fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : ' -> ' + (typeof d === 'string' ? d : JSON.stringify(d)))); };
const eq = (n, a, b) => ok(n, a === b, a);

// ---- the search text
const SYL = 'MAC 2312 Calculus II syllabus';
for (const [from, to] of [[SYL, 'calculus 2'], ['BSC2010 - Biology I Fall 2026', 'biology 1'], ['Biology final exam', 'biology'], ['AP US History Midterm', 'ap us history'], ['CHEM 1411 Exam 3', 'chemistry'], ['Exam 2', ''], ['FINAL_STUDY_GUIDE_v2.docx', ''],
  ['Mrs. Johnson 3rd period chem test', 'chem'], ['World History test friday', 'world history'], ['To Kill a Mockingbird test', 'to kill a mockingbird'], ['Algebra 1 final', 'algebra 1'], ['English 11 Honors', 'english 11'], ['Biology', 'biology'], ['', '']]) eq('plan name "' + from + '" is searched as "' + to + '"', cleanSubject(from), to);
for (const [from, to] of [['7.3 Punnett squares', 'Punnett squares'], ['Chapter 4: The Cold War', 'The Cold War'], ['Week 3 - Mitosis', 'Mitosis'], ['2. Osmosis', 'Osmosis'], ['Partial fractions (7.4)', 'Partial fractions'], ['World War 2', 'World War 2'], ['3D shapes', '3D shapes'], ['Unit 5', 'Unit 5'], ['Newton\u2019s laws', "Newton's laws"]]) eq('topic "' + from + '" is searched as "' + to + '"', cleanTopic(from), to);
eq('the four reported topics: topic plus a clean course name', buildQuery({ subject: SYL, topic: 'Trigonometric integrals', module: 'Chapter 7: Integration techniques' }), 'Trigonometric integrals calculus 2');
eq('a vague topic borrows its chapter', buildQuery({ subject: 'Math test', topic: 'Applications', module: 'Derivatives' }), 'Applications derivatives math');
eq('a plan name that says nothing borrows the chapter', buildQuery({ subject: 'Exam 2', topic: 'Entropy', module: 'Thermodynamics' }), 'Entropy thermodynamics');
eq('a course word already in the topic is not repeated', buildQuery({ subject: 'Photosynthesis test', topic: 'Photosynthesis', module: '' }), 'Photosynthesis');

// ---- word matching
for (const [a, b] of [['integral', 'integration'], ['trigonometric', 'trigonometry'], ['fractions', 'fraction'], ['theories', 'theory'], ['revolution', 'revolutionary']]) ok(a + ' matches ' + b, sameWord(a, b));
for (const [a, b] of [['mitosis', 'meiosis'], ['integers', 'integral'], ['isotope', 'isotonic'], ['polymer', 'polynomial'], ['respiration', 'respiratory'], ['cold', 'colt']]) ok(a + ' does not match ' + b, !sameWord(a, b));

// ---- the golden set: [title, channel, minutes, extra]
const V = ([title, channel, min, o], i) => ({ id: 'v' + i, title, channel, durationSec: min * 60, description: '', tags: [], category: '27', lang: 'en', views: 20000, embeddable: true, pos: i, ...o });
const run = (want, list) => rankVideos(list.map(V), { level: 'Moderate', ...want }).map(x => x.v.title);
const REVIEW = ['Calculus 2 Final Exam Review', 'JK Math', 182, { views: 400000, description: 'Integration by parts, trigonometric integrals, trigonometric substitution, partial fractions, improper integrals, strategy for integration', tags: ['trigonometric substitution', 'partial fractions'] }];
const REPORTED = [['12th | eg 4.23 | Inverse trigonometric functions | State Board | ram maths', 'ram maths', 7.9], ['Vector Calculus-Quarter 1-Final Exam - Sample Question 1', 'Shawn Firouzian', 7.7], ['INTERMEDIATE FORMS', 'CH-08:ARYABHATT', 27.3],
  ['Calculus 2 Final Exam Review -', 'The Organic Chemistry Tutor', 50.5, { views: 3e6, description: 'integration, series, trigonometric integrals' }], REVIEW, ['Calc 2 is genuinely one of the HARDEST classes\u{1F62D} @juiceditup  #college #math #physics #engineering', 'Mack Harrison', 1.6, { category: '22' }],
  ["Short Trick - Eigen Value I Linear Algebra Engineering Maths for GATE ESE by Priyanka Sharma Ma'am", 'IMS GATE ACADEMY', 0.9]];
for (const topic of ['Trigonometric integrals', 'Trigonometric substitution', 'Partial fractions', 'Strategy for integration']) ok('none of the reported wrong videos is shown for "' + topic + '"', run({ subject: SYL, topic }, REPORTED).length === 0, run({ subject: SYL, topic }, REPORTED));
const first = (name, want, good, bad) => { const r = run(want, [...bad, ...good]); ok(name + ': a real lesson comes first', good.some(g => g[0] === r[0]), r); return r; };
first('Trigonometric integrals', { subject: SYL, topic: 'Trigonometric integrals' }, [['Trigonometric Integrals | Calculus 2 Lesson 13', 'JK Math', 35], ['Trigonometric Integrals', 'The Organic Chemistry Tutor', 31]], REPORTED);
first('Partial fractions', { subject: SYL, topic: 'Partial fractions' }, [['Integration By Partial Fractions', 'The Organic Chemistry Tutor', 41], ['Partial Fraction Decomposition', 'The Organic Chemistry Tutor', 14]], REPORTED);
first('Strategy for integration', { subject: SYL, topic: 'Strategy for integration' }, [['What Integration Technique Should I Use? (trig sub, u sub, partial fractions) calculus 2', 'blackpenredpen', 23], ['Advanced Strategy for Integration in Calculus', 'Professor Dave Explains', 16]], REPORTED);
first('Entropy with a meaningless plan name', { subject: 'Exam 2', module: 'Thermodynamics', topic: 'Entropy' }, [['What is entropy? - Jeff Phillips', 'TED-Ed', 5]], [['Entropy (official music video)', 'Some Band', 4, { category: '10', views: 9e7 }], ['Thermodynamics full course', 'X', 400]]);
first('WWI alliances: abbreviations and Roman numerals match', { subject: 'World History', topic: 'WWI alliances' }, [['Alliances leading to World War I', 'Khan Academy', 5]], [['World War 2 alliances explained', 'X', 9], ['The Cold War in 10 minutes', 'X', 10]]);
first('Mitosis is not meiosis', { subject: 'Biology', topic: 'Mitosis' }, [['Mitosis: The Amazing Cell Process', 'Amoeba Sisters', 8]], [['Meiosis (updated)', 'Amoeba Sisters', 7, { views: 1e7 }]]);
first('Applications of derivatives', { subject: 'Calculus', module: 'Derivatives', topic: 'Applications' }, [['Application of Derivatives', 'The Organic Chemistry Tutor', 13]], [['Applications of matrices', 'X', 9], ['10 applications you need on your phone', 'X', 8, { category: '28' }]]);
const T = { subject: SYL, topic: 'Improper integrals' }, G = ['Improper Integrals', 'Someone', 15];
const beats = (name, other, want = T) => { const r = run(want, [other, G]); ok(name, r[0] === G[0] && r.length === 2, r); }, gone = (name, other, want = T) => { const r = run(want, [other, G]); ok(name, r.length === 1 && r[0] === G[0], r); };
beats('a 15 minute lesson beats a 3 hour lecture', ['Improper Integrals lecture', 'Someone', 180]);
beats('the right course number beats the wrong one', ['Calculus 3 improper integrals', 'Someone', 15]);
beats('a general lesson beats one for another country\u2019s exam', ['Improper integrals JEE class 12', 'Someone', 15]);
beats('a playable video beats one that cannot be embedded', ['Improper integrals explained', 'Someone', 15, { embeddable: false }]);
gone('shorts are never shown', ['Improper integrals #shorts', 'Someone', 3]); gone('videos under 2 minutes are never shown', ['Improper integrals', 'Other', 1]); gone('removed or live videos (no length) are never shown', ['Improper integrals live', 'Other', 0]);
gone('a lesson spoken in another language is not shown', ['Improper integrals', 'Other', 15, { lang: 'hi' }]); gone('a title in another language is not shown', ['Improper integrals in Hindi', 'Other', 15, { lang: '' }]); gone('a title in another script is not shown', ['Improper integrals \u0905\u0928\u0941\u091a\u093f\u0924 \u0938\u092e\u093e\u0915\u0932', 'Other', 15, { lang: '' }]);
ok('a Spanish class may get Spanish-language lessons', run({ subject: 'Spanish 2', topic: 'Preterite vs imperfect' }, [['Preterite vs Imperfect en espa\u00f1ol', 'Profe', 8, { lang: 'es' }]]).length === 1);
ok('a student who asks for the final review gets it', run({ subject: 'Calculus 2', topic: 'Final exam review' }, [REVIEW]).length === 1);
ok('no match means an empty list, never a random video', run({ subject: 'Biology', topic: 'Krebs cycle' }, [['My morning routine', 'X', 10], ['Learn to ride a cycle', 'X', 10], ['Biology class tour', 'X', 12]]).length === 0);
ok('missing fields do not break the ranking', rankVideos([{ id: 'x', title: 'Mitosis', durationSec: 600 }], { topic: 'Mitosis' }).length === 1 && rankVideos([], {}).length === 0);
console.log(pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
