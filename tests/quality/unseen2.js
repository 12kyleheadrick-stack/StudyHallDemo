// Third labelled set, written after the fixes for `unseen.js` and before the first run on it, to see whether those fixes carry over.
module.exports = [
{ id: 'third-i-can', today: '2027-01-11', route: ['paste', 'file'], course: 'Algebra 1',
  text: `Algebra 1 - Unit 5 Test Review
Mrs. Okafor    Room 114
Test: Thursday 1/21

Check each box when you are ready!
[ ] I can solve systems of equations by graphing.
[ ] I can solve systems of equations by substitution.
[ ] I can solve systems of equations by elimination.
[ ] I can write a system of equations from a word problem.
[ ] I can graph linear inequalities.
[ ] I can solve systems of inequalities.`,
  topics: [/graphing|by graph/i, /substitution/i, /elimination/i, /word problem/i, /graph(?:ing)? linear inequalit|^linear inequalit/i, /systems of (?:linear )?inequalit/i],
  never: [/okafor|room|check each|when you are ready|unit 5/i], deadline: '2027-01-21' },
{ id: 'third-blueprint-percent', today: '2027-02-01', route: ['paste', 'file'], course: 'Nursing Fundamentals',
  text: `NUR 110 Exam 2 Blueprint
50 questions, 75 minutes
Monday, February 15, 2027

Infection control and isolation precautions - 10 questions
Vital signs - 8 questions
Wound care and pressure injuries - 10 questions
Medication administration - 12 questions
Patient mobility and safe transfers - 6 questions
Documentation - 4 questions

You may bring one basic calculator.`,
  topics: [/infection control|isolation/i, /vital signs/i, /wound|pressure injur/i, /medication administration/i, /mobility|transfers/i, /documentation/i],
  never: [/calculator|\d+ questions|minutes|blueprint/i], deadline: '2027-02-15' },
{ id: 'third-email', today: '2026-11-09', route: ['paste'], course: 'AP Government',
  text: `Hi everyone,

Quick reminder that our Unit 3 test is next Tuesday, November 17. It will be 40 multiple choice questions and one free response.

Please make sure you review:
- the First Amendment freedoms
- selective incorporation
- the Fourth Amendment and search and seizure
- due process
- the Civil Rights Act of 1964

We will not have anything on voting rights this time. I'm around at lunch if you have questions.

Best,
Mr. Lindqvist`,
  topics: [/first amendment/i, /selective incorporation/i, /fourth amendment|search and seizure/i, /due process/i, /civil rights act/i], noiseOk: true, /* "due process" */
  never: [/voting rights/i, /lunch|lindqvist|best|multiple choice|free response|hi everyone/i], deadline: '2026-11-17' },
{ id: 'third-term-columns', today: '2026-10-05', route: ['paste', 'file'], course: 'World History',
  text: `World History Chapter 9 Vocabulary and Review
Name ______________________  Date ____________

KEY PEOPLE
Martin Luther
John Calvin
Henry VIII
KEY TERMS
Indulgences
Predestination
Council of Trent
BIG IDEAS
Causes of the Protestant Reformation
The Counter-Reformation
Effects of the printing press`,
  topics: [/martin luther/i, /calvin/i, /henry viii/i, /indulgences/i, /predestination/i, /council of trent/i, /protestant reformation/i, /counter-?reformation/i, /printing press/i],
  never: [/^key|^big ideas|^name|date _|vocabulary/i], deadline: null },
{ id: 'third-week-table', today: '2026-08-24', route: ['file'], pdf: true, course: 'Environmental Science',
  text: `ENV 120 Environmental Science
Tentative Schedule, Fall 2026
Dates\tTopic\tReading
Aug 24-28\tEcosystems and energy flow\tCh. 1-2
Aug 31-Sep 4\tNutrient cycles\tCh. 3
Sep 7-11\tPopulation ecology\tCh. 4 (no class Mon)
Sep 14-18\tBiodiversity and conservation\tCh. 5
Sep 21-25\tExam 1 (Sep 25)\tCh. 1-5
Sep 28-Oct 2\tSoil and agriculture\tCh. 6
Oct 5-9\tWater pollution\tCh. 7`,
  topics: [/energy flow|ecosystems/i, /nutrient cycles/i, /population/i, /biodiversity|conservation/i, /soil|agriculture/i, /water pollution/i],
  never: [/schedule|^ch\b|reading|env 120|exam 1/i], deadline: '2026-09-25' },
{ id: 'third-roman-units', today: '2027-04-26', route: ['paste', 'file'], course: 'English 10',
  text: `ENGLISH 10 FINAL EXAM REVIEW
Date of exam: June 3, 2027

I. Literature
   A. Macbeth
   B. Night
   C. Things Fall Apart
II. Literary Terms
   A. Dramatic irony
   B. Foreshadowing
   C. Tragic hero
III. Grammar
   A. Comma splices
   B. Parallel structure
IV. Writing
   A. Thesis statements
   B. MLA citations

Study tip: go over your old quizzes!`,
  topics: [/macbeth/i, /\bnight\b/i, /things fall apart/i, /dramatic irony/i, /foreshadowing/i, /tragic hero/i, /comma splices/i, /parallel structure/i, /thesis statements/i, /mla/i],
  fine: [/^(?:i+v?\. )?(?:literature|literary terms|grammar|writing)$/i], never: [/study tip|old quizzes|date of/i], deadline: '2027-06-03' },
{ id: 'third-notes-with-definitions', today: '2026-10-05', route: ['paste', 'file'], course: 'Economics',
  text: `Micro notes - ch 5
Elasticity
- measures how much buyers respond to price changes
- elastic: greater than 1
- inelastic: less than 1
Price ceilings
- a legal maximum price, like rent control
- causes shortages
Price floors
- a legal minimum price, like minimum wage
- causes surpluses
Consumer surplus
- willingness to pay minus the price paid`,
  topics: [/elasticity/i, /price ceilings?/i, /price floors?/i, /consumer (?:and producer )?surplus/i],
  fine: [/surplus|shortage/i], never: [/measures how|greater than|less than|legal m|willingness|^micro notes/i], deadline: null },
{ id: 'third-numbered-inline', today: '2026-12-01', route: ['paste'], course: 'Physics',
  text: 'Physics final is Dec 14!! Topics: 1) kinematics 2) projectile motion 3) Newton\'s laws 4) work and energy 5) momentum 6) circular motion. Not on it: fluids',
  topics: [/kinematics/i, /projectile/i, /newton/i, /work and energy|work|energy/i, /momentum/i, /circular motion/i], never: [/fluids|dec|final/i], deadline: '2026-12-14' },
];
