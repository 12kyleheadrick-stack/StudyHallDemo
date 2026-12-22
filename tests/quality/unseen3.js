// Fourth labelled set, written after the fixes for unseen.js and unseen2.js and before the first run on it.
module.exports = [
{ id: 'fourth-objectives-verbs', today: '2027-02-08', route: ['paste', 'file'], course: 'Anatomy and Physiology',
  text: `A&P I  Lecture Exam 3 Objectives
Exam: Wed Feb 24, 9:30 am

Students will be able to:
1. Describe the structure of skeletal muscle.
2. Explain the sliding filament theory.
3. Compare slow-twitch and fast-twitch fibers.
4. List the steps of excitation-contraction coupling.
5. Identify the parts of a neuron.
6. Explain how an action potential travels along an axon.`,
  topics: [/skeletal muscle/i, /sliding filament/i, /twitch/i, /excitation-contraction/i, /neuron/i, /action potential/i],
  never: [/objectives|students will|exam 3/i], deadline: '2027-02-24' },
{ id: 'fourth-moodle-weeks', today: '2026-09-07', route: ['paste', 'file'], course: 'Sociology',
  text: `SOC 101 Course Outline
Week 1 (Sept 7)
Introduction to sociology
Read chapter 1

Week 2 (Sept 14)
Culture and society
Read chapter 2

Week 3 (Sept 21)
Socialization
Read chapter 3
Quiz 1

Week 4 (Sept 28)
Social stratification
Read chapter 4

Week 5 (Oct 5)
Midterm exam, October 7`,
  topics: [/introduction to sociology/i, /culture/i, /socialization/i, /stratification/i], never: [/read chapter|quiz|^week|midterm|outline/i], deadline: '2026-10-07' },
{ id: 'fourth-dash-definitions', today: '2026-10-05', route: ['paste', 'file'], course: 'Biology',
  text: `Cell organelles quiz friday

nucleus - holds the DNA
mitochondria - makes ATP
ribosomes - make proteins
golgi apparatus - packages proteins
lysosomes - break down waste
cell membrane - controls what goes in and out`,
  topics: [/nucleus/i, /mitochondria/i, /ribosomes?/i, /golgi/i, /lysosomes?/i, /cell membrane/i], fine: [/organelles/i], never: [/friday|quiz/i], deadline: '2026-10-09' },
{ id: 'fourth-comma-heavy', today: '2026-10-05', route: ['paste', 'file'], course: 'US History',
  text: `APUSH Period 5 Review (1844-1877)
Test Mon. 10/19

Manifest Destiny: Texas annexation, Oregon, Mexican-American War
Sectional crisis: Compromise of 1850, Kansas-Nebraska Act, Dred Scott decision
Civil War: Emancipation Proclamation, Gettysburg, Total war
Reconstruction: 13th-15th Amendments, Freedmen's Bureau, Compromise of 1877`,
  topics: [/manifest destiny/i, /sectional crisis|compromise of 1850/i, /civil war/i, /reconstruction/i], fine: [/./], splits: true, never: [/^test|period 5|10\/19/i], deadline: '2026-10-19' },
{ id: 'fourth-slides-titles', today: '2026-10-05', route: ['file'], course: 'Computer Science',
  text: `# CS 201: Data Structures
Midterm review slides
# Agenda
# Big-O notation
- O(1), O(log n), O(n), O(n log n)
- ignore constants
# Linked lists
- insert at head is O(1)
- search is O(n)
# Stacks and queues
- LIFO vs FIFO
# Hash tables
- collisions: chaining, probing
# Questions?
# Thank you!`,
  topics: [/big-?o/i, /linked lists/i, /stacks/i, /hash tables/i], fine: [/queues|collisions|lifo|chaining/i], splits: true, never: [/agenda|questions|thank you|ignore constants|midterm|cs 201/i], deadline: null },
{ id: 'fourth-teen-list', today: '2026-10-05', route: ['paste'], course: '',
  text: `ok so my chem test is on thursday and its on
naming compounds
balancing equations
types of reactions
mole conversions (ugh)
percent composition
she said no limiting reactants`,
  topics: [/naming compounds/i, /balancing/i, /types of reactions/i, /mole conversions/i, /percent composition/i], never: [/limiting/i, /thursday|she said|ok so/i], deadline: '2026-10-08' },
{ id: 'fourth-pages-homework', today: '2026-11-02', route: ['paste', 'file'], course: 'Geometry',
  text: `Geometry Ch 4 Test Review - Congruent Triangles
Test date: Friday, November 13

4-1 Classifying triangles ........ p. 212 #1-12
4-2 Angle relationships in triangles ........ p. 220 #3-15 odd
4-3 Congruent triangles ........ p. 228 #2-10
4-4 SSS and SAS ........ p. 237 #1-8
4-5 ASA, AAS and HL ........ p. 246 #4-11
4-6 CPCTC ........ p. 255 #1-6`,
  topics: [/classifying triangles/i, /angle relationships/i, /^(?:4-3 )?congruent triangles/i, /sss|sas/i, /asa|aas/i, /cpctc/i], orderFree: true, /* the title names the unit first */ fine: [/\bhl\b|aas/i], splits: true, never: [/#|p\. ?\d|test date|review/i], deadline: '2026-11-13' },
{ id: 'fourth-spanish-school', today: '2026-10-05', route: ['paste', 'file'], course: 'Ciencias',
  text: `Guía de estudio - Examen de ciencias
Fecha: 16 de octubre

Temas:
- La célula y sus partes
- La fotosíntesis
- La respiración celular
- La mitosis
- El ADN

No entra: la meiosis`,
  topics: [/c[ée]lula /i, /fotos[ií]ntesis/i, /respiraci[oó]n/i, /mitosis/i, /ADN/i], never: [/meiosis|gu[ií]a|fecha|examen/i], deadline: '2026-10-16' },
];
