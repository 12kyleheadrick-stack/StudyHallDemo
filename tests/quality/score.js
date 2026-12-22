// Feeds one labelled fixture through the real intake engine the way the New plan screen does (startReview in intake-ui.js) and scores it.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..');
const I = require(path.join(root, 'intake.js'));
fs.readdirSync(path.join(root, 'catalog')).filter(f => /\.js$/.test(f)).sort().forEach(f => require(path.join(root, 'catalog', f)));
// The app's own text-file reader, taken from intake-ui.js so the two can never drift apart.
const ui = fs.readFileSync(path.join(root, 'intake-ui.js'), 'utf8');
const cut = (from, to) => { const a = ui.indexOf(from), b = ui.indexOf(to, a); if (a < 0 || b < 0) throw new Error('intake-ui.js changed: ' + from); return ui.slice(a, b); };
const textToLines = new Function('MAX_LINES', 'I', cut('function lineKind(', '/* The free reader') + cut('const longLine', 'function xmlDoc') + 'return textToLines;')(60000, I);
const { NOISE } = require('./fixtures.js');
const any = (res, s) => res.some(r => r.test(s));

function propose(fx, route) {
  const typedText = route === 'paste' ? fx.text : '';
  const sources = route === 'file' ? [{ name: 'notes.txt', kind: 'file', lines: textToLines(fx.text) }] : [];
  const typed = I.parseList(typedText, { coverage: true });
  const p = I.buildProposal({ coverage: true, existing: [], typed, typedText, sources, goal: fx.goal || '', course: fx.course, subject: '', planName: fx.course || 'My test', today: fx.today });
  const reorder = (sources.length > 0 && !p.sourceOrder) || !!p.goal.text || p.items.some(i => i.auto === 'prereq' && i.include);
  const list = I.arrange(p.items.filter(i => i.status !== 'resource'), { keepOrder: !reorder }).flatMap(m => m.items);
  return { p, selected: list.filter(i => i.include && i.status === 'ok'), asks: p.items.filter(i => i.status === 'broad' || i.status === 'unclear'), offered: p.items.filter(i => !i.include && i.status === 'ok') };
}
function score(fx, route) {
  const { p, selected, asks, offered } = propose(fx, route);
  const topics = fx.topics.map(t => (Array.isArray(t) ? t : [t])), never = fx.never || [], fine = fx.fine || [];
  const covers = name => topics.map((t, i) => (any(t, name) ? i : -1)).filter(i => i >= 0);
  const missing = [], invented = [], duplicate = [], order = []; const first = {}, seen = {};
  let good = 0; const names = new Set();
  selected.forEach((it, at) => {
    const hit = covers(it.name), bad = any(never, it.name) || (!fx.noiseOk && any(NOISE, it.name)); /* noiseOk: the sheet's own `never` list decides alone */
    if (bad || (!hit.length && !any(fine, it.name) && !(fx.prereqsFine && it.origin === 'prereq'))) { invented.push(it.name); return; }
    const fresh = hit.filter(i => first[i] == null); hit.forEach(i => { if (first[i] == null) { first[i] = at; seen[i] = it.name; } });
    const same = names.has(it.name.trim().toLowerCase()); names.add(it.name.trim().toLowerCase()); /* `splits` allows parts of a topic, never the same name twice */
    if (same || (hit.length > fresh.length && !fx.splits && !any(fine, it.name))) duplicate.push(it.name + ' = ' + (seen[hit.find(i => !fresh.includes(i))] || it.name)); else good++;
  });
  topics.forEach((t, i) => { if (first[i] == null) missing.push(String(t[0]) + (any2(offered, t) ? ' (offered, not selected)' : any2(asks, t) ? ' (asked about)' : '')); });
  if (!fx.orderFree) { let last = -1; topics.forEach((t, i) => { if (first[i] == null) return; if (first[i] < last) order.push(seen[i]); else last = first[i]; }); }
  (fx.before || []).forEach(([a, b]) => { const x = selected.findIndex(i => a.test(i.name)), y = selected.findIndex(i => b.test(i.name)); if (x < 0 || y < 0 || x > y) order.push(a + ' before ' + b); });
  const found = topics.length - missing.length;
  const date = p.deadline ? p.deadline.date : null;
  return { id: fx.id + ':' + route, recall: topics.length ? found / topics.length : 1, precision: selected.length ? good / selected.length : (topics.length ? 0 : 1),
    missing, invented, duplicate, order, asks: asks.map(i => i.name), selected: selected.map(i => i.name), offered: offered.map(i => i.name), warnings: p.warnings, empty: p.empty || '',
    goalWrong: fx.direction && p.goal.direction !== fx.direction ? (p.goal.direction || 'none') + ' instead of ' + fx.direction : '', deadlineWrong: date === (fx.deadline || null) ? '' : (date || 'none') + ' instead of ' + (fx.deadline || 'none') };
}
function any2(items, t) { return items.some(i => any(t, i.name)); }
module.exports = { score, propose, textToLines, I };
