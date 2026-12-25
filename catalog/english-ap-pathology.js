/* StudyMeadow topic catalog: AP English language and literature skills (kind english) and general pathology (kind biology). See intake.js (addCatalog). */
(function (root) {
const I = root.StudyHallIntake || require('../intake.js');
I.addCatalog('english', `
en_claims|Claims, reasoning and evidence|2|Argument and rhetoric|en_argument|claims reasoning and evidence;line of reasoning;warrants and assumptions;counterargument;concession and refutation;qualifiers;straw man;logical fallacies;slippery slope;rhetorical situation
en_aplang|AP Language essays: synthesis, argument and rhetorical analysis|3|Argument and rhetoric|en_claims en_rhet|synthesis essay;argument essay;rhetorical analysis essay;ap lang essays;ap language and composition;sourcing evidence in synthesis;sophistication point
en_tone|Tone, diction and syntax|2|Reading and analysis|en_lit|tone shifts;diction and syntax;tone and attitude;shifts in tone;syntax and sentence variety;connotation and denotation
en_litarg|Literary argumentation and the analysis essay|3|Writing about literature|en_lit|literary argumentation;thesis for the literary analysis essay;literary analysis essay;line of commentary;ap literature essays;ap literature and composition;prose fiction essay
en_narr2|Narrator and point of view|2|Reading and analysis|en_lit|unreliable narrator;first-person and third-person;omniscient narrator;narrator and point of view;narrative perspective;narrative point of view
en_shortfic|Short fiction and plot structure|2|Reading and analysis|en_lit|short fiction analysis;short story analysis;plot structure;exposition and climax;rising action and resolution;theme, plot and characterization
en_subjpred|Subjects and predicates|1|Grammar|en_parts|subjects and predicates;simple and compound subjects;complete predicate;simple predicate
`);
I.addCatalog('biology', `
pa_injury|Cell injury, adaptation and cell death|4|General pathology|cb_cellcycle|cell injury and necrosis;cell injury;necrosis;apoptosis versus necrosis;hypoxic injury;reversible and irreversible injury;cellular adaptations;hyperplasia and hypertrophy;atrophy and metaplasia;free radical injury
pa_inflam|Inflammation and tissue repair|4|General pathology|im_innate|acute inflammation;chronic inflammation;inflammatory mediators;granulomas;wound healing;tissue repair and fibrosis;exudate and edema
pa_hemo|Hemodynamic disorders and thrombosis|4|General pathology|bloodcomp|hemodynamic disorders;thrombosis;embolism;infarction;edema and hyperemia;virchow's triad;shock pathophysiology;hemorrhage and hemostasis
pa_neoplasia|Neoplasia: how tumors form and spread|4|General pathology|bi_cancer|neoplasia;benign and malignant tumors;tumor grading and staging;metastasis;carcinogenesis;oncogenes and tumor suppressors;tumor markers;paraneoplastic syndromes
pa_genetic|Genetic and developmental disease|4|General pathology|bi_genetics2|human genetic disorders;single-gene disorders;chromosomal disorders;down syndrome;cystic fibrosis;sickle cell disease;inborn errors of metabolism;genetic counseling
`);
})(typeof window !== 'undefined' ? window : globalThis);
