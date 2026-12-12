const { chromium } = require('playwright');
const path = require('path').resolve(process.argv[2]||'index.html'); const tag = process.argv[3] || 'run';
const url = 'file://' + path;
const results = []; const ok=(n,c,d)=>{results.push({n,pass:!!c,d:d||''});};
(async()=>{
  const b = await chromium.launch(); const ctx = await b.newContext({viewport:{width:1200,height:900}});
  const page = await ctx.newPage(); const errs=[]; page.on('pageerror',e=>errs.push(e.message)); page.on('console',m=>{if(m.type()==='error')errs.push('console:'+m.text())});
  page.on('dialog',d=>d.accept());
  await page.goto(url); await page.screenshot({path:`/tmp/shot-${tag}-dash-empty.png`});
  ok('loads, empty state', await page.locator('text=No plans yet').count()===1);
  // create plan
  await page.click('text=+ Add Subject / Add Plan');
  await page.fill('#planName',"Algebra Prep");
  await page.fill('#topicsInput',"factoring, Newton's Laws, domain");
  await page.click('text=Add topics');
  ok('topics added', await page.locator('.topic-row').count()===3);
  // balance select persistence after re-render
  await page.selectOption('select >> nth=3','Balanced - Inbetween').catch(()=>{});
  await page.screenshot({path:`/tmp/shot-${tag}-plan.png`});
  await page.click('text=Save Plan');
  ok('plan saved shows subject', await page.locator('.subject-card').count()===1);
  await page.screenshot({path:`/tmp/shot-${tag}-dash.png`});
  await page.click('text=View Schedule');
  ok('subject view', await page.locator('h1:has-text("Algebra Prep")').count()===1);
  // task toggle
  const before = await page.locator('.card b').first().innerText();
  await page.locator('.assign-top input[type=checkbox]').first().click();
  const after = await page.locator('.card b').first().innerText();
  ok('task toggle changes progress', before!==after, before+' -> '+after);
  // practice
  await page.locator('text=Start Practice - Generate Problems').first().click();
  await page.locator('input[id^="qa-"]').first().fill('999'); await page.locator('text=Check').first().click();
  ok('practice wrong answer feedback', (await page.locator('[id^="qf-"]').first().innerText()).includes('Try again'));
  // video save
  await page.locator('input[id^="vid-"]').first().fill('https://youtu.be/abc'); await page.locator('text=Save video').first().click();
  ok('video saved', await page.locator('text=Saved:').count()>=1);
  // evil video link
  await page.locator('input[id^="vid-"]').first().fill("javascript:alert('youtube.com')"); await page.locator('text=Save video').first().click();
  const evil = await page.locator('a[href^="javascript:"]').count(); ok('no javascript: hrefs rendered', evil===0, 'count='+evil);
  // material link
  await page.fill('#webLabelSub','Evil'); await page.fill('#webLinkSub','javascript:alert(1)'); await page.click('text=Add link');
  ok('no javascript: hrefs after material', await page.locator('a[href^="javascript:"]').count()===0);
  await page.fill('#webLabelSub','Good'); await page.fill('#webLinkSub','https://example.com'); await page.click('text=Add link');
  ok('good material link rendered', await page.locator('a[href="https://example.com"]').count()===1);
  // stopwatch
  await page.locator('.card:has-text("Stopwatch") button:has-text("Start")').click();
  await page.locator('input[id^="vid-"]').first().fill(''); await page.locator('input[id^="vid-"]').first().click(); await page.keyboard.type('hello');
  await page.waitForTimeout(2300);
  const typed = await page.evaluate(()=>document.activeElement&&document.activeElement.value);
  ok('typing survives stopwatch ticks', typed==='hello', 'value='+typed);
  const t = await page.locator('.stopwatch-time').innerText(); ok('stopwatch advances', t!=='00:00:00', t);
  await page.locator('.card:has-text("Stopwatch") button:has-text("Pause")').click();
  // flashcards / quizzes
  await page.click('.tabs >> text=Flashcards'); ok('flashcard shows topic', await page.locator('.flash').innerText()==='factoring');
  await page.click('.flash ~ div >> text=Flip'); 
  await page.click('.tabs >> text=Quizzes');
  const startBtns = page.locator('button:has-text("Start Quiz")'); ok('3 quiz buttons', await startBtns.count()===3);
  await startBtns.nth(1).click(); // Newton's Laws
  ok('quiz starts for topic with apostrophe', await page.locator('#quizArea .qblock').count()===5);
  // back, edit, delete
  await page.click('text=Back to Dashboard');
  await page.click('.nav >> text=Settings'); await page.screenshot({path:`/tmp/shot-${tag}-settings.png`});
  await page.fill('#av-Monday','3'); await page.fill('#hexInput','#1a7a8c'); await page.click('text=Apply color + hours');
  ok('theme applied', (await page.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--bg'))).trim()==='#1a7a8c');
  await page.fill('#hexInput','zzz'); await page.click('text=Apply color + hours');
  ok('invalid hex does not corrupt theme', (await page.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--bg'))).trim()==='#1a7a8c' );
  // persistence
  await page.reload();
  const saved = await page.evaluate(()=>JSON.parse(localStorage.getItem('studyHallDemo_v1')));
  ok('persisted subjects', saved.subjects.length===1 && saved.settings.availability.Monday===3);
  // import partial JSON should not crash
  await page.click('.nav >> text=Settings');
  await page.fill('#importJson', JSON.stringify({subjects:[{id:'zz',name:'Imported',topics:['x'],materials:[],schedule:{}}]}));
  await page.check('#importChk'); 
  await page.locator('button:has-text("Import")').last().click(); await page.waitForTimeout(200);
  await page.click('.nav >> text=Dashboard');
  ok('import of partial data renders', await page.locator('text=Imported').count()>=1);
  try{ await page.locator('button:has-text("View Schedule")').last().click({timeout:3000});
  ok('imported subject opens', await page.locator('h1:has-text("Imported")').count()===1);}catch(e){ok('imported subject opens',false,'timeout')}
  // corrupt storage then reload keeps backup
  await page.evaluate(()=>localStorage.setItem('studyHallDemo_v1','{broken'));
  await page.reload();
  const keys = await page.evaluate(()=>Object.keys(localStorage)); ok('corrupt data backed up', keys.some(k=>k.includes('backup')), keys.join(','));
  ok('no page errors', errs.length===0, errs.join(' | '));
  console.log(results.map(r=>(r.pass?'PASS ':'FAIL ')+r.n+(r.d?'  ['+r.d+']':'')).join('\n'));
  await b.close();
})();
