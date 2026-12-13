/* StudyHall topic catalog: computer science (intro programming through data structures and theory). Levels: 1 first course, 2 intro programming, 3 AP / second course, 4 college.
   See intake.js (addCatalog) for the format. Language-specific syntax is not covered: topics are the concepts every language course teaches. */
(function (root) {
const I = root.StudyHallIntake || require('../intake.js');
I.addCatalog('cs', `
cs_basics|How computers work|1|Computing foundations||hardware and software;cpu;memory and storage;operating systems;binary numbers;bits and bytes;hexadecimal;boolean logic;logic gates;input and output;computer architecture
cs_internet|The internet and networks|1|Computing foundations|cs_basics|ip address;dns;tcp/ip;packets;http;web browsers;routers;bandwidth;internet protocols;client and server;cybersecurity basics;encryption;passwords;phishing;public key cryptography;cloud computing
cs_algo1|Algorithms and problem solving|1|Programming fundamentals|cs_basics|pseudocode;flowcharts;algorithm design;decomposition;abstraction;computational thinking;debugging
cs_vars|Variables and data types|2|Programming fundamentals|cs_algo1|variables;data types;integers and floats;strings;booleans;type casting;constants;assignment;operators;expressions in code
cs_control|Conditionals and loops|2|Programming fundamentals|cs_vars|if statements;if else;conditionals;for loops;while loops;loops;nested loops;boolean expressions;switch statements;break and continue
cs_funcs|Functions and parameters|2|Programming fundamentals|cs_control|functions;parameters and arguments;return values;scope;local and global variables;procedures;method calls;modular programming;default parameters
cs_lists|Lists and arrays|2|Programming fundamentals|cs_control|arrays;lists;indexing;traversing a list;2d arrays;list methods;slicing;array algorithms;nested lists
cs_strings|Strings and text processing|2|Programming fundamentals|cs_lists|string methods;string manipulation;substrings;string formatting;parsing text;regular expressions;concatenation
cs_files|Input, output and files|2|Programming fundamentals|cs_funcs|reading files;writing files;user input;file handling;csv files;json;exceptions;error handling;try and except
cs_oop|Objects and classes|3|Object-oriented programming|cs_funcs cs_lists|classes;objects;constructors;instance variables;methods;encapsulation;inheritance;polymorphism;abstract classes;interfaces;object-oriented programming;oop;static methods;getters and setters
cs_recur|Recursion|3|Algorithms|cs_funcs|recursion;recursive functions;base case;recursive calls;call stack;divide and conquer;backtracking;memoization
cs_search|Searching and sorting|3|Algorithms|cs_lists|linear search;binary search;bubble sort;selection sort;insertion sort;merge sort;quicksort;sorting algorithms;search algorithms
cs_bigo|Algorithm efficiency and Big-O|3|Algorithms|cs_search|big o;big-o;time complexity;space complexity;algorithm analysis;runtime analysis;o(n);o(log n);asymptotic
cs_stack|Stacks and queues|3|Data structures|cs_lists|stacks;queues;lifo;fifo;deque;priority queue;stack and queue
cs_linked|Linked lists|3|Data structures|cs_oop|linked lists;nodes and pointers;singly linked;doubly linked;pointers;references;memory allocation
cs_hash|Hash tables and dictionaries|3|Data structures|cs_lists|hash tables;hash maps;dictionaries;hash functions;collisions;sets in programming;key-value pairs
cs_trees|Trees and heaps|4|Data structures|cs_linked cs_recur|binary trees;binary search trees;tree traversal;preorder;inorder;postorder;heaps;avl trees;tries;balanced trees;depth-first;breadth-first
cs_graphs|Graph algorithms|4|Data structures|cs_trees|graphs in computer science;dijkstra;shortest path;adjacency list;minimum spanning tree;topological sort;bfs;dfs;network flow
cs_dp|Dynamic programming and greedy algorithms|4|Algorithms|cs_recur cs_bigo|dynamic programming;greedy algorithms;knapsack;optimal substructure;overlapping subproblems;tabulation
cs_db|Databases and SQL|3|Data and software|cs_vars|sql;relational databases;select statement;primary key;foreign key;database design;normalization;queries;nosql;tables and rows
cs_web|Web development basics|2|Data and software|cs_vars|html;css;javascript;the dom;web page structure;responsive design;web apps;front end;back end;apis
cs_se|Software engineering practices|3|Data and software|cs_oop|version control;git;testing;unit tests;agile;software development life cycle;code review;documentation;design patterns;refactoring;requirements
cs_data|Data, privacy and ethics in computing|2|Computing and society|cs_basics|data privacy;algorithmic bias;digital divide;intellectual property;copyright and licensing;open source;creative commons;impact of computing;ethics of ai;digital footprint;social media and privacy
cs_ai|Artificial intelligence and machine learning|4|Advanced topics|cs_hash cs_bigo|machine learning;neural networks;supervised learning;unsupervised learning;training data;overfitting;deep learning;natural language processing;computer vision;reinforcement learning;classification and regression
cs_os|Operating systems and concurrency|4|Advanced topics|cs_basics cs_oop|processes and threads;scheduling;deadlock;virtual memory;concurrency;race conditions;mutex;file systems;system calls
cs_theory|Theory of computation|4|Advanced topics|cs_bigo|finite automata;turing machines;regular languages;context-free grammars;halting problem;np-complete;p vs np;computability
`);
})(typeof window !== 'undefined' ? window : globalThis);
