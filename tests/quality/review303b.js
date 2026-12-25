// Inputs from the second independent review of PR 303: common sheet shapes that the first version read worse than the live app.
const S = (id, deadline, text, topics, x) => Object.assign({ id: 'second-' + id, today: '2027-01-06', route: ['paste', 'file'], course: 'Algebra 1', deadline, text, topics, prereqsFine: true, splits: true, orderFree: true }, x);
const T = [/slope/i, /intercepts/i, /functions/i, /inequal/i], L = [/exponent/i, /polynomial/i, /factoring/i];
const table = row => 'Date\tTopic\nJan 8\tSlope\nJan 12\tIntercepts\nJan 14\tFunctions\nJan 21\t' + row + '\nJan 25\tInequalities';
module.exports = [
  /* the test of a unit in a schedule row keeps its day, and is not a topic */
  ...['Unit 1 Test', 'Unit 1 Exam (Ch 1-3)', 'Chapter 3 Test', 'Module 2 Test', 'Unit 1 Quiz', 'Exam 1'].map(r => S('row-' + r.replace(/\W+/g, '-'), '2027-01-21', table(r), T, { never: [/\b(?:test|exam|quiz)\b/i] })),
  S('row-bars', '2027-01-21', table('Unit 1 Test').replace(/\t/g, ' | '), T, { never: [/test/i] }),
  S('row-spaces', '2027-01-21', table('Unit 1 Test').replace(/\t/g, '    '), T, { never: [/test/i] }),
  /* one line of homework does not hide the topics under it */
  ...['Homework p. 212 #1-20', 'Homework: p. 212 #1-20', 'Homework p. 212 #1-20 due January 20', 'Homework: finish the packet'].map((h, i) => S('homework-' + i, '2027-01-25', 'Unit 6 test Monday January 25\n' + h + '\nExponent rules\nAdding polynomials\nFactoring', L, { never: [/homework|packet|212/i] })),
  S('final-format', '2027-01-27', 'A&P Semester 1 Final Exam Review\nFinal: Wed. Jan 27, 8:00-9:45\nUnit 1: Homeostasis\nUnit 2: Cells\nUnit 3: Tissues\nUnit 4: Muscle tissue\nUnit 5: Nervous system\n50 multiple choice, 2 short answer\nReview packet due Jan 25', [/homeostasis/i, /cells/i, /tissues/i, /muscle/i, /nervous/i], { course: 'Anatomy and Physiology', never: [/choice|packet/i] }),
  S('checked-boxes', null, 'Skeletal system checklist\n[ ] Bones of the hand and wrist\n[x] Skull bones\n[ ] Vertebral column\n[ ] Types of fractures', [/bones of the hand/i, /^skull/i, /vertebral/i, /fractures/i], { course: 'Anatomy and Physiology', never: [/\[/, /checklist/i] })
];
