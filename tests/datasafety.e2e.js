#!/usr/bin/env node
// Saved-data safety: a student's plans must survive a full browser, damaged storage, two tabs and a restore, and a shared computer must keep nothing.
// The real app in a browser against a FAKE Firebase. Run: NODE_PATH=$(npm root -g) node tests/datasafety.e2e.js [index.html]
/* Saving to the account has no button. Coming back online saves right away, which is what a test uses to not wait a minute. */ const saveNow = p => p.evaluate(() => { window.dispatchEvent(new Event('online')); });
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs'); const http = require('http');
const { fakeFirebase } = require('./lib/fake-firebase'); const S = require('../sync.js');
const indexPath = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')), root = path.dirname(indexPath); let PAGE = '';
const server = http.createServer((req, res) => { const f = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
let pass = 0, fail = 0; const ok = (n, c, d) => { if (c) { pass++; console.log('PASS ' + n); } else { fail++; console.log('FAIL ' + n + (d !== undefined ? '  [' + d + ']' : '')); } };
const subj = (id, name) => ({ id, name, topics: ['T-' + name], schedule: {}, cards: [], materials: [], topicMeta: {}, endDate: '2099-01-30', difficulty: 'Moderate', mode: 'topics' });
const guest = (...s) => ({ subjects: s, quickTasks: [], settings: { themeColor: '#121214', autoAccent: true }, logged: {}, stopwatch: { elapsed: 0, loggedToday: 0, running: false, lastStart: 0 } });
const UID = 'u1', KEY = 'studyHallDemo_acct_u1';
const PNG = 'data:text/plain;base64,' + Buffer.from('secret essay').toString('base64');

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); PAGE = 'http://127.0.0.1:' + server.address().port + '/' + path.basename(indexPath);
  const browser = await chromium.launch(); const errs = [];
  const context = async srv => { const c = await browser.newContext({ viewport: { width: 900, height: 1000 }, serviceWorkers: 'block' }); /* These checks use the account card with its own form (flag profileMenu off, the way back). The saving code is the same; the new screens are in profile.e2e.js. */ await c.addInitScript(() => { try { const k = 'studyHallDemo_flags', f = JSON.parse(localStorage.getItem(k) || '{}'); if (!('profileMenu' in f)) { f.profileMenu = false; localStorage.setItem(k, JSON.stringify(f)); } } catch (e) {} }); await c.route(/workers\.dev/, r => r.abort()); if (srv) await srv.attach(c); return c; };
  const tab = async (c, q = '') => { const p = await c.newPage(); p.on('pageerror', e => errs.push(String(e))); await p.goto(PAGE + q); await p.waitForSelector('#navDash'); return p; };
  const names = p => p.evaluate(() => state.subjects.map(s => s.name).sort().join());
  /* a verified account with these plans in the cloud, and its owner signed in on a new device */
  const cloud = async (srv, ...plans) => { srv.users[UID] = { uid: UID, email: 'a@b.co', pw: 'pw-123456', verified: true }; srv.docs[UID] = { blob: await S.encode({ state: guest(...plans), meta: { t: 1, s: {} } }), t: '2026-12-13T00:00:00Z' }; };
  const inCloud = async srv => (await S.decode(srv.docs[UID].blob)).state.subjects.map(s => s.name).sort().join();
  const signIn = async (p, shared) => { await p.click('#navSet'); await p.fill('#acctEmail', 'a@b.co'); await p.fill('#acctPw', 'pw-123456'); if (shared) await p.check('#acctShared'); await p.click('button:text-is("Sign in")'); };
  const synced = async p => { const r = p.waitForResponse(/documents\/users/, { timeout: 1500 }).catch(() => {}); await saveNow(p); await r; await p.waitForTimeout(300); }; /* no answer: nothing may be sent right now */
  const only = process.env.ONLY; const part = async (name, fn) => { if (only && !name.includes(only)) return; try { await fn(); } catch (e) { ok(name + ': ran to the end', false, String(e).slice(0, 300)); } };

  // ---- 1. sync never mistakes missing local data for deletions
  await part('full', async () => {
    const srv = fakeFirebase(); await cloud(srv, subj('p1', 'Biology'), subj('p2', 'Chemistry')); const c = await context(srv); const p = await tab(c);
    /* a browser with no room for the plans: writing the account's plans fails, everything else works */
    await c.addInitScript(k => { if (window.__room) return; const set = Storage.prototype.setItem; Storage.prototype.setItem = function (a, b) { if (a === k && !sessionStorage.getItem('__room') && String(b).includes('Biology')) throw new DOMException('full', 'QuotaExceededError'); return set.call(this, a, b); }; }, KEY);
    await p.reload(); await p.waitForSelector('#navDash'); await signIn(p); await p.waitForFunction(() => state.subjects.length === 2);
    ok('full browser: the plans still show', await names(p) === 'Biology,Chemistry');
    await p.reload(); await p.waitForSelector('#navDash'); await p.waitForTimeout(2200); await synced(p);
    ok('full browser: a reload does not delete the plans from the account', await inCloud(srv) === 'Biology,Chemistry', await inCloud(srv));
    ok('full browser: the plans come back', await names(p) === 'Biology,Chemistry', await names(p)); await c.close();
  });
  for (const [what, bad] of [['cut-off text', '{"subjects":[{"id":"p1"'], ['missing', null], ['not a plan list', '{"subjects":"x"}'], ['null', 'null']]) await part('damaged', async () => {
    const srv = fakeFirebase(); await cloud(srv, subj('p1', 'Biology'), subj('p2', 'Chemistry')); const c = await context(srv); const p = await tab(c); await signIn(p); await p.waitForFunction(() => state.subjects.length === 2); await p.waitForTimeout(300);
    await p.evaluate(([k, b]) => { b === null ? localStorage.removeItem(k) : localStorage.setItem(k, b); }, [KEY, bad]);
    await p.reload(); await p.waitForSelector('#navDash'); await p.waitForTimeout(2200);
    ok('damaged account copy (' + what + '): the account keeps every plan', await inCloud(srv) === 'Biology,Chemistry', await inCloud(srv));
    ok('damaged account copy (' + what + '): the plans come back on this device', await names(p) === 'Biology,Chemistry', await names(p)); await c.close();
  });
  await part('deleting', async () => {
    const srv = fakeFirebase(); await cloud(srv, subj('p1', 'Biology'), subj('p2', 'Chemistry')); const c = await context(srv); const p = await tab(c); await signIn(p); await p.waitForFunction(() => state.subjects.length === 2); await p.waitForTimeout(300);
    await p.evaluate(() => doDelete('p1')); await synced(p);
    ok('a plan the student really deletes is still deleted from the account', await inCloud(srv) === 'Chemistry', await inCloud(srv)); await c.close();
  });
  await part('account copy only', async () => {
    const srv = fakeFirebase(); await cloud(srv, subj('p1', 'Biology'), subj('p2', 'Chemistry')); const c = await context(srv); const p = await tab(c);
    await p.evaluate(s => { localStorage.setItem('studyHallDemo_v1', s); }, JSON.stringify(guest(subj('g1', 'Guest plan')))); await p.reload(); await p.waitForSelector('#navDash');
    await signIn(p); await p.click('text=Add my plans'); await p.waitForSelector('text=Use my account copy only');
    await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await p.waitForTimeout(400);
    ok('while the student chooses, nothing is combined in the background', await inCloud(srv) === 'Biology,Chemistry', await inCloud(srv));
    srv.quota = true; await p.click('text=Use my account copy only'); await p.waitForSelector('text=saving to your account is paused');
    ok('"Use my account copy only" without a connection to the account changes nothing and asks again', await names(p) === 'Guest plan' && await p.evaluate(k => localStorage.getItem(k).includes('Guest plan'), KEY) && await p.locator('text=Use my account copy only').count() === 1, await names(p)); srv.quota = false;
    /* the worst case: a base is there all the same */
    await p.evaluate(b => localStorage.setItem('studyHallDemo_acct_u1_base', b), JSON.stringify({ v: 2, state: S.syncable(guest(subj('p1', 'Biology'), subj('p2', 'Chemistry'))), meta: { t: 1, s: {} } }));
    await p.click('text=Use my account copy only'); await p.waitForFunction(() => state.subjects.length === 2, null, { timeout: 4000 }).catch(() => {});
    ok('"Use my account copy only" keeps every plan in the account and shows them', await inCloud(srv) === 'Biology,Chemistry' && await names(p) === 'Biology,Chemistry', await inCloud(srv) + ' / ' + await names(p)); await c.close();
  });
  await part('old base', async () => {
    const srv = fakeFirebase(); await cloud(srv, subj('p1', 'Biology'), subj('p2', 'Chemistry')); const c = await context(srv); const p = await tab(c); await signIn(p); await p.waitForFunction(() => state.subjects.length === 2); await p.waitForTimeout(300);
    await p.evaluate(([k, s]) => { const b = JSON.parse(localStorage.getItem(k + '_base')); delete b.v; localStorage.setItem(k + '_base', JSON.stringify(b)); localStorage.setItem(k, s); }, [KEY, JSON.stringify(guest(subj('p2', 'Chemistry')))]);
    await p.reload(); await p.waitForSelector('#navDash'); await p.waitForTimeout(2200);
    ok('a browser that lost a plan to the old bug gets it back', await inCloud(srv) === 'Biology,Chemistry' && await names(p) === 'Biology,Chemistry', await inCloud(srv));
    await p.evaluate(() => { doDelete('p1'); doDelete('p2'); }); await p.reload(); await p.waitForSelector('#navDash'); await p.waitForTimeout(2200);
    ok('deleting every plan and reloading before it synced still deletes it', await inCloud(srv) === '', await inCloud(srv)); await c.close();
  });
  await part('full session', async () => {
    const srv = fakeFirebase(); await cloud(srv, subj('p1', 'Biology'), subj('p2', 'Chemistry')); const c = await context(srv);
    await c.addInitScript(k => { const set = Storage.prototype.setItem; Storage.prototype.setItem = function (a, b) { if (a === k && String(b).includes('Biology')) throw new DOMException('full', 'QuotaExceededError'); return set.call(this, a, b); }; }, KEY);
    const p = await tab(c); await signIn(p); await p.waitForFunction(() => state.subjects.length === 2); await p.waitForTimeout(300); await synced(p); /* the app fills in missing fields of the test plans; let that settle */
    const env = await S.decode(srv.docs[UID].blob); env.state.subjects = [Object.assign(env.state.subjects.find(s => s.id === 'p1'), { name: 'Biology edited on the phone' })]; env.meta = { t: 5, s: { p1: 5 } }; srv.docs[UID] = { blob: await S.encode(env), t: '2026-12-14T00:00:00Z' };
    await synced(p); ok('full browser: an edit and a deletion from the phone are kept while the page stays open', await inCloud(srv) === 'Biology edited on the phone' && await names(p) === 'Biology edited on the phone', await inCloud(srv)); await c.close();
  });
  await part('tabs', async () => {
    const srv = fakeFirebase(); await cloud(srv, subj('p1', 'Biology')); const c = await context(srv); const a = await tab(c); await signIn(a); await a.waitForFunction(() => state.subjects.length === 1); await a.waitForTimeout(300);
    const b = await tab(c); await b.waitForTimeout(1800);
    /* another device adds a plan; tab A picks it up; tab B is asleep, so it never hears about it, and then syncs its own change */
    await b.evaluate(() => { window.addEventListener('storage', e => e.stopImmediatePropagation(), true); window.removeEventListener('storage', onOtherTab); });
    const env = await S.decode(srv.docs[UID].blob); env.state.subjects.push(subj('p9', 'From phone')); srv.docs[UID] = { blob: await S.encode(env), t: '2026-12-14T00:00:00Z' };
    await synced(a); ok('two tabs: the first tab gets the plan from the phone', (await names(a)).includes('From phone'));
    await synced(b); ok('two tabs: a tab that slept through it does not delete it', (await inCloud(srv)).includes('From phone'), await inCloud(srv));
    ok('two tabs: and shows it', (await names(b)).includes('From phone'), await names(b)); await c.close();
  });

  // ---- 2. a shared computer keeps nothing, and a full browser does not throw away attached files
  const ESSAY = { name: 'essay.txt', mimeType: 'text/plain', buffer: Buffer.from('secret essay') };
  const files = p => p.evaluate(() => idbKeys()), attach = async (p, f = ESSAY) => { await p.evaluate(() => { state.currentSubjectId = state.subjects[0].id; subjectTab = 'materials'; state.view = 'subject'; render(); }); const n = await p.evaluate(() => state.subjects[0].materials.length); await p.setInputFiles('#subFile', f); await p.waitForFunction(k => state.subjects[0].materials.length > k, n); };
  await part('shared', async () => {
    const srv = fakeFirebase(); await cloud(srv, subj('p1', 'Biology')); const c = await context(srv); const p = await tab(c); await signIn(p, true); await p.waitForFunction(() => state.subjects.length === 1);
    await attach(p); const disk = () => p.evaluate(async () => JSON.stringify(Object.entries(localStorage)) + JSON.stringify(await idbKeys())); const own = () => p.evaluate(() => state.subjects[0].materials[0].dataUrl || '');
    ok('shared computer: an attached file is never written to the computer', (await files(p)).length === 0, (await files(p)).join());
    ok('shared computer: the file can still be used', (await own()).includes(Buffer.from('secret essay').toString('base64')));
    /* another device changes the plan: taking that change over must not cost the file */
    const env = await S.decode(srv.docs[UID].blob); env.state.subjects[0].name = 'Biology 2'; env.meta = { t: Date.now() + 9e5, s: { p1: Date.now() + 9e5 } }; srv.docs[UID] = { blob: await S.encode(env), t: '2026-12-14T00:00:00Z' };
    await synced(p); ok('shared computer: a sync that changes the plan keeps the file', await names(p) === 'Biology 2' && (await own()).length > 0, await names(p));
    ok('the file itself is not sent to the account', !srv.docs[UID].blob.includes(Buffer.from('secret essay').toString('base64')));
    await p.reload(); await p.waitForSelector('#navDash'); ok('shared computer: the file survives a reload of the tab', (await own()).length > 0);
    await p.evaluate(() => { vcPut('biology 2|t-biology', [{ id: 'x' }]); STORE.setItem(STORE_KEY + '_corrupt_backup', 'Biology'); });
    let answer; await c.route(/workers\.dev/, async r => { await new Promise(go => { answer = go; }); await r.fulfill({ json: { items: [{ id: 'abcdefghijk', title: 'v', channel: 'c', thumb: 'https://i.ytimg.com/vi/abcdefghijk/mqdefault.jpg', durationSec: 60, embeddable: true }] }, headers: { 'access-control-allow-origin': '*' } }); });
    await p.evaluate(() => { loadVideos('p1', 'T-Biology', true); }); await p.waitForTimeout(200);
    await p.evaluate(() => StudyHallAccounts.act('signOut')); await p.waitForFunction(() => !StudyHallAccounts.active()); const asked = !!answer; if (answer) answer(); await p.waitForTimeout(300);
    ok('shared computer: a video search was still running at sign-out', asked);
    const left = await disk(), ses = await p.evaluate(() => Object.keys(sessionStorage).filter(k => /^studyHallDemo_/.test(k)).join());
    ok('shared computer: after sign-out no plan, topic, email or file is left', !/Biology|a@b\.co|rt-u1/.test(left) && left.endsWith('[]') && ses === '', left.slice(0, 200) + ses); await c.close();
  });
  await part('damaged shared', async () => {
    const srv = fakeFirebase(); await cloud(srv, subj('p1', 'Biology')); const c = await context(srv); const p = await tab(c); await signIn(p, true); await p.waitForFunction(() => state.subjects.length === 1);
    await p.evaluate(k => sessionStorage.setItem(k, '{"subjects":[{"name":"Biology"'), KEY); await p.reload(); await p.waitForSelector('#navDash');
    ok('shared computer: the copy of damaged plans stays in the tab too', await p.evaluate(k => !JSON.stringify(Object.entries(localStorage)).includes('Biology') && sessionStorage.getItem(k + '_corrupt_backup').includes('Biology'), KEY)); await c.close();
  });
  const seeded = async (s, extra) => { const c = await context(); await c.addInitScript(([s, extra]) => { if (localStorage.getItem('__s')) return; localStorage.setItem('__s', '1'); localStorage.setItem('studyHallDemo_v1', JSON.stringify(s)); Object.entries(extra || {}).forEach(([k, v]) => localStorage.setItem(k, v)); }, [s, extra]); return c; };
  await part('no room', async () => {
    /* a browser without IndexedDB (some private windows) and room for the plans but not for a file */
    const c = await seeded(guest(subj('p1', 'Biology')), { studyHallDemo_videoCache_v1: '{"old":{"at":1}}' });
    await c.addInitScript(() => { IDBFactory.prototype.open = () => { throw new Error('blocked'); }; const set = Storage.prototype.setItem; Storage.prototype.setItem = function (a, b) { if (String(b).length > 20000) throw new DOMException('full', 'QuotaExceededError'); return set.call(this, a, b); }; });
    const p = await tab(c); await attach(p, { name: 'big.txt', mimeType: 'text/plain', buffer: Buffer.alloc(30000, 'x') });
    const st = await p.evaluate(() => ({ mem: (state.subjects[0].materials[0].dataUrl || '').length, disk: JSON.parse(localStorage.getItem('studyHallDemo_v1')).subjects[0].materials.map(m => m.name + m.dataUrl + m.syncedNameOnly).join(), cache: localStorage.getItem('studyHallDemo_videoCache_v1'), msg: document.getElementById('toast').textContent, exp: null }));
    ok('no room for a file: the plan is saved and the file stays usable until the page closes', st.mem > 30000 && st.disk === 'big.txtnulltrue' && /1 attached file will be gone/.test(st.msg), JSON.stringify(st));
    ok('no room: saved video results are given up before anything of the student', st.cache === null);
    ok('no room for a file: a backup made now still has it', await p.evaluate(async () => (await stateWithFiles()).subjects[0].materials[0].dataUrl.length > 30000)); await c.close();
  });
  await part('files wait for the account', async () => {
    const srv = fakeFirebase(); await cloud(srv, Object.assign(subj('p1', 'Biology'), { materials: [{ id: 'f1', name: 'notes.txt', isFile: true, stored: 'idb' }] })); const c = await context(srv), p = await tab(c); await signIn(p); await p.waitForFunction(() => state.subjects.length === 1); await p.waitForTimeout(300);
    await p.evaluate(async k => { await idbTx('readwrite', st => st.put({ id: 'f1', dataUrl: 'data:,x', t: 1 })); localStorage.removeItem(k); localStorage.removeItem(k + '_base'); }, KEY); await p.reload(); await p.waitForFunction(() => typeof state !== 'undefined' && state.subjects.length === 1, null, { timeout: 6000 });
    await p.waitForTimeout(400); ok('signed in: old files are not removed while the plans are still coming from the account', (await files(p)).join() === 'f1');
    await p.evaluate(() => idbTx('readwrite', st => st.put({ id: 'loose', dataUrl: 'data:,x', t: 1 }))); await p.reload(); await p.waitForTimeout(2400); ok('signed in: files nothing names are removed after the sync', (await files(p)).join() === 'f1', (await files(p)).join()); await c.close();
  });
  await part('unused files', async () => {
    const c = await seeded(guest()); const p = await tab(c); const put = (id, days) => p.evaluate(([id, days]) => idbTx('readwrite', st => st.put({ id, dataUrl: 'data:,x', t: Date.now() - days * 864e5 })), [id, days]);
    await put('fresh', 1); await put('stale', 8); await put('acct', 30); await p.evaluate(() => localStorage.setItem('studyHallDemo_acct_u9', JSON.stringify({ subjects: [{ materials: [{ id: 'acct' }] }] })));
    await p.reload(); await p.waitForSelector('#navDash'); await p.waitForTimeout(400); const k = (await files(p)).join();
    ok('old files nothing refers to are removed, also when there are no plans; new files and files of another account stay', k === 'acct,fresh', k);
    await p.evaluate(() => { document.body.insertAdjacentHTML('beforeend', '<input type=checkbox id=clearChk checked>'); ['studyHallDemo_names', 'studyHallDemo_videoCache_v1', 'studyHallDemo_v1_corrupt_backup', 'studyHallDemo_v1_premerge_backup'].forEach(k => localStorage.setItem(k, '{"Biology":1}')); clearAll(); }); await p.click('#cbOk'); await p.waitForTimeout(400);
    ok('Clear all data leaves no copy of the plans behind', !(await p.evaluate(() => JSON.stringify(Object.entries(localStorage)))).includes('Biology'));
    ok('Clear all data removes the files but not those of another account on this device', (await files(p)).join() === 'acct', (await files(p)).join()); await c.close();
  });

  // ---- 3. backups bring everything back, and safety copies rescue lost or damaged plans
  const full = () => Object.assign(guest(subj('p1', 'Biology')), { quickTasks: [{ id: 'q1', text: 'buy pens', done: false }], assignments: [{ id: 'a1', sid: 'p1', title: 'Essay', due: '2099-01-02', type: 'Homework', topics: [], done: false }], activity: { '2026-12-01': { sec: 3600, q: 4, c: 2 }, '2026-12-02': { sec: 600 } } });
  const imp = (p, data) => p.evaluate(async j => { state.view = 'settings'; render(); document.getElementById('importChk').checked = true; document.getElementById('importJson').value = j; await importData(); }, JSON.stringify(data));
  await part('import', async () => {
    const a = await tab(await seeded(full())), out = await a.evaluate(() => stateWithFiles()); const p = await tab(await context());
    await imp(p, out); const st = await p.evaluate(() => JSON.parse(localStorage.getItem('studyHallDemo_v1')));
    ok('a backup brings back plans, tasks, assignments and study time on a new device', st.subjects.length === 1 && st.quickTasks.length === 1 && st.assignments[0].title === 'Essay' && st.activity['2026-12-01'].sec === 3600 && st.activity['2026-12-01'].q === 4, JSON.stringify([st.assignments, st.activity]));
    await p.evaluate(() => { state.activity['2026-12-01'].sec = 5000; state.activity['2026-12-02'].sec = 60; state.assignments[0].done = true; state.subjects[0].name = 'Renamed'; save(); }); await imp(p, out);
    const s2 = await p.evaluate(() => JSON.parse(localStorage.getItem('studyHallDemo_v1')));
    ok('importing again never lowers study time, doubles anything or changes what is here', s2.activity['2026-12-01'].sec === 5000 && s2.activity['2026-12-02'].sec === 600 && s2.assignments.length === 1 && s2.assignments[0].done && s2.subjects.length === 1 && s2.subjects[0].name === 'Renamed', JSON.stringify(s2.activity));
    await imp(p, { subjects: [null, 5], quickTasks: 'x', assignments: [{ id: 'bad' }, { id: 'b2', title: 'x', due: 'soon' }, 7, { id: 'ok', title: 'No topics', due: '2099-01-03', type: 'Exam' }], activity: { nonsense: { sec: 9 }, '2026-12-03': { sec: 'lots', q: -4 }, '2026-12-04': null, __proto__: { sec: 1 } } });
    const s3 = await p.evaluate(() => { ['dashboard', 'progress', 'settings'].forEach(v => { state.view = v; render(); }); buildICS(); return JSON.parse(localStorage.getItem('studyHallDemo_v1')); });
    ok('a broken backup adds only its usable parts', s3.assignments.map(x => x.id).join() === 'a1,ok' && Object.keys(s3.activity).sort().join() === '2026-12-01,2026-12-02', JSON.stringify([s3.assignments, s3.activity])); await a.context().close(); await p.context().close();
  });
  await part('restore from file', async () => {
    const c = await context(), p = await tab(c); await p.evaluate(() => go('settings'));
    const pick = text => p.setInputFiles('#restoreFile', { name: 'study-planner.json', mimeType: 'application/json', buffer: Buffer.from(text) });
    await pick(JSON.stringify(full())); await p.waitForSelector('#cbOk');
    ok('restore from a file: asks first and says what is added, deleted homework too, and that nothing is deleted', !/json/i.test(await p.innerText('#confirmBox')) && /Nothing is deleted/.test(await p.innerText('#confirmBox')) && /homework.*including ones you deleted since.*larger total/s.test(await p.innerText('#confirmBox')) && await names(p) === '');
    await p.click('#cbOk'); await p.waitForFunction(() => state.subjects.length === 1);
    ok('restore from a file: the plans come back and are saved', await p.evaluate(() => JSON.parse(localStorage.getItem('studyHallDemo_v1')).subjects[0].name) === 'Biology' && /1 plan added/.test(await p.innerText('#toast')));
    await pick('not a backup'); await p.waitForTimeout(300);
    ok('restore from a file: a wrong file changes nothing and says so in plain words', await names(p) === 'Biology' && /not a StudyMeadow backup\. Nothing was changed/.test(await p.innerText('#toast')) && !/JSON|import/i.test(await p.innerText('.backup-card')));
    await c.close();
  });
  const reload = async p => { await p.reload(); await p.waitForSelector('#navDash'); await p.waitForTimeout(500); }, copyIds = p => p.evaluate(async () => (await copyTx('readonly', st => st.getAllKeys())).join());
  await part('copies', async () => {
    const c = await seeded(full()), p = await tab(c); await p.waitForTimeout(500); ok('a daily safety copy is made', /^studyHallDemo_v1\|day\|\d{4}-\d\d-\d\d$/.test(await copyIds(p)), await copyIds(p));
    await p.evaluate(() => idbTx('readwrite', st => st.put({ id: 'f1', dataUrl: 'data:,x', t: 1 })));
    await p.evaluate(async () => { const x = (await copiesOf(STORE_KEY))[0], d = JSON.parse(x.text); d.subjects[0].materials = [{ id: 'f1', name: 'notes.txt', isFile: true, stored: 'idb' }]; x.text = JSON.stringify(d); await copyTx('readwrite', st => st.put(x)); });
    for (const [what, bad] of [['damaged', '{"subjects":[{"id"'], ['missing', null]]) {
      await p.evaluate(b => b === null ? localStorage.removeItem('studyHallDemo_v1') : localStorage.setItem('studyHallDemo_v1', b), bad); await reload(p);
      const s = await p.evaluate(() => ({ disk: JSON.parse(localStorage.getItem('studyHallDemo_v1') || '{}'), msg: document.getElementById('toast').textContent })), k = await files(p);
      ok('guest plans ' + what + ': the safety copy brings them back and says so', s.disk.subjects && s.disk.subjects[0].name === 'Biology' && s.disk.activity['2026-12-01'].sec === 3600 && new RegExp(what).test(s.msg), JSON.stringify(s).slice(0, 300));
      ok('guest plans ' + what + ': their attached file is still there', k.join() === 'f1', k.join());
    }
    ok('the damaged text itself is kept too', (await copyIds(p)).includes('|damaged'));
    await p.evaluate(async () => { for (let i = 1; i < 9; i++) await copyTx('readwrite', st => st.put({ id: 'studyHallDemo_v1|day|x' + i, key: 'studyHallDemo_v1', kind: 'day', day: '2026-01-0' + i, at: Date.now() - i * 3 * 864e5, plans: 1, text: '{"subjects":[]}' })); }); await reload(p);
    ok('only the last 5 days are kept', (await copyIds(p)).split(',').filter(x => x.includes('|day|')).length === 5, await copyIds(p));
    await p.evaluate(async () => { doDelete('p1'); }); await reload(p); ok('a plan the student deleted does not come back by itself', await names(p) === '');
    await p.evaluate(async () => { for (const x of await copiesOf(STORE_KEY)) if (x.day.startsWith('2026-01')) { x.at = Date.now() - 60 * 864e5; await copyTx('readwrite', st => st.put(x)); } }); await reload(p); ok('copies older than 30 days are removed even when there are no plans', !(await copyIds(p)).includes('|x'), await copyIds(p));
    await p.goto(PAGE); await p.waitForSelector('#navDash'); await p.waitForTimeout(400); await p.click('#navSet'); await p.locator('button:text-is("Bring back")').first().click(); await p.waitForFunction(() => state.subjects.length === 1);
    ok('a deleted plan can be brought back from the list in Settings', await names(p) === 'Biology');
    await p.evaluate(async ([a, b1, b2]) => { state.subjects = []; save(); for (const x of await copiesOf(STORE_KEY)) await copyTx('readwrite', st => st.delete(x.id)); const put = (day, ago, subjects) => copyTx('readwrite', st => st.put({ id: STORE_KEY + '|day|' + day, key: STORE_KEY, kind: 'day', day, at: Date.now() - ago * 864e5, plans: subjects.length, text: JSON.stringify({ subjects, assignments: subjects.map(s => ({ id: 'hw-' + s.id, sid: s.id, title: 'HW ' + s.name, due: '2026-12-30', topics: [], done: false })) }) })); await put('2026-12-01', 2, [a, b1]); await put('2026-12-02', 1, [b2]); }, [subj('a', 'Algebra'), subj('b', 'Botany old'), subj('b', 'Botany new')]); await reload(p); await p.click('#navSet');
    await p.locator('.copy-row', { hasText: 'Algebra' }).getByRole('button').click(); await p.waitForFunction(() => state.subjects.length >= 1); ok('bringing back one deleted plan does not bring back another from an older copy', await names(p) === 'Algebra' && await p.evaluate(() => state.assignments.filter(x => /^hw-/.test(x.id)).map(x => x.title).join()) === 'HW Algebra', await names(p));
    await p.locator('.copy-row', { hasText: 'Botany new' }).getByRole('button').click(); await p.waitForFunction(() => state.subjects.length >= 2); ok('the other plan is still on the list, from its newer copy', (await names(p)).includes('Botany new') && !(await names(p)).includes('old'), await names(p));
    await p.evaluate(() => { state.assignments = []; state.subjects = state.subjects.filter(x => x.id === 'b'); save(); render(); }); await p.locator('.copy-row', { hasText: 'Algebra' }).getByRole('button').click(); await p.waitForFunction(() => state.subjects.length === 2); ok('deleted homework of another plan stays deleted', await p.evaluate(() => state.assignments.filter(x => /^hw-/.test(x.id)).map(x => x.title).join()) === 'HW Algebra', await p.evaluate(() => state.assignments.filter(x => /^hw-/.test(x.id)).map(x => x.title).join()));
    await p.evaluate(() => { document.getElementById('clearChk').checked = true; clearAll(); }); await p.click('#cbOk'); await p.waitForTimeout(500); ok('Clear all data removes the safety copies', await copyIds(p) === '', await copyIds(p)); await reload(p); ok('and nothing comes back afterwards', await names(p) === ''); await c.close();
  });
  await part('deleted plan', async () => {
    const c = await seeded(guest(subj('p1', 'Biology'))), p = await tab(c); await p.evaluate(async () => { state.subjects[0].materials = [{ id: 'f1', name: 'n.txt', isFile: true, stored: 'idb' }, { id: 'w1', name: 'Site', url: 'https://example.com' }]; save(); await idbTx('readwrite', st => st.put({ id: 'f1', dataUrl: 'data:,x', t: Date.now() })); for (const x of await copiesOf(STORE_KEY)) await copyTx('readwrite', st => st.delete(x.id)); }); await reload(p);
    await p.evaluate(() => deleteSubject('p1')); const ask = await p.innerText('#cbMsg'); ok('deleting a plan that has a copy says it can come back, without files', /bring back an earlier copy in Settings, but without its attached files/.test(ask) && !/cannot be undone/.test(ask), ask);
    await p.click('#cbOk'); await p.waitForTimeout(200); await p.click('#navSet'); const back = () => p.locator('button:text-is("Bring back")').first().click(), msg = () => p.evaluate(() => document.getElementById('toast').textContent);
    await p.evaluate(() => { window.__set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'studyHallDemo_v1' && v.includes('Biology')) throw new DOMException('full', 'QuotaExceededError'); return window.__set.call(this, k, v); }; }); await back(); await p.waitForFunction(() => /no room/.test(document.getElementById('toast').textContent));
    ok('no room for the plan: nothing is added, and later changes still save', await names(p) === '' && await p.evaluate(() => { state.quickTasks.push({ id: 'q9', text: 'x', done: false }); save(); return !unsaved && localStorage.getItem('studyHallDemo_v1').includes('q9'); }), await msg());
    await p.evaluate(() => { Storage.prototype.setItem = window.__set; const t = document.getElementById('toast'); t.style.display = 'none'; t.classList.remove('toast-sticky'); render(); }); await back(); await p.waitForFunction(() => state.subjects.length === 1);
    await p.waitForFunction(() => /brought back/.test(document.getElementById('toast').textContent)); ok('a plan comes back without the deleted file, says so, and keeps its links', /without its attached file/.test(await msg()) && await p.evaluate(() => state.subjects[0].materials.map(m => m.id).join()) === 'w1', await msg());
    await p.evaluate(() => { state.subjects.push({ ...state.subjects[0], id: 'new', name: 'New' }); save(); deleteSubject('new'); }); ok('a plan without a copy still says it cannot be undone', /cannot be undone/.test(await p.innerText('#cbMsg'))); await c.close();
  });
  await part('deleted plan, other account', async () => {
    const srv = fakeFirebase(); await cloud(srv, subj('p9', 'History')); const c = await seeded(guest(subj('p1', 'Biology'))); await srv.attach(c); const p = await tab(c); await p.waitForTimeout(400); await p.evaluate(() => doDelete('p1')); await p.click('#navSet'); await p.waitForSelector('.copy-row');
    await p.evaluate(() => { const real = idbKeys; window.idbKeys = async () => { window.__waiting = 1; await new Promise(r => { (window.__held = window.__held || []).push(r); }); return real(); }; }); await p.locator('button:text-is("Bring back")').first().click(); await p.waitForFunction(() => window.__waiting);
    await signIn(p); await p.waitForFunction(() => state.subjects.some(x => x.name === 'History')); await p.evaluate(() => window.__held.forEach(r => r())); await p.waitForFunction(m => document.getElementById('toast').textContent.includes(m), await p.evaluate(() => OWNER_MSG)); await synced(p);
    ok('signing in while a deleted plan is being brought back never puts it in the account', await names(p) === 'History' && await inCloud(srv) === 'History', await names(p)); await c.close();
  });
  await part('backup answers', async () => {
    const c = await seeded(guest(subj('p1', 'Biology'))), p = await tab(c); const msg = () => p.evaluate(() => document.getElementById('toast').textContent);
    await p.evaluate(() => { window.stateWithFiles = () => Promise.reject(new Error('x')); toastSticky('Storage full - test.'); }); await p.locator('#toast button', { hasText: 'Save a backup file' }).click(); await p.waitForTimeout(200);
    ok('a backup that fails says so, even over the storage-full warning', /Storage full.*Could not make the backup file/s.test(await msg()), await msg());
    await p.evaluate(() => { toastSticky('Storage full - test.'); go('settings'); }); const file = text => p.setInputFiles('#restoreFile', { name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(text) });
    await file('no'); await p.waitForTimeout(300); const bad = await msg(); await file(JSON.stringify(guest(subj('p2', 'Chemistry')))); await p.click('#cbOk'); await p.waitForTimeout(500); const good = await msg();
    ok('a restore says what happened, even over a warning', /Storage full.*Nothing was changed/s.test(bad) && /Storage full.*1 plan added/s.test(good), bad + ' | ' + good); await c.close();
  });
  await part('backup dates', async () => {
    const BK = 'studyHallDemo_backup', srv = fakeFirebase(); await cloud(srv, subj('p1', 'Biology'));
    for (const shared of [false, true]) { const c = await context(srv), p = await tab(c); await signIn(p, shared); await p.waitForFunction(() => state.subjects.length === 1); await p.evaluate(() => bkSet({ made: Date.now() }));
      const r = await p.evaluate(b => ({ line: backupLine(), guest: localStorage.getItem(b), local: Object.keys(localStorage).filter(k => k.startsWith(b)) }), BK);
      ok((shared ? 'shared computer' : 'account') + ': the backup date never counts as a guest backup' + (shared ? ' and stays out of permanent storage' : ''), !r.guest && !/No record/.test(r.line) && r.local.length === (shared ? 0 : 1), JSON.stringify(r));
      if (shared) { const left = () => p.evaluate(b => Object.keys(sessionStorage).filter(k => k.startsWith(b)).length, BK), had = await left(); await p.evaluate(() => go('settings')); await p.click('#acctCard button:text-is("Sign out")'); await p.waitForSelector('#acctEmail'); await p.waitForTimeout(400); ok('shared computer: signing out removes the backup date without closing the tab', had === 1 && await left() === 0, had + ' ' + await left()); }
      await c.close(); }
    // Before the split every date went under the guest key, so an old one may be an account's backup.
    const c = await context(null), p = await tab(c);
    const old = await p.evaluate(b => { const d = 864e5; state.subjects.push({ id: 'p1', name: 'Biology', topics: [], blocks: [], schedule: {} }); localStorage.setItem(b, JSON.stringify({ since: Date.now() - 20 * d, last: Date.now() - d })); state.view = 'dashboard'; render(); return { due: backupDue(), line: backupLine(), text: backupBannerHTML(), kept: !!JSON.parse(localStorage.getItem(b)).last }; }, BK);
    ok('a backup date from before accounts had their own never counts as the guest\'s', old.due && /No record/.test(old.line) && /no record of a backup/.test(old.text) && old.kept, JSON.stringify(old)); await c.close();
  });
  await part('account switch', async () => {
    // Signed in, one slow step is held, the student really signs out (the guest plans of this browser open), then the step goes on.
    const srv = fakeFirebase(); await cloud(srv, subj('p1', 'Biology')); const other = JSON.stringify(Object.assign(guest(subj('p2', 'Chemistry')), { quickTasks: [{ id: 'q9', text: 'Account secret', done: false }], assignments: [{ id: 'h9', sid: 'p2', title: 'Account secret', type: 'Homework', due: '2099-01-01', topics: [], done: false }], activity: { '2026-12-01': { sec: 999 } } }));
    const during = async (hold, start, back) => {
      const c = await context(srv), p = await tab(c); await signIn(p, false); await p.waitForFunction(() => state.subjects.length === 1);
      await p.evaluate(g => { localStorage.setItem('studyHallDemo_v1', g); go('settings'); window.gate = new Promise(f => { window.release = f; }); window.clicks = 0; HTMLAnchorElement.prototype.click = function () { window.clicks++; }; }, JSON.stringify(guest(subj('g1', 'Guest plan'))));
      await p.evaluate(hold); await p.evaluate(start, other); await p.waitForTimeout(100);
      await p.click('#acctCard button:text-is("Sign out")'); await p.waitForSelector('#acctEmail'); if (back) { await signIn(p, false); await p.waitForFunction(() => state.subjects.length === 1 && state.subjects[0].name === 'Biology'); }
      await p.evaluate(() => { const t = document.getElementById('toast'); t.textContent = ''; t.className = ''; t.style.display = 'none'; window.release(); }); await p.waitForTimeout(500);
      const r = await p.evaluate(b => ({ msg: document.getElementById('toast').textContent, open: state.subjects.map(x => x.name).join(), date: (JSON.parse(localStorage.getItem(b) || '{}')).made || 0, clicks: window.clicks, leak: /Account secret|2026-12-01/.test(JSON.stringify(state)), asks: document.getElementById('confirmBox').classList.contains('show'), copies: copies.length, list: (localStorage.setItem('studyHallDemo_flags', JSON.stringify({ copyList: true })), copiesHTML()) }), 'studyHallDemo_backup');
      await p.reload(); await p.waitForSelector('#navDash'); r.saved = await p.evaluate(() => JSON.parse(localStorage.getItem('studyHallDemo_v1')).subjects.map(x => x.name).join()); r.leak = r.leak || await p.evaluate(() => /Account secret|2026-12-01/.test(localStorage.getItem('studyHallDemo_v1') + JSON.stringify(state))); await c.close(); return r;
    };
    const own = r => !r.leak && r.open === 'Guest plan' && r.saved === 'Guest plan' && /cancelled/.test(r.msg);
    const save = await during(() => { const f = stateWithFiles; window.stateWithFiles = async () => { const d = await f(); await gate; return d; }; }, () => { exportData(); });
    ok('signing out while a backup is being made: no file and no date for the guest', own(save) && !save.clicks && !save.date, JSON.stringify(save));
    const read = await during(() => {}, o => { restoreFile({ files: [{ name: 'b.json', text: async () => { await gate; return o; } }] }); });
    ok('signing out while a backup file is read: nothing is offered or added', own(read) && !read.asks, JSON.stringify(read));
    const again = await during(() => {}, o => { restoreFile({ files: [{ name: 'b.json', text: async () => { await gate; return o; } }] }); }, true);
    ok('signing out and in again while a file is read still cancels the restore', again.open === 'Biology' && !again.asks && /cancelled/.test(again.msg), JSON.stringify(again));
    const add = await during(() => { const f = migrateList; window.migrateList = async (...a) => { await gate; return f(...a); }; }, o => { restoreText(o, 'file'); });
    ok('signing out while a backup is added: the guest keeps exactly their own plans, also after a reload', own(add), JSON.stringify(add));
    const list = await during(async () => { await keepCopy(STORE_KEY, JSON.stringify(state), 'day'); state.subjects = []; const f = copiesOf; window.copiesOf = async k => { const r = await f(k); await gate; return r; }; }, () => { startCopies(); });
    ok('signing out while safety copies are read: the next student never sees the names of the plans', list.copies > 0 && !/Biology/.test(list.list), JSON.stringify(list));
  });
  await part('backup of a plan that is here', async () => {
    const c = await seeded(guest(subj('p1', 'Biology'))), p = await tab(c); const more = subj('p1', 'Biology'); more.done = {}; await imp(p, guest(more)); const one = await p.evaluate(() => document.getElementById('toast').textContent);
    ok('restoring a plan that is already here says it was kept, not that everything is here', /Nothing was added\. 1 plan was already here and stays as it is now, even if the backup has other progress/.test(one), one);
    await imp(p, guest(more, subj('p2', 'Chemistry'))); const two = await p.evaluate(() => document.getElementById('toast').textContent); ok('and says so next to what was added', /1 plan added from your backup\. 1 plan was already here/.test(two), two);
    await p.evaluate(() => { const s = state.subjects[0]; s.schedule = { [todayISO()]: [{ id: 'b1', topic: s.topics[0], type: 'Watch', durationMin: 20, done: true, actualSec: 600 }] }; s.cards = [{ id: 'k1', front: 'a', back: 'b' }]; save(); }); await imp(p, guest(more)); await reload(p);
    const kept = await p.evaluate(() => { const s = state.subjects.find(x => x.id === 'p1'), b = Object.values(s.schedule).flat().find(x => x.id === 'b1'); return !!b && b.done && b.actualSec === 600 && s.cards.length === 1; }); ok('progress made since the backup survives restoring it, also after a reload', kept); await c.close();
  });
  await part('markup in ids', async () => {
    // A file with an id the app could never have made is refused, wherever the id sits and also as pasted text. Nothing is added and nothing is mixed up.
    const c = await seeded(guest(subj('p0', 'Real'))), p = await tab(c), bad = '"><i class=pwn data-click=clearAll></i>', day = '2099-01-01';
    const make = () => ({ subjects: [{ id: 'e', name: 'Odd', topics: ['Mitosis', 'schedule', 'id'], materials: [{ id: 'm', name: 'n.txt', url: 'https://example.com/' }], cards: [{ id: 'c', front: 'a', back: 'b', topic: 'Mitosis' }], endDate: '2099-01-30', difficulty: 'Moderate', mode: 'deadline', topicMeta: { schedule: { level: 'intro' }, id: { level: 'intro' } }, schedule: { [day]: [{ id: 'b', topic: 'Mitosis', type: 'Watch', durationMin: 20 }] } }], quickTasks: [{ id: 'q', text: 'T', done: false }], assignments: [{ id: 'a', sid: 'e', title: 'Essay', type: 'Homework', due: day, topics: [], done: false }] });
    const put = { plan: d => { d.subjects[0].id = 'e' + bad; }, list: d => { d.subjects[0].id = [bad]; }, pipe: d => { d.subjects[0].id = 'a|b'; }, material: d => { d.subjects[0].materials[0].id = bad; }, card: d => { d.subjects[0].cards[0].id = bad; }, block: d => { d.subjects[0].schedule[day][0].id = bad; }, task: d => { d.quickTasks[0].id = bad; }, homework: d => { d.assignments[0].id = bad; }, link: d => { d.assignments[0].sid = "x'y"; } };
    const wrong = []; for (const k in put) { const d = make(); put[k](d); const r = await p.evaluate(async t => { const was = JSON.stringify(state.subjects.concat(state.quickTasks, state.assignments)); await restoreText(t, 'file'); return JSON.stringify(state.subjects.concat(state.quickTasks, state.assignments)) === was && /not a StudyMeadow backup\. Nothing was changed/.test(document.getElementById('toast').textContent); }, JSON.stringify(d)); if (!r) wrong.push(k); }
    ok('a backup with an id the app never makes is refused and changes nothing', !wrong.length, wrong.join());
    const d = make(); d.subjects[0].endDate += bad; d.subjects[0].schedule['2026-01-01' + bad] = d.subjects[0].schedule[day];
    const r = await p.evaluate(async t => { const hits = [], see = v => { if (document.querySelector('.pwn')) hits.push(v); }; await restoreText(t, 'file'); await restoreText(t, 'file'); const s = state.subjects.find(y => y.name === 'Odd');
      ['dashboard', 'settings', 'progress', 'flash'].forEach(v => { go(v); see(v); }); state.currentSubjectId = s.id; ['schedule', 'topics', 'cards', 'materials', 'assignments'].forEach(t => { subjectTab = t; state.view = 'subject'; render(); see(t); }); openTopic(s.id, 'Mitosis'); see('topic'); goEdit(s.id); see('edit'); editPace(s.id); see('pace');
      return { hits, plans: state.subjects.length, tasks: state.quickTasks.length, linked: state.assignments.map(a => a.sid === s.id).join(), meta: s.topicMeta.schedule.level + s.topicMeta.id.level }; }, JSON.stringify(d));
    ok('a made-up date in a backup cannot put markup into the page', !r.hits.length, r.hits.join()); ok('homework stays with its plan, and restoring twice adds nothing', r.plans === 2 && r.tasks === 1 && r.linked === 'true' && r.meta === 'introintro', JSON.stringify(r)); await c.close();
  });
  await part('files of a backup', async () => {
    const c = await seeded(guest(subj('p1', 'Biology'))), p = await tab(c); const r = await p.evaluate(async () => {
      await idbPut('other1', 'data:text/plain,theirs'); const s = JSON.parse(JSON.stringify(state.subjects[0])); s.id = 'px'; s.materials = [{ id: 'other1', name: 'x.txt', isFile: true, stored: 'idb' }];
      await restoreText(JSON.stringify({ subjects: [s] }), 'file'); const got = JSON.stringify((await stateWithFiles()).subjects.find(x => x.id === 'px'));
      const m = { id: 'mine1', name: 'n.txt', isFile: true, stored: 'idb' }; await idbPut('mine1', 'data:text/plain,mine'); state.subjects[0].materials = [m]; const was = JSON.stringify(bkGet()), get = idbGet; idbGet = () => Promise.reject(new Error('forced')); await exportData(); const said = document.body.innerText, after = JSON.stringify(bkGet()); idbGet = get; await exportData();
      return { theirs: /theirs/.test(got), added: !!got, said: /1 file could not be read, so this backup is not complete/.test(said), same: was === after, later: JSON.stringify(bkGet()) !== was }; });
    ok('a backup that points at a file stored in this browser does not get that file', r.added && !r.theirs, JSON.stringify(r)); ok('a backup that misses a file says so and does not count as a backup; a complete one does', r.said && r.same && r.later, JSON.stringify(r)); await c.close();
  });
  await part('failed restore', async () => {
    const c = await seeded(guest(subj('p1', 'Biology'))), a = await tab(c), b = await tab(c);
    await a.evaluate(o => { window.gate = new Promise(f => { window.release = f; }); const f = migrateList; window.migrateList = async (...x) => { await gate; return f(...x); }; normalizeState = (n => () => { if (window.failNow) { window.failNow = false; throw new Error('forced'); } n(); })(normalizeState); window.run = restoreText(o, 'file'); }, JSON.stringify(guest(subj('p2', 'Chemistry'))));
    await b.evaluate(() => { state.quickTasks.push({ id: 'new1', text: 'Newer edit', done: false }); state.subjects[0].name = 'Biology 2'; save(); }); await b.waitForTimeout(200);
    await a.evaluate(async () => { window.failNow = true; window.release(); await window.run; }); await reload(a);
    const r = await a.evaluate(() => state.subjects.map(s => s.name).join() + '|' + state.quickTasks.map(q => q.text).join()); ok('a restore that fails keeps newer edits from another tab', r === 'Biology 2|Newer edit', r); await c.close();
  });
  await part('account switch text', async () => {
    const srv = fakeFirebase(); await cloud(srv, subj('p1', 'Biology')); const c = await context(srv), p = await tab(c); await signIn(p, false); await p.waitForFunction(() => state.subjects.length === 1);
    await p.evaluate(() => { go('settings'); prepareImport(); }); await p.waitForFunction(() => /Biology/.test(document.getElementById('importJson').value)); await p.click('#acctCard button:text-is("Sign out")'); await p.waitForSelector('#acctEmail');
    const left = await p.evaluate(() => { go('settings'); return document.getElementById('importJson').value; }); ok('signing out clears a backup that was shown as text', left === '', left.slice(0, 80)); await c.close();
  });
  await part('evil backup', async () => {
    const c = await seeded(guest()), p = await tab(c); await imp(p, { subjects: [{ id: 'e', name: 'Odd', topics: [null, 'Mitosis', 4], materials: [null], cards: [null], schedule: { '2026-12-22': [null, 5], '2026-12-23': null } }] });
    await p.evaluate(() => save()); await reload(p); ok('a backup with empty slots inside a plan never stops the app from starting', await names(p) === 'Odd' && await p.evaluate(() => { state.currentSubjectId = 'e'; state.view = 'subject'; render(); return document.getElementById('app').innerText.includes('Odd'); })); await c.close();
  });
  await part('unverified', async () => {
    const srv = fakeFirebase(); srv.users[UID] = { uid: UID, email: 'a@b.co', pw: 'pw-123456', verified: false }; const c = await context(srv), p = await tab(c); await signIn(p); await p.waitForSelector('text=I have verified my email');
    ok('Settings does not claim an unverified account syncs', await p.evaluate(() => { state.view = 'settings'; render(); const x = document.querySelector('.backup-card').innerText; return /does not keep a copy yet/.test(x) && !/keeps a copy too/.test(x); }));
    await p.evaluate(s => { state.subjects.push(s); save(); }, subj('p1', 'Biology')); await reload(p); await p.evaluate(k => localStorage.setItem(k, '{"subj'), KEY); await p.reload(); await p.waitForSelector('#navDash'); const early = await names(p); await p.waitForTimeout(2200);
    ok('an unverified account has no cloud copy, so its safety copy is used, after the check', early === '' && await names(p) === 'Biology', early + '/' + await names(p));
    await p.evaluate(k => { const s = JSON.parse(localStorage.getItem('studyHallDemo_session')); s.emailVerified = false; localStorage.setItem('studyHallDemo_session', JSON.stringify(s)); localStorage.setItem(k, '{"subj'); }, KEY); srv.users[UID].verified = true;
    srv.docs[UID] = { blob: await S.encode({ state: guest(subj('p1', 'Newer from the phone')), meta: { t: 1, s: {} } }), t: '2026-12-14T00:00:00Z' }; await p.reload(); await p.waitForSelector('#navDash'); await p.waitForTimeout(2200);
    ok('an old safety copy never replaces newer plans in the account', await inCloud(srv) === 'Newer from the phone' && await names(p) === 'Newer from the phone', await inCloud(srv) + '/' + await names(p)); await c.close();
  });
  await part('account copies', async () => {
    const srv = fakeFirebase(); await cloud(srv, subj('p1', 'Biology')); let c = await context(srv), p = await tab(c); await signIn(p, true); await p.waitForFunction(() => state.subjects.length === 1); await reload(p); ok('shared computer: no safety copies', await copyIds(p) === '', await copyIds(p)); await c.close();
    c = await context(srv); p = await tab(c); await signIn(p); await p.waitForFunction(() => state.subjects.length === 1); await reload(p); const had = await copyIds(p);
    await p.click('#navSet'); await p.click('text=Delete my account'); await p.click('text=Really delete'); await p.waitForSelector('text=Your account and cloud data were deleted'); await p.waitForTimeout(300);
    ok('deleting the account removes its safety copies', had.includes(KEY) && !(await copyIds(p)).includes(KEY), had + ' -> ' + await copyIds(p)); await c.close();
  });
  await browser.close(); server.close();
  ok('no page errors', errs.length === 0, errs.join(' | '));
  console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
