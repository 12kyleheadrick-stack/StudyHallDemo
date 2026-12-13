/* StudyHall topic catalog, batch 2: deeper sciences for AP and first-year college courses
   (cell and molecular biology, anatomy and physiology, microbiology, general and organic chemistry, college physics, geology).
   Format: id | Topic name | level 1-5 | Module | prerequisite ids | other wording | w = generic wording. See addCatalog() in intake.js. */
(function (SHI) {

SHI.addCatalog('biology', `
# ----- Molecular and cell biology -----
aminoacids|Amino acids and protein structure|3|Biochemistry|macromol|primary structure, secondary structure, tertiary structure, quaternary structure, peptide bond, alpha helix, beta sheet, protein folding, denaturation, R group
carbstruct|Carbohydrates: sugars and polysaccharides|2|Biochemistry|macromol|monosaccharides, disaccharides, glucose, starch, glycogen, cellulose, glycosidic bond, fructose
lipidstruct|Lipids: fats, phospholipids and steroids|2|Biochemistry|macromol|fatty acids, saturated and unsaturated fats, triglycerides, phospholipid bilayer, cholesterol, steroids, waxes
nucacids|Nucleic acids|2|Biochemistry|macromol|nucleotides, purines and pyrimidines, base pairing, DNA vs RNA, phosphodiester bond, nitrogenous bases
enzymekin|Enzyme kinetics and regulation|4|Biochemistry|enzymes|competitive inhibition, noncompetitive inhibition, allosteric regulation, michaelis-menten, Vmax, Km, feedback inhibition, cofactors, coenzymes
membrane|Membrane structure and fluid mosaic model|3|Cell biology|transport lipidstruct|fluid mosaic model, membrane proteins, selective permeability, aquaporins, membrane fluidity, glycoproteins
cytoskeleton|Cytoskeleton and cell movement|3|Cell biology|cellstruct|microtubules, microfilaments, intermediate filaments, actin, kinesin, cilia and flagella, motor proteins
endomem|The endomembrane system and protein trafficking|3|Cell biology|cellstruct|endoplasmic reticulum, golgi apparatus, lysosomes, vesicles, secretory pathway, exocytosis, endocytosis, signal sequence
extracell|Cell junctions and the extracellular matrix|4|Cell biology|membrane|tight junctions, gap junctions, desmosomes, collagen, cell adhesion, plasmodesmata
etc|Electron transport and chemiosmosis|4|Cell energy|cellresp|chemiosmosis, proton gradient, ATP synthase, oxidative phosphorylation, NADH, FADH2, electron carriers, proton motive force
krebs|The citric acid cycle|3|Cell energy|glycolysis|krebs cycle, acetyl CoA, pyruvate oxidation, TCA cycle, citric acid cycle
lightrx|Light reactions and the Calvin cycle|4|Cell energy|photo|photosystem I, photosystem II, NADPH, rubisco, carbon fixation, C3 plants, C4 plants, CAM plants, photorespiration, thylakoid
dnarep|DNA repair and recombination|4|Molecular genetics|dna|DNA repair, mismatch repair, excision repair, homologous recombination, DNA polymerase, proofreading, telomeres, telomerase
transcr|Transcription in detail|4|Molecular genetics|protsyn|RNA polymerase, promoter, introns and exons, RNA splicing, mRNA processing, 5' cap, poly-A tail, spliceosome
transl|Translation in detail|4|Molecular genetics|protsyn|ribosome, tRNA, anticodon, start codon, stop codon, genetic code, peptide chain, polysome, initiation elongation termination
euregul|Eukaryotic gene regulation|5|Molecular genetics|generegul|chromatin, histone modification, enhancers, DNA methylation, RNA interference, microRNA, transcription factor binding
recombdna|Recombinant DNA and genomics|4|Molecular genetics|biotech|restriction enzymes, plasmids, DNA sequencing, genomics, bioinformatics, cloning vector, human genome project, genetic library
devbio|Developmental biology|4|Molecular genetics|generegul|stem cells, cell differentiation, morphogens, hox genes, embryonic development, gastrulation, induction, cell fate
# ----- Microbiology -----
microgrow|Microbial growth and control|3|Microbiology|bacvir|bacterial growth curve, sterilization, disinfection, antiseptics, culture media, gram stain, agar plate, aseptic technique
microgen|Bacterial genetics|4|Microbiology|bacvir dna|conjugation, transformation, transduction, plasmid, horizontal gene transfer, bacterial operons
pathogens|Pathogens and infectious disease|3|Microbiology|bacvir immune|infection, epidemiology, virulence, vectors, transmission of disease, pandemics, endemic, epidemic, koch's postulates, antibiotics
virology|Viruses in depth|4|Microbiology|bacvir|retroviruses, HIV, viral genome, capsid structure, influenza virus, viral evolution, bacteriophage life cycle
# ----- Anatomy and physiology -----
anatterm|Anatomical terminology and body regions|1|Anatomy and physiology||anatomical position, directional terms, body planes, body cavities, medial and lateral, anterior and posterior, regions of the body
histology|Tissues: epithelial, connective, muscle and nervous|2|Anatomy and physiology|bodyorg|epithelial tissue, connective tissue, muscle tissue, nervous tissue, histology, tissue types
integument|The integumentary system|2|Anatomy and physiology|histology|skin layers, epidermis, dermis, hypodermis, melanin, hair and nails, sweat glands, skin
boneanat|Bone structure and the skeleton|2|Anatomy and physiology|skelmus|axial skeleton, appendicular skeleton, bone remodeling, osteoblasts, osteoclasts, compact bone, spongy bone, bone names, skull bones, vertebral column
jointsanat|Joints and movement|3|Anatomy and physiology|boneanat|synovial joints, types of joints, range of motion, flexion and extension, ball-and-socket joint, hinge joint, ligaments of the knee
muscphys|Muscle physiology|3|Anatomy and physiology|skelmus|sliding filament theory, sarcomere, myosin and actin, neuromuscular junction, motor unit, muscle fatigue, twitch, tetanus, ATP and muscle contraction
musclenames|Major muscles and their actions|3|Anatomy and physiology|skelmus|muscle origin and insertion, agonist and antagonist, deltoid, biceps and triceps, quadriceps, hamstrings, rotator cuff, muscle groups
neurophys|Neuron physiology|4|Anatomy and physiology|nervous|resting membrane potential, depolarization, repolarization, sodium-potassium pump, saltatory conduction, myelin, synaptic transmission, graded potentials
brainanat|Brain anatomy and function|3|Anatomy and physiology|nervous|cerebrum, cerebellum, brainstem, hypothalamus, thalamus, frontal lobe, temporal lobe, limbic system, cerebral cortex, brain regions
pns|Peripheral and autonomic nervous systems|3|Anatomy and physiology|nervous|sympathetic nervous system, parasympathetic, fight or flight, cranial nerves, spinal nerves, somatic nervous system
senses|The senses: eye and ear|3|Anatomy and physiology|nervous|retina, rods and cones, cornea, lens of the eye, cochlea, eardrum, taste and smell, sensory receptors, vision, hearing, balance
heartphys|Heart anatomy and cardiac cycle|3|Anatomy and physiology|circsys|chambers of the heart, heart valves, cardiac cycle, systole and diastole, ECG, pacemaker, sinoatrial node, cardiac output, heart sounds
bloodphys|Blood and hemostasis|3|Anatomy and physiology|circsys|plasma, platelets, clotting, hemoglobin, white blood cell types, blood typing, ABO and Rh, anemia, coagulation
vessels|Blood vessels and circulation|3|Anatomy and physiology|circsys|blood pressure regulation, systemic circulation, pulmonary circulation, capillary exchange, lymphatic system, hypertension, hemodynamics
respphys|Respiratory physiology|3|Anatomy and physiology|respsys|ventilation, lung volumes, partial pressures of gases, oxygen transport, oxygen dissociation curve, respiratory control, tidal volume
digestphys|Digestive physiology and nutrition|3|Anatomy and physiology|digestive|bile, digestive enzymes, absorption, gastric acid, gut hormones, metabolism of nutrients, villi, accessory organs, digestive tract layers
renalphys|Renal physiology and fluid balance|4|Anatomy and physiology|excretory|glomerular filtration, tubular reabsorption, tubular secretion, ADH, aldosterone, acid-base balance, fluid and electrolyte balance, urine formation
endophys|Endocrine glands and hormone action|3|Anatomy and physiology|endocrine|pituitary hormones, thyroid hormones, adrenal cortex, cortisol, blood sugar regulation, diabetes, growth hormone, hormone feedback, peptide vs steroid hormones
reprophys|Reproductive anatomy and hormones|3|Anatomy and physiology|reprodev|spermatogenesis, oogenesis, ovarian cycle, testosterone, estrogen and progesterone, gonads, placenta, lactation
lymphimm|Lymphatic and immune responses|4|Anatomy and physiology|immune|innate immunity, adaptive immunity, MHC, antibody classes, cytokines, humoral immunity, cell-mediated immunity, allergies, autoimmune disease, lymph nodes
# ----- Ecology and evolution, deeper -----
phylo|Phylogenetics and classification of life|4|Evolution|classif evolution|molecular clock, shared derived characters, parsimony, clade, monophyletic, homology vs analogy, building a phylogeny
sexsel|Sexual selection and fitness|4|Evolution|evolution|sexual selection, fitness, inclusive fitness, kin selection, stabilizing selection, directional selection, disruptive selection, balancing selection
biogeo|Biogeography and biomes|3|Ecology|ecology|island biogeography, terrestrial biomes, aquatic biomes, tundra, taiga, tropical rainforest, desert biome, grassland, temperate forest, estuary
nutrcycle|Biogeochemical cycles in depth|3|Ecology|energyflow|phosphorus cycle, sulfur cycle, nitrogen fixation, nitrification, denitrification, primary productivity, net primary production, ecosystem energy budget
`);

SHI.addCatalog('chemistry', `
# ----- General chemistry, deeper -----
measure|Measurement, uncertainty and significant figures|1|Matter and measurement||accuracy and precision, significant digits, rounding in chemistry, percent error, measurement error, SI units in chemistry, uncertainty
stoichvol|Gas stoichiometry and molar volume|3|Quantities|moles gases|molar volume, STP, gas stoichiometry, volume of a gas at STP, 22.4 L
dalton|Dalton's law and gas mixtures|3|Quantities|gases|partial pressure of a gas, mole fraction, collecting gas over water, gas mixtures, vapor pressure of water
realgas|Kinetic theory of gases and real gases|4|Quantities|gases|root mean square speed, Graham's law, effusion and diffusion of gases, van der waals equation, real gases, maxwell-boltzmann distribution
solnconc|Solution concentration and dilution|3|Quantities|solutions|molarity calculations, serial dilution, mass percent, parts per million, molality vs molarity, preparing solutions, M1V1 = M2V2
solrules|Solubility rules and precipitation|3|Quantities|solutions rxntypes|soluble and insoluble compounds, precipitate, spectator ions, ionic equations, double displacement
titration|Titration and neutralization|3|Reactions|acidbase solnconc|equivalence point, endpoint, indicators, titration curve, neutralization reaction, standard solution, buret
phcalc|pH, pOH and the ion product of water|3|Reactions|acidbase|pH calculation, hydronium ion, hydroxide ion, Kw, strong acid pH, pH scale, autoionization of water
bronsted|Bronsted-Lowry and Lewis acids|4|Reactions|acidbase|conjugate acid-base pairs, proton donor, lewis acid, lewis base, amphoteric, arrhenius, acid strength
buffers|Buffers|4|Reactions|weakacid|buffer capacity, buffer pH, henderson hasselbalch equation, buffer preparation, common ion buffer
equilcalc|Equilibrium calculations|4|Reactions|equil|ICE table, reaction quotient, Q vs K, Kc and Kp, equilibrium concentrations, shifts in equilibrium, Le Chatelier's principle
calorim|Calorimetry and heat capacity|3|Energy|thermo|coffee cup calorimeter, bomb calorimeter, heat capacity, q = mcΔT, heat of fusion, heat of vaporization, specific heat capacity problems
thermolaws|Thermodynamics: laws and state functions|4|Energy|hess|first law of thermodynamics, state function, internal energy, enthalpy change, system and surroundings, work in thermodynamics
bondenergy|Bond energies and reaction enthalpy|4|Energy|hess bonding|bond dissociation energy, enthalpy from bond energies, breaking and forming bonds
periodictrends|Periodic trends in depth|3|Atoms and the periodic table|periodic econfig|atomic radius, ionization energy, electron affinity, electronegativity trends, effective nuclear charge, shielding, ionic radius
quantum|Quantum theory and atomic spectra|4|Atoms and the periodic table|econfig|wavelength and frequency, Planck's constant, photon energy, line spectra, Bohr energy levels, de Broglie, Heisenberg uncertainty, electromagnetic radiation, emission spectrum
lewis|Lewis structures and formal charge|3|Bonding|bonding|lewis dot structures, octet rule, formal charge, resonance, expanded octet, exceptions to the octet rule, bond order
vbt|Valence bond theory and molecular orbitals|5|Bonding|molgeo|hybrid orbitals, sp3 hybridization, sp2 hybridization, molecular orbital theory, bonding and antibonding orbitals, bond order from MO, paramagnetism
solids|Solids and crystal structures|4|Bonding|imf|unit cell, crystal lattice, face-centered cubic, body-centered cubic, network solids, ionic solids, molecular solids, packing efficiency
coordchem|Coordination compounds|5|Inorganic chemistry|bonding econfig|ligands, coordination number, complex ions, crystal field theory, transition metals, chelates, d orbital splitting
nuclearrates|Radioactive decay rates|3|Atoms and the periodic table|nuclearchem|half-life calculations, decay constant, carbon dating, radiometric dating chemistry, radioactive series, binding energy, mass defect
kineticsdeep|Kinetics: rate laws and Arrhenius|5|Reactions|rates|method of initial rates, integrated rate laws, first-order reactions, second-order reactions, Arrhenius equation, activation energy plot, rate-determining step, pseudo first order
gibbs|Free energy and equilibrium|5|Energy|entropy equil|delta G and K, standard free energy, free energy and temperature, spontaneity and temperature, coupled reactions
cellpot|Cell potential and the Nernst equation|5|Reactions|electrochem|standard cell potential, Nernst equation, free energy and cell potential, concentration cells, batteries, corrosion, faraday constant
# ----- Organic chemistry -----
orgstruct|Structure and bonding in organic molecules|4|Organic chemistry|organic lewis|skeletal structures, bond-line structures, hybridization of carbon, condensed formulas, formal charges in organic, degrees of unsaturation, resonance in organic
orgnomen|Naming organic compounds|4|Organic chemistry|organic|IUPAC nomenclature, naming alkanes, naming alkenes, naming alcohols, naming ketones and aldehydes, parent chain, substituents, common names
stereo|Stereochemistry|5|Organic chemistry|orgstruct|chirality, enantiomers, diastereomers, R and S configuration, cis-trans isomers, E and Z, meso compounds, optical activity, racemic mixture, Fischer projection
conform|Conformations and ring strain|5|Organic chemistry|orgstruct|newman projection, chair conformation, cyclohexane, axial and equatorial, gauche, staggered and eclipsed, ring strain, torsional strain
acidbaseorg|Acidity and basicity in organic chemistry|4|Organic chemistry|orgstruct weakacid|pKa of organic compounds, acid strength trends, conjugate base stability, resonance stabilization, inductive effect, amines as bases
sn|Substitution and elimination reactions|5|Organic chemistry|acidbaseorg stereo|SN1, SN2, E1, E2, leaving group, nucleophile, electrophile, carbocation, Zaitsev's rule, nucleophilic substitution, solvent effects
alkenerx|Alkene and alkyne reactions|5|Organic chemistry|sn|electrophilic addition, markovnikov, hydrohalogenation, hydration, hydrogenation, halogenation, hydroboration, epoxidation, ozonolysis, anti-markovnikov, alkyne reactions
alcohols|Alcohols, ethers and oxidation|5|Organic chemistry|alkenerx|oxidation of alcohols, PCC, Grignard reagent, protecting groups, ether synthesis, williamson ether synthesis, diols, thiols
carbonyl|Aldehydes and ketones|5|Organic chemistry|alcohols|nucleophilic addition to carbonyl, aldol condensation, enolates, acetals, imines, wittig reaction, reduction of ketones, carbonyl chemistry
carboxyl|Carboxylic acids and derivatives|5|Organic chemistry|carbonyl|esters, amides, acid chlorides, anhydrides, esterification, fischer esterification, hydrolysis of esters, nucleophilic acyl substitution, saponification
aromatic|Aromatic compounds|5|Organic chemistry|alkenerx|electrophilic aromatic substitution, aromaticity, huckel's rule, nitration, friedel-crafts, directing groups, benzene reactions, ortho para meta
spectro|Spectroscopy: IR, NMR and mass spectrometry|5|Organic chemistry|orgstruct|infrared spectroscopy, proton NMR, carbon-13 NMR, chemical shift, splitting patterns, integration, mass spec, molecular ion peak, functional group identification, mass spectrometry
biomolecules|Biochemistry of organic molecules|5|Organic chemistry|carboxyl|amino acid chemistry, peptide synthesis, carbohydrate chemistry, lipids chemistry, nucleotides chemistry, sugar reactions
polymerchem|Polymers|4|Organic chemistry|alkenerx|addition polymers, condensation polymers, polyethylene, nylon, polyester, monomers and polymers, plastics, copolymers
`);

SHI.addCatalog('physics', `
# ----- Mechanics, deeper -----
physmeasure|Physics measurement, vectors and graphs|1|Foundations||SI units in physics, scalar and vector quantities, uncertainty in measurement, dimensional analysis in physics, graph analysis in physics, significant figures in physics
oned|Motion in one dimension|2|Motion|kinematics|constant acceleration equations, kinematic equations, free fall problems, displacement and distance, average velocity, instantaneous velocity, uniformly accelerated motion
twod|Motion in two dimensions|3|Motion|oned vectors|relative velocity, projectile range, horizontal and vertical components of motion, river crossing problems, motion in a plane
newton1|The three laws of motion|3|Forces|fbd|first law, second law, third law, inertia, F = ma, action and reaction, net force and acceleration, weight vs mass
applynewton|Applying Newton's laws|3|Forces|newton1 friction|Atwood machine, connected objects, tension problems, elevator problems, pulleys and ropes, inclined plane problems, apparent weight
dragforce|Drag, terminal velocity and variable forces|4|Forces|applynewton|air resistance, terminal velocity, drag force, centripetal force problems, banked curves, forces in circular motion
workkin|Work and the work-energy theorem|3|Energy|workenergy|work done by a force, work by a variable force, dot product work, kinetic energy theorem, area under force curve, net work
potential|Potential energy and conservative forces|3|Energy|workkin|gravitational potential energy, elastic potential energy, conservative forces, potential energy diagrams, energy conservation with springs
collide|Collisions and conservation of momentum|3|Energy|momentum|elastic collision, inelastic collision, impulse-momentum theorem, center of mass, explosions, momentum conservation in two dimensions
rotmech|Rotational kinematics and dynamics|4|Rotation|rotation|angular displacement, angular velocity, rotational inertia, torque and angular acceleration, rolling motion, parallel axis theorem, angular momentum conservation
statics|Static equilibrium|4|Rotation|rotation|conditions for equilibrium, center of gravity, ladder problems, balancing torques, beams and supports
gravdeep|Gravitation and planetary motion|4|Forces|gravitation|gravitational potential energy, orbital speed, kepler's third law, escape speed, satellite orbits, orbital period, gravitational field strength
oscil|Oscillations and resonance|4|Waves|shm|damped oscillations, driven oscillations, resonance, energy in SHM, spring-mass system, physical pendulum, period and frequency
wavesdeep|Wave properties and the wave equation|3|Waves|waves|transverse and longitudinal waves, wave speed, wave superposition, standing waves on a string, wave interference, reflection of waves, boundary conditions, wave equation
soundphys|Sound intensity and the Doppler effect|3|Waves|sound|sound intensity level, decibel scale, doppler shift, resonant tubes, organ pipes, beats frequency, shock waves, speed of sound in air
fluidsdeep|Fluid mechanics|4|Fluids|fluids|bernoulli equation, continuity equation, fluid flow, viscosity, hydrostatic pressure, torricelli, venturi effect, pressure in fluids at depth
thermodeep|Temperature, heat and the ideal gas|3|Thermal physics|heat|ideal gas law, kinetic theory of gases, specific heat and calorimetry, latent heat, thermal expansion, equipartition, mean free path
thermo2|The laws of thermodynamics and entropy|4|Thermal physics|thermodeep|carnot engine, heat engine efficiency, entropy in physics, PV diagrams, adiabatic process, isothermal process, refrigerators, second law of thermodynamics physics
# ----- Electricity and magnetism, optics, modern -----
efield|Electric fields and Gauss's law|4|Electricity|electrostat|field lines, gauss's law, electric flux, electric field of charge distributions, dipoles, conductors in electrostatic equilibrium
epotential|Electric potential and capacitance|4|Electricity|efield|voltage and potential difference, equipotential surfaces, capacitors in series and parallel, dielectrics, energy stored in a capacitor, potential energy of charges
dccircuits|DC circuits|3|Electricity|serpar|kirchhoff's rules, internal resistance, RC circuits, power dissipated in resistors, ammeters and voltmeters, circuit analysis, resistivity
magfield|Magnetic fields and forces|4|Electricity|magnetism|force on a moving charge, magnetic force on a wire, biot-savart, ampere's law, solenoids, cyclotron motion, magnetic dipole
induction|Electromagnetic induction|4|Electricity|magfield|magnetic flux, faraday's law of induction, lenz's law, motional emf, inductors, self-inductance, eddy currents, generators and transformers
accircuits|AC circuits and electromagnetic waves|5|Electricity|induction|RLC circuits, impedance, reactance, resonance in circuits, maxwell's equations, electromagnetic waves, poynting vector, rms current
geoptics|Geometric optics|3|Waves|light|thin lens equation, mirror equation, magnification, real and virtual images, concave and convex mirrors, converging and diverging lenses, ray tracing
waveoptics|Wave optics|4|Waves|light wavesdeep|double slit experiment, single slit diffraction, diffraction grating, thin film interference, young's experiment, polarization of light, interference fringes, rayleigh criterion
relativity|Special relativity|5|Modern physics|modern|time dilation, length contraction, lorentz transformation, relativistic momentum, relativistic energy, simultaneity, speed of light postulate, twin paradox, spacetime
quantumphys|Quantum physics|5|Modern physics|modern|photoelectric effect, blackbody radiation, compton scattering, wave function, uncertainty principle, particle in a box, quantum tunneling, schrodinger equation, quantization
atomicphys|Atomic and nuclear physics|4|Modern physics|quantumphys|bohr model of hydrogen, energy levels, x-rays, nuclear binding energy, radioactive decay physics, fission and fusion, nuclear stability, particle physics, standard model
`);

SHI.addCatalog('earth', `
# ----- Geology, deeper -----
mineralid|Mineral properties and identification|2|Earth materials|minerals|luster, streak, cleavage and fracture, specific gravity, silicate minerals, mineral classes, crystal habit, hardness scale
igneous|Igneous processes|3|Earth materials|minerals|magma formation, bowen's reaction series, intrusive and extrusive rocks, plutons, batholith, volcanic rock types, magma composition, crystallization
sedimrock|Sedimentary rocks and environments|3|Earth materials|weathering|clastic rocks, chemical sedimentary rocks, bedding, lithification, depositional environments, sandstone, limestone, shale, sedimentary structures
metamorph|Metamorphism|3|Earth materials|minerals|metamorphic grade, foliation, contact metamorphism, regional metamorphism, marble, slate, gneiss, protolith
structgeo|Structural geology|4|Earth structure|platetect|folds, faults, strike and dip, anticline and syncline, normal fault, reverse fault, geologic maps, rock deformation, stress and strain
seismology|Seismology and Earth's interior|4|Earth structure|quakes|P waves and S waves, shadow zones, moho, seismic discontinuities, earthquake magnitude, intensity scale, focus and epicenter location, earthquake hazards
volcanism|Volcanoes and volcanic hazards|3|Earth structure|quakes igneous|shield volcano, stratovolcano, cinder cone, pyroclastic flow, lahars, volcanic eruption types, hotspots, caldera, volcano monitoring
geomorph|Geomorphology and landscapes|3|Earth materials|weathering|stream erosion, floodplains, meanders, alluvial fan, glacial landforms, coastal processes, karst, desert landforms, drainage basins, longshore drift
hydrogeo|Groundwater and hydrology|4|Hydrosphere|freshwater|porosity and permeability, water table, aquifers, recharge, darcy's law, springs and wells, stream discharge, hydrograph, flood frequency
paleo|Paleontology and the history of life|3|Earth history|geotime|fossilization, cambrian explosion, paleozoic era, mesozoic era, cenozoic era, dinosaurs, mass extinction events, trace fossils, precambrian, era and period names
resources|Mineral and energy resources|3|Earth materials|minerals|ore deposits, mining and extraction, petroleum formation, coal formation, natural gas, mineral resources, oil reserves, resource management
# ----- Atmosphere, oceans, climate, astronomy -----
radbudget|Earth's energy budget|3|Weather and climate|atmosphere|solar radiation, albedo and reflectivity, insolation, radiative balance, greenhouse effect mechanism, latitude and temperature, heat transfer in the atmosphere
airmass|Atmospheric stability and clouds|3|Weather and climate|weather|adiabatic cooling, lapse rate, atmospheric stability, cloud types, cloud formation, orographic lift, condensation nuclei, fog
storms|Severe weather|3|Weather and climate|weather|thunderstorm formation, tornado formation, hurricane formation, storm surge, supercell, lightning, blizzards, enhanced fujita scale, saffir-simpson scale
forecast|Weather maps and forecasting|3|Weather and climate|weather|isobars, station models, synoptic weather map, pressure systems, high and low pressure, forecasting methods, radar and satellite, weather instruments
paleoclimate|Past climates and climate evidence|4|Weather and climate|climate|ice ages, milankovitch cycles, proxy data, tree rings, glacial and interglacial, paleoclimate, little ice age
oceanchem|Ocean chemistry and life|3|Hydrosphere|oceans|ocean salinity, ocean acidification, upwelling, plankton, marine food webs, coral reefs, ocean layers, thermocline, dissolved gases
tides|Tides and waves|3|Hydrosphere|oceans|spring tides, neap tides, tidal range, wave properties, tsunamis, wave formation, longshore currents, tidal bulge
orbits|Orbital mechanics and the sky|3|Astronomy|sunearth|celestial sphere, constellations, retrograde motion, kepler's laws of planetary motion, ecliptic, sidereal day, precession, celestial coordinates
planets|Planets and moons|3|Astronomy|solarsys|terrestrial planets, jovian planets, planetary atmospheres, moons of jupiter, exoplanets, habitable zone, planetary formation, solar nebula, kuiper belt
starsdeep|Stellar properties and evolution|4|Astronomy|stars|stellar parallax, apparent and absolute magnitude, stellar classification, hertzsprung-russell diagram, fusion in stars, neutron stars, binary stars, stellar nucleosynthesis
cosmo2|Cosmology and large-scale structure|4|Astronomy|universe|cosmic expansion, hubble's law, cosmic microwave background radiation, age of the universe, galaxy types, dark matter evidence, inflation, big bang nucleosynthesis, large scale structure
telescope|Telescopes and light in astronomy|3|Astronomy|solarsys|electromagnetic spectrum in astronomy, refracting and reflecting telescopes, spectroscopy in astronomy, doppler shift of stars, radio astronomy, observatories
# ----- Environmental science, deeper -----
ecosystems|Ecosystem structure and function|3|Environmental science|earthsys|trophic cascades, ecosystem services, primary productivity, ecological succession, ecosystem stability, biodiversity and resilience, energy flow in ecosystems
soils|Soil science|3|Environmental science|weathering|soil horizons, soil texture, soil profile, soil fertility, soil erosion control, humus, soil conservation, cation exchange
waterres|Water resources and water pollution|3|Environmental science|freshwater pollution|water scarcity, wastewater treatment, groundwater depletion, dams and reservoirs, water quality indicators, dissolved oxygen, nonpoint source pollution, desalination
airquality|Air quality and the atmosphere|3|Environmental science|pollution atmosphere|criteria pollutants, particulate matter, ground-level ozone, temperature inversion, clean air act, indoor air pollution, photochemical smog, ozone layer depletion CFCs
energydeep|Energy sources and efficiency|3|Environmental science|envenergy|coal power, oil and natural gas, nuclear power plants, solar panels, wind turbines, biomass, energy conservation, carbon footprint, smart grid, energy storage
climatepol|Climate policy and mitigation|4|Environmental science|climate|carbon tax, cap and trade, kyoto protocol, paris agreement, climate adaptation, carbon sequestration, mitigation strategies, renewable energy transition
toxicology|Environmental health and toxicology|4|Environmental science|pollution|toxicity, dose-response, LD50, pesticides and health, heavy metals, endocrine disruptors, bioaccumulation of toxins, risk assessment, carcinogens
wastemgmt|Solid waste and sustainability|3|Environmental science|pollution|municipal solid waste, composting, reduce reuse recycle, landfills and incineration, circular economy, life cycle assessment, e-waste, sustainable development
envlaw|Environmental policy and law|4|Environmental science|biodiv|clean water act, endangered species act, EPA, NEPA, environmental impact statement, cost-benefit analysis, environmental ethics, international environmental agreements
`);

})(StudyHallIntake);
