const { chromium } = require('playwright');
const url='file://'+require('path').resolve(process.argv[2]||'index.html'); const R=[]; const ok=(n,c,d)=>R.push((c?'PASS ':'FAIL ')+n+(d?'  ['+d+']':''));
(async()=>{
 const b=await chromium.launch();
 // timezone: 8pm Dec 12 in LA = Dec 13 UTC
 const ctx=await b.newContext({timezoneId:'America/Los_Angeles',viewport:{width:1200,height:900}});
 const page=await ctx.newPage(); const errs=[]; page.on('pageerror',e=>errs.push(e.message)); page.on('dialog',d=>d.accept());
 await page.clock.install({time:new Date('2026-12-13T04:00:00Z')}); // 20:00 Dec 12 LA
 await page.goto(url);
 await page.click('text=+ Add Subject / Add Plan'); await page.fill('#planName','Calc'); await page.fill('#topicsInput','limits, derivatives'); await page.click('text=Add topics'); await page.click('text=Save Plan');
 const st=await page.evaluate(()=>JSON.parse(localStorage.getItem('studyHallDemo_v1')));
 ok('schedule starts on LOCAL today (2026-12-12)', Object.keys(st.subjects[0].schedule)[0]==='2026-12-12', Object.keys(st.subjects[0].schedule)[0]);
 // planner done hours
 await page.click('text=View Schedule'); await page.locator('.assign-top input[type=checkbox]').first().click(); await page.click('text=Back to Dashboard');
 ok('planner shows real hours done', /0\.8 hrs done/.test(await page.locator('.side').innerText()), (await page.locator('.side').innerText()).match(/[\d.]+ hrs done/g)+'');
 ok('planner progress bar nonzero', await page.locator('.side .progress >> nth=-1').evaluate(e=>e.firstElementChild.style.width)!=='0%');
 await page.click('.side >> text=Collapse'); ok('planner collapses', !(await page.locator('.side >> text=Quick Add').isVisible()));
 await page.click('.side >> text=Expand'); ok('planner expands', await page.locator('.side >> text=Quick Add').isVisible());
 // edit keeps progress
 await page.click('text=View Schedule'); await page.locator('input[id^="vid-"]').first().fill('https://youtu.be/xyz'); await page.locator('text=Save video').first().click();
 await page.click('h1 >> text=Edit'); await page.selectOption('select >> nth=3','Mostly Videos'); await page.click('text=Save Plan');
 await page.click('text=View Schedule');
 const s2=await page.evaluate(()=>JSON.parse(localStorage.getItem('studyHallDemo_v1')).subjects[0].schedule['2026-12-12']);
 ok('edit keeps done flag', s2.find(a=>a.type==='Watch').done===true);
 ok('edit keeps saved video', s2.find(a=>a.type==='Watch').savedVideo==='https://youtu.be/xyz');
 // import is additive + idempotent
 const exp=await page.evaluate(()=>localStorage.getItem('studyHallDemo_v1'));
 await page.click('.nav >> text=Settings'); await page.fill('#importJson',exp); await page.check('#importChk'); await page.locator('button:has-text("Import")').last().click();
 ok('re-importing same data adds nothing', (await page.evaluate(()=>JSON.parse(localStorage.getItem('studyHallDemo_v1')).subjects.length))===1);
 const other=JSON.parse(exp); other.subjects[0].id='other1'; other.subjects[0].name='Second';
 await page.fill('#importJson',JSON.stringify(other)); await page.check('#importChk'); await page.locator('button:has-text("Import")').last().click();
 ok('import adds new plan, keeps existing', (await page.evaluate(()=>JSON.parse(localStorage.getItem('studyHallDemo_v1')).subjects.map(s=>s.name)+''))==='Calc,Second');
 // stopwatch daily reset
 await page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('studyHallDemo_v1'));s.stopwatch.loggedToday=500;s.stopwatch.loggedDate='2026-12-01';localStorage.setItem('studyHallDemo_v1',JSON.stringify(s))}); await page.reload();
 await page.locator('button:has-text("View Schedule")').first().click(); ok('logged-today resets on new day', (await page.locator('text=Logged today').innerText()).includes('0:00:00'), await page.locator('text=Logged today').innerText()); await page.click('text=Back to Dashboard');
 // typing survives re-render
 await page.locator('button:has-text("View Schedule")').first().click(); await page.locator('input[id^="vid-"]').first().fill('draft text'); await page.locator('.assign-top input[type=checkbox]').nth(1).click();
 ok('typed text survives re-render', (await page.locator('input[id^="vid-"]').first().inputValue())==='draft text');
 // keyboard day pill + labels
 await page.locator('.day-pill').nth(2).focus(); await page.keyboard.press('Enter');
 ok('day pill keyboard activation', await page.locator('.day-pill.selected').count()===1);
 const unl=await page.evaluate(()=>[...document.querySelectorAll('#app input,#app select,#app textarea')].filter(e=>!e.getAttribute('aria-label')&&!((e.type==='checkbox'&&e.closest('label'))||e.type==='file')).length);
 ok('inputs all labelled', unl===0, await page.evaluate(()=>[...document.querySelectorAll('#app input,#app select,#app textarea')].filter(e=>!e.getAttribute('aria-label')&&!((e.type==='checkbox'&&e.closest('label'))||e.type==='file')).map(e=>e.outerHTML.slice(0,90)).join(' ; ')));
 // quota fallback keeps older files
 await page.evaluate(()=>{const big='data:text/plain;base64,'+'A'.repeat(1.2*1024*1024);const s=state.subjects[0];s.materials=[];for(let i=0;i<5;i++)s.materials.push({id:'m'+i,name:'f'+i,size:900000,isFile:true,dataUrl:big});save()});
 const kept=await page.evaluate(()=>state.subjects[0].materials.map(m=>!!m.dataUrl));
 ok('quota: oldest files kept, only newest dropped', kept[0]===true && kept[4]===false, kept+'');
 ok('quota: data actually saved', await page.evaluate(()=>!!localStorage.getItem('studyHallDemo_v1')&&JSON.parse(localStorage.getItem('studyHallDemo_v1')).subjects.length===2));
 ok('no page errors', errs.length===0, errs.join('|'));
 console.log(R.join('\n')); await b.close();
})();
