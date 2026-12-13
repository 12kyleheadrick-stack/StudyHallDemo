/* StudyHall topic catalog: more math. One topic per row. Format is explained at addCatalog() in intake.js.
   id | Topic name | level 1-5 | Module | prerequisite ids | other wording that means this topic | w = generic wording */
StudyHallIntake.addCatalog('math', `
# ----- Arithmetic and number sense -----
addsub|Adding and subtracting whole numbers and decimals|1|Arithmetic foundations||addition and subtraction, regrouping, carrying and borrowing, adding decimals, subtracting decimals
multdiv|Multiplication and division|1|Arithmetic foundations|addsub|multiplication facts, times tables, long division, multi-digit multiplication, dividing decimals, division with remainders
primes|Factors, multiples and primes|1|Arithmetic foundations|multdiv|prime numbers, prime factorization, least common multiple, LCM, divisibility rules, multiples, composite numbers
percentapps|Percent applications|2|Arithmetic foundations|percents ratios|percent increase, percent decrease, percent change, discounts, sales tax, simple interest, markup, finding a percent of a number
# ----- Algebra extensions -----
sequences|Arithmetic and geometric sequences|3|Sequences and series|lines exps|arithmetic sequence, geometric sequence, common difference, common ratio, recursive formula, explicit formula, nth term
seriesm|Series and summation notation|4|Sequences and series|sequences|summation notation, sigma notation, arithmetic series, geometric series, partial sums, sum of a series
complexnum|Complex numbers|3|Algebra extensions|quad radicals|imaginary numbers, imaginary unit, complex conjugate, complex plane, operations with complex numbers
matrices|Matrices|4|Algebra extensions|systems|matrix multiplication, determinant, inverse matrix, augmented matrix, matrix operations, row reduction
piecewise|Piecewise functions|3|Graphs and functions|funcs abs|piecewise-defined function, step function, greatest integer function
rationalfn|Rational functions and asymptotes|4|Graphs and functions|rational graphs|vertical asymptote, horizontal asymptote, holes in a graph, slant asymptote, graphing rational functions
polydiv|Polynomial division and the remainder theorem|3|Polynomials|poly|long division of polynomials, synthetic division, remainder theorem, factor theorem
polyroots|Zeros of polynomial functions|4|Polynomials|polydiv polyfn|rational root theorem, fundamental theorem of algebra, zeros of a polynomial, multiplicity, end behavior
expgrowth|Exponential growth and decay|3|Exponentials and logarithms|expfn percentapps|compound interest, doubling time, continuous growth, population growth model, depreciation
logprops|Properties of logarithms and log equations|4|Exponentials and logarithms|logs expfn|change of base, solving logarithmic equations, solving exponential equations, natural logarithm, log rules, ln
# ----- Trigonometry and analytic geometry -----
invtrig|Inverse trigonometric functions|4|Trigonometry|trigfn inverse|inverse trig, arcsin, arccos, arctan, inverse sine, inverse cosine, inverse tangent
lawsines|Law of sines and law of cosines|4|Trigonometry|trig|ambiguous case, oblique triangles, solving non-right triangles, law of cosines
polar|Polar coordinates and parametric equations|5|Analytic geometry|trigfn|polar graphs, parametric equations, polar form, converting polar and rectangular, parametric curves
conics|Conic sections|4|Analytic geometry|quad pyth|ellipse, hyperbola, equation of a circle, parabola equation, focus and directrix, standard form of a conic
# ----- Geometry -----
angles|Angles and angle relationships|2|Geometry|coord|supplementary angles, complementary angles, vertical angles, parallel lines and transversals, angle pairs, angle measure, angle bisector
triangles|Triangle properties and congruence|3|Geometry|angles|congruent triangles, triangle congruence, SSS, SAS, ASA, isosceles triangle, triangle inequality, midsegment, centroid
geoproofs|Geometric proofs|3|Geometry|triangles|two-column proof, paragraph proof, postulates and theorems, proving triangles congruent, CPCTC, flow proof
similarity|Similar figures|3|Geometry|ratios triangles|similar triangles, scale factor, AA similarity, proportional sides, indirect measurement, scale drawings
specialrt|Special right triangles|3|Geometry|pyth radicals|30-60-90, 45-45-90, special right triangle, triangle ratios
polygons|Polygons and quadrilaterals|3|Geometry|angles|quadrilaterals, parallelogram, rhombus, trapezoid, interior angles of a polygon, regular polygon, kite, rectangle properties
circlesgeo|Circles: arcs, chords and angles|3|Geometry|angles|central angle, inscribed angle, arc length, chord, tangent line, sector area, secant, arc measure
geotransform|Rigid motions and dilations|3|Geometry|coord|translations and rotations, reflections over a line, dilation, rigid motion, line of symmetry, congruence transformations
coordgeo|Distance, midpoint and coordinate geometry|3|Geometry|pyth coord|distance formula, midpoint formula, coordinate proof, partitioning a segment
# ----- Statistics and probability -----
dataviz|Data displays|1|Statistics||bar graph, histogram, dot plot, line plot, box plot, stem-and-leaf, pictograph, frequency table
centerspread|Center and spread of data|2|Statistics|stats|standard deviation, interquartile range, IQR, variance, outliers, five-number summary, quartiles, measures of spread
normaldist|The normal distribution|4|Statistics|centerspread|z-score, empirical rule, bell curve, standard normal, 68-95-99.7, normal curve
scatterreg|Scatterplots and regression|3|Statistics|lines|line of best fit, linear regression, correlation coefficient, residuals, least squares, trend line, correlation vs causation
sampling|Sampling and study design|3|Statistics|stats|random sample, sampling bias, survey design, observational study, stratified sample, simple random sample
statinfer|Confidence intervals and hypothesis tests|5|Statistics|normaldist sampling|confidence interval, hypothesis test, p-value, null hypothesis, t-test, margin of error, significance level, chi-square
counting|Counting, permutations and combinations|4|Probability|prob|permutations, combinations, factorial, fundamental counting principle, nCr, nPr, counting principle
condprob|Conditional probability and independence|4|Probability|prob|conditional probability, independent events, Bayes, tree diagram, two-way table, dependent events, mutually exclusive
probdist|Probability distributions and expected value|5|Probability|counting condprob|expected value, binomial distribution, random variable, geometric distribution, discrete distribution
# ----- Calculus extensions -----
linapprox|Linear approximation and differentials|5|Derivatives|deriv|tangent line approximation, differentials, linearization
curvesketch|Curve sketching|5|Applications of derivatives|extrema|concavity, inflection point, second derivative test, first derivative test, increasing and decreasing
riemann|Riemann sums and area under a curve|5|Integrals|antideriv|left endpoint, right endpoint, midpoint rule, trapezoidal rule, approximating area, accumulation
intapps|Applications of integrals|5|Integrals|defint|area between curves, volume of revolution, disk method, washer method, shell method, average value of a function
ibp|Integration by parts|5|Integrals|usub product|u dv, LIATE, integrating products
trigsub|Partial fractions and trig substitution|5|Integrals|ibp trigid|partial fractions, trigonometric substitution, trig sub
improper|Improper integrals|5|Integrals|defint limitinf|improper integral, converges, integral to infinity
seriescalc|Infinite series and convergence tests|5|Series|seriesm limits|ratio test, integral test, comparison test, alternating series, p-series, convergence of a series, divergence test
taylor|Taylor and power series|5|Series|seriescalc higher|maclaurin, power series, radius of convergence, taylor polynomial, interval of convergence
diffeq|Differential equations|5|Differential equations|antideriv|separable equation, slope field, Euler's method, initial value problem, logistic growth, direction field
`);
