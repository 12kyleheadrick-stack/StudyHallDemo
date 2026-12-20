// Turns a plan name and a topic into a good YouTube search, and decides which results really teach that topic.
// Pure functions, no network and no AI, so tests/videos.test.mjs can check them against saved real results.

/* ---------- words ---------- */
const ROMAN = { i: '1', ii: '2', iii: '3', iv: '4' };
const SAME = { trig: 'trigonometric', trigonometry: 'trigonometric', calc: 'calculus', precalc: 'precalculus', stats: 'statistics', stat: 'statistics', bio: 'biology', chem: 'chemistry', orgo: 'organic', econ: 'economics', psych: 'psychology', gov: 'government',
  sub: 'substitution', deriv: 'derivative', eqn: 'equation', eq: 'equation', cellular: 'cell', cells: 'cell', solving: 'solve', graphing: 'graph', american: 'us', usa: 'us', vs: 'versus', mitotic: 'mitosis', meiotic: 'meiosis', anti: 'anti', probabilities: 'probability', hypotheses: 'hypothesis', analyses: 'analysis', matrices: 'matrix', vertices: 'vertex', indices: 'index', bases: 'base', axes: 'axis' };
const STOP = new Set('a an and are as at be by do does for from how in into is it its of on or the their to using use via what when where which who why with your you vs versus between about'.split(' '));
// Words that say little about WHICH topic it is. They count, but only a little, so "Strategy for integration" is mostly about integration.
const GENERIC = new Set('introduction intro basic basics overview review strategy strategies application applications technique techniques method methods concept concepts type types example examples problem problems practice principle principles fundamental fundamentals understanding more advanced general key major part other topic topics theory rule rules property properties process structure function functions system systems idea ideas common special further additional'.split(' '));

export function plain(text) {
  return String(text || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[\u2018\u2019']/g, '')
    .replace(/\bu\.\s?s\.(?:\s?a\.)?/g, 'us').replace(/\bunited states\b/g, 'us').replace(/\b(?:ww|world war|w\.w\.) ?(iii|ii|i|one|two|1|2)\b/g, (m, n) => 'world war ' + ({ i: 1, one: 1, 1: 1, ii: 2, two: 2, 2: 2 }[n] || 3));
}
export function words(text) {
  return (plain(text).match(/[\p{L}\p{N}]+/gu) || []).map(w => SAME[w] || ROMAN[w === 'i' ? '' : w] || w);
}
const singular = w => w.length > 4 && w.endsWith('ies') ? w.slice(0, -3) + 'y' : w.length > 3 && w.endsWith('s') && !/(ss|us|is)$/.test(w) ? w.slice(0, -1) : w;
// Same word in another form: integral / integration, trigonometric / trigonometry. Short words must be equal apart from a plural.
export function sameWord(a, b) {
  if (a === b) return true;
  const x = singular(a), y = singular(b); if (x === y) return true;
  const short = Math.min(x.length, y.length); if (short < 5) return false;
  let n = 0; while (n < short && x[n] === y[n]) n++;
  return n >= 5 && n / short >= 0.75 && Math.max(x.length, y.length) - n <= 5;
}
function topicTerms(topic) {
  const seen = new Set(), all = words(topic).filter(w => !STOP.has(w) && !seen.has(w) && seen.add(w));
  return all.map(w => ({ w, weight: GENERIC.has(w) ? 0.35 : w.length < 2 ? 0.5 : 1 }));
}
function coverage(terms, have) {
  let got = 0, total = 0; for (const t of terms) { total += t.weight; if (have.some(h => sameWord(h, t.w))) got += t.weight; }
  return total ? got / total : 0;
}

/* ---------- what to search for ---------- */
const DEPT = [[/^(MAC|MAT|MATH|MTH|MAP|MAS)$/, 'math'], [/^(STA|STAT)$/, 'statistics'], [/^(BIO|BIOL|BSC|PCB|MCB)$/, 'biology'], [/^(CHM|CHEM)$/, 'chemistry'], [/^(PHY|PHYS|PHSC)$/, 'physics'], [/^(HIS|HIST|AMH|EUH|WOH)$/, 'history'],
  [/^(PSY|PSYC|PSYCH)$/, 'psychology'], [/^(ECO|ECON)$/, 'economics'], [/^(CS|CSC|CSCI|COP|CIS|CSE)$/, 'computer science'], [/^(SOC|SOCI|SYG)$/, 'sociology'], [/^(ACC|ACCT|ACG)$/, 'accounting'], [/^(POS|POL|POLS|GOVT)$/, 'government']];
const CODE = /\b([A-Z]{2,5})[ _-]?(\d{3,4})[A-Z]{0,2}\b/g;
const NOISE = new RegExp('\\b(?:' + [
  '(?:unit|chapter|chap|ch|section|sec|module|mod|lesson|week|period|block|quarter|semester|term|part|exam|test|quiz|midterm|final)s? ?#? ?\\d+(?: ?[-,&] ?\\d+)*',
  '(?:spring|summer|fall|autumn|winter)(?: semester| term)?(?: ?\\d{2,4})?', '(?:19|20)\\d\\d(?: ?- ?\\d{2,4})?', '\\d{1,2}/\\d{1,2}(?:/\\d{2,4})?',
  '(?:jan|feb|mar|apr|jun|jul|aug|sept?|oct|nov|dec)[a-z]*\\.? \\d{1,2}', '(?:mon|tues|wednes|thurs|fri|satur|sun)day', '(?:mrs?|ms|dr|prof(?:essor)?)\\.? [a-z]+',
  '\\d(?:st|nd|rd|th) (?:period|block|hour|quarter|semester|grade)', 'v\\d+', 'version \\d+', 'syllabus', 'syllabi', 'schedule', 'calendar', 'outline', 'course', 'class', 'lecture', 'lab', 'section', 'exams?', 'tests?', 'quiz(?:zes)?', 'midterms?', 'finals?', 'study', 'studying', 'plan', 'planner', 'guide', 'review', 'prep', 'preparation', 'cumulative', 'comprehensive', 'retake', 'makeup',
  'honou?rs', 'homework', 'hw', 'notes?', 'worksheets?', 'packet', 'semester', 'quarter', 'term', 'unit', 'chapters?', 'topics?', 'materials?', 'pdf', 'docx?', 'pptx?', 'txt', 'copy', 'untitled', 'new', 'my', 'upcoming', 'next', 'tomorrow', 'week'
].join('|') + ')\\b', 'gi');
// "MAC 2312 Calculus II syllabus" -> "calculus 2". Course codes, dates and words like "final" are not what the lesson is about.
export function cleanSubject(name) {
  let dept = ''; const raw = String(name || '').normalize('NFKC').replace(/[_\u2010-\u2015]/g, ' - ');
  const rest = raw.replace(CODE, (m, d) => { const k = DEPT.find(x => x[0].test(d)); if (k) dept = k[1]; return (k || /^(?!AP|SAT|ACT|US)/.test(d)) ? ' ' : m; })
    .replace(NOISE, ' ').replace(/\b(?:[1-9]\d{2,3}[a-z]?)\b/gi, ' ').replace(/\([^)]*$|\(\s*\)/g, ' ');
  const out = plain(rest).replace(/[^\p{L}\p{N}+#]+/gu, ' ').trim().split(' ').filter(Boolean).map(w => ROMAN[w] || w);
  while (out.length && /^(?:of|for|on|and|with|\d+)$/.test(out[0])) out.shift();
  while (out.length && /^(?:of|for|on|the|and|in|to|a|an|with)$/.test(out[out.length - 1])) out.pop();
  return out.slice(0, 6).join(' ') || dept;
}
// "7.2 Trigonometric Integrals (pp. 520-528)" -> "Trigonometric Integrals"
export function cleanTopic(topic) {
  const t = String(topic || '').normalize('NFKC').replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d"]/g, '').replace(/[\u2010-\u2015]/g, '-').replace(/\s+/g, ' ').trim();
  const x = t.replace(/^(?:(?:unit|chapter|chap|ch|section|sec|module|lesson|week|lecture|topic|day)s?\.? ?\d+(?:\.\d+)*(?: ?[-&,] ?\d+(?:\.\d+)*)*|\u00a7 ?\d+(?:\.\d+)*|\d+(?:\.\d+)+[a-z]?|\d{1,2}[.):])\s*[:.)-]?\s+(?=\S)/i, '')
    .replace(/\s*\((?:pp?\.?|pages?|sections?|sec\.?|ch(?:apter)?s?\.?|\u00a7)?\s*[\d.,\s&-]+\)\s*$/i, '').trim();
  return x.length >= 2 ? x : t;
}
export function buildQuery({ subject, topic, module }) {
  const t = cleanTopic(topic), course = cleanSubject(subject), tw = words(t), parts = [t];
  const specific = topicTerms(t).filter(x => x.weight === 1).length;
  // The chapter name helps only when the topic alone is vague ("Applications") or the plan name says nothing about the subject ("Exam 2").
  const mod = (!specific || !course) ? cleanSubject(cleanTopic(module)) : '';
  for (const extra of [mod, course]) { const w = words(extra); if (w.length && !w.every(x => tw.some(y => sameWord(x, y)))) { parts.push(extra); tw.push(...w); } }
  return parts.join(' ').replace(/\s+/g, ' ').trim();
}

/* ---------- which results teach it ---------- */
const BROAD = /\b(?:final exam|midterm|exam review|full course|complete course|entire (?:course|class|semester)|all of|everything you need|in (?:one|1|\d+) (?:hours?|video)|(?:semester|unit|course|chapter \d+|test|final) review|ultimate review|cram|marathon|one shot)\b/i;
const JUNK = /#?\bshorts?\b(?! (?:run|circuit|story|stories|answer))|\b(?:reaction video|reacts? to|compilation|prank|memes?|funny|vlog|asmr|trailer|gameplay|lyrics?|official (?:music )?video|music video|study with me|hardest class(?:es)?|live stream|livestream|podcast)\b/i;
const OTHER_LANG = /\b(?:in |en |em )?(?:hindi|urdu|tamil|telugu|malayalam|kannada|bangla|bengali|marathi|gujarati|punjabi|sinhala|nepali|tagalog|espa[n\u00f1]ol|portugu[e\u00ea]s|arabic|amharic|bahasa|fran[c\u00e7]ais|deutsch)\b/i;
const OTHER_EXAM = /\b(?:class (?:9|10|11|12|ix|x|xi|xii)(?:th)?|(?:9|10|11|12)th(?: (?:class|std|standard|maths?))?|std|ncert|cbse|icse|jee|neet|gate|upsc|ssc|iit|state board|hsc|waec|jamb|gcse|igcse|a[- ]levels?|b\.?tech|bsc|mdcat|ecat|plus two|\+2|kcse|csec)\b/i;
const LANG_COURSE = /\b(?:spanish|french|german|latin|mandarin|chinese|japanese|arabic|russian|italian|portuguese|korean|hindi|hebrew|greek|language)\b/i;
const TRUSTED = /^(?:khan ?academy.*|crash ?course.*|amoeba sisters|the organic chemistry tutor|professor dave explains|professor leonard|blackpenredpen|bprp.*|3blue1brown|patrickjmt|nancypi|jk math|math with professor v|krista king|mathispower4u|eddie woo|jensenmath|the math sorcerer|brian mclogan|math antics|mashup math|numberphile|statquest.*|jbstatistics|bozeman science|ninja nerd.*|osmosis.*|armando hasudungan|tyler dewitt|melissa maribel|leah4sci|ted-?ed|kurzgesagt.*|heimler's history|oversimplified|history matters|simple history|jocz productions|tom richey|marginal revolution university|jacob clifford|acdc leadership|mjmfoodie|flipping physics|michel van biezen|physics girl|minutephysics|veritasium|scishow.*|deep look|miacademy.*|free school|national geographic|freecodecamp.*|cs ?dojo|neetcode|corey schafer|bro code|mit opencourseware|yalecourses|stanford.*|byjus?.*us|fuseschool.*|cognito|freesciencelessons|2 minute classroom|stated clearly|beverly biology|anatomy ?zone|crash course kids|course hero|shmoop|mometrix.*|accounting stuff|edspira|sprouts|simply psychology|butterfly spanish|the efficient engineer|the engineering mindset|jeff hanson)$/i;
const CATEGORY = { 27: 10, 28: 5, 10: -30, 20: -30, 23: -25, 24: -12, 17: -20, 1: -8, 15: -10, 19: -10, 2: -10 };

// Points for one result, or null when it should not be shown at all. pos = place in YouTube's own relevance order.
export function judge(v, want, pos = 0) {
  const min = v.durationSec / 60, title = String(v.title || ''), course = want.course || '';
  if (!(min >= 2)) return null; // shorts, live streams and removed videos
  const terms = want.terms || topicTerms(want.topic), tw = words(title), langCourse = LANG_COURSE.test(course + ' ' + want.topic);
  const wanted = re => re.test(want.topic) || re.test(course);
  if (JUNK.test(title) && !wanted(JUNK)) return null;
  if (!langCourse) {
    if ((v.lang && !/^(?:en|zxx)/i.test(v.lang)) || (OTHER_LANG.test(title) && !wanted(OTHER_LANG))) return null;
    const letters = title.match(/\p{L}/gu) || [], latin = title.match(/[\p{Script=Latin}\p{Script=Greek}]/gu) || []; if (letters.length - latin.length > 3) return null;
  }
  const inTitle = coverage(terms, tw), rest = words([v.description, (v.tags || []).join(' ')].join(' ')), inAll = coverage(terms, tw.concat(rest));
  const broad = BROAD.test(title) && !wanted(BROAD);
  if (broad && inTitle < 0.99) return null; // "Calculus 2 Final Exam Review" is not a lesson on partial fractions
  if (!(inTitle >= 0.6 || (inTitle >= 0.3 && inAll >= 0.8) || (inAll >= 0.99 && pos < 5 && terms.length > 1))) return null;
  let s = 50 * inTitle + 10 * inAll + 14 * Math.max(0, 1 - pos / 15);
  const phrase = terms.map(t => singular(t.w)).join(' '); if (terms.length > 1 && tw.filter(w => !STOP.has(w)).map(singular).join(' ').includes(phrase)) s += 10;
  // One part of the title is exactly the topic: "Trigonometric Integrals | Calculus 2" beats "trig integrals involving sine and cosine".
  if (title.split(/\s*(?:[|:\u2013\u2014(),]| - )\s*/).some(part => { const w = words(part).filter(x => !STOP.has(x) && !GENERIC.has(x)), need = terms.filter(x => x.weight >= 0.5); return w.length && w.length === need.length && need.every(x => w.some(y => sameWord(x.w, y))); })) s += 8;
  s += min < 3 ? -15 : min < 4 ? 0 : min <= 25 ? 18 : min <= 40 ? 12 : min <= 60 ? 0 : min <= 90 ? -20 : -45;
  if (want.level === 'Easy' && min <= 15) s += 5;
  if (want.level === 'Hard' && min >= 12 && min <= 45) s += 4;
  s += Math.min(16, 2.4 * Math.log10(1 + (Number(v.views) || 0)));
  if (TRUSTED.test(String(v.channel || '').trim())) s += 12;
  s += CATEGORY[v.category] || 0;
  if (/\b(?:worked examples?|example \d|practice problems?|part [2-9]|problem (?:set|#?\d))\b/i.test(title)) s -= 8; // a first video should explain the idea
  else if (/\b(?:intro(?:duction)?|explained|overview|what (?:is|are)|basics)\b/i.test(title)) s += 3;
  if (!v.embeddable) s -= 25;
  if (broad) s -= 25;
  if (OTHER_EXAM.test(title) && !wanted(OTHER_EXAM)) s -= 25;
  if ((title.match(/#/g) || []).length > 1) s -= 12;
  // Same course name with another number: Calculus 3 for a Calculus 2 plan.
  const m = /^(.*?)\b(\w+) ([1-4])\b/.exec(course); if (m) { const i = tw.findIndex((w, k) => sameWord(w, m[2]) && /^[1-4]$/.test(tw[k + 1] || '')); if (i >= 0) s += tw[i + 1] === m[3] ? 6 : -14; }
  return s;
}
export function rankVideos(items, { subject, topic, level, module } = {}) {
  const t = cleanTopic(topic), want = { topic: t, level, course: cleanSubject(subject), terms: topicTerms(t) };
  if (!want.terms.some(x => x.weight === 1)) want.terms = want.terms.concat(topicTerms(cleanSubject(module) || want.course)); // "Applications" needs its chapter
  return items.map((v, i) => ({ v, s: judge(v, want, v.pos ?? i) })).filter(x => x.s !== null).sort((a, b) => b.s - a.s);
}
