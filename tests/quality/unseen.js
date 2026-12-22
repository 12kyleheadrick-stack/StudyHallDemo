// Second labelled set (launch check C2). The wording is made up; the LAYOUTS copy real sheets that teachers put online
// (Colorado, Utah, Oklahoma, Mercer, Gulf Coast, Mansfield, Florida Tech, Monroe, December 2026). Labels were written before the first run.
// Same format as fixtures.js.
module.exports = [
{ id: 'new-contents-pages', today: '2026-10-05', route: ['paste', 'file'], course: 'Calculus I',
  text: `Midterm 1 Study Guide
MATH 1300: Calculus I
Fall 2026

Contents
1 Precalculus Review . . . . . . . . . . 2
2.1 Limits . . . . . . . . . . . . . . . 5
2.2 Limits at Infinity . . . . . . . . . 8
2.3 Continuity . . . . . . . . . . . . . 10
2.4 Average and Instantaneous Rates of Change . . . 12
2.5 Definition of the Derivative . . . . 14
2.6 The Power Rule . . . . . . . . . . . 17`,
  topics: [/precalculus/i, /(?:^|\d )limits?$/i, /at infinity/i, /continuity/i, /rates? of change/i, /definition of the derivative|derivative definition|derivative/i, /power rule/i],
  never: [/contents|math 1300|\. \.|\b(?:8|10|12|14|17)$/i], deadline: null },

{ id: 'new-dash-subbullets', today: '2027-01-20', route: ['paste', 'file'], course: 'Calculus I',
  text: `Department of Mathematics
MATH 1210 Calculus I
Section 023, Spring 2027
Exam 1: Topics covered

Exam 1 is on Friday, January 29, 2027, in class.
The exam lasts 50 minutes. Bring a pencil and your student ID. No calculators, phones or notes.

• Limits
  – One-sided limits
  – Squeeze theorem
  – Infinite limits and vertical asymptotes
• Continuity
  – Intermediate value theorem
• The derivative
  – Limit definition
  – Product and quotient rules

Q: "Will there be a practice exam?" Yes, see the course page.
As a rule of thumb, if we did it in class you should be able to do it on the exam.
j.doe@example.edu                                        1`,
  topics: [/one-sided limits/i, /squeeze theorem/i, /infinite limits|vertical asymptotes/i, /intermediate value/i, /limit definition|definition/i, /product and quotient|product rule|quotient rule/i],
  fine: [/^limits$/i, /^continuity$/i, /derivatives?$/i], splits: true, never: [/practice exam|rule of thumb|pencil|calculators|department|section 023|j\.doe|student id/i], deadline: '2027-01-29' },

{ id: 'new-section-prose', today: '2026-09-14', route: ['paste', 'file'], course: 'Calculus I',
  text: `Calculus I, Fall 2026: review for first exam

1.4. You should know what the tangent line and velocity problems are and how they lead to limits.
1.5. The limit of a function is a key section. Be able to find limits from a graph, including one-sided limits.
1.6. Know how to use the limit laws, and the squeeze theorem (pages 40-42).
1.7. The precise definition of a limit is not covered on this exam.
1.8. Continuity. Know the definition and be able to use the intermediate value theorem.
2.1. Derivatives and rates of change. You should be able to compute a derivative from the definition.`,
  topics: [/tangent line|velocity/i, /limit of a function|limits from a graph|one-sided limits/i, /limit laws/i, /squeeze theorem/i, /continuity/i, /intermediate value/i, /derivative|rates of change/i],
  fine: [/limits?/i, /derivative/i, /velocity|tangent/i, /rates of change/i], splits: true, orderFree: true, /* an upload gets catalog names in catalog order */
  never: [/precise definition/i, /key section|you should|be able|know (?:how|what)|pages?/i], deadline: null },

{ id: 'new-lettered-outline', today: '2026-10-05', route: ['paste', 'file'], course: 'Psychology',
  text: `EXAM 1 – STUDY GUIDE
The exam covers chapters 1, 2 and 8. Use this guide with your notes and your textbook. All answers should be in your own words.

Chapter 1- Introduction to Psychology
1. Structuralism and functionalism
2. Behaviorism
3. The biopsychosocial approach
Chapter 2- Research Methods
1. Descriptive research
   a. Case studies
   b. Naturalistic observation
2. Correlation
   a. What does a negative correlation tell you?
3. Experiments
   a. Independent and dependent variables
   b. Random assignment
Chapter 8- Learning
1. Classical conditioning
   a. What is the difference between extinction and spontaneous recovery?
2. Operant conditioning
   a. Reinforcement
      i. Positive and negative reinforcement
      ii. Schedules of reinforcement
   b. Punishment
3. Observational learning`,
  topics: [/structuralism/i, /behaviorism/i, /biopsychosocial/i, /descriptive research|case studies|naturalistic/i, /correlation/i, /experiments?|independent and dependent/i, /classical conditioning/i, /operant conditioning|reinforcement/i, /observational learning/i],
  fine: [/random assignment/i, /punishment/i], splits: true, never: [/own words|use this guide|^exam|what (?:does|is)|\?$/i], deadline: null },

{ id: 'new-exam-windows', today: '2026-08-24', route: ['paste', 'file'], course: 'Introductory Chemistry',
  text: `CHM 1025 Introduction to General Chemistry
Timing: Students should expect to spend about 9 hours a week on this course.

Exam Date          Exam      Module Description
Mid-September      1         Chapter 1 Matter and Measurement
                             Chapter 2 Atoms and the Periodic Table
Early October      2         Chapter 3 Ionic Compounds
                             Chapter 4 Covalent Compounds
Late October       3         Chapter 5 Chemical Reactions
                             Chapter 6 Stoichiometry
November           4         Chapter 7 Gases
                             Chapter 8 Solutions
Early December     5         Chapter09 Acids and Bases
*Specific topics for each chapter are provided at the end of this syllabus.

Grading scale: 90-100 A, 80-89 B, 70-79 C`,
  topics: [/matter|measurement/i, /atoms|periodic table/i, /ionic compounds/i, /covalent compounds/i, /chemical reactions/i, /stoichiometry/i, /gases/i, /solutions/i, /acids and bases/i],
  fine: [/measurement|matter|atoms|periodic table/i], never: [/september|october|november|december|exam date|specific topics|timing|scale|chapter09/i], deadline: null },

{ id: 'new-colon-labels', today: '2026-12-01', route: ['paste', 'file'], course: 'Spanish',
  text: `Spa 2201
Guide for the Final Exam
Friday, December 11 at 10:00 am

1. Accents and Punctuation: Review the rules on page 12.
2. Direct and Indirect Object Pronouns: Be able to replace nouns in a sentence.
3. Preterite and Imperfect: Know when to use each one.
4. Ser and Estar: Fill in the blank with the right form.
5. Present Subjunctive: Regular and irregular forms.
6. Reflexive Verbs: Describe your morning.
7. Vocabulary:
   Kitchen and Food Related Vocabulary:
   Travel Vocabulary:`,
  topics: [/accents?/i, /object pronouns/i, /preterite/i, /\bser\b/i, /subjunctive/i, /reflexive/i, /kitchen|food/i, /travel/i],
  fine: [/^vocabulary$/i, /imperfect/i, /pronouns/i, /regular|irregular/i, /punctuation/i], splits: true, never: [/be able|fill in|describe your|page 12|know when|guide/i], deadline: '2026-12-11' },

{ id: 'new-test-separators', today: '2026-10-05', route: ['paste', 'file'], course: 'Calculus I',
  text: `MTH 1001 – Calculus 1
Study Topics
Textbook: Calculus, 8th ed.

     1.4: Tangent & Velocity Problems
     1.5: Limits & Graphing
     1.6: Limit Laws
Test 1
     2.1: Derivatives & Rates of Change
     2.5: The Chain Rule
     2.6: Implicit Differentiation
Test 2
     3.1: Maximum & Minimum Values
     3.7: Optimization
     4.4: Indefinite Integrals
Test 3
     5.1: Area Between Curves
FINAL EXAM`,
  topics: [/tangent/i, /limits?.*graph|^limits/i, /limit laws/i, /derivatives?|rates of change/i, /chain rule/i, /implicit/i, /maximum|minimum/i, /optimization/i, /indefinite integral/i, /area between/i],
  fine: [/velocity|graphing|rates of change/i], never: [/^test|final exam|textbook|8th|study topics|mth/i], deadline: null },

{ id: 'new-learning-objectives', today: '2026-10-05', route: ['paste', 'file'], course: 'Psychology',
  text: `Module 1 Study Guide
Readings: Chapter 1 and pages 30-41

Learning Objective 1
Chapter 1 (pp. 4-5)
• Definition of psychology
• Goals of psychology
Learning Objective 2
Chapter 1 (pp. 6-11)
• Early schools of thought
   - Structuralism (Wundt, Titchener)
   - Functionalism (William James)
   - Psychoanalysis
Learning Objective 3
Chapter 1 (pp. 30-41)
• The scientific method
   - Hypothesis
   - Operational definition
• Ethics in research (p. 41)`,
  topics: [/definition of psychology/i, /goals of psychology/i, /structuralism/i, /functionalism/i, /psychoanalysis/i, /scientific method|hypothesis/i, /ethics/i],
  fine: [/schools of thought/i, /hypothesis/i, /operational definition/i, /william james|wundt/i], splits: true, never: [/learning objective|\bpp?\.|^chapter|readings|module 1/i], deadline: null },

{ id: 'new-numbered-questions', today: '2026-09-21', route: ['paste', 'file'], course: 'US History',
  text: `HISTORY 271 TEST ONE STUDY GUIDE
The test is on Wednesday, September 30. Bring a blue book.
Be prepared to answer questions on the following:

1. What was the Freedmen's Bureau?
2. What did the Fourteenth Amendment do?
3. Why did Radical Reconstruction end?
4. What was the Compromise of 1877?
5. How did sharecropping work?
6. Who were the Populists and what did they want?
7. What was the significance of Plessy v. Ferguson?
8. Why did the Homestead Strike fail?`,
  topics: [/freedmen/i, /fourteenth amendment|14th amendment/i, /reconstruction/i, /compromise of 1877/i, /sharecropping/i, /populis/i, /plessy/i, /homestead strike/i],
  never: [/blue book|be prepared|test one|^(?:what|why|who|how)\b/i], deadline: '2026-09-30' },
];
