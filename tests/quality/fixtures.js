// Labelled study materials for the quality suite (tests/quality.test.js). All of it is synthetic.
// The expected answers were written from reading each material as a teacher would, BEFORE the app was run on it.
// Do not change an answer to match the app. If an answer turns out to be wrong, fix it and say why next to it.
//
// today      the day the student pastes it (dates in the text are read against this day)
// route      'paste' = the topic box, 'file' = an uploaded text file. Long materials are tested both ways.
// topics     what a teacher would expect in the plan, in the order taught. One pattern per topic; an array lists accepted wordings.
//            A single entry that covers two listed topics ("Mitosis and meiosis") counts for both.
// fine       extra entries a teacher would not object to (a wider or narrower name for something in the material)
// never      things that must not be selected: noise, excluded chapters, other subjects
// deadline   the date of the assessment the material is about, or null when it gives none
// goal       what the student asked for, in terms of the app's learning direction
// refuse     true when nothing here can be turned into a study plan and the student has to be told
const NOISE = [/office hours?|grading|attendance|late (?:work|policy)|syllabus|textbook|professor|instructor|@|\broom\b|no class|holiday|midterm|final exam|\bquiz\b|homework|\bdue\b|\bweek \d|\b\d+ ?%|zoom|canvas|academic (?:integrity|honesty)|study guide|good luck/i];
module.exports = { NOISE, fixtures: [
{ id: 'bio-one-line', today: '2026-10-06', route: ['paste'], course: '', // a Tuesday
  text: 'bio test friday on mitosis and meiosis',
  topics: [/mitosis/i, /meiosis/i], never: [/friday|test|^bio$/i], deadline: '2026-10-09' },

{ id: 'exam2-chapters-except', today: '2026-10-05', route: ['paste', 'file'], course: 'Precalculus',
  text: `Exam 2 covers chapters 4-7 except 5.3
Exam 2 is Thursday, October 15

Chapter 3 Linear Functions
3.1 Slope
3.2 Equations of lines
Chapter 4 Polynomial Functions
4.1 Graphs of polynomials
4.2 Polynomial division
Chapter 5 Rational Functions
5.1 Simplifying rational expressions
5.2 Vertical and horizontal asymptotes
5.3 Partial fractions
Chapter 6 Exponential and Logarithmic Functions
6.1 Exponential growth and decay
6.2 Properties of logarithms
Chapter 7 Trigonometric Functions
7.1 The unit circle
7.2 Graphs of sine and cosine
Chapter 8 Vectors
8.1 Dot product`,
  topics: [/graphs of polynomials/i, /polynomial division/i, /rational expressions/i, /asymptotes/i, /exponential growth/i, /properties of logarithms|logarithm properties/i, /unit circle/i, /sine and cosine/i],
  fine: [/polynomial functions/i, /rational functions/i, /exponential and logarithmic functions/i, /trigonometric functions/i],
  never: [/partial fractions/i, /dot product|vectors/i, /slope|linear functions|equations of lines/i, /exam 2|except/i], deadline: '2026-10-15' },

{ id: 'chem-syllabus-weeks', today: '2026-09-01', route: ['paste', 'file'], course: 'General Chemistry I',
  text: `CHEM 101: General Chemistry I
Fall 2026
Instructor: Dr. Maria Alvarez    Office: Science Hall 214
Office hours: Mon/Wed 2:00-3:30 pm or by appointment
Email: malvarez@example.edu
Textbook: Chemistry: The Central Science, 14th edition

Grading
Homework 15%
Labs 25%
Midterm 25%
Final exam 35%
Late work loses 10% per day.

Course Schedule
Week\tTopic\tReading\tDue
1\tAtomic structure\tCh. 2\t
2\tElectron configuration\tCh. 6\tHW 1
3\tPeriodic trends\tCh. 7\tHW 2
4\tIonic and covalent bonding\tCh. 8\tHW 3
5\tMolecular geometry (VSEPR)\tCh. 9\tHW 4
6\tMidterm\t\t
7\tStoichiometry\tCh. 3\tHW 5
8\tSolutions and molarity\tCh. 4\tHW 6
9\tGas laws\tCh. 10\tHW 7
10\tNo class (fall break)\t\t
11\tThermochemistry\tCh. 5\tHW 8
12\tReview\t\t

Final exam: December 14, 2026, 9:00 am, Room 120`,
  topics: [/atomic structure/i, /electron configuration/i, /periodic trends/i, /bonding/i, /molecular geometry|vsepr/i, /stoichiometry/i, [/molarity/i, /solutions/i], /gas laws/i, /thermochemistry/i],
  never: [/alvarez|science hall|central science|^fall|^reading$|^labs?\b|^review$|HW \d|^due$|^ch\b/i], deadline: '2026-12-14' },

{ id: 'history-review-sheet', today: '2027-04-05', route: ['paste', 'file'], course: 'US History',
  text: `US HISTORY UNIT 6 TEST REVIEW SHEET
Name: ____________   Period: ____
Test date: 4/16

Know these for the test:
• Causes of the Great Depression
• The Dust Bowl
• Hoover's response
• The New Deal (relief, recovery, reform)
• Court-packing plan
• Causes of World War II
• Pearl Harbor
• The home front (rationing, women in the workforce)
• Japanese American internment
• D-Day
• The Manhattan Project and the atomic bomb

NOT on the test: Harlem Renaissance, Prohibition

Format: 30 multiple choice, 2 short answer, 1 essay. Bring a pencil!`,
  topics: [/great depression/i, /dust bowl/i, /hoover/i, /new deal/i, /court[- ]packing/i, /causes of world war|world war (?:ii|2)/i, /pearl harbor/i, /home front/i, /internment/i, /d-?day/i, /manhattan project|atomic bomb/i],
  never: [/harlem renaissance/i, /prohibition/i, /pencil|multiple choice|essay|short answer|format|^name|period/i, /^(?:relief|recovery|reform\)?|rationing|women in the workforce\)?)$/i], deadline: '2027-04-16' },

{ id: 'stats-messy-notes', today: '2026-11-02', route: ['paste', 'file'], course: 'Intro Statistics',
  text: `stats lecture 11/2 (missed first 10 min ugh)

Confidence Intervals
- point estimate +/- margin of error
- 95% does NOT mean 95% chance the true mean is in there!! prof said this will be on the exam
- wider interval if higher confidence

Hypothesis Testing
- null hypothesis H0 vs alternative
- p-value = prob of getting data this extreme if H0 is true
- reject if p < alpha

Type I and Type II Errors
- type 1 = false alarm
- type 2 = missed it

ask Jake for the slides from last time
buy more index cards`,
  topics: [/confidence interval/i, /hypothesis test/i, /type (?:i|1)\b.*error/i],
  fine: [/p-?values?/i, /margin of error/i, /null (?:and alternative )?hypothes/i, /point estimate/i, /significance/i],
  never: [/jake|index cards|ugh|missed|prof said|slides|false alarm/i, /^wider|^reject/i], deadline: null },

{ id: 'nursing-pharm', today: '2027-02-01', route: ['paste', 'file'], course: 'NUR 210 Pharmacology',
  text: `NUR 210 Pharmacology - Exam 1 Blueprint
Exam 1: February 12, 2027 (50 questions, 75 minutes)

Topics
1. Pharmacokinetics (absorption, distribution, metabolism, excretion)
2. Pharmacodynamics
3. Medication administration safety and the rights of medication administration
4. Dosage calculations
5. Beta blockers
6. ACE inhibitors
7. Loop diuretics
8. Anticoagulants: heparin and warfarin
9. Insulin types and onset/peak/duration

Bring your ID and a basic calculator. No smart watches.`,
  topics: [/pharmacokinetics/i, /pharmacodynamics/i, /medication administration/i, /dosage calc/i, /beta blockers/i, /ace inhibitors/i, /diuretics/i, /anticoagulants/i, /insulin/i],
  never: [/smart watch|calculator|bring your|50 questions|75 minutes|blueprint/i, /^(?:absorption|distribution|metabolism|excretion\)?)$/i, /^(?:peak|duration)$/i], deadline: '2027-02-12' },

{ id: 'music-theory', today: '2026-10-12', route: ['paste', 'file'], course: 'Music Theory I',
  text: `Music Theory I - what we're doing until the midterm

Unit 1: Fundamentals
  Major and minor scales
  Key signatures and the circle of fifths
  Intervals
Unit 2: Harmony
  Triads and inversions
  Roman numeral analysis
  Seventh chords
Unit 3: Writing
  Voice leading rules
  Cadences

Midterm is on October 30. Ear training quizzes happen every Friday in class.`,
  topics: [/major and minor scales/i, /key signatures|circle of fifths/i, /^intervals|musical intervals/i, /triads/i, /roman numeral/i, /seventh chords/i, /voice leading/i, /cadences/i],
  fine: [/^fundamentals$/i, /^harmony$/i, /ear training/i], never: [/until the midterm|^writing$|every friday|confidence interval/i], deadline: '2026-10-30' },

{ id: 'art-history', today: '2026-11-09', route: ['paste', 'file'], course: 'Art History Survey',
  text: `ARTH 1100 Quiz 3 (Nov 20)
Be able to identify the artist, date, and period for each work.

Early Renaissance: Donatello, Masaccio, linear perspective
High Renaissance: Leonardo, Michelangelo, Raphael
Northern Renaissance: Jan van Eyck, oil painting technique
Mannerism
Baroque: Caravaggio and chiaroscuro, Bernini

Slides are posted on Canvas. No makeups.`,
  topics: [/early renaissance|donatello|masaccio|linear perspective/i, /high renaissance|leonardo|michelangelo|raphael/i, /northern renaissance|van eyck|oil painting/i, /mannerism/i, /baroque|caravaggio|chiaroscuro|bernini/i],
  splits: true, never: [/makeups|identify the artist|^(?:date|be able to.*)$|posted/i, /for each work/i], deadline: '2026-11-20' },

{ id: 'spanish-class', today: '2027-01-11', route: ['paste', 'file'], course: 'Spanish 2',
  text: `Español 2 - Capítulo 3 examen el viernes 22 de enero
Vocabulario: la comida, los restaurantes
Gramática:
- el pretérito (regular verbs)
- irregular preterite verbs: ir, ser, hacer, tener
- direct object pronouns
- ser vs estar
Also: por vs para
Practice on Quizlet the night before!!`,
  topics: [/comida|restaurante|food/i, /pret[eé]rito \(|pret[eé]rito|regular (?:preterite )?verbs/i, /irregular preterite/i, /direct object pronouns/i, /ser vs\.? estar/i, /por vs\.? para/i],
  splits: true, never: [/quizlet|night before|viernes|^gram[aá]tica$/i, /^(?:ir|ser|hacer|tener)$/i], deadline: '2027-01-22' },

{ id: 'cs-data-structures', today: '2026-10-19', route: ['paste', 'file'], course: 'CS 201 Data Structures',
  text: `CS 201 Midterm Study Guide
Midterm: Monday Nov 2, in class, closed book, one page of notes

You should know
* Big-O notation
* Arrays vs. linked lists
* Stacks and queues
* Recursion
* Binary search trees (insert, delete, traversal)
* Hash tables and collision handling
* Sorting: merge sort, quicksort

You do NOT need to know: red-black trees, graph algorithms

Practice problems are on the course site.`,
  topics: [/big[- ]o/i, /linked lists/i, /stacks and queues|stacks|queues/i, /recursion/i, /binary search tree/i, /hash table/i, /sort/i],
  splits: true, never: [/red-black/i, /graph algorithms/i, /closed book|course site|page of notes|practice problems/i, /^(?:insert|delete|traversal\)?)$/i], deadline: '2026-11-02' },

{ id: 'calc-notes-and-assignments', today: '2026-09-21', route: ['paste', 'file'], course: 'Calculus I',
  text: `Calc 1 - week of 9/21

Notes
Limits: what f(x) gets close to
Continuity: no holes or jumps
Derivative definition - slope of the tangent line
Product rule and quotient rule
Chain rule

Assignments
HW 4 due Wed: p. 112 #1-15 odd
HW 5 due Fri: p. 120 #2, 4, 8
Read section 3.4 before Thursday
Email Prof Chen about extension

Test on limits through chain rule is Sept 30`,
  topics: [/^limits/i, /continuity/i, /derivative/i, /product rule/i, /quotient rule/i, /chain rule/i],
  fine: [/tangent line/i], never: [/HW|p\. ?1\d\d|email|read section|assignments|^notes$|prof chen|extension/i, /through chain rule is/i], deadline: '2026-09-30' },

{ id: 'psych-paragraph', today: '2026-10-01', route: ['paste', 'file'], course: 'Intro to Psychology',
  text: `Hi everyone! Just a reminder that our second exam is on Tuesday, October 13. It will cover classical conditioning, operant conditioning, observational learning, and the stages of memory. We will not be covering sleep this time. Please bring a number 2 pencil. See you in class!
- Prof. Lee`,
  topics: [/classical conditioning/i, /operant conditioning/i, /observational learning/i, /memory/i],
  never: [/sleep/i, /pencil|see you|hi everyone|reminder|prof|exam/i], deadline: '2026-10-13' },

{ id: 'algebra-goal', today: '2026-12-01', route: ['paste'], course: 'Algebra I', goal: 'I struggle with the basics. Start from the beginning and get me ready for my final.',
  text: 'Systems of equations, quadratic equations, factoring',
  topics: [/^factoring/i, /quadratic equations/i, /systems of equations/i], prereqsFine: true, before: [[/^factoring/i, /quadratic equations/i], [/solving linear equations/i, /systems of equations/i]],
  orderFree: true, never: [/derivative|integral/i, /final|get me ready/i], direction: 'foundations', deadline: null },

{ id: 'anatomy-dated-table', today: '2027-01-18', route: ['paste', 'file'], course: 'Anatomy and Physiology',
  text: `Date | Lecture topic | Assignment
Jan 19 | Tissues | Read ch 4
Jan 21 | Integumentary system | Lab report 1 due
Jan 26 | Skeletal system | 
Jan 28 | Joints | Quiz 1
Feb 2 | Muscle contraction | Read ch 9
Feb 4 | Snow day - no class |
Feb 9 | Nervous system overview | Lab report 2 due
Feb 11 | EXAM 1 |`,
  topics: [/tissues?/i, /integumentary/i, /skeletal/i, /joints/i, /muscle contraction/i, /nervous system/i],
  never: [/snow day|lab report|read ch|^date$|lecture topic|assignment|exam 1|^jan|^feb/i], deadline: '2027-02-11' },

{ id: 'gov-numbered-with-policy', today: '2026-10-05', route: ['paste', 'file'], course: 'AP Government',
  text: `1. Federalism
2. Separation of powers
3. Checks and balances
4. The Bill of Rights
5. Civil liberties vs. civil rights
6. How a bill becomes a law
Phones must be put away during class.
Attendance is 10% of your grade.
Mr. Okafor, Room 204, lunch help on Tuesdays 11:45-12:20
Unit test 10/16`,
  topics: [/federalism/i, /separation of powers/i, /checks and balances/i, /bill of rights/i, /civil liberties|civil rights/i, /bill becomes a law/i],
  never: [/phones|okafor|lunch|unit test/i], deadline: '2026-10-16' },

{ id: 'physics-chapters-prose', today: '2026-11-16', route: ['paste'], course: 'Physics',
  text: "physics final is december 11, it's on kinematics, newton's laws, work and energy, momentum but not circular motion",
  topics: [/kinematics/i, /newton/i, /energy/i, /momentum/i], never: [/circular motion/i, /final|december/i], deadline: '2026-12-11' },

{ id: 'refuse-no-topics', today: '2026-10-05', route: ['paste', 'file'], course: '', refuse: true,
  text: `Office hours: Mon/Wed 2-3 pm, Room 118
Homework 20%
Participation 10%
Final exam 40%
Late work is not accepted.
Email: teacher@example.edu`,
  topics: [], never: [/./], deadline: null },

{ id: 'refuse-unreadable', today: '2026-10-05', route: ['paste', 'file'], course: 'Biology', refuse: true,
  text: `~|l1 ]]i;. ,,rn~ t|1 l;: .'
%%0 j]l |I1l ;;~ rnrn ||
]l;. ~~ 1l|I ..,, '; |l]
xq zzk ]|; vvv ~l1 l|
.;; lI|1 ]] ~~`,
  topics: [], never: [/./], deadline: null },
] };
