/* StudyMeadow topic catalog: physics, chemistry, biology (including anatomy) and earth/environmental science.
   Levels: 1 introductory, 2 standard high school, 3 advanced high school / AP, 4 first-year college, 5 beyond.
   See intake.js (addCatalog) for the line format; tests/catalog.test.js checks ids and prerequisite loops. */
(function (root) {
const I = root.StudyHallIntake || require('../intake.js');
I.addCatalog('physics', `
measure|Measurement, units and uncertainty|1|Measurement||si units;metric units;measurement error;precision and accuracy;significant digits;percent uncertainty
speedvel|Speed, velocity and acceleration|1|Motion||average speed;instantaneous velocity;distance and displacement
graphmot|Motion graphs|2|Motion|kinematics|position-time graph;velocity-time graph;distance-time graph;slope of a velocity graph;area under a velocity graph
freefall|Free fall and gravity near Earth|2|Motion|kinematics|acceleration due to gravity;falling objects;9.8 m/s
relmotion|Relative motion|3|Motion|vectors kinematics|relative velocity;reference frames;frame of reference
newton1|Newton's first law and inertia|1|Forces||first law of motion;law of inertia
newton2|Newton's second law|2|Forces|newton1 vectors|f = ma;f=ma;second law of motion
newton3|Newton's third law|2|Forces|newton1|third law of motion;action-reaction;action and reaction pairs
fbd|Free-body diagrams|2|Forces|newton2|free body diagram;force diagram;normal force;tension force;weight and mass
inclines|Inclined plane problems|3|Forces|fbd friction|ramp problems;incline problems;forces on a slope
atwood|Pulleys and connected objects|3|Forces|newton2 fbd|atwood machine;pulley;tension in a rope;connected masses
drag|Air resistance and terminal velocity|3|Forces|newton2|drag force;terminal velocity;air resistance
hooke|Springs and Hooke's law|3|Forces|newton2|spring constant;spring force;elastic force
gravlaw|Universal gravitation and orbits|3|Rotation and gravity|newton2 circular|law of universal gravitation;gravitational force;gravitational field;kepler's laws;orbits;gravitational constant;orbital motion;satellites
energyforms|Forms of energy and conservation of energy|1|Energy||gravitational potential energy;mechanical energy;law of conservation of energy;energy transformations
phpower|Power and efficiency|2|Energy|workenergy|watts;horsepower;rate of doing work;mechanical efficiency
springenergy|Elastic potential energy|3|Energy|hooke energyforms|spring potential energy;elastic potential
impulse|Impulse and change in momentum|3|Momentum|momentum newton2|impulse-momentum theorem;change in momentum
collisions|Elastic and inelastic collisions|3|Momentum|momentum energyforms|elastic collision;inelastic collision;conservation of momentum;perfectly inelastic
comcm|Center of mass|4|Momentum|collisions|centre of mass;center of gravity
rotkin|Rotational kinematics|4|Rotation and gravity|circular kinematics|angular velocity;angular acceleration;angular displacement;revolutions per minute
torque|Torque and static equilibrium|4|Rotation and gravity|newton2 vectors|moment arm;lever arm;rotational equilibrium;balanced torque
moi|Moment of inertia and rotational dynamics|4|Rotation and gravity|torque rotkin|rotational inertia;rotational kinetic energy;rotational form of newton's second law
angmom|Angular momentum|4|Rotation and gravity|moi momentum|conservation of angular momentum
rolling|Rolling motion|5|Rotation and gravity|moi|rolling without slipping
shm|Simple harmonic motion|3|Waves|hooke|oscillations;pendulum;period of a pendulum;harmonic oscillator;simple harmonic
waveprops|Wave properties|2|Waves||transverse waves;longitudinal waves;mechanical waves;wave speed;crest and trough;wave equation
sound|Sound waves|2|Waves|waveprops|speed of sound;pitch and loudness;decibels;sound intensity;resonance
doppler|Doppler effect|3|Waves|sound|doppler shift
superpos|Superposition and wave interference|3|Waves|waveprops|wave interference;constructive interference;destructive interference;principle of superposition
standing|Standing waves and harmonics|3|Waves|superpos|standing wave;nodes and antinodes;resonant frequency;open and closed pipes;fundamental frequency;overtones
emspectrum|The electromagnetic spectrum|2|Light and optics|waveprops|electromagnetic waves;radio waves;microwaves;infrared;ultraviolet;x-rays;gamma rays;visible light
reflection|Reflection and refraction of light|3|Light and optics|waveprops|law of reflection;snell's law;index of refraction;total internal reflection;critical angle;refractive index
mirrors|Mirrors and lenses|3|Light and optics|reflection|concave mirror;convex mirror;converging lens;diverging lens;thin lens equation;focal length;ray diagrams;real image;virtual image
lightwave|Diffraction and interference of light|4|Light and optics|reflection superpos|double-slit;diffraction grating;single slit;young's experiment;thin film interference;polarization
heat|Temperature, heat and heat transfer|2|Thermal physics||conduction;convection;thermal radiation;specific heat capacity;thermal energy;latent heat;thermal expansion;heat capacity
idealgas|Ideal gases and kinetic theory|4|Thermal physics|heat|kinetic theory;gas laws in physics;boyle's law;pv = nrt
thermolaws|Laws of thermodynamics|4|Thermal physics|heat energyforms|first law of thermodynamics;second law of thermodynamics;entropy;heat engine;carnot;pv diagram;isothermal;adiabatic
density|Density, pressure and buoyancy|2|Fluids|newton2|buoyant force;archimedes' principle;pascal's principle;hydrostatic pressure;fluid pressure;buoyancy
fluiddyn|Fluid flow and Bernoulli's principle|4|Fluids|density|bernoulli;continuity equation;fluid dynamics;flow rate;viscosity
charge|Electric charge and Coulomb's law|2|Electricity||coulomb's law;static electricity;conductors and insulators;charging by induction;electric force;elementary charge;electric charge
efield|Electric fields|3|Electricity|charge|electric field lines;field strength;gauss's law;electric flux;electric field
epot|Electric potential and voltage|3|Electricity|efield energyforms|electric potential;potential difference;electron volt;equipotential;electric potential energy
capac|Capacitors|4|Electricity|epot|capacitance;dielectric;rc circuit
currentohm|Current, resistance and Ohm's law|2|Electricity|charge|electric current;resistivity;amperes;v = ir;v=ir
seriesparallel|Series and parallel circuits|2|Electricity|currentohm|series circuit;parallel circuit;equivalent resistance;kirchhoff's laws;combination circuits
elecpower|Electric power and energy use|3|Electricity|currentohm|kilowatt-hour;p = iv;joule heating;power dissipated
magnets|Magnets and magnetic fields|2|Magnetism|charge|magnetic poles;permanent magnet;earth's magnetic field;magnetism;magnetic field
magforce|Magnetic force on charges and currents|4|Magnetism|magnets efield|lorentz force;right-hand rule;magnetic force;cyclotron
ampere|Sources of magnetic fields|4|Magnetism|magforce|ampere's law;biot-savart;solenoid;magnetic field of a wire
induction|Electromagnetic induction|4|Magnetism|magforce|faraday's law;lenz's law;induced emf;magnetic flux;generators;transformers;electromagnetic induction
acc|AC circuits and inductance|5|Electricity|induction capac|ac circuit;alternating current;inductor;lc circuit;rlc circuit;impedance
maxwell|Maxwell's equations|5|Magnetism|induction ampere|maxwell's equations;displacement current
photoelec|Photons and the photoelectric effect|4|Modern physics|emspectrum|photoelectric effect;photon;planck's constant;work function;wave-particle duality;de broglie;black body radiation
atomicphys|Atomic models and spectra|4|Modern physics|photoelec|bohr model;energy levels;emission spectrum;absorption spectrum;spectral lines
nuclearphys|Nuclear physics and radioactivity|3|Modern physics||radioactivity;alpha decay;beta decay;gamma decay;nuclear fission;nuclear fusion;binding energy;mass defect;nuclear reactions;radioactive decay
relativity|Special relativity|5|Modern physics|photoelec|time dilation;length contraction;e = mc2;e=mc^2;lorentz transformation;special relativity
quantum|Quantum mechanics|5|Modern physics|atomicphys|schrodinger;schrödinger;wave function;uncertainty principle;heisenberg;quantum numbers;particle in a box;quantum tunneling
particle|Particle physics|5|Modern physics|nuclearphys|quarks;leptons;standard model;fundamental forces;bosons;fermions;hadrons
`);
I.addCatalog('chemistry', `
matter|States and properties of matter|1|Matter||states of matter;physical properties;chemical properties;physical change;chemical change;phase changes;melting point;boiling point;pure substances;elements and compounds
mixtures|Mixtures and separation techniques|1|Matter|matter|homogeneous mixtures;heterogeneous mixtures;separating mixtures;filtration;distillation;chromatography
labskills|Lab safety, measurement and error|1|Lab skills||lab safety;laboratory equipment;percent error;accuracy and precision;graduated cylinder;scientific method
atomhist|History of the atom and atomic models|2|Atomic structure|atoms|dalton;thomson;rutherford;bohr model;plum pudding;gold foil;atomic models;quantum mechanical model
isotopes|Isotopes and average atomic mass|2|Atomic structure|atoms|isotope;average atomic mass;mass number;atomic number;relative abundance
econfig|Electron configurations and orbitals|3|Atomic structure|periodic|orbitals;aufbau;hund's rule;pauli exclusion;quantum numbers;noble gas configuration;energy sublevels
periodtrends|Periodic trends|2|Atomic structure|periodic|atomic radius;ionization energy;electronegativity;metals and nonmetals;groups and periods;alkali metals;halogens;noble gases;transition metals
ionic|Ionic compounds and lattices|2|Bonding|bonding|ionic bonds;ionic compounds;crystal lattice;lattice energy;formula units;ionic properties
covalent|Covalent bonds and Lewis structures|2|Bonding|bonding|lewis structures;lewis dot;octet rule;resonance structures;formal charge;bond polarity;polar covalent;single double and triple bonds
vsepr|Molecular geometry and VSEPR|3|Bonding|covalent|vsepr;molecular shape;bond angles;tetrahedral;trigonal planar;hybridization;sigma and pi bonds
imf|Intermolecular forces|3|Bonding|vsepr|hydrogen bonding;london dispersion;dipole-dipole;van der waals;polarity of molecules;intermolecular
metallic|Metallic bonding and properties of solids|3|Bonding|bonding|metallic bonds;alloys;network solids;sea of electrons;molecular solids
rxntypes|Types of chemical reactions|2|Reactions|balancing|single replacement;double replacement;decomposition reaction;synthesis reaction;combustion reactions;precipitation reactions;activity series;solubility rules
netionic|Net ionic equations|3|Reactions|rxntypes solutions|net ionic;spectator ions;complete ionic equation
redox|Oxidation-reduction reactions|3|Reactions|rxntypes|oxidation numbers;oxidation states;redox;reducing agent;oxidizing agent;half-reactions;oxidation and reduction
molmass|Molar mass and mole conversions|2|Quantities|moles|mole conversions;grams to moles;molecules to moles;formula mass;molecular mass
empirical|Empirical and molecular formulas|3|Quantities|molmass|percent composition;empirical formula;molecular formula;hydrates
stoich|Stoichiometry: mole ratios and limiting reactants|3|Quantities|molmass balancing|mole ratio;theoretical yield;limiting reagent;excess reactant;percent yield;mass-to-mass
molarity|Molarity and dilutions|3|Quantities|solutions molmass|molar concentration;molality;mass percent;parts per million;dilution equation;m1v1=m2v2;preparing solutions
gasstoich|Gases and stoichiometry|3|Quantities|gases stoich|molar volume;gas stoichiometry;dalton's law;graham's law;effusion;kinetic molecular theory
phasechg|Phase diagrams and changes of state|3|Matter|matter thermo|phase diagram;triple point;critical point;heating curve;vapor pressure;heat of fusion;heat of vaporization;sublimation
colligative|Colligative properties|4|Solutions|molarity|boiling point elevation;freezing point depression;osmotic pressure;vapor pressure lowering;van't hoff factor;raoult's law
solubility|Solubility and saturation|3|Solutions|solutions|saturated solution;supersaturated;solubility curves;like dissolves like;factors affecting solubility;miscible
calorimetry|Calorimetry and heat capacity|3|Thermochemistry|thermo|coffee cup calorimeter;bomb calorimeter;heat capacity;q = mc;heat of reaction
hess|Hess's law and enthalpy of formation|4|Thermochemistry|thermo|hess's law;enthalpy of formation;standard enthalpy;bond enthalpies;heats of formation;enthalpy change
entropy|Entropy and Gibbs free energy|4|Thermochemistry|hess|gibbs free energy;spontaneity;spontaneous reactions;second law;delta g;entropy change
kinetics|Reaction rates and rate laws|4|Kinetics|rxntypes|rate law;rate of reaction;reaction order;rate constant;method of initial rates;half-life of a reaction;integrated rate law
collision|Collision theory and activation energy|3|Kinetics|kinetics|collision theory;activated complex;transition state;reaction mechanism;rate-determining step;reaction coordinate diagram;catalysts
ksp|Solubility product and Ksp|4|Equilibrium|equil solubility|ksp;solubility product;common ion effect;precipitation and ksp
lechat|Le Chatelier's principle and reaction quotient|4|Equilibrium|equil|le chatelier;reaction quotient;ice table;equilibrium expression;shifting equilibrium
strongweak|Strong and weak acids and bases|3|Acids and bases|acidbase|strong acids;weak acids;strong bases;weak bases;ka and kb;acid dissociation constant;conjugate acid-base pairs;bronsted-lowry;arrhenius;lewis acids
phcalc|pH, pOH and neutralization|3|Acids and bases|acidbase logs|hydronium;hydroxide ion concentration;neutralization;autoionization of water;ph scale;ph calculations
titr|Titrations and buffers|4|Acids and bases|phcalc strongweak|acid-base titration;titration curve;equivalence point;indicators;buffer solutions;henderson-hasselbalch;buffer capacity
electrochem|Electrochemistry and galvanic cells|4|Electrochemistry|redox|galvanic cell;voltaic cell;electrolytic cell;electrolysis;standard reduction potential;cell potential;nernst equation;anode and cathode;batteries;electroplating
nuclearchem|Nuclear chemistry|3|Nuclear chemistry|isotopes|radioactive decay;half-life of isotopes;alpha particles;beta particles;nuclear equations;carbon dating
orghydro|Hydrocarbons: alkanes, alkenes and alkynes|3|Organic chemistry|covalent|alkanes;alkenes;alkynes;hydrocarbons;naming alkanes;iupac naming;isomers;structural isomers;aromatic compounds;benzene
orgfunc|Functional groups|3|Organic chemistry|orghydro|alcohols;carboxylic acids;esters;ketones;aldehydes;amines;amides;ethers;functional groups
orgrxn|Organic reactions and mechanisms|4|Organic chemistry|orgfunc|substitution reactions;elimination reactions;addition reactions;sn1;sn2;nucleophile;electrophile;markovnikov;reaction mechanisms;esterification;polymerization
stereo|Stereochemistry and chirality|4|Organic chemistry|orgfunc|chirality;enantiomers;diastereomers;stereoisomers;r and s configuration;optical activity;chiral center
spectro|Spectroscopy and mass spectrometry|4|Organic chemistry|orgfunc|nmr;ir spectroscopy;infrared spectroscopy;mass spectrometry;uv-vis;spectroscopy
biochem|Biochemistry basics|4|Organic chemistry|orgfunc|amino acid structure;peptide bond;protein folding;carbohydrate chemistry;lipid chemistry
`);
I.addCatalog('biology', `
biochar|Characteristics of life and levels of organization|1|Introduction to biology||characteristics of living things;homeostasis;levels of organization;cells tissues organs;unity and diversity;scientific method in biology
water|Water and its properties|1|Chemistry of life|macromol|polarity of water;cohesion and adhesion;hydrogen bonds in water;ph and buffers in biology;properties of water;solvent
bioelements|Elements and molecules of life|1|Chemistry of life|water|carbon compounds;organic molecules;functional groups in biology;isomers in biology
membrane|Cell membrane structure|2|Cell biology|cellstruct|phospholipid bilayer;fluid mosaic model;membrane proteins;selective permeability;phospholipids
endomem|Endomembrane system and protein trafficking|3|Cell biology|cellstruct|endoplasmic reticulum;golgi apparatus;vesicles;lysosomes;exocytosis;endocytosis;protein trafficking
cytoskel|Cytoskeleton and cell junctions|3|Cell biology|cellstruct|microtubules;microfilaments;intermediate filaments;cell junctions;extracellular matrix;cell movement
signaling|Cell signaling|4|Cell biology|membrane|signal transduction;receptors;second messengers;ligand;cell communication;g protein;hormone signaling
cycle|Cell cycle regulation and cancer|3|Cell biology|mitosis|checkpoints;cyclins;tumor suppressor;oncogenes;apoptosis;cell cycle control
enzymekin|Enzyme kinetics and regulation|3|Cell biology|enzymes|competitive inhibition;noncompetitive inhibition;allosteric;feedback inhibition;michaelis-menten;enzyme regulation;cofactors
photosyst|Light reactions and the Calvin cycle in detail|3|Cell energy|photo|photosystem;electron transport chain in chloroplasts;c3 plants;c4 plants;cam plants;photorespiration;rubisco;chemiosmosis
krebs|Krebs cycle and oxidative phosphorylation|3|Cell energy|cellresp|citric acid cycle;acetyl coa;nadh and fadh2;atp synthase;proton gradient;anaerobic respiration;lactic acid fermentation
dnarep|DNA repair and mutations|3|Genetics|dna|point mutation;frameshift;mutagens;dna repair;genetic variation;nondisjunction;chromosomal mutations
generegul|Gene regulation|4|Genetics|protsyn|operon;lac operon;transcription factors;epigenetics;promoter;enhancer;gene expression regulation;rna processing;introns and exons
biotech|Biotechnology and genetic engineering|3|Genetics|dnarep|pcr;gel electrophoresis;crispr;recombinant dna;cloning;transgenic;genetic engineering;gene therapy;dna sequencing;restriction enzymes
beyondmendel|Beyond Mendel: linkage and inheritance patterns|3|Genetics|mendel|incomplete dominance;codominance;sex-linked;x-linked;polygenic;epistasis;linked genes;pedigrees;blood types;dihybrid cross;test cross
popgen|Population genetics and Hardy-Weinberg|4|Evolution|beyondmendel evolution|hardy-weinberg;allele frequency;genetic drift;gene flow;founder effect;bottleneck effect
evidence|Evidence for evolution|2|Evolution|evolution|fossil record;homologous structures;vestigial structures;comparative anatomy;comparative embryology;molecular evidence;common descent
speciesform|Speciation and reproductive isolation|3|Evolution|evolution|reproductive isolation;allopatric;sympatric;adaptive radiation;convergent evolution;divergent evolution;coevolution;macroevolution
phylo|Phylogeny and classification|3|Evolution|evolution|cladogram;phylogenetic tree;taxonomy;binomial nomenclature;domains of life;three domain system;kingdoms;dichotomous key
origin|Origin of life and history of Earth|3|Evolution|evolution|miller-urey;endosymbiotic theory;rna world;geologic time;mass extinctions;origin of life
bacteria|Bacteria and archaea|2|Diversity of life|cellstruct|prokaryotes;binary fission;gram positive;gram negative;bacterial structure;antibiotic resistance;conjugation;transformation;bacteriology
viruses|Viruses|2|Diversity of life|dna|lytic cycle;lysogenic cycle;bacteriophage;retrovirus;hiv;viral replication;capsid;viroids;prions
protists|Protists and fungi|2|Diversity of life|cellstruct|protists;fungi;algae;mycorrhizae;yeast;protozoa;hyphae;fungal reproduction
plantdiv|Plant diversity and reproduction|2|Plants|cellstruct|bryophytes;ferns;gymnosperms;angiosperms;alternation of generations;flower structure;pollination;seed dispersal;fruits;plant reproduction
planttrans|Plant structure and transport|3|Plants|plantdiv photo|xylem;phloem;transpiration;stomata;guard cells;translocation;cohesion-tension;roots stems and leaves;plant tissues;meristem
planthorm|Plant hormones and responses|3|Plants|planttrans|auxin;gibberellin;cytokinin;ethylene;abscisic acid;tropisms;phototropism;gravitropism;photoperiodism;phytochrome
invert|Invertebrate animals|2|Animal diversity|phylo|sponges;cnidarians;flatworms;mollusks;annelids;arthropods;echinoderms;nematodes;invertebrates;body plans
vertebrate|Vertebrate animals|2|Animal diversity|invert|amphibians;reptiles;chordates;vertebrates;vertebrate evolution
animbehav|Animal behavior|3|Animal diversity|evolution|innate behavior;learned behavior;imprinting;communication in animals;social behavior;altruism;foraging;ethology;pheromones
popecol|Population ecology|3|Ecology|ecology|exponential growth in populations;logistic growth;population density;r-selected;k-selected;limiting factors;survivorship curves;age structure;population dynamics
commecol|Community ecology and succession|3|Ecology|ecology|symbiosis;niche;keystone species;primary succession;secondary succession;species diversity
nutrcycle|Energy flow and nutrient cycles|2|Ecology|ecology|energy pyramid;carbon cycle;nitrogen cycle;water cycle;phosphorus cycle;biogeochemical cycles;10 percent rule;decomposers;producers and consumers;biomass
biomes|Biomes and biodiversity|2|Ecology|ecology|tundra;taiga;temperate forest;tropical rainforest;desert biome;grassland;aquatic biomes;biodiversity;invasive species;conservation biology;biodiversity
`);
I.addCatalog('biology', `
# ---- Human anatomy and physiology (biology kind: classes titled Anatomy, Physiology, A&P) ----
anatterms|Anatomical terminology and body organization|1|Human body: foundations||anatomical position;directional terms;body planes;body cavities;sagittal;coronal;transverse plane;proximal and distal;levels of structural organization
tissues|Tissues|2|Human body: foundations|anatterms cellstruct|epithelial tissue;connective tissue;muscle tissue;nervous tissue;tissue types;histology
integument|The integumentary system|2|Human body: skin|tissues|skin layers;epidermis;dermis;hypodermis;sweat glands;melanin;hair and nails;integumentary
skeletal|The skeletal system|2|Human body: bones and joints|tissues|bone structure;bone remodeling;bone cells;osteoblasts;osteoclasts;axial skeleton;appendicular skeleton;bone markings;bone growth;ossification;skull bones;vertebral column
joints|Joints and movement|3|Human body: bones and joints|skeletal|synovial joints;joint types;range of motion;ligaments;cartilage;flexion and extension;abduction and adduction;joint movements
muscular|The muscular system|2|Human body: muscles|tissues|skeletal muscle;smooth muscle;cardiac muscle;origin and insertion;prime mover;muscle groups;muscle names
musclephys|Muscle contraction|3|Human body: muscles|muscular atp|sliding filament;sarcomere;neuromuscular junction;actin and myosin;motor unit;muscle fatigue;excitation-contraction coupling;twitch;tetanus
nervous|The nervous system|2|Human body: nervous system|tissues|central nervous system;peripheral nervous system;autonomic nervous system;sympathetic;parasympathetic;glial cells;reflex arc;spinal cord
actionpot|Action potentials and synapses|3|Human body: nervous system|nervous|resting membrane potential;action potential;neurotransmitters;synapse;depolarization;repolarization;myelin;saltatory conduction;ion channels;sodium-potassium pump
brain|The brain and cranial nerves|3|Human body: nervous system|nervous|cerebrum;cerebellum;brainstem;hypothalamus;thalamus;frontal lobe;temporal lobe;parietal lobe;occipital lobe;limbic system;cranial nerves;meninges;cerebrospinal fluid
senses|Special senses|3|Human body: nervous system|nervous|eye anatomy;retina;rods and cones;ear anatomy;cochlea;olfaction;vestibular;somatic senses
endocrine|The endocrine system and hormones|3|Human body: endocrine|tissues|pituitary gland;thyroid;adrenal glands;pancreas hormones;insulin;glucagon;hormones;negative feedback;cortisol;growth hormone;parathyroid;endocrine glands
bloodcomp|Blood|2|Human body: cardiovascular|tissues|red blood cells;white blood cells;platelets;hemoglobin;blood types;clotting;hematocrit;erythrocytes;leukocytes;hemostasis;rh factor
heart|The heart and cardiac cycle|3|Human body: cardiovascular|bloodcomp|heart anatomy;heart chambers;heart valves;cardiac cycle;cardiac conduction;sa node;ecg;ekg;cardiac output;stroke volume;heart sounds;coronary arteries
vessels|Blood vessels, circulation and blood pressure|3|Human body: cardiovascular|heart|capillaries;blood pressure;systemic circulation;pulmonary circulation;vascular resistance;capillary exchange;hypertension;circulatory system;portal circulation
lymph|Lymphatic and immune systems|3|Human body: immunity|bloodcomp|lymph nodes;lymphatic system;innate immunity;adaptive immunity;t cells;b cells;antibodies;antigens;vaccines;inflammation;immune response;macrophages;allergies;autoimmune;immune system
respiratory|The respiratory system|2|Human body: respiration|tissues|alveoli;ventilation;breathing mechanics;diaphragm;gas exchange;lung volumes;vital capacity;oxygen transport;bronchi;respiratory system;surfactant;partial pressure of gases
digestive|The digestive system|2|Human body: digestion|tissues|small intestine;large intestine;liver and gallbladder;pancreas digestion;digestive enzymes;peristalsis;villi;bile;absorption of nutrients;mouth and esophagus;gi tract;digestive system;chemical digestion
nutrmetab|Metabolism and nutrition|3|Human body: digestion|digestive cellresp|basal metabolic rate;macronutrients;vitamins and minerals;metabolism;catabolism;anabolism;body temperature regulation;thermoregulation;calories;absorptive state;fasting state
urinary|The urinary system and kidney function|3|Human body: fluids|tissues|nephron;glomerular filtration;tubular reabsorption;tubular secretion;urine formation;urinary system;renal;countercurrent;filtrate;excretory system
fluidbal|Fluid, electrolyte and acid-base balance|4|Human body: fluids|urinary respiratory|electrolytes;fluid balance;acid-base balance;ph regulation in the body;adh;aldosterone;osmoregulation;dehydration;buffers in blood;acidosis;alkalosis
reproductive|The reproductive system|2|Human body: reproduction|endocrine|male reproductive system;female reproductive system;menstrual cycle;spermatogenesis;oogenesis;fertilization;gametogenesis;reproductive hormones;placenta;puberty
development|Human development and embryology|3|Human body: reproduction|reproductive|embryonic development;fetal development;zygote;germ layers;gastrulation;implantation;gestation;prenatal development;lactation
homeostasis|Homeostasis and feedback loops|2|Human body: foundations|anatterms|negative feedback;positive feedback;set point;feedback loops;homeostatic;homeostasis
`);
I.addCatalog('earth', `
# ---- Earth, space and environmental science ----
earthsys|Earth's systems and layers|1|Earth structure||crust mantle and core;layers of the earth;lithosphere;asthenosphere;earth systems
platetect|Plate tectonics|2|Earth structure|earthsys|continental drift;plate boundaries;convergent boundary;divergent boundary;transform boundary;subduction;seafloor spreading;mid-ocean ridge;pangaea;mantle convection;hot spots
quakes|Earthquakes and seismic waves|2|Earth structure|platetect|seismic waves;p waves;s waves;richter scale;epicenter;faults;seismograph;tsunami;fault types;liquefaction
volcano|Volcanoes|2|Earth structure|platetect|volcanic eruptions;magma;lava;shield volcano;composite volcano;cinder cone;pyroclastic;volcanic hazards;caldera;ring of fire
minerals|Minerals and rocks|1|Rocks and minerals|earthsys|mineral properties;mohs scale;luster;igneous rocks;sedimentary rocks;metamorphic rocks;rock cycle;crystallization;lithification
weather|Weathering, erosion and deposition|2|Rocks and minerals|minerals|chemical weathering;physical weathering;mechanical weathering;soil formation;soil horizons;sediment transport;landforms;glaciers;mass wasting;erosion;deposition
geotime|Geologic time and fossils|2|Rocks and minerals|minerals|relative dating;radiometric dating;index fossils;geologic time scale;law of superposition;fossilization;half-life dating;unconformity;stratigraphy;principle of original horizontality
atmos|Atmosphere and its layers|1|Weather and climate|earthsys|troposphere;stratosphere;mesosphere;thermosphere;ozone layer;atmospheric composition;air pressure;greenhouse gases;layers of the atmosphere
weatherp|Weather: fronts, pressure and storms|2|Weather and climate|atmos|air masses;cold front;warm front;high pressure;low pressure;humidity;dew point;precipitation;hurricanes;tornadoes;thunderstorms;weather maps;jet stream;coriolis effect;wind patterns
climate|Climate and climate change|3|Weather and climate|atmos|climate zones;global warming;greenhouse effect;climate change;carbon dioxide emissions;sea level rise;milankovitch;ice ages;el nino;la nina;albedo;climate feedbacks;ocean acidification
oceans|Oceans and ocean currents|2|Hydrosphere|earthsys|ocean currents;tides;salinity;thermohaline circulation;gulf stream;upwelling;waves and tides;ocean floor features;continental shelf;marine ecosystems;coral reefs
water_res|Water resources and watersheds|2|Hydrosphere|earthsys|groundwater;aquifers;watersheds;water table;surface water;drinking water;water pollution;wetlands;runoff;freshwater resources
solarsys|The solar system|1|Astronomy||inner planets;outer planets;dwarf planets;asteroids;kuiper belt;solar system formation;orbits of planets
earthmoon|Earth, Moon and Sun: seasons, tides and eclipses|1|Astronomy|solarsys|moon phases;solar eclipse;lunar eclipse;earth's tilt;rotation and revolution;equinox;solstice;tides and the moon
stars|Stars and their life cycles|3|Astronomy|solarsys|stellar evolution;hertzsprung-russell;h-r diagram;main sequence;red giant;white dwarf;supernova;neutron star;black hole;nuclear fusion in stars;star classification;luminosity;stellar life cycle;nebula
cosmos|Galaxies and the universe|3|Astronomy|stars|big bang;expanding universe;redshift;hubble's law;dark matter;dark energy;milky way;galaxy types;cosmic microwave background;cosmology;light-years
envrelations|Human impact on the environment|2|Environmental science|biomes|deforestation;habitat loss;overpopulation;ecological footprint;sustainability;environmental impact;endangered species;overfishing;land use;urbanization;invasive species impact
energyres|Energy resources|2|Environmental science|envrelations|fossil fuels;renewable energy;solar power;wind power;nuclear power;hydroelectric;geothermal;biofuels;energy conservation;nonrenewable resources;oil and natural gas;energy efficiency
airpoll|Air and water pollution|2|Environmental science|envrelations atmos|air pollution;smog;acid rain;particulates;ozone depletion;cfcs;indoor air quality;eutrophication;oil spills;thermal pollution;water treatment;clean air act;clean water act;point source;nonpoint source;pollution
wastes|Waste, recycling and sustainability|2|Environmental science|envrelations|solid waste;landfills;composting;hazardous waste;e-waste;reduce reuse recycle;life cycle analysis;circular economy;sustainable development
agri|Agriculture and food resources|2|Environmental science|envrelations|sustainable agriculture;monoculture;pesticides;gmos;irrigation;soil erosion;crop rotation;organic farming;green revolution;overgrazing;aquaculture;food security
populations|Human population and demographics|3|Environmental science|envrelations|demographic transition;population growth;birth rate;death rate;carrying capacity of earth;population pyramids;fertility rate;doubling time of population;age-structure diagrams;malthus
`);
})(typeof window !== 'undefined' ? window : globalThis);
