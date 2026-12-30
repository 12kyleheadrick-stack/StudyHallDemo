#!/usr/bin/env node
// Saved work, all parts together: a guest and two accounts, each with their own plans, attached files, progress, study time, assignments and quick tasks, through backups, tabs, devices,
// sign-outs, late replies, a full browser and a changed clock. Nothing may get lost silently, be overwritten, cross to another account or stay on a shared computer.
// The real app against the FAKE Firebase of datasafety.e2e.js. Run: NODE_PATH=$(npm root -g) node tests/together.e2e.js [index.html]   (ONLY=<part> runs one part)
/* Saving to the account has no button. Coming back online saves right away, which is what a test uses to not wait a minute. */ const saveNow = p => p.evaluate(() => { window.dispatchEvent(new Event('online')); });
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs'); const http = require('http');
const { fakeFirebase } = require('./lib/fake-firebase'); const S = require('../sync.js');
const indexPath = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')), root = path.dirname(indexPath); let PAGE = '';
const outside = f => { const r = path.relative(root, f); return r === '..' || r.startsWith('..' + path.sep) || path.isAbsolute(r); };
const server = http.createServer((req, res) => { const f = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html')); if (outside(f) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
let pass = 0, fail = 0; const ok = (n, c, d) => { if (c) { pass++; console.log('PASS ' + n); } else { fail++; console.log('FAIL ' + n + (d !== undefined ? '  [' + String(d).slice(0, 700) + ']' : '')); } };
const D1 = '2099-01-10', D2 = '2099-01-11', body = who => 'data:text/plain;base64,' + Buffer.from('file of ' + who).toString('base64');
/* everything one person has; every text carries the person's name, so a leak is easy to see */
const work = who => ({
  subjects: [1, 2].map(n => ({ id: who + n, name: who + '-plan' + n, topics: [who + '-topicA', who + '-topicB'], endDate: '2099-01-30', difficulty: 'Moderate', mode: 'topics',
    schedule: { [D1]: [{ id: who + n + 'x', type: 'Watch', topic: who + '-topicA', durationMin: 20, done: true, doneAt: '2026-12-01', actualSec: 1200 }, { id: who + n + 'y', type: 'Practice', topic: who + '-topicA', durationMin: 20, done: false }], [D2]: [{ id: who + n + 'z', type: 'Watch', topic: who + '-topicB', durationMin: 20, done: false }] },
    cards: [{ id: who + n + 'c', q: who + '-front', a: who + '-back', t: who + '-topicA', streak: 2, miss: 0 }], topicMeta: { [who + '-topicA']: { notes: who + '-notes', desc: who + '-desc', complete: false } },
    materials: n === 1 ? [{ id: who + 'file', name: who + '.txt', size: 9, isFile: true, dataUrl: body(who) }] : [] })),
  quickTasks: [{ id: who + 'q', text: who + '-task', done: false }], assignments: [{ id: who + 'a', sid: who + '1', title: who + '-essay', due: '2099-01-02', type: 'Homework', topics: [], done: false }],
  activity: { '2026-12-01': { sec: 1200 + who.length, q: 3, c: 2 } }, settings: { themeColor: '#121214', autoAccent: true }, logged: {}, stopwatch: { elapsed: 0, loggedToday: 0, running: false, lastStart: 0 } });
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'content-type': 'application/json' };

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); PAGE = 'http://127.0.0.1:' + server.address().port + '/' + path.basename(indexPath);
  const browser = await chromium.launch(); const errs = [];
  const context = async (srv, seed) => {
    const c = await browser.newContext({ viewport: { width: 900, height: 1000 }, serviceWorkers: 'block' }); /* These checks use the account card with its own form (flag profileMenu off, the way back). The saving code is the same; the new screens are in profile.e2e.js. */ await c.addInitScript(() => { try { const k = 'studyHallDemo_flags', f = JSON.parse(localStorage.getItem(k) || '{}'); if (!('profileMenu' in f)) { f.profileMenu = false; localStorage.setItem(k, JSON.stringify(f)); } } catch (e) {} }); await c.addInitScript(() => { const n = window.__net = { open: 0, last: 0 }, f = window.fetch, done = () => { n.open--; n.last = performance.now(); }; window.fetch = (...a) => { n.open++; n.last = performance.now(); const r = f(...a); r.then(done, done); return r; }; }); c.setDefaultTimeout(8000); await c.route(/workers\.dev/, r => r.abort()); if (srv) await srv.attach(c); await c.route(/googleapis\.com/, r => c.__off ? r.abort() : r.fallback());
    if (seed) await c.addInitScript(s => { if (localStorage.getItem('__s')) return; localStorage.setItem('__s', '1'); localStorage.setItem('studyHallDemo_v1', s); }, JSON.stringify(seed)); return c;
  };
  const tab = async c => { const p = await c.newPage(); p.on('pageerror', e => errs.push(String(e))); await p.goto(PAGE); await p.waitForSelector('#navDash'); await p.waitForTimeout(150); return p; };
  /* what a person would miss if it were gone, with the contents of the files, as text to compare (without the ids of files: a restore gives new ones) */
  const shot = p => p.evaluate(async () => { const o = await stateWithFiles(), canon = x => Array.isArray(x) ? x.map(canon) : x && typeof x === 'object' ? Object.keys(x).sort().reduce((r, k) => { if (x[k] !== undefined) r[k] = canon(x[k]); return r; }, {}) : x, byId = l => l.map(canon).sort((a, b) => a.id < b.id ? -1 : 1);
    return JSON.stringify({ order: [o.subjects, o.quickTasks, o.assignments].map(l => l.map(x => x.id)), plans: byId(o.subjects).map(s => ({ ...s, blocks: Object.values(s.schedule).flat().map(b => [b.id, !!b.done, b.actualSec || 0].join(':')).sort(), materials: s.materials.map(({ id, ...m }) => m), files: s.materials.map(m => m.name + m.dataUrl) })), tasks: byId(o.quickTasks), work: byId(o.assignments), time: Object.keys(o.activity).sort().map(d => d + JSON.stringify(canon(o.activity[d]))) }); });
  const account = (srv, who) => { srv.users[who] = { uid: who, email: who + '@example.com', pw: 'pw-123456', verified: true }; };
  const settings = p => p.evaluate(() => { state.view = 'settings'; render(); });
  const signIn = async (p, who, shared) => { await settings(p); await p.fill('#acctEmail', who + '@example.com'); await p.fill('#acctPw', 'pw-123456'); if (shared) await p.check('#acctShared'); await p.click('button:text-is("Sign in")'); };
  const synced = p => p.waitForSelector('text=Saved to your account just now'); const sync = async p => { await settings(p); await p.evaluate(() => { window.__net.last = performance.now(); }); await saveNow(p); await quiet(p); };
  /* A save in the background leaves an older "just now" on the screen, so that text alone does not say that this save is done. A quarter of a second without requests does. A request that a check holds back on purpose is not waited for. */
  const quiet = p => p.waitForFunction(() => !window.__net.open && performance.now() - window.__net.last > 250, null, { timeout: 5000, polling: 50 }).catch(() => {});
  const signOut = p => p.evaluate(() => { StudyHallAccounts.act('signOut'); }), out = p => p.waitForFunction(() => !StudyHallAccounts.active()), asks = p => p.waitForSelector('text=Sign out anyway', { timeout: 3000 }).then(() => true, () => false);
  const cloud = async (srv, who) => srv.docs[who] ? (await S.decode(srv.docs[who].blob)).state : null;
  const restore = (p, text) => p.evaluate(async j => { state.view = 'settings'; render(); document.getElementById('importChk').checked = true; document.getElementById('importJson').value = j; await importData(); }, text);
  const backup = p => p.evaluate(async () => JSON.stringify(await stateWithFiles()));
  /* everything stored in this browser. A database that was never made counts as empty (and is not made here); one that cannot be read is an error, never "empty". */
  const disk = p => p.evaluate(async () => { const all = (n, s) => new Promise((res, rej) => { let fresh = false; const no = w => rej(new Error('cannot read ' + n + ': ' + w)), q = indexedDB.open(n); q.onupgradeneeded = () => { fresh = true; q.transaction.abort(); }; q.onblocked = () => no('blocked'); q.onerror = e => { if (fresh) { e.preventDefault(); res([]); } else no(q.error); };
    q.onsuccess = () => { const db = q.result; try { const r = db.transaction(s).objectStore(s).getAll(); r.onsuccess = () => { db.close(); res(r.result); }; r.onerror = () => { db.close(); no(r.error); }; } catch (e) { db.close(); no(e); } }; });
    return JSON.stringify([Object.entries(localStorage), Object.entries(sessionStorage), await all('studyHallDemo_files', 'files'), await all('studyHallDemo_safety', 'copies')]); });
  const hold = async (p, url, method) => { let go, st; const g = new Promise(r => { go = r; }), started = new Promise(r => { st = r; }); await p.route(url, async r => { if (r.request().method() === method) { st(); await g; } await r.fallback(); }); return { go: () => go(), started: Promise.race([started, new Promise((_, no) => setTimeout(() => no(new Error('no ' + method + ' request to ' + url + ' within 10 seconds')), 10000))]) }; };
  const only = process.env.ONLY; let ran = 0; const part = async (name, fn) => { if (only && !name.includes(only)) return; ran++; const old = new Set(browser.contexts()); try { await fn(); } catch (e) { ok(name + ': ran to the end', false, e); } for (const c of browser.contexts()) if (!old.has(c)) await c.close().catch(() => {}); };
  /* a new device where this person signs in; with `mine`, the person's work is brought in first and synced */
  const device = async (srv, who, o = {}) => { const c = await context(srv, o.guest), p = await tab(c); await signIn(p, who, o.shared); if (o.guest) await p.click('text=Start with my account only'); await synced(p); if (o.mine) { await restore(p, JSON.stringify(work(who))); await sync(p); await synced(p); } return p; };
  const edit = (p, fn, a) => p.evaluate(([f, a]) => { (new Function('a', 'return (' + f + ')(a)'))(a); }, [fn.toString(), a]);

  await part('the checks themselves', async () => {
    const p = await tab(await context(null, work('guest'))), was = await shot(p), missed = [];
    const changes = { 'day of a block': s => { const c = s.subjects[0].schedule; c['2099-01-12'] = c['2099-01-11']; delete c['2099-01-11']; }, 'answer of a card': s => { s.subjects[0].cards[0].a = 'other'; }, 'due date': s => { s.assignments[0].due = '2099-01-03'; }, 'block length': s => { s.subjects[0].schedule['2099-01-11'][0].durationMin = 21; }, 'topic details': s => { s.subjects[0].topicMeta['guest-topicA'].desc = 'other'; } };
    for (const [n, fn] of Object.entries(changes)) { const keep = await p.evaluate(() => JSON.stringify(state)); await p.evaluate(f => { (new Function('s', '(' + f + ')(s)'))(state); }, fn.toString()); if (await shot(p) === was) missed.push(n); await p.evaluate(k => { state = JSON.parse(k); }, keep); }
    ok('comparing two snapshots notices a changed day, card answer, due date, length or description', !missed.length && await shot(p) === was, missed.join());
    const fine = await disk(p).then(() => true, () => false); await p.evaluate(() => { IDBObjectStore.prototype.getAll = () => { throw new Error('unreadable'); }; });
    ok('a file database that cannot be read is an error, not an empty one', fine && await disk(p).then(() => false, e => /cannot read/.test(e)));
    /* a folder next to the app whose name starts the same */
    const next = fs.mkdtempSync(root + '-next-'); let code, own; try { fs.writeFileSync(path.join(next, 'secret.txt'), 'x'); const get = u => new Promise((r, no) => http.get({ host: '127.0.0.1', port: server.address().port, path: u }, x => { x.resume(); r(x.statusCode); }).on('error', no)); code = await get('/..%2f' + path.basename(next) + '/secret.txt'); own = await get('/style.css'); } finally { fs.rmSync(next, { recursive: true }); }
    ok('the test server gives out nothing from outside the app folder', code === 404 && own === 200, code + ' ' + own);
    const kid = await new Promise(r => require('child_process').execFile(process.execPath, [__filename, indexPath], { env: { ...process.env, ONLY: 'nonexistent' } }, (e, text) => r({ code: e ? e.code : 0, text })));
    ok('a filter that matches no part fails', kid.code === 1 && /ONLY=nonexistent/.test(kid.text), JSON.stringify(kid));
  });
  await part('backup', async () => {
    const p = await tab(await context(null, work('guest'))); const before = await shot(p), file = await backup(p);
    ok('the starting work is complete, with its file', before.includes(body('guest')) && before.includes('guest-notes'));
    const e = await tab(await context()); await restore(e, file); ok('restore into an empty browser brings back plans, files, progress, time, tasks and assignments exactly', await shot(e) === before, await shot(e));
    await e.reload(); await e.waitForSelector('#navDash'); ok('and all of it is still there after a reload', await shot(e) === before);
    await e.evaluate(() => { state.subjects[0].topicMeta['guest-topicA'].notes = 'newer notes'; state.activity['2026-12-01'].sec = 9999; state.quickTasks[0].done = true; save(); }); const newer = await shot(e); await restore(e, file);
    ok('restore over newer work changes none of it', await shot(e) === newer, await shot(e));
    for (const [what, text] of [['cut off', file.slice(0, file.length - 40)], ['not a backup', '{"hello":1}'], ['empty', ''], ['broken inside', JSON.stringify({ subjects: [{ id: 'zz', name: 'Broken', schedule: { [D1]: [{ id: 'k', type: 'Watch', topic: { a: 1 } }] }, topics: 'x', cards: 7, materials: [{ dataUrl: 5 }] }, null, 3] })]]) {
      await restore(e, text); const now = await shot(e); await e.evaluate(() => save()); await e.reload(); await e.waitForSelector('#navDash'); const later = await shot(e);
      /* the last file has one usable plan, which may be added; everything else has to be exactly as before */
      const same = t => { const k = JSON.parse(t); k.plans = k.plans.filter(x => x.id !== 'zz'); k.order[0] = k.order[0].filter(x => x !== 'zz'); return JSON.stringify(k) === newer; };
      ok('a damaged backup (' + what + ') changes nothing that was here and the app still starts', same(now) && same(later) && (what === 'broken inside' || now === newer), now + ' / ' + later);
    }
    const old = { subjects: [{ id: 'o1', name: 'Old plan', topics: ['Old topic'], endDate: '2099-02-01', schedule: { [D1]: [{ id: 'ob', type: 'Watch', topic: 'Old topic', durationMin: 30, done: true }] }, materials: [{ id: 'of', name: 'old.txt', isFile: true, size: 3, dataUrl: 'data:text/plain,old' }] }], settings: { themeColor: '#121214' }, logged: {} };
    const o = await tab(await context(null, work('guest'))); await restore(o, JSON.stringify(old)); const os = JSON.parse(await shot(o));
    ok('an old backup without assignments, time, cards or notes is added next to what is here', os.plans.length === 3 && os.plans.find(x => x.id === 'o1').blocks[0] === 'ob:true:0' && os.plans.find(x => x.id === 'o1').files[0].endsWith('data:text/plain,old') && os.tasks.length === 1 && os.work.length === 1 && os.time.length === 1, JSON.stringify(os));
  });
  await part('huge backup', async () => {
    const p = await tab(await context(null, work('guest'))), before = await shot(p);
    await p.evaluate(async () => { const big = { subjects: Array.from({ length: 12 }, (_, i) => ({ id: 'big' + i, name: 'Big ' + i, topics: ['T'], endDate: '2099-01-30', schedule: {}, cards: [], topicMeta: { T: { notes: 'n'.repeat(1e6) } }, materials: [] })) }; state.view = 'settings'; render(); document.getElementById('importChk').checked = true; document.getElementById('importJson').value = JSON.stringify(big); await importData(); });
    const msg = await p.evaluate(() => document.getElementById('toast').textContent); await p.evaluate(() => { state.quickTasks.push({ id: 'after', text: 'after the huge file', done: false }); save(); });
    p.on('dialog', d => d.accept()); await p.reload({ timeout: 40000 }); await p.waitForSelector('#navDash'); const now = JSON.parse(await shot(p)), was = JSON.parse(before);
    ok('a backup too big for this browser: the work that was here is untouched', JSON.stringify(now.plans) === JSON.stringify(was.plans), JSON.stringify(now));
    ok('a backup too big for this browser: the student is told', /too big|full/i.test(msg), msg); ok('and what the student does next is still saved', now.tasks.some(q => q.text === 'after the huge file'), JSON.stringify(now.tasks));
  });
  await part('huge, with files', async () => {
    const p = await tab(await context(null, work('guest'))); await p.waitForFunction(() => idbKeys().then(k => k.length === 1)); await p.evaluate(() => idbPut('oldfile', 'data:text/plain,mine')); const was = await disk(p);
    const big = files => JSON.stringify({ subjects: Array.from({ length: 12 }, (_, i) => ({ id: 'big' + i, name: 'B', topics: ['T'], schedule: {}, cards: [], topicMeta: { T: { notes: 'n'.repeat(1e6) } }, materials: i ? [] : files })) });
    await restore(p, big(['newfile', 'oldfile', 'guestfile'].map(id => ({ id, name: id, isFile: true, size: 3, dataUrl: 'data:text/plain,from-backup' })))); const now = await disk(p), only = t => JSON.stringify(JSON.parse(t)[2]);
    ok('a backup too big for this browser leaves none of its files behind and every older file as it was', only(now) === only(was) && only(was).includes('text/plain,mine'), only(now));
  });
  await part('files of a restore', async () => {
    const c = await context(null, work('guest')), a = await tab(c), b = await tab(c), mat = (id, text) => ({ id, name: 'o', isFile: true, size: 3, dataUrl: 'data:text/plain,' + text }), one = (id, text) => JSON.stringify({ subjects: [{ id, name: id, topics: ['T'], materials: [mat('oldfile', text)] }] });
    await a.waitForFunction(() => idbKeys().then(k => k.length === 1)); await a.evaluate(() => idbPut('oldfile', 'data:text/plain,mine'));
    /* both tabs reach the writing of the file before either writes; the plans are saved half a second apart. A tab waits for the other for a limited time only, and lonely says that it was in vain. */
    const meet = async (texts, ms) => { for (const [i, p] of [a, b].entries()) await p.evaluate(([late, ms]) => { Object.keys(localStorage).filter(k => k.startsWith('t_')).forEach(k => localStorage.removeItem(k)); window.lonely = false; const put = window.realPut = window.realPut || idbPut; idbPut = async (...x) => { idbPut = put; localStorage.setItem('t_' + Math.random(), 1); const end = Date.now() + ms; while (Object.keys(localStorage).filter(k => k.startsWith('t_')).length < 2) { if (Date.now() > end) { window.lonely = true; break; } await new Promise(r => setTimeout(r, 10)); } await put(...x); await new Promise(r => setTimeout(r, late)); }; }, [i * 500, ms]);
      await Promise.all([restore(a, texts[0]), restore(b, texts[1])]); for (const p of [a, b]) await p.evaluate(() => { idbPut = window.realPut; }); return !(await a.evaluate(() => window.lonely)) && !(await b.evaluate(() => window.lonely)); };
    const t0 = Date.now(), alone = await meet([one('lone', 'body-l'), 'not a backup'], 1500); ok('the check of two restores at once notices when one tab never gets to its file, and does not hang', !alone && Date.now() - t0 < 10000, alone + ' ' + (Date.now() - t0));
    const met = await meet([one('fromA', 'body-a'), one('fromB', 'body-b')], 10000); await a.reload(); await a.waitForSelector('#navDash'); const got = JSON.parse(await shot(a)).plans.map(s => s.id + s.files.join()).filter(x => x.startsWith('from')).sort().join('|');
    ok('two tabs restoring different backups with the same file id at once: each plan keeps its own file', met && got === 'fromAodata:text/plain,body-a|fromBodata:text/plain,body-b', met + ' ' + got);
    ok('a restore never replaces a stored file', await a.evaluate(() => idbGet('oldfile')) === 'data:text/plain,mine');
    const was = await disk(a), only = t => JSON.stringify(JSON.parse(t)[2]), before = await shot(a); await restore(a, one('fromA', 'body-a')); ok('restoring the same backup again adds no plan and no file', only(await disk(a)) === only(was) && await shot(a) === before);
    await a.evaluate(() => { const put = idbPut; idbPut = async (...x) => { await put(...x); const s = JSON.parse(localStorage.getItem(STORE_KEY)); s.subjects.push({ ...s.subjects[0], id: 'same', name: 'same', materials: [] }); localStorage.setItem(STORE_KEY, JSON.stringify(s)); }; }); await restore(a, one('same', 'body-c')); await a.waitForTimeout(200);
    ok('a plan another tab restored first is not added twice and leaves no loose file', !(await disk(a)).includes('body-c') && JSON.parse(await shot(a)).plans.filter(s => s.id === 'same').length === 1);
  });
  await part('huge, two tabs', async () => {
    const c = await context(null, work('guest')), a = await tab(c), b = await tab(c); await a.evaluate(() => window.removeEventListener('storage', onOtherTab)); await edit(b, () => { state.quickTasks.push({ id: 'ot', text: 'other-tab', done: false }); save(); });
    await restore(a, JSON.stringify({ subjects: Array.from({ length: 12 }, (_, i) => ({ id: 'big' + i, name: 'B', topics: ['T'], schedule: {}, cards: [], topicMeta: { T: { notes: 'n'.repeat(1e6) } }, materials: [] })) }));
    ok('undoing a backup that is too big keeps what another tab saved', await a.evaluate(() => localStorage.getItem('studyHallDemo_v1').includes('other-tab') && JSON.stringify(state).includes('other-tab')));
  });
  await part('shared, many files', async () => {
    for (const mid of [false, true]) { const srv = fakeFirebase(); account(srv, 'ann'); const p = await device(srv, 'ann', { shared: true }), w = work('late'); for (let i = 0; i < 1500; i++) w.subjects[0].materials.push({ id: 'x' + i, name: 'late' + i, isFile: true, size: 9, dataUrl: 'data:,late-body' + i });
      await p.evaluate(([j, mid]) => { const go = () => StudyHallAccounts.act('signOutAnyway'); if (mid) { let n = 0; const put = idbPut; idbPut = (...x) => { if (++n === 500) go(); return put(...x); }; } state.view = 'settings'; render(); document.getElementById('importChk').checked = true; document.getElementById('importJson').value = j; window.__imp = importData(); if (!mid) go(); }, [JSON.stringify(w), mid]);
      await out(p); await p.evaluate(() => window.__imp); await p.waitForTimeout(300); ok('shared computer: signing out ' + (mid ? 'in the middle of' : 'right after starting') + ' a restore with many files leaves none of them', !(await disk(p)).includes('late'), await p.evaluate(async () => (await idbKeys()).length)); }
    /* own computer: files already written for a restore that is given up are cleaned up, others stay; before the first file is stored, in the middle and after the last one */
    for (const at of [0, 2, 4]) { const srv = fakeFirebase(); account(srv, 'ann'); const p = await device(srv, 'ann', { mine: 1 }), was = await p.evaluate(async () => (await idbKeys()).join()); await p.evaluate(([j, at]) => { let n = 0; const put = idbPut, leave = async () => { StudyHallAccounts.act('signOutAnyway'); while (StudyHallAccounts.active()) await new Promise(r => setTimeout(r, 20)); }; idbPut = async (...x) => { if (!at && !n) await leave(); await put(...x); if (++n === at) await leave(); }; state.view = 'settings'; render(); document.getElementById('importChk').checked = true; document.getElementById('importJson').value = j; window.__imp = importData(); }, [JSON.stringify({ subjects: [{ id: 'g', name: 'late plan', topics: ['T'], materials: [1, 2, 3, 4].map(i => ({ id: 'late' + i, name: 'l', isFile: true, dataUrl: 'data:,late' })) }] }), at]);
      await out(p); await p.evaluate(() => window.__imp); await p.waitForTimeout(200); const left = await p.evaluate(async () => (await idbKeys()).join()); ok('own computer: a restore given up by signing out after ' + at + ' files leaves no loose files, keeps the others and adds no plan', was && left === was && !(await shot(p)).includes('late'), left); }
  });
  await part('another account', async () => {
    const srv = fakeFirebase(); account(srv, 'ann'); account(srv, 'bob'); const a = await device(srv, 'ann', { mine: 1 }), file = await backup(a), annCloud = srv.docs.ann.blob;
    const b = await device(srv, 'bob', { mine: 1 }), mine = JSON.parse(await shot(b)); await restore(b, file); await sync(b); await synced(b); const both = JSON.parse(await shot(b));
    ok('restoring a file from another account adds it and leaves every own item alone', both.plans.length === 4 && mine.plans.every(x => JSON.stringify(both.plans.find(y => y.id === x.id)) === JSON.stringify(x)) && both.plans.find(x => x.id === 'ann1').files[0].includes(body('ann')), JSON.stringify(both));
    ok('and never touches the account the file came from', srv.docs.ann.blob === annCloud);
    /* leaving while a restore is still reading its files: the plans must not land in whatever is open next */
    const c = await device(srv, 'ann', { guest: work('guest') }); await c.evaluate(j => { const put = idbPut; idbPut = (...x) => new Promise(r => setTimeout(r, 900)).then(() => put(...x)); state.view = 'settings'; render(); document.getElementById('importChk').checked = true; document.getElementById('importJson').value = j; window.__imp = importData(); }, JSON.stringify(work('late')));
    await signOut(c); await out(c); await c.evaluate(() => window.__imp); await c.waitForTimeout(100);
    ok('signing out during a restore never puts the plans into the guest plans', !(await c.evaluate(() => localStorage.getItem('studyHallDemo_v1') + JSON.stringify(state))).includes('late-plan'));
  });

  await part('tabs', async () => {
    const c = await context(null, work('guest')), a = await tab(c), b = await tab(c); await a.waitForTimeout(300); await b.evaluate(() => window.removeEventListener('storage', onOtherTab)); /* asleep: it only finds out when it saves */
    await edit(a, () => { const s = state.subjects[0]; s.name = 'Renamed in A'; s.topics.push('Topic from A'); s.schedule['2099-01-10'].push({ id: 'na', type: 'Watch', topic: 'Topic from A', durationMin: 5, done: false }); s.topicMeta['guest-topicA'].notes = 'notes from A'; state.subjects[1].endDate = '2099-03-03'; save(); });
    await edit(b, () => { const s = state.subjects[0]; s.topics.push('Topic from B'); const l = s.schedule['2099-01-10']; l[1].done = true; l[1].doneAt = '2026-12-20'; l[1].actualSec = 300; s.topicMeta['guest-topicA'].desc = 'desc from B'; state.subjects[1].cards[0].streak = 3; state.activity['2026-12-20'] = { sec: 300 }; save(); });
    const s = await b.evaluate(() => JSON.parse(localStorage.getItem('studyHallDemo_v1'))), x = s.subjects[0], m = x.topicMeta['guest-topicA'];
    ok('two tabs, same plan: a new name in one tab survives a tick in the other', x.name === 'Renamed in A', x.name);
    ok('two tabs, same plan: topics added in both tabs are all kept, with their schedule', ['Topic from A', 'Topic from B', 'guest-topicA', 'guest-topicB'].every(t => x.topics.includes(t)) && JSON.stringify(x.schedule).includes('"na"'), x.topics);
    ok('two tabs, same topic: notes from one and the description from the other are kept', m.notes === 'notes from A' && m.desc === 'desc from B', JSON.stringify(m));
    ok('two tabs, same plan: the tick and its time are kept', x.schedule[D1].find(y => y.id === 'guest1y').done && x.schedule[D1].find(y => y.id === 'guest1y').actualSec === 300 && s.activity['2026-12-20'].sec === 300);
    ok('two tabs, other plan: a new end date and a card review are both kept', s.subjects[1].endDate === '2099-03-03' && s.subjects[1].cards[0].streak === 3);
  });
  await part('video and move', async () => {
    const c = await context(null, work('guest')), a = await tab(c), b = await tab(c); await a.waitForTimeout(300); await b.evaluate(() => window.removeEventListener('storage', onOtherTab));
    const moved = await a.evaluate(() => { const s = state.subjects[1]; moveTopic('guest2', 'guest-topicB', '2099-01-20'); save(); return Object.keys(s.schedule).filter(d => s.schedule[d].some(x => x.id === 'guest2z')).join(); });
    await b.evaluate(() => { applyVideo(state.subjects[1], 'guest-topicB', { id: 'abcdefghijk', title: 'Chosen', channel: 'c', durationSec: 1500, embeddable: true }); save(); });
    const at = await b.evaluate(() => Object.entries(JSON.parse(localStorage.getItem('studyHallDemo_v1')).subjects[1].schedule).flatMap(([d, l]) => l.filter(x => x.id === 'guest2z').map(x => [d, x.video && x.video.id, x.durationMin].join())).join('|'));
    ok('two tabs: a topic moved in one keeps the video chosen in the other', moved !== '2099-01-11' && at === moved + ',abcdefghijk,25', moved + ' / ' + at);
  });
  await part('two days', async () => {
    const g = work('guest'), y = g.subjects[0].schedule[D1].pop(); g.subjects[0].schedule[D1].push({ ...y }); g.subjects[0].schedule[D2].push({ ...y }); const c = await context(null, g), a = await tab(c), b = await tab(c); await a.waitForTimeout(300);
    await edit(a, () => { const f = findBlock('guest1y', 'guest1'); setDone(f.a, true); f.a.actualSec = 600; f.a.correct = { 0: true }; save(); }); await b.waitForFunction(() => JSON.stringify(state).includes('600')); await b.evaluate(() => window.removeEventListener('storage', onOtherTab));
    await edit(a, () => { state.subjects[0].name = 'Renamed'; save(); }); await edit(b, () => { state.subjects[0].endDate = '2099-03-03'; save(); });
    const got = await b.evaluate(() => { const s = JSON.parse(localStorage.getItem('studyHallDemo_v1')).subjects[0]; return Object.entries(s.schedule).flatMap(([d, l]) => l.filter(x => x.id === 'guest1y').map(x => [d, x.done, x.actualSec, !!(x.correct && x.correct[0])].join())).join('|') + '|' + s.name + s.endDate; });
    ok('a block that an older version left on two days keeps the work done on it', got === D2 + ',true,600,true|Renamed2099-03-03', got);
  });
  await part('devices', async () => {
    const srv = fakeFirebase(); account(srv, 'ann'); const a = await device(srv, 'ann', { mine: 1 }), b = await device(srv, 'ann'); const net = (p, on) => { p.context().__off = !on; };
    ok('a second device gets the plans, progress and time', JSON.parse(await shot(b)).plans[0].blocks.join() === JSON.parse(await shot(a)).plans[0].blocks.join() && (await shot(b)).includes('"sec\\":1203'), await shot(b));
    net(a, false); net(b, false);
    await edit(a, () => { const s = state.subjects[0]; s.name = 'Renamed on the laptop'; s.endDate = '2099-04-04'; s.topics.push('Laptop topic'); s.topicMeta['ann-topicA'].notes = 'laptop notes'; s.schedule['2099-01-10'][1].qa = { 0: 'answered' }; state.assignments[0].due = '2099-01-09'; save(); }); await sync(a);
    await b.waitForTimeout(20); await edit(b, () => { const s = state.subjects[0]; s.schedule['2099-01-10'][0].actualSec = 1500; s.topics.push('Phone topic'); s.topicMeta['ann-topicB'] = { notes: 'phone notes' }; state.assignments[0].title = 'Essay, final'; state.quickTasks.push({ id: 'ph', text: 'from phone', done: false }); save(); }); await sync(b);
    for (const [n, p, words] of [['laptop', a, ['laptop notes', 'Laptop topic', '2099-01-09']], ['phone', b, ['phone notes', 'Phone topic', 'Essay, final', 'from phone']]]) {
      const was = await shot(p); await p.reload(); await p.waitForSelector('#navDash'); const text = await p.evaluate(() => localStorage.getItem('studyHallDemo_acct_ann') + JSON.stringify(state)); ok(n + ' offline: its own edits are all there after a reload, before reconnecting', await shot(p) === was && words.every(x => text.split(x).length > 2), await shot(p)); }
    net(a, true); net(b, true);
    for (const p of [a, b, a]) { await sync(p); await synced(p); } await a.waitForTimeout(200);
    for (const [n, p] of [['laptop', a], ['phone', b]]) { const s = await p.evaluate(() => state), x = s.subjects.find(y => y.id === 'ann1');
      ok(n + ' after reconnecting: the new name and end date are kept although the other device saved later', x.name === 'Renamed on the laptop' && x.endDate === '2099-04-04', x.name + x.endDate);
      ok(n + ' after reconnecting: topics and notes of both devices are kept', x.topics.includes('Laptop topic') && x.topics.includes('Phone topic') && x.topicMeta['ann-topicA'].notes === 'laptop notes' && x.topicMeta['ann-topicB'].notes === 'phone notes', JSON.stringify([x.topics, x.topicMeta]));
      ok(n + ' after reconnecting: practice answers and study time on the same day are both kept', JSON.stringify(x.schedule[D1]).includes('answered') && x.schedule[D1][0].actualSec === 1500, JSON.stringify(x.schedule[D1]));
      ok(n + ' after reconnecting: a new due date and a new title of one assignment are both kept', s.assignments[0].due === '2099-01-09' && s.assignments[0].title === 'Essay, final' && s.quickTasks.length === 2, JSON.stringify(s.assignments)); }
    ok('the attached file is still on the device that has it', (await shot(a)).includes(body('ann')));
  });

  await part('accounts apart', async () => {
    const srv = fakeFirebase(); account(srv, 'ann'); account(srv, 'bob'); const p = await tab(await context(srv, work('guest'))), guest = await shot(p), was = {};
    for (const who of ['ann', 'bob']) { await signIn(p, who); await p.click('text=Start with my account only'); await synced(p); ok('own computer: ' + who + ' starts without anybody else’s work', JSON.parse(await shot(p)).plans.length === 0); await restore(p, JSON.stringify(work(who))); await sync(p); await synced(p); was[who] = await shot(p); await signOut(p); await out(p); ok('own computer: after ' + who + ' signs out the guest work is exactly as before', await shot(p) === guest); }
    for (const who of ['ann', 'bob', 'ann', 'bob']) { await signIn(p, who); await p.waitForFunction(() => state.subjects.length === 2 && StudyHallAccounts.verified()); await signOut(p); await out(p); }
    for (const who of ['ann', 'bob']) { await signIn(p, who); await synced(p); ok('after switching quickly ' + who + ' still has exactly the same work and file', await shot(p) === was[who], await shot(p)); const other = who === 'ann' ? 'bob' : 'ann', c = JSON.stringify(await cloud(srv, who)); ok('and the account of ' + who + ' holds nothing of the others', !c.includes(other + '-') && !c.includes('guest-')); await signOut(p); await out(p); }
    ok('the guest work and its file came through all of it unchanged', await shot(p) === guest);
  });
  for (const method of ['GET', 'PATCH']) await part('late reply', async () => {
    const srv = fakeFirebase(); account(srv, 'ann'); account(srv, 'bob'); const p = await device(srv, 'ann', { mine: 1, guest: work('guest') }), h = await hold(p, '**/documents/users/ann**', method);
    await edit(p, () => { state.quickTasks.push({ id: 'l', text: 'ann-late', done: false }); save(); }); await saveNow(p); await h.started; await p.evaluate(() => { StudyHallAccounts.act('signOutAnyway'); }); await out(p);
    await signIn(p, 'bob'); await p.click('text=Start with my account only'); await synced(p); h.go(); await p.waitForTimeout(500);
    ok('a reply (' + method + ') for ann that arrives after bob signed in changes nothing of bob', (await shot(p)).includes('"plans":[]') && !(await p.evaluate(() => localStorage.getItem('studyHallDemo_acct_bob') || '')).includes('ann-'));
    await signOut(p); await out(p); await signIn(p, 'ann'); await synced(p); ok('and ann’s last change is still there after coming back (' + method + ')', (await shot(p)).includes('ann-late') && JSON.stringify(await cloud(srv, 'ann')).includes('ann-late'));
  });

  await part('shared computer', async () => {
    const srv = fakeFirebase(); account(srv, 'ann'); account(srv, 'bob'); const p = await tab(await context(srv, work('guest'))), guest = await shot(p); await signIn(p, 'ann', true); await synced(p); await restore(p, JSON.stringify(work('ann'))); await sync(p); await synced(p);
    ok('shared computer: the file works while signed in', (await shot(p)).includes(body('ann')));
    /* a change made while the sign-out is still saving */
    let h = await hold(p, '**/documents/users/ann**', 'PATCH'); await edit(p, () => { state.quickTasks.push({ id: 'one', text: 'ann-one', done: false }); save(); }); await signOut(p); await h.started; await edit(p, () => { state.quickTasks.push({ id: 'two', text: 'ann-two', done: false }); save(); }); h.go();
    await p.waitForFunction(() => !StudyHallAccounts.active() || document.body.innerText.includes('Sign out anyway')); const left = await p.evaluate(() => !StudyHallAccounts.active());
    ok('shared computer: work done while the sign-out is saving reaches the account, or the student is asked', !left || JSON.stringify(await cloud(srv, 'ann')).includes('ann-two'), left);
    if (!left) { await p.evaluate(() => { StudyHallAccounts.act('signOutAnyway'); }); await out(p); }
    ok('shared computer: nothing of ann is left on it', !/ann[-1@]|annfile/.test(await disk(p)) && !(await disk(p)).includes(Buffer.from('file of ann').toString('base64'))); ok('shared computer: the guest work is unchanged', await shot(p) === guest);
    /* a file still being read when the student leaves */
    await signIn(p, 'ann', true); await synced(p); await p.evaluate(() => { const r = FileReader.prototype.readAsDataURL; FileReader.prototype.readAsDataURL = function (f) { setTimeout(() => r.call(this, f), 700); }; state.currentSubjectId = state.subjects[0].id; subjectTab = 'materials'; state.view = 'subject'; render(); });
    await p.setInputFiles('#subFile', { name: 'ann-secret.txt', mimeType: 'text/plain', buffer: Buffer.from('ann-secret-body') }); await signOut(p); await out(p); await p.waitForTimeout(1200);
    ok('shared computer: a file still being read at sign-out is not left on it', !(await disk(p)).includes(Buffer.from('ann-secret-body').toString('base64')) && !(await disk(p)).includes('ann-secret'), (await p.evaluate(() => idbKeys())).join());
  });
  await part('shared, not saved', async () => {
    const srv = fakeFirebase(); account(srv, 'ann'); const p = await tab(await context(srv)); await signIn(p, 'ann', true); await synced(p); srv.quota = true;
    await edit(p, () => { state.quickTasks.push({ id: 'only', text: 'ann-only-a-task', done: false }); save(); }); await signOut(p);
    ok('shared computer without a connection: a task alone is also reason to ask before losing it', await asks(p) && (await shot(p)).includes('ann-only-a-task'));
    srv.quota = false; if (await p.evaluate(() => StudyHallAccounts.active())) { await saveNow(p); await synced(p); } ok('and once it is saved the question goes away', await p.locator('text=Sign out anyway').count() === 0 && JSON.stringify(await cloud(srv, 'ann')).includes('ann-only-a-task'));
  });
  await part('no answer', async () => {
    const srv = fakeFirebase(); account(srv, 'ann'); const p = await device(srv, 'ann', { shared: true }), h = await hold(p, '**/documents/users/ann**', 'GET'); await edit(p, () => { state.quickTasks.push({ id: 'sl', text: 'ann-slow', done: false }); save(); }); await signOut(p); await h.started;
    ok('a server that never answers: sign-out offers a way out within 20 seconds and keeps the work', await p.waitForSelector('text=Sign out anyway', { timeout: 20000 }).then(() => true, () => false) && (await shot(p)).includes('ann-slow'));
    h.go(); await p.waitForFunction(() => !document.body.innerText.includes('Sign out anyway'), null, { timeout: 5000 }).catch(() => {}); ok('and a late answer still saves the work and takes the question away', await p.locator('text=Sign out anyway').count() === 0 && JSON.stringify(await cloud(srv, 'ann')).includes('ann-slow'));
  });
  await part('shared, deletion not saved', async () => {
    const srv = fakeFirebase(); account(srv, 'ann'); const p = await tab(await context(srv)); await signIn(p, 'ann', true); await synced(p); await edit(p, () => { state.quickTasks.push({ id: 'gone', text: 'ann-gone', done: false }); save(); }); await sync(p); await synced(p);
    p.context().__off = true; await edit(p, () => { state.quickTasks = []; save(); }); await signOut(p); ok('shared computer without a connection: deleting the last task is also reason to ask before losing that change', await asks(p));
    p.context().__off = false; if (await p.evaluate(() => StudyHallAccounts.active())) { await signOut(p); await out(p); } await signIn(p, 'ann', true); await synced(p); ok('and with a connection the deleted task stays deleted', !(await shot(p)).includes('ann-gone') && !JSON.stringify(await cloud(srv, 'ann')).includes('ann-gone'));
  });
  await part('file during sync', async () => {
    const srv = fakeFirebase(); account(srv, 'ann'); const p = await device(srv, 'ann', { mine: 1 }); await p.evaluate(() => { const r = FileReader.prototype.readAsDataURL; FileReader.prototype.readAsDataURL = function (f) { setTimeout(() => r.call(this, f), 900); }; state.currentSubjectId = 'ann1'; subjectTab = 'materials'; state.view = 'subject'; render(); });
    const env = await S.decode(srv.docs.ann.blob); env.state.subjects.find(s => s.id === 'ann1').name = 'Changed on the phone'; env.meta = { t: Date.now() + 5, s: { ann1: Date.now() + 5 } }; srv.docs.ann = { blob: await S.encode(env), t: '2026-12-14T00:00:00Z' };
    await p.setInputFiles('#subFile', { name: 'new.txt', mimeType: 'text/plain', buffer: Buffer.from('new file') }); await saveNow(p); await p.waitForFunction(() => state.subjects.some(s => s.name === 'Changed on the phone')); await p.waitForTimeout(1300);
    ok('a file attached while a sync brings changes is really added', (await shot(p)).includes(Buffer.from('new file').toString('base64')), (await p.evaluate(() => document.getElementById('toast').textContent)));
  });

  await part('closing', async () => {
    const srv = fakeFirebase(); account(srv, 'ann'); const p = await device(srv, 'ann', { mine: 1 }), c = p.context(), h = await hold(p, '**/documents/users/ann**', 'PATCH');
    await edit(p, () => { state.subjects = state.subjects.filter(s => s.id !== 'ann2'); state.quickTasks.push({ id: 'cl', text: 'ann-closing', done: false }); save(); }); await saveNow(p); await h.started; const want = await shot(p); await p.close(); h.go();
    const q = await tab(c); await q.waitForTimeout(1800); await sync(q); await synced(q); const s = await cloud(srv, 'ann');
    ok('page closed in the middle of a sync: nothing is lost, and the deleted plan stays deleted', await shot(q) === want && s.subjects.map(x => x.id).join() === 'ann1' && JSON.stringify(s).includes('ann-closing'), await shot(q));
  });
  await part('full', async () => {
    const srv = fakeFirebase(); account(srv, 'ann'); const p = await device(srv, 'ann', { mine: 1 }), was = JSON.stringify((await cloud(srv, 'ann')).subjects.map(s => s.id));
    await p.evaluate(() => { window.full = true; const o = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (window.full && /_acct_/.test(k)) throw new DOMException('full', 'QuotaExceededError'); return o.call(this, k, v); }; }); srv.quota = true;
    await edit(p, () => { state.quickTasks.push({ id: 'fu', text: 'ann-while-full', done: false }); save(); }); await signOut(p);
    ok('full browser and no connection: sign-out asks before dropping work that is stored nowhere', await asks(p) && (await shot(p)).includes('ann-while-full'));
    srv.quota = false; if (await p.evaluate(() => StudyHallAccounts.active())) { await signOut(p); await out(p); } ok('full browser: with a connection the work goes to the account first', JSON.stringify(await cloud(srv, 'ann')).includes('ann-while-full')); ok('full browser: no plan disappears from the account', JSON.stringify((await cloud(srv, 'ann')).subjects.map(s => s.id)) === was);
  });

  await part('timer', async () => {
    for (const shared of [true, false]) {
      const srv = fakeFirebase(); account(srv, 'ann'); const p = await device(srv, 'ann', { mine: 1, shared, guest: shared ? null : work('guest') }), t = shared ? 'shared computer' : 'own computer';
      await p.evaluate(() => { toggleStopwatch('start'); state.stopwatch.lastStart -= 1800e3; save(); }); await signOut(p); await out(p); const act = s => Object.keys(s.activity).filter(d => d !== '2026-12-01').reduce((n, d) => n + s.activity[d].sec, 0), n = act(await cloud(srv, 'ann'));
      ok(t + ': half an hour on the running timer is recorded in the account at sign-out', n >= 1800 && n < 1810, n); ok(t + ': it is not added to the guest', act(await p.evaluate(() => state)) === 0 && !(await p.evaluate(() => state.stopwatch.running)));
      await signIn(p, 'ann'); await synced(p); await p.waitForTimeout(1100); const again = act(await p.evaluate(() => state)); ok(t + ': and after signing in again it was counted once', again === n && !(await p.evaluate(() => state.stopwatch.running)), again);
    }
    const srv = fakeFirebase(); account(srv, 'ann'); const p = await tab(await context(srv, work('guest'))); await p.evaluate(() => { toggleStopwatch('start'); state.stopwatch.lastStart -= 600e3; save(); }); await signIn(p, 'ann'); await p.click('text=Start with my account only'); await synced(p);
    const g = await p.evaluate(() => JSON.parse(localStorage.getItem('studyHallDemo_v1'))), sec = Object.keys(g.activity).filter(d => d !== '2026-12-01').map(d => g.activity[d].sec).join(); ok('a guest timer still running at sign-in is recorded for the guest and stops', !g.stopwatch.running && +sec >= 600 && +sec < 610, sec + g.stopwatch.running);
  });
  await part('clock', async () => {
    const p = await tab(await context(null, work('guest'))); await p.evaluate(() => { toggleStopwatch('start'); state.stopwatch.lastStart += 3600e3; toggleStopwatch('start'); }); /* the clock went back an hour while the timer ran */
    ok('clock set back while the timer runs: no time already shown or recorded is taken away', await p.evaluate(() => state.stopwatch.elapsed >= 0 && Object.values(state.activity).every(x => !(x.sec < 0))), await p.evaluate(() => state.stopwatch.elapsed));
    const srv = fakeFirebase(); account(srv, 'ann'); const a = await device(srv, 'ann', { mine: 1 }), future = Date.now() + 400 * 864e5;
    const env = await S.decode(srv.docs.ann.blob); env.state.subjects[0].name = 'From a device with a wrong clock'; env.meta = { t: future, s: { ann1: future } }; srv.docs.ann = { blob: await S.encode(env), t: '2026-12-14T00:00:00Z' }; await sync(a); await synced(a);
    const e2 = await S.decode(srv.docs.ann.blob); e2.state.subjects[0].name = 'Older edit'; srv.docs.ann = { blob: await S.encode(e2), t: '2026-12-15T00:00:00Z' }; await edit(a, () => { state.subjects[0].name = 'Newest edit'; save(); }); await sync(a); await synced(a);
    ok('a device whose clock was far ahead does not win over a later edit for ever', (await cloud(srv, 'ann')).subjects[0].name === 'Newest edit', (await cloud(srv, 'ann')).subjects[0].name);
  });
  if (!ran) ok('ONLY=' + only + ' matches a part of this test', false);
  await browser.close(); server.close(); ok('no page errors', errs.length === 0, errs.join(' | '));
  console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
