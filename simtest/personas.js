// Persona generator: every run gets a fresh, seeded group of 5-10 distinct synthetic students.
// No real people's data: names are invented first names, ids are synthetic.
'use strict';

function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hashStr(s) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }

// traits: tech 1-5, patience 1-5 (how many failed attempts before giving up), focus: 'plan'|'flash'|'practice'|'todo'|'video'|'explore'
// flags drive which parts of the app this student exercises and how.
const ARCHETYPES = [
  { key: 'disorganized-hs', label: 'High school student who struggles with organization', age: [14, 18], tech: 3, patience: 3, focus: 'plan', device: 'phone', hours: 1.5, messy: 0.5, subjects: ['Algebra 1', 'Biology', 'World History'] },
  { key: 'college-overloaded', label: 'College student juggling several hard classes', age: [18, 22], tech: 4, patience: 3, focus: 'plan', device: 'desktop', hours: 4, messy: 0.2, multiPlan: true, subjects: ['Organic Chemistry', 'Calculus II', 'Microeconomics', 'Statistics'] },
  { key: 'procrastinator', label: 'Procrastinator who needs motivation', age: [15, 21], tech: 3, patience: 2, focus: 'plan', device: 'phone', hours: 1, messy: 0.4, lateStart: true, subjects: ['Chemistry', 'English Lit'] },
  { key: 'efficiency-pro', label: 'Highly organized student who wants efficiency', age: [16, 22], tech: 4, patience: 4, focus: 'plan', device: 'desktop', hours: 3, messy: 0.1, power: true, subjects: ['Physics', 'Calculus', 'AP US History'] },
  { key: 'overwhelmed', label: 'Student who gets overwhelmed by too many features', age: [13, 19], tech: 2, patience: 2, focus: 'todo', device: 'phone', hours: 1, messy: 0.5, subjects: ['Pre-Algebra'] },
  { key: 'visual', label: 'Visual learner', age: [14, 22], tech: 3, patience: 3, focus: 'video', device: 'desktop', hours: 2, messy: 0.3, wantsVisuals: true, subjects: ['Geometry', 'Anatomy'] },
  { key: 'practice-first', label: 'Learns best through practice questions', age: [15, 22], tech: 3, patience: 4, focus: 'practice', device: 'desktop', hours: 2.5, messy: 0.2, subjects: ['Algebra 2', 'Trigonometry', 'Factoring'] },
  { key: 'flashcard-heavy', label: 'Relies heavily on flashcards', age: [14, 22], tech: 3, patience: 4, focus: 'flash', device: 'phone', hours: 2, messy: 0.3, subjects: ['Spanish Vocabulary', 'Biology Terms', 'Anatomy'] },
  { key: 'newbie', label: 'Unfamiliar with study-planning apps', age: [13, 40], tech: 1, patience: 2, focus: 'plan', device: 'phone', hours: 1, messy: 0.7, subjects: ['Math'] },
  { key: 'techie', label: 'Tech-comfortable student expecting advanced features', age: [16, 24], tech: 5, patience: 3, focus: 'explore', device: 'desktop', hours: 3, messy: 0.1, power: true, edgeCases: true, subjects: ['Computer Science', 'Linear Algebra'] },
  { key: 'exam-crunch', label: 'Student preparing for an important exam', age: [16, 23], tech: 3, patience: 3, focus: 'practice', device: 'desktop', hours: 5, messy: 0.2, examSoon: true, subjects: ['SAT Math', 'MCAT Biology', 'Bar Exam Torts'] },
  { key: 'todo-only', label: 'Only wants a simple to-do list', age: [14, 25], tech: 2, patience: 2, focus: 'todo', device: 'phone', hours: 1, messy: 0.4, subjects: ['Homework'] },
  { key: 'busy', label: 'Student with limited time and a busy schedule', age: [16, 30], tech: 3, patience: 2, focus: 'plan', device: 'phone', hours: 0.5, messy: 0.3, tinyHours: true, subjects: ['Nursing Pharmacology', 'Accounting'] },
  { key: 'forgetful', label: 'Student who frequently forgets assignments', age: [14, 20], tech: 3, patience: 3, focus: 'todo', device: 'phone', hours: 1.5, messy: 0.5, revisitsOften: true, subjects: ['Geometry', 'Spanish'] },
  { key: 'deep-understanding', label: 'Wants to understand hard topics, not memorize', age: [17, 25], tech: 4, patience: 5, focus: 'video', device: 'desktop', hours: 2.5, messy: 0.2, subjects: ['Thermodynamics', 'Real Analysis', "Newton's Laws"] },
  // rarer / novel types, mixed in on some runs
  { key: 'keyboard-only', label: 'Keyboard-only user (cannot use a mouse)', age: [16, 60], tech: 4, patience: 4, focus: 'plan', device: 'desktop', hours: 2, messy: 0.2, keyboardOnly: true, subjects: ['Statistics'], rare: true },
  { key: 'big-text', label: 'Low-vision student who zooms the page to 200%+', age: [15, 70], tech: 3, patience: 3, focus: 'plan', device: 'zoomed', hours: 2, messy: 0.2, subjects: ['History'], rare: true },
  { key: 'esl', label: 'English-language learner reading slowly', age: [14, 30], tech: 3, patience: 3, focus: 'flash', device: 'phone', hours: 2, messy: 0.4, subjects: ['English Vocabulary', 'Algebra'], rare: true },
  { key: 'returning-adult', label: 'Adult returning to school after years away', age: [28, 55], tech: 2, patience: 3, focus: 'plan', device: 'desktop', hours: 1.5, messy: 0.6, subjects: ['Intro to Psychology', 'College Algebra'], rare: true },
  { key: 'distractible', label: 'Easily distracted; abandons tasks mid-way', age: [13, 22], tech: 3, patience: 1, focus: 'practice', device: 'phone', hours: 1, messy: 0.5, abandons: true, subjects: ['Algebra', 'Biology'], rare: true },
  { key: 'tiny-phone', label: 'Uses an old small phone with a slow connection', age: [14, 30], tech: 2, patience: 3, focus: 'plan', device: 'tiny', hours: 1, messy: 0.4, subjects: ['Biology'], rare: true },
  { key: 'tablet-parent', label: 'Parent setting up a plan for a middle schooler on a tablet', age: [30, 50], tech: 2, patience: 3, focus: 'plan', device: 'tablet', hours: 1, messy: 0.5, subjects: ['Pre-Algebra', 'Science'], rare: true },
  { key: 'dark-night-owl', label: 'Night owl who studies after 11pm and prefers light-on-dark', age: [16, 24], tech: 4, patience: 3, focus: 'explore', device: 'desktop', hours: 3, messy: 0.2, themeFiddler: true, subjects: ['Organic Chemistry'], rare: true },
  // harder sessions: each has a journey in journeys.js that checks the result is right. Three of these are in every run, in rotation.
  { key: 'missed-week', journey: 'missed-week', clock: true, label: 'Student who misses a week and comes back', age: [14, 22], tech: 3, patience: 3, focus: 'plan', device: 'phone', hours: 1, messy: 0, subjects: ['Chemistry'] },
  { key: 'timer-left-on', journey: 'timer-left-on', clock: true, label: 'Student who forgets to stop the timer', age: [14, 22], tech: 3, patience: 3, focus: 'plan', device: 'phone', hours: 1, messy: 0, subjects: ['Physics'] },
  { key: 'two-tabs', journey: 'two-tabs', label: 'Student with the app open in two tabs', age: [15, 24], tech: 4, patience: 3, focus: 'plan', device: 'desktop', hours: 2, messy: 0, subjects: ['Chemistry'] },
  { key: 'keyboard-plan', journey: 'keyboard-plan', label: 'Student who makes a plan with the keyboard only', age: [15, 60], tech: 4, patience: 4, focus: 'plan', device: 'desktop', hours: 2, messy: 0, subjects: ['Statistics'] },
  { key: 'bad-speller', journey: 'bad-speller', label: 'Student who misspells topic names', age: [13, 20], tech: 3, patience: 3, focus: 'plan', device: 'phone', hours: 1, messy: 0, subjects: ['Finals'] },
  { key: 'syllabus-paster', journey: 'syllabus-paster', label: 'College student who pastes a whole syllabus', age: [18, 35], tech: 3, patience: 3, focus: 'plan', device: 'desktop', hours: 3, messy: 0, subjects: ['Pharmacology'] },
  { key: 'own-way-answers', journey: 'own-way-answers', label: 'Student who types answers their own way', age: [14, 55], tech: 3, patience: 3, focus: 'practice', device: 'desktop', hours: 2, messy: 0, subjects: ['Algebra'] },
];

const FIRST = ['Maya', 'Jordan', 'Priya', 'Liam', 'Sofia', 'Marcus', 'Aiko', 'Noah', 'Zara', 'Ethan', 'Imani', 'Diego', 'Hana', 'Owen', 'Leila', 'Caleb', 'Mina', 'Theo', 'Ava', 'Kofi', 'Rosa', 'Felix', 'Nadia', 'Sam', 'Tariq', 'Elena', 'Jun', 'Beatriz', 'Omar', 'Ingrid'];
const TOPICS = {
  algebra: ['factoring', 'linear equations', 'quadratic formula', 'domain and range', 'exponents', 'systems of equations', 'inequalities'],
  geometry: ['triangle congruence', 'area and perimeter', 'pythagorean theorem', 'circles', 'angles'],
  biology: ['photosynthesis', 'mitosis', 'cell membrane', 'DNA replication', 'natural selection', 'ecosystems'],
  chemistry: ['stoichiometry', 'periodic trends', 'acids and bases', 'reaction rates', 'electron configuration'],
  physics: ["Newton's laws", 'kinematics', 'energy conservation', 'momentum', 'circuits'],
  humanities: ['causes of WWI', 'reconstruction', 'thesis statements', 'rhetorical devices', 'the Cold War'],
  generic: ['chapter 1 review', 'key vocabulary', 'practice test', 'past papers', 'lecture 3 notes'],
};
function topicPool(subj) {
  const s = subj.toLowerCase();
  if (/alg|calc|trig|math|stat|geom|sat/.test(s)) return /geom/.test(s) ? TOPICS.geometry : TOPICS.algebra;
  if (/bio|anat|mcat|nurs|pharm/.test(s)) return TOPICS.biology;
  if (/chem/.test(s)) return TOPICS.chemistry;
  if (/phys|thermo|newton/.test(s)) return TOPICS.physics;
  if (/hist|lit|eng|psych|torts/.test(s)) return TOPICS.humanities;
  return TOPICS.generic;
}

// Messy-input generator: real students type sloppy things.
function messyTopics(rng, base, messy) {
  const pick = [...base].sort(() => rng() - 0.5).slice(0, 3 + Math.floor(rng() * 3));
  const sep = rng() < 0.5 ? ', ' : '\n';
  let out = pick.map(t => rng() < messy ? t.toUpperCase().slice(0, 1) + t.slice(1) + (rng() < 0.3 ? ' ' : '') : t);
  if (rng() < messy * 0.5) out.push(out[0]); // duplicate topic
  if (rng() < messy * 0.4) out.push('   '); // blank entry
  return out.join(sep);
}

function generateGroup({ seed, count }) {
  const rng = mulberry32(hashStr(String(seed)));
  const n = count || (5 + Math.floor(rng() * 6)); // 5-10
  const pool = ARCHETYPES.filter(a => !a.rare && !a.journey).sort(() => rng() - 0.5);
  const rare = ARCHETYPES.filter(a => a.rare).sort(() => rng() - 0.5);
  const chosen = [];
  const rareN = Math.min(Math.floor(n / 4), rng() < 0.7 ? 1 + (rng() < 0.3 ? 1 : 0) : 0); // most runs include a novel/edge-case user
  for (let i = 0; i < rareN && i < rare.length; i++) chosen.push(rare[i]);
  // hard sessions rotate with the hour, so a few runs cover all of them even when GitHub skips hours
  const hard = ARCHETYPES.filter(a => a.journey), hm = /^(\d{4})-(\d\d)-(\d\d)T(\d\d)/.exec(String(seed));
  const turn = hm ? Math.floor(Date.UTC(+hm[1], hm[2] - 1, +hm[3], +hm[4]) / 36e5) : hashStr(String(seed)), hardN = Math.min(3, Math.floor(n / 2));
  for (let i = 0; i < hardN; i++) chosen.push(hard[(turn * 3 + i) % hard.length]);
  for (const a of pool) { if (chosen.length >= n) break; chosen.push(a); }
  const names = [...FIRST].sort(() => rng() - 0.5);
  return chosen.map((a, i) => {
    const subject = a.subjects[Math.floor(rng() * a.subjects.length)];
    const tweak = x => Math.max(1, Math.min(5, x + (rng() < 0.3 ? (rng() < 0.5 ? -1 : 1) : 0)));
    return Object.assign({}, a, {
      id: `SIM-${String(seed).replace(/[^0-9A-Za-z]/g, '').slice(-10)}-${String(i + 1).padStart(2, '0')}`,
      name: names[i % names.length],
      age: a.age[0] + Math.floor(rng() * (a.age[1] - a.age[0] + 1)),
      tech: tweak(a.tech), patience: tweak(a.patience),
      planName: subject,
      topicsText: messyTopics(rng, topicPool(subject), a.messy),
      daysToDeadline: a.examSoon ? 3 + Math.floor(rng() * 9) : 14 + Math.floor(rng() * 60),
      seed: Math.floor(rng() * 1e9),
    });
  });
}

module.exports = { generateGroup, ARCHETYPES, mulberry32, hashStr };
