/* StudyMeadow topic catalog: sociology and anthropology (kind psych), linguistics (kind lang), criminal justice and law (kind gov),
   plus a few psychology topics that outlines list on their own. Levels: 1 intro, 2 standard, 3 advanced / second course, 4 college. See intake.js (addCatalog). */
(function (root) {
const I = root.StudyHallIntake || require('../intake.js');
I.addCatalog('psych', `
# ---- Sociology in depth (the one-topic overview is ps_soc1) ----
so_theory|Sociological theories and perspectives|2|Sociology: foundations|ps_soc1|sociological theory;sociological perspectives;theoretical perspectives in sociology;structural functionalism;feminist theory;social constructionism;rational choice theory sociology
so_methods|Sociological research methods|2|Sociology: foundations|ps_soc1|sociological research methods;research methods in sociology;ethnography;participant observation;qualitative and quantitative research;content analysis sociology
so_culture|Culture, norms and values|2|Sociology: culture and society|ps_soc1|culture and society;norms and values;material and nonmaterial culture;cultural diffusion;cultural lag;popular culture and high culture;language and culture sociology;cultural universals
so_self|Socialization and the self|2|Sociology: culture and society|so_culture|looking-glass self;cooley;mead and the self;generalized other;resocialization;total institutions;goffman;presentation of self;dramaturgy;gender socialization
so_groups|Groups, networks and organizations|2|Sociology: groups and institutions|ps_soc1|formal organizations;bureaucracy;weber's bureaucracy;iron law of oligarchy;mcdonaldization;group dynamics sociology;groups and organizations;social groups;social networks sociology;groupthink;organizational culture sociology
so_deviance|Deviance, crime and social control|2|Sociology: groups and institutions|ps_soc1|sanctions and social control;stigma;white-collar crime;organized crime;victimless crimes;broken windows theory;crime statistics sociology;formal and informal social control
so_class|Social class, wealth and poverty|2|Sociology: inequality|ps_soc1|poverty line;working class;middle class;upper class;class system;income and wealth inequality;absolute and relative poverty;feminization of poverty;culture of poverty;global stratification;social class in america;social inequality and poverty
so_race|Race, ethnicity and discrimination|2|Sociology: inequality|ps_soc1|racism;prejudice and discrimination;institutional racism;segregation;assimilation;racial formation;ethnic conflict;white privilege;race and ethnic relations;racial inequality
so_gender|Gender and sexuality in society|2|Sociology: inequality|ps_soc1|gender roles;sexism;patriarchy;gender inequality;gender pay gap;waves of feminism;sexual orientation sociology;glass ceiling;sex and gender;sex, gender and sexuality
so_family|The family and marriage|2|Sociology: institutions|ps_soc1|family structures;nuclear family;extended family;marriage and divorce;cohabitation;single-parent families;domestic violence sociology;family diversity;family and marriage;the family
so_edu|Education in society|2|Sociology: institutions|ps_soc1|hidden curriculum;tracking in schools;credentialism;educational inequality;school segregation;functions of education;cultural capital;bourdieu;sociology of education
so_religion|Religion in society|2|Sociology: institutions|ps_soc1|sacred and profane;religiosity;secularization;sects and cults;church-sect typology;civil religion;protestant ethic;religious fundamentalism;sociology of religion;education and religion
so_health|Health, illness and medicine in society|3|Sociology: institutions|ps_soc1|sick role;medicalization;health disparities;social epidemiology;healthcare systems;social determinants of health;medical sociology;health and medicine
so_age|Aging and the life course|3|Sociology: institutions|ps_soc1|ageism;aging and the elderly;life course;gerontology;retirement;generations;sociology of aging
so_demog|Population, demography and cities|3|Sociology: change|ps_soc1|fertility and mortality;population growth theories;malthus;suburbs and gentrification;urban sprawl;megacities;rural-urban migration;demographic transition sociology;demography and urbanization
so_change|Social movements and social change|3|Sociology: change|ps_soc1|resource mobilization;relative deprivation;new social movements;collective action;modernization theory;social change and movements;revolution sociology;collective behavior and social movements
so_global|Globalization and development|3|Sociology: change|so_class|dependency theory;global inequality;transnational corporations;world systems theory;world systems analysis;development and underdevelopment;globalization and social change
so_work|Work, economy and occupations|3|Sociology: institutions|so_class|division of labor;alienation;deindustrialization;occupations and professions;gig economy;labor unions sociology;capitalism and socialism sociology;sociology of work
so_media|Media, technology and society|3|Sociology: change|ps_soc1|mass media sociology;digital divide sociology;social media and society;media effects;technological determinism;cyberbullying
so_power|Power, authority and the state|3|Sociology: institutions|ps_soc1|power and authority;weber's types of authority;power elite;c wright mills;political sociology;charismatic authority;legal-rational authority
so_env|Environment and society|3|Sociology: change|ps_soc1|environmental sociology;environmental justice;risk society;human ecology
# ---- Anthropology ----
an_intro|Anthropology and its four fields|2|Anthropology|ps_soc1|anthropology;cultural anthropology;physical anthropology;biological anthropology;linguistic anthropology;fields of anthropology;holistic approach anthropology
an_field|Ethnography, fieldwork and cultural relativism|3|Anthropology|an_intro|cultural anthropology and fieldwork;anthropological fieldwork;emic and etic;ethnographic method;key informants;thick description;malinowski;boas;margaret mead
an_kin|Kinship, marriage and descent|3|Anthropology|an_intro|kinship and descent;descent groups;lineages;patrilineal and matrilineal;kinship terminology;bridewealth;polygyny and polyandry;exogamy and endogamy;incest taboo;kinship systems
an_econ|Subsistence, exchange and economy|3|Anthropology|an_intro|foraging and hunter-gatherers;pastoralism;horticulture;intensive agriculture;reciprocity;potlatch;kula ring;redistribution;modes of subsistence;gift exchange
an_politics|Political organization: bands to states|3|Anthropology|an_intro|bands tribes chiefdoms and states;egalitarian societies;big man;political organization anthropology;stateless societies;social control anthropology
an_religion|Religion, ritual and myth|3|Anthropology|an_intro|rites of passage;van gennep;shamanism;totemism;witchcraft and magic;ritual and symbol;myth and religion anthropology;liminality;victor turner
an_primates|Primates and human evolution|3|Anthropology|an_intro|primatology;hominins;australopithecus;homo erectus;neanderthals;origins of homo sapiens;bipedalism;fossil hominins;primate behavior
an_archaeology|Archaeology: methods and record|3|Anthropology|an_intro|archaeology methods;archaeological methods;stratigraphy;radiocarbon dating;artifacts and features;excavation;cultural resource management;archaeological survey
an_origins|Origins of agriculture, cities and states|3|Anthropology|an_archaeology|neolithic revolution;domestication of plants and animals;rise of cities;early states;origins of agriculture;complex societies
an_lang|Language, culture and thought|3|Anthropology|an_intro|linguistic relativity;sapir-whorf hypothesis;language and thought anthropology;ethnolinguistics
# ---- Psychology topics that outlines list separately ----
ps_stress|Stress, coping and health psychology|3|Psychology: health|ps_motiv|stress and health;stress and coping;general adaptation syndrome;selye;health psychology;coping strategies;psychoneuroimmunology;type a personality;burnout;lazarus appraisal
ps_positive|Positive psychology and well-being|3|Psychology: motivation and emotion|ps_motiv|positive psychology;subjective well-being;flow state;seligman;happiness research;resilience psychology;learned optimism;character strengths
ps_bias|Cognitive biases, heuristics and decision making|3|Psychology: cognition|ps_cog|cognitive biases;availability heuristic;representativeness heuristic;anchoring;confirmation bias;framing effect;overconfidence;hindsight bias;kahneman and tversky;decision making psychology
ps_io|Industrial-organizational psychology|3|Psychology: applications|ps_social|industrial-organizational psychology;i/o psychology;personnel selection;job satisfaction;leadership psychology;workplace motivation psychology;organizational psychology
ps_forensic|Forensic and applied psychology|3|Psychology: applications|ps_disorders|forensic psychology;eyewitness testimony;criminal profiling;competency to stand trial;jury decision making;psychology and law
ps_emotion|Theories of emotion|3|Psychology: motivation and emotion|ps_motiv|james-lange theory;cannon-bard theory;schachter-singer two-factor theory;facial feedback hypothesis;display rules;theories of emotion;amygdala and fear
ps_moral|Moral and social development|3|Psychology: development|ps_dev|kohlberg moral development;preconventional morality;postconventional morality;gilligan;attachment styles;ainsworth strange situation;harlow monkeys;parenting styles;baumrind
`);
I.addCatalog('lang', `
# ---- Linguistics ----
lx_phon|Phonetics and phonology|3|Linguistics|lg_sound|phonetics;phonology;phonemes;ipa;international phonetic alphabet;allophones;minimal pairs;place and manner of articulation;articulatory phonetics
lx_morph|Morphology: how words are built|3|Linguistics|lg_sound|morphology;morphemes;affixes;inflection and derivation;compounding;word formation;free and bound morphemes
lx_syntax|Syntax and sentence structure|3|Linguistics|lx_morph|syntax;syntax trees;phrase structure;constituents;transformational grammar;chomsky;parse trees;generative grammar
lx_sem|Semantics and pragmatics|3|Linguistics|lx_syntax|semantics;pragmatics;implicature;speech acts;grice's maxims;deixis;lexical semantics;presupposition
lx_acq|Language acquisition|3|Linguistics|lx_phon|first language acquisition;critical period hypothesis;second language acquisition;babbling;child language development;universal grammar;language acquisition
lx_socio|Sociolinguistics|3|Linguistics|lx_syntax|sociolinguistics;dialects;registers;code-switching;language variation;pidgins and creoles;language and identity;diglossia;language and gender
lx_hist|Historical linguistics and language families|4|Linguistics|lx_phon|historical linguistics;language families;proto-indo-european;sound change;comparative method;etymology;language death;language change
lx_brain|Psycholinguistics and neurolinguistics|4|Linguistics|lx_syntax|psycholinguistics;neurolinguistics;broca's area and wernicke's area;aphasia;language processing;sentence comprehension;lateralization of language
lx_comp|Computational linguistics and NLP|4|Linguistics|lx_syntax|computational linguistics;natural language processing;corpus linguistics;machine translation;speech recognition
`);
I.addCatalog('gov', `
# ---- Criminal justice ----
cj_intro|The criminal justice system|1|Criminal justice: foundations|gv_const|criminal justice system;stages of the criminal justice process;police courts and corrections;crime control model;due process model;criminal justice overview;intro to criminal justice
cj_crime|Crime and how it is measured|1|Criminal justice: foundations|cj_intro|uniform crime reports;nibrs;victimization surveys;ncvs;types of crime;felony and misdemeanor;crime rates;dark figure of crime;crime statistics
cj_theory|Criminology theories|2|Criminal justice: foundations|cj_crime|criminology;criminology theories;criminological theories;classical school criminology;positivist school;biological theories of crime;social learning theory crime;routine activity theory;social disorganization theory;general strain theory;control theory;hirschi
cj_police|Policing|2|Criminal justice: police|cj_intro|police and policing;law enforcement;history of policing;community policing;policing models;police discretion;use of force;police misconduct;problem-oriented policing
cj_4th|Search and seizure: the Fourth Amendment|2|Criminal justice: police|cj_police gv_billrights|fourth amendment;probable cause;search warrants;exclusionary rule;terry stop;stop and frisk;reasonable suspicion;warrantless searches;plain view doctrine;mapp v. ohio;terry v. ohio;criminal procedure and the fourth amendment
cj_rights|Rights of the accused: Fifth and Sixth Amendments|2|Criminal justice: courts|cj_4th|miranda rights;miranda v. arizona;self-incrimination;double jeopardy;right to counsel;gideon v. wainwright;speedy trial;confrontation clause;grand jury;due process in criminal cases
cj_courts|The court system|2|Criminal justice: courts|cj_intro gv_judicial|court system;state and federal courts;trial courts;appellate courts;court jurisdiction;judges and prosecutors;public defenders;plea bargaining;the courts
cj_trial|The criminal trial process|2|Criminal justice: courts|cj_courts|arraignment;bail and bond;indictment;jury selection;voir dire;burden of proof;beyond a reasonable doubt;hearsay in trials;verdict;criminal trial process
cj_sentence|Sentencing and punishment|2|Criminal justice: corrections|cj_trial|sentencing;sentencing guidelines;mandatory minimums;retribution;deterrence;rehabilitation;incapacitation;capital punishment;death penalty;three strikes laws
cj_corr|Corrections: prisons, probation and parole|2|Criminal justice: corrections|cj_sentence|corrections;prisons and jails;probation and parole;mass incarceration;prison reform;recidivism;community corrections;private prisons;prisoner reentry;solitary confinement;corrections and sentencing
cj_juv|Juvenile justice|2|Criminal justice: corrections|cj_courts|juvenile justice;juvenile courts;in re gault;juvenile delinquency;juvenile offenders;juvenile detention;school-to-prison pipeline
cj_victim|Victims and restorative justice|3|Criminal justice: corrections|cj_crime|victimology;victims' rights;restorative justice;crime victims;victim services
cj_forensic|Forensic science|2|Criminal justice: investigation|cj_intro|forensic science;forensics;fingerprint analysis;dna evidence;crime scene investigation;trace evidence;ballistics;forensic toxicology;chain of custody
cj_cyber|Cybercrime, terrorism and homeland security|3|Criminal justice: investigation|cj_crime|cybercrime;identity theft;terrorism;homeland security;computer crime;digital forensics
cj_whitecollar|White-collar and organized crime|3|Criminal justice: investigation|cj_crime|fraud and embezzlement;money laundering;corporate crime;organized crime groups;insider trading
cj_ethics|Ethics and professionalism in criminal justice|3|Criminal justice: foundations|cj_intro|police ethics;ethics in criminal justice;corruption in law enforcement;professional ethics criminal justice;discretion and ethics
# ---- Law ----
lw_intro|Introduction to law and legal systems|2|Law: foundations|gv_const|sources of law;common law;civil law systems;statutory law;case law;legal precedent;legal reasoning;legal system;introduction to law
lw_contract|Contract law|3|Law: private law|lw_intro|contract law;offer and acceptance;consideration in contracts;breach of contract;contract remedies;statute of frauds;contract formation;contract damages;business law and contracts
lw_tort|Tort law|3|Law: private law|lw_intro|tort law;negligence;duty of care;intentional torts;strict liability;defamation;product liability;proximate cause;tort liability
lw_property|Property law|3|Law: private law|lw_intro|property law;real property;landlord and tenant law;easements;adverse possession;intellectual property law;patents and trademarks
lw_criminal|Criminal law: elements and defenses|3|Law: public law|lw_intro|criminal law;mens rea;actus reus;murder and manslaughter;theft and burglary;insanity defense;self-defense law;elements of a crime;defenses to crime;homicide law
lw_constitutional|Constitutional law|4|Law: public law|lw_intro gv_cases_rights|constitutional law;due process clause;equal protection clause;incorporation doctrine;commerce clause law;first amendment law;constitutional interpretation
lw_civpro|Civil procedure|4|Law: procedure|lw_intro|civil procedure;civil discovery;summary judgment;statute of limitations;class action lawsuits;legal standing;pleadings and motions
lw_evidence|Evidence law|4|Law: procedure|lw_intro|rules of evidence;admissibility of evidence;expert testimony;evidentiary privileges;relevance and hearsay
lw_family|Family law|4|Law: private law|lw_intro|family law;divorce law;child custody;child support;adoption law
lw_employ|Employment and labor law|4|Law: private law|lw_intro|employment law;labor law;at-will employment;employment discrimination law;title vii;wage and hour laws;workplace safety law
lw_admin|Administrative law|4|Law: public law|lw_constitutional|administrative law;administrative agencies;rulemaking;chevron deference;agency regulation
lw_intl|International and human rights law|4|Law: public law|lw_intro|international law;treaties;geneva conventions;international court of justice;human rights law;law of war
lw_writing|Legal writing, research and ethics|4|Law: skills|lw_intro|legal writing;irac;case briefing;legal research;professional responsibility;attorney-client privilege;legal ethics;brief writing
`);
})(typeof window !== 'undefined' ? window : globalThis);
