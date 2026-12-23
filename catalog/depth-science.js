/* StudyMeadow topic catalog: biology, chemistry and physics depth (finer-grained units, high school and AP style). Levels: 1 introductory, 2 standard, 3 intermediate, 4 advanced. See intake.js (addCatalog) for the format. */
(function (root) {
const I = root.StudyHallIntake || require('../intake.js');
I.addCatalog('biology', `
bd_scimethod|The scientific method and experimental design in biology|1|Foundations||scientific method;independent variable;dependent variable;control group;hypothesis;experimental design;controlled experiment;variables and controls
bd_carbs|Carbohydrates, lipids, proteins and nucleic acids|2|Biochemistry|macromol|monosaccharide;polysaccharide;triglyceride;phospholipid;amino acid;peptide bond;nucleotide;dehydration synthesis;hydrolysis;starch;cellulose;glycogen
bd_prokeuk|Prokaryotic and eukaryotic cells|1|Cell biology|cellstruct|prokaryote;eukaryote;cell wall;chloroplast;mitochondria;nucleoid;endosymbiotic theory;plant and animal cells
bd_osmosis|Diffusion, osmosis and tonicity|2|Cell biology|transport|diffusion;osmosis;facilitated diffusion;active transport;hypertonic;hypotonic;isotonic;water potential;concentration gradient;sodium-potassium pump;endocytosis;exocytosis
bd_fermentation|Anaerobic respiration and fermentation|2|Cell biology|glycolysis|fermentation;lactic acid fermentation;alcoholic fermentation;anaerobic respiration;nad+ regeneration
bd_chemiosmosis|Electron transport chain and chemiosmosis|3|Cell biology|krebs|electron transport chain;chemiosmosis;atp synthase;proton gradient;oxidative phosphorylation;nadh;fadh2;proton motive force
bd_cyclehist|DNA, RNA and the central dogma|2|Molecular genetics|dna|central dogma;mrna;trna;rrna;codon;anticodon;rna polymerase;transcription;translation;reading frame;start codon;stop codon
bd_mutations|Mutations and genetic disorders|2|Molecular genetics|dnarep|point mutation;frameshift;missense;nonsense;silent mutation;sickle cell anemia;cystic fibrosis;down syndrome;nondisjunction;chromosomal mutations
bd_punnett|Punnett squares and probability in genetics|2|Genetics|mendel|punnett square;dominant and recessive;genotype;phenotype;heterozygous;homozygous;monohybrid cross;dihybrid cross;test cross;law of segregation;law of independent assortment
bd_sexlink|Sex-linked traits, pedigrees and blood types|2|Genetics|beyondmendel|sex-linked;x-linked;pedigree analysis;blood type genetics;codominance;incomplete dominance;multiple alleles;color blindness;hemophilia;carrier
bd_naturalsel|Natural selection, adaptation and fitness|2|Evolution|evolution|natural selection;adaptation;fitness;survival of the fittest;variation;heritability;directional selection;stabilizing selection;disruptive selection;darwin;peppered moth;artificial selection
bd_drift|Genetic drift, gene flow and the Hardy-Weinberg principle|3|Evolution|popgen|genetic drift;bottleneck effect;founder effect;gene flow;hardy-weinberg equilibrium;allele frequency;p and q;sexual selection;mutation as evolutionary force
bd_taxonomy|Taxonomy, domains and the tree of life|2|Classification|phylo|taxonomy;domain;kingdom;phylum;binomial nomenclature;linnaeus;three domains;cladogram;dichotomous key;monophyletic
bd_ecoenergy|Food chains, food webs and trophic levels|1|Ecology|ecology|food chain;food web;trophic levels;producers;consumers;decomposers;ten percent rule;energy pyramid;biomass pyramid;primary consumer;apex predator
bd_biogeo|Carbon, nitrogen and water cycles|2|Ecology|nutrcycle|carbon cycle;nitrogen cycle;water cycle;nitrogen fixation;denitrification;biogeochemical cycles;decomposition;phosphorus cycle;transpiration
bd_popgrowth|Population growth models and limiting factors|2|Ecology|popecol|exponential growth;logistic growth;carrying capacity;limiting factors;density-dependent;density-independent;r-selected;k-selected;population density;survivorship curves
bd_symbiosis|Symbiosis, competition and predation|2|Ecology|commecol|mutualism;commensalism;parasitism;predator-prey;competitive exclusion;niche;keystone species;ecological niche;interspecific competition
bd_climate|Human impact: biodiversity loss, invasive species and climate|2|Ecology|biomes|invasive species;habitat fragmentation;biodiversity loss;endangered species;biomagnification;eutrophication;overfishing;ozone depletion;global warming biology
bd_immune|The immune response: antibodies, vaccines and disease|2|Human body|lymph|antibodies;antigens;vaccination;white blood cells;t cells;b cells;innate and adaptive immunity;memory cells;pathogens;herd immunity
bd_nervehorm|Nervous and endocrine system coordination|2|Human body|nervous endocrine|neuron structure;reflex arc;hormone feedback;insulin and glucagon;negative feedback;thyroid hormone;adrenaline;pituitary gland
bd_circresp|Circulatory and respiratory systems working together|2|Human body|heart respiratory|gas exchange;alveoli;hemoglobin;pulmonary circulation;systemic circulation;oxygen transport;breathing mechanics;diaphragm
bd_digest2|Digestion, absorption and the liver|2|Human body|digestive|small intestine;villi;bile;pancreas enzymes;peristalsis;amylase;pepsin;absorption of nutrients;large intestine;stomach acid
bd_plantrepro|Plant reproduction, flowers and seeds|2|Plants|plantdiv|pollination;fertilization in plants;flower parts;stamen;pistil;seed germination;alternation of generations;angiosperm;gymnosperm
bd_photoplant|Photosynthesis in plants: leaves, stomata and light|2|Plants|photo|chlorophyll;stomata;guard cells;chloroplast structure;light-dependent reactions;calvin cycle;carbon fixation;c3 c4 cam plants;photosynthesis equation;rubisco
bd_embryo|Fertilization, embryonic development and gene expression in development|3|Development|development|cleavage;gastrulation;germ layers;morphogen;homeotic genes;hox genes;differentiation;embryonic stem cells;induction
bd_genetech|CRISPR, PCR, gel electrophoresis and genetic engineering|3|Biotechnology|biotech|crispr;pcr;gel electrophoresis;restriction enzymes;recombinant dna;gmo;transgenic;dna fingerprinting;cloning;gene therapy;plasmid;dna sequencing
`);
I.addCatalog('chemistry', `
cd_measure|Significant figures, measurement and scientific notation in chemistry|1|Foundations||significant figures;sig figs;accuracy and precision;scientific notation chemistry;metric prefixes;density calculation;dimensional analysis chemistry;measurement error
cd_matterchg|Physical and chemical changes and properties|1|Foundations|matter|physical change;chemical change;physical properties;chemical properties;signs of a chemical reaction;conservation of mass;law of conservation of mass;extensive and intensive properties
cd_subatomic|Protons, neutrons, electrons and atomic number|1|Atomic structure|atoms|atomic number;mass number;proton;neutron;electron;ion;cation;anion;nuclear charge;valence electrons;charge of an atom
cd_quantum|Quantum numbers, orbitals and the periodic table blocks|3|Atomic structure|econfig|quantum numbers;s p d f orbitals;aufbau principle;pauli exclusion principle;hund's rule;orbital diagrams;noble gas configuration;periodic table blocks;spin quantum number
cd_lewis|Lewis dot structures, resonance and formal charge|2|Bonding|covalent|lewis dot structure;octet rule;resonance structures;formal charge;exceptions to the octet rule;expanded octet;lone pairs;double and triple bonds
cd_polarity|Electronegativity, bond polarity and molecular polarity|2|Bonding|bonding|electronegativity;polar covalent bond;nonpolar covalent bond;dipole moment;polar molecules;bond dipole;ionic vs covalent character
cd_hybrid|Hybridization, sigma and pi bonds|3|Bonding|vsepr|sp3;sp2;sp hybridization;sigma bond;pi bond;hybrid orbitals;valence bond theory;bond angles;linear geometry;linear molecules;trigonal planar;tetrahedral
cd_percent|Percent yield, percent composition and limiting reagents|2|Stoichiometry|stoich|percent yield;theoretical yield;actual yield;percent composition;limiting reagent;excess reagent;mass-to-mass stoichiometry
cd_gaslaws|Boyle's, Charles's and the combined and ideal gas laws|2|Gases|gases|boyle's law;charles's law;gay-lussac's law;combined gas law;ideal gas law;avogadro's law;stp;partial pressure;dalton's law;gas pressure units
cd_solpercent|Concentration units: molarity, molality and percent|2|Solutions|solutions|molality;mass percent;ppm;parts per million;mole fraction;concentration units;dilution;stock solution
cd_rates|Reaction rates, rate laws and reaction order|3|Kinetics|kinetics|rate law;reaction order;rate constant;half-life of a reaction;integrated rate law;zero order;first order;second order;initial rates method;rate determining step
cd_equilcalc|Equilibrium constants and ICE tables|3|Equilibrium|equil|equilibrium constant;kc;kp;ice table;reaction quotient;equilibrium calculations;heterogeneous equilibrium;le chatelier shifts
cd_bufferph|Buffers, the Henderson-Hasselbalch equation and polyprotic acids|4|Acids and bases|titr|buffer solution;henderson-hasselbalch;pka;polyprotic acid;buffer capacity;ka and kb;conjugate acid-base pair;common ion effect
cd_electro|Galvanic cells, standard potentials and electrolysis|3|Electrochemistry|electrochem|galvanic cell;standard reduction potential;cell potential;nernst equation;electrolysis;anode and cathode;salt bridge;faraday's law;electrolytic cell
cd_thermo|Enthalpy, Hess's law and bond energies|2|Thermodynamics|thermo|enthalpy change;exothermic;endothermic;bond energy;standard enthalpy of formation;calorimeter;specific heat capacity;heat of reaction;heating curve
cd_gibbs|Gibbs free energy, spontaneity and entropy|3|Thermodynamics|entropy|gibbs free energy;spontaneous reaction;entropy change;second law of thermodynamics;free energy and equilibrium
cd_organic1|Naming organic compounds: IUPAC nomenclature|2|Organic chemistry|orghydro|iupac nomenclature;alkane naming;alkene naming;functional group naming;isomers;structural isomers;substituents;parent chain;cycloalkanes
cd_polymers|Polymers, plastics and macromolecules|2|Organic chemistry|orgfunc|polymer;monomer;polymerization;addition polymers;condensation polymers;polyethylene;nylon;polyester;plastics
cd_nuclear|Radioactive decay, half-life, fission and fusion|2|Nuclear chemistry|nuclearchem|alpha decay;beta decay;gamma radiation;half-life;nuclear fission;nuclear fusion;radioactive dating;carbon-14 dating;nuclear equations;mass defect
cd_periodgroups|Alkali metals, halogens, noble gases and transition metals|2|Periodic table|periodic|alkali metals;alkaline earth metals;halogens;noble gases;transition metals;metalloids;group trends;reactivity of metals;periodic groups
cd_lab|Common lab techniques: titration, filtration, distillation, chromatography|2|Laboratory|labskills|filtration;distillation;chromatography;titration technique;recrystallization;lab equipment;lab report chemistry;burette;pipette;error analysis chemistry
`);
I.addCatalog('physics', `
pd_vectors2|Scalars vs vectors and vector addition|2|Mechanics|vectors|scalar;vector;resultant vector;vector addition;vector components;head-to-tail method;displacement;magnitude and direction
pd_kinequations|Kinematic equations and constant acceleration|2|Mechanics|kinematics|kinematic equations;displacement formula;constant acceleration;suvat;acceleration problems;velocity-time graph;position-time graph
pd_freefall2|Free fall and projectile launched at an angle|2|Mechanics|projectile|free fall acceleration;gravitational acceleration;launch angle;maximum height;range of a projectile;time of flight;horizontal launch
pd_forces|Types of forces: weight, normal, tension and friction|2|Mechanics|newton|weight;normal force;tension;friction force;applied force;net force;force diagram;mass vs weight;static friction;kinetic friction
pd_newtonprob|Newton's second law problems with multiple forces|2|Mechanics|newton2|net force problems;equilibrium;elevator problems;apparent weight;two-body problems;force and acceleration
pd_energycons|Conservation of mechanical energy|2|Energy|workenergy|conservation of energy;kinetic energy;gravitational potential energy;roller coaster energy;energy bar charts;work-energy theorem;mechanical energy
pd_powerwork|Work, power and simple machines|2|Energy|workenergy|work and power;watt;simple machines;mechanical advantage;lever;pulley;inclined plane machine;efficiency
pd_momcons|Conservation of momentum and impulse problems|2|Momentum|momentum|conservation of momentum;impulse-momentum theorem;explosions;recoil;two-dimensional collisions;perfectly inelastic collision
pd_circular2|Uniform circular motion and centripetal force|3|Rotation|circular|centripetal force;centripetal acceleration;uniform circular motion;banked curves;orbital speed;period and frequency;angular velocity
pd_gravorb|Kepler's laws, orbits and gravitational fields|3|Gravitation|gravlaw|kepler's laws;orbital period;satellite motion;gravitational field strength;geosynchronous orbit;elliptical orbit;newton's law of gravitation
pd_waves2|Wave speed, frequency, wavelength and wave behavior|2|Waves|waves|wave speed;frequency;wavelength;amplitude;transverse wave;longitudinal wave;wave equation;period;crest and trough
pd_light2|Snell's law, total internal reflection and lenses|2|Optics|reflection|snell's law;index of refraction;total internal reflection;critical angle;converging lens;diverging lens;thin lens equation;focal length;real and virtual images;dispersion
pd_thermo2|Specific heat, calorimetry and heat transfer in physics|2|Thermal physics|heat|specific heat capacity;calorimetry;conduction;convection;radiation;latent heat;thermal expansion;thermal equilibrium;phase change energy
pd_gaslaw|Ideal gas law and kinetic theory in physics|3|Thermal physics|idealgas|ideal gas law physics;pressure and temperature;root mean square speed;internal energy of a gas;pv diagram;isothermal;adiabatic;isobaric;isochoric
pd_coulomb|Coulomb's law, electric field lines and charge conservation|2|Electricity|charge|coulomb's law;electric force;electric field lines;conservation of charge;conductors and insulators;charging by induction;charging by friction;electrostatics
pd_circuits2|Ohm's law, resistors in series and parallel and Kirchhoff's rules|2|Electricity|circuits|ohm's law;equivalent resistance;kirchhoff's laws;kirchhoff's loop rule;junction rule;voltage divider;electric power;battery internal resistance
pd_magnetism2|Magnetic fields, right-hand rules and electromagnets|2|Magnetism|magnets|right-hand rule;magnetic field lines;electromagnet;solenoid;magnetic force on a wire;lorentz force;motor effect;hall effect
pd_faraday|Faraday's law, Lenz's law and generators|3|Magnetism|induction|faraday's law;lenz's law;magnetic flux;induced emf;generator;transformer;eddy currents;back emf
pd_modern|Photoelectric effect, wave-particle duality and the Bohr model|3|Modern physics|photoelec|photoelectric effect;work function;de broglie wavelength;wave-particle duality;bohr model;energy levels;emission spectrum;photon energy;uncertainty principle
pd_relativity2|Time dilation, length contraction and mass-energy equivalence|4|Modern physics|relativity|time dilation;length contraction;mass-energy equivalence;lorentz factor;relativistic momentum;twin paradox;speed of light postulate;relativity of simultaneity
pd_errors|Uncertainty, graphing and data analysis in physics labs|2|Laboratory|measure|experimental uncertainty;percent error;significant figures physics;best fit line;linearizing data;graph slope physical meaning;systematic and random error
`);
})(typeof window !== 'undefined' ? window : globalThis);
