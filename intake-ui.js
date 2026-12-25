/* StudyMeadow topic intake: reading files and links, the "add materials and a goal" panel, and the mandatory topic-review screen.
   Loaded before app.js. The analysis itself is in intake.js. All reading happens in the browser; only link reading uses the Worker.
   Nothing is saved to a plan until the student presses "Build my schedule". */
(function (root) {
'use strict';
const I = root.StudyHallIntake; if (!I) return;
const IK = { rv: null, seq: 0 };
const coverageOn = () => root.flag && root.flag('coverage');
// The former key has no owner information. Only guest rollback mode may read it.
const draftKey = () => 'studyHallDemo_intake_v1' + (coverageOn() ? '_coverage_' + STORE_KEY : STORE_KEY === 'studyHallDemo_v1' ? '' : '_classic_' + STORE_KEY);
function leaveStore() {
  IK.rv = null;
  if (STORE === root.sessionStorage) {
    try {
      for (const mode of ['coverage', 'classic']) STORE.removeItem('studyHallDemo_intake_v1_' + mode + '_' + STORE_KEY);
    } catch (e) { /* session storage may be blocked */ }
  }
}
const MAX_FILE = 25 * 1024 * 1024, MAX_LINES = 60000, MAX_PAGES = 250;
const EXAMPLES = [
  'Teach me everything I need to know to complete these calculus problems, including the foundational algebra skills.',
  'I have a biology exam coming up. Build a schedule that teaches me the material from the beginning.',
  'I understand basic algebra but struggle with word problems. Focus on the skills I need to improve.',
  'I need to learn the concepts in this review packet, not just memorize the answers.',
  'I already understand the basics, so focus on advanced problems and exam preparation.',
  'Start with the prerequisites I am missing and gradually build toward the difficult topics.'
];
/* Goal box that steers the plan (flag goalSteer): goal.js reads the goal, the plan follows it, and the page shows what was understood. */
const steerOn = () => !!(root.flag && root.flag('goalSteer') && root.StudyHallGoal);
const savedPlan = d => (d && d.isEdit && d.id && state.subjects.find(x => x.id === d.id)) || null;
/* "exam in 1 week" counts from the day it was written: opening the plan again three days later does not move the test. */
const readGoal = text => {
  const G = root.StudyHallGoal, today = root.todayISO(), g = G.read(text, today), when = (t, day) => G.read(t, day).date, old = (savedPlan(typeof draft !== 'undefined' ? draft : null) || {}).goal;
  /* the same day counted from then and from now: "December 31" changed to "in 1 week" is a new date, even where both once meant the same day */
  const same = !!old && [old.at || today, today].every(day => when(old.text, day) === when(text, day));
  if (old) { const o = G.read(old.text, old.at || today), J = x => JSON.stringify(x || null); g.changed = { date: !o.date || !same, off: J(o.off) !== J(g.off), balance: o.balance !== g.balance, review: o.review !== g.review }; }
  if (g.date && old && old.text && old.at && old.at < today) { const was = when(old.text, old.at); if (was && same && (was >= today || !goalChanged(draft))) { g.changed.date = false; g.since = old.at; g.date = was >= today ? was : ''; g.chips = g.chips.filter(c => c.k !== 'date' || g.date).map(c => c.k === 'date' ? { k: 'date', t: 'Finish on time' } : c); } else if (was && was < today && ((savedPlan(draft) || {}).endDate || '') < today) g.changed.date = true; /* the old test is over: a new one counts from today */ }
  if (oneOn()) { const w = G.wantedExam(text), b = G.behind(text); if (/^(?:midterm|final)/.test(w) && !g.scope && !g.skip) g.chips.unshift({ k: 'exam', t: 'Prepare for the ' + (w === 'final' ? 'final exam' : w) }); if (b) g.chips.unshift({ k: 'behind', t: 'The ' + b.name + ' these topics need' }); }
  return g;
};
const STEER_EXAMPLES = ['Teach me weeks 6 to 8 only.', 'I have an exam in 1 week. I already learned it, so give me more videos and more practice.', 'Skip chapters 1 and 2. Teach me the rest from the beginning.', 'Mostly practice problems, and no studying on weekends.'];
const ONE_EXAMPLES = ['I already passed exam 1 and I am studying for exam 2.', STEER_EXAMPLES[0], STEER_EXAMPLES[1], 'Teach me the algebra I need for these topics.'];
/* Suggest topics for me (flag aiTopics, Premium): the goal is a request and there are no files. */
const suggestOn = () => !!(root.StudyHallPremium && root.StudyHallPremium.suggestOn && root.StudyHallPremium.suggestOn());
const WISH_EXAMPLES = ['Teach me what the first 2 weeks of macroeconomics usually cover.', 'Help me become a better Java programmer.', 'Teach me the algebra I need before I start calculus.', 'I have a biology test on cells and genetics. Start from the beginning.'];
/* The request is the front door (flag askFirst): step 1 of a new plan is one box, "What do you want to learn?". Files, links and typed topics are added under it. */
const askOn = () => !!(root.flag && root.flag('askFirst') && steerOn() && oneOn() && root.planFlow?.() && root.setupFlow?.());
const ASK_EXAMPLES = ['Teach me macroeconomics.', 'Genetics and ecology. My test is in 2 weeks.', 'My algebra final, mostly practice problems.'];
const ASK_WISHES = [WISH_EXAMPLES[0], WISH_EXAMPLES[1], 'I start calculus next month. Get me ready for it.', ASK_EXAMPLES[1]];
/* What the request means before anything is pressed: StudyMeadow's own list has it (free), or Premium can write one. */
/* Edit plan keeps its own form and never answers from the list, so it does not promise one. */
const askNew = () => askOn() && !(typeof draft !== 'undefined' && draft && draft.isEdit);
const askList = k => askNew() && !k.sources.length ? I.catalogAsk(k.goal, root.todayISO()) : null;
const examples = () => askNew() ? suggestOn() ? ASK_WISHES : ASK_EXAMPLES : suggestOn() && !((ikDraft() || {}).sources || []).length ? WISH_EXAMPLES : oneOn() ? ONE_EXAMPLES : steerOn() ? STEER_EXAMPLES : EXAMPLES;
function goalReadHTML(text) {
  if (!String(text || '').trim()) return askNew() ? '' : '<div class="small">Say which weeks or chapters you need, when your test is, and what you want more or less of.</div>';
  const g = readGoal(text), k = ikDraft(), alone = (suggestOn() || askNew()) && !!k && !k.sources.length && (draft.isEdit ? !savedPlan(draft) || goalChanged(draft) : !(draft.topics || []).length) && !((document.getElementById('topicsInput') || {}).value || '').trim();
  if (alone) { g.chips = g.chips.filter(c => !/^(?:scope|skip|exam|behind)$/.test(c.k)); g.unclear = false; } /* nothing to cut weeks or chapters from: they only help the AI pick topics */
  const day = c => c.k === 'date' ? c.t + ' (' + dayText(g.date) + ')' : c.t;
  const same = savedPlan(draft) && !goalChanged(draft), vague = g.unclear ? '<div class="small">You name more than one kind of part, such as weeks and chapters, so StudyMeadow cannot tell what to leave out. Name just one kind.</div>' : '';
  const cat = alone && askList({ ...k, goal: text }), n = cat ? cat.topics.length : 0;
  const how = !alone || !askNew() ? '' : cat ? '<div class="ask-how"><b>Free.</b> ' + (n ? 'StudyMeadow has ' + plural(n, 'topic') + ' for this' + (cat.typed.length ? ', and you pick the topics for ' + E(cat.typed.join(' and ')) : '') + '.' : 'StudyMeadow has topics for this. You pick which ones.') + (suggestOn() ? ' <button type="button" class="ask-link" id="ik-suggest" onclick="ikSuggest()">Let Premium write the list instead</button>' : '') + '</div>'
    : suggestOn() ? '<div class="ask-how"><b>Premium.</b> AI writes the topic list for this. You check it before anything is planned.</div>' : '<div class="ask-how"><b>Premium, not open yet.</b> StudyMeadow has no ready list for this, and lists written by AI will be part of Premium. For now, add a file or type your topics. That is free.</div>';
  return how + vague + (g.chips.length ? '<div class="small"><b>' + (same ? 'This plan was made with:' : 'Your plan will follow this:') + '</b></div><ul class="ik-steer">' + g.chips.map(c => '<li>' + E(day(c)) + '</li>').join('') + '</ul>'
    : vague ? '' : alone && askNew() ? '' : alone ? '<div class="small">Premium can turn this into a list of topics.</div>' : '<div class="small">StudyMeadow will look for topics in this. To steer the plan, name weeks or chapters, a test date, or what you want more of.</div>');
}
const E = s => root.esc ? root.esc(s) : String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => 'k' + (++IK.seq) + Math.random().toString(36).slice(2, 5);
const toast = (m, ms) => root.toast && root.toast(m, ms);
let resuming = false; /* a resumed review has its own request: the waiting one stays for the next new plan */
const ikDraft = () => { const d = typeof draft !== 'undefined' ? draft : null; if (d && !d.ik) { const sb = d.isEdit && d.id ? state.subjects.find(x => x.id === d.id) : null; d.ik = { subject: (sb && sb.subjectArea) || '', course: (sb && sb.course) || '', goal: (sb && sb.goal && sb.goal.text) || (!d.isEdit && !resuming && root.StudyHallPremium && root.StudyHallPremium.takeAsk && root.StudyHallPremium.takeAsk()) || '', sources: [], links: '' }; } return d && d.ik; };
const repaint = () => root.render && root.render();

/* ---------------- Reading files ---------------- */
function lineKind(t, size, med) {
  const s = String(t).trim(); if (!s) return 0;
  if (/^(chapter|unit|module|lesson|section)\s+\d+/i.test(s) && s.length < 70) return 1;
  if (size && med && size >= med * 1.45 && s.length < 90) return 1;
  if (size && med && size >= med * 1.18 && s.length < 90) return 2;
  if (/^\d+(\.\d+){1,2}[.)]?\s+[A-Za-z]/.test(s) && s.length < 80 && !/[.?!]$/.test(s)) return 2;
  if (/^[A-Z][A-Z0-9 ,:&'\-]{4,60}$/.test(s) && /[A-Z]{3}/.test(s)) return 2;
  return 0;
}
/* The free reader uses the first 400 characters of a paragraph. The whole paragraph is kept for Premium. */
const longLine = (t, h) => t.length > 400 ? { t: t.slice(0, 400), h, full: t.slice(0, 90000) } : { t, h };
function textToLines(text) {
  const raw = I.oneBreak(text).split('\n'); const out = [];
  raw.forEach((ln, i) => {
    let t = ln.trim(); if (!t) return; let h = 0; const md = t.match(/^(#{1,4})\s+(.*)$/); if (md) { h = Math.min(3, md[1].length); t = md[2].trim(); }
    else { h = lineKind(t, 0, 0); if (!h && t.length < 60 && !/[.,;?!]$/.test(t) && !/^[-*•\d]/.test(t) && t.split(/\s+/).length <= 7 && (i === 0 || !raw[i - 1].trim()) && (i + 1 >= raw.length || !raw[i + 1].trim())) h = 3; }
    const line = longLine(t, h); if (i > 0 && !raw[i - 1].trim()) line.gap = true; out.push(line); /* an empty line ends a list */
  });
  return out.slice(0, MAX_LINES);
}
function xmlDoc(str) { const d = new DOMParser().parseFromString(str, 'application/xml'); if (d.getElementsByTagName('parsererror').length) throw new Error('bad xml'); return d; }
/* Minimal ZIP reader (Word and PowerPoint files are zip files). Uses the browser's built-in DecompressionStream. */
async function unzip(buf, want) {
  const dv = new DataView(buf), u8 = new Uint8Array(buf); let eocd = -1;
  for (let i = u8.length - 22; i >= Math.max(0, u8.length - 70000); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error('not a zip'); const n = dv.getUint16(eocd + 10, true); let p = dv.getUint32(eocd + 16, true); const out = {}; let total = 0;
  for (let k = 0; k < n; k++) {
    if (dv.getUint32(p, true) !== 0x02014b50) break; const method = dv.getUint16(p + 10, true), cs = dv.getUint32(p + 20, true), us = dv.getUint32(p + 24, true), nl = dv.getUint16(p + 28, true), el = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
    const name = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nl)); p += 46 + nl + el + cl; if (!want(name)) continue;
    if (us > 40 * 1024 * 1024 || (total += us) > 120 * 1024 * 1024) throw new Error('too big');
    const lh = off, ln = dv.getUint16(lh + 26, true), le = dv.getUint16(lh + 28, true), start = lh + 30 + ln + le; const data = u8.subarray(start, start + cs);
    if (method === 0) out[name] = new TextDecoder().decode(data);
    else if (method === 8) { if (typeof DecompressionStream === 'undefined') throw new Error('nodecomp'); const ds = new DecompressionStream('deflate-raw'); const w = ds.writable.getWriter(); w.write(data); w.close(); out[name] = new TextDecoder().decode(await new Response(ds.readable).arrayBuffer()); }
  }
  return out;
}
const txt = el => Array.from(el.getElementsByTagName('*')).filter(x => x.localName === 't' || x.localName === 'tab' || x.localName === 'br').map(x => x.localName === 't' ? x.textContent : ' ').join('').replace(/\s+/g, ' ').trim();
async function docxLines(buf) {
  const z = await unzip(buf, n => n === 'word/document.xml'); const x = z['word/document.xml']; if (!x) throw new Error('empty'); const doc = xmlDoc(x); const lines = [];
  Array.from(doc.getElementsByTagName('*')).filter(e => e.localName === 'p').forEach(p => {
    const t = txt(p); if (!t) return; let h = 0; const st = Array.from(p.getElementsByTagName('*')).find(e => e.localName === 'pStyle'); const v = st ? (st.getAttribute('w:val') || st.getAttribute('val') || '') : '';
    const m = v.match(/^(heading|title|subtitle)\s*(\d)?/i); if (m) h = /^title/i.test(m[1]) ? 1 : Math.min(3, +m[2] || 1); else h = lineKind(t, 0, 0);
    lines.push(longLine(t, h));
  });
  return lines.slice(0, MAX_LINES);
}
// A dense page can hide unreadable neighbors in a document-wide average.
function readingReport(lines, unit, checked, total, sparse, fallback) {
  if (!coverageOn() || (!sparse.length && checked === total)) return { lines, note: fallback };
  const ranges = [];
  for (let i = 0; i < sparse.length; i++) {
    const first = sparse[i];
    while (sparse[i + 1] === sparse[i] + 1) i++;
    ranges.push(first === sparse[i] ? String(first) : first + '-' + sparse[i]);
  }
  let warning = '';
  if (ranges.length) warning = 'Little or no text on ' + unit + (sparse.length === 1 ? ' ' : 's ') + ranges.join(', ') + '. ';
  if (checked < total) warning += 'Only the first ' + checked + ' of ' + total + ' ' + unit + 's were checked. ';
  warning += 'Check the original and add missing topics.';
  return { lines, note: warning, warning };
}
async function pptxLines(buf) {
  const z = await unzip(buf, n => /^ppt\/slides\/slide\d+\.xml$/.test(n)); const names = Object.keys(z).sort((a, b) => parseInt(a.match(/(\d+)\.xml/)[1]) - parseInt(b.match(/(\d+)\.xml/)[1]));
  if (!names.length) throw new Error('empty'); const lines = [];
  const sparse = [];
  names.forEach((n, index) => { const start = lines.length; const doc = xmlDoc(z[n]); Array.from(doc.getElementsByTagName('*')).filter(e => e.localName === 'sp').forEach(sp => { const ph = Array.from(sp.getElementsByTagName('*')).find(e => e.localName === 'ph'); const type = ph ? (ph.getAttribute('type') || '') : ''; const isTitle = /title/i.test(type);
    Array.from(sp.getElementsByTagName('*')).filter(e => e.localName === 'p').forEach(p => { const t = Array.from(p.getElementsByTagName('*')).filter(x => x.localName === 't').map(x => x.textContent).join('').replace(/\s+/g, ' ').trim(); if (t) lines.push(longLine(t, isTitle ? 2 : 0)); }); });
    if (coverageOn() && !lines.slice(start, MAX_LINES).some(l => /\p{L}/u.test(l.t))) sparse.push(index + 1);
  });
  return readingReport(lines.slice(0, MAX_LINES), 'slide', names.length, names.length, sparse, 'slides read');
}
function loadScript(src) { return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('script')); document.head.appendChild(s); }); }
/* Table rows for the Premium reader. A cell that wraps ("11.4" on one line, "Comparison tests" on the next) is put back together, with | between cells.
   Sets r.row to the whole table row, or to null on a line that was joined to the row above. Lines outside tables are not touched. */
const WEEK_HEAD = /^(?:weeks?|wk\.?|class|lecture|session|day|date|#|no\.?)(?: ?(?:#|no\.?))?$/i;
function joinTableRows(rows) {
  const near = (a, b) => Math.abs(a - b) <= 3; let tbl = null;
  for (const r of rows) {
    const gap = Math.max(6, r.size * 0.7), cells = []; let end = null;
    for (const q of r.parts) { const c = cells[cells.length - 1]; if (!c || q.x - end > gap) cells.push({ x: q.x, s: q.s }); else c.s += (q.x - end > 1.5 && !/\s$/.test(c.s) ? ' ' : '') + q.s; end = q.x + q.w; }
    const at = c => tbl.cols.findIndex(x => near(x, c.x)), starts = tbl && near(cells[0].x, tbl.cols[0]);
    const weekly = cells.length === 2 && WEEK_HEAD.test(cells[0].s.trim()) && I.TOPIC_CELL.test(cells[1].s.trim()); /* "Week | Topics covered": two columns are enough when the header says so */
    if (cells.length >= 3 || weekly || (starts && cells.length >= 2)) {
      if (!starts) tbl = { cols: [] };
      cells.forEach(c => { if (at(c) < 0) tbl.cols.push(c.x); }); tbl.cols.sort((a, b) => a - b); tbl.row = { r, cells: new Map(cells.map(c => [tbl.cols[at(c)], c.s])) };
    } else if (tbl && !starts && tbl.y - r.top <= r.size * 1.9 && cells.every(c => at(c) > 0)) {
      cells.forEach(c => { const k = tbl.cols[at(c)], had = tbl.row.cells.get(k); tbl.row.cells.set(k, had ? had + (/\d[-\u2013]$/.test(had) ? '' : ' ') + c.s : c.s); }); r.row = null;
    } else { tbl = null; continue; }
    tbl.y = r.top; tbl.row.r.row = [...tbl.row.cells].sort((a, b) => a[0] - b[0]).map(c => c[1].replace(/\s+/g, ' ').trim()).join(' | ');
  }
}
async function pdfLines(buf) {
  if (!root.pdfjsLib) await loadScript('vendor/pdfjs/pdf.min.js');
  root.pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdfjs/pdf.worker.min.js';
  const doc = await root.pdfjsLib.getDocument({ data: new Uint8Array(buf), isEvalSupported: false, disableFontFace: true, useSystemFonts: false, disableRange: true, disableStream: true }).promise;
  const pages = Math.min(doc.numPages, MAX_PAGES); const sparse = []; const raw = []; const sizes = [];
  for (let pn = 1; pn <= pages; pn++) {
    const start = raw.length;
    const tc = await (await doc.getPage(pn)).getTextContent(); const rows = [];
    tc.items.forEach(it => { if (!it.str || !it.str.trim()) return; const y = Math.round(it.transform[5] / 3); let r = rows.find(q => Math.abs(q.y - y) <= 1); if (!r) { r = { y, top: it.transform[5], parts: [], size: 0 }; rows.push(r); } r.parts.push({ x: it.transform[4], s: it.str, w: it.width }); r.size = Math.max(r.size, it.height || Math.abs(it.transform[3]) || 0); });
    rows.sort((a, b) => b.y - a.y).forEach(r => r.parts.sort((a, b) => a.x - b.x)); joinTableRows(rows);
    rows.forEach(r => { let s = ''; let last = null; r.parts.forEach(q => { if (last && q.x - (last.x + last.w) > 1.5 && !/\s$/.test(s)) s += ' '; s += q.s; last = q; }); const t = s.replace(/\s+/g, ' ').trim(); if (t) { raw.push({ t, size: r.size, row: r.row }); sizes.push(r.size); } });
    if (coverageOn() && raw.slice(start, MAX_LINES).reduce((n, l) => n + l.t.length, 0) < 30) sparse.push(pn);
  }
  sizes.sort((a, b) => a - b);
  let med = sizes.length ? sizes[Math.floor(sizes.length / 2)] : 0;
  // In short review sheets a title and many headings can outnumber body lines.
  // Use the median by text volume if it reveals a smaller body type size.
  if (coverageOn() && med) {
    const weights = new Map();
    let total = 0;
    for (const {size, t} of raw) {
      const weight = Math.min(t.length, 120);
      weights.set(size, (weights.get(size) || 0) + weight);
      total += weight;
    }
    let cumulative = 0;
    for (const size of [...weights.keys()].sort((a,b) => a-b)) {
      cumulative += weights.get(size);
      if (cumulative * 2 > total) { med = Math.min(med, size); break; }
    }
  }
  const lines = raw.map(l => { const line = longLine(l.t, lineKind(l.t, l.size, med)); if (l.row !== undefined) line.row = l.row; return line; }).slice(0, MAX_LINES);
  return { lines, pages: doc.numPages, read: pages, doc, sparse };
}

/* ---------------- Reading scans and photos (OCR, runs in this browser; nothing is uploaded) ---------------- */
const OCR_MAX_PAGES = 30, OCR_DIR = 'vendor/tesseract/';
async function ocrStart(prog) {
  if (!root.Tesseract) await loadScript(OCR_DIR + 'tesseract.min.js');
  const base = new URL(OCR_DIR, document.baseURI).href; /* a worker resolves paths from its own folder, so give full addresses */
  const simd = typeof WebAssembly === 'object' && WebAssembly.validate(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11]));
  if (typeof WebAssembly !== 'object') throw new Error('This browser cannot read scanned pages. Try a current version of Chrome, Edge, Firefox or Safari, or type the topics.');
  prog('Getting the page reader ready (first time only)…');
  return root.Tesseract.createWorker('eng', 1, { workerPath: base + 'worker.min.js', corePath: base + (simd ? 'tesseract-core-simd-lstm.wasm.js' : 'tesseract-core-lstm.wasm.js'), langPath: base, gzip: true, workerBlobURL: false, cacheMethod: 'none' });
}
/* canvas -> [{t, h}] ; the height of each recognised line decides which lines look like headings, as with text PDFs */
async function ocrCanvas(w, canvas) {
  const first = await ocrPage(w, canvas); if (first.length > 4) return first;
  /* hardly any lines: a table with borders is skipped as a picture. Read the page again as one block of text and keep the fuller reading. */
  try { await w.setParameters({ tessedit_pageseg_mode: '6' }); const again = await ocrPage(w, withoutLines(canvas)), size = l => l.reduce((n, x) => n + (x.t.match(/\p{L}{3,}/gu) || []).join('').length, 0); return size(again) > size(first) * 1.3 ? again : first; }
  catch (e) { return first; } finally { try { await w.setParameters({ tessedit_pageseg_mode: '3' }); } catch (e) { /* ignore */ } }
}
/* a copy of the page without its table borders: every long, unbroken dark line is painted white */
function withoutLines(canvas) {
  const W = canvas.width, H = canvas.height, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.drawImage(canvas, 0, 0);
  const d = g.getImageData(0, 0, W, H).data, long = Math.round(W / 20), dark = (x, y) => { const i = (y * W + x) * 4; return d[i] + d[i + 1] + d[i + 2] < 600; }; g.fillStyle = '#fff';
  const scan = (outer, inner, at, paint) => { for (let a = 0; a < outer; a++) for (let b = 0, from = -1; b <= inner; b++) { const on = b < inner && at(a, b); if (on && from < 0) from = b; if (!on && from >= 0) { if (b - from > long) paint(a, from, b - from); from = -1; } } };
  scan(H, W, (y, x) => dark(x, y), (y, x, n) => g.fillRect(x, y - 1, n, 3)); scan(W, H, (x, y) => dark(x, y), (x, y, n) => g.fillRect(x - 1, y, 3, n)); return c;
}
/* letters a scan often mixes up: "lonic" for Ionic, "lnfection" for Infection, "Calculus |" for Calculus I */
const scanFix = t => t.replace(/^[«»¢©®°] (?=\p{L})/u, '• ').replace(/\blonic\b/g, 'Ionic').replace(/\bl(?=(?:nf|nt|nv|nd|nh|nc|mm|mp|rr|sl|sr|st)[a-z]{2})/g, 'I').replace(/([a-z]) \|$/, '$1 I');
async function ocrPage(w, canvas) {
  const r = await w.recognize(canvas, {}, { blocks: true }); const d = r.data || {}; const rows = [];
  (d.blocks || []).forEach(b => (b.paragraphs || []).forEach(p => (p.lines || []).forEach(l => { const t = scanFix(String(l.text || '').replace(/\s+/g, ' ').trim()); if (t.length >= 2 && (l.confidence == null || l.confidence >= 30)) rows.push({ t, size: l.bbox ? Math.abs(l.bbox.y1 - l.bbox.y0) : 0 }); })));
  if (!rows.length && d.text) I.oneBreak(d.text).split(/\n+/).forEach(x => { const t = x.replace(/\s+/g, ' ').trim(); if (t.length >= 2) rows.push({ t, size: 0 }); });
  const sz = rows.map(x => x.size).filter(Boolean).sort((a, b) => a - b); const med = sz.length ? sz[Math.floor(sz.length / 2)] : 0;
  return rows.map(x => longLine(x.t, lineKind(x.t, x.size, med)));
}
async function ocrPdf(doc, total, prog) {
  const pages = Math.min(total, OCR_MAX_PAGES); const w = await ocrStart(prog); const lines = [], sparse = [];
  try {
    for (let pn = 1; pn <= pages; pn++) {
      prog('Reading scanned page ' + pn + ' of ' + pages + '…');
      const page = await doc.getPage(pn); const v1 = page.getViewport({ scale: 1 }); const scale = Math.min(3, Math.max(1, 2000 / Math.max(v1.width, v1.height)));
      const vp = page.getViewport({ scale }); const c = document.createElement('canvas'); c.width = Math.ceil(vp.width); c.height = Math.ceil(vp.height);
      await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise; const pageLines = await ocrCanvas(w, c); c.width = c.height = 0;
      if (coverageOn() && (lines.length >= MAX_LINES || pageLines.reduce((n, l) => n + l.t.length, 0) < 30)) sparse.push(pn);
      lines.push(...pageLines);
    }
  } finally { try { await w.terminate(); } catch (e) { /* ignore */ } }
  return { lines: lines.slice(0, MAX_LINES), read: pages, sparse };
}
async function ocrImage(file, prog) {
  const w = await ocrStart(prog);
  try {
    prog('Reading the picture…'); const bmp = await createImageBitmap(file); const k = Math.min(1, 3000 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k)); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
    return await ocrCanvas(w, c);
  } finally { try { await w.terminate(); } catch (e) { /* ignore */ } }
}
const NOTEXT = 'StudyMeadow tried to read this page as a picture but found almost no text. A clearer, straighter scan or photo usually works. Or type the topics.';
const extOf = n => (String(n).toLowerCase().match(/\.([a-z0-9]+)$/) || [])[1] || '';
/* Returns {lines, note}; throws Error with a message a student can understand. */
async function readBuffer(name, buf, ext, prog) {
  prog = prog || (() => {});
  try {
    if (ext === 'pdf') {
      const r = await pdfLines(buf); const chars = r.lines.reduce((a, l) => a + l.t.length, 0);
      // Never discard an extracted page just because other pages are scans.
      // For a sparse text layer, keep the original even if OCR is unavailable.
      if (coverageOn() && r.lines.length && r.sparse.length) {
        if (r.sparse.length === r.read) {
          try {
            const o = await ocrPdf(r.doc, r.pages, prog);
            const text = new Set(r.lines.map(l => l.t));
            const combined = r.lines.concat(o.lines.filter(l => !text.has(l.t))).slice(0, MAX_LINES);
            return readingReport(combined, 'page', o.read, r.pages, o.sparse, o.read + ' scanned pages checked. Check the text for mistakes.');
          } catch (e) { /* Report the sparse text layer below. */ }
        }
        return readingReport(r.lines, 'page', r.read, r.pages, r.sparse, '');
      }
      if (chars < 30 * Math.max(1, r.read)) { /* little or no text layer: it is a scan or photo, so read it as pictures */
        const o = await ocrPdf(r.doc, r.pages, prog); const oc = o.lines.reduce((a, l) => a + l.t.length, 0);
        if (coverageOn() ? !o.lines.length : oc < 30 * Math.max(1, o.read)) throw new Error('This ' + NOTEXT.replace(/^StudyMeadow tried to read this page/, 'PDF looks like a scan. StudyMeadow tried to read it').replace(/\.$/, '.'));
        return readingReport(o.lines, 'page', o.read, r.pages, o.sparse, o.read + ' scanned page' + (o.read === 1 ? '' : 's') + ' read' + (r.pages > o.read ? ' (the first ' + o.read + ' of ' + r.pages + '). Scans can have mistakes, so check the review screen.' : '. Scans can have mistakes, so check the review screen.'));
      }
      return readingReport(r.lines, 'page', r.read, r.pages, r.sparse, r.read + ' page' + (r.read === 1 ? '' : 's') + ' read' + (r.pages > r.read ? ' (the first ' + r.read + ' of ' + r.pages + ')' : ''));
    }
    if (IMG.includes(ext)) { const l = await ocrImage(buf instanceof Blob ? buf : new Blob([buf]), prog); if (l.reduce((a, x) => a + x.t.length, 0) < 30) throw new Error('This ' + NOTEXT.replace(/^StudyMeadow tried to read this page/, 'picture has almost no readable text. StudyMeadow tried to read it').replace(/\.$/, '.')); return { lines: l, note: l.length + ' lines read from the picture. Pictures can have mistakes, so check the review screen.' }; }
    if (ext === 'docx') { const l = await docxLines(buf); if (!l.length) throw new Error('This Word file has no text in it.'); return { lines: l, note: l.length + ' lines read' }; }
    if (ext === 'pptx') { const result = await pptxLines(buf); if (!result.lines.length) throw new Error('This PowerPoint has no text on its slides.'); return result; }
    const l = textToLines(new TextDecoder('utf-8', { fatal: false }).decode(buf)); if (!l.length) throw new Error('This file is empty.'); return { lines: l, note: l.length + ' lines read' };
  } catch (e) {
    const m = String(e && e.message || e); if (/^This /.test(m)) throw e;
    if (/Password/i.test(m + (e && e.name))) throw new Error('This PDF is password protected. Remove the password and add it again.');
    if (/nodecomp/.test(m)) throw new Error('This browser cannot open Word or PowerPoint files. Try a current version of Chrome, Edge, Firefox or Safari, or save the file as a PDF.');
    if (/too big/.test(m)) throw new Error('This file expands to more than StudyMeadow can safely read.');
    throw new Error('StudyMeadow could not read this ' + (ext || 'file') + ' file. It may be damaged or in an unusual format. Try saving it as a PDF or .txt, or type the topics.');
  }
}
const IMG = ['png', 'jpg', 'jpeg', 'webp'];
const SUPPORTED = ['pdf', 'docx', 'pptx', 'txt', 'md', 'csv', 'text'].concat(IMG);
async function readFile(file, prog) {
  const ext = extOf(file.name);
  if (ext === 'doc' || ext === 'ppt' || ext === 'rtf' || ext === 'pages' || ext === 'key') throw new Error('Older ' + ext.toUpperCase() + ' files cannot be read. Save it as .docx, .pptx or PDF and add it again.');
  if (!SUPPORTED.includes(ext)) throw new Error('.' + (ext || 'this') + ' files are not supported. Use PDF, Word (.docx), PowerPoint (.pptx), a text file or a picture (.png, .jpg).');
  if (file.size > MAX_FILE) throw new Error('This file is over 25 MB. Split it or add the chapters you need.');
  if (!file.size) throw new Error('This file is empty.');
  return readBuffer(file.name, await file.arrayBuffer(), ext, prog);
}

/* ---------------- Reading links (needs the Worker's /link route) ---------------- */
const LINK_MSG = {
  invalid: 'That does not look like a web address. Paste a full link starting with https://.',
  blocked: 'StudyMeadow cannot open that address. It must be a public https:// web page.',
  private: 'That link is private or needs a sign-in, so StudyMeadow could not read it. Make it public ("anyone with the link") or download it and upload the file instead.',
  login: 'That link sends visitors to a sign-in page, so StudyMeadow could not read it. Download the file and upload it instead.',
  not_found: 'That page was not found (the link may be broken).',
  unsupported: 'That link is not a web page or document StudyMeadow can read (for example a video or an image). Type the topics or upload a file.',
  too_large: 'That page or file is too large to read.',
  timeout: 'That site took too long to answer.',
  unreachable: 'StudyMeadow could not reach that site.',
  empty: 'The page loaded but had almost no readable text (it may need JavaScript, or be mostly images).',
  busy: 'The link reader is busy right now. Try again in a little while.'
};
function linkBase() { const m = document.querySelector('meta[name="studyhall-video-api"]'); const c = (root.STUDYHALL_CONFIG && root.STUDYHALL_CONFIG.linkApi) || (m && m.content) || ''; return String(c).replace(/\/+$/, ''); }
async function readLink(url) {
  let u; try { u = new URL(/^[a-z]+:\/\//i.test(url) ? url : 'https://' + url); } catch (e) { throw new Error(LINK_MSG.invalid); }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') throw new Error(LINK_MSG.invalid);
  const base = linkBase(); if (!base) throw new Error('Link reading is not switched on for this copy of StudyMeadow. Upload the file or type the topics instead.');
  let r; const ac = new AbortController(); const to = setTimeout(() => ac.abort(), 20000);
  try { r = await fetch(base + '/link?url=' + encodeURIComponent(u.href), { signal: ac.signal }); } catch (e) { throw new Error(ac.signal.aborted ? LINK_MSG.timeout : 'StudyMeadow could not reach the link reader. Check your connection, or upload the file instead.'); } finally { clearTimeout(to); }
  const ct = r.headers.get('Content-Type') || '';
  if (/application\/json/.test(ct)) {
    let j = null; try { j = await r.json(); } catch (e) { /* fall through */ }
    if (!j || (j.ok === undefined && !j.reason)) throw new Error('Link reading is not switched on yet (the StudyMeadow link reader has not been updated). Upload the file or type the topics instead.');
    if (!j.ok) throw new Error(LINK_MSG[j.reason] || 'StudyMeadow could not read that link.');
    const lines = (j.lines || []).slice(0, MAX_LINES).map(l => longLine(String(l.t || ''), Math.min(3, +l.h || 0))).filter(l => l.t);
    if (lines.reduce((a, l) => a + l.t.length, 0) < 200) throw new Error(LINK_MSG.empty);
    return { lines, title: String(j.title || '').slice(0, 120), note: 'page read' };
  }
  if (!r.ok) throw new Error(LINK_MSG.unreachable);
  const kind = r.headers.get('X-Source-Type') || ''; if (!/^(pdf|docx|pptx)$/.test(kind)) throw new Error(LINK_MSG.unsupported);
  const res = await readBuffer(u.hostname, await r.arrayBuffer(), kind); return Object.assign(res, { title: decodeURIComponent((u.pathname.split('/').pop() || u.hostname)).slice(0, 120) });
}

/* ---------------- Form panel (new plan) ---------------- */
const KINDS_NOTE = 'PDF, Word (.docx), PowerPoint (.pptx) or text files';
function srcStatus(s) { return s.status === 'reading' ? '<span class="small" role="status">' + E(s.msg || 'Reading…') + '</span>' : s.status === 'ok' ? '<span class="ok small">✓ ' + E(s.msg) + '</span>' : '<span class="err small" role="alert">Could not read: ' + E(s.msg) + '</span>'; }
function classHTML() {
  const k = ikDraft(); if (!k) return '';
  return '<div class="ik-box"><h2 class="ik-h">About this class</h2><div class="row2"><div><div class="label">Subject area <span class="opt">optional</span></div><input id="ik-subject" list="ik-subjects" value="' + E(k.subject) + '" oninput="draftIk(this)" data-k="subject" placeholder="e.g. Mathematics"><datalist id="ik-subjects"><option>Mathematics</option><option>Biology</option><option>Chemistry</option><option>Physics</option><option>History</option><option>English</option></datalist></div>'
    + '<div><div class="label">Class or course <span class="opt">optional</span></div><input id="ik-course" value="' + E(k.course) + '" oninput="draftIk(this)" data-k="course" placeholder="e.g. Algebra II"></div></div>'
    + '<div class="small mt">StudyMeadow uses this to work out what a vague topic like \u201CEquations\u201D means in your class.</div></div>';
}
function readyHTML(k) {
  const n = k.sources.filter(s => s.status === 'ok').length; if (!n || k.sources.some(s => s.status === 'reading')) return '';
  return '<div class="mt ik-ready" role="status"><b>Done reading ' + n + (n === 1 ? ' file' : ' files') + '.</b> You do not need to type any topics. <button class="btn mt" onclick="ikStartReview()">Turn ' + (n === 1 ? 'it' : 'them') + ' into topics</button><div class="small">You will see the proposed topics and can change them before a schedule is made.</div></div>';
}
function materialFields(k, compact) {
  const upload = '<label class="' + (compact ? 'btn-ghost' : 'btn btn-small') + ' ik-file">Upload files<input type="file" id="ikfile" aria-label="Upload files" multiple accept=".pdf,.docx,.pptx,.txt,.md,.csv,.png,.jpg,.jpeg,.webp" class="sr-only"></label>';
  const link = '<div class="flex" style="gap:8px"><input id="ik-link" placeholder="https://..." style="flex:1" inputmode="url" aria-label="Link to a document, syllabus or course page"><button class="btn-ghost btn-small" onclick="ikAddLink()">Read link</button></div>';
  const sources = '<div id="ik-sources" aria-live="polite">' + (k.sources.length ? '<div class="mt">' + k.sources.map(s => '<div class="topic-row"><span>' + (s.kind === 'link' ? '\u{1F517} ' : '\u{1F4C4} ') + E(s.name) + '<br>' + srcStatus(s) + '</span><button class="xbtn" onclick="ikRemoveSource(\'' + s.id + '\')" aria-label="Remove ' + E(s.name) + '">\u00D7</button></div>').join('') + '</div>' : '') + '</div>';
  const goal = '<div class="ik-box"><h2 class="ik-h"' + (steerOn() ? ' id="ik-goalh"' : '') + '>What would you like this study plan to help you learn? <span class="opt">optional</span></h2><textarea id="ik-goal" oninput="draftIk(this)" data-k="goal" placeholder="Tell StudyMeadow your goal in your own words" maxlength="600"' + (steerOn() ? ' aria-describedby="ik-goalread"' : '') + '>' + E(k.goal) + '</textarea>' + (steerOn() ? '<div id="ik-goalread" aria-live="polite">' + goalReadHTML(k.goal) + '</div>' : '')
    + (suggestOn() && !k.sources.length ? '<div class="ik-suggest"><button type="button" class="btn-ghost" id="ik-suggest" onclick="ikSuggest()">Suggest topics for me</button><span class="small"><b>Premium.</b> No files needed. AI picks topics from what you wrote, and you check them first.</span></div>' : '')
    + '<div class="small mt">Examples (tap one to use it):</div><div class="ik-ex">' + examples().map((e, i) => '<button type="button" class="chip ik-chip" onclick="ikExample(\'' + i + '\')">' + E(e) + '</button>').join('') + '</div></div>';
  return {upload, link, sources, goal};
}
function materialsHTML() {
  const k = ikDraft(); if (!k) return '';
  const {upload, link, sources, goal} = materialFields(k, false);
  return '<div class="ik-box"><h2 class="ik-h">Add your materials <span class="opt">optional</span></h2><div class="small">Upload ' + KINDS_NOTE + ', or paste a link. StudyMeadow reads them and proposes topics. You review everything before a schedule is made.</div><div class="small">' + (root.StudyHallPremium && /Premium/.test(root.StudyHallPremium.filesNote()) ? 'Files are read on your device and are not uploaded unless you choose Premium.' : 'Files are read on your device and are not uploaded.') + ' A link you paste is sent to StudyMeadow\u2019s reader service, which fetches the page for you. <a href="privacy.html" target="_blank" rel="noopener">Privacy policy</a></div>'
    + '<div class="flex mt" style="gap:8px;flex-wrap:wrap">' + upload + '</div>'
    + '<div class="label">Or paste a link to a document, syllabus or course page</div>' + link
    + sources + readyHTML(k) + '</div>' + goal;
}
// Open sections belong to the current draft only. Never store raw preview text.
const openSections = new WeakMap();
const planInputs = new WeakMap();
function sections() {
  if (!openSections.has(draft)) openSections.set(draft, new Set());
  return openSections.get(draft);
}
function foldStart(key, title) {
  return '<details class="p4-fold" data-section="' + E(key) + '"' + (sections().has(key) ? ' open' : '') + '><summary>' + title + '</summary>';
}
document.addEventListener('toggle', e => {
  const el = e.target;
  if (!el.isConnected || !el.matches?.('.p4-fold[data-section]') || !draft) return;
  const open = sections();
  if (el.open) open.add(el.dataset.section); else open.delete(el.dataset.section);
}, true);
/* Step 1 as one question. The names of the fields are those of the longer form, so everything after it works the same. */
function askHTML({subject, classBox, added, messages}) {
  const k = ikDraft(), linkOpen = sections().has('link'), typing = sections().has('mine') || (draft.topics || []).length > 0 || !!((planInputs.get(draft) || {}).topicsInput || '').trim(), {upload, link, sources} = materialFields(k, true);
  return '<div class="p4-bar"><button class="btn-ghost btn-small tf-back" onclick="closeEditor()">&lsaquo; Back</button><span>Step 1 of 3</span></div>'
    + '<div class="card form p4 ask"><div class="ask-main"><h1 id="ik-goalh">What do you want to learn?</h1>'
    + '<textarea id="ik-goal" oninput="draftIk(this)" data-k="goal" maxlength="600" aria-labelledby="ik-goalh" aria-describedby="ik-goalread" placeholder="A class, a test, a skill, or what you need from your files">' + E(k.goal) + '</textarea>'
    + '<div class="ask-add">' + upload + '<button class="btn-ghost" type="button" aria-expanded="' + linkOpen + '" aria-controls="p4-link">Add link</button><button class="btn-ghost" type="button" id="ask-mine" aria-expanded="' + typing + '" aria-controls="ask-topics">Type topics</button></div>'
    + '<div id="p4-link"' + (linkOpen ? '' : ' hidden') + '><p class="small">Use a public course page or document. Read link sends its address to StudyMeadow’s reader service.</p>' + link + '</div>' + sources
    + '<div id="ask-topics"' + (typing ? '' : ' hidden') + '><div class="p4-names"><label class="label" for="topicsInput">Topics</label><div class="small" id="topicHint" aria-live="polite"></div></div><textarea id="topicsInput" placeholder="Type or paste topics, separated by commas or new lines" aria-describedby="topicHint" oninput="topicHint(this)"></textarea>' + added + '</div>'
    + '<div id="ik-goalread" aria-live="polite">' + goalReadHTML(k.goal) + '</div>' + messages
    + '<div class="p4-action"><button class="btn" onclick="ikStartReview()">Make my topic list</button></div><div class="p4-note">You check the topics before anything is scheduled. ' + (root.StudyHallPremium ? root.StudyHallPremium.filesNote() : 'Files stay on this device.') + ' <a href="privacy.html" target="_blank" rel="noopener">Privacy policy</a></div></div>'
    + '<aside class="ask-side"><h2>Try one of these</h2><ul>' + examples().map((e, i) => '<li><button type="button" class="ask-link" onclick="ikExample(\'' + i + '\')">' + E(e) + '</button></li>').join('') + '</ul>' + foldStart('date', 'Name and class <span class="opt">optional</span>') + subject + classBox + '</details></aside></div>';
}
function newPlanHTML({subject,date,dateField,classBox,calendar,modules,added,messages,options}) {
  if (askOn()) return askHTML({subject, classBox, added, messages});
  const k = ikDraft(), linkOpen = sections().has('link');
  const {upload, link, sources, goal} = materialFields(k, true);
  const review = '<button class="btn" onclick="ikStartReview()">Review topics</button>';
  const ready = k.sources.some(s => s.status === 'ok') && !k.sources.some(s => s.status === 'reading');
  // Flag easyStart: the test date and study hours sit above the button instead of in closed sections below it.
  const easy = root.flag('easyStart'), setup = !!root.setupFlow?.(); // setup (flag autoDays): dates and options come after the topics, on step 3
  return '<div class="p4-bar"><button class="btn-ghost btn-small tf-back" onclick="closeEditor()">&lsaquo; Back</button><span>Step 1 of ' + (setup ? 3 : 2) + '</span></div>'
    + '<div class="p4-title"><h1>New plan</h1><button type="button" class="p4-sample">Use example</button></div>'
    + '<div class="card form p4"><div class="p4-entry">' + subject
    + '<div class="p4-names"><label class="label" for="topicsInput">Topics</label><div class="small" id="topicHint" aria-live="polite"></div></div>'
    + '<textarea id="topicsInput" placeholder="Type or paste topics, separated by commas or new lines" aria-describedby="topicHint" oninput="topicHint(this)"></textarea></div>'
    + '<div class="p4-input"><div class="p4-attach">' + upload
    + '<button class="btn-ghost" type="button" aria-expanded="' + linkOpen + '" aria-controls="p4-link">Add link</button></div>'
    + '<div id="p4-link"' + (linkOpen ? '' : ' hidden') + '><p class="small">Use a public course page or document. Read link sends its address to StudyMeadow’s reader service.</p>' + link + '</div>'
    + sources + added + '<div class="p4-note">PDF, Word, slides, text or images. 25 MB per file. ' + (root.StudyHallPremium ? root.StudyHallPremium.filesNote() : 'Files stay on this device.') + ' <a href="privacy.html" target="_blank" rel="noopener">Privacy policy</a></div>'
    + (steerOn() ? '<div class="ik-goalmain">' + goal + '</div>' : '') + (setup && oneOn() ? '<fieldset class="ik-box ik-like"><legend class="ik-h">How do you like to study? <span class="opt">optional</span></legend><div class="ik-likes">' + root.balanceHTML(true) + '</div></fieldset>' : '') + messages + (easy && !setup ? '<div class="p4-when">' + dateField + calendar + '</div>' : '') + '<div class="p4-action">' + (ready ? '<div class="ik-ready">' + review + '</div>' : review) + '</div></div>'
    + '<div class="p4-extras">' + (easy || setup ? foldStart('date','Class details') + classBox + '</details>' : foldStart('date','Due date &amp; class details') + date + '</details>' + calendar)
    + (setup ? '' : foldStart('modules','Group topics by module') + modules + '</details>')
    + (steerOn() ? '' : foldStart('goal','Learning goal') + goal + '</details>') + (setup ? '' : options) + '</div>'
    + '<div class="flex mt"><button class="btn-ghost" onclick="closeEditor()">Cancel</button></div></div>';
}
function bindPlan(form) {
  const show = form.querySelector('[aria-controls="p4-link"]');
  show.addEventListener('click', () => {
    const panel = document.getElementById('p4-link');
    panel.hidden = !panel.hidden;
    show.setAttribute('aria-expanded', String(!panel.hidden));
    if (panel.hidden) sections().delete('link');
    else { sections().add('link'); document.getElementById('ik-link').focus(); }
  });
  const mine = document.getElementById('ask-mine'); if (mine) mine.addEventListener('click', () => {
    const panel = document.getElementById('ask-topics'); panel.hidden = !panel.hidden; mine.setAttribute('aria-expanded', String(!panel.hidden));
    if (panel.hidden) sections().delete('mine'); else { sections().add('mine'); document.getElementById('topicsInput').focus(); }
  });
  const previous = planInputs.get(draft);
  if (previous) {
    for (const [id,value] of Object.entries(previous)) { const box = document.getElementById(id); if (box) box.value = value; }
    root.topicHint(document.getElementById('topicsInput'));
    planInputs.delete(draft);
    const g = document.getElementById('ik-goal'); if (g) draftIk(g); /* what the request means depends on the topics that just came back */
  }
  document.querySelector('#app .p4-sample')?.addEventListener('click', () => {
    const name = document.getElementById('planName'), topics = document.getElementById('topicsInput');
    if (name.value || topics.value || draft.topics.length || draft.ik.sources.length || document.getElementById('ik-link').value) return toast('Use an empty plan to try the example.');
    name.value = 'Biology'; topics.value = 'Mitosis, Photosynthesis, Cell respiration';
    for (const el of [name,topics]) el.dispatchEvent(new Event('input',{bubbles:true}));
    topics.focus();
  });
  const err = form.querySelector('#planErr');
  if (err.textContent.trim()) requestAnimationFrame(() => err.scrollIntoView({block:'center'}));
}
function comparisonHTML(n, flat) {
  const files = (draft.ik?.sources || []).filter(s => s.status === 'ok' && s.lines?.length);
  if (!files.length) return '';
  const count = files.reduce((sum, s) => sum + s.lines.length, 0);
  return '<section class="p4-read"><b>' + count + (count === 1 ? ' line' : ' lines') + ' read · ' + n + ' selected overall</b>'
    + '<p>Check for missed topics. You can add them ' + (flat ? 'to the list above' : 'in a module below') + '.</p>'
    + files.map(s => foldStart(s.id, 'Compare with ' + E(s.name))
      + (s.lines.length > 30 ? '<p>Showing the first 30 of ' + s.lines.length + ' lines.</p>' : '')
      + '<ol class="p4-source">' + s.lines.slice(0,30).map(l => '<li>' + E(l.t) + '</li>').join('') + '</ol></details>').join('') + '</section>';
}

function bind() {
  const form = document.querySelector('.card.form.p4'); if (form) bindPlan(form);
  const f = document.getElementById('ikfile'); if (f && !f.dataset.bound) { f.dataset.bound = 1; f.addEventListener('change', () => { addFiles(f.files); f.value = ''; }); }
}
function addFiles(files) {
  const k = ikDraft(); if (!k) return;
  Array.from(files || []).forEach(file => {
    const s = { id: uid(), kind: 'file', name: file.name, status: 'reading', msg: '', file };
    k.sources.push(s); repaint();
    readFile(file, m => { s.msg = m; if (typeof draft !== 'undefined' && draft && draft.ik === k) repaint(); }).then(r => {
      const h = I.hash(r.lines.map(l => l.t).join('\n'));
      if (k.sources.some(x => x !== s && x.status === 'ok' && x.hash === h)) { s.status = 'error'; s.msg = 'You already added this same content, so it was skipped.'; }
      else { s.status = 'ok'; s.lines = r.lines; s.msg = r.note; if (r.warning) s.warning = r.warning; s.hash = h; }
    }).catch(e => { s.status = 'error'; s.msg = e.message; }).then(() => { if (typeof draft !== 'undefined' && draft && draft.ik === k) repaint(); });
  });
}
function ikAddLink() {
  const k = ikDraft(); const el = document.getElementById('ik-link'); if (!k || !el) return; const v = el.value.trim(); if (!v) { toast('Paste a link first.'); return; }
  if (k.sources.some(s => s.kind === 'link' && s.url === v)) { toast('That link is already added.'); return; }
  el.value = ''; const s = { id: uid(), kind: 'link', name: v, url: v, status: 'reading', msg: '' }; k.sources.push(s); repaint();
  readLink(v).then(r => { const h = I.hash(r.lines.map(l => l.t).join('\n')); if (k.sources.some(x => x !== s && x.status === 'ok' && x.hash === h)) { s.status = 'error'; s.msg = 'You already added this same content, so it was skipped.'; return; } s.status = 'ok'; s.lines = r.lines; s.msg = r.note; if (r.warning) s.warning = r.warning; s.hash = h; if (r.title) s.name = r.title + ' (' + v.replace(/^https?:\/\//, '').slice(0, 40) + ')'; })
    .catch(e => { s.status = 'error'; s.msg = e.message; }).then(() => { if (typeof draft !== 'undefined' && draft && draft.ik === k) repaint(); });
}
function ikRemoveSource(id) { const k = ikDraft(); if (!k) return; k.sources = k.sources.filter(s => s.id !== id); repaint(); }
function ikExample(i) { const k = ikDraft(); if (!k) return; k.goal = examples()[+i] || ''; repaint(); const g = document.getElementById('ik-goal'); if (g) g.focus(); }
function draftIk(el) { const k = ikDraft(); if (!k) return; k[el.dataset.k] = el.value; if (el.dataset.k === 'goal' && el.value.trim() && (draft.err === ASK_FIRST || draft.err === ASK_EMPTY)) { draft.err = ''; const e = document.getElementById('planErr'); if (e) e.textContent = ''; } const r = el.dataset.k === 'goal' && document.getElementById('ik-goalread'); if (r) { const h = goalReadHTML(el.value); if (r.dataset.h !== h) { r.dataset.h = h; r.innerHTML = root.hx(h); } } }

/* ---------------- Review ---------------- */
function flat(rv) { const out = []; rv.mods.forEach(m => m.items.forEach(id => { const it = rv.map[id]; if (it) out.push(it); })); return out; }
function included(rv) {
  const coverage = coverageOn();
  return flat(rv).filter(i => i.include && (coverage ? i.status === 'ok' : i.status !== 'resource' && i.status !== 'unclear'));
}
function rebuildMods(rv, keepOrder) {
  const items = rv.all.filter(i => i.status !== 'resource'); const mods = I.arrange(items, { keepOrder });
  rv.mods = mods.map(m => ({ id: 'm' + (++IK.seq), name: m.name, items: m.items.map(i => i.id) }));
  rv.map = {}; rv.all.forEach(i => { rv.map[i.id] = i; });
}
function dirName(d) { return { foundations: 'Build up from the foundations', standard: 'Balanced: your topics, with prerequisites offered', targeted: 'Targeted: skip what you know, focus on what you named', advanced: 'Advanced: skip the basics' }[d] || d; }
/* Takes back the date and days that a goal filled in, unless the student changed them since. */
function unsteer(d, edit) {
  const was = d.steered || {}, sb = edit ? savedPlan(d) || {} : {};
  if (was.endDate && d.endDate === was.endDate) d.endDate = sb.endDate || ''; if (was.off && JSON.stringify(d.offDays || []) === was.off) d.offDays = (sb.offDays || []).slice();
  d.steered = {};
}
/* A test date and study days written in the goal go into the empty fields of the plan. What the student set there stays, and what an earlier goal set is taken back. */
function steerDraft(d, g, edit) {
  unsteer(d, edit); const now = d.steered, sb = edit ? savedPlan(d) || {} : {}, J = x => JSON.stringify(x || []); if (edit && !goalChanged(d)) return;
  /* In a plan that exists, a new goal replaces what was saved, but not what the student just changed on the same screen. */
  const news = k => !edit || !g.changed || g.changed[k]; /* rewording the goal applies only what it now says differently */
  if (g.date && news('date') && (edit ? (d.endDate || '') === (sb.endDate || '') : !d.endDate)) d.endDate = now.endDate = g.date;
  if (g.off && news('off') && root.flag('studyDays') && (edit ? J(d.offDays) === J(sb.offDays) : !(d.offDays || []).length)) { d.offDays = g.off; now.off = J(g.off); }
}
/* What the student asked for in so many words. In a plan that exists it is applied when the goal text changed, except to choices changed in the same edit; in a new plan it fills what is still at its default. */
const DEFAULTS = { learnBalance: 'Balanced', mode: 'Exam', reviewAmount: 'Moderate' }, untouched = (d, k) => (d[k] || DEFAULTS[k]) === ((savedPlan(d) || {})[k] || DEFAULTS[k]);
function steerTweaks(g) {
  const out = [], c = g.changed || { balance: true, review: true }; if (g.balance && c.balance) out.push({ k: 'learnBalance', v: g.balance, why: 'you asked for it' });
  if (g.review && c.review) { out.push({ k: 'reviewAmount', v: 'Heavy', why: 'you are reviewing' }); if (g.videos <= 0) out.push({ k: 'mode', v: 'Review', why: 'you already learned this, so videos are shorter' }); }
  return out;
}
const goalChanged = d => (((state.subjects.find(x => x.id === d.id) || {}).goal || {}).text || '') !== String((d.ik || {}).goal || '').replace(/\s+/g, ' ').trim();
function steerHTML(rv) {
  const d = draft || {}, st = steerOn() && rv.steer; if (!st) return '';
  /* only what the plan really does: a part that was not found, or a choice the student made differently, is not claimed */
  const fresh = !rv.edit || goalChanged(d), has = { behind: rv.ga ? !!rv.ga.basics : !!rv.behind && !rv.behindMiss, scope: st.cut === 'done', skip: st.cut === 'done', exam: st.cut === 'done', date: d.endDate === st.date, days: JSON.stringify(d.offDays || []) === JSON.stringify(st.off || []), review: (fresh && (!st.changed || st.changed.review)) && (rv.edit ? untouched(d, 'reviewAmount') : ['Moderate', 'Heavy', undefined, ''].includes(d.reviewAmount)), balance: d.learnBalance === st.balance || (fresh && (!st.changed || st.changed.balance) && untouched(d, 'learnBalance')) };
  const c = (st.chips || []).filter(x => has[x.k]); if (!c.length) return '';
  const out = rv.all.filter(i => i.auto === 'scope' && !i.include).length, date = c.some(x => x.k === 'date') && d.endDate;
  return '<div class="ik-steerbox" role="note"><b>Following your goal</b><ul class="ik-steer">' + c.map(x => '<li>' + E(x.t + (x.k === 'date' && date ? ' (' + dayText(d.endDate) + ')' : '')) + '</li>').join('') + '</ul>' + (out ? '<div class="small">' + plural(out, 'topic') + (c.some(x => x.k === 'skip') ? ' in it ' : ' outside it ') + (out === 1 ? 'is' : 'are') + ' left out. You can add ' + (out === 1 ? 'it' : 'them') + ' back under “Left out because of your goal”.</div>' : '') + '</div>';
}
/* What Premium read in the goal about videos, practice and review. */
const gaTweaks = rv => { const g = oneOn() && rv.ga, c = (rv.steer && rv.steer.changed) || { balance: true, review: true }; /* a reworded goal in Edit plan does not undo what the student set since */ return g ? [['learnBalance', g.balance, c.balance], ['reviewAmount', g.review, c.review]].filter(x => x[1] !== 'keep' && x[2]).map(([k, v]) => ({ k, v, why: 'your goal asks for it' })) : []; };
function goalTweaks(rv) {
  const g = rv.goal, d = (typeof draft !== 'undefined' && draft) || {}, out = [];
  const said = new Set(), DEF = { mode: 'Exam', reviewAmount: 'Moderate' }, set = (k, v, why) => { const was = DEF[k] || 'Balanced'; if (!said.has(k) && !out.some(o => o.k === k) && v !== was && (d[k] || was) === was) out.push({ k, v, why, ...(DEF[k] ? { was } : {}) }); };
  gaTweaks(rv).forEach(t => { set(t.k, t.v, t.why); said.add(t.k); }); /* also when it says to keep the usual value: no guess below replaces that */
  const s = steerOn() && rv.steer; if (s) steerTweaks(s).forEach(t => set(t.k, t.v, t.why));
  if (oneOn() && rv.ga) said.add('learnBalance'); /* Premium read the goal, so "you mentioned an exam" is no reason to change it. What the goal says in plain words (above) still counts. */
  if (s && s.balance) { /* the student's own words win over a guess */ } else if (g.direction === 'advanced' || g.exam) set('learnBalance', 'More Practice', g.direction === 'advanced' ? 'you want advanced problems' : 'you mentioned an exam');
  else if (g.direction === 'foundations') set('learnBalance', 'More Videos', 'you are building up from the foundations, so each topic starts with more explanation');
  if (g.conceptual) set('vocabBalance', 'More Concepts / Word Problems', 'you want to understand the concepts, not just memorize');
  else if (g.memorize) set('vocabBalance', 'More Vocab / Practice Problems', 'you mentioned memorizing');
  return out;
}
const TWEAK_NAME = { mode: { Review: 'a review plan' }, reviewAmount: { Heavy: 'more review time', Moderate: 'normal review time', Light: 'less review time' }, learnBalance: { 'More of Both': 'more videos and more practice', 'Mostly Practice': 'mostly practice', Balanced: 'videos and practice in balance', 'Mostly Videos': 'mostly videos', 'More Practice': 'more practice than watching', 'More Videos': 'more watching than practice' }, vocabBalance: { 'More Concepts / Word Problems': 'more concepts and word problems', 'More Vocab / Practice Problems': 'more definitions and drills' } };
function tooLong(text) {
  if (!coverageOn()) return false;
  let long = false;
  I.parseList(text, { coverage: true, onLong: () => { long = true; } });
  if (long) {
    const msg = 'A topic exceeds 120 characters. Shorten it or split it into separate topics.';
    const error = document.getElementById('planErr');
    if (error) error.textContent = msg;
    toast(msg);
  }
  return long;
}
/* Premium topics never join a plan made without Premium: they make a separate one, so the free plan can never become view only. */
function separatePlan(d) {
  const s = d.isEdit && state.subjects.find(x => x.id === d.id);
  const mark = root.StudyHallSync && root.StudyHallSync.premiumMark;
  return s && mark && !mark(s) ? { from: s.name, to: s.name + ' (Premium)' } : null;
}
// Consent applies only to the exact review shown, including while a reader request is in flight.
const slots = new WeakMap();
const storage = () => typeof STORE !== 'undefined' ? STORE : localStorage;
function slot() {
  try { const key = draftKey(); return { key, raw: storage().getItem(key) }; }
  catch (e) { return null; }
}
function matches(last, current) {
  return !!(last && current && current.key === last.key && current.raw === last.raw);
}
function confirmReplacement(d, proceed, approved) {
  if (!root.flag('aiPlans')) return false;
  const current = slot();
  if (!current || !current.raw || matches(slots.get(d), current) || matches(approved, current)) return false;
  const old = savedDraft(current);
  if (!old?.rv) return false;
  root.askConfirm('Replace your unfinished review for “' + (old.rv.name || 'New plan') + '”? You’ll lose the changes you made in that review.', 'Replace review', () => {
    if (draft !== d || current.key !== draftKey()) return;
    if (!confirmReplacement(d, proceed, current)) proceed(current);
  });
  return true;
}
/* Only the weeks, chapters or exam the goal asks for. The material is read twice: once as a whole and once only the asked part. What is only in the whole is
   left out but stays on the page, one tick away. Premium's list is not read again: each topic is found back in the file by its quote. */
function steered(g, ask, x) {
  if (!g.scope && !g.skip && !g.exam) return ask(x);
  const G = root.StudyHallGoal, what = g.scope ? G.scopeText(g.scope) : g.skip ? G.scopeText(g.skip) : 'exam ' + g.exam, why = g.skip && !g.scope ? 'You asked to leave out ' + what + '.' : g.exam ? 'Not in the part for ' + what + '.' : 'Not in ' + what + '.';
  const typedLines = x.typedText.split('\n').map(t => ({ t })), typedCut = G.inScope(typedLines, g), cuts = x.good.map(s => G.inScope(s.lines, g)), found = cuts.concat(typedCut).filter(Boolean);
  const pick = (l, c) => c ? l.filter((_, i) => c.keep[i]) : l, tell = (p, m) => { p.warnings.unshift(m); p.goalCut = 'none'; return p; };
  if (!found.length) { const p = ask(x); return g.exam ? tell(p, 'Your goal names exam ' + g.exam + ', but StudyMeadow could not find which topics belong to it in what you added, so nothing was left out. Untick what you do not need.') : tell(p, 'Your goal names ' + what + ', but StudyMeadow found no ' + (g.scope || g.skip).unit + ' numbers in what you added, so nothing was left out. Untick what you do not need.'); }
  if (!found.some(c => c.some)) return tell(ask(x), 'Your goal names ' + what + ', but what you added only has ' + (g.scope || g.skip).unit + ' ' + G.listText(found[0].seen) + ', so nothing was left out. Check your goal or untick what you do not need.');
  const leave = it => { it.include = false; it.auto = 'scope'; it.skippedWhy = why + ' Tick it to add it back.'; }, all = ask(x);
  if (x.ai) {
    const norm = t => String(t || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim(), index = x.good.map((s, i) => ({ c: cuts[i], l: s.lines.map(l => norm(l.t)) }));
    /* the reader gives a quote but not reliably its file, so a quote that is in the asked part of any file stays: unticking costs a click, a missing topic costs the exam.
       What the student typed is cut by the typed list itself */
    const own = typedLines.map(l => ' ' + norm(l.t) + ' ');
    if (typedCut) all.items.forEach(it => { if (!['typed', 'interpreted'].includes(it.origin) || it.aside || it.status === 'resource') return; const q = norm(it.orig || it.name), hits = q ? own.map((l, i) => l.includes(' ' + q + ' ') ? typedCut.keep[i] : null).filter(v => v !== null) : []; if (!hits.length || hits.includes(true)) return; if (it.status !== 'ok') { it.status = 'ok'; it.options = []; it.nodeIds = []; } leave(it); });
    all.items.forEach(it => { if (!it.include || it.origin !== 'material') return; const hits = (it.from || []).map(f => norm(f.quote)).filter(q => q.length > 2).flatMap(q => index.flatMap(s => s.l.map((l, i) => s.c && l.includes(q) ? s.c.keep[i] : null).filter(v => v !== null))); if (hits.length && !hits.includes(true)) leave(it); });
    all.goalCut = 'done'; return all.items.some(i => i.include) ? all : tell(ask(x), 'StudyMeadow could not tell which topics belong to ' + what + ', so nothing was left out. Untick what you do not need.');
  }
  const typedText = pick(typedLines, typedCut).map(l => l.t).join('\n'), part = ask({ typedText, typed: typedCut ? I.parseList(typedText, { coverage: coverageOn() }) : x.typed, good: x.good.map((s, i) => ({ ...s, lines: pick(s.lines, cuts[i]) })).filter(s => s.lines.length) });
  if (!part.items.some(i => i.include && i.status === 'ok' && i.origin !== 'existing')) return tell(all, 'StudyMeadow could not find topics for ' + what + ', so nothing was left out. Untick what you do not need.');
  /* a short list is read differently from a long one ("Week 3: Mitosis" or "Mitosis"): keep the name the whole list gives */
  const bare = n => String(n).toLowerCase().replace(/^(?:week|chapter|unit|module|lesson|section|lecture)\s*\d+\s*[:.–—-]?\s*/, ''), okAll = all.items.filter(i => i.status === 'ok'), whole = new Map(okAll.map(i => [bare(i.name), i.name])), mine = new Map(okAll.map(i => [String(i.orig || '').toLowerCase(), i.name]));
  part.items.forEach(it => { const n = mine.get(String(it.orig || '').toLowerCase()) || whole.get(bare(it.name)); if (n && it.status === 'ok' && !it.locked) it.name = n; });
  const names = new Set(part.items.map(i => i.name.toLowerCase())), ids = new Set(part.items.filter(i => i.origin !== 'prereq').flatMap(i => i.nodeIds || []));
  /* too broad or not recognized, and outside the asked part: no question about it now, but it can be ticked */
  const known = new Set(part.items.map(i => (i.orig || i.name).toLowerCase())); all.items.forEach(it => { if (it.status === 'ok' || it.locked || known.has((it.orig || it.name).toLowerCase()) || names.has(it.name.toLowerCase())) return; it.status = 'ok'; it.options = []; it.include = true; it.nodeIds = []; });
  /* "Week 1: Mitosis" and "Week 2: Mitosis" are two entries, though the topic is the same */
  const outside = it => { const c = it.origin !== 'material' && G.inScope([{ t: it.orig || it.name }], g); return !!c && !c.some; };
  all.items.forEach(it => { if (it.status !== 'ok' || !it.include || it.locked || it.origin === 'prereq' || it.origin === 'existing' || names.has(it.name.toLowerCase()) || (!outside(it) && (it.nodeIds || []).length && it.nodeIds.every(n => ids.has(n)))) return; leave(it); part.items.push(it); });
  part.items = part.items.filter(it => !(it.origin === 'prereq' && part.items.some(o => o.auto === 'scope' && (o.nodeIds || []).some(n => (it.nodeIds || []).includes(n)))));
  if (!part.deadline) part.deadline = all.deadline;
  /* The student thinks in the weeks or chapters of the class, so their order is kept, also for a topic that is ticked again. */
  const at = new Map(all.items.map((it, i) => [it.name.toLowerCase(), i])), pos = it => at.has(it.name.toLowerCase()) ? at.get(it.name.toLowerCase()) : 1e6;
  part.items = part.items.map((it, i) => [it, i]).sort((x1, x2) => pos(x1[0]) - pos(x2[0]) || x1[1] - x2[1]).map(x1 => x1[0]); part.inClassOrder = true; part.goalCut = 'done';
  return part;
}
/* ---- One setup (flag oneSetup): the exams of the class schedule are kept with each topic as hidden data (it.ex), so the student can say which exam it is for ---- */
const oneOn = () => steerOn() && flatOn() && root.flag('oneSetup');
const plainText = t => String(t || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
/* Marks every topic with the exams whose part of the schedule names it. A topic that is not in a schedule (a chapter file next to the syllabus) gets no mark and always stays. */
function markExams(p, x) {
  const G = root.StudyHallGoal, texts = [{ lines: x.typedText.split('\n').map(t => ({ t })), typed: true }, ...x.good.map(s => ({ lines: s.lines }))].map(s => ({ ...s, parts: G.examParts(s.lines), n: s.lines.map(l => ' ' + plainText(typeof l.row === 'string' ? l.row : l.t) + ' ') })).filter(s => s.parts);
  if (!texts.length) return null;
  const list = []; texts.forEach(s => s.parts.forEach(q => { const had = list.find(o => o.key === q.key); if (!had) list.push({ key: q.key, name: q.name, sub: q.sub, line: q.line }); else if (had.sub !== q.sub) had.sub = ''; }));
  p.items.forEach(it => {
    if (it.locked || it.aside || !['material', 'typed', 'interpreted'].includes(it.origin) || it.status === 'resource') return;
    const quotes = it.origin === 'material' ? (it.from || []).map(f => plainText(f.quote)).filter(q => q.length > 2) : [plainText(it.orig || it.name)], ex = new Set(); let seen = false;
    let loose = false; texts.forEach(s => { if (it.origin !== 'material' && !s.typed) return; s.n.forEach((l, i) => { if (!quotes.some(q => l.includes(' ' + q + ' '))) return; seen = true; if (s.parts.loose[i]) loose = true; s.parts.forEach(q => { if (!q.keep || q.keep[i]) ex.add(q.key); }); }); });
    if (seen && ex.size && !loose) it.ex = [...ex]; /* in the schedule but in no exam's part: it stays, a topic too many costs a click */
  });
  const has = k => p.items.filter(i => i.ex && i.ex.includes(k) && (i.include || i.status !== 'ok')).length, on = p.items.filter(i => i.ex && (i.include || i.status !== 'ok')).length, use = list.map(o => ({ ...o, n: has(o.key) })).filter(o => o.n);
  if (!use.some(o => o.n < on)) return null; /* no exam leaves anything out: nothing to ask */
  if (!use.some(o => o.key !== 'rest' && o.n === on)) use.push({ key: 'all', name: 'The whole class', sub: '', n: on });
  return use;
}
/* "midterm 2" in the goal and "Exam 2" in the schedule are the same one. */
const examKey = (list, want) => { const has = q => list.some(o => o.key === q), num = (/\d/.exec(want) || [])[0]; return has(want) ? want : num && has('exam ' + num) ? 'exam ' + num : num && has('midterm ' + num) ? 'midterm ' + num : ''; };
/* Ticks what the chosen exam covers. Only ticks it made itself are taken back, so what the student changed by hand stays. */
function applyExam(rv) {
  const e = rv.exam, o = e && e.list.find(q => q.key === e.pick);
  rv.all.forEach(it => { if (it.auto === 'exam') { it.include = true; it.auto = ''; it.skippedWhy = ''; if (it.st0) { it.status = it.st0; it.options = it.op0 || []; delete it.st0; delete it.op0; } } });
  if (o && o.key !== 'all') rv.all.forEach(it => {
    if (it.hand || !it.ex || it.ex.includes(o.key) || it.status === 'resource' || (it.status === 'ok' && !it.include)) return;
    if (it.status !== 'ok') { it.st0 = it.status; it.op0 = it.options; it.status = 'ok'; it.options = []; } /* no question about a topic that is not needed */
    it.include = false; it.auto = 'exam'; it.skippedWhy = o.key === 'rest' ? 'This comes before the last exam. Tick it to add it back.' : 'Not on ' + (o.key === 'final' ? 'the final exam' : o.key === 'midterm' ? 'the midterm' : o.key) + '. Tick it to add it back.';
  });
}
/* "The algebra in these calculus topics": the topic list knows which basics each topic needs. Only those are ticked. Knows nothing? Then nothing changes and the page says so. */
const AREA_MODS = { algebra: /^(?:Algebra|Algebra foundations|Equations and inequalities|Graphs and functions|Polynomials|Quadratics|Exponentials and logarithms)$/, trig: /^Trigonometry$/, geometry: /^Geometry$/, arithmetic: /^(?:Arithmetic foundations|Number sense)$/ };
function applyBehind(rv) {
  const b = rv.behind; rv.behindMiss = ''; rv.all.forEach(it => { if (it.auto === 'behind') { it.include = true; it.auto = ''; it.skippedWhy = ''; } }); if (!b) return;
  const inArea = id => { const n = I.BY[id]; return !!n && (AREA_MODS[b.area] ? n.kind === 'math' && AREA_MODS[b.area].test(n.mod) : b.area === 'math' ? n.kind === 'math' : false); };
  const mine = rv.all.filter(i => i.include && i.status === 'ok' && !i.locked && i.origin !== 'prereq' && i.origin !== 'applied'), ids = [...new Set(mine.flatMap(i => i.nodeIds || []))], known = new Set(rv.goal.known || []), need = I.ancestors(ids, 9, new Set(ids)), want = [...need.keys()].filter(id => (b.area === 'basics' || inArea(id)) && !known.has(id));
  const keep = mine.filter(i => (i.nodeIds || []).some(inArea)); if (!want.length && !keep.length) { rv.behindMiss = 'Your goal asks for the ' + b.name + ' in these topics, but StudyMeadow does not know which ' + b.name + ' they need, so nothing was changed. Add the topics you want below.'; return; }
  mine.forEach(i => { if (!i.hand && !keep.includes(i)) { i.include = false; i.auto = 'behind'; i.skippedWhy = 'You asked for the ' + b.name + ' it needs, not the topic itself. Tick it to add it back.'; } });
  want.forEach(id => { const n = I.BY[id], had = rv.all.find(i => i.status === 'ok' && !i.locked && (i.nodeIds || [])[0] === id && i.origin === 'prereq'), via = mine.find(i => I.ancestors(i.nodeIds || [], 9).has(id)), note = via ? '“' + via.name + '” needs this.' : ''; if (had) { if (had.hand) return; had.include = true; had.note = note || had.note; had.auto = 'prereq'; } else if (!rv.all.some(i => i.include && i.name.toLowerCase() === n.name.toLowerCase())) rv.all.push({ id: 'p' + uid(), name: n.name, orig: n.name, origin: 'prereq', status: 'ok', include: true, auto: 'prereq', nodeIds: [id], conf: 'med', count: 0, from: [], note }); });
  rv.all.forEach(i => { if (!i.hand && i.origin === 'prereq' && i.include && i.auto === 'prereq' && !want.includes((i.nodeIds || [])[0])) i.include = false; });
}
/* The test date, when the row of the chosen exam gives exactly one. It is offered on the last step, never set by itself. */
function examDate(rv) {
  const e = rv.exam, o = e && e.list.find(q => q.key === e.pick); if (!o) return; rv.deadline = e.deadline || null;
  if (o.line) { const d = I.readOutline([{ t: o.line.replace(/\s*\|\s*/g, ' ').replace(/^(?:week\s*)?\d{1,2}\s+(?!\p{L}*\s*\d)/iu, ''), h: 0 }], root.todayISO()).dates; if (d.length === 1) rv.deadline = { date: d[0], what: o.name }; }
}
function refit(rv) { applyExam(rv); rv.items = rv.all; I.applyDirection(rv, rv.goal, rv.ctx, rv.goal.direction, rv.depthExtra); rv.all = rv.items; applyBehind(rv); rv.items = rv.all; rv.map = {}; rv.all.forEach(i => { rv.map[i.id] = i; }); }
function ikExam(key) {
  const rv = R(); if (!rv || !rv.exam) return; rv.exam.pick = key; if (typeof draft !== 'undefined' && draft) draft.err = '';
  refit(rv); examDate(rv); const at = new Map(rv.mods.flatMap(m => m.items).map((id, i) => [id, i]));
  if (rv.touched) { const m = rv.mods[0]; m.items = m.items.filter(id => rv.map[id]); rv.all.filter(i => i.status !== 'resource' && !at.has(i.id)).forEach(i => (i.include ? m.items.unshift(i.id) : m.items.push(i.id))); } else rebuildMods(rv, rv.keepTyped);
  persist(); repaint(); const b = document.querySelector('.ik-exam input:checked'); if (b) b.focus();
}
function examHTML(rv) {
  const e = oneOn() && rv.exam; if (!e) return '';
  const cut = rv.all.filter(i => i.auto === 'exam' && !i.include).length;
  return '<fieldset class="card ik-exam"><legend>Which exam are you studying for?</legend>' + (e.pick ? '' : '<div class="small">Your class schedule has these exams. Pick one and only its topics stay ticked.</div>')
    + '<div class="ik-exams">' + e.list.map(o => '<label class="ik-exo' + (e.pick === o.key ? ' on' : '') + '"><input type="radio" name="ik-exam" onclick="ikExam(\'' + o.key + '\')"' + (e.pick === o.key ? ' checked' : '') + '><span><b>' + E(o.name) + '</b><span class="small">' + E([o.sub, plural(o.n, 'topic')].filter(Boolean).join(' · ')) + '</span></span></label>').join('') + '</div>'
    + (e.pick ? '<div class="small" role="status">' + (e.goal === e.pick ? 'Picked from your goal. ' : '') + (cut ? plural(cut, 'topic') + ' left out. You can add ' + (cut === 1 ? 'it' : 'them') + ' back under “Left out because of your goal”.' : 'All topics stay in.') + '</div>' : '') + '</fieldset>';
}
/* The three study choices of step 1 in words, sent with a goal so the reader does not suggest what is already chosen. */
const prefsText = d => 'Watching or practicing: ' + (d.learnBalance || 'Balanced') + '. Definitions or concepts: ' + (d.vocabBalance || 'Balanced') + '. Review per topic: ' + (d.reviewAmount || 'Moderate') + '.';
/* What Premium answered to the goal: topics it does not ask for are unticked, never removed; the basics it names come first; what the files do not have is said. Typed topics always stay. */
function goalAnswer(p, ai, g) {
  const no = new Set(ai.filter(t => t.wanted === false).map(t => t.name.toLowerCase())); let cut = 0; const skills = g.skills || g.basics; /* a server from before the ordered list sends only the skills to add */
  p.items.forEach(it => { if (it.locked || !it.include || it.origin !== 'material' || !no.has(String(it.orig || it.name).toLowerCase())) return; it.include = false; it.auto = 'scope'; it.skippedWhy = 'Premium read that your goal does not ask for this. Tick it to add it back.'; cut++; });
  /* A skill that is already in the list (from the files or typed) moves to its place in the learning order; the others are added. */
  const same = n => i => i.origin !== 'prereq' && [i.name, i.orig].some(x => String(x || '').toLowerCase() === n), add = [], idle = [];
  skills.forEach((b, rank) => { const hit = p.items.filter(same(b.name.toLowerCase())), free = hit.filter(i => !i.locked && i.status === 'ok'), it = free.find(i => i.include) || free[0]; if (it) { it.rank = rank; if (!it.include) idle.push(it.name); } if (it || b.listed || hit.some(i => i.locked)) return;
    const r = I.interpretEntry(b.name, p.ctx); add.push({ rank, id: 'p' + uid(), name: b.name, orig: b.name, origin: 'prereq', status: 'ok', include: true, auto: '', nodeIds: r.status === 'ok' ? r.nodeIds || [] : [], conf: 'med', count: 0, from: [], note: '“' + b.for + '” needs this.' }); });
  if (add.length) { const named = new Set(add.map(a => a.name.toLowerCase())); for (let i = p.items.length - 1; i >= 0; i--) if (p.items[i].origin === 'prereq' && named.has(p.items[i].name.toLowerCase())) p.items.splice(i, 1); p.items.unshift(...add); }
  if (idle.length) p.warnings.unshift('Your goal needs ' + idle.join(', ') + ', but your files leave ' + (idle.length === 1 ? 'it' : 'them') + ' out or are unclear. Tick ' + (idle.length === 1 ? 'it' : 'them') + ' if you want to study ' + (idle.length === 1 ? 'it' : 'them') + '.');
  if (g.found === 'none' || (g.found === 'part' && (g.missing || !skills.length))) p.warnings.unshift(g.found === 'none' ? 'Your files do not have what your goal asks for' + (g.missing ? ' (' + g.missing + ')' : '') + ', so nothing was left out. Add a file that has it, or change your goal.' : g.missing ? 'Your files do not have everything your goal asks for. Not found: ' + g.missing + '.' : 'Your files may not have everything your goal asks for.');
  p.inClassOrder = true; p.goalCut = cut ? 'done' : ''; return p;
}
/* Topics typed after the goal change what the goal can do. */
document.addEventListener('input', e => { if (e.target.id === 'topicsInput' && (suggestOn() || askOn())) { const g = document.getElementById('ik-goal'); if (g) draftIk(g); } });
const ASK_EMPTY = 'Write what you want to learn, add a file or type your topics.';
const ASK_FIRST = 'Write what you want to learn first, such as “the first 2 weeks of macroeconomics”.';
function ikSuggest() {
  const d = draft, k = ikDraft(); if (!d || !k) return;
  if (!/\p{L}/u.test(k.goal || '')) { d.err = ASK_FIRST; repaint(); const g = document.getElementById('ik-goal'); if (g) g.focus(); return; }
  d.err = ''; const e = document.getElementById('planErr'); if (e) e.textContent = '';
  startReview(null, null, true);
}
function startReview(choice, approved, asked) {
  const d = draft; if (!d) return; const k = ikDraft(); let edit = !!d.isEdit; asked = asked === true;
  const goodNow = k.sources.filter(s => s.status === 'ok');
  /* A name that came from an earlier answer is not the student's choice: it says nothing about a new request or a file and gives way. */
  const auto = !!d.autoName && d.name === d.autoName;
  if ((auto || !(d.name || '').trim()) && goodNow.length && !edit) { const f0 = goodNow.find(s => s.kind === 'file') || goodNow[0]; d.name = String(f0.name || 'My study plan').replace(/\.[a-z0-9]+$/i, '').replace(/[_-]+/g, ' ').trim().slice(0, 60) || 'My study plan'; if (d.wishes) d.autoName = d.name; const pn = document.getElementById('planName'); if (pn) pn.value = d.name; }
  const box0 = document.getElementById('topicsInput'), own = (!edit && (d.topics || []).length > 0) || !!(box0 && box0.value.trim());
  /* Free first: a request that StudyMeadow's own topic list answers completely is not sent anywhere, unless a list for these words was already paid for. */
  if (!choice && askOn() && !edit && !asked && !own && !k.sources.length) {
    const words = (k.goal || '').trim(), paid = suggestOn() && (d.wishes || []).some(w => { try { return JSON.parse(w.key)[3] === words; } catch (e) { return false; } }) /* the request itself, not a class with the same name */, cat = paid ? null : askList(k);
    if (cat) choice = { ai: null, cat };
    else if (!words || !suggestOn()) { d.err = words ? 'StudyMeadow has no ready topic list for this. Type your topics or add a file.' : ASK_EMPTY; if (words) sections().add('mine'); repaint(); const t = document.getElementById(words ? 'topicsInput' : 'ik-goal'); if (t) t.focus(); return; }
  }
  const cat = (choice && choice.cat) || null;
  const wish = !choice && suggestOn() && !k.sources.length && /\p{L}/u.test(k.goal || '') && (asked || (!edit && !own) || root.StudyHallPremium.suggested(d)), said = (choice && choice.wish) || null;
  if (askOn() && !edit && !goodNow.length && (auto || !(d.name || '').trim()) && (cat || (own && !asked))) d.name = d.autoName = cat ? cat.title : (k.course || '').trim() || 'My study plan';
  if (said && (auto || !(d.name || '').trim())) d.name = d.autoName = said.title || 'My study plan';
  let name = (d.name || '').trim(); if (!name && !wish) { d.err = 'Enter a subject name.'; repaint(); const f = document.getElementById('planName'); if (f) f.focus(); return; }
  const el = document.getElementById('topicsInput'); const typedText = cat ? cat.typed.join('\n') : edit ? (el ? el.value : '') : [(d.topics || []).join('\n'), el ? el.value : ''].join('\n');
  if (k.sources.some(s => s.status === 'reading')) { d.err = 'StudyMeadow is still reading your files. Wait a moment, then try again.'; repaint(); return; }
  const good = k.sources.filter(s => s.status === 'ok'); const bad = k.sources.filter(s => s.status === 'error');
  if (tooLong(typedText)) return;
  const typed = cat ? cat.typed : I.parseList(typedText, {coverage: coverageOn()});
  if (!wish && !said && !cat && !typed.length && !good.length && !(edit && (k.goal || '').trim() && (k.goal || '') !== ((state.subjects.find(x => x.id === d.id) || {}).goal || {}).text)) { d.err = edit ? 'Add a topic, a file or a link to bring in new topics. Your existing topics are not changed.' : 'Add at least one topic, a file or a link so StudyMeadow has something to work from.'; repaint(); const f = document.getElementById('topicsInput'); if (f) f.focus(); return; }
  d.err = '';
  const apart = separatePlan(d);
  if (!choice && (good.length || wish) && root.StudyHallPremium) {
    const beforeRead = proceed => (!edit || apart) && confirmReplacement(d, current => { approved = current; proceed(); });
    const next = c => { if (draft === d) startReview(c, approved); };
    if (root.StudyHallPremium.gate({ draft: d, sources: good, course: k.course, ...(wish ? { goal: k.goal, wish: { ...(({ kind, names }) => ({ kind, names }))(I.topicNames(k.goal, [k.course, k.subject, auto ? '' : name].filter(Boolean).join(' '))), asked, own } } : oneOn() ? { goal: k.goal || '', prefs: askOn() && !edit ? '' : prefsText(d) } : {}), apart, beforeRead, next })) return;
  }
  if (!name) { d.err = 'Enter a subject name.'; repaint(); return; }
  const split = apart && choice && choice.ai;
  if ((!edit || split) && confirmReplacement(d, current => startReview(choice || { ai: null }, current), approved)) return;
  if (split) { Object.assign(d, { apart, isEdit: false, id: null, name: apart.to, topics: [], materials: [], topicDays: {}, mods: {}, autoFill: !!root.flag('autoDays') }); name = apart.to; edit = false; }
  const sbj = edit ? state.subjects.find(x => x.id === d.id) : null;
  const existing = sbj ? (sbj.topics || []).map(t => ({ name: t, module: (sbj.topicMeta && sbj.topicMeta[t] && sbj.topicMeta[t].module) || '' })) : [];
  const ga = oneOn() && choice && choice.ai && choice.goal || null; /* Premium read the goal too: its answer replaces the free rules about topics */
  const steer = steerOn() ? readGoal(k.goal) : null, ask = x => I.buildProposal({ ai: (choice && choice.ai) || (cat && cat.topics.length ? cat.topics.map(t => ({ name: t.name, unit: t.unit, status: 'included', quote: '', src: '' })) : null), ...(cat && cat.topics.length ? { suggested: true, kindHint: I.BY[cat.topics[0].id].kind } : {}), ...(said ? { suggested: true, kindHint: (kind => kind === 'other' ? '' : kind)(I.topicNames(k.goal, [k.course, k.subject, name, said.title].filter(Boolean).join(' ')).kind) } : {}), coverage: coverageOn(), existing, typed: x.typed, typedText: x.typedText, sources: x.good.map(s => ({ name: s.name, kind: s.kind, lines: s.lines, partial: partly(s) })), goal: ga || said ? '' : k.goal, course: k.course, subject: k.subject, planName: name, today: root.todayISO() });
  const one = !ga && !said && oneOn() && steer && !steer.scope && !steer.skip ? ask({ typed, typedText, good }) : null, exams = one && markExams(one, { typedText, good });
  const raw = ga ? ask({ typed, typedText, good }) : null, gaKey = ga ? root.StudyHallGoal.wantedExam(k.goal) : '', gaExams = gaKey ? markExams(raw, { typedText, good }) : null; /* only for the date of that exam */
  const p = ga ? goalAnswer(raw, choice.ai, ga) : exams ? one : steer && !said ? steered(steer, ask, { typed, typedText, good, ai: !!(choice && choice.ai) }) : ask({ typed, typedText, good });
  if (cat) { const known = new Map(cat.topics.map(t => [t.name.toLowerCase(), t])); p.items.forEach(i => { const t = known.get(String(i.orig || i.name).toLowerCase()); if (t && i.origin === 'suggested') { Object.assign(i, { origin: 'catalog', nodeIds: [t.id] }); delete i.premium; } }); p.warnings.unshift('These topics come from StudyMeadow’s own list. It has not seen your class, so check them before you build your plan.'); }
  if (said) p.inClassOrder = true; /* the order the AI gave; what the goal names was already used to pick the topics */
  if (ga || said) p.goal = { ...I.parseGoal(k.goal, p.ctx), direction: p.goal.direction, reasons: [] };
  if (exams) { p.inClassOrder = true; p.warnings = p.warnings.filter(w => !/^(?:Your material gives more than one test date|We used the class schedule in)/.test(w)); }
  if (coverageOn()) {
    for (const src of good) {
      if (src.warning) p.warnings.push(src.name + ' was only partly read. ' + src.warning);
      else if (partly(src)) p.warnings.push(src.name + ' was only partly read. Add the remaining pages separately.');
    }
  }
  if (said) {
    const mine = p.items.filter(i => i.origin === 'suggested'), odd = mine.filter(i => !(i.nodeIds || []).length).length;
    p.warnings.unshift((mine.length < p.items.filter(i => i.include).length ? 'Premium suggested ' + mine.length + ' of these topics' : 'Premium suggested these topics') + (said.about ? '. How it read your request: ' + said.about.replace(/[.\s]*$/, '.') : '.') + ' It has not seen your class, and AI can make mistakes, so check the list before you build your plan.');
    if (odd) p.warnings.push((odd === mine.length ? 'These topics are' : odd + ' of the ' + mine.length + ' suggested topics ' + (odd === 1 ? 'is' : 'are')) + ' not in StudyMeadow’s own topic list, so there may be no built-in practice for ' + (odd === 1 && mine.length > 1 ? 'it' : 'them') + '.');
  } else if (choice && choice.ai) {
    p.warnings.unshift('Premium read your files. AI can make mistakes, so check the list before you build your plan.');
    if (choice.cut) p.warnings.push('Some of your text was too long for Premium, so part of it was left out. Check for missing topics.');
  }
  if (!said && good.length && (d.wishes || []).length) p.warnings.unshift('This list comes from your files. The topics Premium suggested earlier are not in it. Remove the files to get them back.');
  if (root.flag('spellHint')) p.items.forEach(it => spellCheck(it, p.ctx));
  namesApply(p.items);
  if (daysOn()) p.items.forEach(it => { if (!it.locked) it.days = daysFor(d.topicDays, it); });
  const pm = ((document.getElementById('planModule') || {}).value || '').trim(); const typedSet = new Set(I.parseList(el ? el.value : '', {coverage: coverageOn()}));
  p.items.forEach(it => { if (it.origin === 'typed' || it.origin === 'interpreted') { const m = (d.mods || {})[it.orig] || (typedSet.has(it.orig) ? pm : ''); if (m) it.modName = m; } });
  /* "Apply it": practice on the real file, when the goal is about completing those problems */
  if (p.goal.applied) good.filter(s => s.kind === 'file').slice(0, 3).forEach(s => p.items.push({ id: 'ap' + uid(), name: ('Apply it: ' + s.name.replace(/\.[a-z0-9]+$/i, '')).slice(0, 70), orig: '', origin: 'applied', status: 'ok', include: true, nodeIds: [], note: 'Practice on the real problems in your file, once the skills above are in place.', conf: 'med', count: 0, from: [{ src: s.name, quote: '' }] }));
  const rv = { ...(steer ? { steer: { since: steer.since, day: root.todayISO(), changed: edit ? steer.changed : null, order: !!p.inClassOrder, date: steer.date, off: steer.off, cut: p.goalCut || '', balance: steer.balance, review: steer.review, videos: steer.videos, chips: steer.chips } } : {}), items: p.items, all: p.items, goal: p.goal, ctx: p.ctx, warnings: p.warnings, deadline: p.deadline, empty: p.empty, notes: [], touched: false, depthExtra: 0, edit, srcs: k.sources.map(s => ({ name: s.name, kind: s.kind, status: s.status, msg: s.msg })), failed: bad.length, hasMaterial: good.length > 0, mods: [], map: {}, name, order: (choice && choice.ai && choice.order) || '', ...(ga ? { ga: { basics: (ga.skills || ga.basics).length, balance: ga.balance, review: ga.review } } : {}) };
  if (steer) steerDraft(d, steer, edit);
  if (gaExams) { rv.exam = { list: gaExams, pick: examKey(gaExams, gaKey), deadline: rv.deadline }; examDate(rv); delete rv.exam; }
  if (oneOn() && !ga && !said) {
    const G = root.StudyHallGoal, want = G.wantedExam(k.goal);
    if (exams) { const pick = examKey(exams, want); rv.exam = { list: exams, pick, goal: pick, deadline: rv.deadline };
      if (rv.steer) rv.steer.chips = rv.steer.chips.filter(c => c.k !== 'exam'); if (want && !pick) rv.warnings.unshift('Your goal names ' + (want === 'final' ? 'the final' : want === 'midterm' ? 'the midterm' : want) + ', but StudyMeadow did not find it in your class schedule. Pick from the exams it found.'); }
    rv.behind = G.behind(k.goal);
    if (rv.exam || rv.behind) { refit(rv); examDate(rv); p.items = rv.all; }
  }
  /* keep what the student typed in order unless something else (material, goal) calls for reordering */
  const reorder = !edit && (((good.length > 0 && !p.sourceOrder) || !!p.goal.text) && !p.inClassOrder || p.items.some(i => i.auto === 'prereq' && i.include));
  rv.keepTyped = !reorder; rebuildMods(rv, !reorder);
  if (root.planFlow?.()) planInputs.set(d, {topicsInput: el.value, planModule: pm});
  if (p.empty) { sections().add('aside'); folds.set('fold:aside', true); } else { sections().delete('aside'); folds.delete('fold:aside'); } /* nothing was ticked: show what there is */
  IK.rv = rv; state.view = 'review'; persist(approved); repaint(); window.scrollTo(0, 0);
}
function persist(approved) {
  try {
    const rv = IK.rv, d = draft;
    if (!rv || !d || d.isEdit) return;
    const current = slot();
    if (!current || (root.flag('aiPlans') && current.raw && !matches(slots.get(d), current) && !matches(approved, current) && savedDraft(current)?.rv)) return;
    const raw = JSON.stringify({
      rv: { ...rv, map: undefined, items: undefined, all: coverageOn() ? rv.all.map(it => ({ ...it, from: it.from?.slice(0, 3) })) : rv.all },
      draft: { name: d.name, ...(d.wishes ? { wishes: d.wishes, autoName: d.autoName } : {}), apart: d.apart, endDate: d.endDate, mode: d.mode, difficulty: d.difficulty, topicsPerDay: d.topicsPerDay, dayMins: d.dayMins, ...(d.autoFill || d.steered ? { offDays: d.offDays, tw: d.tw } : {}), ...(d.steered ? { steered: d.steered } : {}), learnBalance: d.learnBalance, vocabBalance: d.vocabBalance, reviewAmount: d.reviewAmount, ik: { subject: d.ik.subject, course: d.ik.course, goal: d.ik.goal } }
    });
    storage().setItem(current.key, raw);
    slots.set(d, { key: current.key, raw });
  } catch (e) { /* storage full: the review still works, it just cannot be resumed */ }
}
function savedDraft(current = slot()) { try { return current?.raw ? JSON.parse(current.raw) : null; } catch (e) { return null; } }
function clearSaved(d) {
  try {
    if (d && root.flag('aiPlans') && (d.isEdit || !matches(slots.get(d), slot()))) return;
    storage().removeItem(draftKey());
  } catch (e) { /* ignore */ }
}
function resumeCardHTML() { const s = savedDraft(); if (!s || !s.rv) return ''; return '<div class="card ik-resume" role="status"><b>You have an unfinished plan: “' + E(s.rv.name || 'New plan') + '”</b><div class="small">Its topic review was not finished, so nothing was scheduled.</div><div class="flex mt"><button class="btn btn-small" onclick="ikResume()">Resume review</button><button class="btn-ghost btn-small" onclick="ikDiscard()">Discard</button></div></div>'; }
function ikResume() { const current = slot(); if (IK.rv && typeof draft !== 'undefined' && draft && (!root.flag('aiPlans') || matches(slots.get(draft), current))) { state.view = 'review'; repaint(); return; } const s = savedDraft(current); if (!s) return; resuming = true; try { root.goAdd(); ikDraft(); } finally { resuming = false; } const d = draft; slots.set(d, current); Object.assign(d, s.draft); d.ik = Object.assign({ sources: [], links: '' }, s.draft.ik); const rv = s.rv; rv.map = {}; rv.items = rv.all; rv.all.forEach(i => { rv.map[i.id] = i; }); IK.rv = rv; state.view = 'review'; repaint(); }
function ikDiscard() { clearSaved(); IK.rv = null; repaint(); }

const BADGE = { existing: ['Already in your plan', 'b-typed'], material: ['From your material', 'b-mat'], suggested: ['Suggested by AI', 'b-mat'], typed: ['You typed this', 'b-typed'], catalog: ['From StudyMeadow’s list', 'b-mat'], interpreted: ['Reworded by StudyMeadow', 'b-interp'], prereq: ['Suggested prerequisite', 'b-pre'], goal: ['From your goal', 'b-goal'], applied: ['Practice on your file', 'b-goal'] };
/* Days for a topic (flag splitTopics). Topics already in a plan are changed in the plan editor. */
const daysOn = () => !!(root.flag && root.flag('splitTopics'));
function daysHTML(it) { return !daysOn() || it.locked ? '' : '<select class="ik-days" id="ik-d-' + it.id + '" onchange="ikDays(\'' + it.id + '\',this.value)" aria-label="Days for ' + E(it.name) + '">' + root.dayOpts(it.days || 1) + '</select>'; }
function ikDays(id, v) { const it = find(id); if (!it) return; it.days = Number(v) > 1 ? Number(v) : undefined; touch(); const b = document.getElementById('ik-d-' + id); if (b) b.focus(); }
/* The choice is kept under the typed name too, so it survives Back and a new review. */
function noteDays(items) { const o = pickedTopicDays(items); items.forEach(i => { const k = i.typed || i.orig; if (!i.locked && k && k !== i.name) { if (i.days > 1) o[k] = i.days; else delete o[k]; } }); draft.topicDays = o; }
function daysFor(days, it) { const k = [it.typed, it.orig, it.name].map(x => x && Object.keys(days || {}).find(n => n.toLowerCase() === x.toLowerCase())).find(x => x); /* the typed name first: that is the one on the first screen */ const n = k === undefined ? 1 : Number(days[k]); return n > 1 ? n : undefined; }
function pickedTopicDays(items) { const o = Object.assign({}, draft.topicDays); items.forEach(i => { if (!i.locked) { if (i.days > 1) o[i.name] = i.days; else delete o[i.name]; } }); return o; }
function itemHTML(rv, it, mi, ii, mod) {
  const b = BADGE[it.origin] || BADGE.typed; const auto = it.auto === 'prereq' || it.auto === 'skip' || it.origin === 'prereq' || it.skippedWhy;
  const cb = auto || (coverageOn() && !it.locked) ? '<input type="checkbox" class="ik-cb" ' + (it.include ? 'checked' : '') + ' onclick="ikToggle(\'' + it.id + '\')" aria-label="Include ' + E(it.name) + '">' : '';
  const references = (it.from || []).filter(f => f.quote);
  const moreSources = coverageOn() && references.length > 2
    ? '<details class="more"><summary>All source references (' + references.length + ')</summary><ul>' +
      references.map(f => '<li>' + E(f.src) + ' &mdash; ' + E(f.quote) + '</li>').join('') + '</ul></details>' : '';
  const evid = references.slice(0, 2).map(f => '“' + E(f.quote.slice(0, 100)) + '” in ' + E(String(f.src).slice(0, 40))).join('; ');
  const info = [it.skippedWhy, it.note, it.orig && it.origin === 'interpreted' ? '' : '', (it.count > 1 && it.origin === 'material') ? 'Appears ' + it.count + ' times.' : '', evid ? 'Found: ' + evid : ''].filter(Boolean).join(' ');
  const mods = rv.mods.map(m => '<option value="' + m.id + '"' + (m.id === mod.id ? ' selected' : '') + '>' + E(m.name) + '</option>').join('') + '<option value="__new">New module…</option>';
  return '<div class="ik-item' + (it.include ? '' : ' ik-off') + '" data-item="' + it.id + '"><div class="ik-row">' + cb + '' + (it.locked ? '<span class="ik-name ik-locked">' + E(it.name) + '</span>' : '<input class="ik-name" id="ik-n-' + it.id + '" value="' + E(it.name) + '" onchange="ikName(\'' + it.id + '\',this.value)" aria-label="Topic name" maxlength="120">') 
    + '<span class="ik-badge ' + b[1] + '">' + b[0] + '</span></div>' + (info ? '<div class="small ik-info">' + info + '</div>' : '') + moreSources
    + '<div class="ik-ctl"><button class="btn-ghost btn-small" onclick="ikUp(\'' + it.id + '\')" aria-label="Move ' + E(it.name) + ' up"' + (mi === 0 && ii === 0 ? ' disabled' : '') + '>▲</button><button class="btn-ghost btn-small" onclick="ikDown(\'' + it.id + '\')" aria-label="Move ' + E(it.name) + ' down">▼</button>'
    + '<select class="ik-mv" onchange="ikMoveTo(\'' + it.id + '\',this.value)" aria-label="Module for ' + E(it.name) + '">' + mods + '</select>' + daysHTML(it) + (it.locked ? '' : '<button class="xbtn" onclick="ikRemove(\'' + it.id + '\')" aria-label="Remove ' + E(it.name) + '">×</button>') + '</div></div>';
}
/* aside: a line of a pasted sheet that is not a topic (dates, rules, "not on the test") */
const isOptional = i => !i.include && (i.origin === 'prereq' || !!i.skippedWhy || !!i.aside);
function optionalHTML(rv) {
  const rows = rv.all.filter(i => i.status === 'ok' && isOptional(i) && !i.aside); if (!rows.length) return '';
  const pre = rows.filter(i => i.origin === 'prereq'), skip = rows.filter(i => i.origin !== 'prereq');
  const row = i => '<label class="ik-opt" data-item="' + i.id + '"><input type="checkbox" class="ik-cb" onclick="ikToggle(\'' + i.id + '\')" aria-label="Add ' + E(i.name) + '"> <span><b>' + E(i.name) + '</b><br><span class="small">' + E(i.skippedWhy || i.note) + '</span></span></label>';
  return '<div class="ik-box ik-sugg"><h2 class="ik-h">' + (pre.length ? 'Optional prerequisites StudyMeadow suggests' : 'Left out because of your goal') + '</h2><div class="small">Tick any you want. They are placed in the right spot in your plan.</div>' + pre.map(row).join('') + (skip.length ? (pre.length ? '<div class="small mt"><b>Left out because of your goal</b></div>' : '') + skip.map(row).join('') : '') + '</div>';
}
const asides = rv => rv.all.filter(i => i.status === 'ok' && i.aside && isOptional(i));
function asideHTML(rv) {
  return asides(rv).map(i => '<label class="ik-opt ik-aside" data-item="' + i.id + '"><input type="checkbox" class="ik-cb" onclick="ikToggle(\'' + i.id + '\')" aria-label="Add ' + E(i.name) + '"> <span><b>' + E(i.name) + '</b><br><span class="small">' + E(i.note) + '</span></span></label>').join('');
}
function attentionHTML(rv) {
  const rows = rv.all.filter(i => i.status === 'broad' || i.status === 'unclear' || i.status === 'resource'); if (!rows.length) return '';
  return '<div class="ik-box ik-attn"><h2 class="ik-h">Needs your decision</h2>' + rows.map(it => {
    if (it.status === 'resource') return '<div class="ik-item"><div class="ik-row"><b>“' + E(it.orig || it.name) + '”</b><span class="ik-badge b-res">Looks like a title</span></div><div class="small ik-info">' + E(it.note) + ' It is saved with your plan’s materials and is <b>not</b> scheduled.</div><div class="ik-ctl"><button class="btn-ghost btn-small" onclick="ikKeep(\'' + it.id + '\')">Schedule it as a topic anyway</button><button class="xbtn" onclick="ikRemove(\'' + it.id + '\')" aria-label="Remove">×</button></div></div>';
    const opts = (it.options || []).map(o => '<label class="ik-opt"><input type="checkbox" ' + (o.pick ? 'checked' : '') + ' onclick="ikPick(\'' + it.id + '\',\'' + o.id + '\')"> <span><b>' + E(o.name) + '</b><br><span class="small">' + E(o.why) + '</span></span></label>').join('');
    const any = (it.options || []).some(o => o.pick);
    if (it.status === 'broad') return '<div class="ik-item"><div class="ik-row"><b>“' + E(it.orig) + '”</b><span class="ik-badge b-interp">Too broad</span></div><div class="small ik-info">' + E(it.note) + '</div>' + opts + '<div class="ik-ctl"><button class="btn btn-small" onclick="ikUseOptions(\'' + it.id + '\')"' + (any ? '' : ' disabled') + '>Use the ticked topics</button><button class="btn-ghost btn-small" onclick="ikKeep(\'' + it.id + '\')">Keep “' + E(it.orig) + '” as written</button><button class="xbtn" onclick="ikRemove(\'' + it.id + '\')" aria-label="Remove">×</button></div></div>';
    return '<div class="ik-item"><div class="ik-row"><b>“' + E(it.orig) + '”</b><span class="ik-badge b-res">Unclear</span></div><div class="small ik-info">' + E(it.note) + ' It is <b>not</b> scheduled until you decide.</div>' + opts + '<div class="ik-ctl">' + ((it.options || []).length ? '<button class="btn btn-small" onclick="ikAccept(\'' + it.id + '\')">Use the suggestion</button>' : '') + '<button class="btn-ghost btn-small" onclick="ikKeep(\'' + it.id + '\')">Keep it as written</button><button class="xbtn" onclick="ikRemove(\'' + it.id + '\')" aria-label="Remove">×</button></div></div>';
  }).join('') + '</div>';
}
function duplicateSelection(inc) {
  const seen = new Set(inc.filter(i => i.locked).map(i => i.name.toLowerCase()));
  for (const item of inc) {
    const key = item.name.toLowerCase();
    if (!item.locked && seen.has(key)) return true;
    seen.add(key);
  }
  return false;
}

/* only the start of the file was read, or part of it was unclear */
const partly = s => !!s.warning || (s.lines || []).length >= MAX_LINES || /first [0-9]+ of [0-9]+/.test(s.msg || '');
// Schedule a disposable copy without mutating the plan or importing attachments.
function previewCoverage(rv, inc) {
  const previous = rv.edit && state.subjects.find(s => s.id === draft.id);
  const topics = inc.map(i => i.name); rv.planNote = '';
  if (duplicateSelection(inc))
    return '<div class="notice" role="alert">Two selected topics have the same name. Rename one or deselect a repeat.</div>';
  if (root.flag('studyDays') && (draft.offDays || []).length >= 7)
    return '<div class="notice" role="alert">Choose at least one study day to preview your schedule.</div>';
  const s = { id: previous ? previous.id : 'preview', name: rv.name, topics, cards: [],
    course: (draft.ik.course || '').trim().slice(0, 60),
    subjectArea: (draft.ik.subject || '').trim().slice(0, 60),
    schedule: previous ? JSON.parse(JSON.stringify(previous.schedule || {})) : {},
    topicMeta: previous ? JSON.parse(JSON.stringify(previous.topicMeta || {})) : {} };
  for (const key of ['mode','endDate','difficulty','scheduleGoal','learnBalance','vocabBalance','reviewAmount','topicsPerDay','autoFill','offDays','dayMins'])
    s[key] = draft[key];
  if (!rv.edit && !inSetup(rv)) goalTweaks(rv).forEach(t => { s[t.k] = t.v; });
  root.applyTopicDays(s, pickedTopicDays(inc));
  if (inSetup(rv)) root.applyLevels(s, levelsOf(inc));
  root.generateSchedule(s); rv.planNote = root.planNote(s); rv.planMin = Object.values(s.schedule).flat().reduce((n, a) => n + (root.blockMin(a) || 0), 0);
  return coverageHTML(s, rv);
}

function coverageHTML(s, rv) {
  const topics = s.topics || [];
  const c = I.compareSchedule(topics, s.schedule, s.endDate, t => root.topicDone(s, t), root.todayISO());
  const count = topics.length;
  const inTime = c.planned.length + c.completed.length;
  const missing = topics.filter(t => !root.hasPractice(s, t));
  const list = (label, names) => names.length
    ? '<details class="more"><summary>' + E(label) + ' (' + names.length + ')</summary><ul>' +
      names.map(t => '<li>' + E(t) + '</li>').join('') + '</ul></details>' : '';
  const unresolved = rv ? rv.all.filter(i => ['unclear','broad'].includes(i.status)).length : 0;
  const excluded = rv ? rv.all.filter(i => i.status === 'ok' && !i.include && i.origin !== 'prereq').length : 0;
  const suggested = rv ? rv.all.filter(i => i.origin === 'prereq' && !i.include).length : 0;
  const headline = s.endDate ? inTime + ' of ' + count + ' selected topics complete or scheduled by ' + E(root.shortDate(s.endDate))
    : inTime + ' of ' + count + ' selected topics complete or scheduled';
  // Flag easyStart: on a plan with nothing wrong, one plain line says so instead of a box of counts.
  if (!rv && root.flag('easyStart') && count && inTime === count && !missing.length && !c.late.length && !c.missed.length && !c.unplaced.length)
    return '<p class="small ik-coverage ik-allset">' + (c.completed.length === count ? 'All ' + count + ' topics are done.'
      : (count === 1 ? 'Your topic is' : 'All ' + count + ' topics are') + ' on your schedule' + (s.endDate ? ' by ' + E(root.shortDate(s.endDate)) : '') + '.') + '</p>';
  return '<section class="card ik-coverage" aria-label="Schedule coverage" style="overflow-wrap:anywhere;margin-bottom:12px">' +
    (rv ? '<div class="small ik-preview-label">Schedule preview</div>' : '') + '<b>' + headline + '</b><div class="small">' + c.completed.length + ' complete &middot; ' +
    c.planned.length + (s.endDate ? ' within deadline' : ' planned') + ' &middot; ' +
    c.late.length + ' late &middot; ' + c.missed.length + ' missed &middot; ' + c.unplaced.length + ' unplaced</div>' +
    (rv ? '<div class="small">' + unresolved + ' pending review &middot; ' + excluded + ' excluded &middot; ' + suggested + ' optional prerequisites</div>' : '') +
    (rv && rv.planNote && !calm() ? '<p class="ik-picknote">' + E(rv.planNote) + '</p>' : '') +
    (rv && rv.srcs.length ? '<p>Check the topics against your materials. Headings and text can be missed.</p>' : '') +
    (c.late.length || c.missed.length || c.unplaced.length ? '<p>Prioritize topics, allow more study days or split the plan. Check the estimated workload before deciding.</p>' : '') +
    list('After the deadline', c.late) + list('Missed work to reschedule', c.missed) + list('No scheduled activities', c.unplaced) +
    '<div class="small mt">' + (count - missing.length) + ' with practice &middot; ' + c.videos + ' with a saved video</div>' +
    list('No built-in practice', missing) + '</section>';
}

/* ---- Simpler review (flag calmReview): one line per topic, controls behind Edit, long plans folded by module, everything optional below the topics ---- */
const calm = () => !!(root.flag && root.flag('calmReview'));
const folds = new Map(); // topic id or module name -> open, in memory only. Module ids change when the list is regrouped, names do not.
const fk = (m, part) => 'm:' + m.name + '|' + (part || '');
document.addEventListener('toggle', e => { const el = e.target; if (el.isConnected && el.dataset && el.dataset.ikfold) folds.set(el.dataset.ikfold, el.open); }, true);
function ikEdit(id) { folds.set(id, !folds.get(id)); repaint(); const b = document.getElementById('ik-e-' + id); if (b) b.focus(); }
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
/* "Did you mean ...?" (flag spellHint): asks about a typed name nothing recognised. Never renames by itself and never blocks Build. */
function spellCheck(it, ctx) {
  delete it.spell; if (it.origin !== 'typed' || it.locked || it.status !== 'ok' || !it.include || (it.nodeIds || []).length) return;
  const s = I.suggestSpelling(it.name, { kind: ctx.kind }); if (s) it.spell = s;
}
function spellHTML(it) {
  if (!it.spell || !it.include) return ''; const good = E(it.spell.name);
  return '<div class="ik-spell ik-info"><span>Did you mean <b>' + good + '</b>?</span><span class="ik-spell-b"><button type="button" class="btn btn-small" onclick="ikSpell(\'' + it.id + '\',\'1\')" aria-label="Use ' + good + '">Use it</button><button type="button" class="btn-ghost btn-small" onclick="ikSpell(\'' + it.id + '\')" aria-label="Keep ' + E(it.name) + '">Keep mine</button></span></div>';
}
function ikSpell(id, use) {
  const it = find(id), rv = R(); if (!it || !it.spell) return; const s = it.spell, same = use && rv.all.find(x => x !== it && x.status === 'ok' && x.name.toLowerCase() === s.name.toLowerCase()); delete it.spell;
  if (it.orig) nameRemember(it.orig, use ? { k: 'accept', name: s.name, nodeIds: s.nodeIds } : { k: 'keep', name: it.name });
  if (same) { /* already listed: one topic is enough */ same.include = true; same.skippedWhy = ''; same.auto = ''; rv.all = rv.all.filter(x => x !== it); rv.items = rv.all; rv.mods.forEach(m => { m.items = m.items.filter(x => x !== id); }); delete rv.map[id]; toast('“' + s.name + '” is already in your list.'); }
  else if (use) { it.name = s.name; it.nodeIds = s.nodeIds; it.conf = 'high'; it.note = 'You wrote “' + it.orig + '”.'; const box = document.getElementById('ik-n-' + id); if (box) box.value = s.name; /* a redraw keeps what is in the box */ }
  touch(); const b = document.getElementById('ik-e-' + (same ? same.id : id)); if (b) b.focus();
}
function calmItem(rv, it, mi, ii, mod) {
  const open = !!folds.get(it.id), b = BADGE[it.origin] || BADGE.typed, name = E(it.name);
  const cb = it.locked ? '' : '<input type="checkbox" class="ik-cb" ' + (it.include ? 'checked' : '') + ' onclick="ikToggle(\'' + it.id + '\')" aria-label="Include ' + name + '">';
  const note = it.skippedWhy || it.note, found = (it.from || []).filter(f => f.quote).slice(0, 3).map(f => '“' + E(f.quote.slice(0, 100)) + '” in ' + E(String(f.src).slice(0, 40))).join('; ');
  const mods = rv.mods.map(m => '<option value="' + m.id + '"' + (m.id === mod.id ? ' selected' : '') + '>' + E(m.name) + '</option>').join('') + '<option value="__new">New module…</option>';
  return '<div class="ik-item' + (it.include ? '' : ' ik-off') + '" data-item="' + it.id + '"><div class="ik-row">' + cb
    + (it.locked ? '<span class="ik-name ik-locked">' + name + '</span>' : '<input class="ik-name" id="ik-n-' + it.id + '" value="' + name + '" onchange="ikName(\'' + it.id + '\',this.value)" aria-label="Topic name" maxlength="120">')
    + (daysOn() && it.days > 1 ? '<span class="ik-badge b-mat">' + it.days + ' days</span>' : '') + (['material', 'suggested', 'catalog'].includes(it.origin) ? '' : '<span class="ik-badge ' + b[1] + '">' + b[0] + '</span>')
    + '<button type="button" class="btn-ghost btn-small ik-edit" id="ik-e-' + it.id + '" aria-expanded="' + open + '" aria-label="' + (open ? 'Done editing ' : 'Edit ') + name + '" onclick="ikEdit(\'' + it.id + '\')">' + (open ? 'Done' : 'Edit') + '</button></div>'
    + (note ? '<div class="small ik-info">' + E(note) + '</div>' : '') + spellHTML(it)
    + (open ? (it.origin === 'suggested' ? '<div class="small ik-info">Suggested by AI.</div>' : '') + (found ? '<div class="small ik-info">' + (it.origin === 'material' ? 'From your material. ' : '') + 'Found: ' + found + '</div>' : '') + '<div class="ik-ctl"><button class="btn-ghost btn-small" onclick="ikUp(\'' + it.id + '\')" aria-label="Move ' + name + ' up"' + (mi === 0 && ii === 0 ? ' disabled' : '') + '>▲</button><button class="btn-ghost btn-small" onclick="ikDown(\'' + it.id + '\')" aria-label="Move ' + name + ' down">▼</button><select class="ik-mv" onchange="ikMoveTo(\'' + it.id + '\',this.value)" aria-label="Module for ' + name + '">' + mods + '</select>' + daysHTML(it)
      + (it.locked ? '' : '<button class="btn-ghost btn-small ik-rm" onclick="ikRemove(\'' + it.id + '\')" aria-label="Remove ' + name + '">Remove</button>') + '</div>' : '') + '</div>';
}
function destination(d, inc) {
  const a = d.apart;
  return a && root.flag('aiPlans') && !a.renamed && d.name === a.to && a.to === a.from + ' (Premium)' && !inc.some(i => i.premium) ? a.from : d.name;
}
function separateNotice(inc) {
  if (!draft.apart || !root.flag('aiPlans')) return '';
  const name = destination(draft, inc), from = draft.apart.from;
  return '<p class="ik-apart">These topics will go into a separate plan ' + (name === from ? 'also ' : '') + 'called <b>“' + E(name) + '”</b>. Your original plan “' + E(from) + '” stays as it is.</p>';
}
function directionHTML(x) {
  return '<div class="ik-goalbox"><div class="small">' + (x.g.text ? 'Your goal: “' + E(x.g.text.slice(0, 220)) + '”' : 'You did not write a goal, so StudyMeadow keeps your topics and only offers prerequisites.') + '</div><div class="ik-dirs" role="group" aria-label="Learning direction">' + x.dirBtn('foundations', 'Build up from the foundations') + x.dirBtn('standard', 'Just my topics') + x.dirBtn('targeted', 'Skip what I know') + x.dirBtn('advanced', 'Advanced, skip the basics') + '</div><div class="small mt"><b>' + E(dirName(x.g.direction)) + '.</b> ' + E(x.g.reasons.join(' ')) + '</div>'
    + (x.tweaks.length ? '<div class="small">Also: ' + x.tweaks.map(t => E(TWEAK_NAME[t.k][t.v] + ' (' + t.why + ')')).join('; ') + '.</div>' : '') + (x.g.direction !== 'foundations' && x.g.direction !== 'advanced' && x.sugg ? '<div class="flex mt"><button class="btn-ghost btn-small" onclick="ikMore()">Show more foundations</button></div>' : '') + '</div>';
}
const failedHTML = rv => (rv.failed ? '<div class="notice" role="alert">' + rv.failed + (rv.failed === 1 ? ' file or link' : ' files or links') + ' could not be read, so ' + (rv.failed === 1 ? 'its' : 'their') + ' topics are not here.' + rv.srcs.filter(s => s.status !== 'ok').map(s => '<br>' + E(s.name) + ' — not read: ' + E(s.msg)).join('') + '</div>' : '');
const orderHTML = warns => (warns.length ? '<div class="notice" role="alert"><b>Order check:</b> ' + warns.slice(0, 4).map(w => '“' + E(w.topic) + '” comes before “' + E(w.needs) + '”, which it builds on').join('; ') + '. <button class="btn-ghost btn-small" onclick="ikFixOrder()">Fix the order</button></div>' : '');
const errHTML = () => '<div id="planErr" class="err" role="alert">' + E((typeof draft !== 'undefined' && draft && draft.err) || '') + '</div>';
function calmHTML(rv, inc, mods, warns, x) {
  const rows = m => m.items.map(id => rv.map[id]).filter(i => i && i.status === 'ok' && !isOptional(i)), total = mods.reduce((n, m) => n + rows(m).length, 0);
  const modHTML = mods.map((m, mi) => {
    const items = rows(m), off = items.filter(i => !i.include).length, open = folds.has(fk(m)) ? folds.get(fk(m)) : total <= 12 || mi === 0 || !items.length || items.some(i => i.spell && i.include), editing = folds.has(fk(m, 'edit')) ? folds.get(fk(m, 'edit')) : !items.length;
    return '<details class="ik-mod card ik-cmod" data-ikfold="' + E(fk(m)) + '"' + (open ? ' open' : '') + '><summary><span class="ik-ctitle"><b>' + E(m.name) + '</b><span class="small">' + plural(items.length - off, 'topic') + (off ? ' · ' + off + ' not selected' : '') + '</span><span class="small ik-peek">' + E(items.map(i => i.name).join(', ')) + '</span></span></summary>'
      + items.map((it, ii) => calmItem(rv, it, mi, ii, m)).join('')
      + '<details class="ik-medit" data-ikfold="' + E(fk(m, 'edit')) + '"' + (editing ? ' open' : '') + '><summary>Add a topic or edit this module</summary><div class="flex mt" style="gap:8px"><input id="ik-add-' + m.id + '" placeholder="Add a topic to this module" aria-label="Add a topic to ' + E(m.name) + '" style="flex:1;min-width:0"><button class="btn-ghost btn-small" onclick="ikAddTopic(\'' + m.id + '\')">Add</button></div>'
      + '<div class="ik-modh mt"><input class="ik-modname" id="ik-m-' + m.id + '" value="' + E(m.name) + '" onchange="ikModName(\'' + m.id + '\',this.value)" aria-label="Module name"><button class="btn-ghost btn-small" onclick="ikModUp(\'' + m.id + '\')" aria-label="Move module up"' + (mi === 0 ? ' disabled' : '') + '>▲</button><button class="btn-ghost btn-small" onclick="ikModDown(\'' + m.id + '\')" aria-label="Move module down"' + (mi === mods.length - 1 ? ' disabled' : '') + '>▼</button></div></details></details>';
  }).join('');
  const pending = coverageOn() && rv.all.some(i => i.status === 'unclear' || i.status === 'broad'), nMod = new Set(inc.map(i => (rv.mods.find(m => m.items.includes(i.id)) || {}).id)).size;
  const cover = coverageOn() ? previewCoverage(rv, inc) : '', alert = /^<div class="notice"/.test(cover), nOpt = rv.all.filter(i => i.status === 'ok' && isOptional(i) && !i.aside).length, nAside = asides(rv).length;
  const order = rv.order === 'stated' ? 'In the order your material gives.' : rv.order === 'numbers' ? 'In chapter order, lowest number first.' : '';
  const fold = (key, title, body) => body ? (root.planFlow?.() && !rv.edit ? foldStart(key, title) : '<details class="p4-fold" data-ikfold="fold:' + key + '"' + (folds.get('fold:' + key) ? ' open' : '') + '><summary>' + title + '</summary>') + body + '</details>' : '';
  const x2 = directionHTML(x);
  return '<div class="ik-calm"><h1>Review your topics</h1>' + separateNotice(inc) + '<p class="ik-lead">' + (rv.edit ? 'Nothing is changed yet. Check the new topics, then update your plan.' : 'Nothing is scheduled yet. Untick anything you don’t need, then build your schedule.') + (order ? ' <span>' + order + '</span>' : '') + '</p>'
    + steerHTML(rv) + foundHTML(rv, inc) + (alert ? cover : '') + failedHTML(rv) + (rv.warnings || []).map(w => '<div class="notice">' + E(w) + '</div>').join('') + attentionHTML(rv)
    + orderHTML(warns)
    + modHTML + '<div class="flex mt" style="gap:8px;margin-bottom:16px"><button class="btn-ghost btn-small" onclick="ikNewModule()">+ New module</button></div>'
    + fold('aside', 'Not topics: dates, rules and notes (' + nAside + ')', asideHTML(rv))
    + fold('optional', (rv.all.some(i => i.origin === 'prereq' && isOptional(i)) ? (steerOn() && rv.all.some(i => ['scope', 'exam', 'behind'].includes(i.auto) && !i.include) ? 'Left out because of your goal, and optional prerequisites' : 'Optional prerequisites') : 'Left out because of your goal') + ' (' + nOpt + ')', nOpt ? optionalHTML(rv) : '')
    + fold('preview', 'Schedule preview', alert ? '' : cover) + fold('files', 'Compare with your files', (rv.edit ? '' : comparisonHTML(inc.length)) + x.srcs) + fold('direction', 'Learning direction', x2)
    + (pending ? '<p class="notice">Resolve or remove the topics under Needs your decision before building.</p>' : '') + errHTML()
    + (rv.planNote ? '<div class="notice ik-picknote" role="note">' + E(rv.planNote) + '</div>' : '') /* too much work, a raised pace: seen before the plan is built */
    + '<div class="card ik-foot"><div><b>' + plural(inc.length, 'topic') + '</b> in ' + plural(nMod, 'module') + ' selected.</div><div class="flex mt" style="gap:8px;flex-wrap:wrap"><button class="btn" id="ik-build" onclick="ikBuild()"' + (inc.length && !pending ? '' : ' disabled') + '>' + (rv.edit ? 'Update my plan' : 'Build my schedule') + '</button><button class="btn-ghost" onclick="ikBack()">‹ Back to plan details</button><button class="btn-ghost" onclick="ikCancel()">Cancel</button></div>' + gapsHTML(rv) + '</div></div>';
}

/* ---- Topics first (flag autoDays): the review is one flat list of topics; the test date, study days and options come on the next step, and only then are topics put on days ---- */
const flatOn = () => !!root.flag('autoDays');
const inSetup = rv => flatOn() && !rv.edit && rv.step === 'setup';
/* Module names that only count weeks or days say nothing about a topic, so they are never kept. Other names stay as hidden topic data: video search uses them. */
const CALENDAR_NAME = /^(?:week|wk|day|session|lecture|meeting|month|module|unit|part)s?(?:[\s.#:-]*(?:\d+(?:\.\d+)*|[ivx]+(?!-[a-z])|one|two|three|four|five|six|seven|eight|nine|ten)\b(?:\s*(?:[-–—&,]|and\b|to\b)\s*\d+\b)*[\s:.–—-]*|[\s:.–—-]*$)/i; // "Unit conversions" stays whole, and so does every "Class …": it is often part of the subject (Class I drugs)
const PLAIN_MODS = new Set(['your topics', 'from your material', 'prerequisites', 'suggested topics', 'apply it', 'new module']);
function unitName(name) { let n = String(name || '').replace(/ \(continued\)$/, '').trim(); for (let was = null; n !== was;) { was = n; n = n.replace(CALENDAR_NAME, '').trim(); } /* "Week 1: Day 2" */ return n && !PLAIN_MODS.has(n.toLowerCase()) ? n.slice(0, 60) : ''; }
function flatten(rv) {
  if (rv.mods.length === 1 && rv.mods[0].flat) return;
  rv.mods.forEach(m => { if (!m.flat) m.items.forEach(id => { const it = rv.map[id]; if (it) it.unit = unitName(m.name); }); });
  rv.mods = [{ id: 'm' + (++IK.seq), name: 'Your topics', flat: true, items: rv.mods.flatMap(m => m.items) }];
}
function flatItem(rv, it, ii, last) {
  const open = !!folds.get(it.id), b = BADGE[it.origin] || BADGE.typed, name = E(it.name), note = it.skippedWhy || it.note;
  const found = (it.from || []).filter(f => f.quote).slice(0, 3).map(f => '“' + E(f.quote.slice(0, 100)) + '” in ' + E(String(f.src).slice(0, 40))).join('; ');
  return '<div class="ik-item' + (it.include ? '' : ' ik-off') + '" data-item="' + it.id + '"><div class="ik-row">'
    + (it.locked ? '' : '<input type="checkbox" class="ik-cb" ' + (it.include ? 'checked' : '') + ' onclick="ikToggle(\'' + it.id + '\')" aria-label="Include ' + name + '">')
    + (it.locked ? '<span class="ik-name ik-locked">' + name + '</span>' : '<input class="ik-name" id="ik-n-' + it.id + '" value="' + name + '" onchange="ikName(\'' + it.id + '\',this.value)" aria-label="Topic name" maxlength="120">')
    + (['material', 'typed', 'suggested', 'catalog'].includes(it.origin) ? '' : '<span class="ik-badge ' + b[1] + '">' + b[0] + '</span>')
    + '<button type="button" class="btn-ghost btn-small ik-edit" id="ik-e-' + it.id + '" aria-expanded="' + open + '" aria-label="' + (open ? 'Done editing ' : 'Edit ') + name + '" onclick="ikEdit(\'' + it.id + '\')">' + (open ? 'Done' : 'Edit') + '</button></div>'
    + (note ? '<div class="small ik-info">' + E(note) + '</div>' : '') + spellHTML(it)
    + (open ? (it.origin === 'suggested' ? '<div class="small ik-info">Suggested by AI.</div>' : '') + (found ? '<div class="small ik-info">' + (it.origin === 'material' ? 'From your material. ' : '') + 'Found: ' + found + '</div>' : '')
      + '<div class="ik-ctl"><button class="btn-ghost btn-small" onclick="ikUp(\'' + it.id + '\')" aria-label="Move ' + name + ' up"' + (ii === 0 ? ' disabled' : '') + '>▲</button><button class="btn-ghost btn-small" onclick="ikDown(\'' + it.id + '\')" aria-label="Move ' + name + ' down"' + (last ? ' disabled' : '') + '>▼</button>'
      + (it.locked ? '' : '<button class="btn-ghost btn-small ik-rm" onclick="ikRemove(\'' + it.id + '\')" aria-label="Remove ' + name + '">Remove</button>') + '</div>' : '') + '</div>';
}
function flatHTML(rv, inc, warns, x) {
  const m = rv.mods[0], rows = m.items.map(id => rv.map[id]).filter(i => i && i.status === 'ok' && !isOptional(i));
  const pending = coverageOn() && rv.all.some(i => i.status === 'unclear' || i.status === 'broad'), nOpt = rv.all.filter(i => i.status === 'ok' && isOptional(i) && !i.aside).length, nAside = asides(rv).length;
  const order = rv.order === 'stated' ? 'In the order your material gives.' : rv.order === 'numbers' ? 'In chapter order, lowest number first.' : '';
  const fold = (key, title, body) => body ? foldStart(key, title) + body + '</details>' : '';
  /* a plan that exists already has its days, so too much work is still said before it changes */
  let note = '', alert = '';
  if (rv.edit) { const cover = previewCoverage(rv, inc); alert = /^<div class="notice"/.test(cover) ? cover : ''; note = rv.planNote ? '<div class="notice ik-picknote" role="note">' + E(rv.planNote) + '</div>' : ''; }
  else if (duplicateSelection(inc)) alert = '<div class="notice" role="alert">Two selected topics have the same name. Rename one or deselect a repeat.</div>';
  return '<div class="ik-calm ik-flat">' + (rv.edit ? '' : '<div class="p4-bar"><button class="btn-ghost btn-small tf-back" onclick="ikBack()">&lsaquo; Back</button><span>Step 2 of 3</span></div>') + '<h1>Review your topics</h1>' + separateNotice(inc)
    + '<p class="ik-lead">' + (rv.edit ? 'Nothing is changed yet. Check the new topics, then update your plan.' : 'Keep the topics you need. You choose your study days next.') + (order ? ' <span>' + order + '</span>' : '') + '</p>'
    + examHTML(rv) + steerHTML(rv) + (rv.behindMiss ? '<div class="notice" role="note">' + E(rv.behindMiss) + '</div>' : '') + (rv.edit ? foundHTML(rv, inc) : emptyHTML(rv, inc)) + alert + failedHTML(rv) + (rv.warnings || []).map(w => '<div class="notice">' + E(w) + '</div>').join('') + attentionHTML(rv) + orderHTML(warns)
    + '<section class="ik-mod card" aria-label="Topics"><div class="ik-fhead"><b>Topics</b><span class="small">' + inc.length + ' selected</span></div>' + rows.map((it, ii) => flatItem(rv, it, ii, ii === rows.length - 1)).join('')
    + '<div class="flex mt ik-fadd"><input id="ik-add-' + m.id + '" placeholder="Add a topic" aria-label="Add a topic"><button class="btn-ghost btn-small" onclick="ikAddTopic(\'' + m.id + '\')">Add</button></div></section>'
    + fold('aside', 'Not topics: dates, rules and notes (' + nAside + ')', asideHTML(rv))
    + fold('optional', (rv.all.some(i => i.origin === 'prereq' && isOptional(i)) ? (steerOn() && rv.all.some(i => ['scope', 'exam', 'behind'].includes(i.auto) && !i.include) ? 'Left out because of your goal, and optional prerequisites' : 'Optional prerequisites') : 'Left out because of your goal') + ' (' + nOpt + ')', nOpt ? optionalHTML(rv) : '')
    + fold('files', 'Compare with your files', (rv.edit ? '' : comparisonHTML(inc.length, true)) + x.srcs) + fold('direction', 'Learning direction', directionHTML(x))
    + (pending ? '<p class="notice">Resolve or remove the topics under Needs your decision before you go on.</p>' : '') + errHTML() + note
    + '<div class="card ik-foot"><div><b>' + plural(inc.length, 'topic') + '</b> selected.</div><div class="flex mt" style="gap:8px;flex-wrap:wrap">'
    + (rv.edit ? '<button class="btn" id="ik-build" onclick="ikBuild()"' : '<button class="btn" id="ik-next" onclick="ikNext()"') + (inc.length && !pending ? '' : ' disabled') + '>' + (rv.edit ? 'Update my plan' : 'Next: set up your schedule') + '</button>'
    + (rv.edit ? '<button class="btn-ghost" onclick="ikBack()">‹ Back to plan details</button>' : '') + '<button class="btn-ghost" onclick="ikCancel()">Cancel</button></div>' + gapsHTML(rv) + '</div></div>';
}
/* A first guess of how hard each topic is, only from what the catalog knows: its course level against the middle of this plan, or a name that joins several known topics. The student sees it and can change it. */
function guessLevels(inc) {
  const lv = i => Math.max(0, ...(i.nodeIds || []).map(n => (I.BY[n] && I.BY[n].lv) || 0)), known = inc.map(lv).filter(Boolean).sort((a, b) => a - b), mid = known.length ? (known[(known.length - 1) >> 1] + known[known.length >> 1]) / 2 : 0;
  inc.forEach(i => { const l = lv(i), joined = (i.nodeIds || []).length > 1 && /,|&|\/|\band\b/i.test(i.name); i.guess = joined || (l && l - mid >= 1) ? 'Hard' : l && mid - l >= 1 ? 'Easy' : 'Moderate'; const own = draft.levelPick; if (!i.level && own && Object.prototype.hasOwnProperty.call(own, i.name)) i.level = own[i.name]; /* chosen before going back to step 1 */ });
}
const levelOf = i => i.level || i.guess || 'Moderate';
function levelsOf(inc) { return Object.fromEntries(inc.map(i => [i.name, levelOf(i)])); }
function levelSum(inc) { const n = v => inc.filter(i => levelOf(i) === v).length, hard = n('Hard'), easy = n('Easy'); return [hard ? hard + ' hard' : '', easy ? easy + ' easy' : ''].filter(Boolean).join(', ') || 'all normal'; }
function ikLevel(id, v) { const it = find(id); if (!it) return; it.level = v; draft.levelPick = { ...draft.levelPick, [it.name]: v }; setupChanged(); }
function setupNoteHTML(rv, inc) {
  const cover = previewCoverage(rv, inc);
  if (/^<div class="notice"/.test(cover)) return cover;
  return '<div class="small"><b>' + plural(inc.length, 'topic') + '</b>, about ' + E(root.fmtMin(Math.round(rv.planMin / 15) * 15)) + ' of study in all.</div>' + (rv.planNote ? '<div class="notice ik-picknote">' + E(rv.planNote) + '</div>' : '');
}
/* Redraws only the note, so the field in use keeps its text and focus. */
function setupChanged() {
  const rv = R(), box = document.getElementById('ik-setnote'); if (!rv || !box || !inSetup(rv) || typeof draft === 'undefined' || !draft) return;
  persist(); const inc = included(rv), sum = document.getElementById('ik-lsum'); if (sum) sum.textContent = levelSum(inc);
  const h = setupNoteHTML(rv, inc); if (box.innerHTML !== h) box.innerHTML = h;
}
['change', 'click'].forEach(n => document.addEventListener(n, e => { if (e.target.closest && e.target.closest('.ik-setup')) setTimeout(setupChanged); }));
function setupHTML(rv, inc) {
  const p = root.setupParts();
  const levels = inc.map(i => '<div class="topic-row"><span>' + E(i.name) + '</span><select class="days-sel" id="ik-l-' + i.id + '" onchange="ikLevel(\'' + i.id + '\',this.value)" aria-label="How hard is ' + E(i.name) + '">' + root.opts([['Easy', 'Easy'], ['Moderate', 'Normal'], ['Hard', 'Hard']], levelOf(i)) + '</select></div>').join('');
  return '<div class="ik-calm ik-setup"><div class="p4-bar"><button class="btn-ghost btn-small tf-back" onclick="ikSetupBack()">&lsaquo; Back</button><span>Step 3 of 3</span></div><h1>Set up your schedule</h1>'
    + '<p class="ik-lead">Your topics are split into days when you build the schedule. Longer and harder topics get more time.</p>' + separateNotice(inc) + dateFoundHTML(rv)
    + '<div class="card form">' + p.date + p.days + p.calendar + '</div>'
    + foldStart('levels', 'How hard is each topic? <span class="opt" id="ik-lsum">' + levelSum(inc) + '</span>') + '<div class="small">This is our first guess. Change any that feel different to you.</div>' + levels + '</details>'
    + foldStart('setmore', 'More options') + p.more + '</details>' + errHTML()
    + '<div class="card ik-foot"><div id="ik-setnote" role="status">' + setupNoteHTML(rv, inc) + '</div><div class="flex mt" style="gap:8px;flex-wrap:wrap"><button class="btn" id="ik-build" onclick="ikBuild()"' + (inc.length ? '' : ' disabled') + '>Build my schedule</button><button class="btn-ghost" onclick="ikCancel()">Cancel</button></div></div></div>';
}
function toStep(step) { const rv = R(); rv.step = step; draft.err = ''; persist(); repaint(); root.scrollTo(0, 0); const h = document.querySelector('#app h1'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
function ikNext() {
  const rv = R(), d = draft; if (!rv || !d) return; const inc = included(rv);
  if (oneOn() && rv.exam && !rv.exam.pick) { d.err = 'First pick what you are studying for, at the top.'; repaint(); const b = document.querySelector('.ik-exam'); if (b) { b.scrollIntoView({ block: 'center' }); b.querySelector('input').focus({ preventScroll: true }); } return; }
  if (!readyToBuild(rv, d, inc)) return;
  /* What the goal suggests is filled in here, so the student sees it and can change it. Going back and forth takes the earlier suggestion out first. */
  const past = (d.tw || []).map(t => ({ ...t, no: d[t.k] !== t.v })); past.forEach(t => { if (!t.no) d[t.k] = t.was || 'Balanced'; });
  d.tw = goalTweaks(rv).map(t => ({ ...t, no: past.some(p => p.k === t.k && p.v === t.v && p.no) })); /* no: the student changed it back, so it is not suggested again */
  d.tw.forEach(t => { if (!t.no) d[t.k] = t.v; }); d.autoFill = true;
  guessLevels(inc); toStep('setup');
}
function ikSetupBack() { if (R()) toStep(''); }

function reviewHTML() {
  const rv = IK.rv; if (!rv) return '<h1>Review topics</h1><div class="card">Nothing to review. <button class="btn-ghost btn-small" onclick="go(\'dashboard\')">Back</button></div>';
  if (flatOn()) { flatten(rv); if (inSetup(rv)) { const l = included(rv); if (l.length) return setupHTML(rv, l); } }
  const inc = included(rv); const mods = rv.mods.filter(m => m.custom || m.items.some(id => rv.map[id] && rv.map[id].status === 'ok' && !isOptional(rv.map[id])));
  const ntm = {}; inc.forEach(i => { ntm[i.name] = i.nodeIds || []; }); const own = new Set(inc.filter(i => i.seq != null).map(i => i.name));
  /* the file's own order is not a mistake, so only warn about topics the student added */
  const warns = I.prereqWarnings(inc.map(i => i.name), ntm).filter(w => !(own.has(w.topic) && own.has(w.needs)));
  const g = rv.goal; const tweaks = goalTweaks(rv); const sugg = rv.all.filter(i => i.auto === 'prereq').length;
  const dirBtn = (k, label) => '<button type="button" class="chip ik-dir' + (g.direction === k ? ' on' : '') + '" aria-pressed="' + (g.direction === k) + '" onclick="ikDirection(\'' + k + '\')">' + label + '</button>';
  const srcs = rv.srcs.length ? '<div class="small">' + rv.srcs.map(s => (s.status === 'ok' ? '✓ ' : '✗ ') + E(s.name) + (s.status === 'ok' ? ' (' + E(s.msg) + ')' : ' — not read: ' + E(s.msg))).join('<br>') + '</div>' : '';
  if (flatOn()) return flatHTML(rv, inc, warns, { g, tweaks, sugg, dirBtn, srcs });
  if (calm()) return calmHTML(rv, inc, mods, warns, { g, tweaks, sugg, dirBtn, srcs });
  const modHTML = mods.map((m, mi) => '<div class="ik-mod card"><div class="ik-modh"><input class="ik-modname" id="ik-m-' + m.id + '" value="' + E(m.name) + '" onchange="ikModName(\'' + m.id + '\',this.value)" aria-label="Module name"><button class="btn-ghost btn-small" onclick="ikModUp(\'' + m.id + '\')" aria-label="Move module up"' + (mi === 0 ? ' disabled' : '') + '>▲</button><button class="btn-ghost btn-small" onclick="ikModDown(\'' + m.id + '\')" aria-label="Move module down">▼</button></div>'
    + m.items.map(id => rv.map[id]).filter(i => i && i.status === 'ok' && !isOptional(i)).map((it, ii) => itemHTML(rv, it, mi, ii, m)).join('')
    + '<div class="flex mt" style="gap:8px"><input id="ik-add-' + m.id + '" placeholder="Add a topic to this module" aria-label="Add a topic to ' + E(m.name) + '" style="flex:1"><button class="btn-ghost btn-small" onclick="ikAddTopic(\'' + m.id + '\')">Add</button></div></div>').join('');
  const pending = coverageOn() && rv.all.some(i => i.status === 'unclear' || i.status === 'broad');
  const compact = root.planFlow?.() && !rv.edit;
  const nIn = inc.length, nMod = new Set(inc.map(i => (rv.mods.find(m => m.items.includes(i.id)) || {}).id)).size;
  return '<h1>Review your topics</h1>' + separateNotice(inc) + '<div class="small" style="margin:-4px 0 12px">' + (rv.edit ? 'Nothing is changed yet. Your existing topics and progress stay as they are; review the new topics below, then update your plan.' : 'Step 2 of 2. Nothing is scheduled yet. Edit, remove, add or reorder anything, then build your schedule.') + '</div>'
    + foundHTML(rv, inc) + (compact ? comparisonHTML(nIn) : '')
    + (coverageOn() ? previewCoverage(rv, inc) : '')
    + (rv.failed ? '<div class="notice" role="alert">' + rv.failed + ' file or link could not be read, so its topics are not here.' + (coverageOn() ? '' : ' Everything else is.') + '</div>' : '') + (rv.warnings || []).map(w => '<div class="notice">' + E(w) + '</div>').join('')
    + (compact ? foldStart('direction','Learning direction &amp; suggestions') : '')
    + '<div class="card ik-goalbox"><b>Learning direction</b>' + (g.text ? '<div class="small">Your goal: “' + E(g.text.slice(0, 220)) + '”</div>' : '<div class="small">You did not write a goal, so StudyMeadow keeps your topics and only offers prerequisites.</div>')
    + '<div class="ik-dirs" role="group" aria-label="Learning direction">' + dirBtn('foundations', 'Build up from the foundations') + dirBtn('standard', 'Just my topics') + dirBtn('targeted', 'Skip what I know') + dirBtn('advanced', 'Advanced, skip the basics') + '</div>'
    + '<div class="small mt"><b>' + E(dirName(g.direction)) + '.</b> ' + (g.reasons.length ? E(g.reasons.join(' ')) : '') + '</div>'
    + (tweaks.length ? '<div class="small">Also: ' + tweaks.map(t => E(TWEAK_NAME[t.k][t.v] + ' (' + t.why + ')')).join('; ') + '.</div>' : '')
    + (g.direction !== 'foundations' && g.direction !== 'advanced' && sugg ? '<div class="flex mt"><button class="btn-ghost btn-small" onclick="ikMore()">Show more foundations</button></div>' : '') + (compact ? '</div></details>' + srcs : srcs + '</div>')
    + attentionHTML(rv) + optionalHTML(rv) + (asides(rv).length ? '<details class="ik-box"' + (nIn ? '' : ' open') + '><summary>Not topics: dates, rules and notes (' + asides(rv).length + ')</summary>' + asideHTML(rv) + '</details>' : '')
    + (warns.length ? '<div class="notice" role="alert"><b>Order check:</b> ' + warns.slice(0, 4).map(w => '“' + E(w.topic) + '” comes before “' + E(w.needs) + '”, which it builds on').join('; ') + '. <button class="btn-ghost btn-small" onclick="ikFixOrder()">Fix the order</button></div>' : '')
    + modHTML + '<div class="flex mt" style="gap:8px"><button class="btn-ghost btn-small" onclick="ikNewModule()">+ New module</button></div>'
    + (pending ? '<p class="notice">Resolve or remove the topics under Needs your decision before building.</p>' : '')
    + '<div id="planErr" class="err" role="alert">' + E((typeof draft !== 'undefined' && draft && draft.err) || '') + '</div>'
    + '<div class="card ik-foot"><div><b>' + nIn + ' topic' + (nIn === 1 ? '' : 's') + '</b> in ' + nMod + ' module' + (nMod === 1 ? '' : 's') + (coverageOn() ? ' selected.' : ' will be scheduled.') + '</div><div class="flex mt" style="gap:8px;flex-wrap:wrap"><button class="btn" id="ik-build" onclick="ikBuild()"' + (nIn && !pending ? '' : ' disabled') + '>' + (rv.edit ? 'Update my plan' : 'Build my schedule') + '</button><button class="btn-ghost" onclick="ikBack()">‹ Back to plan details</button><button class="btn-ghost" onclick="ikCancel()">Cancel</button></div>' + gapsHTML(rv) + '</div>';
}

/* ---- review handlers ---- */
const R = () => IK.rv;
const find = id => R() && R().map[id];
const modOfItem = id => R().mods.find(m => m.items.includes(id));
const touch = () => { R().touched = true; persist(); repaint(); };
function ikName(id, v) { const it = find(id); if (!it || it.locked) return; const nv = String(v || '').replace(/\s+/g, ' ').trim().slice(0, 120); if (!nv) { repaint(); return; } if (nv === it.name) return;
  const wasTyped = it.origin === 'typed' || it.origin === 'interpreted', prevOrig = it.orig, ai = it.origin === 'suggested' || !!it.ai; if (ai) it.ai = 1; /* renamed twice: it still came from the AI */
  const r = I.interpretEntry(nv, { kind: R().ctx.kind, level: R().ctx.level, course: R().ctx.course, evidenceIds: new Map(R().all.flatMap(i => (i.nodeIds || []).map(n => [n, 'Another topic in your plan is about this.']))), hasMaterial: R().hasMaterial });
  if (!it.typed && prevOrig) it.typed = prevOrig; /* the name on the first screen, for its number of days */ it.name = nv; it.orig = nv; if (wasTyped && !it.remembered) nameRemember(prevOrig, { k: 'rename', name: nv }); it.remembered = false; if (it.origin === 'prereq' || it.origin === 'material' || it.origin === 'suggested' || it.origin === 'interpreted') { it.origin = 'typed'; it.auto = ''; } it.nodeIds = (r.status === 'ok' && r.nodeIds.length) ? r.nodeIds : ai && !I.tokens(nv).some(w => I.tokens(prevOrig || '').includes(w)) ? [] : (it.nodeIds || []); /* an AI topic renamed to something else keeps no practice of the old one */ it.note = ''; it.skippedWhy = ''; if (root.flag('spellHint')) spellCheck(it, R().ctx); touch(); }
function ikToggle(id) {
  const rv = R(); const it = find(id); if (!it) return; const wasOptional = isOptional(it), wasCut = it.auto === 'scope'; it.include = !it.include;
  if (it.hand) { it.hand = false; it.auto = it.auto0 || ''; it.skippedWhy = it.why0 || ''; } else { it.hand = true; if (/^(?:exam|behind)$/.test(it.auto)) { it.auto0 = it.auto; it.why0 = it.skippedWhy; } else { delete it.auto0; delete it.why0; } it.skippedWhy = ''; it.auto = ''; } /* hand: the student chose this, so no exam or goal changes it. A second click takes the choice back. */
  if (wasOptional && it.include && rv.steer && rv.steer.order && wasCut && !rv.touched && rv.keepTyped) rebuildMods(rv, true);
  else if (wasOptional && it.include) { if (!rv.touched && !(rv.hasMaterial && rv.keepTyped)) { rv.keepTyped = false; rebuildMods(rv, false); } else placeBeforeDependents(rv, it); }
  const active = coverageOn() && document.activeElement?.classList.contains('ik-cb');
  persist(); repaint();
  if (active) {
    const target = [...document.querySelectorAll('[data-item]')].find(row => row.dataset.item === id);
    target?.querySelector('.ik-cb')?.focus();
  }
}
/* after the student has arranged things by hand, a newly ticked prerequisite goes just before the first topic that needs it */
function placeBeforeDependents(rv, it) {
  const nid = it.nodeIds && it.nodeIds[0]; rv.mods.forEach(m => { m.items = m.items.filter(x => x !== it.id); }); let done = false;
  if (nid) for (const m of rv.mods) { const k = m.items.findIndex(x => { const o = rv.map[x]; return o && o.include && o.nodeIds && o.nodeIds.some(n => I.ancestors([n], 9).has(nid)); }); if (k >= 0) { m.items.splice(k, 0, it.id); done = true; break; } }
  if (!done) { const m = rv.mods[rv.mods.length - 1] || (rv.mods[0] = { id: 'm' + (++IK.seq), name: 'Your topics', items: [] }); m.items.push(it.id); }
}
function ikRemove(id) {
  const rv = R();
  if (find(id)?.locked) return;
  const rows = coverageOn() ? flat(rv).filter(i => i.status === 'ok' && !isOptional(i)) : [];
  const index = rows.findIndex(i => i.id === id);
  const next = rows[index + 1] || rows[index - 1];
  rv.all = rv.all.filter(i => i.id !== id);
  rv.mods.forEach(m => { m.items = m.items.filter(x => x !== id); });
  delete rv.map[id]; rv.items = rv.all; touch();
  if (index >= 0) {
    const target = document.getElementById('ik-n-' + next?.id) || document.querySelector('.ik-mod input');
    target?.focus();
  }
}
function swap(id, dir) { const m = modOfItem(id); if (!m) return; const vis = m.items.filter(x => rv_ok(x)); const i = vis.indexOf(id); const j = i + dir; if (j < 0 || j >= vis.length) { if (dir < 0) { const mi = R().mods.indexOf(m); if (mi > 0) { m.items = m.items.filter(x => x !== id); R().mods[mi - 1].items.push(id); } } else { const mi = R().mods.indexOf(m); if (mi < R().mods.length - 1) { m.items = m.items.filter(x => x !== id); R().mods[mi + 1].items.unshift(id); } } touch(); return; }
  const a = m.items.indexOf(vis[i]), b = m.items.indexOf(vis[j]); const t = m.items[a]; m.items[a] = m.items[b]; m.items[b] = t; touch(); }
const rv_ok = id => { const it = R().map[id]; return it && it.status === 'ok' && !isOptional(it); };
function ikUp(id) { swap(id, -1); } function ikDown(id) { swap(id, 1); }
function ikMoveTo(id, modId) { const rv = R(); if (modId === '__new') { const nm = { id: 'm' + (++IK.seq), name: 'New module', items: [], custom: true }; rv.mods.push(nm); modId = nm.id; } const from = modOfItem(id); const to = rv.mods.find(m => m.id === modId); if (!from || !to || from === to) { repaint(); return; } from.items = from.items.filter(x => x !== id); to.items.push(id); const it = find(id); it.modName = to.name; touch(); }
function ikModName(mid, v) { const m = R().mods.find(x => x.id === mid); const nv = String(v || '').replace(/\s+/g, ' ').trim().slice(0, 60); if (!m || !nv) { repaint(); return; } const was = ['', 'edit'].map(x => [x, folds.get(fk(m, x))]); m.name = nv; was.forEach(([x, v]) => { if (v !== undefined) folds.set(fk(m, x), v); }); m.items.forEach(id => { const it = R().map[id]; if (it) it.modName = nv; }); touch(); }
function ikModUp(mid) { const a = R().mods, i = a.findIndex(m => m.id === mid); if (i > 0) { const t = a[i]; a[i] = a[i - 1]; a[i - 1] = t; touch(); } }
function ikModDown(mid) { const a = R().mods, i = a.findIndex(m => m.id === mid); if (i >= 0 && i < a.length - 1) { const t = a[i]; a[i] = a[i + 1]; a[i + 1] = t; touch(); } }
function ikNewModule() { const rv = R(); rv.mods.push({ id: 'm' + (++IK.seq), name: 'New module', items: [], custom: true }); touch(); }
function ikAddTopic(mid) {
  const el = document.getElementById('ik-add-' + mid); if (!el || tooLong(el.value)) return; const list = I.parseList(el.value, {coverage: coverageOn()}); if (!list.length) { toast('Type a topic first.'); return; }
  const rv = R(); const m = rv.mods.find(x => x.id === mid); let n = 0;
  list.forEach(t => { if (rv.all.some(i => coverageOn() ? i.name.toLowerCase() === t.toLowerCase() : I.sameTopic(i.name, t))) return; const r = I.interpretEntry(t, { kind: rv.ctx.kind, level: rv.ctx.level, course: rv.ctx.course, evidenceIds: new Map(rv.all.flatMap(i => (i.nodeIds || []).map(n => [n, 'Another topic in your plan is about this.']))), hasMaterial: rv.hasMaterial });
    if (coverageOn()) { r.name = t; if (r.renamed) { r.renamed = false; r.note = ''; } }
    const it = { id: 'a' + uid(), name: r.name, orig: t, origin: r.renamed ? 'interpreted' : 'typed', status: r.status === 'ok' ? 'ok' : r.status, include: r.status === 'ok' || r.status === 'broad', nodeIds: r.nodeIds || [], note: r.note, options: r.options, conf: r.conf, from: [], modName: m.name };
    if (root.flag('spellHint')) spellCheck(it, rv.ctx);
    rv.all.push(it); rv.map[it.id] = it; if (it.status === 'ok') m.items.push(it.id); n++; });
  if (!n) toast('That topic is already in your list.'); el.value = ''; touch();
}
function ikEnter(id) { const m = id.match(/^ik-add-(.+)$/); if (m) return ikAddTopic(m[1]); if (id === 'ik-link') return ikAddLink(); }
function reapply(dir) { const rv = R(); const before = rv.all.filter(i => i.auto === 'prereq').length; rv.items = rv.all; I.applyDirection(rv, rv.goal, rv.ctx, dir, rv.depthExtra); rv.all = rv.items; if (rv.behind) { applyBehind(rv); rv.items = rv.all; } rv.map = {}; rv.all.forEach(i => { rv.map[i.id] = i; });
  /* new automatic items go into the module the graph assigns; existing ones stay where the student put them */
  const placed = new Set(rv.mods.flatMap(m => m.items)); rv.mods.forEach(m => { m.items = m.items.filter(id => rv.map[id]); });
  const fresh = rv.all.filter(i => !placed.has(i.id) && i.status === 'ok'); if (fresh.length) { if (!rv.touched) { rebuildMods(rv, rv.keepTyped); } else { fresh.forEach(it => { const nm = rv.all.some(i => i.seq != null) ? 'Prerequisites' : it.nodeIds && it.nodeIds[0] ? I.BY[it.nodeIds[0]].mod : 'Suggested topics'; let m = rv.mods.find(x => x.name === nm); if (!m) { m = { id: 'm' + (++IK.seq), name: nm, items: [] }; rv.mods.unshift(m); } m.items.unshift(it.id); }); } }
  else if (!rv.touched) rebuildMods(rv, rv.keepTyped);
  persist(); repaint(); }
function ikDirection(d) { const rv = R(); rv.depthExtra = 0; rv.keepTyped = false; if (!rv.touched) rv.keepTyped = false; reapply(d); }
function ikMore() { const rv = R(); rv.depthExtra = (rv.depthExtra || 0) + 1; reapply(rv.goal.direction); }
function ikFixOrder() { const rv = R(); const keepNames = new Map(); rv.mods.forEach(m => m.items.forEach(id => keepNames.set(id, m.name))); rv.all.forEach(i => { if (keepNames.has(i.id) && i.modName == null) i.modName = keepNames.get(i.id); }); const only = rv.all.filter(i => i.status === 'ok'); const mods = I.arrange(only, { keepOrder: false }); rv.mods = mods.map(m => ({ id: 'm' + (++IK.seq), name: m.name, items: m.items.map(i => i.id) })); rv.keepTyped = false; persist(); repaint(); }
function ikPick(id, oid) { const it = find(id); if (!it) return; const o = (it.options || []).find(x => x.id === oid); if (o) o.pick = !o.pick; persist(); repaint(); }
function ikUseOptions(id) { const rv = R(); const it = find(id); if (!it) return; const picks = (it.options || []).filter(o => o.pick); if (!picks.length) return; const m = modOfItem(id) || rv.mods[0];
  rv.all = rv.all.filter(x => x !== it); rv.mods.forEach(mm => { mm.items = mm.items.filter(x => x !== id); }); delete rv.map[id];
  const coverage = coverageOn();
  picks.forEach(o => {
    const n = I.BY[o.id];
    const existing = rv.all.find(x => x.status === 'ok' && (coverage
      ? x.name.toLowerCase() === n.name.toLowerCase()
      : x.nodeIds && x.nodeIds[0] === o.id));
    if (existing) {
      if (coverage && !existing.locked) {
        existing.include = true;
        existing.auto = ''; existing.skippedWhy = '';
        existing.origin = 'interpreted'; existing.note = o.why;
      }
      return;
    }
    const ni = { id: 'a' + uid(), name: n.name, orig: it.orig, origin: 'interpreted', status: 'ok', include: true, nodeIds: [o.id], note: 'You wrote “' + it.orig + '”. ' + o.why, conf: 'med', from: [] }; rv.all.push(ni); rv.map[ni.id] = ni; });
  rv.items = rv.all; rv.touched = false; rebuildMods(rv, rv.keepTyped && false); reapply(rv.goal.direction); }
function ikKeep(id) { const it = find(id); if (!it) return; if (it.origin === 'typed' && it.status !== 'resource' && it.orig) nameRemember(it.orig, { k: 'keep', name: it.name }); it.status = 'ok'; it.include = true; it.note = it.status === 'resource' ? '' : 'Kept as you wrote it.'; it.options = []; const rv = R(); if (!rv.mods.some(m => m.items.includes(id))) { let m = rv.mods.find(x => x.name === 'Your topics'); if (!m) { m = { id: 'm' + (++IK.seq), name: 'Your topics', items: [] }; rv.mods.push(m); } m.items.push(id); } touch(); }
function ikAccept(id) { const it = find(id); if (!it) return; const o = (it.options || [])[0]; if (!o) return ikKeep(id); const n = I.BY[o.id]; if (it.origin === 'typed' && it.orig) nameRemember(it.orig, { k: 'accept', name: n.name, nodeIds: [o.id] }); it.name = n.name; it.nodeIds = [o.id]; it.origin = 'interpreted'; ikKeep(id); it.note = 'You wrote “' + it.orig + '”. StudyMeadow read it as this.'; persist(); repaint(); }
function ikBack() { if (!R()) return; if (daysOn()) noteDays(R().all); if (R().edit && steerOn()) unsteer(draft, true); /* the plan can be saved from that screen without another review */ persist(); state.view = 'plan'; repaint(); }
function ikCancel() { IK.rv = null; clearSaved(draft); draft = null; root.go('dashboard'); }
/* Remembered names: how this student renamed, accepted or kept a typed topic. Stays on this device only (never in plans, backups or accounts, never sent). */
const NAMES_KEY = 'studyHallDemo_names', NAMES_MAX = 300;
const nkey = t => String(t || '').toLowerCase().replace(/\s+/g, ' ').replace(/[\s.,;:!?]+$/, '').trim();
/* On a shared computer the names stay in the tab, like the plans. */
const noteStore = () => typeof STORE !== 'undefined' && STORE === root.sessionStorage ? STORE : localStorage;
function namesGet() { try { const o = JSON.parse(noteStore().getItem(NAMES_KEY) || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } }
function nameRemember(orig, rec) { try { const k = nkey(orig); if (!k || k.length > 120) return; const o = namesGet(); delete o[k]; o[k] = rec; const ks = Object.keys(o); while (ks.length > NAMES_MAX) delete o[ks.shift()]; noteStore().setItem(NAMES_KEY, JSON.stringify(o)); } catch (e) { /* storage full or blocked: skip */ } }
function namesApply(items) {
  const o = namesGet(); if (!Object.keys(o).length) return;
  items.forEach(it => { if (it.origin !== 'typed' || it.locked || !['ok', 'broad', 'unclear'].includes(it.status)) return; const r = o[nkey(it.orig)]; if (!r || !r.name) return;
    let nodeIds = Array.isArray(r.nodeIds) ? r.nodeIds.filter(id => I.BY[id]) : [];
    if (!nodeIds.length && r.k === 'rename') { const x = I.interpretEntry(r.name, {}); if (x.status === 'ok') nodeIds = x.nodeIds; }
    it.name = String(r.name).slice(0, 120); it.nodeIds = nodeIds; it.status = 'ok'; it.include = true; it.options = []; it.conf = 'high'; it.remembered = true; delete it.spell;
    it.note = r.k === 'keep' ? 'You chose to keep this as written last time.' : 'You chose this name last time.'; });
}
function namesHTML() { const n = Object.keys(namesGet()).length; return '<div class="small" style="margin:8px 0">' + (n ? 'StudyMeadow remembers ' + n + ' topic name' + (n === 1 ? '' : 's') + ' you chose, on this device only.' : 'No topic names remembered yet. When you rename a topic or accept a suggestion, StudyMeadow remembers your choice on this device only.') + (n ? ' <button class="btn-ghost btn-small" onclick="ikForgetNames()">Forget them</button>' : '') + '</div>'; }
function ikForgetNames() { try { noteStore().removeItem(NAMES_KEY); } catch (e) {} if (root.render) root.render(); }
/* Opt-in, anonymous: names of topics typed by the student that StudyMeadow did not recognise. Never files, links, goals or accounts. */
const GAPS_KEY = 'studyHallDemo_shareGaps';
const gapNames = rv => rv.all.filter(i => i.include && i.status === 'ok' && i.origin === 'typed' && !i.locked && !(i.nodeIds && i.nodeIds.length)).map(i => i.name);
const gapsOn = () => { try { return localStorage.getItem(GAPS_KEY) === '1'; } catch (e) { return false; } };
function ikGaps() { try { localStorage.setItem(GAPS_KEY, gapsOn() ? '0' : '1'); } catch (e) {} }
/* The date of the test, when the text gives one. The student decides: nothing is set until they tap. */
/* the year is shown when it is not this year, or when the date stands next to one in another year */
const dayText = (iso, other) => new Date(iso + 'T12:00:00').toLocaleDateString(undefined, Object.assign({ weekday: 'short', month: 'short', day: 'numeric' }, yearly(iso, other)));
const yearly = (iso, other) => (iso.slice(0, 4) !== root.todayISO().slice(0, 4) || (other && other.slice(0, 4) !== iso.slice(0, 4)) ? { year: 'numeric' } : {});
const emptyHTML = (rv, inc) => rv.empty && !inc.length ? '<div class="notice ik-empty" role="alert">' + E(rv.empty) + '</div>' : '';
function dateFoundHTML(rv) {
  const d = (typeof draft !== 'undefined' && draft) || {}, on = rv.deadline && rv.deadline.date;
  return (on && on >= root.todayISO() && d.endDate !== on ? '<div class="notice ik-date"><b>Is your test on ' + E(dayText(on, d.endDate)) + '?</b> We found this date in your text.' + (d.endDate ? ' Your plan says ' + E(dayText(d.endDate, on)) + '.' : '') + ' <button class="btn-ghost btn-small" onclick="ikUseDate()">Use ' + E(new Date(on + 'T12:00:00').toLocaleDateString(undefined, Object.assign({ month: 'short', day: 'numeric' }, yearly(on, d.endDate)))) + '</button></div>' : '');
}
function foundHTML(rv, inc) { return emptyHTML(rv, inc) + dateFoundHTML(rv); }
function ikUseDate() { const rv = R(); if (!rv || !rv.deadline || typeof draft === 'undefined' || !draft) return; draft.endDate = rv.deadline.date; touch(); root.toast('Test date set to ' + dayText(rv.deadline.date) + '.'); const h = document.querySelector('#app h1'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
function gapsHTML(rv) {
  const n = gapNames(rv).length; if (!n || !linkBase()) return '';
  return '<label class="small ik-gaps" style="display:flex;gap:8px;align-items:flex-start;margin-top:10px"><input type="checkbox" id="ik-gaps" onclick="ikGaps()"' + (gapsOn() ? ' checked' : '') + ' style="margin-top:3px"><span><b>StudyMeadow did not recognise ' + n + ' topic' + (n === 1 ? '' : 's') + ' you typed.</b> Tick this to help us add ' + (n === 1 ? 'it' : 'them') + ' for everyone: we send just the topic name' + (n === 1 ? '' : 's') + ' and nothing else. Only the topic names are sent, never your files, links, goal or account.</span></label><div class="small" style="margin-left:26px"><a href="privacy.html" target="_blank" rel="noopener">How StudyMeadow handles this (privacy policy)</a></div>';
}
function sendGaps(rv) {
  try { if (!gapsOn()) return; const names = gapNames(rv).slice(0, 12); const base = linkBase(); if (!names.length || !base) return;
    fetch(base + '/gaps', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ names }), keepalive: true }).catch(() => {}); } catch (e) {}
}
function readyToBuild(rv, d, inc) {
  if (!inc.length) { d.err = 'Keep at least one topic before building the schedule.'; repaint(); return false; }
  if (coverageOn() && rv.all.some(i => i.status === 'unclear' || i.status === 'broad')) {
    d.err = 'Resolve or remove pending topics before building.'; repaint(); return false;
  }
  if (coverageOn() && duplicateSelection(inc)) {
    d.err = 'Rename a duplicate topic or deselect it before building.'; repaint(); return false;
  }
  return true;
}
function ikBuild() {
  const rv = R(), d = draft; if (!rv || !d) return; const inc = included(rv);
  if (!readyToBuild(rv, d, inc)) return;
  sendGaps(rv);
  const names = []; const modFor = {}; const meta = {}; const sb0 = rv.edit ? state.subjects.find(x => x.id === d.id) : null;
  if (sb0 && root.refusePaused?.(sb0)) return; // missing only while a browser still holds an older app.js
  rv.mods.forEach(m => m.items.forEach(id => { const it = rv.map[id]; if (!it || !it.include || it.status !== 'ok') return; const key = it.name.toLowerCase(); if (!(it.locked && coverageOn()) && names.some(n => n.toLowerCase() === key)) return; names.push(it.name); const unit = m.flat ? it.modName ? unitName(it.modName) : it.unit : m.name !== 'Your topics' && m.name; if (unit && !it.locked) modFor[it.name] = unit; if (!it.locked) meta[it.name] = { src: it.origin, why: (it.note || '').slice(0, 240), from: (it.from || []).filter(f => f.src).slice(0, 3).map(f => ({ src: String(f.src).slice(0, 60), quote: String(f.quote || '').slice(0, 140) })), nodes: it.nodeIds || [] }; }));
  if (sb0 && !(sb0.topics || []).every(t => names.some(n => n.toLowerCase() === t.toLowerCase()))) { d.err = 'Something would remove an existing topic, so nothing was changed.'; repaint(); return; }
  // savePlan can refuse. The draft then goes back to how it was, so names from this review are not read as typed topics next time.
  const was = { ...d, materials: [...d.materials] };
  const setup = inSetup(rv), tw = rv.edit ? (steerOn() && rv.steer && goalChanged(d) ? [...gaTweaks(rv), ...steerTweaks(rv.steer)].filter((t, i, l) => untouched(d, t.k) && l.findIndex(o => o.k === t.k) === i) : []) : setup ? (d.tw || []).filter(t => !t.no && d[t.k] === t.v) : goalTweaks(rv); tw.forEach(t => { d[t.k] = t.v; });
  if (setup) d.topicLevels = levelsOf(inc);
  d.topicDays = pickedTopicDays(rv.mods.flatMap(m => m.items.map(id => rv.map[id])).filter(i => i && i.include && i.status === 'ok'));
  const k = d.ik; d.topics = names; d.mods = modFor; const files = k.sources.filter(s => s.kind === 'file' && s.file).map(s => s.file);
  const resources = rv.all.filter(i => i.status === 'resource' && !i.include).map(i => i.orig || i.name);
  k.sources.filter(s => s.kind === 'link' && s.status === 'ok').forEach(s => { const u = (/^[a-z]+:\/\//i.test(s.url) ? s.url : 'https://' + s.url); if (root.safeUrl && root.safeUrl(u)) d.materials.push({ id: 'l' + uid(), name: s.name.slice(0, 80), url: u, isFile: false }); });
  resources.forEach(r => d.materials.push({ id: 'r' + uid(), name: r.slice(0, 80) + ' (not scheduled)', size: 0, isFile: false }));
  const typedEl = document.getElementById('topicsInput'); if (typedEl) typedEl.value = '';
  const returnToToday = root.planFlow?.() && !rv.edit;
  d.name = destination(d, inc);
  const before = state.subjects.length; const saved = root.savePlan(); if (!saved || (!rv.edit && state.subjects.length === before)) { Object.assign(d, { mods: undefined }, was, { err: d.err }); repaint(); return; }
  if (!rv.edit && inc.some(i => i.premium)) saved.premium = { at: Date.now() };
  saved.course = (k.course || '').trim().slice(0, 60); saved.subjectArea = (k.subject || '').trim().slice(0, 60);
  saved.goal = { text: rv.goal.text.slice(0, 600), direction: rv.goal.direction, reasons: rv.goal.reasons.slice(0, 4), tweaks: tw.map(t => ({ k: t.k, v: t.v })), at: (rv.steer && (rv.steer.since || rv.steer.day)) || (root.todayISO ? root.todayISO() : '') };
  names.forEach(n => { const x = meta[n]; if (!x) return; const m = root.metaOf(saved, n); m.src = x.src; if (x.why) m.why = x.why; if (x.from.length) m.from = x.from; if (x.nodes.length) m.nodes = x.nodes; });
  if (files.length && root.handleFiles) root.handleFiles(files, saved.materials, saved.id, true);
  root.save(); IK.rv = null; clearSaved(d); repaint();
  if (returnToToday && state.view === 'dashboard') {
    const heading = document.querySelector('#app h1');
    if (heading) { heading.tabIndex = -1; heading.focus({preventScroll:true}); }
    root.scrollTo(0,0);
  }
}

Object.assign(root, { ikForgetNames, ikGaps, ikAddLink, ikRemoveSource, ikExample, ikSuggest, draftIk, ikStartReview: startReview, ikName, ikToggle, ikRemove, ikDays, ikUp, ikDown, ikMoveTo, ikModName, ikModUp, ikModDown, ikNewModule, ikEdit, ikAddTopic, ikEnter, ikDirection, ikMore, ikUseDate, ikFixOrder, ikPick, ikUseOptions, ikKeep, ikAccept, ikSpell, ikBack, ikCancel, ikBuild, ikNext, ikExam, ikSetupBack, ikLevel, ikResume, ikDiscard });
root.StudyHallIntakeUI = { leaveStore, tooLong, coverageHTML, namesHTML, _names: { get: namesGet, key: nkey }, classHTML, materialsHTML, newPlanHTML, reviewHTML, bind, resumeCardHTML, _IK: IK, _unitName: unitName, readFile, readLink, textToLines, addFiles, EXAMPLES, active: () => !!IK.rv };
})(typeof window !== 'undefined' ? window : globalThis);
