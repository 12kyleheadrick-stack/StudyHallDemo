/* StudyHall topic catalog: sciences (biology, chemistry, physics, earth and environmental) and general study skills.
   Format: id | Topic name | level 1-5 | Module | prerequisite ids | other wording | w = generic wording. See addCatalog() in intake.js. */
(function (SHI) {

SHI.addCatalog('general', `
scimethod|Scientific method and experiments|1|Science skills||hypothesis, independent variable, dependent variable, control group, experimental design, controlled variables, scientific investigation, constants in an experiment
labsafety|Lab safety and equipment|1|Science skills||safety rules, lab equipment, safety goggles, bunsen burner, beaker, graduated cylinder, lab procedures
research|Research and evaluating sources|2|Research and study skills||credible sources, evaluating sources, citing sources, MLA format, APA format, plagiarism, citations, primary and secondary sources, works cited
critical|Critical thinking and logical reasoning|2|Research and study skills||logical fallacies, deductive reasoning, inductive reasoning, evaluating arguments, fact vs opinion, cause and correlation
medialit|Media literacy|2|Research and study skills|critical|misinformation, fact-checking, source bias, evaluating websites, advertising techniques, news literacy
notes|Note-taking and study strategies|1|Research and study skills||cornell notes, study skills, active recall, spaced repetition, summarizing notes, outlining, highlighting
testprep|Test-taking strategies|1|Research and study skills||multiple choice strategies, exam strategies, time management on tests, process of elimination, test anxiety, essay exam tips
timemgmt|Time management and planning|1|Research and study skills||prioritizing, procrastination, to-do lists, study schedule, planning ahead, goal setting
presenting|Public speaking and presentations|2|Research and study skills||presentation skills, speech delivery, oral presentation, slide design, eye contact, speech writing
finlit|Personal finance basics|2|Life skills|percents|budgeting, saving money, credit score, credit cards, loans, banking, checking account, taxes basics, paycheck, interest rates for borrowers
`);

SHI.addCatalog('biology', `
lifechar|Characteristics of life|1|Introduction to biology||homeostasis, living vs nonliving, levels of organization, organization of life, what is life, cells to organisms
water|Water and the chemistry of life|1|Chemistry of life|macromol|properties of water, hydrogen bonds, cohesion, adhesion, polarity of water, water as a solvent, specific heat of water
cellcomm|Cell signaling and communication|3|Cell biology|transport|signal transduction, receptors, ligand, cell signaling, second messenger, hormone signaling
cellcycle|Cell cycle regulation and cancer|4|Cell biology|mitosis|cancer, checkpoints, cyclins, oncogene, tumor suppressor, apoptosis, p53, uncontrolled cell division
bacvir|Bacteria and viruses|2|Microbiology|cellstruct|bacteriophage, antibiotic resistance, binary fission, capsid, viral replication, lytic cycle, lysogenic cycle, pathogens, microbes
classif|Classification and taxonomy|1|Diversity of life||binomial nomenclature, kingdom, domains of life, phylogenetic tree, cladogram, dichotomous key, genus and species, taxonomic hierarchy
protfungi|Protists and fungi|2|Diversity of life|classif|protists, fungi, algae, mold, yeast, protozoa, mushrooms, decomposers fungi
plants|Plant structure and function|2|Plants|photo|xylem, phloem, stomata, transpiration, plant tissues, roots stems and leaves, plant hormones, tropism, pollination, seed dispersal, plant reproduction, flowers, angiosperms
invert|Invertebrates|2|Diversity of life|classif|arthropods, mollusks, annelids, cnidarians, sponges, insects, metamorphosis, exoskeleton, worms
vertebr|Vertebrates|2|Diversity of life|classif|amphibians, reptiles, mammals, birds, fish, warm-blooded, cold-blooded, chordates
bodyorg|Body organization and homeostasis|2|Human body|lifechar|tissues, organ systems, feedback loops, negative feedback, positive feedback, levels of body organization
skelmus|Skeletal and muscular systems|2|Human body|bodyorg|skeletal system, bones, joints, muscle contraction, tendons, ligaments, muscle types, cartilage
circsys|Circulatory system|2|Human body|bodyorg|heart, blood vessels, arteries, veins, capillaries, blood pressure, blood types, red blood cells, blood circulation, cardiovascular
respsys|Respiratory system|2|Human body|circsys|lungs, alveoli, gas exchange, breathing, diaphragm, trachea, lung capacity
digestive|Digestive system|2|Human body|bodyorg enzymes|digestion, stomach, small intestine, large intestine, nutrient absorption, liver and pancreas, peristalsis, esophagus
nervous|Nervous system|3|Human body|bodyorg|neurons, synapse, action potential, neurotransmitters, brain, spinal cord, reflex arc, central nervous system, nerve impulse
endocrine|Endocrine system and hormones|3|Human body|nervous|hormones, insulin, thyroid, pituitary, adrenal, glands, endocrine glands
immune|Immune system|3|Human body|bacvir|antibodies, antigens, white blood cells, vaccines, t cells, b cells, immunity, inflammation, immune response
excretory|Excretory system|2|Human body|circsys|kidneys, nephron, urine, excretion, urinary system, kidney function
reprodev|Human reproduction and development|3|Human body|meiosis|reproductive system, fertilization, embryo development, menstrual cycle, pregnancy, puberty, embryology
nonmendel|Beyond Mendel: incomplete dominance and linkage|3|Genetics|mendel|incomplete dominance, codominance, sex-linked traits, linked genes, polygenic traits, multiple alleles, blood type genetics
pedigree|Pedigrees and inheritance patterns|3|Genetics|mendel|pedigree chart, autosomal, x-linked, carrier, karyotype, nondisjunction, genetic disorders
mutations|Mutations|3|Genetics|protsyn|point mutation, frameshift, substitution mutation, silent mutation, deletion, insertion mutation, chromosomal mutation
biotech|Biotechnology and genetic engineering|4|Genetics|dna protsyn|gel electrophoresis, PCR, polymerase chain reaction, CRISPR, cloning, recombinant DNA, GMO, transgenic, DNA fingerprinting, gene therapy
generegul|Gene regulation|4|Genetics|protsyn|operon, lac operon, epigenetics, transcription factors, gene expression control, promoter
evidence|Evidence for evolution|3|Evolution|evolution|fossil record, homologous structures, vestigial structures, comparative anatomy, comparative embryology, molecular evidence, common ancestry
popgen|Population genetics and Hardy-Weinberg|4|Evolution|evolution mendel|allele frequency, gene flow, genetic drift, founder effect, bottleneck effect, hardy weinberg equilibrium, gene pool
speciation|Speciation and macroevolution|4|Evolution|evolution|reproductive isolation, allopatric speciation, sympatric speciation, adaptive radiation, extinction, convergent evolution, divergent evolution, coevolution
originlife|Origin of life|3|Evolution|evolution|miller-urey, endosymbiotic theory, endosymbiosis, rna world, early earth atmosphere, first cells
energyflow|Energy flow and cycles of matter|2|Ecology|ecology|energy pyramid, carbon cycle, nitrogen cycle, producers and consumers, decomposers, 10 percent rule, trophic levels, biogeochemical cycles
popecology|Population dynamics|3|Ecology|ecology|population growth, logistic growth of populations, limiting factors, density-dependent factors, survivorship curve, r-selected, k-selected, population size
community|Community interactions|3|Ecology|ecology|symbiosis, mutualism, commensalism, parasitism, predation, competition between species, niche, keystone species, ecological succession
humanimpact|Human impact on ecosystems|3|Ecology|energyflow|invasive species, habitat destruction, overfishing, endangered species, biomagnification, bioaccumulation, introduced species
behavior|Animal behavior|3|Ecology|evolution|innate behavior, learned behavior, migration, territoriality, mating behavior, animal communication, altruism, instinct, imprinting
`);

SHI.addCatalog('chemistry', `
matter|States and properties of matter|1|Matter and measurement||states of matter, physical properties, chemical properties, physical change, chemical change, phase change, density, mixtures, pure substances, elements and compounds, solid liquid gas
kmt|Kinetic theory and phase changes|2|Matter and measurement|matter|kinetic molecular theory, phase diagram, heating curve, vapor pressure, evaporation, condensation, sublimation, triple point, melting point, boiling point
atommodels|History of the atomic model|2|Atoms and the periodic table|atoms|Bohr model, Rutherford, Thomson, Dalton, plum pudding, gold foil experiment, quantum mechanical model, electron cloud
econfig|Electron configuration|3|Atoms and the periodic table|periodic|orbitals, aufbau principle, Hund's rule, Pauli exclusion, valence electrons, quantum numbers, noble gas configuration, energy levels, electron shells
nuclearchem|Nuclear chemistry|3|Atoms and the periodic table|atoms|radioactive decay, alpha decay, beta decay, half-life, nuclear reactions, fission, fusion, radioactivity, gamma radiation, nuclear equations, transmutation
ions|Ions and ionic compounds|2|Bonding|bonding|cations, anions, ion charge, ionic compounds, formula unit, polyatomic ions, lattice energy, ionic bonds
molgeo|Molecular geometry and polarity|3|Bonding|bonding|molecular shape, bond angles, electronegativity, polar bonds, polar molecules, dipole, hybridization, sigma and pi bonds, resonance structures
imf|Intermolecular forces|3|Bonding|molgeo|london dispersion, hydrogen bonding, dipole-dipole, van der waals, boiling point trends, surface tension, viscosity
metals|Metals and metallic bonding|3|Bonding|bonding|alloys, conductivity of metals, malleable, ductile, electron sea, metallic bond
rxntypes|Types of chemical reactions|2|Reactions|balancing|synthesis reaction, decomposition reaction, single replacement, double replacement, combustion reaction, precipitation reaction, activity series, net ionic equation, solubility rules
empirical|Empirical and molecular formulas|3|Quantities|moles|empirical formula, molecular formula, percent composition, hydrates
yield|Limiting reactants and percent yield|3|Quantities|moles|limiting reactant, limiting reagent, excess reactant, percent yield, theoretical yield
colligative|Colligative properties|4|Quantities|solutions|freezing point depression, boiling point elevation, osmotic pressure, molality, Raoult's law, vapor pressure lowering
redox|Oxidation-reduction reactions|3|Reactions|balancing|redox, oxidation numbers, oxidation states, oxidizing agent, reducing agent, half-reactions, balancing redox
electrochem|Electrochemistry|4|Reactions|redox|galvanic cell, voltaic cell, electrolytic cell, cell potential, standard reduction potential, electrolysis, Nernst equation, salt bridge, anode and cathode
rates|Reaction rates and kinetics|4|Reactions|balancing|reaction rate, collision theory, rate law, rate constant, order of reaction, catalysts and rate, integrated rate law, reaction mechanism
weakacid|Weak acids, Ka and buffers|4|Reactions|acidbase equil|Ka, Kb, weak acid, strong acid, pKa, buffer solution, Henderson-Hasselbalch, polyprotic acids
ksp|Solubility equilibrium|5|Reactions|equil|Ksp, solubility product, common ion effect, precipitation prediction
hess|Hess's law and enthalpy of formation|4|Energy|thermo|enthalpy of formation, bond enthalpy, heat of reaction, standard enthalpy, calorimeter, heat of combustion
entropy|Entropy and free energy|5|Energy|thermo|Gibbs free energy, spontaneity, second law of thermodynamics, spontaneous reaction, delta G
organic|Organic chemistry basics|4|Organic chemistry|bonding|hydrocarbons, alkanes, alkenes, alkynes, functional groups, isomers, alcohols, carboxylic acids, esters, aromatic compounds, benzene, IUPAC naming, polymers
`);

SHI.addCatalog('physics', `
speed|Speed, distance and time|1|Motion|ratios|average speed, constant speed, position-time graph, velocity-time graph, motion graphs, d = vt
fbd|Free-body diagrams and net force|3|Forces|newton|net force, balanced forces, unbalanced forces, equilibrium of forces, tension, weight and mass, force diagrams
gravitation|Gravity and orbits|3|Forces|newton|universal gravitation, gravitational field, orbital motion, kepler's laws, escape velocity, weightlessness, satellites, gravitational force
springs|Springs and Hooke's law|3|Forces|newton|spring constant, elastic potential energy, spring force, stretching a spring
physpower|Power and simple machines|3|Energy|workenergy|power in physics, watts, simple machines, mechanical advantage, lever, pulley, efficiency, inclined plane machine
econserve|Conservation of energy|3|Energy|workenergy|energy transformations, energy bar charts, roller coaster energy, law of conservation of energy, mechanical energy
rotation|Torque and rotational motion|4|Forces|circular vectors|torque, moment of inertia, angular momentum, rotational kinetic energy, angular acceleration, rotational equilibrium
shm|Simple harmonic motion|4|Waves|springs waves|pendulum, oscillation, period of a pendulum, restoring force, harmonic oscillator
fluids|Fluids: pressure and buoyancy|3|Fluids|newton|buoyancy, archimedes principle, pascal's principle, fluid pressure, bernoulli's principle, continuity equation, hydraulic systems, density and pressure
heat|Heat, temperature and thermodynamics|3|Thermal physics|workenergy|temperature scales, kelvin scale, heat transfer, conduction, convection, thermal radiation, thermal expansion, laws of thermodynamics, heat engines, internal energy
electrostat|Electric charge, force and fields|3|Electricity|newton|coulomb's law, electric charge, electric field, static electricity, conductors and insulators, charging by induction, electric potential, capacitors
magnetism|Magnetism and electromagnetism|3|Electricity|electrostat|magnetic field, magnets, electromagnet, right-hand rule, magnetic force, electromagnetic induction, faraday's law, lenz's law, generators, transformers, electric motors
serpar|Series and parallel circuits|3|Electricity|circuits|series circuit, parallel circuit, equivalent resistance, kirchhoff's laws, power in circuits
light|Light and optics|3|Waves|waves|reflection of light, refraction, snell's law, lenses, mirrors, ray diagrams, total internal reflection, focal length, diffraction, interference, electromagnetic spectrum, polarization
sound|Sound waves|3|Waves|waves|speed of sound, pitch, loudness, decibels, resonance, standing waves, harmonics, beats, echoes
modern|Modern physics|5|Modern physics|waves electrostat|photoelectric effect, quantum mechanics, photons, wave-particle duality, special relativity, time dilation, mass-energy equivalence, atomic spectra, de broglie wavelength
`);

SHI.addCatalog('earth', `
earthsys|Earth's layers and systems|1|Earth structure||layers of the earth, crust, mantle, core, lithosphere, asthenosphere, earth's spheres, geosphere, hydrosphere, biosphere
maps|Maps and topography|2|Earth structure||topographic map, contour lines, latitude and longitude, map scale, map legend, elevation, map reading
platetect|Plate tectonics|2|Earth structure|earthsys|continental drift, convergent boundary, divergent boundary, transform boundary, subduction, seafloor spreading, pangaea, tectonic plates
quakes|Earthquakes and volcanoes|2|Earth structure|platetect|seismic waves, richter scale, epicenter, magma, lava, volcanic eruption, ring of fire, faults, seismograph
minerals|Minerals and rocks|2|Earth materials|earthsys|igneous rock, sedimentary rock, metamorphic rock, rock cycle, mohs hardness, mineral identification, crystals
weathering|Weathering, erosion and deposition|2|Earth materials|minerals|sediment, soil formation, glaciers, river erosion, mass wasting, landforms, chemical weathering, physical weathering
geotime|Geologic time and fossils|2|Earth history|minerals|geologic time scale, relative dating, radiometric dating, law of superposition, index fossils, absolute age, mass extinctions, fossil formation
atmosphere|The atmosphere|2|Weather and climate|earthsys|layers of the atmosphere, troposphere, stratosphere, ozone layer, composition of air, air pressure, atmospheric gases
weather|Weather and weather systems|2|Weather and climate|atmosphere|cold front, warm front, air masses, humidity, clouds, precipitation, hurricanes, tornadoes, thunderstorms, barometer, weather map, dew point
circulation|Wind and ocean circulation|3|Weather and climate|weather|coriolis effect, global wind patterns, jet stream, ocean currents, el nino, convection currents, trade winds, thermohaline circulation
climate|Climate and climate change|3|Weather and climate|circulation|climate zones, global warming, greenhouse effect, greenhouse gases, carbon dioxide emissions, ice cores, sea level rise, albedo
oceans|Oceans|2|Hydrosphere|earthsys|ocean floor, tides, salinity, continental shelf, oceanography, marine ecosystems, ocean zones
freshwater|The water cycle and freshwater|2|Hydrosphere|earthsys|water cycle, groundwater, aquifer, watershed, runoff, infiltration, freshwater resources, water table
solarsys|The solar system|1|Astronomy||planets, the sun, moon phases, asteroids, comets, dwarf planets, inner planets, gas giants, orbits of planets
sunearth|Earth, sun and moon: seasons and tides|2|Astronomy|solarsys|seasons, earth's tilt, rotation and revolution, lunar phases, solar eclipse, lunar eclipse, tides and the moon, equinox, solstice
stars|Stars and their life cycles|3|Astronomy|solarsys|life cycle of a star, nebula, red giant, white dwarf, supernova, black hole, hr diagram, main sequence, luminosity, spectral class
universe|Galaxies and the universe|3|Astronomy|stars|galaxies, milky way, big bang, expanding universe, redshift, hubble, dark matter, dark energy, light-year, cosmic microwave background
envenergy|Energy resources|2|Environmental science|earthsys|fossil fuels, renewable energy, solar power, wind power, nuclear energy, hydroelectric power, geothermal energy, biofuels, nonrenewable resources, energy efficiency
pollution|Pollution and waste|2|Environmental science|earthsys|air pollution, smog, acid rain, water pollution, waste management, recycling, landfills, hazardous waste, ozone depletion, eutrophication
landuse|Land use, agriculture and resources|3|Environmental science|envenergy|sustainability, agriculture, pesticides, soil erosion, urbanization, urban sprawl, mining, natural resources, ecological footprint
biodiv|Biodiversity and conservation|3|Environmental science|landuse|biodiversity hotspots, conservation biology, endangered species act, protected areas, habitat fragmentation, extinction rate
popenv|Human population and resources|3|Environmental science|landuse|human population growth, demographic transition, overpopulation, birth rate and death rate, population pyramid, tragedy of the commons
`);
})(StudyHallIntake);
