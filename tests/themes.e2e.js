#!/usr/bin/env node
// Themes (flag "themes"): 20 themes x Light/Dark/Auto replace the color picker. Real app in a browser over http.
// Run: NODE_PATH=$(npm root -g) node tests/themes.e2e.js [index.html]
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs'); const http = require('http');
const indexPath = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')); const root = path.dirname(indexPath);
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const srv = http.createServer((req, res) => { const f = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('nf'); } res.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
let pass = 0, fail = 0; const ok = (n, c, d) => { if (c) { pass++; console.log('PASS ' + n); } else { fail++; console.log('FAIL ' + n + (d !== undefined ? '  [' + d + ']' : '')); } };
const rgb = s => { const m = (String(s).match(/[\d.]+/g) || []).slice(0, 3).map(Number); return /^color\(srgb/.test(s) ? m.map(v => v * 255) : m; };
const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const URL0 = 'http://127.0.0.1:' + srv.address().port + '/index.html';
  const b = await chromium.launch(); const errs = [];
  const mk = async (query, seed, opts = {}) => {
    const ctx = await b.newContext(Object.assign({ viewport: { width: 1000, height: 1200 } }, opts)); const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 160)); });
    await p.route(/workers\.dev|youtube/, r => r.abort());
    if (seed) await p.addInitScript(s => { if (!localStorage.getItem('studyHallDemo_v1')) localStorage.setItem('studyHallDemo_v1', JSON.stringify(s)); }, seed);
    await p.goto(URL0 + (query || '')); return p;
  };
  const baseState = (extra = {}, withPlan = false) => Object.assign({ subjects: withPlan ? [{ id: 's1', name: 'Biology', topics: ['Cells'], cards: [], materials: [], schedule: {}, topicMeta: {} }] : [], quickTasks: [], settings: { themeColor: '#121214', autoAccent: true }, logged: {}, stopwatch: { elapsed: 0, loggedToday: 0, running: false, lastStart: 0 } }, extra);
  const st = p => p.evaluate(() => ({ theme: state.settings.theme, mode: state.settings.themeMode, color: state.settings.themeColor, auto: state.settings.autoAccent, tone: document.documentElement.dataset.tone, dt: document.documentElement.dataset.theme, cls: document.documentElement.className }));

  // ---- flag off: today's picker and old color, nothing new
  let p = await mk('?flag=themes:off', baseState({ settings: { themeColor: '#2e7d4f', autoAccent: true } }, true));
  await p.evaluate(() => go('settings'));
  ok('off: the color picker, hex box and swatches are shown', await p.locator('#hexInput').count() === 1 && await p.locator('.swatch').count() === 6 && await p.locator('#autoAccent').count() === 1);
  ok('off: no theme cards and no themes class', await p.locator('.thm').count() === 0 && !(await st(p)).cls.includes('themes') && (await st(p)).dt === undefined);
  ok('off: the saved color still sets the background', await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--bg').trim().toLowerCase()) === '#2e7d4f');
  ok('off: no theme fields were saved', (await st(p)).theme === undefined && (await st(p)).mode === undefined);
  await p.close();

  // ---- flag on: picker is gone, 20 cards, Light/Dark/Auto
  p = await mk('?flag=themes:on', baseState({}, true)); await p.evaluate(() => go('settings'));
  ok('on: color picker, hex box, swatches and auto accent are removed', await p.locator('#hexInput,#colorPicker,.swatch,#autoAccent,#rRange').count() === 0);
  ok('on: 20 theme cards, each with a different name', await p.locator('.thm').count() === 20 && new Set(await p.locator('.thm-name').allTextContents()).size === 20);
  ok('on: Light, Dark and Auto buttons exist', JSON.stringify(await p.locator('.seg button').allTextContents()) === '["Auto","Light","Dark"]');
  ok('on: no brand names in theme names', !/spotify|discord|github|notion|netflix|twitter|reddit|twitch|instagram|airbnb|duolingo|apple|facebook|linkedin/i.test((await p.locator('.thm-name').allTextContents()).join(' ')));
  let s0 = await st(p); ok('on: an existing user with the default color keeps a dark look on the default theme', s0.theme === 'studyhall' && s0.mode === 'dark' && s0.tone === 'dark', JSON.stringify(s0));
  await p.click('.thm[data-theme=nord]'); s0 = await st(p);
  ok('on: clicking a theme applies and saves it', s0.theme === 'nord' && s0.dt === 'nord' && await p.locator('.thm[data-theme=nord][aria-pressed=true]').count() === 1, JSON.stringify(s0));
  ok('on: the page background is that theme', await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--bg').trim().toUpperCase()) === '#2E3440');
  await p.click('.seg button:has-text("Light")'); s0 = await st(p);
  ok('on: Light switches the tone and saves it', s0.mode === 'light' && s0.tone === 'light' && s0.theme === 'nord', JSON.stringify(s0));
  await p.click('.seg button:has-text("Dark")'); ok('on: Dark switches the tone', (await st(p)).tone === 'dark');
  await p.reload(); s0 = await st(p); ok('on: theme and mode survive a reload', s0.dt === 'nord' && s0.mode === 'dark', JSON.stringify(s0));
  await p.evaluate(() => go('settings')); await p.click('.seg button:has-text("Auto")'); await p.emulateMedia({ colorScheme: 'light' }); await p.waitForTimeout(100); ok('auto: follows a light device', (await st(p)).tone === 'light');
  await p.emulateMedia({ colorScheme: 'dark' }); await p.waitForTimeout(100); ok('auto: follows a dark device live', (await st(p)).tone === 'dark');
  ok('on: the old color is left untouched', (await st(p)).color === '#121214' && (await st(p)).auto === true);
  // flag turned back off: old color works again
  await p.goto(URL0 + '?flag=themes:off'); ok('rollback: flag off restores the old picker and old color', await p.evaluate(() => { go('settings'); return !!document.getElementById('hexInput') && !document.querySelector('.thm') && !document.documentElement.dataset.theme; }));
  await p.close();

  // ---- new user: Auto, default theme
  p = await mk('?flag=themes:on'); s0 = await st(p); ok('new user: default theme with Auto', s0.theme === 'studyhall' && s0.mode === 'auto', JSON.stringify(s0)); await p.close();
  { const q = await mk('?flag=themes:on', null, { colorScheme: 'light' }); ok('new user on a light device gets the light look', (await st(q)).tone === 'light'); await q.close(); }

  // ---- migration of custom colors (old color stays saved)
  const mig = [['#003153', 'dark', null], ['#e8c84a', 'light', 'yellow'], ['#FFFFFF', 'light', null], ['#2e7d4f', 'dark', null], ['#1a7a8c', 'dark', null]];
  for (const [c, tone, want] of mig) {
    const q = await mk('?flag=themes:on', baseState({ settings: { themeColor: c, autoAccent: false } }, true)); const s = await st(q);
    ok(`migrate ${c}: moved to a ${tone} theme and mode`, s.mode === tone && s.tone === tone && !!s.theme && (want ? ['gruvbox', 'sunflower', 'solarized'].includes(s.theme) : true), JSON.stringify(s));
    ok(`migrate ${c}: old color and auto-accent stay saved untouched`, s.color === c && s.auto === false);
    const bg = await q.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--bg').trim()); const d = hex(bg).reduce((a, v, i) => a + Math.abs(v - hex(c.length === 7 ? c : '#000000')[i]), 0);
    ok(`migrate ${c}: the theme is a close match`, d < 330, bg + ' vs ' + c); await q.close();
  }
  { const q = await mk('?flag=themes:on', baseState({ settings: { themeColor: 'nonsense' } }, true)); ok('migrate: a broken saved color falls back safely', (await st(q)).theme === 'studyhall'); await q.close(); }
  { const q = await mk('?flag=themes:on', baseState({ settings: { themeColor: '#121214', theme: 'bogus', themeMode: 'sepia' } }, true)); const s = await st(q); ok('migrate: unknown saved theme or mode is repaired', s.theme === 'studyhall' && ['auto', 'dark'].includes(s.mode)); await q.close(); }

  // ---- contrast: every theme x light/dark, with design2 on and off (WCAG AA)
  for (const d2 of ['on', 'off']) {
    const q = await mk('?flag=themes:on&flag=design2:' + d2 + '&flag=design:' + d2, baseState({}, true));
    const ids = await q.evaluate(() => THEME_LIST.map(t => t[0])); ok(`contrast/${d2}: 20 themes listed`, ids.length === 20);
    for (const id of ids) for (const tone of ['light', 'dark']) {
      const v = await q.evaluate(([id, tone]) => { state.settings.theme = id; state.settings.themeMode = tone; render(); const cs = getComputedStyle(document.documentElement); const g = n => cs.getPropertyValue(n).trim(); const o = {}; ['--bg', '--card', '--panel', '--input', '--text', '--muted', '--danger', '--accent-light', '--accent-strong', '--d2-nav', '--d2-nav-muted'].forEach(n => o[n] = g(n)); o.page = getComputedStyle(document.body).backgroundColor;
        const scene = getComputedStyle(document.body,'::before');
        o.haze = scene.backgroundImage.includes('meadow-hills.svg') ? Number(scene.opacity) : 0; o.btn = (() => { const e = document.createElement('button'); e.className = 'btn'; document.body.appendChild(e); const c = getComputedStyle(e).backgroundColor; e.remove(); return c; })(); o.tone = document.documentElement.dataset.tone; return o; }, [id, tone]);
      const surf = [v['--bg'], v['--card'], v['--panel'], v['--input']].map(x => x.startsWith('#') ? hex(x) : rgb(x)); surf.push(rgb(v.page));
      const bad = []; const need = (label, fg, bgs, min) => bgs.forEach((bg, i) => { const r = cr(fg, bg); if (r < min) bad.push(`${label} on surface ${i} = ${r.toFixed(2)}`); });
      const fg = n => hex(v[n]);
      if (d2 === 'on') {
        // Conservative bounds from the darkest tree/hill channels and the white cloud.
        const ink = tone === 'light' ? [51,114,84] : [255,255,255];
        const composite = rgb(v.page).map((c,i) => c*(1-v.haze) + ink[i]*v.haze);
        need('muted over landscape', fg('--muted'), [composite], 4.5);
        need('text over landscape', fg('--text'), [composite], 7);
        ok('landscape visible and readable: '+id+' '+tone, v.haze > 0 && !bad.length, bad.join(', '));
      }
      need('text', fg('--text'), surf, 7); need('muted', fg('--muted'), surf, 4.5); need('danger', fg('--danger'), surf, 4.5); need('accent-light', fg('--accent-light'), surf, 4.5);
      need('white on accent-strong', [255, 255, 255], [fg('--accent-strong')], 4.5); need('white on button', [255, 255, 255], [rgb(v.btn)], 4.5);
      if (d2 === 'on') { need('nav text', [255, 255, 255], [fg('--d2-nav')], 4.5); need('nav muted', fg('--d2-nav-muted'), [fg('--d2-nav')], 4.5); }
      ok(`contrast/${d2}: ${id} ${tone} passes WCAG AA`, bad.length === 0 && v.tone === tone, bad.join('; '));
    }
    await q.close();
  }

  // Wordmark: "Meadow" is green and readable in the header (4.5:1) and in the large welcome title (3:1) in every theme and tone.
  {
    const q = await mk('', baseState());
    const rows = await q.evaluate(() => {
      const out = [];
      for (const [id] of THEME_LIST) for (const tone of ['light', 'dark']) {
        Object.assign(state.settings, { theme: id, themeMode: tone }); render();
        const c = (sel, p) => { const e = document.querySelector(sel); return e ? getComputedStyle(e)[p] : ''; };
        const hero = c('.w2-hero', 'backgroundImage').match(/rgb\([^)]*\)/g) || [];
        out.push({ id, tone, head: c('.brand .mw', 'color'), nav: c('.topbar', 'backgroundColor'), title: c('.w2-copy .mw', 'color'), study: c('.w2-copy h1', 'color'), behind: hero.length ? hero : [getComputedStyle(document.body).backgroundColor], name: document.querySelector('.brand').textContent + '|' + document.querySelector('#w2h').textContent });
      }
      return out;
    });
    const badHead = rows.filter(r => r.head !== 'rgb(127, 217, 154)' || cr(rgb(r.head), rgb(r.nav)) < 4.5);
    const badTitle = rows.filter(r => r.title === r.study || r.behind.some(b => cr(rgb(r.title), rgb(b)) < 3));
    ok('wordmark: green Meadow in the header is readable in all 20 themes, light and dark', rows.length === 40 && !badHead.length, JSON.stringify(badHead.slice(0, 3)));
    ok('wordmark: green Meadow in the welcome title is readable in all 20 themes, light and dark', !badTitle.length, JSON.stringify(badTitle.slice(0, 3)));
    for (const f of ['meadow', 'design2', 'themes']) {
      const o = await mk('?flag=' + f + ':off', baseState({ settings: { themeColor: '#8a8a8a', autoAccent: true } }));
      const same = await o.evaluate(() => ['.brand .mw', '.w2-copy .mw'].map(s => { const e = document.querySelector(s); return !!e && getComputedStyle(e).color === getComputedStyle(e.parentElement).color; }));
      ok('wordmark: plain text color with ' + f + ' off', same.every(Boolean), JSON.stringify(same)); await o.close();
    }
    ok('wordmark: the name still reads as one word', rows.every(r => r.name === 'StudyMeadow|StudyMeadow'));
    await q.close();
  }

  // At narrow widths the Today date sits over the sky. Test the most transparent
  // end of the shared Today and schedule overlay, against the brightest and darkest art.
  for (const width of [390,820]) {
    const page = await mk('',baseState({},true),{viewport:{width,height:844}});
    const samples = await page.evaluate(() => {
      const result = [];
      for (const [id] of THEME_LIST) for (const tone of ['light','dark']) {
        Object.assign(state.settings,{theme:id,themeMode:tone});
        render();
        const card = document.querySelector('.d2-dash>.side>.card:first-child');
        const cs = getComputedStyle(card);
        const probe = document.createElement('span');
        probe.style.backgroundColor = 'var(--paper)';
        card.appendChild(probe);
        const paper = getComputedStyle(probe).backgroundColor;
        result.push({id,tone,paper,muted:cs.getPropertyValue('--muted').trim(),
          card:cs.getPropertyValue('--card').trim(),sky:cs.backgroundImage.includes('meadow-sky.svg')});
      }
      return result;
    });
    const failures = samples.filter(({tone,paper,muted,card,sky}) => {
      const alpha = Number(paper.match(/(?:\/|,)\s*([\d.]+)\)$/)?.[1]);
      const art = tone === 'dark' ? [255,255,255] : [51,114,84];
      const surface = hex(card).map((c,i) => alpha*c+(1-alpha)*art[i]);
      return !sky || !(alpha > 0 && alpha <= 1 && cr(hex(muted),surface) >= 4.5);
    });
    ok('Today card date contrast across all palettes at '+width, samples.length === 40 && failures.length === 0, JSON.stringify(failures.slice(0,2)));
    await page.close();
  }

  // ---- layout and tap targets
  for (const [w, h] of [[390, 800], [820, 1000], [1200, 900]]) {
    const q = await mk('?flag=themes:on&flag=themePicker:on', baseState({}, true), { viewport: { width: w, height: h } }); await q.evaluate(() => go('settings'));
    await q.locator('.thm[data-theme=ocean]').click();
    const meadow = q.locator('.thm[data-theme=studyhall]');
    ok(`StudyMeadow stays green after selecting Ocean at ${w}px`, await meadow.locator('path:last-child').evaluate(e => getComputedStyle(e).fill === 'rgb(37, 106, 73)') && await meadow.getAttribute('aria-pressed') === 'false');
    if (w === 390) {
      await q.emulateMedia({ colorScheme: 'dark' });
      await q.locator('.seg button').first().click();
      await q.emulateMedia({ colorScheme: 'light' });
      await q.waitForSelector('.thm[data-tone=light]');
      ok('Auto refreshes all previews in place', await q.locator('.thm[data-tone=light]').count() === 20);
    }
    ok(`layout: no sideways scroll on settings at ${w}px`, await q.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1));
    const small = await q.evaluate(() => [...document.querySelectorAll('.seg button,.thm')].filter(e => e.getBoundingClientRect().height < 43.5).length); ok(`layout: theme cards and switch are at least 44px tall at ${w}px`, small === 0);
    await q.close();
  }
  ok('no page errors', errs.length === 0, errs.join(' | '));
  console.log(pass + ' passed, ' + fail + ' failed'); await b.close(); srv.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
