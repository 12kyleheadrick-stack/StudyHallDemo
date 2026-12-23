/* StudyMeadow topic catalog: mathematics depth (finer-grained units from pre-algebra through calculus and statistics). Levels: 1 introductory, 2 standard, 3 intermediate, 4 advanced. See intake.js (addCatalog) for the format. */
(function (root) {
const I = root.StudyHallIntake || require('../intake.js');
I.addCatalog('math', `
# ---- Pre-algebra and arithmetic ----
md_addsub|Adding and subtracting whole numbers and regrouping|1|Arithmetic foundations||addition;subtraction;regrouping;carrying and borrowing;column addition;mental math addition
md_multdiv|Multiplication and long division|1|Arithmetic foundations|md_addsub|multiplication facts;times tables;long division;remainders;multi-digit multiplication;division with remainders;partial products
md_mixedn|Mixed numbers and improper fractions|1|Arithmetic foundations|fractions|mixed numbers;improper fractions;converting mixed numbers;equivalent fractions;simplifying fractions;comparing fractions
md_decfrac|Comparing and ordering rational numbers|1|Arithmetic foundations|fracdec|ordering decimals;comparing fractions and decimals;number line ordering;rational numbers
md_expintro|Exponents and powers of ten|1|Arithmetic foundations|ints|exponents;powers;squares and cubes;powers of ten;exponent notation;base and exponent
md_gcfapps|Factors, multiples and prime factorization applications|1|Arithmetic foundations|primes gcflcm|factor trees;prime factorization;common multiples;lcm word problems;gcf word problems
md_estimation|Estimation and number sense|1|Arithmetic foundations|rounding|front-end estimation;benchmark numbers;reasonableness of answers;compatible numbers;number sense
md_ratetime|Distance, rate and time problems|2|Arithmetic foundations|ratesprice|distance rate time;speed problems;average speed;travel word problems;uniform motion problems
md_mixture|Mixture, work and age problems|3|Algebra|words|mixture problems;work rate problems;age problems;coin problems;consecutive integer problems;investment problems
md_propsolve|Solving proportions and scale drawings|1|Arithmetic foundations|ratios|solving proportions;cross products;scale drawings;map scale;similar figures proportion;unit rate
md_pctapps|Percent applications: tip, markup, commission and interest|1|Arithmetic foundations|percentchg|tip;markup;markdown;commission;sales tax;percent of a number;percent word problems;discount
md_exprevalu|Evaluating and writing algebraic expressions|1|Algebra|vars|evaluating expressions;translating words to expressions;like terms;combining like terms;coefficients;terms and constants
md_twostep|Two-step and multi-step equations|1|Algebra|lineq|two-step equations;multi-step equations;equations with variables on both sides;inverse operations;solving for x;equations with fractions
md_literal|Literal equations and formulas|2|Algebra|rearr|literal equations;solving for a variable;isolating a variable;formula rearrangement
md_ptslope|Point-slope form, slope-intercept form and standard form|2|Algebra|lines|slope-intercept form;point-slope form;standard form of a line;writing equations of lines;parallel and perpendicular lines;x and y intercepts
md_paraperp|Parallel and perpendicular lines|2|Algebra|slope|parallel lines;perpendicular lines;negative reciprocal slopes;line through a point parallel to a line
md_linearsys2|Solving systems by substitution and elimination|2|Algebra|systems|substitution method;elimination method;addition method;consistent and inconsistent systems;systems word problems;graphing systems
md_expfn1|Exponent properties and negative and zero exponents|2|Algebra|exps|product of powers;quotient of powers;power of a power;negative exponents;zero exponent;scientific notation operations
md_polyops|Adding, subtracting and multiplying polynomials|2|Algebra|poly|polynomial addition;polynomial multiplication;foil;special products;binomial multiplication;difference of squares;perfect square trinomial
md_factorgcf|Factoring: GCF, grouping and special forms|2|Algebra|factor|factoring by grouping;greatest common factor factoring;difference of squares factoring;sum and difference of cubes;factoring trinomials;ac method
md_quadgraph|Quadratic functions: vertex, axis of symmetry and intercepts|2|Algebra|quad|vertex of a parabola;axis of symmetry;parabola;quadratic intercepts;discriminant;max and min of quadratics;standard form quadratic
md_quadapps|Quadratic word problems and projectile models|3|Algebra|quad|projectile motion equation quadratic;quadratic word problems;area problems quadratic;falling object model;revenue maximization quadratic
md_radsimp|Simplifying radicals and rationalizing denominators|2|Algebra|radicals|simplifying radicals;rationalizing the denominator;conjugates;product rule for radicals;nth roots
md_inequapps|Compound inequalities and inequality word problems|2|Algebra|ineq|compound inequalities;and or inequalities;graphing inequalities on a number line;inequality word problems;boundary line
md_expmodel|Exponential models, half-life and compound growth|2|Algebra|expgrowth|half-life;doubling time;exponential decay models;population growth models;continuous compounding;pert
md_seqapps|Sequences and series applications|3|Algebra|arithseq geoseq|sigma notation;summation notation;nth term;partial sums;sequence word problems;fibonacci sequence
md_funcops|Operations on functions and difference quotients|3|Algebra|fnotation|adding functions;multiplying functions;difference quotient;combining functions;function arithmetic
md_ineqgraph|Graphing linear inequalities and linear programming|2|Algebra|sysineq|graphing inequalities in two variables;shading regions;feasible region;linear programming basics;constraints and objective function
md_dataproblems|Linear regression and line of best fit|2|Statistics|bivar|line of best fit;regression line;residuals;correlation coefficient;r squared;least squares;interpolation and extrapolation
# ---- Geometry ----
md_angles|Angle relationships: parallel lines, transversals and polygons|1|Geometry|geobasics|vertical angles;supplementary angles;complementary angles;corresponding angles;alternate interior angles;transversal;interior angles of polygons;exterior angles
md_triproof|Triangle congruence proofs: SSS, SAS, ASA, AAS|2|Geometry|congruence|sss;sas;asa;aas;hl congruence;cpctc;two-column proof;congruent triangles proof
md_trianglecenters|Triangle centers, inequalities and midsegments|3|Geometry|trianglesum|centroid;circumcenter;incenter;orthocenter;midsegment theorem;triangle inequality;medians;altitudes;perpendicular bisector;angle bisector
md_quads|Parallelograms, rhombi, trapezoids and kites|2|Geometry|polygons|parallelogram properties;rhombus;trapezoid;kite;diagonals of a parallelogram;properties of parallelograms;isosceles trapezoid
md_similar2|Similar triangles and the triangle proportionality theorem|2|Geometry|similarity|aa similarity;sss similarity;triangle proportionality theorem;side-splitter theorem;geometric mean;altitude on hypotenuse
md_circlearea|Arc length, sector area and central angles|2|Geometry|circles1|arc length;sector area;central angle;inscribed angle;minor arc;major arc;radian arc length
md_circleangles|Inscribed angles, tangents and secants|3|Geometry|circlethm|inscribed angle theorem;tangent secant angle;chord chord power;secant secant;cyclic quadrilateral;tangent segments
md_surface|Surface area and volume of prisms, cylinders, cones and spheres|2|Geometry|volume|surface area;prism volume;cylinder volume;cone volume;sphere volume;pyramid volume;lateral area;cavalieri's principle
md_transform2|Translations, reflections, rotations and dilations|2|Geometry|transfm|translation;reflection;rotation;dilation;line of symmetry;rotational symmetry;composition of transformations;tessellations
md_coordproof|Coordinate geometry proofs|3|Geometry|coordgeo|coordinate proof;slope formula proofs;distance formula proofs;midpoint formula;prove a quadrilateral is a parallelogram
md_trigrat|Trigonometric ratios, sine, cosine and tangent|2|Geometry|trigright|sohcahtoa;sine cosine tangent;opposite adjacent hypotenuse;angle of elevation;angle of depression;trig ratios;solving for side lengths
md_areacomp|Area of composite figures and geometric modeling|2|Geometry|perimeterarea|composite figures;shaded region area;irregular polygons area;apothem;regular polygon area;density modeling
# ---- Precalculus ----
md_polyfn2|End behavior, zeros and multiplicity of polynomials|3|Precalculus|polygraph|end behavior;multiplicity of zeros;rational root theorem;descartes' rule of signs;fundamental theorem of algebra;polynomial graphs
md_asymptote|Asymptotes and holes in rational functions|3|Precalculus|rationalfn|vertical asymptote;horizontal asymptote;oblique asymptote;slant asymptote;removable discontinuity;holes in graph
md_expgraph|Graphing exponential and logarithmic functions|2|Precalculus|expfn logs|graphing exponential functions;graphing logarithmic functions;asymptote of exponential;change of base formula;inverse of exponential
md_tricircle|Special angles, reference angles and the unit circle values|3|Precalculus|unitcircle|reference angles;coterminal angles;special angles;30-60-90 on the unit circle;exact trig values;quadrants and signs
md_trigaddl|Trigonometric graphs: sine, cosine, tangent and transformations|3|Precalculus|trigfn|graphing sine;graphing cosine;graphing tangent;period of a trig function;midline;phase shift;trig transformations
md_vectors2|Vector operations, dot product and cross product|3|Precalculus|mvec|dot product;cross product;vector addition;scalar multiplication;unit vector;magnitude of a vector;direction angle;projection
md_seqlimit|Limits of sequences and series basics|3|Precalculus|infseries|limit of a sequence;convergent sequences;divergent sequences;partial sums;sigma notation limits
md_complexop|Operations with complex numbers|3|Precalculus|complexnum|complex conjugate;imaginary unit;adding complex numbers;multiplying complex numbers;modulus of a complex number;complex plane;argand diagram
md_systemsnl|Nonlinear systems of equations|3|Precalculus|systems|nonlinear systems;line and parabola intersection;system of quadratic equations;circle and line intersection
md_conics2|Ellipses, hyperbolas and parabolas|3|Precalculus|conics|ellipse;hyperbola;parabola focus and directrix;foci;eccentricity;standard form of conic sections;major and minor axis
# ---- Calculus ----
md_limitrules|Limit laws, one-sided limits and infinite limits|4|Calculus|limits|limit laws;one-sided limits;left-hand limit;right-hand limit;infinite limits;limit does not exist;direct substitution;limits by factoring
md_derivtable|Derivative rules summary and tangent slopes|4|Calculus|power|derivative rules;derivative of a constant;sum rule;constant multiple rule;slope of the tangent;differentiating polynomials
md_firstderiv|First and second derivative tests|4|Calculus|extrema|first derivative test;second derivative test;increasing and decreasing intervals;local maximum;local minimum;inflection points;concave up;concave down
md_absextrema|Absolute extrema on closed intervals|4|Calculus|extrema|extreme value theorem;absolute maximum;absolute minimum;closed interval method;endpoints and critical points
md_linearapp|Differentials and linearization|4|Calculus|tangent|differentials;linear approximation;error estimation;newton's method;tangent line approximation
md_slopefield|Slope fields and separable differential equations|4|Calculus|diffeq|slope fields;direction fields;separable equations;euler's method;exponential growth differential equation
md_accumfn|Accumulation functions and the Second Fundamental Theorem|4|Calculus|ftc|accumulation function;second fundamental theorem of calculus;integral as accumulation;net change;derivative of an integral
md_areaapps|Net change, motion and the integral|4|Calculus|defint|displacement and distance;net change theorem;velocity integral;total distance traveled;rate in rate out
md_taylorerr|Taylor polynomial error and series radius of convergence|4|Calculus|powerseries|lagrange error bound;radius of convergence;interval of convergence;ratio test power series;taylor polynomial approximation;maclaurin series for e^x
md_altseries|Alternating series, absolute and conditional convergence|4|Calculus|convtests|alternating series test;absolute convergence;conditional convergence;p-series;comparison test;integral test;ratio test;root test
# ---- Statistics and probability ----
md_zscore|Z-scores, percentiles and the empirical rule|2|Statistics|normal|z-score;empirical rule;68-95-99.7 rule;percentile;standardizing;normal curve area;standard normal table
md_boxplot|Box plots, histograms and shapes of distributions|1|Statistics|datadisp|box plot;histogram;dot plot;skewed distribution;symmetric distribution;five-number summary;outliers;stem and leaf plot
md_expdesign|Experiments, observational studies and bias|2|Statistics|sampling|randomized experiment;control group;placebo;blinding;confounding variable;random sampling;sampling bias;observational study;stratified sample;cluster sample
md_probrules|Probability rules: addition, multiplication and complements|2|Statistics|compound|addition rule;multiplication rule;complement rule;mutually exclusive;independent events;venn diagram probability;tree diagram;union and intersection
md_geomdist|Geometric and negative binomial distributions|3|Statistics|binomial|geometric distribution;expected value of geometric;negative binomial;probability of first success
md_ciprop|Confidence intervals for means and proportions|3|Statistics|ci|margin of error;confidence level;critical value;standard error;interval for a proportion;interval for a mean;sample size for confidence interval
md_typeerr|Type I and Type II errors and the power of a test|3|Statistics|hyptest|type i error;type ii error;significance level;alpha;power of a test;null hypothesis;alternative hypothesis;rejecting the null
md_twosample|Two-sample inference: comparing means and proportions|3|Statistics|ttest|two-sample t-test;paired t-test;difference of two proportions;pooled variance;independent samples;matched pairs
md_regrinf|Inference for the slope of a regression line|4|Statistics|bivar ttest|slope inference;t-test for slope;residual plot;standard error of the slope;conditions for regression inference
# ---- Discrete and applied ----
md_logicops|Conditional statements, converses and truth tables|2|Discrete math|logicm|conditional statements;converse;inverse;contrapositive;biconditional;if then statements;truth table;negation;logical equivalence
md_venn|Set operations, Venn diagrams and counting subsets|2|Discrete math|sets|union;intersection;complement;venn diagram;subsets;power set;cardinality;inclusion-exclusion;set builder notation
md_recurrence|Recurrence relations and recursive sequences|3|Discrete math|recursive|recurrence relation;recursive definition;fibonacci;solving recurrences;characteristic equation;tower of hanoi
md_modarith|Modular arithmetic and congruences|3|Discrete math|numtheory|modular arithmetic;congruence;mod;clock arithmetic;modular inverse;chinese remainder theorem;euclidean algorithm;gcd algorithm
md_pigeon|The pigeonhole principle and combinatorial proofs|4|Discrete math|counting|pigeonhole principle;combinatorial proof;binomial coefficients;stars and bars;derangements;inclusion exclusion principle
`);
})(typeof window !== 'undefined' ? window : globalThis);
