/* StudyHall topic catalog: history (US and world), government and civics, geography, economics.
   Format: id | Topic name | level 1-5 | Module | prerequisite ids | other wording | w = generic wording. See addCatalog() in intake.js.
   Prerequisites in history are the chain of cause: an earlier era first. Wording that names a specific event is kept to one era so two topics do not both claim it. */
(function (SHI) {

SHI.addCatalog('history', `
# ----- United States history -----
colonial|Colonial America|1|US history: colonial era||jamestown, plymouth, pilgrims, thirteen colonies, puritans, mayflower, triangular trade, salem witch trials, new england colonies, middle colonies, southern colonies, indentured servants
usnative|Native Americans and European contact|1|US history: colonial era||columbian exchange, european exploration of the americas, conquistadors, indigenous peoples, native american cultures, columbus
revcauses|Causes of the American Revolution|2|US history: revolution|colonial|french and indian war, stamp act, townshend acts, boston tea party, boston massacre, taxation without representation, intolerable acts, proclamation of 1763, sons of liberty, common sense
revwar|The Revolutionary War|2|US history: revolution|revcauses|american revolution, declaration of independence, saratoga, yorktown, valley forge, treaty of paris 1783, continental army, george washington, loyalists and patriots
articles|Articles of Confederation and the Constitution|2|US history: new nation|revwar|articles of confederation, shays' rebellion, constitutional convention, federalists, anti-federalists, great compromise, three-fifths compromise, federalist papers, ratification of the constitution
earlyrepublic|The early republic|2|US history: new nation|articles|washington's presidency, alexander hamilton, alien and sedition acts, louisiana purchase, marbury v. madison, war of 1812, era of good feelings, monroe doctrine, whiskey rebellion
jackson|Jacksonian democracy|3|US history: growth|earlyrepublic|andrew jackson, trail of tears, indian removal act, nullification crisis, spoils system, bank war, second great awakening
expansion|Westward expansion and Manifest Destiny|3|US history: growth|earlyrepublic|manifest destiny, oregon trail, mexican-american war, texas annexation, gold rush, lewis and clark, homestead act, transcontinental railroad, mexican cession
marketrev|The market revolution|3|US history: growth|earlyrepublic|cotton gin, erie canal, lowell mills, eli whitney, steamboat, early industrialization in america, canals and railroads
reform|Antebellum reform movements|3|US history: growth|jackson|abolitionism, seneca falls convention, temperance movement, transcendentalism, horace mann, dorothea dix, underground railroad, frederick douglass, abolitionist movement
slavery|Slavery and the road to the Civil War|3|US history: Civil War era|expansion reform|slavery in america, missouri compromise, compromise of 1850, fugitive slave act, kansas-nebraska act, dred scott, bleeding kansas, john brown, uncle tom's cabin, election of 1860, secession
civilwar|The Civil War|3|US history: Civil War era|slavery|gettysburg, antietam, emancipation proclamation, sherman's march, fort sumter, union and confederacy, ulysses grant, robert e. lee, appomattox, anaconda plan
recon|Reconstruction|3|US history: Civil War era|civilwar|13th amendment, 14th amendment, 15th amendment, freedmen's bureau, black codes, carpetbaggers, ku klux klan, sharecropping, jim crow, compromise of 1877, andrew johnson impeachment
gilded|The Gilded Age and industrialization|4|US history: industrial age|recon marketrev|robber barons, carnegie, rockefeller, standard oil, monopolies and trusts, labor unions, haymarket, pullman strike, knights of labor, sherman antitrust act, political machines, tammany hall
immig|Immigration and urbanization|4|US history: industrial age|gilded|ellis island, angel island, nativism, chinese exclusion act, immigrants in america, urbanization, melting pot, settlement houses, jacob riis, tenements
populism|Populism and the closing of the frontier|4|US history: industrial age|gilded|populist party, the grange, william jennings bryan, cross of gold, free silver, plains indian wars, wounded knee, dawes act, farmers' alliance
progressive|The Progressive Era|4|US history: early 20th century|gilded|muckrakers, theodore roosevelt, trust busting, square deal, upton sinclair, the jungle, 17th amendment, 19th amendment, women's suffrage, prohibition, federal reserve act, 18th amendment
uimperial|American imperialism|4|US history: early 20th century|gilded|spanish-american war, annexation of hawaii, philippines, panama canal, big stick diplomacy, open door policy, yellow journalism, roosevelt corollary, dollar diplomacy
ww1us|The United States in World War I|4|US history: early 20th century|uimperial progressive|zimmermann telegram, lusitania, fourteen points, american expeditionary forces, selective service act, committee on public information, liberty bonds, league of nations debate
twenties|The 1920s|4|US history: interwar|ww1us|roaring twenties, harlem renaissance, jazz age, scopes trial, flappers, red scare, prohibition and gangsters, consumerism, stock market boom, marcus garvey, quota laws
depression|The Great Depression and the New Deal|4|US history: interwar|twenties|stock market crash of 1929, new deal, franklin roosevelt, dust bowl, social security act, civilian conservation corps, WPA, hoover, hoovervilles, fireside chats, bank holiday
ww2us|The United States in World War II|4|US history: WWII and the Cold War|depression|pearl harbor, home front, manhattan project, japanese american internment, rosie the riveter, lend-lease, island hopping, executive order 9066, war production, d-day invasion
coldwar|The Cold War|4|US history: WWII and the Cold War|ww2us|containment, truman doctrine, marshall plan, nato, iron curtain, korean war, cuban missile crisis, mccarthyism, arms race, space race, berlin wall, detente
vietnam|The Vietnam War|5|US history: WWII and the Cold War|coldwar|tet offensive, gulf of tonkin, vietnam war protests, my lai, vietnamization, fall of saigon, war powers act, domino theory
civilrights|The Civil Rights Movement|4|US history: postwar|recon ww2us|brown v. board, montgomery bus boycott, rosa parks, martin luther king, sit-ins, freedom riders, civil rights act of 1964, voting rights act, selma, malcolm x, little rock nine, birmingham campaign, black power
postwar|Postwar America and the 1950s|4|US history: postwar|ww2us|baby boom, suburbanization, levittown, gi bill, interstate highway system, consumer culture, eisenhower, rock and roll, conformity, beat generation
sixties|The 1960s and 1970s: reform and counterculture|5|US history: postwar|civilrights vietnam|great society, counterculture, hippies, women's liberation, betty friedan, chicano movement, american indian movement, environmental movement, silent spring, new frontier, woodstock, watergate
modernus|The United States since 1980|5|US history: modern era|sixties|reagan, reaganomics, end of the cold war, 9/11, war on terror, iraq war, gulf war, great recession, 2008 financial crisis, iran hostage crisis, clinton, obama
# ----- World history -----
rivervalley|Early river valley civilizations|1|World history: ancient world||mesopotamia, sumer, ancient egypt, indus valley, shang dynasty, pharaohs, nile river, cuneiform, hieroglyphics, hammurabi, fertile crescent, neolithic revolution, agricultural revolution, hunter-gatherers
greece|Ancient Greece|1|World history: ancient world|rivervalley|athens, sparta, greek city-states, athenian democracy, persian wars, peloponnesian war, alexander the great, hellenistic, socrates, plato, aristotle, minoans, mycenaeans
rome|Ancient Rome|2|World history: ancient world|greece|roman republic, roman empire, julius caesar, augustus, punic wars, hannibal, pax romana, fall of rome, roman senate, gladiators, constantine, roman law
indiaanc|Ancient India|2|World history: ancient world|rivervalley|maurya, ashoka, gupta empire, caste system, vedas, mauryan empire
chinaanc|Ancient and imperial China|2|World history: ancient world|rivervalley|han dynasty, qin shi huang, zhou dynasty, confucianism, daoism, legalism, silk road, mandate of heaven, tang dynasty, song dynasty, ming dynasty, civil service exam, dynastic cycle
religions|World religions|2|World history: ancient world|rivervalley|judaism, christianity, islam, hinduism, buddhism, five pillars of islam, monotheism, polytheism, sikhism, shinto
byzantine|The Byzantine Empire and the early Middle Ages|2|World history: medieval|rome|constantinople, justinian, eastern orthodox church, great schism, charlemagne, carolingian, dark ages
islamic|The Islamic caliphates|2|World history: medieval|religions|islamic golden age, umayyad, abbasid, spread of islam, house of wisdom, sunni and shia, baghdad, caliphate
feudal|Feudalism and medieval Europe|2|World history: medieval|byzantine|manorialism, knights, serfs, magna carta, black death, bubonic plague, crusades, hundred years' war, joan of arc, middle ages, medieval guilds
africa|African kingdoms and trade|2|World history: medieval|religions|mali empire, mansa musa, songhai, ghana empire, timbuktu, trans-saharan trade, swahili coast, great zimbabwe, aksum
asiamed|Medieval Asia: the Mongols, Japan and Southeast Asia|3|World history: medieval|chinaanc|mongol empire, genghis khan, kublai khan, pax mongolica, marco polo, feudal japan, samurai, shogun, tokugawa, khmer empire, angkor wat
precolumbian|Early American civilizations|2|World history: medieval|rivervalley|maya, aztec, inca, olmec, tenochtitlan, machu picchu, mesoamerica, pre-columbian
renaissance|The Renaissance and Reformation|3|World history: early modern|feudal|humanism, leonardo da vinci, michelangelo, gutenberg, printing press, protestant reformation, martin luther, 95 theses, counter-reformation, john calvin, henry viii
exploration|The Age of Exploration|3|World history: early modern|renaissance precolumbian|magellan, prince henry the navigator, vasco da gama, mercantilism, spanish empire, atlantic slave trade, middle passage, european colonization, voyages of discovery
enlight|Absolutism, the Scientific Revolution and the Enlightenment|3|World history: early modern|renaissance|absolute monarchy, louis xiv, scientific revolution, galileo, copernicus, enlightenment thinkers, locke, montesquieu, rousseau, voltaire, divine right of kings, peter the great, english civil war, glorious revolution, social contract
gunpowder|The Ottoman, Safavid and Mughal empires|3|World history: early modern|islamic|ottoman empire, safavid, mughal empire, suleiman the magnificent, akbar, taj mahal, janissaries, gunpowder empires
frenchrev|The French Revolution and Napoleon|3|World history: revolutions|enlight|bastille, estates general, reign of terror, robespierre, napoleon bonaparte, napoleonic wars, declaration of the rights of man, guillotine, congress of vienna, waterloo
latinrev|Revolutions in Latin America|3|World history: revolutions|frenchrev exploration|haitian revolution, toussaint l'ouverture, simon bolivar, san martin, latin american independence, creoles
indrev|The Industrial Revolution|3|World history: revolutions|enlight|steam engine, factory system, textile mills, capitalism, adam smith, karl marx, communist manifesto, socialism, child labor, industrialization in britain
nationalism|Nationalism and unification in the 1800s|4|World history: revolutions|frenchrev indrev|german unification, italian unification, bismarck, garibaldi, risorgimento, balkan nationalism, revolutions of 1848
newimperial|Imperialism and colonialism|4|World history: modern|indrev|new imperialism, scramble for africa, berlin conference, opium wars, sepoy rebellion, british raj, boxer rebellion, meiji restoration, white man's burden, king leopold
w1|World War I|4|World history: modern|newimperial nationalism|alliance system, assassination of franz ferdinand, trench warfare, triple entente, central powers, treaty of versailles, armistice, western front, causes of world war i
russianrev|The Russian Revolution and the Soviet Union|4|World history: modern|w1|bolsheviks, lenin, stalin, tsar nicholas ii, five-year plans, gulags, great purge, collectivization, red army
interwar|Totalitarianism and the road to World War II|4|World history: modern|w1 russianrev|fascism, mussolini, hitler, nazi germany, appeasement, munich agreement, weimar republic, rise of hitler, japanese militarism, spanish civil war, kristallnacht
w2|World War II|4|World history: modern|interwar|holocaust, axis powers, allied powers, blitzkrieg, battle of britain, stalingrad, nuremberg trials, final solution, european theater, pacific theater
decolon|Decolonization and the postwar world|5|World history: contemporary|w2|indian independence, gandhi, nonviolent resistance, partition of india, chinese revolution, mao zedong, cultural revolution, non-aligned movement, apartheid, nelson mandela, arab-israeli conflict, suez crisis, iranian revolution, cuban revolution
globalization|The modern world and globalization|5|World history: contemporary|decolon|european union, fall of the berlin wall, collapse of the soviet union, rwandan genocide, arab spring, terrorism, brexit, rise of china
# ----- Government and civics -----
govbasics|Types of government and political ideas|1|Government and civics||democracy, republic, monarchy, dictatorship, authoritarian, totalitarian, oligarchy, theocracy, limited government, popular sovereignty, rule of law
constitution|The U.S. Constitution and the Bill of Rights|2|Government and civics|govbasics|us constitution, bill of rights, first amendment, preamble, amendments, second amendment, fourth amendment, due process, freedom of speech, freedom of religion
federalism|Federalism and separation of powers|2|Government and civics|constitution|checks and balances, enumerated powers, reserved powers, tenth amendment, supremacy clause, state vs federal power
congress|The legislative branch|2|Government and civics|federalism|senate, house of representatives, how a bill becomes a law, filibuster, congressional committees, veto override, redistricting, gerrymandering
presidency|The executive branch and the presidency|2|Government and civics|federalism|president's powers, cabinet, executive orders, electoral college, commander in chief, presidential veto, pardon, vice president, federal bureaucracy
courts|The judicial branch|3|Government and civics|constitution|supreme court, judicial review, federal courts, justices, majority opinion, dissenting opinion, appeals court, landmark supreme court cases
elections|Elections, voting and political parties|2|Government and civics|govbasics|primaries, political parties, campaign finance, interest groups, voter turnout, suffrage, lobbying, public opinion, citizenship, naturalization
stategov|State and local government|2|Government and civics|federalism|governor, city council, mayor, county government, municipal government, state legislature
civlib|Civil liberties and civil rights|3|Government and civics|constitution|equal protection, rights of the accused, privacy rights, discrimination law, civil rights vs civil liberties
intlrel|International relations|4|Government and civics|govbasics|united nations, foreign policy, treaties, diplomacy, sanctions, international organizations, trade agreements, human rights
comparative|Comparing governments|4|Government and civics|govbasics|parliamentary system, presidential system, comparative government, unitary state, communism and socialism
# ----- Geography -----
geobasics|Geography basics|1|Geography||five themes of geography, absolute location, relative location, hemispheres, continents and oceans, map projections, mental maps, regions and movement|w
physgeo|Physical geography and landforms|1|Geography|geobasics|landforms, mountains, deserts, rivers and lakes, plateaus, biomes of the world, climate regions, peninsulas, natural resources distribution|w
humangeo|Human geography: population, culture and migration|2|Geography|geobasics|population density, migration, push and pull factors, culture regions, cultural diffusion, demographics, language and religion distribution
worldregions|World regions|2|Geography|physgeo humangeo|latin america, the middle east, sub-saharan africa, south asia, east asia, southeast asia, oceania, russia and central asia, regions of europe
econgeo|Economic geography and development|3|Geography|humangeo|developing countries, gdp per capita, trade routes, economic development, land use models, urban planning
`);

SHI.addCatalog('econ', `
scarcity|Scarcity, choice and opportunity cost|1|Economics basics||trade-offs, economic wants and needs, factors of production, production possibilities, scarce resources, marginal analysis
econsys|Economic systems|1|Economics basics|scarcity|market economy, command economy, mixed economy, traditional economy, capitalism, socialism, communism as an economic system
demand|Demand and supply|2|Markets|scarcity|demand, supply, law of demand, law of supply, demand curve, supply curve, shifts in demand, quantity demanded, determinants of demand, supply and demand
equilibrium|Market equilibrium and prices|2|Markets|demand|equilibrium price, surplus, shortage, price ceiling, price floor, price controls, market clearing
elasticity|Elasticity|3|Markets|equilibrium|price elasticity of demand, elastic and inelastic, cross-price elasticity, income elasticity, total revenue test
costs|Costs, revenue and profit|3|Firms|demand|fixed costs, variable costs, marginal cost, marginal revenue, total cost, profit maximization, average cost, economies of scale, break-even point
marketstruct|Market structures|3|Firms|costs|perfect competition, monopoly, oligopoly, monopolistic competition, antitrust, barriers to entry, price maker
labor|Labor markets and wages|3|Markets|demand|minimum wage, wages, labor unions, human capital, types of unemployment, supply of labor
externalities|Market failures and public goods|4|Markets|equilibrium|externalities, public goods, free rider problem, market failure, positive externality, negative externality, common resources
gdp|GDP and economic growth|3|Macroeconomics|econsys|gdp, economic growth, gross domestic product, economic growth, business cycle, recession, real vs nominal gdp, standard of living, productivity
inflation|Inflation and unemployment|3|Macroeconomics|gdp|inflation, unemployment, consumer price index, cpi, deflation, unemployment rate, stagflation, cost of living, purchasing power, hyperinflation
fiscal|Fiscal policy, taxes and government spending|4|Macroeconomics|gdp|taxes, government spending, budget deficit, national debt, progressive tax, regressive tax, stimulus, multiplier effect
monetary|Money, banking and monetary policy|4|Macroeconomics|inflation|federal reserve, interest rates, money supply, fractional reserve banking, functions of money, reserve requirement, central bank
trade|International trade|3|Global economy|scarcity|comparative advantage, absolute advantage, tariffs, trade barriers, exchange rates, imports and exports, free trade, trade deficit, protectionism, quotas
`);

})(StudyHallIntake);
