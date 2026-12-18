// Synthetic teaching materials. Expected topics describe the assessed content, not every noun in the source.
const F = require('./fixtures');
const cell = ['Mitosis', 'Photosynthesis', 'Cell respiration'];
const weekly = [
  'BIO 101 – Principles of Biology', 'Instructor: Casey Lee | Room 201', 'Office hours: Monday 2–4 pm',
  'Week 1: Mitosis', 'Week 2: Meiosis', 'Week 3: Photosynthesis', 'Week 4: Cellular respiration',
  'Midterm exam: 25% of course grade', 'Week 5: DNA replication', 'Week 6: Natural selection',
  'Attendance policy: contact the instructor before missing class.', 'Academic integrity and late work',
  'Required textbook: Introductory Biology, 4th edition'
];
const algebra = ['Linear equations','Systems of equations','Quadratic equations','Exponential growth and decay'];
const calc = ['Limits','Power rule','Product rule','Chain rule'];
const portal = content => '<html><head><title>Student portal</title></head><body><nav>Calculus • Photosynthesis • Factoring</nav><main>' +
  content + '<p>Read the assigned pages before each class. Bring your notebook and be prepared to explain your results with a partner. Please submit the weekly practice set by Friday at noon through the student portal.</p></main>' +
  '<aside>Meiosis and genetics</aside><footer>Cell division • Trigonometry</footer></body></html>';
const reading = 'Work in pairs to explain each concept in your own words. Give an example and describe what would change if the starting conditions changed. Compare your answers at the end of class.';
const pdf = (headings) => F.pdf([headings.flatMap(t=>[{t,size:18},{t:reading.slice(0,72)},{t:reading.slice(72,141)}])]);
const examples = [
  {id:'typed',plan:'Biology',type:'typed',input:cell.join('\n'),want:cell},
  {id:'original-file',plan:'Biology',type:'txt',input:cell.join('\n'),want:cell},
  {id:'weekly-syllabus',plan:'Biology',type:'txt',input:weekly.join('\n'),want:['Mitosis','Meiosis','Photosynthesis','Cell respiration','DNA replication','Natural selection']},
  {id:'semester-outline',plan:'Algebra II',type:'txt',input:[
    'MATH 112 – Spring 2027','Instructor: Jordan Lake','Course schedule',...algebra.map((s,i)=>'Week '+(i+1)+' | '+s),
    'Grading policy: final exam 40%, assignments 60%','Office hours: Tuesday 4–5 PM','No classes during spring break.'
  ].join('\n'),want:algebra},
  {id:'long-course',plan:'Calculus',type:'txt',input:['Course syllabus',...calc.map((s,i)=>'Week '+(i+1)+' - '+s),
    ...Array.from({length:130},(_,i)=>'Reading '+(i+1)+': Write a short reflection on the assigned pages and submit it by Friday.')].join('\n'),want:calc},
  {id:'lecture-notes',plan:'Biology',type:'docx',input:F.docx([
    {t:'Unit 2: Cell energy',style:'Heading1'},{t:'Photosynthesis',style:'Heading2'},
    {t:'Photosynthesis captures light energy in plants.'},{t:'Cell respiration',style:'Heading2'},
    {t:'Compare how cellular respiration releases energy.'},{t:'Office hours',style:'Heading2'},{t:'Wednesday by appointment.'}
  ]),want:['Photosynthesis','Cell respiration']},
  {id:'review-packet',plan:'Calculus',type:'pdf',input:pdf(calc),want:calc},
  {id:'lecture-slides',plan:'Chemistry',type:'pptx',input:F.pptx([
    {title:'Atomic structure',body:['Compare protons and neutrons.']},
    {title:'Ionic bonding',body:['Describe the attraction between oppositely charged ions.']},
    {title:'Covalent bonding',body:['Draw a model of a shared pair.']},
    {title:'Homework',body:['Submit your notes before Friday.']}
  ]),want:['Atomic structure','Ionic bonding','Covalent bonding']},
  {id:'course-link',plan:'Calculus',type:'html',input:portal('<h1>Course syllabus</h1>'+calc.map(t=>'<h2>'+t+'</h2><p>'+reading+'</p>').join('')+'<h2>Grading policy</h2>'),want:calc},
  {id:'weekly-link',plan:'Biology',type:'html',input:portal('<h1>Course schedule</h1><ul>'+cell.map((t,i)=>'<li>Week '+(i+1)+': '+t+'</li>').join('')+'</ul>'),want:cell},
  {id:'linked-pdf',plan:'Biology',type:'linkedPDF',input:pdf(['Mitosis','Meiosis','Photosynthesis','Cellular respiration']),want:[...cell,'Meiosis']},
  {id:'course-specific',plan:'Art history',type:'docx',input:F.docx([
    {t:'Course outline',style:'Heading1'},{t:'Architecture of the Sahel',style:'Heading2'},
    {t:'Compare local building practices in two cities.'},{t:'Textiles of the Andes',style:'Heading2'},
    {t:'Identify techniques using the examples in class.'},{t:'Attendance policy',style:'Heading2'}
  ]),want:['Architecture of the Sahel','Textiles of the Andes']},
  {id:'custom-list',plan:'Design studio',type:'txt',input:'- Wayfinding in public parks\n- Tactile signage\n- Auditing campus routes',want:['Wayfinding in public parks','Tactile signage','Auditing campus routes']},
  {id:'repeated-lines',plan:'Biology',type:'txt',input:'Mitosis\nMitosis\nCellular respiration\nPhotosynthesis\nPhotosynthesis',want:cell},
  {id:'policies-only',plan:'Calculus',type:'html',input:portal('<h1>Course policies</h1><h2>Office hours</h2><p>Contact Professor Newton during the posted hours.</p><h2>Grading scale</h2><p>Grade appeals have time limits. Late work has limits.</p>'),want:[]},
  {id:'private-link',plan:'Biology',type:'html',input:'<form><input type="password"></form><p>Sign in to view this module.</p>',want:[],blocked:true},
  {id:'dated-syllabus',plan:'Environmental studies',type:'txt',input:[
    'Course schedule', 'Week 1 | Sep 3 | Urban heat islands | Chapter 1','Week 2 | Sep 10 | Coastal flood maps | Chapter 2',
    'Week 3 | Sep 17 | Fall break | No class','Week 4 | Sep 24 | Wetland restoration | Chapter 3','Week 5: Final exam'
  ].join('\n'),want:['Urban heat islands','Coastal flood maps','Wetland restoration']},
  {id:'qualified-topics',plan:'Biology',type:'txt',input:'Week 1: Mitosis in plants\nWeek 2: Mitosis in animals\nWeek 3: Meiosis\nWeek 4: Spring break',want:['Mitosis in plants','Mitosis in animals','Meiosis']},
  {id:'policy-course',plan:'Political science',type:'txt',input:'Week 1: Public policy\nWeek 2: Housing policy\nWeek 3: Monetary policy\nAttendance policy: students must sign in',want:['Public policy','Housing policy','Monetary policy']},
  {id:'excluded-section',plan:'Biology',type:'html',input:portal('<h2>Exam topics</h2><p>Photosynthesis</p><h2>Not covered on this exam</h2><p>Meiosis</p><h2>DNA replication</h2>'),want:['Photosynthesis','DNA replication']},
  {id:'table-link',plan:'Environmental studies',type:'html',input:portal('<h1>Course schedule</h1><table>'+
    '<tr><th>Week</th><th>Topic</th><th>Reading</th></tr><tr><td>Week 1</td><td>Urban heat islands</td><td>Chapter 1</td></tr>'+
    '<tr><td>Week 2</td><td>Habitat corridors</td><td>Chapter 2</td></tr><tr><td>Week 3</td><td>Spring break</td><td></td></tr></table>'),
    want:['Urban heat islands','Habitat corridors']},
  {id:'exam-handout',plan:'Design studio',type:'txt',input:[
    'Topics for the final:', '- Tactile signage','- Accessible paths','- Color contrast',
    'Excluded topics:', '- Transit maps','- Public sculpture'
  ].join('\n'),want:['Tactile signage','Accessible paths','Color contrast']},
  {id:'after-exclusion',plan:'Biology',type:'txt',input:'Not on this exam:\nMeiosis\nTopics for the final:\n- Photosynthesis\n- Cell respiration',want:['Photosynthesis','Cell respiration']},
  {id:'negated',plan:'Biology',type:'txt',input:'Topics for this exam:\nMitosis\nPhotosynthesis\nNot on this exam: Meiosis\nDo not study cellular respiration.',want:['Mitosis','Photosynthesis']}
];
// Additional materials tested after the initial 24 cases.
const physics=['One-dimensional motion','Newton’s laws','Conservation of energy','Momentum and collisions'];
const lit=['Unreliable narrators','Imagery and symbolism','Narrative voice'];
const statistics=['Sampling distributions','Confidence intervals','Hypothesis testing'];
const psychology=['Working memory','Long-term memory','Classical conditioning'];
const annotated='Review the relevant sections before the seminar. Bring two worked examples and be ready to compare your approach with the rest of the group. All submissions should be made through the online course portal.';
examples.push(
{id:'physics-syllabus',type:'txt',plan:'Physics I',input:['PHYS 120 | Fall term','Course schedule','Office hours: Thursday 3–5 pm',
  'Week 1: One-dimensional motion','Week 2: Newton’s laws','Week 3: Conservation of energy','Week 4: Momentum and collisions',
  'Week 5: Midterm exam','Grading policy: 35% assignments, 65% exams'].join('\n'),want:physics},
{id:'literature-docx',type:'docx',plan:'Literature seminar',input:F.docx([{t:'Reading prose',style:'Heading1'},
  {t:'Unreliable narrators',style:'Heading2'},{t:'How does the account change between chapters?'},
  {t:'Imagery and symbolism',style:'Heading2'},{t:'Mark three recurring objects in the assigned text.'},
  {t:'Narrative voice',style:'Heading2'},{t:'Rewrite the passage from a different viewpoint.'}]),want:lit},
{id:'statistics-pdf',type:'pdf',plan:'Statistics',input:F.pdf([[{t:'Review packet',size:20},{t:'Sampling distributions',size:16},{t:'Work in pairs. Use the first dataset for this section.',size:11},
  {t:'Confidence intervals',size:16},{t:'Write a clear interpretation of your answer.',size:11},
  {t:'Hypothesis testing',size:16},{t:'Explain your conclusion to a classmate.',size:11}]]),want:statistics},
{id:'psychology-slides',type:'pptx',plan:'Psychology',input:F.pptx([{title:'Working memory',body:['How much can a student keep in mind at once?']},
  {title:'Long-term memory',body:['Compare remembering an event and recalling a fact.']},
  {title:'Classical conditioning',body:['Identify the learned response in this example.']}]),want:psychology},
{id:'architecture-link',type:'html',plan:'Architecture',input:'<html><head><title>School of Design</title></head><body><nav>Departments | Admissions | Calendar</nav><main><h1>Course schedule</h1><h2>Week 1: Gothic architecture</h2><h2>Week 2: Flying buttresses</h2><h2>Week 3: Ribbed vaults</h2><p>'+annotated+'</p></main><footer>Alumni links</footer></body></html>',want:['Gothic architecture','Flying buttresses','Ribbed vaults']},
{id:'finance-link',type:'html',plan:'Finance',input:'<main><h1>Final exam</h1><h2>Time value of money</h2><p>'+annotated+'</p><h2>Present value</h2><h2>Compound interest</h2><h2>Not on the final</h2><p>Bond valuation and portfolio theory</p></main>',want:['Time value of money','Present value','Compound interest']}
);
// Release checks from the additional integrated review.
const intro = 'Bring the assigned reading to class and compare your working notes with a partner. Complete the practice exercises by the following Friday. Ask the instructor if you have questions about the submission deadline.';
examples.push(
{id:'studio-calendar',plan:'Urban design',type:'txt',input:['DES 206 • Fall 2027','Weekly outline','Week 1 | Sep 3 | Campus wayfinding | Chapter 1','Week 2 | Sep 10 | Tactile signage | Chapter 2','Week 3 | Sep 17 | No class | Campus holiday','Week 4 | Sep 24 | Pedestrian desire lines | Chapter 3','Midterm exam: 30% of the course grade','Office hours: Thursday by appointment'].join('\n'),want:['Campus wayfinding','Tactile signage','Pedestrian desire lines']},
{id:'biology-exclusion',plan:'Biology',type:'txt',input:'Week 1: Mitosis\nThe final exam will not cover meiosis but will cover photosynthesis.',want:['Mitosis','Photosynthesis']},
{id:'section-break',plan:'Biology',type:'docx',input:F.docx([{t:'Not on this exam',style:'Heading2'},{t:'Cellular respiration'},{t:'Exam topics',style:'Heading2'},{t:'Week 1: Meiosis'},{t:'Week 2: Mitosis'}]),want:['Meiosis','Mitosis']},
{id:'print-studio',plan:'Printmaking',type:'pdf',input:F.pdf([[{t:'Review packet',size:19},{t:'Relief printing',size:16},{t:'Assess the sample prepared for the first studio session.',size:11},{t:'Registering two colors',size:16},{t:'Identify two errors and discuss the results in pairs.',size:11},{t:'Drypoint etching',size:16},{t:'Explain the decisions made in preparing a second sample.',size:11}]]),want:['Relief printing','Registering two colors','Drypoint etching']},
{id:'seminar-link',plan:'World literature',type:'html',input:'<html><head><title>Seminar</title></head><body><nav>Course catalog | Algebra | Contact</nav><main><h1>Course schedule</h1><ul><li>Week 1: Oral epics</li><li>Week 2: Dramatic irony</li><li>Week 3: Epistolary fiction</li></ul><p>'+intro+'</p></main><footer>News | Directory | Office hours</footer></body></html>',want:['Oral epics','Dramatic irony','Epistolary fiction']},
{id:'format-only',plan:'Biology',type:'txt',input:'Midterm exam: take-home\nFinal exam: multiple choice\nThe exam will not cover photosynthesis.',want:[]},
{id:'linked-handout',plan:'Algebra',type:'linkedPDF',input:F.pdf([[{t:'Practice packet',size:20},{t:'Linear equations',size:16},{t:'Explain each step in your solution to a partner.',size:11},{t:'Systems of equations',size:16},{t:'Check the class example in two different ways.',size:11},{t:'Quadratic formula',size:16},{t:'Use a calculator to check your result at the end.',size:11}]]),want:['Linear equations','Systems of equations','Quadratic formula']},
{id:'auth-wall',plan:'Statistics',type:'html',input:'<main><h1>Student login</h1><form><input type="password"></form></main>',want:[],blocked:true}
);
examples.push({
  id:'passive-scope', plan:'Biology', type:'txt',
  input:'Meiosis will not be covered but photosynthesis will be covered.\nThe quiz will not cover mitosis but will cover cell respiration only if time permits.',
  want:['Photosynthesis']
});
module.exports = examples;
