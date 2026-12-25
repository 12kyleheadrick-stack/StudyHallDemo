#!/usr/bin/env node
// The student's own notes on a topic: nothing typed may get lost (closing the page, long notes, two tabs, redraws).
// Run: NODE_PATH=$(npm root -g) node tests/notes.e2e.js [index.html]
const { chromium } = require('playwright'); const { fakeFirebase } = require('./lib/fake-firebase'); const path = require('path'); const fs = require('fs'); const http = require('http');
const indexPath = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')), root = path.dirname(indexPath);
const server = http.createServer((req, res) => { const f = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html')); if (path.relative(root, f).startsWith('..') || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
let pass = 0, fail = 0; const ok = (n, c, d) => { if (c) { pass++; console.log('PASS ' + n); } else { fail++; console.log('FAIL ' + n + (d !== undefined ? '  [' + String(d).slice(0, 500) + ']' : '')); } };
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const PAGE = 'http://127.0.0.1:' + server.address().port + '/' + path.basename(indexPath);
  const browser = await chromium.launch(), errs = [];
  const tab = async c => { const p = await c.newPage(); p.on('pageerror', e => errs.push(String(e))); await p.goto(PAGE); await p.waitForSelector('#navSet'); return p; };
  const fresh = async () => { const c = await browser.newContext({ viewport: { width: 1200, height: 900 }, serviceWorkers: 'block' }); c.setDefaultTimeout(8000); await c.route(/workers\.dev/, r => r.abort()); const p = await tab(c);
    await p.evaluate(() => { goAdd(); draft.name = 'A&P'; draft.topics = ['Muscle tissue', 'Cell structure']; savePlan(); }); return { c, p }; };
  const open = (p, t = 'Muscle tissue') => p.evaluate(t => openTopic(state.subjects[0].id, t, 'Review'), t);
  const stored = (p, t = 'Muscle tissue') => p.evaluate(t => ((JSON.parse(localStorage.getItem('studyHallDemo_v1')).subjects[0].topicMeta || {})[t] || {}).notes, t);
  const typeEnd = async (p, text) => { await p.focus('#tmNotes'); await p.evaluate(() => { const e = document.getElementById('tmNotes'); e.setSelectionRange(e.value.length, e.value.length); }); await p.keyboard.type(text); };

  { const { c, p } = await fresh(); await open(p); await typeEnd(p, 'typed then closed'); await p.close({ runBeforeUnload: true }); await new Promise(r => setTimeout(r, 400)); const q = await tab(c);
    ok('typing and closing the tab at once keeps every letter', await stored(q) === 'typed then closed', await stored(q));
    await open(q); ok('and it is in the box after coming back', await q.inputValue('#tmNotes') === 'typed then closed');
    await typeEnd(q, '!'); await q.waitForTimeout(900); ok('typing is stored without leaving the box', await stored(q) === 'typed then closed!');
    ok('the box keeps the cursor while it stores', await q.evaluate(() => document.activeElement.id === 'tmNotes' && document.activeElement.selectionStart === document.activeElement.value.length));
    await typeEnd(q, ' more'); await q.evaluate(() => render()); ok('a redraw while typing keeps text, focus and cursor', await q.evaluate(() => { const a = document.activeElement; return a.id === 'tmNotes' && a.value === 'typed then closed! more' && a.selectionStart === a.value.length; }));
    await open(q, 'Cell structure'); ok('another topic starts with its own notes, not the ones just typed', await q.inputValue('#tmNotes') === '' && await stored(q) === 'typed then closed! more');
    await typeEnd(q, 'cells'); await q.evaluate(() => go('dashboard')); ok('leaving the page stores them, each with its own topic', await stored(q, 'Cell structure') === 'cells' && await stored(q) === 'typed then closed! more');
    await open(q); await q.fill('#tmNotes', ''); await q.evaluate(() => go('dashboard')); ok('notes can be emptied', !await stored(q));
    await c.close(); }
  { const { c, p } = await fresh(); await open(p); const long = 'Zeile <b>&amp; "x"\n'.repeat(1000).slice(0, 15000); await p.fill('#tmNotes', long); await p.evaluate(() => saveMeta()); await p.reload(); await open(p);
    ok('a long note is kept whole, with its special characters', await p.inputValue('#tmNotes') === long && await stored(p) === long, (await stored(p) || '').length);
    await typeEnd(p, 'one'); await p.evaluate(() => toastSticky('Storage full')); await c.grantPermissions(['clipboard-read', 'clipboard-write']); await p.evaluate(() => navigator.clipboard.writeText('y'.repeat(6000))); await p.keyboard.press('Control+v'); await p.waitForTimeout(600);
    ok('an addition past the limit is stopped with a message at the box, whatever else is on screen, and the note stays as it was', await p.inputValue('#tmNotes') === long + 'one' && /does not fit/i.test(await p.innerText('#noteMsg')) && await stored(p) === long + 'one');
    await p.keyboard.press('Control+z'); await p.waitForTimeout(600); ok('Undo still works after that, and the message goes away with the next change', (await p.inputValue('#tmNotes')).length < long.length + 3 && !await p.innerText('#noteMsg') && await stored(p) === await p.inputValue('#tmNotes'), (await p.inputValue('#tmNotes')).length);
    await p.evaluate(() => { state.subjects[0].topicMeta['Muscle tissue'].notes = 'z'.repeat(25000); save(); render(); }); await typeEnd(p, ''); await p.keyboard.press('Backspace'); await p.waitForTimeout(700);
    ok('a note that is already longer is never cut, and can be shortened', (await stored(p)).length === 24999, (await stored(p)).length);
    ok('dragging text to another place in a note past the limit is not refused halfway, dropping new text in is', await p.evaluate(() => { const e = document.getElementById('tmNotes'), ev = (t, d) => e.dispatchEvent(new InputEvent('beforeinput', { inputType: t, data: d, bubbles: true, cancelable: true }));
      e.setSelectionRange(0, 0); return ev('deleteByDrag') && ev('insertFromDrop', 'zzz') && !ev('insertFromDrop', 'zzz'); }));
    await p.fill('#tmNotes', '\n\nstarts lower'); await p.evaluate(() => { noteFlush(); render(); }); await typeEnd(p, '.'); await p.waitForTimeout(700); ok('empty lines at the start stay', await stored(p) === '\n\nstarts lower.', JSON.stringify(await stored(p))); await c.close(); }
  { const { c, p: a } = await fresh(); await open(a); await typeEnd(a, 'shared'); await a.waitForTimeout(700); const b = await tab(c); await open(b);
    for (const asleep of [false, true]) { const k = asleep ? 'B' : 'A'; if (asleep) await b.evaluate(() => window.removeEventListener('storage', onOtherTab)); await b.focus('#tmNotes');
      await typeEnd(a, '\nfrom one ' + k); await a.waitForTimeout(900); await typeEnd(b, '\nfrom two ' + k); await b.waitForTimeout(900); await a.waitForTimeout(200); const t = await stored(a);
      ok('two tabs on the same note' + (asleep ? ', one asleep' : '') + ': both additions are kept once, and both boxes show them', ['shared', 'from one ' + k, 'from two ' + k].every(x => t.split('\n').filter(y => y === x).length === 1) && await b.inputValue('#tmNotes') === t && await a.inputValue('#tmNotes') === t, JSON.stringify([t, await a.inputValue('#tmNotes'), await b.inputValue('#tmNotes')])); }
    await a.evaluate(() => { document.querySelector('#app').insertAdjacentHTML('beforeend', '<iframe></iframe>'); }); await b.evaluate(() => {}); await typeEnd(b, '\nwhile a video plays'); await b.waitForTimeout(900);
    ok('while a video plays, the box still takes over what another tab added, without a redraw', /while a video plays/.test(await a.inputValue('#tmNotes')) && await a.evaluate(() => !!document.querySelector('#app iframe'))); await c.close(); }
  { /* the same plan is in the guest plans and in the account (it was added to the account, or restored from a backup) */
    const srv = fakeFirebase(); srv.users.ann = { uid: 'ann', email: 'ann@example.com', pw: 'pw-123456', verified: true }; const { c, p } = await fresh(); await srv.attach(c); await open(p); await typeEnd(p, 'guest text'); await p.waitForTimeout(700); const plan = await p.evaluate(() => JSON.parse(JSON.stringify(state.subjects)));
    await p.evaluate(() => go('settings')); await p.fill('#acctEmail', 'ann@example.com'); await p.fill('#acctPw', 'pw-123456'); await p.click('button:text-is("Sign in")'); await p.click('button:text-is("Start with my account only")'); await p.waitForFunction(() => STORE_KEY !== 'studyHallDemo_v1');
    await p.evaluate(s => { state.subjects = s; metaOf(s[0], 'Muscle tissue').notes = 'account'; save(); openTopic(s[0].id, 'Muscle tissue', 'Review'); planPaused = () => STORE_KEY !== 'studyHallDemo_v1'; /* a Premium plan that is view only in the account */ }, plan); await typeEnd(p, ' SECRET'); await p.evaluate(() => { const d = document.getElementById('tmDesc'); if (d) d.value = 'SECRET desc'; });
    const typed = await p.inputValue('#tmNotes'), inAccount = await p.evaluate(() => STORE_KEY !== 'studyHallDemo_v1'); await p.evaluate(() => { StudyHallAccounts.act('signOut'); }); await p.waitForFunction(() => !StudyHallAccounts.active()); await p.evaluate(() => { render(); openTopic(state.subjects[0].id, 'Muscle tissue', 'Review'); render(); }); await p.waitForTimeout(700);
    ok('signing out with unsaved text on screen never puts it into the guest plans or on the guest page', inAccount && typed === 'account SECRET' && await stored(p) === 'guest text' && await p.inputValue('#tmNotes') === 'guest text' && !/SECRET/.test(await p.evaluate(() => localStorage.getItem('studyHallDemo_v1') + [...document.querySelectorAll('input,textarea')].map(x => x.value).join())), JSON.stringify([inAccount, typed, await stored(p), await p.inputValue('#tmNotes')])); await c.close(); }
  ok('no page errors', !errs.length, errs.join(' | ')); console.log(`${pass} passed, ${fail} failed`); await browser.close(); server.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.log('FAIL crashed ' + e.stack); process.exit(1); });
