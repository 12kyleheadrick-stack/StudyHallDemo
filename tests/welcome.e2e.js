#!/usr/bin/env node
// New welcome page (flag `welcome2`): copy, buttons, no overflow on desktop/tablet/phone, axe in all 20 themes light and dark, flag off = old screen.
// Run: NODE_PATH=$(npm root -g) node tests/welcome.e2e.js [index.html]
const fs = require('fs'); const Q = require('./lib/qa'); const t = Q.counter();
const axeSrc = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
(async () => {
  const qa = await Q.start(process.argv[2]); const seed = (th, tone) => { const s = Q.emptyState(); if (th) { s.settings.theme = th; s.settings.themeMode = tone; } return s; };
  let p = await qa.newPage('?flag=welcome2:on', seed());
  const txt = async () => (await p.evaluate(() => document.querySelector('#app').innerText)).replace(/\s+/g, ' ');
  const T = await txt();
  t.ok('headline and Kyle\'s subline are shown', /StudyMeadow/.test(T) && /A day-by-day study plan made by us for you/.test(T));
  t.ok('three benefits are shown by default', (await p.locator('.w2-trust li').allTextContents()).join('|') === 'Free schedule maker|No account needed|Data stays in your browser');
  t.ok('three short step cards and a "How it works" link', await p.locator('.w2-card').count() === 3 && await p.locator('details.w2-more summary').count() === 1);
  t.ok('the full 7-step how-to is still there behind "How it works"', await p.locator('.w2-more .steps li').count() === 7);
  t.ok('the Today preview is marked as an example and has no controls', await p.locator('.w2-mock button, .w2-mock input, .w2-mock a').count() === 0 && /Example/.test(await p.locator('.w2-mock').innerText()));
  t.ok('exactly one h1', await p.locator('h1').count() === 1);
  await p.click('text=Create my plan'); await p.waitForTimeout(150);
  t.ok('Create my plan opens the new plan form', await p.evaluate(() => state.view) === 'plan' && await p.locator('#planName').count() === 1);
  await p.context().close();
  p = await qa.newPage('?flag=welcome2:on', seed()); await p.click('text=Try a sample plan'); await p.waitForTimeout(250);
  t.ok('Try a sample plan makes the sample plan', await p.evaluate(() => state.subjects.length === 1 && /Sample/.test(state.subjects[0].name)));
  await p.context().close();
  for (const [n, w, h] of [['desktop', 1280, 800], ['tablet', 820, 1100], ['phone', 390, 800]]) {
    p = await qa.newPage('?flag=welcome2:on', seed(), { viewport: { width: w, height: h } });
    t.ok(n + ': no sideways scrolling', await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
    t.ok(n + ': Create my plan is visible without scrolling', await p.evaluate(h => { const r = [...document.querySelectorAll('button')].find(b => /Create my plan/.test(b.innerText)).getBoundingClientRect(); return r.top >= 0 && r.bottom <= h; }, h));
    if (n === 'phone') t.ok('phone: cards stack in one column', await p.evaluate(() => { const c = [...document.querySelectorAll('.w2-card')]; return c[0].getBoundingClientRect().top < c[1].getBoundingClientRect().top && Math.abs(c[0].getBoundingClientRect().left - c[1].getBoundingClientRect().left) < 2; }));
    if (n === 'desktop') t.ok('desktop: cards sit side by side', await p.evaluate(() => { const c = [...document.querySelectorAll('.w2-card')]; return Math.abs(c[0].getBoundingClientRect().top - c[1].getBoundingClientRect().top) < 2; }));
    await p.context().close();
  }
  if (axeSrc) {
    let bad = []; for (const tone of ['light', 'dark']) for (const th of Q.THEMES) {
      p = await qa.newPage('?flag=welcome2:on', seed(th, tone), { viewport: { width: 1000, height: 900 }, colorScheme: tone }); await p.evaluate(axeSrc);
      const r = await p.evaluate(async () => (await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] } })).violations.map(v => v.id + ' ' + v.nodes[0].target.join(' ')));
      if (r.length) bad.push(th + '/' + tone + ': ' + r.join('; ')); await p.context().close();
    }
    t.ok('axe finds nothing on the welcome page in all 20 themes, light and dark', bad.length === 0, bad.slice(0, 3).join(' | '));
  } else t.ok('axe-core not installed here; skipped', true);
  p = await qa.newPage('?flag=welcome2:off', seed()); t.ok('flag off: the old welcome screen is unchanged', /Welcome to StudyMeadow/.test(await txt()) && await p.locator('.w2').count() === 0 && await p.locator('text=+ New plan').count() === 1); await p.context().close();
  for (const [width,height,tone] of [[320,568,'light'],[390,844,'dark'],[820,1024,'light'],[1280,900,'dark']]) {
    p = await qa.newPage('', seed('studyhall',tone), {viewport:{width,height},hasTouch:width<900});
    const welcome = await p.evaluate(async () => {
      await document.fonts.ready;
      const fits = document.documentElement.scrollWidth <= innerWidth;
      const books = document.querySelector('.md-books').getBoundingClientRect();
      const hero = document.querySelector('.w2-hero');
      const field = hero.getBoundingClientRect();
      const shapes = [...hero.querySelectorAll('.md-books use')];
      const painted = shapes.length === 5 && shapes.every(shape => shape.getBBox().width > 0);
      const cta = document.querySelector('.w2-main').getBoundingClientRect();
      const limit = innerWidth <= 520 ? document.querySelector('.nav').getBoundingClientRect().top : innerHeight;
      return fits && cta.bottom <= limit && document.querySelectorAll('.w2-trust li').length === 3 &&
        !document.querySelector('.w2-lead') && painted && getComputedStyle(hero).overflow === 'hidden' &&
        books.width > 0 && books.right > field.right && books.bottom > field.bottom &&
        books.left > field.left + field.width * .75 && books.top > field.top &&
        books.right - field.right < books.width * .15 &&
        document.fonts.check('700 32px Poppins') && document.fonts.check('400 16px Nunito');
    });
    t.ok('Meadow fits and loads fonts and artwork at ' + width, welcome);
    if (axeSrc) {
      await p.evaluate(axeSrc);
      const bad = await p.evaluate(async () => (await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}})).violations.map(x=>x.id));
      t.ok('Meadow axe ' + width, !bad.length, bad.join(', '));
    }
    await p.click('.w2-main');
    t.ok('Create my plan asks what the student wants to learn at ' + width, await p.locator('h1').innerText() === 'What do you want to learn?' && await p.locator('#ik-goal').isVisible() && await p.locator('#topicsInput').count() === 1);
    await p.context().close();
  }
  p = await qa.newPage('?flag=meadow:off', seed('studyhall','light'));
  t.ok('Meadow rollback restores the previous welcome', !await p.locator('.md-land').count() && /Free\. No account needed\. Your data stays in your browser\./.test(await txt()));
  await p.context().close();
  p = await qa.newPage('', seed('studyhall','light'));
  t.ok('other themes keep their palettes, icons do not duplicate', await p.evaluate(() => {
    setTheme('ocean'); render();
    return document.documentElement.dataset.theme === 'ocean' && !document.querySelector('.md-land') &&
      document.querySelectorAll('#navDash svg').length === 1 && THEME_LIST.length === 20;
  }));
  await p.context().close();
  t.ok('no page errors', qa.errors.length === 0, qa.errors.join(' | '));
  await qa.stop(); process.exit(t.done());
})();
