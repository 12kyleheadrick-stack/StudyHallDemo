/* StudyHall topic catalog, batch 2: more math (middle school to college): pre-algebra, precalculus, AP and college calculus, linear algebra,
   discrete math, differential equations, statistics. Format: id | Topic name | level 1-5 | Module | prerequisite ids | other wording | w = generic wording. See addCatalog() in intake.js. */
(function (SHI) {

SHI.addCatalog('math', `
# ----- Number sense and pre-algebra -----
place|Place value and rounding|1|Arithmetic foundations||place value, rounding numbers, comparing and ordering numbers, expanded form, estimation, number sense, decimals on the number line
fracops|Operations with fractions|1|Arithmetic foundations|fractions multdiv|adding fractions, subtracting fractions, multiplying fractions, dividing fractions, mixed numbers operations, simplifying fractions, equivalent fractions, fraction word problems
decops|Operations with decimals|1|Arithmetic foundations|place addsub|adding decimals, multiplying decimals, dividing decimals, decimal word problems, converting fractions to decimals, repeating decimals
exponentsbasic|Exponents and square roots (basics)|1|Arithmetic foundations|multdiv|squares and cubes, perfect squares, square roots basics, powers of ten, exponent notation, evaluating powers
numbersystems|Number systems: rational and irrational|2|Arithmetic foundations|fractions radicals|rational numbers, irrational numbers, real numbers, natural numbers, whole numbers, number classification, pi and irrationals, repeating and terminating decimals
prealgexp|Expressions and equations in pre-algebra|2|Algebra foundations|vars fracops|one-variable equations, writing expressions, inverse operations, equivalent expressions, two-step equations, evaluating variable expressions, combining like terms
coordgeo1|Graphing points and simple relations|2|Graphs and functions|coord|plotting points, tables of values, graphing from a table, independent and dependent variables, proportional relationships graph, direct variation, constant of proportionality
mgeo|Measurement geometry: perimeter, area, volume|2|Geometry|multdiv|area of triangles and parallelograms, circumference, area of circle, volume of prisms, volume of cylinders, surface area of solids, nets, composite figures, volume of pyramids cones spheres
angles1|Basic angles and shapes|1|Geometry||types of angles, acute obtuse right, classifying triangles, classifying quadrilaterals, lines and rays, parallel and perpendicular lines, symmetry, polygons basics, measuring angles with a protractor
dataanalysis1|Mean, median, mode and range|1|Statistics|dataviz|mean median mode, measures of center, range of data set, finding the average, data distribution shape, comparing data sets, mean absolute deviation
probbasic|Basic probability|1|Probability|fractions|simple probability, theoretical probability, experimental probability, sample space, compound events, probability of an event, odds, tree diagrams basics
# ----- Algebra I and II, deeper -----
absineq|Absolute value equations and inequalities|3|Equations and inequalities|abs ineq|absolute value equation, absolute value inequality, compound inequality absolute value, distance on a number line, solving |x| problems
linearsys3|Systems of equations and inequalities|3|Equations and inequalities|systems ineq|graphing systems of inequalities, linear programming, three-variable systems, feasible region, system word problems, inconsistent and dependent systems
expressions2|Rational exponents and radical expressions|3|Algebra foundations|exps radicals|rational exponents, fractional exponents, simplifying radicals, radical operations, solving radical equations, extraneous solutions, rationalizing denominator
quadgraph|Graphing quadratics|3|Quadratics|quad graphs|vertex form, standard form of a quadratic, axis of symmetry, vertex of a parabola, transformations of parabolas, quadratic function graph, roots of quadratic, quadratic modeling
quadapps|Quadratic applications and inequalities|3|Quadratics|quadgraph|projectile word problems, maximum area problems, quadratic inequalities, quadratic models, discriminant and number of solutions, systems with quadratics
variation|Direct, inverse and joint variation|3|Graphs and functions|lines rational|direct variation, inverse variation, joint variation, combined variation, constant of variation, variation word problems
funcops|Operations on functions|3|Graphs and functions|fnotation|sum of functions, difference of functions, product of functions, quotient of functions, domain of combined functions, combining functions
fnbehavior|Function behavior: increasing, even and odd|4|Graphs and functions|graphs transform|increasing and decreasing intervals, even and odd functions, symmetry of functions, end behavior, local maximum and minimum, average rate of change of a function, one-to-one function
absfn|Absolute value and radical functions|3|Graphs and functions|transform abs radicals|graphing absolute value functions, square root function, cube root function, parent functions, graphing radical functions
expmodeling|Modeling with functions|4|Graphs and functions|expgrowth quadapps|linear exponential and quadratic models, regression modeling, choosing a model, curve fitting, mathematical modeling, logistic function, data modeling
# ----- Precalculus -----
trigunit|Radians and the unit circle in depth|4|Trigonometry|unitcircle|radian measure, degree-radian conversion, reference angles, coterminal angles, arc length and sector area, angular speed, special angles, unit circle coordinates
trigfn2|Graphing sine, cosine and tangent|4|Trigonometry|trigfn|amplitude, period of trig functions, phase shift, vertical shift of trig graphs, graphing sinusoids, midline, tangent graph, cosecant secant cotangent graphs
trigsolve|Solving trigonometric equations|4|Trigonometry|trigid trigunit|solving trig equations, general solutions of trig equations, inverse trig in equations, double angle formulas, half angle formulas, sum and difference formulas, product to sum
trigapps|Applications of trigonometry|4|Trigonometry|lawsines|angle of elevation, angle of depression, bearings, navigation problems, harmonic motion trig, surveying, vectors and trig, area of a triangle with sine
vectors2|Vectors and the dot product|4|Analytic geometry|trig|vector addition, magnitude of a vector, unit vector, dot product, angle between vectors, projection of a vector, vector components, cross product
parametric|Parametric and polar functions in depth|5|Analytic geometry|polar|derivatives of parametric equations, arc length of polar curves, area in polar coordinates, polar curves, cardioid, limacon, rose curve, parametric motion
exploglaw|Exponential and logarithmic functions in depth|4|Exponentials and logarithms|logprops|natural exponential function, e and continuous compounding, logarithmic scales, decibels and richter, exponential models with e, logistic growth model, half-life equations
seqprecalc|Sequences and series in precalculus|4|Sequences and series|seriesm|mathematical induction, binomial theorem, pascal's triangle, infinite geometric series, convergence of geometric series, recursive sequences, sigma notation properties
limitspre|Limits and the idea of calculus (precalculus)|4|Limits|funcs|limit notation, one-sided limits, limits from tables and graphs, average and instantaneous rate, continuity ideas, tangent line concept, infinity and limits
# ----- Calculus I and II, deeper -----
limcalc|Limit laws and computing limits|5|Limits|limits|limit laws, direct substitution, factoring limits, rationalizing limits, squeeze theorem, limits of trig functions, special trig limits, limits at infinity, indeterminate forms
contcalc|Continuity and the Intermediate Value Theorem|5|Limits|continuity|intermediate value theorem, types of discontinuity, removable discontinuity, jump discontinuity, continuity on an interval, continuous functions properties
derdef|The derivative as a limit|5|Derivatives|limcalc|limit definition of the derivative, difference quotient, derivative at a point, tangent line equation, differentiability, derivative notation, instantaneous velocity, derivative and continuity
derrules|Differentiation rules in depth|5|Derivatives|derdef|constant rule, sum rule, derivatives of exponentials, derivatives of logs, derivatives of inverse trig, derivatives of inverse functions, logarithmic differentiation
relrates2|Related rates problems|5|Applications of derivatives|related|ladder problem, expanding circle, cone filling with water, shadow problems, related rates strategy, rates of change in geometry, balloon problems
optim2|Optimization problems|5|Applications of derivatives|optim|maximize area, minimize cost, box with maximum volume, closest point problems, applied optimization, constraint equations, endpoint checks
motion|Motion along a line|5|Applications of derivatives|higher|position velocity acceleration, speed, particle motion, free fall calculus, displacement and total distance, rectilinear motion
theorems|Rolle's theorem and the Mean Value Theorem|5|Applications of derivatives|mvt|rolle's theorem, extreme value theorem, mean value theorem applications, hypotheses of theorems
integrals2|Integration techniques overview|5|Integrals|usub|substitution method, integration by parts, trigonometric integrals, trig substitution, partial fractions, integrating rational functions, tabular integration, integral tables
fundamental|The Fundamental Theorem of Calculus in depth|5|Integrals|ftc|FTC part 1, FTC part 2, accumulation functions, net change theorem, antiderivative and area, definite integral properties, integral of a derivative
arclen|Arc length, surface area and work|5|Integrals|intapps|arc length integral, surface of revolution, work and force integrals, hydrostatic force, center of mass integral, fluid pressure integral, spring work problems
sequences2|Sequences and limits of sequences|5|Series|seqprecalc|limit of a sequence, monotonic sequences, bounded sequences, recursive sequences convergence, squeeze theorem for sequences, convergence of sequences
convtests|Series convergence tests in depth|5|Series|seriescalc|geometric series test, telescoping series, p-series test, limit comparison test, absolute and conditional convergence, alternating series error, root test
powerser|Power series and Taylor series in depth|5|Series|taylor|radius and interval of convergence, differentiating power series, integrating power series, taylor series of e^x, taylor series of sin x, lagrange error bound, taylor remainder, common maclaurin series
# ----- Multivariable calculus -----
multivar1|Functions of several variables|5|Multivariable calculus|polar|level curves, partial derivatives, limits in two variables, tangent plane, gradient, directional derivative, chain rule multivariable, contour plots, surfaces in 3D
multivar2|Optimization in several variables|5|Multivariable calculus|multivar1|critical points of functions of two variables, second derivative test multivariable, lagrange multipliers, constrained optimization, saddle points, absolute extrema multivariable
multiint|Multiple integrals|5|Multivariable calculus|multivar1 intapps|double integrals, triple integrals, iterated integrals, change of variables, polar double integral, cylindrical coordinates, spherical coordinates, jacobian, volume by double integral
vectorcalc|Vector calculus|5|Multivariable calculus|multiint|line integrals, conservative vector fields, green's theorem, divergence theorem, stokes' theorem, curl and divergence, surface integrals, flux, gradient fields, potential function
# ----- Differential equations -----
ode1|First-order differential equations|5|Differential equations|diffeq|separable differential equations, linear first-order ODE, integrating factor, exact equations, slope fields and euler, orthogonal trajectories, mixing problems, population models ODE
ode2|Second-order linear equations|5|Differential equations|ode1|homogeneous linear ODE, characteristic equation, undetermined coefficients, variation of parameters, spring-mass ODE, resonance ODE, damped oscillator, general solution
odeadv|Laplace transforms and systems of ODEs|5|Differential equations|ode2|laplace transform, inverse laplace, step functions in ODE, systems of differential equations, eigenvalue method ODE, phase plane, equilibrium points, power series solutions, numerical methods ODE
# ----- Linear algebra -----
linalg1|Vectors and systems of linear equations|4|Linear algebra|systems matrices|gaussian elimination, row echelon form, reduced row echelon form, solution sets, vectors in R^n, linear combinations, span, linear independence, homogeneous systems
linalg2|Matrix algebra and determinants|4|Linear algebra|linalg1|matrix multiplication properties, matrix inverse, determinant properties, cofactor expansion, cramer's rule, transpose, elementary matrices, LU decomposition, invertible matrix theorem
vecspace|Vector spaces and linear maps|5|Linear algebra|linalg2|vector space axioms, subspaces, basis and dimension, null space, column space, rank-nullity theorem, linear transformations, kernel and image, change of basis, coordinate vectors
eigen|Eigenvalues and eigenvectors|5|Linear algebra|vecspace|characteristic polynomial, eigenspace, diagonalization, similar matrices, spectral theorem, symmetric matrices, matrix powers, singular value decomposition, positive definite matrices, markov chains
orthog|Orthogonality and least squares|5|Linear algebra|vecspace|orthogonal vectors, gram-schmidt, orthogonal projection, least squares solution, orthonormal basis, QR factorization, inner product spaces, orthogonal complement
# ----- Discrete math, proofs, number theory -----
logicproof|Logic and mathematical proof|4|Discrete mathematics|primes|direct proof, proof by contradiction, proof by contrapositive, proof by induction, quantifiers, truth tables in math, sets and subsets, necessary and sufficient conditions, counterexamples, proof writing
sets|Sets, relations and functions|4|Discrete mathematics|logicproof|set operations, venn diagrams, power sets, cartesian product, equivalence relations, partial orders, injective surjective bijective, cardinality, countable and uncountable sets, function composition
combinat|Combinatorics|4|Discrete mathematics|counting|inclusion-exclusion, pigeonhole principle, binomial coefficients, stars and bars, generating functions, recurrence relations, catalan numbers, derangements, multinomial coefficients
graphthy|Graph theory|4|Discrete mathematics|sets|euler paths, hamiltonian cycles, trees and spanning trees, graph coloring, planar graphs, bipartite graphs, adjacency matrix, shortest path, dijkstra, connectivity, network flow
numthy|Number theory|4|Discrete mathematics|primes logicproof|modular arithmetic, congruences, euclidean algorithm, gcd and lcm proofs, chinese remainder theorem, fermat's little theorem, rsa cryptography, diophantine equations, prime factorization theorem, euler's totient
realanal|Real analysis basics|5|Higher mathematics|logicproof limcalc|epsilon-delta definition, sequences and convergence proofs, completeness axiom, cauchy sequences, uniform continuity, riemann integral definition, series convergence proofs, compactness, metric spaces
abstractalg|Abstract algebra basics|5|Higher mathematics|sets|groups, subgroups, cyclic groups, homomorphisms, rings and fields, cosets and lagrange's theorem, permutation groups, quotient groups, integral domains, group isomorphism
# ----- Statistics, deeper -----
stats2|Probability distributions and random variables|4|Statistics|probdist|discrete random variables, continuous random variables, expected value and variance, binomial and poisson, uniform distribution, joint distributions, covariance, law of large numbers, central limit theorem, sampling distributions
hyptests|Hypothesis testing in depth|5|Statistics|statinfer|type I and type II error, power of a test, z-test, t-test, two-sample t-test, paired t-test, chi-square test, ANOVA, one-sided and two-sided tests, test statistic, critical value
confint2|Confidence intervals in depth|5|Statistics|statinfer|confidence interval for a mean, confidence interval for a proportion, margin of error, sample size determination, interpretation of confidence level, t distribution, standard error
regression2|Regression and correlation analysis|5|Statistics|scatterreg|least squares regression line, r squared, residual plots, inference for regression slope, multiple regression, outliers and influential points, extrapolation, categorical predictors
bayes|Bayesian statistics and probability|5|Statistics|condprob|bayes' theorem, prior and posterior, likelihood, total probability, bayesian inference, false positives, base rate fallacy, conditional independence
nonparam|Nonparametric and experimental design|5|Statistics|hyptests sampling|chi-square goodness of fit, chi-square independence, randomized block design, blinding and placebo, confounding variables, experimental units, factorial design, bootstrapping, permutation tests
`);

})(StudyHallIntake);
