/* StudyMeadow built-in knowledge library. Hand-written, offline: vocabulary and review questions for common topics.
   Entry: {k:kind, re:topic regex, mod:default module, desc, t:[term,definition,plain-language explanation,example?,ext?], q:[question,options,answerIndex,why]}
   t[4]=1 marks an extended (harder) term shown for Moderate/Hard difficulty. Add a topic = add an entry. */
window.STUDYHALL_CONFIG=Object.assign({videoApi:((document.querySelector('meta[name="studyhall-video-api"]')||{}).content||'').trim().replace(/\/+$/,''),vocabApi:'',premiumSold:false/* true from the first day Premium is sold, then never false again: see PREMIUM_LAUNCH.md */},window.STUDYHALL_CONFIG||{});
/* Feature flags (no service, no cost). FLAG_DEFAULTS: name -> true | false | {percent:0-100}. A percent flag is on for that share of browsers,
   by a stable random bucket kept in studyHallDemo_bucket. Overrides for testing and rollback: ?flag=name:on|off in the URL (kept in localStorage
   key studyHallDemo_flags; ?flag=name:default clears it). Not part of saved study data. Unknown flags are off. */
const FLAG_DEFAULTS={meadowGuide:false,topicFirst:true,meadow:true,meadowBackdrop:true,timeBox:false,studyDays:true,studyCal:true,splitTopics:true,reviewDay:true,dueNudge:true,pwa:true,design2:true,accounts:true,intake:true,coverage:true,easyStart:true,backupReminder:true,design:true,masterylock:true,themes:true,themePicker:true,countdown:false,welcome2:true,persistStorage:true,installHint:false,planFlow:true,detectorNotice:false,billing:false,aiPlans:false,aiTopics:false,askFirst:true,aiPractice:false,premiumPay:false,calmReview:true,tabSync:true,spellHint:true,spreadMissed:true,safetyCopies:true,copyList:true,goalSteer:true,miniTests:true,autoDays:true,oneSetup:true,reviewStops:true,simpleDay:false,tap44:true,listDay:true,noteSide:true,profileMenu:true,onePage:true};
let STORE=localStorage,STORE_KEY='studyHallDemo_v1';const ACC=(flag('accounts')&&window.StudyHallAccounts)?window.StudyHallAccounts:null;const MAS=(flag('masterylock')&&window.StudyHallMastery)?window.StudyHallMastery:null;const PRO=(flag('profileMenu')&&window.StudyHallProfile)?window.StudyHallProfile:null;if(ACC){const _s=ACC.storage();if(_s){STORE=_s.store;STORE_KEY=_s.key}}
function flag(name){try{const qs=new URLSearchParams(location.search).getAll('flag');let o={};try{o=JSON.parse(localStorage.getItem('studyHallDemo_flags')||'{}')||{}}catch(e){o={}}
if(qs.length){qs.forEach(q=>{const m=/^([\w-]+):(on|off|default)$/.exec(q);if(m){if(m[2]==='default')delete o[m[1]];else o[m[1]]=m[2]==='on'}});localStorage.setItem('studyHallDemo_flags',JSON.stringify(o))}
if(Object.prototype.hasOwnProperty.call(o,name))return !!o[name];const d=FLAG_DEFAULTS[name];if(d&&typeof d==='object'){let b=parseInt(localStorage.getItem('studyHallDemo_bucket'),10);if(!(b>=0&&b<100)){b=Math.floor(Math.random()*100);localStorage.setItem('studyHallDemo_bucket',String(b))}return b<(+d.percent||0)}return d===true}catch(e){return false}}
const KINDS=[['math',/math|algebra|calcul|geometr|trig|statistic|arithmetic|precalc|pre-calc|linear/i],['biology',/biolog|anatom|ecolog|genetic|physiolog|life science/i],['chemistry',/chem/i],['physics',/physic|mechanics/i],['history',/political science|social science/i],['other',/computer science|data science|information science|computer|programming|coding|software/i],['science',/science|\bsci\b/i],['history',/histor|civics|government|social studies|geograph|economics|politic|\bgov\b|\bapush\b|\bap us\b/i],['english',/english|literature|\blit\b|writing|composition|language arts|\bela\b|reading|grammar|rhetoric|poetry|shakespeare/i]];
const KB=[
{k:'biology',re:/mitosis|cell cycle|cell division/i,mod:'Cell biology',desc:'How one cell divides into two identical cells, and how the cell cycle controls it.',
 t:[['Mitosis','Division of a cell’s nucleus that produces two genetically identical daughter nuclei.','The “copy and split” step that lets your body grow and repair itself.'],
 ['Interphase','The long phase between divisions when the cell grows and copies its DNA (G1, S and G2).','Most of a cell’s life is spent here, getting ready to divide.'],
 ['Chromosome','A tightly coiled package of DNA and proteins that carries genes.','Think of DNA as a long thread and the chromosome as the thread wound into a neat spool.'],
 ['Chromatid','One of the two identical copies of a replicated chromosome.','After copying, each chromosome is made of two sister chromatids.'],
 ['Spindle fibers','Protein fibers that attach to chromosomes and pull them apart during division.','The “ropes” that drag each set of chromosomes to opposite ends of the cell.'],
 ['Cytokinesis','Division of the cytoplasm that splits one cell into two separate cells.','Mitosis splits the nucleus; cytokinesis pinches the whole cell in two.'],
 ['Metaphase','The stage when chromosomes line up along the middle of the cell.','M for middle: chromosomes line up at the equator.',null,1],
 ['Checkpoint','A control point in the cell cycle that stops division if DNA is damaged or something is wrong.','Quality control; cells that skip checkpoints can become cancerous.',null,1]],
 q:[['During which phase of mitosis do chromosomes line up in the middle of the cell?',['Prophase','Metaphase','Anaphase','Telophase'],1,'In metaphase the spindle fibers line chromosomes up on the cell’s equator so each daughter cell gets one copy of each.'],
 ['One round of mitosis followed by cytokinesis produces:',['Four genetically different cells','Two genetically different cells','Two genetically identical cells','Four identical cells'],2,'Mitosis copies the DNA once and divides once, so you get two cells with the same genetic information.'],
 ['In which part of the cell cycle is DNA copied?',['Interphase (S phase)','Metaphase','Anaphase','Cytokinesis'],0,'DNA replication happens during the S phase of interphase, before mitosis starts.']]},
{k:'biology',re:/meiosis|gamete|sexual reproduction/i,mod:'Genetics',desc:'The special cell division that makes gametes (sex cells) with half the chromosomes.',
 t:[['Meiosis','Two rounds of cell division that make four genetically different cells with half the chromosomes.','The process that makes eggs and sperm.'],
 ['Gamete','A haploid sex cell (egg or sperm) that joins with another gamete in fertilization.','Your body’s reproductive cells.'],
 ['Diploid','Having two sets of chromosomes, one from each parent (2n).','Most body cells are diploid; in humans that is 46 chromosomes.'],
 ['Haploid','Having a single set of chromosomes (n).','Gametes are haploid, so a fertilized egg ends up diploid again.'],
 ['Homologous chromosomes','A pair of chromosomes, one from each parent, with the same genes in the same order.','Matching chromosomes that may carry different versions of each gene.'],
 ['Crossing over','Exchange of DNA segments between homologous chromosomes during prophase I.','Creates new combinations of alleles, so siblings differ.'],
 ['Independent assortment','Random distribution of homologous pairs into gametes during meiosis I.','Each gamete gets a random mix of maternal and paternal chromosomes.',null,1],
 ['Fertilization','The fusion of two gametes to form a zygote.','Restores the diploid number of chromosomes.',null,1]],
 q:[['How many cells does one cell make through meiosis?',['2 identical cells','4 genetically different cells','4 identical cells','1 cell'],1,'Meiosis has two divisions after one DNA copy, so one cell becomes four cells, each different and haploid.'],
 ['Which process in prophase I creates new combinations of alleles?',['Cytokinesis','DNA replication','Crossing over','Fertilization'],2,'Crossing over swaps DNA between homologous chromosomes.'],
 ['Gametes are:',['Diploid','Haploid','Identical to body cells','Made by mitosis'],1,'Gametes have half the chromosome number so that fertilization restores the full number.']]},
{k:'biology',re:/respiration|glycoly|krebs|citric acid|\batp\b/i,mod:'Cell energy',desc:'How cells break down glucose to make ATP, the energy currency of the cell.',
 t:[['ATP','Adenosine triphosphate, the molecule cells use to store and transfer usable energy.','A rechargeable battery: energy is released when it loses a phosphate.'],
 ['Glycolysis','The first stage of respiration: glucose is split into two pyruvate in the cytoplasm, giving a net 2 ATP.','Needs no oxygen. “Glyco-lysis” means “sugar splitting”.'],
 ['Mitochondria','Organelles where most ATP is made through aerobic respiration.','The “power plants” of the cell.'],
 ['Krebs cycle','A cycle in the mitochondrial matrix that breaks down pyruvate products and releases CO₂ and electron carriers.','Also called the citric acid cycle; it loads NADH and FADH₂ with electrons.'],
 ['Electron transport chain','Proteins in the inner mitochondrial membrane that pass electrons along and pump H⁺ to power ATP production.','Where most ATP is made; oxygen is the final electron acceptor.'],
 ['Oxidative phosphorylation','ATP production driven by the electron transport chain and ATP synthase using a proton gradient.','Protons flow back through ATP synthase like water through a turbine.',null,1],
 ['Fermentation','Making a small amount of ATP without oxygen by regenerating NAD⁺ after glycolysis.','What muscles (lactic acid) and yeast (alcohol) do when oxygen is scarce.'],
 ['NADH','An electron carrier that brings high-energy electrons to the electron transport chain.','A shuttle bus for electrons.',null,1]],
 q:[['Where does glycolysis occur?',['Mitochondrial matrix','Inner mitochondrial membrane','Cytoplasm','Nucleus'],2,'Glycolysis happens in the cytoplasm and does not need oxygen.'],
 ['What is the final electron acceptor in aerobic respiration?',['Glucose','Oxygen','Carbon dioxide','NADH'],1,'Oxygen accepts electrons at the end of the chain and forms water; without it the chain backs up.'],
 ['What is the net ATP gain from glycolysis of one glucose?',['2','4','36','0'],0,'Glycolysis uses 2 ATP and makes 4, so the net gain is 2.']]},
{k:'biology',re:/photosynth|calvin|chloroplast|light reaction/i,mod:'Cell energy',desc:'How plants and algae turn light, water and CO₂ into sugar and oxygen.',
 t:[['Photosynthesis','The process that uses light energy to turn carbon dioxide and water into glucose and oxygen.','How plants make their own food.'],
 ['Chlorophyll','The green pigment in chloroplasts that absorbs light, mainly red and blue.','It reflects green, which is why leaves look green.'],
 ['Chloroplast','The organelle where photosynthesis takes place.','Plant cells have them; animal cells do not.'],
 ['Thylakoid','A membrane-bound sac inside the chloroplast where the light-dependent reactions happen.','Stacks of thylakoids are called grana.'],
 ['Stroma','The fluid inside the chloroplast around the thylakoids, where the Calvin cycle occurs.','The “factory floor” where sugar is built.'],
 ['Light-dependent reactions','Reactions that capture light to make ATP and NADPH and release oxygen from splitting water.','The oxygen you breathe comes from water here.'],
 ['Calvin cycle','Reactions that use ATP and NADPH to build sugar from carbon dioxide.','Also called the light-independent reactions.'],
 ['Stomata','Tiny pores in leaves that let CO₂ in and O₂ and water vapor out.','Guard cells open and close them.',null,1]],
 q:[['Where do the light-dependent reactions occur?',['Stroma','Thylakoid membranes','Mitochondria','Cell wall'],1,'Chlorophyll and the electron transport proteins sit in the thylakoid membranes.'],
 ['What does the Calvin cycle produce?',['Oxygen','Sugar (G3P/glucose)','Chlorophyll','Water'],1,'The Calvin cycle uses CO₂, ATP and NADPH to make sugar.'],
 ['The oxygen released in photosynthesis comes from:',['Carbon dioxide','Glucose','Water','Chlorophyll'],2,'Light energy splits water molecules, releasing O₂.']]},
{k:'biology',re:/\bdna\b|replication|double helix|nucleotide/i,mod:'Genetics',desc:'The structure of DNA and how it is copied.',
 t:[['Nucleotide','The building block of DNA: a sugar, a phosphate group and a nitrogen base.','DNA is a long chain of these.'],
 ['Double helix','The twisted-ladder shape of DNA, two strands wound around each other.','Sugar-phosphate backbones are the sides; base pairs are the rungs.'],
 ['Complementary base pairing','A pairs with T and C pairs with G, held by hydrogen bonds.','If one strand reads ATGC, the other reads TACG.'],
 ['Helicase','The enzyme that unzips the DNA double helix at the replication fork.','Breaks the hydrogen bonds between bases.'],
 ['DNA polymerase','The enzyme that adds new nucleotides to build the new DNA strand.','Also proofreads for mistakes.'],
 ['Semiconservative replication','Each new DNA molecule has one original strand and one newly made strand.','“Half old, half new.”'],
 ['Okazaki fragments','Short pieces of DNA made on the lagging strand during replication.','Joined together later by ligase.',null,1],
 ['Gene','A segment of DNA that codes for a protein or functional RNA.','A recipe within the cookbook that is your genome.']],
 q:[['If one DNA strand reads ATGC, the complementary strand reads:',['TACG','ATGC','UACG','CGTA'],0,'A pairs with T and G with C, so ATGC pairs with TACG.'],
 ['Which enzyme unzips the DNA double helix?',['DNA polymerase','Helicase','Ligase','RNA polymerase'],1,'Helicase breaks the hydrogen bonds between base pairs.'],
 ['Semiconservative replication means each new DNA molecule has:',['Two new strands','Two old strands','One old and one new strand','Random strands'],2,'The original strands each serve as a template for a new strand.']]},
{k:'biology',re:/transcription|translation|protein synth|gene expression|mrna|\brna\b/i,mod:'Genetics',desc:'How the information in genes becomes proteins.',
 t:[['Transcription','Copying a gene’s DNA sequence into messenger RNA.','Happens in the nucleus in eukaryotic cells.'],
 ['Translation','Reading mRNA at a ribosome to build a chain of amino acids.','Turns the RNA “language” into the protein “language”.'],
 ['mRNA','Messenger RNA, the copy of a gene that carries instructions to the ribosome.','A photocopy of one recipe, so the original DNA stays safe.'],
 ['Codon','A group of three mRNA bases that codes for one amino acid or a stop signal.','AUG is the start codon.'],
 ['tRNA','Transfer RNA, which brings the correct amino acid to the ribosome by matching a codon with its anticodon.','The delivery truck for amino acids.'],
 ['Ribosome','The structure that reads mRNA and links amino acids into a protein.','The protein factory.'],
 ['RNA polymerase','The enzyme that builds an RNA strand using DNA as a template.','The transcription counterpart of DNA polymerase.',null,1],
 ['Mutation','A change in the DNA sequence that can alter a protein.','Can be harmful, neutral or occasionally helpful.',null,1]],
 q:[['What is a codon?',['A DNA enzyme','Three mRNA bases coding for an amino acid','A type of ribosome','A protein chain'],1,'Each three-base codon specifies one amino acid (or a stop).'],
 ['Where does translation occur?',['Nucleus','Ribosome','Cell wall','Mitochondrial DNA only'],1,'Ribosomes read mRNA and assemble proteins.'],
 ['Transcription produces:',['Protein','mRNA','DNA','tRNA only'],1,'Transcription makes an mRNA copy of a gene.']]},
{k:'biology',re:/natural selection|evolution|adaptation|darwin/i,mod:'Evolution',desc:'How populations change over generations through natural selection.',
 t:[['Natural selection','The process where individuals with helpful inherited traits survive and reproduce more.','Over time those traits become more common.'],
 ['Adaptation','An inherited trait that improves survival or reproduction in a given environment.','A cactus’s spines are an adaptation to dry habitats.'],
 ['Variation','Differences between individuals in a population.','Without variation, selection has nothing to act on.'],
 ['Heritable trait','A trait that can be passed from parents to offspring through genes.','Learned skills are not heritable.'],
 ['Fitness','How well an individual survives and reproduces compared with others.','In biology, fitness means offspring, not strength.'],
 ['Selective pressure','An environmental factor that affects which individuals survive and reproduce.','Predators, climate or food supply.'],
 ['Speciation','The formation of a new species, often after populations are separated.','Happens when groups can no longer interbreed.',null,1],
 ['Common ancestor','An ancestral species from which two or more later species descended.','Humans and chimps share one.',null,1]],
 q:[['Which is required for natural selection to occur?',['Heritable variation','Learned behaviors','Identical individuals','No competition'],0,'Traits must differ between individuals and be passed on.'],
 ['In biology, fitness refers to:',['Strength','Reproductive success','Speed','Size'],1,'Fitness is how many offspring survive to reproduce.'],
 ['Individuals evolve during their lifetime. True or false?',['True: they change their genes as needed','False: populations evolve over generations','True: by exercising','False: evolution never happens'],1,'Individuals do not evolve; the genetic makeup of populations shifts across generations.']]},
{k:'biology',re:/osmosis|diffusion|cell membrane|active transport|cell transport|tonicity/i,mod:'Cell biology',desc:'How substances move across the cell membrane.',
 t:[['Selectively permeable','Allowing some substances through a membrane while blocking others.','The cell membrane is a gatekeeper.'],
 ['Diffusion','The movement of particles from high concentration to low concentration.','Perfume spreading across a room.'],
 ['Osmosis','The diffusion of water across a selectively permeable membrane.','Water moves toward the side with more dissolved solute.'],
 ['Concentration gradient','A difference in the concentration of a substance between two areas.','Particles naturally move “down” the gradient.'],
 ['Facilitated diffusion','Passive movement of molecules across a membrane through a protein channel.','Still down the gradient and needs no ATP.'],
 ['Active transport','Movement of molecules against their gradient using energy (ATP).','Like pushing a ball uphill.'],
 ['Hypotonic solution','A solution with lower solute concentration than the cell, so water enters the cell.','An animal cell placed in pure water swells and may burst.',null,1],
 ['Phospholipid bilayer','Two layers of phospholipids forming the basic structure of the membrane.','Heads face water, tails face each other.']],
 q:[['Active transport differs from diffusion because it:',['Moves substances down a gradient','Needs energy (ATP)','Needs no proteins','Only moves water'],1,'Active transport moves substances against the gradient, which takes energy.'],
 ['In osmosis, water moves toward the area with:',['Lower solute concentration','Higher solute concentration','Equal concentration only','Higher temperature'],1,'Water follows the solute: it moves toward the more concentrated solution.'],
 ['An animal cell in a hypotonic solution will:',['Shrink','Stay the same','Swell','Make ATP'],2,'Hypotonic means less solute outside, so water enters the cell.']]},
{k:'biology',re:/genetic|punnett|mendel|allele|heredity|inherit/i,mod:'Genetics',desc:'How traits are inherited from parents to offspring.',
 t:[['Gene','A segment of DNA that codes for a trait or protein.','Think of a gene as a recipe.'],
 ['Allele','One of the different versions of a gene.','Gene for flower color; alleles for purple or white.'],
 ['Dominant allele','An allele that shows in the phenotype when at least one copy is present.','Written with a capital letter, like A.'],
 ['Recessive allele','An allele that shows only when two copies are present.','Written with a lowercase letter, like a.'],
 ['Genotype','The combination of alleles an organism has.','Examples: AA, Aa, aa.'],
 ['Phenotype','The observable trait that results from the genotype and environment.','Example: purple flowers.'],
 ['Homozygous','Having two identical alleles for a gene.','AA or aa.'],
 ['Heterozygous','Having two different alleles for a gene.','Aa. Also called a carrier of the recessive allele.']],
 q:[['A cross of Aa × Aa gives a phenotype ratio of:',['1:1','3:1 dominant to recessive','All dominant','1:2:1 phenotypes'],1,'A Punnett square gives 1 AA : 2 Aa : 1 aa, so three show the dominant phenotype and one the recessive.'],
 ['Genotype refers to:',['Physical appearance','The alleles an organism has','The environment','The number of chromosomes'],1,'Phenotype is appearance; genotype is the allele combination.'],
 ['An organism with genotype Aa is:',['Homozygous dominant','Homozygous recessive','Heterozygous','Haploid'],2,'Two different alleles means heterozygous.']]},
{k:'chemistry',re:/bonding|ionic|covalent|\bbonds?\b|lewis/i,mod:'Bonding',desc:'How atoms join together by sharing or transferring electrons.',
 t:[['Valence electrons','Electrons in an atom’s outermost shell that take part in bonding.','The “hands” an atom uses to connect.'],
 ['Ionic bond','A bond formed when one atom transfers electrons to another, creating oppositely charged ions that attract.','Typical of a metal with a nonmetal, like NaCl.'],
 ['Covalent bond','A bond in which two atoms share electrons.','Typical of nonmetals bonding together, like H₂O.'],
 ['Electronegativity','An atom’s ability to attract shared electrons in a bond.','A big difference between atoms leads to an ionic bond.'],
 ['Polar covalent bond','A covalent bond with unequal sharing of electrons, giving partial charges.','Water is polar because oxygen pulls electrons harder than hydrogen.'],
 ['Octet rule','Atoms tend to gain, lose or share electrons to have eight valence electrons.','Hydrogen is the exception; it wants two.'],
 ['Metallic bond','The attraction between metal cations and a sea of delocalized electrons.','Explains why metals conduct electricity.'],
 ['Lewis structure','A diagram that shows valence electrons as dots and bonds as lines.','A map of how atoms in a molecule share electrons.',null,1]],
 q:[['Which bond forms when electrons are transferred from one atom to another?',['Covalent','Ionic','Metallic','Hydrogen'],1,'Transfer of electrons makes ions that attract each other: an ionic bond.'],
 ['Which compound is held together by covalent bonds?',['NaCl','H₂O','KBr','MgO'],1,'Water is formed by nonmetals sharing electrons.'],
 ['A large electronegativity difference between two atoms usually produces:',['A nonpolar bond','An ionic bond','A metallic bond','No bond'],1,'When one atom pulls electrons much harder, they end up transferred.']]},
{k:'chemistry',re:/stoichiom|\bmoles?\b|molar|limiting|avogadro/i,mod:'Quantities',desc:'Counting atoms and molecules with the mole and predicting amounts in reactions.',
 t:[['Mole','The amount of substance that contains 6.022×10²³ particles.','A chemist’s “dozen” for counting atoms.'],
 ['Avogadro’s number','6.022×10²³, the number of particles in one mole.','Links atoms to grams.'],
 ['Molar mass','The mass in grams of one mole of a substance (g/mol).','Add up atomic masses; water is about 18 g/mol.'],
 ['Stoichiometry','Using balanced equations to calculate amounts of reactants and products.','The math of recipes for reactions.'],
 ['Mole ratio','The ratio of moles of two substances from the coefficients of a balanced equation.','In 2H₂ + O₂ → 2H₂O, H₂ to O₂ is 2:1.'],
 ['Limiting reactant','The reactant that runs out first and limits how much product forms.','Like running out of bread when you have plenty of cheese.'],
 ['Theoretical yield','The maximum amount of product predicted from the limiting reactant.','What you would get if everything went perfectly.'],
 ['Percent yield','Actual yield divided by theoretical yield, times 100.','Tells you how efficient the experiment was.',null,1]],
 q:[['How many particles are in one mole?',['6.022×10²³','6.022×10²²','3.0×10⁸','1000'],0,'Avogadro’s number is 6.022×10²³.'],
 ['In 2H₂ + O₂ → 2H₂O, how many moles of H₂O form from 1 mole of O₂?',['1','2','3','0.5'],1,'The coefficients give a 1:2 ratio of O₂ to H₂O.'],
 ['The limiting reactant is the one that:',['Is present in the largest amount','Is used up first','Is a catalyst','Is a product'],1,'When it runs out, the reaction stops.']]},
{k:'chemistry',re:/\bacids?\b|\bbases\b|\bph\b|titration|buffer/i,mod:'Reactions',desc:'Acids, bases, the pH scale and neutralization.',
 t:[['Acid','A substance that donates a hydrogen ion (H⁺) in solution (Brønsted–Lowry).','Tastes sour, turns litmus red.'],
 ['Base','A substance that accepts a hydrogen ion (H⁺), or releases OH⁻ in water.','Feels slippery, turns litmus blue.'],
 ['pH','A scale from 0 to 14 measuring H⁺ concentration; below 7 acidic, above 7 basic.','Each step is a tenfold change.'],
 ['Neutralization','The reaction of an acid and a base to form water and a salt.','HCl + NaOH → NaCl + H₂O.'],
 ['Strong acid','An acid that dissociates completely in water.','HCl is strong; acetic acid is weak.'],
 ['Conjugate acid-base pair','Two species that differ by one H⁺.','NH₄⁺ is the conjugate acid of NH₃.',null,1],
 ['Buffer','A solution that resists changes in pH when small amounts of acid or base are added.','Your blood contains buffers.',null,1],
 ['Titration','A lab method that finds an unknown concentration by adding a solution of known concentration until neutralized.','The endpoint shows with an indicator.']],
 q:[['A solution with pH 3 is:',['Basic','Neutral','Acidic','A buffer'],2,'pH below 7 is acidic.'],
 ['Compared with pH 5, a solution with pH 3 has:',['10 times more H⁺','100 times more H⁺','2 times more H⁺','less H⁺'],1,'Each pH unit is a tenfold change, so two units is 100 times.'],
 ['A Brønsted–Lowry acid is a:',['Proton donor','Proton acceptor','Electron donor','Water producer only'],0,'Acids donate H⁺.']]},
{k:'chemistry',re:/atomic structure|\batoms?\b|isotope|subatomic|bohr/i,mod:'Atoms',desc:'What atoms are made of and how isotopes and ions differ.',
 t:[['Proton','A positively charged particle in the nucleus; its count is the atomic number.','Changing the protons changes the element.'],
 ['Neutron','A neutral particle in the nucleus that adds mass.','Different neutron counts make isotopes.'],
 ['Electron','A negatively charged particle that occupies space around the nucleus.','Electrons are involved in bonding.'],
 ['Atomic number','The number of protons in an atom’s nucleus.','It defines the element.'],
 ['Mass number','The total number of protons and neutrons in a nucleus.','Carbon-14 has mass number 14.'],
 ['Isotope','Atoms of the same element with different numbers of neutrons.','Carbon-12 and carbon-14.'],
 ['Ion','An atom or molecule with a net charge from gaining or losing electrons.','Losing electrons gives a cation (+).'],
 ['Electron shell','An energy level where electrons are likely to be found around the nucleus.','Inner shells fill first.',null,1]],
 q:[['The atomic number is the number of:',['Neutrons','Protons','Electrons plus neutrons','Shells'],1,'Protons define the element.'],
 ['Isotopes of an element differ in their number of:',['Protons','Electrons only','Neutrons','Shells'],2,'Same protons, different neutrons.'],
 ['An atom that loses an electron becomes:',['A negative ion','A positive ion','An isotope','A new element'],1,'Losing a negative charge leaves a net positive charge.']]},
{k:'chemistry',re:/periodic|trends|electron config|ionization/i,mod:'Atoms',desc:'How the periodic table is organized and the trends across it.',
 t:[['Group','A vertical column of the periodic table; elements share valence electrons and similar behavior.','Alkali metals are group 1.'],
 ['Period','A horizontal row of the periodic table.','The period number is the highest occupied energy level.'],
 ['Electron configuration','The arrangement of electrons in an atom’s orbitals.','Example: 1s² 2s² 2p⁶ for neon.'],
 ['Atomic radius','The size of an atom; decreases across a period and increases down a group.','More protons pull electrons closer across a period.'],
 ['Ionization energy','The energy needed to remove an electron from an atom.','Increases across a period.'],
 ['Electronegativity','An atom’s tendency to attract electrons in a bond.','Fluorine is the highest.'],
 ['Noble gas','An element in group 18 with a full valence shell that rarely reacts.','Helium, neon, argon.'],
 ['Alkali metal','A very reactive group 1 metal with one valence electron.','Sodium reacts violently with water.',null,1]],
 q:[['Across a period (left to right), atomic radius generally:',['Increases','Decreases','Stays the same','Doubles'],1,'More protons pull the electron cloud inward.'],
 ['Which group contains the noble gases?',['1','17','18','2'],2,'Group 18 has full valence shells.'],
 ['Ionization energy generally ___ across a period.',['Increases','Decreases','Stays constant','Is zero'],0,'Atoms hold electrons more tightly toward the right.']]},
{k:'physics',re:/newton|\bforces?\b|inertia|friction/i,mod:'Mechanics',desc:'How forces cause motion, described by Newton’s three laws.',
 t:[['Force','A push or pull that can change an object’s motion, measured in newtons.','Has size and direction.'],
 ['Net force','The overall force on an object after adding all forces together.','Zero net force means no change in motion.'],
 ['Inertia','An object’s tendency to resist changes in its motion.','Mass measures inertia; this is Newton’s first law.'],
 ['Mass','The amount of matter in an object, in kilograms.','Mass stays the same everywhere; weight does not.'],
 ['Acceleration','The rate of change of velocity.','By Newton’s second law, a = F/m.'],
 ['Newton’s second law','The net force on an object equals mass times acceleration (F = ma).','The bigger the mass, the more force needed for the same acceleration.'],
 ['Action-reaction pair','Two forces of equal size and opposite direction that act on different objects (third law).','A rocket pushes gas down; the gas pushes the rocket up.'],
 ['Friction','A force that resists the sliding of two surfaces in contact.','Opposes motion.']],
 q:[['A 2 kg object has a net force of 10 N. Its acceleration is:',['5 m/s²','20 m/s²','0.2 m/s²','12 m/s²'],0,'a = F/m = 10/2 = 5 m/s².'],
 ['Newton’s first law says an object with zero net force:',['Always stops','Stays at rest or keeps a constant velocity','Accelerates','Loses mass'],1,'Without a net force, motion does not change.'],
 ['Action-reaction forces act on:',['The same object','Different objects','No objects','Only moving objects'],1,'Because they act on different objects, they do not cancel.']]},
{k:'physics',re:/\benergy\b|\bwork\b|kinetic|potential energy|conservation of/i,mod:'Energy',desc:'Work, energy and how energy is conserved.',
 t:[['Work','Energy transferred when a force moves an object; W = F × d in the direction of motion.','No movement means no work.'],
 ['Joule','The unit of energy and work (1 N·m).','Lifting an apple 1 m takes about 1 joule.'],
 ['Kinetic energy','The energy of motion, KE = ½mv².','Doubling speed quadruples the kinetic energy.'],
 ['Potential energy','Stored energy due to position, such as gravitational PE = mgh.','A ball held high has more.'],
 ['Conservation of energy','Energy cannot be created or destroyed, only changed from one form to another.','The sum stays constant in a closed system.'],
 ['Power','The rate of doing work or transferring energy, in watts (J/s).','A stronger engine does the same work faster.'],
 ['Mechanical energy','The sum of an object’s kinetic and potential energy.','Constant if there is no friction.',null,1],
 ['Efficiency','The fraction of input energy that becomes useful output energy.','Always less than 100% in real machines.',null,1]],
 q:[['If speed doubles, kinetic energy:',['Doubles','Quadruples','Halves','Stays the same'],1,'KE depends on v².'],
 ['The SI unit of energy is the:',['Watt','Newton','Joule','Pascal'],2,'One joule is one newton-meter.'],
 ['Power is:',['Force times time','Work divided by time','Energy times time','Mass times speed'],1,'P = W/t, measured in watts.']]},
{k:'physics',re:/\bwaves?\b|frequency|wavelength|amplitude/i,mod:'Waves',desc:'Properties of waves: wavelength, frequency, amplitude and speed.',
 t:[['Wavelength','The distance between two matching points on consecutive waves, such as crest to crest.','Symbol λ.'],
 ['Frequency','The number of waves that pass a point each second, in hertz (Hz).','Higher frequency means a higher pitch for sound.'],
 ['Amplitude','The maximum displacement of a wave from its rest position.','Bigger amplitude means more energy (louder or brighter).'],
 ['Period','The time for one complete wave to pass; T = 1/f.','If f = 2 Hz, T = 0.5 s.'],
 ['Wave speed','How fast a wave travels: v = f × λ.','Frequency times wavelength.'],
 ['Transverse wave','A wave whose particles move perpendicular to the direction of travel.','Light and water waves.'],
 ['Longitudinal wave','A wave whose particles move parallel to the direction of travel.','Sound, with compressions and rarefactions.']],
 q:[['A wave has frequency 5 Hz and wavelength 2 m. Its speed is:',['10 m/s','2.5 m/s','7 m/s','0.4 m/s'],0,'v = fλ = 5 × 2 = 10 m/s.'],
 ['Sound is a:',['Transverse wave','Longitudinal wave','Light wave','Static field'],1,'Air particles move back and forth along the direction of travel.'],
 ['The period of a 4 Hz wave is:',['4 s','0.25 s','2 s','0.5 s'],1,'T = 1/f = 0.25 s.']]},
{k:'history',re:/french revolution|bastille|reign of terror|jacobin|robespierre|estates.general/i,mod:'Revolutions',desc:'The upheaval in France from 1789 that ended the monarchy and spread ideas of liberty and equality.',
 t:[['Ancien Régime','The old political and social order in France before 1789, ruled by the king with privileges for nobles and clergy.','French for “old regime”.'],
 ['Estates-General','The French assembly of the three estates (clergy, nobility, commoners) called in 1789.','The first meeting in 175 years; it sparked the revolution.'],
 ['Third Estate','The commoners of France, about 97% of the population, who paid most taxes.','Demanded a voice equal to their numbers.'],
 ['National Assembly','The body formed in 1789 by the Third Estate to write a constitution.','Took the Tennis Court Oath.'],
 ['Bastille','A Paris prison fortress stormed on July 14, 1789, a symbol of royal tyranny.','France’s national day is July 14.'],
 ['Declaration of the Rights of Man and of the Citizen','The 1789 document stating that all men are born free and equal in rights.','Influenced by Enlightenment ideas.'],
 ['Reign of Terror','The period (1793–1794) of mass executions under the Committee of Public Safety.','Led by Robespierre; thousands guillotined.'],
 ['Jacobin','A radical political club that dominated the republic during the Terror.','Associated with Robespierre.',null,1]],
 q:[['Which group made up the Third Estate?',['Clergy','Nobles','Commoners','The royal family'],2,'The Third Estate was everyone who was not clergy or nobility.'],
 ['The storming of the Bastille happened in:',['1776','1789','1799','1815'],1,'July 14, 1789 marked the start of the revolution.'],
 ['The Reign of Terror was led by:',['The Committee of Public Safety','The Estates-General','Napoleon','Louis XVI'],0,'Robespierre and the Committee of Public Safety used the guillotine against perceived enemies.']]},
{k:'history',re:/american revolution|revolutionary war|declaration of independence|continental congress/i,mod:'Revolutions',desc:'The colonial struggle for independence from Britain, 1765–1783.',
 t:[['Taxation without representation','The colonists’ complaint that Britain taxed them though they had no elected voice in Parliament.','A rallying cry before the war.'],
 ['Stamp Act','A 1765 British law taxing printed materials in the colonies.','Provoked widespread protest.'],
 ['Boston Tea Party','The 1773 protest where colonists dumped British tea into Boston Harbor.','Britain responded with the Intolerable Acts.'],
 ['Continental Congress','The assembly of colonial delegates that coordinated resistance and later governed during the war.','Met first in 1774.'],
 ['Declaration of Independence','The 1776 document announcing the colonies’ separation from Britain, mainly written by Thomas Jefferson.','Argues for natural rights.'],
 ['Patriot','A colonist who supported independence.','Opposite of a Loyalist.'],
 ['Loyalist','A colonist who remained loyal to Britain.','Also called Tories.'],
 ['Treaty of Paris (1783)','The agreement ending the war in which Britain recognized American independence.','Set the boundaries of the new nation.']],
 q:[['The Declaration of Independence was adopted in:',['1773','1776','1783','1787'],1,'The Continental Congress adopted it on July 4, 1776.'],
 ['“No taxation without representation” means:',['Colonists wanted lower prices','Colonists wanted a say in the government that taxed them','Colonists refused all laws','Britain wanted more colonies'],1,'They objected to taxes imposed by a Parliament in which they had no elected members.'],
 ['Which treaty ended the Revolutionary War?',['Treaty of Versailles','Treaty of Paris','Treaty of Ghent','Treaty of Utrecht'],1,'The 1783 Treaty of Paris recognized U.S. independence.']]},
{k:'history',re:/world war (i|1|one)\b|\bwwi\b|great war|treaty of versailles|trench warfare/i,mod:'20th century',desc:'The global conflict of 1914–1918 and its consequences.',
 t:[['Militarism','The build-up of armed forces and the belief that military strength is important.','One of the long-term causes of WWI.'],
 ['Alliance system','Agreements among nations to defend one another, which pulled many countries into the war.','Triple Entente vs. Triple Alliance.'],
 ['Nationalism','Strong pride in or loyalty to one’s nation or ethnic group.','Fueled tensions in the Balkans.'],
 ['Trench warfare','Fighting from deep ditches, leading to long stalemates on the Western Front.','Machine guns made attacks deadly.'],
 ['Central Powers','The alliance of Germany, Austria-Hungary, the Ottoman Empire and Bulgaria.','The opponents of the Allies.'],
 ['Armistice','An agreement to stop fighting; WWI ended with one on November 11, 1918.','A ceasefire, not a peace treaty.'],
 ['Treaty of Versailles','The 1919 peace treaty that ended the war with Germany and required it to accept blame and pay reparations.','Many historians link its harshness to later instability.'],
 ['Zimmermann Telegram','A 1917 German message proposing an alliance with Mexico, which helped push the U.S. into the war.','Intercepted by British intelligence.',null,1]],
 q:[['Which event sparked World War I in 1914?',['Invasion of Poland','Assassination of Archduke Franz Ferdinand','Sinking of the Maine','The Russian Revolution'],1,'His assassination in Sarajevo set off the alliance chain.'],
 ['The Treaty of Versailles was signed in:',['1914','1919','1925','1939'],1,'It was signed in June 1919.'],
 ['Trench warfare resulted in:',['Fast victories','Long stalemates','Peace talks','Naval battles only'],1,'Defensive weapons made advances slow and costly.']]},
{k:'history',re:/world war (ii|2|two)\b|\bwwii\b|holocaust|d-day|axis powers/i,mod:'20th century',desc:'The global conflict of 1939–1945.',
 t:[['Appeasement','The policy of giving in to an aggressor’s demands to avoid war.','Britain and France tried it with Hitler at Munich in 1938.'],
 ['Blitzkrieg','“Lightning war”: fast attacks using tanks, aircraft and infantry together.','Used to conquer Poland and France quickly.'],
 ['Axis Powers','The alliance of Germany, Italy and Japan.','Opposed by the Allies.'],
 ['Allied Powers','The alliance including Britain, the Soviet Union, the United States and China.','Defeated the Axis.'],
 ['Holocaust','The Nazi regime’s systematic persecution and murder of six million Jews and millions of others.','A genocide carried out 1941–1945.'],
 ['Lend-Lease Act','A 1941 U.S. law allowing aid to Allied countries before the U.S. entered the war.','Made America the “arsenal of democracy”.'],
 ['D-Day','The June 6, 1944 Allied invasion of Normandy to open a Western Front.','The largest amphibious invasion in history.'],
 ['Manhattan Project','The secret U.S. program that developed the first atomic bombs.','Led to the bombing of Hiroshima and Nagasaki in 1945.',null,1]],
 q:[['World War II in Europe began in 1939 when Germany invaded:',['France','Poland','Russia','Austria'],1,'Britain and France declared war after the invasion of Poland.'],
 ['Which attack brought the U.S. into the war?',['D-Day','Pearl Harbor','The Blitz','Midway'],1,'Japan attacked Pearl Harbor on December 7, 1941.'],
 ['Appeasement means:',['Fighting early','Giving in to demands to avoid war','Building alliances','Naval blockade'],1,'It failed to stop Hitler.']]},
{k:'history',re:/industrial revolution|factory system|urbanization|industrialization/i,mod:'Economic change',desc:'The shift from hand production to machines and factories, beginning in Britain in the 1700s.',
 t:[['Industrialization','The shift from farming and handmade goods to machine-based factory production.','Began in Britain, then spread.'],
 ['Factory system','Producing goods in large buildings with machines and many workers.','Replaced work at home.'],
 ['Cottage industry','Goods made by hand in workers’ homes.','What the factory system displaced.'],
 ['Urbanization','The growth of cities as people move from the countryside for work.','Led to crowding and poor sanitation.'],
 ['Steam engine','An engine powered by steam that drove machines, trains and ships.','James Watt improved it.'],
 ['Capitalism','An economic system with private ownership and profit-driven markets.','Adam Smith defended it.'],
 ['Labor union','An organization of workers formed to win better pay and conditions.','Grew in response to harsh factory work.']],
 q:[['The Industrial Revolution began in:',['France','Great Britain','The United States','Germany'],1,'Britain had coal, capital, colonies and inventions.'],
 ['Urbanization means:',['Farming growth','The growth of cities','Fewer factories','Rural settlement'],1,'People moved to cities for factory jobs.'],
 ['Labor unions formed to:',['Increase taxes','Improve wages and conditions','Own factories','End trade'],1,'Workers joined together to bargain.']]},
{k:'history',re:/cold war|containment|iron curtain|truman doctrine|cuban missile/i,mod:'20th century',desc:'The rivalry between the United States and the Soviet Union, c. 1947–1991.',
 t:[['Containment','The U.S. policy of stopping the spread of communism.','Guided much of American foreign policy.'],
 ['Iron Curtain','The dividing line between Soviet-controlled Eastern Europe and the democratic West.','Term popularized by Churchill.'],
 ['Truman Doctrine','The 1947 U.S. promise to support countries resisting communism.','Began with aid to Greece and Turkey.'],
 ['Marshall Plan','U.S. economic aid to rebuild Western Europe after WWII.','Meant to stop communism from gaining ground.'],
 ['NATO','The North Atlantic Treaty Organization, a 1949 Western military alliance.','The Soviet counterpart was the Warsaw Pact.'],
 ['Arms race','The competition between nations to build more and better weapons.','Included nuclear weapons.'],
 ['Proxy war','A war in which major powers support opposing sides without fighting each other directly.','Korea and Vietnam.'],
 ['Détente','A period of eased tensions between the superpowers in the 1970s.','Included arms control talks.',null,1]],
 q:[['Containment aimed to:',['Spread democracy by force','Stop the spread of communism','End NATO','Expand trade with the USSR'],1,'The goal was to keep communism within its existing borders.'],
 ['The Marshall Plan provided:',['Military bases','Economic aid for rebuilding Europe','Nuclear weapons','Soviet loans'],1,'It helped rebuild Western Europe’s economies.'],
 ['A proxy war is fought:',['Directly by the superpowers','By other countries supported by the superpowers','Only at sea','Only in space'],1,'The superpowers avoided direct conflict.']]},
{k:'english',re:/figurative|simile|metaphor|literary device|personification|symbolism|imagery/i,mod:'Literary devices',desc:'Language that goes beyond literal meaning to create effect.',
 t:[['Figurative language','Words used in a non-literal way to create an effect or image.','Includes simile, metaphor and more.'],
 ['Simile','A comparison using “like” or “as”.','“Her smile was as bright as the sun.”'],
 ['Metaphor','A direct comparison stating one thing is another.','“Time is a thief.”'],
 ['Personification','Giving human qualities to non-human things.','“The wind whispered.”'],
 ['Hyperbole','Deliberate exaggeration for effect.','“I’ve told you a million times.”'],
 ['Imagery','Descriptive language that appeals to the senses.','Sight, sound, smell, taste, touch.'],
 ['Symbolism','Using an object or image to represent a larger idea.','A dove stands for peace.'],
 ['Irony','A contrast between expectation and reality.','A fire station burns down.',null,1]],
 q:[['“The classroom was a zoo” is an example of:',['Simile','Metaphor','Hyperbole','Alliteration'],1,'It states one thing is another without “like” or “as”.'],
 ['“The sun smiled down on us” is:',['Personification','Simile','Irony','Imagery only'],0,'A non-human thing is given a human action.'],
 ['“I’m so hungry I could eat a horse” is:',['Metaphor','Hyperbole','Symbolism','Simile'],1,'It is an exaggeration for effect.']]},
{k:'english',re:/rhetoric|ethos|pathos|logos|argument|persuas|thesis|\bclaims?\b/i,mod:'Writing',desc:'How to build and judge an argument.',
 t:[['Thesis statement','A sentence that states the main claim of an essay.','Usually at the end of the introduction.'],
 ['Claim','A statement that something is true, which needs support.','The thing you are trying to prove.'],
 ['Evidence','Facts, examples or quotations that support a claim.','Always explain how it supports your point.'],
 ['Counterargument','An opposing viewpoint that a writer acknowledges.','Answering it makes your argument stronger.'],
 ['Rebuttal','The writer’s response that shows why a counterargument is weak.','“Some argue X, but Y.”'],
 ['Ethos','An appeal to credibility or character.','A doctor citing medical experience.'],
 ['Pathos','An appeal to emotion.','A charity ad showing a hungry child.'],
 ['Logos','An appeal to logic and reason.','Statistics and clear reasoning.']],
 q:[['An appeal to the audience’s emotions is called:',['Ethos','Pathos','Logos','Thesis'],1,'Pathos aims at feelings.'],
 ['A thesis statement:',['Lists every fact','States the main claim','Is a question','Ends the essay'],1,'It tells the reader what you will argue.'],
 ['Citing expert credentials is an appeal to:',['Pathos','Logos','Ethos','Irony'],2,'Ethos builds trust in the speaker.']]},
{k:'english',re:/\bplot\b|\btheme\b|characters?\b|narrat|point of view|\bsetting\b|short story|\bnovels?\b/i,mod:'Reading',desc:'The building blocks of stories and how to analyze them.',
 t:[['Protagonist','The main character of a story.','Usually faces the central conflict.'],
 ['Antagonist','A character or force that opposes the protagonist.','Not always a villain; could be nature.'],
 ['Conflict','The central struggle in a story, internal or external.','Drives the plot.'],
 ['Climax','The turning point or moment of highest tension.','Where the conflict peaks.'],
 ['Theme','The underlying message or idea about life that a story explores.','A theme is a statement, not a topic.'],
 ['Point of view','The perspective from which a story is told (first, second or third person).','First person uses “I”.'],
 ['Foreshadowing','Hints that suggest what will happen later.','A storm gathering before a tragedy.'],
 ['Characterization','How an author reveals a character through actions, speech, thoughts and description.','Show, don’t tell.',null,1]],
 q:[['The climax of a story is:',['The first scene','The point of highest tension','The ending summary','The setting'],1,'It is the turning point of the conflict.'],
 ['Which best states a theme?',['A boy runs away','Courage means acting despite fear','The story is set in Spain','The narrator is nervous'],1,'A theme is a message that applies beyond the story.'],
 ['A story told with the pronoun “I” uses:',['First-person point of view','Second person','Third-person omniscient','No narrator'],0,'First person comes from a character’s own perspective.']]},
{k:'math',re:/factor/i,mod:'Algebra',desc:'',t:[['Factor','A number or expression that divides another exactly.','3 and 4 are factors of 12.'],['Greatest common factor','The largest factor shared by all terms.','Pull it out first.'],['Trinomial','A polynomial with three terms.','x² + 5x + 6'],['Difference of squares','A pattern a² − b² = (a − b)(a + b).','x² − 9 = (x − 3)(x + 3)'],['Zero product property','If a product is zero, at least one factor is zero.','Why factoring solves equations.']]},
{k:'math',re:/quadratic|completing|polynomial/i,mod:'Algebra',desc:'',t:[['Quadratic equation','An equation that can be written ax² + bx + c = 0.','Graphs as a parabola.'],['Parabola','The U-shaped graph of a quadratic function.','Opens up if a > 0.'],['Vertex','The highest or lowest point of a parabola.','At x = −b/2a.'],['Root (zero)','A value of x that makes the function equal zero.','Where the graph crosses the x-axis.'],['Discriminant','The expression b² − 4ac, which shows how many real roots exist.','Positive: two; zero: one; negative: none.'],['Axis of symmetry','The vertical line through the vertex that mirrors the parabola.','x = −b/2a']]},
{k:'math',re:/\blogs?\b|logarithm|\bln\b/i,mod:'Algebra',desc:'',t:[['Logarithm','The exponent needed to produce a number: log_b(x) = y means b^y = x.','The inverse of an exponential.'],['Base','The number being raised to a power (or the base of the log).','log₂(8) = 3 because 2³ = 8.'],['Natural logarithm','The logarithm with base e (≈ 2.718), written ln.','ln(e²) = 2.'],['Product rule','log(xy) = log x + log y.','Multiplying inside becomes adding outside.'],['Inverse function','A function that undoes another.','Logs and exponentials undo each other.']]},
{k:'math',re:/exponential|growth|decay|compound/i,mod:'Algebra',desc:'',t:[['Exponential function','A function where the variable is in the exponent, such as y = a·bˣ.','Grows or shrinks by a constant factor.'],['Growth factor','The base b when b > 1.','Each step multiplies by b.'],['Decay factor','The base b when 0 < b < 1.','Each step multiplies by a fraction.'],['Initial value','The value a when x = 0.','Where the graph crosses the y-axis.'],['Half-life','The time for a quantity to fall to half its value.','Used for radioactive decay.']]},
{k:'math',re:/exponent|\bpowers?\b|radical/i,mod:'Algebra',desc:'',t:[['Exponent','A number that tells how many times to multiply the base by itself.','In x³, 3 is the exponent.'],['Base','The number that is multiplied repeatedly.','In 2⁵, the base is 2.'],['Radical','A root symbol such as √ that asks for a root.','√9 = 3'],['Rational exponent','An exponent that is a fraction; a^(1/n) is the nth root.','x^(1/2) = √x'],['Negative exponent','a^(−n) = 1/aⁿ.','Flips the base to the denominator.']]},
{k:'math',re:/trig|unit circle|\bsine\b|cosine|\bangles?\b/i,mod:'Trigonometry',desc:'',t:[['Sine','Opposite over hypotenuse in a right triangle.','SOH of SOH-CAH-TOA.'],['Cosine','Adjacent over hypotenuse.','CAH.'],['Tangent','Opposite over adjacent.','TOA.'],['Radian','An angle measure where 2π radians equal a full circle.','180° = π radians.'],['Unit circle','A circle of radius 1 used to define trig functions for any angle.','Coordinates are (cos θ, sin θ).'],['Hypotenuse','The longest side of a right triangle, opposite the right angle.','Used in the Pythagorean theorem.']]},
{k:'math',re:/limit/i,mod:'Calculus',desc:'',t:[['Limit','The value a function approaches as the input approaches a point.','The function does not need to equal it there.'],['One-sided limit','A limit approached from only the left or only the right.','Must agree for the limit to exist.'],['Continuity','A function is continuous at a point if the limit exists and equals the function value.','No holes, jumps or breaks.'],['Indeterminate form','An expression such as 0/0 that needs more work to find the limit.','Try factoring.'],['Asymptote','A line a graph approaches but does not reach.','Limits at infinity find horizontal ones.']]},
{k:'math',re:/difference quotient|derivative|slope|rate of change/i,mod:'Calculus',desc:'',t:[['Derivative','The instantaneous rate of change of a function.','The slope of the tangent line.'],['Difference quotient','[f(x+h) − f(x)]/h, the average rate of change over a small interval.','The limit as h→0 is the derivative.'],['Secant line','A line through two points on a curve.','Its slope is an average rate of change.'],['Tangent line','A line that touches a curve at one point with the same slope.','Slope = derivative.'],['Rate of change','How fast one quantity changes compared with another.','Speed is the rate of change of distance.']]},
{k:'math',re:/domain|\brange\b|function notation|evaluating functions/i,mod:'Functions',desc:'',t:[['Function','A rule that gives exactly one output for each input.','Passes the vertical line test.'],['Domain','The set of all allowed inputs.','Exclude divide-by-zero and negative roots.'],['Range','The set of all possible outputs.','What the graph covers vertically.'],['Independent variable','The input variable, usually x.','You choose it.'],['Dependent variable','The output variable, usually y.','It depends on x.']]},
{k:'math',re:/system|simultaneous/i,mod:'Algebra',desc:'',t:[['System of equations','Two or more equations solved together.','Solutions satisfy all of them.'],['Substitution','Solving one equation for a variable and plugging it into the other.','Good when a variable is already isolated.'],['Elimination','Adding or subtracting equations to cancel a variable.','Good when coefficients line up.'],['Consistent system','A system with at least one solution.','The lines meet.'],['Inconsistent system','A system with no solution.','Parallel lines.']]}
].concat((typeof window!=='undefined'&&window.KB_EXTRA)||[]); /* second set of entries lives in catalog/kb-vocabulary.js */
/* Generated math practice from catalog/qlib-math.js. Built here, not next to QLIB, because kbFor() already needs the calculus entries while saved plans load. */
const MATH_EXTRA=(()=>{try{return window.QLIB_EXTRA({gcd,fr,ri,sn}).map(c=>Object.assign(c,{info:c.info||null}))}catch(e){return[]}})();
/* One closer set per algebra skill (catalog/focus-math.js), used by the '~name' rows of FOCUS. */
const FOCUS_MATH=[window.QLIB_FOCUS,window.QLIB_FOCUS_CHEM].flatMap(f=>{try{return f({gcd,fr,ri,sn})}catch(e){return[]}});
/* Defined before saved plans load, because loading looks up the material of every topic (materialOf). */
const QLIB=[
{re:/factor/,drill:[
 (r,L)=>{const p=ri(r,1,L),q=ri(r,1,L);return{q:'Factor x^2 + '+(p+q)+'x + '+(p*q)+'. Write it as (x+_)(x+_).',ans:'(x+'+p+')(x+'+q+')',alts:['(x+'+q+')(x+'+p+')']}},
 (r,L)=>{const n=ri(r,2,L);return{q:'Factor x^2 - '+(n*n)+'.',ans:'(x-'+n+')(x+'+n+')',alts:['(x+'+n+')(x-'+n+')']}},
 (r,L)=>{const g=ri(r,2,L);let p,q,t=0;do{p=ri(r,2,5);q=ri(r,2,5)}while(gcd(p,q)!==1&&++t<50);if(gcd(p,q)!==1){p=2;q=3}return{q:'What is the greatest common factor of '+(g*p)+' and '+(g*q)+'?',ans:String(g)}},
 (r,L)=>{const p=ri(r,1,L),q=ri(r,1,L);return{q:'Solve x^2 + '+(p+q)+'x + '+(p*q)+' = 0. Give the smaller solution.',ans:String(-Math.max(p,q))}}],
 word:[(r,L)=>{const p=ri(r,1,L),q=ri(r,1,L);return{q:'A rectangle has area x^2 + '+(p+q)+'x + '+(p*q)+' and width x + '+p+'. What expression gives its length?',ans:'x+'+q,alts:['q+x'.replace('q',q)]}},
  (r,L)=>{const p=ri(r,1,L),q=ri(r,1,L),k=ri(r,2,8);return{q:'A patio has area x^2 + '+(p+q)+'x + '+(p*q)+' square feet and one side x + '+p+' feet. If x = '+k+', how long is the other side (feet)?',ans:String(k+q)}}]},
{re:/\blogs?\b|logarithm|\bln\b/,drill:[
 (r,L)=>{const b=ri(r,2,5),k=ri(r,2,4);return{q:'Evaluate log_'+b+'('+Math.pow(b,k)+').',ans:String(k)}},
 (r,L)=>{const k=ri(r,2,L);return{q:'Evaluate ln(e^'+k+').',ans:String(k)}},
 (r,L)=>{const b=ri(r,2,5),k=ri(r,2,4);return{q:'If log_'+b+'(x) = '+k+', find x.',ans:String(Math.pow(b,k))}},
 (r,L)=>{const b=ri(r,2,5),m=ri(r,1,4),n=ri(r,1,4);return{q:'Evaluate log_'+b+'('+b+'^'+m+') + log_'+b+'('+b+'^'+n+').',ans:String(m+n)}}],
 word:[(r,L)=>{const k=ri(r,3,7);return{q:'An investment doubles every year. After how many years does $1 become $'+Math.pow(2,k)+'?',ans:String(k)}},
  (r,L)=>{const k=ri(r,2,5);return{q:'A culture triples every day. How many days until 1 bacterium becomes '+Math.pow(3,k)+'?',ans:String(k)}}]},
{re:/exponential|growth|decay|compound/,drill:[
 (r,L)=>{const a=ri(r,1,5),b=ri(r,2,3),k=ri(r,2,4);return{q:'If f(x) = '+a+' * '+b+'^x, find f('+k+').',ans:String(a*Math.pow(b,k))}},
 (r,L)=>{return{q:'If f(x) = 2^x, find f(-1). Give a fraction.',ans:'1/2'}},
 (r,L)=>{const k=ri(r,2,4),m=ri(r,1,6);return{q:'If f(x) = '+(m*Math.pow(2,k))+' * (1/2)^x, find f('+k+').',ans:String(m)}},
 (r,L)=>{const a=ri(r,2,L),b=ri(r,2,4);return{q:'If f(x) = '+a+' * '+b+'^x, find f(0).',ans:String(a)}}],
 word:[(r,L)=>{const k=ri(r,2,5),m=ri(r,1,5);return{q:'A substance has '+(m*Math.pow(2,k))+' grams and halves every hour. How many grams remain after '+k+' hours?',ans:String(m)}},
  (r,L)=>{const p=ri(r,2,L),k=ri(r,2,5);return{q:'A population of '+p+' doubles every year. How large is it after '+k+' years?',ans:String(p*Math.pow(2,k))}}]},
{re:/exponent|power|radical/,drill:[
 (r,L)=>{const a=ri(r,2,L),b=ri(r,2,L);return{q:'Simplify x^'+a+' * x^'+b+'. Write as x^n.',ans:'x^'+(a+b)}},
 (r,L)=>{const a=ri(r,2,5),b=ri(r,2,5);return{q:'Simplify (x^'+a+')^'+b+'. Write as x^n.',ans:'x^'+(a*b)}},
 (r,L)=>{const b=ri(r,1,5),d=ri(r,1,L),a=b+d;return{q:'Simplify x^'+a+' / x^'+b+'.',ans:d===1?'x':'x^'+d,alts:d===1?['x^1']:[]}},
 (r,L)=>{const b=ri(r,2,Math.min(L,6)),e=ri(r,2,4);return{q:'Evaluate '+b+'^'+e+'.',ans:String(Math.pow(b,e))}},
 (r,L)=>{return{q:'Write sqrt(x) as a power of x. What is the exponent?',ans:'1/2'}}],
 word:[(r,L)=>{const p=ri(r,2,L),k=ri(r,2,5);return{q:'A population of '+p+' bacteria doubles every hour. How many are there after '+k+' hours?',ans:String(p*Math.pow(2,k))}},
  (r,L)=>{const e=ri(r,2,6);return{q:'A cube has edge length '+e+' cm. Its volume is edge^3. What is the volume (cm^3)?',ans:String(Math.pow(e,3))}}]},
{re:/trig|unit circle|\bsine\b|cosine|\bangles?\b/,drill:[
 (r,L)=>{const rows=TRIG.filter(x=>x[0]!=='tan');const t=rows[ri(r,0,rows.length-1)];return{q:'Find '+t[0]+'('+t[1]+'°). Give an exact value such as 1/2 or sqrt(3)/2.',ans:t[2],val:t[3]}},
 (r,L)=>{const rows=TRIG.filter(x=>x[0]==='tan');const t=rows[ri(r,0,rows.length-1)];return{q:'Find tan('+t[1]+'°). Give an exact value such as 1 or sqrt(3).',ans:t[2],val:t[3]}},
 (r,L)=>{const d=[30,45,60,90,120,135,150,180][ri(r,0,7)];return{q:'Convert '+d+'° to radians. Give the coefficient of pi as a fraction (for example 1/2).',ans:fr(d,180)}},
 (r,L)=>{const d=[30,45,60][ri(r,0,2)];return{q:'Evaluate sin^2('+d+'°) + cos^2('+d+'°).',ans:'1'}}],
 word:[(r,L)=>{const h=2*ri(r,2,10);return{q:'A ladder '+h+' ft long leans on a wall and makes a 30° angle with the ground. How high up the wall does it reach (feet)? (height = length * sin 30°)',ans:String(h/2)}},
  (r,L)=>{const a=2*ri(r,1,5),b=2*ri(r,1,5);return{q:'A triangle has sides '+a+' and '+b+' with a 30° angle between them. Area = (1/2)(a)(b)sin(30°). Find the area.',ans:String(a*b/4)}}]},
{re:/domain/,drill:[
 (r,L)=>{const c=ri(r,1,L)*(L>9&&r()<.5?-1:1);return{q:'f(x) = 1/(x '+sn(c)+'). Which x-value is NOT in the domain?',ans:String(-c)}},
 (r,L)=>{const a=ri(r,1,L);return{q:'f(x) = sqrt(x - '+a+'). What is the smallest x in the domain?',ans:String(a)}},
 (r,L)=>{const a=ri(r,1,L);return{q:'f(x) = sqrt('+a+' - x). What is the largest x in the domain?',ans:String(a)}},
 (r,L)=>{const n=ri(r,2,L);return{q:'f(x) = 1/(x^2 - '+(n*n)+'). Give the positive x-value NOT in the domain.',ans:String(n)}}],
 word:[(r,L)=>{const a=ri(r,2,L);return{q:'The cost per item is C(n) = 1000/(n - '+a+'). What value of n is not allowed?',ans:String(a)}},
  (r,L)=>{const a=ri(r,1,L);return{q:'A sensor reads sqrt(t - '+a+') and cannot take the root of a negative number. What is the earliest t it can work?',ans:String(a)}}]},
{re:/limit/,drill:[
 (r,L)=>{const a=ri(r,1,5),b=ri(r,2,L),c=ri(r,1,L);return{q:'Find the limit as x approaches '+a+' of ('+b+'x + '+c+').',ans:String(b*a+c)}},
 (r,L)=>{const a=ri(r,1,L);return{q:'Find the limit as x approaches '+a+' of (x^2 - '+(a*a)+')/(x - '+a+').',ans:String(2*a)}},
 (r,L)=>{const b=ri(r,1,L);return{q:'Find the limit as x approaches 0 of (x^2 + '+b+'x)/x.',ans:String(b)}},
 (r,L)=>{const a=ri(r,1,L),c=ri(r,1,L),b=ri(r,1,L),d=ri(r,1,L);return{q:'Find the limit as x approaches infinity of ('+a+'x + '+b+')/('+c+'x + '+d+'). Give a fraction or number.',ans:fr(a,c)}}],
 word:[(r,L)=>{const a=ri(r,1,L),c=ri(r,1,L),b=ri(r,1,L),d=ri(r,1,L);return{q:'The average cost per item is C(n) = ('+a+'n + '+b+')/('+c+'n + '+d+') dollars. As n grows without bound, what does C(n) approach?',ans:fr(a,c)}},
  (r,L)=>{const a=ri(r,1,L);return{q:'A signal S(t) = (t^2 - '+(a*a)+')/(t - '+a+') has no value at t = '+a+'. What value does S(t) approach as t approaches '+a+'?',ans:String(2*a)}}]},
{re:/system|simultaneous/,drill:[
 (r,L)=>{const x=ri(r,2,L),y=ri(r,1,x-1);return{q:'x + y = '+(x+y)+' and x - y = '+(x-y)+'. Find x.',ans:String(x)}},
 (r,L)=>{const x=ri(r,2,L),y=ri(r,1,x-1);return{q:'x + y = '+(x+y)+' and x - y = '+(x-y)+'. Find y.',ans:String(y)}},
 (r,L)=>{const x=ri(r,2,L),y=ri(r,1,L);return{q:'2x + y = '+(2*x+y)+' and x - y = '+(x-y)+'. Find x.',ans:String(x)}},
 (r,L)=>{const x=ri(r,1,L);return{q:'x + y = '+(3*x)+' and y = 2x. Find x.',ans:String(x)}}],
 word:[(r,L)=>{const a=ri(r,5,12),c=ri(r,2,a-1),x=ri(r,2,10),y=ri(r,2,10);return{q:'Adult tickets cost $'+a+' and child tickets cost $'+c+'. '+(x+y)+' tickets were sold for $'+(a*x+c*y)+' total. How many adult tickets were sold?',ans:String(x)}},
  (r,L)=>{const x=ri(r,5,20),y=ri(r,1,x-1);return{q:'Two numbers have sum '+(x+y)+' and difference '+(x-y)+'. What is the larger number?',ans:String(x)}}]},
{re:/quadratic|completing|polynomial/,drill:[
 (r,L)=>{const p=ri(r,1,L),q=ri(r,1,L);return{q:'Solve x^2 - '+(p+q)+'x + '+(p*q)+' = 0. Give the larger solution.',ans:String(Math.max(p,q))}},
 (r,L)=>{const a=ri(r,1,3),b=ri(r,-L,L),c=ri(r,-5,5);return{q:'Find the discriminant b^2 - 4ac of '+a+'x^2 '+sn(b)+'x '+sn(c)+'.',ans:String(b*b-4*a*c)}},
 (r,L)=>{const a=ri(r,1,3),h=ri(r,1,L);return{q:'Find the x-coordinate of the vertex of y = '+a+'x^2 - '+(2*a*h)+'x + 1.',ans:String(h)}},
 (r,L)=>{const n=ri(r,2,L);return{q:'Solve x^2 - '+(n*n)+' = 0. Give the positive solution.',ans:String(n)}}],
 word:[(r,L)=>{const p=ri(r,1,L),q=ri(r,1,L);return{q:'Two numbers have sum '+(p+q)+' and product '+(p*q)+'. What is the larger number?',ans:String(Math.max(p,q))}},
  (r,L)=>{const w=ri(r,2,L),d=ri(r,1,5);return{q:'A rectangle is '+d+' units longer than it is wide and its area is '+(w*(w+d))+'. What is its width?',ans:String(w)}}]},
{re:/rational|fraction/,drill:[
 (r,L)=>{const b=ri(r,2,L),d=ri(r,2,L),a=ri(r,1,b-1),c=ri(r,1,d-1);return{q:'Add: '+a+'/'+b+' + '+c+'/'+d+'. Give a reduced fraction.',ans:fr(a*d+c*b,b*d)}},
 (r,L)=>{const b=ri(r,2,L),d=ri(r,2,L),a=ri(r,1,b-1),c=ri(r,1,d-1);return{q:'Multiply: ('+a+'/'+b+') * ('+c+'/'+d+'). Give a reduced fraction.',ans:fr(a*c,b*d)}},
 (r,L)=>{const n=ri(r,2,L);let p,q,t=0;do{p=ri(r,1,6);q=ri(r,2,7)}while((gcd(p,q)!==1||p===q)&&++t<50);if(gcd(p,q)!==1||p===q){p=1;q=3}return{q:'Reduce '+(n*p)+'/'+(n*q)+' to lowest terms.',ans:fr(p,q)}},
 (r,L)=>{const b=ri(r,2,L),d=ri(r,2,L),a=ri(r,1,b-1),c=ri(r,1,d-1);return{q:'Divide: ('+a+'/'+b+') / ('+c+'/'+d+'). Give a reduced fraction.',ans:fr(a*d,b*c)}}],
 word:[(r,L)=>{const n=ri(r,2,L),m=ri(r,2,8);return{q:'A recipe uses 1/'+n+' cup of sugar per batch. How many cups for '+m+' batches? Give a reduced fraction or number.',ans:fr(m,n)}},
  (r,L)=>{const b=ri(r,3,L+2),a=ri(r,1,b-2),c=ri(r,1,b-a-1);return{q:'You drink '+a+'/'+b+' of a liter in the morning and '+c+'/'+b+' of a liter at night. How many liters in total? Give a reduced fraction.',ans:fr(a+c,b)}}]},
{re:/inequal|absolute|sign chart/,drill:[
 (r,L)=>{const a=ri(r,1,L),b=ri(r,1,L);return{q:'Solve |x - '+a+'| = '+b+'. Give the larger solution.',ans:String(a+b)}},
 (r,L)=>{const a=ri(r,2,5),b=ri(r,1,L),x=ri(r,1,L);return{q:'Solve '+a+'x + '+b+' > '+(a*x+b)+'. The answer is x > what number?',ans:String(x)}},
 (r,L)=>{const n=ri(r,2,L);return{q:'How many integers x satisfy |x| < '+n+'?',ans:String(2*n-1)}},
 (r,L)=>{const a=ri(r,2,5),x=ri(r,1,L);return{q:'Solve -'+a+'x < -'+(a*x)+'. The answer is x > what number? (the sign flips)',ans:String(x)}}],
 word:[(r,L)=>{const a=ri(r,60,75),b=ri(r,2,5);return{q:'A thermostat keeps the temperature within '+b+' degrees of '+a+'. What is the highest allowed temperature?',ans:String(a+b)}},
  (r,L)=>{const p=ri(r,2,9),f=ri(r,1,5),t=ri(r,2,8),M=p*t+f+ri(r,0,p-1);return{q:'You have $'+M+'. Each ticket costs $'+p+' and there is a $'+f+' fee. What is the most tickets you can buy?',ans:String(t)}}]},
{re:/difference quotient|derivative|rate of change|slope/,drill:[
 (r,L)=>{const a=ri(r,2,L),b=ri(r,1,L);return{q:'For f(x) = '+a+'x + '+b+', simplify [f(x+h) - f(x)]/h.',ans:String(a)}},
 (r,L)=>{return{q:'For f(x) = x^2, simplify [f(x+h) - f(x)]/h. Write your answer in terms of x and h.',ans:'2x+h',alts:['h+2x']}},
 (r,L)=>{const a=ri(r,2,L);return{q:'For f(x) = '+a+'x^2, simplify [f(x+h) - f(x)]/h. Write your answer in terms of x and h.',ans:(2*a)+'x+'+a+'h',alts:[a+'h+'+(2*a)+'x']}},
 (r,L)=>{const m=ri(r,1,L),dx=ri(r,1,4),x1=ri(r,0,4),y1=ri(r,0,5);return{q:'Find the slope of the line through ('+x1+', '+y1+') and ('+(x1+dx)+', '+(y1+m*dx)+').',ans:String(m)}}],
 word:[(r,L)=>{const p=ri(r,1,4),q=p+ri(r,1,4);return{q:'A car\'s position is s(t) = t^2 feet. What is its average speed (feet per second) between t = '+p+' and t = '+q+' seconds?',ans:String(p+q)}},
  (r,L)=>{const c=ri(r,2,L),f=ri(r,10,50);return{q:'Producing n items costs C(n) = '+c+'n + '+f+' dollars. How many extra dollars does each additional item cost?',ans:String(c)}}]},
{re:/summation|riemann|sigma|series|binomial/,drill:[
 (r,L)=>{const n=ri(r,3,L+1);return{q:'Evaluate the sum of i for i = 1 to '+n+'.',ans:String(n*(n+1)/2)}},
 (r,L)=>{const c=ri(r,2,L),n=ri(r,3,L);return{q:'Evaluate the sum of '+c+' for i = 1 to '+n+'.',ans:String(c*n)}},
 (r,L)=>{const n=ri(r,2,6);return{q:'Evaluate the sum of i^2 for i = 1 to '+n+'.',ans:String(n*(n+1)*(2*n+1)/6)}},
 (r,L)=>{const N=ri(r,2,6),w=ri(r,1,4),a=ri(r,0,3);return{q:'The interval ['+a+', '+(a+N*w)+'] is split into '+N+' equal subintervals. What is the width of each rectangle in a Riemann sum?',ans:String(w)}}],
 word:[(r,L)=>{const n=ri(r,4,L+3);return{q:'On day 1 you save $1, on day 2 $2, on day 3 $3, and so on. How much have you saved after '+n+' days?',ans:String(n*(n+1)/2)}},
  (r,L)=>{const n=ri(r,3,L);return{q:'You run 2 miles on day 1, 4 on day 2, 6 on day 3, and so on. How many miles in total after '+n+' days?',ans:String(n*(n+1))}}]},
{re:/pythag|distance|triangle|midpoint/,drill:[
 (r,L)=>{const t=TRIPLES[ri(r,0,4)],k=ri(r,1,L>9?3:2);return{q:'A right triangle has legs '+(t[0]*k)+' and '+(t[1]*k)+'. Find the hypotenuse.',ans:String(t[2]*k)}},
 (r,L)=>{const t=TRIPLES[ri(r,0,3)],k=ri(r,1,L>9?3:2);return{q:'A right triangle has hypotenuse '+(t[2]*k)+' and one leg '+(t[0]*k)+'. Find the other leg.',ans:String(t[1]*k)}},
 (r,L)=>{const t=TRIPLES[ri(r,0,4)],k=ri(r,1,2),x=ri(r,0,4),y=ri(r,0,4);return{q:'Find the distance between ('+x+', '+y+') and ('+(x+t[0]*k)+', '+(y+t[1]*k)+').',ans:String(t[2]*k)}},
 (r,L)=>{const x1=ri(r,0,9),x2=x1+2*ri(r,1,6);return{q:'Find the x-coordinate of the midpoint of ('+x1+', 2) and ('+x2+', 8).',ans:String((x1+x2)/2)}}],
 word:[(r,L)=>{const t=TRIPLES[ri(r,0,3)],k=ri(r,1,3);return{q:'A ladder reaches a window '+(t[1]*k)+' ft high and its base is '+(t[0]*k)+' ft from the wall. How long is the ladder (feet)?',ans:String(t[2]*k)}},
  (r,L)=>{const k=ri(r,1,6);return{q:'You walk '+(3*k)+' miles east and then '+(4*k)+' miles north. How far are you from the start in a straight line (miles)?',ans:String(5*k)}}]},
{re:/area|volume|surface|perimeter|geometry/,drill:[
 (r,L)=>{const l=ri(r,2,L),w=ri(r,2,L);return{q:'Find the area of a rectangle that is '+l+' by '+w+'.',ans:String(l*w)}},
 (r,L)=>{const b=2*ri(r,1,L),h=ri(r,2,L);return{q:'Find the area of a triangle with base '+b+' and height '+h+'.',ans:String(b*h/2)}},
 (r,L)=>{const l=ri(r,2,6),w=ri(r,2,6),h=ri(r,2,6);return{q:'Find the volume of a box that is '+l+' by '+w+' by '+h+'.',ans:String(l*w*h)}},
 (r,L)=>{const s=ri(r,2,L);return{q:'Find the surface area of a cube with side '+s+'.',ans:String(6*s*s)}},
 (r,L)=>{const x=ri(r,2,L);return{q:'A circle has radius '+x+'. Its area is a number times pi. What is that number?',ans:String(x*x)}}],
 word:[(r,L)=>{const l=ri(r,8,14),w=ri(r,6,9),d=ri(r,2,3),e=ri(r,2,3);return{q:'A wall is '+l+' ft by '+w+' ft and has a '+d+' ft by '+e+' ft window. How many square feet need paint?',ans:String(l*w-d*e)}},
  (r,L)=>{const l=ri(r,2,6),w=ri(r,2,6),h=ri(r,2,6);return{q:'A box is '+l+' ft by '+w+' ft by '+h+' ft. How many 1-foot cubes fit inside?',ans:String(l*w*h)}}]},
{re:/intercept|zeros?\b|linear/,drill:[
 (r,L)=>{const a=ri(r,2,L),k=ri(r,1,L);return{q:'Find the x-intercept of y = '+a+'(x - '+k+').',ans:String(k)}},
 (r,L)=>{const a=ri(r,2,L),b=ri(r,1,L);return{q:'Find the y-intercept of y = '+a+'x + '+b+'.',ans:String(b)}},
 (r,L)=>{const a=ri(r,2,L),k=ri(r,1,L);return{q:'Find the x-intercept of y = '+a+'x - '+(a*k)+'.',ans:String(k)}},
 (r,L)=>{const n=ri(r,2,L);return{q:'Give the positive zero of y = x^2 - '+(n*n)+'.',ans:String(n)}}],
 word:[(r,L)=>{const a=ri(r,2,L),k=ri(r,3,12);return{q:'Profit is P(x) = '+a+'x - '+(a*k)+' dollars for x items sold. How many items break even (P = 0)?',ans:String(k)}},
  (r,L)=>{const rt=ri(r,2,6),t=ri(r,3,10);return{q:'A tank holds V(t) = '+(rt*t)+' - '+rt+'t liters after t minutes. At what t is the tank empty?',ans:String(t)}}]},
{re:/compos|decompos|inverse/,drill:[
 (r,L)=>{const a=ri(r,2,5),b=ri(r,1,L),c=ri(r,2,5),k=ri(r,1,4);return{q:'f(x) = '+a+'x + '+b+' and g(x) = '+c+'x. Find f(g('+k+')).',ans:String(a*c*k+b)}},
 (r,L)=>{const a=ri(r,2,5),b=ri(r,1,L),c=ri(r,2,5),k=ri(r,1,4);return{q:'f(x) = '+a+'x + '+b+' and g(x) = '+c+'x. Find g(f('+k+')).',ans:String(c*(a*k+b))}},
 (r,L)=>{const a=ri(r,2,5),b=ri(r,1,L),x=ri(r,1,L);return{q:'f(x) = '+a+'x + '+b+'. Find the inverse value f^-1('+(a*x+b)+').',ans:String(x)}},
 (r,L)=>{const a=ri(r,1,L),k=ri(r,1,5);return{q:'f(x) = x^2 and g(x) = x + '+a+'. Find f(g('+k+')).',ans:String((k+a)*(k+a))}}],
 word:[(r,L)=>{const c=5*ri(r,1,20);return{q:'F = (9/5)C + 32. Convert '+c+'°C to Fahrenheit.',ans:String(9*c/5+32)}},
  (r,L)=>{const c=5*ri(r,1,20);return{q:'F = (9/5)C + 32. If F = '+(9*c/5+32)+', what is C?',ans:String(c)}}]},
{re:/transform|shift|reflect/,drill:[
 (r,L)=>{const k=ri(r,1,L);return{q:'The graph of y = f(x) + '+k+' is the graph of y = f(x) moved how many units up?',ans:String(k)}},
 (r,L)=>{const h=ri(r,1,L);return{q:'The graph of y = f(x - '+h+') is the graph of y = f(x) moved how many units to the right?',ans:String(h)}},
 (r,L)=>{return{q:'The graph of y = -f(x) is a reflection of y = f(x) over which axis? (x-axis or y-axis)',ans:'x-axis',alts:['x axis','xaxis','the x-axis']}},
 (r,L)=>{const a=ri(r,1,5),b=ri(r,1,5),k=ri(r,1,L);return{q:'The point ('+a+', '+b+') is on y = f(x). What is the y-coordinate of the matching point on y = f(x) + '+k+'?',ans:String(b+k)}}]},
{re:/\beven\b|\bodd\b|symmetr/,drill:[
 (r,L)=>{const n=ri(r,1,6);return{kind:'mc',q:'Is f(x) = x^'+n+' even, odd, or neither?',opts:OEN,ans:n%2===0?0:1}},
 (r,L)=>{const n=ri(r,1,6),c=ri(r,1,5);return{kind:'mc',q:'Is f(x) = x^'+n+' + '+c+' even, odd, or neither?',opts:OEN,ans:n%2===0?0:2}},
 (r,L)=>{const n=ri(r,1,6),a=ri(r,2,5);return{kind:'mc',q:'Is f(x) = '+a+'x^'+n+' even, odd, or neither?',opts:OEN,ans:n%2===0?0:1}},
 (r,L)=>{const ev=r()<.5;return{kind:'mc',q:'A function satisfies '+(ev?'f(-x) = f(x)':'f(-x) = -f(x)')+' for all x. It is:',opts:OEN,ans:ev?0:1}}]},
{re:/piecewise/,drill:[
 (r,L)=>{const a=ri(r,1,L),b=ri(r,2,5),k=ri(r,-5,5);return{q:'f(x) = x + '+a+' if x < 0, and f(x) = '+b+'x if x >= 0. Find f('+k+').',ans:String(k<0?k+a:b*k)}},
 (r,L)=>{const a=ri(r,1,L),k=ri(r,-5,8);return{q:'f(x) = |x - '+a+'|. Find f('+k+').',ans:String(Math.abs(k-a))}},
 (r,L)=>{const c=ri(r,2,4),a=ri(r,2,4),b=ri(r,1,5),k=ri(r,0,6);return{q:'f(x) = x^2 if x < '+c+', and f(x) = '+a+'x + '+b+' if x >= '+c+'. Find f('+k+').',ans:String(k<c?k*k:a*k+b)}},
 (r,L)=>{const a=ri(r,2,L),b=ri(r,2,L),k=ri(r,-4,4);return{q:'f(x) = '+a+' if x < 0, and f(x) = '+b+'x + '+a+' if x >= 0. Find f('+k+').',ans:String(k<0?a:b*k+a)}}],
 word:[(r,L)=>{const a=ri(r,4,10),b=ri(r,1,5),k=ri(r,2,8);return{q:'A parking garage charges $'+a+' for the first hour and $'+b+' for each additional hour. What is the cost for '+k+' hours?',ans:String(a+b*(k-1))}},
  (r,L)=>{const a=ri(r,5,9),b=ri(r,1,3),k=ri(r,4,10);return{q:'Shipping is $'+a+' for the first pound and $'+b+' for each extra pound. What does a '+k+'-pound package cost?',ans:String(a+b*(k-1))}}]},
{re:/model|word problem|setting up|one variable/,drill:[
 (r,L)=>{const a=ri(r,2,L),b=ri(r,1,L),x=ri(r,1,L);return{q:'Solve '+a+'x + '+b+' = '+(a*x+b)+'.',ans:String(x)}},
 (r,L)=>{const m=ri(r,1,L);return{q:'The sum of three consecutive integers is '+(3*m+3)+'. What is the smallest?',ans:String(m)}},
 (r,L)=>{const b=ri(r,1,L),n=ri(r,2,L);return{q:'Five times a number minus '+b+' equals '+(5*n-b)+'. What is the number?',ans:String(n)}},
 (r,L)=>{const k=ri(r,1,L),n=ri(r,2,L);return{q:'Twice a number plus '+k+' is '+(2*n+k)+'. What is the number?',ans:String(n)}}],
 word:[(r,L)=>{const lee=ri(r,8,16),a=ri(r,1,6);return{q:'Sam is '+a+' years older than Lee, and their ages add up to '+(2*lee+a)+'. How old is Lee?',ans:String(lee)}},
  (r,L)=>{const f=ri(r,10,30),p=ri(r,3,9),g=ri(r,2,10);return{q:'A phone plan costs $'+f+' per month plus $'+p+' per GB. If the bill was $'+(f+p*g)+', how many GB were used?',ans:String(g)}}]},
{re:/evaluat|function notation|^functions?$/,drill:[
 (r,L)=>{const a=ri(r,2,L),b=ri(r,1,L),c=ri(r,1,L),x=ri(r,1,4);return{q:'If f(x) = '+a+'x^2 + '+b+'x + '+c+', find f('+x+').',ans:String(a*x*x+b*x+c)}},
 (r,L)=>{const a=ri(r,2,L),b=ri(r,1,L),x=ri(r,1,L);return{q:'If f(x) = '+a+'x - '+b+', find f(-'+x+').',ans:String(-a*x-b)}},
 (r,L)=>{const a=ri(r,2,L),x=ri(r,2,5);return{q:'If f(x) = '+a+'x^2 - 1, find f('+x+').',ans:String(a*x*x-1)}},
 (r,L)=>{const a=ri(r,2,L),b=ri(r,1,L),x=ri(r,1,L);return{q:'If f(x) = '+a+'x + '+b+', find f('+x+') + f(0).',ans:String(a*x+2*b)}}],
 word:[(r,L)=>{const f=ri(r,2,L),p=ri(r,2,L),k=ri(r,3,10);return{q:'A taxi charges $'+f+' to start plus $'+p+' per mile, so the cost is f(m) = '+p+'m + '+f+'. Find f('+k+').',ans:String(p*k+f)}},
  (r,L)=>{const s=ri(r,10,30),p=ri(r,5,15),k=ri(r,2,8);return{q:'A gym charges a $'+s+' sign-up fee plus $'+p+' per month. What is the total cost after '+k+' months?',ans:String(s+p*k)}}]}
];
function normAns(v){return String(v).toLowerCase().replace(/[−–]/g,'-').replace(/√/g,'sqrt').replace(/π/g,'pi').replace(/²/g,'^2').replace(/³/g,'^3').replace(/[\s*·×()]/g,'').replace(/([a-z])-(?=[a-z])/g,'$1')}
function numVal(s){s=String(s).trim().replace(/[−–]/g,'-').replace(/\s+/g,'').replace(/^\$/,'');let m=s.match(/^(-?\d+(?:\.\d+)?)\/(-?\d+(?:\.\d+)?)$/);if(m)return parseFloat(m[2])===0?NaN:parseFloat(m[1])/parseFloat(m[2]);if(/^-?(\d+\.?\d*|\.\d+)$/.test(s))return parseFloat(s);return NaN}
/* A number the way students write it: "x = 8" (only for a letter the question uses), 1,000, 1 1/2, 50%, and a unit named in the question (12 cm). Returns NaN when it is not clearly a number. */
const NOT_UNITS=/^(pi|sqrt|root|half|halves|third|thirds|quarter|quarters|dozen|hundred|thousand|million|billion|squared|cubed|times|over|plus|minus|negative|or|and|to|by|of)$/;
function typedNum(u,q){const text=String(q.q||'').toLowerCase();let s=String(u).trim().toLowerCase().replace(/[−–]/g,'-');
let m=s.match(/^([a-z])\s*=\s*(.+)$/);if(m){if(!new RegExp('(^|[^a-z])'+m[1]+'([^a-z]|$)').test(text))return NaN;s=m[2]}
s=s.replace(/^(-?)\s*\$\s*/,'$1');
s=s.replace(/^\+\s*(?=[\d.])/,'');/* chemistry: a charge of 2+, and short units such as 40 g, 0.5 M or 9.2 kJ/mol */if(q.units){m=s.match(/^(\d+)([+-])$/);if(m)return +(m[2]==='-'?'-'+m[1]:m[1]);s=s.replace(/^(-?[\d.,]*\d)\s*(g|kg|mg|mols?|l|ml|m|atm|mmhg|k|j|kj|v|h|°c|cm\^3|(g|kj)\/(mol|ml|cm\^3)|mol\/(l|kg)|j\/\(?g(·|\*| )?°?c\)?)$/,'$1')}
m=s.match(/^(.*\d)\s*%$/);if(m){const v=numVal(m[1]);return /%|percent/.test(text)?v:v/100}
m=s.match(/^(-?[\d.,/ ]*\d)\s*([a-z]{2,}(?: [a-z]{2,})*)$/);if(m){const words=text.match(/[a-z]+/g)||[],has=w=>words.some(x=>x===w||x===w+'s'||x+'s'===w);if(!m[2].split(' ').every(w=>!NOT_UNITS.test(w)&&has(w)))return NaN;s=m[1].trim()}
if(/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s))s=s.replace(/,/g,'');
m=s.match(/^(-?)(\d+)\s+(\d+)\s*\/\s*(\d+)$/);if(m){const f=numVal(m[3]+'/'+m[4]);return (m[1]?-1:1)*(+m[2]+f)}
return numVal(s)}
function sameAnswer(user,q){const u=String(user==null?'':user).trim();if(!u)return false;const nv=numVal(q.ans);if(!isNaN(nv)){const uv=typedNum(u,q);return !isNaN(uv)&&Math.abs(uv-nv)<1e-6}if(q.val!=null){const uv=numVal(u);if(!isNaN(uv)&&Math.abs(uv-q.val)<0.005)return true}const nu=normAns(u);return [q.ans].concat(q.alts||[]).some(x=>normAns(x)===nu)}

function levelOf(a){if(a.level)return a.level;const cs=curSubject();return(cs&&cs.difficulty)||'Moderate'}
const TOPIC_INFO=[
{module:'Algebra',desc:'Rewrite an expression as a product of simpler factors, using a common factor or a pattern.',key:['Look for a greatest common factor first.','a\u00b2 \u2212 b\u00b2 = (a \u2212 b)(a + b)','a\u00b2 + 2ab + b\u00b2 = (a + b)\u00b2','x\u00b2 + bx + c = (x + m)(x + n) where m + n = b and m\u00b7n = c']},
{module:'Algebra',desc:'Logarithms undo exponentials: log_b(x) = y means b^y = x.',key:['log_b(xy) = log_b x + log_b y','log_b(x/y) = log_b x \u2212 log_b y','log_b(x\u207f) = n\u00b7log_b x','ln x is the log with base e, and ln(e^x) = x']},
{module:'Algebra',desc:'Quantities that grow or shrink by a constant percentage each period.',key:['y = a\u00b7b\u02e3 (b > 1 is growth, 0 < b < 1 is decay)','A = P(1 + r/n)^(nt) for compound interest','A = Pe^(rt) for continuous growth']},
{module:'Algebra',desc:'Rules for multiplying, dividing and raising powers and roots.',key:['a\u1d50\u00b7a\u207f = a\u1d50\u207a\u207f','a\u1d50 / a\u207f = a\u1d50\u207b\u207f','(a\u1d50)\u207f = a\u1d50\u207f','a\u2070 = 1 and a\u207b\u207f = 1/a\u207f','a^(1/n) is the nth root of a']},
{module:'Trigonometry',desc:'Relates angles to side ratios in triangles and to points on the unit circle.',key:['sin = opposite/hypotenuse, cos = adjacent/hypotenuse, tan = opposite/adjacent','sin\u00b2\u03b8 + cos\u00b2\u03b8 = 1','\u03c0 radians = 180\u00b0']},
{module:'Functions',desc:'The domain is the set of inputs a function accepts.',key:['A denominator cannot be 0.','The inside of an even root must be \u2265 0.','The argument of a log must be > 0.']},
{module:'Calculus',desc:'The value a function approaches as the input approaches a point.',key:['A limit exists when the left and right limits agree.','Try direct substitution first.','If you get 0/0, factor or simplify, then substitute again.']},
{module:'Algebra',desc:'Find values that satisfy two or more equations at once.',key:['Substitution: solve one equation for a variable, then plug it into the other.','Elimination: add or subtract equations to cancel a variable.','Parallel lines have no solution; identical lines have infinitely many.']},
{module:'Algebra',desc:'Equations and expressions with a squared variable, and the methods for solving them.',key:['x = (\u2212b \u00b1 \u221a(b\u00b2 \u2212 4ac)) / 2a','Discriminant b\u00b2 \u2212 4ac: > 0 two real roots, = 0 one, < 0 none','Vertex at x = \u2212b / 2a']},
{module:'Algebra',desc:'Work with fractions and rational expressions: common denominators, multiplying and dividing.',key:['a/b + c/d = (ad + bc) / bd','a/b \u00f7 c/d = a/b \u00b7 d/c','Find a common denominator before adding or subtracting.']},
{module:'Algebra',desc:'Solve inequalities and absolute values and describe the solution set.',key:['Multiplying or dividing by a negative flips the inequality sign.','|x| < a means \u2212a < x < a','|x| > a means x < \u2212a or x > a']},
{module:'Calculus',desc:'How fast a function changes: slopes, difference quotients and derivatives.',key:['slope = (y\u2082 \u2212 y\u2081) / (x\u2082 \u2212 x\u2081)','f\u2032(x) = lim (h\u21920) [f(x + h) \u2212 f(x)] / h','Power rule: d/dx x\u207f = n\u00b7x\u207f\u207b\u00b9']},
{module:'Algebra',desc:'Sums, sequences and the binomial theorem.',key:['\u03a3 means add up the terms.','Arithmetic sum = n(a\u2081 + a\u2099) / 2','Geometric sum = a(1 \u2212 r\u207f) / (1 \u2212 r)']},
{module:'Geometry',desc:'Distances and right triangles.',key:['a\u00b2 + b\u00b2 = c\u00b2 (c is the hypotenuse)','Distance = \u221a((x\u2082 \u2212 x\u2081)\u00b2 + (y\u2082 \u2212 y\u2081)\u00b2)','Midpoint = ((x\u2081 + x\u2082)/2, (y\u2081 + y\u2082)/2)']},
{module:'Geometry',desc:'Area, perimeter, surface area and volume of common shapes.',key:['Rectangle: A = l\u00b7w','Triangle: A = \u00bd\u00b7b\u00b7h','Circle: A = \u03c0r\u00b2 and C = 2\u03c0r','Area is in square units; volume is in cubic units.']},
{module:'Functions',desc:'Lines and where a graph crosses the axes.',key:['y = mx + b (m is the slope, b is the y-intercept)','x-intercept: set y = 0. y-intercept: set x = 0.','Zeros are the inputs where f(x) = 0.']},
{module:'Functions',desc:'Combining functions and undoing them with inverses.',key:['(f\u2218g)(x) = f(g(x))','To find an inverse: swap x and y, then solve for y.','f(f\u207b\u00b9(x)) = x']},
{module:'Functions',desc:'How shifting, stretching and reflecting changes a graph.',key:['f(x) + k shifts up by k.','f(x \u2212 h) shifts right by h.','\u2212f(x) reflects over the x-axis; f(\u2212x) over the y-axis.','a\u00b7f(x) stretches vertically by a.']},
{module:'Functions',desc:'Symmetry: even functions mirror over the y-axis, odd functions over the origin.',key:['Even: f(\u2212x) = f(x)','Odd: f(\u2212x) = \u2212f(x)','Neither if both tests fail.']},
{module:'Functions',desc:'Functions defined by different rules on different intervals.',key:['Each rule applies only on its own interval.','Check the endpoints: open or closed?','To evaluate, pick the piece that contains x.']},
{module:'Algebra',desc:'Turn a word problem into an equation, solve it and check it.',key:['Define the variable first.','Write an equation from the words.','Solve, then check the answer makes sense with units.']},
{module:'Functions',desc:'Plug a value into a function and simplify.',key:['f(a) means replace every x with a.','Use parentheses when substituting negative numbers.','Simplify with the order of operations.']}
];
QLIB.forEach((c,i)=>{c.info=TOPIC_INFO[i]||null});
/* extra generated math practice lives in catalog/qlib-math.js; added after the older entries so those keep priority */
QLIB.push(...MATH_EXTRA);
/* "functions of several variables", "function of an angle": what the function is of is math too */
const MATH_OF=/variable|\bangle|^[a-z]$|^(real|complex) numbers?/i;
/* words that make "functions" a math topic */
const MATH_FN=/graph|evaluat|inver|compos|domain|range|notation|relation|intro\w*( to)? functions|basic functions|types? of functions|transform|piecewise|linear|quadratic|cubic|polynom|rational|radical|root|expon|\blogs?\b|logarith|trig|\b(co)?sine?\b|\btan|absolute|periodic|model|parent|famil|zero|limit|deriv|integral(?! protein)|continu|growth|decay|shift|increas|decreas|logistic|chapter \d|variable|average|understanding functions|review|operation|combin|vector|\b[fxy]\b|table|rules?\b|one.to.one|unit \d|even|odd|angle/i;
const matNode={},matSeen=new Map(),focusSeen=new Map(); /* caches of nodeMaterial(), materialOf() and focusOf() */
/* everyday names for existing entries (catalog/kb-aliases.js): each alias row is attached to its entry as e.al = [{p: plan-name pattern, t: whole-topic pattern}] */
(function(){const rows=(typeof window!=='undefined'&&window.KB_ALIASES)||[];const esc=x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');rows.forEach(r=>{const hits=KB.filter(e=>e.re.test(r[1]));const e=hits.find(h=>h.re.source.toLowerCase()===r[1])||hits.find(h=>h.k!=='math')||hits[0];if(!e)return;(e.al=e.al||[]).push({p:new RegExp(r[0],'i'),t:new RegExp('^(the )?('+r.slice(2).map(x=>esc(x).replace(/ /g,'[ -]')).join('|')+')s?$','i')})})})();

/* Two open tabs share one saved copy (flag tabSync). lastStored = the saved text this tab last read or wrote. If the saved text is something else, another tab changed it, and its changes are merged in
   (the three-way merge of sync.js, with baseText as the common ancestor) instead of being overwritten. Checked on every save and on the browser's storage event. */
let lastStored=null,baseText=null;
const TAB_OWN=['view','currentSubjectId'];
const SW_LIMIT=4*3600e3;let swForgot=0,swClosed=false,swHold=null; /* used by swForget and swPlanEnd, which run while the saved data loads */
function tabMerge(text){let R,B;try{R=JSON.parse(text)}catch(e){return false}if(!R||typeof R!=='object'||!Array.isArray(R.subjects))return false;try{B=JSON.parse(baseText||'null')}catch(e){B=null}
const J=JSON.stringify,mine=state.subjects;let M=null;const merged=()=>M||(M=window.StudyHallSync.merge(B?{state:B}:null,{state,meta:{t:2,s:{}}},{state:R,meta:{t:1,s:{}}}).state);
new Set(Object.keys(state).concat(Object.keys(R))).forEach(k=>{if(TAB_OWN.includes(k))return;const l=J(state[k]),r=J(R[k]),b=B?J(B[k]):undefined;if(l===r||r===b)return;if(l===b){if(R[k]===undefined)delete state[k];else state[k]=R[k]}else if(window.StudyHallSync.SYNC_KEYS.includes(k))state[k]=merged()[k]});const keep=window.StudyHallSync.keepMarks;/* missing only while a browser still holds an older sync.js */if(keep)state.subjects=keep(state.subjects,mine,R.subjects);return true}
function tabCheck(){if(!flag('tabSync')||!window.StudyHallSync)return false;let cur=null;try{cur=STORE.getItem(STORE_KEY)}catch(e){return false}if(!cur||cur===lastStored)return false;const ok=tabMerge(cur);lastStored=baseText=cur;if(ok)normalizeState();return ok}
function onOtherTab(e){if(e.storageArea!==STORE||e.key!==STORE_KEY||!tabCheck())return;
/* show it, but never interrupt a plan being typed, a question box or a playing video: those screens pick it up at their next redraw */
applyTheme();renderTimer();const v=state.view,s=curSubject(),gone=(v==='subject'||v==='topic'||v==='check')&&!s;if(gone)state.view='dashboard';else if(v==='topic'&&!(s.topics||[]).includes(topicTop))state.view='subject';
if(state.view===v&&keepScreen()){noteTake();return}render()}
function keepScreen(){const box=document.getElementById('confirmBox');return state.view==='check'||state.view==='plan'||state.view==='review'||!!document.querySelector('#app iframe')||!!(box&&box.classList.contains('show'))}
if(ACC)try{window.StudyHallPay?.restore()}catch(e){console.warn('Membership status could not be read')}
/* loadedOk: the last load found a readable list of plans. unsaved: the last save did not reach storage. Account sync asks both, so plans that are only missing here are never deleted from the account. */
let loadedOk=false,unsaved=false,lastRead=null; /* lastRead: the saved text as the last load found it */
let loadCorrupt=false;let state=load();normalizeState();const startedOk=loadedOk;baseText=baseText||JSON.stringify(state);state.view='dashboard';let draft=null;let weekOffset=0;let selectedDayISO=todayISO();let subjectTab='schedule';let flashIndex=0;let flashFlipped=false;let dragCounter=0;let plannerCollapsed=false;
function normalizeState(){if(!state||typeof state!=='object')state={};state.subjects=(Array.isArray(state.subjects)?state.subjects:[]).filter(s=>s&&typeof s==='object');const objs=l=>l.every(x=>x&&typeof x==='object')?l:l.filter(x=>x&&typeof x==='object');/* empty slots in a broken backup would stop the app from starting */state.subjects.forEach(s=>{if(!s.id)s.id=uid();s.materials=Array.isArray(s.materials)?objs(s.materials):[];s.topics=Array.isArray(s.topics)?s.topics.filter(t=>typeof t==='string'):[];if(Array.isArray(s.cards))s.cards=objs(s.cards);if(!s.schedule||typeof s.schedule!=='object'||Array.isArray(s.schedule))s.schedule={};Object.keys(s.schedule).forEach(d=>{if(Array.isArray(s.schedule[d]))s.schedule[d]=objs(s.schedule[d]);else delete s.schedule[d]});delete s.loadNote;Object.values(s.schedule).forEach(l=>{if(Array.isArray(l))l.forEach(a=>{if(a&&a.baseMin!=null){if(!a.done&&a.baseMin>0)a.durationMin=a.baseMin;delete a.baseMin}if(a&&typeof a==='object'){if(a.sd!==undefined&&!(Number.isInteger(a.sd)&&a.sd>1&&a.sd<=60))delete a.sd;if((a.part!==undefined||a.parts!==undefined)&&!(isCut(a)&&a.parts<=60)){delete a.part;delete a.parts}}})});if(!s.topicMeta||typeof s.topicMeta!=='object'||Array.isArray(s.topicMeta))s.topicMeta={}});state.quickTasks=Array.isArray(state.quickTasks)?state.quickTasks:[];if(!state.activity||typeof state.activity!=='object'||Array.isArray(state.activity))state.activity={};state.assignments=(Array.isArray(state.assignments)?state.assignments:[]).filter(x=>x&&typeof x==='object'&&x.id);if(!state.settings||typeof state.settings!=='object')state.settings={};delete state.settings.availability;if(!/^#[0-9a-f]{6}$/i.test(state.settings.themeColor||''))state.settings.themeColor='#121214';state.logged=state.logged||{};state.stopwatch=Object.assign({elapsed:0,loggedToday:0,running:false,lastStart:0,breakEnd:0,focusEnd:0,focusLeft:0,focusKind:'',pomCount:0,task:null},state.stopwatch||{});state.subjects.forEach(x=>{if(!Array.isArray(x.cards))x.cards=[]});state.subjects.forEach(migrateTopics);swRollover();rollDay()}
/* The stopwatch (only the stopwatch) starts a new day at 3 AM local time. Returns true if it was reset. A run that crosses 3 AM is credited up to 3 AM to the previous day and keeps running from zero. Recorded study time, progress and streaks are untouched. */
function swBoundary(now){const d=new Date(now);if(d.getHours()<3)d.setDate(d.getDate()-1);d.setHours(3,0,0,0);return d.getTime()}
/* View-only plans (flag premiumPay): a plan made with Premium (its `premium` mark, see sync.js) cannot be changed while Premium is not active. Reading, exporting, importing and deleting still work, nothing is removed, and plans without the mark are never affected.
   Every action that changes a plan starts with refusePaused(s). Sync, two-tab merging and data migrations are not actions of the student and keep running. */
function premiumPlan(s){const p=window.StudyHallPay,m=window.StudyHallSync&&window.StudyHallSync.premiumMark;return !!(s&&p&&m&&m(s)&&p.on())}
function planPaused(s){return premiumPlan(s)&&!window.StudyHallPay.open()}
function pausedText(){const r=window.StudyHallPay.reason();return 'This plan is view only. '+(r==='signin'?'Sign in to use Premium.':r==='connect'?'Connect to the internet so we can check your Premium.':neverPremium()?'It was made with Premium, which this account does not have.':'Your Premium has ended.')}
function neverPremium(){const a=window.StudyHallPay.answer();return !!a&&a.state==='none'}
/* What a student sees on a view-only plan: a label beside its name, and why, with what can be done about it. */
function pausedBadge(s){return planPaused(s)?' <span class="badge" style="margin-left:6px;white-space:nowrap">View only</span>':''}
function pausedHTML(s){if(!planPaused(s))return '';const p=window.StudyHallPay,r=p.reason(),a=p.answer(),none=neverPremium(),end=premiumDay(a&&(a.ended||a.until)||p.endedAt()); // the server's date, so a wrong device clock does not change it
const why=r==='signin'?'Sign in to use Premium.':r==='connect'?'Connect to the internet so we can check your Premium.':none?'This plan was made with Premium, which this account does not have.':'Your Premium ended'+(end?' on '+end:'')+'.';
const buy=flag('billing')&&p.offer();
return '<div class="notice" role="note"><b>View only.</b> '+why+' You can still see your topics, schedule, notes and progress. Nothing was deleted.<div class="flex mt">'+(r==='connect'?'<button class="btn btn-small" onclick="premiumAgain()">Check again</button>':r==='signin'||buy?'<button class="btn btn-small" onclick="go(\'settings\')">'+(r==='signin'?'Sign in':none?'See Premium':'Continue for $4.99 a month')+'</button>':'')+'<button class="btn-ghost btn-small" onclick="exportData()">Export a backup</button></div></div>'}
function premiumDay(at){const d=new Date(at||NaN);return isNaN(d)?'':d.toLocaleDateString(undefined,{month:'long',day:'numeric'})}
function premiumAgain(){window.StudyHallPay.again()}
/* One line on the dashboard during the last two days of a trial. */
function trialEndHTML(){const p=window.StudyHallPay,end=p&&p.trialEnds?p.trialEnds():0;return end?'<div class="notice" role="note" style="margin-bottom:var(--s3)">Your Premium trial ends on '+premiumDay(end)+'. '+(p.answer().canBuy?'Plans made with Premium then become view only. ':'')+'Nothing is deleted and nothing is charged.</div>':''}
function refusePaused(s){if(!planPaused(s))return false;toast(pausedText(),4200);if(window.StudyHallPay.reason()==='connect')window.StudyHallPay.again();return true}
function anyPaused(){return state.subjects.some(planPaused)}
function planById(id){return state.subjects.find(x=>x.id===id)}
/* The timer of a plan that became view only stops at the moment access ended, even when this is noticed later (closed page, sleeping laptop). `leaving`: the account is being signed out, so it stops now. */
function swPlanEnd(now,leaving){const sw=state.stopwatch;if(!sw.running||!(sw.lastStart>0))return false;const f=swTask();if(!f||!(leaving?premiumPlan(f.s):planPaused(f.s))){swHold=null;return false}const from=swFrom(),pay=window.StudyHallPay,known=pay.endedAt();let end=Math.min(now,known||now);
/* A device clock that was set back closes access until the server answers. That is not an end: ask now, and stop only if no answer came within 20 seconds. */
if(!leaving&&!known&&pay.reason()==='connect'){if(!swHold){swHold={at:now,until:performance.now()+20000};pay.again()}if(performance.now()<swHold.until)return false;end=Math.min(end,swHold.at)}
if(now-from>SW_LIMIT)end=Math.min(end,from+SW_LIMIT);if(sw.focusEnd)end=Math.min(end,sw.focusEnd);const seg=Math.max(0,end-sw.lastStart);sw.elapsed+=seg;credit(seg,isoLocal(new Date(end)));sw.running=false;sw.focusEnd=0;sw.focusLeft=0;sw.focusKind='';sw.task=null;swClosed=leaving?false:seg>0?'saved':'stopped';return true}
/* When the student last did something with the running timer. */
function swFrom(){const sw=state.stopwatch;return Math.max(sw.lastStart,sw.touch||0)}
/* Called by premium-pay.js after every check, deadline, account change or answer from another tab. Redraws only when plans opened or closed. */
let accessOpen=null,trialNote='';
function accessChanged(){const p=window.StudyHallPay,open=!p.on()||p.open(),was=accessOpen,note=trialEndHTML(),noted=note===trialNote;accessOpen=open;trialNote=note;if(swRollover()){rollDay();if(!loadCorrupt)save();renderTimer();sayForgot()}if(was===null||was===open||!state.subjects.some(premiumPlan)){if(was!==null&&!noted&&state.view==='dashboard'&&!keepScreen())render();return}/* the trial reminder comes and goes while access stays open */
/* What was typed or picked on the topic page while the plan was view only is still on screen: save it now that the plan is open. */
if(open&&state.view==='topic'&&premiumPlan(curSubject())&&[...document.querySelectorAll('#app [id^="tm"]')].some(e=>e.options?[...e.options].some(o=>o.selected&&!o.defaultSelected&&o.value):'defaultValue' in e&&e.value!==e.defaultValue))saveMeta(true);
if(!keepScreen())render()}
/* Forgotten timer: after SW_LIMIT with no tap or key in the app the run ends there (a Pomodoro ends at its own end), is credited to the day it ended, and the student is told. Using the app moves the limit (sw.touch, kept to the minute). */
function swForget(now){const sw=state.stopwatch;if(!sw.running||!(sw.lastStart>0))return false;const from=swFrom();if(now-from<=SW_LIMIT)return false;const end=sw.focusEnd?Math.min(sw.focusEnd,from+SW_LIMIT):from+SW_LIMIT;const seg=Math.max(0,end-sw.lastStart);sw.elapsed+=seg;credit(seg,isoLocal(new Date(end)));sw.running=false;sw.focusEnd=0;sw.focusLeft=0;sw.focusKind='';swForgot=seg;return true}
function sayForgot(){if(document.hidden)return;if(swClosed){const saved=swClosed==='saved'?' Your time was saved.':'';swClosed=false;swForgot=0;const p=window.StudyHallPay;toast('Your timer stopped'+(p.open()?' while we checked your Premium.':'. '+pausedText())+saved,7000);return}if(!swForgot)return;const m='Your timer was left on, so it stopped itself. '+fmtMin(Math.max(1,Math.round(swForgot/60000)))+' was recorded.';swForgot=0;toast(m,9000)}
function swTouched(){const sw=state.stopwatch,now=Date.now();if(!sw||!sw.running)return;if(swRollover(now)){rollDay();save();renderTimer();sayForgot()}if(sw.running&&now-(sw.touch||0)>60000){sw.touch=now;save()}}
function swRollover(now){now=now||Date.now();const forgot=swPlanEnd(now)||swForget(now);const sw=state.stopwatch,b=swBoundary(now);if(!sw.resetAt)sw.resetAt=sw.running||sw.elapsed>0?swBoundary(sw.lastStart||now):b;if(sw.resetAt>=b)return forgot;let tot=sw.elapsed;if(sw.running){const seg=b-sw.lastStart;if(seg>0){credit(seg,isoLocal(new Date(b-1)));tot+=seg}sw.lastStart=Math.max(sw.lastStart,b)}else sw.task=null;sw.loggedToday+=Math.floor(tot/1000);sw.elapsed=0;sw.breakEnd=0;sw.focusEnd=0;sw.focusLeft=0;sw.focusKind='';sw.resetAt=b;return true}
function rollDay(){const t=todayISO(),sw=state.stopwatch;if(!sw.loggedDate)sw.loggedDate=t;else if(sw.loggedDate!==t){sw.loggedDate=t;sw.loggedToday=0}}
function safeUrl(u){const t=String(u==null?'':u).replace(/[\u0000-\u0020\u007f-\u009f]/g,'');return(/^[a-z][a-z0-9+.-]*:/i.test(t)&&!/^https?:/i.test(t))?'':String(u==null?'':u)}
function isoLocal(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function todayISO(){return isoLocal(new Date())}
function load(){let r=null;try{r=STORE.getItem(STORE_KEY);lastStored=baseText=lastRead=r;loadedOk=false;if(r){const d=JSON.parse(r);if(!d||!Array.isArray(d.subjects))throw new Error('not saved plans');loadedOk=true;return d}}catch(e){if(r){loadCorrupt=true;try{if(!STORE.getItem(STORE_KEY+'_corrupt_backup'))STORE.setItem(STORE_KEY+'_corrupt_backup',r)}catch(e2){}}}return{subjects:[],quickTasks:[],settings:{themeColor:'#121214',autoAccent:true},logged:{},stopwatch:{elapsed:0,loggedToday:0,running:false,lastStart:0}}}
/* When the browser is full: first give up the saved video results (they can be fetched again), then store the plans without the newest attached files. Those files stay in memory, so a backup made now still has them. */
let nameOnly=0;
function save(){tabCheck();if(cpCache){cpCache.clear();try{cpMark()}catch(e){console.warn('Checkpoints were not updated',e)}}const put=t=>{STORE.setItem(STORE_KEY,t);lastStored=baseText=t;unsaved=false},text=JSON.stringify(state);unsaved=true;if(ACC)ACC.changed();
try{put(text);nameOnly=0;return}catch(e){}
try{noteStore().removeItem('studyHallDemo_videoCache_v1');put(text);nameOnly=0;return}catch(e){}
const copy=JSON.parse(text),mats=[];copy.subjects.forEach(x=>(x.materials||[]).forEach(m=>{if(m.dataUrl)mats.push(m)}));let n=0;
while(mats.length){const m=mats.pop();m.dataUrl=null;m.syncedNameOnly=true;/* as sync writes it, or the plan would look edited here after a reload */n++;try{put(JSON.stringify(copy));if(n!==nameOnly){nameOnly=n;toastSticky('Storage full - your plans are saved, but '+n+' attached file'+(n===1?'':'s')+' will be gone when you close or reload this page.')}return}catch(e){}}
toastSticky('Storage full - your latest changes could not be saved.')}
function uid(){return Math.random().toString(36).slice(2,9)}
function toast(m,ms){const t=document.getElementById('toast');if(t.classList.contains('toast-sticky')&&t.style.display!=='none')return;t.textContent=m;t.style.display='block';clearTimeout(toast._t);toast._t=setTimeout(()=>t.style.display='none',ms||Math.max(2600,Math.min(8000,m.length*70)))}
// Stays until dismissed; used when edits may be lost (save failed). Offers a backup download.
function toastSticky(m){const t=document.getElementById('toast');clearTimeout(toast._t);t.className='toast toast-sticky';t.setAttribute('role','alert');t.textContent=m+' ';const b=document.createElement('button');b.className='btn-small';b.textContent='Save a backup file';b.addEventListener('click',()=>exportData());const x=document.createElement('button');x.className='btn-ghost btn-small';x.textContent='Dismiss';x.setAttribute('aria-label','Dismiss message');x.addEventListener('click',()=>{t.style.display='none';t.classList.remove('toast-sticky');t.setAttribute('role','status')});t.append(b,' ',x);t.style.display='flex'}
function cap(t){t=String(t==null?'':t);return t.charAt(0).toUpperCase()+t.slice(1)}
function tn(t){return esc(cap(t))}
function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
// Format display text only. Grading and missed-question keys retain caret notation.
/* Generated questions are built from numbers, so they can read "1x^2", "x^1", "+ 0" or "1 units". Cleaned only when shown: the stored question, its key and its answer stay the same. */
const ONE_UNIT={feet:'foot',inches:'inch',successes:'success'};
function tidyQ(q){return String(q).replace(/(^|[^\w.\/^)])1(?=[xy]\b)/g,'$1').replace(/ [+-] 0x\b/g,'').replace(/(?<![A-Za-z])([xy])\^1(?![\d.\/])/g,'$1').replace(/\(([xy]) [+-] 0\)/g,'$1').replace(/ [+-] 0(?=$|[.,;)] | (?:=|<=|near|for|if)\b| <=)/g,'').replace(/(^|[^\d.\/^,])(?<![+\-*x] )1 (units|items|days|hours|miles|years|minutes|liters|meters|seconds|dollars|grams|feet|inches|successes|failures|trials)\b(?! \/)/g,(m,a,w)=>a+'1 '+(ONE_UNIT[w]||w.slice(0,-1))).replace(/(^|\. )(1 liter of [^.]*?) are (?=mixed|added)/g,'$1$2 is ')}
function mathHTML(text){
  return esc(text).replace(/([A-Za-z0-9)])\^(\([a-zA-Z0-9 .+*/−-]+\)|[−+-]?(?:\d+(?:\.\d+)?|[a-zA-Z]))/g,
    (_,base,power)=>base+'<sup>'+(power.startsWith('(')?power.slice(1,-1):power)+'</sup>')
}
function fmtDate(iso){return new Date(iso+'T12:00:00').toLocaleDateString(undefined,{weekday:'long',month:'short',day:'numeric'})}
function shortDate(iso){return new Date(iso+'T12:00:00').toLocaleDateString(undefined,{month:'short',day:'numeric'})}
function weekdayName(iso){return new Date(iso+'T12:00:00').toLocaleDateString(undefined,{weekday:'long'})}
function addDays(iso,n){const d=new Date(iso+'T12:00:00');d.setDate(d.getDate()+n);return isoLocal(d)}
function mondayOf(iso){const d=new Date(iso+'T12:00:00');const day=d.getDay();const diff=(day===0?-6:1-day);d.setDate(d.getDate()+diff);return isoLocal(d)}
function hexToRgb(hex){hex=hex.replace('#','');return{r:parseInt(hex.slice(0,2),16),g:parseInt(hex.slice(2,4),16),b:parseInt(hex.slice(4,6),16)}}
function lighten(hex,amt){const c=hexToRgb(hex);const f=v=>Math.max(0,Math.min(255,Math.round(v+amt)));return 'rgb('+f(c.r)+','+f(c.g)+','+f(c.b)+')'}
function shade(hex,p){const c=hexToRgb(hex);const f=v=>Math.round(v*(1-p));return 'rgb('+f(c.r)+','+f(c.g)+','+f(c.b)+')'}
function blockTitle(a){return a.type+': '+String(a.topic).replace(/^Vocab: /,'')+' \u00b7 ~'+blockMin(a)+' min'}
function findBlock(aid,sid){const sb=sid?state.subjects.find(x=>x.id===sid):curSubject();let hit=null;if(sb)Object.values(sb.schedule||{}).forEach(l=>l.forEach(a=>{if(a.id===aid)hit=a}));return{s:sb,a:hit}}
function normUrl(u){u=String(u||'').trim();if(u&&!/^[a-z][a-z0-9+.-]*:/i.test(u)&&/\./.test(u))u='https://'+u;return u}
// UI-only return points. Never put a draft, scroll position or focus token in saved plans.
function topicFirst(){return flag('design2') && flag('topicFirst')}
let settingsOrigin=null,planOrigin=null;
function viewOrigin(){
  return {view:state.view,y:window.scrollY,focus:focusKey(),nav:document.activeElement?.closest('.nav')?document.activeElement.id:null,
    sid:state.currentSubjectId,tab:subjectTab,day:selectedDayISO,week:weekOffset};
}
function enterForm(){
  render();
  const h=document.querySelector('#app h1');
  if(h){h.tabIndex=-1;h.focus({preventScroll:true})}
  window.scrollTo(0,0);
}
function discardEditor(){
  draft=null;
  settingsOrigin=planOrigin=null;
}
// The plan can disappear in another tab or during sync while the editor is away.
function ensureEditorPlan(){
  if(draft && (!draft.isEdit || state.subjects.some(s=>s.id===draft.id)))return true;
  discardEditor();
  go('dashboard');
  toast('This plan could not be found.');
  return false;
}
function returnTo(origin){
  if(['plan','review'].includes(origin?.view) && !ensureEditorPlan())return;
  const subject=origin&&state.subjects.find(s=>s.id===origin.sid);
  if(!origin || (['subject','topic'].includes(origin.view)&&!subject)){
    go('dashboard');return;
  }
  // The pace editor in Settings can remove the topic that opened Settings.
  if(origin.view==='topic'&&!subject.topics?.includes(topicTop)){
    selectedDayISO=clampDay(origin.day,subject);
    weekOffset=weekIdx(selectedDayISO,{min:todayISO()})-1;
    openSubject(origin.sid);return;
  }
  state.view=origin.view;
  if(['subject','topic'].includes(origin.view)){state.currentSubjectId=origin.sid;subjectTab=origin.tab}
  selectedDayISO=origin.day;weekOffset=origin.week;
  // A saved edit can remove the original day. Keep the dashboard week in sync.
  if(origin.view==='subject'){
    selectedDayISO=clampDay(origin.day,curSubject());
    weekOffset=weekIdx(selectedDayISO,{min:todayISO()})-1;
  }
  jumpOnRender=false;
  render();
  if(origin.view==='plan' && origin.pendingFields){
    restoreInputs({m:origin.pendingFields});
    const topics=document.getElementById('topicsInput');
    if(topics?.value)topicHint(topics);
  }
  restoreFocus(origin.focus);
  if(origin.nav)document.getElementById(origin.nav)?.focus({preventScroll:true});
  window.scrollTo(0,origin.y);
}
function closeEditor(){const prev=planOrigin;planOrigin=null;returnTo(prev)}
function closeSettings(){const prev=settingsOrigin;settingsOrigin=null;returnTo(prev)}
function go(v){
  if(v==='settings'&&state.view!=='settings')window.StudyHallPay?.check('settings');
  if(topicFirst()&&(v==='settings'||v==='auth')){
    if(state.view!=='settings'&&state.view!=='auth'){
      settingsOrigin=viewOrigin();
      // Retain only unadded editor fields in memory, never account inputs.
      if(state.view==='plan'){
        const fields=snapInputs().m;
        const ids=['topicsInput','planModule','matName','webLabel','webLink'];
        settingsOrigin.pendingFields=Object.fromEntries(ids.filter(id=>id in fields).map(id=>[id,fields[id]]));
      }
    }
    state.view=v;save();enterForm();return;
  }
  state.view=v;save();render();window.scrollTo(0,0)
}
function totalsFor(s){let total=0,done=0;Object.values(s.schedule||{}).forEach(l=>l.forEach(a=>{total+=blockMin(a);if(a.done)done+=blockMin(a)}));return{total:total/60,done:done/60}}
function reviewMinutesFor(v){if(v==='Light')return 5;if(v==='Heavy')return 20;return 10}
function learnMinutesFor(v){if(v==='Mostly Videos')return{watch:30,practice:10};if(v==='More Videos')return{watch:25,practice:15};if(v==='More Practice')return{watch:15,practice:30};if(v==='Mostly Practice')return{watch:10,practice:40};if(v==='More of Both')return{watch:30,practice:30};return{watch:20,practice:20}}
function vocabMinutesFor(v){if(v==='Mostly Vocab / Practice Problems')return 30;if(v==='More Vocab / Practice Problems')return 20;if(v==='More Concepts / Word Problems')return 10;if(v==='Mostly Concepts / Word Problems')return 5;return 15}
function vocabMixFor(v){if(v==='Mostly Vocab / Practice Problems')return{drill:4,word:1};if(v==='More Vocab / Practice Problems')return{drill:3,word:2};if(v==='More Concepts / Word Problems')return{drill:2,word:3};if(v==='Mostly Concepts / Word Problems')return{drill:1,word:4};return{drill:2,word:2}}
function fmtMin(m){m=Math.round(m||0);if(m<60)return m+' min';const h=Math.floor(m/60),r=m%60;return h+' h'+(r?' '+r+' min':'')}
/* Shown planned time of a block. A Watch block planned at more than 90 min (only a long saved video makes one) counts as 90, watched or not, whatever video is attached now, so neither finishing it nor changing its video changes a total (the saved number is not rewritten: old plans stay as they are and only newly set estimates are capped, see videoWatchMin). */
function blockMin(a){return a.type==='Watch'&&a.durationMin>90?90:a.durationMin}
function dayMinutes(l){return(l||[]).reduce((n,a)=>n+(blockMin(a)||0),0)}
function goAdd(){draft={isEdit:false,id:null,name:'',mode:'Exam',endDate:'',difficulty:'Moderate',topics:[],materials:[],scheduleGoal:'Learn new topics in order',reviewAmount:'Moderate',learnBalance:'Balanced',vocabBalance:'Balanced',topicsPerDay:1,autoFill:flag('autoDays'),offDays:[],dayMins:{},topicDays:{}};planOrigin=topicFirst()?viewOrigin():null;state.view='plan';if(planOrigin)enterForm();else render()}
/* Daily pace = the plan's existing 'Topics per day' setting. These helpers just open the plan editor on that control. */
function paceOf(s){const p=futurePicks(s);if(p.length)return p.length+(p.length===1?' day':' days')+' picked on the calendar, '+fmtMin(p.reduce((n,d)=>n+pickedDays(s).map[d],0));if(autoDays(s))return 'days fill automatically';const n=s.topicsPerDay!=null?Number(s.topicsPerDay):(s.scheduleGoal==='Cram before end date'?2:1);return n+(n===1?' topic':' topics')+' per day'}
function editPace(id){goEdit(id);if(draft&&draft.id===id){draft.moreOpen=true;if(autoDays(draft))draft.calOpen=true;render()}}
function goEdit(id){const s=state.subjects.find(x=>x.id===id);if(!s||refusePaused(s))return;
// Editing pace replaces the draft. Never point Back at the previous, now missing editor.
if(state.view==='settings'&&['review','plan'].includes(settingsOrigin?.view))settingsOrigin=null;
draft={isEdit:true,id:s.id,name:s.name,mode:s.mode,endDate:s.endDate,difficulty:s.difficulty,topics:[...(s.topics||[])],materials:JSON.parse(JSON.stringify(s.materials||[])),scheduleGoal:s.scheduleGoal||'Learn new topics in order',reviewAmount:(s.reviewAmount==='None'||s.reviewAmount==='Extra Heavy'?'Moderate':(s.reviewAmount||'Moderate')),learnBalance:(s.learnBalance==='Balanced - Inbetween'?'Balanced':(s.learnBalance||'Balanced')),vocabBalance:(s.vocabBalance==='Mostly Vocab / Concepts'?'Mostly Vocab / Practice Problems':s.vocabBalance==='More Vocab / Concepts'?'More Vocab / Practice Problems':s.vocabBalance==='More Topics'?'More Concepts / Word Problems':s.vocabBalance==='Mostly Topics'?'Mostly Concepts / Word Problems':(s.vocabBalance==='Balanced - Inbetween'?'Balanced':(s.vocabBalance||'Balanced'))),topicsPerDay:(s.topicsPerDay!=null?Number(s.topicsPerDay):(s.scheduleGoal==='Cram before end date'?2:1)),autoFill:s.autoFill===true,offDays:[...(s.offDays||[])],dayMins:{...(s.dayMins||{})},topicDays:Object.fromEntries((s.topics||[]).filter(t=>peekMeta(s,t).days>1).map(t=>[t,peekMeta(s,t).days]))};planOrigin=topicFirst()?viewOrigin():null;state.view='plan';if(planOrigin)enterForm();else render()}
function openInSchedule(sid,t){const s=state.subjects.find(x=>x.id===sid);if(!s)return;let d=selectedDayISO;if(!topicsOnDay(s,d).some(x=>x.t===t)){const f=firstDay(s,t);if(f!=='9999')d=f}state.currentSubjectId=sid;state.view='subject';subjectTab='schedule';flashIndex=0;flashFlipped=false;gotoDay(d);const el=[...document.querySelectorAll('#app article.tc')].find(a=>a.getAttribute('data-topic')===t&&a.getAttribute('data-sid')===sid&&a.querySelector('.tc-chk[type=checkbox]'))||[...document.querySelectorAll('#app article.tc')].find(a=>a.getAttribute('data-topic')===t&&a.getAttribute('data-sid')===sid);if(el){el.scrollIntoView({block:'center'});el.classList.add('tc-flash');setTimeout(()=>el.classList.remove('tc-flash'),2200);const b=el.querySelector('.tc-name');if(b)b.focus({preventScroll:true})}}
function openSubject(id){if(id!==state.currentSubjectId)noteFind='';state.currentSubjectId=id;state.view='subject';subjectTab='schedule';flashIndex=0;flashFlipped=false;jumpOnRender=true;render()}
function removeTopic(i){draft.topics.splice(i,1);render()}

function addSamplePlan(){const d=new Date();d.setDate(d.getDate()+10);goAdd();draft.name='Sample: Algebra review';draft.topics=['Factoring','Exponent Rules','Logs, Ln, & Exponents','Quadratic Formula'];draft.endDate=isoLocal(d);const sb=savePlan();if(sb)openSubject(sb.id)}
function addMaterialName(){const el=document.getElementById('matName');const v=(el.value||'').trim();if(!v)return;draft.materials.push({id:uid(),name:v,size:0,isFile:false});el.value='';render()}
function addWebsiteLink(){const lab=document.getElementById('webLabel');const link=document.getElementById('webLink');const label=(lab.value||'').trim();const url=normUrl(link.value);if(!url)return;if(!safeUrl(url)){toast('That link type is not allowed. Use a web address like https://example.com');return}draft.materials.push({id:uid(),name:label||url,url,isFile:false});lab.value='';link.value='';render()}
function addMaterialNameSubject(){const s=curSubject();const el=document.getElementById('matNameSub');const v=(el.value||'').trim();if(!v||!s||refusePaused(s))return;s.materials.push({id:uid(),name:v,size:0,isFile:false});el.value='';save();render()}
function addWebsiteLinkSubject(){const s=curSubject();const lab=document.getElementById('webLabelSub');const link=document.getElementById('webLinkSub');const label=(lab.value||'').trim();const url=normUrl(link.value);if(!url||!s||refusePaused(s))return;if(!safeUrl(url)){toast('That link type is not allowed. Use a web address like https://example.com');return}s.materials.push({id:uid(),name:label||url,url,isFile:false});lab.value='';link.value='';save();render()}
function removeMaterialDraft(id){draft.materials=draft.materials.filter(m=>m.id!==id);render()}
function removeMaterialSubject(id){const s=curSubject();if(!s||refusePaused(s))return;dropFile(id,s.id);s.materials=(s.materials||[]).filter(m=>m.id!==id);save();render()}
function curSubject(){return state.subjects.find(s=>s.id===state.currentSubjectId)}
let _idb=null;
function idb(){if(_idb)return _idb;_idb=new Promise((res,rej)=>{try{const q=indexedDB.open('studyHallDemo_files',1);q.onupgradeneeded=()=>{q.result.createObjectStore('files',{keyPath:'id'})};q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error);q.onblocked=()=>rej(new Error('blocked'))}catch(e){rej(e)}});_idb.catch(()=>{_idb=null});return _idb}
function idbTx(mode,fn){return idb().then(db=>new Promise((res,rej)=>{const tx=db.transaction('files',mode);let rq;try{rq=fn(tx.objectStore('files'))}catch(e){rej(e);return}tx.oncomplete=()=>res(rq&&rq.result!==undefined?rq.result:undefined);tx.onerror=()=>rej(tx.error);tx.onabort=()=>rej(tx.error)}))}
/* A shared-computer sign-in keeps everything in this tab's sessionStorage, which ends with the tab. IndexedDB would stay on the computer, so files never go there: callers keep the file inside the plan instead. */
function sharedTab(){return STORE!==localStorage}
function idbPut(id,dataUrl){return sharedTab()?Promise.reject(new Error('shared computer')):idbTx('readwrite',st=>st.put({id,dataUrl,t:Date.now()}))}
function idbGet(id){return idbTx('readonly',st=>st.get(id)).then(r=>r&&r.dataUrl||null)}
function idbDel(id){return idbTx('readwrite',st=>st.delete(id)).catch(()=>{})}
/* Attached files are shared by everything saved in this browser: guest plans, each account's plans, plans set aside while an account is deleted, unfinished reviews. Never delete one that another saved copy still names. */
function savedElsewhere(){let out='',ok=true;[()=>localStorage,()=>sessionStorage].forEach(get=>{try{const st=get();for(let i=0;i<st.length;i++){const k=st.key(i);if(/^studyHallDemo_/.test(k)&&k!=='studyHallDemo_v1_premerge_backup'&&!(st===STORE&&(k===STORE_KEY||k===STORE_KEY+'_base')))out+=st.getItem(k)+'\n'}}catch(e){ok=false}});return ok?out:null}
function namesFile(text,id){return text===null||text.includes(JSON.stringify(id))}
function dropFile(id,planId){if(state.subjects.some(s=>s.id!==planId&&(s.materials||[]).some(m=>m.id===id))||namesFile(savedElsewhere(),id))return;return idbDel(id)}
/* After Clear all data: every file except those another saved copy (guest plans, another account) still names. */
async function dropUnusedFiles(){try{const keys=await idbKeys(),other=savedElsewhere();for(const k of keys)if(!namesFile(other,k)&&!state.subjects.some(s=>(s.materials||[]).some(m=>m.id===k)))await idbDel(k)}catch(e){}}
function idbKeys(){return idbTx('readonly',st=>st.getAllKeys())}
function hasData(m){return !!(m.dataUrl||m.stored==='idb')}
let migrating=false;
/* home: the storage key when the whole job began. After a sign-in or sign-out nothing more is written. files gets the ids written, so that bringIn can remove them again. */
async function migrateList(list,home,files=[]){let changed=false;for(const sb of list){if(!sb||typeof sb!=='object'||!Array.isArray(sb.materials))continue;for(const m of sb.materials){if(STORE_KEY!==home)return changed;if(!m||typeof m!=='object'||!m.dataUrl||m.stored==='idb')continue;if(!m.id)m.id=uid();try{await idbPut(m.id,m.dataUrl)}catch(e){continue}delete m.dataUrl;m.stored='idb';changed=true;files.push(m.id)}}return changed}
async function migrateFiles(){if(migrating)return;migrating=true;try{if(await migrateList(state.subjects,STORE_KEY))save()}finally{migrating=false}}
/* Removes files no saved copy names any more. A new file is left alone for a week: another tab may still be building the plan it belongs to. */
const FILE_KEEP_MS=7*864e5;let gcAfterSync=false;
async function gcFiles(){if(loadCorrupt)return;try{const keep=new Set();state.subjects.forEach(sb=>(sb.materials||[]).forEach(m=>keep.add(m.id)));const keys=await idbKeys(),other=savedElsewhere();for(const k of keys)if(!keep.has(k)&&!namesFile(other,k)){const f=await idbTx('readonly',st=>st.get(k));if(f&&Date.now()-(f.t||0)>FILE_KEEP_MS)await idbDel(k)}}catch(e){}}
async function stateWithFiles(bad=[]){const copy=JSON.parse(JSON.stringify(state));for(const sb of copy.subjects)for(const m of(sb.materials||[])){if(m.stored==='idb'){try{m.dataUrl=await idbGet(m.id)}catch(e){m.dataUrl=null;bad.push(m.name)}}delete m.stored}return copy}
/* Reading a file takes a moment. Meanwhile a sync or another tab can replace the plan objects, and the student can sign out. So the plan is looked up again by id (sid) at the end, and a file never goes into another person's data or onto a shared computer.
   `fresh`: files of a plan that was built a moment ago. They belong to it even if Premium ended in between. */
function handleFiles(files,target,sid,fresh){const arr=Array.from(files||[]);if(!arr.length)return;const home=STORE_KEY,dr=draft&&draft.materials===target?draft:null;if(!dr&&!sid)sid=(state.subjects.find(s=>s.materials===target)||(state.view==='subject'&&curSubject())||{}).id;if(!dr&&!fresh&&refusePaused(planById(sid)))return;
const mk=(f,dataUrl)=>{const m={id:uid(),name:f.name,size:f.size,isFile:true,dataUrl:dataUrl||null};if(!dataUrl||STORE_KEY!==home)return Promise.resolve(m);return idbPut(m.id,dataUrl).then(()=>{delete m.dataUrl;m.stored='idb';return m}).catch(()=>m)};const promises=arr.map(f=>new Promise(res=>{if(f.size<4*1024*1024){const r=new FileReader();r.onload=()=>res(mk(f,r.result));r.onerror=()=>res(mk(f,null));r.readAsDataURL(f)}else res(mk(f,null))}));Promise.all(promises).then(items=>{const s=dr?null:state.subjects.find(x=>x.id===sid),to=STORE_KEY!==home?null:dr?(draft===dr?dr.materials:null):s&&(s.materials=s.materials||[]);if(!to){items.forEach(m=>{if(m.stored)idbDel(m.id)});toast((items.length===1?'The file was':'The files were')+' not added, because the plan was closed first.');return}if(s&&!fresh&&planPaused(s)){items.forEach(m=>{if(m.stored)idbDel(m.id)});toast(pausedText()+' The file was not added.',5200);return}items.forEach(it=>to.push(it));save();render();toast((items.length===1?'File added':'Files added')+(sharedTab()?'. Files stay on this shared computer only until you sign out, so keep your own copy.':''))})}
function fmtSize(b){if(!b)return'';if(b<1024)return b+' B';if(b<1024*1024)return (b/1024).toFixed(1)+' KB';return (b/1024/1024).toFixed(2)+' MB'}
function downloadMaterial(id,inDraft){let list=inDraft?draft.materials:(curSubject()?.materials||[]);const m=list.find(x=>x.id===id);if(!m)return;if(m.url){const u=safeUrl(m.url);if(u)window.open(u,'_blank','noopener');return}const go=d=>{const a=document.createElement('a');a.href=d;a.download=m.name;a.click()};if(m.dataUrl){go(m.dataUrl);return}if(m.stored==='idb')idbGet(m.id).then(d=>{if(d)go(d);else toast('File data not found')}).catch(()=>toast('Could not read the stored file'))}
function matListHTML(materials,removeFn,inDraft){if(!materials.length)return '<div class="small">No materials yet.</div>';return '<div class="matgrid">'+materials.map(m=>{const link=safeUrl(m.url);let host='';if(link){try{host=new URL(m.url).hostname.replace(/^www\./,'')}catch(e){}}const meta=link?host:(m.size?fmtSize(m.size):'')+(m.isFile&&!hasData(m)&&m.size>0?(m.size>=4*1024*1024?' \u00b7 over 4 MB, name only':' \u00b7 name only (storage was full)'):'');return '<div class="matcard"><div style="min-width:0"><div class="matname">'+(link?'<a href="'+esc(m.url)+'" target="_blank" rel="noopener">'+esc(m.name)+'</a>':esc(m.name))+'</div><div class="small">'+(link?'Link \u00b7 ':m.isFile?'File \u00b7 ':'Note \u00b7 ')+esc(meta)+'</div></div><span class="flex">'+((hasData(m))?'<button class="btn-ghost btn-small" onclick="downloadMaterial(\''+m.id+'\','+(inDraft?'true':'false')+')">Download</button>':'')+'<button class="xbtn" onclick="'+removeFn+'(\''+m.id+'\')" aria-label="Remove '+esc(m.name)+'">\u00d7</button></span></div>'}).join('')+'</div>'}
function dropZoneHTML(zoneId,inputId){return '<div class="dropzone" id="'+zoneId+'"><b>Drag and drop files here</b><div class="small">or</div><button class="btn btn-small" style="margin-top:8px" onclick="clickEl(\''+inputId+'\')">Browse</button><input type="file" id="'+inputId+'" multiple style="display:none"></div>'}
function bindDropZone(zoneId,inputId,target){const z=document.getElementById(zoneId);const inp=document.getElementById(inputId);if(!z||!inp)return;z.addEventListener('dragover',e=>{e.preventDefault();z.classList.add('drag-over')});z.addEventListener('dragleave',()=>z.classList.remove('drag-over'));z.addEventListener('drop',e=>{e.preventDefault();z.classList.remove('drag-over');handleFiles(e.dataTransfer.files,target)});inp.addEventListener('change',()=>{handleFiles(inp.files,target);inp.value=''})}
function setDone(a,v){a.done=!!v;if(v)a.doneAt=todayISO();else delete a.doneAt}
function bump(k,n,date){const d=date||todayISO();const x=state.activity[d]=state.activity[d]||{};x[k]=(x[k]||0)+n}
function hashStr(str){let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)}return Math.abs(h)}
function rng(seed){let t=hashStr(seed)||12345;return()=>{t+=0x6D2B79F5;let x=t;x=Math.imul(x^x>>>15,x|x>>>1);x^=x+x>>>7;x^=x+x>>>14;return((x>>>0)/4294967296)}}
/* ---- Topic-specific practice questions ---- */
function gcd(a,b){a=Math.abs(a);b=Math.abs(b);return b?gcd(b,a%b):a}
function fr(n,d){const g=gcd(n,d)||1;n/=g;d/=g;if(d<0){n=-n;d=-d}return d===1?String(n):n+'/'+d}
function ri(r,lo,hi){return lo+Math.floor(r()*(hi-lo+1))}
function sn(n){return n<0?'- '+(-n):'+ '+n}
function rangeFor(level){return level==='Easy'?5:level==='Hard'?12:9}
const TRIG=[['sin',0,'0'],['sin',30,'1/2'],['sin',45,'sqrt(2)/2',0.7071],['sin',60,'sqrt(3)/2',0.866],['sin',90,'1'],['sin',180,'0'],['cos',0,'1'],['cos',30,'sqrt(3)/2',0.866],['cos',45,'sqrt(2)/2',0.7071],['cos',60,'1/2'],['cos',90,'0'],['cos',180,'-1'],['tan',0,'0'],['tan',30,'sqrt(3)/3',0.5774],['tan',45,'1'],['tan',60,'sqrt(3)',1.732]];
const TRIPLES=[[3,4,5],[5,12,13],[8,15,17],[7,24,25],[6,8,10]];
const OEN=['Even','Odd','Neither'];
function topicKey(t){return String(t||'').toLowerCase().replace(/^vocab: /,'').trim()}
function isCalcPlan(s){const n=planText(s);return /\bcalc/i.test(n)&&!/\bpre[- ]?calc/i.test(n)}
/* A calculus topic known by its full name (entries marked first in catalog/qlib-math.js). Checked before the loose one-word patterns of QLIB and KB, which would give "Partial fractions" fraction arithmetic. */
function calcTopic(t,s){const k=topicKey(t);return MATH_EXTRA.find(c=>c.first&&(c.re.test(k)||(c.calcRe&&c.calcRe.test(k)&&isCalcPlan(s))))||null}
function looseCat(t){const k=topicKey(t);return QLIB.find(c=>!c.first&&c.re.test(k))}
function topicCat(t,s){return calcTopic(t,s)||looseCat(t)}
/* Practice answered before topics got material by recognized topic (or before the calculus entries) has marks but no a.qv. It keeps the old questions, so each mark stays with the question it was earned on, until "New set" or "Retry". */
function oldMarks(a){const n=o=>o&&Object.keys(o).length;return !a.qv&&!!(n(a.correct)||n(a.mFirst)||n(a.mMiss))}
let tries={};
function ansText(q){return q.kind==='mc'?String.fromCharCode(65+q.ans)+'. '+q.opts[q.ans]:String(q.ans)}
function startPractice(aid){const s=curSubject();if(refusePaused(s))return;Object.values(s.schedule).forEach(l=>l.forEach(a=>{if(a.id===aid)a.started=true}));save();render()}
function clearAnswers(aid){document.querySelectorAll('input[id^="qa-'+aid+'-"]').forEach(e=>e.value='');Object.keys(tries).forEach(k=>{if(k.indexOf(aid+'-')===0)delete tries[k]})}
/* The days of a split topic start at sets 0, 1, 2, so a new mini test skips the sets of the other days. If the library is too small for that, it would be the test just taken: then the next set is used. */
function newSetStep(a,s){const n=a.parts>1&&(a.qv>2||miniOn())?a.parts:1;if(n<2)return 1;const qs=k=>questionsFor({...a,qv:6,practiceSet:(a.practiceSet||0)+k},s).map(q=>q.q),now=qs(0);return qs(n).some(q=>now.includes(q))?1:n}
function newSet(aid){const s=curSubject();if(refusePaused(s))return;clearAnswers(aid);Object.values(s.schedule).forEach(l=>l.forEach(a=>{if(a.id===aid){a.practiceSet=(a.practiceSet||0)+newSetStep(a,s);a.correct={};delete a.mFirst;delete a.mMiss;/* no marks left, so the next test may be chosen the newest way */if(a.qv>2||miniOn()){delete a.qv;/* a new test also follows the plan's level and mix of today */const now=topicPlan(s,baseTopic(a)).find(x=>x.type==='Practice');['level','drillCount','wordCount'].forEach(k=>{a[k]=now[k]})}a.started=true}}));save();render()}
function retryPractice(aid){const s=curSubject();if(refusePaused(s))return;const b=findBlock(aid).a;if(b&&questionVersion(b)>2&&!miniMayRepeat(b))return newSet(aid);clearAnswers(aid);Object.values(s.schedule).forEach(l=>l.forEach(a=>{if(a.id===aid){a.correct={};delete a.mFirst;delete a.mMiss}}));save();render()}
function swTask(){const sw=state.stopwatch;if(!sw.task)return null;const f=findBlock(sw.task.aid,sw.task.sid);return f.a?f:null}
function credit(ms,date){const sec=Math.floor(ms/1000);if(sec<=0)return;bump('sec',sec,date);const t=swTask();if(t)t.a.actualSec=(t.a.actualSec||0)+sec}
function swDisplay(){const sw=state.stopwatch,now=Date.now();const el=sw.running?sw.elapsed+(now-sw.lastStart):sw.elapsed;let text=fmtStop(el);if(sw.focusKind)text=fmtBreak(sw.focusEnd?sw.focusEnd-now:sw.focusLeft);return{el,text}}
function beep(){if(PRO){PRO.play();return}try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const c=new C(),o=c.createOscillator(),g=c.createGain();o.frequency.value=880;g.gain.value=0.08;o.connect(g);g.connect(c.destination);o.start();o.stop(c.currentTime+0.4)}catch(e){}}
function fmtBreak(ms){const t=Math.max(0,Math.ceil(ms/1000));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0')}
function fmtStop(ms){const s=Math.floor(ms/1000);const hh=Math.floor(s/3600),mm=Math.floor((s%3600)/60),ss=s%60;return String(hh).padStart(2,'0')+':'+String(mm).padStart(2,'0')+':'+String(ss).padStart(2,'0')}
function fmtLogged(sec){const hh=Math.floor(sec/3600),mm=Math.floor((sec%3600)/60),ss=sec%60;return hh+':'+String(mm).padStart(2,'0')+':'+String(ss).padStart(2,'0')}
function addQuick(){const el=document.getElementById('quickInput');const v=(el.value||'').trim();if(!v)return;state.quickTasks.push({id:uid(),text:v,done:false,date:todayISO()});el.value='';save();render()}
function toggleQuick(id){const t=state.quickTasks.find(x=>x.id===id);if(t)t.done=!t.done;save();render()}
function setDay(iso){selectedDayISO=iso;const sb=state.view==='subject'?curSubject():null;if(sb&&!planPaused(sb)){sb.expanded=sb.expanded||{};sb.expanded[iso]=true;save()}render()}
function setWeek(dir){weekOffset+=dir;render()}
function gotoDay(iso){if(!/^\d{4}-\d{2}-\d{2}$/.test(iso||''))return;if(state.view==='subject')iso=clampDay(iso,curSubject());selectedDayISO=iso;weekOffset=Math.round((new Date(mondayOf(iso)+'T12:00:00')-new Date(mondayOf(todayISO())+'T12:00:00'))/6048e5);const sb=state.view==='subject'?curSubject():null;if(sb&&!planPaused(sb)&&iso<todayISO()){sb.expanded=sb.expanded||{};sb.expanded[iso]=true;save()}render()}
/* Plan page: the Schedule tab is one continuous page of every week of the plan. The day changer only moves inside the plan's dates. */
function planBounds(s){const k=Object.keys((s&&s.schedule)||{}).sort();return k.length?{min:k[0],max:k[k.length-1]}:null}
function clampDay(iso,s){const b=planBounds(s);if(!b)return iso;return iso<b.min?b.min:iso>b.max?b.max:iso}
function weekIdx(iso,b){return Math.round((new Date(mondayOf(iso)+'T12:00:00')-new Date(mondayOf(b.min)+'T12:00:00'))/6048e5)+1}
function weekText(iso,b){if(!b)return '';const m=mondayOf(iso),e=addDays(m,6);const f=x=>new Date(x+'T12:00:00').toLocaleDateString(undefined,{month:'short',day:'numeric'});return 'Week '+weekIdx(iso,b)+' of '+weekIdx(b.max,b)+' · '+f(m)+' – '+f(e)}
const reduceMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
let spyLock=0,spyRaf=0,jumpOnRender=false;
function goDay(iso){closeDayPicker(true);const s=curSubject();iso=clampDay(iso,s);selectedDayISO=iso;weekOffset=Math.round((new Date(mondayOf(iso)+'T12:00:00')-new Date(mondayOf(todayISO())+'T12:00:00'))/6048e5);paintDayNav();const lv=document.getElementById('dayLive');if(lv)lv.textContent=weekText(iso,planBounds(s))+', '+fmtDate(iso);scrollToDay(true)}
function shiftDay(n){goDay(addDays(selectedDayISO,Number(n)))}
function pickDay(iso){if(!/^\d{4}-\d{2}-\d{2}$/.test(iso||'')){paintDayNav();return}goDay(iso)}
let sizeRO=null,roDn=null;
function syncDaynavH(){const dn=document.querySelector('.daynav');if(window.ResizeObserver){if(!sizeRO){sizeRO=new ResizeObserver(()=>{syncTopbarH();const d=document.querySelector('.daynav');document.documentElement.style.setProperty('--dnh',(d?d.offsetHeight:0)+'px')});const tb=document.querySelector('.topbar');if(tb)sizeRO.observe(tb)}if(dn&&dn!==roDn){roDn=dn;sizeRO.observe(dn)}}document.documentElement.style.setProperty('--dnh',(dn?dn.offsetHeight:0)+'px')}
function scrollToDay(smooth){if(state.view!=='subject'||subjectTab!=='schedule')return;syncTopbarH();syncDaynavH();const el=document.querySelector('#app section.day[data-day="'+selectedDayISO+'"]')||document.getElementById('tabpanel');if(!el)return;const sm=smooth===true&&!reduceMotion();spyLock=sm?Date.now()+1500:0;el.scrollIntoView({block:'start',behavior:sm?'smooth':'auto'})}
function paintDayNav(){const dn=document.querySelector('.daynav');if(!dn)return;const s=curSubject(),b=planBounds(s),sel=selectedDayISO,t=todayISO();const c=dn.querySelector('.daynav-day');if(c)c.textContent=dn.classList.contains('tf-date')?compactDay(sel):(sel===t?'Today · ':'')+fmtDate(sel);const w=dn.querySelector('.daynav-week');if(w)w.textContent=weekText(sel,b);const inp=dn.querySelector('input[type=date]');if(inp&&document.activeElement!==inp)inp.value=sel;const ae=document.activeElement;dn.querySelectorAll('button[data-step]').forEach(x=>{const st=Number(x.getAttribute('data-step'));x.disabled=!b||(st<0&&sel<=b.min)||(st>0&&sel>=b.max)});const tb=dn.querySelector('button[data-today]');if(tb)tb.disabled=!b||clampDay(t,s)===sel;if(ae&&ae.disabled&&dn.contains(ae)){const c2=dn.querySelector('.daynav-cur');if(c2)c2.focus({preventScroll:true})}}
function spyUpdate(){if(state.view!=='subject'||subjectTab!=='schedule')return;const secs=document.querySelectorAll('#app section.day[data-day]');if(!secs.length)return;const tb=document.querySelector('.topbar'),dn=document.querySelector('.daynav');const line=(tb?tb.getBoundingClientRect().bottom:0)+(dn?dn.offsetHeight:0)+16;let cur=secs[0];for(const el of secs){if(el.getBoundingClientRect().top<=line)cur=el;else break}const d=cur.getAttribute('data-day');if(d&&d!==selectedDayISO){selectedDayISO=d;weekOffset=Math.round((new Date(mondayOf(d)+'T12:00:00')-new Date(mondayOf(todayISO())+'T12:00:00'))/6048e5);paintDayNav()}}
function onSchedScroll(){if(spyRaf||Date.now()<spyLock)return;spyRaf=requestAnimationFrame(()=>{spyRaf=0;if(Date.now()>=spyLock)spyUpdate()})}
function compactDay(iso){
  if(iso===todayISO())return 'Today, '+shortDate(iso);
  return new Date(iso+'T12:00:00').toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'});
}
function topicDayNav(sel,b,t,dis){
  const step=(n,text,label)=>'<button class="btn-ghost btn-small" data-step="'+n+'" onclick="shiftDay('+n+')" aria-label="'+label+'"'+dis(n)+'>'+text+'</button>';
  return '<div class="daynav tf-date" role="group" aria-label="Choose day">'
    +step(-1,'&lsaquo;','Previous day')
    +'<details><summary class="daynav-cur"><span class="sr-only">Choose date: </span><b class="daynav-day">'+esc(compactDay(sel))+'</b><span aria-hidden="true">&#9662;</span></summary>'
    +'<div class="tf-picker"><span class="daynav-week small">'+weekText(sel,b)+'</span>'
    +'<form class="tf-jump"><input type="date" required value="'+sel+'"'+(b?' min="'+b.min+'" max="'+b.max+'"':' disabled')+' aria-label="Jump to a date">'
    +'<button type="submit" class="btn btn-small"'+(b?'':' disabled')+'>Go</button></form>'
    +'<div class="flex">'+step(-7,'&lsaquo; Week','Previous week')+step(7,'Week &rsaquo;','Next week')+'</div></div></details>'
    +'<span id="dayLive" class="sr-only" aria-live="polite"></span>'+step(1,'&rsaquo;','Next day')
    +'<button class="btn btn-small" data-today="1" onclick="goToday()"'+(!b||clampDay(t,curSubject())===sel?' disabled':'')+'>Today</button></div>';
}
// Date fields emit change for individual segments. Wait for Go or Enter.
document.addEventListener('submit',e=>{
  if(!e.target.matches('.tf-jump'))return;
  e.preventDefault();
  pickDay(e.target.querySelector('input').value);
});
// Keep the date picker clear of both sticky bars even if opened near the fold.
document.addEventListener('toggle',e=>{
  if(!e.target.matches('.tf-date details'))return;
  const menu=e.target.querySelector('.tf-picker');
  if(!e.target.open){menu.querySelector('input').value=selectedDayISO;return}
  const top=document.querySelector('.topbar').getBoundingClientRect().bottom;
  const nav=document.querySelector('.nav');
  const bottom=getComputedStyle(nav).position==='fixed'?nav.getBoundingClientRect().top:innerHeight;
  menu.style.maxHeight=Math.max(60,bottom-top-e.target.offsetHeight-16)+'px';
  const over=menu.getBoundingClientRect().bottom-bottom+6;
  if(over>0)window.scrollBy(0,over);
},true);
function closeDayPicker(focus){
  const menu=document.querySelector('.tf-date details[open]');
  if(menu){menu.open=false;if(focus)menu.querySelector('summary').focus({preventScroll:true})}
}
document.addEventListener('click',e=>{if(!e.target.closest('.tf-date details'))closeDayPicker(false)});
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape')return;
  closeDayPicker(true);
  const timer=document.querySelector('.topic-first details.tmenu[open]');
  if(timer){timer.open=false;timer.querySelector('summary').focus({preventScroll:true})}
});
function planDayNav(){const s=curSubject(),b=planBounds(s),t=todayISO(),sel=selectedDayISO;const dis=(st)=>!b||(st<0&&sel<=b.min)||(st>0&&sel>=b.max)?' disabled':'';if(topicFirst())return topicDayNav(sel,b,t,dis);return '<div class="daynav" role="group" aria-label="Choose day"><button class="btn-ghost btn-small" data-step="-7" onclick="shiftDay(-7)" aria-label="Previous week"'+dis(-7)+'>&laquo; Week</button><button class="btn-ghost btn-small" data-step="-1" onclick="shiftDay(-1)" aria-label="Previous day"'+dis(-1)+'>&lsaquo; Day</button><span class="daynav-cur" tabindex="-1"><b class="daynav-day">'+(sel===t?'Today · ':'')+fmtDate(sel)+'</b><span class="daynav-week small">'+weekText(sel,b)+'</span></span><span id="dayLive" class="sr-only" aria-live="polite"></span><button class="btn-ghost btn-small" data-step="1" onclick="shiftDay(1)" aria-label="Next day"'+dis(1)+'>Day &rsaquo;</button><button class="btn-ghost btn-small" data-step="7" onclick="shiftDay(7)" aria-label="Next week"'+dis(7)+'>Week &raquo;</button><button class="btn btn-small" data-today="1" onclick="goToday()"'+(!b||clampDay(t,s)===sel?' disabled':'')+'>Today</button><input type="date" value="'+sel+'"'+(b?' min="'+b.min+'" max="'+b.max+'"':' disabled')+' aria-label="Jump to a date" onchange="pickDay(this.value)"></div>'}
function goToday(){if(state.view==='subject'&&subjectTab==='schedule'){goDay(todayISO());return}weekOffset=0;selectedDayISO=todayISO();render();scrollToDay()}
function applySettings(){let hex=(document.getElementById('hexInput').value||'').trim()||'#121214';let badHex=false;if(!/^#[0-9a-f]{6}$/i.test(hex)){badHex=true;hex=state.settings.themeColor}state.settings.themeColor=hex;state.settings.autoAccent=document.getElementById('autoAccent').checked;applyTheme();save();render();toast(badHex?'Hours saved. Color must look like #121214 - kept your previous color.':'Settings applied',badHex?4000:2600)}
function pickSwatch(c){state.settings.themeColor=c;applyTheme();save();render()}
function icsEsc(t){return String(t).replace(/\\/g,'\\\\').replace(/;/g,'\;').replace(/,/g,'\\,').replace(/\r?\n/g,'\\n')}
function icsFold(l){const out=[];while(l.length>70){out.push(l.slice(0,70));l=' '+l.slice(70)}out.push(l);return out.join('\r\n')}
function icsDate(iso){return iso.replace(/-/g,'')}
function exportICS(){const body=buildICS();if(body.indexOf('BEGIN:VEVENT')<0){backupSay('There are no upcoming study days to add to a calendar yet.');return}const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([body],{type:'text/calendar'}));a.download='studyhall-schedule.ics';a.click();backupSay('Calendar file downloaded')}
/* Signing in or out while a file is being read or made: what was started for one account must never end in another. */
let ownerTurn=0;/* counts every switch, so signing in and out again is noticed too */
function sameOwner(){const n=ownerTurn,k=STORE_KEY,st=STORE;return()=>n===ownerTurn&&k===STORE_KEY&&st===STORE}
const OWNER_MSG='You signed in or out in the meantime, so this was cancelled. Nothing was changed. Please try again.';
function exportData(){const mine=sameOwner(),bad=[];return stateWithFiles(bad).then(d=>{if(!mine())return backupSay(OWNER_MSG,8000);const blob=new Blob([JSON.stringify(d,null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='study-planner.json';a.click();if(bad.length){toastSticky((bad.length===1?'1 file':bad.length+' files')+' could not be read, so this backup is not complete. Your plans are in it. Reload the page and save a backup again.');return}bkSet({last:Date.now(),made:Date.now()});if(state.view==='dashboard'||state.view==='settings')render();backupSay('Your browser is saving a file named study-planner. Check that it is in your Downloads folder. If you cancelled it, save again.',8000)}).catch(()=>backupSay('Could not make the backup file. Nothing was saved. Please try again.',8000))}
/* An ordinary message is ignored while a warning such as "Storage full" is showing, so the answer to its own "Save a backup file" button is added below it. The warning stays: it is still true. */
function backupSay(m,ms){const t=document.getElementById('toast');if(!t.classList.contains('toast-sticky')||t.style.display==='none')return toast(m,ms);let n=t.querySelector('.toast-note');if(!n){n=document.createElement('div');n.className='toast-note';t.appendChild(n)}n.textContent=m}
/* Backup reminder: guests (not signed in) keep everything in this browser only, so after 7 days without an export the dashboard offers one. Bookkeeping lives under its own key, never in study data. */
const BK_KEY='studyHallDemo_backup',BK_DAYS=7,BK_SNOOZE_DAYS=3;
/* Each account has its own date, in the same place as its plans (a shared computer forgets it on sign-out). Guests keep the old key. That key's older "last" date may be an account's backup, so only "made", written since the split, is trusted; "last" is still written in case of a rollback. */
function bkKey(){return STORE_KEY==='studyHallDemo_v1'?BK_KEY:BK_KEY+'_'+STORE_KEY}
function bkGet(){try{return JSON.parse(STORE.getItem(bkKey())||'{}')||{}}catch(e){return{}}}
function bkSet(o){try{STORE.setItem(bkKey(),JSON.stringify(Object.assign(bkGet(),o)))}catch(e){}}
function backupDue(){try{if(!flag('backupReminder')||!state.subjects.length||(ACC&&ACC.storage()))return false;const b=bkGet(),now=Date.now();if(!b.since){bkSet({since:now});return false}return now-Math.max(b.made||0,b.since)>=BK_DAYS*864e5&&now>=(b.snoozeUntil||0)}catch(e){return false}}
function backupSnooze(){bkSet({snoozeUntil:Date.now()+BK_SNOOZE_DAYS*864e5});render()}
function backupBannerHTML(){if(!backupDue())return '';const b=bkGet(),base=Math.max(b.made||0,b.since),days=Math.floor((Date.now()-base)/864e5);return '<div class="card" role="region" aria-label="Backup reminder" style="margin-bottom:var(--s3)"><b>Back up your plans</b><div class="small" style="margin:4px 0 10px">Your plans are saved only in this browser'+(b.made?', and your last backup was '+days+' days ago':', and there is no record of a backup of them here')+'. If the browser is cleared or you get a new device, you lose them. A backup file is a copy of your plans that you keep, so you can get them back.</div><div class="flex"><button class="btn" onclick="exportData()">Save a backup file</button><button class="btn-ghost" onclick="backupSnooze()">Remind me later</button></div></div>'}
/* Domain move notice: shown only on the old github.io address, to guests with plans (browser storage is per address, so plans do not follow to studymeadow.app). Remove after the move period. */
function moveNoticeDue(){try{if(!state.subjects.length||(ACC&&ACC.storage()))return false;if(!(window.__moveNoticeTest||/\.github\.io$/.test(location.hostname)))return false;return Date.now()>=(bkGet().moveSnoozeUntil||0)}catch(e){return false}}
function moveNoticeSnooze(){bkSet({moveSnoozeUntil:Date.now()+864e5});render()}
function moveNoticeHTML(){if(!moveNoticeDue())return '';return '<div class="card" role="region" aria-label="Moving notice" style="margin-bottom:var(--s3)"><b>StudyMeadow is moving to studymeadow.app</b><div class="small" style="margin:4px 0 10px">Your plans are saved only in this browser, and the new address keeps its own storage. Save a backup file now, then open studymeadow.app, go to Settings and tap Restore from a backup file. Accounts are not affected.</div><div class="flex"><button class="btn" onclick="exportData()">Save a backup file</button><button class="btn-ghost" onclick="moveNoticeSnooze()">Remind me tomorrow</button></div></div>'}
function backupLine(){const b=bkGet();return b.made?'Last backup: '+new Date(b.made).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'})+'. Check that you still have the file.':'No record of a backup on this device yet.'}
function prepareImport(){const mine=sameOwner();stateWithFiles().then(d=>{if(!mine())return;const el=document.getElementById('importJson');if(el)el.value=JSON.stringify(d,null,2)})}
let beforeImport=null,importFiles=[]; /* the data as it was right before the last bringIn added to it, and the ids of the files it stored */
/* Ids go into the page as they are, so a made-up backup could put its own markup there. The app only makes ids of letters, digits and - or _, so a file with anything else in an id was not made here and is refused as a whole. */
function oddIds(x){if(!x||typeof x!=='object')return false;if(!Array.isArray(x)&&['id','sid'].some(k=>Array.isArray(x[k])||(typeof x[k]==='string'&&!/^[\w-]*$/.test(x[k]))))return true;return Object.keys(x).some(k=>oddIds(x[k]))}
/* A date the app cannot read is left out: dates go into the page too. */
function plainDates(plans){const day=/^\d{4}-\d{2}-\d{2}$/;plans.forEach(x=>{if(x.schedule&&typeof x.schedule==='object')Object.keys(x.schedule).forEach(d=>{if(!day.test(d))delete x.schedule[d]});if(x.endDate&&!day.test(x.endDate))x.endDate=''})}
/* Adds saved data (a backup file or a safety copy) to what is here. It only adds: a plan, task or assignment that is already here stays as it is, and study time keeps the larger value of each day. */
async function bringIn(data){if(oddIds(data))throw new Error('ids');const home=STORE_KEY,mine=sameOwner(),plain=x=>x&&typeof x==='object'&&!Array.isArray(x),list=x=>(Array.isArray(x)?x:[]).filter(plain);const have=new Set(state.subjects.map(x=>x.id)),plans=list(data.subjects);plainDates(plans);let n=0,other=0;
const fresh=plans.filter(x=>!have.has(x.id)),files=[];
/* a file of a backup always gets a new id, so it can never replace a stored one, also when two tabs restore at once */
fresh.forEach(x=>list(x.materials).forEach(m=>{if(m.dataUrl)m.id=uid()}));
await migrateList(fresh,home,files);
/* signed in or out meanwhile: these plans belong to the data that was open before */
if(!mine()){for(const id of files)await idbDel(id);throw new Error('signed in or out meanwhile')}
importFiles=files;tabCheck();/* first take in what another tab saved, or undoing would erase it */beforeImport=JSON.stringify(state);const now=new Set(state.subjects.map(x=>x.id));
plans.forEach(x=>{if(!x.id)x.id=uid();if(now.has(x.id))return;now.add(x.id);state.subjects.push(x);n++});
/* another tab was first with this plan: its files are not needed twice */files.forEach(id=>{if(!state.subjects.some(x=>(Array.isArray(x.materials)?x.materials:[]).some(m=>m&&m.id===id)))idbDel(id)});
const add=(to,from,okay)=>{const h=new Set(to.map(x=>x.id));list(from).forEach(x=>{if(x.id&&!h.has(x.id)&&okay(x)){h.add(x.id);to.push(x);other++}})};
add(state.quickTasks,data.quickTasks,()=>true);
add(state.assignments,data.assignments,x=>typeof x.id==='string'&&typeof x.title==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x.due)&&(x.topics===undefined||Array.isArray(x.topics)));
state.assignments.forEach(x=>{if(!Array.isArray(x.topics))x.topics=[]});
if(plain(data.activity))Object.keys(data.activity).forEach(d=>{const a=data.activity[d];if(!/^\d{4}-\d{2}-\d{2}$/.test(d)||!plain(a))return;['sec','q','c'].forEach(k=>{const v=a[k],cur=state.activity[d]||{};if(typeof v==='number'&&isFinite(v)&&v>(cur[k]||0)){cur[k]=v;state.activity[d]=cur;other++}})});
normalizeState();return{plans:n,other}}
/* Put back what was here if a restore fails. A backup that does not fit must not stay in memory either: every later change would then fail to save. */
async function undoImport(){const t=beforeImport,files=importFiles;beforeImport=null;importFiles=[];if(t){state=JSON.parse(t);normalizeState();save();render()}/* only files this restore stored, and only if no saved copy names them */for(const id of files)if(!namesFile(STORE.getItem(STORE_KEY)||'',id))await dropFile(id)}
/* Restoring: a chosen file (the main way) or pasted text (tucked away) both end here. It only adds (bringIn); a bad file changes nothing. */
/* A backup file brings its files along. One that only points at a file stored in this browser was not made by the app, and that file may be someone else's. */
function readBackup(text){try{const d=JSON.parse(text);if(!d||!Array.isArray(d.subjects)||oddIds(d))return null;d.subjects.forEach(s=>s&&Array.isArray(s.materials)&&s.materials.forEach(m=>{if(m&&typeof m==='object')delete m.stored}));return d}catch(e){return null}}
async function restoreText(text,what,mine=sameOwner()){if(!mine()){backupSay(OWNER_MSG,8000);return}beforeImport=null;importFiles=[];try{const data=readBackup(text);if(!data)throw new Error('bad');const kept=data.subjects.filter(x=>x&&x.id&&state.subjects.some(s=>s.id===x.id)).length,keptTxt=kept?' '+(kept===1?'1 plan was already here and stays as it is':kept+' plans were already here and stay as they are')+' now, even if the backup has other progress.':'';const r=await bringIn(data);render();save();if(unsaved){const undone=undoImport();toastSticky('This backup is too big for this browser, so nothing was added. Your plans here are unchanged. Keep the backup file.');await undone;return}beforeImport=null;importFiles=[];migrateFiles();applyTheme();render();backupSay(r.plans?'Done. '+r.plans+' plan'+(r.plans===1?'':'s')+' added from your backup.'+keptTxt:r.other?'Done. Your tasks and study time were added from your backup.'+keptTxt:'Nothing was added.'+keptTxt,kept?8000:5000)}catch(e){if(!mine()){backupSay(OWNER_MSG,8000);return}const undone=undoImport();backupSay('That '+what+' is not a StudyMeadow backup. Nothing was changed.',5000);await undone}}
function importData(){const chk=document.getElementById('importChk');if(!chk.checked){backupSay('Tick the box to confirm first.');return}return restoreText(document.getElementById('importJson').value,'text')}
function restoreFile(el){const f=el.files&&el.files[0];el.value='';if(!f)return;const mine=sameOwner();f.text().then(t=>{if(!mine()){backupSay(OWNER_MSG,8000);return}if(!readBackup(t)){backupSay('That file is not a StudyMeadow backup. Nothing was changed.',5000);return}askConfirm('Restore from "'+f.name.replace(/\.json$/i,'')+'"? Plans, tasks and homework in this file that are not here will be added, including ones you deleted since. Each day of study history keeps the larger total. Plans you already have stay as they are. Nothing is deleted.','Restore',()=>restoreText(t,'file',mine))}).catch(()=>backupSay('Could not read that file. Nothing was changed.',5000))}
/* ---- Safety copies (flag safetyCopies): once a day the saved plans, as text, are copied to their own IndexedDB database on this device. If the saved plans are later missing or unreadable, the newest copy is brought back.
   Never on a shared computer, never sent anywhere. The last 5 days of use are kept, at most 30 days (long enough for a school break). Clear all data and deleting the account remove them. The files database is separate, so older versions of the app are unaffected. */
const COPY_DAYS=5,COPY_MS=30*864e5;let _cdb=null,copies=[],restored=false;
function copyTx(mode,fn){if(!_cdb){_cdb=new Promise((res,rej)=>{const q=indexedDB.open('studyHallDemo_safety',1);q.onupgradeneeded=()=>q.result.createObjectStore('copies',{keyPath:'id'});q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)});_cdb.catch(()=>{_cdb=null})}return _cdb.then(db=>new Promise((res,rej)=>{const tx=db.transaction('copies',mode),rq=fn(tx.objectStore('copies'));tx.oncomplete=()=>res(rq&&rq.result);tx.onerror=tx.onabort=()=>rej(tx.error)}))}
async function copiesOf(key){return((await copyTx('readonly',st=>st.getAll()))||[]).filter(c=>c.key===key).sort((a,b)=>b.at-a.at)}
async function dropCopies(key){copies=[];try{for(const c of await copiesOf(key))await copyTx('readwrite',st=>st.delete(c.id))}catch(e){}}
async function keepCopy(key,text,kind){const day=todayISO(),id=key+'|'+kind+(kind==='damaged'?'':'|'+day);if(await copyTx('readonly',st=>st.getKey(id)))return;let plans=0;if(kind==='day')plans=JSON.parse(text).subjects.length;await copyTx('readwrite',st=>st.put({id,key,kind,day,at:Date.now(),plans,text}))}
async function startCopies(){if(!flag('safetyCopies')||sharedTab())return;const key=STORE_KEY,text=lastRead,good=loadedOk;try{
if(good&&state.subjects.length){const plans=JSON.parse(text).subjects.length;if(plans)await keepCopy(key,text,'day')}
{const old=(await copyTx('readonly',st=>st.getAll())).filter(c=>c.kind==='day').sort((a,b)=>b.at-a.at),n={};for(const c of old){n[c.key]=(n[c.key]||0)+1;if(n[c.key]>COPY_DAYS||Date.now()-c.at>COPY_MS)await copyTx('readwrite',st=>st.delete(c.id))}}
if(!good&&text)await keepCopy(key,text,'damaged');
const mine=(await copiesOf(key)).filter(c=>c.kind==='day');copies=mine.map(c=>({id:c.id,key,day:c.day,list:copyPlans(c.text)}));if(!(ACC&&ACC.storage()))await restoreCopy()}catch(e){/* no IndexedDB: no copies */}}
/* Guests: at the start. Signed in: only once the account is known to be unverified (called from accounts.js), because a verified account gets its newer plans back from the cloud. */
async function restoreCopy(){if(!flag('safetyCopies')||sharedTab()||startedOk||restored)return;restored=true;const key=STORE_KEY,text=lastRead;try{const mine=(await copiesOf(key)).filter(c=>c.kind==='day'&&Date.now()-c.at<=COPY_MS);if(mine[0]&&key===STORE_KEY){const r=await bringIn(JSON.parse(mine[0].text));if(r.plans||r.other){save();if(state.view!=='plan'&&state.view!=='review')render();toastSticky('Your saved plans were '+(text?'damaged':'missing')+', so StudyMeadow brought back its copy from '+fmtDate(mine[0].day)+'. Changes made after that may be missing.')}}}catch(e){}}
function copyPlans(text){try{return(JSON.parse(text).subjects||[]).filter(x=>x&&x.id).map(x=>({id:x.id,name:String(x.name||'Plan')}))}catch(e){return[]}}
/* Only copies that hold a plan which is gone now, newest first, so the list is empty (hidden) when nothing was deleted. */
function copiesHTML(){if(!flag('copyList')||sharedTab())return '';const seen=new Set(state.subjects.map(x=>x.id)),rows=copies.filter(c=>c.key===STORE_KEY)/* never another account's */.map(c=>{const gone=c.list.filter(x=>!seen.has(x.id));gone.forEach(x=>seen.add(x.id));return{c,gone}}).filter(r=>r.gone.length);if(!rows.length)return '';return '<div class="label">Get back a deleted plan</div><div class="small" style="margin-bottom:8px">StudyMeadow keeps a copy on this device for up to 30 days. Bring back adds the plan again, with its homework but without attached files. Nothing else changes. A copy is made the first time you open StudyMeadow each day, so a plan made and deleted the same day is not here.</div>'+rows.map(r=>'<div class="trow flex space copy-row"><span class="grow"><b>'+r.gone.map(x=>esc(x.name)).join(', ')+'</b><span class="small"> as it was on '+esc(fmtDate(r.c.day))+'</span></span><button class="btn-ghost btn-small" onclick="useCopy(\''+jsq(r.c.id)+'\',\''+jsq(r.gone.map(x=>x.id).join('|'))+'\')" aria-label="Bring back '+esc(r.gone.map(x=>x.name).join(', '))+'">Bring back</button></div>').join('')}
/* ids: only the plans named on that row, and their homework. The same copy can hold other deleted plans that have a newer copy further up the list. */
async function useCopy(id,ids){const mine=sameOwner();beforeImport=null;importFiles=[];try{const c=await copyTx('readonly',st=>st.get(id));if(!c||c.key!==STORE_KEY)return;const old=JSON.parse(c.text),pick=new Set(ids.split('|')),of=(x,k)=>(Array.isArray(x)?x:[]).filter(y=>y&&pick.has(y[k])),d={subjects:of(old.subjects,'id'),assignments:of(old.assignments,'sid')};
/* deleting a plan deleted its files, so leave out the entries that would open nothing */const have=new Set(await idbKeys());if(!mine())throw new Error('signed in or out meanwhile');let lost=0;d.subjects.forEach(s=>{if(Array.isArray(s.materials))s.materials=s.materials.filter(m=>{const gone=m&&m.stored==='idb'&&!m.dataUrl&&!have.has(m.id);if(gone)lost++;return !gone})});
const r=await bringIn(d);save();if(unsaved){const undone=undoImport();toastSticky('There is no room in this browser to bring that plan back, so nothing was added. Your plans here are unchanged.');await undone;return}beforeImport=null;importFiles=[];render();backupSay(r.plans?r.plans+' plan'+(r.plans===1?'':'s')+' brought back'+(lost?', without '+(lost===1?'its attached file':lost+' attached files')+'. Add '+(lost===1?'it':'them')+' again if you still need '+(lost===1?'it':'them')+'.':''):'Nothing was missing',lost?8000:undefined)}catch(e){if(!mine()){backupSay(OWNER_MSG);return}const undone=undoImport();backupSay('Could not read that copy.');await undone}}
/* can this plan be brought back from Settings after it is deleted? */
function hasCopy(id){return flag('copyList')&&!sharedTab()&&copies.some(c=>c.key===STORE_KEY&&c.list.some(x=>x.id===id))}
function endKey(s){return /^\d{4}-\d{2}-\d{2}$/.test(s.endDate||'')?s.endDate:'9999-12-31'}
function dayTasks(iso){const out=[];state.subjects.forEach(s=>((s.schedule&&s.schedule[iso])||[]).forEach(a=>out.push({s,a})));return out}
function groupTasks(list){const m=new Map();list.forEach(x=>{if(!m.has(x.s.id))m.set(x.s.id,{s:x.s,items:[]});m.get(x.s.id).items.push(x.a)});return[...m.values()].sort((p,q)=>endKey(p.s)<endKey(q.s)?-1:endKey(p.s)>endKey(q.s)?1:0)}
let movingId=null,asd={sid:'',type:'Homework',topics:[],err:''};
function daysUntil(iso){return Math.round((new Date(iso+'T12:00:00')-new Date(todayISO()+'T12:00:00'))/864e5)}
function dueText(iso){const n=daysUntil(iso);return n<0?Math.abs(n)+' day'+(Math.abs(n)===1?'':'s')+' overdue':n===0?'due today':n===1?'due tomorrow':'due in '+n+' days'}
function addAssignment(){const t=(document.getElementById('asTitle').value||'').trim(),due=document.getElementById('asDue').value;if(!t){asd.err='Give it a title.';render();return}if(!/^\d{4}-\d{2}-\d{2}$/.test(due)){asd.err='Pick a due date.';render();return}state.assignments.push({id:uid(),sid:asd.sid||'',title:t.slice(0,120),due,type:asd.type,topics:asd.type==='Exam'?asd.topics.slice():[],done:false});document.getElementById('asTitle').value='';document.getElementById('asDue').value='';asd={sid:asd.sid,type:'Homework',topics:[],err:'',open:false};save();render();toast('Added')}
function setAsd(k,v){asd[k]=v;if(k==='sid')asd.topics=[];asd.err='';render()}
function toggleAsdTopic(t){const i=asd.topics.indexOf(t);if(i>=0)asd.topics.splice(i,1);else asd.topics.push(t);render()}
function toggleAssignment(id){const x=state.assignments.find(a=>a.id===id);if(x){x.done=!x.done;if(x.done)x.doneAt=todayISO();save();render()}}
function delAssignment(id){state.assignments=state.assignments.filter(a=>a.id!==id);save();render()}
function comingUpHTML(){const t=todayISO();const lim=addDays(t,30);const list=state.assignments.filter(x=>!x.done&&x.due<=lim).sort((p,q)=>p.due<q.due?-1:p.due>q.due?1:0);
const subName=id=>{const s=state.subjects.find(x=>x.id===id);return s?s.name:''};
let h='<div class="group"><b>Coming up</b>'+(list.length?list.map(x=>{const n=daysUntil(x.due);const subj=subName(x.sid);const ex=x.type==='Exam';return '<div class="trow"><input type="checkbox" onclick="toggleAssignment(\''+x.id+'\')" aria-label="Mark done"><span style="flex:1"><span class="'+(n<0?'late':'')+'">'+(ex?'Exam: ':'')+esc(x.title)+'</span><span class="small"> \u00b7 '+(subj?esc(subj)+' \u00b7 ':'')+dueText(x.due)+' ('+shortDate(x.due)+')'+(ex&&x.topics.length?' \u00b7 covers '+x.topics.length+' topic'+(x.topics.length===1?'':'s'):'')+'</span></span><button class="xbtn" onclick="delAssignment(\''+x.id+'\')" aria-label="Delete">\u00d7</button></div>'}).join(''):'<div class="small">No homework or exams added for the next 30 days.</div>');
const sub=state.subjects.find(x=>x.id===asd.sid);
h+='<details class="more" ontoggle="setAsdOpen(this.open)"'+(asd.err||asd.open?' open':'')+'><summary aria-label="Add homework or an exam">Add homework or an exam</summary><div class="label">Title</div><input id="asTitle" placeholder="e.g. Chapter 4 problem set"><div class="row2"><div><div class="label">Due date</div><input type="date" id="asDue"></div><div><div class="label">Type</div><select onchange="setAsd(\'type\',this.value)" aria-label="Type"><option'+(asd.type==='Homework'?' selected':'')+'>Homework</option><option'+(asd.type==='Exam'?' selected':'')+'>Exam</option></select></div></div><div class="label">Subject <span class="opt">optional</span></div><select onchange="setAsd(\'sid\',this.value)" aria-label="Subject"><option value="">No subject</option>'+state.subjects.map(s=>'<option value="'+s.id+'"'+(s.id===asd.sid?' selected':'')+'>'+esc(s.name)+'</option>').join('')+'</select>'
+(asd.type==='Exam'&&sub?'<div class="label">Topics it covers</div>'+(sub.topics||[]).map(t=>'<label class="trow"><input type="checkbox" '+(asd.topics.includes(t)?'checked':'')+' onclick="toggleAsdTopic(\''+jsq(t)+'\')"><span>'+esc(t)+'</span></label>').join(''):'')+'<div class="err" role="alert">'+esc(asd.err)+'</div><div class="flex mt"><button class="btn btn-small" id="asAdd" onclick="addAssignment()">Add</button></div></details></div>';return h}
function dayNav(days){return '<div class="nav-row"><button class="btn-ghost btn-small" onclick="setWeek(-1)" aria-label="Previous week">&lsaquo;</button><button class="btn-ghost btn-small" onclick="goToday()">Today</button><button class="btn-ghost btn-small" onclick="setWeek(1)" aria-label="Next week">&rsaquo;</button><span class="small">'+shortDate(days[0])+' – '+shortDate(days[6])+'</span></div><div class="day-pills">'+days.map(d=>'<div class="day-pill '+(d===selectedDayISO?'selected':'')+'" onclick="setDay(\''+d+'\')">'+new Date(d+'T12:00:00').toLocaleDateString(undefined,{weekday:'short'})+'<br>'+new Date(d+'T12:00:00').getDate()+'</div>').join('')+'</div>'}
function opts(list,cur){return list.map(o=>{const v=Array.isArray(o)?o[0]:o,l=Array.isArray(o)?o[1]:o;return '<option value="'+esc(v)+'"'+(String(cur)===String(v)?' selected':'')+'>'+esc(l)+'</option>'}).join('')}
function planFlow(){return !!draft&&!draft.isEdit&&topicFirst()&&flag('intake')&&flag('planFlow')}
// A new plan has one place for files and links. Intake keeps them in the plan's Materials when it is built.
function oneUpload(){return planFlow()&&!!window.StudyHallIntakeUI?.newPlanHTML}
/* Edit plan with the flag `autoDays`: an older plan keeps its topics per day until the student ticks this and saves. */
function autoBox(){const s=state.subjects.find(x=>x.id===draft.id);if(s&&s.autoFill===true)return '<div class="label">Days</div><div class="small">Your days fill automatically. Longer and harder topics get more time.</div>';return '<div class="label">Days</div><label class="check-row"><input type="checkbox" id="autoFill" onclick="toggleAutoFill()"'+(draft.autoFill?' checked':'')+'> <span>Fill my days automatically</span></label><div class="small">'+(draft.autoFill?'When you save, your unfinished topics get new days. Longer and harder topics get more time. Finished work and study time stay as they are.':'This plan puts '+planPace(draft)+(planPace(draft)===1?' topic':' topics')+' on a study day. Tick the box to let longer and harder topics get more time instead.')+'</div>'}
function toggleAutoFill(){draft.autoFill=!draft.autoFill;render();const b=document.getElementById('autoFill');if(b)b.focus()}
/* New plans with the flag `autoDays`: topics first, then the schedule choices on their own step (intake-ui.js). */
function dayBoxesHTML(){return (flag('studyDays')?'<fieldset class="opts" style="margin-top:14px"><legend class="label">Study days</legend><div class="flex" style="flex-wrap:wrap;gap:10px">'+[1,2,3,4,5,6,0].map(d=>'<label><input type="checkbox" onclick="toggleOffDay(\''+d+'\')"'+((draft.offDays||[]).indexOf(d)<0?' checked':'')+'> '+['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][d]+'</label>').join('')+'</div><div class="small">You can still move a topic onto a day off yourself.</div></fieldset>':'')}
function balanceHTML(grid){const a=grid?"<div>":"",z=grid?"</div>":"";return a+'<div class="label">Watching vs practicing</div><select aria-label="Watching vs practicing" data-change="draftSet" data-k="learnBalance">'+opts([['Mostly Videos','Mostly watching'],['More Videos','More watching'],['Balanced','Balanced'],['More Practice','More practice'],...(flag('goalSteer')||draft.learnBalance==='More of Both'?[['More of Both','More of both']]:[]),['Mostly Practice','Mostly practice']],draft.learnBalance)+'</select>'+z+a+'<div class="label">Definitions vs concepts</div><select aria-label="Definitions vs concepts" data-change="draftSet" data-k="vocabBalance">'+opts([['Mostly Vocab / Practice Problems','Mostly definitions & drills'],['More Vocab / Practice Problems','More definitions & drills'],['Balanced','Balanced'],['More Concepts / Word Problems','More concepts & word problems'],['Mostly Concepts / Word Problems','Mostly concepts & word problems']],draft.vocabBalance)+'</select>'+z+a+'<div class="label">Review time per topic</div><select aria-label="Review time per topic" data-change="draftSet" data-k="reviewAmount">'+opts([['Light','Light (5 min)'],['Moderate','Moderate (10 min)'],['Heavy','Heavy (20 min)']],draft.reviewAmount)+'</select>'+z}
function modeSelect(){return '<select data-change="draftSet" data-k="mode">'+opts(['Exam','Class','Review','Self-study'],draft.mode)+'</select>'}
function setupFlow(){return autoDays(draft)&&!draft.isEdit}
function setupParts(){return{date:'<label class="label" for="setupDate">Test or due date <span class="opt">optional</span></label><input type="date" id="setupDate" value="'+(draft.endDate||'')+'" data-change="draftSet" data-k="endDate">',days:dayBoxesHTML(),calendar:calendarHTML(),more:'<div class="label">Type of plan</div>'+modeSelect()+balanceHTML()}}
function renderPlan(){const isEdit=draft.isEdit;const IKON=flag('intake')&&window.StudyHallIntakeUI;const tpd=Array.from({length:10},(_,i)=>[i+1,(i+1)+(i?' topics':' topic')+' per day']);
const subject='<label for="planName" class="label">Subject</label><input id="planName" value="'+esc(draft.name)+'" data-input="draftName" placeholder="e.g. Algebra">';
const dateField='<div class="label">Test or due date <span class="opt">optional</span></div><input type="date" value="'+(draft.endDate||'')+'" data-change="draftSet" data-k="endDate">',classBox=IKON?StudyHallIntakeUI.classHTML():'',date=dateField+classBox,calendar=calendarHTML();
const modules='<div class="label">Module <span class="opt">optional, for the topics you add next</span></div><input id="planModule" placeholder="e.g. Cell biology" maxlength="40"><div class="small">Separate topics with commas or new lines. Press Enter to add them.</div><div class="flex mt"><button class="btn-ghost btn-small" onclick="addTopicsFromInput()">Add topics</button></div>';
const began=flag('splitTopics')&&isEdit?startedTopics(state.subjects.find(x=>x.id===draft.id)):new Set();const added=(draft.topics.length?'<div class="mt">'+draft.topics.map((t,i)=>'<div class="topic-row"><span>'+esc(t)+'</span>'+daysSelect(t,i,began.has(t))+'<button class="xbtn" onclick="removeTopic('+i+')" aria-label="Remove '+esc(t)+'">×</button></div>').join('')+(flag('splitTopics')?'<div class="small mt" id="splitNote" role="status">'+esc(splitNote())+'</div>':'')+'</div>':'');
const messages='<div id="planMsg" class="ok small" role="status">'+esc(draft.msg||'')+'</div><div id="planErr" class="err" role="alert">'+esc(draft.err||'')+'</div>';
const dayBoxes=dayBoxesHTML(),balance=balanceHTML(),
/* Kyle, 2026-12-24: no topics-per-day control anywhere. An older plan keeps its saved pace (autoBox says what it is) until the student ticks the box. */
paceField=autoDays(draft)&&!draft.isEdit?'':flag('autoDays')?autoBox():'<div class="label">Topics per day</div><select data-change="draftSet" data-k="topicsPerDay" data-num="1">'+opts(tpd,Number(draft.topicsPerDay)||1)+'</select>';
const options='<details class="more" '+(draft.moreOpen?'open':'')+' data-toggle="moreOpen"><summary aria-label="Customize, plan options">Customize</summary><div class="row2"><div><div class="label">Type of plan</div><select data-change="draftSet" data-k="mode">'+opts(['Exam','Class','Review','Self-study'],draft.mode)+'</select></div><div><div class="label">Difficulty</div><select data-change="draftSet" data-k="difficulty">'+opts(['Easy','Moderate','Hard'],draft.difficulty)+'</select></div></div>'+paceField+dayBoxes+balance+(oneUpload()?'':'<div class="label">Course materials</div>'+dropZoneHTML('planDrop','planFile')+'<div class="label">Material name</div><div class="flex"><input id="matName" placeholder="e.g. Chapter 3 notes" style="flex:1"><button class="btn-ghost btn-small" onclick="addMaterialName()">Add</button></div><div class="label">Website link</div><input id="webLabel" placeholder="Label, e.g. Chapter 3 notes"><div class="flex mt"><input id="webLink" placeholder="https://..." style="flex:1"><button class="btn-ghost btn-small" onclick="addWebsiteLink()">Add link</button></div><div class="mt">'+matListHTML(draft.materials,'removeMaterialDraft',true)+'</div>')+'</details>';
if(IKON&&IKON.newPlanHTML&&planFlow())return IKON.newPlanHTML({subject,date,dateField,classBox,calendar,modules,added,messages,options});
return (topicFirst()?'<button class="btn-ghost btn-small tf-back" onclick="closeEditor()">&lsaquo; Back</button>':'')+'<h1>'+(isEdit?'Edit plan':'New plan')+'</h1>'+(isEdit&&premiumPlan(state.subjects.find(x=>x.id===draft.id))?'<div class="notice" role="note">This plan was made with Premium. Topics you add here become view only with it.</div>':'')+'<div class="card form">'+subject+date+calendar+'<div class="label">'+(IKON?(isEdit?'Add new topics <span class="opt">one or many, or paste a list</span>':'Type topics <span class="opt">one or many, or paste a list</span>'):'Topics')+'</div><textarea id="topicsInput" placeholder="e.g. Factoring, Exponent rules, Quadratic formula" aria-describedby="topicHint" oninput="topicHint(this)"></textarea><div class="small" id="topicHint" aria-live="polite"></div>'+modules+added+(IKON?StudyHallIntakeUI.materialsHTML():'')+messages+options+'<div class="flex mt">'+(IKON&&!isEdit?'<button class="btn" onclick="ikStartReview()">Review topics</button>':'<button class="btn" onclick="savePlan()">Save plan</button>'+(IKON?'<button class="btn-ghost" onclick="ikStartReview()">Review new topics</button>':''))+(topicFirst()?'<button class="btn-ghost" onclick="closeEditor()">Cancel</button>':'<button class="btn-ghost" onclick="go(\'dashboard\')">Cancel</button>')+'</div></div>'}
function materialsTab(s){return '<div class="mt">'+dropZoneHTML('subDrop','subFile')+'<div class="label">Material name</div><div class="flex"><input id="matNameSub" placeholder="e.g. Chapter 3 notes" style="flex:1"><button class="btn-ghost btn-small" onclick="addMaterialNameSubject()">Add</button></div><div class="label">Website link</div><input id="webLabelSub" placeholder="Label, e.g. Chapter 3 notes"><div class="flex mt"><input id="webLinkSub" placeholder="https://..." style="flex:1"><button class="btn-ghost btn-small" onclick="addWebsiteLinkSubject()">Add link</button></div><div class="small mt">Files up to 4 MB are kept on this device. Larger files save the name only.</div><div class="mt">'+matListHTML(s.materials||[],'removeMaterialSubject',false)+'</div></div>'}
let topicStep=0,topicTop=null,quizTopic=null,quizSid=null;
function jsq(x){return String(x).replace(/\\/g,'\\\\').replace(/'/g,"\\'").replace(/"/g,'&quot;').replace(/</g,'&lt;')}
function baseTopic(a){return String(a.topic==null?'':a.topic).replace(/^Vocab: /,'')}
function peekMeta(s,t){return(s.topicMeta&&hasOwn(s.topicMeta,t)&&s.topicMeta[t])||{}}
function metaOf(s,t){if(!s.topicMeta||typeof s.topicMeta!=='object')s.topicMeta={};if(!hasOwn(s.topicMeta,t))s.topicMeta[t]={};return s.topicMeta[t]}
function topicBlocks(s,t){const o={Watch:[],Practice:[],Vocab:[],Review:[]};Object.keys(s.schedule||{}).sort().forEach(d=>(s.schedule[d]||[]).forEach(a=>{if(baseTopic(a)===t&&o[a.type])o[a.type].push({a,d})}));return o}
function allDone(l){return l.length>0&&l.every(x=>x.a.done)}
function topicEst(s,t){const o=topicBlocks(s,t);return dayMinutes([].concat(o.Watch,o.Practice,o.Vocab,o.Review).map(x=>x.a))}
function topicProgress(s,t){const o=topicBlocks(s,t);const ok=l=>l.length===0||allDone(l);return[!!peekMeta(s,t).seen,ok(o.Watch),ok(o.Practice),ok(o.Vocab.concat(o.Review))]}
const BY_AI=' (written by AI)';
function noteMiss(s,t,q){if(!s||t==null||!q)return;const m=metaOf(s,t);m.missed=m.missed||{};m.missed[q.q]=ansText(q)+(q.ai?BY_AI:'');const k=Object.keys(m.missed);while(k.length>30)delete m.missed[k.shift()];save()}
function noteHit(s,t,q){if(!s||t==null||!q)return;const m=peekMeta(s,t);if(m.missed&&hasOwn(m.missed,q.q)){delete m.missed[q.q]}}
function backFromTopic(){const sid=state.currentSubjectId,t=topicTop,notes=noteBack;openSubject(sid);if(notes){subjectTab='notes';jumpOnRender=false;render();const w=[...document.querySelectorAll('.nt-row')].find(x=>x.dataset.topic===t),b=w&&w.querySelector('button');if(w){w.scrollIntoView({block:'center'});if(b)b.focus({preventScroll:true})}}else if(t)openInSchedule(sid,t)}
function clearMissed(){const s=curSubject();if(!s||refusePaused(s))return;delete metaOf(s,topicTop).missed;save();render()}
function activeDays(){const set=new Set();Object.keys(state.activity||{}).forEach(d=>{const x=state.activity[d];if(x&&(x.q>0||x.c>0||x.sec>0))set.add(d)});state.subjects.forEach(s=>Object.values(s.schedule||{}).forEach(l=>l.forEach(a=>{if(a.done&&/^\d{4}-\d{2}-\d{2}$/.test(a.doneAt||''))set.add(a.doneAt)})));state.assignments.forEach(a=>{if(a.done&&a.doneAt)set.add(a.doneAt)});return set}
function streaks(){const set=activeDays();const t=todayISO();let cur=0;let d=set.has(t)?t:addDays(t,-1);while(set.has(d)){cur++;d=addDays(d,-1)}let best=0,run=0;const a=[...set].sort();a.forEach((x,i)=>{run=(i>0&&addDays(a[i-1],1)===x)?run+1:1;if(run>best)best=run});return{cur,best:Math.max(best,cur)}}
function fmtStudied(seconds){
  const s=Math.max(0,Math.floor(seconds)),m=Math.floor(s/60),h=Math.floor(m/60)
  if(s<60)return s+'s'
  if(m<60)return m+'m '+s%60+'s'
  return (h>=24?Math.floor(h/24)+'d ':'')+h%24+'h '+m%60+'m'
}
const studyWeekdays={short:new Intl.DateTimeFormat(undefined,{weekday:'short'}),narrow:new Intl.DateTimeFormat(undefined,{weekday:'narrow'})}
function studyTimes(){
  const today=todayISO(),A=state.activity||{},sw=state.stopwatch
  // Prior segments are already in activity, including time credited at rollover.
  const live=sw.running?Math.max(0,Math.floor((Date.now()-sw.lastStart)/1000)):0
  const seconds=d=>Math.max(0,Number(A[d]?.sec)||0)
  const total=Object.keys(A).reduce((n,d)=>n+seconds(d),live)
  const days=Array.from({length:7},(_,i)=>addDays(today,i-6))
  const counts=days.map(d=>seconds(d)+(d===today?live:0))
  const mx=Math.max(1,...counts),week=counts.reduce((n,x)=>n+x,0)
  const sum=k=>days.reduce((n,d)=>n+(Number(A[d]?.[k])||0),0)
  const label=(d,weekday)=>studyWeekdays[weekday].format(new Date(d+'T12:00:00'))
  const desc=days.map((d,i)=>label(d,'short')+' '+fmtStudied(counts[i])).join(', ')
  const bars=days.map((d,i)=>'<div class="bar"><div class="study-track"><div class="barfill" style="'+(counts[i]?'':'visibility:hidden;')+'height:'+counts[i]/mx*100+'%"></div></div><span class="small">'+label(d,'narrow')+'</span><span class="small study-label">'+fmtStudied(counts[i])+'</span></div>').join('')
  const chart='<div class="bars study-bars" role="img" aria-label="'+esc('Time studied per day, last 7 days: '+desc)+'">'+bars+'</div>'+
    '<div class="small mt">'+(week?'':'Start the timer to track your study time. ')+'This week: '+fmtStudied(week)+' studied, '+sum('q')+' questions, '+sum('c')+' cards.</div>'
  return {total:fmtStudied(total),chart}
}
function refreshStudyTimes(){
  const chart=document.getElementById('studyChart')
  if(!chart)return
  const times=studyTimes()
  document.getElementById('studyTotal').textContent=times.total
  chart.innerHTML=times.chart
}
function renderProgress(){if(!state.subjects.length)return '<h1>Progress</h1><div class="empty"><b>Nothing to show yet</b><div class="small">Create a plan and start the timer. Your topics, streak and time will show up here.</div></div>';const st=streaks();let tDone=0,tAll=0,estDone=0,actSec=0,timed=0;state.subjects.forEach(s=>{(s.topics||[]).forEach(x=>{tAll++;if(topicDone(s,x))tDone++});Object.values(s.schedule||{}).forEach(l=>l.forEach(a=>{if(a.done&&a.actualSec>0){estDone+=blockMin(a);actSec+=a.actualSec;timed++}}))});
const A=state.activity||{};let q=0,c=0;Object.keys(A).forEach(d=>{q+=A[d].q||0;c+=A[d].c||0});
const times=studyTimes();
const tile=(n,l)=>'<div class="tile"><div class="big">'+n+'</div><div class="small">'+l+'</div></div>';
let h='<h1>Progress</h1><div class="tiles">'+tile(tDone+' of '+tAll,'topics completed')+tile('<span id="studyTotal">'+times.total+'</span>','time studied')+tile(q,'practice questions answered')+tile(c,'flashcards reviewed')+'</div>';
h+='<div class="group"><b>Study streak</b><div class="small mt">'+(st.cur?st.cur+' day'+(st.cur===1?'':'s')+' in a row':'No streak right now. Any study today starts one.')+(st.best?' \u00b7 best '+st.best+' day'+(st.best===1?'':'s'):'')+'</div></div>';
h+='<div class="group"><b>Time studied · Last 7 days</b><div id="studyChart">'+times.chart+'</div></div>';
h+='<div class="group"><b>Estimated vs actual time</b><div class="small mt">'+(timed?'Across '+timed+' timed session'+(timed===1?'':'s')+': estimated '+fmtMin(estDone)+', actual '+fmtStudied(actSec)+'.':'Start a timer from a topic to compare your estimates with the time you really spend.')+'</div></div>';
h+='<div class="group"><b>By plan</b>'+state.subjects.map(s=>{const n=(s.topics||[]).length,d=(s.topics||[]).filter(x=>topicDone(s,x)).length;const tt=totalsFor(s);return '<div class="trow"><span style="flex:1"><button class="tlink" onclick="openSubject(\''+s.id+'\')">'+esc(s.name)+'</button> <span class="small">\u00b7 '+d+' of '+n+' topics \u00b7 '+(Math.max(0,tt.total-tt.done)*60>=1?'about '+fmtMin(Math.max(0,tt.total-tt.done)*60)+' left':(n&&d===n?'complete':'nothing scheduled'))+'</span></span></div>'}).join('')+(state.subjects.length?'':'<div class="small mt">No plans yet.</div>')+'</div>';return h}
function toggleDay(iso){const s=curSubject();if(!s||planPaused(s))return;s.expanded=s.expanded||{};s.expanded[iso]=!s.expanded[iso];save();render()}
let quizQs=[],quizRight={},quizMini=false,quizShut={};
const INTERVALS=[0,1,3,7,14,30];
function cardDue(c){return c.due||'0000-00-00'}
function renderSettings(){let b=renderSettingsBase();if(MAS)b=b.replace('</h1>','</h1>'+MAS.card());if(ACC)b=b.replace('</h1>','</h1>'+ACC.card()+(flag('billing')&&window.StudyHallPremium?.settings?window.StudyHallPremium.settings():''));return flag('design2')?b.replace('</h1>','</h1><div class="d2-settings">')+'</div>':b}
function oldAppearanceCard(){const c=hexToRgb(state.settings.themeColor||'#121214');return '<div class="card" style="max-width:640px"><h2>Appearance</h2><div class="label">Themes - Main Color</div><div class="flex"><span>Color picker</span><input type="color" id="colorPicker" value="'+state.settings.themeColor+'" style="width:44px;height:32px;padding:2px" data-change="hexFromPicker"><span>'+state.settings.themeColor+'</span></div><div class="panel mt"><b>Live preview</b><div class="small">Background, cards, and text follow the picked color.</div><div class="flex mt"><span class="panel" style="padding:8px 12px">Card preview</span><button class="btn btn-small">Button</button></div></div><div style="margin-top:12px">R <input type="range" min="0" max="255" value="'+c.r+'" oninput="syncRGB()" id="rRange" aria-label="Red, 0 to 255"> <input id="rVal" aria-label="Red value" value="'+c.r+'" style="width:70px" readonly></div><div>G <input type="range" min="0" max="255" value="'+c.g+'" oninput="syncRGB()" id="gRange" aria-label="Green, 0 to 255"> <input id="gVal" aria-label="Green value" value="'+c.g+'" style="width:70px" readonly></div><div>B <input type="range" min="0" max="255" value="'+c.b+'" oninput="syncRGB()" id="bRange" aria-label="Blue, 0 to 255"> <input id="bVal" aria-label="Blue value" value="'+c.b+'" style="width:70px" readonly></div><div class="flex mt"><input id="hexInput" aria-label="Color as a hex code, for example #003153" value="'+state.settings.themeColor+'"><button class="btn" onclick="applySettings()">Apply color</button></div><label class="flex mt" style="flex-wrap:nowrap;align-items:flex-start"><input type="checkbox" id="autoAccent" '+(state.settings.autoAccent?'checked':'')+' style="width:14px;height:14px;flex:none;margin-top:4px"> Auto accent for readability</label><div class="swatches"><div class="swatch" style="background:#003153" onclick="pickSwatch(\'#003153\')"></div><div class="swatch" style="background:#FFFFFF" onclick="pickSwatch(\'#FFFFFF\')"></div><div class="swatch" style="background:#1a7a8c" onclick="pickSwatch(\'#1a7a8c\')"></div><div class="swatch" style="background:#2e7d4f" onclick="pickSwatch(\'#2e7d4f\')"></div><div class="swatch" style="background:#e8c84a" onclick="pickSwatch(\'#e8c84a\')"></div><div class="swatch" style="background:#000000" onclick="pickSwatch(\'#000000\')"></div></div></div>'}
function renderSettingsBase(){return '<h1>Settings</h1>'+(flag('themes')?themesCard():oldAppearanceCard())+(state.subjects.length?'<div class="card mt" style="max-width:640px"><h2>Daily pace</h2><div class="small" style="margin-bottom:8px">'+(flag('autoDays')?'How each plan fills your days. Change opens its study days and options.':'How many topics each plan schedules per day. Study time per day follows from this and the topic estimates.')+'</div>'+state.subjects.map(s=>'<div class="trow flex space"><span class="grow" style="min-width:0;overflow-wrap:anywhere">'+esc(s.name)+' · '+paceOf(s)+'</span><button class="btn-ghost btn-small" onclick="editPace(\''+s.id+'\')" aria-label="Change daily pace for '+esc(s.name)+'">Change</button></div>').join('')+'</div>':'')+backupCardHTML()}
/* Settings: backup in plain words. Pasting text stays as a closed fallback. */
function backupCardHTML(){const acct=ACC&&ACC.storage();return '<div class="card mt backup-card" style="max-width:640px"><h2>Back up your plans</h2><div class="small" style="margin-bottom:8px">A backup file is a copy of your plans that you keep. '+(acct?(ACC.verified()?'Your account keeps a copy too. The Account section on this page shows if there is a problem.':'Your account does not keep a copy yet: confirm your email first. Until then your plans are saved only in this browser.'):'Your plans are saved only in this browser, so save one in case it is cleared or you get a new device.')+'</div><div class="small" style="margin-bottom:8px">'+backupLine()+'</div><button class="btn" onclick="exportData()">Save a backup file</button><div class="small" style="margin:6px 0 14px">The file is named study-planner. It usually goes to your Downloads folder.</div><button class="btn-ghost" onclick="clickEl(\'restoreFile\')">Restore from a backup file</button><input type="file" id="restoreFile" accept=".json,application/json" onchange="restoreFile(this)" hidden><div class="small" style="margin-top:6px">Choose a backup file you saved. Plans that are missing here get added. Plans you already have stay as they are, and nothing is deleted. Colors and settings are not changed.</div><details class="more"><summary>Restore by pasting text instead</summary><div class="small" style="margin-bottom:8px">Only if choosing a file does not work. Open your backup file, copy everything in it and paste it here.</div><label class="label" for="importJson">Backup text</label><textarea id="importJson" placeholder="Paste your backup text here"></textarea><label class="flex mt" style="flex-wrap:nowrap;align-items:flex-start"><input type="checkbox" id="importChk" style="width:14px;height:14px;flex:none;margin-top:4px"> Add the plans, tasks, homework and study history in this text to what is here, including ones you deleted since.</label><div class="flex mt"><button class="btn-ghost" onclick="importData()">Restore from text</button><button class="btn-ghost" onclick="prepareImport()">Show my backup as text</button></div></details>'+copiesHTML()+'<hr style="border-color:var(--border);margin:16px 0"><div class="small" style="margin-bottom:8px">To put your study days in a calendar app, download this file and open it.</div><button class="btn-ghost" onclick="exportICS()">Download calendar file</button>'+(window.StudyHallIntakeUI&&StudyHallIntakeUI.namesHTML?StudyHallIntakeUI.namesHTML():'')+'<div class="small" style="margin:8px 0"><a href="privacy.html" target="_blank" rel="noopener">Privacy policy</a></div><hr style="border-color:var(--border);margin:16px 0"><div class="small" style="margin-bottom:8px">Deleting everything cannot be undone. Save a backup file first if you might want your plans again.</div><label class="flex" style="flex-wrap:nowrap;align-items:flex-start"><input type="checkbox" id="clearChk" style="width:14px;height:14px;flex:none;margin-top:4px"> I understand clearing deletes all data.</label><button class="btn-ghost mt" onclick="clearAll()">Clear all data</button></div>'}
function syncRGB(){const r=document.getElementById('rRange').value,g=document.getElementById('gRange').value,b=document.getElementById('bRange').value;document.getElementById('rVal').value=r;document.getElementById('gVal').value=g;document.getElementById('bVal').value=b;const hex='#'+[r,g,b].map(v=>Number(v).toString(16).padStart(2,'0')).join('');document.getElementById('hexInput').value=hex;const cp=document.getElementById('colorPicker');if(cp)cp.value=hex}
const KEEP=/^(ntFind|ik-|qa-|matName|webLabel|webLink|topicsInput|quickInput|guideSearch|importJson|fcFront|fcBack|uqFront|uqBack|vcFront|vcBack|tm|asTitle|asDue|mvDate|uq-|planModule|modDesc|acct)/;
function snapInputs(){const m={};document.querySelectorAll('#app [id]').forEach(el=>{if(KEEP.test(el.id)&&'value' in el){if(el.type==='checkbox')m[el.id]=el.checked;else m[el.id]=el.value}});const ae=document.activeElement,nb=noteBox();return{m,note:nb&&{of:nb.dataset.of,plan:nb.dataset.plan,store:nb.dataset.store,top:nb.scrollTop,base:nb._base===undefined?nb.defaultValue:nb._base},f:ae&&ae.id&&m[ae.id]!==undefined?ae.id:null,a:ae&&ae.selectionStart,b:ae&&ae.selectionEnd}}
function restoreInputs(sn){const nb=noteBox(),n=sn.note,same=!!(n&&nb&&n.of===nb.dataset.of&&n.plan===nb.dataset.plan&&n.store===nb.dataset.store);Object.keys(sn.m).forEach(id=>{const el=document.getElementById(id);if(!el||(n&&!same&&/^tm/.test(id)))return;/* the boxes of one topic never fill those of another, or of other saved plans */if(el.type==='checkbox'){el.checked=!!sn.m[id]}else if(id==='tmNotes'){/* only text a view-only plan could not take, and only into the box of the same topic */if(same&&sn.m[id]!==n.base){el.value=sn.m[id];el._base=n.base/* what it was typed on, for the merge when the plan opens again */}}else if(el.value!==sn.m[id])el.value=sn.m[id]});if(sn.f){const el=document.getElementById(sn.f);if(el){el.focus();const at=sn.f==='tmNotes'?noteShift(sn.m[sn.f],el.value):x=>x;/* the text may have changed above the cursor (another tab) */try{el.setSelectionRange(at(sn.a),at(sn.b))}catch(e){}}}if(same&&n.top)nb.scrollTop=n.top}
function a11y(){document.querySelectorAll('.day-pill,.swatch').forEach(el=>{el.setAttribute('role','button');el.tabIndex=0;if(el.classList.contains('swatch'))el.setAttribute('aria-label','Theme color '+el.style.background);else el.setAttribute('aria-label',(el.innerText||el.textContent).replace(/\s+/g,' ').trim())});document.querySelectorAll('#app input,#app select,#app textarea').forEach(el=>{if(el.getAttribute('aria-label')||el.getAttribute('aria-labelledby')||(el.labels&&el.labels.length))return;if(el.type==='checkbox'&&el.closest('label'))return;let t=el.placeholder||'';if(!t){const p=el.previousElementSibling;if(p&&p.classList.contains('label'))t=p.textContent;else{const sp=el.parentElement&&el.parentElement.querySelector('span');if(sp)t=sp.textContent}}if(t)el.setAttribute('aria-label',t.trim())})}
document.addEventListener('keydown',e=>{const t=e.target;if(t&&t.getAttribute&&t.getAttribute('role')==='button'&&(e.key==='Enter'||e.key===' ')){e.preventDefault();t.click()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){const cb=document.getElementById('confirmBox');if(cb&&cb.classList.contains('show')){const n=document.getElementById('cbNo');if(n)n.click()}return}if(e.key!=='Enter'||e.shiftKey||e.isComposing)return;const t=e.target;if(!t||!t.id)return;const run=f=>{e.preventDefault();f()};let m;if(m=t.id.match(/^qa-(.+)-(\d+)$/))return run(()=>checkQ(m[1],+m[2],'text'));if(m=t.id.match(/^quizAns-(\d+)$/))return run(()=>checkQuiz(+m[1]));if(m=t.id.match(/^uq-(.+)$/))return run(()=>checkUQ(m[1]));if(/^ik-(add-|link$)/.test(t.id)&&window.ikEnter)return run(()=>ikEnter(t.id));const map={quickInput:addQuick,matName:addMaterialName,webLabel:addWebsiteLink,webLink:addWebsiteLink,matNameSub:addMaterialNameSubject,webLabelSub:addWebsiteLinkSubject,webLinkSub:addWebsiteLinkSubject,topicsInput:addTopicsFromInput,fcFront:()=>document.getElementById('fcBack').focus(),fcBack:()=>addCard('fc'),uqFront:()=>document.getElementById('uqBack').focus(),uqBack:()=>addCard('uq'),vcFront:()=>document.getElementById('vcBack').focus(),vcBack:()=>addCard('vc'),mvDate:doMove,asTitle:addAssignment,modDesc:()=>{},planName:()=>{const f=document.getElementById('topicsInput');if(f)f.focus()}};if(map[t.id])run(map[t.id])});
function bindGlobalDrop(){const overlay=document.getElementById('dropOverlay');window.addEventListener('dragenter',e=>{e.preventDefault();if(e.dataTransfer&&Array.from(e.dataTransfer.types||[]).includes('Files')){dragCounter++;overlay.classList.add('show')}});window.addEventListener('dragover',e=>{e.preventDefault()});window.addEventListener('dragleave',e=>{dragCounter=Math.max(0,dragCounter-1);if(dragCounter===0)overlay.classList.remove('show')});window.addEventListener('drop',e=>{e.preventDefault();dragCounter=0;overlay.classList.remove('show');if(!e.dataTransfer.files.length)return;if(state.view==='plan'&&draft){if(oneUpload()){StudyHallIntakeUI.addFiles(e.dataTransfer.files);return}handleFiles(e.dataTransfer.files,draft.materials);return}if(state.view==='subject'){const s=curSubject();if(s){handleFiles(e.dataTransfer.files,s.materials);return}}if(state.subjects.length){if(refusePaused(state.subjects[state.subjects.length-1]))return;handleFiles(e.dataTransfer.files,state.subjects[state.subjects.length-1].materials);toast('Added to '+state.subjects[state.subjects.length-1].name);return}toast('Create a plan first, then drop files.')})}
window.addEventListener('resize',syncTopbarH);setInterval(()=>{const sw=state.stopwatch,now=Date.now();if(swRollover(now)){rollDay();save();renderTimer();if((swForgot||swClosed)&&state.view==='progress')render()}sayForgot();if(sw.focusEnd&&now>=sw.focusEnd){endFocus();return}if(sw.breakEnd&&now>=sw.breakEnd){sw.breakEnd=0;save();beep();toast('Break over. Ready to start again?',4000);renderTimer();return}if(sw.running&&state.view==='progress')refreshStudyTimes();const el=document.getElementById('swTime');if(!el)return;const d=swDisplay();el.textContent=d.text;const lg=document.getElementById('swLogged');if(lg)lg.textContent=fmtLogged(sw.loggedToday+Math.floor(d.el/1000));const br=document.getElementById('swBreak');if(br&&sw.breakEnd)br.textContent=fmtBreak(sw.breakEnd-now)},1000);
const FOCUSABLE='button,input,select,textarea,a[href],[tabindex]';
function parseColor(s){s=String(s).trim();if(s[0]==='#')return hexToRgb(s);const m=s.match(/[\d.]+/g);return{r:+m[0],g:+m[1],b:+m[2]}}
function lumOf(c){const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)};return 0.2126*f(c.r)+0.7152*f(c.g)+0.0722*f(c.b)}
function contrastOf(a,b){const x=lumOf(a),y=lumOf(b);return(Math.max(x,y)+0.05)/(Math.min(x,y)+0.05)}
function rgbStr(c){return 'rgb('+Math.round(c.r)+','+Math.round(c.g)+','+Math.round(c.b)+')'}
function fitContrast(c,toward,surfaces,min){for(let p=0;p<=1.0001;p+=0.05){const x={r:c.r+(toward.r-c.r)*p,g:c.g+(toward.g-c.g)*p,b:c.b+(toward.b-c.b)*p};if(Math.min.apply(null,surfaces.map(s=>contrastOf(x,s)))>=min)return rgbStr(x)}return rgbStr(toward)}
function applyThemeClassic(){const base=state.settings.themeColor||'#121214';const c=hexToRgb(base);const L=lumOf(c);const dark=L<0.18;const white={r:255,g:255,b:255},black={r:0,g:0,b:0};let card,panel,border,input;if(dark){if(L>0.04){card=shade(base,0.12);panel=shade(base,0.25);border=shade(base,0.45);input=shade(base,0.35)}else{card=lighten(base,9);panel=lighten(base,22);border=lighten(base,38);input=lighten(base,2)}}else{card=base;panel=shade(base,0.06);border=shade(base,0.25);input=lighten(base,12)}const surfaces=[c,parseColor(card),parseColor(panel),parseColor(input)];const toward=dark?white:black;const r=document.documentElement.style;r.setProperty('--bg',base);r.setProperty('--card',card);r.setProperty('--panel',panel);r.setProperty('--border',border);r.setProperty('--input',input);r.setProperty('--text',fitContrast(dark?{r:237,g:237,b:239}:{r:17,g:17,b:17},toward,surfaces,7));r.setProperty('--muted',fitContrast(dark?{r:169,g:169,b:176}:{r:80,g:80,b:80},toward,surfaces,4.5));r.setProperty('--danger',fitContrast(dark?{r:242,g:160,b:160}:{r:179,g:38,b:30},toward,surfaces,4.5));r.setProperty('--accent','#003153');r.setProperty('--accent-strong',dark?'#0F4A73':'#003153');r.setProperty('--accent-light',fitContrast(dark?{r:138,g:180,b:214}:{r:0,g:49,b:83},toward,surfaces,4.5));const de=document.documentElement;de.dataset.tone=dark?'dark':'light';const dz2=flag('design2'),dz=flag('design')||dz2;de.classList.toggle('design',dz);de.classList.toggle('design2',dz2);if(dz)r.removeProperty('--accent-strong');const mt=document.querySelector('meta[name=theme-color]');if(mt)mt.content=base}
/* ===== Themes (flag "themes"): 20 fixed themes x Light/Dark/Auto. Colors live in the THEMES block in style.css. ===== */
const THEME_LIST=[['studyhall','StudyMeadow'],['nord','Nord'],['ocean','Ocean'],['periwinkle','Periwinkle'],['dracula','Dracula'],['grape','Grape'],['blush','Blush'],['crimson','Crimson'],['coral','Coral'],['ember','Ember'],['gruvbox','Gruvbox'],['sunflower','Sunflower'],['solarized','Solarized'],['lagoon','Lagoon'],['midnight-green','Midnight Green'],['parrot','Parrot'],['code-slate','Code Slate'],['paper','Paper'],['espresso','Espresso'],['graphite','Graphite']];
const THEME_PROPS=['--bg','--card','--panel','--border','--input','--text','--muted','--danger','--accent','--accent-strong','--accent-light'];
let themeBgCache={};
function themeProbe(id,tone,prop){const el=document.createElement('div');el.className='thm';el.setAttribute('data-theme',id);el.setAttribute('data-tone',tone);el.style.cssText='position:absolute;visibility:hidden;pointer-events:none';document.body.appendChild(el);const v=getComputedStyle(el).getPropertyValue(prop).trim();el.remove();return v}
function themeBg(id,tone){const k=id+'/'+tone;if(!themeBgCache[k]){const v=themeProbe(id,tone,'--bg');if(/^#[0-9a-f]{6}$/i.test(v))themeBgCache[k]=v;else return ''}return themeBgCache[k]}
function closestTheme(hex,tone){let best='studyhall',bd=Infinity;const c=hexToRgb(hex);THEME_LIST.forEach(t=>{const b=themeBg(t[0],tone);if(!b)return;const o=hexToRgb(b);const d=(c.r-o.r)*(c.r-o.r)+(c.g-o.g)*(c.g-o.g)+(c.b-o.b)*(c.b-o.b);if(d<bd){bd=d;best=t[0]}});return best}
function resolveTone(mode){if(mode==='light'||mode==='dark')return mode;return window.matchMedia&&matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'}
/* Moves a person who never chose a theme onto one. The old themeColor/autoAccent fields are left exactly as they were. */
function ensureTheme(){const st=state.settings;const okId=THEME_LIST.some(t=>t[0]===st.theme),okMode=['auto','light','dark'].indexOf(st.themeMode)>=0;if(okId&&okMode)return;const hex=/^#[0-9a-f]{6}$/i.test(st.themeColor||'')?st.themeColor:'#121214';let id='studyhall',mode='auto';if(hex.toLowerCase()!=='#121214'){mode=lumOf(hexToRgb(hex))<0.18?'dark':'light';id=closestTheme(hex,mode)}else if(state.subjects.length||state.quickTasks.length)mode='dark';if(!okId)st.theme=id;if(!okMode)st.themeMode=mode;save()}
function applyThemeNew(){ensureTheme();const st=state.settings,de=document.documentElement,r=de.style;THEME_PROPS.forEach(p=>r.removeProperty(p));de.dataset.theme=st.theme;de.classList.toggle('meadow',st.theme==='studyhall'&&flag('meadow')&&flag('design2'));de.dataset.tone=resolveTone(st.themeMode);de.classList.add('themes');const dz2=flag('design2'),dz=flag('design')||dz2;de.classList.toggle('design',dz);de.classList.toggle('design2',dz2);const mt=document.querySelector('meta[name=theme-color]');if(mt){const v=getComputedStyle(de).getPropertyValue('--bg').trim();if(v)mt.content=v}}
function applyTheme(){document.documentElement.classList.toggle('topic-first',topicFirst());{const ld=flag('listDay'),sd=flag('simpleDay')||ld,c=document.documentElement.classList;c.toggle('list-day',ld);c.toggle('simple-day',sd);['a','b','c'].forEach(k=>c.remove('sdpal-'+k));if(sd){let k='b';try{const q=new URLSearchParams(location.search).get('sdpal');if(q&&/^[abc]$/.test(q))localStorage.setItem('studyHallDemo_sdpal',q);k=localStorage.getItem('studyHallDemo_sdpal')||'b'}catch(e){}c.add('sdpal-'+(/^[abc]$/.test(k)?k:'b'))}}document.documentElement.classList.toggle('meadow-pilot',flag('meadow')&&flag('design2'));document.documentElement.classList.toggle('tap44',flag('tap44'));if(flag('themes')){applyThemeNew();return}applyThemeClassic();const de=document.documentElement;de.classList.remove('themes','meadow');delete de.dataset.theme}
function setTheme(id){if(!THEME_LIST.some(t=>t[0]===id))return;state.settings.theme=id;save();render();toast('Theme: '+THEME_LIST.find(t=>t[0]===id)[1],1800)}
function setThemeMode(m){if(['auto','light','dark'].indexOf(m)<0)return;state.settings.themeMode=m;save();render()}
function meadowPreview(){
  return '<svg class="meadow-preview" aria-hidden="true" viewBox="0 0 160 46" preserveAspectRatio="none">'+
    '<circle cx="122" cy="14" r="7" fill="var(--accent-light)"/>'+
    '<path d="M0 24 Q40 4 90 26 T160 22 V46 H0Z" fill="var(--accent-light)"/>'+
    '<path d="M0 33 C58 51 103 5 160 24 V46 H0Z" fill="var(--accent)"/></svg>'
}
function themesCard(){ensureTheme();const fresh=flag('themePicker');const st=state.settings,tone=resolveTone(st.themeMode);const modes=[['auto','Auto'],['light','Light'],['dark','Dark']];
  return '<div class="card'+(fresh?' theme-picker':'')+'" style="max-width:640px"><h2>Appearance</h2><div class="label" id="tmLabel">'+(fresh?'Display mode':'Light or dark')+'</div><div class="seg" role="group" aria-labelledby="tmLabel">'+modes.map(m=>'<button type="button" aria-pressed="'+(st.themeMode===m[0])+'" onclick="setThemeMode(\''+m[0]+'\')">'+m[1]+'</button>').join('')+'</div><div class="small mt">'+(fresh?'Auto matches your device’s light or dark setting.':'Auto follows your device setting.')+'</div><div class="label" id="thLabel">'+(fresh?'Color theme':'Theme')+'</div>'+
    (fresh?'<p class="small">Choose a palette to apply it right away.</p>':'')+'<div class="tgrid" role="group" aria-labelledby="thLabel">'+THEME_LIST.map(t=>
      '<button type="button" class="thm" aria-pressed="'+(st.theme===t[0])+'" data-theme="'+t[0]+'" data-tone="'+tone+'" onclick="setTheme(\''+t[0]+'\')">'+
      (fresh?meadowPreview():'<span class="thm-pv"><span class="thm-card"><span class="thm-line"></span><span class="thm-btn"></span><span class="thm-dot"></span></span></span>')+
      '<span class="thm-name">'+esc(t[1])+'</span></button>').join('')+'</div></div>'}
try{if(window.matchMedia){const mq=matchMedia('(prefers-color-scheme: dark)');const f=()=>{if(flag('themes')&&state&&state.settings&&state.settings.themeMode==='auto'){applyTheme();document.querySelectorAll('.tgrid .thm').forEach(el=>el.dataset.tone=document.documentElement.dataset.tone)}};if(mq.addEventListener)mq.addEventListener('change',f);else if(mq.addListener)mq.addListener(f)}}catch(e){}
function focusKey(){const ae=document.activeElement,app=document.getElementById('app');if(!ae||!app||!app.contains(ae)||ae===app)return null;if(ae.id)return{id:ae.id};const list=Array.from(app.querySelectorAll(FOCUSABLE));const i=list.indexOf(ae);return i<0?null:{i,tag:ae.tagName,n:list.length,k:ae.getAttribute('data-click')+'|'+ae.getAttribute('data-a')}}
function restoreFocus(fk){if(!fk)return;let el=null;if(fk.id)el=document.getElementById(fk.id);else{const list=Array.from(document.getElementById('app').querySelectorAll(FOCUSABLE));if(list.length===fk.n&&list[fk.i]&&list[fk.i].tagName===fk.tag)el=list[fk.i];else el=list.find(x=>x.tagName===fk.tag&&x.getAttribute('data-click')+'|'+x.getAttribute('data-a')===fk.k)||null}if(el&&el!==document.activeElement)el.focus({preventScroll:true})}
/* ===== StudyMeadow v2 additions: knowledge, estimates, vocabulary, scheduling ===== */
function hasOwn(o,k){return Object.prototype.hasOwnProperty.call(o,k)}
function kindText(str){const k=KINDS.find(x=>x[1].test(String(str||'')));return k?k[0]:'other'}
function kindOk(plan,ek){return plan==='other'||plan===ek||(plan==='science'&&(ek==='biology'||ek==='chemistry'||ek==='physics'||ek==='earth'))}
function subjectKind(s,t){let k=kindText(s&&s.name);if(k==='other'&&t){const e=KB.find(x=>x.re.test(t));k=e?e.k:kindText(t)}return k}
function planText(s){return s?[s.name,s.course,s.subjectArea].filter(Boolean).join(' '):''}
function wordKb(s,t){const k=String(t||'').replace(/^Vocab: /,'').trim();const pk=subjectKind(s,k);if(kindOk(pk,'math')&&calcTopic(k,s))return null;return KB.find(e=>e.re.test(k)&&kindOk(pk,e.k))||(s&&KB.find(e=>e.al&&e.al.some(a=>a.t.test(k)&&a.p.test(planText(s)))))||null}
/* Which built-in material a topic gets: {cat} = generated math practice (with {v}, its vocabulary entry), {e} = a library entry, or neither. The topic map (intake.js) says which topic this is and in which subject; catalog/material.js holds the
   kinds that fit and the hand-made corrections. Words alone decide only for a topic the map does not know, and then generated math only in a math plan: no material is better than the wrong subject. */
function kbOf(kind,t){const ok=(window.TOPIC_KINDS||{})[kind]||[];const find=has=>{for(const kd of ok.concat('other')){const e=KB.find(x=>x.k===kd&&has(x));if(e)return e}return null};return find(e=>e.re.test(t))||find(e=>e.al&&e.al.some(a=>a.t.test(t)))||null}
/* generated math practice, plus the hand-written vocabulary of the same words when there is some */
function mathMaterial(cat,t){const v=cat.first?null:KB.find(e=>e.k==='math'&&e.re.test(t));return v?{cat,v}:{cat}}
function nodeMaterial(id,deep){if(!deep&&hasOwn(matNode,id))return matNode[id];const n=StudyHallIntake.BY[id],to=deep?undefined:(window.TOPIC_MATERIAL||{})[id];let m={};
if(to===0)m={none:true};else if(typeof to==='string'){if(to[0]==='~'){const cat=QLIB.find(c=>c.re.source===to.slice(1));if(cat)m={cat}}else if(to[0]==='='){const e=kbOf(n.kind,to.slice(1));if(e)m={e}}else m=nodeMaterial(to,true)}
else if(n){const cat=n.kind==='math'?topicCat(n.name,null):null,e=cat?null:kbOf(n.kind,n.name);if(cat)m=mathMaterial(cat,n.name);else if(e)m={e}}
return deep?m:(matNode[id]=m)}
function findMaterial(s,k){const plan=planText(s),pk=subjectKind(s,k),I=window.StudyHallIntake;let al=s&&KB.find(e=>e.al&&e.al.some(a=>a.t.test(k)&&a.p.test(plan)));/* an entry named exactly like the topic beats an everyday name of another entry ("Hormones") */if(al)al=KB.find(e=>e.k===al.k&&(e.re.exec(k)||[''])[0].length===k.length)||al;
const calc=kindOk(pk,'math')?calcTopic(k,s):null,words=()=>{const e=wordKb(s,k),cat=mathAllowed(s,k)?topicCat(k,s):null;return cat?mathMaterial(cat,k):e?{e}:{}};if(!I)return words();
const own=((window.PLAN_KINDS||[]).find(x=>x[1].test(plan))||[I.kindOf(plan)])[0],r=I.interpretEntry(k,{kind:own,course:plan}),broad=r.status==='broad';const ids=((r.nodeIds||[]).length?r.nodeIds:(r.options||[]).map(o=>o.id)).filter(id=>I.BY[id]);
const word=kd=>((window.TOPIC_WORDS||[]).find(w=>(w[0]===kd||w[0]===own)&&w[1].test(k)&&(!w[3]||w[3].test(plan)))||[])[2],wordMat=w=>!w?{}:libEntry(w)?{e:libEntry(w)}:w[0]==='~'?mathMaterial(QLIB.find(c=>c.re.source===w.slice(1)),k):nodeMaterial(w);
if(!ids.length){const w=word();if(!al&&w!==undefined)return wordMat(w);if(al)return{e:al};if(own==='math'||kindText(s&&s.name)==='math')return words();if(own==='other'){const M=window.MATH_ALONE,bare=M&&k.replace(M.stock,' ').replace(/\s+/g,' ').trim().replace(/^((of|the|to|in|with) )+/i,'');if(M&&M.re.test(bare)){const c=topicCat(bare,s);if(c)return mathMaterial(c,bare)}const e=wordKb(s,k),c=e&&e.k!=='math'||M&&M.not.test(k)?null:topicCat(k,s),cat=c&&(e||!M||!M.loose.test(((c.re||/$^/).exec(topicKey(k))||[''])[0].trim()))?c:null;return cat?mathMaterial(cat,k):e?{e}:{}}const e=kbOf(own,k);return e?{e}:{}}
/* the plan's own subject wins when the topic could belong to it: joints are anatomy, not music */const kind=ids.some(id=>I.BY[id].kind===own)?own:I.BY[ids[0]].kind;if(calc&&kind==='math')return{cat:calc};if(al)return{e:al};
/* outside a math plan, "Function of the kidney" is about the kidney, not about algebra */if(own!=='math'&&kind==='math'){let math=false;const of=/\bfunctions? of (?:(?:the|a|an) )?(.+)$/i.exec(k);if(of&&MATH_OF.test(of[1]))math=true;const f=!math&&(of?of[1]:/\bfunctions?\b/i.test(k)&&!MATH_FN.test(k)&&k.replace(/\b((structures?|anatomy|parts) (and|&) )?functions?( (and|&) (structures?|anatomy|parts))?\b/i,' ')||'').replace(/\s+/g,' ').trim();
if(f&&f!==k){const ri=I.interpretEntry(f,{kind:own,course:plan}),rid=(ri.nodeIds||[])[0],m=findMaterial(s,f);if(rid?I.BY[rid].kind!=='math'&&(of||I.BY[rid].kind!=='physics'):of&&!m.cat&&!(m.e&&m.e.k==='math'))return m;/* "Cost functions", "Membrane function": a function of something else */if(!rid&&!m.cat&&ids[0]==='funcs')return m.e&&m.e.k==='biology'?m:{}}}
const near=own==='other'||own===kind||((window.NEAR_KINDS||{})[own]||[]).includes(kind),low=k.toLowerCase(),exact=near&&(ids.find(id=>I.BY[id].name.toLowerCase()===low)||(k.length>40&&(I.NODES.find(n=>n.kind===kind&&n.name.toLowerCase()===low)||{}).id));/* "Power rule" is calculus by name, but not in an algebra plan */if(exact&&!(window.TOPIC_WORDS||[]).some(w=>w[3]&&w[0]===kind&&w[1].test(k)&&w[3].test(plan)))return nodeMaterial(exact);
const w=word();if(w!==undefined)return wordMat(w);
/* "properties" or "replication" alone must not choose another subject than the plan's: not the subject of "Exponent properties" or "DNA replication" */if(own!=='cs'&&window.WEAK_WORDS&&WEAK_WORDS.any.test(k)&&!WEAK_WORDS.unless.test(k)){const h=I.aliasHits(k,null).sort((a,b)=>b.len-a.len)[0],a=h&&k.substr(h.at,h.len);if(a&&(own==='other'||h.node.kind!==own)&&WEAK_WORDS.re.test(a)){const m=words();if(m.cat||m.e||a.length<k.length)return m}}
if(!near)return{};const w2=word(kind);if(w2!==undefined)return wordMat(w2);
const mine=ids.filter(id=>I.BY[id].kind===kind),same=mine.map(id=>nodeMaterial(id));if(!broad&&hasOwn(window.TOPIC_MATERIAL||{},mine[0]))return same[0];
const rawCat=kind==='math'?topicCat(k,s):null;/* "Inverse of a function", "Sine functions": the other word says what the topic is */if(mine[0]==='funcs'&&rawCat)return mathMaterial(rawCat,k);const raw=kind!=='math'?{e:kbOf(kind,k)}:rawCat?mathMaterial(rawCat,k):{};
if(same.some(m=>(raw.cat&&m.cat===raw.cat)||(raw.e&&m.e===raw.e)))return raw;
/* the student's whole wording is a library name itself ("Osmosis"), or the name is broad ("Statistics"): the words may decide, inside the right subject */
const x=raw.cat||raw.e,hit=x&&x.re.exec(k);if(hit&&(broad||hit[0].length>=k.length-1))return raw;
return broad?{}:same[0]}
/* "Unit 4: Acids and bases", "Order of operations worksheet": the words around the topic say nothing about its subject */
function bareTopic(t){const k=String(t||'').replace(/^Vocab: /,'').trim(),b=k.replace(/^(unit|chapter|lesson|module|week|section) \d+(\.\d+)?(\s*[:.\-\u2013\u2014]\s*|\s+)/i,'').replace(/(?<! in)\s+(practice( problems?)?|homework|worksheets?|quiz)$/i,'').trim();return b.length>1?b:k}
function materialOf(s,t){const k=bareTopic(t),key=JSON.stringify([planText(s),k]);let m=matSeen.get(key);if(!m){if(matSeen.size>4000)matSeen.clear();m=findMaterial(s,k);matSeen.set(key,m)}return m}
function kbFor(s,t){const m=materialOf(s,t);return m.e||m.v||null}
/* A closer set than the broad one of materialOf(), from the rows of FOCUS (catalog/focus.js): {cat} for generated math, {e} for a library entry, null when the broad set is right.
   A topic that names several things ("Heart and blood vessels") keeps the broad set. Only question versions 5 and 6 use this. */
function focusOf(s,t){const k=bareTopic(t),key=JSON.stringify([planText(s),k]);if(focusSeen.has(key))return focusSeen.get(key);if(focusSeen.size>4000)focusSeen.clear();const m=findFocus(s,k);focusSeen.set(key,m);return m}
function findFocus(s,k){const of=x=>{const m=materialOf(s,x);return m.cat||m.e},base=s&&of(k);if(!base||radicalKind(k))return null;const src=base.re.source,math=QLIB.includes(base),calc=x=>FOCUS_MATH.find(c=>c.focus===x.slice(1)),rows=(window.FOCUS||[]).filter(w=>src.startsWith(w[0])&&(!w[3]||w[3].test(planText(s)))&&(w[2][0]!=='~'?!math||w[3]:math?!(calc(w[2])||{}).kinds:((calc(w[2])||{}).kinds||[]).includes(base.k))),to=x=>(rows.find(w=>w[1].test(x))||[])[2],named=rows.some(w=>(w[1].exec(k)||[''])[0].length===k.length);if(!rows.length)return null;
const parts=k.split(/\s*(?:[,;&\/]|\band\b|\bvs\b\.?)\s*/i).filter(Boolean),all=new Set([to(k)].concat(parts.map(x=>to(x)||(parts.length>1&&!named&&!/^(\w+ing|structures?|functions?|anatomy|physiology|types?|parts|laws|rules|properties|components|composition|location|growth)$/i.test(x)?'broad':''))).filter(Boolean));if(all.size!==1)return null;
const w=[...all][0];if(w[0]==='~'){const cat=calc(w);return cat?{cat}:null}const e=libEntry(w);return e&&e!==base?{e}:null}
/* '#name': an entry of catalog/focus.js. '=start': the library entry whose pattern starts like this. */
function libEntry(w){return w[0]==='#'?KB.find(x=>x.focus===w.slice(1)):w[0]==='='?KB.find(x=>x.re.source.startsWith(w.slice(1))):null}
/* Flashcards: the closer set too, except for a topic that already has cards of the broad set. */
function vocabSource(s,t,keys){const e=kbFor(s,t),f=focusOf(s,t);if(!f||!f.e)return e;const own=new Set(f.e.t.map(x=>x[0]));return e&&e.t.some(x=>!own.has(x[0])&&keys.some(h=>h.has((t+'|'+x[0]).toLowerCase())))?e:f.e}
function topicLevel(s,t){return peekMeta(s,t).difficulty||s.difficulty||'Moderate'}
function levelMult(l){return l==='Easy'?0.8:l==='Hard'?1.25:1}
function scaleMin(m,f){return(m>0&&f!==1)?Math.max(5,Math.round(m*f/5)*5):m}
function vocabTerms(s,t,e=kbFor(s,t),lv=topicLevel(s,t)){if(!e)return[];const core=e.t.filter(x=>!x[4]),ext=e.t.filter(x=>x[4]);return lv==='Easy'?core.slice(0,5):lv==='Hard'?e.t.slice():core.concat(ext.slice(0,2))}
function ensureVocab(s){if(!s||!Array.isArray(s.topics))return 0;if(!Array.isArray(s.cards))s.cards=[];if(!Array.isArray(s.vocabGone))s.vocabGone=[];const have=new Set(s.cards.map(c=>c&&c.key).filter(Boolean)),gone=new Set(s.vocabGone);let n=0;s.topics.forEach(t=>{const e=vocabSource(s,t,[have,gone]);const mod=peekMeta(s,t).module||(e&&e.mod)||'';vocabTerms(s,t,e).forEach(v=>{const key=(t+'|'+v[0]).toLowerCase();if(have.has(key)||gone.has(key))return;have.add(key);s.cards.push({id:'v'+hashStr(s.id+key).toString(36),q:v[0],a:v[1],x:v[2],ex:v[3]||'',t,m:mod,auto:1,src:'library',key,streak:0,miss:0});n++})});return n}
function migrateTopics(s){if(!Array.isArray(s.vocabGone))s.vocabGone=[];if(!s.moduleDesc||typeof s.moduleDesc!=='object'||Array.isArray(s.moduleDesc))s.moduleDesc={};(s.topics||[]).forEach(t=>{const m=peekMeta(s,t);if(typeof m.complete!=='boolean'){const o=topicBlocks(s,t);const all=[].concat(o.Watch,o.Practice,o.Vocab,o.Review);if(all.length&&all.every(x=>x.a.done))metaOf(s,t).complete=true}});ensureVocab(s)}
function videoOf(s,t){const w=topicBlocks(s,t).Watch;const b=w.find(x=>x.a.video);return b?b.a.video:null}
/* A saved video can be a whole lecture or exam review. The estimate follows its real length up to 90 minutes; beyond that the student is not expected to sit through it in one go. */
function videoWatchMin(sec){return Math.min(90,Math.max(5,Math.ceil(sec/60)))}
function estimateFor(s,t,type){const lv0=topicLevel(s,t),f=autoDays(s)&&lv0==='Hard'?1.5:levelMult(lv0),m=peekMeta(s,t),l0=learnMinutesFor(s.learnBalance||'Balanced');
if(type==='Watch'){const v=videoOf(s,t);if(v&&v.durationSec>0)return videoWatchMin(v.durationSec);return s.mode==='Review'?Math.max(5,Math.round(l0.watch/10)*5):l0.watch}
if(type==='Practice'){let p=scaleMin(l0.practice,f);if(m.priority==='High')p=Math.round(p*1.2/5)*5;return p}
if(type==='Vocab'){const n=vocabTerms(s,t).length;return n?Math.min(30,Math.max(5,Math.ceil(n*1.25/5)*5)):scaleMin(vocabMinutesFor(s.vocabBalance||'Balanced'),f)}
return scaleMin(reviewMinutesFor(s.reviewAmount||'Moderate'),f)}
function reestimate(s,t){const o=topicBlocks(s,t);['Watch','Practice','Vocab','Review'].forEach(k=>o[k].forEach(x=>{if(!x.a.done&&!isCut(x.a))x.a.durationMin=estimateFor(s,t,k)}));
['Practice','Vocab','Review'].forEach(k=>{const l=o[k].map(x=>x.a).filter(isCut),open=l.filter(a=>!a.done);if(!open.length)return;const n=Math.max(open.length,Math.round((estimateFor(s,t,k)-dayMinutes(l.filter(a=>a.done)))/5));open.forEach((a,i)=>{a.durationMin=5*(Math.floor(n/open.length)+(i<n%open.length?1:0))})});if(peekMeta(s,t).cut!==undefined)metaOf(s,t).cut=cutKey(s,t)}
/* Study days (flag `studyDays`, off until Kyle approves screenshots): optional s.offDays = weekday numbers (0=Sunday) the planner never schedules on. Students can still move a topic onto an off day by hand. */
function studyDay(s,iso){const p=pickedDays(s);if(p&&iso>=p.first&&iso<=p.last)return p.map[iso]>0;if(!flag('studyDays')||!s||!Array.isArray(s.offDays)||!s.offDays.length||s.offDays.length>=7)return true;return s.offDays.indexOf(new Date(iso+'T12:00:00Z').getUTCDay())<0}
function offDaysOn(s){return flag('studyDays')&&!!s&&Array.isArray(s.offDays)&&s.offDays.length>0&&s.offDays.length<7}
function nextStudyDay(s,iso){let d=iso;for(let i=0,n=pickedDays(s)?800:7;i<n&&!studyDay(s,d);i++)d=addDays(d,1);return d}
/* gap between two days, counting only study days when days off are set (recall spacing) */
function studyGap(s,a,b){if(!offDaysOn(s)&&!pickedDays(s))return daysBetween(a,b);let n=0;for(let d=addDays(a,1),g=0;d<=b&&g<800;d=addDays(d,1),g++)if(studyDay(s,d))n++;return n}
/* Study calendar (flag `studyCal`, on since 2026-12-20): optional s.dayMins = {'YYYY-MM-DD': minutes}. Between the first and last picked day only picked days are study days;
   outside that range offDays and topicsPerDay apply as before. The result is cached per dayMins object, so replace that object instead of changing it. */
const pickCache=new WeakMap();
function pickedDays(s){const src=s&&s.dayMins;if(!flag('studyCal')||!src||typeof src!=='object')return null;if(pickCache.has(src))return pickCache.get(src);const map={};Object.keys(src).sort().forEach(d=>{const m=Math.round(Number(src[d]));if(/^\d{4}-\d{2}-\d{2}$/.test(d)&&d<'2100'&&isFinite(Date.parse(d+'T12:00:00Z'))&&addDays(d,0)===d&&m>0&&m<=1440)map[d]=m});const k=Object.keys(map),r=k.length?{map,first:k[0],last:k[k.length-1]}:null;pickCache.set(src,r);return r}
function futurePicks(s){const p=pickedDays(s),t0=todayISO();return p?Object.keys(p.map).filter(d=>d>=t0):[]}
const PICK_SLACK=1.1;/* estimates are rough, so a day may run 10% over the hours chosen */
/* ===== one topic over several days (flag `splitTopics`): optional topicMeta[topic].days (2 to 7). Blocks of such a topic carry sd = its number of days; an activity cut in two or more also carries part and parts. ===== */
const SPLIT_MAX=7;
function isCut(a){return Number.isInteger(a.parts)&&a.parts>1&&Number.isInteger(a.part)&&a.part>0&&a.part<=a.parts}
function ownDays(s,t){const n=Math.floor(Number(peekMeta(s,t).days));return flag('splitTopics')&&n>1?Math.min(SPLIT_MAX,n):1}
/* In a plan that fills its own days, a topic without a chosen number has the number it was divided into. */
function splitDays(s,t){const n=ownDays(s,t);if(n>1||!autoDays(s)||!flag('splitTopics'))return n;let m=1;Object.values(s.schedule||{}).forEach(l=>(l||[]).forEach(a=>{if(a.sd>m&&baseTopic(a)===t)m=a.sd}));return Math.min(SPLIT_MAX,m)}
/* Topics with work on a past day: they keep their dates when the plan is rebuilt. */
function startedTopics(s){const t0=todayISO(),set=new Set();Object.keys((s&&s.schedule)||{}).forEach(d=>{if(d<t0)(s.schedule[d]||[]).forEach(a=>{if(a.type==='Watch'||a.sd>1)set.add(baseTopic(a))})});return set}
/* Divides activities over days: one list of blocks per day. Activities keep their order and the days come out as even as possible in estimated minutes. The video is never cut. Practice is cut first; vocabulary and review only when there are more days than that allows. The smallest piece is 5 minutes, so there can be fewer days than asked for. */
function divide(b,want){if(want<2||!b.length)return b.length?[b]:[];
const u=[];b.forEach((a,i)=>{const k=a.type==='Watch'?1:Math.max(1,Math.floor(a.durationMin/5));for(let j=0;j<k;j++)u.push({i,m:j<k-1?5:a.durationMin-5*(k-1)})});
const N=Math.min(want,u.length);if(N<2)return[b];
const cost=(x,y)=>{let m=0;for(let j=x;j<y;j++)m+=u[j].m;return m*m+(x&&u[x].i===u[x-1].i?(b[u[x].i].type==='Practice'?1:200):0)};
const best=[[0]],from=[[]];for(let d=1;d<=N;d++){best[d]=[];from[d]=[];for(let y=d;y<=u.length;y++)for(let x=d-1;x<y;x++){if(best[d-1][x]===undefined)continue;const c=best[d-1][x]+cost(x,y);if(best[d][y]===undefined||c<best[d][y]){best[d][y]=c;from[d][y]=x}}}
const days=[];for(let d=N,y=u.length;d>0;y=from[d][y],d--){const min={};for(let j=from[d][y];j<y;j++)min[u[j].i]=(min[u[j].i]||0)+u[j].m;days.unshift(min)}
return days.map(min=>Object.keys(min).map(i=>({...b[i],id:uid(),durationMin:min[i]})))}
/* Writes sd, part and parts on a topic's blocks, given in date order. */
function numberParts(all,sd){['Watch','Practice','Vocab','Review'].forEach(k=>{const l=all.filter(a=>a.type===k);l.forEach((a,i)=>{if(l.length>1){a.part=i+1;a.parts=l.length}else{delete a.part;delete a.parts}})});all.forEach(a=>{if(sd>1)a.sd=sd;else delete a.sd})}
/* What a split topic's days were made from, kept in topicMeta[topic].cut. While it is unchanged, saving the plan keeps every day as it is. */
function cutKey(s,t){return [splitDays(s,t),s.scheduleGoal||'Learn new topics in order'].concat(['Watch','Practice','Vocab','Review'].map(k=>estimateFor(s,t,k))).join('|')}
function topicParts(s,t){return partsOf(topicPlan(s,t),splitDays(s,t))}
function partsOf(plan,n){const p=divide(plan,n);if(p.length>1){numberParts(p.flat(),p.length);p.flat().forEach(a=>{if(a.type==='Practice'&&a.part)a.practiceSet=a.part-1})}return p}
/* A block with practice answers on it. These are never dropped. */
function answered(a){return !!a.started||['correct','mFirst','mMiss'].some(m=>a[m]&&Object.keys(a[m]).length>0)}
/* Plans a topic again that already has blocks. on = {date: its blocks}. Finished blocks stay exactly as they are, on their day. If the topic's settings did not change (cutKey), the unfinished blocks keep their days too: one part per day. Otherwise the rest is divided over the days that are left.
   past: every block given is in the past and stays (the topic was removed and added again), so only missing work is planned. full = days whose work is all finished; they take no further part of this topic.
   Unfinished blocks hand their id, time, video and answers to the new block in the same place. With fewer practice parts than before, the parts with answers are kept first (each part has its own questions); if more parts have answers than there are places, the last practice is cut again so that none is lost. The time of a part that goes is added to the last one. */
function resumeParts(s,t,on,past){const dates=Object.keys(on).sort(),all=dates.flatMap(d=>on[d].map(a=>({a,d}))),keep=all.filter(x=>past||x.a.done),left=all.filter(x=>!keep.includes(x)),open=left.map(x=>x.a),was=past&&flag('splitTopics')?Math.max(1,...keep.map(x=>x.a.sd||1)):1,want=Math.min(SPLIT_MAX,Math.max(splitDays(s,t),was));
const full=new Set(dates.filter(d=>!left.some(x=>x.d===d))),out={keep,full,past,apart:want>1};
if(!past&&peekMeta(s,t).cut===cutKey(s,t)&&new Set(all.map(x=>x.a.sd||1)).size===1&&topicPlan(s,t).every(p=>all.some(x=>x.a.type===p.type)))return Object.assign(out,{same:true,parts:dates.map(d=>left.filter(x=>x.d===d).map(x=>x.a)).filter(l=>l.length)});
const todo=[];topicPlan(s,t).forEach(a=>{const k=keep.filter(x=>x.a.type===a.type).map(x=>x.a);if(!k.length){todo.push(a);return}if(k.length>=Math.max(1,...k.map(x=>isCut(x)?x.parts:1)))return;todo.push({...a,durationMin:Math.max(5,Math.round((a.durationMin-dayMinutes(k))/5)*5)})});
const parts=divide(todo,Math.max(1,want-full.size));
['Practice','Vocab','Review'].forEach(k=>{const need=open.filter(a=>a.type===k&&answered(a)).length,l=parts.flat().filter(a=>a.type===k);if(!l.length||need<=l.length)return;const a=l[l.length-1],day=parts.find(x=>x.includes(a)),n=need-l.length+1,u=Math.max(n,Math.round(a.durationMin/5));day.splice(day.indexOf(a),1,...Array.from({length:n},(_,i)=>({...a,id:uid(),durationMin:5*(Math.floor(u/n)+(i<u%n?1:0))})))});
['Watch','Practice','Vocab','Review'].forEach(k=>{const news=parts.flat().filter(a=>a.type===k),had=open.filter(a=>a.type===k),first=had.length>news.length?had.filter(answered).concat(had.filter(a=>!answered(a))).slice(0,news.length):had,olds=had.filter(a=>first.includes(a)),gone=had.filter(a=>!first.includes(a)),sets=new Set(keep.filter(x=>x.a.type===k).map(x=>x.a.practiceSet||0));news.forEach((a,i)=>{const o=olds[i],m=a.durationMin;if(o){copyProgress(o,a);if(k!=='Watch')a.durationMin=m;sets.add(a.practiceSet||0)}});if(k==='Practice')news.slice(olds.length).forEach(a=>{let n=0;while(sets.has(n))n++;a.practiceSet=n;sets.add(n)});
/* No place at all, such as an answered part next to a finished whole practice after an account merge: the block stays as it is. */
gone.filter(answered).forEach(o=>{if(!parts.length)parts.push([]);parts[parts.length-1].push(o)});
const sec=gone.filter(o=>!answered(o)).reduce((n,o)=>n+(o.actualSec||0),0),to=news[news.length-1]||(keep.find(x=>x.a.type===k)||{}).a;if(sec&&to)to.actualSec=(to.actualSec||0)+sec});
return Object.assign(out,{parts})}
/* Lays topics on days in order. A topic in progress goes first each day, one part a day; take(day,blocks,more) says whether the blocks fit. x.on: already in progress. x.avoid: days that already hold a finished part of it. alone: the next topic waits until the one before it is finished (Mastery lock). */
function layParts(items,days,take,alone){const out={},fits=(d,x,more)=>!(x.avoid&&x.avoid.has(d))&&take(d,x.parts[x.k],more),put=(d,x)=>{(out[d]=out[d]||[]).push(...x.parts[x.k]);x.k++;last=d};let last='',i=0,act=items.filter(x=>x.on).map(x=>({...x,k:0}));const wait=items.filter(x=>!x.on);
for(const d of days){if(!act.length&&i>=wait.length)break;const next=[];act.forEach(x=>{if(fits(d,x,true))put(d,x);if(x.k<x.parts.length)next.push(x)});
while(i<wait.length&&!(alone&&next.length)){const x={...wait[i],k:0};if(!fits(d,x,false))break;put(d,x);i++;if(x.k<x.parts.length)next.push(x)}act=next}
return{out,last,left:act.map(x=>({...x,on:true,parts:x.parts.slice(x.k)})).concat(wait.slice(i))}}
/* Puts topics on the picked days. Every day gets work while there is any. First try an even share per day; if that leaves work over, fill each day up to its hours. held = minutes already on a day; fin = how many of today's are finished work. fin counts toward today's even share, so saving again after finishing today's work does not add to today.
   own = minutes of a split topic finished today: they do not push the rest of that same topic off today. */
function fillPicked(s,items,days,held,fin,alone,own){const map=pickedDays(s).map,t0=todayISO(),sum=l=>l.reduce((a,b)=>a+b,0);const free=d=>Math.max(0,map[d]-((held[d]||0)-(d===t0?fin:0))),room=sum(days.map(free)),share=room?Math.min(1,(sum(items.map(x=>sum(x.parts.map(dayMinutes))))+fin)/room):1;const cumBy={};let cum=0;days.forEach(d=>{cum+=free(d);cumBy[d]=cum});
const run=even=>{const long=[],used={};let placed=fin;const r=layParts(items,days,(d,b,more)=>{const m=dayMinutes(b),u=(held[d]||0)+(used[d]||0),over=u+m>map[d]*PICK_SLACK,mine=d===t0&&own[baseTopic(b[0])]||0;if(u-mine>0&&(over||(even&&!more&&(used[d]||(fin&&d===t0))&&placed+m/2>cumBy[d]*share)))return false;if(over)long.push(d);used[d]=(used[d]||0)+m;placed+=m;return true},alone);r.long=long;return r};
const e=run(true);return e.left.length?run(false):e}
/* Usual pace: perDay topics on each study day; every day of a split topic counts as one. busy = started split topics already on a day. */
function*studyDaysFrom(s,start){for(let d=start,g=0,skips=0;g<3000;d=addDays(d,1)){if(!studyDay(s,d)&&skips<7){skips++;continue}skips=0;g++;yield d}}
function fillPace(s,items,start,perDay,busy,alone){const n={};return layParts(items,studyDaysFrom(s,start),d=>{const k=n[d]===undefined?(busy[d]||0):n[d];if(k>=perDay)return false;n[d]=k+1;return true},alone)}
/* ===== days that fill themselves (flag `autoDays`): plans with the optional field autoFill have no number of topics per day. A day takes the work of one normal topic (autoBase, about an hour); a topic with more work than that gets more days. With a due date the day grows only as much as needed. Plans without the field are planned exactly as before. ===== */
const AUTO_SLACK=1.05;
/* One topic of normal difficulty with these settings: video, practice, review and 10 minutes of vocabulary. */
function autoBase(s){const l=learnMinutesFor(s.learnBalance||'Balanced');return l.watch+l.practice+reviewMinutesFor(s.reviewAmount||'Moderate')+10}
function autoDays(s){return flag('autoDays')&&!!s&&s.autoFill===true}
/* free = the plan may divide this topic itself: the student chose no days for it, and it is not in progress. */
function autoCut(x,cap){if(!x.free||x.on)return x;const m=dayMinutes(x.plan),n=m>cap&&flag('splitTopics')?Math.min(SPLIT_MAX,Math.ceil(m/cap)):1;x.cuts=x.cuts||{};return{...x,parts:x.cuts[n]||(x.cuts[n]=n>1?partsOf(x.plan,n):[x.plan])}}
/* held = minutes already on a day. Finds the shortest day length with which everything is planned before the review day, else by the due date, else as early as it can be. peak = minutes on the fullest day it used. */
function autoLay(s,items,start,end,held,alone){const lay=T=>{const cap=T*AUTO_SLACK,used={},r=layParts(items.map(x=>autoCut(x,cap)),studyDaysFrom(s,start),(d,b)=>{const m=dayMinutes(b),u=(held[d]||0)+(used[d]||0);if(u>0&&u+m>cap)return false;used[d]=(used[d]||0)+m;return true},alone);r.peak=Math.max(0,...Object.keys(used).map(d=>used[d]+(held[d]||0)));return r};
const ld=end&&end>=start?learnDays(s,start,end):null,n=ld?ld.days.length:0;if(!n)return Object.assign(lay(autoBase(s)),{ld,by:''});
const lastL=ld.days[n-1],top=lay(1e9),by=top.last<=lastL?lastL:top.last<=end?end:top.last;
const all=items.reduce((k,x)=>k+(x.plan&&!x.on?dayMinutes(x.plan):x.parts.reduce((j,b)=>j+dayMinutes(b),0)),0);let r=top;
for(let T=Math.max(autoBase(s),5*Math.floor(all/n/AUTO_SLACK/5));T<=all+1440;T=T<600?T+5:Math.ceil(T*1.05)){const k=lay(T);if(k.last<=by){r=k;break}}
return Object.assign(r,{ld,by})}
/* When a topic in progress has more days left than there are before the review day, its parts are put together, as few as possible (l = the most days one topic still gets). The blocks themselves do not change. Days the student chose (x.own) stay apart. */
function autoFill(s,items,start,end,held,alone){let r=autoLay(s,items,start,end,held,alone);const most=Math.max(1,...items.map(x=>x.own?1:x.parts.length)),days=r.ld?r.ld.days:[];r.l=most;if(!days.length)return r;const lim=days[days.length-1],join=(p,n)=>p.length<=n?p:Array.from({length:n},(_,i)=>p.slice(Math.floor(i*p.length/n),Math.floor((i+1)*p.length/n)).flat());
for(let l=Math.max(1,most-1);r.last>lim&&l>0;l--){const k=autoLay(s,items.map(x=>x.own?x:{...x,parts:join(x.parts,l),avoid:l===1?null:x.avoid}),start,end,held,alone);if(k.last<r.last){r=k;r.l=l}}return r}
/* A divided topic begun on an earlier day keeps its days, unless they are too late for a test date that moved closer: then each day comes forward only as far as it must, and shares a day when there are too few. The blocks do not change. */
function pullIn(s,future,usedT){const t0=todayISO(),end=/^\d{4}-\d{2}-\d{2}$/.test(s.endDate||'')&&s.endDate>=t0?s.endDate:'',pk=futurePicks(s),after=end?learnDays(s,t0,end).days.filter(d=>!pk.length||d>pk[pk.length-1]):[],early=pk.filter(d=>d<end).concat(after),days=early.length?early:pk.filter(d=>d<=end),n=days.length;if(!n)return; /* picked days count before the usual study days, as in the rest of the plan; when every picked day is after the test, the student's days still decide */
(s.topics||[]).forEach(t=>{if(!usedT.has(t)||ownDays(s,t)>1)return;const mine=a=>baseTopic(a)===t&&a.sd>1&&!a.done,ds=Object.keys(future).sort().filter(d=>future[d].some(mine)),k=ds.length;if(!k||ds[k-1]<=days[n-1])return;
const got=ds.map(d=>future[d].filter(mine));ds.forEach(d=>{future[d]=future[d].filter(a=>!mine(a))});ds.forEach((d,i)=>{const lim=days[Math.max(0,n-k+i)],to=d<lim?d:lim;future[to]=(future[to]||[]).concat(got[i])})})}
/* What the student is told after an automatic plan with a due date. */
function autoNote(r,end,held){const ld=r.ld;if(!ld)return '';if(!ld.days.length)return 'None of your study days fall before '+shortDate(end)+', so topics are scheduled after it. Consider a later date.';if(r.last>end)return 'Some topics run past '+shortDate(end)+'. Choose a later date or more study days.';
const free=ld.review&&r.last<ld.review&&!(held[ld.review]>0);return[r.peak>90?'To finish by '+shortDate(end)+', your study days go up to about '+fmtMin(Math.round(r.peak/5)*5)+'.'+(free?' '+shortDate(ld.review)+' stays free for review.':''):'',free?'':'There is no day left to keep free for review before '+shortDate(end)+'.'].filter(Boolean).join(' ')}
/* Everything the days of an automatic plan are made from. While it is unchanged, saving the plan leaves its days alone. */
function fillKeyOf(s){return hashStr(JSON.stringify([s.topics,s.endDate||'',s.offDays||[],s.dayMins||{},s.mode,s.difficulty,s.scheduleGoal,s.learnBalance,s.vocabBalance,s.reviewAmount,(s.topics||[]).map(t=>{const m=peekMeta(s,t);return[m.difficulty||'',m.priority||'',ownDays(s,t)]})])).toString(36)}
/* What the student is told about picked days: long = days with a topic longer than the hours, left = topics that did not fit, days = the days used. */
function pickNotes(long,left,last,end,days,size){const notes=[];if(long.length)notes.push(long.length===1?'On '+shortDate(long[0])+' one topic needs more time than you chose.':'On '+long.length+' of your days one topic needs more time than you chose.');
if(left)notes.push(left+(left===1?' topic does':' topics do')+' not fit in the hours you chose, so '+(left===1?'it comes':'they come')+' after '+shortDate(last)+'.'+(size&&size.need>size.have?' This plan needs about '+fmtMin(Math.round(size.need/30)*30)+' and your days add up to '+fmtMin(size.have)+'.':'')+' Add days or hours to fit '+(left===1?'it':'them')+' in.');
if(end&&((left&&end<=last)||days.some(d=>d>end)))notes.push('Some topics fall after '+shortDate(end)+'. Pick earlier days or more hours to finish before then.');return notes}
/* The study day kept free before a due date (see learnDays), when nothing is planned on it or after it. */
function reviewDayOf(s){if(!flag('reviewDay')||!/^\d{4}-\d{2}-\d{2}$/.test(s.endDate||''))return '';let last='';Object.keys(s.schedule||{}).forEach(d=>{if(d>last&&s.schedule[d].length)last=d});for(let d=addDays(s.endDate,-1),g=0;last&&d>last&&g<14;d=addDays(d,-1),g++)if(studyDay(s,d))return d;return ''}
const REVIEW_TIP='Nothing new today. Go over your flashcards and the topics you found hardest.';
/* The activities of one topic, in the order the plan's goal asks for. */
function topicPlan(s,topic){const goal=s.scheduleGoal||'Learn new topics in order',vocabMix=vocabMixFor(s.vocabBalance||'Balanced');const lv=topicLevel(s,topic);const watch={id:uid(),type:'Watch',topic,durationMin:estimateFor(s,topic,'Watch'),done:false,savedVideo:''};const practice={id:uid(),type:'Practice',topic,durationMin:estimateFor(s,topic,'Practice'),done:false,practiceSet:0,started:false,drillCount:vocabMix.drill,wordCount:vocabMix.word,level:lv};const vm=estimateFor(s,topic,'Vocab');const vocab={id:uid(),type:'Vocab',topic:'Vocab: '+topic,durationMin:vm,done:false};const review={id:uid(),type:'Review',topic,durationMin:estimateFor(s,topic,'Review'),done:false};const b=[];if(goal==='Review weak topics first'){b.push(review,watch,practice)}else if(goal==='Mix new + review'){b.push(watch,review,practice)}else{b.push(watch,practice)}if(vm>0&&vocabTerms(s,topic).length)b.push(vocab);if(goal!=='Review weak topics first'&&goal!=='Mix new + review')b.push(review);return b}
/* Days new topics may use before a due date. The due date and the last study day before it stay free for review. With one study day left before it, that day is for the topics and `review` is empty: nothing new lands on the day of the test. Only when it is due today, or no study day comes before it, is the due date itself used. `all` counts every study day up to and including the due date. */
function learnDays(s,from,end){const all=[];for(let d=from,g=0;d<=end&&g<800;d=addDays(d,1),g++)if(studyDay(s,d))all.push(d);const before=all.filter(d=>d<end),review=before.length>1?before.pop():'';return before.length?{days:before,review,all:all.length}:{days:all,review:'',all:all.length}}
function planPace(s){return s.topicsPerDay!=null?Math.min(10,Math.max(1,Number(s.topicsPerDay)||1)):(s.scheduleGoal==='Cram before end date'?2:1)}
function generateSchedule(s){const t0=todayISO();const oldAll=s.schedule||{};const kept={},oldFuture={};Object.keys(oldAll).forEach(d=>{if(d<t0)kept[d]=oldAll[d];else oldFuture[d]=oldAll[d]});
const usedT=startedTopics(s);const auto=autoDays(s),touched=a=>a.done||a.actualSec||a.started||a.correct||a.mFirst||a.mMiss;if(auto)pullIn(s,oldFuture,usedT);
/* With picked days, a topic that is already finished stays on its day. Finished today, it uses up hours of today; finished ahead of time, it leaves the hours of its day free. */
if(futurePicks(s).length||auto){const open=new Set(),done=new Set();Object.values(oldFuture).forEach(l=>l.forEach(a=>(a.done?done:open).add(baseTopic(a))));done.forEach(t=>{if(!open.has(t))usedT.add(t)})}
/* Topics that are or were split are planned again around their finished work. */
const again={},blocksOn=(src,t)=>{const o={};Object.keys(src).forEach(d=>{const l=(src[d]||[]).filter(a=>baseTopic(a)===t);if(l.length)o[d]=l});return o};
(s.topics||[]).forEach(t=>{const f=blocksOn(oldFuture,t),fl=Object.values(f).flat();if(usedT.has(t)){const p=blocksOn(kept,t);if(fl.length||topicDone(s,t)||!Object.values(p).flat().some(a=>a.sd>1))return;const r=resumeParts(s,t,p,true);if(r.parts.length){again[t]=r;r.on=true;usedT.delete(t)}}
else if(fl.length&&!(auto&&ownDays(s,t)<2&&!fl.some(touched))&&(splitDays(s,t)>1||fl.some(a=>a.sd>1||isCut(a))||(auto&&(fl.some(a=>a.done)||fl.filter(a=>a.type==='Practice').length>1)))){const r=again[t]=resumeParts(s,t,f,false);r.on=r.keep.some(x=>x.d===t0);r.pin=true}});
const rank=t=>{const p=peekMeta(s,t).priority;return p==='High'?0:p==='Low'?2:1};
const topics=(s.topics||[]).map((t,i)=>[t,i]).filter(x=>!usedT.has(x[0])).sort((a,b)=>rank(a[0])-rank(b[0])||a[1]-b[1]).map(x=>x[0]);
const sched={};let start=t0,rest=topics.map(t=>hasOwn(again,t)?{t,parts:again[t].parts,own:ownDays(s,t)>1,on:again[t].on,avoid:again[t].apart?again[t].full:null}:auto&&ownDays(s,t)<2?{t,plan:topicPlan(s,t),free:!Object.values(blocksOn(oldFuture,t)).flat().some(touched)}:{t,parts:topicParts(s,t),own:ownDays(s,t)>1}).map(x=>x.plan?{...x,parts:[x.plan]}:x).filter(x=>x.parts.length);const split=rest.some(x=>x.parts.length>1),alone=!!(MAS&&MAS.active());
const busy={};let lastBusy='';Object.keys(oldFuture).forEach(d=>{const n=new Set((oldFuture[d]||[]).filter(a=>a.sd>1&&!a.done&&usedT.has(baseTopic(a))&&(s.topics||[]).includes(baseTopic(a))&&!topicDone(s,baseTopic(a))).map(baseTopic)).size;if(n){busy[d]=n;if(d>lastBusy)lastBusy=d}});
Object.keys(again).forEach(t=>{const r=again[t];/* A day of it finished today counts toward today's pace; one finished ahead of time leaves its day free, as with the study calendar. */
if(r.pin&&r.apart&&r.full.has(t0))busy[t0]=(busy[t0]||0)+1});
if(alone&&lastBusy>start)start=lastBusy;
let perDay=planPace(s);s.scheduleNote='';
const hasEnd=/^\d{4}-\d{2}-\d{2}$/.test(s.endDate||'');const end=(hasEnd&&s.endDate>=t0)?s.endDate:null;
if(hasEnd&&!end)s.scheduleNote='That date has already passed, so topics are scheduled from today. If you have another test coming up, change the date in Edit plan.';
const offOn=offDaysOn(s),picks=futurePicks(s).filter(d=>d>=start);
/* Picked days: a topic is divided to fit the middle of the hours chosen, and with days to spare (over) into normal days. */
const cutFor=(l,over,whole)=>{const h=picks.map(d=>pickedDays(s).map[d]).sort((a,b)=>a-b),mid=h[Math.floor((h.length-1)/2)]*PICK_SLACK,top=h[h.length-1]*PICK_SLACK,share=over?Math.max(autoBase(s),l.reduce((n,x)=>n+x.parts.reduce((m,b)=>m+dayMinutes(b),0),0)/over.length)*AUTO_SLACK:1/0;return l.map(x=>autoCut(x,whole&&whole.has(x.t)?top:Math.min(mid,share)))};
if(picks.length&&rest.length){const held={},own={},inPlan=a=>(s.topics||[]).includes(baseTopic(a)),fin0=a=>a.done&&inPlan(a)&&(usedT.has(baseTopic(a))||hasOwn(again,baseTopic(a)));picks.forEach(d=>{held[d]=dayMinutes((oldFuture[d]||[]).filter(a=>a.done?d===t0&&fin0(a):usedT.has(baseTopic(a))&&inPlan(a)))});
if(auto)rest=cutFor(rest,picks);
const mine=(oldFuture[t0]||[]).filter(fin0);mine.forEach(a=>{const t=baseTopic(a);if(hasOwn(again,t))own[t]=(own[t]||0)+(blockMin(a)||0)});
let r=fillPicked(s,rest,picks,held,picks[0]===t0?dayMinutes(mine):0,alone,own);if(auto&&r.left.length){const again2=l=>fillPicked(s,l,picks,held,picks[0]===t0?dayMinutes(mine):0,alone,own),over=x=>x.left.reduce((n,y)=>n+y.parts.reduce((m,p)=>m+dayMinutes(p),0),0);rest=cutFor(rest);r=again2(rest);
/* A topic that still does not fit is cut for the longest day instead: on days of very different length it may fit there whole. Never by going over the hours of more days. */
const whole=new Set();for(let k=r;k.left.some(x=>!whole.has(x.t));){k.left.forEach(x=>whole.add(x.t));const l=cutFor(rest,null,whole);k=again2(l);if(over(k)<over(r)&&k.long.length<=r.long.length){r=k;rest=l}if(!k.left.length)break}}Object.assign(sched,r.out);const size={need:rest.reduce((n,x)=>n+x.parts.reduce((m,b)=>m+dayMinutes(b),0),0),have:picks.reduce((n,d)=>n+Math.max(0,pickedDays(s).map[d]-(held[d]||0)),0)};rest=r.left;const last=picks[picks.length-1];s.scheduleNote=(s.scheduleNote?[s.scheduleNote]:[]).concat(pickNotes(r.long,new Set(rest.map(x=>x.t)).size,last,end,Object.keys(r.out),size)).join(' ');start=addDays(last,1)}
const pace=k=>fillPace(s,rest,start,k,busy,alone);
if(auto){if(rest.length){const held={};Object.keys(oldFuture).forEach(d=>{const m=dayMinutes(oldFuture[d].filter(a=>(s.topics||[]).includes(baseTopic(a))&&(a.done?d===t0&&(usedT.has(baseTopic(a))||hasOwn(again,baseTopic(a))):usedT.has(baseTopic(a)))));if(m)held[d]=m});
const r=autoFill(s,rest,start,end,held,alone);Object.keys(r.out).forEach(d=>{sched[d]=(sched[d]||[]).concat(r.out[d])});const note=end&&end<start?(picks.length?'':'Some topics fall after '+shortDate(end)+', because a topic that takes several days is still in progress. Consider a later date.'):autoNote(r,end,held);if(note)s.scheduleNote=(s.scheduleNote?s.scheduleNote+' ':'')+note;rest=[]}}
else if(end&&end>=start&&rest.length){const before=s.scheduleNote?s.scheduleNote+' ':'',ld=learnDays(s,start,end),n=ld.days.length,lastL=ld.days[n-1]||end,left=new Set(rest.map(x=>x.t)).size;let slots=rest.reduce((k,x)=>k+x.parts.length,0);ld.days.forEach(d=>{slots+=busy[d]||0});let need=Math.ceil(slots/Math.max(1,n)),late='',noRev=!ld.review;
/* Split topics finish before the review day if they can, else by the due date without a review day, else they run past it. By the due date means only the parts that cannot come earlier: one-day topics are kept off the day of the test, with a higher pace if needed. */
if(n&&split&&need<=10){const fit=(to,lo)=>{let k=Math.max(lo,perDay);while(k<=10&&pace(k).last>to)k++;return k};let k=fit(lastL,need);if(k>10&&ld.all>n){k=fit(end,Math.ceil(slots/Math.max(1,ld.all)));if(k<=10){noRev=true;const spill=j=>{const r=pace(j);return r.last>end?1/0:one.filter(t=>(r.out[end]||[]).some(a=>baseTopic(a)===t)).length},one=rest.filter(x=>x.parts.length<2).map(x=>x.t);let low=spill(k);for(let j=k+1;j<=10&&low;j++){const m=spill(j);if(m<low){low=m;k=j}}}}if(k<=10)need=k;else late='A topic spread over several days runs past '+shortDate(end)+'. Choose fewer days for it, or a later date.'}
if(ld.review&&busy[ld.review])noRev=true;
if(n===0)s.scheduleNote=before+'None of your study days fall before '+shortDate(end)+', so topics are scheduled after it. Consider a later date.';else if(need>perDay){perDay=Math.min(10,need);s.scheduleNote=before+(need>10?(left>10*ld.all?'There are more topics than days before '+shortDate(end)+', even at 10 topics a day, so some topics fall after it. Consider a later date'+(split?' or fewer days for some topics.':'.'):'There are too many topics to keep a day free for review before '+shortDate(end)+', even at 10 topics a day. Consider a later date.'):late?'Pace raised to '+perDay+' topics per day.':'Pace raised to '+perDay+' topics per day so everything finishes by '+shortDate(end)+(offOn?' (study days only).':'.')+(ld.review&&!noRev?' '+shortDate(ld.review)+' stays free for review.':''))}
if(late)s.scheduleNote=(s.scheduleNote?s.scheduleNote+' ':'')+late;
if(n&&noRev&&!late)s.scheduleNote+=(s.scheduleNote?' ':'')+'There is no day left to keep free for review before '+shortDate(end)+'.'}
else if(end&&rest.length&&!picks.length)s.scheduleNote='Some topics fall after '+shortDate(end)+', because a topic that takes several days is still in progress. Consider a later date.';
if(rest.length){const r=pace(perDay).out;Object.keys(r).forEach(d=>{sched[d]=(sched[d]||[]).concat(r[d])})}
topics.forEach(t=>{const w=ownDays(s,t),g=w>1?topicParts(s,t).length:1;if(g<w)s.scheduleNote=(s.scheduleNote?s.scheduleNote+' ':'')+'"'+t+'" only has enough work for '+g+(g===1?' day.':' days.')});
const fresh={};Object.keys(oldFuture).forEach(d=>{fresh[d]=(oldFuture[d]||[]).filter(a=>!hasOwn(again,baseTopic(a)))});const plain={};Object.keys(sched).forEach(d=>{plain[d]=sched[d].filter(a=>!hasOwn(again,baseTopic(a)))});keepProgress(fresh,plain).forEach(x=>sched[x.d].push(x.a));
/* Finished blocks go back on their day; on each day a topic's blocks keep the order of its plan. */
Object.keys(again).forEach(t=>{if(!again[t].pin)return;const ds=new Set();again[t].keep.slice().reverse().forEach(x=>{(sched[x.d]=sched[x.d]||[]).unshift(x.a);ds.add(x.d)});const ord=topicPlan(s,t).map(a=>a.type),k=a=>ord.indexOf(a.type)*100+(a.part||0);ds.forEach(d=>{const l=sched[d],at=l.map((a,i)=>baseTopic(a)===t?i:-1).filter(i=>i>=0),mine=at.map(i=>l[i]).sort((p,q)=>k(p)-k(q));at.forEach((i,j)=>{l[i]=mine[j]})})});
/* never drop sessions: future sessions of topics that already started earlier keep their dates */
Object.keys(oldFuture).forEach(d=>{const rest=(oldFuture[d]||[]).filter(a=>usedT.has(baseTopic(a))&&(s.topics||[]).includes(baseTopic(a)));if(rest.length)sched[d]=(sched[d]||[]).concat(rest)});
/* Number the days of split topics by date and remember what they were made from. Past days count only for a topic planned again from them. */
(s.topics||[]).forEach(t=>{const r=hasOwn(again,t)?again[t]:null;if(!r&&!((auto||splitDays(s,t)>1)&&!usedT.has(t)))return;const ds=(r&&r.past?Object.keys(kept):[]).concat(Object.keys(sched)).sort().map(d=>(kept[d]||sched[d]).filter(a=>baseTopic(a)===t)).filter(l=>l.length);numberParts(ds.flat(),ds.length);if(ds.length>1||splitDays(s,t)>1)metaOf(s,t).cut=cutKey(s,t);else if(peekMeta(s,t).cut!==undefined)delete metaOf(s,t).cut});
if(end&&Object.keys(sched).some(d=>d>end&&sched[d].some(a=>!a.done&&a.sd>1))&&!/fall after|runs past/.test(s.scheduleNote))s.scheduleNote=(s.scheduleNote?s.scheduleNote+' ':'')+'Some topics fall after '+shortDate(end)+'.';
s.schedule=Object.assign({},kept,sched);
if(auto){(s.topics||[]).forEach(t=>{if(usedT.has(t))return;if(splitDays(s,t)>1||topicBlocks(s,t).Practice.some(x=>isCut(x.a)))metaOf(s,t).cut=cutKey(s,t);else if(peekMeta(s,t).cut!==undefined)delete metaOf(s,t).cut});s.fillKey=fillKeyOf(s)}else if(s.fillKey!==undefined)delete s.fillKey;ensureVocab(s)}
/* One old block's progress onto its replacement. */
function copyProgress(o,a){a.id=o.id;a.done=!!o.done;if(o.doneAt)a.doneAt=o.doneAt;if(o.actualSec)a.actualSec=o.actualSec;if(o.savedVideo)a.savedVideo=o.savedVideo;if(o.video){a.video=o.video;if(!a.done&&a.type==='Watch'&&o.video.durationSec>0)a.durationMin=videoWatchMin(o.video.durationSec)}if(o.practiceSet!=null)a.practiceSet=o.practiceSet;if(o.started!=null)a.started=o.started;if(o.correct)a.correct=o.correct;if(o.mFirst)a.mFirst=o.mFirst;if(o.mMiss)a.mMiss=o.mMiss;if(o.qv)a.qv=o.qv;if(o.aiSet)a.aiSet=o.aiSet;['aiKeep','ownKeep'].forEach(k=>{if(o[k])a[k]=o[k]});if(o.qv>2){/* the level and the mix belong to the questions these marks were earned on; a new test takes the new ones */['level','drillCount','wordCount'].forEach(k=>{if(o[k]!=null)a[k]=o[k]})}}
/* Returns the old blocks with work on them that found no place, with the last day of their topic: they are kept there. */
function keepProgress(oldS,newS){const pool={};Object.keys(oldS).sort().forEach(d=>(oldS[d]||[]).forEach(a=>{const k=a.type+'|'+a.topic;(pool[k]=pool[k]||[]).push(a)}));Object.keys(newS).sort().forEach(d=>newS[d].forEach(a=>{const o=(pool[a.type+'|'+a.topic]||[]).shift();if(o)copyProgress(o,a)}));
const home={};Object.keys(newS).sort().forEach(d=>newS[d].forEach(a=>{home[baseTopic(a)]=d}));return Object.values(pool).flat().filter(a=>hasOwn(home,baseTopic(a))&&(a.done||a.actualSec||answered(a))).map(a=>({d:home[baseTopic(a)],a}))}
/* Warnings about too much work are worked out when the plan is shown and never saved: finished work and changes in other plans would make a saved one wrong. */
const openMin=l=>dayMinutes((l||[]).filter(a=>!a.done));
/* The plan's own heaviest day, when it is 5 hours or more and not a day the student chose to make that long. */
function heavyDay(s){const t0=todayISO(),p=pickedDays(s);let min=0,day='',all=0;Object.keys(s.schedule||{}).forEach(d=>{if(d<t0)return;const m=openMin(s.schedule[d]);all+=m;if(p&&p.map[d]*PICK_SLACK>=m)return;if(m>min){min=m;day=d}});return min>=300?{day,min,all}:null}
function heavyNote(h,end,s){return 'Heads up: '+shortDate(h.day)+' is the heaviest day, about '+fmtMin(h.min)+' of estimated work'+(end?', and the whole plan is about '+fmtMin(Math.round(h.all/30)*30)+'. If that is more than you can do, set the topics that matter most to High priority so they come first, and remove topics you already know.':autoDays(s)?'. Consider more study days or hours.':'. Consider fewer topics per day.')}
/* Each plan is made on its own, so a day can be fine in one plan and too full with the others. `but` is a day that already has its own warning. */
function togetherNote(s,but){const t0=todayISO();let sum=0,on='',n=0;Object.keys(s.schedule||{}).forEach(d=>{if(d<t0||d===but)return;const mine=openMin(s.schedule[d]),others=state.subjects.filter(x=>x.id!==s.id).map(x=>openMin((x.schedule||{})[d])).filter(m=>m>0),m=others.reduce((a,b)=>a+b,mine);if(mine&&others.length&&m>sum){sum=m;on=d;n=others.length}});
return sum>=300?'With your other plan'+(n===1?'':'s')+', '+shortDate(on)+' adds up to about '+fmtMin(sum)+' of work. '+(autoDays(s)?'Choose other study days in one of them.':'Choose fewer topics per day or other days in one of them.'):''}
/* Everything the student should know about a plan. Older plans have a warning saved in scheduleNote: it is left there and not shown. */
function planNote(s){const h=heavyDay(s),end=/^\d{4}-\d{2}-\d{2}$/.test(s.endDate||'')&&s.endDate>=todayISO();let own=(s.scheduleNote||'').replace(/\s*Heads up: .*?(?:fewer topics per day\.|remove topics you already know\.|$)/,'').trim();
const spread=/\s*This is too much to fit comfortably.*?lighten it\./;if(!h)own=own.replace(spread,'').trim();else if(end)own=own.replace('so everything finishes by','to reach every topic by');
const onDay=end?new Set((s.schedule[s.endDate]||[]).filter(a=>a.type==='Watch'&&!a.done).map(baseTopic)).size:0;/* new topics on the day of the test, as the plan is now */
return[own,onDay?onDay+(onDay===1?' topic is':' topics are')+' planned for '+shortDate(s.endDate)+' itself, so start early or pick fewer topics if that is the test day.':'',h&&!spread.test(own)?heavyNote(h,end,s):'',togetherNote(s,h?h.day:'')].filter(Boolean).join(' ')}
/* ===== topic add / save ===== */
function parseTopicText(v){
if(flag('intake')&&flag('coverage')&&window.StudyHallIntake)return StudyHallIntake.parseList(v,{coverage:true,keepDuplicates:true}).map(cap);
return String(v||'').split(/[,\n;]/).map(x=>x.trim().replace(/\s+/g,' ').slice(0,80)).filter(Boolean).map(cap)}
function mergeTopics(text){const mo=((document.getElementById('planModule')||{}).value||'').trim();draft.mods=draft.mods||{};const r={added:[],dups:[]};const seen=x=>draft.topics.some(y=>y.toLowerCase()===x.toLowerCase());parseTopicText(text).forEach(t=>{if(seen(t))r.dups.push(t);else{draft.topics.push(t);r.added.push(t);if(mo)draft.mods[t]=mo}});return r}
function topicMsg(r){const n=r.added.length,d=r.dups.length;return n?'Added '+n+' topic'+(n===1?'':'s')+(d?' ('+d+' already in the list, skipped)':'')+'.':''}
function addTopicsFromInput(){const el=document.getElementById('topicsInput');if(!el||!draft)return;if(!el.value.trim()){draft.msg='';draft.err='Type a topic first. Separate several topics with commas or new lines.';render();return}if(flag('intake')&&window.StudyHallIntakeUI?.tooLong(el.value))return;const r=mergeTopics(el.value);el.value='';draft.err=r.added.length?'':'Those topics are already in your list.';draft.msg=topicMsg(r);render();const f=document.getElementById('topicsInput');if(f)f.focus()}
function topicHint(el){const h=document.getElementById('topicHint');if(!h)return;const n=parseTopicText(el.value).length;if(planFlow()){h.textContent=n?n+' entered':'';return}h.textContent=n?n+' topic'+(n===1?'':'s')+' typed. They are added when you press Enter, click Add topics, or save the plan.':''}
function applyOffDays(s){if(!flag('studyDays'))return;const o=[...new Set((draft.offDays||[]).map(Number).filter(n=>n>=0&&n<=6))].sort();if(o.length&&o.length<7)s.offDays=o;else delete s.offDays}
function applyDayMins(s){if(!flag('studyCal'))return;const p=pickedDays({dayMins:draft.dayMins});if(p)s.dayMins={...p.map};else delete s.dayMins}
/* ===== study calendar in the plan editor ===== */
const CAL_STEPS=[30,60,90,120,150,180,210,240,300,360,420,480,540,600,660,720];
function calHours(m){return +(m/60).toFixed(1)+' h'}
function calDayName(d){return new Date(d+'T12:00:00').toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'})}
function calSummary(){const f=futurePicks(draft),map=f.length?pickedDays(draft).map:{};return f.length?f.length+(f.length===1?' day, ':' days, ')+fmtMin(f.reduce((n,d)=>n+map[d],0)):'optional'}
/* What the schedule would say with these days: built on a copy, nothing is saved. */
/* ===== days for each topic, in the plan editor ===== */
function dayOpts(cur){return opts(Array.from({length:SPLIT_MAX},(_,i)=>[i+1,!i&&autoDays(draft)?'Auto':(i+1)+(i?' days':' day')]),cur)}
function draftDays(t){let n=hasOwn(draft.topicDays||{},t)?Math.floor(Number(draft.topicDays[t])):1;const s=draft.isEdit&&!hasOwn(draft.topicDays||{},t)&&state.subjects.find(x=>x.id===draft.id);if(s&&!autoDays(draft))n=Math.max(1,Math.floor(Number(peekMeta(s,t).days))||1,...Object.keys(s.schedule||{}).filter(d=>d<todayISO()).flatMap(d=>s.schedule[d]).filter(a=>baseTopic(a)===t&&a.sd>1).map(a=>a.sd));return n>1?Math.min(SPLIT_MAX,n):1}
function daysSelect(t,i,began){if(!flag('splitTopics'))return '';return '<select class="days-sel" id="days-'+i+'" onchange="setTopicDays('+i+',this.value)" aria-label="Days for '+esc(t)+(began?', already started':'')+'"'+(began?' disabled title="Already started, so it keeps its days"':'')+'>'+dayOpts(draftDays(t))+'</select>'}
function setTopicDays(i,v){const t=draft.topics[i];if(t==null)return;draft.topicDays={...(draft.topicDays||{}),[t]:Number(v)};calPaint();const n=document.getElementById('splitNote');if(n)n.textContent=splitNote()}
function splitNote(){const n=draft.topics.some(t=>draftDays(t)>1)?previewNote():'';return(autoDays(draft)?'Longer and harder topics get more days by themselves. To decide yourself, choose the days.':'Give a hard topic more days and its work is shared out evenly.')+(n?' '+n:'')}
/* Writes the chosen days onto a plan (or a preview copy) before it is scheduled. */
function applyTopicDays(s,days){if(!flag('splitTopics'))return;(s.topics||[]).forEach(t=>{const n=hasOwn(days||{},t)?Math.floor(Number(days[t])):1;if(n>1)metaOf(s,t).days=Math.min(SPLIT_MAX,n);else if(peekMeta(s,t).days!==undefined)delete metaOf(s,t).days})}
/* How hard each topic is, chosen while setting up a new plan. Only a level that differs from the plan's own is written down. */
function applyLevels(s,levels){(s.topics||[]).forEach(t=>{const v=hasOwn(levels||{},t)?levels[t]:'';if(['Easy','Moderate','Hard'].includes(v)&&v!==(s.difficulty||'Moderate'))metaOf(s,t).difficulty=v})}
/* While setting up a new plan the note above the build button tells this, from the reviewed topics and their difficulty. */
function calPreview(){return !setupFlow()&&futurePicks(draft).length&&draft.topics.length?previewNote()||'Your topics fit in the days you picked.':''}
function previewNote(){return planNote(previewPlan())}
function previewPlan(){const old=draft.isEdit&&state.subjects.find(x=>x.id===draft.id);const s=old?JSON.parse(JSON.stringify(old)):{id:'preview',cards:[],schedule:{}};['name','mode','endDate','difficulty','scheduleGoal','learnBalance','vocabBalance','reviewAmount','topicsPerDay','autoFill','offDays','dayMins','topics'].forEach(k=>{s[k]=Array.isArray(draft[k])?[...draft[k]]:draft[k]});applyTopicDays(s,Object.fromEntries(draft.topics.map(t=>[t,draftDays(t)])));generateSchedule(s);return s}
function calendarHTML(){if(!flag('studyCal'))return '';return '<details class="cal" '+(draft.calOpen?'open':'')+' data-toggle="calOpen"><summary aria-label="'+(setupFlow()?'Exact days and hours':'Study days and hours')+', '+esc(calSummary())+'">'+(setupFlow()?'Exact days and hours':'Study days and hours')+' <span class="opt" id="calSum">'+esc(calSummary())+'</span></summary><div id="calBox">'+calBoxHTML()+'</div></details>'}
function calBoxHTML(){const t0=todayISO(),p=pickedDays(draft),map=p?p.map:{},now=t0.slice(0,7),mo=draft.calMonth&&draft.calMonth>now?draft.calMonth:now,first=mo+'-01',lead=new Date(first+'T12:00:00').getDay(),count=new Date(Number(mo.slice(0,4)),Number(mo.slice(5)),0).getDate(),act=map[draft.calDay]?draft.calDay:'';
let h='<div class="small">Tap the days you want to study and set the hours for each one. Topics go only on those days. Days you leave out stay free.</div><div class="cal-head"><button type="button" id="calPrev" class="btn-ghost btn-small" onclick="calMove(-1)" aria-label="Previous month"'+(mo===now?' disabled':'')+'>&lsaquo;</button><b aria-live="polite">'+new Date(first+'T12:00:00').toLocaleDateString(undefined,{month:'long',year:'numeric'})+'</b><button type="button" id="calNext" class="btn-ghost btn-small" onclick="calMove(1)" aria-label="Next month">&rsaquo;</button></div><div class="cal-grid">';
['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].forEach(x=>{h+='<span class="cal-wd" aria-hidden="true">'+x+'</span>'});
for(let i=1;i<=count;i++){const d=mo+'-'+String(i).padStart(2,'0'),m=map[d],test=d===draft.endDate;h+='<button type="button" id="cal-'+d+'" class="cal-day'+(m?' on':'')+(d===act?' cur':'')+(test?' test':'')+'"'+(i===1?' style="grid-column-start:'+(lead+1)+'"':'')+' onclick="calTap(\''+d+'\')" aria-pressed="'+(m?'true':'false')+'" aria-label="'+esc(calDayName(d))+(m?', '+fmtMin(m):'')+(test?', test or due date':'')+'"'+(d<t0?' disabled':'')+'><span>'+i+'</span><small>'+(m?calHours(m):test?'Due':'')+'</small></button>'}
h+='</div>';
if(act){const steps=CAL_STEPS.indexOf(map[act])<0?CAL_STEPS.concat(map[act]).sort((a,b)=>a-b):CAL_STEPS;h+='<div class="cal-edit"><label for="calHours">Study time on '+esc(calDayName(act))+'</label><select id="calHours" onchange="calSet(this.value)">'+opts(steps.map(m=>[m,m<60?m+' minutes':m===60?'1 hour':+(m/60).toFixed(2)+' hours']),map[act])+'</select><button type="button" class="btn-ghost btn-small" onclick="calRemove()">Remove day</button></div>'}
const note=calPreview();return h+'<div class="small cal-note" id="calNote" role="status">'+esc(note)+'</div>'+(futurePicks(draft).length?'<button type="button" class="btn-ghost btn-small" onclick="calClear()">Clear all days</button>':'')}
/* Redraws only the calendar, so text typed elsewhere in the form is kept. */
function calPaint(focusId){const b=document.getElementById('calBox');if(!b||!draft)return;b.innerHTML=hx(calBoxHTML());const n=document.getElementById('calSum');if(n){n.textContent=calSummary();n.parentNode.setAttribute('aria-label','Study calendar, '+calSummary())}const f=focusId&&document.getElementById(focusId);if(f)(f.disabled?document.getElementById('calNext'):f).focus()}
function calPut(d,m){const o={...(draft.dayMins||{})};if(m)o[d]=m;else delete o[d];draft.dayMins=o}
function calTap(d){const on=(draft.dayMins||{})[d]>0;if(!on){calPut(d,draft.calMins||120);draft.calDay=d}else if(draft.calDay===d){calPut(d,0);draft.calDay=''}else draft.calDay=d;calPaint('cal-'+d)}
function calSet(v){const m=Number(v);if(!draft.calDay||!(m>0))return;calPut(draft.calDay,m);draft.calMins=m;calPaint('calHours')}
function calRemove(){const d=draft.calDay;calPut(d,0);draft.calDay='';calPaint('cal-'+d)}
function calMove(n){const now=todayISO().slice(0,7),x=new Date((draft.calMonth||now)+'-01T12:00:00');x.setMonth(x.getMonth()+Number(n));const mo=isoLocal(x).slice(0,7);draft.calMonth=mo<now?now:mo;calPaint(Number(n)<0?'calPrev':'calNext')}
function calClear(){const t0=todayISO(),o={};Object.keys(draft.dayMins||{}).forEach(d=>{if(d<t0)o[d]=draft.dayMins[d]});draft.dayMins=o;draft.calDay='';calPaint('calNext')}
function toggleOffDay(d){const n=Number(d);const o=draft.offDays||[];draft.offDays=o.indexOf(n)<0?o.concat(n):o.filter(x=>x!==n);render()}
function savePlan(){if(topicFirst()&&!ensureEditorPlan())return;if(draft.isEdit&&refusePaused(planById(draft.id)))return;const el=document.getElementById('topicsInput');let typed=null;if(el&&el.value.trim()){if(flag('intake')&&window.StudyHallIntakeUI?.tooLong(el.value))return;typed=mergeTopics(el.value);el.value=''}const name=(draft.name||'').trim();if(!name){draft.err='Enter a subject name.';render();const f=document.getElementById('planName');if(f)f.focus();return}if(!draft.topics.length){draft.err='Add at least one topic so StudyMeadow can build your schedule.';render();const f=document.getElementById('topicsInput');if(f)f.focus();return}draft.err='';if(flag('studyDays')&&(draft.offDays||[]).length>=7){draft.err='Leave at least one study day ticked.';render();return}let saved;
if(draft.isEdit){const s=state.subjects.find(x=>x.id===draft.id);saved=s;s.name=name;s.mode=draft.mode;s.endDate=draft.endDate;s.difficulty=draft.difficulty;s.topics=[...draft.topics];const keepIds=new Set(draft.materials.map(m=>m.id));(s.materials||[]).forEach(m=>{if(m.stored&&!keepIds.has(m.id))dropFile(m.id,s.id)});s.materials=[...draft.materials];s.scheduleGoal=draft.scheduleGoal;s.reviewAmount=draft.reviewAmount;s.learnBalance=draft.learnBalance;s.vocabBalance=draft.vocabBalance;s.topicsPerDay=Math.min(10,Math.max(1,Number(draft.topicsPerDay)||1));if(autoDays(draft))s.autoFill=true;applyOffDays(s);applyDayMins(s);applyTopicDays(s,Object.fromEntries(draft.topics.map(t=>[t,draftDays(t)])));const tk=swTask();if(!autoDays(s)||s.fillKey!==fillKeyOf(s))generateSchedule(s);
/* With fewer parts than before, the part the timer was on can be gone: keep timing the same activity. */
if(tk&&tk.s===s&&!swTask()){const l=topicBlocks(s,baseTopic(tk.a))[tk.a.type]||[],x=l.filter(y=>!y.a.done).pop()||l[l.length-1];if(x)state.stopwatch.task.aid=x.a.id}}
else{const s={id:uid(),name,mode:draft.mode,endDate:draft.endDate,difficulty:draft.difficulty,topics:[...draft.topics],materials:[...draft.materials],cards:[],schedule:{},scheduleGoal:draft.scheduleGoal,reviewAmount:draft.reviewAmount,learnBalance:draft.learnBalance,vocabBalance:draft.vocabBalance,topicsPerDay:Math.min(10,Math.max(1,Number(draft.topicsPerDay)||1))};saved=s;if(autoDays(draft)){s.autoFill=true;applyLevels(s,draft.topicLevels)}applyOffDays(s);applyDayMins(s);applyTopicDays(s,Object.fromEntries(draft.topics.map(t=>[t,draftDays(t)])));generateSchedule(s);state.subjects.push(s)}
Object.keys(draft.mods||{}).forEach(t=>{if(saved.topics.includes(t)&&!peekMeta(saved,t).module)metaOf(saved,t).module=draft.mods[t]});ensureVocab(saved);const n=saved.topics.length;save();
if(topicFirst()&&draft.isEdit&&planOrigin&&['subject','dashboard','settings'].includes(planOrigin.view))closeEditor();
else{planOrigin=null;state.view='dashboard';render()}
toast('Plan saved with '+n+' topic'+(n===1?'':'s')+(typed&&typed.added.length?' (including '+typed.added.length+' you had typed but not added)':''),4200);return saved}
function doDelete(id){const gone=state.subjects.find(s=>s.id===id);if(gone)(gone.materials||[]).forEach(m=>{if(m.stored)dropFile(m.id,id)});state.subjects=state.subjects.filter(s=>s.id!==id);if(state.currentSubjectId===id)state.currentSubjectId=null;state.view='dashboard';save();render();toast('Plan deleted')}
function deleteSubject(id){const s=state.subjects.find(x=>x.id===id);if(!s)return;askConfirm('Delete "'+s.name+'" and all of its progress? '+(hasCopy(id)?'For a while you can bring back an earlier copy in Settings, but without its attached files.':'This cannot be undone.'),'Delete plan',()=>doDelete(id))}
function askConfirm(msg,okLabel,fn){const el=document.getElementById('confirmBox');const prev=document.activeElement;el.innerHTML='<div class="cb" role="alertdialog" aria-modal="true" aria-labelledby="cbMsg"><p id="cbMsg" style="margin:0 0 14px">'+esc(msg)+'</p><div class="flex"><button class="btn" id="cbOk">'+esc(okLabel)+'</button><button class="btn-ghost" id="cbNo">Cancel</button></div></div>';el.classList.add('show');const close=()=>{el.classList.remove('show');el.innerHTML='';if(prev&&prev.focus)try{prev.focus()}catch(e){}};document.getElementById('cbOk').onclick=()=>{close();fn()};document.getElementById('cbNo').onclick=close;document.getElementById('cbNo').focus()}
/* Copies and notes about the plans that live outside them. The guest copy made when joining an account belongs to the guest plans. */
function clearExtras(){const rm=(st,k)=>{try{st().removeItem(k)}catch(e){}};dropCopies(STORE_KEY);rm(()=>STORE,STORE_KEY+'_corrupt_backup');if(STORE_KEY==='studyHallDemo_v1')rm(()=>STORE,'studyHallDemo_v1_premerge_backup');['studyHallDemo_names',VC,CP_KEEP].forEach(k=>rm(noteStore,k))}
function clearAll(){const chk=document.getElementById('clearChk');if(!chk.checked){toast('Tick the box to confirm first.');return}askConfirm(ACC&&ACC.verified()?'Clear all plans? They are deleted from this device and from your account, so from all your devices. This cannot be undone. Your study time stays in your account until you delete the account.':'Clear all StudyMeadow data on this device? This cannot be undone.','Clear everything',()=>{discardEditor();clearExtras();const keep=state.settings;state={subjects:[],quickTasks:[],settings:keep,logged:{},stopwatch:{elapsed:0,loggedToday:0,running:false,lastStart:0}};normalizeState();save();dropUnusedFiles();render()})}
/* ===== topic completion: ONE checkbox per topic ===== */
function topicDone(s,t){return !!peekMeta(s,t).complete}
function setTopicComplete(s,t,v){metaOf(s,t).complete=!!v;const o=topicBlocks(s,t);[].concat(o.Watch,o.Practice,o.Vocab,o.Review).forEach(x=>{if(v){if(!x.a.done)setDone(x.a,true)}else setDone(x.a,false)})}
function toggleTopic(sid,t,force){const s=state.subjects.find(x=>x.id===sid);if(!s)return;if(refusePaused(s)){render();return}const v=!topicDone(s,t);if(MAS&&force!=='1'){const bl=MAS.blockToggle(s,t,v);if(bl){if(bl.pin)MAS.askPin('This topic is not mastered yet. Enter the PIN to uncheck it.',()=>toggleTopic(sid,t,'1'));else toast(bl.msg,4200);render();return}}setTopicComplete(s,t,v);save();render();toast(v?'Completed: '+t:'Marked not complete: '+t)}
/* A split topic is ticked one day at a time. Ticking its last open day completes the topic, with the same Mastery checks as the whole-topic checkbox. */
function isSplit(blocks){return (blocks||[]).some(a=>a.sd>1)}
function splitPos(s,t,blocks){if(!isSplit(blocks))return null;const days=Object.keys(s.schedule||{}).sort().filter(d=>(s.schedule[d]||[]).some(a=>a.sd>1&&baseTopic(a)===t)),d=days.find(x=>s.schedule[x].some(a=>blocks.includes(a)));return days.length>1?{n:days.indexOf(d)+1,of:days.length,d}:null}
/* When all the work is done but the topic is not complete (the Mastery lock still needs something), its last day stays open so the card can say what is missing. */
function dayDone(s,t,blocks){if(topicDone(s,t))return true;if(!isSplit(blocks)||!blocks.every(a=>a.done))return false;const o=topicBlocks(s,t),all=[].concat(o.Watch,o.Practice,o.Vocab,o.Review);if(!all.every(x=>x.a.done))return true;const last=all.map(x=>x.d).sort().pop();return !all.some(x=>x.d===last&&blocks.includes(x.a))}
/* Finishing the last open step completes the topic, unless the Mastery lock still needs something. Only taking a step back (undo) opens the topic again, unless that needs the PIN: doing a step never does, also when a finished topic got new steps. Returns whether the topic was completed now. */
function settleTopic(s,t,undo){if(!s)return false;const o=topicBlocks(s,t),all=[].concat(o.Watch,o.Practice,o.Vocab,o.Review).map(x=>x.a),ready=all.length>0&&all.every(a=>a.done);
if(topicDone(s,t)){if(undo&&!ready&&all.length&&!(MAS&&MAS.blockToggle(s,t,false)))metaOf(s,t).complete=false;return false}
if(!ready)return false;/* an explicit false keeps migrateTopics() from completing a topic the lock still holds */
const ok=!(MAS&&(MAS.locked(s,t)||MAS.blockToggle(s,t,true)));metaOf(s,t).complete=ok;if(ok)toast('Completed: '+t);return ok}
function toggleTopicDay(sid,t,d,force){const s=state.subjects.find(x=>x.id===sid);if(!s)return;if(refusePaused(s)){render();return}const mine=((s.schedule||{})[d]||[]).filter(a=>baseTopic(a)===t);if(!mine.length)return;const v=!dayDone(s,t,mine),o=topicBlocks(s,t),all=[].concat(o.Watch,o.Practice,o.Vocab,o.Review).map(x=>x.a),ends=v&&all.every(a=>a.done||mine.includes(a));
if(MAS&&force!=='1'){let bl=null;if(v){const lk=MAS.locked(s,t);bl=lk?{msg:lk}:ends?MAS.blockToggle(s,t,true):mine.filter(a=>!a.done).map(a=>MAS.blockBlock(s,a,true)).find(Boolean)}else if(topicDone(s,t))bl=MAS.blockToggle(s,t,false);
if(bl){if(bl.pin)MAS.askPin('This topic is not mastered yet. Enter the PIN to uncheck it.',()=>toggleTopicDay(sid,t,d,'1'));else toast(bl.msg,4200);render();return}}
mine.forEach(a=>{if(!!a.done!==v)setDone(a,v)});if(ends)metaOf(s,t).complete=true;else if(!v)metaOf(s,t).complete=false;save();render();toast(ends?'Completed: '+t:v?'Day done: '+t:'Marked not done: '+t)}
function toggleComplete(){const s=curSubject();if(s&&topicTop!=null)toggleTopic(s.id,topicTop)}
function toggleAssign(aid,sid){const f=findBlock(aid,sid);if(!f.a)return;if(refusePaused(f.s)){render();return}if(MAS&&f.s){const bl=MAS.blockBlock(f.s,f.a,!f.a.done);if(bl){toast(bl.msg,4200);render();return}}setDone(f.a,!f.a.done);settleTopic(f.s,baseTopic(f.a),!f.a.done);save();render()}
/* Test countdown (flag `countdown`, off until Kyle approves screenshots). Derived from end date, schedule and overdue topics; stores nothing. */
function countdownHTML(s){if(!flag('countdown')||!/^\d{4}-\d{2}-\d{2}$/.test(s.endDate||''))return '';const t=todayISO(),left=daysBetween(t,s.endDate);if(!isFinite(left))return '';const x=totalsFor(s),rem=Math.max(0,x.total-x.done)*60,beh=overdueTopics(s).length;let a;if(left<0)return '<div class="small plan-count">Test date has passed.</div>';a=left===0?'Test is today':left===1?'1 day left':left+' days left';if(rem>0)a+=' · about '+fmtMin(Math.ceil(rem/Math.max(1,left)))+' a day to finish';if(beh)a+=' · '+beh+' topic'+(beh===1?'':'s')+' behind';else if(rem>0)a+=' · on track';return '<div class="small plan-count" role="status">'+esc(a)+'</div>'}
/* ===== moving / catch-up (topic level) ===== */
/* The plans to work on now. Lists that cover every plan (Today, overdue, Up next, due cards) leave view-only plans out. */
function activePlans(){return state.subjects.filter(s=>!planPaused(s))}
const TYPE_ORDER={Watch:0,Practice:1,Vocab:2,Review:3};
function overdueTopics(sub){const t0=todayISO(),out=[];(sub?[sub]:activePlans()).forEach(s=>{const seen={};Object.keys(s.schedule||{}).sort().forEach(d=>{if(d>=t0)return;(s.schedule[d]||[]).forEach(a=>{if(a.done)return;const t=baseTopic(a);if(topicDone(s,t))return;if(!hasOwn(seen,t))seen[t]=d})});Object.keys(seen).forEach(t=>out.push({s,t,d:seen[t]}))});return out.sort((p,q)=>p.d<q.d?-1:p.d>q.d?1:0)}
/* Moving keeps the plan order (s.topics): later topics shift forward, earlier ones move up (or the move is refused with the Mastery lock on). Spec: DECISIONS.md 2026-12-13 "Keep topic order when moving days". */
function dayGap(a,b){return Math.round((Date.parse(a+'T00:00:00Z')-Date.parse(b+'T00:00:00Z'))/864e5)}
/* Picked days can be far apart, so a move shifts later topics by study days, not calendar days; otherwise several would land on one day. */
function pickSteps(s,from,to){let k=0;for(let d=addDays(from,1),g=0;d<=to&&g<800;d=addDays(d,1),g++)if(studyDay(s,d))k++;return k}
function moveTopicEx(sid,t,to){const r={n:0,shifted:0,msg:'',blocked:false};const s=state.subjects.find(x=>x.id===sid);if(!s||!/^\d{4}-\d{2}-\d{2}$/.test(to))return r;if(planPaused(s)){r.msg=pausedText();r.blocked=true;return r}const t0=todayISO();
if(to<t0){r.msg='Pick today or a later day.';r.blocked=true;return r}
const sched=s.schedule||{},info={};Object.keys(sched).sort().forEach(d=>(sched[d]||[]).forEach(a=>{if(a.done)return;const b=baseTopic(a);if(b!==t&&topicDone(s,b))return;const o=info[b]||(info[b]={first:d,last:d});o.last=d}));
const me=info[t];if(!me)return r;
const idx=b=>{const i=(s.topics||[]).indexOf(b);return i<0?1e9:i},ti=idx(t),ordered=ti<1e9;
const fol=new Set(),pri=new Set();let mapF=d=>d,mapG=d=>d;
/* A split topic keeps its days apart: chain() gives each of its unfinished days its own new day. */
const splitOn=b=>Object.keys(sched).sort().filter(d=>(sched[d]||[]).some(a=>!a.done&&a.sd>1&&baseTopic(a)===b));
const chain=(days,f)=>{const m={};let p='';days.forEach(d=>{let n=f(d);if(p&&n<=p)n=nextStudyDay(s,addDays(p,1));m[d]=n;p=n});return m};
const mine=splitOn(t),mineTo=chain(mine,d=>{let n=to;for(let i=pickSteps(s,mine[0],d);i>0;i--)n=nextStudyDay(s,addDays(n,1));return n}),meLast=mine.length>1?mineTo[mine[mine.length-1]]:to,meFrom=mine.length>1?mine[mine.length-1]:me.first;
const maps={},floor={},newDay=(b,d)=>{if(b===t)return mineTo[d]||to;const f=fol.has(b)?mapF:pri.has(b)?mapG:null;if(!f)return d;const g=x=>{const n=f(x);return hasOwn(floor,b)&&n<floor[b]?floor[b]:n};if(!hasOwn(maps,b)){const l=splitOn(b);maps[b]=l.length>1?chain(l,g):{}}return maps[b][d]||g(d)};
if(ordered&&to>me.first){const base=meFrom<t0?t0:meFrom,low=MAS&&MAS.active()?meLast:to;const delta=Math.max(0,dayGap(meLast,base));mapF=d=>{const n=addDays(d,delta);return nextStudyDay(s,n<low?low:n)};if(pickedDays(s)){const k=Math.min(800,pickSteps(s,base,meLast));mapF=d=>{let n=d;for(let i=0;i<k;i++)n=nextStudyDay(s,addDays(n,1));return nextStudyDay(s,n<low?low:n)}}Object.keys(info).forEach(b=>{if(b!==t&&idx(b)>ti)fol.add(b)});
const ends=mine.length>1?[{last:me.last,to:meLast}]:[];[...fol].sort((a,b)=>idx(a)-idx(b)).forEach(b=>{const f=ends.filter(x=>info[b].first>=x.last).map(x=>x.to).sort().pop();if(f)floor[b]=f;const l=splitOn(b);if(l.length>1)ends.push({last:info[b].last,to:newDay(b,l[l.length-1])})});
const end=/^\d{4}-\d{2}-\d{2}$/.test(s.endDate||'')&&s.endDate>=t0?s.endDate:null;
if(end&&mine.length>1&&to<=end&&me.last<=end&&meLast>end){r.msg='That would push the last day of "'+t+'" past your test date ('+shortDate(end)+'), so nothing was moved. Pick an earlier day, or choose fewer days for it in Edit plan.';r.blocked=true;return r}
if(end)for(const d of Object.keys(sched).sort())for(const a of (sched[d]||[])){const b=baseTopic(a);if(!a.done&&fol.has(b)&&d<=end&&newDay(b,d)>end){r.msg='That would push "'+b+'" past your test date ('+shortDate(end)+'), so nothing was moved. Pick an earlier day or change the date in Edit plan.';r.blocked=true;return r}}}
else if(ordered&&to<me.first){Object.keys(info).forEach(b=>{if(b!==t&&idx(b)<ti)pri.add(b)});mapG=d=>d>to?to:d;
if(MAS&&MAS.active()){const bad=[...pri].filter(b=>info[b].last>to).sort((a,b)=>idx(b)-idx(a))[0];if(bad){r.msg='Finish "'+bad+'" first. The Mastery lock keeps earlier topics ahead of this one, so it cannot move before it.';r.blocked=true;return r}}}
const out={},touched=new Set(),changed=new Set(),add=(d,a,b)=>{const l=out[d]||(out[d]=[]);if(b===t&&!a.done){const dup=l.find(x=>x.type===a.type&&baseTopic(x)===t&&!x.done&&x!==a&&x.part===a.part);if(dup){if(!dup.savedVideo&&a.savedVideo)dup.savedVideo=a.savedVideo;if(!dup.video&&a.video)dup.video=a.video;dup.actualSec=(dup.actualSec||0)+(a.actualSec||0);return}}l.push(a)};
Object.keys(sched).sort().forEach(d=>(sched[d]||[]).forEach(a=>{let nd=d;const b=baseTopic(a);if(!a.done)nd=newDay(b,d);if(nd!==d){touched.add(d);touched.add(nd);if(b===t)r.n++;else changed.add(b)}add(nd,a,b)}));
touched.forEach(d=>{if(!out[d])return;out[d]=out[d].map((a,i)=>[a,i]).sort((p,q)=>{const bp=baseTopic(p[0]),bq=baseTopic(q[0]),dI=idx(bp)-idx(bq);if(dI)return dI;if(bp===t&&bq===t)return (TYPE_ORDER[p[0].type]||0)-(TYPE_ORDER[q[0].type]||0)||p[1]-q[1];return p[1]-q[1]}).map(x=>x[0])});
if(!r.n&&!changed.size)return r;s.schedule=out;r.shifted=changed.size;r.dir=fol.size?'forward':'up';save();return r}
function moveTopic(sid,t,to){return moveTopicEx(sid,t,to).n}
function shiftNote(r){return r.shifted?' '+r.shifted+' '+(r.shifted===1?'other topic was':'other topics were')+' moved '+r.dir+' to keep your plan order.':''}
function moveToToday(sid,t){const r=moveTopicEx(sid,t,todayISO());if(r.msg){toast(r.msg,4800);return}if(r.n){toast('Moved to today: '+t+'.'+shiftNote(r),4200);render()}}
function hasSplit(s){return Object.values(s.schedule||{}).some(l=>(l||[]).some(a=>!a.done&&a.sd>1))}
function moveAllToToday(sid){const sub=sid?state.subjects.find(x=>x.id===sid):null;if(refusePaused(sub))return;const od=overdueTopics(sub);let last='';let later=0;od.forEach(x=>{if(hasSplit(x.s)&&!overdueTopics(x.s).some(y=>y.t===x.t)&&!topicsOnDay(x.s,todayISO()).some(y=>y.t===x.t)){later++;return}const r=moveTopicEx(x.s.id,x.t,todayISO());if(r.blocked)last=r.msg});
/* One move can pull later overdue topics along, so count what is no longer overdue, not the calls that moved something. */
const stuck=overdueTopics(sub).length,n=od.length-stuck-later;toast(n+' topic'+(n===1?'':'s')+' moved to today'+(later?', '+later+' to a later day':'')+(stuck?'. '+stuck+' could not move: '+last:''),stuck?5200:3000);render()}
/* Spread over my remaining days (flag `spreadMissed`): every unfinished topic of a plan with overdue work gets a new day, in plan order, on study days only. With a due date the days from `learnDays` are used (the due date and the last study day before it stay free for review): the plan's own pace if that is enough, otherwise an even split with the fuller days first. Without one (or once it has passed) the plan's own pace runs from today. Finished blocks, recorded time and videos are not touched. */
function spreadPlan(s){const r={n:0,msg:'',warn:false,moved:false};if(planPaused(s)||!overdueTopics(s).length)return r;const t0=todayISO(),sched=s.schedule||{},order=s.topics||[];
const hasEnd=/^\d{4}-\d{2}-\d{2}$/.test(s.endDate||''),end=hasEnd&&s.endDate>=t0?s.endDate:null,rank=t=>{const i=order.indexOf(t);return i<0?1e9:i};
const open={};Object.keys(sched).sort().forEach(d=>(sched[d]||[]).forEach(a=>{const t=baseTopic(a);if(a.done||topicDone(s,t))return;if(rank(t)===1e9&&d>=t0&&!hasOwn(open,t))return;(open[t]||(open[t]=[])).push({d,a})}));
const names=Object.keys(open).map((t,i)=>[t,i]).sort((a,b)=>rank(a[0])-rank(b[0])||a[1]-b[1]).map(x=>x[0]);const N=names.length,pace=planPace(s),picks=futurePicks(s),to=new Map(),auto=autoDays(s);
const alone=!!(MAS&&MAS.active()),items=names.map(t=>{const l=open[t],cut=l.some(x=>x.a.sd>1),ds=[...new Set(l.map(x=>x.d))];return{t,own:ownDays(s,t)>1,parts:cut?ds.map(d=>l.filter(x=>x.d===d).map(x=>x.a)):[l.map(x=>x.a)],avoid:cut?new Set(Object.keys(sched).filter(d=>(sched[d]||[]).some(a=>a.done&&baseTopic(a)===t)&&!ds.includes(d))):null}}),split=items.some(x=>x.parts.length>1);
const lay=o=>Object.keys(o).forEach(d=>o[d].forEach(a=>to.set(a,d)));
const isOpen=a=>{const t=baseTopic(a);return hasOwn(open,t)&&open[t].some(x=>x.a===a)};
/* Puts each unfinished block on its new day (to), then sorts those days by plan order. */
const place=()=>{const out={},landed=new Set();Object.keys(sched).sort().forEach(d=>{const l=(sched[d]||[]).filter(a=>!isOpen(a));if(l.length)out[d]=l});
names.forEach(t=>{if(open[t].some(x=>x.d!==to.get(x.a)))r.n++;open[t].forEach(x=>{const d=to.get(x.a);landed.add(d);(out[d]||(out[d]=[])).push(x.a)})});
landed.forEach(d=>{out[d]=out[d].map((a,i)=>[a,i]).sort((p,q)=>rank(baseTopic(p[0]))-rank(baseTopic(q[0]))||p[1]-q[1]).map(x=>x[0])});s.schedule=out;r.moved=true;return{out,landed}};
/* With a study calendar the student's days and hours decide. What does not fit comes after the last picked day at the usual pace, as in generateSchedule. */
if(picks.length){const held={},rest=d=>(sched[d]||[]).filter(a=>!isOpen(a));picks.forEach(d=>{held[d]=dayMinutes(rest(d).filter(a=>a.done?d===t0:!topicDone(s,baseTopic(a))))});const f=fillPicked(s,items,picks,held,picks[0]===t0?dayMinutes(rest(t0).filter(a=>a.done)):0,alone,{}),last=picks[picks.length-1];
/* What does not fit comes after the last picked day; with a due date after it, at the pace that finishes by then, as when the plan is saved. */
const nl=f.left.reduce((k,x)=>k+x.parts.length,0);let p=pace;const raise=[];if(end&&end>last&&nl){let k=0;for(let d=addDays(last,1),g=0;d<=end&&g<800;d=addDays(d,1),g++)if(studyDay(s,d))k++;const need=Math.ceil(nl/Math.max(1,k));if(k&&need>p){p=Math.min(10,need);raise.push('Pace raised to '+p+' topics per day after '+shortDate(last)+(need>10?'.':' so everything finishes by '+shortDate(end)+'.'))}}
lay(f.out);if(f.left.length){if(auto)raise.length=0;lay((auto?autoFill(s,f.left,addDays(last,1),end,{},alone):fillPace(s,f.left,addDays(last,1),p,{},alone)).out)}
const pl=place(),pm=pickedDays(s).map,ds=[...new Set(to.values())].sort();let worst=0,wd='';pl.landed.forEach(d=>{const m=dayMinutes(pl.out[d].filter(a=>!a.done));if(pm[d]*PICK_SLACK>=m)return;if(m>worst){worst=m;wd=d}});
const notes=pickNotes(f.long,new Set(f.left.map(x=>x.t)).size,last,end,ds).concat(raise);if(hasEnd&&!end)notes.push('Your due date has passed.');if(worst>=300)notes.push('This is too much to fit comfortably: '+shortDate(wd)+' is about '+fmtMin(worst)+'. Add days or hours in Edit plan to lighten it.');s.scheduleNote=notes.join(' ');r.warn=notes.length>0;r.msg=r.n+' topic'+(r.n===1?'':'s')+' spread over the days you picked, '+(ds.length===1?'on '+shortDate(ds[0]):shortDate(ds[0])+' to '+shortDate(ds[ds.length-1]))+'.'+(notes.length?' '+s.scheduleNote:'');return r}
const ld=end?learnDays(s,t0,end):null,days=ld?ld.days:[];if(!ld)for(let d=t0,g=0;days.length<Math.ceil(N/pace)&&g<800;d=addDays(d,1),g++)if(studyDay(s,d))days.push(d);
if(!days.length){r.warn=true;r.msg='No study days are left before '+shortDate(end)+', so nothing was moved. Choose a later due date or change your days off in Edit plan.';return r}
if(auto){const held={};Object.keys(sched).forEach(d=>{if(d>=t0){const m=dayMinutes(sched[d].filter(a=>!isOpen(a)&&(a.done?d===t0:!topicDone(s,baseTopic(a)))));if(m)held[d]=m}});
const f=autoFill(s,items,t0,end,held,alone);
lay(f.out);items.forEach(x=>{if(!x.own&&x.parts.length>f.l&&peekMeta(s,x.t).cut!==undefined)delete metaOf(s,x.t).cut});place();
const last=f.last,note=autoNote(f,end,held);s.scheduleNote=note||(hasEnd&&!end?'Your due date has passed, so topics are planned from today.':'');r.warn=f.peak>=300||!!(ld&&!ld.review)||(hasEnd&&!end);r.msg=r.n+' topic'+(r.n===1?'':'s')+' spread '+(last===t0?'onto today':'from today to '+shortDate(last))+', up to about '+fmtMin(f.peak)+' a day.'+(s.scheduleNote?' '+s.scheduleNote:'');return r}
let fits=N<=pace*days.length,top;const low=Math.floor(N/days.length),extra=N%days.length;
if(split&&ld){/* Each part of a split topic needs a day of its own. Too few days: put as few parts together as possible, and only then more topics on a day. */
const join=(p,n)=>p.length<=n?p:Array.from({length:n},(_,i)=>p.slice(Math.floor(i*p.length/n),Math.floor((i+1)*p.length/n)).flat()),run=(l,c,own)=>{const n={};return layParts(items.map(x=>({...x,parts:join(x.parts,l),avoid:own?x.avoid:null})),days,d=>{if((n[d]||0)>=c)return false;n[d]=(n[d]||0)+1;return true},alone)};
let l=Math.min(days.length,Math.max(...items.map(x=>x.parts.length))),own=true;while(l>1&&run(l,1e9,own).left.length)l--;if(run(l,1e9,own).left.length)own=false;let c=pace;while(run(l,c,own).left.length)c++;lay(run(l,c,own).out);fits=c===pace;
/* A topic put on fewer days than it has parts is divided again at the next save, when there may be room. */
items.forEach(x=>{if(x.parts.length>l&&peekMeta(s,x.t).cut!==undefined)delete metaOf(s,x.t).cut})}
else if(split)lay(fillPace(s,items,t0,pace,{},alone).out);
else{let i=0;days.forEach((d,k)=>{const m=fits?pace:low+(k<extra?1:0);for(let j=0;j<m&&i<N;j++)open[names[i++]].forEach(x=>to.set(x.a,d))});top=fits?Math.min(pace,N):low+(extra?1:0)}
const {out,landed}=place();if(split)top=Math.max(...[...landed].map(d=>new Set(out[d].filter(a=>!a.done).map(baseTopic)).size));let worst=0;landed.forEach(d=>{worst=Math.max(worst,dayMinutes(out[d].filter(a=>!a.done)))});
const last=[...landed].sort().pop();r.msg=r.n+' topic'+(r.n===1?'':'s')+' spread '+(last===t0?'onto today':'from today to '+shortDate(last))+', '+(fits?'':'up to ')+top+' topic'+(top===1?'':'s')+' a day.';s.scheduleNote='';
if(ld&&ld.review&&!fits)r.msg+=' '+shortDate(ld.review)+' stays free for review.';
const noReview=ld&&!ld.review?'There is no day left to keep free for review before '+shortDate(end)+'.':'';if(noReview){r.warn=true;s.scheduleNote=noReview;r.msg+=' '+noReview}
if(worst>=300){r.warn=true;const heavy='This is too much to fit comfortably'+(end?' before '+shortDate(end):'')+': the fullest day is about '+fmtMin(worst)+'. '+(end?'Choose a later due date in Edit plan to lighten it.':flag('autoDays')?'Let the days fill automatically in Edit plan to lighten it.':'Lower the topics per day in Edit plan to lighten it.');s.scheduleNote=(noReview?noReview+' ':'')+heavy;r.msg+=' '+heavy}
else if(hasEnd&&!end){s.scheduleNote='Your due date has passed, so topics follow your usual pace from today.';r.msg+=' '+s.scheduleNote}
return r}
function spreadMissed(sid){if(refusePaused(planById(sid)))return;const done=(sid?state.subjects.filter(x=>x.id===sid):state.subjects).map(s=>({s,r:spreadPlan(s)})).filter(x=>x.r.msg);if(!done.length)return;if(done.some(x=>x.r.moved))save();
const many=done.length>1;toast(done.map(x=>(many?x.s.name+': ':'')+x.r.msg).join(' '),done.some(x=>x.r.warn)||many?8000:5200);render()}
function showMove(sid,t){if(refusePaused(planById(sid)))return;const k=sid+'|'+t;movingId=movingId===k?null:k;render();const f=document.getElementById('mvDate');if(f)f.focus()}
function doMove(){const inp=document.getElementById('mvDate');if(!inp||!movingId)return;if(!inp.value){toast('Pick a date first.');return}const i=movingId.indexOf('|');const sid=movingId.slice(0,i),t=movingId.slice(i+1);const r=moveTopicEx(sid,t,inp.value);if(r.msg){toast(r.msg,4800);return}movingId=null;if(r.n)toast('Moved to '+shortDate(inp.value)+'.'+shiftNote(r),4200);render()}
/* Today card: a one-line nudge when flashcards are due for review (flag `dueNudge`). "Due" = studied before and the review date has come; never-studied cards are not counted. */
function dueCardsHTML(){if(!flag('dueNudge'))return '';const t=todayISO();let due=0;activePlans().forEach(s=>(s.cards||[]).forEach(c=>{if(c.due&&c.due<=t)due++}));if(!due)return '';const msg=due+' card'+(due===1?'':'s')+' due for review';return '<div class="notice mt" role="region" aria-label="Flashcards waiting"><div class="flex space"><b>'+msg+'</b><button class="btn-ghost btn-small" onclick="go(\'flash\')">Study cards</button></div></div>'}
function catchUpHTML(sub){const od=overdueTopics(sub);if(!od.length)return '';const sid=sub?sub.id:'';return '<div class="notice mt" role="region" aria-label="Overdue topics"><div class="flex space"><b>Overdue · '+od.length+' topic'+(od.length===1?'':'s')+'</b>'+(flag('spreadMissed')?'<div class="flex catchup-acts"><button class="btn-ghost btn-small" onclick="spreadMissed(\''+sid+'\')">Spread over my remaining days</button>':'')+'<button class="btn-ghost btn-small" onclick="moveAllToToday(\''+sid+'\')">Move all to today</button>'+(flag('spreadMissed')?'</div>':'')+'</div>'+od.slice(0,8).map(x=>'<div class="trow2 catch-row"><div class="grow"><button class="tlink" onclick="openTopic(\''+x.s.id+'\',\''+jsq(x.t)+'\')">'+(sub?'':'<span class="subj">'+esc(x.s.name)+'</span><span class="subj-dash"> — </span>')+tn(x.t)+'</button> <span class="small late">was due '+shortDate(x.d)+'</span></div><span class="est">~'+fmtMin(topicEst(x.s,x.t))+'</span><button class="btn-ghost btn-small" onclick="moveToToday(\''+x.s.id+'\',\''+jsq(x.t)+'\')">Move to today</button></div>').join('')+(od.length>8?'<div class="small">+'+(od.length-8)+' more</div>':'')+'</div>'}

/* ===== practice questions: subject-aware ===== */
function shuffled(arr,r){const a=arr.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
/* Hand-written answer keys were guessable (the right answer sat in position A 43% of the time and was the longest option 50% of the time). Shuffle each question's options once, the same way every time. Questions with "all/none/both of the above" style options keep their order. */
function shuffleOpts(x,t){const opts=x[1],ans=x[2];if(!Array.isArray(opts)||opts.some(o=>/\b(all|none|both|neither)\b[^.]*\b(above|these|of the)\b|^both\b|^neither\b/i.test(String(o))))return{opts,ans};const idx=shuffled(opts.map((_,i)=>i),rng('opt|'+t+'|'+x[0]));return{opts:idx.map(i=>opts[i]),ans:idx.indexOf(ans)}}
function kbPool(e,s,t,lv){const r=rng('pool|'+t);const pool=[];(e.q||[]).forEach(x=>{const o=shuffleOpts(x,t);pool.push({kind:'mc',tag:'Concept check',q:x[0],opts:o.opts,ans:o.ans,why:x[3]})});const terms=vocabTerms(s,t,e,lv);if(terms.length>=3)terms.forEach((v,i)=>{const others=shuffled(terms.filter((_,j)=>j!==i),r).slice(0,3);const opts=shuffled([v[0]].concat(others.map(o=>o[0])),r);pool.push({kind:'mc',tag:'Vocabulary',q:'Which term matches this definition? '+v[1],opts,ans:opts.indexOf(v[0]),why:v[0]+': '+v[1]+' '+v[2]})});return shuffled(pool,r)}
function mathAllowed(s,t){const k=subjectKind(s,t);return k==='math'||k==='other'}
/* Which way of choosing questions the marks of a block belong to. 0: words only (marks without a.qv). 1: the calculus entries first, then words (a.qv 1, from before materialOf). 2: materialOf (a.qv 2, and everything not answered yet).
   3 and 4 (flag miniTests): a mini test, with as many questions as fit the topic (catalog/mini-tests.js); 4 is the shorter test of a topic that is split over days.
   5 and 6: the same as 3 and 4, but with the closer set of focusOf(), and radicals instead of the exponent rules for a topic about radicals. Never change what a version gives once students have it. */
function questionVersion(a){return a.qv?(a.qv===1?1:a.qv>2?a.qv:2):oldMarks(a)?0:miniOn()?(a.parts>1?6:5):2}
/* Which radical drills fit a topic: their name, 'all' for a general name, '' when the topic is not (only) about radicals. */
function radicalKind(t){const k=bareTopic(t).toLowerCase();if(!/\bradicals?\b|\bsurds?\b|rationali[sz]\w* (the )?denominator/.test(k)||/equation|inequalit|exponent|power|function|graph|\bfree\b|reaction|polymer/.test(k))return '';
const w=[['simplify',/simplif|reduc/],['add',/\badd|\bsum|subtract/],['multiply',/multipl|product/],['divide',/divid|division|quotient|rationali/]].filter(x=>x[1].test(k));return w.length===1?w[0][0]:'all'}
function radicalCat(cat,t){const k=radicalKind(t),c=k&&cat&&cat.re.source==='exponent|power|radical'&&QLIB.find(x=>x.re.source==='^radical practice$');return !c?cat:k==='all'?c:{re:c.re,drill:c.drill.filter(g=>g.fits===k),word:k==='simplify'?c.word:[]}}
/* the version to store with the first answer: the oldest one with the very same questions, so that a device still on the old version can combine its marks with these */
function versionToStore(a,s){const v=questionVersion(a),set=v=>JSON.stringify(questionsFor(a,s,v));if(v>4&&!a.qv&&set(v)===set(v-2))return v-2;if(v>2)return v;const now=set(2);if(calcTopic(baseTopic(a),s))return now===set(1)?1:2;return now===set(0)?0:2}
function questionsFor(a,s0,ver){const s=s0||curSubject();const t=baseTopic(a);const v=ver==null?questionVersion(a):ver,old=!!s&&v<2;const cat=!s?null:old?(mathAllowed(s,t)?(v?topicCat(t,s):looseCat(t)):null):materialOf(s,t).cat||null;if(v>2)return miniQuestions(a,s,t,v>4?(f=>f.e?null:f.cat||radicalCat(cat,t))(focusOf(s,t)||{}):cat,v===4||v===6,v>4);
if(!cat){const e=s&&(old?wordKb(s,t):kbFor(s,t));if(!e)return[];const pool=kbPool(e,s,t);if(!pool.length)return[];const set=a.practiceSet||0,n=Math.min(5,pool.length);const out=[];for(let i=0;i<n;i++)out.push(pool[(set*n+i)%pool.length]);return out}
const r=rng((a.topic||'')+'|'+a.id+'|'+(a.practiceSet||0));const drillN=(a.drillCount!=null?a.drillCount:2);const wordN=(a.wordCount!=null?a.wordCount:2);const lvl=levelOf(a);const mk=(g,tag)=>{const q=g(r,rangeFor(lvl));q.kind=q.kind||'text';q.tag=tag;return q};const out=[];const dOff=Math.floor(r()*cat.drill.length);for(let i=0;i<drillN;i++)out.push(mk(cat.drill[(dOff+i)%cat.drill.length],'Practice Problem'));if(cat.word){const wOff=Math.floor(r()*cat.word.length);for(let i=0;i<wordN;i++)out.push(mk(cat.word[(wOff+i)%cat.word.length],'Word Problem'))}const T=baseTopic(a);const concepts=[{kind:'mc',tag:'Concept',q:'If the numbers in a '+T+' problem change, what stays the same?',opts:['The sign of every term.','The first number.','The rule and steps for '+T+'.','The final answer.'],ans:2},{kind:'mc',tag:'Concept',q:'Which new example would best test whether you understand '+T+'?',opts:['The same problem with the same numbers.','A problem from a different topic.','A problem with no numbers at all.','A new problem that uses the same rule with different numbers.'],ans:3},{kind:'mc',tag:'Concept',q:'Which explanation best shows understanding of '+T+'?',opts:['A definition plus a worked example using the same rule.','An example from a different topic.','A memorized name with no example.','A sign change with no reason.'],ans:0}];let ci=0;while(out.length<5&&ci<concepts.length){out.push(concepts[ci]);ci++}while(out.length<5)out.push(mk(cat.drill[out.length%cat.drill.length],'Practice Problem'));return out}
/* The questions of a mini test. Same block, same set number: same questions, every time. No question appears twice, so a topic with little variety gets a shorter test. */
function miniSize(cat){if(cat.n)return cat.n;const M=window.MINI_TESTS;return (M.sizes.find(x=>cat.re.source.includes(x[0]))||[0,M.DEFAULT])[1]}
function miniFacts(s,t){return s&&mathAllowed(s,t)?MINI_TESTS.facts.of(bareTopic(t)):null}
function miniQuestions(a,s,t,cat0,half,own){const cat=miniFacts(s,t)||cat0,set=a.practiceSet||0,cut=n=>half?Math.max(2,Math.ceil(n/2)):n;
if(!cat){const e=s&&(own&&(focusOf(s,t)||{}).e||kbFor(s,t)),pool=e?kbPool(e,s,t,a.level):[];if(!pool.length)return[];const n=cut(Math.min(MINI_TESTS.POOL_MAX,pool.length)),step=n<pool.length?n:3,out=[];for(let i=0;i<n;i++)out.push(miniMix(pool[(set*step+i)%pool.length],set));out.all=n>=pool.length;return out}
const r=rng('mini|'+(a.topic||'')+'|'+a.id+'|'+set),L=rangeFor(levelOf(a)),N=cut(miniSize(cat)),d=a.drillCount!=null?a.drillCount:2,w=a.wordCount!=null?a.wordCount:2,words=cat.word||[],nw=Math.min(d+w>0?Math.round(N*w/(d+w)):0,words.length*(w>d?3:1)),seen=new Set(),out=[];
const add=(gens,n,tag)=>{const off=Math.floor(r()*gens.length);for(let i=0,k=0;k<n&&i<n*12;i++){const q=gens[(off+i)%gens.length](r,L);const once=q.fact||q.q;if(seen.has(once))continue;seen.add(once);q.kind=q.kind||'text';q.tag=tag;out.push(q);k++}};
add(cat.drill,N-nw,'Practice Problem');if(nw)add(words,nw,'Word Problem');out.all=out.length<N;return out}
/* Tries: 2, then the answer shows. With the Mastery lock on 3: the third wrong answer marks the question wrong, then the answer shows.
   a.mMiss[i] counts the wrong tries of question i (older code stores `true`, which counts as 1); MINI_SHUT means the answer was shown, so the question is over. */
/* Read once per page load: if the switch changes in another tab, this page still checks answers against the questions it shows. */
let miniFlag=null;function miniOn(){return miniFlag===null?miniFlag=flag('miniTests'):miniFlag}
const MINI_SHUT=3;
function miniTries(){return MAS&&MAS.active()?3:2}
function miniMiss(a,i){const v=(a.mMiss||{})[i];return v===true?1:Number(v)||0}
function miniState(a,i){return (a.correct||{})[i]?'right':miniMiss(a,i)>=MINI_SHUT?'wrong':'open'}
function miniScore(a,qs){const st=qs.map((_,i)=>miniState(a,i));return{st,right:st.filter(x=>x==='right').length,wrong:st.filter(x=>x==='wrong').length,open:st.filter(x=>x==='open').length}}
function miniFb(state,missed,q,t,s){if(state==='right')return 'Correct'+(q.why?'. '+q.why:q.kind==='mc'?'':'. The answer is '+ansText(q)+'.');if(state==='wrong'){const inf=q.why?null:infoFor(t,s),idea=q.why||(inf?inf.key.slice(0,2).join(' '):'');return (MAS&&MAS.active()?'Marked wrong. ':'')+'The answer is '+ansText(q)+(/[.!?]$/.test(ansText(q))?'':'.')+(idea?' '+(q.why?'Why: ':'The idea: ')+idea:'')}
if(!missed)return '';const left=Math.max(1,miniTries()-missed);return 'Not quite. Check your work. You have '+left+(left===1?' try':' tries')+' left.'}
/* With the Mastery lock on, the same questions may be asked again only while every checked one was right on its first try. Otherwise an answer the student just found would count as a first try. */
function miniMayRepeat(a){return !(MAS&&MAS.active()&&(Object.keys(a.mMiss||{}).length||Object.keys(a.correct||{}).some(i=>!(a.mFirst||{})[i])))}
/* A repeated test has the same library questions, so its order and its choices change: remembering "3 is B" does not help. Choices like "all of the above" keep their order. */
function miniMix(q,set){if(!set||q.kind!=='mc'||q.opts.some(o=>/\b(all|none|both|neither)\b[^.]*\b(above|these|of the)\b|^both\b|^neither\b/i.test(String(o))))return q;const idx=shuffled(q.opts.map((_,i)=>i),rng('mix|'+set+'|'+q.q));return{...q,opts:idx.map(i=>q.opts[i]),ans:idx.indexOf(q.ans)}}
/* One question. pre: ids and the input name start with it; call: the check button. */
function miniQ(o){const {q,i,state,fb,name,inputId,fbId,call}=o,off=state!=='open'?' disabled':'',check=off?'':'<button class="btn-ghost btn-small" onclick="'+call+'" aria-label="Check question '+(i+1)+'">Check</button>';
return '<div class="q mq mq-'+state+(q.ai?' mq-ai':'')+'" id="'+o.id+'"><div class="flex space"><span class="small">'+esc(q.tag||'Practice Problem')+'</span>'+(state==='open'?'':'<span class="mq-mark">'+(state==='right'?'✓ Right':'✗ Wrong')+'</span>')+'</div><b>'+(i+1)+'. '+mathHTML(tidyQ(q.q))+'</b>'+(q.kind==='mc'?'<fieldset class="opts"'+off+'><legend class="sr">Choices for question '+(i+1)+'</legend>'+q.opts.map((x,oi)=>'<label'+(off&&oi===q.ans?' class="mq-key"':'')+'><input type="radio" name="'+name+'" value="'+oi+'"'+(off&&state==='right'&&oi===q.ans?' checked':'')+'> '+String.fromCharCode(65+oi)+'. '+mathHTML(x)+'</label>').join('')+'</fieldset>':off?'':'<div class="mq-type"><input id="'+inputId+'" autocomplete="off" autocapitalize="off" placeholder="Type your answer" aria-label="Answer to question '+(i+1)+'">'+check+'</div>')+'<div class="flex mt">'+(q.kind==='mc'?check:'')+'<span class="small fb" id="'+fbId+'" role="status" tabindex="-1">'+mathHTML(fb)+'</span></div>'+(q.ai&&state!=='open'?'<a class="small ai-report" href="'+esc(aiReport(q))+'">Report this question</a>':'')+'</div>'}
function miniBlockQ(a,s,qs,i){const st=miniState(a,i);return miniQ({q:qs[i],i,state:st,fb:miniFb(st,miniMiss(a,i),qs[i],baseTopic(a),s),id:'mq-'+a.id+'-'+i,name:'q-'+a.id+'-'+i,inputId:'qa-'+a.id+'-'+i,fbId:'qf-'+a.id+'-'+i,call:"checkQ('"+a.id+"',"+i+",'"+qs[i].kind+"')"})}
function miniRule(){return miniTries()===3?'You get 3 tries on each question. After the third wrong try it is marked wrong and the answer shows.':'You get 2 tries on each question. Then the answer shows.'}
function miniHead(a,qs){const m=miniScore(a,qs),n=qs.length,k=m.right+m.wrong;return '<div class="flex space"><b>Mini test · '+n+(n===1?' question':' questions')+'</b>'+(a.started?'<span class="small">'+k+' of '+n+' answered · '+m.right+' right</span>':'<button class="btn btn-small" onclick="startPractice(\''+a.id+'\')">Start test</button>')+'</div>'+(a.started?'<div class="mq-bar" aria-hidden="true">'+m.st.map(x=>'<i class="'+x+'"></i>').join('')+'</div>':'')+(m.open?'<div class="small mt">'+miniRule()+'</div>':'')}
function miniEnd(a,s,qs){const m=miniScore(a,qs),n=qs.length;if(!a.started||m.right+m.wrong===0)return '';const again=qs.all,lock=MAS&&MAS.active(),first=lock?MAS.firstPct(a,n):0,fin=!m.open&&!a.done&&(!lock||(!qs.ai&&first>=MAS.passPct())||!MAS.blockBlock(s,a,true));
const btns='<div class="flex mt">'+(fin?'<button class="btn btn-small" onclick="miniFinish(\''+a.id+'\')">Finish test</button>':'')+'<button class="'+(m.open||fin?'btn-ghost':'btn')+' btn-small" onclick="newSet(\''+a.id+'\')">'+(again?'Take it again':'New test')+'</button>'+(again||!miniMayRepeat(a)?'':'<button class="btn-ghost btn-small" onclick="retryPractice(\''+a.id+'\')">Same questions again</button>')+'</div>';if(m.open)return btns;
const miss=m.st.map((x,i)=>x==='wrong'?i+1:0).filter(Boolean);return '<div class="notice mq-end"><b>You got '+m.right+' of '+n+'</b><div class="small">'+(miss.length?'Look again at question'+(miss.length>1?'s ':' ')+miss.join(', ')+'.':'Every question right. Nice work.')+(lock&&qs.ai?' AI questions do not count for the Mastery lock.':lock?' Right on the first try: '+first+'%. The Mastery lock needs '+MAS.passPct()+'%.':'')+'</div>'+btns+'</div>'}
function miniHTML(a,s,qs){return '<div class="qblock mini"><div id="mh-'+a.id+'">'+miniHead(a,qs)+'</div>'+(a.started?qs.map((q,i)=>miniBlockQ(a,s,qs,i)).join(''):'')+'<div id="me-'+a.id+'">'+miniEnd(a,s,qs)+'</div></div>'}
/* Every question can be over without the block being done: two devices each answered a part and the marks were combined. The end of the test then has a Finish button. */
function miniFinish(aid){const f=findBlock(aid),a=f.a,s=f.s;if(!a||refusePaused(s)||questionVersion(a)<3)return;const qs=blockQs(a,s),t=baseTopic(a);if(!qs.length||miniScore(a,qs).open)return;if(MAS&&MAS.active()&&!qs.ai)MAS.rescore(s,t,a,qs.length);if(!a.done&&!(MAS&&MAS.blockBlock(s,a,true))){setDone(a,true);settleTopic(s,t)}save();render()}
/* A checked answer changes only its own question, the bar and the end, so what the student typed for other questions stays. */
function miniCheck(a,s,qs,i,ok){const t=baseTopic(a),q=qs[i],was=miniMiss(a,i);if(!a.qv)a.qv=versionToStore(a,s);bump('q',1);if(ok){a.correct=a.correct||{};a.correct[i]=true}if(qs.ai)a.aiSet=aiSet(s,t).id;else if(MAS)MAS.onAnswer(s,t,a,i,ok,qs.length);
if(ok)noteHit(s,t,q);else{a.mMiss=a.mMiss||{};a.mMiss[i]=was+1>=miniTries()?MINI_SHUT:was+1;/* the list of missed questions shows the answer, so it waits until the question is over */if(a.mMiss[i]===MINI_SHUT)noteMiss(s,t,q)}
const st=miniState(a,i),m=miniScore(a,qs),fbId='qf-'+a.id+'-'+i;
let fin=false;if(!m.open&&!a.done&&!(MAS&&MAS.blockBlock(s,a,true))){setDone(a,true);fin=settleTopic(s,t)}save();
if(!m.open){render();toast('Mini test finished: '+m.right+' of '+qs.length+' right'+(fin?'. Topic completed':''))}
else{const put=(id,h)=>{const el=document.getElementById(id);if(el)el.innerHTML=hx(h)};put('mh-'+a.id,miniHead(a,qs));put('me-'+a.id,miniEnd(a,s,qs));if(st==='open'){put(fbId,mathHTML(miniFb(st,miniMiss(a,i),q,t,s)));return}const el=document.getElementById('mq-'+a.id+'-'+i);if(el)el.outerHTML=hx(miniBlockQ(a,s,qs,i))}
const f=document.getElementById(fbId);if(f)f.focus({preventScroll:true})}
/* AI practice (flag aiPractice, Premium): a set the student asked for is kept with the topic, topicMeta[t].aiq = {id, at, qs:[[question, choices, answer index, reason]]}, and only for a topic without built-in questions.
   hasPractice() does not count it, so the Mastery lock never waits for a score on AI questions. a.aiSet says which set the marks of a block belong to. */
function aiSet(s,t,k='aiq'){const x=peekMeta(s,t)[k];return x&&typeof x==='object'&&typeof x.id==='string'&&Array.isArray(x.qs)&&x.qs.length&&x.qs.every(q=>Array.isArray(q)&&typeof q[0]==='string'&&Array.isArray(q[1])&&q[1].length===4&&q[1].every(c=>typeof c==='string')&&[0,1,2,3].includes(q[2]))?x:null}
function aiQs(a,s){const x=s&&questionVersion(a)>2?aiSet(s,baseTopic(a)):null;if(!x)return[];const out=x.qs.map(q=>miniMix({kind:'mc',tag:'Written by AI',ai:true,q:q[0],opts:q[1],ans:q[2],why:String(q[3]||'')},a.practiceSet||0));out.all=out.ai=true;return out}
/* The questions of a block: built in, or else written by AI. */
function blockQs(a,s){const q=questionsFor(a,s);if(q.length){if(!a.aiSet)return q;putAside(a,'aiKeep');delete a.aiSet;takeBack(a,'ownKeep');return questionsFor(a,s)}
const x=aiQs(a,s);if(!x.length)return x;const id=aiSet(s,baseTopic(a)).id;if(a.aiSet===id)return x;
if(a.aiSet)wipeMarks(a);/* marks of a set that was replaced */else if(!noMarksYet(a)){putAside(a,'ownKeep');a.aiSet=id}
if(a.aiKeep&&a.aiKeep.id===id){takeBack(a,'aiKeep');a.aiSet=id}return aiQs(a,s)}
/* When a topic gains or loses its built-in questions, the marks of the other kind wait in a.aiKeep (with the id of their set) or a.ownKeep. They are never erased by that. */
function putAside(a,k){if(!noMarksYet(a))a[k]={id:a.aiSet,correct:a.correct,mMiss:a.mMiss,mFirst:a.mFirst,qv:a.qv,...Object.fromEntries(WHICH_QS.map(f=>[f,a[f]]))};wipeMarks(a)}
function takeBack(a,k){const x=a[k];if(x){['correct','mMiss','mFirst','qv'].forEach(f=>{if(x[f])a[f]=x[f]});WHICH_QS.forEach(f=>{if(x[f]==null)delete a[f];else a[f]=x[f]})}delete a[k]}
const WHICH_QS=['practiceSet','level','drillCount','wordCount'];/* they choose the questions and their order, so they go with the marks */
function noMarksYet(a){return !Object.keys(a.correct||{}).length&&!Object.keys(a.mMiss||{}).length}
function wipeMarks(a){a.correct={};delete a.mMiss;delete a.mFirst;delete a.qv}
function aiOffer(a){return !!(window.StudyHallPremium&&StudyHallPremium.practiceOn/* missing in an older premium.js that a browser kept */&&StudyHallPremium.practiceOn())&&questionVersion(a)>2}
function aiPractice(aid){const f=findBlock(aid),a=f.a,s=f.s;if(!a||refusePaused(s)||!aiOffer(a))return;const t=baseTopic(a),sid=s.id,had=aiSet(s,t),info=peekMeta(s,t);
StudyHallPremium.practice({topic:bareTopic(t)||t,course:s.course||''/* what the student typed as the class, never the plan name: that can come from a file name */,unit:info.module||'',level:levelOf(a),avoid:had?had.qs.map(q=>q[0]):[],again:!!had,done:(qs,late)=>{const p=planById(sid);if(!p||!(p.topics||[]).includes(t)){toast('This topic is no longer in your plan.');return}
const set={id:uid(),at:Date.now(),qs:qs.map(q=>[q.q,q.choices,q.answer,q.why||''])};
/* the student went back to the old questions meanwhile, or another device brought a set: the new ones wait until they are chosen */const cur=aiSet(p,t);if(cur&&(late||cur.id!==(had&&had.id))){metaOf(p,t).aiqNext=set;save();toast('Your new questions for '+t+' are ready');if(state.view==='topic'&&topicTop===t&&curSubject()===p){const el=document.getElementById('aiMore');const seen=x=>document.getElementById('mh-'+x.id),on=seen(a)?a:(topicBlocks(p,t).Practice.map(x=>x.a).find(seen)||a);/* the block on the screen may be another part by now */if(el)el.innerHTML=hx(aiMore(on,p))}return}
aiUse(p,t,set,aid,late)}})}
function aiUseNext(aid){const f=findBlock(aid),a=f.a,s=f.s;if(!a||refusePaused(s))return;const t=baseTopic(a),x=aiSet(s,t,'aiqNext');if(x)aiUse(s,t,x,aid)}
/* A finished block stays finished, as with newSet() for built-in questions: more practice after the day's work never takes that work back. */
function aiUse(p,t,set,aid,late){const m=metaOf(p,t),id=set.id;if(aiSet(p,t)&&m.missed)m.aiq.qs.forEach(q=>{if(String(m.missed[q[0]]).endsWith(BY_AI))delete m.missed[q[0]]/* a built-in question with the same words stays */});m.aiq=set;delete m.aiqNext;topicBlocks(p,t).Practice.forEach(x=>{if((!x.a.done||x.a.id===aid)&&!questionsFor(x.a,p).length/* an older block may still have built-in questions: its marks are not about this set */){clearAnswers(x.a.id);if(x.a.aiSet)wipeMarks(x.a);else putAside(x.a,'ownKeep');delete x.a.aiKeep;x.a.aiSet=id;if(x.a.id===aid)x.a.started=true}});save();if(late)toast('Your practice for '+t+' is ready');if(late&&(state.view!=='topic'||topicTop!==t||curSubject()!==p))return;render();const el=!late&&document.querySelector('.ai-note');if(el){el.tabIndex=-1;el.focus({preventScroll:true})}}
/* under an AI set: a waiting new one, or the offer to write one */
function aiMore(a,s){const next=aiSet(s,baseTopic(a),'aiqNext');if(next)return '<div class="flex mt"><button class="btn btn-small" onclick="aiUseNext(\''+a.id+'\')">Use the new questions</button><span class="small">'+next.qs.length+' new AI questions are ready. They replace these and your marks on them in every part of this topic.</span></div>';return aiOffer(a)&&a.started&&!miniScore(a,aiQs(a,s)).open?'<div class="flex mt"><button class="btn-ghost btn-small" onclick="aiPractice(\''+a.id+'\')">Write new questions</button><span class="small"><b>Premium.</b> Replaces these questions in every part of this topic.</span></div>':''}
function aiNote(){return '<div class="notice ai-note" role="note"><b>Written by AI.</b> A second AI pass checked the answers, but they can still be wrong. If something looks off, check your notes.</div>'}
function aiReport(q){const L=i=>String.fromCharCode(65+i);return 'mailto:studymeadow.helpdesk@gmail.com?subject='+encodeURIComponent('Problem with an AI practice question')+'&body='+encodeURIComponent('What is wrong:\n\n\nQuestion: '+q.q+'\n'+q.opts.map((o,i)=>L(i)+'. '+o).join('\n')+'\nMarked answer: '+L(q.ans))}
function hasPractice(s,t){return questionsFor({topic:t,id:'x',level:topicLevel(s,t)},s).length>0}
function infoFor(t,s0){const s=s0||curSubject();const k=String(t||'').replace(/^Vocab: /,'');if(s&&!(focusOf(s,k)||{}).e){const c=materialOf(s,k).cat;if(c&&c.info)return c.info}const e=s&&((focusOf(s,k)||{}).e||kbFor(s,k));return e?{module:e.mod,desc:e.desc,key:e.t.filter(x=>!x[4]).slice(0,4).map(x=>x[0]+': '+x[1])}:null}
function missText(count,q,topic,s){
  if(!count)return '';
  if(count<2)return 'Not quite. Check your work and try again.';
  const inf=topic?infoFor(topic,s):null;
  const idea=q.why||(inf?inf.key.slice(0,2).join(' '):'');
  return (idea?'Here is the idea: '+idea+' ':'')+'The answer is '+ansText(q)+'. Try a new set when you are ready.'
}
function questionSignature(q){return JSON.stringify([q.q,q.ans,q.opts])}
function missCount(key,q){
  const prior=tries[key];
  return prior&&prior.signature===questionSignature(q)?prior.count:0
}
function miss(key,fb,q,topic,s){
  const count=missCount(key,q)+1;
  tries[key]={signature:questionSignature(q),count};
  if(fb)fb.innerHTML=mathHTML(missText(count,q,topic,s))
}
function checkQ(aid,qi,kind){const f=findBlock(aid);const a=f.a;if(!a||refusePaused(f.s))return;const qs=blockQs(a,f.s),q=qs[qi],mini=questionVersion(a)>2;if(!q||(mini&&miniState(a,qi)!=='open'))return;const fb=document.getElementById('qf-'+aid+'-'+qi);let ok=false;if(kind==='mc'){const sel=document.querySelector('input[name="q-'+aid+'-'+qi+'"]:checked');if(!sel){if(fb)fb.textContent='Pick an answer first.';return}ok=Number(sel.value)===q.ans}else{const inp=document.getElementById('qa-'+aid+'-'+qi);if(!inp||!inp.value.trim()){if(fb)fb.textContent='Type an answer first.';return}ok=sameAnswer(inp.value,q)}
if(mini)return miniCheck(a,f.s,qs,qi,ok);
/* only a real answer fixes the version, an empty one leaves the block free */if(!a.qv&&!oldMarks(a)){const v=versionToStore(a,f.s);if(v)a.qv=v}
if(ok){if(fb)fb.innerHTML=mathHTML('Correct'+(q.why?'. '+q.why:''));if(!a.correct)a.correct={};a.correct[qi]=true;noteHit(f.s,baseTopic(a),q);bump('q',1);const n=questionsFor(a,f.s).length;if(MAS)MAS.onAnswer(f.s,baseTopic(a),a,qi,true,n);if(Object.keys(a.correct).length>=n&&!a.done){setDone(a,true);toast('Practice set complete'+(settleTopic(f.s,baseTopic(a))?'. Topic completed':''))}save();render()}
else{miss(aid+'-'+qi,fb,q,baseTopic(a),f.s);noteMiss(f.s,baseTopic(a),q);bump('q',1);if(MAS)MAS.onAnswer(f.s,baseTopic(a),a,qi,false,questionsFor(a,f.s).length);save()}}
function practiceHTML(a,s){const qs=blockQs(a,s),write=(l,c)=>'<button class="'+c+' btn-small" onclick="aiPractice(\''+a.id+'\')">'+l+'</button>';if(qs.ai)return aiNote()+miniHTML(a,s,qs)+'<div id="aiMore">'+aiMore(a,s)+'</div>';if(!qs.length)return (aiOffer(a)?'<div class="qblock ai-offer"><b>Practice this topic with AI</b><div class="small"><b>Premium.</b> AI writes up to 8 questions for '+esc(baseTopic(a))+'. A second AI pass checks every answer.</div><div class="flex mt">'+write('Write practice questions','btn')+'</div></div>':'')+'<div class="qblock" id="noPractice"><b>No built-in practice questions for '+esc(baseTopic(a))+' yet</b><div class="small">'+(aiOffer(a)?'Or use':'StudyMeadow does not make questions up. Use')+' this self-check with your notes or textbook, or add your own flashcards.</div><ul class="chk"><li>Explain it in your own words without looking.</li><li>Write one example and solve it.</li><li>Find one thing you would get wrong and look it up.</li></ul><div class="flex mt">'+(onePage()?'<button class="btn-ghost btn-small" onclick="secGo(\'Vocab\')">Go to vocabulary</button>':'<button class="btn-ghost btn-small" onclick="openSubject(\''+s.id+'\')">&lsaquo; Back to plan</button><button class="btn-ghost btn-small" onclick="openFlash(\''+s.id+'\',\''+jsq(baseTopic(a))+'\')">Open flashcards</button>')+'</div></div>';
if(questionVersion(a)>2)return miniHTML(a,s,qs);const score=Object.keys(a.correct||{}).length;let h='<div class="qblock"><div class="flex space"><b>Practice · '+score+' / '+qs.length+' correct</b><span class="flex">'+(a.started?'<button class="btn-ghost btn-small" onclick="newSet(\''+a.id+'\')">New set</button><button class="btn-ghost btn-small" onclick="retryPractice(\''+a.id+'\')">Retry</button>':'<button class="btn btn-small" onclick="startPractice(\''+a.id+'\')">Start practice</button>')+'</span></div>';
if(a.started)qs.forEach((q,qi)=>{const fbText=(a.correct||{})[qi]?('Correct'+(q.why?'. '+q.why:'')):missText(missCount(a.id+'-'+qi,q),q,baseTopic(a),s);h+='<div class="q"><div class="small">'+esc(q.tag||'Practice Problem')+'</div><b>'+(qi+1)+'. '+mathHTML(tidyQ(q.q))+'</b>';if(q.kind==='mc'){h+='<fieldset class="opts"><legend class="sr">Choices for question '+(qi+1)+'</legend>'+q.opts.map((o,oi)=>'<label><input type="radio" name="q-'+a.id+'-'+qi+'" value="'+oi+'"> '+String.fromCharCode(65+oi)+'. '+mathHTML(o)+'</label>').join('')+'</fieldset>'}else{h+='<input id="qa-'+a.id+'-'+qi+'" placeholder="Type your answer" aria-label="Answer to question '+(qi+1)+'" style="margin-top:6px">'}h+='<div class="flex mt"><button class="btn-ghost btn-small" onclick="checkQ(\''+a.id+'\','+qi+',\''+q.kind+'\')">Check</button><span class="small fb" id="qf-'+a.id+'-'+qi+'" role="status">'+mathHTML(fbText)+'</span></div></div>'});
return h+'</div>'}
function startQuiz(ti){const cs=curSubject();const topic=cs&&(cs.topics||[])[ti];if(topic==null||refusePaused(cs))return;const a={id:'quiz-'+Date.now(),topic,practiceSet:Math.floor(Math.random()*5),started:true,correct:{},level:topicLevel(cs,topic)};const qs=questionsFor(a,cs);quizQs=qs;quizTopic=topic;quizRight={};quizSid=cs.id;Object.keys(tries).forEach(k=>{if(k.indexOf('quiz-')===0)delete tries[k]});const area=document.getElementById('quizArea');if(!area)return;quizMini=questionVersion(a)>2;if(quizMini){quizShut={};area.innerHTML=hx('<div class="card mt"><b>Mini test: '+esc(topic)+'</b><div class="small" id="quizScore" role="status"></div><div class="small">'+miniRule()+'</div><div class="qblock mini">'+qs.map((q,i)=>quizQ(i)).join('')+'</div></div>');return}area.innerHTML=hx('<div class="card mt"><b>Quiz: '+esc(topic)+'</b>'+'<div class="small" id="quizScore" role="status"></div>'+qs.map((q,qi)=>'<div class="qblock"><b>'+(qi+1)+'. '+mathHTML(tidyQ(q.q))+'</b>'+(q.kind==='mc'?'<fieldset class="opts"><legend class="sr">Choices for question '+(qi+1)+'</legend>'+q.opts.map((o,oi)=>'<label><input type="radio" name="quiz-'+qi+'" value="'+oi+'"> '+String.fromCharCode(65+oi)+'. '+mathHTML(o)+'</label>').join('')+'</fieldset>':'<input id="quizAns-'+qi+'" placeholder="Type your answer" aria-label="Answer to question '+(qi+1)+'">')+'<div class="flex mt"><button class="btn-ghost btn-small" onclick="checkQuiz('+qi+')">Check</button><span class="small fb" id="quizFb-'+qi+'" role="status"></span></div></div>').join('')+'</div>')}
function quizQ(i){const q=quizQs[i],state=quizRight[i]?'right':quizShut[i]?'wrong':'open';return miniQ({q,i,state,fb:miniFb(state,missCount('quiz-'+i,q),q,quizTopic,planById(quizSid)),id:'quizQ-'+i,name:'quiz-'+i,inputId:'quizAns-'+i,fbId:'quizFb-'+i,call:'checkQuiz('+i+')'})}
function checkQuiz(qi){const q=quizQs[qi];if(!q||(quizMini&&(quizRight[qi]||quizShut[qi]))||refusePaused(planById(quizSid)))return;const fb=document.getElementById('quizFb-'+qi);let ok=false;if(q.kind==='mc'){const sel=document.querySelector('input[name="quiz-'+qi+'"]:checked');if(!sel){fb.textContent='Pick an answer first.';return}ok=Number(sel.value)===q.ans}else{const inp=document.getElementById('quizAns-'+qi);if(!inp||!inp.value.trim()){fb.textContent='Type an answer first.';return}ok=sameAnswer(inp.value,q)}const qs0=state.subjects.find(x=>x.id===quizSid);quizRight[qi]=ok;if(quizMini&&!ok){miss('quiz-'+qi,null,q);if(missCount('quiz-'+qi,q)>=miniTries())quizShut[qi]=true}const sc=document.getElementById('quizScore');if(sc)sc.textContent=Object.values(quizRight).filter(Boolean).length+' of '+quizQs.length+' correct so far';if(quizMini){if(ok)noteHit(qs0,quizTopic,q);else if(quizShut[qi])noteMiss(qs0,quizTopic,q);bump('q',1);save();if(ok||quizShut[qi]){const el=document.getElementById('quizQ-'+qi);if(el)el.outerHTML=hx(quizQ(qi));const f=document.getElementById('quizFb-'+qi);if(f)f.focus({preventScroll:true})}else fb.innerHTML=mathHTML(miniFb('open',missCount('quiz-'+qi,q),q,quizTopic,qs0));return}if(ok){fb.innerHTML=mathHTML('Correct'+(q.why?'. '+q.why:''));noteHit(qs0,quizTopic,q)}else{miss('quiz-'+qi,fb,q,quizTopic,qs0);noteMiss(qs0,quizTopic,q)}bump('q',1);save()}
function quizTab(s){if(!(s.topics||[]).length)return '<div class="empty"><b>No topics yet</b><div class="small">Add topics to your plan to get quizzes.</div></div>';return '<div class="mt"><div class="small">'+(miniOn()?'Pick a topic for a mini test. Its length fits the topic.':'Pick a topic for a 5-question quiz.')+'</div>'+(s.topics||[]).map((topic,ti)=>'<div class="trow flex space"><span>'+esc(topic)+'</span>'+(hasPractice(s,topic)?'<button class="btn btn-small" onclick="startQuiz('+ti+')">Start quiz</button>':'<span class="small">No built-in quiz. Add your own flashcards.</span>')+'</div>').join('')+'<div id="quizArea"></div></div>'}
/* ===== video discovery (configurable; no secrets in this file) ===== */
const videoState={};let playingVideo=null;
function vKey(s,t){return(s.name+'|'+t).toLowerCase()}
/* Notes that name the student's topics follow the plans: on a shared computer they stay in the tab. */
function noteStore(){return sharedTab()?STORE:localStorage}
const VC='studyHallDemo_videoCache_v1';
function vcGet(k){try{const c=JSON.parse(noteStore().getItem(VC)||'{}');const e=c[k];return e&&e.r===2&&Date.now()-e.at<6048e5&&Array.isArray(e.items)?e.items:null}catch(e){return null}}
/* Results saved before 2026-12-20 came from a search that often returned the wrong topic. They are not shown again, but the first one was the app's own pick, not the student's. */
function vcOldPick(k){try{const e=JSON.parse(noteStore().getItem(VC)||'{}')[k];return e&&e.r!==2&&Array.isArray(e.items)&&e.items[0]?e.items[0].id:''}catch(e){return''}}
function vcPut(k,items){try{const c=JSON.parse(noteStore().getItem(VC)||'{}');c[k]={at:Date.now(),r:2,items};const ks=Object.keys(c).sort((a,b)=>c[a].at-c[b].at);while(ks.length>60)delete c[ks.shift()];noteStore().setItem(VC,JSON.stringify(c))}catch(e){}}
function cleanVideo(v){if(!v||typeof v!=='object'||!/^[\w-]{11}$/.test(String(v.id||'')))return null;const th=String(v.thumb||'');const sec=Number(v.durationSec);return{id:v.id,title:String(v.title||'').slice(0,200),channel:String(v.channel||'').slice(0,100),thumb:/^https:\/\/i\.ytimg\.com\//.test(th)?th:'',durationSec:sec>0&&sec<86400?Math.round(sec):0,desc:String(v.description||'').slice(0,240),embeddable:v.embeddable!==false}}
function applyVideo(s,t,v,quiet,auto){if(planPaused(s))return;const o=topicBlocks(s,t);const w=o.Watch.find(x=>!x.a.done)||o.Watch[0];if(!w)return;w.a.video=v?{id:v.id,title:v.title,channel:v.channel,durationSec:v.durationSec,thumb:v.thumb,embeddable:v.embeddable,...(auto?{auto:1}:{})}:undefined;if(!v)delete w.a.video;if(!w.a.done)w.a.durationMin=estimateFor(s,t,'Watch');save();if(!quiet)render()}
/* May the app swap this saved video by itself? Only its own earlier pick, and only before the student has started on it. */
function appPicked(s,t,cur,oldId){if(!cur||!(cur.auto||cur.id===oldId)||playingVideo===cur.id)return false;const seen=(peekMeta(s,t).mastery||{}).vids;if(seen&&seen[cur.id])return false;return !topicBlocks(s,t).Watch.some(x=>x.a.done)}
async function loadVideos(sid,t,force){const s=state.subjects.find(x=>x.id===sid);if(!s||refusePaused(s))return;const k=vKey(s,t);const api=(window.STUDYHALL_CONFIG||{}).videoApi;if(!api){videoState[k]={status:'off'};return}if(!force){const c=vcGet(k);if(c){videoState[k]={status:'ok',items:c,cached:true};return}}
if(videoState[k]&&videoState[k].status==='loading')return;videoState[k]={status:'loading'};render();
const home=STORE_KEY;try{const u=new URL(api);u.searchParams.set('subject',s.name);u.searchParams.set('topic',t);u.searchParams.set('level',topicLevel(s,t));const mo=peekMeta(s,t).module;if(mo)u.searchParams.set('module',mo.slice(0,80));const r=await fetch(u.toString(),{headers:{Accept:'application/json'}});if(!r.ok){const er=new Error('The video service answered '+r.status);er.busy=(r.status===429||r.status===503);throw er}const j=await r.json();const items=(Array.isArray(j.items)?j.items:[]).map(cleanVideo).filter(Boolean).slice(0,4);const cur=videoOf(s,t),oldId=vcOldPick(k),own=appPicked(s,t,cur,oldId);if(!items.length){videoState[k]={status:'empty'};if(own&&!cur.auto)applyVideo(s,t,null,true)}else{const first=items.find(x=>x.durationSec>0&&x.durationSec<=5400)||items[0],swap=own&&!items.some(x=>x.id===cur.id);/* vcOldPick() only reads caches saved before 2026-12-20 (no r:2), so the saved order does not matter for telling the app's pick from the student's */const pick=first;videoState[k]={status:'ok',items,swapped:swap};if(STORE_KEY===home)vcPut(k,items);/* signed out meanwhile: leave no trace */if(!cur||swap)applyVideo(s,t,pick,true,true)}}catch(e){videoState[k]={status:(e&&e.busy)?'resting':'error',msg:String(e&&e.message||e).slice(0,120)}}render()}
function chooseVideo(sid,t,i){const s=state.subjects.find(x=>x.id===sid);if(!s||refusePaused(s))return;const st=videoState[vKey(s,t)];const v=st&&st.items&&st.items[i];if(v){playingVideo=null;applyVideo(s,t,v)}}
function playVideo(id){playingVideo=playingVideo===id?null:id;render()}
function fmtVid(sec){if(!sec)return'';const m=Math.floor(sec/60),s=sec%60;return m+':'+String(s).padStart(2,'0')}
/* "MAC 2312 Calculus II syllabus" -> "Calculus II": course codes and words like "final" only confuse a search. The Worker has the fuller version (server/video-rank.js). */
function courseWords(n){return String(n||'').replace(/\b[A-Z]{2,5}[ _-]?\d{3,4}[A-Z]{0,2}\b/g,' ').replace(/\b(?:exam|test|quiz|unit|chapter|midterm|final)s? ?#?\d*\b|\b(?:syllabus|schedule|course|class|study|plan|guide|review|prep|honors|my|new)\b|\b(?:spring|summer|fall|winter)\b|\b20\d\d\b/gi,' ').replace(/[^\p{L}\p{N}&' ]+/gu,' ').replace(/\s+/g,' ').trim()}
function searchLinks(s,t){const q=encodeURIComponent([t,courseWords(s.name),'lesson'].filter(Boolean).join(' '));const ch=['Khan Academy','CrashCourse'];return '<a href="https://www.youtube.com/results?search_query='+q+'" target="_blank" rel="noopener">Search YouTube for this topic</a> · '+ch.map(c=>'<a href="https://www.youtube.com/results?search_query='+encodeURIComponent(t+' '+c)+'" target="_blank" rel="noopener">'+c+'</a>').join(' · ')}
function vidCard(sid,t,v,primary,i){const emb=v.embeddable&&playingVideo===v.id;return '<div class="vid'+(primary?' vid-main':'')+'">'+(emb?'<div class="vframe"><iframe src="https://www.youtube-nocookie.com/embed/'+v.id+'?rel=0'+(MAS?MAS.embedQuery():'')+'"'+(MAS?MAS.iframeAttrs(v.id):'')+' title="'+esc(v.title)+'" allow="accelerometer; encrypted-media; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>':(v.thumb?'<img class="vthumb" src="'+esc(v.thumb)+'" alt="" loading="lazy">':''))+'<div class="vinfo"><div class="vt">'+esc(v.title)+'</div><div class="small">'+esc(v.channel)+(v.durationSec?' · '+fmtVid(v.durationSec):'')+'</div>'+(primary&&v.desc?'<div class="small">'+esc(v.desc)+'</div>':'')+'<div class="flex mt">'+(v.embeddable?'<button class="btn-ghost btn-small" onclick="playVideo(\''+v.id+'\')">'+(emb?'Close player':'Play here')+'</button>':'<span class="small">Cannot be embedded.</span>')+'<a class="btn-ghost btn-small lnk" href="https://www.youtube.com/watch?v='+v.id+'" target="_blank" rel="noopener">Open on YouTube</a>'+(primary?'':'<button class="btn btn-small" onclick="chooseVideo(\''+sid+'\',\''+jsq(t)+'\','+i+')">Use this one</button>')+'</div></div></div>'}
function videoSectionHTML(s,t,a){const k=vKey(s,t),st=videoState[k]||{status:(window.STUDYHALL_CONFIG||{}).videoApi?'idle':'off'};const cur=a.video||null;let h='';
if(cur)h+='<div class="small">Recommended video · estimate follows its length, up to 90 min</div>'+vidCard(s.id,t,cur,true,0);
if(cur&&st.swapped&&cur.auto)h+='<div class="small">The earlier suggestion did not match this topic well, so we replaced it.</div>';
if(st.status==='ok'){const alts=st.items.filter(x=>!cur||x.id!==cur.id).slice(0,3);if(alts.length)h+='<div class="label">Other options</div><div class="vgrid">'+alts.map(v=>vidCard(s.id,t,v,false,st.items.indexOf(v))).join('')+'</div>'}
if(st.status==='loading')h+='<div class="small">Finding videos for '+esc(t)+'…</div>';
if(st.status==='empty')h+='<div class="small">No good matches found. Try the search links below.</div>';
if(st.status==='resting')h+='<div class="notice" role="status">Video suggestions are resting for now. They use a free search allowance that is shared by everyone, and it has run out for the moment. It refills over time, so try again in a while or tomorrow. Meanwhile, these links search for this exact topic:</div>';
if(st.status==='error')h+='<div class="notice" role="alert">Videos are unavailable right now. The links below still work. <button class="btn-ghost btn-small" onclick="loadVideos(\''+s.id+'\',\''+jsq(t)+'\',true)">Try again</button></div>';
if(st.status==='off')h+='<div class="small">Automatic video suggestions are not switched on for this copy of StudyMeadow yet (they need a video search service). Meanwhile, these links search for this exact topic:</div>';
if(st.status==='idle')h+='<div class="flex"><button class="btn btn-small" onclick="loadVideos(\''+s.id+'\',\''+jsq(t)+'\')">Find videos for this topic</button></div>';
if(st.status==='ok'&&!st.cached)h+='';
if(st.status==='ok')h+='<div class="flex mt"><button class="btn-ghost btn-small" onclick="loadVideos(\''+s.id+'\',\''+jsq(t)+'\',true)">Refresh suggestions</button></div>';
if(a.savedVideo&&safeUrl(a.savedVideo))h+='<div class="small mt">Video you saved earlier: <a href="'+esc(a.savedVideo)+'" target="_blank" rel="noopener">open</a></div>';
return h+'<div class="small mt">'+searchLinks(s,t)+'</div>'}
/* ===== vocabulary & flashcards ===== */
function cardsOf(s,t){return(s.cards||[]).filter(c=>c.t===t)}
function vocabCards(s,t){return cardsOf(s,t).filter(c=>c.auto||c.v)}
function termHTML(c,del){return '<div class="term"><div class="flex space"><b>'+esc(c.q)+'</b>'+(del?'<button class="xbtn" onclick="delCard(\''+c.id+'\')" aria-label="Remove term '+esc(c.q)+'">×</button>':'')+'</div><div>'+esc(c.a)+'</div>'+(c.x?'<div class="small">'+esc(c.x)+'</div>':'')+(c.ex?'<div class="small"><i>Example:</i> '+esc(c.ex)+'</div>':'')+'</div>'}
function vocabSectionHTML(s,t){const vc=vocabCards(s,t);const api=(window.STUDYHALL_CONFIG||{}).vocabApi;let h=vc.length?'<div class="termlist">'+vc.map(c=>termHTML(c,true)).join('')+'</div><div class="small mt">'+vc.length+' term'+(vc.length===1?'':'s')+(onePage()?'. Practice them as flashcards below.':'. They are also in your <button class="tlink" onclick="openFlash(\''+s.id+'\',\''+jsq(t)+'\')">flashcards</button>.')+'</div>':'<div class="small">StudyMeadow has no built-in vocabulary for this topic yet, and it will not invent any. Add the terms your course uses and they will appear in your flashcards.</div>';
h+='<details class="more"><summary aria-label="Add your own term">Add your own term</summary><input id="vcFront" placeholder="Term" aria-label="Term"><input id="vcBack" placeholder="Definition" aria-label="Definition" style="margin-top:8px"><div class="flex mt"><button class="btn-ghost btn-small" onclick="addCard(\'vc\')">Add term</button></div></details>';
if(api)h+='<div class="flex mt"><button class="btn-ghost btn-small" onclick="generateMoreVocab(\''+s.id+'\',\''+jsq(t)+'\')">Suggest more terms</button></div>';return h}
async function generateMoreVocab(sid,t){const s=state.subjects.find(x=>x.id===sid),api=(window.STUDYHALL_CONFIG||{}).vocabApi;if(!s||!api||refusePaused(s))return;toast('Asking the vocabulary service…');try{const r=await fetch(api,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({subject:s.name,topic:t,level:topicLevel(s,t),existing:cardsOf(s,t).map(c=>c.q)})});if(!r.ok)throw new Error('status '+r.status);const j=await r.json();if(refusePaused(s))return;const have=new Set((s.cards||[]).map(c=>c.key).filter(Boolean));let n=0;(Array.isArray(j.terms)?j.terms:[]).slice(0,10).forEach(x=>{const q=String(x&&x.term||'').trim().slice(0,80),a=String(x&&x.definition||'').trim().slice(0,300);if(!q||!a)return;const key=(t+'|'+q).toLowerCase();if(have.has(key))return;have.add(key);s.cards.push({id:uid(),q,a,x:String(x.explanation||'').slice(0,300),ex:String(x.example||'').slice(0,200),t,m:peekMeta(s,t).module||'',auto:1,src:'service',key,streak:0,miss:0});n++});save();render();toast(n?'Added '+n+' term'+(n===1?'':'s'):'No new terms found')}catch(e){toast('Could not reach the vocabulary service.',3500)}}
let flashSel='all';
function flashSubs(sid){return sid?state.subjects.filter(x=>x.id===sid):activePlans()}
function flashOptions(subs){const o=[];subs.forEach(s=>{(s.topics||[]).forEach(t=>o.push({v:s.id+'||'+t,l:s.name+' — '+t+' ('+cardsOf(s,t).length+')'}));const g=(s.cards||[]).filter(c=>!c.t).length;if(g)o.push({v:s.id+'||',l:s.name+' — General cards ('+g+')'})});return o}
function flashDeck(subs,sel){const t=todayISO();let list=[];subs.forEach(s=>{(s.cards||[]).forEach(c=>list.push({s,c}))});if(sel!=='all'){const i=sel.indexOf('||');const sid=sel.slice(0,i),tp=sel.slice(i+2);list=list.filter(x=>x.s.id===sid&&(tp===''?!x.c.t:x.c.t===tp))}return list.sort((x,y)=>{const dx=cardDue(x.c)<=t?0:1,dy=cardDue(y.c)<=t?0:1;return dx-dy||(x.c.streak||0)-(y.c.streak||0)||(cardDue(x.c)<cardDue(y.c)?-1:1)})}
function setFlashSel(v){flashSel=v;flashIndex=0;flashFlipped=false;render()}
function openFlash(sid,t){flashSel=sid+'||'+t;flashIndex=0;flashFlipped=false;if(sid){state.currentSubjectId=sid;subjectTab='flashcards';state.view='subject'}else state.view='flash';save();render();window.scrollTo(0,0)}
function findCard(id){let r=null;state.subjects.forEach(s=>(s.cards||[]).forEach(c=>{if(c.id===id)r={s,c}}));return r}
function flashHTML(sid){const subs=flashSubs(sid);const opts=flashOptions(subs);if(flashSel!=='all'&&!opts.some(o=>o.v===flashSel))flashSel='all';const deck=flashDeck(subs,flashSel);const n=deck.length;const due=deck.filter(x=>cardDue(x.c)<=todayISO()).length;
let h='<div class="mt"><label class="label" for="flashSel" style="margin-top:0">Topic</label><select id="flashSel" onchange="setFlashSel(this.value)"><option value="all"'+(flashSel==='all'?' selected':'')+'>'+(sid?'This plan':'All plans')+' — due cards first</option>'+opts.map(o=>'<option value="'+esc(o.v)+'"'+(o.v===flashSel?' selected':'')+'>'+esc(o.l)+'</option>').join('')+'</select>';
if(n){const x=deck[flashIndex%n],c=x.c;h+='<div class="small mt">'+due+' due today'+(due?'':' · all caught up')+(flashSel==='all'&&c.t?' · '+esc(x.s.name)+' — '+esc(c.t):'')+'</div><div class="flash mt" role="group" aria-label="'+(flashFlipped?'Flashcard answer':'Flashcard question')+'" aria-live="polite"><div>'+(flashFlipped?'<div>'+esc(c.a)+'</div>'+(c.x?'<div class="small" style="font-weight:400;margin-top:8px">'+esc(c.x)+'</div>':'')+(c.ex?'<div class="small" style="font-weight:400;margin-top:6px"><i>Example:</i> '+esc(c.ex)+'</div>':''):esc(c.q))+'</div></div><div class="flex space mt"><span class="flex"><button class="btn-ghost btn-small" onclick="flashStep('+(n-1)+','+n+')">Previous card</button><button class="btn-ghost btn-small" onclick="flashStep(1,'+n+')">Next card</button></span><span class="small">'+(flashIndex%n+1)+' / '+n+'</span></div><div class="flex mt">'+(flashFlipped?'<button class="btn-ghost" onclick="cardGrade(\''+c.id+'\',false)">Again</button><button class="btn" onclick="cardGrade(\''+c.id+'\',true)">Got it</button>':'<button class="btn" onclick="flipOn()">Show answer</button>')+'</div><div class="small mt">Cards you miss come back sooner; ones you know come back after longer gaps.</div>'}
else{const nm=flashSel==='all'?'':(opts.find(o=>o.v===flashSel)||{l:''}).l.replace(/ \(\d+\)$/,'');h+='<div class="empty mt"><b>'+(flashSel==='all'?'No flashcards yet':'No flashcards for '+esc(nm)+' yet')+'</b><div class="small">'+(flashSel==='all'?'Create a plan with topics and StudyMeadow adds vocabulary for the topics it knows. You can also write your own cards below.':'There is no built-in vocabulary for this topic, so nothing was made up. Add your own cards below, or pick another topic.')+'</div></div>'}
const tgt=flashTarget(subs);h+=(tgt?'<div class="label">Add your own card'+(tgt.t?' to '+esc(tgt.t):'')+'</div><input id="fcFront" placeholder="Front (term or question)" aria-label="Front of card"><input id="fcBack" placeholder="Back (answer)" aria-label="Back of card" style="margin-top:8px"><div class="flex mt"><button class="btn btn-small" onclick="addCard(\'fc\')">Add card</button></div>':'<div class="small mt">Pick a topic above to add your own cards to it.</div>');return h+'</div>'}
function flashTarget(subs){if(flashSel!=='all'){const i=flashSel.indexOf('||');return{sid:flashSel.slice(0,i),t:flashSel.slice(i+2)||undefined}}if(subs.length===1)return{sid:subs[0].id,t:undefined};return null}
function addCard(pfx){pfx=pfx||'fc';const f=document.getElementById(pfx+'Front'),b=document.getElementById(pfx+'Back');if(!f||!b)return;const q=(f.value||'').trim(),a=(b.value||'').trim();if(!q||!a){toast('Fill in both sides of the card.');return}let sb,t;if(pfx==='fc'){const tg=flashTarget(flashSubs(state.view==='subject'?state.currentSubjectId:''));if(!tg)return;sb=state.subjects.find(x=>x.id===tg.sid);t=tg.t}else{sb=curSubject();t=topicTop}if(!sb||refusePaused(sb))return;sb.cards=sb.cards||[];const key=((t||'')+'|'+q).toLowerCase();if(sb.cards.some(c=>(c.key||((c.t||'')+'|'+c.q).toLowerCase())===key)){toast('That card already exists.');return}const card={id:uid(),q,a,streak:0,miss:0,t,key};if(pfx==='vc')card.v=1;else if(pfx==='uq')card.pq=1;sb.cards.push(card);f.value='';b.value='';flashIndex=0;flashFlipped=false;save();render();toast('Added');const nf=document.getElementById(pfx+'Front');if(nf)nf.focus()}
function cardGrade(id,got){const f=findCard(id);if(!f||refusePaused(f.s))return;const c=f.c;if(got){c.streak=(c.streak||0)+1;c.due=addDays(todayISO(),INTERVALS[Math.min(c.streak,INTERVALS.length-1)])}else{c.streak=0;c.miss=(c.miss||0)+1;c.due=todayISO();flashIndex++}bump('c',1);flashFlipped=false;save();render()}
function delCard(id){const f=findCard(id);if(!f||refusePaused(f.s))return;if(f.c.auto&&f.c.key){f.s.vocabGone=f.s.vocabGone||[];if(!f.s.vocabGone.includes(f.c.key))f.s.vocabGone.push(f.c.key)}f.s.cards=f.s.cards.filter(x=>x.id!==id);flashIndex=0;flashFlipped=false;save();render()}

/* ===== timer (lives in the sticky top bar) ===== */
let lastSec=null;
function taskForView(){if(state.view!=='topic')return null;const s=curSubject();if(!s||topicTop==null||planPaused(s))return null;const o=topicBlocks(s,topicTop);const pick=l=>l&&l.length?(l.find(y=>!y.a.done)||l[0]):null;const x=(lastSec&&o[lastSec]&&o[lastSec].length>1&&isCut(o[lastSec][0].a)?partNow(s,topicTop,lastSec,o[lastSec]):null)||pick(lastSec&&o[lastSec])||pick(o.Watch.concat(o.Practice,o.Vocab,o.Review).filter(y=>!y.a.done))||pick(o.Watch.concat(o.Practice,o.Vocab,o.Review));return x?{sid:s.id,aid:x.a.id}:null}
function toggleStopwatch(action){swRollover();rollDay();const sw=state.stopwatch;const now=Date.now();
/* The press that was meant to pause the timer must not start it again. */
if(swClosed&&action==='start'){save();renderTimer();sayForgot();if(state.view==='topic'||state.view==='progress')render();return}
const pause=()=>{if(sw.running){const seg=Math.max(0,now-sw.lastStart);/* the clock can be set back */sw.elapsed+=seg;credit(seg);sw.running=false;if(sw.focusEnd){sw.focusLeft=Math.max(0,sw.focusEnd-now);sw.focusEnd=0}}};
const begin=()=>{const tk=taskForView();if(tk)sw.task=tk;const f=swTask();if(f&&planPaused(f.s))sw.task=null;sw.breakEnd=0;sw.running=true;sw.lastStart=now;if(sw.focusLeft>0){sw.focusEnd=now+sw.focusLeft;sw.focusLeft=0}};
if(action==='start'){if(sw.running)pause();else begin()}
else if(action==='pom'||action==='quick'){pause();sw.focusKind=action==='pom'?'pomodoro':'quick';sw.focusLeft=(action==='pom'?25:10)*60000;begin()}
else if(action==='break'){if(sw.breakEnd)sw.breakEnd=0;else{pause();sw.breakEnd=now+5*60000}}
else if(action==='reset'){const had=sw.elapsed+(sw.running?now-sw.lastStart:0);pause();sw.loggedToday+=Math.floor(sw.elapsed/1000);sw.elapsed=0;sw.breakEnd=0;sw.focusEnd=0;sw.focusLeft=0;sw.focusKind='';sw.task=null;if(had>=1000)toast('Timer reset. '+fmtMin(Math.max(1,Math.round(had/60000)))+' stays in today’s total.',3200)}
save();renderTimer();if(state.view==='topic'||state.view==='progress')render()}
function endFocus(){const sw=state.stopwatch,now=Date.now();if(sw.running){const seg=Math.max(0,Math.min(now,sw.focusEnd||now)-sw.lastStart);sw.elapsed+=seg;credit(seg);sw.running=false}const kind=sw.focusKind;sw.focusEnd=0;sw.focusLeft=0;sw.focusKind='';beep();if(kind==='pomodoro'){sw.pomCount=(sw.pomCount||0)+1;const len=sw.pomCount%4===0?15:5;sw.breakEnd=now+len*60000;toast('Focus session done. Take a '+len+'-minute break.',4500)}else toast('10 minutes done. Keep going or take a break.',4500);save();renderTimer();if(state.view==='progress')refreshStudyTimes()}
function timerHTML(){const sw=state.stopwatch,now=Date.now();const d=swDisplay();const onBreak=sw.breakEnd&&sw.breakEnd>now;const tk=swTask();const lbl=sw.running?'Pause':((sw.focusLeft>0||sw.elapsed>0)?'Resume':'Start');
const reset='<button class="btn-ghost btn-small" onclick="toggleStopwatch(\'reset\')" title="Stops the timer and clears it. The time stays in today’s total.">Reset</button>';
return '<span class="sw-time" id="swTime" role="timer" aria-label="Study timer">'+d.text+'</span><button class="btn btn-small" id="swStart" onclick="toggleStopwatch(\'start\')">'+lbl+'</button><button class="btn-ghost btn-small" onclick="toggleStopwatch(\'break\')" title="Pause the timer and take a 5-minute break" aria-label="'+(onBreak?'End break':'Take a break')+'">'+(onBreak?'End break':'Break')+'</button>'+(topicFirst()?'':reset)+''+(onBreak?'<span class="timer-state">Break <b id="swBreak">'+fmtBreak(sw.breakEnd-now)+'</b></span>':'')+(sw.focusKind?'<span class="timer-state">'+(sw.focusKind==='pomodoro'?'Pomodoro '+((sw.pomCount||0)+1):'10-minute start')+'</span>':'')+'<details class="tmenu"><summary aria-label="More, timer options">More</summary><div class="menu">'+(topicFirst()?reset:'')+'<button class="btn-ghost btn-small" onclick="toggleStopwatch(\'pom\')">Pomodoro (25 min focus)</button><button class="btn-ghost btn-small" onclick="toggleStopwatch(\'quick\')">10-minute quick start</button><div class="small">Logged today: <span id="swLogged">'+fmtLogged(sw.loggedToday+Math.floor(d.el/1000))+'</span></div>'+(tk?'<div class="small">Timing: '+esc(blockTitle(tk.a))+'</div>':'<div class="small">Not tied to a topic. Start the timer from a topic page to log time against it.</div>')+'</div></details>'}
/* Flag easyStart: Today also shows the timer while there is time on it or a break or countdown is going, so a running timer is never out of sight. */
function timerOnToday(){const w=state.stopwatch;return flag('easyStart')&&!!(w.running||w.elapsed>0||w.focusLeft>0||w.focusEnd>Date.now()||w.breakEnd>Date.now())}
function renderTimer(){const el=document.getElementById('timer');if(!el)return;const open=el.querySelector('details.tmenu');const wasOpen=open&&open.open;const ae=document.activeElement;const inTimer=ae&&el.contains(ae)&&ae.id==='swStart';el.innerHTML=hx(timerHTML());if(wasOpen){const m=el.querySelector('details.tmenu');if(m)m.open=true}if(inTimer){const b=document.getElementById('swStart');if(b)b.focus()}}
/* ===== topic containers ===== */
const SEC_NAMES={Watch:'Video',Practice:'Practice',Vocab:'Vocabulary',Review:'Review'};
function hueOf(t){return 'c'+(hashStr(String(t))%6)}
function firstDay(s,t){let f='9999';Object.keys(s.schedule||{}).forEach(d=>{if(d<f&&(s.schedule[d]||[]).some(a=>baseTopic(a)===t))f=d});return f}
function partText(a){return isCut(a)?'Part '+a.part+' of '+a.parts:''}
function secSummary(s,t,type,blocks){const a=blocks[0],p=partText(a);return (p?p+' · ':'')+secText(s,t,type,a)}
function secText(s,t,type,a){if(type==='Watch'){const v=a.video;return v?esc(v.title)+' <span class="small">'+esc(v.channel)+'</span>':'Find a video for this topic'}
if(type==='Practice'){const n=blockQs(a,s).length;const sc=Object.keys(a.correct||{}).length;if(n&&questionVersion(a)>2)return n+'-question mini test'+(a.started?' · '+sc+' right':'');return n?n+' questions'+(a.started?' · '+sc+' correct':''):'Self-check'}
if(type==='Vocab'){const n=vocabCards(s,t).length;return n?n+' term'+(n===1?'':'s')+' to learn':'Add the terms your course uses'}
return flag('noteSide')?'Key points and a short quiz':'Key points, notes and a short quiz'}
function topicCardHTML(s,t,o){o=o||{};const blocks=o.blocks||[].concat.apply([],Object.values(topicBlocks(s,t)).map(l=>l.map(x=>x.a)));const sp=o.blocks?splitPos(s,t,blocks):null;const done=sp?dayDone(s,t,blocks):topicDone(s,t);const est=dayMinutes(blocks);const m=peekMeta(s,t),info=infoFor(t,s);const mod=m.module||(info&&info.module)||'';const showCheck=!!sp||o.check!==false;const key=s.id+'|'+t;const LD=flag('listDay')&&!!o.blocks,SD=flag('simpleDay')&&!LD&&!!o.blocks;
let h='<article class="tc '+hueOf(t)+(done?' is-done':'')+'" data-sid="'+esc(s.id)+'" data-topic="'+esc(t)+'" aria-label="'+esc(s.name+': '+t)+'"><div class="tc-h">'+(showCheck?'<input type="checkbox" class="tc-chk" '+(done?'checked':'')+(MAS&&(!sp||sp.n===sp.of)?MAS.chkAttr(s,t,done):'')+(sp?' onclick="toggleTopicDay(\''+s.id+'\',\''+jsq(t)+'\',\''+sp.d+'\')" aria-label="Day '+sp.n+' of '+sp.of+' done: ':' onclick="toggleTopic(\''+s.id+'\',\''+jsq(t)+'\')" aria-label="Topic completed: ')+esc(t)+'">':'<span class="tc-chk"></span>')+'<div class="grow"><button class="tlink tc-name" onclick="openTopic(\''+s.id+'\',\''+jsq(t)+'\')">'+tn(t)+'</button><div class="small">'+(o.showSubject?esc(s.name):'')+(o.showSubject&&mod?' › ':'')+esc(mod)+((o.showSubject||mod)?' · ':'')+'<span title="An estimate, not a fixed length">'+(SD?'':'Estimated ')+fmtMin(est)+'</span>'+(sp?' · <b class="tc-day">Day '+sp.n+' of '+sp.of+'</b>':'')+(done?' · <b>'+(sp&&!topicDone(s,t)?'Day done':'Completed')+'</b>':'')+(MAS&&!(sp&&sp.n<sp.of&&!MAS.locked(s,t))?MAS.cardNote(s,t,done):'')+(!showCheck?' · continued, tick the topic on '+shortDate(firstDay(s,t))+'':'')+'</div></div>'+(SD?'<button class="btn btn-small tc-start" onclick="openTopic(\''+s.id+'\',\''+jsq(t)+'\',\''+((['Watch','Practice','Vocab','Review'].find(ty=>blocks.some(a=>a.type===ty&&!a.done)))||'Watch')+'\')">'+(done?'Open':'Start')+'</button><button class="btn-ghost btn-small tc-more" aria-expanded="'+(sdOpen.has(key)?'true':'false')+'" onclick="toggleSteps(\''+s.id+'\',\''+jsq(t)+'\')">'+(sdOpen.has(key)?'Hide steps':'Steps')+'</button>':'')+(o.move&&(!SD||sdOpen.has(key))?'<button class="btn-ghost btn-small" onclick="showMove(\''+s.id+'\',\''+jsq(t)+'\')">'+(movingId===key?'Cancel':'Move')+'</button>':'')+'</div>';
if(movingId===key)h+='<div class="flex mt"><input type="date" id="mvDate" value="'+todayISO()+'" aria-label="Move this topic to" style="width:auto"><button class="btn btn-small" onclick="doMove()">Move topic</button></div>';
let ldGo=LD&&o.gold;if(!SD||sdOpen.has(key))['Watch','Practice','Vocab','Review'].forEach(type=>{const b=blocks.filter(a=>a.type===type);if(!b.length)return;const goHere=LD;h+='<button class="act a-'+type+'" onclick="openTopic(\''+s.id+'\',\''+jsq(t)+'\',\''+type+'\')"><span class="chip">'+SEC_NAMES[type]+'</span><span class="act-t">'+secSummary(s,t,type,b)+'</span><span class="est">'+(b.every(x=>x.done)?'✓ ':'')+'~'+fmtMin(dayMinutes(b))+'</span>'+(goHere?'<span class="ld-go'+(b.every(x=>x.done)?' ld-open':'')+'">'+(b.every(x=>x.done)?'Open':'Start')+'</span>':'')+'</button>'});
return h+'</article>'}
const sdOpen=new Set(),rcOpen=new Set(),dayShut=new Set();
function toggleDayShut(sid,d){const k=sid+'|'+d;dayShut.has(k)?dayShut.delete(k):dayShut.add(k);render()}
function toggleSteps(sid,t){const k=sid+'|'+t;sdOpen.has(k)?sdOpen.delete(k):sdOpen.add(k);render()}
function toggleRecallBox(sid,d){const k=sid+'|'+d;rcOpen.has(k)?rcOpen.delete(k):rcOpen.add(k);render()}
function topicsOnDay(s,d){const g=new Map();((s.schedule&&s.schedule[d])||[]).forEach(a=>{const t=baseTopic(a);if(!g.has(t))g.set(t,[]);g.get(t).push(a)});return[...g.entries()].map(([t,blocks])=>({t,blocks}))}
/* ===== spaced recall: topics from earlier days come back (computed, nothing extra is scheduled or stored except ticks) ===== */
const RECALL_GAPS=[1,3,7,14,30],RECALL_WEAK_GAPS=[1,2,4,8,16,30],RECALL_MAX=3,RECALL_MIN=5;
/* Which days after a topic's first day it comes back. Topics with missed questions come back sooner and more often. With an end date,
   a review only happens if its gap is at most 40% of the time left until then (so a 10-day plan reviews at 1 and 3 days, not 14 or 30). */
function recallGaps(s,t,f){const weak=!!(peekMeta(s,t).missed&&Object.keys(peekMeta(s,t).missed).length);let g=weak?RECALL_WEAK_GAPS:RECALL_GAPS;const e=s.endDate;if(/^\d{4}-\d{2}-\d{2}$/.test(e||'')&&e>f){const lim=Math.max(1,Math.floor(studyGap(s,f,e)*0.4));g=g.filter(x=>x<=lim)}return g}
function daysBetween(a,b){return Math.round((Date.parse(b+'T12:00:00Z')-Date.parse(a+'T12:00:00Z'))/86400000)}
function recallFor(s,d){const t0=todayISO();const on=new Set(topicsOnDay(s,d).map(x=>x.t));const out=[];(s.topics||[]).forEach(t=>{if(on.has(t))return;const f=firstDay(s,t);if(f>='9999'||f>=d)return;if(!studyDay(s,d))return;const gap=studyGap(s,f,d);if(recallGaps(s,t,f).indexOf(gap)<0)return;
if(f<t0){const o=topicBlocks(s,t);if(![].concat(o.Watch,o.Practice,o.Vocab,o.Review).some(x=>x.a.done))return}
const m=peekMeta(s,t);out.push({t,from:f,gap,missed:m.missed?Object.keys(m.missed).length:0,done:!!(s.recall&&s.recall[t+'|'+d])})});
return out.sort((p,q)=>(q.missed>0)-(p.missed>0)||p.gap-q.gap).slice(0,RECALL_MAX)}
function recallHTML(s,d,showName){const r=recallFor(s,d);if(!r.length)return '';const left=r.filter(x=>!x.done).length;
if((flag('simpleDay')||flag('listDay'))&&!rcOpen.has(s.id+'|'+d))return '<div class="notice recall recall-sum"><button class="tlink" aria-expanded="false" onclick="toggleRecallBox(\''+s.id+'\',\''+d+'\')"><b>Quick review: '+r.length+' topic'+(r.length===1?'':'s')+(left?', about '+fmtMin(left*RECALL_MIN):', done')+'</b> <span class="small">'+(showName?esc(s.name)+' · ':'')+'tap to open</span></button></div>';
return '<div class="notice recall" role="region" aria-label="Bring back from earlier days"><div class="flex space"><b>Bring back from earlier days</b><span class="small">'+(left?'about '+fmtMin(left*RECALL_MIN)+' · '+(showName?esc(s.name)+' · ':'')+'not counted in the day total':'All done')+'</span></div>'+r.map(x=>'<div class="trow"><input type="checkbox" '+(x.done?'checked':'')+' onclick="toggleRecall(\''+s.id+'\',\''+jsq(x.t)+'\',\''+d+'\')" aria-label="Recalled: '+esc(x.t)+'"><span class="grow"><button class="tlink" onclick="openTopic(\''+s.id+'\',\''+jsq(x.t)+'\',\'Review\')">'+tn(x.t)+'</button> <span class="small">from '+shortDate(x.from)+(x.missed?' · '+x.missed+' missed question'+(x.missed===1?'':'s'):'')+'</span></span></div>').join('')+'<div class="small">Try to remember it first, then open it to check your notes and key points.</div></div>'}
function toggleRecall(sid,t,d){const s=state.subjects.find(x=>x.id===sid);if(!s)return;if(refusePaused(s)){render();return}s.recall=s.recall||{};const k=t+'|'+d;if(s.recall[k])delete s.recall[k];else s.recall[k]=1;save();render()}
/* ===== checkpoints (flag `reviewStops`): a short graded review after about every 3 study days, between the days it covers and the next ones. Replaces the daily "Bring back" box.
   Which topics a checkpoint covers is computed from the schedule. Saved per topic, all optional: topicMeta[t].cpOk (score that passed, or 'parent' / 'self'), cpAt (day), cpBest, cpN (tries).
   It holds back the next topics only while the Mastery lock is on. */
const CP_DAYS=3,CP_TOPICS=8,CP_PASS=75;
let cpRun=null;var cpCache=new Map();/* var: save() can run while the page is still loading */
function cpOn(){return flag('reviewStops')}
function cpPassPct(){return MAS&&MAS.active()&&MAS.checkPct?MAS.checkPct():CP_PASS}
function cpModule(s,t){return t==null?'':peekMeta(s,t).module||''}
/* A topic belongs to the last day it is studied on. A group closes after 3 study days, after 8 topics, or where a module of two or more topics ends (from 2 days on). One leftover topic joins the group before it.
   A group that was passed, or that became due while the Mastery lock is on, is kept as it was (topicMeta[t].cpG, the name of its first topic), so moving topics afterwards cannot dissolve it. */
function cpGroups(s){const hit=cpCache.get(s.id);if(hit&&hit.s===s)return hit.g;
  const mine=new Set(s.topics||[]),days=new Map(),kept=new Map();
  Object.keys(s.schedule||{}).sort().forEach(d=>topicsOnDay(s,d).forEach(x=>{if(!mine.has(x.t))return;const e=days.get(x.t);if(e)e.last=d;else days.set(x.t,{first:d,last:d})}));
  (s.topics||[]).forEach(t=>{const k=peekMeta(s,t).cpG;if(typeof k==='string'&&days.has(t)){if(!kept.has(k))kept.set(k,[]);kept.get(k).push(t)}});
  const fixed=new Set([...kept.values()].flat()),g=[...kept.values()].map(ts=>({topics:ts,from:ts.map(t=>days.get(t).first).sort()[0],to:ts.map(t=>days.get(t).last).sort().pop()}));
  const on=new Map();Object.keys(s.schedule||{}).sort().forEach(d=>topicsOnDay(s,d).forEach(x=>{if(!mine.has(x.t)||fixed.has(x.t))return;if(!on.has(d))on.set(d,[]);if(days.get(x.t).last===d)on.get(d).push(x.t)}));
  const list=[...on.keys()],fresh=[];let cur=[],from='',n=0;const close=to=>{fresh.push({topics:cur,from,to});cur=[];from='';n=0};
  list.forEach((d,i)=>{const nd=list.slice(i+1).find(x=>on.get(x).length);from=from||d;n++;
    on.get(d).forEach((t,k,ts)=>{cur.push(t);if(cur.length>=CP_TOPICS&&k<ts.length-1){close(d);from=d;n=1}});
    if(!nd||cur.length<2)return;const m=cpModule(s,cur[cur.length-1]),ends=on.get(d).length&&n>1&&m&&m===cpModule(s,cur[cur.length-2])&&m!==cpModule(s,on.get(nd)[0]);if(n>=CP_DAYS||cur.length>=CP_TOPICS||ends)close(d)});
  const end=cur.length?days.get(cur[cur.length-1]).last:'';
  if(cur.length>1)close(end);else if(cur.length&&fresh.length){const p=fresh[fresh.length-1];p.topics=p.topics.concat(cur);p.to=end}
  const all=g.concat(fresh).sort((p,q)=>p.to<q.to?-1:p.to>q.to?1:0);cpCache.set(s.id,{s,g:all});return all}
/* Runs in save(): with the lock on, a checkpoint that is due stays exactly as it is. */
function cpMark(){if(!cpOn()||!(MAS&&MAS.active()))return;state.subjects.forEach(s=>{if(planPaused(s))return;cpGroups(s).forEach(g=>{if(peekMeta(s,g.topics[0]).cpG==null&&cpReady(s,g)&&!cpPassed(s,g)&&cpCount(s,g))cpHold(s,g.topics)})})}
function cpHold(s,ts){ts.forEach(t=>{metaOf(s,t).cpG=ts[0]})}
function cpLeft(s,g){return g.topics.filter(t=>!peekMeta(s,t).cpOk)}
function cpPassed(s,g){return !cpLeft(s,g).length}
function cpReady(s,g){return g.topics.every(t=>topicDone(s,t))}
function cpSet(s,ts){return Math.max(0,...ts.map(t=>Number(peekMeta(s,t).cpN)||0))}
/* 10 to about 20 questions, the same number for each topic, mixed. Same topics and try number: same questions. Topics without built-in questions get none; nothing is made up. */
function cpQuestions(s,ts,set){const each=Math.ceil(Math.min(20,Math.max(10,ts.length*4))/Math.max(1,ts.length)),seen=new Set(),out=[];
  ts.forEach(t=>{const all=questionsFor({id:'check',topic:t,practiceSet:1000+set,level:topicLevel(s,t)},s).filter(q=>!seen.has(q.q)),k=Math.min(each,all.length);
    for(let i=0;i<k;i++){const q=all[Math.floor(i*all.length/k)];seen.add(q.q);out.push({...q,t})}});
  return shuffled(out,rng('check|'+s.id+'|'+ts.join('|')+'|'+set))}
function cpCount(s,g){const ts=cpLeft(s,g),k=ts.join('|')+'|'+cpSet(s,ts);if(g.ck!==k){g.ck=k;g.cn=cpQuestions(s,ts,cpSet(s,ts)).length}return g.cn}
function cpMinutes(n){return Math.max(5,Math.ceil(n*1.25/5)*5)}
function listText(a){return a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a[a.length-1]}
function cpNames(ts){return listText(ts.length>3?ts.slice(0,2).concat((ts.length-2)+' more'):ts)}
/* Mastery lock: the reason topic t waits for a checkpoint, or ''. Decided by the order of the plan, not by dates: the nearest checkpoint whose topics all come before t. So nothing can wait for itself,
   moving a topic to another day changes nothing, and an older plan never has to catch up. A checkpoint without questions never holds anyone back.
   One that is due can always be opened, so there its first topic decides: removing a topic and adding it again at the end of the plan does not get around it. */
function cpLock(s,t){if(!cpOn())return '';const at=new Map((s.topics||[]).map((x,i)=>[x,i])),me=at.get(t);let near=null,best=-1;
  cpGroups(s).forEach(g=>{const ix=g.topics.map(x=>at.get(x)),e=!g.topics.includes(t)&&peekMeta(s,g.topics[0]).cpG!=null&&cpReady(s,g)?Math.min(...ix):Math.max(...ix);if(e<me&&e>best){best=e;near=g}});
  return !near||cpPassed(s,near)||!cpCount(s,near)?'':'Locked: pass the checkpoint on '+cpNames(near.topics)+' first.'}
function cpRow(s,g,showName){const left=cpLeft(s,g),ok=!left.length,n=ok?0:cpCount(s,g),lock=!!(MAS&&MAS.active()),wait=lock&&!cpReady(s,g),scores=g.topics.map(t=>peekMeta(s,t).cpOk).filter(x=>typeof x==='number'),best=Math.max(0,...left.map(t=>Number(peekMeta(s,t).cpBest)||0));
  const span=g.from===g.to?shortDate(g.to):shortDate(g.from)+' to '+shortDate(g.to);
  const meta=ok?(scores.length?'Passed with '+Math.min(...scores)+'%':g.topics.some(t=>peekMeta(s,t).cpOk==='parent')?'Approved by a parent':'Reviewed'):(n?n+' question'+(n===1?'':'s')+' · about '+fmtMin(cpMinutes(n))+' · '+cpPassPct()+'% to pass':'Self-check, no built-in questions')+(best?' · best so far '+best+'%':'')+(lock&&n?' · <span class="ml-chip">🔒 '+(wait?'Opens when these topics are checked off':'Needed to open the next topics')+'</span>':'');
  return '<div class="cp-stop'+(ok?' is-done':'')+'" role="group" aria-label="Checkpoint, '+esc(span)+'" data-cp="'+esc(g.topics[0])+'"><div class="grow"><b class="cp-t">'+(ok?'✓ ':'')+'Checkpoint</b> <span class="small">'+(showName?esc(s.name)+' · ':'')+'reviews '+esc(span)+'</span><div class="cp-names">'+g.topics.map(t=>tn(t)).join(', ')+'</div><div class="small">'+meta+'</div></div>'
    +(ok||wait?'':'<button class="btn btn-small cp-go" onclick="openCheck(\''+s.id+'\',\''+jsq(g.topics[0])+'\')">'+(best?'Try again':'Start')+'</button>')+'</div>'}
/* Dashboard: the checkpoint after the day shown and, on Today, the latest one that is ready and still open. */
function cpDayHTML(s,d,showName){const all=cpGroups(s),list=all.filter(g=>g.to===d);if(d===todayISO()){const p=all.filter(g=>!cpPassed(s,g)&&cpReady(s,g)).pop();if(p&&!list.includes(p))list.unshift(p)}return list.map(g=>cpRow(s,g,showName)).join('')}
/* Unfinished answers wait on this device (this tab on a shared computer) until the checkpoint is finished. */
const CP_KEEP='studyHallDemo_checkpoint';
function cpSig(r){return [STORE_KEY,r.sid,hashStr(JSON.stringify(r.qs.map(q=>[q.q,q.ans])))].join('|')}
function cpKeep(){try{if(cpRun&&!cpRun.res&&Object.keys(cpRun.ans).length)noteStore().setItem(CP_KEEP,JSON.stringify({sig:cpSig(cpRun),ans:cpRun.ans}));else noteStore().removeItem(CP_KEEP)}catch(e){}}
function openCheck(sid,t){const s=planById(sid);if(!s||refusePaused(s))return;const g=cpGroups(s).find(x=>x.topics.includes(t));if(!g||cpPassed(s,g))return;
  if(MAS&&MAS.active()&&!cpReady(s,g)){toast('Check off '+cpNames(g.topics.filter(x=>!topicDone(s,x)))+' first.',4200);return}
  const ts=cpLeft(s,g);cpRun={sid,first:g.topics[0],topics:ts,from:g.from,to:g.to,qs:cpQuestions(s,ts,cpSet(s,ts)),ans:{},res:null};
  try{const k=JSON.parse(noteStore().getItem(CP_KEEP)||'null');if(k&&k.sig===cpSig(cpRun)&&k.ans&&typeof k.ans==='object')cpRun.ans=k.ans}catch(e){}
  state.currentSubjectId=sid;state.view='check';render();cpFocus()}
function cpFocus(){window.scrollTo(0,0);const h=document.getElementById('cpH');if(h)h.focus({preventScroll:true})}
function cpAnswer(i,v){if(!cpRun||cpRun.res)return;v=String(v);if(v.trim())cpRun.ans[i]=v;else delete cpRun.ans[i];cpKeep();const c=document.getElementById('cpLeft');if(c)c.textContent=cpLeftText()}
function cpLeftText(){const n=cpRun.qs.length,k=cpRun.qs.filter((_,i)=>cpRun.ans[i]!=null).length;return k+' of '+n+' answered'}
function cpBack(){const s=cpRun&&planById(cpRun.sid),d=cpRun&&cpRun.to,t=cpRun&&cpRun.first;if(!s){go('dashboard');return}openSubject(s.id);const e=[...document.querySelectorAll('.cp-stop')].find(x=>x.getAttribute('data-cp')===t);if(e){jumpOnRender=false;e.scrollIntoView({block:'center'})}else if(d)gotoDay(d)}
function cpGive(s,ts,v){const g=cpGroups(s).find(x=>x.topics.includes(ts[0]));if(g)cpHold(s,g.topics);ts.forEach(t=>{if((s.topics||[]).includes(t)){const m=metaOf(s,t);m.cpOk=v;m.cpAt=todayISO()}})}
function cpSubmit(){const r=cpRun,s=r&&planById(r.sid);if(!s||r.res||!r.qs.length||refusePaused(s))return;const open=r.qs.findIndex((_,i)=>r.ans[i]==null);
  if(r.topics.every(t=>!(s.topics||[]).includes(t)||peekMeta(s,t).cpOk)){toast('This checkpoint is already passed.');cpRun=null;cpKeep();openSubject(s.id);return}
  const undone=MAS&&MAS.active()?r.topics.filter(t=>(s.topics||[]).includes(t)&&!topicDone(s,t)):[];if(undone.length){toast('Check off '+cpNames(undone)+' first.',4200);return}
  if(open>=0){toast('Answer every question first. Question '+(open+1)+' is still open.',3500);const el=document.querySelector('#cpq-'+open+' input');if(el)el.focus();return}
  const right=r.qs.map((q,i)=>q.kind==='mc'?Number(r.ans[i])===q.ans:sameAnswer(r.ans[i],q)),pct=Math.floor(right.filter(Boolean).length/right.length*100),pass=pct>=cpPassPct();
  r.res={right,pct,pass,need:cpPassPct()};bump('q',right.length);
  r.topics.forEach(t=>{if(!(s.topics||[]).includes(t))return;const m=metaOf(s,t);m.cpN=(Number(m.cpN)||0)+1;if(pct>(Number(m.cpBest)||0))m.cpBest=pct});if(pass)cpGive(s,r.topics,pct);
  r.qs.forEach((q,i)=>{if((s.topics||[]).includes(q.t))right[i]?noteHit(s,q.t,q):noteMiss(s,q.t,q)});save();cpKeep();render();cpFocus()}
function cpSelf(){const r=cpRun,s=r&&planById(r.sid);if(!s||r.qs.length||refusePaused(s))return;cpGive(s,r.topics,'self');save();cpBack();toast('Checkpoint done')}
function cpParent(){const r=cpRun,s0=r&&planById(r.sid);if(!s0||!(MAS&&MAS.active())||refusePaused(s0))return;MAS.askPin('Parent approval for this checkpoint. Enter the PIN.',()=>{const s=planById(r.sid);if(!s||refusePaused(s))return;cpGive(s,r.topics,'parent');save();cpRun=null;cpKeep();openSubject(s.id);toast('Approved. The next topics are open.')})}
function cpQ(q,i,r){const res=r.res,ok=res&&res.right[i],a=r.ans[i];
  return '<div class="q mq'+(res?' mq-'+(ok?'right':'wrong'):'')+'" id="cpq-'+i+'"><div class="flex space"><span class="small">'+tn(q.t)+'</span>'+(res?'<span class="mq-mark">'+(ok?'✓ Right':'✗ Wrong')+'</span>':'')+'</div><b>'+(i+1)+'. '+mathHTML(tidyQ(q.q))+'</b>'
    +(q.kind==='mc'?'<fieldset class="opts"'+(res?' disabled':'')+'><legend class="sr">Choices for question '+(i+1)+'</legend>'+q.opts.map((x,k)=>'<label'+(res&&k===q.ans?' class="mq-key"':'')+'><input type="radio" name="cp-'+i+'" value="'+k+'"'+(a!=null&&Number(a)===k?' checked':'')+' onchange="cpAnswer('+i+',this.value)"> '+String.fromCharCode(65+k)+'. '+mathHTML(x)+'</label>').join('')+'</fieldset>'
      :res?'<div class="small mt">Your answer: '+esc(a)+'</div>':'<div class="mq-type"><input id="cpa-'+i+'" value="'+esc(a==null?'':a)+'" autocomplete="off" autocapitalize="off" placeholder="Type your answer" aria-label="Answer to question '+(i+1)+'" oninput="cpAnswer('+i+',this.value)"></div>')
    +(res?'<div class="small fb mt">'+mathHTML((ok?'Correct.':'The answer is '+ansText(q)+(/[.!?]$/.test(ansText(q))?'':'.'))+(q.why?' '+q.why:''))+'</div>':'')+'</div>'}
function renderCheck(){const r=cpRun,s=r&&planById(r.sid);if(!s||!cpOn())return '<button class="btn-ghost btn-small" onclick="go(\'dashboard\')">&lsaquo; Dashboard</button><div class="empty mt"><b>This checkpoint is not open</b><div class="small">Open it again from your schedule.</div></div>';
  const res=r.res,n=r.qs.length,lock=MAS&&MAS.active(),none=r.topics.filter(t=>!r.qs.some(q=>q.t===t)),span=r.from===r.to?shortDate(r.to):shortDate(r.from)+' to '+shortDate(r.to),pin=lock&&n&&!(res&&res.pass)?'<button class="btn-ghost btn-small" onclick="cpParent()">Parent: approve with PIN</button>':'';
  let h='<button class="btn-ghost btn-small" onclick="cpBack()">&lsaquo; '+esc(s.name)+'</button><div class="cp-page"><h1 id="cpH" tabindex="-1">'+(res?(res.pass?'Checkpoint passed':'Not there yet'):'Checkpoint')+'</h1>';
  if(res){const by=r.topics.filter(t=>!none.includes(t)).map(t=>{const ix=r.qs.map((q,i)=>q.t===t?i:-1).filter(i=>i>=0),k=ix.filter(i=>res.right[i]).length;return '<div class="trow flex space"><span class="grow">'+tn(t)+' <span class="small">'+k+' of '+ix.length+' right</span></span>'+(k<ix.length?'<button class="btn-ghost btn-small" onclick="openTopic(\''+s.id+'\',\''+jsq(t)+'\',\'Review\')" aria-label="Look again at '+esc(t)+'">Look again</button>':'<span class="small">✓</span>')+'</div>'}).join('');
    h+='<p class="lead" role="status">You got '+res.right.filter(Boolean).length+' of '+n+' right, '+res.pct+'%. '+(res.pass?'Nice work, you can move on.':'You need '+res.need+'%. '+(lock?'The next topics open when you pass.':'You can try again, or carry on with your plan.'))+'</p>'+by
      +'<div class="flex mt">'+(res.pass?'<button class="btn" onclick="cpBack()">Back to my plan</button>':'<button class="btn" onclick="openCheck(\''+s.id+'\',\''+jsq(r.topics[0])+'\')">Try again</button><button class="btn-ghost" onclick="cpBack()">Back to my plan</button>'+pin)+'</div><h2>Your answers</h2>'}
  else h+='<p class="lead">A review of '+esc(span)+': '+r.topics.map(t=>tn(t)).join(', ')+'.</p><div class="small">'+(n?n+' question'+(n===1?'':'s')+', about '+fmtMin(cpMinutes(n))+'. You need '+cpPassPct()+'% to pass. The answers show when you finish.':'There are no built-in questions for these topics, and StudyMeadow does not make them up. Use this self-check with your notes.')+'</div>';
  if(!res&&none.length)h+=n?'<div class="small mt">No built-in questions for '+none.map(t=>tn(t)).join(', ')+'. Go over your notes for '+(none.length>1?'these':'this one')+'.</div>':'<ul class="chk"><li>Explain each topic in your own words without looking.</li><li>Write one example for each and solve it.</li><li>Look up the part you were least sure about.</li></ul><button class="btn mt" onclick="cpSelf()">I reviewed these</button>';
  if(n)h+='<div class="qblock mini">'+r.qs.map((q,i)=>cpQ(q,i,r)).join('')+'</div>';
  if(n&&!res)h+='<div class="flex mt"><button class="btn" onclick="cpSubmit()">Finish checkpoint</button><span class="small" id="cpLeft" role="status">'+cpLeftText()+'</span>'+pin+'</div>';
  return h+'</div>'}
/* "I have N minutes" (flag `timeBox`, off until Kyle approves screenshots): suggests which of today's unfinished topics fit the time, in plan order, from estimated (not actual) minutes. Nothing is stored. */
let timeBoxMin=0;
function setTimeBox(m){timeBoxMin=timeBoxMin===Number(m)?0:Number(m);render()}
function timeBoxPick(list,budget){const open=list.filter(x=>!topicDone(x.s,x.t)).map(x=>({s:x.s,t:x.t,m:dayMinutes((x.blocks||[]).filter(a=>!a.done))})).filter(x=>x.m>0);const fit=[];let left=budget;open.forEach(x=>{if(x.m<=left){fit.push(x);left-=x.m}});return {fit,open,used:budget-left}}
function timeBoxHTML(list){if(!flag('timeBox'))return '';const open=list.filter(x=>!topicDone(x.s,x.t));if(!open.length)return '';let h='<div class="group" aria-label="Short on time"><b>Short on time?</b><div class="flex mt" role="group" aria-label="How many minutes do you have">'+[15,30,60].map(m=>'<button class="'+(timeBoxMin===m?'btn':'btn-ghost')+' btn-small" aria-pressed="'+(timeBoxMin===m)+'" onclick="setTimeBox(\''+m+'\')">I have '+m+' min</button>').join('')+'</div>';if(timeBoxMin){const r=timeBoxPick(list,timeBoxMin);if(r.fit.length)h+='<div class="small mt" role="status">These fit in about '+timeBoxMin+' min (estimated '+fmtMin(r.used)+'): '+r.fit.map(x=>'<button class="tlink" onclick="openInSchedule(\''+x.s.id+'\',\''+jsq(x.t)+'\')">'+esc(x.t)+'</button> (about '+fmtMin(x.m)+')').join(', ')+'.</div>';else if(r.open.length){const x=r.open[0];h+='<div class="small mt" role="status">Nothing fits fully. Start <button class="tlink" onclick="openInSchedule(\''+x.s.id+'\',\''+jsq(x.t)+'\')">'+esc(x.t)+'</button> (about '+fmtMin(x.m)+') and do part of it.</div>'}}return h+'</div>'}
function dayTopics(iso){const out=[];activePlans().forEach(s=>topicsOnDay(s,iso).forEach(x=>out.push({s,t:x.t,blocks:x.blocks})));return out.sort((p,q)=>endKey(p.s)<endKey(q.s)?-1:endKey(p.s)>endKey(q.s)?1:0)}
function topicRowHTML(s,t,primary,blocks){
const sp=splitPos(s,t,blocks),done=dayDone(s,t,blocks),md=meadowOn(),mins=sp?dayMinutes(blocks):topicEst(s,t);
if(topicFirst()){
  const plan='<span class="subj">'+esc(s.name)+'</span>';
  const estimate='<span class="est">'+(sp?'Day '+sp.n+' of '+sp.of+' · ':'')+(done?(topicDone(s,t)?'Completed':'Day done'):'About '+fmtMin(mins))+'</span>';
  return '<div class="trow2'+(done?' is-done':'')+'"><div class="grow">'
    +'<button class="tlink" onclick="openInSchedule(\''+s.id+'\',\''+jsq(t)+'\')">'+plan+'<strong>'+tn(t)+'</strong>'+estimate+'</button></div>'
    +(done?'':'<button class="btn btn-small" onclick="startTopicTimer(\''+s.id+'\',\''+jsq(t)+'\')" aria-label="Start timer for '+tn(t)+'">'+(md?meadowIcon('play'):'')+'Start</button>')+'</div>';
}
return '<div class="trow2'+(done?' is-done':'')+'"><div class="grow"><button class="tlink" onclick="openInSchedule(\''+s.id+'\',\''+jsq(t)+'\')"><span class="subj">'+esc(s.name)+'</span>'+(md?' ':' — ')+tn(t)+'</button>'+(sp?' <span class="small">· day '+sp.n+' of '+sp.of+'</span>':'')+(done?' <span class="small">· '+(topicDone(s,t)?'completed':'day done')+'</span>':'')+'</div><span class="est" title="Estimated time for '+(sp?'this day':'the whole topic')+'">~'+fmtMin(mins)+'</span>'+(done?'':'<button class="btn btn-small'+(md&&!primary?' md-secondary':'')+'" onclick="startTopicTimer(\''+s.id+'\',\''+jsq(t)+'\')" aria-label="Start timer for '+tn(t)+'">'+(md?meadowIcon('play'):'')+'Start</button>')+'</div>'}
/* Today-screen Start: opens the topic and starts the one existing timer for it (no second timer). If a timer is already running it moves to this topic (an untied timer is tied to it); the old topic keeps the time it earned. */
function startTopicTimer(sid,t){if(refusePaused(planById(sid)))return;if(MAS){const s0=state.subjects.find(x=>x.id===sid);if(s0&&MAS.locked(s0,t)){toast(MAS.locked(s0,t),4200);return}}openTopic(sid,t);const sw=state.stopwatch;if(!sw.running)toggleStopwatch('start');else{const tk=taskForView();if(tk&&(!sw.task||tk.aid!==sw.task.aid||tk.sid!==sw.task.sid)){toggleStopwatch('start');toggleStopwatch('start')}}}
/* The next day with something left to do: topics finished early are not "up next". */
function nextDayAfter(iso,subs){let best=null;subs.forEach(s=>Object.keys(s.schedule||{}).forEach(d=>{if(d>iso&&(!best||d<best)&&topicsOnDay(s,d).some(x=>!dayDone(s,x.t,x.blocks)))best=d}));return best}
function upNextHTML(subs,showSubject){const d=nextDayAfter(todayISO()>selectedDayISO&&subs.length===1?todayISO():selectedDayISO,subs);if(!d)return '';const items=[];subs.forEach(s=>topicsOnDay(s,d).forEach(x=>{if(!dayDone(s,x.t,x.blocks))items.push({s,t:x.t})}));if(!items.length)return '';return '<div class="group"><b>Up next · '+fmtDate(d)+'</b><ul class="upnext">'+items.map(x=>'<li><button class="tlink" onclick="openTopic(\''+x.s.id+'\',\''+jsq(x.t)+'\')">'+tn(x.t)+'</button>'+(showSubject?' <span class="small">'+esc(x.s.name)+'</span>':'')+'</li>').join('')+'</ul></div>'}
/* New welcome page (flag `welcome2`, off until Kyle approves screenshots). Static markup only: no data read or stored; buttons call the same goAdd/addSamplePlan as the old screen. */
// Meadow uses the existing default theme. The quieter working background can be disabled independently.
function meadowOn(){return document.documentElement.classList.contains('meadow')}
function meadowIcon(key){
  const paths={
    navDash:'M3 10 12 3l9 7v10H3ZM9 20v-7h6v7',
    navFlash:'M3 6l14-3 1 3M6 9h15v12H6ZM10 13h7M10 17h4',
    navProg:'M3 21h18M6 17v-5m6 5V8m6 9V3',
    navSet:'M4 7h8m4 0h4M4 17h4m4 0h8M16 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M12 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
    arrow:'M4 12h16m-6-6 6 6-6 6',
    play:'M6 4l13 8-13 8Z',
    calendar:'M4 5h16v16H4ZM4 10h16M8 3v4m8-4v4M8 15l3 3 5-5',
    book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5Q16 3 12 6v14',
    check:'M5 12l4 4L19 6'
  };
  return '<svg class="md-icon md-'+key+'" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="'+paths[key]+'"/></svg>';
}
function meadowHeader(){
  const on=document.documentElement.classList.contains('meadow-pilot');
  // All preset palettes share the landscape. The illustrated welcome already has one.
  document.documentElement.classList.toggle('meadow-backdrop',
    on && flag('themes') && flag('meadowBackdrop') && !document.querySelector('#app .md-land'));
  const brand=document.querySelector('.brand');
  if(brand&&on&&!brand.querySelector('img'))brand.insertAdjacentHTML('afterbegin','<img width="36" height="36" alt="" src="icons/meadow-books.svg">');
  if(!on)brand?.querySelector('img')?.remove();
  for(const key of ['navDash','navFlash','navProg','navSet']){
    const el=document.getElementById(key);
    if(!el)continue;
    const prior=el.querySelector('.md-icon');
    if(!on&&prior)prior.remove();
    if(on&&!prior)el.insertAdjacentHTML('afterbegin',meadowIcon(key));
  }
}
function meadowScene(){
  // Keep the foreground at a fixed aspect ratio as the hills stretch across the screen.
  return `<div class="md-land" aria-hidden="true">
    <svg class="md-sky" viewBox="0 0 1080 165" preserveAspectRatio="xMaxYMin meet" focusable="false">
      <circle cx="962" cy="81" r="62" fill="#ffdb82"/><circle cx="962" cy="81" r="74" fill="#ffe7a7" opacity=".32"/>
      <g fill="white" opacity=".89">
        <path d="M369 65q2-17 24-17c9-37 58-41 73-9 17-8 37-2 41 14 17-1 25 5 27 12Z"/>
        <path d="M778 39q1-9 16-10c6-20 33-21 41-6q20-5 25 10 14 0 17 6Z"/>
      </g>
      <path d="M574 48q10-3 17 7 2-11 14-14m16 25q6-1 10 5 3-7 10-8" stroke="#4b7f79" stroke-width="3" stroke-linecap="round" fill="none"/>
    </svg>
    <svg class="md-fields" viewBox="0 0 1080 152" preserveAspectRatio="none" focusable="false">
      <defs>
        <g id="md-pine"><path fill="#714e31" d="M-3 6h6v-29h-6z"/><path fill="#277357" d="M0-78l-14 29h6l-12 20h7l-12 18h50L13-29h7L8-49h6Z"/><path fill="#164e3b" d="M0-78v67h25L13-29h7L8-49h6Z"/></g>
        <g id="md-oak"><path stroke="#735138" stroke-width="7" d="M0 5v-42"/><path fill="#468657" d="M-21-19a15 15 0 0 1-4-29 23 23 0 0 1 44-8 19 19 0 0 1 4 37Z"/><circle cx="-6" cy="-49" r="18" fill="#609d54"/></g>
        <g id="md-flower"><path stroke="#347441" stroke-width="2" d="M0 0q4-13 0-23M2-5l6-9M1-9l-7-5"/><path fill="#fffdf0" d="M0-26c-6-10-10 0-4 2-11 1-5 10 1 4-2 10 9 7 5 0 8 6 11-5 1-4 8-6-3-12-3-2Z"/><circle cy="-23" r="3" fill="#f9b73a"/></g>
      </defs>
      <path fill="#b5d9a7" d="M0 67Q99 10 251 60T536 66Q730 9 864 44T1080 27V152H0Z"/>
      <path fill="#89bd78" d="M0 44Q110 93 276 71T634 75Q850 131 1080 5V152H0Z"/>

      <path fill="#6da75d" d="M0 61Q250 24 482 89Q780 56 1080 93V152H0Z"/>
      <path fill="#9acc6d" d="M0 94Q250 51 584 92T1080 60V152H0Z"/>
      <path fill="#5a9b50" d="M0 90Q138 83 388 152H0ZM668 152Q944 90 1080 81V152Z"/>
      <path fill="#367e4e" d="M0 105Q74 137 221 152H0ZM879 152Q984 115 1080 104V152Z"/>
      <g transform="translate(105 74) scale(.72)"><use href="#md-oak"/><use href="#md-pine" x="-42" y="2"/></g>
      <g transform="translate(782 88) scale(.83)"><use href="#md-pine" x="-38" y="4"/><use href="#md-oak"/><use href="#md-pine" x="41" y="-8"/></g>
      ${[18,34,67,108,129,177,215,254,294,750,786,831,864,906].map((x,i)=>'<use href="#md-flower" transform="translate('+x+' '+(151-i*13%23)+') scale('+(0.55+i*7%9/12)+')"/>').join('')}
      <path fill="none" stroke="#ffe080" stroke-width="5" stroke-linecap="round" stroke-dasharray=".1 21" d="M717 134q103-14 195-24"/>
    </svg>
    <svg class="md-books" viewBox="0 0 160 110" focusable="false">
      <defs>
        <g id="md-volume">
          <path fill="currentColor" d="M8 16 49 0l102 5v18l-42 17L8 34C-2 33-2 18 8 16Z"/>
          <path fill="#133c37" opacity=".20" d="M8 16l101 6v18L8 34C-2 33-2 18 8 16Z"/>
          <path fill="#fff3ce" d="M109 25l40-16v12l-40 16q-4-5 0-12"/>
          <path fill="#e7d7aa" d="M108 32l38-14-38 16Z"/>
          <path fill="#fff6ce" opacity=".42" d="M18 17l4 .2q-6 9 0 17.6l-4-.2q-6-9 0-17.6m7 .5 2 .1q-6 9 0 17.6l-2-.1q-6-9 0-17.6"/>
        </g>
      </defs>
      <g class="md-stack">
        <ellipse cx="85" cy="99" rx="83" ry="10" fill="#1a583b" opacity=".58"/>
        <use href="#md-volume" x="10" y="61" color="#efaa48"/>
        <use href="#md-volume" x="4" y="43" color="#52a777"/>
        <use href="#md-volume" x="14" y="25" color="#5393bc"/>
        <use href="#md-volume" x="6" y="7" color="#e97a61"/>
        <path fill="#ffb48b" d="M41 18 57 12l55 3-16 6Z"/>
        <path fill="#ad4239" d="M126 34l11-4q5 15 1 36l-6-4-6 9q5-22 0-37Z"/>
      </g>
      <g class="md-grass">
        <path fill="#367e4e" d="M0 110V97q16 1 30 5l-9-15q14 5 18 14l2-21q7 8 6 21l13-12-4 12 43 5-4-15 13 11 7-18 1 15q16-11 44-14v25Z"/>
        <use href="#md-flower" transform="translate(18 105) rotate(-12) scale(1.25)"/>
        <path fill="#77b657" d="M4 110l-4-15 13 10 2-12 8 17Zm68 0-5-11 12 7 7-10-2 14Zm51 0-4-15 12 9 11-16-3 16 21-10v16Z"/>
      </g>
    </svg>
  </div>`;
}
function welcome2HTML(){const md=meadowOn();const ic=d=>'<svg class="w2-ic" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+'</svg>';const cards=[[ic('<path d="M4 5h16v14H4z"/><path d="M8 9h8M8 13h5"/>'),'Tell us what you’re learning','A class, a test, or any skill. Type your topics or add a file or link.'],[ic('<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>'),'Get a plan for every day','Your topics are spread over the days you have, with a time estimate for each.'],[ic('<path d="M5 12l4 4 10-10"/>'),'Study and tick it off','Each topic has a video, practice, vocabulary and review. Progress updates as you go.']];if(md){
  const short=[['Choose a subject','Add topics by typing, file or link.'],['See your schedule','See what to study and how long it takes.'],['Track your progress','Check off topics as you finish.']];
  cards.forEach((c,i)=>{c[1]=short[i][0];c[2]=short[i][1]});
}
const rows=[['Factoring','25 min',1],['Quadratic Formula','30 min',0],['Review: Exponent Rules','10 min',0]];return '<section class="w2" aria-labelledby="w2h"><div class="w2-hero">'+(md?meadowScene():'')+'<div class="w2-copy"><h1 id="w2h">Study<span class="mw">Meadow</span></h1><p class="w2-sub">A day-by-day study plan made by us for you</p>'+(md?'':'<p class="w2-lead">For school, college, a certification or something you just want to learn. Tell us what and by when, and get a plan you can follow.</p>')+'<div class="flex w2-cta"><button class="btn w2-main" onclick="goAdd()">Create my plan'+(md?meadowIcon('arrow'):'')+'</button><button class="btn-ghost" onclick="addSamplePlan()">Try a sample plan</button></div>'+(md?'<ul class="small w2-trust"><li>Free schedule maker</li><li>No account needed</li><li>Data stays in your browser</li></ul>':'<p class="small w2-trust">Free. No account needed. Your data stays in your browser.</p>')+'</div><div class="w2-mock" role="img" aria-label="Example of a Today card with three topics and time estimates"><div class="w2-mock-tag">Example</div><div class="w2-mock-h"><b>'+(md?meadowIcon('calendar'):'')+'Today</b><span>about 65 min</span></div>'+rows.map(r=>'<div class="w2-row"><span class="w2-box'+(r[2]?' on':'')+'">'+(md&&r[2]?meadowIcon('check'):'')+'</span><span class="w2-t'+(r[2]?' done':'')+'">'+r[0]+'</span><span class="w2-m">'+r[1]+'</span></div>').join('')+'<div class="progress"><div style="width:33%"></div></div></div></div><div class="w2-cards">'+cards.map((c,i)=>'<div class="card w2-card"><div class="w2-n">'+c[0]+'<span>Step '+(i+1)+'</span></div><b>'+c[1]+'</b><p class="small">'+c[2]+'</p></div>').join('')+'</div><details class="more w2-more"><summary aria-label="How it works">How it works</summary>'+howItWorksHTML()+'</details></section>'}
function howItWorksHTML(){const st=[['Create a plan','Name your class, pick a test date and list your topics.'],['Organize topics','Group topics into modules if you like. Each topic gets a video, practice, vocabulary and review.'],['Follow today’s list','The dashboard shows each topic for the day with its estimated time.'],['Watch','Open a topic to get a suggested video (or a search for it).'],['Practice','Answer questions and get explanations if you miss twice.'],['Learn vocabulary','Key terms for the topic go straight into Flashcards.'],['Tick the topic','One checkbox per topic. Progress updates everywhere.']];return '<ol class="steps">'+st.map(x=>'<li><b>'+x[0]+'.</b> '+x[1]+'</li>').join('')+'</ol>'}
function topicBlocksBefore(s,t,d){return Object.keys(s.schedule||{}).some(k=>k<d&&(s.schedule[k]||[]).some(a=>baseTopic(a)===t))}
function dayBadge(d,t){const dt=new Date(d+'T12:00:00');const wd=dt.toLocaleDateString(undefined,{weekday:'long'});const md=dt.toLocaleDateString(undefined,{month:'long',day:'numeric'});const rel=d===t?'Today':d===addDays(t,1)?'Tomorrow':'';return '<h3 class="day-title"><span class="day-wd">'+wd+'</span> <span class="day-md">'+md+'</span>'+(rel?' <span class="day-rel">'+rel+'</span>':'')+'</h3>'}
function scheduleTab(s){
const summary=flag('intake')&&flag('coverage')&&window.StudyHallIntakeUI?StudyHallIntakeUI.coverageHTML(s):'';
const t=todayISO();const b=planBounds(s);if(!b)return summary+ '<div class="small mt">Nothing scheduled yet.</div>';let h=summary,wk='';for(let d=b.min,n=0;d<=b.max&&n<1500;d=addDays(d,1),n++){const list=topicsOnDay(s,d);const w=mondayOf(d);const wl=w!==wk?'<div class="week-label">'+weekText(d,b)+'</div>':'';wk=w;if(!list.length){h+='<section class="day day-rest" data-day="'+d+'">'+wl+'<div class="day-head">'+dayBadge(d,t)+'<span class="small">Rest day</span></div></section>';continue}const mins=list.reduce((n2,x)=>n2+dayMinutes(x.blocks),0);const LDF=flag('listDay'),shut=LDF&&dayShut.has(s.id+'|'+d);h+='<section class="day'+(d===t?' day-today':'')+(LDF?' day-ld':'')+(shut?' day-shut':'')+'" data-day="'+d+'">'+wl+'<div class="day-head">'+(LDF?'<button class="ld-tog" aria-expanded="'+(!shut)+'" aria-label="'+(shut?'Open':'Collapse')+' this day" onclick="toggleDayShut(\''+s.id+'\',\''+d+'\')">'+(shut?'▸':'▾')+'</button>':'')+dayBadge(d,t)+'<div class="grow"><span class="small">'+list.length+' topic'+(list.length===1?'':'s')+' · about '+fmtMin(mins)+' estimated</span></div></div>';if(!shut){let gold=true;list.forEach(x=>{const un=x.blocks.some(a=>!a.done);h+=topicCardHTML(s,x.t,{blocks:x.blocks,check:firstDay(s,x.t)===d,move:true,gold:gold&&un});if(un)gold=false});if(!cpOn())h+=recallHTML(s,d)}h+='</section>';if(cpOn())h+=cpGroups(s).filter(g=>g.to===d).map(g=>cpRow(s,g)).join('')}
const rd=reviewDayOf(s),row=(d,name,tip)=>'<section class="day day-rest day-review" data-day="'+d+'"><div class="day-head">'+dayBadge(d,t)+'<span class="small"><b>'+name+'</b>'+(tip?'. '+tip:'')+'</span></div></section>';if(rd)h+=row(rd,'Review day',REVIEW_TIP.replace(' today',''))+row(s.endDate,'Test or due date','');
return h+upNextHTML([s],false)}
/* ===== topic page ===== */
let secOpen={Watch:true};
function openTopic(sid,t,type){if(MAS){const s0=state.subjects.find(x=>x.id===sid),L=s0&&MAS.locked(s0,t);if(L){toast(L,4200);return}}state.currentSubjectId=sid;state.view='topic';topicTop=t;noteBack=false;secOpen=onePage()?{Watch:true,Practice:true,Vocab:true,Review:true}:type?{[type]:true}:{Watch:true};lastSec=type||null;flashIndex=0;flashFlipped=false;render();window.scrollTo(0,0);if(onePage()&&type)secGo(type);const s=curSubject();if(s&&!planPaused(s)&&topicBlocks(s,t).Watch.length&&(window.STUDYHALL_CONFIG||{}).videoApi){const st=videoState[vKey(s,t)];if(!st||st.status==='idle'||st.status==='off')loadVideos(sid,t)}}
function secToggle(type,el){const changed=secOpen[type]!==el.open;secOpen[type]=el.open;if(el.open&&(changed||!onePage()))lastSec=type}
/* ===== one page per topic (flag onePage): every activity open on the topic page, a bar that jumps between them, the flashcards in place and the next topic at the end ===== */
function onePage(){return flag('onePage')}
function secGo(type){const el=document.getElementById('sec-'+type);if(!el)return;secOpen[type]=true;el.open=true;lastSec=type;oneLock=Date.now()+700;const first=el===document.querySelector('.tc-page .tc-sec');if(first)window.scrollTo(0,0);else el.scrollIntoView({block:'start'});oneMark(type);const sm=el.querySelector('summary');if(sm)sm.focus({preventScroll:true})}
let oneLock=0;
function oneMark(type){document.querySelectorAll('.one-nav [data-sec]').forEach(b=>{const on=b.dataset.sec===type;b.classList.toggle('on',on);if(on)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current')})}
/* The activity at the top of the screen, just below the two bars. */
function oneAt(){const nav=document.querySelector('.one-nav');if(!nav)return null;const line=nav.getBoundingClientRect().bottom+90,all=[...document.querySelectorAll('.tc-page .tc-sec')];return all.filter(x=>x.getBoundingClientRect().top<=line).pop()||all[0]||null}
function oneSpy(){if(state.view!=='topic'||!onePage()||Date.now()<oneLock)return;const el=oneAt();if(el)oneMark(el.id.slice(4))}
/* A redraw above the reader (videos arriving, a finished step) must not move what they are looking at. */
function oneAnchor(){if(state.view!=='topic'||!onePage()||window.scrollY<1)return null;const el=oneAt(),page=el&&el.closest('.tc-page');return page?{id:el.id,topic:page.dataset.topic,top:el.getBoundingClientRect().top}:null}
function oneRestore(a){if(state.view!=='topic'||!onePage())return;const el=a&&document.getElementById(a.id);if(el&&el.closest('.tc-page').dataset.topic===a.topic){const d=el.getBoundingClientRect().top-a.top;if(Math.abs(d)>1)window.scrollBy(0,d)}if(Date.now()<oneLock&&lastSec)oneMark(lastSec);else oneSpy()}
function oneNavHTML(list){return '<nav class="one-nav" aria-label="Activities on this page">'+list.map(x=>'<button type="button" data-sec="'+x[0]+'" onclick="secGo(\''+x[0]+'\')">'+x[1]+(x[2]?' <span aria-hidden="true">✓</span><span class="sr"> done</span>':'')+'</button>').join('')+'</nav>'}
function topicFlashHTML(s,t){const deck=flashDeck([s],s.id+'||'+t),n=deck.length;if(!n)return '';const c=deck[flashIndex%n].c,due=deck.filter(x=>cardDue(x.c)<=todayISO()).length;
return '<div class="one-flash"><div class="label">Flashcards</div><div class="small">'+(due?due+' of '+n+' due today':'All caught up. You can still practice them.')+'</div><div class="flash mt" role="group" aria-label="'+(flashFlipped?'Flashcard answer':'Flashcard question')+'" aria-live="polite"><div>'+(flashFlipped?'<div>'+esc(c.a)+'</div>'+(c.x?'<div class="small one-x">'+esc(c.x)+'</div>':''):esc(c.q))+'</div></div><div class="flex space mt"><span class="flex">'+(flashFlipped?'<button class="btn-ghost btn-small" onclick="cardGrade(\''+c.id+'\',false)">Again</button><button class="btn btn-small" onclick="cardGrade(\''+c.id+'\',true)">Got it</button>':'<button class="btn btn-small" onclick="flipOn()">Show answer</button>'+(n>1?'<button class="btn-ghost btn-small" onclick="flashStep(1,'+n+')">Skip</button>':''))+'</span><span class="small">'+(flashIndex%n+1)+' / '+n+'</span></div></div>'}
/* The next unfinished topic in schedule order: first the ones after this one, then any left before it. */
function nextTopic(s,t){const list=(s.topics||[]).map((x,i)=>({x,i,d:firstDay(s,x)})).sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:a.i-b.i).map(o=>o.x),at=list.indexOf(t);return list.slice(at+1).concat(list.slice(0,Math.max(0,at))).find(x=>!topicDone(s,x))||null}
function nextTopicHTML(s,t){const n=nextTopic(s,t),done=topicDone(s,t);if(!n)return '<div class="one-next"><span class="small">'+(done?'Every topic in this plan is done.':'This is the last open topic in this plan.')+'</span></div>';const lock=MAS&&MAS.locked(s,n);return '<div class="one-next">'+(lock?'<span class="small">Next: '+esc(n)+'. '+esc(lock)+'</span>':'<button class="'+(done?'btn':'btn-ghost')+'" onclick="openTopic(\''+s.id+'\',\''+jsq(n)+'\')">Next topic: '+esc(n)+' &rsaquo;</button>')+'</div>'}
/* Which part the topic page shows: the one picked, else the first open part due by today, else the latest part due, else the first open one. */
let partPick={};
function partNow(s,t,type,list){if(list.length<2||!isCut(list[0].a))return list[0];const k=partPick[s.id+'|'+t+'|'+type],t0=todayISO(),due=list.filter(x=>x.d<=t0);return list.find(x=>x.a.id===k)||due.find(x=>!x.a.done)||due[due.length-1]||list.find(x=>!x.a.done)||list[0]}
function pickPart(type,id){const s=curSubject();if(!s)return;partPick[s.id+'|'+topicTop+'|'+type]=id;render();const b=[...document.querySelectorAll('[data-part]')].find(x=>x.getAttribute('data-part')===id);if(b)b.focus()}
function partsHTML(s,t,type,list){if(list.length<2||!list.every(x=>isCut(x.a)))return '';const cur=partNow(s,t,type,list);return '<div class="parts" role="group" aria-label="Parts, one for each day">'+list.map(x=>'<button type="button" data-part="'+esc(x.a.id)+'" class="btn-ghost btn-small'+(x===cur?' on':'')+'" aria-pressed="'+(x===cur)+'" onclick="pickPart(\''+type+'\',\''+jsq(x.a.id)+'\')">Part '+x.a.part+(x.a.done?' ✓':'')+' <span class="small">'+shortDate(x.d)+'</span></button>').join('')+'</div>'}
/* For Vocabulary and Review that are cut into parts: mark only the part shown. */
function stageButton(s,t,type,list,word){const cut=list.length>1&&list.every(y=>isCut(y.a)),x=cut?partNow(s,t,type,list):null,done=cut?x.a.done:list.every(y=>y.a.done),name=word+(cut?' part '+x.a.part:'');return '<div class="flex mt"><button class="btn-ghost btn-small" onclick="setStage(\''+type+'\','+!done+(cut?',\''+jsq(x.a.id)+'\'':'')+')">'+(done?name+' done ✓ (undo)':'Mark '+name.charAt(0).toLowerCase()+name.slice(1)+' done')+'</button></div>'}
function setStage(types,done,only){done=done===true||done==='true';types=String(types).split(',');const s=curSubject();if(!s||refusePaused(s))return;if(MAS&&done&&MAS.active()){const g=MAS.gate(s,topicTop);if((types.includes('Watch')&&!g.videoOk)||(types.includes('Practice')&&!g.practiceOk)){toast(g.reason,4200);render();return}}const o=topicBlocks(s,topicTop);types.forEach(k=>o[k].forEach(x=>{if(!only||x.a.id===only)setDone(x.a,done)}));settleTopic(s,topicTop,!done);save();render()}
/* ===== notes: one text per topic (topicMeta[topic].notes). What is typed goes into the plan at once and into storage a moment later, or right away when the box or the page is left. =====
   The box remembers the text it was filled from (el._base). If the plan's text has changed since (another tab, account sync), both are merged by line, so neither replaces the other. */
const NOTE_MAX=20000;let noteTimer=0,noteFor='',noteDrag=false;
function noteBoxHTML(s,t){return '<textarea id="tmNotes" data-plan="'+esc(s.id)+'" data-of="'+esc(t)+'" data-store="'+esc(STORE_KEY)+'" placeholder="'+esc(flag('noteSide')?noteHint(s,t):'Definitions, formulas, things to remember')+'" aria-label="Your notes" oninput="noteTyped(this)" onchange="noteLeft(this)">\n'+esc(peekMeta(s,t).notes||'')+'</textarea><div class="small" id="noteMsg" role="alert"></div>'}
function noteBox(){return document.querySelector('#app #tmNotes')}
/* where a cursor in the old text belongs in the new one */
function noteShift(old,v){const f=window.StudyHallSync&&window.StudyHallSync.textPlace;return x=>f&&old!==v?f(old,v,x):Math.min(x,v.length)}
function noteSet(el,v){const old=el.value,at=el.selectionStart,end=el.selectionEnd,on=document.activeElement===el;el.value=v;if(!on)return;const move=noteShift(old,v);el.setSelectionRange(move(at),move(end))}
/* Puts what is in the box into the plan. True if the plan changed. Nothing is written while the plan is view only: the text then stays in the box.
   Nor when the box was filled from other saved plans than the open ones: after a sign-out the same plan can be in the guest's plans too, and the text of the account must not get there. */
function noteTake(){const el=noteBox(),s=el&&el.dataset.store===STORE_KEY&&state.subjects.find(x=>x.id===el.dataset.plan);if(!s||planPaused(s))return false;const t=el.dataset.of,base=el._base===undefined?el.defaultValue:el._base,now=String(peekMeta(s,t).notes||''),v=el.value;
if(v===base){if(now!==base){noteSet(el,now);el._base=now}return false}
const mix=window.StudyHallSync&&window.StudyHallSync.mergeText,next=now===base?v:mix?mix(v,now,base):v+'\n'+now;el._base=next;if(next!==v)noteSet(el,next);metaOf(s,t).notes=next;return true}
/* The limit: an addition that does not fit is stopped before it gets into the box, with a message under it, so there is never text on screen that is not saved, and Undo keeps working. Anything that cannot be stopped here (word suggestions while composing) is saved. */
function noteLimit(e){const el=e.target;if(!el||el.id!=='tmNotes')return;const m=document.getElementById('noteMsg'),add=(e.data||(e.dataTransfer&&e.dataTransfer.getData('text/plain'))||(/^insert(LineBreak|Paragraph)$/.test(e.inputType)?'\n':'')).replace(/\r\n?/g,'\n').length,cut=el.selectionEnd-el.selectionStart,moved=noteDrag&&e.inputType==='insertFromDrop',/* text dragged to another place: the browser has already taken it out, so refusing the drop would lose it */no=add>cut&&el.value.length-cut+add>NOTE_MAX&&e.cancelable&&!e.isComposing&&!moved;noteDrag=e.inputType==='deleteByDrag';if(no)e.preventDefault();const t=no?'That does not fit, so it was not added. One topic holds '+NOTE_MAX.toLocaleString()+' characters of notes and this one has '+el.value.length.toLocaleString()+'.':'';if(m&&m.textContent!==t)m.textContent=t}
document.addEventListener('beforeinput',noteLimit,true);
function noteTyped(){if(!noteTake()){noteSay();return}noteSay('Saving…');noteFor=STORE_KEY;clearTimeout(noteTimer);noteTimer=setTimeout(noteSave,500)}
/* Stores what was typed. Not after a switch to other saved plans (sign-out): that would write into the wrong ones. */
function noteSave(){clearTimeout(noteTimer);const gone=()=>{try{return !!lastStored&&STORE_KEY!=='studyHallDemo_v1'&&STORE.getItem(STORE_KEY)===null}catch(e){return false}};if(noteFor!==STORE_KEY||gone()/* the account was deleted or signed out in another tab: do not bring its copy back */){noteFor='';noteSay('Not saved: signed out in another tab');return}noteFor='';save();noteTake()/* save may have taken in another tab's text */;noteSay()}
function noteFlush(){if(noteTake())noteFor=STORE_KEY;if(noteFor)noteSave()}
function noteLeft(el){const s=state.subjects.find(x=>x.id===el.dataset.plan);if(s&&el.value!==(el._base===undefined?el.defaultValue:el._base)&&refusePaused(s))return;noteFlush()}
/* ===== the notes panel (flag noteSide): beside the steps on a wide screen, a sheet from the bottom edge on a narrow one. Opening and closing never redraws the page, so a video keeps playing. =====
   noteOpen (wide screen) is remembered on this device; the sheet always starts closed. */
const NOTE_KEY='studyMeadow_notes',NOTE_NARROW=window.matchMedia('(max-width:999px)');let noteUp=false,noteOpen=true;try{noteOpen=localStorage.getItem(NOTE_KEY)!=='closed'}catch(e){}
const NOTE_HINTS={math:'Formulas, a worked example, mistakes to watch for',physics:'Formulas with their units, a worked example, what each symbol means',cs:'What it does, a short example, common mistakes',biology:'Key terms, how it works step by step, what is easy to mix up',history:'Who, when, why it happened, what changed after'};
Object.assign(NOTE_HINTS,{chemistry:NOTE_HINTS.physics,eng:NOTE_HINTS.physics,psych:NOTE_HINTS.biology,psychology:NOTE_HINTS.biology,earth:NOTE_HINTS.biology,gov:NOTE_HINTS.history});
function noteHint(s,t){const p=window.StudyHallIntake?StudyHallIntake.kindOf(planText(s)):'',m=hasOwn(NOTE_HINTS,p)?{}:materialOf(s,t),k=hasOwn(NOTE_HINTS,p)?p:m.cat?'math':(m.e||{}).k;return hasOwn(NOTE_HINTS,k)?NOTE_HINTS[k]:'Main ideas in your own words, things to remember, questions to ask'}
function noteShown(){return NOTE_NARROW.matches?noteUp:noteOpen}
function noteClass(){return (noteUp?' nt-up':'')+(noteOpen?'':' nt-shut')}
function noteBtn(){return noteShown()?(NOTE_NARROW.matches?'Done':'Hide'):(NOTE_NARROW.matches?'Open':'Show')}
function noteStateText(){const el=noteBox(),s=el?state.subjects.find(x=>x.id===el.dataset.plan):curSubject();return s&&planPaused(s)?'View only':unsaved?'Not saved: storage is full':noteFor?'Saving…':el&&el.value||!el&&peekMeta(s,topicTop).notes?'Saved ✓':''}
function noteSay(text){const e=document.getElementById('ntState');if(e)e.textContent=text||noteStateText()}
function notePanelHTML(s,t){return '<aside class="nt" aria-labelledby="ntTitle"><div class="nt-h"><h2 id="ntTitle">Notes</h2><span class="small" id="ntState">'+noteStateText()+'</span><button class="btn-ghost btn-small" id="ntBtn" aria-expanded="'+noteShown()+'" aria-controls="tmNotes" aria-label="'+noteBtn()+' notes" onclick="noteToggle()">'+noteBtn()+'</button></div>'+noteBoxHTML(s,t)+'</aside>'}
function notePaint(){const g=document.querySelector('.nt-grid'),b=document.getElementById('ntBtn');if(!g||!b)return;g.className='nt-grid'+noteClass();b.textContent=noteBtn();b.setAttribute('aria-label',noteBtn()+' notes');b.setAttribute('aria-expanded',noteShown())}
function noteToggle(){noteFlush();if(NOTE_NARROW.matches)noteUp=!noteUp;else{noteOpen=!noteOpen;try{localStorage.setItem(NOTE_KEY,noteOpen?'open':'closed')}catch(e){}}notePaint();if(noteShown())noteFocus();if(noteUp&&NOTE_NARROW.matches)noteReveal()}
/* the open step (the video) moves up into the space above the sheet */
function noteReveal(){const n=document.querySelector('.nt'),bar=document.querySelector('.topbar');if(!n||!bar)return;const nav=document.querySelector('.one-nav'),top=bar.offsetHeight+8+(nav&&getComputedStyle(nav).position==='sticky'?nav.offsetHeight:0),x=[...document.querySelectorAll('.tc-sec[open]')].find(e=>e.getBoundingClientRect().bottom>top+80);/* several can be open: the one on screen, or else the next one below */if(!x)return;const r=x.getBoundingClientRect();if(r.top<top&&r.bottom>top+80||r.bottom<=n.getBoundingClientRect().top&&r.top>=top)return;window.scrollBy(0,r.top-top)}
/* the first time, the cursor goes after the text that is already there */
function noteFocus(){const b=noteBox();if(!b)return;const first=!b._used;b.focus({preventScroll:true});if(first){b.setSelectionRange(b.value.length,b.value.length);b.scrollTop=b.scrollHeight}}
/* Turning a tablet switches between panel and sheet. If the student is typing, the box stays open and keeps the cursor. noteHas: a box that is only hidden by the switch still counts. */
let noteHas=false,noteBack=false;document.addEventListener('focusin',e=>{noteHas=e.target.id==='tmNotes';if(noteHas)e.target._used=true});document.addEventListener('focusout',e=>{if(e.target.id==='tmNotes'&&e.target.offsetParent)noteHas=false});
NOTE_NARROW.addEventListener?.('change',()=>{const b=noteBox(),typing=!!b&&(noteHas||document.activeElement===b);if(typing){if(NOTE_NARROW.matches)noteUp=true;else noteOpen=true}notePaint();if(typing)b.focus({preventScroll:true})});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&noteUp&&NOTE_NARROW.matches&&!e.isComposing&&state.view==='topic'&&!document.getElementById('confirmBox').classList.contains('show')&&(document.activeElement===document.body||document.activeElement.closest('.nt'))){noteToggle();document.getElementById('ntBtn')?.focus()}});
/* A phone's on-screen keyboard covers what is fixed to the bottom edge: lift the sheet by its height. */
if(window.visualViewport){const lift=()=>{const v=window.visualViewport,h=v.scale>1.01?0:Math.max(0,Math.round(window.innerHeight-v.height-v.offsetTop)),st=document.documentElement.style;st.setProperty('--kb',(h>80?h:0)+'px');document.documentElement.classList.toggle('kb-up',h>80)};['resize','scroll'].forEach(t=>window.visualViewport.addEventListener(t,lift))}
/* the plan's Notes tab: every topic's notes in plan order, then notes of topics that left the plan */
let noteFind='';
function noteEdit(sid,t){noteUp=true;noteOpen=true;openTopic(sid,t);noteBack=true;noteFocus();if(noteBox()&&NOTE_NARROW.matches)noteReveal()}
function noteDrop(sid,t){askConfirm('Delete your notes on "'+t+'"? This cannot be undone.','Delete notes',()=>{const s=state.subjects.find(x=>x.id===sid);if(!s||refusePaused(s))return;metaOf(s,t).notes='';save();render()})}
function noteSearch(v){noteFind=v;noteFilter()}
function noteFilter(){const q=noteFind.trim().toLowerCase();let n=0;document.querySelectorAll('.nt-row').forEach(x=>{const hit=!q||[x.querySelector('h3'),x.dataset.has==='1'&&x.querySelector('.nt-text')].some(e=>e&&e.textContent.toLowerCase().includes(q));x.hidden=!hit;if(hit)n++});const e=document.getElementById('ntNone');if(e)e.textContent=n?'':'No notes match "'+noteFind.trim()+'".'}
function notesTab(s){const list=s.topics||[],text=t=>String(peekMeta(s,t).notes||''),gone=Object.keys(s.topicMeta||{}).filter(t=>!list.includes(t)&&text(t).trim());
const row=(t,out)=>{const v=text(t),has=!!v.trim(),d=firstDay(s,t),lock=!out&&MAS&&MAS.locked(s,t);return '<div class="nt-row" data-topic="'+esc(t)+'" data-has="'+(has?1:0)+'"><div><h3>'+tn(t)+'</h3><div class="small">'+(out?'No longer in this plan':d<'9999'?fmtDate(d):'')+'</div></div><div class="nt-text'+(has?'':' small')+'">'+(has?esc(v):'No notes yet')+'</div><div>'+(planPaused(s)?'':out?'<button class="btn-ghost btn-small" aria-label="Delete notes on '+esc(t)+'" onclick="noteDrop(\''+s.id+'\',\''+jsq(t)+'\')">Delete</button>':lock?'<span class="small">Opens later</span>':'<button class="btn-ghost btn-small" aria-label="'+(has?'Edit':'Add')+' notes on '+esc(t)+'" onclick="noteEdit(\''+s.id+'\',\''+jsq(t)+'\')">'+(has?'Edit':'Add')+'</button>')+'</div></div>'};
if(!list.length&&!gone.length)return '<div class="nt-all">No topics yet.</div>';
return '<div class="nt-all"><div class="nt-bar"><input id="ntFind" type="search" placeholder="Search your notes" aria-label="Search your notes" value="'+esc(noteFind)+'" oninput="noteSearch(this.value)"><button class="btn-ghost btn-small" onclick="notePrint()">Print</button></div><div class="small" id="ntNone" role="status"></div>'+list.map(t=>row(t)).join('')+gone.map(t=>row(t,true)).join('')+'</div>'}
function notePrint(){window.print()}
window.addEventListener('pagehide',noteFlush);document.addEventListener('visibilitychange',()=>{if(document.hidden)noteFlush()});
function saveMeta(quiet){const s=curSubject();if(!s||topicTop==null||refusePaused(s))return;noteTake();const m=metaOf(s,topicTop);const g=id=>{const e=document.getElementById(id);return e?e.value:null};const d=g('tmDesc'),mo=g('tmModule'),ob=g('tmObj'),df=g('tmDiff'),pr=g('tmPrio');if(d!==null)m.desc=d.trim().slice(0,300);if(mo!==null)m.module=mo.trim().slice(0,40);if(ob!==null)m.obj=ob.split('\n').map(x=>x.trim()).filter(Boolean).slice(0,6);let re=false;if(df!==null){const v=df==='Easy'||df==='Moderate'||df==='Hard'?df:'';if((m.difficulty||'')!==v){re=true;if(v)m.difficulty=v;else delete m.difficulty}}if(pr!==null){const v=pr==='High'||pr==='Low'?pr:'';if((m.priority||'')!==v){re=true;if(v)m.priority=v;else delete m.priority}}if(re){reestimate(s,topicTop);ensureVocab(s)}save();render();if(!quiet)toast('Saved')}
function secHTML(type,title,est,done,body,s){return '<details id="sec-'+type+'" class="tc-sec a-'+type+'" '+(secOpen[type]?'open':'')+' ontoggle="secToggle(\''+type+'\',this)"><summary aria-label="'+title+(done?' ✓ done':'')+' ~'+fmtMin(est)+'"><span class="chip">'+title+'</span><span class="grow"></span>'+(done?'<span class="small">✓ done</span>':'')+'<span class="est">~'+fmtMin(est)+'</span></summary><div class="sec-body">'+body+'</div></details>'}
function renderTopic(){const s=curSubject();const t=topicTop;if(!s||t==null)return '<div class="card">Topic not found.</div>';
if(MAS&&MAS.locked(s,t))return '<button class="btn-ghost btn-small" onclick="backFromTopic()">&lsaquo; '+esc(s.name)+'</button><div class="notice mt" role="status"><b>'+esc(t)+'</b><div class="small">'+esc(MAS.locked(s,t))+' The Mastery lock keeps the next topic closed until the one before it is checked off.</div></div>';
const info=infoFor(t,s),m=peekMeta(s,t),o=topicBlocks(s,t),prog=topicProgress(s,t);const mod=m.module||(info&&info.module)||'';const all=[].concat(o.Watch,o.Practice,o.Vocab,o.Review);const mins=dayMinutes(all.map(x=>x.a));const done=topicDone(s,t);
const top='<button class="btn-ghost btn-small" onclick="backFromTopic()">&lsaquo; '+esc(s.name)+'</button><div class="small crumb">'+esc(s.name)+(mod?' › '+esc(mod):'')+pausedBadge(s)+'</div>'+pausedHTML(s);const ONE=onePage(),vocabOn=o.Vocab.length||vocabCards(s,t).length||ONE;let h='<article data-topic="'+esc(t)+'" class="tc tc-page '+hueOf(t)+(done?' is-done':'')+'"><div class="tc-h"><input type="checkbox" class="tc-chk" '+(done?'checked':'')+(MAS?MAS.chkAttr(s,t,done):'')+' onclick="toggleTopic(\''+s.id+'\',\''+jsq(t)+'\')" aria-label="Topic completed: '+esc(t)+'"><div class="grow"><h1 style="margin:0">'+tn(t)+'</h1><div class="small">'+(all.length?'<span title="An estimate, not a fixed length">Estimated '+fmtMin(mins)+' in total</span> · '+all.length+' scheduled session'+(all.length===1?'':'s'):'Not on your schedule yet')+(done?' · <b>Completed</b>':'')+'</div></div></div>';
const desc=m.desc||(info&&info.desc)||'';h+=(desc?'<p class="lead mt">'+esc(desc)+'</p>':'')+(m.obj&&m.obj.length?'<ul class="keylist">'+m.obj.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>':'');
if(MAS)h+=MAS.topicBox(s,t);
if(ONE)h+=oneNavHTML([o.Watch.length&&['Watch','Video',prog[1]],o.Practice.length&&['Practice','Practice',prog[2]],vocabOn&&['Vocab','Vocabulary',o.Vocab.length&&o.Vocab.every(x=>x.a.done)],['Review','Review',o.Review.length&&o.Review.every(x=>x.a.done)]].filter(Boolean));
if(o.Watch.length){const w=o.Watch[0].a;h+=secHTML('Watch','Video',dayMinutes(o.Watch.map(x=>x.a)),prog[1]&&o.Watch.length,videoSectionHTML(s,t,w)+(MAS&&MAS.active()?'':'<div class="flex mt"><button class="'+(prog[1]?'btn-ghost':'btn-ghost')+' btn-small" onclick="setStage(\'Watch\','+!prog[1]+')">'+(prog[1]?'Watched ✓ (undo)':'Mark video watched')+'</button></div>'),s)}
if(o.Practice.length){const p=partNow(s,t,'Practice',o.Practice).a;h+=secHTML('Practice','Practice',dayMinutes(o.Practice.map(x=>x.a)),prog[2]&&o.Practice.length,partsHTML(s,t,'Practice',o.Practice)+practiceHTML(p,s),s)}
if(vocabOn)h+=secHTML('Vocab','Vocabulary',dayMinutes(o.Vocab.map(x=>x.a)),o.Vocab.length&&o.Vocab.every(x=>x.a.done),partsHTML(s,t,'Vocab',o.Vocab)+vocabSectionHTML(s,t)+(ONE?topicFlashHTML(s,t):'')+(o.Vocab.length?stageButton(s,t,'Vocab',o.Vocab,'Vocabulary'):''),s);
const miss=m.missed?Object.keys(m.missed):[];const ti=(s.topics||[]).indexOf(t);
h+=secHTML('Review','Review',dayMinutes(o.Review.map(x=>x.a)),o.Review.length&&o.Review.every(x=>x.a.done),partsHTML(s,t,'Review',o.Review)+'<div class="label" style="margin-top:0">Key points</div>'+(info?'<ul class="keylist">'+info.key.map(x=>'<li>'+mathHTML(x)+'</li>').join('')+'</ul>':'<div class="small">'+(flag('noteSide')?'Write your own key points in your notes.':'Write your own key points below.')+'</div>')+''+(flag('noteSide')?'':'<div class="label">Your notes</div>'+noteBoxHTML(s,t))+'<div class="label">Questions you missed</div>'+(miss.length?miss.map(q=>'<div class="topic-row"><span>'+mathHTML(tidyQ(q))+' <span class="small">→ '+mathHTML(m.missed[q])+'</span></span></div>').join('')+'<div class="flex mt"><button class="btn-ghost btn-small" onclick="clearMissed()">Clear list</button></div>':'<div class="small">Nothing yet. Questions you miss show up here and leave when you answer them correctly.</div>')+'<div class="label">Review quiz</div>'+(ti>=0&&hasPractice(s,t)?'<button class="btn-ghost btn-small" onclick="startQuiz('+ti+')">'+(miniOn()?'Start mini test':'Start 5-question quiz')+'</button>':'<div class="small">No built-in quiz for this topic. Use your notes and flashcards.</div>')+'<div id="quizArea"></div>'+(o.Review.length?stageButton(s,t,'Review',o.Review,'Review'):''),s);
if(ONE)h+=nextTopicHTML(s,t);
h+='<details class="more"><summary aria-label="Topic settings">Topic settings</summary><div class="label">Short description</div><input id="tmDesc" value="'+esc(m.desc||'')+'" placeholder="'+esc(info?info.desc:'What this topic is about')+'" maxlength="300" aria-label="Short description"><div class="label">Module <span class="opt">optional</span></div><input id="tmModule" value="'+esc(m.module||'')+'" placeholder="'+esc((info&&info.module)||'e.g. Cell biology')+'" maxlength="40" aria-label="Module"><div class="row2"><div><div class="label">Difficulty</div><select id="tmDiff" aria-label="Topic difficulty">'+opts([['','Same as plan ('+(s.difficulty||'Moderate')+')'],'Easy','Moderate','Hard'],m.difficulty||'')+'</select></div><div><div class="label">Priority</div><select id="tmPrio" aria-label="Topic priority">'+opts([['','Normal'],['High','High (scheduled first)'],['Low','Low']],m.priority||'')+'</select></div></div><div class="label">Goals <span class="opt">one per line</span></div><textarea id="tmObj" aria-label="Goals" placeholder="e.g. Solve by factoring">'+esc((m.obj||[]).join('\n'))+'</textarea><div class="small mt">Difficulty and priority change the time estimates now and where the topic lands the next time you save the plan.</div><div class="flex mt"><button class="btn btn-small" onclick="saveMeta()">Save</button></div></details>';
return top+(flag('noteSide')?'<div class="nt-grid'+noteClass()+'">'+h+'</article>'+notePanelHTML(s,t)+'</div>':h+'</article>')}
function renderSubject(){const D2=flag('design2');const s=curSubject();if(!s)return '<div class="card">Plan not found.</div>';selectedDayISO=clampDay(selectedDayISO,s);const t=totalsFor(s);const p=t.total?Math.round(t.done/t.total*100):0;const tab=(flag('noteSide')?['notes']:[]).concat('schedule','flashcards','quizzes','materials').includes(subjectTab)?subjectTab:'schedule';const nTop=(s.topics||[]).length,nDone=(s.topics||[]).filter(x=>topicDone(s,x)).length;
const tabs=[['schedule','Schedule']].concat(flag('noteSide')?[['notes','Notes']]:[],[['flashcards','Flashcards'],['quizzes','Quizzes'],['materials','Materials']]).map(x=>'<button role="tab" id="tab-'+x[0]+'" aria-selected="'+(tab===x[0])+'" aria-controls="tabpanel" class="'+(tab===x[0]?'active':'')+'" onclick="setTab(\''+x[0]+'\')">'+x[1]+'</button>').join('');
return '<button class="btn-ghost btn-small" onclick="go(\'dashboard\')">&lsaquo; Back</button>'+(D2?'<section class="card d2-hero">':'')+'<div class="flex space" style="margin:10px 0 6px"><h1 style="margin:0">'+esc(s.name)+pausedBadge(s)+'</h1><span class="flex">'+(planPaused(s)?'':'<button class="btn-ghost btn-small" onclick="goEdit(\''+s.id+'\')">Edit</button>')+'<button class="btn-ghost btn-small" onclick="deleteSubject(\''+s.id+'\')">Delete</button></span></div><div class="small">'+nDone+' of '+nTop+' topics done · about '+fmtMin(Math.max(0,t.total-t.done)*60)+' of estimated work left'+(/^\d{4}/.test(s.endDate||'')?' · due '+shortDate(s.endDate):'')+'</div><div class="small">Daily pace: '+paceOf(s)+(planPaused(s)?'':'<span class="pace-dot"> · </span><button class="tlink" onclick="editPace(\''+s.id+'\')">Change daily pace</button>')+'</div><div class="progress" role="progressbar" aria-label="Plan progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+p+'"><div style="width:'+p+'%"></div></div>'+(D2?'</section>':'')+pausedHTML(s)+(topicFirst()&&tab!=='schedule'?'':planDayNav())+'<div class="tabs" role="tablist" aria-label="Plan sections">'+tabs+'</div>'+((note=>note?'<div class="notice" role="note">'+esc(note)+'</div>':'')(planNote(s)))+'<div id="tabpanel" role="tabpanel" aria-labelledby="tab-'+tab+'">'+(tab==='schedule'?scheduleTab(s):tab==='notes'?notesTab(s):tab==='flashcards'?flashHTML(s.id):tab==='quizzes'?quizTab(s):materialsTab(s))+'</div>'}
/* ===== dashboard ===== */
// What this browser has gone through in Meadow Guide: item labels, plus 'done' once everything was covered. Not study data.
const GUIDE_KEY='studyMeadow_guide',GUIDE_HOW='How it works';
function guideSeen(){try{const a=JSON.parse(localStorage.getItem(GUIDE_KEY)||'[]');return Array.isArray(a)?a:[]}catch(e){return []}}
// Only point to existing controls. No commands execute app actions.
function mountMeadowGuide(app,previous){
  const shortcuts=[
    ['New plan','[data-click="goAdd"]','create add class exam syllabus'],
    ['Today','.nav-row [data-click="goToday"]','schedule day'],
    ['Quick tasks','#quickInput','homework todo'],
    ['Review cards','#navFlash','flashcards'],
    ['Progress','#navProg','stats streak'],
    ['Settings',PRO?'#pfBtn':'#navSet','theme appearance backup']
  ];
  const items=[...shortcuts.map(([label])=>label),GUIDE_HOW];
  const seen=new Set();
  function mergeProgress(){
    for(const label of guideSeen())if(items.includes(label)||label==='done')seen.add(label);
    // A preview could mark only the welcome screen's four items as complete.
    if(!items.every(label=>seen.has(label)))seen.delete('done');
  }
  mergeProgress();
  // Another tab may have finished while this tab was still reading.
  if(seen.has('done')&&!previous?.open)return;
  if(PRO)PRO.paint(); /* its button is drawn after the page, and is one of the targets */
  const links=shortcuts.map(([label,selector,terms],index)=>({label,index,selector,target:document.querySelector(selector),words:(label+' '+terms).toLowerCase()}))
   .filter(item=>item.target && !item.target.hidden && item.target.getClientRects().length);
  const guide=document.createElement('details');
  guide.className='meadow-guide';
  guide.innerHTML=`<summary id="guideSummary">Meadow Guide</summary>
    <form autocomplete="off">
      <label for="guideSearch">Find a control to highlight on this page</label>
      <input id="guideSearch" type="search" placeholder="Try “plan” or “flashcards”" maxlength="80">
      <div class="flex"></div>
      <div class="small" role="status"></div>
    </form>
    <details class="more"><summary id="guideHowSummary">${GUIDE_HOW}</summary>${howItWorksHTML()}</details>
    <p class="small guide-progress"></p>`;
  const form=guide.querySelector('form'), input=form.querySelector('input');
  const status=form.querySelector('[role=status]');
  const how=guide.querySelector('details'), progress=guide.querySelector('.guide-progress');
  if(previous){
    guide.open=previous.open;
    how.open=previous.querySelector('details').open;
    input.value=previous.querySelector('input').value;
  }
  function showProgress(){
    for(const item of links)item.button.classList.toggle('guide-seen',seen.has(item.label));
    progress.textContent=items.filter(label=>seen.has(label)).length+' of '+items.length+' explored. '+
      (state.subjects.length?'':'Create a plan to unlock three more shortcuts. ')+
      'This guide goes away once you have tried every shortcut and read How it works.';
  }
  function see(label){
    mergeProgress();
    seen.add(label);
    try{localStorage.setItem(GUIDE_KEY,JSON.stringify([...seen]))}catch(e){}
    showProgress();
  }
  // Called when a shortcut is used or something is closed, never while How it works is being read.
  function leaveIfDone(){
    if(!guide.isConnected||guide.open&&how.open)return;
    mergeProgress();
    if(!items.every(label=>seen.has(label)))return;
    see('done');
    const hadFocus=guide.contains(document.activeElement);
    guide.remove();
    if(hadFocus)app.focus({preventScroll:true});
    toast('You have been through all of Meadow Guide.');
  }
  how.ontoggle=()=>{
    if(!how.isConnected)return;
    if(!how.open)leaveIfDone();
    else if(!seen.has(GUIDE_HOW))see(GUIDE_HOW);
  };
  guide.ontoggle=()=>{if(!guide.open)leaveIfDone()};
  for(const item of links){
    const button=document.createElement('button');
    button.type='button';
    button.id='guideShortcut'+item.index;
    button.className='btn-ghost';
    button.textContent=item.label;
    button.onclick=()=>{
      guide.open=false;
      see(item.label);
      leaveIfDone();
      const el=document.querySelector(item.selector)||item.target; /* the profile button may have been drawn anew */
      el.focus({preventScroll:true});
      el.scrollIntoView({block:'center',behavior:'instant'});
      el.classList.add('guide-highlight');
      el.addEventListener('blur',()=>el.classList.remove('guide-highlight'),{once:true});
    };
    form.querySelector('.flex').append(button);
    item.button=button;
  }
  function filter(){
    const terms=input.value.trim().toLowerCase().split(/\s+/);
    const matches=links.filter(item=>{
      item.button.hidden=!terms.every(term=>item.words.includes(term));
      return !item.button.hidden;
    });
    status.textContent=!matches.length?'No matches. Clear the search to see all shortcuts.':
      matches.length===1?'Press Enter to highlight '+matches[0].label+'.':matches.length+' shortcuts. Choose one to highlight it.';
    return matches;
  }
  input.oninput=filter;
  form.onsubmit=e=>{
    e.preventDefault();
    const matches=filter();
    if(matches.length===1)matches[0].button.click();
  };
  filter();
  showProgress();
  app.prepend(guide);
}

function renderDashboard(){const t=todayISO(),sel=selectedDayISO,isT=sel===t;
if(!state.subjects.length&&flag('welcome2'))return welcome2HTML();if(!state.subjects.length)return '<h1>Welcome to StudyMeadow</h1><div class="card" style="max-width:600px"><p style="margin:0 0 14px">Add your exam or class, list the topics, and get a day-by-day plan with videos, practice, vocabulary and review for every topic.</p>'+howItWorksHTML()+'<div class="flex"><button class="btn" onclick="goAdd()">+ New plan</button><button class="btn-ghost" onclick="addSamplePlan()">Try a sample plan</button></div></div>';
let nTopics=0,nDone=0;state.subjects.forEach(s=>(s.topics||[]).forEach(x=>{nTopics++;if(topicDone(s,x))nDone++}));const pctAll=nTopics?Math.round(nDone/nTopics*100):0;
const weekStart=mondayOf(addDays(t,weekOffset*7));const days=Array.from({length:7},(_,i)=>addDays(weekStart,i));const list=dayTopics(sel);const planned=list.reduce((n,x)=>n+(isSplit(x.blocks)?dayMinutes(x.blocks):topicEst(x.s,x.t)),0);const dn=list.filter(x=>dayDone(x.s,x.t,x.blocks)).length;const pct=list.length?Math.round(dn/list.length*100):0;
let dayH;
if(!(topicFirst()&&isT)){
dayH='<div class="flex space"><h1 style="margin:0">'+(meadowOn()?meadowIcon('calendar'):'')+(isT?'Today':fmtDate(sel))+'</h1>'+(isT?'<span class="small">'+fmtDate(sel)+'</span>':'<button class="btn-ghost btn-small" onclick="goToday()">Back to today</button>')+'</div>';
dayH+='<div class="small mt">'+(list.length?dn+' of '+list.length+' topic'+(list.length===1?'':'s')+' done · about '+fmtMin(planned)+' estimated':'Nothing scheduled for this day.')+'</div>'+(list.length?'<div class="progress" role="progressbar" aria-label="Progress for the day" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+pct+'"><div style="width:'+pct+'%"></div></div>':'');
}else{
  dayH='<div class="tf-hero"><div class="small">'+esc(fmtDate(sel))+'</div><h1>Today</h1>'
    +'<div class="small">'+(list.length?dn+' of '+list.length+' done &middot; about '+fmtMin(planned)+' estimated':'Nothing scheduled for this day.')+'</div>'
    +(list.length?'<div class="progress" role="progressbar" aria-label="Progress for the day" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+pct+'"><div style="width:'+pct+'%"></div></div>':'')
    +'</div>';
}
const revs=state.subjects.filter(s=>reviewDayOf(s)===sel);if(revs.length){if(!list.length)dayH=dayH.replace('Nothing scheduled for this day.','');dayH+='<div class="notice" role="note"><b>Review day for '+esc(revs.map(s=>s.name).join(', '))+'.</b> '+REVIEW_TIP.replace(' today','')+(list.length?'':' <button class="btn-ghost btn-small" onclick="go(\'flash\')">Open flashcards</button>')+'</div>'}
if(isT)dayH+=catchUpHTML()+dueCardsHTML()+timeBoxHTML(list);
const firstOpen=meadowOn()&&list.find(x=>!dayDone(x.s,x.t,x.blocks)&&!(MAS&&MAS.locked(x.s,x.t)));
if(list.length)dayH+='<div class="group todo" aria-label="Topics for the day">'+list.map(x=>topicRowHTML(x.s,x.t,x===firstOpen,x.blocks)).join('')+'</div>';
if(cpOn())activePlans().forEach(s=>{dayH+=cpDayHTML(s,sel,state.subjects.length>1)});else if(list.length)activePlans().forEach(s=>{dayH+=recallHTML(s,sel,state.subjects.length>1)});
const qt=state.quickTasks||[];let qk='<div class="group"><b>Quick tasks</b>'+qt.map(q=>'<label class="trow"><input type="checkbox" '+(q.done?'checked':'')+' onclick="toggleQuick(\''+q.id+'\')"><span class="'+(q.done?'done':'')+'">'+esc(q.text)+'</span></label>').join('')+'<div class="flex mt"><input id="quickInput" placeholder="Add a quick task" aria-label="New quick task" style="flex:1"><button class="btn btn-small" onclick="addQuick()">Add</button></div></div>';

let pl='<div class="flex space"><h2 style="margin:0">'+(meadowOn()?meadowIcon('book')+'Your subjects':'Your plans')+'</h2><button class="btn btn-small" onclick="goAdd()">+ New plan</button></div><div class="small">'+nDone+' of '+nTopics+' topics done · '+pctAll+'% overall</div><div class="progress" role="progressbar" aria-label="Overall progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+pctAll+'"><div style="width:'+pctAll+'%"></div></div>';
const D2=flag('design2');let plc='';state.subjects.forEach(s=>{const n=(s.topics||[]).length,d=(s.topics||[]).filter(x=>topicDone(s,x)).length;const x=totalsFor(s);const p=n?Math.round(d/n*100):0;plc+='<div class="plan"><div class="flex space"><b class="plan-title">'+esc(s.name)+pausedBadge(s)+'</b><span class="plan-pct">'+p+'%</span></div><div class="small plan-meta">'+d+' of '+n+' topics · '+(Math.max(0,x.total-x.done)*60>=1?'about '+fmtMin(Math.max(0,x.total-x.done)*60)+' left':(n&&d===n?'complete':'nothing scheduled'))+(/^\d{4}/.test(s.endDate||'')?' · due '+shortDate(s.endDate):'')+'</div>'+countdownHTML(s)+'<div class="progress"><div style="width:'+p+'%"></div></div><div class="flex mt"><button class="btn" onclick="openSubject(\''+s.id+'\')" aria-label="Open plan: '+esc(s.name)+'">Open plan</button>'+(planPaused(s)?'':'<button class="btn-ghost" onclick="goEdit(\''+s.id+'\')">Edit</button>')+'<button class="btn-ghost" onclick="deleteSubject(\''+s.id+'\')">Delete</button></div></div>'});
pl+=(D2?'<div class="plan-grid">'+plc+'</div>':plc);pl+='<details class="more"><summary aria-label="How it works">How it works</summary>'+howItWorksHTML()+'</details>';/* Dashboard layout: wide column = plans, coming up, quick tasks; narrow column = the selected day's topics */
if(topicFirst()){
  const today='<div class="side"><section class="card d2-card">'+dayH+'<div class="group">'+dayNav(days)+'</div></section></div>';
  return trialEndHTML()+moveNoticeHTML()+backupBannerHTML()+installHintHTML()+'<div class="layout d2-dash">'+today
    +'<div class="main">'+pl+upNextHTML(activePlans(),true)+'</div>'
    +'<section class="card d2-card tf-next">'+comingUpHTML()+'</section><section class="card d2-card tf-tasks">'+qk+'</section></div>';
}
if(D2)return trialEndHTML()+moveNoticeHTML()+backupBannerHTML()+installHintHTML()+'<div class="layout d2-dash"><div class="main">'+pl+upNextHTML(activePlans(),true)+'</div><div class="side"><section class="card d2-card">'+dayH+'<div class="group">'+dayNav(days)+'</div></section><section class="card d2-card">'+comingUpHTML()+'</section><section class="card d2-card">'+qk+'</section></div></div>';
return trialEndHTML()+moveNoticeHTML()+backupBannerHTML()+installHintHTML()+'<div class="layout"><div class="main">'+pl+comingUpHTML()+qk+upNextHTML(activePlans(),true)+'<div class="group">'+dayNav(days)+'</div></div><div class="side">'+dayH+'</div></div>'}
function renderFlashPage(){if(!state.subjects.length)return '<h1>Review cards</h1><div class="empty"><b>No flashcards yet</b><div class="small">Create a plan and the vocabulary for your topics appears here.</div></div>';return backToPlanHTML()+'<h1>Review cards</h1>'+flashHTML('')}
/* Flashcards page: a clear way back to the plan you came from (or the dashboard if there is none). */
function backToPlanHTML(){const s=state.subjects.find(x=>x.id===state.currentSubjectId)||(state.subjects.length===1?state.subjects[0]:null);return s?'<button class="btn-ghost btn-small" onclick="openSubject(\''+s.id+'\')">&lsaquo; Back to plan</button>':'<button class="btn-ghost btn-small" onclick="go(\'dashboard\')">&lsaquo; Back to dashboard</button>'}
/* ===== calendar export (topic level) ===== */
function buildICS(){const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//StudyMeadow//Study plan//EN','CALSCALE:GREGORIAN'];const stamp=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+Z$/,'Z');const t=todayISO();
const ev=(id,date,sum,desc)=>{L.push('BEGIN:VEVENT','UID:'+id+'@studyhall','DTSTAMP:'+stamp,'DTSTART;VALUE=DATE:'+icsDate(date),'DTEND;VALUE=DATE:'+icsDate(addDays(date,1)),'SUMMARY:'+icsEsc(sum),'DESCRIPTION:'+icsEsc(desc),'END:VEVENT')};
state.subjects.forEach(s=>Object.keys(s.schedule||{}).sort().forEach(d=>{if(d<t)return;topicsOnDay(s,d).forEach(x=>{if(topicDone(s,x.t))return;const mins=dayMinutes(x.blocks);ev(s.id+'-'+hashStr(x.t).toString(36)+'-'+d,d,s.name+': '+x.t+' (~'+mins+' min)','Estimated time: about '+mins+' minutes ('+x.blocks.map(a=>SEC_NAMES[a.type]+' '+blockMin(a)).join(', ')+'). This is an estimate, not a fixed length.')})}));
state.assignments.forEach(a=>{if(a.done)return;const sb=state.subjects.find(x=>x.id===a.sid);ev(a.id,a.due,(a.type==='Exam'?'Exam: ':'Due: ')+a.title+(sb?' ('+sb.name+')':''),a.type==='Exam'&&a.topics.length?'Covers: '+a.topics.join(', '):a.type)});
L.push('END:VCALENDAR');return L.map(icsFold).join('\r\n')+'\r\n'}
/* ===== app shell ===== */
function syncTopbarH(){const tb=document.querySelector('.topbar');if(tb)document.documentElement.style.setProperty('--tbh',tb.offsetHeight+'px')}
function expandCompletionTargets(){
  for(const input of document.querySelectorAll('#app .tc-h input.tc-chk,#app .recall input[type=checkbox]')){
    if(input.closest('label'))continue;
    const label=document.createElement('label');
    label.className='tf-hit';
    input.replaceWith(label);label.append(input);
  }
}
function render(){if(PRO)PRO.route();noteFlush();if(state.view!=='topic')noteUp=false;if(state.view!=='subject')noteFind='';syncTopbarH();const snap=snapInputs();const fk=snap.f?null:focusKey(),oneA=oneAnchor();renderInner();if(topicFirst())expandCompletionTargets();meadowHeader();syncDaynavH();restoreInputs(snap);if(noteFind)noteFilter();a11y();restoreFocus(fk);oneRestore(oneA);if(jumpOnRender){jumpOnRender=false;const f=document.querySelector('#app section.day[data-day]');if(f&&f.getAttribute('data-day')!==selectedDayISO)scrollToDay()}if(PRO)PRO.paint()}
function renderInner(){cpCache.clear();persistInit();applyTheme();const app=document.getElementById('app');const v=state.view;const nf=document.getElementById('navFlash');if(nf){nf.hidden=!state.subjects.length;const td=todayISO();let nd=0;activePlans().forEach(x=>(x.cards||[]).forEach(c=>{if(c.due&&c.due<=td)nd++}));nf.innerHTML='Review cards'+(nd?' <span class="nav-badge">'+(nd>99?'99+':nd)+'</span>':'');nf.setAttribute('aria-label',nd?'Review cards, '+nd+' due':'Review cards')}const tm=document.getElementById('timer');if(tm)tm.hidden=!['settings','progress','flash','plan','subject','topic','check'].includes(v)&&!(v==='dashboard'&&timerOnToday());[['navDash','dashboard'],['navFlash','flash'],['navProg','progress'],['navSet','settings']].forEach(x=>{const b=document.getElementById(x[0]);const on=v===x[1];b.className='pill'+(on?' active':'');if(on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
if(v==='review'&&window.StudyHallIntakeUI&&draft){app.innerHTML=hx(StudyHallIntakeUI.reviewHTML());return}if(v==='auth'&&PRO){app.innerHTML=hx(PRO.authHTML());return}if(v==='settings'){app.innerHTML=hx((topicFirst()?'<button class="btn-ghost btn-small tf-back" onclick="closeSettings()">&lsaquo; Back</button>':'')+renderSettings());return}if(v==='flash'){app.innerHTML=hx(renderFlashPage());return}if(v==='plan'){if(!draft)draft={isEdit:false,id:null,name:'',mode:'Exam',endDate:'',difficulty:'Moderate',topics:[],materials:[],scheduleGoal:'Learn new topics in order',reviewAmount:'Moderate',learnBalance:'Balanced',vocabBalance:'Balanced',topicsPerDay:1};app.innerHTML=hx(renderPlan());bindDropZone('planDrop','planFile',draft.materials);if(window.StudyHallIntakeUI)StudyHallIntakeUI.bind();return}if(v==='progress'){app.innerHTML=hx(renderProgress());return}if(v==='topic'){app.innerHTML=hx(renderTopic());return}if(v==='check'){app.innerHTML=hx(renderCheck());return}if(v==='subject'){app.innerHTML=hx(renderSubject());const s=curSubject();if(s)bindDropZone('subDrop','subFile',s.materials);return}
const showGuide=flag('meadowGuide'),previous=showGuide&&app.querySelector('.meadow-guide');
app.innerHTML=hx((flag('intake')&&window.StudyHallIntakeUI?StudyHallIntakeUI.resumeCardHTML():'')+renderDashboard())
if(showGuide)mountMeadowGuide(app,previous)}
function scrollToTop(){window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}
function updateToTop(){const b=document.getElementById('toTop');if(b)b.classList.toggle('show',window.scrollY>400)}


function setAsdOpen(v){asd.open=!!v}
const HMAP={onclick:'click',onchange:'change',oninput:'input',ontoggle:'toggle'};
function parseCall(src){const m=String(src).match(/^\s*([A-Za-z_$][\w$]*)\s*\(([\s\S]*)\)\s*;?\s*$/);if(!m)return null;const args=[];const s=m[2],n=s.length;let i=0;while(i<n){while(i<n&&/[\s,]/.test(s[i]))i++;if(i>=n)break;if(s[i]==="'"){let j=i+1,v='';while(j<n&&s[j]!=="'"){if(s[j]==='\\'&&j+1<n){v+=s[j+1];j+=2}else{v+=s[j];j++}}if(j>=n)return null;args.push({v});i=j+1}else{const t=s.slice(i).match(/^(this\.value|this\.open|this|-?\d+(?:\.\d+)?|true|false|null)/);if(!t)return null;const w=t[1];if(w==='this.value')args.push({p:'value'});else if(w==='this.open')args.push({p:'open'});else if(w==='this')args.push({p:'el'});else args.push({v:w});i+=w.length}}return{fn:m[1],args}}
function unEnt(s){return String(s).replace(/&quot;/g,'"').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&')}
function attrEsc(s){return String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;')}
function hx(html){return String(html).replace(/\son(click|change|input|toggle)="([^"]*)"/g,(m,ev,src)=>{const p=parseCall(unEnt(src));if(!p||p.args.length>3){console.warn('Unsupported handler:',src);return ''}let o=' data-'+ev+'="'+p.fn+'"';const v=[];p.args.forEach((a,i)=>{const k='abc'[i];if(a.p){o+=' data-'+k+'=""';v.push(i+':'+a.p)}else o+=' data-'+k+'="'+attrEsc(a.v)+'"'});if(v.length)o+=' data-v="'+v.join(',')+'"';return o})}
const ACT={
flipToggle(){flashFlipped=!flashFlipped;render()},
flipOn(){flashFlipped=true;render()},
flashStep(a,b){flashIndex=(flashIndex+Number(a))%Number(b);flashFlipped=false;render()},
setTab(a){subjectTab=a;jumpOnRender=a==='schedule';render()},
clickEl(a){const e=document.getElementById(a);if(e)e.click()},
setWeek(a){setWeek(Number(a))},
removeTopic(a){removeTopic(Number(a))},
startQuiz(a){startQuiz(Number(a))},
checkQuiz(a){checkQuiz(Number(a))},
checkQ(a,b,c){checkQ(a,Number(b),c)},
cardGrade(a,b){cardGrade(a,b==='true')},
downloadMaterial(a,b){downloadMaterial(a,b==='true')},
draftName(el){if(draft.apart)draft.apart.renamed=true;draft.name=el.value;draft.err=''},
draftSet(el){draft[el.dataset.k]=el.dataset.num?Number(el.value):el.value;calPaint()},
hexFromPicker(el){document.getElementById('hexInput').value=el.value},
acct(a,b){if(ACC)ACC.act(a,b)}
};
const EL_ACTS={draftName:1,draftSet:1,hexFromPicker:1};
function dispatchAction(attr,e){for(let el=e.target;el&&el.nodeType===1;el=el.parentElement){const name=el.getAttribute(attr);if(!name)continue;const d=el.dataset;const args=[d.a,d.b,d.c];if(d.v)d.v.split(',').forEach(x=>{const k=x.split(':');args[+k[0]]=k[1]==='el'?el:el[k[1]]});const f=ACT[name];if(f){if(EL_ACTS[name])f(el);else f.apply(null,args)}else if(typeof window[name]==='function'&&name!=='dispatchAction')window[name].apply(null,args);else continue;break}}
document.addEventListener('error',e=>{const t=e.target;if(t&&t.classList&&t.classList.contains('vthumb'))t.style.display='none'},true);
bindGlobalDrop();
if(MAS)MAS.init({state:()=>state,save,render:()=>render(),toast,esc,jsq,hx,metaOf,peekMeta,topicBlocks,videoOf,hasPractice,baseTopic,curSubject,topicTop:()=>topicTop,playing:()=>playingVideo,done:topicDone,paused:planPaused,refuse:refusePaused,checkLock:cpLock,checks:cpOn});
function membershipChanged(){
  try{window.StudyHallPay?.accountChanged()}catch(e){console.warn('Membership status could not be read')}
}
if(PRO)PRO.init({acc:ACC,esc,hx,toast,go,render:()=>render(),view:()=>state.view,setView(v){state.view=v},scene:()=>meadowScene(),theme:()=>flag('themes')?{id:state.settings.theme,mode:state.settings.themeMode,tone:resolveTone(state.settings.themeMode),list:THEME_LIST,name:(THEME_LIST.find(t=>t[0]===state.settings.theme)||['',''])[1]}:null});
if(ACC)membershipChanged();
if(ACC)ACC.init({getState:()=>state,pauseTimer(next){if(next===STORE_KEY||!state.stopwatch.running)return;swRollover();/* may stop a forgotten timer itself */if(state.stopwatch.running)toggleStopwatch('start');else save()},unverified(){restoreCopy()},synced(){if(!gcAfterSync){gcAfterSync=true;gcFiles()}},refresh:tabCheck,isSaved:()=>!unsaved,loadedOk:()=>loadedOk,esc,render:()=>render(),update(){/* a redraw nobody asked for: a playing video or an open editor stays */if(!keepScreen())render();else if(PRO)PRO.paint()},adopt(m){/* the account never holds file contents: keep the ones this tab has */const files={},each=f=>state.subjects.forEach(s=>(s.materials||[]).forEach(x=>{if(x)f(x)}));each(x=>{if(x.dataUrl)files[x.id]=x.dataUrl});Object.keys(m).forEach(k=>{state[k]=m[k]});if(Array.isArray(state.subjects))each(x=>{if(!x.dataUrl&&x.stored!=='idb'&&files[x.id]){x.dataUrl=files[x.id];delete x.syncedNameOnly}});normalizeState();save();this.update()},switchStore(st,key,local){const was=state.view;if(st!==STORE||key!==STORE_KEY){/* Time earned on a Premium plan is kept with the account it belongs to. Nothing is written if its copy was already removed (shared computer, deleted account). */
if(!loadCorrupt&&swPlanEnd(Date.now(),true)){let there=null;try{there=STORE.getItem(STORE_KEY)}catch(e){}if(there!==null)save()}window.StudyHallIntakeUI?.leaveStore();discardEditor();ownerTurn++;document.querySelectorAll('#importJson').forEach(x=>{x.value=''})/* a backup shown as text belongs to the student who left */}STORE=st;STORE_KEY=key;loadCorrupt=false;try{window.StudyHallPay?.restore()}catch(e){}try{lastStored=baseText=STORE.getItem(key)}catch(e){}state=local===false?null:(local||load());normalizeState();baseText=baseText||JSON.stringify(state);state.view=PRO?PRO.nextView(was):'settings';try{if(!loadCorrupt)save()}catch(e){}membershipChanged()}});
state.view=PRO&&ACC&&ACC.wantsSettings()?'auth':(ACC&&((ACC.wantsSettings&&ACC.wantsSettings())||(flag('billing')&&window.StudyHallPremium?.returning?.())))?'settings':'dashboard';
if(!loadCorrupt&&state.subjects.length){try{save()}catch(e){}}
render();
migrateFiles();startCopies().then(()=>{if(!(ACC&&ACC.storage()))gcFiles()}); /* first bring back a lost plan, then remove files nothing names. Signed in: after the first sync, because plans may still be on their way from the account */
['click','change','input'].forEach(t=>document.addEventListener(t,e=>dispatchAction('data-'+t,e)));
document.addEventListener('toggle',e=>{const el=e.target;if(!el||!el.getAttribute)return;const tg=el.getAttribute('data-toggle');if(tg==='moreOpen'||tg==='calOpen'){if(draft)draft[tg]=el.open}else dispatchAction('data-toggle',e)},true);
document.addEventListener('click',e=>{const m=document.querySelector('details.tmenu[open]');if(m&&!m.contains(e.target))m.open=false});
window.addEventListener('storage',onOtherTab);window.addEventListener('beforeunload',e=>{if(unsaved||nameOnly)e.preventDefault()});['pointerdown','keydown'].forEach(t=>document.addEventListener(t,swTouched,true));
window.addEventListener('scroll',updateToTop,{passive:true});window.addEventListener('scroll',oneSpy,{passive:true});document.addEventListener('focusin',e=>{const x=onePage()&&e.target.closest&&e.target.closest('.tc-page .tc-sec');if(x)lastSec=x.id.slice(4)});window.addEventListener('scroll',onSchedScroll,{passive:true});window.addEventListener('scrollend',()=>{spyLock=0;spyUpdate()});
renderTimer();updateToTop();if(swForgot||swClosed){if(!loadCorrupt)save();sayForgot()}
/* installable, works offline after one online visit (sw.js, flag `pwa`); turning the flag off removes the worker and its caches */
function pwaInit(){if(!('serviceWorker' in navigator)||!/^https?:$/.test(location.protocol))return;if(flag('pwa')){navigator.serviceWorker.register('sw.js').catch(()=>{})}else{navigator.serviceWorker.getRegistrations().then(rs=>Promise.all(rs.filter(r=>r.scope===new URL('./',location.href).href).map(r=>r.unregister()))).then(()=>window.caches?caches.keys().then(ks=>Promise.all(ks.filter(k=>k.indexOf('studyhall-')===0).map(k=>caches.delete(k)))):0).catch(()=>{})}}
/* Mobile (Thread 7): ask the browser to keep this site's data (it never reads, moves or changes saved data), and a dismissible "install this app" hint (flag installHint, off until Kyle approves screenshots). */
var persistTried,deferredInstall;
function persistInit(){if(persistTried||!flag('persistStorage')||!state.subjects.length)return;persistTried=true;try{if(navigator.storage&&navigator.storage.persist&&navigator.storage.persisted){navigator.storage.persisted().then(p=>{if(!p)return navigator.storage.persist()}).catch(()=>{})}}catch(e){}}
function isStandalone(){try{return window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true}catch(e){return false}}
function isIOSLike(){return /iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)}
function installHintDue(){try{if(!flag('installHint')||!state.subjects.length||isStandalone()||localStorage.getItem('studyMeadow_installHint')==='1')return false;return window.matchMedia('(pointer: coarse)').matches}catch(e){return false}}
function installHintHTML(){if(!installHintDue())return '';let body,btn='';if(deferredInstall){body='Install StudyMeadow to open it like an app, use it offline, and help keep your plans safe on this phone.';btn='<button class="btn btn-small" onclick="installApp()">Install app</button> '}else if(isIOSLike()){body='Add StudyMeadow to your Home Screen: tap the Share button, then Add to Home Screen. It opens like an app and your plans are less likely to be cleared by Safari.'}else{body='To open StudyMeadow like an app, open your browser menu and choose Install app or Add to Home screen.'}return '<div class="card" role="region" aria-label="Install the app" style="margin-bottom:var(--s3)"><b>Use StudyMeadow like an app</b><div class="small" style="margin:4px 0 10px">'+body+'</div>'+btn+'<button class="btn-ghost btn-small" onclick="dismissInstallHint()">Not now</button></div>'}
function dismissInstallHint(){try{localStorage.setItem('studyMeadow_installHint','1')}catch(e){}render()}
function installApp(){const p=deferredInstall;if(!p)return;deferredInstall=null;try{p.prompt();p.userChoice.then(()=>render()).catch(()=>render())}catch(e){render()}}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredInstall=e;if(installHintDue()&&typeof render==='function'&&state&&state.view==='dashboard')render()});
window.addEventListener('appinstalled',()=>{deferredInstall=null;try{localStorage.setItem('studyMeadow_installHint','1')}catch(e){}});

pwaInit();

