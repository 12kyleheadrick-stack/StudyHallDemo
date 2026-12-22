/* StudyMeadow topic catalog: mathematics (pre-algebra through college level). Format is explained in intake.js (addCatalog).
   Levels: 1 pre-algebra, 2 Algebra I, 3 Algebra II / geometry, 4 precalculus and intro statistics, 5 calculus and beyond.
   Prerequisite edges are judgement calls; tests/catalog.test.js checks that every id exists and that there are no loops. */
(function (root) {
const I = root.StudyHallIntake || require('../intake.js');
I.addCatalog('math', `
# ---- Number sense and arithmetic (level 1) ----
primes|Prime numbers and factorization|1|Number sense|ints|composite numbers;prime factors;factors and multiples;prime factorization
gcflcm|Greatest common factor and least common multiple|1|Number sense|primes|gcf;lcm;least common multiple;greatest common factor;greatest common divisor
divis|Divisibility rules|1|Number sense|primes|rules of divisibility;divisible by
placeval|Place value and decimals|1|Number sense||place value;decimal place;comparing decimals;ordering decimals;expanded form
rounding|Rounding and estimation|1|Number sense|placeval|round to the nearest;rounding numbers
wholeops|Whole number operations|1|Number sense||long division;multi-digit multiplication;multiplication facts;division facts;times tables
numtypes|Types of numbers|1|Number sense|ints|rational numbers;irrational numbers;real numbers;whole numbers;natural numbers;number sets
decops|Decimal operations|1|Arithmetic foundations|placeval|adding decimals;subtracting decimals;multiplying decimals;dividing decimals
fracops|Adding, subtracting, multiplying and dividing fractions|1|Arithmetic foundations|fractions|adding fractions;subtracting fractions;multiplying fractions;dividing fractions;equivalent fractions;simplifying fractions
fracdec|Converting fractions, decimals and percents|1|Arithmetic foundations|percents fractions|fraction to decimal;decimal to fraction;fractions decimals and percents;percent to decimal
percentchg|Percent change, discounts and tax|1|Arithmetic foundations|percents|percent increase;percent decrease;percent change;sales tax;discounts;markup
ratesprice|Rates and unit price|1|Arithmetic foundations|ratios|unit price;better buy;rate problems;speed distance and time
sqroots|Squares and square roots|1|Arithmetic foundations|ints|perfect squares;squares and square roots
interest|Simple and compound interest|2|Financial math|percentchg|simple interest;interest rate;principal and interest
finmath|Loans, savings and annuities|3|Financial math|interest expfn|annuity;loan payments;amortization;savings account;present value;future value;mortgage
# ---- Algebra extensions (levels 2-4) ----
varyio|Direct and inverse variation|2|Graphs and functions|ratios lines|direct variation;inverse variation;joint variation;constant of variation
abseq|Absolute value equations and inequalities|3|Equations and inequalities|abs ineq|absolute value equations;absolute value inequalities
sysineq|Systems of inequalities|3|Equations and inequalities|systems ineq|graphing inequalities;systems of linear inequalities;linear inequalities in two variables
syseq3|Systems with three variables|4|Equations and inequalities|systems|three-variable systems;systems of three equations;3 by 3 system
radeq|Radical equations|3|Equations and inequalities|radicals lineq|solving radical equations;extraneous solutions
radops|Operations with radicals|3|Algebra foundations|radicals|simplifying radicals;adding radicals;multiplying radicals;rationalizing the denominator
ratexp|Rational exponents|3|Algebra foundations|exps radicals|fractional exponents;rational exponents
vertexform|Vertex form and graphing parabolas|3|Quadratics|quad csquare lines|vertex form;vertex of a parabola;axis of symmetry;standard form of a quadratic
quadineq|Quadratic inequalities|3|Quadratics|quad ineq|solving quadratic inequalities
complexnum|Complex numbers|4|Quadratics|radicals quad|imaginary numbers;imaginary unit;complex plane;complex conjugate
polydiv|Polynomial long division and synthetic division|4|Polynomials|poly factor|synthetic division;polynomial division;long division of polynomials
remfactor|Remainder and factor theorems|4|Polynomials|polydiv|remainder theorem;factor theorem
rootsz|Zeros and roots of polynomials|4|Polynomials|polyfn polydiv|rational root theorem;fundamental theorem of algebra;zeros of a polynomial;multiplicity
polygraph|Graphing polynomials|4|Polynomials|polyfn rootsz|graphs of polynomials;polynomial graphs
piecewise|Piecewise functions|3|Graphs and functions|fnotation|piecewise-defined;step function;piecewise function
evenodd|Even and odd functions|4|Graphs and functions|transform|symmetry of functions;even function;odd function
rationalfn|Graphing rational functions|4|Graphs and functions|rational domain|vertical asymptotes;horizontal asymptotes;holes in graphs;slant asymptotes;oblique asymptotes
# ---- Exponentials and logarithms ----
expgrowth|Exponential growth and decay|3|Exponentials and logarithms|expfn percentchg|exponential growth;exponential decay;doubling time;growth factor
logprops|Properties of logarithms|3|Exponentials and logarithms|logs|log rules;product rule for logarithms;change of base;logarithm laws
logeq|Logarithmic and exponential equations|4|Exponentials and logarithms|logprops expgrowth|solving logarithmic equations;solving exponential equations
efunc|The number e and the natural logarithm|4|Exponentials and logarithms|logs expgrowth|natural logarithm;natural log;euler's number;continuous compounding
# ---- Sequences and series ----
arithseq|Arithmetic sequences|3|Sequences and series|lines|common difference;arithmetic progression;nth term
geoseq|Geometric sequences|3|Sequences and series|exps ratios|common ratio;geometric progression
recursive|Recursive and explicit formulas|3|Sequences and series|funcs|recursive formula;recursive rule;explicit formula;recursively defined
seriesum|Arithmetic and geometric series|4|Sequences and series|arithseq geoseq|sigma notation;summation notation;sum of a series;finite series;partial sums
infseries|Infinite geometric series|4|Sequences and series|seriesum|infinite series;infinite geometric
pascal|Binomial theorem and Pascal's triangle|4|Sequences and series|poly|binomial expansion;binomial theorem;pascal's triangle
mathinduct|Mathematical induction|5|Sequences and series|seriesum|proof by induction;induction proof;inductive step
# ---- Geometry ----
geobasics|Points, lines and angles|1|Geometry||angle pairs;complementary angles;supplementary angles;vertical angles;parallel lines and transversals;angle bisector;line segment;collinear
trianglesum|Triangles and the angle sum|1|Geometry|geobasics|isosceles triangle;equilateral triangle;scalene;exterior angle theorem;triangle inequality;triangle angle sum
perimeterarea|Perimeter and area of polygons|1|Geometry|wholeops|area of a rectangle;area of a triangle;area of a trapezoid;area of a parallelogram
circles1|Circumference and area of circles|1|Geometry|perimeterarea|circumference;area of a circle;radius and diameter
volume|Volume and surface area of solids|2|Geometry|perimeterarea|volume of a prism;volume of a cylinder;volume of a cone;volume of a sphere;volume of a pyramid;rectangular prism
polygons|Polygons and quadrilaterals|2|Geometry|trianglesum|interior angles of a polygon;regular polygon;parallelogram;rhombus;trapezoid;properties of quadrilaterals
coordgeo|Distance, midpoint and coordinate geometry|2|Geometry|coord pyth|distance formula;midpoint formula;parallel and perpendicular lines;slopes of perpendicular
congruence|Congruent triangles|3|Geometry|trianglesum|triangle congruence;sss congruence;sas congruence;asa congruence;cpctc;congruent triangles
similarity|Similar figures and scale factor|3|Geometry|ratios congruence|similar triangles;similar figures;scale factor;scale drawings;dilations
geoproof|Geometric proofs|3|Geometry|congruence|two-column proof;paragraph proof;geometric proof;postulates and theorems
transfm|Rigid motions and geometric transformations|3|Geometry|coord congruence|rigid motions;geometric transformations;translations and rotations;reflection over a line;rotation about a point;isometry;glide reflection;line of symmetry
rtriangles|Special right triangles|3|Geometry|pyth|30-60-90;45-45-90;special right triangles
trigright|Solving right triangles with trigonometry|3|Trigonometry|trig pyth|angle of elevation;angle of depression;solving right triangles;inverse trig ratios
circlethm|Circle theorems: chords, tangents and arcs|3|Geometry|circles1 geoproof|inscribed angles;central angles;arc length;tangent to a circle;secant;sector area;chord of a circle
circleeq|Equation of a circle|3|Geometry|csquare circles1|circle equation;standard form of a circle;center and radius
construct|Geometric constructions|3|Geometry|geobasics|compass and straightedge;perpendicular bisector;angle bisector construction
solids3d|Three-dimensional figures|3|Geometry|volume|cross sections of solids;nets of solids;platonic solids;polyhedra;prisms and pyramids
geoprob|Geometric probability|3|Geometry|prob perimeterarea|geometric probability
# ---- Trigonometry and precalculus ----
radians|Radians and angle measure|4|Trigonometry|circles1 unitcircle|radian measure;degrees to radians;converting to radians
lawsin|Law of Sines|4|Trigonometry|trigright|law of sines;sine rule;ambiguous case
lawcos|Law of Cosines|4|Trigonometry|trigright|law of cosines;cosine rule
inversetrig|Inverse trigonometric functions|4|Trigonometry|trigfn|arcsin;arccos;arctan;inverse sine;inverse cosine;inverse tangent
trigeq|Solving trigonometric equations|4|Trigonometry|trigid trigfn|trig equations;trigonometric equations
sumdiff|Sum, difference and double-angle formulas|4|Trigonometry|trigid|double angle;half angle;angle addition;sum and difference identities
amplitude|Amplitude, period and phase shift|4|Trigonometry|trigfn transform|amplitude;phase shift;midline;sinusoidal;period of a trig function
polarcoord|Polar coordinates|5|Trigonometry|trigfn|polar graphs;polar form;polar equations
parametric|Parametric equations|5|Trigonometry|funcs trigfn|parametric curves;parametric equations
conics|Conic sections|4|Conic sections|circleeq quad|ellipse;hyperbola;parabola equation;focus and directrix
mvec|Vectors in mathematics|4|Vectors and matrices|trigright|dot product;cross product;unit vector;magnitude of a vector;vector addition;vector components
matrices|Matrices and matrix operations|4|Vectors and matrices|systems|matrix multiplication;matrix addition;determinant;inverse matrix;matrices
matsys|Solving systems with matrices|4|Vectors and matrices|matrices|gaussian elimination;row reduction;augmented matrix;cramer's rule
# ---- Statistics and probability ----
datadisp|Displaying data|1|Statistics||dot plot;histogram;box plot;stem and leaf;bar graph;line plot;pie chart;frequency table
meanmed|Mean, median, mode and range|1|Statistics||measures of center;measures of central tendency;finding the mean;finding the median;range of a data set|w
spread|Variability: quartiles, IQR and outliers|2|Statistics|meanmed datadisp|interquartile range;iqr;five-number summary;box-and-whisker
stddev|Standard deviation and variance|3|Statistics|spread|mean absolute deviation;measures of spread
normal|Normal distribution and z-scores|3|Statistics|stddev|bell curve;z-score;empirical rule;68-95-99.7;standard normal;normal curve
categorical|Two-way tables|2|Statistics|datadisp|two-way table;relative frequency;joint frequency;marginal frequency;contingency table
bivar|Scatterplots, correlation and regression|3|Statistics|lines stddev|correlation coefficient;least squares;residual plot;residuals;line of best fit;linear regression;scatterplot;scatter plot
sampling|Sampling and study design|3|Statistics|datadisp|random sample;sampling bias;observational study;experiment design;survey design;control group;confounding;random assignment
compound|Compound events and independence|3|Probability|prob|dependent events;compound probability;mutually exclusive;addition rule;multiplication rule
condprob|Conditional probability and Bayes' theorem|3|Probability|compound|conditional probability;bayes theorem;bayes' rule
counting|Counting: permutations, combinations and factorials|3|Probability|prob|factorial;fundamental counting principle;ncr;npr
randvar|Random variables and expected value|4|Probability|condprob|expected value;discrete random variable;probability distribution;random variable
binomial|Binomial distribution|4|Probability|randvar counting|binomial probability;bernoulli;binomial distribution
sampdist|Sampling distributions and the central limit theorem|4|Statistics|normal sampling randvar|central limit theorem;sampling distribution;standard error
ci|Confidence intervals|4|Statistics|sampdist|confidence interval;margin of error;critical value;t-interval
hyptest|Hypothesis testing and p-values|4|Statistics|ci|null hypothesis;p-value;significance level;type i error;type ii error;hypothesis test;hypothesis testing;reject the null
ttest|t-tests and z-tests|4|Statistics|hyptest|t-test;z-test;two-sample test;paired t-test;one-sample t
propinf|Inference for proportions|4|Statistics|ci|one-proportion z;two-proportion z;sample proportion
chisq|Chi-square tests|4|Statistics|hyptest categorical|chi-square;goodness of fit;test of independence;chi square
anova|ANOVA and inference for regression|5|Statistics|ttest bivar|analysis of variance;inference for slope
# ---- Calculus ----
epsdelta|Epsilon-delta definition of a limit|5|Limits and continuity|limits|formal definition of a limit;epsilon delta
squeeze|Squeeze theorem|5|Limits and continuity|limits trigfn|sandwich theorem;squeeze theorem
ivt|Intermediate Value Theorem|5|Limits and continuity|continuity|intermediate value theorem
diffdef|The derivative from the limit definition|5|Derivatives|deriv|difference quotient;limit definition of the derivative;first principles
differentiable|Differentiability|5|Derivatives|deriv continuity|differentiable;cusp;vertical tangent
tangent|Tangent lines and linear approximation|5|Derivatives|deriv|tangent line;linearization;linear approximation;differentials
invderiv|Derivatives of inverse functions|5|Derivatives|chain inverse|derivative of an inverse
invtrigderiv|Derivatives of inverse trig functions|5|Derivatives|trigderiv inversetrig|derivative of arcsin;derivative of arctan
logdiff|Logarithmic differentiation|5|Derivatives|explogderiv|logarithmic differentiation
rolle|Rolle's theorem|5|Applications of derivatives|mvt|rolle's theorem
curve|Concavity and curve sketching|5|Applications of derivatives|extrema higher|concavity;inflection points;second derivative test;first derivative test;curve sketching;increasing and decreasing
partmotion|Position, velocity and acceleration in calculus|5|Applications of derivatives|higher|particle motion;position function;velocity function
riemann|Riemann sums|5|Integrals|antideriv|riemann sum;left endpoint;right endpoint;midpoint rule;trapezoidal rule;trapezoid rule;approximating area
avgval|Average value of a function|5|Integrals|defint|average value;mean value theorem for integrals
areabetween|Area between curves|5|Integrals|defint|area between two curves;area between curves
volrev|Volumes of revolution|5|Integrals|areabetween|disk method;washer method;shell method;solids of revolution
intparts|Integration by parts|5|Integrals|usub product|by parts;integrating by parts
trigsub|Trigonometric substitution|5|Integrals|usub trigid|trig substitution
partfrac|Partial fractions|5|Integrals|rational factor|partial fraction;partial-fraction decomposition
improper|Improper integrals|5|Integrals|defint limitinf|improper integral
arclen|Arc length and surface area of revolution|5|Integrals|defint|arc length of a curve;surface area of revolution
diffeq|Differential equations|5|Differential equations|antideriv|differential equation;separable equations;separation of variables;slope field;direction field;euler's method;initial value problem
convtests|Convergence tests for series|5|Sequences and series|infseries limitinf|ratio test;root test;integral test;comparison test;alternating series;p-series;divergence test
powerseries|Power series, Taylor and Maclaurin series|5|Sequences and series|convtests|taylor series;maclaurin;taylor polynomial;radius of convergence;interval of convergence;power series;lagrange error
multi|Functions of several variables|5|Multivariable calculus|deriv mvec|multivariable calculus;level curves;surfaces in 3d
partials|Partial derivatives and gradients|5|Multivariable calculus|multi|partial derivative;gradient;directional derivative;lagrange multipliers;tangent plane
multint|Multiple integrals|5|Multivariable calculus|multi defint|double integral;triple integral;iterated integral
vcalc|Vector calculus|5|Multivariable calculus|partials multint|line integral;surface integral;divergence theorem;stokes' theorem;green's theorem;curl and divergence
# ---- Linear algebra and discrete mathematics ----
linalg|Vector spaces and linear independence|5|Linear algebra|matsys|vector space;linear independence;null space;column space;linear combination;basis and dimension
eigen|Eigenvalues and eigenvectors|5|Linear algebra|linalg|eigenvalue;eigenvector;diagonalization;characteristic polynomial
lintrans|Linear transformations|5|Linear algebra|linalg|linear transformation;linear map;change of basis
sets|Sets and set notation|3|Discrete math|ints|venn diagram;union and intersection;subset;set-builder notation;set notation;complement of a set
logicm|Logic and truth tables|3|Discrete math|sets|truth table;logical statements;if-then statements;contrapositive;converse;biconditional
graphth|Graph theory|4|Discrete math|sets|vertices and edges;euler path;hamiltonian;spanning tree;adjacency matrix
numtheory|Number theory and modular arithmetic|4|Discrete math|gcflcm|modular arithmetic;congruence modulo;euclidean algorithm;diophantine
prooftech|Proof techniques|4|Discrete math|logicm|proof by contradiction;proof by contrapositive;direct proof;counterexample
`);
})(typeof window !== 'undefined' ? window : globalThis);
