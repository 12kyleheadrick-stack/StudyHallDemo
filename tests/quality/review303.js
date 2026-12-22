// Inputs that an independent reviewer used to break the layout reader (PR 303). Each was read right before that change, so it has to stay right.
const lines = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('\n');
const RULES = lines(50, i => 'Policy ' + (i + 1) + ': students are expected to follow the rules of the class and to ask when they are unclear.');
const W1 = ['Cell structure', 'Membrane transport', 'Enzymes', 'Cellular respiration', 'Photosynthesis', 'Mitosis', 'Meiosis'], W2 = ['Mendelian genetics', 'DNA replication', 'Protein synthesis', 'Natural selection', 'Speciation', 'Food webs', 'Biomes'];
const table = (l, from) => 'Week\tTopic\tReading\n' + l.map((t, i) => (from + i) + '\t' + t + '\tCh. ' + (from + i)).join('\n').replace(/^(\d+)/gm, 'Week $1');
const re = t => new RegExp(t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
const plain = (id, course, list, x) => Object.assign({ id: 'review-' + id, today: '2026-10-05', route: ['paste', 'file'], course, text: list.join('\n'), topics: list.map(re), noiseOk: true, orderFree: true, deadline: null }, x);
const WWI = ['Militarism', 'Alliance system', 'Imperialism', 'Nationalism', 'Schlieffen Plan', 'Trench warfare', 'Unrestricted submarine warfare', 'Zimmermann Telegram', 'Treaty of Versailles', 'League of Nations'];
module.exports = [
  plain('divisions', 'Math', ['Multiplication facts', 'Division of whole numbers', 'Division of decimals', 'Word problems']),
  plain('people', 'English', ['Elizabeth Bennet', 'Mr. Darcy', 'Mr. Collins', 'Lady Catherine'], { route: ['paste'] }),
  plain('departments', 'Government', ['Department of Justice', 'Department of the Treasury', 'Veto power', 'Impeachment']),
  plain('codes', 'History', ['Cold War origins', 'NATO 1949', 'SALT 1972', 'Fall of the Berlin Wall'], { route: ['paste'] }),
  { id: 'review-colon', today: '2026-10-05', route: ['paste'], course: 'Geometry', noiseOk: true, orderFree: true, text: 'Triangles: Use the law of sines, the law of cosines\nCircles: Find area, circumference and arc length\nSimilarity\nVectors',
    topics: [/triangles.*(?:sines|cosines)|law of sines/i, /circles.*area|area/i, /similarity/i, /vectors/i], fine: [/./], splits: true, deadline: null },
  { id: 'review-fractions', today: '2026-10-05', route: ['paste', 'file'], course: 'Math', noiseOk: true, orderFree: true, text: 'Fractions quiz\n1/2\n3/4\nEquivalent fractions\nMixed numbers', topics: [/equivalent fractions/i, /mixed numbers/i], fine: [/fractions/i, /\d\/\d/], splits: true, deadline: null },
  { id: 'review-exam-row', today: '2027-01-04', route: ['file'], course: 'Biology', text: 'Date\tTopic\nJan 6\tCell structure\nJan 11\tEnzymes\nJan 15\tPhotosynthesis\nJan 20\tExam 1 (Jan 11-15 material)\nJan 22\tMitosis', topics: [/cell structure/i, /enzymes/i, /photosynthesis/i, /mitosis/i], fine: [/organelles/i], deadline: '2027-01-20' },
  { id: 'review-two-tables', today: '2026-08-24', route: ['file'], course: 'Biology', prereqsFine: true, text: 'BIO 110 Syllabus\n' + RULES + '\nPart one\n' + table(W1, 1) + '\n' + lines(9, i => 'Between the parts, rule ' + (i + 1) + ' of the lab applies to everyone in the class.') + '\nPart two\n' + table(W2, 8), topics: W1.concat(W2).map(re), fine: [/./], deadline: null },
  { id: 'review-key-dates', today: '2026-10-05', route: ['file'], course: 'World History', orderFree: true, noiseOk: true, text: 'World War I study guide\n' + WWI.join('\n') + '\n' + lines(45, i => 'The class talked about reason number ' + (i + 1) + ' for the war and how it is remembered today.') + '\nDate\tEvent\nJune 28, 1914\tAssassination of Franz Ferdinand\nJuly 28, 1914\tAustria declares war\nAugust 4, 1914\tGermany invades Belgium\nMay 7, 1915\tSinking of the Lusitania\nApril 6, 1917\tThe United States enters the war\nNovember 11, 1918\tArmistice',
    topics: [/militarism|causes/i, /alliance|causes/i, /trench/i, /versailles/i], fine: [/./], splits: true, deadline: null },
  { id: 'review-bullets', today: '2026-10-05', route: ['paste'], course: 'Biology', noiseOk: true, orderFree: true, text: 'Cells\n- structure and function of the mitochondria\n- passive and active transport across membranes\nGenetics\n- monohybrid and dihybrid crosses with peas\n- sex linked traits and pedigree charts', topics: [/mitochondria/i, /transport/i, /dihybrid/i, /sex linked/i], fine: [/cells|genetics/i], deadline: null },
];
