#!/usr/bin/env node
// Dashboard extras: the flashcards-waiting nudge on the Today card (flag `dueNudge`).
// Run: NODE_PATH=$(npm root -g) node tests/dashboard.e2e.js [index.html]
const Q = require('./lib/qa'); const t = Q.counter();
(async () => {
  const qa = await Q.start(process.argv[2]);
  const mk = (cards) => { const s = Q.fullState(); s.subjects[0].cards = cards; s.subjects[1].cards = []; return s; };
  const today = new Date(); const iso = d => { const x = new Date(today.getTime() + d * 86400000); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
  const card = (id, due) => Object.assign({ id, front: 'f' + id, back: 'b' + id }, due ? { due } : {});
  let p = await qa.newPage('', mk([card('a', iso(-2)), card('b', iso(0)), card('c', iso(5)), card('d'), card('e')]), { viewport: { width: 1000, height: 1000 } });
  t.ok('default dashboard groups plans under Your subjects', await p.locator('.main h2').first().innerText() === 'Your subjects');
  await p.evaluate(() => openSubject(state.subjects[0].id));
  await p.evaluate(() => document.fonts.ready);
  for (const width of [1061, 1121, 1200]) {
    await p.setViewportSize({width, height: 900});
    t.ok('Meadow header fits the timer and navigation in one row at ' + width, await p.evaluate(() => {
      const [brand, timer, nav] = ['.brand', '#timer', '.nav'].map(sel => document.querySelector(sel).getBoundingClientRect());
      return timer.width > 0 && brand.right <= timer.left && timer.right <= nav.left && nav.right <= innerWidth;
    }));
  }
  await p.evaluate(() => go('dashboard'));
  const txt = async () => (await p.evaluate(() => { const n = document.querySelector('[aria-label="Flashcards waiting"]'); return n ? n.innerText : ''; })).replace(/\s+/g, ' ');
  t.ok('Today shows how many cards are due for review (studied before, date reached)', /^2 cards due for review/.test(await txt()), await txt());
  await p.click('[aria-label="Flashcards waiting"] button'); await p.waitForTimeout(150);
  t.ok('the Study cards button opens the flashcards page', await p.evaluate(() => state.view) === 'flash');
  await p.context().close();
  p = await qa.newPage('', mk([card('a', iso(3)), card('b', iso(9))]));
  t.ok('nothing is shown when no studied card is due (new cards alone do not nag)', (await txt()) === '');
  await p.context().close();
  p = await qa.newPage('', mk([])); t.ok('no cards at all: no nudge', (await txt()) === ''); await p.context().close();
  p = await qa.newPage('?flag=dueNudge:off', mk([card('a', iso(-1))])); t.ok('flag off: the nudge is gone', (await txt()) === ''); await p.context().close();
  p = await qa.newPage('', mk([])); await p.evaluate(() => { state.view = 'settings'; render(); });
  t.ok('Settings links the privacy policy for guests too', await p.evaluate(() => !!document.querySelector('#app a[href="privacy.html"]')));
  await p.context().close();
  p = await qa.newPage('?flag=meadow:on', Q.emptyState());
  const id = await p.evaluate(() => {
    goAdd(); draft.name = 'Algebra'; draft.topics = ['Factoring']; savePlan();
    const s = state.subjects[0], a = topicBlocks(s,s.topics[0]).Practice[0].a;
    openTopic(s.id,s.topics[0],'Practice'); startPractice(a.id);
    return a.id;
  });
  const fields = p.locator('[id^="qa-"]'), hints = p.locator('[id^="qf-"]');
  await fields.first().fill('idk'); await fields.first().press('Enter');
  const answer = await p.evaluate(id => String(questionsFor(findBlock(id).a)[1].ans), id);
  await fields.nth(1).fill(answer); await fields.nth(1).press('Enter');
  t.ok('a correct answer preserves the hint on the earlier missed question',
    /Not quite/.test(await hints.first().innerText()) && /Correct/.test(await hints.nth(1).innerText()));
  await p.evaluate(id => retryPractice(id), id);
  t.ok('retry clears both the hint and score', (await hints.allTextContents()).every(x => !x));
  await fields.first().fill('idk');
  await fields.first().press('Enter'); await fields.first().press('Enter');
  const revealed = /The answer is/.test(await hints.first().innerText());
  const isolated = await p.evaluate(id => {
    const count = missCount(id+'-0',{q:'A different question',ans:42});
    const key = id+'-0';
    const first = {q:'Choose the larger number',ans:0,opts:['4','2']};
    miss(key,null,first);
    const separate = missCount(key,first) === 1 &&
      missCount(key,{...first,opts:['6','3']}) === 0;
    newSet(id);
    return count === 0 && separate && missCount(key,first) === 0;
  }, id);
  t.ok('a different question or new set cannot inherit a revealed answer',
    revealed && isolated && !(await hints.first().innerText()));

  await p.context().close();
  for (const [width,tone] of [[390,'dark'], [390,'light'], [820,'light'], [820,'dark'], [1366,'dark'], [1366,'light']]) {
    const s = Q.fullState();
    s.settings.themeMode = tone;
    const tab = await qa.newPage('', s, {viewport:{width,height:844}});
    await qa.prime(tab);
    const scene = selector => tab.evaluate(sel => {
      const bg = getComputedStyle(document.body,'::before');
      const panel = getComputedStyle(document.querySelector(sel));
      return bg.pointerEvents === 'none' && bg.position === 'fixed' &&
        bg.backgroundImage.includes('meadow-hills.svg') && panel.backgroundImage.includes('meadow-hills.svg') &&
        document.documentElement.scrollWidth <= innerWidth;
    },selector);
    t.ok('quiet Meadow dashboard at '+width, await scene('.d2-dash>.side>.card:first-child'));
    await tab.evaluate(() => openSubject(state.subjects[0].id));
    t.ok('quiet Meadow schedule at '+width, await scene('.d2-hero'));
    await tab.locator('.d2-hero').getByRole('button', {name:'Edit',exact:true}).click();
    t.ok('Edit plan keeps the background outside the form at '+width, await tab.evaluate(() => {
      const bg = getComputedStyle(document.body,'::before');
      return document.querySelector('h1').innerText === 'Edit plan' &&
        document.querySelector('#planName').value === state.subjects[0].name &&
        bg.pointerEvents === 'none' && bg.backgroundImage.includes('meadow-sky.svg') &&
        bg.backgroundImage.includes('meadow-hills.svg') &&
        getComputedStyle(document.querySelector('.card.form')).backgroundImage === 'none' &&
        document.documentElement.scrollWidth <= innerWidth;
    }));
    await tab.evaluate(() => setTheme('ocean'));
    t.ok('Ocean keeps the landscape in Edit plan at '+width, await tab.evaluate(() =>
      getComputedStyle(document.body,'::before').backgroundImage.includes('meadow-hills.svg')));
    t.ok('Nord keeps scenery across pages and subject tabs at '+width+' '+tone, await tab.evaluate(() => {
      setTheme('nord');
      const visible = () => document.documentElement.dataset.theme === 'nord' &&
        getComputedStyle(document.body,'::before').backgroundImage.includes('meadow-hills.svg');
      for (const page of ['dashboard','flash','progress','settings']) {
        go(page);
        if (!visible()) return false;
      }
      const subject = state.subjects[0];
      openSubject(subject.id);
      for (const id of ['schedule','flashcards','quizzes','materials']) {
        document.getElementById('tab-'+id).click();
        if (!visible() || document.getElementById('tab-'+id).getAttribute('aria-selected') !== 'true') return false;
      }
      openTopic(subject.id,subject.topics[0],'Practice');
      return visible();
    }));
    await tab.context().close();
  }
  const fallback = await qa.newPage('?flag=meadowBackdrop:off', Q.fullState());
  t.ok('background rollback leaves the Meadow theme in place', await fallback.evaluate(() =>
    document.documentElement.classList.contains('meadow') &&
    !getComputedStyle(document.body,'::before').backgroundImage.includes('meadow-hills.svg')));
  // Topic first is the default. Exercise actual delegated actions and scrolling, not just screen markup.
  t.ok('Topic first stays on when only the backdrop is off', await fallback.locator('html.topic-first').count()===1);
  await fallback.context().close();
  for (const [width,height] of [[320,568],[390,844],[820,1180],[844,390],[1366,768]]) {
    const seed = Q.fullState();
    if(width===390)seed.subjects[0].topics.push('Enzymes','DNA','RNA','Ecology','Biomes');
    seed.settings.themeMode = width === 390 ? 'dark' : 'light';
    seed.subjects[0].name = 'Advanced Biology and Environmental Systems';
    const view = await qa.newPage('',seed,{
      viewport:{width,height}, isMobile:width<1000, hasTouch:width<1000, reducedMotion:'reduce'
    });
    view.setDefaultTimeout(5000);
    await qa.prime(view);
    await view.evaluate(()=>document.fonts.ready);
    const check = (label,ok)=>t.ok('Topic first '+width+' '+label,ok);
    check('plan label, topic, estimate and Start fit above week strip',await view.evaluate(()=>{
      const r=sel=>document.querySelector(sel).getBoundingClientRect();
      return r('.todo .subj').bottom<=r('.todo strong').top+1 &&
        r('.todo strong').bottom<=r('.todo .est').top+1 &&
        r('.todo .btn').right<=innerWidth && r('.todo').bottom<=r('.day-pills').top &&
        document.documentElement.scrollWidth<=innerWidth;
    }));
    const edit=view.locator('.plan [data-click=goEdit]').first();
    await edit.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
    const scroll=()=>view.evaluate(()=>scrollY);
    const before=await scroll();
    await edit.click();
    check('Edit opens at first field',await scroll()===0 && await view.locator('#planName').evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight));
    await view.locator('.tf-back').click();
    check('Back restores dashboard scroll and focus',Math.abs(await scroll()-before)<2 && await edit.evaluate(e=>e===document.activeElement));
    if(width===390){
      await edit.click();
      const field=view.locator('#topicsInput');
      await field.evaluate(e=>e.scrollIntoView({block:'center'}));
      await field.focus();
      const typingY=await scroll();
      await view.keyboard.type('Practice only');
      check('typing keeps editor scroll',typingY>0 && Math.abs(await scroll()-typingY)<2);
      const pending={planModule:'Cell biology',matName:'Class notes',webLabel:'Sample resources',webLink:'https://example.org/notes'};
      await view.evaluate(fields=>{
        for(const [id,value] of Object.entries(fields))document.getElementById(id).value=value;
      },pending);
      await view.locator('#navSet').click();
      await view.locator('.tf-back').click();
      check('unsaved module, material and link fields survive Settings',await view.evaluate(fields=>
        Object.entries(fields).every(([id,value])=>document.getElementById(id).value===value),pending));
      check('Settings preserves unadded topic text without saving it',await field.inputValue()==='Practice only' &&
        Math.abs(await scroll()-typingY)<2 && await view.evaluate(()=>!JSON.stringify(state).includes('Practice only')));
      await view.getByRole('button',{name:'Cancel',exact:true}).click();
      check('Cancel restores dashboard without saving',Math.abs(await scroll()-before)<2 &&
        await edit.evaluate(e=>e===document.activeElement && !state.subjects[0].topics.includes('Practice only')));
    }
    await view.locator('#navSet').click();
    check('Settings starts at heading',await scroll()===0 && await view.locator('h1').first().innerText()==='Settings');
    await view.locator('.tf-back').click();
    check('Settings returns to same spot',Math.abs(await scroll()-before)<2);
    await view.locator('.plan [data-click=openSubject]').first().click();
    check('tabs fit and pinned controls leave reading space',await view.evaluate(()=>{
      const tabs=document.querySelector('.tabs');
      const h=sel=>document.querySelector(sel).offsetHeight;
      const available=innerHeight-h('.topbar')-h('.daynav')-(getComputedStyle(document.querySelector('.nav')).position==='fixed'?h('.nav'):0);
      return tabs.children.length===4 && tabs.scrollWidth<=tabs.clientWidth+1 &&
        document.documentElement.scrollWidth<=innerWidth && available>=(innerWidth===320?400:250);
    }));
    await view.locator('#tab-materials').click();
    check('Materials hides schedule controls',await view.locator('.daynav').count()===0);
    await view.locator('#tab-schedule').click();
    await view.locator('.daynav-cur').click();
    await view.waitForFunction(()=>document.querySelector('.tf-picker').getBoundingClientRect().bottom<=innerHeight);
    check('week and date actions reachable',await view.locator('.tf-picker input').isVisible() && await view.locator('.tf-picker button[data-step]').count()===2 && await view.locator('.tf-jump button').isVisible());
    await view.keyboard.press('Escape');
    await view.locator('.daynav [data-step="1"]').click();
    check('next day updates the date and closes the popup',await view.evaluate(()=>!document.querySelector('.tf-date details').open && selectedDayISO===addDays(todayISO(),1)));
    if(width===390){
      await view.locator('#swStart').click();
      check('timer starts',await view.locator('#swStart').innerText()==='Pause');
    }
    await view.locator('.tmenu summary').click();
    check('timer reset available inside More',await view.locator('.tmenu [data-a=reset]').isVisible());
    if(width===390){
      await view.locator('.tmenu [data-a=reset]').click();
      check('More resets a running timer',await view.locator('#swStart').innerText()==='Start' && await view.locator('#swTime').innerText()==='00:00:00');
    }
    await view.keyboard.press('Escape');
    const box=view.locator('label.tf-hit').first();
    check('completion has 44px hit area',await box.evaluate(e=>e.offsetWidth>=44 && e.offsetHeight>=44));
    await box.click({position:{x:3,y:12}});
    check('edge tap completes without opening topic',await view.evaluate(()=>state.view==='subject' && document.querySelector('label.tf-hit input').checked));
    if (width===390) {
      check('completion remains labeled after rerender',await view.evaluate(()=>{
        const inputs=[...document.querySelectorAll('.tc-h input.tc-chk,.recall input[type=checkbox]')];
        return inputs.length>1 && !document.querySelector('label label') && inputs.every(el=>el.labels.length===1 && el.labels[0].offsetHeight>=44);
      }));
      const summary=view.locator('.tf-date summary');
      await summary.click();
      const nextWeek=await view.evaluate(()=>clampDay(addDays(selectedDayISO,7),curSubject()));
      await view.locator('.tf-picker [data-step="7"]').click();
      check('week jump advances seven days within bounds',await view.evaluate(()=>selectedDayISO)===nextWeek);
      await summary.click();
      const date=view.locator('.tf-picker input');
      await date.focus();
      await view.keyboard.press('ArrowRight');
      await view.keyboard.press('ArrowDown');
      await view.keyboard.press('1');
      check('partial keyboard date retains focus without jumping',await date.evaluate(e=>e===document.activeElement && e.closest('details').open) && await view.evaluate(()=>selectedDayISO)===nextWeek);
      await date.fill(await view.evaluate(()=>todayISO()));
      await date.press('Enter');
      check('date input selects today and returns keyboard focus',await view.evaluate(()=>selectedDayISO===todayISO() && document.activeElement.matches('.tf-date summary')));
      await summary.click();
      await date.fill(await view.evaluate(()=>addDays(todayISO(),1)));
      await view.locator('.tf-jump button').click();
      check('Go applies the date and closes the picker',await view.evaluate(()=>selectedDayISO===addDays(todayISO(),1) && !document.querySelector('.tf-date details').open));
      check('saving a shorter plan clamps the day and week together',await view.evaluate(()=>{
        const sub=curSubject();
        goDay(addDays(todayISO(),7));
        if(weekOffset!==1)return false;
        goEdit(sub.id);
        draft.endDate=todayISO();
        savePlan();
        return state.view==='subject' && selectedDayISO===todayISO() && weekOffset===0;
      }));
      for (const source of ['topic','flash','progress']) {
        check('Settings returns to '+source,await view.evaluate(source=>{
          if(source==='topic')openTopic('qa1','Cells');else go(source);
          const title=document.querySelector('h1').textContent;
          go('settings');closeSettings();
          return state.view===source && document.querySelector('h1').textContent===title;
        },source));
      }
      check('Back from Settings skips a removed topic',await view.evaluate(()=>{
        openTopic('qa1','Cells');go('settings');editPace('qa1');
        removeTopic(draft.topics.indexOf('Cells'));savePlan();closeSettings();
        return state.view==='subject' && subjectTab==='schedule' && curSubject().id==='qa1' && !curSubject().topics.includes('Cells');
      }));
      await view.evaluate(()=>{go('dashboard');setDay(addDays(todayISO(),1))});
      check('another day has exactly one heading',await view.locator('#app h1').count()===1);
      // Simulate a remote deletion in memory. No real account or network access.
      for(const source of ['plan','review','save']){
        check('missing subject closes '+source+' without recreating it',await view.evaluate(source=>{
          const original=state.subjects;
          goEdit('qa1');
          if(source==='review')state.view='review';
          if(source!=='save')go('settings');
          state.subjects=original.filter(s=>s.id!=='qa1');
          if(source==='save')savePlan();else closeSettings();
          const safe=state.view==='dashboard' && !draft && !settingsOrigin && !planOrigin &&
            !state.subjects.some(s=>s.id==='qa1') && !document.getElementById('topicsInput');
          state.subjects=original;render();
          return safe;
        },source));
      }
      await view.evaluate(()=>{goEdit('qa1');document.getElementById('topicsInput').value='Discard me';go('settings')});
      await view.locator('#clearChk').check();
      await view.getByRole('button',{name:'Clear all data',exact:true}).click();
      await view.locator('#cbOk').click();
      check('Clear all data forgets the editor and both return points',await view.evaluate(()=>
        !draft && !planOrigin && !settingsOrigin && !state.subjects.length && !document.querySelector('.tf-back')));
      const url=new URL(view.url());
      url.search='?flag=topicFirst:off';
      await view.goto(url.href);await qa.prime(view);
      const rolledBack=()=>view.evaluate(()=>!topicFirst() && !document.documentElement.classList.contains('topic-first'));
      check('off restores the previous layout',await rolledBack());
      url.search='';
      await view.goto(url.href);await qa.prime(view);
      check('rollback persists without query overrides',await rolledBack());
      url.search='?flag=topicFirst:default';
      await view.goto(url.href);await qa.prime(view);
      check('default clears the override and restores Topic first',await view.evaluate(()=>
        topicFirst() && document.documentElement.classList.contains('topic-first') &&
        !('topicFirst' in JSON.parse(localStorage.getItem('studyHallDemo_flags')||'{}'))));
    }
    await view.context().close();
  }
  t.ok('no page errors', qa.errors.length === 0, qa.errors.join(' | '));
  await qa.stop(); process.exit(t.done());
})();
