/* StudyMeadow: generated chemistry calculations, one skill at a time, chosen by the '~name' rows in catalog/focus-science.js.
   Same rules as catalog/focus-math.js. `units` lets typedNum() in app.js accept "40 g", "+2" and "2+". Numbers are picked so that every answer is exact, and any constant or molar mass a question needs is in the question. */
(typeof window !== 'undefined' ? window : globalThis).QLIB_FOCUS_CHEM = function (H) {
  const { fr, ri } = H, S = x => String(Math.round(x * 1e6) / 1e6), pick = (r, a) => a[Math.floor(r() * a.length)];
  const mc = (r, q, right, wrong) => { const o = [right].concat(wrong).map(x => [r(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]); return { kind: 'mc', q, opts: o, ans: o.indexOf(right) }; };
  const MM = [['H2O', 18], ['CO2', 44], ['NaOH', 40], ['O2', 32], ['N2', 28], ['CH4', 16], ['NH3', 17], ['CaCO3', 100], ['MgO', 40], ['SO2', 64], ['Fe2O3', 160], ['C6H12O6', 180]];
  const FORM = [['CO2', '12 + 2 x 16', 44, 'C = 12, O = 16'], ['H2O', '', 18, 'H = 1, O = 16'], ['CH4', '', 16, 'C = 12, H = 1'], ['NH3', '', 17, 'N = 14, H = 1'], ['CaCO3', '', 100, 'Ca = 40, C = 12, O = 16'], ['H2SO4', '', 98, 'H = 1, S = 32, O = 16'], ['C6H12O6', '', 180, 'C = 12, H = 1, O = 16'], ['Mg(OH)2', '', 58, 'Mg = 24, O = 16, H = 1'], ['Fe2O3', '', 160, 'Fe = 56, O = 16'], ['HNO3', '', 63, 'H = 1, N = 14, O = 16'], ['C2H6', '', 30, 'C = 12, H = 1'], ['SO3', '', 80, 'S = 32, O = 16']];
  /* reactants and products with coefficients; molar masses for the ones used in mass questions */
  const RX = [
    [[[2, 'H2'], [1, 'O2']], [[2, 'H2O']]], [[[1, 'N2'], [3, 'H2']], [[2, 'NH3']]], [[[1, 'CH4'], [2, 'O2']], [[1, 'CO2'], [2, 'H2O']]], [[[2, 'Mg'], [1, 'O2']], [[2, 'MgO']]], [[[4, 'Al'], [3, 'O2']], [[2, 'Al2O3']]], [[[2, 'Na'], [1, 'Cl2']], [[2, 'NaCl']]],
    [[[4, 'Fe'], [3, 'O2']], [[2, 'Fe2O3']]], [[[1, 'C3H8'], [5, 'O2']], [[3, 'CO2'], [4, 'H2O']]], [[[2, 'KClO3']], [[2, 'KCl'], [3, 'O2']]], [[[2, 'H2O2']], [[2, 'H2O'], [1, 'O2']]], [[[2, 'Al'], [3, 'Cl2']], [[2, 'AlCl3']]], [[[2, 'C2H6'], [7, 'O2']], [[4, 'CO2'], [6, 'H2O']]], [[[1, 'Zn'], [2, 'HCl']], [[1, 'ZnCl2'], [1, 'H2']]], [[[2, 'Na'], [2, 'H2O']], [[2, 'NaOH'], [1, 'H2']]]
  ];
  const side = (l, hide) => l.map(([n, f]) => (f === hide ? '? ' : n === 1 ? '' : n) + f).join(' + ');
  const eq = (e, hide) => side(e[0], hide) + ' -> ' + side(e[1], hide);
  const two = (r, e) => { const l = e[0].concat(e[1]), a = pick(r, l), b = pick(r, l.filter(x => x !== a)); return [a, b]; };
  const EL = [['Carbon', 6], ['Nitrogen', 7], ['Oxygen', 8], ['Sodium', 11], ['Magnesium', 12], ['Aluminum', 13], ['Chlorine', 17], ['Potassium', 19], ['Calcium', 20], ['Iron', 26], ['Copper', 29], ['Zinc', 30]];
  const ION = [['Na', 11, 1], ['Mg', 12, 2], ['Al', 13, 3], ['K', 19, 1], ['Ca', 20, 2], ['Cl', 17, -1], ['O', 8, -2], ['S', 16, -2], ['N', 7, -3], ['F', 9, -1]];
  const chg = c => (Math.abs(c) === 1 ? '' : Math.abs(c)) + (c > 0 ? '+' : '-');
  const OX = [['S', 'H2SO4', 6], ['N', 'HNO3', 5], ['Mn', 'KMnO4', 7], ['Cr', 'K2Cr2O7', 6], ['C', 'CO2', 4], ['C', 'CO', 2], ['S', 'SO2', 4], ['S', 'SO3', 6], ['N', 'NH3', -3], ['Fe', 'Fe2O3', 3], ['Cl', 'NaCl', -1], ['Cl', 'HClO4', 7], ['P', 'H3PO4', 5], ['C', 'CH4', -4], ['S', 'H2S', -2], ['Cu', 'CuO', 2], ['N', 'NO2', 4], ['O', 'O2', 0], ['Mn', 'MnO2', 4], ['N', 'NO3-', 5], ['S', 'SO4^(2-)', 6], ['Cr', 'CrO4^(2-)', 6]];
  const HALF = [['Zn', -0.76], ['Cu', 0.34], ['Ag', 0.8], ['Fe', -0.44], ['Ni', -0.26], ['Pb', -0.13], ['Al', -1.66], ['Mg', -2.37], ['Sn', -0.14]];
  const EMP = [['CH2O', 'C6H12O6', 30, 180, ['CHO', 'CH4O']], ['CH2', 'C2H4', 14, 28, ['CH', 'CH3']], ['CH2', 'C4H8', 14, 56, ['CH', 'CH3']], ['CH', 'C6H6', 13, 78, ['CH2', 'C2H']], ['CH', 'C2H2', 13, 26, ['CH2', 'C2H']], ['HO', 'H2O2', 17, 34, ['H2O', 'HO2']], ['CH3', 'C2H6', 15, 30, ['CH2', 'CH4']], ['NO2', 'N2O4', 46, 92, ['NO', 'N2O']], ['CH2O', 'C2H4O2', 30, 60, ['CHO', 'CH4O']], ['C2H5', 'C4H10', 29, 58, ['CH3', 'C2H4']], ['P2O5', 'P4O10', 142, 284, ['PO2', 'PO3']], ['CH2', 'C6H12', 14, 84, ['CH', 'CH3']]];
  const M = {
'moles': { n: 8, drill: [
  r => { const [f, m] = pick(r, MM), n = ri(r, 2, 9); return { q: 'How many moles are in ' + n * m + ' g of ' + f + '? (molar mass ' + m + ' g/mol)', ans: S(n) }; },
  r => { const [f, m] = pick(r, MM), n = pick(r, [0.5, 1.5, 2, 2.5, 3, 4, 5]); return { q: 'What is the mass in grams of ' + n + ' mol of ' + f + '? (molar mass ' + m + ' g/mol)', ans: S(n * m) }; },
  r => { const x = pick(r, FORM); return { q: 'What is the molar mass of ' + x[0] + ' in g/mol? (' + x[3] + ')', ans: S(x[2]) }; },
  r => { const n = ri(r, 2, 9); return { q: S(n * 6.02) + ' x 10^23 molecules are how many moles? (1 mole = 6.02 x 10^23)', ans: S(n) }; }] },
'stoichiometry': { n: 8, drill: [
  r => { const e = pick(r, RX), [a, b] = two(r, e), k = ri(r, 1, 5); return { q: eq(e) + '. How many moles of ' + b[1] + ' go with ' + a[0] * k + ' mol of ' + a[1] + '?', ans: S(b[0] * k) }; },
  r => { const k = ri(r, 1, 6); return { q: '2H2 + O2 -> 2H2O. How many grams of H2O form from ' + 4 * k + ' g of H2 with plenty of O2? (H2 = 2 g/mol, H2O = 18 g/mol)', ans: S(36 * k) }; },
  r => { const k = ri(r, 1, 6); return { q: 'CaCO3 -> CaO + CO2. How many grams of CO2 form from ' + 50 * k + ' g of CaCO3? (CaCO3 = 100 g/mol, CO2 = 44 g/mol)', ans: S(22 * k) }; },
  r => { const k = ri(r, 1, 6); return { q: 'N2 + 3H2 -> 2NH3. How many grams of N2 are needed to make ' + 34 * k + ' g of NH3? (N2 = 28 g/mol, NH3 = 17 g/mol)', ans: S(28 * k) }; }] },
'percent yield': { n: 6, drill: [
  r => { const t = ri(r, 2, 10) * 10, p = pick(r, [50, 60, 70, 75, 80, 90]); return { q: 'The theoretical yield is ' + t + ' g and the actual yield is ' + S(t * p / 100) + ' g. What is the percent yield?', ans: S(p) }; },
  r => { const t = ri(r, 2, 10) * 10, p = pick(r, [50, 60, 70, 80, 90]); return { q: 'The theoretical yield is ' + t + ' g and the percent yield is ' + p + '%. What is the actual yield in grams?', ans: S(t * p / 100) }; },
  r => { const t = ri(r, 2, 10) * 10, p = pick(r, [50, 60, 70, 80, 90]); return { q: 'A reaction gives ' + S(t * p / 100) + ' g, which is a ' + p + '% yield. What is the theoretical yield in grams?', ans: S(t) }; }] },
'limiting reactants': { n: 6, drill: [
  r => { const e = pick(r, RX.filter(e => e[0].length === 2)), [a, b] = e[0], k = ri(r, 1, 4), x = ri(r, 1, 3), first = r() < 0.5, na = a[0] * (first ? k : k + x), nb = b[0] * (first ? k + x : k); return mc(r, eq(e) + '. You have ' + na + ' mol of ' + a[1] + ' and ' + nb + ' mol of ' + b[1] + '. What is the limiting reactant?', first ? a[1] : b[1], [first ? b[1] : a[1], 'Neither one', e[1][0][1]]); },
  r => { const e = pick(r, RX.filter(e => e[0].length === 2)), [a, b] = e[0], k = ri(r, 1, 4), x = ri(r, 1, 3), first = r() < 0.5, na = a[0] * (first ? k : k + x), nb = b[0] * (first ? k + x : k), c = e[1][0]; return { q: eq(e) + '. You have ' + na + ' mol of ' + a[1] + ' and ' + nb + ' mol of ' + b[1] + '. How many moles of ' + c[1] + ' can form?', ans: S(c[0] * k) }; },
  r => { const e = pick(r, RX.filter(e => e[0].length === 2)), [a, b] = e[0], k = ri(r, 1, 4), x = ri(r, 1, 3); return { q: eq(e) + '. You have ' + a[0] * k + ' mol of ' + a[1] + ' and ' + b[0] * (k + x) + ' mol of ' + b[1] + '. How many moles of ' + b[1] + ' are left over?', ans: S(b[0] * x) }; }] },
'molarity': { n: 8, drill: [
  r => { const c = pick(r, [0.5, 1, 1.5, 2, 3, 4]), v = pick(r, [0.5, 1, 2, 3, 4]); return { q: 'What is the molarity of ' + S(c * v) + ' mol of solute in ' + v + ' L of solution?', ans: S(c) }; },
  r => { const c = pick(r, [0.1, 0.2, 0.5, 1, 2, 3]), v = pick(r, [100, 200, 250, 500, 750]); return { q: 'How many moles of NaCl are in ' + v + ' mL of a ' + c + ' M solution?', ans: S(c * v / 1000) }; },
  r => { const c = pick(r, [0.5, 1, 2, 3]), v = pick(r, [1, 2, 3, 0.5]); return { q: 'How many grams of NaOH are needed for ' + v + ' L of a ' + c + ' M solution? (NaOH = 40 g/mol)', ans: S(40 * c * v) }; },
  r => { const c = pick(r, [0.5, 1, 2, 4]), v = pick(r, [1, 2, 3, 5]); return { q: 'How many liters of a ' + c + ' M solution hold ' + S(c * v) + ' mol of solute?', ans: S(v) }; }] },
'molality': { n: 6, drill: [
  r => { const c = pick(r, [0.5, 1, 2, 3, 4]), v = pick(r, [0.5, 1, 2, 3]); return { q: 'What is the molality of ' + S(c * v) + ' mol of solute in ' + v + ' kg of solvent?', ans: S(c) }; },
  r => { const c = pick(r, [0.5, 1, 2, 3]), g = pick(r, [200, 500, 1000, 1500]); return { q: 'How many moles of solute go into ' + g + ' g of water to make a ' + c + ' m (molal) solution?', ans: S(c * g / 1000) }; },
  r => { const n = ri(r, 1, 5), v = pick(r, [0.5, 1, 2]); return { q: S(n * 40) + ' g of NaOH (40 g/mol) dissolve in ' + v + ' kg of water. What is the molality?', ans: S(n / v) }; }] },
'dilution': { n: 6, drill: [
  r => { const m = pick(r, [2, 4, 5, 10]), v = ri(r, 1, 9) * 10, c = pick(r, [0.1, 0.2, 0.5, 1]); return { q: v + ' mL of a ' + S(c * m) + ' M solution is diluted to ' + v * m + ' mL. What is the new molarity?', ans: S(c) }; },
  r => { const m = pick(r, [2, 4, 5, 10]), v = ri(r, 1, 9) * 10, c = pick(r, [0.1, 0.2, 0.5, 1]); return { q: 'How many mL of a ' + S(c * m) + ' M solution do you need to make ' + v * m + ' mL of a ' + c + ' M solution?', ans: S(v) }; },
  r => { const m = pick(r, [2, 3, 4, 5]), v = ri(r, 1, 9) * 10, c = pick(r, [0.1, 0.2, 0.5, 1]); return { q: 'You have ' + v + ' mL of a ' + S(c * m) + ' M solution. How many mL of water do you add to make it ' + c + ' M? (volumes add up)', ans: S(v * m - v) }; }] },
'density': { n: 8, drill: [
  (r, L) => { const d = ri(r, 2, L), v = ri(r, 2, L + 3); return { q: 'What is the density in g/mL of ' + d * v + ' g of a substance that fills ' + v + ' mL?', ans: S(d) }; },
  (r, L) => { const d = pick(r, [0.8, 1.2, 2.5, 2.7, 7.9, 8.9]), v = ri(r, 1, 6) * 10; return { q: 'What is the mass in grams of ' + v + ' cm^3 of a material with a density of ' + d + ' g/cm^3?', ans: S(d * v) }; },
  (r, L) => { const d = ri(r, 2, L), v = ri(r, 2, L + 3); return { q: 'What is the volume in mL of ' + d * v + ' g of a substance with a density of ' + d + ' g/mL?', ans: S(v) }; },
  (r, L) => { const v = ri(r, 2, 9), d = ri(r, 2, L), a = ri(r, 2, 5) * 10; return { q: 'A ' + d * v + ' g metal object raises the water in a cylinder from ' + a + ' mL to ' + (a + v) + ' mL. What is its density in g/mL?', ans: S(d) }; }] },
'percent composition': { n: 6, drill: [
  r => { const x = pick(r, [['S', 'SO2', 'S = 32, O = 16', 50], ['O', 'SO3', 'S = 32, O = 16', 60], ['Ca', 'CaCO3', 'Ca = 40, C = 12, O = 16', 40], ['C', 'CaCO3', 'Ca = 40, C = 12, O = 16', 12], ['C', 'CH4', 'C = 12, H = 1', 75], ['Mg', 'MgO', 'Mg = 24, O = 16', 60], ['C', 'C6H12O6', 'C = 12, H = 1, O = 16', 40], ['C', 'C2H6', 'C = 12, H = 1', 80], ['Fe', 'Fe2O3', 'Fe = 56, O = 16', 70], ['Cu', 'CuO', 'Cu = 64, O = 16', 80], ['O', 'CaCO3', 'Ca = 40, C = 12, O = 16', 48]]); return { q: 'What percent of the mass of ' + x[1] + ' is ' + x[0] + '? (' + x[2] + ')', ans: S(x[3]) }; },
  r => { const m = ri(r, 1, 9) * 10, p = pick(r, [20, 30, 40, 60, 70, 80]); return { q: 'A ' + m + ' g sample of a compound holds ' + S(m * p / 100) + ' g of iron. What percent of it is iron?', ans: S(p) }; },
  r => { const m = ri(r, 1, 9) * 10, x = pick(r, [['Ca', 'CaCO3', 40], ['S', 'SO2', 50], ['C', 'CH4', 75], ['Fe', 'Fe2O3', 70]]); return { q: x[1] + ' is ' + x[2] + '% ' + x[0] + ' by mass. How many grams of ' + x[0] + ' are in ' + m + ' g of it?', ans: S(m * x[2] / 100) }; }] },
'empirical formulas': { n: 6, drill: [
  r => { const x = pick(r, EMP); return mc(r, 'What is the empirical formula of ' + x[1] + '?', x[0], [x[1]].concat(x[4])); },
  r => { const x = pick(r, EMP); return { q: 'The empirical formula is ' + x[0] + ' (' + x[2] + ' g/mol) and the molar mass is ' + x[3] + ' g/mol. What is the molecular formula?', ans: x[1] }; },
  r => { const [a, b] = pick(r, [[1, 4], [1, 3], [1, 2], [1, 1], [2, 5], [3, 8], [3, 4], [2, 3], [5, 12]]), k = pick(r, [0.5, 1, 2]); return { q: 'A compound has ' + S(a * k) + ' mol of C and ' + S(b * k) + ' mol of H. What is its empirical formula?', ans: 'C' + (a > 1 ? a : '') + 'H' + (b > 1 ? b : '') }; }] },
'balancing equations': { n: 8, drill: [
  r => { const e = pick(r, RX), x = pick(r, e[0].concat(e[1])); return { q: 'Balance with the smallest whole numbers: ' + eq(e, x[1]) + '. Which number goes in place of the question mark?', ans: S(x[0]) }; },
  r => { const e = pick(r, RX), n = e[0].concat(e[1]).reduce((s, x) => s + x[0], 0), plain = e.map(s => s.map(x => x[1]).join(' + ')).join(' -> '); return { q: 'Balance ' + plain + ' with the smallest whole numbers. What do all the coefficients add up to?', ans: S(n) }; }] },
'boyle': { n: 6, drill: [
  r => { const m = ri(r, 2, 5), p = ri(r, 1, 6), v = ri(r, 1, 9); return { q: 'A gas has a volume of ' + v * m + ' L at ' + p + ' atm. What is its volume in liters at ' + p * m + ' atm? (same temperature)', ans: S(v) }; },
  r => { const m = ri(r, 2, 5), p = ri(r, 1, 6), v = ri(r, 1, 9); return { q: 'A gas at ' + p + ' atm is squeezed from ' + v * m + ' L to ' + v + ' L. What is the new pressure in atm? (same temperature)', ans: S(p * m) }; },
  r => { const m = ri(r, 2, 5); return mc(r, 'The volume of a gas becomes ' + m + ' times larger at the same temperature. What happens to its pressure?', 'It falls to 1/' + m, ['It rises ' + m + ' times', 'It stays the same', 'It falls to 0']); }] },
'charles': { n: 6, drill: [
  r => { const m = pick(r, [1.5, 2, 3]), t = pick(r, [200, 300, 250, 280]), v = ri(r, 1, 6) * 2; return { q: 'A gas has a volume of ' + v + ' L at ' + t + ' K. What is its volume in liters at ' + S(t * m) + ' K? (same pressure)', ans: S(v * m) }; },
  r => { const m = pick(r, [1.5, 2, 3]), t = pick(r, [200, 300, 250, 280]), v = ri(r, 1, 6) * 2; return { q: 'A gas grows from ' + v + ' L to ' + S(v * m) + ' L at constant pressure. It started at ' + t + ' K. What is the new temperature in kelvins?', ans: S(t * m) }; },
  r => { const c = pick(r, [0, 10, 20, 25, 27, 50, 77, 100, 127, -23, -73]); return { q: 'Gas laws need kelvins. What is ' + c + ' °C in kelvins? (add 273)', ans: S(c + 273) }; }] },
'combined gas law': { n: 6, drill: [
  r => { const a = pick(r, [2, 3, 4]), b = pick(r, [2, 3]), v = ri(r, 1, 6) * a; return { q: 'A gas has a volume of ' + v + ' L at 1 atm and 200 K. What is its volume in liters at ' + a + ' atm and ' + 200 * b + ' K?', ans: S(v * b / a) }; },
  r => { const a = pick(r, [2, 3, 4]), b = pick(r, [2, 3]), q0 = ri(r, 1, 5); return { q: 'A gas at ' + q0 + ' atm, ' + a * 2 + ' L and 300 K is changed to 2 L and ' + 300 * b + ' K. What is the new pressure in atm?', ans: S(q0 * a * b) }; },
  r => { const m = pick(r, [2, 3, 4]); return { q: 'The pressure and the Kelvin temperature of a gas both become ' + m + ' times larger. Its volume was ' + ri(r, 2, 9) + ' L. By what number is the volume multiplied?', ans: '1' }; }] },
'ideal gas law': { n: 6, drill: [
  r => { const n = pick(r, [0.5, 1, 1.5, 2, 3, 4, 5]); return { q: 'What is the volume in liters of ' + n + ' mol of an ideal gas at STP (0 °C, 1 atm)? (1 mol = 22.4 L)', ans: S(22.4 * n) }; },
  r => { const n = ri(r, 1, 6), v = pick(r, [2, 4, 5, 8]); return { q: 'What is the pressure in atm of ' + n + ' mol of gas in ' + v + ' L at 300 K? (use R = 0.08 L·atm/(mol·K))', ans: S(n * 0.08 * 300 / v) }; },
  r => { const n = ri(r, 1, 6), p0 = pick(r, [1, 2, 3, 4]); return { q: 'What is the volume in liters of ' + n + ' mol of gas at ' + p0 + ' atm and 300 K? (use R = 0.08 L·atm/(mol·K))', ans: S(n * 24 / p0) }; },
  r => { const n = ri(r, 1, 6), v = pick(r, [2, 4, 6, 8]); return { q: 'A gas fills ' + 12 * v + ' L at 300 K and ' + n + ' atm. How many moles is it? (use R = 0.08 L·atm/(mol·K))', ans: S(12 * v * n / 24) }; }] },
'partial pressures': { n: 6, drill: [
  r => { const a = ri(r, 1, 9), b = ri(r, 1, 9), c = ri(r, 1, 9); return { q: 'A mixture has N2 at ' + a + ' atm, O2 at ' + b + ' atm and Ar at ' + c + ' atm. What is the total pressure in atm?', ans: S(a + b + c) }; },
  r => { const a = ri(r, 1, 6), t = a + ri(r, 2, 9); return { q: 'A mixture of O2 and He has a total pressure of ' + t + ' atm. The O2 has ' + a + ' atm. What is the pressure of He in atm?', ans: S(t - a) }; },
  r => { const a = ri(r, 1, 4), b = 5 - a, t = ri(r, 1, 8); return { q: 'A tank holds ' + a + ' mol of N2 and ' + b + ' mol of O2 at a total pressure of ' + 5 * t + ' atm. What is the partial pressure of N2 in atm?', ans: S(a * t) }; },
  r => { const w = pick(r, [18, 24, 32]), t = pick(r, [740, 750, 760, 770]); return { q: 'Hydrogen is collected over water at a total pressure of ' + t + ' mmHg. Water vapor has ' + w + ' mmHg. What is the pressure of the dry hydrogen in mmHg?', ans: S(t - w) }; }] },
'specific heat': { n: 6, drill: [
  r => { const m = ri(r, 1, 9) * 10, t = ri(r, 1, 6) * 5; return { q: 'How many joules warm ' + m + ' g of water by ' + t + ' °C? (use c = 4.18 J/(g·°C))', ans: S(m * t * 4.18) }; },
  r => { const c = pick(r, [0.4, 0.5, 0.9, 2]), m = ri(r, 1, 9) * 10, t = ri(r, 1, 6) * 5; return { q: S(c * m * t) + ' J warm ' + m + ' g of a substance by ' + t + ' °C. What is its specific heat in J/(g·°C)?', ans: S(c) }; },
  r => { const c = pick(r, [0.4, 0.5, 0.9, 2]), m = ri(r, 1, 9) * 10, t = ri(r, 1, 6) * 5; return { q: m + ' g of a substance (c = ' + c + ' J/(g·°C)) take in ' + S(c * m * t) + ' J. By how many °C does the temperature rise?', ans: S(t) }; },
  r => { const a = pick(r, [0.13, 0.24, 0.39]), b = pick(r, [0.45, 0.9]); return mc(r, 'Equal masses of four materials take in the same heat. Which one warms up the most?', 'c = ' + a + ' J/(g·°C)', ['c = ' + b + ' J/(g·°C)', 'c = 2.1 J/(g·°C)', 'c = 4.18 J/(g·°C)']); }] },
'bond energy': { n: 6, drill: [
  r => { const b = ri(r, 4, 9) * 100, f = ri(r, 4, 12) * 100 + 50; return { q: 'Breaking the bonds in a reaction takes ' + b + ' kJ and forming the new bonds releases ' + f + ' kJ. What is the enthalpy change in kJ?', ans: S(b - f) }; },
  r => { const x = pick(r, [['Cl2', 242, 'HCl', 431], ['Br2', 193, 'HBr', 366], ['F2', 158, 'HF', 567]]); return { q: 'H2 + ' + x[0] + ' -> 2' + x[2] + '. Bond energies in kJ/mol: H2 436, ' + x[0] + ' ' + x[1] + ', ' + x[2] + ' ' + x[3] + '. What is the enthalpy change in kJ?', ans: S(436 + x[1] - 2 * x[3]) }; },
  r => { const d = (r() < 0.5 ? -1 : 1) * ri(r, 5, 60) * 10; return mc(r, 'The enthalpy change of a reaction is ' + d + ' kJ. What kind of reaction is it?', d < 0 ? 'Exothermic' : 'Endothermic', [d < 0 ? 'Endothermic' : 'Exothermic', 'Neither', 'At equilibrium']); }] },
'reaction enthalpy': { n: 6, drill: [
  r => { const a = -ri(r, 5, 50) * 10, b = (r() < 0.5 ? -1 : 1) * ri(r, 2, 40) * 10; return { q: 'A -> B has an enthalpy change of ' + a + ' kJ, and B -> C has ' + b + ' kJ. What is it for A -> C in kJ?', ans: S(a + b) }; },
  r => { const a = (r() < 0.5 ? -1 : 1) * ri(r, 5, 90) * 10, k = ri(r, 2, 4); return { q: 'A -> B has an enthalpy change of ' + a + ' kJ. What is it for ' + k + 'B -> ' + k + 'A in kJ?', ans: S(-a * k) }; },
  r => { const a = -ri(r, 5, 40) * 10, b = -ri(r, 41, 90) * 10; return { q: 'X -> Y. The heat of formation of X is ' + a + ' kJ/mol and of Y is ' + b + ' kJ/mol. What is the enthalpy change of the reaction in kJ?', ans: S(b - a) }; },
  r => { const el = pick(r, ['O2(g)', 'N2(g)', 'Fe(s)', 'H2(g)', 'C(graphite)']); return { q: 'What is the standard heat of formation of ' + el + ' in kJ/mol?', ans: '0' }; }] },
'half-life': { n: 6, drill: [
  r => { const h = ri(r, 2, 9), n = ri(r, 1, 4), m = ri(r, 1, 6) * 5; return { q: 'The half-life of an isotope is ' + h + ' days. How many grams of ' + m * 2 ** n + ' g are left after ' + h * n + ' days?', ans: S(m) }; },
  r => { const n = ri(r, 1, 5); return { q: 'What fraction of a radioactive sample is left after ' + n + (n === 1 ? ' half-life?' : ' half-lives?'), ans: fr(1, 2 ** n) }; },
  r => { const h = ri(r, 2, 9), n = ri(r, 2, 4), m = ri(r, 1, 6) * 5; return { q: 'A sample drops from ' + m * 2 ** n + ' g to ' + m + ' g in ' + h * n + ' years. What is its half-life in years?', ans: S(h) }; },
  r => { const h = ri(r, 2, 30), n = ri(r, 2, 4); return { q: 'The half-life of an isotope is ' + h + ' hours. After how many hours is 1/' + 2 ** n + ' of it left?', ans: S(h * n) }; }] },
'average atomic mass': { n: 6, drill: [
  r => { const a = ri(r, 10, 80), d = pick(r, [1, 2]), p = pick(r, [10, 20, 25, 30, 40, 50, 60, 70, 75, 80, 90]); return { q: 'An element is ' + p + '% atoms of mass ' + a + ' and ' + (100 - p) + '% atoms of mass ' + (a + d) + '. What is its average atomic mass?', ans: S(a + d * (100 - p) / 100) }; },
  r => { const a = ri(r, 10, 80) , near = r() < 0.5; return mc(r, 'An element has isotopes of mass ' + a + ' and ' + (a + 2) + '. Its average atomic mass is ' + S(a + (near ? 0.3 : 1.7)) + '. Which isotope is more common?', 'Mass ' + (near ? a : a + 2), ['Mass ' + (near ? a + 2 : a), 'They are equal', 'It cannot be known']); },
  r => { const [n, z] = pick(r, EL), k = z + ri(r, 0, 5); return { q: 'An atom of ' + n.toLowerCase() + ' has ' + z + ' protons and ' + k + ' neutrons. What is its mass number?', ans: S(z + k) }; }] },
'protons, neutrons and electrons': { n: 8, drill: [
  r => { const [n, z] = pick(r, EL), k = z + ri(r, 0, 5); return { q: n + '-' + (z + k) + ' has atomic number ' + z + '. How many neutrons does an atom have?', ans: S(k) }; },
  r => { const [s, z, c] = pick(r, ION); return { q: 'How many electrons does ' + s + '^(' + chg(c) + ') have? (atomic number ' + z + ')', ans: S(z - c) }; },
  r => { const z = ri(r, 6, 30), k = z + ri(r, 0, 6); return { q: 'An atom has ' + z + ' protons, ' + k + ' neutrons and ' + z + ' electrons. What is its mass number?', ans: S(z + k) }; },
  r => { const z = ri(r, 6, 30), d = pick(r, [-2, -1, 1, 2, 3]); return { q: 'A particle has ' + z + ' protons and ' + (z - d) + ' electrons. What is its charge? (write + or - and the number)', ans: S(d) }; },
  r => { const [n, z] = pick(r, EL), a = 2 * z + ri(r, 0, 3); return mc(r, 'What differs between ' + n.toLowerCase() + '-' + a + ' and ' + n.toLowerCase() + '-' + (a + 1) + '?', 'The number of neutrons', ['The number of protons', 'The number of electrons', 'The atomic number']); }] },
'pH and pOH': { n: 8, drill: [
  r => { const n = ri(r, 1, 13); return { q: '[H+] = 1 x 10^-' + n + ' M. What is the pH?', ans: S(n) }; },
  r => { const n = ri(r, 1, 13); return { q: 'The pH is ' + n + ' at 25 °C. What is the pOH?', ans: S(14 - n) }; },
  r => { const n = ri(r, 1, 6); return { q: '[OH-] = 1 x 10^-' + n + ' M at 25 °C. What is the pH?', ans: S(14 - n) }; },
  r => { const n = ri(r, 1, 4); return { q: 'What is the pH of a ' + S(10 ** -n) + ' M solution of HCl, a strong acid?', ans: S(n) }; },
  r => { const a = ri(r, 1, 6), d = ri(r, 1, 3); return { q: 'How many times more H+ does a solution of pH ' + a + ' have than one of pH ' + (a + d) + '?', ans: S(10 ** d) }; }] },
'oxidation numbers': { n: 8, drill: [
  r => { const x = pick(r, OX); return { q: 'What is the oxidation number of ' + x[0] + ' in ' + x[1] + '?', ans: S(x[2]) }; }] },
'cell potential': { n: 6, drill: [
  r => { let a = pick(r, HALF), b = pick(r, HALF.filter(x => x !== a)); if (a[1] > b[1]) [a, b] = [b, a]; return { q: 'Standard reduction potentials: ' + a[0] + ' ' + a[1] + ' V, ' + b[0] + ' ' + b[1] + ' V. What is the voltage of the galvanic cell made from them?', ans: S(b[1] - a[1]) }; },
  r => { let a = pick(r, HALF), b = pick(r, HALF.filter(x => x !== a)); if (a[1] > b[1]) [a, b] = [b, a]; return mc(r, 'Standard reduction potentials: ' + a[0] + ' ' + a[1] + ' V, ' + b[0] + ' ' + b[1] + ' V. Which metal is the anode of the galvanic cell?', a[0], [b[0], 'Both', 'Neither']); },
  r => { const e = (r() < 0.5 ? -1 : 1) * ri(r, 10, 200) / 100; return mc(r, 'The standard cell potential of a reaction is ' + e + ' V. Is it spontaneous under standard conditions?', e > 0 ? 'Yes' : 'No', [e > 0 ? 'No' : 'Yes', 'Only when heated', 'Only with a catalyst']); }] }
  };
  return Object.entries(M).map(([name, m]) => ({ focus: name, kinds: name === 'density' ? ['chemistry', 'physics'] : ['chemistry'], re: new RegExp('^focus: ' + name + '$'), n: m.n, drill: m.drill.map(f => (r, L) => Object.assign(f(r, L), { units: true })), word: null, info: null }));
};
