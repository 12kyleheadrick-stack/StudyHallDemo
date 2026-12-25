// Sixth labelled set, written after the fixes for unseen4.js and before the first run on it: does the reader handle sheets it was not tuned on?
module.exports = [
{ id: 'sixth-algebra-objectives-table', today: '2027-01-25', route: ['paste', 'file'], course: 'Algebra 1',
  text: `Algebra I - Unit 6 Exponents and Exponential Functions
Test date: Friday, Feb. 12

Lesson 6-1: Zero and negative exponents (6 points)
Lesson 6-2: Multiplying powers with the same base (10 points)
Lesson 6-3: Power of a power (10 points)
Lesson 6-4: Scientific notation (8 points)
Lesson 6-5: Exponential growth and decay (16 points)

Extra help: Tuesday and Thursday after school in Room 118`,
  topics: [/negative exponents/i, /multiplying powers/i, /power of a power/i, /scientific notation/i, /growth and decay/i], never: [/extra help|room 118|points|test date/i], deadline: '2027-02-12' },
{ id: 'sixth-ap-numbered-practical', today: '2026-10-05', route: ['paste', 'file'], course: 'Anatomy and Physiology',
  text: `A&P Lab Practical #1 Study List
Practical is Thursday, October 22.
1) Directional terms
2) Body cavities
3) Using the microscope
4) Epithelial tissue
5) Connective tissue
6) Muscle tissue (know all 3 types)
7) Layers of the skin
There will be 40 stations. You will have 1 minute at each station.
Bring your lab coat and goggles.`,
  topics: [/directional terms/i, /body cavities/i, /microscope/i, /epithelial/i, /connective/i, /muscle tissue/i, /layers of the skin/i], never: [/stations|goggles|minute|study list/i], deadline: '2026-10-22' },
{ id: 'sixth-ap-text-message', today: '2026-10-05', route: ['paste'], course: 'Anatomy and Physiology',
  text: `ok so exam 2 is oct 15 and its on tissues, the skin, bones and joints. not muscles`,
  topics: [/tissues/i, /skin/i, /bones/i, /joints/i], splits: true, never: [/muscles|exam|ok so/i], deadline: '2026-10-15' },
{ id: 'sixth-algebra-weeks-cont', today: '2027-01-11', route: ['paste', 'file'], course: 'Intermediate Algebra',
  text: `MAT 1033 Course Calendar
Week 1: Course overview; Solving linear equations
Week 2: Solving linear equations (continued)
Week 3: Graphing lines
Week 4: Systems of linear equations
Week 5: Factoring polynomials
Week 6: Factoring polynomials, cont'd
Week 7: Review
Week 8: Midterm Exam (March 4)`,
  topics: [/solving linear equations/i, /graphing lines/i, /systems of linear equations/i, /factoring polynomials/i], never: [/overview|cont|review|midterm|^week/i], deadline: '2027-03-04' },
{ id: 'sixth-ap-two-columns', today: '2027-02-01', route: ['paste', 'file'], course: 'Anatomy and Physiology 2',
  text: `Exam 3 - Friday February 19 - Chapters 22-24

Ch 22  Respiratory system
   gas exchange
   lung volumes
Ch 23  Digestive system
   stomach
   small intestine
   liver and pancreas
Ch 24  Metabolism and nutrition
   glycolysis
   krebs cycle`,
  topics: [/gas exchange|respiratory/i, /lung volumes/i, /stomach|digestive/i, /small intestine/i, /liver/i, /glycolysis|metabolism/i, /krebs/i], fine: [/respiratory system/i, /digestive system/i, /metabolism/i, /pancreas/i, /gas exchange/i, /stomach/i, /glycolysis/i], splits: true, never: [/^exam|february|chapters 22/i], deadline: '2027-02-19' },
{ id: 'sixth-algebra-syllabus-grades', today: '2027-01-11', route: ['paste', 'file'], course: 'College Algebra',
  text: `MAC 1105 College Algebra
Instructor: Dr. Lee   Office: B-210   Email: lee@college.edu
Grading: Tests 60%, Homework 20%, Final 20%

Topics covered
Complex numbers
Quadratic equations
Rational inequalities
Piecewise functions
Inverse functions
Logarithmic equations

Late work is not accepted. Final exam April 29.`,
  topics: [/complex numbers/i, /quadratic equations/i, /rational inequalities/i, /piecewise/i, /inverse functions/i, /logarithmic equations/i], never: [/instructor|office|email|grading|late work|final|homework/i], deadline: '2027-04-29' },
];
