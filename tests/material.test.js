#!/usr/bin/env node
// Does a topic get practice and vocabulary of the RIGHT subject? (materialOf in app.js, tables in catalog/material.js)
//  - every row of the tables points at a real topic and at real material
//  - a list of real student wordings gets the right material, or none, in differently named plans
//  - practice that was already answered keeps its old questions, so every mark stays with the question it was earned on
// Run: NODE_PATH=$(npm root -g) node tests/material.test.js [index.html]
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
// [plan, topic, words the material must contain]. '' = there must be no material.
const WANT = [
  // short names in the other subjects (from 225 new wordings, 2026-12-23)
  ['Chemistry', 'polarity', 'Polar covalent'], ['US History', 'causes of the revolution', 'Stamp Act'], ['US History', 'jacksonian era', 'Indian Removal'], ['US History', 'the red scare', 'Prohibition'], ['AP Government', 'voting behavior', 'Electoral College'], ['AP Psychology', 'therapy types', 'Psychotherapy'], ['Geometry', 'rotations and reflections', ''], ['AP Statistics', 'type 1 and type 2 errors', 'hypothesis'], ['AP Statistics', 'z scores', 'z-scores'], ['AP Statistics', 'binomial', 'common probability'], ['AP Statistics', 't test', 'hypothesis'], ['Calculus', 'fundamental theorem', 'fundamental theorem of calculus'], ['Earth Science', 'minerals', 'Igneous'], ['Earth Science', 'weather fronts', 'Cold front'], ['Earth Science', 'seasons', 'Axial tilt'], ['Earth Science', 'fossils', 'Fossil'], ['World History', 'causes of the revolution', ''], ['Latin American History', 'causes of the revolution', '!Stamp Act'], ['Latin-American History', 'causes of the revolution', '!Stamp Act'], ['American History', 'causes of the revolution', 'Stamp Act'], ['Precalculus', 'fundamental theorem', '!fundamental theorem of calculus'], ['Pre-Calculus', 'fundamental theorem', '!fundamental theorem of calculus'], ['AP Calculus AB', 'fundamental theorem', 'fundamental theorem of calculus'], ['Algebra 1', 'binomials', 'polynomial operation'], ['Algebra 2', 'reflections', 'transform'], ['US History', 'second red scare', 'McCarthyism'], ['Nutrition', 'minerals', '!Igneous'], ['English 11', 'seasons', ''], ['Finals', 'therapy', ''], ['AP Government', 'the red scare', '!Militarism'],
  // algebra
  ['Algebra 1', 'Slope', 'slope practice'], ['Algebra 1', 'Slope-intercept form', 'line equation'], ['Algebra 1', 'Writing equations of lines', 'line equation'], ['Algebra 1', 'Solving linear equations', 'two-step'],
  ['Algebra 1', 'Direct variation', 'variation practice'], ['Algebra 1', 'Systems of equations', 'system'], ['Algebra 1', 'Factoring trinomials', 'factor'], ['Algebra 1', 'Scatter plots', 'scatterplots'],
  ['Algebra 2', 'Rational functions', 'asymptote'], ['Algebra 2', 'Rational expressions and equations', 'rational expression'], ['Algebra 2', 'Solving rational equations', 'rational equation'], ['Algebra 2', 'Compound interest', 'annuities'],
  ['Algebra 2', 'Systems of nonlinear equations', 'system'], ['Algebra 2', 'Synthetic division', 'polynomial'], ['Algebra 2', 'Exponential growth and decay', 'growth'], ['Pre-Algebra', 'Angle relationships', 'angle practice'],
  ['AP Statistics', 'Sampling distributions', 'sampling distribution'], ['Statistics', 'Binomial distribution', 'common probability'], ['Calculus', 'Power rule', 'power rule'],
  // anatomy and physiology
  ['Anatomy and Physiology', 'The endocrine system', 'Endocrine gland'], ['A&P 1', 'Endocrine system', 'gland'], ['Anatomy', 'Joints', 'joint'], ['Human Anatomy and Physiology', 'Joints and articulations', 'joint'],
  ['Anatomy', 'Kidneys', 'Nephron'], ['Anatomy', 'Respiratory gas exchange', 'Trachea'], ['Anatomy', 'Skeletal system and bone growth', 'Axial skeleton'], ['Anatomy', 'Blood types', 'Artery'], ['Anatomy', 'The eye', 'Cornea'],
  ['Anatomy', 'Tissue types', 'Epithelial'], ['Anatomy', 'Small intestine', 'digestion'], ['Finals', 'The nervous system', 'Neuron'],
  // found by the independent review of PR 309
  ['AP Chemistry', 'Intermolecular forces', 'Intermolecular force'], ['Chemistry', 'Entropy', 'entropy'], ['Chemistry', 'Half life', 'Half-life'],
  ['Finals', 'Function of the kidney', 'Nephron'], ['Finals', 'Functions of the liver', 'digestion'], ['Finals', 'Functions of the skin', 'Epidermis'], ['Finals', 'Structure and function of the heart', 'Artery'], ['My study plan', 'Functions of blood', 'Artery'], ['Study', 'Function of enzymes', 'Enzyme'],
  ['Midterms', 'Functions of government', ''], ['Finals', 'Functions of management', ''], ['Finals', 'Executive functions', ''], ['Finals', 'Functions', 'function'], ['Finals', 'Domain and range of functions', 'domain'], ['Finals', 'Functions of several variables', 'several variables'], ['Finals', 'Quadratic functions', 'quadratic'],
  ['Algebra 1', 'Graphing linear inequalities', 'inequal'], ['Algebra 1', 'Word problems with systems', 'system'], ['Algebra 1', 'Writing linear equations from two points', 'line equation'], ['Algebra 1', 'Irrational numbers', ''], ['Algebra 2', 'Holes and asymptotes', 'asymptote'],
  ['Algebra 1', 'Variables on both sides', 'multi-step'], ['Algebra 1', 'Standard form', ''], ['Algebra 2', 'Circles in standard form', 'equation of a circle'], ['Algebra 1', 'FOIL', 'polynomial operation'], ['Algebra 1', 'Multiplying binomials', 'polynomial operation'], ['Algebra 1', 'Polynomials and factoring', 'factor'], ['Finals', 'Parametric, polar and vector functions', 'vectors in mathematics'], ['Algebra 2', 'Remainder theorem', 'polynomial division'],
  ['Algebra 2', 'Binomial theorem', 'expansion practice'], ['Algebra 2', 'Radical equations', 'radical equation'], ['Algebra 1', 'Linear vs exponential', 'exponential'], ['Algebra 1', 'sequences', 'sequences'], ['Finals', 'Series', 'series'], ['Finals', 'Power', 'power'], ['Finals', 'Angles', 'angles'],
  ['Business', 'Supply chain', ''], ['Accounting', 'Cash flow', ''], ['AP Psychology', 'Neurons', 'Neurotransmitter'], ['Psychology', 'The neuron', 'Neurotransmitter'], ['AP Psychology', 'Genetics', 'Allele'], ['AP Biology', 'Hardy Weinberg', 'Allele'], ['AP Physics', 'Graphs of motion', 'Velocity'], ['Macroeconomics', 'The Fed', 'Monetary policy'],
  ['A&P 1', 'Sensory receptors', 'Transduction'], ['A&P 1', 'Anatomical terminology', 'Anatomical position'], ['A&P 1', 'Planes of the body', 'Sagittal plane'], ['A&P 1', 'Taste and smell', 'Olfaction'], ['A&P 1', 'The skull', 'Cranium'], ['A&P 1', 'Membrane potential', 'Resting potential'], ['A&P 1', 'Upper limb muscles', 'Biceps'], ['A&P 2', 'Male reproductive anatomy', 'Spermatogenesis'],
  // second review: the word that says what to DO decides (factor, divide, solve), and common textbook headings
  ['Algebra 1', 'Factoring polynomials', 'factor'], ['Algebra 1', 'Factor polynomials', 'factor'], ['Algebra 1', 'Factoring binomials', 'factor'], ['Algebra 1', 'Factor trinomials ax2+bx+c', 'factor'], ['Algebra 2', 'Factoring polynomials completely', 'factor'], ['Algebra 2', 'Factoring higher degree polynomials', 'factor'], ['Algebra 2', 'Zeros and factors of polynomials', 'factor'],
  ['Algebra 2', 'Solving polynomial equations', 'quadratic|'], ['Algebra 2', 'Polynomial equations', 'quadratic|'], ['Algebra 1', 'Dividing polynomials', 'polynomial division'], ['Algebra 2', 'Polynomial long division', 'polynomial division'], ['Algebra 1', 'Multiplying polynomials', 'polynomial operation'], ['Algebra 2', 'Factor theorem', 'polynomial division'], ['Algebra 2', 'Zeros of polynomials', 'quadratic|'],
  ['Algebra 1', 'Decimals', 'decimal'], ['Pre-Algebra', 'Decimals', 'decimal'], ['Finals', 'Decimals', 'decimal'], ['Pre-Algebra', 'Operations with decimals', 'decimal'], ['Algebra 2', 'Domain of rational functions', 'domain'], ['Algebra 1', 'Rational and irrational numbers', 'fraction'], ['Algebra 1', 'Systems of linear inequalities', 'system'], ['Finals', 'Functions of the angle', 'trig'],
  ['Algebra 1', 'Relations and functions', 'understanding functions'], ['Algebra 1', 'Consecutive integer problems', 'word problem'], ['Algebra 1', 'Parent functions', 'transform'], ['Algebra 2', 'Function families', 'transform'], ['Algebra 2', 'Pascal triangle', 'expansion'], ['Algebra 2', 'Average rate of change', 'slope'], ['Algebra 2', 'Systems in three variables', 'system'], ['Algebra 2', 'Quadratic systems', 'system'],
  ['Algebra 1', 'Two-way frequency tables', 'two-way'], ['Algebra 1', 'Rate problems', 'literal'], ['Algebra 1', 'Mixture problems', 'mixture'], ['Algebra 2', 'Standard deviation', 'standard deviation'], ['Algebra 2', 'Circles', 'equation of a circle'], ['Algebra 1', 'Projectile motion problems', 'quadratic'], ['Algebra 1', 'Graphing using intercepts', 'intercept|'],
  ['A&P 1', 'Muscle fibers', 'Sarcomere'], ['A&P 1', 'Nerve fibers', 'Axon'], ['A&P 1', 'Collagen fibers', 'Connective tissue'], ['A&P 1', 'Functions of the skin', 'Epidermis'], ['A&P 1', 'Functions of the kidney', 'Nephron'], ['A&P 1', 'Vision', 'Cornea'], ['A&P 1', 'Hearing and equilibrium', 'Cochlea'], ['A&P 1', 'Smell', 'Olfaction'], ['A&P 2', 'Kidney anatomy', 'Nephron'], ['A&P 2', 'Mechanics of breathing', 'Tidal volume'],
  ['A&P 2', 'Female reproductive anatomy', 'Ovulation'],
  ['Finals', 'Production functions', ''], ['Finals', 'Cost functions', ''], ['Finals', 'Utility functions', ''], ['Finals', 'Membrane function', ''], ['Finals', 'Functions in programming', ''], ['Finals', 'Induction', ''],
  // third review: "functions" with a math word next to it stays math everywhere
  ['Finals', 'Linear functions', 'line'], ['Finals', 'Rational functions', 'asymptote'], ['Finals', 'Log functions', 'log'], ['My study plan', 'Linear functions', 'line'], ['My study plan', 'Rational functions', 'asymptote'], ['My study plan', 'Log functions', 'log'], ['SAT prep', 'Linear functions', 'line'], ['SAT prep', 'Rational functions', 'asymptote'], ['SAT prep', 'Log functions', 'log'],
  ['Finals', 'Modeling with functions', 'model'], ['Finals', 'Cubic functions', 'function'], ['Finals', 'Functions unit 1', 'function'], ['Physics', 'Linear functions', ''], ['Physics', 'Linear models', ''], ['Chemistry', 'Linear models', ''], ['AP Psychology', 'Induction', ''],
  ['Algebra 1', 'Factoring monomials', 'factor'], ['Algebra 1', 'Common monomial factors', 'factor'], ['Algebra 1', 'Factored form of polynomials', 'factor'], ['Algebra 1', 'Graphing quadratics with intercepts', 'quadratic'], ['Algebra 1', 'Repeating decimals', 'fraction'], ['Computer Science', 'Decimals to binary', 'binary'],
  // fourth review: what the function is OF decides
  ['Finals', 'Structure and function of the root', '!math'], ['Finals', 'Functions of roots and stems', '!math'], ['Finals', 'Basic functions of the liver', 'digestion'], ['Finals', 'Understanding functions of the brain', 'Neuron'], ['Finals', 'Integral proteins function', 'Active transport'], ['Physics', 'Position as a function of time', '!math'], ['Finals', 'Growth functions', 'growth'], ['Finals', 'Intro to brain function', 'Neuron'], ['Finals', 'Types of brain functions', 'Neuron'], ['Finals', 'Introduction to functions', 'function'], ['Finals', 'Types of functions', 'function'], ['Finals', 'Shifts of functions', 'shift'],
  ['Algebra 2', 'Combinations of functions', 'compos'], ['Algebra 2', 'Combinations', 'combinatorics'], ['Algebra 2', 'Intercepts of polynomial functions', 'quadratic|'], ['Algebra 2', 'Intercepts of a parabola', 'quadratic|'], ['Algebra 2', 'Intercepts of rational functions', 'asymptote'],
  // fifth review: a topic about intercepts gets questions about intercepts
  ['Algebra 1', 'Intercepts', 'intercept|'], ['Algebra 1', 'Finding intercepts', 'intercept|'], ['Algebra 1', 'Y-intercept', 'intercept|'], ['Algebra 1', 'x-intercept', 'intercept|'], ['Algebra 1', 'x- and y-intercepts', 'intercept|'], ['Algebra 1', 'Zeros and intercepts', 'intercept|'], ['Algebra 1', 'Intercepts of functions', 'intercept|'], ['Algebra 1', 'Intercepts of equations', 'intercept|'], ['Algebra 1', 'Graphing using intercepts', 'intercept|'], ['Finals', 'Finding intercepts', 'intercept|'], ['Finals', 'Zeros', 'intercept|'], ['Algebra 1', 'Intercepts of a graph', 'intercept|'], ['Algebra 2', 'Intercepts and symmetry', 'intercept|'],
  ['Algebra 1', 'Slope and y-intercept', 'line equation'], ['Algebra 1', 'Graphing slope-intercept form', 'line equation'], ['Geometry', 'Arcs intercepted by angles', '!intercept|'],
  // sixth review: one generic word ("properties", "replication", "function") must not outvote the word that names the topic
  ['Algebra 1', 'Square roots', 'square roots|'], ['Algebra 1', 'Simplifying square roots', 'square roots|'], ['Algebra 1', 'Estimating square roots', 'square roots|'], ['Algebra 1', 'Square roots and cube roots', 'square roots|'], ['Algebra 2', 'Square roots', 'square roots|'], ['Algebra 2', 'Simplifying square roots', 'square roots|'], ['Algebra 2', 'Estimating square roots', 'square roots|'], ['Algebra 2', 'Square roots and cube roots', 'square roots|'], ['Finals', 'Square roots', 'square roots|'], ['Finals', 'Simplifying square roots', 'square roots|'], ['Finals', 'Estimating square roots', 'square roots|'], ['Finals', 'Square roots and cube roots', 'square roots|'],
  ['Algebra 2', 'Inverse of a function', 'compos|'], ['Algebra 2', 'Inverses of functions', 'compos|'], ['Algebra 2', 'Composition of a function', 'compos|'], ['Finals', 'Inverse of a function', 'compos|'], ['Finals', 'Inverses of functions', 'compos|'], ['Finals', 'Composition of a function', 'compos|'],
  ['Algebra 2', 'Recursive functions', 'recursive'], ['Finals', 'Recursive functions', 'recursive'],
  ['Algebra 2', 'Slope of a function', 'slope practice'], ['Finals', 'Slope of a function', 'slope practice'],
  ['Algebra 2', 'Sine functions', 'trig'], ['Finals', 'Sine functions', 'trig'],
  ['Finals', 'Exponent properties', 'exponent|'], ['Finals', 'Properties of exponents', 'exponent|'], ['Finals', 'Properties of radicals', 'exponent|'], ['My study plan', 'Exponent properties', 'exponent|'], ['My study plan', 'Properties of exponents', 'exponent|'], ['My study plan', 'Properties of radicals', 'exponent|'],
  ['Finals', 'Log properties', 'logarithm'], ['Finals', 'Logarithm properties', 'logarithm'], ['Finals', 'Properties of logs', 'logarithm'], ['My study plan', 'Log properties', 'logarithm'], ['My study plan', 'Logarithm properties', 'logarithm'], ['My study plan', 'Properties of logs', 'logarithm'],
  ['Finals', 'Properties of equality', ''], ['Finals', 'Properties of matter', ''],
  ['Finals', 'DNA replication', 'Nucleotide'], ['My study plan', 'DNA replication', 'Nucleotide'], ['Science', 'DNA replication', 'Nucleotide'], ['Biology', 'DNA replication', 'Nucleotide'], ['A&P 1', 'DNA replication', 'Nucleotide'],
  ['Finals', 'DNA structure and replication', 'Nucleotide'], ['Finals', 'DNA replication and repair', 'Nucleotide'], ['My study plan', 'DNA structure and replication', 'Nucleotide'], ['My study plan', 'DNA replication and repair', 'Nucleotide'],
  ['Finals', 'Mendelian inheritance', 'Allele'], ['Finals', 'Patterns of inheritance', 'Allele'], ['Finals', 'Inheritance', 'Allele'], ['My study plan', 'Mendelian inheritance', 'Allele'], ['My study plan', 'Patterns of inheritance', 'Allele'], ['My study plan', 'Inheritance', 'Allele'],
  ['Finals', 'Classes and inheritance', 'Encapsulation'],
  ['A&P 1', 'Acid-base balance', 'Buffer'], ['Finals', 'Acid-base balance', 'Buffer'], ['Anatomy and Physiology', 'Acid-base balance', 'Buffer'],
  ['A&P 1', 'Nerve impulses', 'Synapse'], ['Finals', 'Nerve impulses', 'Synapse'],
  ['Finals', 'Conics', 'conic'],
  ['Finals', 'Zeros and roots', 'intercept|'], ['Finals', 'Roots and zeros', 'intercept|'], ['Finals', 'Real zeros', 'intercept|'], ['Finals', 'Complex zeros', 'intercept|'],
  ['Finals', 'Rounding', 'rounding'],
  ['Finals', 'Volumes', 'volume'],
  ['Finals', 'Normal distribution', 'normal distribution'],
  ['Finals', 'Geometric series', 'series'],
  ['Algebra 1', 'Functions and zeros', 'intercept|'],
  ['Algebra 1', 'Absolute value on the number line', 'absolute'],
  ['Algebra 1', 'Factoring expressions', 'factor'],
  ['Statistics', 'Hypothesis test for a proportion', 'hypothesis'],
  ['Algebra 1', 'Square roots and the Pythagorean theorem', 'pythag'], ['Finals', 'Entropy and the second law', 'Entropy'], ['Finals', "Newton's first and second laws", 'Force'],
  // seventh review
  ['Algebra 1', 'Solving quadratics by square roots', 'quadratic|'], ['Algebra 1', 'Solving quadratic equations by taking square roots', 'quadratic|'], ['Algebra 2', 'Solving quadratics by square roots', 'quadratic|'], ['Algebra 2', 'Solving quadratic equations by taking square roots', 'quadratic|'], ['Finals', 'Solving quadratics by square roots', 'quadratic|'], ['Finals', 'Solving quadratic equations by taking square roots', 'quadratic|'],
  ['Algebra 1', 'Solving equations by factoring', 'factor'], ['Algebra 1', 'Factoring difference of squares', 'factor'], ['Algebra 1', 'Factoring the difference of squares', 'factor'], ['Algebra 1', 'Quadratic equations by factoring', 'factor'], ['Algebra 2', 'Solving equations by factoring', 'factor'], ['Algebra 2', 'Factoring difference of squares', 'factor'], ['Algebra 2', 'Factoring the difference of squares', 'factor'], ['Algebra 2', 'Quadratic equations by factoring', 'factor'], ['Finals', 'Solving equations by factoring', 'factor'], ['Finals', 'Factoring difference of squares', 'factor'], ['Finals', 'Factoring the difference of squares', 'factor'], ['Finals', 'Quadratic equations by factoring', 'factor'],
  ['Algebra 1', 'Slopes of perpendicular lines', 'parallel and perpendicular'], ['Algebra 1', 'Slopes of parallel and perpendicular lines', 'parallel and perpendicular'], ['Algebra 2', 'Slopes of perpendicular lines', 'parallel and perpendicular'], ['Algebra 2', 'Slopes of parallel and perpendicular lines', 'parallel and perpendicular'], ['Finals', 'Slopes of perpendicular lines', 'parallel and perpendicular'], ['Finals', 'Slopes of parallel and perpendicular lines', 'parallel and perpendicular'],
  ['A&P 1', 'Fluid, electrolyte and acid-base balance', 'Buffer'], ['A&P 1', 'Buffers in blood', 'Buffer'], ['Finals', 'Fluid, electrolyte and acid-base balance', 'Buffer'], ['Finals', 'Buffers in blood', 'Buffer'],
  ['A&P 1', 'Electrical conduction of the heart', 'Artery'], ['A&P 1', 'Heart conduction', 'Artery'], ['A&P 1', 'Heart function', 'Artery'], ['A&P 1', 'Cardiovascular system', 'Artery'], ['Finals', 'Electrical conduction of the heart', 'Artery'], ['Finals', 'Heart conduction', 'Artery'], ['Finals', 'Heart function', 'Artery'], ['Finals', 'Cardiovascular system', 'Artery'],
  ['A&P 1', 'Blood volume', 'Artery'], ['A&P 1', 'Blood volume and pressure', 'Artery'], ['Finals', 'Blood volume', 'Artery'], ['Finals', 'Blood volume and pressure', 'Artery'],
  ['A&P 1', 'Respiratory volumes', 'Trachea'], ['Finals', 'Respiratory volumes', 'Trachea'],
  ['Finals', 'Distance and midpoint', 'midpoint'], ['Finals', 'Midpoint and distance', 'midpoint'], ['Finals', 'Triangles', 'midpoint'], ['Finals', 'Solving triangles', 'midpoint'],
  ['Finals', 'Conics test', 'conic'], ['Finals', 'Unit 3: Conics', 'conic'],
  ['Finals', 'Order of operations test', 'order of operations'],
  ['Finals', 'Time series', ''], ['Finals', 'The World Series', ''], ['Finals', 'Love triangles', ''],
  ['Algebra 1', 'Properties of triangles', 'triangle'],
  ['Algebra 1', 'DNA replication', ''],
  ['Algebra 1', 'Area word problems', 'area'],
  ['Algebra 1', 'Graphing linear systems', 'system'],
  ['Algebra 1', 'Solving square root equations', 'radical equation'],
  // eighth review
  ['Algebra 1', 'Power rule', 'exponent|'], ['Algebra 2', 'Power rule', 'exponent|'],
  ['Algebra 1', 'Power rule for exponents', 'exponent|'], ['Algebra 1', 'Product and power rules for exponents', 'exponent|'], ['Algebra 2', 'Power rule for exponents', 'exponent|'], ['Algebra 2', 'Product and power rules for exponents', 'exponent|'], ['Finals', 'Power rule for exponents', 'exponent|'], ['Finals', 'Product and power rules for exponents', 'exponent|'],
  ['Algebra 1', 'Finding standard deviation', 'standard deviation'], ['Algebra 1', 'Variance and standard deviation', 'standard deviation'], ['Algebra 1', 'Mean and standard deviation', 'standard deviation'], ['Algebra 2', 'Finding standard deviation', 'standard deviation'], ['Algebra 2', 'Variance and standard deviation', 'standard deviation'], ['Algebra 2', 'Mean and standard deviation', 'standard deviation'], ['Finals', 'Finding standard deviation', 'standard deviation'], ['Finals', 'Variance and standard deviation', 'standard deviation'], ['Finals', 'Mean and standard deviation', 'standard deviation'],
  ['Finals', 'Right triangles', 'midpoint'], ['Finals', 'Triangle sum theorem', 'midpoint'], ['Finals', 'Distance between two points', 'midpoint'], ['Finals', 'Midpoint of a segment', 'midpoint'], ['Finals', 'Distance problems', 'midpoint'],
  ['Finals', 'Volumes of prisms and cylinders', 'volume'],
  ['Finals', 'Rounding to the nearest ten', 'rounding'],
  ['Finals', 'Series and sequences', 'series'],
  ['Finals', 'Piecewise graphs', 'piecewise'],
  ['Finals', 'Components of blood', 'Artery'], ['Finals', 'Regulation of blood volume', 'Artery'], ['Finals', 'Total blood volume', 'Artery'],
  ['Finals', 'Bone fractures', ''], ['Finals', 'Fractures', ''], ['Finals', 'Abdominal quadrants', ''], ['Finals', 'Management models', ''],
  ['Algebra 1', 'Quadrants', 'coordinate'],
  ['A&P 1', 'Unit 4: Acids and bases', 'Acid'], ['A&P 1', 'Properties of acids and bases', 'Acid'],
  ['Finals', 'Normal distribution homework', 'normal distribution'],
  ['Finals', 'Muscle power', 'Synovial'],
  ['Finals', 'Surface area of the lungs', 'Trachea'],
  // ninth review
  ['A&P 1', 'Neuron structure and function', 'Synapse'], ['A&P 1', 'Neuron structure', 'Synapse'], ['Anatomy and Physiology', 'Neuron structure and function', 'Synapse'], ['Anatomy and Physiology', 'Neuron structure', 'Synapse'], ['Biology', 'Neuron structure and function', 'Synapse'], ['Biology', 'Neuron structure', 'Synapse'], ['Finals', 'Neuron structure and function', 'Synapse'], ['Finals', 'Neuron structure', 'Synapse'],
  ['Algebra 1', 'Exponential word problems', 'exponential'], ['Algebra 2', 'Exponential word problems', 'exponential'], ['Finals', 'Exponential word problems', 'exponential'],
  ['Finals', 'Box and whisker plots', 'box plots'],
  ['A&P 1', 'Cellular level of organization', 'Homeostasis'], ['A&P 1', 'Chemical level of organization', 'Homeostasis'], ['Finals', 'Cellular level of organization', 'Homeostasis'], ['Finals', 'Chemical level of organization', 'Homeostasis'],
  ['Algebra 1', 'Real number system', 'numbers'], ['Finals', 'Real number system', 'numbers'],
  ['Finals', 'Organ systems', ''], ['Finals', 'Inorganic compounds', ''],
  ['A&P 1', 'Aldosterone', 'gland'], ['A&P 1', 'ADH', 'gland'],
  ['Finals', 'No solution and infinite solutions', 'multi-step'],
  ['Finals', 'Causation vs correlation', 'scatterplots'],
  ['Algebra 1', 'Polynomial roots', 'quadratic|'],
  ['Algebra 1', 'Chapter 7 Standard deviation', 'standard deviation'],
  ['A&P 1', 'Unit 4: pH', 'Acid'],
  // rows of TOPIC_WORDS must not reach into other topics (found by running every alias of the topic map through them)
  ['Algebra 2', 'Asymptote of exponential', 'log'], ['Number Theory', 'Chinese remainder theorem', 'number theory'], ['Number Theory', 'The Chinese remainder theorem', 'number theory'], ['Calculus 1', 'Product, quotient and power rules', 'product'], ['AP Calculus AB', 'Power and product rules', 'product'], ['Algebra 1', 'Product, quotient and power rules', 'exponent'], ['Algebra 1', 'Power and product rules', 'exponent'], ['Finals', 'Power and quotient rules', 'exponent'], ['Precalculus', 'Power and quotient rules', 'exponent'], ['Algebra 2', 'Product, quotient and power rules of logarithms', 'log'], ['Calculus 1', 'Power and product rules of logarithms', 'log'], ['Precalculus', 'Power rules of logs', 'log'], ['Finals', 'Logarithm product, quotient and power rules', 'log'], ['Calculus 1', 'Average rate of change', 'deriv'], ['Algebra 1', 'Average rate of change', 'slope'], ['A&P 2', 'Male reproductive system', 'Spermatogenesis'], ['A&P 2', 'Female reproductive system', 'Ovulation'], ['A&P 1', 'Classification of bones', 'Axial skeleton'], ['Geometry', 'Triangle inequality theorem', ''], ['Precalculus', 'Asymptotes of hyperbolas', 'conic'], ['Finals', 'Hyperbola asymptotes', 'conic'], ['Precalculus', 'Asymptotes of tangent functions', ''], ['Precalculus', 'Vertical asymptotes', 'asymptote'], ['Finals', 'The triangle inequality', ''], ['Anatomy and Physiology', 'Hormones', 'Endocrine gland'], ['Calculus 2', 'Integrals of rational functions', '!asymptote'], ['Biology', 'Blood type genetics', 'Allele'], ['Biology', 'Cloning vectors', 'PCR'], ['Statistics', 'Generalized linear models', 'scatterplots'],
  ['Physics', 'Linear motion', '!Hybrid'], ['Algebra 2', 'Nonlinear inequalities', 'quadratic|'], ['Algebra 2', 'Irrational functions', ''], ['Algebra 1', 'Nonlinear functions', 'understanding functions'], ['My study plan', 'Functions of several variables', 'several variables'], ['Finals', 'Functions of x', 'function'], ['Chemistry', 'Linear geometry', 'hybrid'],
  // a shared word in another subject
  ['AP Psychology', 'The endocrine system', 'gland'], ['AP Psychology', 'Power and obedience', 'Conformity'], ['Criminal Justice', 'The court system', 'Trial court'], ['Finals', 'The solar system', 'planet'], ['Finals', 'Growth mindset', 'mindset'],
  ['Finals', 'Economic growth', 'Real GDP'], ['AP Computer Science A', 'Inheritance', 'Encapsulation'], ['Operating Systems', 'Memory management', 'RAM'], ['Environmental Science', 'Ecosystems and energy flow', 'Producer'],
  ['American Literature', 'The Harlem Renaissance', 'Harlem'], ['World History', 'The Russian Revolution', 'Tsar'], ['Macroeconomics', 'Money supply and interest rates', 'Reserve requirement'],
  ['Corporate Finance', 'Bond valuation', ''], ['Finance', 'Derivatives', ''], ['Sociology', 'The education system', ''], ['Sociology', 'Social systems', ''], ['Nursing', 'Growth charts', ''], ['AP Psychology', 'Growth and development', ''],
  ['Principles of Management', 'Evolution of management thought', ''], ['Economics', 'Poverty and inequality', ''], ['Organic Chemistry', 'Radical reactions', ''], ['Computer Science', 'Data compression', '']
];
const LEGACY = S => Object.fromEntries(Object.entries(S).map(([name, T]) => [name, Object.fromEntries(Object.keys(T).map(topic => { let h = 5381;
  [undefined, 1].forEach(qv => [0, 1].forEach(practiceSet => { const a = { id: 'old1', topic, practiceSet, correct: { 0: true, 3: true } }; if (qv) a.qv = qv; const x = JSON.stringify(questionsFor(a, { id: 'x', name, topics: [topic], schedule: {} })); for (let i = 0; i < x.length; i++) h = (h * 33 ^ x.charCodeAt(i)) >>> 0; })); return [topic, h.toString(36)]; }))]));
(async () => {
  const b = await chromium.launch(); const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + path.resolve(process.argv.slice(2).find(a => a[0] !== '-') || 'index.html') + '?flag=miniTests:off');
  let pass = 0, fail = 0; const ok = (n, c, d) => { if (c) pass++; else { fail++; console.log('FAIL ' + n + (d ? '  [' + String(d).slice(0, 400) + ']' : '')); } };
  const got = await p.evaluate(W => W.map(([c, t]) => { const s = { id: 'x', name: c, topics: [t] }, m = materialOf(s, t); return { math: !!m.cat || !!(m.e && m.e.k === 'math'), has: hasPractice(s, t) || !!kbFor(s, t), text: m.cat ? m.cat.re.source : m.e ? m.e.mod + ' ' + m.e.t.map(x => x[0]).join(' ') : '' }; }), WANT);
  WANT.filter(w => w[2][0] === '!').forEach(([c, t, w]) => { const g = got[WANT.findIndex(x => x[0] === c && x[1] === t)]; ok(`${c} / ${t} does not get ${w.slice(1)}`, w === '!math' ? !g.math : !g.text.includes(w.slice(1)), g.text); });
  WANT.filter(w => w[2][0] !== '!').forEach(([c, t, w]) => { const i = WANT.findIndex(x => x[0] === c && x[1] === t); ok(`${c} / ${t} gets ${w || 'no material'}`, w ? got[i].has && got[i].text.toLowerCase().includes(w.toLowerCase()) : !got[i].has, got[i].text || 'none'); });
  const r = await p.evaluate(W => {
    const I = StudyHallIntake, out = { bad: [], kinds: [], first: [], old: {} }, dead = m => !m || !(m.cat || m.e);
    Object.entries(TOPIC_MATERIAL).forEach(([id, to]) => { if (!I.BY[id]) out.bad.push('unknown topic ' + id); else if (to !== 0 && dead(nodeMaterial(id))) out.bad.push(id + ' -> ' + to + ' finds nothing'); });
    TOPIC_WORDS.forEach(w => { if (w[2] !== 0 && (/^[#=]/.test(w[2]) ? !libEntry(w[2]) : w[2][0] === '~' ? !QLIB.some(c => c.re.source === w[2].slice(1)) : !I.BY[w[2]] || dead(nodeMaterial(w[2])))) out.bad.push('words ' + w[1] + ' -> ' + w[2]); });
    /* library entries stay inside the kinds listed for the topic */
    /* these share material with a neighbouring subject on purpose: gas laws, acid-base balance, memory, the Renaissance, presentations */
    const SHARED = { idealgas: 'chemistry', ph_gaskin: 'chemistry', pd_gaslaw: 'chemistry', fluidbal: 'chemistry', st_mem: 'psychology', st_present: 'english', ar_renaiss: 'history' };
    I.NODES.forEach(n => { const m = nodeMaterial(n.id); if (m.cat && n.kind !== 'math') out.kinds.push(n.id + ' gets generated math'); if (n.kind === 'math' && m.e && m.e.k !== 'math') out.kinds.push(n.id + ' gets ' + m.e.k);
      if (m.e && m.e.k !== 'other' && m.e.k !== SHARED[n.id] && !(TOPIC_KINDS[n.kind] || []).includes(m.e.k)) out.kinds.push(n.id + ' (' + n.kind + ') gets ' + m.e.k); });
    /* an entry of the topic's own subject wins over one of a neighbouring subject (Intermolecular forces: chemistry, not Newton's laws) */
    I.NODES.forEach(n => { const own = (TOPIC_KINDS[n.kind] || [])[0], m = nodeMaterial(n.id); if (!(n.id in TOPIC_MATERIAL) && m.e && m.e.k !== own && KB.some(e => e.k === own && e.re.test(n.name))) out.first.push(n.id + ' gets ' + m.e.k + ', not ' + own); });
    /* a topic typed with its full name, in a plan of its own subject, gets exactly that topic's material (calculus full names and the hand-made everyday names of kb-aliases.js go first) */
    const NAMES = { math: 'Mathematics', physics: 'Physics', chemistry: 'Chemistry', biology: 'Biology', earth: 'Earth science', history: 'History', gov: 'Government', econ: 'Economics', business: 'Business', psych: 'Psychology', cs: 'Computer Science', eng: 'Engineering' };
    out.exact = I.NODES.filter(n => NAMES[n.kind]).filter(n => { const m = materialOf({ name: NAMES[n.kind], topics: [] }, n.name), w = nodeMaterial(n.id); return !(m.cat && m.cat.first) && !(m.e && m.e.al && m.e.al.some(a => a.t.test(n.name))) && (m.cat !== w.cat || m.e !== w.e); }).map(n => n.id);
    /* marks from before this change: same questions as the word lookup gave, until New set */
    const s = { id: 'x', name: 'AP Psychology', topics: ['The endocrine system'], schedule: {} }, a = { id: 'q1', topic: 'The endocrine system', practiceSet: 0, correct: { 0: true } };
    out.old.math = questionsFor(a, s).map(q => q.tag).includes('Word Problem'); a.correct = {}; out.old.fresh = !questionsFor(a, s).some(q => q.tag === 'Word Problem') && questionsFor(a, s).length === 5;
    a.correct = { 0: true }; a.qv = 2; out.old.kept = !questionsFor(a, s).some(q => q.tag === 'Word Problem');
    /* marks with qv 1 (calculus practice of the version before materialOf) keep the questions of that version, for every math topic and in differently named plans */
    out.v1 = []; ['Calculus 1', 'Algebra 2', 'Biology', 'Finals'].forEach(name => I.NODES.filter(n => n.kind === 'math').forEach(n => { const s = { id: 'x', name, topics: [n.name], schedule: {} }; if (!mathAllowed(s, n.name)) return; const c = calcTopic(n.name, s); if (!c) return;
      const want = c.drill, qs = questionsFor({ id: 'q2', topic: n.name, practiceSet: 0, correct: { 0: true }, qv: 1 }, s); const r = rng(n.name + '|q2|0'), off = Math.floor(r() * want.length), first = want[off % want.length](r, rangeFor(levelOf({ topic: n.name }))); if (!qs.length || qs[0].q !== first.q) out.v1.push(name + ' / ' + n.name); }));
    /* the stored version is the oldest one with the same questions */
    const store = (name, t) => versionToStore({ id: 'q3', topic: t, practiceSet: 0 }, { id: 'x', name, topics: [t], schedule: {} });
    out.store = [store('Algebra 1', 'Quadratic formula'), store('Biology', 'Mitosis'), store('Calculus 1', 'Partial fractions'), store('AP Psychology', 'The endocrine system'), store('Algebra 1', 'Factoring monomials'), store('Algebra 1', 'Multiplying polynomials')].join();
    /* whatever is stored, the questions a student just answered stay on screen */
    out.moved = []; W.filter(w => w[2] && w[2][0] !== '!').forEach(([name, t]) => { const s = { id: 'x', name, topics: [t], schedule: {} }, a = { id: 'q4', topic: t, practiceSet: 0 }, before = JSON.stringify(questionsFor(a, s)); const v = versionToStore(a, s); if (v) a.qv = v; a.correct = { 0: true }; if (JSON.stringify(questionsFor(a, s)) !== before) out.moved.push(name + ' / ' + t); });
    return out;
  }, WANT);
  ok('calculus practice answered before keeps its questions', r.v1.length === 0, r.v1.join('; ')); ok('the stored version is the oldest with the same questions', r.store === '0,0,1,2,0,2', r.store); ok('answering never changes the questions on screen', r.moved.length === 0, r.moved.join('; '));
  ok('every correction points at a real topic and real material', r.bad.length === 0, r.bad.join('; '));
  ok('no topic gets generated math or a library entry of another subject', r.kinds.length === 0, r.kinds.join('; '));
  ok('material of the own subject goes first', r.first.length === 0, r.first.join('; '));
  ok('a topic under its own name gets its own material', r.exact.length === 0, r.exact.length + ': ' + r.exact.join(', '));
  ok('answered practice from before keeps its questions', r.old.math); ok('unanswered practice gets the right subject', r.old.fresh); ok('newly answered practice keeps the right subject', r.old.kept);
  /* practice answered before this change: tests/legacy-questions.json holds a fingerprint of every question, option and answer (sets 0 and 1, no qv and qv 1) that version 5a0b262 gave.
     It was made by running this block on that version. Do not refresh it because it fails: that means saved marks now sit on other questions. */
  { const file = path.join(__dirname, 'legacy-questions.json'), saved = JSON.parse(fs.readFileSync(file, 'utf8')).plans;
    const now = await p.evaluate(LEGACY, saved);
    Object.keys(saved).forEach(c => { const bad = Object.keys(saved[c]).filter(t => saved[c][t] !== now[c][t]); ok(`${Object.keys(saved[c]).length} answered practice blocks in ${c} keep all their questions`, !bad.length, bad.join('; ')); }); }
  /* names that hold the separator of a simple joined key must not share material */
  { const v = await p.evaluate(() => { const g = (name, t) => { const m = materialOf({ id: 'x', name, topics: [t] }, t); return m.cat ? m.cat.re.source : m.e ? m.e.t[0][0] : 'none'; }, clear = () => matSeen.clear();
      clear(); const a = g('Biology|Mitosis', 'Memory'); clear(); const b = g('Biology', 'Mitosis|Memory'); clear(); g('Biology|Mitosis', 'Memory'); const b2 = g('Biology', 'Mitosis|Memory'); clear(); g('Biology', 'Mitosis|Memory'); const a2 = g('Biology|Mitosis', 'Memory'); return { same: a === a2 && b === b2, differ: a !== b, a, b }; });
    ok('plans whose names contain | do not share material', v.same && v.differ, JSON.stringify(v)); }
  /* reload with answered practice: marks and version stay, and so do the questions */
  { const list = [['The endocrine system', undefined], ['The endocrine system', 2], ['Memory', undefined]].map(([topic, qv], i) => Object.assign({ id: 'rl' + i, type: 'Practice', topic, durationMin: 20, done: false, practiceSet: 0, correct: { 0: true, 2: true } }, qv ? { qv } : {}));
    list.push({ id: 'rl3', type: 'Practice', topic: 'Partial fractions', durationMin: 20, done: false, practiceSet: 0, correct: { 1: true }, qv: 1 }, { id: 'rl4', type: 'Practice', topic: 'The endocrine system', durationMin: 20, done: false, practiceSet: 0 });
    const plan = { id: 'rl', name: 'Finals', topics: [...new Set(list.map(a => a.topic))], cards: [], materials: [], topicMeta: {}, mode: 'topics', difficulty: 'Moderate', endDate: '2099-01-31', schedule: { '2099-01-01': list } };
    const c = await b.newContext(); /* only the first load is given data; the second must find what the first one saved. Over http: Chromium can forget file:// storage on a quick reload, with the live version too */
    const page = path.resolve(process.argv.slice(2).find(a => a[0] !== '-') || 'index.html'), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
    const sv = require('http').createServer((rq, rs) => { const f = path.join(path.dirname(page), path.normalize(decodeURIComponent(rq.url.split('?')[0]))); fs.readFile(f, (e, d) => { if (e) { rs.writeHead(404); return rs.end(); } rs.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); rs.end(d); }); });
    await new Promise(done => sv.listen(0, '127.0.0.1', done)); const home = 'http://127.0.0.1:' + sv.address().port + '/' + path.basename(page) + '?flag=miniTests:off';
    const seed = JSON.stringify({ subjects: [plan], quickTasks: [], settings: {}, logged: {} });
    const q = await c.newPage(); await q.addInitScript(v => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('studyHallDemo_v1', v); } }, seed);
    const read = async first => { await q.goto(home); const r = await q.evaluate(first => { const s = state.subjects[0], by = id => Object.values(s.schedule).flat().find(a => a.id === id); if (first) { by('rl0').correct[1] = true; Object.assign(by('rl4'), { correct: { 3: true }, qv: 2 }); save(); } return JSON.stringify(Object.values(s.schedule).flat().filter(a => /^rl/.test(a.id)).map(a => [a.id, a.qv || 0, a.correct, questionsFor(a, s).map(x => x.q)])); }, first); return r; };
    const one = await read(true), two = await read(false), rows = JSON.parse(one); await c.close(); sv.close(); sv.closeAllConnections();
    ok('answered practice keeps marks, version and questions after a reload', one === two && rows.map(x => x[1]).join() === '0,2,0,1,2' && rows.map(x => Object.keys(x[2]).join('')).join() === '012,02,02,1,3' && rows.every(x => x[3].length > 0), two.slice(0, 300)); }
  /* an empty answer is no answer: the block stays free of a version; a real one stores it */
  { const v = await p.evaluate(() => { const s = { id: 'emp', name: 'AP Psychology', topics: ['The endocrine system'], cards: [], materials: [], topicMeta: {}, mode: 'topics', difficulty: 'Moderate', endDate: '2099-01-31', schedule: { '2099-01-01': [{ id: 'emp1', type: 'Practice', topic: 'The endocrine system', durationMin: 20, done: false, practiceSet: 0 }] } };
      state.subjects.push(s); state.currentSubjectId = 'emp'; const a = s.schedule['2099-01-01'][0], q = questionsFor(a, s)[0], box = document.createElement('div'); box.innerHTML = '<span id="qf-emp1-0"></span><input type="radio" name="q-emp1-0" value="' + q.ans + '">'; document.body.append(box);
      checkQ('emp1', 0, 'mc'); const empty = a.qv; box.querySelector('input').checked = true; checkQ('emp1', 0, 'mc'); box.remove(); state.subjects.pop(); state.currentSubjectId = null; return [empty === undefined, a.qv, !!(a.correct || {})[0]].join(); });
    ok('an empty answer stores no question version, a real one does', v === 'true,2,true', v); }
  /* opening the app with these topics already saved: loading looks up every topic before the rest of app.js has run, so anything it needs must be defined first */
  { const plans = [...new Set(WANT.map(w => w[0]))].map((name, i) => { const topics = [...new Set(WANT.filter(w => w[0] === name).map(w => w[1]).concat(['Functions', 'Linear functions', 'Trig functions', 'Function of the kidney', 'Functions of two variables']))];
      return { id: 'load' + i, name, topics, cards: [], materials: [], topicMeta: {}, mode: 'topics', difficulty: 'Moderate', endDate: '2099-01-31', schedule: { '2099-01-01': topics.map((t, j) => ({ id: 'l' + i + '_' + j, type: 'Practice', topic: t, durationMin: 20, done: false, practiceSet: 0 })) } }; });
    const c = await b.newContext(); await c.addInitScript(v => localStorage.setItem('studyHallDemo_v1', v), JSON.stringify({ subjects: plans, quickTasks: [], settings: {}, logged: {} }));
    const q = await c.newPage(), bad = []; q.on('pageerror', e => bad.push(e.message)); await q.goto('file://' + path.resolve(process.argv.slice(2).find(a => a[0] !== '-') || 'index.html') + '?flag=miniTests:off');
    const seen = await q.evaluate(() => ({ html: document.getElementById('app').innerHTML.length, plans: typeof state === 'undefined' ? 0 : state.subjects.length })).catch(e => ({ html: 0, plans: 0, e: e.message }));
    ok('the app opens with every one of these topics already saved', !bad.length && seen.html > 500 && seen.plans === plans.length, bad.join(' | ') + ' ' + JSON.stringify(seen)); await c.close(); }
  /* standard lesson titles (tests/lesson-titles.json): the material of each was read and approved. A change fails here until someone reads the new match and runs this file with --update. */
  { const file = path.join(__dirname, 'lesson-titles.json'), saved = {}, groups = JSON.parse(fs.readFileSync(file, 'utf8')); /* plans -> material -> titles */
    Object.entries(groups).forEach(([plans, M]) => Object.entries(M).forEach(([m, titles]) => plans.split(', ').forEach(c => titles.forEach(line => line.split('; ').forEach(t => { (saved[c] = saved[c] || {})[t] = m; })))));
    const now = await p.evaluate(S => Object.fromEntries(Object.entries(S).map(([c, T]) => [c, Object.fromEntries(Object.keys(T).map(t => { const m = materialOf({ id: 'x', name: c, topics: [t] }, t); return [t, m.cat ? 'practice: ' + m.cat.re.source.slice(0, 60) : m.e ? m.e.k + ': ' + m.e.t[0][0] : 'none']; }))])), saved);
    if (process.argv.includes('--update')) { const out = {}, plans = Object.keys(now), all = [...new Set(plans.flatMap(c => Object.keys(now[c])))];
      all.forEach(t => { const by = {}; plans.filter(c => t in now[c]).forEach(c => (by[now[c][t]] = by[now[c][t]] || []).push(c)); Object.entries(by).forEach(([m, cs]) => { const g = out[cs.join(', ')] = out[cs.join(', ')] || {}; (g[m] = g[m] || []).push(t); }); });
      Object.values(out).forEach(g => Object.keys(g).forEach(m => { const L = []; g[m].forEach(t => { if (L.length && (L[L.length - 1] + '; ' + t).length < 160) L[L.length - 1] += '; ' + t; else L.push(t); }); g[m] = L; })); fs.writeFileSync(file, JSON.stringify(out, null, 1) + '\n'); }
    else Object.keys(saved).forEach(c => { const d = Object.keys(saved[c]).filter(t => saved[c][t] !== now[c][t]); ok(`${Object.keys(saved[c]).length} lesson titles in ${c} keep their approved material`, !d.length, d.map(t => `${t}: ${saved[c][t]} -> ${now[c][t]}`).join('; ')); }); }
  ok('no page errors', errs.length === 0, errs.join(' | '));
  console.log(`${pass} passed, ${fail} failed`); await b.close(); process.exit(fail ? 1 : 0);
})();
