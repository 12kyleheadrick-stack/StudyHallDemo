/* StudyMeadow topic catalog: depth batch 2. Computer science and data science, a few business topics, test preparation and study skills,
   and language-specific grammar topics (Spanish, French, German, Mandarin, Japanese). Levels: 1 first course ... 4 college. See intake.js (addCatalog). */
(function (root) {
const I = root.StudyHallIntake || require('../intake.js');
I.addCatalog('cs', `
# ---- Computer systems ----
cs_arch|Computer architecture and the CPU|3|Computer systems|cs_basics|cpu architecture;instruction set;fetch-decode-execute cycle;registers and alu;pipelining;cache memory;memory hierarchy;clock speed and cores;von neumann architecture;risc and cisc;pipelining and caches
cs_asm|Assembly and machine language|4|Computer systems|cs_arch|assembly language;machine code;opcodes;assemblers;instruction encoding;stack frames and the call stack
cs_repr|Data representation and number bases|2|Computer systems|cs_basics|number systems and binary arithmetic;number systems;binary arithmetic;two's complement;floating-point representation;number base conversion;data representation;character encoding;ascii and unicode;bitwise operators;overflow and rounding error;binary arithmetic and conversion
cs_storage|File systems and storage|3|Computer systems|cs_basics|file systems;storage devices;ssd and hard drives;raid;file permissions;directories and paths;disk scheduling
cs_net2|Network layers and protocols|3|Networks and security|cs_internet|osi model;tcp/ip model;transport layer;tcp and udp;network layer;routing;subnetting;ethernet and wifi;http and https;network protocols;lan and wan;computer networks
cs_sec|Cybersecurity and cryptography|3|Networks and security|cs_internet|cryptography;symmetric and asymmetric encryption;hashing and salting;digital signatures;ssl and tls;firewalls;malware;sql injection;cross-site scripting;two-factor authentication;penetration testing;social engineering attacks;security threats
cs_dist|Distributed systems and cloud computing|4|Networks and security|cs_os cs_net2|distributed systems;virtualization;containers and docker;microservices;load balancing;cap theorem;consensus algorithms;mapreduce;cloud services
cs_par|Parallel and concurrent programming|4|Computer systems|cs_os|parallel computing;multithreading;gpu programming;mutex and semaphores;thread safety;concurrency bugs;speedup and amdahl's law
cs_digital|Boolean logic and digital design|3|Computer systems|cs_basics|karnaugh maps;combinational circuits;sequential circuits;flip-flops;half adder and full adder;truth tables in computing;logic circuit design
cs_compiler|Compilers, interpreters and language design|4|Programming languages|cs_oop cs_theory|compilers and interpreters;lexical analysis;parsing;abstract syntax trees;type systems;programming language design;context-free grammars in parsing
# ---- Programming ----
cs_py|Python basics|2|Programming languages|cs_vars|python;python syntax;python variables;indentation in python;python data types;print and input in python;python programming
cs_pyds|Lists, tuples, dictionaries and sets in Python|2|Programming languages|cs_py|lists and tuples;list comprehensions;python lists and tuples;dictionaries in python;sets in python;slicing;iterating over collections;python collections
cs_exc|Exceptions, errors and debugging|3|Programming languages|cs_funcs|exceptions;try and except;error handling;exception handling;debugging;stack traces;raising exceptions;assertions;exceptions and error handling
cs_modules|Modules, libraries and APIs|3|Programming languages|cs_funcs|modules and libraries;importing modules;software libraries;packages and package managers;apis;pip and npm;using an api;third-party libraries
cs_js|JavaScript fundamentals and the DOM|3|Web development|cs_web|javascript fundamentals;event listeners;callbacks and promises;async and await;dom manipulation;fetch api;ajax;javascript functions and objects
cs_backend|Servers, REST APIs and web back ends|4|Web development|cs_web cs_db|rest api;http methods;json;web servers;client-server architecture;cookies and sessions;authentication tokens;node.js;http status codes
cs_java|Java and C++ fundamentals|3|Programming languages|cs_oop|java;statically typed languages;compiling and running programs;pointers and references;memory management;header files;java virtual machine;garbage collection
cs_inherit|Inheritance, polymorphism and interfaces|3|Programming languages|cs_oop|inheritance;polymorphism;abstract classes;interfaces in programming;method overriding;encapsulation;subclasses and superclasses
cs_fp|Functional programming|4|Programming languages|cs_funcs cs_recur|functional programming;lambda functions;higher-order functions;map filter and reduce;immutability;pure functions;closures
cs_apa|AP Computer Science A review|3|AP Computer Science|cs_oop|ap computer science a;ap csa;arraylists;2d arrays;string methods in java;static methods;object-oriented design;free response coding
cs_apcsp|AP Computer Science Principles ideas|2|AP Computer Science|cs_basics|ap computer science principles;ap csp;create performance task;abstraction in computing;digital information;lossless and lossy compression;impact of computing;big ideas in computing
cs_se2|Software design, testing and delivery|4|Data and software|cs_se|design patterns;uml diagrams;software architecture;model-view-controller;refactoring;technical debt;continuous integration;requirements engineering;test-driven development
cs_hci|Human-computer interaction and UX design|3|Data and software|cs_basics|user experience;usability;ui design;accessibility in design;wireframes and prototypes;user research;human-computer interaction
# ---- Algorithms and data structures in depth ----
cs_sortalgo|Sorting algorithms|3|Algorithms|cs_search cs_bigo|merge sort;quicksort;heapsort;bubble sort;insertion sort;selection sort;sorting algorithms;radix sort;sorting and searching algorithms
cs_baltree|Balanced trees, tries and search structures|4|Data structures|cs_trees|avl trees;red-black trees;b-trees;tries;prefix trees;balanced binary search trees;segment trees;balanced search trees
cs_traverse|Graph traversal and shortest paths|4|Algorithms|cs_graphs|breadth-first search;depth-first search;bfs and dfs;topological sort;a-star search;bellman-ford;floyd-warshall;kruskal's algorithm;prim's algorithm;breadth-first and depth-first search
cs_np|NP-completeness and computational complexity|4|Algorithms|cs_theory cs_bigo|np-complete problems;p versus np;np-hard;polynomial-time reductions;complexity classes;satisfiability problem;traveling salesman problem;decidability and undecidability
cs_strings2|String algorithms and pattern matching|4|Algorithms|cs_strings cs_bigo|string matching;knuth-morris-pratt;regular expressions;edit distance;longest common subsequence;suffix trees;text search algorithms
# ---- Data and machine learning ----
cs_datasci|Data science workflow and data cleaning|3|Data science|cs_lists cs_data|data science;data wrangling;data cleaning;handling missing data;exploratory data analysis;pandas and dataframes;csv files;data pipelines;feature engineering
cs_viz|Data visualization|3|Data science|cs_datasci|data visualization;charts and graphs in code;matplotlib;scatter plots and histograms in code;dashboards;storytelling with data
cs_ml1|Supervised learning: regression and classification|4|Data science|cs_ai|classification and decision trees;linear regression in machine learning;logistic regression;decision trees;random forests;k-nearest neighbors;support vector machines;naive bayes;training and test sets;classification and regression
cs_ml2|Unsupervised learning and model evaluation|4|Data science|cs_ml1|clustering;k-means;hierarchical clustering;dimensionality reduction;principal component analysis;cross-validation and overfitting;cross-validation;overfitting and underfitting;bias-variance tradeoff;confusion matrix;precision and recall
cs_nn|Deep learning and neural networks|4|Data science|cs_ml1|deep learning;backpropagation;gradient descent;activation functions;convolutional neural networks;recurrent neural networks;transformers;large language models
cs_sql2|SQL queries and database design in depth|3|Data and software|cs_db|sql joins;inner join and outer join;group by;aggregate functions;subqueries;database indexes;transactions;acid properties;nosql databases;entity-relationship diagrams
`);
I.addCatalog('business', `
mg_proj|Project management|3|Management|mg_basics|project management;gantt charts;critical path method;pert charts;scope creep;stakeholders;waterfall and agile methods;work breakdown structure;project risk management
mg_intl|International business|3|Management|mg_strategy|international business;exporting and importing;foreign direct investment;multinational corporations;trade agreements and tariffs for business;cultural differences in business;global supply chains;exchange rate risk
mg_quality|Quality, lean and supply chain operations|3|Management|mg_ops|six sigma;lean manufacturing;just-in-time inventory;total quality management;inventory management;supply chain management;operations and quality
mg_analytics|Business statistics and analytics|3|Management|mg_basics|business analytics;business statistics;forecasting;regression for business;a/b testing;key performance indicators;descriptive statistics for business
mg_comm|Business communication|2|Management|mg_basics|business communication;professional emails and memos;negotiation;workplace communication;business presentations;teamwork and conflict
ac_tax2|Income tax basics|2|Personal finance|fn_personal|income tax;tax brackets;deductions and credits;w-2 and 1040 forms;payroll taxes;sales tax;filing taxes
fn_insure|Insurance and risk management|2|Personal finance|fn_personal|insurance;deductibles and premiums;life insurance;auto insurance;health insurance;homeowners insurance;risk management personal
fn_realestate|Real estate and mortgages|3|Personal finance|fn_tvm|mortgages;real estate investing;home appraisal;closing costs;fixed and adjustable rate mortgages;down payment;real estate
`);
I.addCatalog('study', `
# ---- Test preparation by section ----
st_satmath|SAT math: algebra, advanced math and data analysis|3|Test preparation||heart of algebra;passport to advanced math;problem solving and data analysis;sat math;sat math strategies;grid-in questions;additional topics in math
st_satrw|SAT reading and writing sections|3|Test preparation||sat reading and writing;craft and structure;information and ideas;expression of ideas;sat grammar;transitions and rhetorical synthesis
st_actmath|ACT math|3|Test preparation||act math;act mathematics;act math strategies;act pre-algebra and algebra;act geometry and trigonometry
st_actread|ACT reading and English|3|Test preparation||act reading;act english;prose fiction passage;natural science passage;social science passage;humanities passage;act usage and mechanics;act rhetorical skills
st_actsci|ACT science|3|Test preparation||act science;data representation questions;research summaries;conflicting viewpoints passage;science reasoning test
st_apfrq|AP free-response and essay strategies|3|Test preparation||free-response questions;frq strategies;dbq;document-based question;long essay question;short-answer questions;ap rubric;ap argument essay;ap essay thesis
st_apmc|AP multiple-choice strategies|3|Test preparation||multiple-choice strategies;process of elimination;pacing on exams;guessing strategy;stimulus-based questions;ap multiple choice
st_gre|GRE verbal and quantitative skills|4|Test preparation||text completion;sentence equivalence;gre reading comprehension;gre vocabulary;quantitative comparison;data interpretation;gre math
st_gmat|GMAT sections|4|Test preparation||data sufficiency;critical reasoning;sentence correction;gmat quantitative;gmat verbal;gmat focus edition
st_lsat|LSAT reasoning skills|4|Test preparation||analytical reasoning;logical reasoning questions;flaw questions;assumption questions;strengthen and weaken questions;conditional reasoning;lsat reading passages
st_mcat|MCAT science sections|4|Test preparation||chemical and physical foundations of biological systems;biological and biochemical foundations of living systems;psychological, social and biological foundations of behavior;critical analysis and reasoning skills;mcat passage strategies;mcat biological and biochemical foundations
st_nclex|NCLEX and allied health exams|4|Test preparation||nclex-rn;nclex-pn;hesi exam;teas exam;nursing entrance exams;prioritization questions;delegation questions
st_ged|GED and high school equivalency|3|Test preparation||ged;hiset;high school equivalency;ged math;ged reasoning through language arts;ged science;ged social studies
st_vocab|Vocabulary building for tests|2|Test preparation||word roots and prefixes for tests;vocabulary for standardized tests;gre vocabulary lists;flashcards for vocabulary;context clues strategy
st_essay|Timed essay writing|2|Study skills||timed writing;essay structure;thesis and topic sentences;five-paragraph essay;essay planning under time pressure;essay writing
st_mem|Memory techniques and mnemonics|1|Study skills||mnemonic devices;method of loci;memory palace;chunking;acronyms and acrostics;peg system;memorization techniques and mnemonics;active recall and spaced repetition
st_plan|Study plans and exam countdowns|1|Study skills||study schedule;exam countdown;cramming versus spaced practice;weekly study plan;midterm study plan;final exam study plan;prioritizing topics;goal setting and planning
st_focus|Focus, procrastination and motivation|1|Study skills||procrastination;pomodoro technique;focus and distraction;digital distractions;habit building;motivation strategies;deep work;procrastination and motivation
st_mathtest|Math test-taking skills|2|Study skills||showing your work;checking answers;estimation strategies;calculator strategies;plugging in answers;backsolving
st_lab|Lab report writing and the scientific method|2|Study skills||lab report;scientific method;writing a hypothesis;variables and controls;data tables and graphs;lab conclusions;error analysis in labs
st_apply|College applications and financial aid|3|Study skills||college applications;personal statement;fafsa;scholarships;letters of recommendation;college admissions;common app
st_career|Career readiness and interviews|3|Study skills||resume writing;interview skills;internships;career exploration;linkedin;job applications;cover letters
`);
I.addCatalog('lang', `
# ---- Spanish ----
lg_es_serestar|Ser and estar|1|Spanish|lg_present|ser and estar;ser versus estar;ser vs estar;uses of ser;uses of estar
lg_es_past|Preterite and imperfect|2|Spanish|lg_past|preterite versus imperfect;preterite and imperfect;preterito;pretérito;imperfecto;preterite imperfect spanish
lg_es_obj|Object pronouns and gustar|2|Spanish|lg_pron|verbs like gustar;gustar;le and les become se;double object pronouns spanish
lg_es_reflex|Reflexive verbs and daily routine|2|Spanish|lg_present|daily routine verbs;se constructions;se impersonal;reflexive verbs spanish
lg_es_perfect|Perfect tenses|3|Spanish|lg_past|haber;pluscuamperfecto;perfect tenses spanish
lg_es_subj|Subjunctive and commands in Spanish|3|Spanish|lg_subj|subjuntivo;tú commands;usted commands;formal and informal commands;wishes and doubts;noun clauses subjunctive;present subjunctive spanish
lg_es_porpara|Por versus para|2|Spanish|lg_prep|por versus para;por and para;por vs para
lg_es_vocab|Thematic vocabulary: family, food, travel|1|Spanish|lg_core|spanish vocabulary;thematic vocabulary;family vocabulary;food vocabulary;travel vocabulary;clothing vocabulary;house and home vocabulary;school vocabulary;body parts vocabulary;weather vocabulary
# ---- French ----
lg_fr_gender|Gender, articles and agreement in French|1|French|lg_nouns|adjectives and agreement;partitive articles;contractions au and du;placement of adjectives;french articles and gender;french adjective agreement
lg_fr_verbs|Regular and irregular French verbs|1|French|lg_present|regular -er verbs;french -ir verbs;french -re verbs;etre and avoir;avoir and etre;aller and faire;stem-changing verbs in french;present tense french
lg_fr_past|Passé composé and imparfait|2|French|lg_past|passe compose;imparfait;passe compose versus imparfait;plus-que-parfait;past participles french
lg_fr_future|Futur, conditionnel and si clauses|2|French|lg_future|futur proche;futur simple;conditionnel;si clauses;french future and conditional
lg_fr_subj|Subjonctif|3|French|lg_subj|subjonctif;french subjunctive;expressions of doubt and emotion french
lg_fr_pron|Pronouns y and en, and relative pronouns|3|French|lg_pron|pronouns y and en;direct object pronouns french;relative pronouns qui and que;disjunctive pronouns;pronoun order french
lg_fr_neg|Negation and questions in French|1|French|lg_questions|ne pas negation;est-ce que questions;inversion questions;interrogative words french;negative expressions
lg_fr_sound|French pronunciation, liaison and accents|1|French|lg_sound|french pronunciation;liaison;silent letters french;nasal vowels;accents in french;french alphabet;french pronunciation and the alphabet
# ---- German ----
lg_de_cases|German cases and articles|2|German|lg_nouns|nominative accusative dative genitive;der die das;german cases;german articles;two-way prepositions;accusative and dative prepositions
lg_de_verbs|German verbs and word order|2|German|lg_present|modal verbs german;separable verbs;verb second rule;german word order;subordinate clause word order;german present tense
lg_de_past|German past tenses and Konjunktiv|3|German|lg_past|perfekt;präteritum;konjunktiv ii;plusquamperfekt;german past tense
# ---- Mandarin and Japanese ----
lg_zh_tones|Mandarin pinyin and tones|1|Mandarin|lg_sound|pinyin and tones;mandarin tones;tone pairs;pinyin
lg_zh_chars|Chinese characters, radicals and HSK|2|Mandarin|lg_zh_tones|basic chinese characters;chinese characters;chinese radicals;stroke order;hsk;simplified and traditional characters;character components
lg_zh_grammar|Mandarin grammar: measure words, particles and aspect|2|Mandarin|lg_zh_tones|sentence structure in mandarin;measure words;sentence particles;ba construction;aspect markers le guo zhe;mandarin word order;mandarin grammar
lg_ja_kana|Hiragana, katakana and kanji|1|Japanese|lg_sound|hiragana;katakana;kanji;kana;japanese writing system;furigana
lg_ja_particles|Japanese particles and sentence structure|2|Japanese|lg_ja_kana|particles in japanese;japanese particles;wa ga wo ni de particles;topic particle;subject-object-verb order;japanese sentence structure;desu and masu
lg_ja_verbs|Japanese verb forms and politeness|3|Japanese|lg_ja_particles|japanese verb conjugation;masu form;te form;plain form;keigo;polite and casual speech;japanese counters;japanese verb forms
# ---- Language-learning skills ----
lg_exam|World language exams and speaking tasks|3|Language skills|lg_read|ap spanish language;ap french language and culture;interpretive communication;presentational speaking;simulated conversation;cultural comparison presentation;oral proficiency exam;delf and dele
lg_vocab|Vocabulary strategies: cognates and word families|1|Language skills|lg_core|cognates;false friends;word families in languages;idioms in a new language;vocabulary flashcards languages;language learning strategies
`);
I.addCatalog('biology', `
hl_firstaid|First aid, CPR and emergency care|1|Health and safety||first aid;cpr;aed and defibrillators;emergency care and cpr;choking and the heimlich maneuver;bleeding control;recognizing shock;burns first aid;heart attack and stroke recognition;recovery position
`);
})(typeof window !== 'undefined' ? window : globalThis);
