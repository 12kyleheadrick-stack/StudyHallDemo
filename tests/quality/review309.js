// Layouts the independent review of the class sheet reader found misread (2026-12-23).
module.exports = [
{ id: 'review309-teacher-header', today: '2027-01-11', route: ['paste', 'file'], course: 'Algebra 1',
  text: `Mrs. Alvarez
Algebra 1 - Period 3
Unit 4 Test: Tuesday, January 26

Slope
Slope-intercept form
Point-slope form
Parallel and perpendicular lines

Exam format: 20 multiple choice and 5 short answer
No retakes after February 5`,
  topics: [/^slope$/i, /slope-intercept/i, /point-slope/i, /parallel and perpendicular/i], never: [/alvarez|period|format|retakes|unit 4/i], deadline: '2027-01-26' },
{ id: 'review309-period-own-line', today: '2027-01-11', route: ['paste', 'file'], course: 'Anatomy and Physiology',
  text: `Anatomy & Physiology I - Spring 2027
Mr. Chen
Period 3
Test on January 28

Epithelial tissue
Connective tissue
Nervous tissue
Membranes`,
  topics: [/epithelial/i, /connective/i, /nervous tissue/i, /membranes/i], never: [/spring|chen|period|january/i], deadline: '2027-01-28' },
{ id: 'review309-review-day', today: '2027-01-11', route: ['paste', 'file'], course: 'Algebra 1',
  text: `Lesson 1: Solving two-step equations
Lesson 2: Solving multi-step equations
Lesson 3: Variables on both sides
Lesson 4: Literal equations
Lesson 5: Jeopardy review
Lesson 6: Review day
Test February 3`,
  topics: [/two-step/i, /multi-step/i, /both sides/i, /literal/i], never: [/review|jeopardy/i], deadline: '2027-02-03' },
{ id: 'review309-comma-lines', today: '2027-01-11', route: ['paste', 'file'], course: 'Anatomy and Physiology',
  text: `Name ____________ Date ________ Period ____
Unit 4 Study Guide
Test: January 29

Bones, joints, muscles
Neurons, synapses, reflexes`,
  topics: [/bones/i, /joints/i, /muscles/i, /neurons/i, /synapses/i, /reflexes/i], never: [/study guide|name|period/i], splits: true, deadline: '2027-01-29' },
{ id: 'review309-not-that-day', today: '2027-01-11', route: ['paste'], course: 'Algebra 1',
  text: `The test is NOT on January 22. It is January 26.
Topics: slope, intercepts, graphing lines`,
  topics: [/slope/i, /intercepts/i, /graphing lines/i], never: [/january|test/i], deadline: '2027-01-26' },
{ id: 'review309-quiz-and-test', today: '2027-01-11', route: ['paste', 'file'], course: 'Algebra 1',
  text: `Quiz 1/20, Test 1/26
Factoring trinomials
Difference of squares
Greatest common factor`,
  topics: [/trinomials/i, /difference of squares/i, /greatest common factor/i], never: [/quiz|\btest/i], deadline: '2027-01-26' },
{ id: 'review309-review-then-test', today: '2027-01-11', route: ['paste', 'file'], course: 'Algebra 1',
  text: `Review Jan 25, test Jan 26
Factoring trinomials
Difference of squares
Greatest common factor`,
  topics: [/trinomials/i, /difference of squares/i, /greatest common factor/i], never: [/review|\btest/i], deadline: '2027-01-26' },
{ id: 'review309-gerund-list', today: '2027-01-11', route: ['paste', 'file'], course: 'Algebra 1',
  text: `Unit 7 topics
Adding, subtracting and multiplying polynomials
Special products
Factoring by grouping
Test Feb 9`,
  topics: [/adding, subtracting,? and multiplying polynomials/i, /special products/i, /grouping/i], never: [/unit 7|test/i], deadline: '2027-02-09' },
/* from the second independent review: a header rule must not take a date or a topic with it */
{ id: 'review309b-date-and-period', today: '2027-01-11', route: ['paste', 'file'], course: 'Algebra 1',
  text: `Unit 4 Test January 26 Period 3
Slope
Intercepts
Systems of equations
Exponents`,
  topics: [/slope/i, /intercepts/i, /systems/i, /exponents/i], never: [/period|test/i], deadline: '2027-01-26' },
{ id: 'review309b-date-and-block', today: '2027-01-11', route: ['paste', 'file'], course: 'Algebra 1',
  text: `Algebra 1 Unit 4 Test, January 26, Block 3
Slope
Intercepts
Systems of equations
Exponents`,
  topics: [/slope/i, /intercepts/i, /systems/i, /exponents/i], never: [/block|test/i], deadline: '2027-01-26' },
{ id: 'review309b-date-and-term', today: '2027-01-11', route: ['paste', 'file'], course: 'Algebra 1',
  text: `Unit 4 Test 1/26, Spring 2027
Slope
Intercepts
Systems of equations
Exponents`,
  topics: [/slope/i, /intercepts/i, /systems/i, /exponents/i], never: [/spring|test/i], deadline: '2027-01-26' },
{ id: 'review309b-history-periods', today: '2027-01-11', route: ['paste', 'file'], course: 'AP US History',
  text: `AP US History Midterm Review
Midterm: February 12
Colonial America - Period 2
American Revolution - Period 3
Jacksonian Democracy - Period 4
Civil War and Reconstruction - Period 5
Gilded Age - Period 6
Bring two pencils`,
  topics: [/colonial/i, /revolution/i, /jacksonian/i, /civil war|reconstruction/i, /gilded/i], never: [/pencils|midterm/i], splits: true, deadline: '2027-02-12' },
{ id: 'review309b-shared-noun', today: '2027-01-11', route: ['file'], course: 'Anatomy and Physiology',
  text: `Test: January 29
Skeletal, cardiac, smooth muscle
Sagittal, frontal, transverse planes
Mitosis`,
  topics: [/skeletal, cardiac, smooth muscle/i, /sagittal, frontal, transverse planes/i, /mitosis/i], never: [/^smooth|^transverse/i], deadline: '2027-01-29' },
{ id: 'review309b-novel', today: '2027-01-11', route: ['paste', 'file'], course: 'English 10',
  text: `Test January 29
Mrs. Dalloway
Stream of consciousness
Symbolism`,
  topics: [/dalloway/i, /stream of consciousness/i, /symbolism/i], never: [/january/i], deadline: '2027-01-29' },
{ id: 'review309b-table-periods', today: '2027-01-11', route: ['paste', 'file'], course: 'Chemistry',
  text: `Quiz January 25
Periodic trends
Period 3
Group 17
Period 4`,
  topics: [/periodic trends/i, /period 3/i, /group 17/i, /period 4/i], never: [/quiz/i], deadline: '2027-01-25' },
{ id: 'review309b-format', today: '2027-01-11', route: ['file'], course: 'Algebra 1',
  text: `Test January 26
Slope
Exam format: 30 questions
Intercepts
Exponents`,
  topics: [/slope/i, /intercepts/i, /exponents/i], never: [/format|questions/i], deadline: '2027-01-26' },
];
