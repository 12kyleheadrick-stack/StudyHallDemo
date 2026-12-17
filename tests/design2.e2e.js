// Tests for the "design2" flag (second visual overhaul, layered on top of "design").
// off = today's look untouched; on = the new look with no data, layout or accessibility regressions.
// Usage: NODE_PATH=$(npm root -g) node tests/design2.e2e.js [index.html]
const { chromium } = require('playwright'); const path = require('path');
const indexPath = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')); const url = 'file://' + indexPath;
const R = []; const ok = (n, c, d) => R.push((c ? 'PASS ' : 'FAIL ') + n + (d !== undefined && !c ? '  [' + d + ']' : ''));
const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
const rgb = s => { const n = (s.match(/\d*\.?\d+/g) || []).slice(0, 3).map(Number); return /^color\(srgb/.test(s) ? n.map(v => v * 255) : n; };
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
(async () => {
  const b = await chromium.launch(); const errs = [];
  const mk = async (qs, vp = { width: 1200, height: 900 }, touch) => {
    const ctx = await b.newContext(Object.assign({ viewport: vp }, touch ? { hasTouch: true, isMobile: true } : {})); const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED/.test(m.text())) errs.push(m.text().slice(0, 160)); });
    await p.route(/workers\.dev/, r => r.abort());
    await p.goto(url + '?flag=themes:off'); await p.goto(url + (qs || '')); return p;
  };
  const seed = (p, color) => p.evaluate(c => { if (c) { state.settings.themeColor = c; save(); } goAdd(); draft.name = 'Biology'; draft.topics = ['Mitosis', 'Cell cycle', 'Meiosis']; savePlan(); go('dashboard'); applyTheme(); }, color || null);
  const info = p => p.evaluate(() => { const de = document.documentElement, cs = getComputedStyle(document.body), g = n => getComputedStyle(de).getPropertyValue(n).trim();
    return { d2: de.classList.contains('design2'), d1: de.classList.contains('design'), bodyBg: cs.backgroundColor, body: cs.fontSize, r: g('--r'), tok: g('--d2-r'), accent: g('--accent-strong'), tone: de.dataset.tone, over: de.scrollWidth > innerWidth + 1 }; });

  // ---- flag off: nothing changes ----
  let p = await mk('?flag=design2:off'); await seed(p); let off = await info(p);
  ok('off: no design2 class and no design2 tokens', off.d2 === false && off.tok === '', JSON.stringify(off));
  ok('off: the earlier refresh still applies (design class on by default)', off.d1 === true);
  const fp = async pg => { await pg.waitForTimeout(500); return pg.evaluate(() => [...document.querySelectorAll('h1,h2,.btn,.card,.plan,.topbar,.pill,input')].slice(0, 40).map(e => { const c = getComputedStyle(e); return [c.fontSize, c.fontWeight, c.borderRadius, c.backgroundColor, c.color, c.boxShadow, c.padding].join('|'); }).join('\n')); };
  const offFp = await fp(p);
  const pd = await mk(''); await seed(pd); const pon = await mk('?flag=design2:on'); await seed(pon); ok('default (no flag set) looks the same as forced on', await fp(pd) === await fp(pon));
  const p0 = await mk('?flag=design:off'); await seed(p0); const d0 = await info(p0); ok('design off + design2 on by default: design2 keeps its base classes', d0.d1 && d0.d2);
  const dataOf = pg => pg.evaluate(() => JSON.stringify(state.subjects.map(s => [s.name, (s.topics||[]).map(t => t.name||t), Object.keys(s.schedule||{}).length])));
  const stateOff = await dataOf(p);

  // ---- flag on ----
  p = await mk('?flag=design2:on'); await seed(p); let on = await info(p);
  ok('on: design2 and design classes are both set', on.d2 && on.d1, JSON.stringify(on));
  ok('on: design2 tokens exist and radius is the crisp 6px', on.tok === '6px' && on.r === '6px', on.r + '/' + on.tok);
  ok('on: body text is 16px', on.body === '16px', on.body);
  ok('on: saved data is identical with the flag on', await dataOf(p) === stateOff);
  for (const [tone, color] of [['light', '#FFFFFF'], ['dark', '#121214']]) {
    const q = await mk('?flag=design2:on'); await seed(q, color);
    const m = await q.evaluate(() => { const a = getComputedStyle(document.documentElement).getPropertyValue('--accent-strong').trim(); const bt = document.querySelector('.btn'); const sm = document.querySelector('.small'); const bg = getComputedStyle(document.body).backgroundColor;
      return { accent: a, btnBg: getComputedStyle(bt).backgroundColor, btnColor: getComputedStyle(bt).color, small: getComputedStyle(sm).color, page: bg, card: getComputedStyle(document.querySelector('.plan,.card')).backgroundColor, h: getComputedStyle(document.querySelector('h1,h2')).color }; });
    ok(`on/${tone}: primary button text has at least 4.5:1 contrast`, contrast(rgb(m.btnBg), rgb(m.btnColor)) >= 4.5, m.btnBg + ' ' + m.btnColor);
    ok(`on/${tone}: small text has at least 4.5:1 contrast on the page`, contrast(rgb(m.small), rgb(m.page)) >= 4.5, m.small + ' on ' + m.page);
    ok(`on/${tone}: small text has at least 4.5:1 contrast on a card`, contrast(rgb(m.small), rgb(m.card)) >= 4.5, m.small + ' on ' + m.card);
    ok(`on/${tone}: headings have at least 7:1 contrast on the page`, contrast(rgb(m.h), rgb(m.page)) >= 7, m.h + ' on ' + m.page);
    ok(`on/${tone}: the chosen theme color is kept`, await q.evaluate(c => state.settings.themeColor === c, color));
    await q.close();
  }
  // layout: no sideways scroll
  for (const [w, h] of [[390, 800], [768, 1000], [1200, 900]]) {
    const q = await mk('?flag=design2:on', { width: w, height: h }); await seed(q);
    for (const v of ['dashboard', 'settings', 'progress']) { await q.evaluate(v => go(v), v); ok(`on: no sideways scroll on ${v} at ${w}px`, !(await info(q)).over); }
    await q.close();
  }
  // 44px tap targets on a phone
  { const q = await mk('?flag=design2:on', { width: 390, height: 800 }, true); await seed(q);
    const small = await q.evaluate(() => [...document.querySelectorAll('.nav .pill,.btn-small,.xbtn,.tmenu summary,.btn,.btn-ghost')].filter(e => e.offsetParent && e.getBoundingClientRect().height < 43.5).map(e => e.className));
    ok('on: phone tap targets stay 44px', small.length === 0, small.join(',')); }
  // ---- shell (PR 2) ----
  { const q = await mk('?flag=design2:on', { width: 1200, height: 900 }); await seed(q);
    const m = await q.evaluate(() => { const t = document.querySelector('.topbar'), pl = document.querySelector('.nav .pill.active'); const cs = getComputedStyle(t);
      return { bg: cs.backgroundColor, brand: getComputedStyle(document.querySelector('.brand')).color, nav: getComputedStyle(document.querySelector('.nav .pill:not(.active)')).color, act: pl ? getComputedStyle(pl).color : '', pos: cs.position, nb: getComputedStyle(document.querySelector('.nav')).position }; });
    ok('shell: header is the dark global bar and stays sticky', /^rgb\(14, 47, 79\)|^rgb\(10, 29, 49\)/.test(m.bg) && m.pos === 'sticky', m.bg + ' ' + m.pos);
    ok('shell: brand and nav text have at least 4.5:1 contrast on the header', contrast(rgb(m.brand), rgb(m.bg)) >= 4.5 && contrast(rgb(m.nav), rgb(m.bg)) >= 4.5 && contrast(rgb(m.act), rgb(m.bg)) >= 4.5, JSON.stringify(m));
    ok('shell: desktop nav stays in the header (not fixed)', m.nb !== 'fixed', m.nb);
    await q.evaluate(() => openSubject(state.subjects[0].id)); await q.waitForTimeout(200);
    const tm = await q.evaluate(() => { const bs = [...document.querySelectorAll('.timer .btn,.timer .btn-ghost')].filter(e => e.offsetParent); return bs.map(e => { const c = getComputedStyle(e); return [c.backgroundColor, c.color, e.disabled]; }); });
    ok('shell: timer buttons are legible on the header', tm.length > 0 && tm.every(([bg, col, dis]) => dis || contrast(rgb(col), rgb(bg === 'rgba(0, 0, 0, 0)' ? 'rgb(14,47,79)' : bg)) >= 4.5), JSON.stringify(tm));
    await q.close(); }
  for (const [tone, color] of [['light', '#FFFFFF'], ['dark', '#121214']]) {
    const q = await mk('?flag=design2:on', { width: 390, height: 800 }, true); await seed(q, color);
    const m = await q.evaluate(() => { const n = document.querySelector('.nav'), r = n.getBoundingClientRect(); const ps = [...n.querySelectorAll('.pill')].filter(e => e.offsetParent).map(e => e.getBoundingClientRect()); return { pos: getComputedStyle(n).position, bottom: Math.round(r.bottom), vh: innerHeight, w: Math.round(r.width), hs: ps.map(p => Math.round(p.height)), ws: ps.map(p => Math.round(p.width)), count: ps.length }; });
    ok(`shell/${tone}: phone nav is a bottom tab bar across the screen`, m.pos === 'fixed' && m.bottom === m.vh && m.w === 390, JSON.stringify(m));
    ok(`shell/${tone}: tab bar items are at least 44px tall and 60px wide`, m.hs.every(h => h >= 44) && m.ws.every(w => w >= 60) && m.count >= 3, JSON.stringify(m));
    await q.evaluate(() => { window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }); }); await q.waitForTimeout(150);
    const cover = await q.evaluate(() => { const n = document.querySelector('.nav').getBoundingClientRect(); const els = [...document.querySelectorAll('#app *')].filter(e => e.checkVisibility() && e.getBoundingClientRect().height > 0); const last = els.map(e => e.getBoundingClientRect().bottom).reduce((a, b) => Math.max(a, b), 0); return { last: Math.round(last), navTop: Math.round(n.top) }; });
    ok(`shell/${tone}: the last content can scroll above the tab bar`, cover.last <= cover.navTop + 1, JSON.stringify(cover));
    await q.evaluate(() => go('settings')); await q.waitForTimeout(100);
    ok(`shell/${tone}: the current page is marked in the tab bar`, await q.evaluate(() => { const a = document.querySelector('.nav .pill.active'); return !!a && /Settings/.test(a.textContent); }));
    await q.close(); }
  // ---- dashboard (PR 3) ----
  { const q0 = await mk('?flag=design2:off'); await seed(q0);
    const o = await q0.evaluate(() => ({ grid: !!document.querySelector('.plan-grid'), d2: !!document.querySelector('.d2-dash'), cu: !!document.querySelector('.layout>.main')?.textContent.includes('Coming up') }));
    ok('dashboard/off: old layout (no plan grid, Coming up stays in the wide column)', !o.grid && !o.d2 && o.cu, JSON.stringify(o));
    const previous = await mk('?flag=design2:on&flag=topicFirst:off'); await seed(previous);
    const m = await previous.evaluate(() => ({ grid: !!document.querySelector('.main .plan-grid .plan'), sideHas: ['Today', 'Coming up', 'Quick tasks'].map(t => !!document.querySelector('.d2-dash>.side')?.textContent.includes(t)), mainHas: !!document.querySelector('.d2-dash>.main')?.textContent.includes('Your plans'), cards: document.querySelectorAll('.d2-dash>.side>.card').length }));
    ok('dashboard/rollback: plans in a card grid, Today, Coming up and Quick tasks in the side column', m.grid && m.sideHas.every(Boolean) && m.mainHas && m.cards === 3, JSON.stringify(m));
    await previous.close();
    const q = await mk('?flag=design2:on'); await seed(q);
    ok('dashboard/default: Today before the plan grid, then Coming up and Quick tasks',await q.evaluate(()=>{
      const cards=[...document.querySelectorAll('.d2-dash > *')];
      return cards.length===4 && cards[0].matches('.side') && cards[0].textContent.includes('Today') &&
        !!cards[1].querySelector('.plan-grid .plan') && cards[1].textContent.includes('Your plans') &&
        cards[2].textContent.includes('Coming up') && cards[3].textContent.includes('Quick tasks') &&
        cards[0].getBoundingClientRect().left < cards[1].getBoundingClientRect().left;
    }));
    await q.fill('#quickInput', 'Read ch 3'); await q.click('button[data-click="addQuick"], button[onclick*="addQuick"]'); await q.waitForTimeout(150);
    ok('dashboard/on: quick tasks still work', await q.evaluate(() => (state.quickTasks || []).some(t => t.text === 'Read ch 3')));
    await q.click('.plan-grid .plan .btn:has-text("Open plan")'); await q.waitForTimeout(150);
    ok('dashboard/on: Open plan still opens the plan', await q.evaluate(() => state.view === 'subject'));
    await q.close(); await q0.close(); }
  for (const [w, h] of [[390, 800], [820, 1000], [1280, 900]]) {
    const q = await mk('?flag=design2:on', { width: w, height: h }, w < 500); await seed(q);
    const m = await q.evaluate(() => { const g = document.querySelector('.plan-grid'), cs = [...document.querySelectorAll('.plan-grid .plan')].map(e => Math.round(e.getBoundingClientRect().width)); const pills = [...document.querySelectorAll('.d2-dash>.side .day-pill')].map(e => Math.round(e.getBoundingClientRect().height)); return { cols: cs, pills, over: document.documentElement.scrollWidth > innerWidth + 1, side: Math.round(document.querySelector('.d2-dash>.side').getBoundingClientRect().width) }; });
    ok(`dashboard/on: no sideways scroll and the side column fits at ${w}px`, !m.over && m.side <= w, JSON.stringify(m));
    if (w < 500) ok('dashboard/on: day buttons are at least 44px tall on a phone', m.pills.length === 7 && m.pills.every(x => x >= 43.5), JSON.stringify(m.pills));
    await q.close(); }
  // ---- plan and schedule (PR 4) ----
  for (const [w, h, touch] of [[390, 800, true], [820, 1000, false], [1280, 900, false]]) {
    const q = await mk('?flag=design2:on', { width: w, height: h }, touch);
    await q.evaluate(() => { goAdd(); draft.name = 'Biology'; draft.topics = ['Mitosis', 'Cell cycle', 'Meiosis', 'Photosynthesis', 'Respiration', 'DNA replication', 'Genetics', 'Evolution']; draft.endDate = new Date(Date.now() + 864e5 * 25).toISOString().slice(0, 10); savePlan(); openSubject(state.subjects[0].id); }); await q.waitForTimeout(300);
    const m = await q.evaluate(() => ({ hero: !!document.querySelector('.d2-hero h1'), tabs: [...document.querySelectorAll('.tabs button')].map(e => Math.round(e.getBoundingClientRect().height)), over: document.documentElement.scrollWidth > innerWidth + 1, acts: [...document.querySelectorAll('.tc .act')].map(e => Math.round(e.getBoundingClientRect().height)) }));
    ok(`plan/${w}: plan header card, 44px+ tabs and lesson rows, no sideways scroll`, m.hero && m.tabs.every(x => x >= 44) && m.acts.every(x => x >= 44) && !m.over, JSON.stringify(m));
    await q.evaluate(() => window.scrollTo({ top: 1400, behavior: 'instant' })); await q.waitForTimeout(400);
    const st = await q.evaluate(() => { const tb = document.querySelector('.topbar').getBoundingClientRect(), dn = document.querySelector('.daynav').getBoundingClientRect(); return { tbBottom: Math.round(tb.bottom), dnTop: Math.round(dn.top), dnBottom: Math.round(dn.bottom), vh: innerHeight }; });
    ok(`plan/${w}: the day changer stays pinned under the header while scrolling`, Math.abs(st.dnTop - st.tbBottom) <= 1 && st.dnBottom < st.vh * .5, JSON.stringify(st));
    const sp = await q.evaluate(() => { const cur = document.querySelector('.daynav-cur')?.textContent || ''; const secs = [...document.querySelectorAll('#app section.day[data-day]')]; return { cur, nSecs: secs.length, sel: selectedDayISO, today: todayISO() }; });
    ok(`plan/${w}: scrolling the schedule moves the selected day (scroll spy)`, sp.nSecs > 3 && sp.sel !== sp.today, JSON.stringify(sp));
    await q.evaluate(() => goDay(addDays(todayISO(), 3))); await q.waitForTimeout(900);
    const gd = await q.evaluate(() => { const sec = document.querySelector('#app section.day[data-day="' + addDays(todayISO(), 3) + '"]'); const tb = document.querySelector('.topbar').getBoundingClientRect().bottom + document.querySelector('.daynav').offsetHeight; const r = sec ? sec.getBoundingClientRect() : null; return { top: r ? Math.round(r.top) : null, limit: Math.round(tb) }; });
    ok(`plan/${w}: jumping to a day lands it just below the pinned bars`, gd.top !== null && gd.top >= gd.limit - 4 && gd.top <= gd.limit + 120, JSON.stringify(gd));
    await q.evaluate(() => { const c = document.querySelector('.tc-chk'); c.click(); }); await q.waitForTimeout(150);
    ok(`plan/${w}: ticking a topic still saves it as done`, await q.evaluate(() => state.subjects[0].topics.some(t => topicDone(state.subjects[0], t))));
    await q.close(); }
  // ---- subject and topic pages (PR 5) ----
  for (const [w, h, touch] of [[390, 800, true], [820, 1000, false], [1280, 900, false]]) {
    const q = await mk('?flag=design2:on', { width: w, height: h }, touch); await seed(q);
    await q.evaluate(() => openTopic(state.subjects[0].id, 'Mitosis')); await q.waitForTimeout(300);
    const m = await q.evaluate(() => { const secs = [...document.querySelectorAll('details.tc-sec>summary')]; return { page: !!document.querySelector('.tc-page'), n: secs.length, hs: secs.map(e => Math.round(e.getBoundingClientRect().height)), chipH: [...document.querySelectorAll('details.tc-sec>summary .chip')].map(e => Math.round(e.getBoundingClientRect().height)), over: document.documentElement.scrollWidth > innerWidth + 1, bg: getComputedStyle(document.querySelector('details.tc-sec')).backgroundColor }; });
    ok(`topic/${w}: sections are flat rows of at least 44px, chips not stretched, no sideways scroll`, m.page && m.n >= 3 && m.hs.every(x => x >= 44) && m.chipH.every(x => x < 40) && !m.over && /rgba\(0, 0, 0, 0\)|transparent/.test(m.bg), JSON.stringify(m));
    await q.evaluate(() => { document.querySelectorAll('details.tc-sec').forEach(d => d.open = false); document.querySelectorAll('details.tc-sec')[1].open = true; });
    ok(`topic/${w}: a section opens and shows its content`, await q.evaluate(() => document.querySelectorAll('details.tc-sec[open] .sec-body').length >= 1 && document.querySelectorAll('details.tc-sec[open] .sec-body')[0].getBoundingClientRect().height > 20));
    await q.evaluate(() => { openSubject(state.subjects[0].id); document.querySelector('#tab-materials').click(); }); await q.waitForTimeout(250);
    const mm = await q.evaluate(() => ({ dz: !!document.querySelector('.dropzone'), over: document.documentElement.scrollWidth > innerWidth + 1, hs: [...document.querySelectorAll('#tabpanel .btn,#tabpanel .btn-small,#tabpanel input')].filter(e => e.offsetParent).map(e => Math.round(e.getBoundingClientRect().height)) }));
    ok(`subject/${w}: materials tab has no sideways scroll and 44px controls on a phone`, mm.dz && !mm.over && (w > 500 || mm.hs.every(x => x >= 43.5)), JSON.stringify(mm));
    await q.close(); }
  // ---- flashcards and practice (PR 6) ----
  for (const [w, h, touch] of [[390, 800, true], [820, 1000, false], [1280, 900, false]]) {
    const q = await mk('?flag=design2:on', { width: w, height: h }, touch); await seed(q);
    await q.evaluate(() => go('flash')); await q.waitForTimeout(250);
    const f = await q.evaluate(() => { const c = document.querySelector('.flash'); const b = [...document.querySelectorAll('#app button')].filter(e => e.offsetParent).map(e => Math.round(e.getBoundingClientRect().height)); return { card: c ? Math.round(c.getBoundingClientRect().height) : 0, btn: b, over: document.documentElement.scrollWidth > innerWidth + 1, shadow: c ? getComputedStyle(c).boxShadow : '' }; });
    ok(`flash/${w}: flashcard is a flat, roomy card and buttons fit (44px on a phone)`, f.card >= 200 && f.shadow === 'none' && !f.over && (w > 500 || f.btn.every(x => x >= 43.5)), JSON.stringify(f));
    const before = await q.evaluate(() => document.querySelector('.flash').textContent);
    await q.evaluate(() => { [...document.querySelectorAll('#app button')].find(e => /Show answer/.test(e.textContent)).click(); }); await q.waitForTimeout(150);
    ok(`flash/${w}: Show answer still flips the card`, await q.evaluate(b => document.querySelector('.flash').textContent !== b, before));
    await q.evaluate(() => { openSubject(state.subjects[0].id); document.querySelector('#tab-quizzes').click(); }); await q.waitForTimeout(250);
    const qz = await q.evaluate(() => ({ rows: document.querySelectorAll('#tabpanel .trow').length, btn: [...document.querySelectorAll('#tabpanel .btn-small')].filter(e => e.offsetParent).map(e => Math.round(e.getBoundingClientRect().height)), over: document.documentElement.scrollWidth > innerWidth + 1 }));
    ok(`quiz list/${w}: rows are a divided list, no sideways scroll, 44px buttons on a phone`, qz.rows >= 3 && !qz.over && (w > 500 || qz.btn.every(x => x >= 43.5)), JSON.stringify(qz));
    await q.evaluate(() => { [...document.querySelectorAll('#tabpanel .btn-small')].find(e => /Start quiz/.test(e.textContent)).click(); }); await q.waitForTimeout(300);
    const qs = await q.evaluate(() => { const ls = [...document.querySelectorAll('.qblock label')].filter(e => e.offsetParent); return { n: ls.length, hs: ls.map(e => Math.round(e.getBoundingClientRect().height)), over: document.documentElement.scrollWidth > innerWidth + 1 }; });
    ok(`quiz/${w}: answer options are rows of at least 44px`, qs.n >= 4 && qs.hs.every(x => x >= 44) && !qs.over, JSON.stringify(qs));
    await q.evaluate(() => { document.querySelector('.qblock label input').click(); }); await q.waitForTimeout(100);
    ok(`quiz/${w}: choosing an answer marks the row`, await q.evaluate(() => { const l = document.querySelector('.qblock label:has(input:checked)'); return !!l && getComputedStyle(l).borderColor !== getComputedStyle(document.querySelector('.qblock label:not(:has(input:checked))') || l).borderColor; }));
    await q.close(); }
  // ---- progress and settings (PR 7) ----
  for (const [w, h, touch] of [[390, 800, true], [820, 1000, false], [1280, 900, false]]) {
    const q = await mk('?flag=design2:on', { width: w, height: h }, touch); await seed(q);
    await q.evaluate(() => go('progress')); await q.waitForTimeout(200);
    const pg = await q.evaluate(() => ({ tiles: document.querySelectorAll('.tile').length, groups: [...document.querySelectorAll('.tiles~.group')].map(e => getComputedStyle(e).borderTopWidth), over: document.documentElement.scrollWidth > innerWidth + 1 }));
    ok(`progress/${w}: four tiles and section cards, no sideways scroll`, pg.tiles === 4 && pg.groups.length >= 3 && pg.groups.every(x => x === '1px') && !pg.over, JSON.stringify(pg));
    await q.evaluate(() => go('settings')); await q.waitForTimeout(250);
    const st = await q.evaluate(() => { const cs = [...document.querySelectorAll('.d2-settings>.card')]; const lefts = [...new Set(cs.map(c => Math.round(c.getBoundingClientRect().left)))]; const inp = [...document.querySelectorAll('.d2-settings input:not([type=checkbox]):not([type=radio]):not([type=color]),.d2-settings .btn,.d2-settings .btn-ghost,.d2-settings select')].filter(e => e.offsetParent).map(e => Math.round(e.getBoundingClientRect().height)); return { n: cs.length, cols: lefts.length, over: document.documentElement.scrollWidth > innerWidth + 1, inp }; });
    ok(`settings/${w}: cards in ${w >= 900 ? 'two columns' : 'one column'}, no sideways scroll, 44px controls on a phone`, st.n >= 3 && st.cols === (w >= 900 ? 2 : 1) && !st.over && (w > 500 || st.inp.every(x => x >= 43.5)), JSON.stringify(st));
    if (w > 1000) { await q.evaluate(() => { document.getElementById('hexInput').value = '#FFF7E0'; applySettings(); }); await q.waitForTimeout(300);
      ok('settings: changing the theme color still works', await q.evaluate(() => /fff7e0/i.test(state.settings.themeColor) && document.documentElement.classList.contains('design2'))); }
    await q.evaluate(() => goAdd()); await q.waitForTimeout(250);
    ok(`add plan/${w}: the form has no sideways scroll`, !(await info(q)).over);
    await q.close(); }
  { const q = await mk('?flag=design2:on', { width: 390, height: 800 }, true); await seed(q);
    const o = await q.evaluate(() => { const t = s => { const el = [...document.querySelectorAll('#app h2,#app h1,#app .card b,#app .group>b')].find(e => e.textContent.trim().startsWith(s)); return el ? Math.round(el.getBoundingClientRect().top + scrollY) : -1; }; return { today: t('Today'), plans: t('Your plans'), cu: t('Coming up'), qt: t('Quick tasks') }; });
    ok('dashboard/phone: order is Today, then plans, then Coming up and Quick tasks', o.today >= 0 && o.today < o.plans && o.plans < o.cu && o.cu < o.qt, JSON.stringify(o)); await q.close(); }
  { const q = await mk('?flag=design2:on', { width: 1366, height: 768 }, true); await seed(q);
    const m = await q.evaluate(() => [...document.querySelectorAll('#app details.more')].map(d => { const s = d.querySelector('summary'); const dr = d.getBoundingClientRect(), sr = s.getBoundingClientRect(); return { mark: getComputedStyle(s, '::after').content, gap: Math.round(dr.height - sr.height) }; }));
    ok('dashboard: collapsed boxes ("How it works", "Add homework or an exam") show a + marker', m.length >= 1 && m.every(x => x.mark === '"+"'), JSON.stringify(m));
    ok('dashboard: collapsed boxes have no extra empty space above the title (summary fills the box)', m.every(x => x.gap <= 3), JSON.stringify(m)); await q.close(); }
  //@@MORE@@
  ok('no page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
  await b.close();
  R.forEach(l => console.log(l)); const f = R.filter(l => l.startsWith('FAIL')).length; console.log(`\n${R.length - f} passed, ${f} failed`); process.exit(f ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
