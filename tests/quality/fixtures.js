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
  topics: [/comida|restaurante|food/i, /pret[eé]rito \(|^(?!.*irregular).*pret[eé]rito|\bregular (?:preterite )?verbs/i, /irregular preterite/i, /direct object pronouns/i, /ser vs\.? estar/i, /por vs\.? para/i],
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
  topics: [/big[- ]o/i, /linked lists/i, /\bstacks\b/i, /\bqueues\b/i, /recursion/i, /binary search tree/i, /hash table/i, /sort/i],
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
  topics: [/federalism/i, /separation of powers/i, /checks and balances/i, /bill of rights/i, /civil liberties/i, /civil rights/i, /bill becomes a law/i],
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

// ---- Second set, written after the reader was changed and also labelled before running it: it shows whether the rules carry over to sheets they were not written against.
{ id: 'held-micro-weekly', held: true, today: '2027-01-12', route: ['paste', 'file'], course: 'Microeconomics',
  text: `ECON 2010 - Spring 2027
Prof. Dana Whitfield | dwhitfield@example.edu | Tate Hall 310

Week 1 (Jan 12-14): Scarcity and opportunity cost
Week 2 (Jan 19-21): Supply and demand
Week 3 (Jan 26-28): Elasticity
Week 4 (Feb 2-4): Consumer and producer surplus
Week 5 (Feb 9-11): Exam 1 on Thursday
Week 6 (Feb 16-18): Taxes and deadweight loss
Week 7 (Feb 23-25): Costs of production
Week 8 (Mar 2-4): Perfect competition
Week 9 (Mar 9-11): Spring break, no class
Week 10 (Mar 16-18): Monopoly

Participation counts for 5%. Laptops are allowed for notes only.`,
  topics: [/scarcity/i, /opportunity cost/i, /supply and demand/i, /elasticity/i, /surplus/i, /taxes/i, /deadweight/i, /costs of production/i, /perfect competition/i, /monopoly/i],
  noiseOk: true, never: [/whitfield|tate hall|spring break|exam 1|laptops|participation|ECON 2010/i], deadline: null },

{ id: 'held-geometry-text', held: true, today: '2026-11-30', route: ['paste'], course: 'Geometry',
  text: `geometry quiz tomorrow!! it's on congruent triangles, similar triangles and the pythagorean theorem. idk anything help`,
  topics: [/congruent triangles/i, /similar triangles/i, /pythagorean/i], never: [/idk|help|tomorrow|geometry quiz/i], deadline: '2026-12-01' },

{ id: 'held-world-history-outline', held: true, today: '2027-03-01', route: ['paste', 'file'], course: 'World History',
  text: `Ch 21 test on Wednesday, March 10

I. The Enlightenment
   A. John Locke and natural rights
   B. Montesquieu and separation of powers
II. The French Revolution
   A. Causes
   B. The Reign of Terror
III. Napoleon
   A. Rise to power
   B. The Congress of Vienna

Vocab quiz is the same day. Study your notecards.`,
  topics: [/enlightenment|locke|natural rights/i, /french revolution|reign of terror/i, /napoleon/i, /congress of vienna/i],
  splits: true, fine: [/montesquieu/i, /^(?:[A-Z]\. )?causes$/i, /rise to power/i], never: [/notecards|vocab quiz|ch 21/i], deadline: '2027-03-10' },

{ id: 'held-french-email', held: true, today: '2026-10-20', route: ['paste', 'file'], course: 'French 1',
  text: `Bonjour everyone,
Your chapter test is next week on Thursday, October 29.
What to study:
- numbers 1 to 100
- telling time
- -er verbs in the present tense
- avoir and être
- family vocabulary
You don't need to study the subjunctive.
Merci,
Mme Laurent`,
  topics: [/numbers/i, /telling time/i, /-?er verbs/i, /avoir/i, /family/i], never: [/subjunctive/i, /merci|laurent|bonjour|chapter test/i], deadline: '2026-10-29' },

{ id: 'held-org-chem-units', held: true, today: '2027-02-15', route: ['paste', 'file'], course: 'Organic Chemistry I',
  text: `The midterm covers units 2 and 3. Midterm date: Mar 3.

Unit 1: Review of general chemistry
- hybridization
- formal charge
Unit 2: Alkanes and stereochemistry
- naming alkanes
- chair conformations
- R and S configuration
Unit 3: Substitution and elimination
- SN1 and SN2
- E1 and E2
Unit 4: Alkenes
- addition reactions
- ozonolysis`,
  topics: [/naming alkanes/i, /chair conformation/i, /R and S/, /\bSN1\b/i, /\bSN2\b/i, /\bE1\b/, /\bE2\b/], fine: [/alkanes and stereochemistry/i, /substitution and elimination/i],
  never: [/hybridization|formal charge|general chemistry/i, /ozonolysis|addition reactions|unit 4/i, /covers units|date/i], deadline: '2027-03-03' },

{ id: 'held-lit-short', held: true, today: '2026-10-05', route: ['paste', 'file'], course: 'English Literature',
  text: `Macbeth unit
Themes: ambition, guilt, fate vs free will
Characters: Macbeth, Lady Macbeth, Banquo, the witches
Iambic pentameter
Soliloquy and aside
Essay due 10/23 (not on the test)
Test: Oct 21`,
  topics: [/themes|ambition/i, /characters|lady macbeth/i, /iambic/i, /soliloquy/i], splits: true, fine: [/macbeth unit/i], never: [/essay|^test/i], deadline: '2026-10-21' },

{ id: 'held-plain-list', held: true, today: '2026-10-05', route: ['paste', 'file'], course: 'Environmental Science',
  text: `Food webs
Carbon cycle
Nitrogen cycle
Biomes
Population growth
Water pollution`,
  topics: [/food webs/i, /carbon cycle/i, /nitrogen cycle/i, /biomes/i, /population growth/i, /water pollution/i], deadline: null },

{ id: 'held-two-exams', held: true, today: '2027-01-20', route: ['paste', 'file'], course: 'Sociology',
  text: `SOC 101 Key dates
Exam 1: Feb 18
Exam 2: April 1
Final: May 6

Topics
Socialization
Culture and norms
Deviance
Social stratification
Race and ethnicity`,
  topics: [/socialization/i, /culture/i, /deviance/i, /stratification/i, /race and ethnicity/i], never: [/key dates|exam|final/i], deadline: null, manyDates: true },

{ id: 'held-past-date', held: true, today: '2026-11-10', route: ['paste'], course: 'Biology',
  text: `Test 10/30: osmosis, diffusion, active transport`,
  topics: [/osmosis/i, /diffusion/i, /active transport/i], never: [/^test/i], deadline: null, past: true },

{ id: 'held-shopping-list', held: true, today: '2026-10-05', route: ['paste', 'file'], course: '', refuse: true,
  text: `Syllabus acknowledgement
Instructor: K. Moss
Email: kmoss@example.edu
Class meets MWF 9:00-9:50, Room 12
Late work loses 10% per day
Midterm 30%
Final 40%`,
  topics: [], never: [/./], deadline: null },

// ---- Third set: labelled and run once at the end, after all tuning, as the honest check.
{ id: 'blind-astronomy', held: true, blind: true, today: '2027-03-15', route: ['paste', 'file'], course: 'Astronomy',
  text: `ASTRONOMY 110 - TEST #3 INFO
When: Friday 3/26 in class
What's covered:
1) Life cycle of stars
2) The H-R diagram
3) Black holes
4) Galaxies and the Hubble classification
5) The Big Bang and cosmic background radiation
Not covered: exoplanets
Bring a scantron. 40 multiple choice questions.`,
  topics: [/life cycle/i, /H-R diagram/i, /black holes/i, /galax/i, /big bang/i], never: [/exoplanets/i, /scantron|multiple choice|when:|test #3/i], deadline: '2027-03-26' },

{ id: 'blind-anatomy-phone-note', held: true, blind: true, today: '2026-10-07', route: ['paste'], course: '',
  text: `need to study for anatomy exam on oct 20
bones of the hand
rotator cuff muscles
cranial nerves!!
blood flow through the heart
(skip the kidney stuff)`,
  topics: [/bones of the hand/i, /rotator cuff/i, /cranial nerves/i, /blood flow/i], never: [/kidney/i, /need to study/i], deadline: '2026-10-20' },

{ id: 'blind-philosophy-schedule', held: true, blind: true, today: '2027-01-25', route: ['paste', 'file'], course: 'Philosophy 101',
  text: `Date\tReading\tTopic
1/26\tPlato, Republic I\tJustice
1/28\tAristotle, Ethics II\tVirtue ethics
2/2\tMill, ch. 2\tUtilitarianism
2/4\tKant, Groundwork\tDuty and the categorical imperative
2/9\t\tNo class
2/11\t\tMidterm exam
2/16\tDescartes\tSkepticism and the cogito`,
  topics: [/justice/i, /virtue ethics/i, /utilitarianism/i, /categorical imperative/i, /skepticism/i, /cogito/i], never: [/republic|groundwork|ch\. 2|no class/i], deadline: '2027-02-11' },

{ id: 'blind-pre-algebra', held: true, blind: true, today: '2026-11-02', route: ['paste', 'file'], course: 'Pre-Algebra',
  text: `Dear Families,
Students will have a unit test on Thursday, November 12. The test will cover adding and subtracting integers, order of operations, and solving one-step equations. Graphing will not be on this test.
Calculators are not allowed.
Sincerely,
Ms. Patel`,
  topics: [/integers/i, /order of operations/i, /one-step equations/i], never: [/graphing/i, /calculator|patel|sincerely|families/i], deadline: '2026-11-12' },

{ id: 'blind-notes-biology', held: true, blind: true, today: '2026-10-07', route: ['paste', 'file'], course: 'Biology',
  text: `Photosynthesis
* light reactions happen in the thylakoid
* calvin cycle makes sugar
* chlorophyll absorbs red + blue light
Cellular Respiration
* glycolysis = cytoplasm
* krebs cycle is in the matrix
* ETC makes most of the ATP
Enzymes
* lower activation energy
* can be denatured by heat / pH

todo: finish lab, text Maya`,
  topics: [/photosynthesis/i, /cellular respiration/i, /enzymes/i], fine: [/light reactions|calvin cycle|chlorophyll|glycolysis|krebs|activation energy|electron transport/i],
  never: [/maya|todo|finish lab/i], deadline: null },

// ---- Fourth set: labelled after all tuning and scored once. Nothing in the reader was changed for these before that first score.
{ id: 'fresh-micro-lab-email', fresh: true, today: '2027-02-08', route: ['paste', 'file'], course: 'Microbiology',
  text: `Hey class, quick update. The practical on Feb 19 will include Gram staining, aseptic technique, streak plates and the oxidase test. The lecture exam is a week later. Don't worry about viral assays for now.
Dr. Osei`,
  topics: [/gram stain/i, /aseptic/i, /streak plate/i, /oxidase/i], never: [/viral/i, /osei|hey class|week later|practical/i], deadline: '2027-02-19' },

{ id: 'fresh-accounting-outline', fresh: true, today: '2026-10-12', route: ['paste', 'file'], course: 'Financial Accounting',
  text: `ACCT 2101 Exam 2 topics (10/22)
Chapter 4: Merchandising operations
Chapter 5: Inventory (FIFO, LIFO, weighted average)
Chapter 6: Cash and internal controls
Chapter 7: Receivables
Formula sheet provided. Bring a non-graphing calculator`,
  topics: [/merchandising/i, /inventory/i, /internal control/i, /receivables/i], never: [/formula sheet|calculator|ACCT/i, /^(?:LIFO|weighted average\)?)$/i], deadline: '2026-10-22' },

{ id: 'fresh-german-vocab', fresh: true, today: '2027-01-05', route: ['paste', 'file'], course: 'German 1',
  text: `Kapitel 4 Test - January 14
Dativ prepositions
Modal verbs (können, müssen, wollen)
Separable prefix verbs
Essen und Trinken vocab
Hausaufgaben: S. 88 Nr. 3-5`,
  topics: [/dativ/i, /modal verbs/i, /separable/i, /essen und trinken/i], never: [/hausaufgaben|kapitel 4/i], deadline: '2027-01-14' },

{ id: 'fresh-linear-algebra-dump', fresh: true, today: '2026-11-16', route: ['paste'], course: 'Linear Algebra',
  text: `row reduction, vector spaces, eigenvalues/eigenvectors, diagonalization -- test is monday, prof says no proofs`,
  topics: [/row reduction/i, /vector spaces/i, /eigen/i, /diagonalization/i], never: [/monday|prof says|proofs/i], deadline: '2026-11-23' },

{ id: 'fresh-civics-table', fresh: true, today: '2026-09-08', route: ['paste', 'file'], course: 'Civics',
  text: `Unit | Dates | Assessment
Foundations of democracy | Sept 8 - Sept 18 | Quiz
The three branches | Sept 21 - Oct 2 | Essay
Elections and voting | Oct 5 - Oct 16 | Project
Local government | Oct 19 - Oct 30 | Unit test`,
  topics: [/foundations of democracy/i, /three branches/i, /elections/i, /local government/i], never: [/^quiz|^essay|^project|unit test|^sept|^oct|^dates/i], deadline: null },

{ id: 'fresh-ged-goals', fresh: true, today: '2026-10-05', route: ['paste', 'file'], course: 'GED Math',
  text: `What I need to work on:
fractions (always mess these up)
percent word problems
reading graphs
basic algebra

What I'm ok with:
adding, subtracting, multiplying
telling time

Test booked for November 21`,
  topics: [/fractions/i, /percent/i, /graphs/i, /algebra/i], never: [/telling time/i, /what I/i, /booked/i, /^(?:adding|subtracting|multiplying)$/i], deadline: '2026-11-21' },

{ id: 'fresh-photography', fresh: true, today: '2027-03-01', route: ['paste', 'file'], course: 'Digital Photography',
  text: `Exposure triangle
Composition - rule of thirds, leading lines
White balance
Portfolio due 3/19
Shooting in manual mode
RAW vs JPEG
Camera checkout is at the media desk, Mon-Thu 9-4`,
  topics: [/exposure triangle/i, /composition/i, /white balance/i, /manual mode/i, /raw vs/i], never: [/portfolio|checkout|media desk/i], deadline: null },

// ---- Fifth set: labelled after the fixes for the fourth, and scored once before any change for it.
{ id: 'last-astro-coach-text', fresh: true, today: '2027-04-12', route: ['paste'], course: 'Marine Biology',
  text: `so the marine bio final is may 3 and it's cumulative ugh. coral reefs, mangroves, fish anatomy, ocean zones and whale migration. she said the lab stuff won't be on it`,
  topics: [/coral reefs/i, /mangroves/i, /fish anatomy/i, /ocean zones/i, /whale migration/i], never: [/lab stuff/i, /cumulative|final|she said/i], deadline: '2027-05-03' },

{ id: 'last-econ-objectives', fresh: true, today: '2027-02-01', route: ['paste', 'file'], course: 'Macroeconomics',
  text: `Learning objectives for Test 2 (Feb 18)
By the end of this unit you should be able to:
1. Define gross domestic product
2. Distinguish nominal and real GDP
3. Explain the types of unemployment
4. Calculate the inflation rate
5. Describe the business cycle
Attendance will be taken.`,
  topics: [/gross domestic product/i, /nominal and real/i, /unemployment/i, /inflation/i, /business cycle/i], never: [/attendance|by the end|learning objectives/i], deadline: '2027-02-18' },

{ id: 'last-dental-hygiene', fresh: true, today: '2026-10-05', route: ['paste', 'file'], course: 'Dental Hygiene',
  text: `DH 120 Syllabus
Instructor: R. Patel, RDH
Wk 1  Infection control
Wk 2  Tooth numbering systems
Wk 3  Periodontal probing
Wk 4  Instrument sharpening
Wk 5  MIDTERM
Wk 6  Radiographic safety
Grading: midterm 40, final 40, clinic 20`,
  topics: [/infection control/i, /tooth numbering/i, /periodontal probing/i, /instrument sharpening/i, /radiographic safety/i], never: [/patel|midterm|clinic 20|DH 120/i], deadline: null },

{ id: 'last-music-history-notes', fresh: true, today: '2027-03-08', route: ['paste', 'file'], course: 'Music History',
  text: `Baroque
- Bach and Handel were both born in 1685
- basso continuo = bass line + chords
Classical
- Haydn wrote 100+ symphonies
- sonata form has 3 parts
Romantic
- Chopin mostly wrote for piano
- program music tells a story

listening quiz 3/17`,
  topics: [/baroque/i, /classical/i, /romantic/i], fine: [/basso continuo|sonata form|program music/i], never: [/listening quiz|born in|haydn wrote|chopin mostly/i], deadline: '2027-03-17' },

{ id: 'last-trades-sections', fresh: true, today: '2026-09-14', route: ['paste', 'file'], course: 'Electrical Trades',
  text: `Quiz Sept 25 covers sections 2.1 to 2.3 and 3.1

2.1 Ohm's law
2.2 Series circuits
2.3 Parallel circuits
2.4 Combination circuits
3.1 Conductor sizing
3.2 Conduit bending`,
  topics: [/ohm/i, /series circuits/i, /parallel circuits/i, /conductor sizing/i], never: [/combination circuits|conduit bending|quiz/i], deadline: '2026-09-25' },

{ id: 'last-latin-mixed', fresh: true, today: '2026-11-02', route: ['paste', 'file'], course: 'Latin 1',
  text: `To do this week
- translate lines 1-20
- turn in permission slip
Test Friday the 13th
- first declension nouns
- present tense of sum
- ablative of means
- Roman daily life`,
  topics: [/first declension/i, /present tense of sum/i, /ablative/i, /roman daily life/i], never: [/translate lines|permission slip|13th/i], deadline: '2026-11-13' },
] };
