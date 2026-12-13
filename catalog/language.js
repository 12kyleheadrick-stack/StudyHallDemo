/* StudyHall topic catalog: English and language arts, computer science.
   Format: id | Topic name | level 1-5 | Module | prerequisite ids | other wording | w = generic wording. See addCatalog() in intake.js. */
(function (SHI) {

SHI.addCatalog('english', `
# ----- Reading -----
mainidea|Main idea and supporting details|1|Reading comprehension||central idea, supporting details, summarizing, key details, finding the main idea, summary writing
inference|Making inferences and drawing conclusions|2|Reading comprehension|mainidea|infer, drawing conclusions, context clues, reading between the lines, text evidence, citing evidence
purpose|Author's purpose and point of view|2|Reading comprehension|mainidea|point of view, first person, third person, tone, mood, author's perspective, persuade inform entertain, narrator
textstruct|Text structure and text features|2|Reading comprehension|mainidea|cause and effect, compare and contrast, chronological order, problem and solution, nonfiction text features, headings and captions, sequencing
vocab|Vocabulary: roots, prefixes and suffixes|1|Language||prefixes, suffixes, root words, greek and latin roots, word parts, synonyms, antonyms, connotation and denotation, multiple-meaning words
# ----- Literature -----
fiction|Elements of fiction: plot, character and setting|1|Literature||plot diagram, exposition, rising action, climax, falling action, resolution, protagonist, antagonist, characterization, conflict in a story, setting|w
theme|Theme and symbolism|2|Literature|fiction|symbolism, symbol, motif, allegory, moral of a story, central message
figurative|Figurative language and literary devices|2|Literature|fiction|simile, metaphor, personification, hyperbole, alliteration, onomatopoeia, imagery, irony, foreshadowing, idiom, oxymoron, allusion, flashback
poetry|Poetry|2|Literature|figurative|stanza, rhyme scheme, meter, iambic pentameter, sonnet, haiku, free verse, couplet, ballad, poetic devices
drama|Drama and Shakespeare|3|Literature|fiction|soliloquy, acts and scenes, tragedy, comedy, stage directions, romeo and juliet, macbeth, hamlet, monologue, shakespeare
litanalysis|Literary analysis and close reading|3|Literature|theme figurative|close reading, analyzing texts, author's craft, rhetorical devices, analyzing literature, textual analysis
litperiods|American, British and world literature|3|Literature|litanalysis|american literature, british literature, romanticism, transcendentalism, realism, modernism, gothic literature, victorian literature, naturalism, epic poetry
# ----- Grammar and writing -----
sentences|Sentences: parts, types and fragments|1|Grammar and writing||sentence fragments, run-on sentences, subject and predicate, simple sentence, compound sentence, complex sentence, independent clause, dependent clause|w
speech|Parts of speech|1|Grammar and writing||nouns, verbs, adjectives, adverbs, pronouns, prepositions, conjunctions, interjections, verb tense, subject-verb agreement, pronoun-antecedent agreement|w
punct|Punctuation and capitalization|1|Grammar and writing||commas, semicolons, colons, apostrophes, quotation marks, hyphens, dashes, ellipsis, capitalization rules|w
usage|Grammar usage and editing|2|Grammar and writing|speech sentences|parallel structure, dangling modifier, misplaced modifier, active and passive voice, commonly confused words, its vs it's, editing and proofreading, wordiness
paragraph|Paragraph writing|1|Grammar and writing|sentences|topic sentence, paragraph structure, concluding sentence, transitions, coherence, supporting sentences|w
narrative|Narrative and descriptive writing|2|Writing types|paragraph|personal narrative, story writing, dialogue in writing, descriptive writing, show don't tell, sensory details
essay|The essay: thesis, structure and evidence|2|Writing types|paragraph|thesis statement, five-paragraph essay, essay structure, introductions and conclusions, body paragraphs, outlining, drafting and revising, claim evidence reasoning, CER, PEEL paragraph
argument|Argument and persuasive writing|3|Writing types|essay|argumentative essay, persuasive writing, claim and counterclaim, counterargument, rebuttal, persuasive techniques, rhetorical appeals, ethos pathos logos, rhetorical analysis
informative|Informative and research writing|3|Writing types|essay research|expository writing, research paper, synthesizing sources, works cited page, informative essay, note cards
`);

SHI.addCatalog('cs', `
compthink|Computational thinking and algorithms|1|Foundations||algorithm, flowchart, pseudocode, decomposition, abstraction, pattern recognition, problem solving with code
binary|Binary, data and how computers work|1|Computing systems||binary numbers, bits and bytes, hexadecimal, ascii, hardware and software, cpu, computer memory, operating system, storage
networks|Networks and the internet|2|Computing systems|binary|ip address, dns, http, internet protocols, packets, routers, web servers, tcp/ip, bandwidth, how the internet works
cyber|Cybersecurity and digital citizenship|2|Computing systems|networks|encryption, strong passwords, phishing, malware, digital footprint, online privacy, two-factor authentication, firewall
progvars|Variables, data types and operators|1|Programming basics|compthink|variables, data types, variables in programming, data types, integers and strings, boolean values, operators in code, type conversion, assignment statement, input and output|w
strings|Strings and text processing|2|Programming basics|progvars|string manipulation, string methods, concatenation, substrings, string indexing, formatting strings|w
conditionals|Conditionals|2|Programming basics|progvars|if statement, else if, elif, conditional statements, boolean logic, comparison operators, logical operators, nested conditionals
loops|Loops and iteration|2|Programming basics|conditionals|for loop, while loop, nested loops, loop counter, infinite loop, break and continue|w
progfuncs|Functions and parameters|2|Programming basics|loops|functions, parameters, functions in programming, parameters and arguments, return value, function call, variable scope, helper functions
debug|Debugging and testing|2|Programming basics|progfuncs|debugging, syntax error, runtime error, logic error, unit testing, test cases, trace table, print debugging
arrays|Lists and arrays|2|Data structures|loops|array index, list index, append, traversing a list, 2d array, array methods|w
dicts|Dictionaries, sets and hash maps|3|Data structures|arrays|hash map, hash table, key-value pairs, sets, tuples
oop|Object-oriented programming|3|Programming concepts|progfuncs arrays|classes and objects, inheritance, encapsulation, polymorphism, constructors, instance variables, methods and attributes
recursion|Recursion|4|Programming concepts|progfuncs|recursive function, base case, recursive call, call stack
sorting|Searching and sorting algorithms|3|Algorithms|arrays|binary search, linear search, bubble sort, selection sort, insertion sort, merge sort, quicksort
bigo|Algorithm efficiency and Big O|4|Algorithms|sorting|big o notation, time complexity, space complexity, runtime analysis, O(n)
structures|Stacks, queues, linked lists and trees|4|Data structures|oop|stack, queue, linked list, binary tree, binary search tree, graph traversal, heap, bfs and dfs
webdev|Web development: HTML, CSS and JavaScript|3|Programming applications|progvars|html, css, javascript, web page design, the dom, tags and elements, css selectors, front-end development
sql|Databases and SQL|4|Programming applications|dicts|sql queries, relational database, select statement, joins, primary key, database tables
aiml|Data science and AI basics|3|Programming applications|arrays|machine learning, artificial intelligence, data analysis, big data, neural network, training data, algorithmic bias
`);

})(StudyHallIntake);
