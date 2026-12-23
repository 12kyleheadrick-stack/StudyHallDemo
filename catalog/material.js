/* StudyMeadow: which built-in material a recognized topic gets.
   The library is matched by words, and a word can mean different things: "system" is algebra in "Systems of equations" but not in "The endocrine system".
   So app.js (materialOf) first asks the topic map (intake.js) WHICH topic this is and in WHICH subject, and only then looks for material of that subject.

   TOPIC_KINDS: for a topic of this kind (left), library entries of these kinds may be used, best first.
   TOPIC_MATERIAL: corrections for topics whose own name still finds the wrong entry. Topic id -> one of
     0            no built-in material fits. Better none than the wrong subject.
     'other id'   use the same material as that topic.
     '=words'     use the library entry these exact words find.
     '~pattern'   use the generated math practice with exactly this pattern (QLIB in app.js, catalog/qlib-math.js). Works in TOPIC_WORDS too.
   TOPIC_WORDS, PLAN_KINDS, NEAR_KINDS: see each table.
   tests/material.test.js checks that every row points at a real topic and real material. */
(function (root) {
  root.TOPIC_KINDS = {
    math: ['math'], physics: ['physics'], chemistry: ['chemistry', 'physics'], biology: ['biology'], earth: ['earth', 'physics', 'biology', 'chemistry'],
    history: ['history'], gov: ['history'], econ: ['history', 'business'], geog: ['history'], psych: ['psychology'], cs: ['cs'], business: ['business', 'history'],
    eng: ['physics', 'cs'], phil: ['philosophy', 'phil'], art: ['art'], english: ['english'], lang: [], study: []
  };
  root.TOPIC_MATERIAL = {
    /* pre-algebra and algebra */
    primes: '~types of numbers', counting: '~combinatorics|counting techniques|^permutations?( and combinations)?$|^combinations?$', similarity: 'ratios', interest: 'finmath', meanmed: 'stats',
    compound: 'prob', m_interval: 'ineq', md_inequapps: 'ineq', md_absextrema: 'extrema', lineq: 'md_twostep', md_ratetime: 'md_literal',
    slope: '~^slope practice$', lines: '~^line equation practice$', md_ptslope: '~^line equation practice$', m_slopeapps: '~^line equation practice$',
    rational: '~^rational expression practice$', rationaleq: '~^rational equation practice$', rationalfn: '~^asymptote practice$', md_asymptote: '~^asymptote practice$',
    varyio: '~^variation practice$', poly: '~^polynomial operation practice$', md_polyops: '~^polynomial operation practice$', polydiv: '~^polynomial division practice$', remfactor: '~^polynomial division practice$', radeq: '~^radical equation practice$', pascal: '~^expansion practice$',
    /* geometry and trigonometry */
    geobasics: '~^angle practice$', trianglesum: '~^angle practice$', md_angles: '~^angle practice$', lawcos: 'lawsin', md_circleangles: 'circlethm', circles1: '~^circle measure practice$', md_circlearea: '~^circle measure practice$',
    congruence: 0, md_triproof: 0, md_similar2: 'ratios', md_trianglecenters: 0, transfm: 'coord', md_transform2: 'coord', m_geometryloci: 'coordgeo', md_coordproof: 'coordgeo', m_3dgeo: 'mvec', m_geomdiff: 0,
    /* calculus and beyond */
    power: '~^power rule practice$', diffdef: 'deriv', logdiff: 'explogderiv', invderiv: 0, invtrigderiv: 0, md_firstderiv: 'extrema', md_slopefield: 'diffeq', mc_diffeq2: 'diffeq', defint: 'ftc', mc_appint: 'volrev',
    m_intapps: '~applications of integration', mc_techn: 'usub', m_odesys: 'diffeq', m_ode2: 0, ml_ode: 'diffeq', ml_ode2: 0, ml_laplace: 0, m_laplace: 0, m_pde: 0, amplitude: 'trig',
    linalg: 'ml_vecspace', lintrans: 'matrices', ml_matalg: 'matrices', m_matrixapps: 'matrices', m_oprs: 0, mp_optim: 0, mp_combin2: 'm_combin',
    /* statistics */
    sampdist: 'hyptest', mx_sampling2: 'hyptest', md_typeerr: 'hyptest', m_limit: 0, m_dists: '~common probability distributions', mx_distrib: '~common probability distributions', binomial: '~common probability distributions', md_geomdist: 0,
    m_timeseries: 0, m_regression: 'bivar', md_dataproblems: 'bivar', md_regrinf: 'bivar', mx_twovar: 'bivar', mx_probmodels: 'prob', m_dataanalysis: 'stats',
    /* biology, anatomy and physiology */
    bd_sexlink: 'mendel', ad_gi: 'digestive', bd_embryo: 'development', mb_metabolism: 'bacteria', pa_injury: 0, ad_muscletype: 'muscular', bd_chemiosmosis: 'cellresp', cb_trafficking: 'endomem', mo_regulation: 'generegul', bi_molevo: 'phylo', bi_behav: 'animbehav',
    /* chemistry, physics, earth science */
    cd_lab: 'mixtures', labskills: 'cd_measure', ed_pollution: 'airpoll', cx_analytic2: 'ch_analytical', oc_acid: 'orgrxn', netionic: 'rxntypes', cx_rxn2: 'rxntypes', cd_thermo: 'thermo', cd_hybrid: 'ch_mo', cd_periodgroups: 'periodic', cx_soln2: 'colligative', solubility: 0, ch_thermo2: 'entropy',
    moi: 'torque', angmom: 'torque', px_rotdyn: 'torque', magforce: 'pd_magnetism2', ph_central: 'gravlaw', ph_escape: 'gravlaw', ph_varforce: 'workenergy', px_workvar: 'workenergy', pd_circular2: 'circular', idealgas: 'gases', ph_gaskin: 'gases', pd_gaslaw: 'gases', elecpower: 'phpower', ph_capdiel: 'efield',
    pd_momcons: 'momentum', pd_relativity2: 'relativity', px_relat2: 'relativity', px_nuclear2: 'nuclearphys', ph_physopt: 'lightwave', px_wave2: 'lightwave', superpos: 'lightwave', ph_emwave: 'emspectrum', pd_modern: 'photoelec', px_quant: 'photoelec',
    energyres: 'envrelations', es_resources: 'envrelations', ed_energy2: 'envrelations', ev_energyapp: 'envrelations', ev_ecosys: 'ecology', ed_ocean: 'oceans', quakes: 0, ed_seismic: 0,
    /* history, government, economics, business */
    wh_ea_repub: 'wh_ea_prc', he_scirev: 'wh_scirev', hu_market: 'us_market', hd_us_harlem: 'us_twenties', us_urban: 'us_urbanhist', gg_urban: 0,
    ec_adas: 0, ecd_aggdemand: 0, ecd_srlr: 0, ec_money: 'ecd_banking', ecd_factormkt: 'ec_factor', ac_liab: 0, fn_bonds: 0, fn_deriv: 0,
    /* psychology, sociology, computer science, engineering, the rest */
    ps_neuro: 'pd_neurotrans', pd_brainparts: 'pd_neurotrans', pd_therapy: 'ps_treat', ps_genetics: 0, an_primates: 'an_biological', so_work: 0, so_power: 0, st_mem: 'ps_memory',
    cs_inherit: 'cs_oop', cy_pyoop: 'cs_oop', cy_apcsa: 'cs_oop', cs_repr: '=binary', cd_binary: '=binary', cs_basics: 'cs_arch', cd_hardware: 'cs_arch', cy_arch2: 'cs_arch', cd_osproc: 'cs_par', cs_os: 'cs_par', cy_os2: 'cs_par', cy_cpp: 0, cs_dist: 'cy_cloud',
    en_stat_cent: 'torque', en_dyn_rigid: 'torque', en_stat_beam: 0, ar_renaiss: 'wh_renaissance', st_present: 'en_speak', pd_pers: '=personality'
  };
  /* Wordings where the topic map names a wider, second or wrong topic: [kind of the topic or of the plan, words, topic id or 0]. The first match wins. */
  root.TOPIC_WORDS = [
    ['other', /^(alpha|beta)$/i, 0], ['other', /executive functions?/i, 0], ['other', /^(the )?kidneys?$/i, 'urinary'], ['biology', /^(the )?kidneys?$/i, 'urinary'], ['other', /^(sequences (and|&) )?series$/i, 'seriesum'],
    /* algebra */
    ['math', /systems? of (linear )?inequalit/i, 'sysineq'], ['math', /(quadratic|nonlinear|non-linear) inequalit/i, 'quadineq'], ['math', /\blinear inequalit/i, 'ineq'], ['math', /word problems?.*\bsystems?\b|\bsystems?\b.*word problems?/i, 'systems'], ['math', /equations?.*(from|given|through) (two|2|a) points?/i, 'md_ptslope'], ['math', /^irrational (numbers?|functions?|expressions?|equations?)$/i, 0], ['math', /\brational (and|&|vs\.?|or) irrational/i, 'fractions'],
    ['math', /^(?!.*(exponential|logarithm|trig|tangent)).*(\bholes?\b|asymptote)/i, 'rationalfn'], ['math', /variables? on (both|each) sides?/i, 'lineq'], ['math', /circles?.*(standard|general) form|(standard|general) form.*circles?/i, 'circleeq'], ['math', /^standard form$/i, 0], ['math', /\blinear (vs\.?|versus|and|or) exponential/i, 'expfn'],
    ['math', /\bfactor(s|ing|ise|ize)?\b(?! theorem).*\b(poly|bi|tri|mo)nomials?|(poly|bi|tri|mo)nomials?.*\bfactor(s|ing)?\b(?! theorem)/i, 'factor'], ['math', /(poly|bi|tri|mo)nomial equations?|solv(e|ing) (poly|tri)nomials?/i, 'rootsz'],
    ['math', /(divid(e|ing)|division of|long division).*(poly|bi|tri|mo)nomials?|(poly|bi|tri|mo)nomials? (long )?division/i, 'polydiv'], ['math', /^foil\b/i, 'poly'], ['math', /factored form/i, 'factor'], ['math', /model(l)?ing with functions/i, 'words'], ['math', /graph.*quadratic|quadratic.*(graph|intercept)|intercepts? .*(quadratic|parabola)/i, 'md_quadgraph'], ['math', /polynomial.*intercepts?|intercepts?.*polynomial/i, 'polygraph'], ['math', /rational.*intercepts?|intercepts?.*rational/i, 'rationalfn'], ['math', /^log(arithmic)? functions?/i, 'logs'], ['math', /slopes?.*intercept/i, 'lines'], ['other', /^(finding |find )?(the )?zeros?$/i, '~intercept|zeros?\\b|linear'], ['math', /^(?!.*(theorem|regression|\barcs?\b|trig|sine|tangent|\blog|exponential)).*\bintercepts?\b/i, '~intercept|zeros?\\b|linear'], ['math', /(repeating|terminating) decimals/i, 'fracdec'], ['cs', /decimals? to binary|binary to decimal/i, 'cs_repr'], ['physics', /\blinear (models?|functions?)/i, 0], ['chemistry', /\blinear (models?|functions?)/i, 0], ['psych', /^induction$/i, 0], ['math', /^(?!chinese).*(remainder|factor) theorem|synthetic division/i, 'polydiv'], ['math', /binomial (theorem|expansion)/i, 'pascal'], ['math', /^sequences$/i, 'arithseq'], ['math', /pascal.?s? triangle/i, 'pascal'],
    ['math', /^(operations with |adding |subtracting |multiplying |dividing |ordering |comparing |rounding )?decimals( operations)?$|decimal operations/i, 'decops'], ['math', /domain (and|&) range|domain of/i, 'domain'], ['math', /zeros? of (a )?functions?/i, '~intercept|zeros?\\b|linear'], ['math', /relations? (and|&|vs\.?) functions?|functions? (and|&) relations?/i, 'funcs'], ['math', /consecutive integers?/i, 'words'], ['math', /parent functions?/i, 'transform'], ['math', /functions? of (an |the )?angles?/i, 'trigfn'],
    ['math', /average rate of change/i, 'slope'], ['math', /^(growth|decay|growth (and|&) decay) functions?/i, 'expfn'], ['math', /(shifts?|shifting|translations?) of functions?|shifting functions/i, 'transform'], ['math', /functions? (and|&) log/i, 'logs'], ['other', /integral proteins?/i, 'transport'], ['biology', /integral proteins?/i, 'transport'], ['math', /systems?.*(three|3) variables/i, 'syseq3'], ['math', /(quadratic|linear.quadratic) systems/i, 'systems'], ['math', /famil(y|ies) of functions|function famil/i, 'transform'], ['math', /^linear models?|horizontal (and|&) vertical lines/i, 'lines'], ['math', /two.way (frequency |relative frequency )?tables?/i, 'categorical'],
    ['math', /^(distance.?,? )?rate(,? time)? problems/i, 'md_ratetime'], ['math', /^(mixture|work|age)( (and|&) (mixture|work|age))? (word )?problems/i, 'md_mixture'], ['math', /^standard deviation/i, 'stddev'], ['math', /zeros? of polynomials?/i, 'rootsz'], ['math', /^circles$/i, 'circleeq'], ['math', /^solv(e|ing) for (y|a variable)$/i, 'md_literal'], ['math', /^correlation(?! of random)/i, 'bivar'], ['math', /projectile/i, 'md_quadapps'], ['math', /properties of (real )?numbers/i, 'vars'],
    /* anatomy and physiology */
    ['biology', /anatomical (terms|terminology|position)|body planes|planes of the body|directional terms/i, 'anatterms'], ['biology', /^(the )?(five|5|special) senses$|^(the )?senses$|taste (and|&) smell|smell (and|&) taste/i, 'senses'], ['biology', /sensory (receptors?|systems?)/i, 'nr_sensory'], ['biology', /^(the )?(vision|sight)$/i, 'ad_eye'], ['biology', /^(the )?hearing\b/i, 'ad_ear'], ['biology', /^(taste|smell|olfaction|gustation)$/i, 'senses'], ['biology', /^(the )?kidney (anatomy|structure|function)/i, 'urinary'], ['biology', /mechanics of breathing|^breathing$/i, 'ad_airway'], ['biology', /^(the )?nerves$/i, 'nervous'], ['biology', /regional terms|abdominal (quadrants|regions)/i, 'anatterms'], ['biology', /muscle (fibers?|fibres?)/i, 'muscular'], ['biology', /nerve (fibers?|fibres?)/i, 'nervous'], ['biology', /(collagen|elastic|reticular) (fibers?|fibres?)/i, 'tissues'], ['other', /^induction$/i, 0],
    ['biology', /^(the )?(skull|cranium|spine|vertebral column|rib cage)$/i, 'ad_axial'], ['biology', /membrane potentials?/i, 'nr_electro'], ['biology', /^((upper|lower) (limb|body|leg|arm) muscles|(leg|arm) muscles|muscles of the .+)$/i, 'ad_musclemap'], ['biology', /^(male|female) reproductive (anatomy|system)/i, 'ad_repromale'], ['biology', /hardy.?weinberg/i, 'popgen'],
    ['psych', /\bneurons?\b/i, 'ps_neuro'], ['psych', /^genetics$/i, 'mendel'], ['chemistry', /half.?li(fe|ves)/i, 'cd_nuclear'], ['physics', /graphs? of motion|motion graphs?/i, 'kinematics'], ['econ', /^(the )?fed$/i, 'ec_monetary'], ['business', /supply chain|cash flow/i, 0],
    ['history', /french revolution/i, 'hd_wh_frrev'],
    ['history', /harlem/i, 'us_twenties'], ['history', /articles of confederation/i, 'us_confed'],
    ['math', /orthogonal(?! trajector)/i, 'ml_ortho'], ['math', /nonlinear (systems|equations)/i, 'systems'], ['math', /non-?linear functions?/i, 'graphs'], ['math', /translations|dilations/i, 'transfm'], ['math', /polynomial rings/i, 'm_abstract'], ['math', /circumference/i, 'circles1'],
    ['math', /percent word/i, 'percents'], ['math', /(exponential|logarithmic).*derivatives/i, 'explogderiv'], ['math', /multiple integrals/i, 'multint'], ['math', /^vectors$/i, 'mvec'],
    ['biology', /gene regulation/i, 'generegul'], ['biology', /cell communication/i, 'signaling'], ['biology', /recombinant dna/i, 'biotech'],
    ['chemistry', /kinetic molecular/i, 'ch_gaskin'], ['chemistry', /hybridization|sigma and pi/i, 'ch_mo'], ['chemistry', /cell potential/i, 'electrochem'], ['chemistry', /lipids|nucleic acids/i, 'oc_bio'], ['chemistry', /hydrogen atom/i, 'econfig'],
    ['physics', /electric potential energy/i, 'epot'], ['chemistry', /free energy/i, 'entropy'], ['chemistry', /cataly/i, 'kinetics'], ['biology', /cancer|oncogene/i, 'bi_cancer'],
    ['math', /two-variable data/i, 'bivar'], ['math', /one-variable data/i, 'stats'], ['math', /^combin(ations?|ing) (of )?functions/i, 'composite'], ['math', /^counting\b|^permutations|^combinations/i, 'm_combin'], ['math', /compound interest/i, 'finmath'], ['math', /tangent and velocity/i, 'deriv'], ['math', /compression/i, 0],
    ['history', /globali[sz]ation/i, 'wh_global'], ['history', /russian revolution|bolshevik/i, 'hd_wh_russrev'], ['history', /apartheid/i, 'wh_af_colonial'], ['history', /gandhi|indian independence/i, 'wh_sa_indep'], ['history', /absolutism|louis xiv/i, 'he_absolut'], ['history', /silk roads?/i, 'hw_silk'],
    ['gov', /environmental/i, 'es_policy'], ['gov', /critical thinking/i, 0], ['cs', /virtual memory|memory management/i, 'cs_arch'], ['psych', /deviance/i, 'so_deviance'], ['english', /goals|^modernism/i, 0],
    ['biology', /\bjoints\b/i, 'joints'], ['biology', /^(the )?eyes?$/i, 'ad_eye'], ['biology', /^(the )?ears?$/i, 'ad_ear'], ['biology', /blood (types?|groups?)(?!.*(genetic|inherit))/i, 'bloodcomp'], ['biology', /^membrane transport/i, 'transport'], ['math', /^(?!.*(integra|deriv|limit|partial)).*\brational functions?/i, 'rationalfn'], ['business', /derivatives|options/i, 0], ['physics', /density/i, 'density'], ['math', /inference for/i, 'hyptest'], ['psych', /research methods/i, 'ps_methods'], ['psych', /history and approaches/i, 'ps_history'], ['physics', /hooke/i, 'hooke'], ['econ', /production costs/i, 'ec_costs']
  ];
  /* Plan names the topic map puts under another subject ("Computer Architecture" is not art) or under none. */
  root.PLAN_KINDS = [['biology', /\ba ?(&|and|n) ?p\b/i], ['cs', /computer|operating systems?|database|algorithms?\b|data science/i], ['math', /differential equations|number theory|combinatorics/i], ['english', /grammar|public speaking/i], ['psych', /anthropolog/i]];
  /* The other subjects a plan may borrow material from. A topic that is only known in a subject outside this list gets nothing. Plans of no known subject may use any. */
  root.NEAR_KINDS = {
    math: ['physics', 'business', 'eng'], physics: ['eng', 'math', 'chemistry', 'earth'], chemistry: ['physics', 'biology'], biology: ['chemistry', 'psych'], earth: ['biology', 'physics', 'chemistry', 'geog', 'gov', 'phil'],
    history: ['gov', 'geog', 'econ', 'phil', 'art'], gov: ['history', 'econ'], econ: ['business', 'history', 'gov'], business: ['econ', 'gov', 'psych', 'math'], psych: ['biology', 'history', 'phil', 'gov', 'lang'], cs: ['math', 'eng'],
    eng: ['physics', 'chemistry', 'math'], geog: ['earth', 'econ', 'gov', 'history'], art: ['history'], phil: ['history', 'psych'], english: ['history'], lang: [], study: ['english', 'psych', 'math', 'physics', 'chemistry', 'biology', 'history', 'gov', 'phil']
  };
})(typeof window !== 'undefined' ? window : globalThis);
