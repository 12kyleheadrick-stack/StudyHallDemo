// Real browser and local link reader. Only the remote course site is simulated.
const fs = require('node:fs');
const Q = require('./lib/qa');
const cases = require('./lib/phase4-cases');
// Accept documented catalog equivalents once each. A second hit is an extra.
const aliases = new Map([
  ['cellular respiration','cell respiration'], ['mitosis and the cell cycle','mitosis'],
  ['solving linear equations','linear equations'], ['dna structure and replication','dna replication'],
  ['evolution and natural selection','natural selection'], ['natural selection, adaptation and fitness','natural selection']
]);
const key = s => aliases.get(s.trim().toLowerCase()) || s.trim().toLowerCase();
async function accessibility(p, check) {
  await p.evaluate(fs.readFileSync(require.resolve('axe-core/axe.min.js'),'utf8'));
  const issues = await p.evaluate(async () => (await axe.run(document,{runOnly:{type:'tag',
    values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})).violations.map(v=>[v.id,v.nodes[0].target]));
  check(!issues.length, 'axe '+JSON.stringify(issues));
}
async function exerciseForm(p,btn,check) {
  check(await p.locator('.card.form.p4').count()===1,'compact form');
  check(await p.locator('.p4-when input[type=date]').isVisible() && await p.locator('.p4-when details.cal summary').isVisible(),'test date and study hours show without opening anything');
  await btn('Use example').click();
  check(await p.inputValue('#planName')==='Biology','example subject');
  await p.fill('#topicsInput','Equations');
  await btn('Use example').click();
  check(await p.inputValue('#topicsInput')==='Equations','example overwrote entry');
  await p.fill('#planName','Algebra');
  await p.locator('[data-section="date"] summary').click();
  await p.fill('#ik-course','Algebra II');
  await p.locator('[data-section="modules"] summary').click();
  await p.fill('#planModule','Unit 2');
  await p.locator('.p4-extras details.more summary').click();
  check(await p.locator('.card.form.p4 input[type=file]').count()===1 && !await p.locator('#planDrop, #matName, #webLink').count(),'more than one place to add files');
  for (const width of [390,820,1280]) {
    await p.setViewportSize({width,height:844});
    const spill = await p.evaluate(()=>{const box=document.querySelector('.p4-extras details.more'), right=box.getBoundingClientRect().right;
      return [...box.querySelectorAll('input,select,button')].filter(e=>e.getBoundingClientRect().right>right-8).map(e=>e.dataset.k||e.id);});
    check(!spill.length,'options spill out at '+width+': '+spill);
  }
  await p.setViewportSize({width:390,height:844});
  await p.evaluate(()=>{const d=new DataTransfer();d.items.add(new File(['Mitosis'],'dropped.txt',{type:'text/plain'}));
    window.dispatchEvent(new DragEvent('drop',{dataTransfer:d,bubbles:true,cancelable:true}));});
  await p.waitForFunction(()=>draft.ik.sources.length===1 && draft.ik.sources[0].status!=='reading',null,{timeout:3000}).catch(()=>{});
  check(await p.evaluate(()=>draft.ik.sources[0]?.name==='dropped.txt' && !draft.materials.length),'dropped file missed the upload list');
  await p.evaluate(()=>{draft.ik.sources=[];draft.materials.length=0;render();});
  await accessibility(p,check);
  await btn('Review topics').click();
  check(await p.locator('#ik-build').isDisabled(),'unresolved broad topic');
  await p.locator('.ik-foot button').nth(1).click();
  for (const [id,value] of [['topicsInput','Equations'],['planModule','Unit 2'],['ik-course','Algebra II']])
    check(await p.inputValue('#'+id)===value,'lost '+id);
  check(await p.locator('#ik-course').isVisible(),'class fold closed on return');
  await p.fill('#planModule','');
  await p.fill('#ik-course','');
  await p.fill('#planName','Biology');
  await p.fill('#topicsInput','Mitosis\nPhotosynthesis\nCell respiration');
}
function score(expected, actual) {
  const missing = expected.slice(), extra = [];
  for (const name of actual) {
    const i = missing.findIndex(t => key(t) === key(name));
    if (i === -1) extra.push(name);
    else missing.splice(i, 1);
  }
  return {missing, extra};
}
(async () => {
  const { handleLink } = await import('../server/link-reader.js');
  const q = await Q.start(process.argv[2]);
  const results = [];
  try {
    for (const c of cases) {
      const ctx = await q.browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'}); await ctx.addInitScript(Q.flagsOff, ['askFirst']); /* the longer form; the first page of today is in ask.e2e.js */
      const p = await ctx.newPage();
      const row = {id:c.id,type:c.type,expected:c.want,review:[],saved:[],errors:[]};
      results.push(row);
      const check = (value, msg) => { if (!value) row.errors.push(msg); };
      p.setDefaultTimeout(6000);
      p.on('pageerror', e => row.errors.push(e.message));
      const btn = name => p.getByRole('button',{name,exact:true});
      const linked = ['html','linkedPDF'].includes(c.type);
      const target = 'https://course.example.org/' + c.id + (c.type === 'linkedPDF'?'.pdf':'');
      let reads = 0;
      try {
        await ctx.route('**/*', async route => {
          const url = new URL(route.request().url());
          if (url.origin === new URL(q.url).origin) return route.continue();
          if (linked && url.hostname.endsWith('.workers.dev') && url.pathname === '/link' && url.searchParams.get('url') === target) {
            const r = await handleLink(new Request(url), {}, {'Access-Control-Allow-Origin':'*'}, {fetchFn:async () => {
              reads++;
              return new Response(c.input,{headers:{'Content-Type':c.type === 'html'?'text/html':'application/pdf'}});
            }});
            return route.fulfill({status:r.status,headers:Object.fromEntries(r.headers),body:Buffer.from(await r.arrayBuffer())});
          }
          return route.abort();
        });
        /* 'typed' also walks through the one-page form with all its options: that is the way back when autoDays is off */
        await p.goto(q.url+(c.id==='typed'?'?flag=autoDays:off':''));
        await btn('Create my plan').click();
        if (c.id==='typed') await exerciseForm(p,btn,check);
        await p.fill('#planName', c.plan);
        if (linked) {
          if (!await p.locator('#ik-link').isVisible()) await btn('Add link').click();
          await p.fill('#ik-link',target);
          await btn('Read link').click();
        } else if (c.type === 'typed') await p.fill('#topicsInput',c.input);
        else await p.setInputFiles('#ikfile',{name:c.plan+'.'+c.type,mimeType:'application/octet-stream',buffer:Buffer.from(c.input)});
        if (c.type !== 'typed') {
          await p.waitForFunction(()=>draft.ik.sources.length && draft.ik.sources.every(s=>s.status!=='reading'));
          const source = await p.evaluate(()=>{const {status,msg,name,lines}=draft.ik.sources[0];return {status,msg,name,lines:lines?.map(l=>l.t)};});
          row.source = source;
          check(source.status === (c.blocked?'error':'ok'),source.msg);
          if (linked) check(reads===1,'reader request count '+reads);
        }
        if (c.blocked) {
          check(/sign[- ]in|log in|login|private/i.test(row.source.msg) && !await p.locator('#ik-build, #ik-next').count(),'login handling');
        } else {
          await (c.type==='typed'?btn('Review topics'):p.locator('.ik-ready button')).click();
          const build=p.locator(c.id==='typed'?'#ik-build':'#ik-next');
          await build.waitFor();
          check(await p.evaluate(()=>!state.subjects.length),'saved before confirmation');
          row.review = await p.locator('.ik-mod .ik-item:not(.ik-off) .ik-name').evaluateAll(items=>items.map(i=>i.value));
          if(c.id==='original-file') await accessibility(p,check);
          /* open every fold and Edit panel: controls and sources are hidden until asked */
          await require('./lib/expand-review.js')(p);
          if (c.id==='weekly-syllabus') {
            const optional = p.locator('.ik-sugg [data-item] input[type=checkbox]').first();
            await optional.evaluate(el=>el.scrollIntoView({block:'center'}));
            await optional.click();
            const withExtra = await p.locator('.ik-mod .ik-item:not(.ik-off) .ik-name').evaluateAll(items=>items.map(i=>i.value));
            check(withExtra.length===row.review.length+1 && JSON.stringify(withExtra.filter(t=>row.review.includes(t)))===JSON.stringify(row.review),'adding a prerequisite reordered the syllabus');
            const added = withExtra.find(t=>!row.review.includes(t));
            const item = p.locator('.ik-mod .ik-item:not(.ik-off)');
            const toggle = item.nth(withExtra.indexOf(added)).locator('.ik-cb');
            await toggle.evaluate(el=>el.scrollIntoView({block:'center'}));
            await toggle.click();
          }
          if (row.source) {
            const preview = p.locator('.p4-read details').first();
            if (!await preview.evaluate(d=>d.open)) await preview.locator('summary').click();
            check(JSON.stringify(await preview.locator('li').allTextContents())===JSON.stringify(row.source.lines.slice(0,30)),'source comparison mismatch');
            if(c.id==='original-file') await accessibility(p,check);
            const evidence = await p.locator('.ik-mod .ik-item:not(.ik-off)').allTextContents();
            check(evidence.every(text=>text.includes(row.source.name.slice(0,40))),'missing source label');
          }
          if (c.want.length) {
            check(await build.isEnabled(),'build disabled');
            if (await build.isEnabled()) {
              await build.click();
              if (c.id!=='typed') await p.locator('#ik-build').click();
              await p.waitForFunction(()=>state.subjects.length===1);
              if (c.type!=='typed') check(await p.waitForFunction(()=>state.subjects[0].materials.length===1).then(()=>true,()=>false),'upload or link not kept in Materials');
              await p.reload();
              const result = await p.evaluate(()=>{
                const s=state.subjects[0];
                return {saved:s.topics,dates:Object.keys(s.schedule).sort().filter(d=>s.schedule[d].some(a=>a.type==='Watch')),
                  scheduled:Object.keys(s.schedule).sort().flatMap(day=>s.schedule[day]).filter(a=>a.type==='Watch').map(a=>a.topic)};
              });
              Object.assign(row,result);
              for (const names of [row.saved,row.scheduled]) check(JSON.stringify(names)===JSON.stringify(row.review),'review differs from plan order');
              if (row.source?.lines.some(line=>/^Week \d+\b/i.test(line)) || ['original-file','statistics-pdf'].includes(c.id))
                check(JSON.stringify(row.scheduled.map(key))===JSON.stringify(c.want.map(key)),'source sequence changed');
            }
          } else check(await build.isDisabled(),'empty plan can be built');
        }
        if (!c.want.length) check(await p.evaluate(()=>!state.subjects.length),'unexpected plan');
      } catch (e) { row.errors.push(e.message.slice(0,180)); }
      finally { await ctx.close(); }
      Object.assign(row,score(c.want,row.review));
      row.pass = !row.extra.length && !row.missing.length && !row.errors.length;
      console.log(row.pass?'PASS':'FAIL',row.id,row.review.join(' | '),row.errors.join(', '));
    }
  } finally {
    await q.stop();
    if(process.env.PHASE4_REPORT) fs.writeFileSync(process.env.PHASE4_REPORT,JSON.stringify(results,null,2)+'\n');
  }
  const count = results.filter(r=>r.pass).length;
  console.log(count+' passed, '+(cases.length-count)+' failed');
  if(count!==cases.length) process.exitCode=1;
})().catch(e=>{ console.error(e);process.exitCode=1; });
