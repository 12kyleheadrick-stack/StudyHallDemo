// Tests for the "design" flag: off = today's look untouched, on = the refreshed look, no data or layout breakage.
// Usage: NODE_PATH=$(npm root -g) node tests/design.e2e.js [index.html]
const { chromium } = require('playwright'); const path = require('path');
const indexPath = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')); const url = 'file://' + indexPath;
const R = []; const ok = (n, c, d) => R.push((c ? 'PASS ' : 'FAIL ') + n + (d !== undefined && !c ? '  [' + d + ']' : ''));
const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
const rgb = s => { const n = (s.match(/\d*\.?\d+/g) || []).slice(0, 3).map(Number); return /^color\(srgb/.test(s) ? n.map(v => v * 255) : n; };
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
(async () => {
  const b = await chromium.launch(); const errs = [];
  const mk = async (qs, vp = { width: 1200, height: 900 }) => {
    const ctx = await b.newContext({ viewport: vp }); const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED/.test(m.text())) errs.push(m.text().slice(0, 160)); });
    await p.route(/workers\.dev/, r => r.abort());
    await p.goto(url + '?flag=design2:off&flag=themes:off&flag=miniTests:off&flag=listDay:off'); await p.goto(url + (qs || '')); return p;
  };
  const seed = p => p.evaluate(() => { goAdd(); draft.name = 'Biology'; draft.topics = ['Mitosis', 'Cell cycle', 'Meiosis']; savePlan(); go('dashboard'); });
  const info = p => p.evaluate(() => { const cs = getComputedStyle(document.body), h = document.querySelector('h1'); const a = getComputedStyle(document.documentElement).getPropertyValue('--accent-strong').trim();
    return { cls: document.documentElement.classList.contains('design'), body: cs.fontSize, h1: h ? getComputedStyle(h).fontSize : '', r: getComputedStyle(document.documentElement).getPropertyValue('--r').trim(), token: getComputedStyle(document.documentElement).getPropertyValue('--d-r').trim(), accent: a, tone: document.documentElement.dataset.tone, over: document.documentElement.scrollWidth > innerWidth + 1 }; });

  // flag OFF: nothing from the new look applies (the default is now on, so these checks force it off)
  let p = await mk('?flag=design:off'); await seed(p); let i = await info(p);
  ok('forced off: no design class', i.cls === false, JSON.stringify(i));
  ok('off: body text is 15px as before', i.body === '15px', i.body);
  ok('off: radius token is the old 8px and no design tokens exist', i.r === '8px' && i.token === '', i.r + '/' + i.token);
  const subj = () => p.evaluate(() => JSON.stringify((JSON.parse(localStorage.getItem('studyHallDemo_v1')) || {}).subjects));
  await p.waitForTimeout(1500); await p.goto(url); await p.waitForTimeout(300); const offState = await subj();

  // flag ON via URL override
  await p.waitForTimeout(400); await p.goto(url + '?flag=design:on'); i = await info(p);
  ok('on: design class set', i.cls === true);
  ok('on: body text 16px, radius 10px', i.body === '16px' && i.r === '10px', JSON.stringify(i));
  ok('on: accent comes from the design tokens (inline theme accent removed)', /^#(1f5f8c|0b4a75)$/i.test(i.accent), i.accent);
  ok('on: the override survives a reload', (await (async () => { await p.goto(url); return (await info(p)).cls; })()) === true);
  const onState = await subj();
  ok('on: saved plans and topics are identical to off (look only)', onState === offState, offState.slice(0,200)+' VS '+onState.slice(0,200));

  // contrast of white button text on the accent in both tones
  for (const [name, bg] of [['dark', '#121214'], ['light', '#FFFFFF']]) {
    await p.evaluate(c => { state.settings.themeColor = c; applyTheme(); render(); }, bg); i = await info(p);
    const btn = await p.evaluate(() => { const e = document.querySelector('.btn'); return e ? getComputedStyle(e).backgroundColor : ''; });
    ok(`on/${name}: tone detected as ${name}`, i.tone === name, i.tone);
    ok(`on/${name}: button text has at least 4.5:1 contrast`, btn && contrast([255, 255, 255], rgb(btn)) >= 4.5, btn);
    const m = await p.evaluate(() => { const e = document.querySelector('.muted,.small'); const c = e ? getComputedStyle(e).color : ''; const bgc = getComputedStyle(document.body).backgroundColor; return [c, bgc]; });
    ok(`on/${name}: small text has at least 4.5:1 contrast`, contrast(rgb(m[0]), rgb(m[1])) >= 4.5, m.join(' on '));
  }
  // theme color is still the user's
  ok('on: the chosen theme color is kept', await p.evaluate(() => state.settings.themeColor) === '#FFFFFF');

  // layout: no sideways scroll at phone, tablet, desktop; dashboard and settings
  for (const [w, h] of [[390, 800], [768, 1000], [1200, 900]]) {
    const q = await mk('?flag=design:on', { width: w, height: h }); await seed(q);
    for (const v of ['dashboard', 'settings', 'progress']) { await q.evaluate(v => go(v), v); ok(`on: no sideways scroll on ${v} at ${w}px`, !(await info(q)).over); }
    await q.close();
  }
  // 44px tap targets on a phone with touch
  { const ctx = await b.newContext({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true }); const q = await ctx.newPage(); await q.route(/workers\.dev/, r => r.abort()); await q.waitForTimeout(400); await q.goto(url + '?flag=design:on'); await seed(q);
    const small = await q.evaluate(() => [...document.querySelectorAll('.nav .pill,.btn-small,.xbtn,.tmenu summary')].filter(e => e.offsetParent && e.getBoundingClientRect().height < 43.5).map(e => e.className));
    ok('on: phone tap targets stay 44px', small.length === 0, small.join(',')); await ctx.close(); }


  // dashboard area (PR 2)
  { const q = await mk('?flag=design:off'); await seed(q);
    const g = () => q.evaluate(() => { const s = document.querySelector('.layout>.side'), pl = document.querySelector('.plan'), d = pl.querySelector('.btn-ghost:last-child'); return { sideR: getComputedStyle(s).borderRadius, sideBg: getComputedStyle(s).backgroundColor, sh: getComputedStyle(pl).boxShadow, del: getComputedStyle(d).color, card: getComputedStyle(pl).backgroundColor }; });
    const off = await g(); ok('dashboard off: Today column is a plain column and plan cards have no shadow', off.sideR === '0px' && off.sh === 'none', JSON.stringify(off));
    await q.waitForTimeout(400); await q.goto(url + '?flag=design:on'); const on = await g();
    ok('dashboard on: Today column is a rounded card and plans have a soft shadow', on.sideR === '16px' && on.sh !== 'none', JSON.stringify(on));
    ok('dashboard on: quieter Delete text still has 4.5:1 contrast', contrast(rgb(on.del), rgb(on.card)) >= 4.5, on.del + ' on ' + on.card);
    await q.close(); }

  // plan and schedule area (PR 3)
  { const q = await mk('?flag=design:off'); await seed(q); await q.evaluate(() => openSubject(state.subjects[0].id));
    const g = () => q.evaluate(() => { const d = document.querySelector('.day'), tb = document.querySelector('.tabs button.active'); return { dayB: getComputedStyle(d).borderTopWidth, tabB: getComputedStyle(tb).borderBottomWidth, top: getComputedStyle(document.querySelector('.topbar')).boxShadow }; });
    const off = await g(); ok('schedule off: 3px day rule, 2px tab underline, flat top bar', off.dayB === '3px' && off.tabB === '2px' && off.top === 'none', JSON.stringify(off));
    await q.waitForTimeout(400); await q.goto(url + '?flag=design:on'); await q.evaluate(() => openSubject(state.subjects[0].id)); const on = await g();
    ok('schedule on: 1px day rule, 3px tab underline, soft top bar shadow', on.dayB === '1px' && on.tabB === '3px' && on.top !== 'none', JSON.stringify(on));
    ok('schedule on: sticky day changer still sticks', await q.evaluate(() => getComputedStyle(document.querySelector('.daynav')).position) === 'sticky');
    await q.close(); }

  // subject and topic area (PR 4)
  { const q = await mk('?flag=design:off'); await seed(q); await q.evaluate(() => openSubject(state.subjects[0].id));
    const g = () => q.evaluate(() => { const c = document.querySelector('.tc'), n = c.querySelector('.tc-name'), m = c.querySelector('.small'); const cs = getComputedStyle(c); return { bl: cs.borderLeftWidth, r: cs.borderRadius, bg: cs.backgroundColor, name: getComputedStyle(n).color, small: getComputedStyle(m).color }; });
    const off = await g(); ok('topic card off: 4px colored left bar', off.bl === '4px', JSON.stringify(off));
    for (const [tone, col] of [['dark', '#121214'], ['light', '#F6F5F2']]) {
      await q.waitForTimeout(400); await q.goto(url + '?flag=design:on'); await q.evaluate(c => { state.settings.themeColor = c; applyTheme(); openSubject(state.subjects[0].id); }, col); const on = await g();
      ok(`topic card on/${tone}: no side bar, rounded 16px`, on.bl === '1px' && on.r === '16px', JSON.stringify(on));
      ok(`topic card on/${tone}: title and small text readable on the tinted card (4.5:1)`, contrast(rgb(on.name), rgb(on.bg)) >= 4.5 && contrast(rgb(on.small), rgb(on.bg)) >= 4.5, JSON.stringify(on)); }
    await q.close(); }

  // flashcards and practice area (PR 5)
  { const q = await mk('?flag=design:off'); await seed(q); await q.evaluate(() => go('flash'));
    const fl = () => q.evaluate(() => { const f = document.querySelector('.flash'), cs = getComputedStyle(f); return { r: cs.borderRadius, mh: cs.minHeight, sh: cs.boxShadow, fs: cs.fontSize }; });
    const off = await fl(); ok('flashcard off: 8px corners and no shadow', off.r === '8px' && off.sh === 'none', JSON.stringify(off));
    await q.waitForTimeout(400); await q.goto(url + '?flag=design:on'); await q.evaluate(() => go('flash')); const on = await fl();
    ok('flashcard on: bigger rounded card with shadow', on.r === '16px' && on.mh === '200px' && on.sh !== 'none' && parseFloat(on.fs) >= 18, JSON.stringify(on));
    ok('flashcard on: Show answer and card text still work', (await q.click('text=Show answer'), await q.locator('text=Got it').count() === 1));
    await q.evaluate(() => openTopic(state.subjects[0].id, 'Mitosis', 'Practice')); await q.click('text=Start practice');
    const tint = await q.evaluate(() => { const l = document.querySelector('.qblock label'), i = l.querySelector('input'); const a = getComputedStyle(l).backgroundColor; i.checked = true; const b = getComputedStyle(l).backgroundColor; return [a, b]; });
    ok('practice on: a chosen answer is tinted', tint[0] !== tint[1], tint.join(' -> '));
    await q.close(); }

  // progress and settings area (PR 6)
  { const q = await mk('?flag=design:off'); await seed(q); await q.evaluate(() => go('progress'));
    const g = () => q.evaluate(() => { const t = document.querySelector('.tile'), cs = getComputedStyle(t), n = getComputedStyle(t.querySelector('.big')); return { b: cs.borderTopWidth, r: cs.borderRadius, fs: n.fontSize }; });
    const off = await g(); ok('progress off: tiles are plain with a top rule', off.r === '0px' && off.fs === '22px', JSON.stringify(off));
    await q.waitForTimeout(400); await q.goto(url + '?flag=design:on'); await q.evaluate(() => go('progress')); const on = await g();
    ok('progress on: tiles are rounded cards with a bigger number', on.r === '16px' && on.fs === '28px', JSON.stringify(on));
    await q.evaluate(() => go('settings')); ok('settings on: appearance card is rounded and the color picker is still there', await q.evaluate(() => getComputedStyle(document.querySelector('.card')).borderRadius === '16px' && !!document.getElementById('colorPicker')));
    await q.close(); }

  // turning it off again restores today's look
  await p.goto(url + '?flag=design:off'); i = await info(p);
  ok('off again: class removed and 15px text back', !i.cls && i.body === '15px', JSON.stringify(i));
  await p.goto(url + '?flag=design:default'); i = await info(p);
  ok('default restored: the shipped default is on', i.cls === true);
  ok('no page errors', errs.length === 0, errs.join(' | '));
  await b.close();
  console.log(R.join('\n')); const f = R.filter(x => x.startsWith('FAIL')).length; console.log(`${R.length - f} passed, ${f} failed`); process.exit(f ? 1 : 0);
})();
