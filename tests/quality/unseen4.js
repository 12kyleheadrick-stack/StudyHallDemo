// Fifth labelled set: Algebra and Anatomy & Physiology sheets, written and labelled before the first run on them.
module.exports = [
{ id: 'fifth-algebra-section-table', today: '2027-01-11', route: ['paste', 'file'], course: 'College Algebra',
  text: `MAT 1033 Intermediate Algebra
Test 2 covers the following sections

Section   Title                                   Homework
5.1       Greatest common factor                  p. 312 #1-45 odd
5.2       Factoring trinomials                    p. 320 #3-60 mult of 3
5.3       Special factoring formulas              p. 328 #1-33 odd
6.1       Simplifying rational expressions        p. 371 #5-50 every other
6.2       Multiplying and dividing rational expressions   p. 379 #1-40 odd
7.1       Radical expressions                     p. 430 #1-60 odd

Test 2: Thursday, February 4`,
  topics: [/greatest common factor/i, /factoring trinomials/i, /special factoring/i, /simplifying rational/i, /multiplying and dividing rational/i, /radical expressions/i],
  never: [/odd|mult of|every other|homework|p\. ?\d|^section|test 2/i], deadline: '2027-02-04' },
{ id: 'fifth-algebra-teacher-email', today: '2026-11-02', route: ['paste'], course: 'Algebra 1',
  text: `Hi everyone,

Just a reminder that our unit test is on Tuesday, November 10. Please review the following:

- solving two-step equations
- slope-intercept form
- graphing linear inequalities
- systems of equations by substitution

Calculators are allowed. Bring a pencil and your notes sheet.
See you in class!
Ms. Ortega`,
  topics: [/two-step equations/i, /slope-intercept/i, /linear inequalities/i, /systems of equations/i], never: [/calculator|pencil|ortega|reminder|see you|notes sheet/i], deadline: '2026-11-10' },
{ id: 'fifth-algebra-points', today: '2026-10-05', route: ['paste', 'file'], course: 'Algebra 2',
  text: `Algebra 2 Chapter 4 Test Outline (100 pts)
Part A: No calculator
Completing the square (15 pts)
Quadratic formula (15 pts)
Complex numbers (20 pts)
Part B: Calculator OK
Vertex form of a parabola (20 pts)
Quadratic word problems (30 pts)`,
  topics: [/completing the square/i, /quadratic formula/i, /complex numbers/i, /vertex form/i, /quadratic word problems/i], never: [/pts|calculator|^part|outline/i], deadline: null },
{ id: 'fifth-ap-lab-practical', today: '2026-11-02', route: ['paste', 'file'], course: 'Anatomy and Physiology 1',
  text: `BSC 2085L Lab Practical 2
Date: 11/18/2026  Room 214

STATION LIST
Station 1-5: Bones of the skull
Station 6-10: Vertebral column
Station 11-15: Muscles of the arm
Station 16-20: Muscles of the leg
Station 21-25: Joints

Spelling counts. No phones. 60 seconds per station.`,
  topics: [/bones of the skull/i, /vertebral column/i, /muscles of the arm/i, /muscles of the leg/i, /joints/i], never: [/station|spelling|phones|room|seconds/i], deadline: '2026-11-18' },
{ id: 'fifth-ap-lecture-calendar', today: '2027-01-11', route: ['paste', 'file'], course: 'Anatomy and Physiology 2',
  text: `A&P II Spring 2027 Tentative Lecture Schedule
Jan 12  Syllabus; Endocrine system
Jan 14  Endocrine system cont.
Jan 19  Blood
Jan 21  The heart
Jan 26  Blood vessels and circulation
Jan 28  Review
Feb 2   EXAM 1
Feb 4   Lymphatic system and immunity
Feb 9   Respiratory system
Feb 11  Digestive system
Feb 16  No class - Presidents Day week
Feb 18  EXAM 2`,
  topics: [/endocrine system/i, /^blood$/i, /heart/i, /blood vessels/i, /lymphatic/i, /respiratory/i, /digestive/i], never: [/cont\.?$|syllabus|no class|presidents|^exam|^review/i], manyDates: true },
{ id: 'fifth-ap-outline-levels', today: '2026-10-05', route: ['paste', 'file'], course: 'Anatomy and Physiology',
  text: `Chapter 5: The Integumentary System
I. Epidermis
   A. Keratinocytes
   B. Melanocytes
II. Dermis
   A. Collagen
III. Hair and nails
IV. Skin glands
   A. Sebaceous glands
   B. Sweat glands
V. Burns and skin cancer

Quiz on Friday, Oct. 9`,
  topics: [/epidermis/i, /\bdermis/i, /hair and nails|^hair$/i, /skin glands/i, /burns/i], fine: [/integumentary/i, /keratinocytes/i, /melanocytes/i, /collagen/i, /sebaceous/i, /sweat/i, /skin cancer/i, /nails/i], never: [/quiz|friday|^chapter/i], deadline: '2026-10-09' },
{ id: 'fifth-ap-know-list', today: '2026-10-05', route: ['paste'], course: 'Anatomy and Physiology',
  text: `test wednesday on nervous system. know: parts of a neuron, resting potential vs action potential, synapses and neurotransmitters, reflex arc, and the lobes of the brain. dont need to know cranial nerves`,
  topics: [/neuron/i, /resting potential|action potential/i, /synapses|neurotransmitters/i, /reflex arc/i, /lobes of the brain/i], fine: [/nervous system/i, /action potential/i, /neurotransmitters/i], never: [/cranial nerves|wednesday|need to know/i], deadline: '2026-10-07' },
{ id: 'fifth-algebra-word-variants', today: '2027-04-05', route: ['paste', 'file'], course: 'College Algebra',
  text: `FINAL EXAM REVIEW - COLLEGE ALGEBRA
The final is cumulative and counts 25% of your grade.
Final exam: Monday, May 3, 2027, 10:00 AM - 11:50 AM

Unit 1  Linear and absolute value equations
Unit 2  Functions, domain and range
Unit 3  Polynomial functions
Unit 4  Rational functions and asymptotes
Unit 5  Exponential and logarithmic functions
Unit 6  Matrices

Office hours: MW 2-3 PM, Math Lab: open daily`,
  topics: [/linear and absolute value|absolute value equations/i, /functions, domain and range|domain and range/i, /polynomial functions/i, /rational functions/i, /exponential and logarithmic/i, /matrices/i], splits: true, fine: [/^unit 2 functions$/i], never: [/cumulative|office|math lab|grade/i], deadline: '2027-05-03' },
];
