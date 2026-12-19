// Run from the repo root with Playwright and the Chromium and WebKit binaries installed.
// node qa/phase4-mobile.cjs index.html OUTPUT_DIRECTORY [--journeys-only] [--plan-flow | --previous-layout]
const fs=require('node:fs'),path=require('node:path'),pw=require('playwright');
const Q=require('../tests/lib/qa');
const out=process.argv[3];
if(!out)throw Error('Specify an output directory for synthetic screenshots and measurements');
fs.mkdirSync(out,{recursive:true});
const compact=!process.argv.includes('--previous-layout');
const query=compact?(process.argv.includes('--plan-flow')?'?flag=planFlow:on':''):'?flag=planFlow:off';
const results=[];
const checks=[];
const topics='Mitosis\nPhotosynthesis\nCell respiration';
const sizes=[[320,568],[390,844],[412,915],[820,1180],[844,390]];
const profile=(width,height)=>({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:'reduce',serviceWorkers:'block'});
async function run(b,url,engine,width,height,mode){
  const context=await b.newContext(profile(width,height));
  try {
    const p=await context.newPage(),id=[engine,width,mode].join('-');
    const row={engine,width,height,mode,errors:[]};results.push(row);
    p.setDefaultTimeout(7000);
    p.on('pageerror',e=>row.errors.push(e.message));
    await context.route('**/*',r=>r.request().url().startsWith(new URL(url).origin+'/')?r.continue():r.abort());
    const settle=async()=>{await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(220)};
    const shot=async(name)=>{if([320,390,820,844].includes(width))await p.screenshot({path:path.join(out,id+'-'+name+'.png')})};
    const pos=el=>el.evaluate(e=>{
      const r=e.getBoundingClientRect(),bar=document.querySelector('.topbar'),nav=document.querySelector('.nav');
      const top=bar.getBoundingClientRect().bottom,bottom=getComputedStyle(nav).position==='fixed'?nav.getBoundingClientRect().top:innerHeight;
      return {y:Math.round(r.top),h:Math.round(r.height),visible:r.height>0&&r.top>=top-1&&r.bottom<=bottom+1&&r.left>=-1&&r.right<=innerWidth+1,
        overflow:document.documentElement.scrollWidth-innerWidth};
    });
    const btn=name=>p.getByRole('button',{name,exact:true});
    await p.goto(url+query);
    if(await p.evaluate(()=>flag('planFlow'))!==compact)throw Error(id+' unexpected planFlow default or override');
    await btn('Create my plan').tap();await settle();
    const review=btn('Review topics'),upload=p.locator('label.ik-file');
    if(await p.locator('.card.form.p4').count()!==Number(compact))throw Error(id+' wrong plan layout');
    row.formHeight=await p.evaluate(()=>document.documentElement.scrollHeight);
    row.upload=await pos(upload);row.review=await pos(review);
    if(mode==='type')await shot('form');
    if(mode==='type'){
      await p.locator('#planName').fill('Biology');
      await p.locator('#topicsInput').fill(topics);
      await review.tap();
    } else {
      await upload.scrollIntoViewIfNeeded();
      const [picker]=await Promise.all([p.waitForEvent('filechooser'),upload.tap()]);
      await picker.setFiles({name:'Biology.txt',mimeType:'text/plain',buffer:Buffer.from(topics)});
      const ready=p.locator('.ik-ready button');await ready.waitFor();await settle();
      row.ready=await pos(ready);await shot('read');
      await ready.tap();
    }
    const build=p.locator('#ik-build');await build.waitFor();await settle();
    row.build=await pos(build);
    if(mode==='file')await shot('review');
    row.beforeBuild=await p.evaluate(()=>state.subjects.length);
    await build.tap();
    const start=p.locator('.todo .btn').first();
    await start.waitFor();await settle();
    row.scroll=await p.evaluate(()=>Math.round(scrollY));row.start=await pos(start);
    row.topics=await p.evaluate(()=>state.subjects[0]?.topics);
    row.plan=await p.evaluate(()=>[state.subjects.length,state.subjects[0]?.topics.length]);
    await shot('today');await start.tap();await settle();
    row.started=await p.evaluate(()=>state.view==='topic'&&state.stopwatch.running);
    if(compact && (!row.start.visible||row.review.overflow||row.start.overflow||row.topics.slice().sort().join('|')!==topics.split('\n').sort().join('|')))throw Error(id+' plan flow mismatch');
    if(!row.started||row.beforeBuild||row.plan[0]!==1||row.errors.length)throw Error(id+' failed');
    console.log(id,row.upload.y,row.review.y,row.scroll,row.start.visible);
  } finally {await context.close()}
}
(async()=>{
 const q=await Q.start(process.argv[2]);
 try{
   for(const engine of ['chromium','webkit']){
    const b=engine==='chromium'?q.browser:await pw.webkit.launch();
    try{
      for(const [w,h] of sizes)for(const mode of ['type','file'])await run(b,q.url,engine,w,h,mode);
    }finally{if(b!==q.browser)await b.close()}
   }
   if(!process.argv.includes('--journeys-only'))for(const device of ['iPhone 13','Pixel 7']){
    const {defaultBrowserType,...opts}=pw.devices[device];
    const p=await q.newPage('?flag=installHint:on',Q.fullState(),opts);
    await q.prime(p);const hint=p.locator('[aria-label="Install the app"]');
    await hint.waitFor({timeout:4000});
    const item={device,copy:await hint.innerText()};
    await p.screenshot({path:path.join(out,device.split(' ')[0]+'-hint.png')});
    await hint.getByRole('button',{name:'Not now'}).tap();await p.reload();
    item.dismissed=await hint.count()===0;checks.push(item);await p.context().close();
   }
 }finally{
   fs.writeFileSync(path.join(out,'results.json'),JSON.stringify({fixture:topics,results,checks,errors:q.errors},null,2)+'\n');
   await q.stop();
 }
})().catch(e=>{console.error(e);process.exitCode=1});
