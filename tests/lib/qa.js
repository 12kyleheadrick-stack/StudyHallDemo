// Shared helpers for the QA system (qa/sweep.js, tests/a11y.e2e.js, tests/personas.e2e.js, tests/edge.e2e.js).
// Serves the app over http, launches Chromium, builds throwaway test data. No real accounts, no network calls (workers.dev, YouTube and Firebase are blocked).
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs'); const http = require('http');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const THEMES = ['studyhall', 'nord', 'ocean', 'periwinkle', 'dracula', 'grape', 'blush', 'crimson', 'coral', 'ember', 'gruvbox', 'sunflower', 'solarized', 'lagoon', 'midnight-green', 'parrot', 'code-slate', 'paper', 'espresso', 'graphite'];
const SIZES = { 'phone-small': [320, 568], 'phone-large': [430, 932], tablet: [820, 1180], laptop: [1366, 768], desktop: [1920, 1080] };
// Each screen: how to reach it from a loaded page. 'full' data is needed for subject/topic/flash/plan screens to have content.
const SCREENS = [
  ['dashboard', 'go("dashboard")'], ['plan', 'go("plan")'], ['progress', 'go("progress")'], ['settings', 'go("settings")'],
  ['subject-schedule', 'openSubject(state.subjects[0].id);document.getElementById("tab-schedule")?.click()'], ['subject-flashcards', 'openSubject(state.subjects[0].id);document.getElementById("tab-flashcards")?.click()'],
  ['subject-quizzes', 'openSubject(state.subjects[0].id);document.getElementById("tab-quizzes")?.click()'], ['subject-materials', 'openSubject(state.subjects[0].id);document.getElementById("tab-materials")?.click()'],
  ['topic', 'openTopic(state.subjects[0].id,state.subjects[0].topics[0])'],
];
function emptyState() { return { subjects: [], quickTasks: [], settings: { themeColor: '#121214', autoAccent: true }, logged: {}, stopwatch: { elapsed: 0, loggedToday: 0, running: false, lastStart: 0 } }; }
function fullState(over = {}) {
  const mk = (id, name, topics) => ({ id, name, topics, cards: topics.slice(0, 3).map((t, i) => ({ id: id + 'c' + i, front: t + ' term', back: 'A throwaway test definition for ' + t })), materials: [], mode: 'deadline', endDate: new Date(Date.now() + 21 * 864e5).toISOString().slice(0, 10), difficulty: 'normal', schedule: {}, topicMeta: {} });
  const s = emptyState(); s.subjects = [mk('qa1', 'Biology', ['Cells', 'Mitosis', 'Photosynthesis', 'Genetics', 'Evolution']), mk('qa2', 'US History', ['The Constitution', 'The Civil War', 'Reconstruction'])];
  s.quickTasks = [{ id: 'qt1', text: 'Read chapter 4', done: false }, { id: 'qt2', text: 'Email teacher', done: true }];
  return Object.assign(s, over);
}
/* off: flags switched off for this suite, for the ones that test plans with a pace of their own (older plans, and the way back if a flag is switched off). */
const flagsOff = names => { if (!/index\.html$/.test(location.pathname)) return; const f = JSON.parse(localStorage.getItem('studyHallDemo_flags') || '{}'); names.forEach(n => { if (!(n in f)) f[n] = false; }); localStorage.setItem('studyHallDemo_flags', JSON.stringify(f)); };
async function start(indexArg, { off = [] } = {}) {
  const indexPath = path.resolve(indexArg || path.join(__dirname, '..', '..', 'index.html')); const root = path.dirname(indexPath);
  const srv = http.createServer((req, res) => { const f = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('nf'); } res.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const url = 'http://127.0.0.1:' + srv.address().port + '/index.html'; const browser = await chromium.launch(); const errors = [];
  // newPage(query, seedState, contextOptions): fresh isolated context so no data ever carries over
  const newPage = async (query, seed, opts = {}) => {
    const ctx = await browser.newContext(Object.assign({ viewport: { width: 1000, height: 1200 }, serviceWorkers: 'block' }, opts)); const p = await ctx.newPage();
    p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|Failed to load resource|net::/.test(m.text())) errors.push(m.text().slice(0, 200)); });
    await p.route(/workers\.dev|youtube|googleapis|firebase|gstatic/, r => r.abort());
    if (off.length) await ctx.addInitScript(flagsOff, off);
    if (seed) await p.addInitScript(s => { if (!localStorage.getItem('studyHallDemo_v1')) localStorage.setItem('studyHallDemo_v1', JSON.stringify(s)); }, seed);
    await p.goto(url + (query || '')); await p.waitForFunction(() => typeof state !== 'undefined' && document.querySelector('#app') && document.querySelector('#app').children.length > 0);
    return p;
  };
  // prime: build real schedules for seeded subjects so schedule/progress screens have content
  const prime = async p => { await p.evaluate(() => { state.subjects.forEach(s => { if (!Object.keys(s.schedule || {}).length) generateSchedule(s); }); save(); render(); }); };
  const reachScreen = async (p, expr) => { await p.evaluate(expr); await p.waitForTimeout(120); };
  const stop = async () => { await browser.close(); srv.close(); };
  return { url, browser, newPage, prime, reachScreen, errors, stop };
}
function counter() { let pass = 0, fail = 0; return { ok(n, c, d) { if (c) { pass++; console.log('PASS ' + n); } else { fail++; console.log('FAIL ' + n + (d !== undefined ? '  [' + d + ']' : '')); } }, done() { console.log(`${pass} passed, ${fail} failed`); return fail ? 1 : 0; } }; }
module.exports = { flagsOff, THEMES, SIZES, SCREENS, emptyState, fullState, start, counter };
