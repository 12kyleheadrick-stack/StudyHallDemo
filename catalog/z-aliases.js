/* StudyHall topic catalog: extra wording for topics that already exist (loaded last; see intake.js addAliases).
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
cs_basics|number systems and binary arithmetic;binary arithmetic
cs_internet|tcp and the transport layer;tcp;transport layer;http and web servers
cs_lists|list comprehensions;lists and tuples;tuples
cs_funcs|modules and libraries
cs_ai|classification and decision trees;clustering;cross-validation;overfitting;neural networks basics
st_notes|cornell notes;cornell method;sq3r;sq3r reading method
st_grad|analytical writing assessment;gre verbal reasoning;gre quantitative reasoning;mcat;lsat
lg_future|future and conditional tenses
lg_core|numbers, dates and telling time;greetings and introductions;vocabulary: family, food, travel
lg_sound|basic chinese characters;chinese characters;kanji;pinyin and tones;hiragana and katakana
lg_prep|particles in japanese;japanese particles
lg_questions|sentence structure in mandarin
lg_present|japanese verb conjugation;verb conjugation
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
`);
})(typeof window !== 'undefined' ? window : globalThis);
