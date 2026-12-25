#!/usr/bin/env node
// Mastery lock tests (flag `masterylock`). Real app in a browser, served over http so crypto.subtle works. The YouTube player is simulated with
// postMessage events (nothing reaches YouTube). Run: NODE_PATH=$(npm root -g) node tests/mastery.e2e.js [index.html]
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs'); const http = require('http');
const indexPath = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')); const root = path.dirname(indexPath);
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const srv = http.createServer((req, res) => { const f = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f)); });
let pass = 0, fail = 0; const ok = (n, c, d) => { if (c) { pass++; console.log('PASS ' + n); } else { fail++; console.log('FAIL ' + n + (d !== undefined ? '  [' + d + ']' : '')); } };
const VID = { id: 'dQw4w9WgXcQ', title: 'Mitosis lesson', channel: 'Test', durationSec: 100, thumb: '', embeddable: true };
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const URL0 = 'http://127.0.0.1:' + srv.address().port + '/index.html';
  const b = await chromium.launch(); const errs = [];
  const mk = async (qs, { seed = true } = {}) => {
    const ctx = await b.newContext({ viewport: { width: 1000, height: 1000 } }); const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 160)); });
    await p.route(/workers\.dev|youtube/, r => r.abort()); await p.goto(URL0 + (qs || '') + ((qs || '').includes('?') ? '&' : '?') + 'flag=miniTests:off');
    if (seed) await p.evaluate(v => { goAdd(); draft.name = 'Biology'; draft.topics = ['Mitosis', 'Photosynthesis', 'Cell cycle', 'My made up topic', 'Meiosis']; savePlan(); go('dashboard'); const s = state.subjects[0]; applyVideo(s, 'Mitosis', v, true); save(); }, VID);
    return p;
  };
  const meta = (p, t) => p.evaluate(t => JSON.parse(JSON.stringify(state.subjects[0].topicMeta[t] || {})), t);
  const done = (p, t) => p.evaluate(t => topicDone(state.subjects[0], t), t);
  const toast = p => p.evaluate(() => document.getElementById('toast').textContent);
  const settings = async p => { await p.evaluate(() => go('settings')); await p.waitForSelector('#mlCard'); };
  const setup = async (p, pin = '4821') => { await settings(p); await p.click('text=Set up Mastery lock'); await p.fill('#mlP1', pin); await p.fill('#mlP2', pin); await p.click('button:text-is("Turn on")'); await p.waitForSelector('#mlCode'); return p.evaluate(() => document.getElementById('mlCode').textContent); };
  const pinModal = async (p, pin) => { await p.waitForSelector('#mlPinIn'); await p.fill('#mlPinIn', pin); await p.click('#mlPinOk'); await p.waitForTimeout(250); };
  const answer = (p, t, right, only) => p.evaluate(([t, right, only]) => { const s = state.subjects[0]; const a = topicBlocks(s, t).Practice[0].a; if (!a.started) startPractice(a.id); const n = questionsFor(a, s).length;
    for (let qi = 0; qi < n; qi++) { if (only && only.indexOf(qi) < 0) continue; const q = questionsFor(a, s)[qi]; const pick = right ? q.ans : (q.ans + 1) % q.opts.length; const r = document.querySelector('input[name="q-' + a.id + '-' + qi + '"][value="' + pick + '"]'); r.checked = true; checkQ(a.id, qi, 'mc'); } return n; }, [t, right, only]);
  const msg = (p, data) => p.evaluate(d => { const f = document.querySelector('iframe[data-ml]'); window.dispatchEvent(new MessageEvent('message', { data: JSON.stringify(d), origin: 'https://www.youtube-nocookie.com', source: f.contentWindow })); }, data);

  // ---- flag off (the rollback switch): the app is untouched
  let p = await mk('?flag=masterylock:off');
  await p.evaluate(() => go('settings')); ok('flag off: no Mastery lock card in settings', (await p.locator('#mlCard').count()) === 0);
  await p.evaluate(() => { toggleTopic(state.subjects[0].id, 'Mitosis'); });
  ok('off: a topic checks off freely', await done(p, 'Mitosis'));
  ok('off: nothing was written to settings', await p.evaluate(() => !('masteryLock' in state.settings)));

  // ---- turn it on with a PIN
  p = await mk();
  await settings(p); ok('on by default: settings shows the Mastery lock card with a set-up button', (await p.locator('text=Set up Mastery lock').count()) === 1);
  await p.click('text=Set up Mastery lock'); await p.fill('#mlP1', '12ab'); await p.fill('#mlP2', '12ab'); await p.click('button:text-is("Turn on")');
  ok('a PIN with letters is refused', /4 to 6 digits/.test(await p.locator('#mlCard .ml-err').textContent()));
  await p.fill('#mlP1', '123'); await p.fill('#mlP2', '123'); await p.click('button:text-is("Turn on")'); ok('a 3-digit PIN is refused', /4 to 6 digits/.test(await p.locator('#mlCard .ml-err').textContent()));
  await p.fill('#mlP1', '4821'); await p.fill('#mlP2', '4822'); await p.click('button:text-is("Turn on")'); ok('two different PINs are refused', /different/.test(await p.locator('#mlCard .ml-err').textContent()));
  await p.fill('#mlP1', '4821'); await p.fill('#mlP2', '4821'); await p.click('button:text-is("Turn on")'); await p.waitForSelector('#mlCode');
  const code = await p.locator('#mlCode').textContent(); ok('a one-time recovery code is shown (12 letters/digits)', /^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(code), code);
  let raw = await p.evaluate(() => localStorage.getItem('studyHallDemo_v1')); const cfg = JSON.parse(raw).settings.masteryLock;
  ok('lock is on with the default 80% pass mark', cfg.on === true && cfg.pct === 80);
  ok('PIN and recovery code are stored only as salted hashes', cfg.pin && cfg.pin.s && cfg.pin.h && cfg.rec && cfg.rec.h && raw.indexOf('4821') < 0 && raw.indexOf(code) < 0 && raw.indexOf(code.replace(/-/g, '')) < 0);
  await p.click('text=I saved it'); ok('"I saved it" hides the code for good', (await p.locator('#mlCode').count()) === 0);
  ok('salt differs between PIN and recovery code', cfg.pin.s !== cfg.rec.s);

  // ---- next topic locked, check-off blocked
  await p.evaluate(() => go('dashboard')); await p.evaluate(() => { selectedDayISO = Object.keys(state.subjects[0].schedule).sort()[0]; openSubject(state.subjects[0].id); });
  await p.waitForTimeout(100);
  ok('Photosynthesis is locked until Mitosis is checked off', await p.evaluate(() => !!MAS.locked(state.subjects[0], 'Photosynthesis') && !MAS.locked(state.subjects[0], 'Mitosis')));
  await p.evaluate(() => openTopic(state.subjects[0].id, 'Photosynthesis')); ok('opening a locked topic is refused with the reason', /Locked.*Mitosis/.test(await toast(p)) && await p.evaluate(() => state.view !== 'topic'), await toast(p));
  ok('the topic card shows the lock reason', (await p.locator('.ml-chip', { hasText: 'Locked' }).count()) > 0);
  await p.evaluate(() => { toggleTopic(state.subjects[0].id, 'Mitosis'); }); ok('check-off is refused before video and practice', !(await done(p, 'Mitosis')) && /Watch the video, then score 80% on practice/.test(await toast(p)), await toast(p));
  await p.evaluate(() => openTopic(state.subjects[0].id, 'Mitosis')); await p.waitForSelector('#mlBox');
  ok('the topic page checkbox is disabled with the explanation', await p.locator('.tc-page .tc-chk').isDisabled() && /Watch the video, then score 80%/.test(await p.locator('#mlReason').textContent()));
  ok('the manual "Mark video watched" button is gone while the lock is on', (await p.locator('button:text("Mark video watched")').count()) === 0);
  await p.evaluate(() => setStage('Watch', true)); ok('setStage cannot mark the video watched either', !(await p.evaluate(() => topicBlocks(state.subjects[0], 'Mitosis').Watch[0].a.done)));

  // ---- video: only real play time counts
  await p.evaluate(id => playVideo(id), VID.id); await p.waitForSelector('iframe[data-ml]');
  const src = await p.getAttribute('iframe[data-ml]', 'src'); ok('the player is the privacy-friendly domain with the JS API switched on', /^https:\/\/www\.youtube-nocookie\.com\/embed\/dQw4w9WgXcQ\?rel=0&enablejsapi=1/.test(src), src);
  await p.evaluate(() => { window.__t = 1000000; StudyHallMastery._now = () => window.__t; });
  const tick = async (cur, dwall) => { await p.evaluate(d => { window.__t += d; }, dwall); await msg(p, { event: 'infoDelivery', info: { currentTime: cur, playerState: 1, duration: 100 } }); };
  await msg(p, { event: 'infoDelivery', info: { currentTime: 0, playerState: 1, duration: 100 } });
  await tick(1, 1000); await tick(2, 1000);
  await tick(70, 1000); ok('skipping ahead earns nothing', (await meta(p, 'Mitosis')).mastery.vids[VID.id].sec <= 2.01, JSON.stringify((await meta(p, 'Mitosis')).mastery));
  await msg(p, { event: 'infoDelivery', info: { playerState: 2 } }); await tick(70, 60000); await msg(p, { event: 'infoDelivery', info: { currentTime: 71, playerState: 1 } }); await tick(130 - 58, 1000);
  ok('pausing, waiting and seeking does not earn time either', (await meta(p, 'Mitosis')).mastery.vids[VID.id].sec < 5, JSON.stringify((await meta(p, 'Mitosis')).mastery.vids));
  await p.evaluate(() => { window.__t += 1000; }); await msg(p, { event: 'infoDelivery', info: { playerState: 3 } }); await msg(p, { event: 'infoDelivery', info: { currentTime: 0, playerState: 1 } });
  for (let i = 1; i <= 50; i++) await tick(i, 1000);
  let ml = await meta(p, 'Mitosis'); ok('about half way: progress is shown and the video is not done yet', ml.mastery.vids[VID.id].sec > 45 && ml.mastery.vids[VID.id].sec < 60 && /5\d% played/.test(await p.locator('#mlVid').textContent()), await p.locator('#mlVid').textContent());
  ok('the iframe was not re-rendered while it plays (still the same element)', (await p.locator('iframe[data-ml]').count()) === 1);
  for (let i = 51; i <= 85; i++) await tick(i, 1000);
  ok('at 85% the video still does not count', !(await p.evaluate(() => MAS.gate(state.subjects[0], 'Mitosis').v.st === 'ok')));
  for (let i = 86; i <= 92; i++) await tick(i, 1000);
  ok('past 90% the video counts', await p.evaluate(() => MAS.gate(state.subjects[0], 'Mitosis').v.st === 'ok'));
  ok('video progress is saved', (await p.evaluate(() => JSON.parse(localStorage.getItem('studyHallDemo_v1')).subjects[0].topicMeta.Mitosis.mastery.vids.dQw4w9WgXcQ.sec)) > 89);
  ok('practice is still needed, so the checkbox stays disabled', await p.locator('.tc-page .tc-chk').isDisabled() && /score 80% on practice/i.test(await p.locator('#mlReason').textContent()), await p.locator('#mlReason').textContent());
  await msg(p, { event: 'infoDelivery', info: { currentTime: 93, playerState: 1, duration: 100 } });
  ok('messages from another origin are ignored', await p.evaluate(() => { const f = document.querySelector('iframe[data-ml]'); const before = JSON.stringify(state.subjects[0].topicMeta.Mitosis.mastery); window.dispatchEvent(new MessageEvent('message', { data: JSON.stringify({ event: 'infoDelivery', info: { currentTime: 99, playerState: 1, duration: 100 } }), origin: 'https://evil.example', source: f.contentWindow })); return before === JSON.stringify(state.subjects[0].topicMeta.Mitosis.mastery); }));

  // ---- practice: 80% on the first try, retries allowed
  const n = await answer(p, 'Mitosis', true, [0, 1, 2]); ml = await meta(p, 'Mitosis');
  ok('3 of ' + n + ' right is below 80% and does not unlock', ml.mastery.best === Math.floor(3 / n * 100) && !(await p.evaluate(() => MAS.canComplete(state.subjects[0], 'Mitosis').ok)), JSON.stringify(ml.mastery));
  await p.evaluate(() => retryPractice(topicBlocks(state.subjects[0], 'Mitosis').Practice[0].a.id));
  await answer(p, 'Mitosis', false, [0, 1]); await answer(p, 'Mitosis', true);
  ok('getting questions right only on a second try does not raise the score', (await meta(p, 'Mitosis')).mastery.best === 60, String((await meta(p, 'Mitosis')).mastery.best));
  await p.evaluate(() => retryPractice(topicBlocks(state.subjects[0], 'Mitosis').Practice[0].a.id)); await answer(p, 'Mitosis', true, [0, 1, 2, 3]);
  ml = await meta(p, 'Mitosis'); ok('4 of 5 on the first try (80%) unlocks the check-off', ml.mastery.best === 80 && await p.evaluate(() => MAS.canComplete(state.subjects[0], 'Mitosis').ok), JSON.stringify(ml.mastery));
  await p.evaluate(() => retryPractice(topicBlocks(state.subjects[0], 'Mitosis').Practice[0].a.id));
  ok('the best score is kept after a retry', (await meta(p, 'Mitosis')).mastery.best === 80);
  ok('the checkbox is now enabled', !(await p.locator('.tc-page .tc-chk').isDisabled()));
  await p.locator('.tc-page .tc-chk').click(); ok('Mitosis checks off', await done(p, 'Mitosis'));
  ok('Photosynthesis is unlocked after Mitosis is checked off', await p.evaluate(() => MAS.locked(state.subjects[0], 'Photosynthesis') === ''));
  await p.evaluate(() => openTopic(state.subjects[0].id, 'Photosynthesis')); ok('and it opens', await p.evaluate(() => state.view === 'topic' && topicTop === 'Photosynthesis'));

  // ---- topics without a usable video / without questions
  const ph = await p.evaluate(() => { const s = state.subjects[0]; return { st: MAS.gate(s, 'Photosynthesis').v.st, reason: MAS.gate(s, 'Photosynthesis').reason }; });
  ok('a topic with no video picked cannot be completed and says why', ph.st === 'novideo' && /No video has been picked/.test(ph.reason), JSON.stringify(ph));
  await p.evaluate(v => { const s = state.subjects[0]; applyVideo(s, 'Photosynthesis', Object.assign({}, v, { id: 'abcdefghijk', embeddable: false }), true); save(); render(); }, VID);
  const ne = await p.evaluate(() => MAS.gate(state.subjects[0], 'Photosynthesis')); ok('a video that cannot be embedded blocks the check-off with a clear message', ne.v.st === 'noembed' && !ne.ok && /can't be played inside StudyMeadow/.test(ne.reason), ne.reason);
  await p.evaluate(() => { toggleTopic(state.subjects[0].id, 'Photosynthesis'); }); ok('and the toggle is refused', !(await done(p, 'Photosynthesis')));
  await p.click('button:text("Parent: approve with PIN")'); await pinModal(p, '0000'); ok('a wrong PIN does not approve', /doesn't match/.test(await p.locator('#mlPinErr').textContent()) && !(await p.evaluate(() => MAS.canComplete(state.subjects[0], 'Photosynthesis').ok)));
  await p.fill('#mlPinIn', '4821'); await p.click('#mlPinOk'); await p.waitForTimeout(250); ok('the right PIN approves the topic', await p.evaluate(() => MAS.canComplete(state.subjects[0], 'Photosynthesis').ok) && (await meta(p, 'Photosynthesis')).mastery.parent === true);
  await p.evaluate(() => toggleTopic(state.subjects[0].id, 'Photosynthesis')); ok('then it checks off', await done(p, 'Photosynthesis'));
  await p.evaluate(() => { const s = state.subjects[0]; toggleTopic(s.id, 'Cell cycle', '1'); });
  const mm = await p.evaluate(v => { const s = state.subjects[0]; applyVideo(s, 'My made up topic', v, true); const g = MAS.gate(s, 'My made up topic'); return { p: g.p.st, text: MAS.topicBox(s, 'My made up topic') }; }, { ...VID, id: 'zzzzzzzzzzz' });
  ok('a topic with no practice questions needs only the video, and says so', mm.p === 'none' && /no practice questions, so only the video counts/.test(mm.text), mm.text.slice(0, 200));

  // ---- PIN protection of the settings
  await settings(p); ok('with the lock on, the card offers Turn off / Change pass mark / Change PIN / Forgot PIN', (await p.locator('#mlCard button').allTextContents()).join('|').includes('Turn off'));
  await p.click('#mlCard button:text-is("Turn off")'); await pinModal(p, '1111'); ok('a wrong PIN does not turn the lock off', await p.evaluate(() => MAS.active()) && /doesn't match/.test(await p.locator('#mlPinErr').textContent()));
  await p.click('#cbNo'); ok('Cancel closes the PIN box and the lock stays on', await p.evaluate(() => MAS.active() && !document.getElementById('confirmBox').classList.contains('show')));
  await p.click('#mlCard button:text-is("Change pass mark")'); await p.selectOption('#mlPct', '100'); await p.click('#mlCard button:text-is("Save")'); await pinModal(p, '9999');
  ok('changing the pass mark needs the PIN (wrong PIN: still 80%)', (await p.evaluate(() => MAS.passPct())) === 80);
  await p.fill('#mlPinIn', '4821'); await p.click('#mlPinOk'); await p.waitForTimeout(250); ok('right PIN: pass mark becomes 100%', (await p.evaluate(() => MAS.passPct())) === 100);
  await p.click('#mlCard button:text-is("Change pass mark")'); await p.selectOption('#mlPct', '80'); await p.click('#mlCard button:text-is("Save")'); await pinModal(p, '4821'); ok('pass mark back to 80%', (await p.evaluate(() => MAS.passPct())) === 80);
  // too many wrong tries
  await p.click('#mlCard button:text-is("Turn off")'); for (let i = 0; i < 5; i++) { await p.fill('#mlPinIn', '000' + i); await p.click('#mlPinOk'); await p.waitForTimeout(220); }
  ok('five wrong PINs in a row make the box wait', /Wait \d+ seconds/.test(await p.locator('#mlPinErr').textContent()), await p.locator('#mlPinErr').textContent());
  await p.evaluate(() => { StudyHallMastery._now = () => Date.now() + 60000; }); await p.fill('#mlPinIn', '4821'); await p.click('#mlPinOk'); await p.waitForTimeout(300);
  ok('after the wait, the right PIN turns the lock off', !(await p.evaluate(() => MAS.active())));
  ok('with the lock off, later topics are no longer locked', await p.evaluate(() => MAS.locked(state.subjects[0], 'Meiosis') === ''));
  await p.click('#mlCard button:text-is("Turn on")'); ok('turning it back on needs no PIN', await p.evaluate(() => MAS.active()));

  // ---- change PIN, forgot PIN with the recovery code
  await p.click('#mlCard button:text-is("Change PIN")'); await p.fill('#mlOld', '0000'); await p.fill('#mlP1', '7777'); await p.fill('#mlP2', '7777'); await p.click('#mlCard button:text-is("Change PIN")');
  ok('Change PIN with the wrong current PIN is refused', /current PIN doesn't match/.test(await p.locator('#mlCard .ml-err').textContent()));
  await p.fill('#mlOld', '4821'); await p.fill('#mlP1', '7777'); await p.fill('#mlP2', '7777'); await p.click('#mlCard button:text-is("Change PIN")'); await p.waitForTimeout(400);
  await p.evaluate(() => { StudyHallMastery._now = () => Date.now() + 120000; });
  await p.click('#mlCard button:text-is("Turn off")'); await pinModal(p, '4821'); ok('the old PIN stops working after a change', await p.evaluate(() => MAS.active()));
  await p.fill('#mlPinIn', '7777'); await p.click('#mlPinOk'); await p.waitForTimeout(300); ok('the new PIN works', !(await p.evaluate(() => MAS.active())));
  await p.click('#mlCard button:text-is("Turn on")'); await p.click('#mlCard button:text-is("Forgot PIN?")');
  await p.fill('#mlRec', 'AAAA-BBBB-CCCC'); await p.fill('#mlP1', '3030'); await p.fill('#mlP2', '3030'); await p.click('#mlCard button:text-is("Reset PIN")'); ok('a wrong recovery code is refused', /recovery code doesn't match/.test(await p.locator('#mlCard .ml-err').textContent()));
  await p.fill('#mlRec', code.toLowerCase()); await p.fill('#mlP1', '3030'); await p.fill('#mlP2', '3030'); await p.click('#mlCard button:text-is("Reset PIN")'); await p.waitForSelector('#mlCode');
  const code2 = await p.locator('#mlCode').textContent(); ok('the recovery code resets the PIN and gives a new code', code2 !== code && /^[A-Z2-9]{4}-/.test(code2));
  await p.click('text=I saved it'); await p.click('#mlCard button:text-is("Forgot PIN?")'); await p.fill('#mlRec', code); await p.fill('#mlP1', '5050'); await p.fill('#mlP2', '5050'); await p.click('#mlCard button:text-is("Reset PIN")');
  ok('the old recovery code is one-time: it no longer works', /recovery code doesn't match/.test(await p.locator('#mlCard .ml-err').textContent()));
  await p.click('#mlCard button:text-is("Cancel")'); await p.click('#mlCard button:text-is("Turn off")'); await pinModal(p, '3030'); ok('the new PIN from the reset works', !(await p.evaluate(() => MAS.active())));

  // ---- un-checking a topic that was not mastered needs the PIN; reload keeps everything; rollback flag
  await p.click('#mlCard button:text-is("Turn on")');
  await p.evaluate(() => { const s = state.subjects[0]; setTopicComplete(s, 'Cell cycle', true); save(); toggleTopic(s.id, 'Cell cycle'); });
  ok('un-checking a topic that was never mastered asks for the PIN', (await p.locator('#mlPinIn').count()) === 1 && await done(p, 'Cell cycle'));
  await pinModal(p, '3030'); ok('with the PIN it un-checks', !(await done(p, 'Cell cycle')));
  const before = await p.evaluate(() => localStorage.getItem('studyHallDemo_v1')); await p.waitForTimeout(300);
  await p.goto(URL0 + '?flag=masterylock:off'); await p.waitForSelector('#app');
  ok('rollback: with the flag off the lock does nothing even though it is saved', await p.evaluate(() => { const s = state.subjects[0]; toggleTopic(s.id, 'Meiosis'); return topicDone(s, 'Meiosis') && MAS === null; }));
  ok('rollback: saved lock settings are kept (nothing deleted)', await p.evaluate(() => !!state.settings.masteryLock && state.settings.masteryLock.on === true));
  ok('existing fields survive: topic data of Mitosis is unchanged', before.indexOf('"complete":true') > 0);

  // ---- 390px phone: layout holds
  const ctx = await b.newContext({ viewport: { width: 390, height: 800 }, serviceWorkers: 'block' }); const ph2 = await ctx.newPage(); ph2.on('pageerror', e => errs.push(e.message)); await ph2.route(/workers\.dev|youtube/, r => r.abort()); await ph2.goto(URL0 + '?flag=masterylock:on');
  await ph2.evaluate(v => { goAdd(); draft.name = 'Biology'; draft.topics = ['Mitosis', 'Photosynthesis']; savePlan(); applyVideo(state.subjects[0], 'Mitosis', v, true); }, VID);
  await setup(ph2); await ph2.click('text=I saved it'); await ph2.evaluate(() => openTopic(state.subjects[0].id, 'Mitosis')); await ph2.waitForSelector('#mlBox');
  ok('390px: no horizontal scroll with the lock box', await ph2.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  // ---- right after an update the browser can pair this file with an app.js it kept from before, which has no view-only plans
  await ph2.route(/\/app\.js/, r => { const js = fs.readFileSync(path.join(root, 'app.js'), 'utf8'), old = js.replace(',paused:planPaused,refuse:refusePaused', ''); if (old === js) errs.push('older app.js: nothing was removed'); return r.fulfill({ contentType: 'text/javascript', body: old }); });
  await ph2.reload(); await ph2.evaluate(() => openTopic(state.subjects[0].id, 'Mitosis')); await ph2.evaluate(id => { playVideo(id); window.__t = 1000000; StudyHallMastery._now = () => window.__t; }, VID.id); await ph2.waitForSelector('iframe[data-ml]');
  for (let i = 0; i < 4; i++) { await ph2.evaluate(() => { window.__t += 1000; }); await msg(ph2, { event: 'infoDelivery', info: { currentTime: i, playerState: 1, duration: 100 } }); }
  ok('with an older app.js video progress still counts', (((await meta(ph2, 'Mitosis')).mastery || {}).vids || {})[VID.id]?.sec === 3);
  if (process.env.SHOTS) { fs.mkdirSync(process.env.SHOTS, { recursive: true }); await ph2.screenshot({ path: path.join(process.env.SHOTS, 'topic-phone.png') }); await p.screenshot({ path: path.join(process.env.SHOTS, 'settings-desktop.png') }); }

  ok('no page errors', errs.length === 0, errs.join(' | '));
  console.log(pass + ' passed, ' + fail + ' failed'); await b.close(); srv.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
