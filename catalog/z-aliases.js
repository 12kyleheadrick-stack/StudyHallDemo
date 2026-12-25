/* StudyMeadow topic catalog: extra wording for topics that already exist (loaded last; see intake.js addAliases).
   Each line: topic id | alias;alias;... These are the ways real course outlines and textbook contents word a topic, found with tests/coverage.js --list.
   Keep an alias specific: a very common single word would attach the topic to unrelated text. */
(function (root) {
const I = root.StudyHallIntake || require('../intake.js');
I.addAliases(`
# ---- Arts, music, languages, English (batch A, from coverage check) ----
ar_ancient|egyptian art;art of ancient egypt;greek art;roman art;greek and roman art;mesopotamian art
mu_notation|clefs;the staff;staff notation;notes and rests;notes clefs and the staff
lg_present|ser versus estar;ser and estar;ser vs estar;present tense verbs;stem changing verbs
en_readcomp|reading comprehension;reading comprehension strategies;reading strategies
en_punct|grammar and punctuation;punctuation rules;commas and semicolons
en_process|essay writing;writing essays;thesis statements;thesis statement
en_research|mla;apa;citations;works cited;mla and apa citations
# ---- Biology and health ----
bioelements|chemistry of life;biological chemistry
dnarep|mutations;point mutations;frameshift mutations
senses|the eye and vision;the ear and hearing;vision and hearing;eye and ear
development|pregnancy and development;pregnancy;prenatal development;fetal development
mb_structure|gram staining;gram stain;gram positive and gram negative
mb_control|antibiotics and resistance;antibiotic resistance;antibiotics
mb_pathogens|normal flora;normal microbiota;infectious disease
anatterms|medical terminology;word parts prefixes and suffixes
kn_exercise|muscle physiology and training principles;aerobic and anaerobic;energy systems;training principles
ns_fluids|fluid and electrolyte imbalances
ns_process|pain management
# ---- Earth and environment ----
wastes|waste management;recycling;solid waste;landfills
atmos|earth's atmosphere layers;layers of the atmosphere;troposphere;stratosphere
solarsys|the solar system and planets;solar system and planets;planets of the solar system
# ---- Chemistry and physics ----
oc_subst|e1 and e2 elimination;e1 and e2;elimination reactions
workenergy|work, energy and power;work energy and power
torque|rotational motion and torque;rotational motion
currentohm|kirchhoff's rules;kirchhoff's laws;kirchhoffs laws
mirrors|lenses and mirrors;lens and mirror
lightwave|interference and diffraction;diffraction and interference
# ---- Engineering ----
en_stat_truss|trusses and frames
en_dyn_rigid|rigid body rotation;rigid body motion
en_fm_stat|pressure and hydrostatics;hydrostatics;hydrostatic pressure
en_stat_beam|beam bending and shear;shear and bending
# ---- Mathematics ----
geobasics|points, lines, planes and angles;points lines planes and angles
polygons|quadrilaterals and polygons
circlethm|circles: arcs, chords, tangents;arcs chords and tangents
coordgeo|coordinate geometry
construct|constructions
seriesum|sequences and series
convtests|convergence tests;sequences and series, convergence tests
lawsin|laws of sines and cosines;law of sines and cosines
usub|integration by substitution
matrices|matrix operations and inverses;matrix operations
bivar|correlation and regression
sampling|sampling and experimental design;experimental design
# ---- Government, history, social science, business, CS, geography ----
gv_parties|political parties and elections
gv_opinion|the media and politics;media and politics
us_jeff|early republic;jeffersonian era;the early republic and the jeffersonian era
us_sectional|slavery and sectionalism;sectionalism
wh_ea_qing|ming and qing china;ming china
wh_renaissance|the italian city-states;italian city-states
ps_methods|statistics in psychology;psychological statistics
ps_treat|therapies and treatment;therapies
ac_assets|depreciation
cs_trees|trees and graphs
cs_search|sorting and searching algorithms
cs_internet|computer networks;networking
gg_pop|migration;migration patterns
gg_urban|urban geography and models;urban models
gg_dev|industrialization and development
# ---- Batch B: wording found with the second sample (tests/coverage/h2-*.txt) ----
geobasics|angle relationships;angle pairs
extrema|maximum and minimum values;absolute maximum and minimum
m_polarcalc|polar curves and areas;polar curves
sets|sets and set operations;set operations
anova|anova;analysis of variance
mk_basics|the marketing environment;marketing environment
mk_research|consumer buyer behavior;consumer behavior;buyer behavior
ac_basics|accounting concepts and assumptions;accounting concepts
ac_cash|bad debts and allowance method;allowance method
ma_costs|managerial accounting and cost behavior;cost behavior;managerial accounting
cs_trees|balanced search trees;balanced trees;red-black trees;b-trees
cs_theory|np-completeness;np completeness;np-complete
cs_strings|string algorithms
cs_internet|tcp and the transport layer;tcp;transport layer;http and web servers
cs_ai|neural networks basics
st_notes|cornell notes;cornell method;sq3r;sq3r reading method
st_grad|analytical writing assessment;gre verbal reasoning;gre quantitative reasoning;mcat;lsat
lg_future|future and conditional tenses
lg_core|numbers, dates and telling time;greetings and introductions;vocabulary: family, food, travel
anatterms|prefixes, suffixes and root words;medical prefixes and suffixes
pc_basics|pharmacology basics
ns_med|pathophysiology of the cardiovascular system;pathophysiology
ar_elements|line, shape, color and texture;principles of design;elements of design
ar_medieval|medieval and gothic art;gothic art;gothic cathedrals
ar_20th|photography and film history
mu_history|romantic era composers;classical period;baroque music;jazz history;rock and roll history
agri|soil and agriculture;soil
es_resources|mining and mineral resources;mineral resources
en_ameri|the great gatsby;to kill a mockingbird;the scarlet letter;adventures of huckleberry finn;of mice and men;the catcher in the rye
en_argument|persuasive writing;persuasive essay
spectro|mass spectra of elements;mass spectra;photoelectron spectroscopy
gases|solids, liquids and gases;states of matter
rxntypes|representations of reactions;writing chemical equations;net ionic equations
kinetics|chemical kinetics;introduction to kinetics
collision|catalysis;catalysts
kinematics|motion along a straight line;one-dimensional motion;two-dimensional motion
density|density and pressure in fluids
ph_geoopt|geometric optics and thin lenses;geometric optics;thin lenses;thin lens equation
ph_physopt|young's double slit experiment;double slit experiment
evolution|descent with modification
planthorm|plant responses to internal and external signals;plant responses
digestive|animal nutrition
reproductive|animal reproduction
cytoskel|the cytoskeleton;cytoskeleton
invert|introduction to animal diversity;animal diversity
minerals|minerals and rock identification;rock identification
stars|life cycle of a star;life cycle of a star
gg_tools|thinking geographically;geographic skills
gg_culture|cultural patterns and processes
gg_dev|rostow's stages of growth;rostow
ec_scarcity|basic economic concepts
ec_gdp|measurement of economic performance;measuring economic performance
gv_found|interactions among branches of government;foundations of american democracy
us_civilrights|letter from birmingham jail;letter from a birmingham jail
wh_renaissance|age of reformation;renaissance and exploration
wh_scirev|scientific, philosophical and political developments
wh_indrev|industrialization and its effects
ps_disorders|clinical psychology
ps_cog|heuristics and biases;heuristics
ps_dev|attachment theory;attachment
lg_nouns|gender of nouns and articles;gender of nouns;definite and indefinite articles
cs_files|file input and output;file i/o
st_exam|test anxiety
ma_costs|break-even analysis;break even analysis;break-even point
fn_deriv|options and derivatives;stock options
ac_liab|bonds and long-term liabilities;long-term liabilities;bonds payable
# ---- Batch C: wording found with the third sample (tests/coverage/h3-*.txt) ----
ec_scarcity|ten principles of economics;thinking like an economist;principles of economics
ec_gdp|measuring a nation's income;national income accounts
ec_growth|production and growth;economic development and poverty traps;poverty traps;foreign aid
ec_money|the monetary system;money growth and inflation;saving, investment and the financial system;saving and investment
ec_trade|the open economy;international trade theory;trade barriers and tariffs;foreign exchange markets;the world trade organization
ec_structures|firms in competitive markets
ec_demand|consumer choice and indifference curves;the theory of consumer choice;indifference curves;budget constraint;utility maximization
ec_externality|public goods and common resources;asymmetric information
ec_factor|labor markets and wage determination;income inequality and poverty
ec_equil|the costs of taxation
ec_adas|the influence of monetary and fiscal policy on aggregate demand
ec_cycle|the short-run trade-off between inflation and unemployment
areabetween|areas between curves
convtests|infinite sequences
datadisp|types of data and levels of measurement;levels of measurement;categorical and quantitative data
normal|normal distribution table;the normal distribution table;z-table
m_ode2|homogeneous equations with constant coefficients;undetermined coefficients;variation of parameters
m_intapps|applications to physics and engineering
m_abstract|rings and fields;groups, subgroups and cyclic groups;polynomial rings
m_analysis|real number axioms and completeness;sequences and limits in real analysis;compactness and open sets;uniform convergence;riemann integrability
units|metric and apothecary conversions
measure|reading scales and measurement
cellresp|cellular energetics
membrane|membrane permeability;water potential
cellstruct|endosymbiosis;endosymbiotic theory
beyondmendel|chi-square test in genetics;linkage and genetic mapping
bi_genetics2|pedigree analysis;chromosome structure and aberrations;linkage and genetic mapping
cb_trafficking|vesicle trafficking;protein sorting and the endoplasmic reticulum
respiratory|respiratory mechanics and gas transport
digestive|gastrointestinal motility and secretion
endocrine|reproductive endocrinology;endocrine regulation: insulin and glucagon
agri|land and water use;integrated pest management;sustainable agriculture
climate|global change
airpoll|biomagnification;bioaccumulation;eutrophication and dead zones;acid rain
gravlaw|gravitation;kepler's laws and orbital motion
ph_geoopt|geometric and physical optics
ph_physopt|geometric and physical optics
atomicphys|quantum, atomic and nuclear physics
oc_carbonyl|carbonyl chemistry;enolates and alpha substitution;claisen condensation;michael addition;aldol and claisen reactions
oc_arom|phenols
orgrxn|pericyclic reactions;diels-alder reaction;retrosynthesis;protecting groups
us_native|the native americans and the first europeans
us_revwar|the revolutionary war and saratoga;saratoga
us_fedperiod|hamilton's financial program;alien and sedition acts
us_manifest|the texas revolution;the gold rush
wh_rivers|hammurabi's code;code of hammurabi
wh_nations|the boer war
wh_ru_soviet|the bolshevik revolution
ar_ancient|roman engineering;the colosseum and the pantheon;the colosseum
ar_nonwestern|west african masks;african masks
mu_notation|elements of music;melody harmony and rhythm;melody, harmony, rhythm
mu_modes|blues and the origins of jazz;blues
ps_sens|the visual system;hearing and the other senses
ps_dev|adolescence and identity;adulthood and aging;late adulthood and death;infant temperament;peer relationships;theory of mind;vygotsky;piaget's stages of cognitive development
ps_moral|moral reasoning
ps_person|trait theories
ps_social|group behavior
mg_org|change management
fn_markets|efficient markets
ac_ratios|financial statement analysis
en_stat_beam|shear and moment diagrams;internal forces in beams
en_th_cycles|refrigeration cycles;rankine cycle
en_th_basics|psychrometrics;properties of pure substances
# ---- Fresh sample h4 (2026-12-14): economics textbook chapters, Spanish/French course outlines ----
ec_costs|costs of production;cost of production
ecd_laborecon|earnings and discrimination;discrimination in labor markets
fn_tvm|basic tools of finance;the basic tools of finance;tools of finance
ec_money|the monetary system;monetary system
ecd_exchange|open-economy macroeconomics;open economy macroeconomics;open-economy macro
lg_nouns|noun gender and plural forms;noun gender;gender and plural forms
lg_core|telling time;travel, health and clothing
lg_es_vocab|family and descriptions;food and restaurant vocabulary;restaurant vocabulary;family vocabulary
lg_fr_past|passé composé with avoir and être;passe compose with avoir and etre
ecd_utility|the theory of consumer choice;theory of consumer choice
ecd_exchange|the open economy
hd_wh_russrev|the bolshevik revolution;bolshevik revolution
pd_sensperc|the eye and vision;the ear and hearing;the visual system
# ---- Fresh sample h5 (2026-12-14, second): wording that missed ----
mx_collect|collecting data: sampling and experiments;sampling and experiments
cs_internet|computing systems and the internet
gg_tools|geographic tools and map skills;map skills
ps_methods|scientific foundations of psychology
geo|geometry for construction
ar_20th|modern art movements
# ---- Abbreviations students actually type ----
us_ww2|ww2;wwii;world war two;second world war
wh_ww2|ww2;wwii;world war two;second world war
he_wwii2|ww2;wwii
us_ww1|ww1;wwi;world war one;first world war
wh_ww1|ww1;wwi;world war one;first world war
us_civilrights|mlk;martin luther king;civil rights era
# ---- Language plans: wording students type (multi-word on purpose; single words like "gender" or "numbers" would hit other subjects) ----
lg_present|verbs;spanish verbs;french verbs;german verbs;italian verbs;irregular verbs;regular verbs;verb conjugation
lg_nouns|noun gender;gender and number;masculine and feminine;definite articles;indefinite articles;articles and gender;articles and plurals
lg_core|numbers and colors;colors and numbers;food and drink;numbers, colors and days
lg_questions|asking questions;question words;interrogatives
lg_future|le futur;futur simple
lg_fr_verbs|avoir et etre;etre and avoir;avoir and etre;faire and aller;irregular french verbs
lg_ja_particles|japanese particles;wa and ga
# ---- Short names students type for existing topics (probe of 270 typical lines, 2026-12-14). Single words only where specific to the subject. ----
planttrans|plant structure;plant anatomy
kinetics|reaction rates;rates of reaction
hess|hess law
torque|torque
px_fluids|fluid mechanics
us_slavery1|slavery
us_manifest|westward expansion
us_sixties|the 1960s;the sixties
us_immig|immigration
hd_wh_mongol|the mongols;mongols
hd_wh_ref2|reformation
wh_scirev|enlightenment
gv_exec|presidency;the president
gv_judicial|judiciary;the judicial branch
gv_amend|amendments
gv_parties|political parties;two-party system
gv_elections|elections
ecd_unemp|unemployment
ecd_banking|banking
ecd_pubfin|taxation
us_imperial|imperialism
us_constconv|the constitution
heart|heart and circulation;circulatory system
phylo|classification
electrochem|electrochemistry
reflection|refraction;lenses;optics
quantum|quantum
nuclearphys|nuclear physics
# ---- h6 fresh sample (night shift, third) ----
mx_exploring|descriptive statistics and graphs;descriptive statistics;displaying data with graphs
ad_glands|the endocrine system;endocrine system
mb_metabolism|microbial genetics;bacterial genetics and gene transfer
mb_control|antimicrobial drugs and resistance;antibiotic resistance;antimicrobial drugs
es_astro2|the night sky and celestial coordinates;celestial coordinates;night sky and celestial coordinates
ed_energy2|renewable and nonrenewable energy;renewable and nonrenewable resources
so_family|family and education;family and marriage
so_edu|family and education
cs_par|parallel processing;parallel computing
ac_cash|receivables and bad debts;accounts receivable and bad debts
# ---- h7 fresh sample (night shift, fourth) ----
lg_es_vocab|food and restaurants;school and classroom vocabulary;classroom vocabulary;school vocabulary;school supplies and classroom objects
ad_homeo2|human body systems overview;overview of the body systems;body systems overview
matter|matter and measurement
measure|matter and measurement
en_ameri|native american oral traditions and early colonial writing;colonial american writing;early american literature
ec_personal|budgeting and saving;loans and interest;credit and debt basics
finmath|loans and interest
geobasics|points, lines and planes;points lines and planes
circlethm|circles: arcs, chords and tangents;circles arcs chords and tangents
nu_macro|nutrition and healthy eating
ps_stress|mental health and stress management;stress management
# ---- h8 fresh sample (night shift, fifth) ----
heat|temperature and the zeroth law;zeroth law of thermodynamics
px_thermo2|heat, work and the first law;heat work and the first law;first law of thermodynamics
entropy|free energy
cx_org2|structure and bonding in organic chemistry
oc_subst|alkyl halides: substitution and elimination;alkyl halides substitution and elimination;alkyl halides
ecd_utility|consumer theory and utility;consumer theory
pd_language|language and thought
ps_cog|categories and concepts;concepts and categories
pl_intro|what is philosophy
pl_logic|logic and argument;logic and arguments
pl_epist|theories of knowledge;theory of knowledge
pl_mind|the mind-body problem;mind-body problem;mind body problem
cs_sec|security and protection
ar_medieval|medieval art
ar_20th|modern art
mu_intervals|intervals
mu_form|form and analysis
mx_exploring|measures of variability;measures of spread
bivar|regression and correlation;correlation and regression
earthsys|earth's systems;earths systems
water_res|water and land resources
`);
// Fresh sample h9 (2026-12-14): high school and intro course wording.
I.addAliases(`
lg_es_vocab|clothing and shopping vocabulary;weather and seasons;telling time and daily routine
ec_personal|budgeting basics;buying a car;renting vs buying a home;renting versus buying a home;taxes and paychecks;insurance types
digestive|digestive organs
# ---- Anatomy and physiology, the short names students type ----
joints|joints;the joints;joints and articulations
urinary|kidneys;the kidneys;kidney function
respiratory|lungs;the lungs;lungs and breathing;respiratory gas exchange
skeletal|bones;bone tissue;bones of the skull;bones of the body;skull bones;bone growth;bone remodeling
ad_eye|human eye;eye anatomy
ad_ear|human ear;ear anatomy
`);
// Phrases a topic must not match (found by probing pasted lines).
I.addExclusions(`
hd_wh_ref2|martin luther king
wh_renaissance|martin luther king
he_scirev|newton's laws;newton's law;newton's first law;newton's second law;newton's third law;newton's laws of motion
`);

})(typeof window !== 'undefined' ? window : globalThis);
