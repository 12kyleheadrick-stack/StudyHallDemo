/* StudyHall topic catalog, batch 3: engineering basics, biochemistry, law, communication, education, more history themes,
   commonly assigned literature, and test preparation. Format: id | Topic name | level 1-5 | Module | prerequisite ids | other wording | w = generic wording.
   See addCatalog() in intake.js. */
(function (SHI) {

SHI.addCatalog('eng', `
engintro|Engineering design process and problem solving|1|Engineering foundations||engineering design process, define the problem, brainstorming, prototype and testing, design constraints, criteria and constraints, engineering ethics, decision matrix, technical drawing, CAD basics, units and estimation
engstatics|Statics and structures|3|Mechanics for engineers|engintro|free body diagrams in statics, equilibrium of rigid bodies, trusses, method of joints, method of sections, centroids, moment of a force, internal forces, shear and bending moment diagrams, friction in statics, distributed loads
dynamicseng|Dynamics|4|Mechanics for engineers|engstatics|particle kinematics, rigid body kinematics, newton's second law in engineering, work-energy in dynamics, impulse and momentum engineering, vibrations, rotating bodies, equations of motion
mechmat|Mechanics of materials|4|Mechanics for engineers|engstatics|stress and strain, young's modulus, hooke's law materials, torsion of shafts, beam bending, deflection of beams, mohr's circle, buckling of columns, factor of safety, fatigue, yield strength, stress-strain curve
thermoeng|Engineering thermodynamics|4|Thermal and fluid engineering|engintro|first law of thermodynamics engineering, rankine cycle, otto cycle, refrigeration cycle, enthalpy and steam tables, entropy generation, heat exchangers, thermodynamic efficiency, psychrometrics, heat transfer engineering
fluidseng|Fluid mechanics for engineers|4|Thermal and fluid engineering|engintro|reynolds number, pipe flow, head loss, pumps, bernoulli in engineering, boundary layer, drag and lift, dimensional analysis in fluids, open channel flow, turbomachinery, fluid statics engineering
circuitseng|Circuit analysis|3|Electrical engineering|engintro|nodal analysis, mesh analysis, thevenin equivalent, norton equivalent, superposition in circuits, operational amplifiers, op-amp circuits, RC and RL transients, phasors, AC power, frequency response, filters, bode plot
digitaleng|Digital logic and microcontrollers|3|Electrical engineering|circuitseng|boolean algebra and gates, flip-flops, sequential logic, state machines, microcontrollers, arduino, sensors and actuators, analog to digital conversion, embedded systems, FPGA, binary counters
signals|Signals and systems|5|Electrical engineering|circuitseng|fourier series, fourier transform, laplace transform in systems, convolution, linear time-invariant systems, sampling theorem, z-transform, transfer functions, frequency domain, discrete-time signals
controls|Control systems|5|Electrical engineering|signals|feedback control, PID controller, stability analysis, root locus, block diagrams, step response, poles and zeros, steady-state error, state space, open loop and closed loop
matsci|Materials science|3|Materials and manufacturing|engintro|crystal structures metals, phase diagrams, steel and alloys, polymers and ceramics, composites, material properties, heat treatment, corrosion engineering, semiconductors materials, defects and dislocations, hardness testing
mfg|Manufacturing and design|3|Materials and manufacturing|engintro|machining, casting, welding, 3D printing, injection molding, tolerances, sheet metal forming, quality control engineering, design for manufacturing, assembly, CNC machining
chemeng|Chemical and process engineering|4|Materials and manufacturing|thermoeng|mass balances, energy balances, unit operations, reactor design, distillation, heat transfer in process, process flow diagram, separation processes, chemical kinetics engineering, material balance
civileng|Civil and environmental engineering|3|Materials and manufacturing|statics|structural design, soil mechanics, foundations, transportation engineering, hydrology engineering, water treatment, surveying, concrete and steel design, construction management, geotechnical engineering
`);

SHI.addCatalog('biology', `
biochem1|Biochemistry: amino acids and proteins|4|Biochemistry|aminoacids|amino acid properties, pKa of amino acids, isoelectric point, protein purification, protein structure determination, ligand binding, hemoglobin and myoglobin, enzymes catalysis mechanism, protein folding diseases
biochem2|Enzymes and kinetics in biochemistry|4|Biochemistry|enzymekin|enzyme mechanisms, lineweaver-burk plot, catalytic strategies, serine proteases, enzyme inhibitors drugs, regulation of enzyme activity, coenzymes and vitamins, transition state, kcat and efficiency
metabolism|Metabolism and bioenergetics|4|Biochemistry|etc krebs|gluconeogenesis, glycogen metabolism, pentose phosphate pathway, fatty acid oxidation, beta oxidation, ketone bodies, lipid biosynthesis, amino acid metabolism, urea cycle, metabolic regulation, free energy in metabolism, insulin and glucagon signaling
molbio|Molecular biology techniques|4|Biochemistry|recombdna|western blot, ELISA, PCR techniques, qPCR, cloning techniques, gene knockout, microscopy techniques, flow cytometry, DNA sequencing methods, cell culture, CRISPR applications, protein expression
neurosci|Neuroscience|4|Biochemistry|neurophys|synaptic plasticity, long-term potentiation, neural circuits, sensory systems neuroscience, motor control, learning and memory neuroscience, neuroanatomy, neurodevelopment, neurological disorders, glial cells, brain imaging techniques
zoology|Zoology and animal physiology|3|Diversity of life|vertebr invert|animal adaptations, thermoregulation, osmoregulation in animals, animal reproduction strategies, animal locomotion, comparative anatomy of animals, insects biology, marine biology, animal nutrition, entomology
botany|Botany and plant physiology|3|Plants|plants|plant anatomy, plant nutrition, mineral uptake, water transport in plants, plant growth and development, auxins and plant hormones, photoperiodism, flowering plants reproduction, ferns and mosses, plant adaptations, seed germination
immunol|Immunology|4|Anatomy and physiology|lymphimm|innate immune cells, antibody structure, B cell development, T cell receptor, vaccines design, hypersensitivity, transplant rejection, immunodeficiency, complement system, antigen presentation, cytokine signaling
genetics2|Genetics: inheritance and genomes (college)|4|Genetics|pedigree biotech|linkage mapping, recombination frequency, quantitative genetics, population genetics, genome organization, transposable elements, chromosomal rearrangements, model organisms, genetic screens, GWAS, epigenetic inheritance
`);

SHI.addCatalog('law', `
lawintro|Introduction to law and the legal system|1|Law foundations||sources of law, civil vs criminal law, common law, statutes and regulations, precedent, court systems, federal and state courts, jurisdiction, legal reasoning, burden of proof, legal terminology
conlaw|Constitutional law|3|Law foundations|lawintro|judicial review constitutional law, due process clause, equal protection analysis, commerce clause, first amendment law, fourth amendment law, fifth amendment, separation of powers law, federalism law, rights of the accused law, standing and ripeness
crimlaw|Criminal law|3|Criminal law and procedure|lawintro|elements of a crime, mens rea and actus reus, homicide, theft crimes, criminal defenses, self-defense, insanity defense, inchoate crimes, conspiracy, accomplice liability, sentencing law
crimpro|Criminal procedure|4|Criminal law and procedure|crimlaw|search and seizure, probable cause, warrants, miranda rights, exclusionary rule, interrogation, right to counsel, bail, grand jury, plea bargaining law, trial process, appeals criminal
contracts|Contract law|3|Private law|lawintro|offer and acceptance, consideration, contract formation, breach of contract, remedies, statute of frauds, capacity, defenses to contract, parol evidence, uniform commercial code, third-party beneficiaries
torts|Tort law|3|Private law|lawintro|negligence, duty of care, breach and causation, strict liability, intentional torts, defamation, product liability, damages in tort, comparative negligence, assault and battery, premises liability
property|Property and family law|3|Private law|lawintro|real property, ownership and possession, landlord and tenant, easements, adverse possession, wills and trusts, intellectual property law, marriage and divorce law, child custody, zoning, eminent domain
civpro|Civil procedure and evidence|4|Private law|torts contracts|pleadings, discovery, summary judgment, jury trial, personal jurisdiction, venue, class actions, rules of evidence, hearsay, relevance, burden of proof civil, privilege, expert witnesses
bizlaw|Business and employment law|3|Private law|contracts|business organizations law, agency, corporate law, partnership law, employment law, discrimination law employment, at-will employment, secured transactions, bankruptcy basics, antitrust, consumer law, securities regulation
adminlaw|Administrative law|4|Law foundations|conlaw|administrative agencies, rulemaking, delegation doctrine, chevron deference, judicial review of agencies, administrative procedure act, adjudication, regulatory process
intllaw|International law|4|Law foundations|lawintro|treaties, customary international law, international court of justice, human rights law, laws of war, geneva conventions, sovereignty and law, international criminal court, diplomatic immunity, trade law, law of the sea
legalwrite|Legal research and writing|3|Law foundations|lawintro|case briefs, irac method, legal citation, bluebook, statutory interpretation, legal memoranda, shepardizing, reading case law, persuasive legal writing, primary and secondary legal sources
`);

SHI.addCatalog('comm', `
commintro|Communication theory and basics|1|Communication foundations||communication process model, sender and receiver, verbal and nonverbal communication, communication barriers, active listening, feedback, communication context, perception in communication, communication ethics, mass communication theories
interpersonal|Interpersonal communication|2|Communication foundations|commintro|relationship communication, conflict management, assertiveness, self-disclosure, emotional intelligence, communication styles, nonverbal cues, empathy, intercultural communication, small group communication, teamwork
speechcomm|Public speaking and persuasion|2|Speech and rhetoric|commintro|speech organization, speech outline, informative speech, persuasive speech, audience analysis, delivery techniques, visual aids, rhetoric, aristotle's rhetoric, monroe's motivated sequence, speaking anxiety, evaluating speeches
mediastud|Media studies and mass communication|3|Media|commintro|media effects theories, agenda setting, framing theory, media ownership, advertising and society, social media communication, media literacy analysis, news production, propaganda, public relations basics, media law and ethics, digital media
journalism|Journalism and news writing|3|Media|mediastud|inverted pyramid, news values, interviewing, news ledes, ap style, reporting and sourcing, fact checking journalism, investigative reporting, press freedom, feature writing, broadcast journalism, headlines
orgcomm|Organizational and professional communication|3|Communication foundations|interpersonal|business writing, email etiquette, meeting communication, presentations at work, workplace communication, leadership communication, crisis communication, resumes and cover letters, job interviews, negotiation
`);

SHI.addCatalog('edu', `
childdev|Child development|2|Education foundations||stages of child development, physical development children, language development, cognitive development children, social and emotional development, attachment in children, play and learning, developmental milestones, early childhood, adolescent development
learntheory|Learning theories and teaching methods|3|Education foundations|childdev|constructivism, behaviorism in teaching, bloom's taxonomy, multiple intelligences in the classroom, differentiated instruction, scaffolding, inquiry-based learning, cooperative learning, direct instruction, motivation in learning, growth mindset
classmgmt|Classroom management|3|Teaching practice|learntheory|classroom rules, positive reinforcement in classrooms, behavior management strategies, transitions, classroom environment, parent communication, school discipline, building relationships with students
curricdesign|Curriculum, lesson planning and assessment|3|Teaching practice|learntheory|lesson plan design, learning objectives, backward design, formative assessment, summative assessment, rubrics, standardized testing in education, grading practices, standards-based curriculum, unit planning
specialed|Special education and inclusion|3|Teaching practice|childdev|IEP, individualized education program, 504 plan, learning disabilities, ADHD in the classroom, autism in education, inclusion, IDEA law, universal design for learning, assistive technology, response to intervention
edfound|Foundations and policy of education|3|Education foundations|childdev|history of american education, brown v. board education, no child left behind, every student succeeds act, school funding, charter schools, teacher certification, education law, diversity in education, philosophy of education, educational equity
`);

SHI.addCatalog('history', `
afam|African American history|3|US history: themes|slavery civilrights|african american history, great migration, harlem renaissance themes, reconstruction black codes history, jim crow laws, buffalo soldiers, tuskegee airmen, black panther party, black codes, marcus garvey, civil rights leaders, african american inventors, historically black colleges
nativeam|Native American history|3|US history: themes|usnative nativepolicy|trail of tears history, indian removal, dawes act history, indian boarding schools, american indian movement history, native american sovereignty, tribal governments, wounded knee 1973, plains tribes, iroquois confederacy, native american languages and culture
immighist|Immigration in US history|3|US history: themes|immig|waves of immigration, irish famine immigrants, chinese exclusion act history, immigration act of 1924, national origins quota, bracero, immigration reform, refugees in america, nativism history, ellis island and angel island history, dreamers and daca
womenhist|Women's history|3|US history: themes|womenrights|colonial women, abigail adams, seneca falls history, suffrage movement history, women in world war ii, feminism history, women in the civil rights movement, equal pay act, women and work history, title ix history
labhist|Economic and business history|3|US history: themes|gilded depression|panic of 1837, panic of 1893, great depression causes, industrial economy history, rise of corporations, railroad history, bank failures, new deal economics, postwar economic boom, stagflation history, globalization of the economy, 2008 recession history
milhist|Military history and warfare|3|US history: themes|civilwar ww1us|american military history, war of 1812 battles, civil war battles, world war i battles, world war ii battles, korean war history, vietnam war strategy, modern warfare technology, military technology history, naval warfare history, cold war arms race history
techhist|History of science and technology|3|World history: themes|scirev indrev|history of medicine, printing press impact, steam power history, electricity and telephone, automobile history, aviation history, space race history, computer history, internet history, nuclear technology history, agricultural technology history
relighist|History of religion|3|World history: themes|religions|spread of christianity history, spread of buddhism, spread of islam history, protestant reformation religion history, religious conflicts history, history of judaism, history of hinduism, religious tolerance history, secularization history
womenworld|Women and social history worldwide|4|World history: themes|enlightenment|women in ancient civilizations, women in medieval europe, women in the french revolution, suffrage worldwide, women in colonial societies, women's movements in asia and africa, family and gender in history, social history methods
`);

SHI.addCatalog('english', `
# ----- Commonly assigned literature (characters, themes, context) -----
litgatsby|The Great Gatsby|3|Assigned novels||great gatsby, f. scott fitzgerald, nick carraway, jay gatsby, daisy buchanan, american dream in gatsby, green light, valley of ashes, roaring twenties novel
litmockingbird|To Kill a Mockingbird|3|Assigned novels||to kill a mockingbird, harper lee, scout finch, atticus finch, boo radley, tom robinson trial, maycomb, racial injustice in fiction
litmice|Of Mice and Men|2|Assigned novels||of mice and men, steinbeck, george and lennie, curley's wife, dream of the farm, great depression novel
litcatcher|The Catcher in the Rye|3|Assigned novels||catcher in the rye, holden caulfield, j.d. salinger, phoniness, adolescent alienation
litlord|Lord of the Flies|3|Assigned novels||lord of the flies, william golding, ralph and jack, piggy and the conch, civilization vs savagery, simon and the beast
lit1984|1984 and Animal Farm|3|Assigned novels||george orwell, 1984 novel, big brother, winston smith, newspeak, animal farm, napoleon and snowball, totalitarianism in literature, dystopian fiction
litbrave|Brave New World and Fahrenheit 451|3|Assigned novels||brave new world, aldous huxley, fahrenheit 451, ray bradbury, guy montag, dystopian society, soma, censorship in fiction
litromeo|Romeo and Juliet|2|Assigned plays||romeo and juliet, montagues and capulets, friar laurence, mercutio, star-crossed lovers, shakespeare tragedy romeo, tybalt
litmacbeth|Macbeth|3|Assigned plays||macbeth, lady macbeth, three witches, banquo's ghost, ambition and guilt, macduff, tragic hero macbeth
lithamlet|Hamlet|4|Assigned plays||hamlet, claudius, ophelia, to be or not to be, ghost of hamlet's father, polonius, revenge tragedy, yorick
litothello|Othello, Julius Caesar and other Shakespeare|4|Assigned plays||othello, iago, julius caesar, brutus and cassius, midsummer night's dream, taming of the shrew, twelfth night, the tempest, king lear, merchant of venice
litgreek|Greek and classical works|3|Assigned novels||the odyssey, the iliad, homer, oedipus rex, antigone, sophocles, aeneid, virgil, greek epic, heroic journey, odysseus, achilles
litjane|Pride and Prejudice and Jane Austen|3|Assigned novels||pride and prejudice, jane austen, elizabeth bennet, mr. darcy, sense and sensibility, emma, regency england novel
litbronte|Jane Eyre and Wuthering Heights|4|Assigned novels||jane eyre, charlotte bronte, wuthering heights, emily bronte, heathcliff, rochester, gothic romance, victorian novel
litdickens|Dickens: Great Expectations and A Tale of Two Cities|4|Assigned novels||great expectations, pip and estella, charles dickens, a tale of two cities, oliver twist, a christmas carol, victorian england, sydney carton
litfrank|Frankenstein and Dracula|3|Assigned novels||frankenstein, mary shelley, victor frankenstein, the creature, dracula, bram stoker, gothic horror, romantic era novel
litscarlet|The Scarlet Letter and The Crucible|3|Assigned novels||the scarlet letter, hester prynne, nathaniel hawthorne, dimmesdale, the crucible, arthur miller, salem witch trials literature, john proctor, puritan society in fiction
litmelville|Moby-Dick and Melville|4|Assigned novels||moby-dick, herman melville, captain ahab, ishmael, white whale, bartleby, symbolism of the whale
littwain|Huckleberry Finn and Mark Twain|3|Assigned novels||adventures of huckleberry finn, mark twain, huck and jim, tom sawyer, mississippi river novel, satire in twain, southern dialect
litharlem|Their Eyes Were Watching God and Harlem Renaissance literature|3|Assigned novels||their eyes were watching god, zora neale hurston, janie crawford, langston hughes, harlem renaissance literature, invisible man, ralph ellison, richard wright, native son
litmorrison|Toni Morrison, Maya Angelou and Alice Walker|4|Assigned novels||beloved, toni morrison, i know why the caged bird sings, maya angelou, the color purple, alice walker, song of solomon, the bluest eye
litangelou|Memoirs and nonfiction classics|3|Assigned nonfiction||narrative of the life of frederick douglass, night by elie wiesel, the diary of anne frank, long walk to freedom, walden, thoreau, civil disobedience, malcolm x autobiography, a raisin in the sun, the glass castle
litpoems|Famous poems and poets|3|Assigned poetry||emily dickinson, walt whitman, robert frost, the road not taken, edgar allan poe, the raven, langston hughes poems, maya angelou poems, william blake, wordsworth, keats, shelley, t.s. eliot, the waste land, sylvia plath, john donne
litwar|War and coming-of-age novels|3|Assigned novels||all quiet on the western front, the things they carried, slaughterhouse-five, catch-22, the red badge of courage, a separate peace, the outsiders, the giver, a long way gone, the kite runner, the book thief
litworld|World literature and translations|4|Assigned novels||things fall apart, chinua achebe, one hundred years of solitude, garcia marquez, the metamorphosis, kafka, the stranger, camus, crime and punishment, dostoevsky, don quixote, cervantes, the divine comedy, dante, candide, voltaire literature
litmodern|Modern and contemporary classics|4|Assigned novels||mrs dalloway, virginia woolf, ulysses, james joyce, heart of darkness, joseph conrad, the sun also rises, hemingway, the old man and the sea, a farewell to arms, the grapes of wrath, east of eden, as i lay dying, faulkner, the sound and the fury
`);

SHI.addCatalog('general', `
testintro|Standardized test strategy: SAT and ACT|2|Test preparation||SAT math, SAT reading and writing, ACT english, ACT math, ACT reading, ACT science, test timing strategy, guessing strategies, score reports, college admissions testing, evidence-based reading, grammar questions on the SAT, data interpretation on the ACT
testap|AP exam skills|2|Test preparation||AP exam format, free-response questions, multiple choice strategies AP, document-based question strategy, long essay question, AP scoring rubrics, AP lab questions, thesis for AP essays, AP exam timing, college board
testgrad|Graduate and professional entrance exams|4|Test preparation||GRE verbal reasoning, GRE quantitative reasoning, analytical writing, MCAT sections, LSAT logical reasoning, LSAT reading comprehension, GMAT, nursing entrance exams, praxis exams, professional licensing exam strategy
studysmart|Studying for finals and long-term memory|1|Research and study skills||study plan for finals, spaced practice, retrieval practice, interleaving, mind maps, mnemonics, memory palace, practice tests, teach-back method, avoiding cramming, study groups, active reading SQ3R, exam week routine
collegeskills|College and career skills|2|Research and study skills||academic writing in college, reading academic papers, citation management, lab report writing, time management for college, note-taking in lectures, group projects, office hours, internships and career planning, résumé writing
readingskills|Reading strategies and annotation|1|Research and study skills||annotating a text, skimming and scanning, active reading, reading nonfiction, summarizing readings, close reading strategy, reading comprehension strategies, speed reading myths, vocabulary in context
mathstudy|How to study math and problem solving|1|Research and study skills||problem solving strategies, working backward, check your work, math study habits, math anxiety, estimation and reasonableness, showing work, word problem strategy, error analysis
`);

})(StudyHallIntake);
