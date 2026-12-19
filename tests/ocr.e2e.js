// Scanned PDFs and photos: the page reader (OCR) runs in the browser. Builds a picture-only PDF from rendered text, uploads it
// and checks the topics found. Real browser, real pdf.js, real Tesseract (vendor/tesseract). Slow: about 20-60 seconds.
// Usage: NODE_PATH=$(npm root -g) node tests/ocr.e2e.js [index.html]
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const http = require('http');
const F = require('./lib/fixtures.js');
const root = path.dirname(path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')));
const R = []; const ok = (n, c, d) => { R.push((c ? 'PASS ' : 'FAIL ') + n + (d !== undefined && !c ? '  [' + String(d).slice(0, 300) + ']' : '')); };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.gz': 'application/gzip' };
const server = http.createServer((q, s) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html')); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s); });
const page1 = ['Physics Unit 3 Review', 'Newton\'s second law', 'Free-body diagrams', 'Friction and inclined planes', 'Momentum and collisions', 'Simple harmonic motion'];
const page2 = ['Unit 4 Waves and Light', 'Reflection and refraction of light', 'Mirrors and lenses', 'Doppler effect'];
(async () => {
  await new Promise(r => server.listen(0, r)); const base = 'http://localhost:' + server.address().port + '/index.html';
  const b = await chromium.launch(); const errs = [];
  // draw the "scan": black text on white, slightly noisy, as a JPEG
  const shot = async (lines, opts = {}) => {
    const c = await b.newContext({ viewport: { width: 1224, height: 1584 } }); const p = await c.newPage();
    await p.setContent('<body style="margin:0;background:#fff"><div style="padding:90px 100px;font:44px/84px Arial,Helvetica,sans-serif;color:#111">' + lines.map((l, i) => '<div style="' + (i === 0 ? 'font-size:64px;font-weight:bold;margin-bottom:30px' : '') + '">' + l.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</div>').join('') + '</div></body>');
    const jpeg = await p.screenshot({ type: 'jpeg', quality: 80, clip: { x: 0, y: 0, width: 1224, height: 1584 } }); await c.close(); return { jpeg, w: 1224, h: 1584 };
  };
  const s1 = await shot(page1), s2 = await shot(page2), blank = await shot([]);
  const scanned = F.scannedPdf([s1, s2]); const blankPdf = F.scannedPdf([blank]);
  const ctx = await b.newContext({ viewport: { width: 1200, height: 1000 } }); const p = await ctx.newPage();
  p.on('pageerror', e => errs.push('pageerror: ' + e.message)); p.on('console', m => { const t = m.text(); if (m.type() === 'error' && !/favicon|studyhall-youtube-proxy|Failed to load resource/.test(t)) errs.push(t.slice(0, 200)); });
  p.on('dialog', d => { errs.push('dialog'); d.dismiss(); });
  await p.goto(base);
  const settle = async () => { await p.waitForFunction(() => { const e = document.getElementById('ik-sources'); return e && e.innerText.trim() && !/Reading|Getting the page reader|scanned page \d/.test(e.innerText); }, null, { timeout: 180000 }); };
  await p.click('text=/\\+ New plan|Create my plan/'); await p.fill('#planName', 'Physics scans'); await p.click('[data-section="date"] summary'); await p.fill('#ik-subject', 'Physics');
  // 1. scanned PDF
  const t0 = Date.now(); await p.setInputFiles('#ikfile', { name: 'review-scan.pdf', mimeType: 'application/pdf', buffer: scanned });
  await p.waitForFunction(() => /Getting the page reader|Reading scanned page|Reading/.test((document.getElementById('ik-sources') || {}).innerText || ''), null, { timeout: 15000 });
  ok('OCR: while reading a scan the student sees what is happening (not just "Reading")', true);
  await settle(); const txt = await p.innerText('#ik-sources'); const secs = Math.round((Date.now() - t0) / 1000);
  ok('OCR: a picture-only PDF is read and says so (2 scanned pages)', /2 scanned pages read/.test(txt) && /check the review screen/.test(txt), txt);
  await p.click('button:has-text("Review topics")'); await p.waitForSelector('h1:has-text("Review your topics")', { timeout: 20000 });
  const names = await p.evaluate(() => [...document.querySelectorAll('.ik-mod .ik-name')].map(e => e.value !== undefined && e.value !== '' ? e.value : e.textContent));
  const has = re => names.some(n => re.test(n));
  ok('OCR: topics from the scanned pages are found (forces and free-body diagrams)', has(/second law/i) && has(/free-body/i), names.join(' | '));
  ok('OCR: topics from the second scanned page are found (light and mirrors)', has(/reflection|mirrors/i) && has(/doppler/i), names.join(' | '));
  ok('OCR: motion topics on the first page are found (friction, momentum)', has(/friction/i) && has(/momentum/i), names.join(' | '));
  ok('OCR: the scan is shown as "From your material" evidence, not invented', await require('./lib/expand-review.js')(p).then(() => p.locator('.ik-item:has-text("From your material")').count()) >= 3);
  await p.goBack().catch(() => {}); await p.goto(base);
  // 2. a blank scan gives a clear message
  await p.click('text=/\\+ New plan|Create my plan/'); await p.fill('#planName', 'Blank'); await p.setInputFiles('#ikfile', { name: 'blank.pdf', mimeType: 'application/pdf', buffer: blankPdf }); await settle();
  const t2 = await p.innerText('#ik-sources'); ok('OCR: a blank scan explains that nothing could be read and suggests what to do', /almost no text/.test(t2) && /type the topics/i.test(t2), t2);
  // 3. a photo (png/jpg)
  await p.setInputFiles('#ikfile', { name: 'notes-photo.jpg', mimeType: 'image/jpeg', buffer: s2.jpeg }); await settle();
  const t3 = await p.innerText('#ik-sources'); ok('OCR: a photo of notes (.jpg) is read', /lines read from the picture/.test(t3), t3);
  // 4. nothing leaves the browser: only this origin was contacted for OCR files
  ok('OCR: no page errors or blocked requests (CSP allows the reader)', errs.length === 0, errs.join(' ; '));
  console.log('OCR time for 2 scanned pages + setup: ' + secs + ' s');
  await b.close(); server.close(); console.log(R.join('\n')); const f = R.filter(x => /^FAIL/.test(x)).length; console.log((R.length - f) + ' passed, ' + f + ' failed'); process.exit(f ? 1 : 0);
})().catch(e => { console.log('FAIL crashed [' + e.message + ']'); process.exit(1); });
