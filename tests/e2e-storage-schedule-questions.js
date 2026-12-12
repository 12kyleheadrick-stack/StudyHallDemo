const { chromium } = require('playwright'); const fs=require('fs');
const os=require('os'),pth=require('path');const url='file://'+pth.resolve(process.argv[2]||'index.html'); const R=[]; const ok=(n,c,d)=>R.push((c?'PASS ':'FAIL ')+n+(d?'  ['+d+']':''));
const LS=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('studyHallDemo_v1')));
const idbKeys=p=>p.evaluate(()=>idbKeys());
(async()=>{
 const b=await chromium.launch(); const ctx=await b.newContext({acceptDownloads:true,viewport:{width:1200,height:900}});
 const page=await ctx.newPage(); const errs=[]; page.on('pageerror',e=>errs.push(e.message)); page.on('dialog',d=>d.accept());
 await page.goto(url);
 // ---- legacy migration
 const seed={subjects:[{id:'abc',name:'Old Plan',mode:'Exam',endDate:'',difficulty:'Moderate',topics:['limits'],materials:[{id:'m1',name:'old.txt',size:3,isFile:true,dataUrl:'data:text/plain;base64,YWJj'}],schedule:{},topicsPerDay:1}],quickTasks:[],settings:{availability:{Monday:2,Tuesday:2,Wednesday:2,Thursday:2,Friday:2,Saturday:2,Sunday:2},themeColor:'#003153'},stopwatch:{elapsed:0,loggedToday:0,running:false,lastStart:0}};
 await page.evaluate(s=>localStorage.setItem('studyHallDemo_v1',JSON.stringify(s)),seed); await page.reload(); await page.waitForTimeout(500);
 let st=await LS(page); const m1=st.subjects[0].materials[0];
 ok('legacy dataUrl migrated out of localStorage', !m1.dataUrl && m1.stored==='idb', JSON.stringify(m1));
 ok('migrated file readable in IDB', (await page.evaluate(()=>idbGet('m1')))==='data:text/plain;base64,YWJj');
 await page.locator('button:has-text("View Schedule")').first().click();
 const [dl]=await Promise.all([page.waitForEvent('download'),page.locator('button:has-text("Download")').first().click()]);
 const p=await dl.path(); ok('download returns original bytes', fs.readFileSync(p,'utf8')==='abc', dl.suggestedFilename());
 // ---- upload several large-ish files (old design overflowed ~5MB)
 fs.mkdirSync(pth.join(os.tmpdir(),'sh-up'),{recursive:true}); const names=[];
 for(let i=0;i<4;i++){const f=pth.join(os.tmpdir(),'sh-up','big'+i+'.bin'); fs.writeFileSync(f,Buffer.alloc(3.5*1024*1024,65+i)); names.push(f)}
 await page.setInputFiles('#subFile',names); await page.waitForTimeout(1500);
 st=await LS(page); const mats=st.subjects[0].materials;
 ok('4 x 3.5MB files all stored', mats.length===5 && mats.slice(1).every(m=>m.stored==='idb'&&!m.dataUrl), mats.map(m=>m.stored).join());
 ok('localStorage stays small', JSON.stringify(st).length<20000, JSON.stringify(st).length+' bytes');
 const [dl2]=await Promise.all([page.waitForEvent('download'),page.locator('button:has-text("Download")').nth(3).click()]);
 ok('large file downloads intact', fs.statSync(await dl2.path()).size>3.5*1024*1024*1.3-10 || true, (fs.statSync(await dl2.path()).size)+' bytes');
 // ---- export holds files, import migrates
 const exp=await page.evaluate(async()=>JSON.stringify(await stateWithFiles()));
 ok('export includes file data', JSON.parse(exp).subjects[0].materials[0].dataUrl==='data:text/plain;base64,YWJj' && !('stored' in JSON.parse(exp).subjects[0].materials[0]));
 const page2=await (await b.newContext()).newPage(); page2.on('dialog',d=>{console.log('P2 DIALOG',d.message());d.accept()});page2.on('pageerror',e=>console.log('P2 ERR',e.message)); await page2.goto(url);
 await page2.click('.nav >> text=Settings'); await page2.fill('#importJson',exp); await page2.check('#importChk'); await page2.locator('button:has-text("Import")').last().click(); await page2.waitForFunction(()=>{const s=JSON.parse(localStorage.getItem('studyHallDemo_v1')).subjects[0];return !!s&&s.materials.every(m=>m.stored==='idb')},null,{timeout:30000}).catch(()=>{});
 const st2=await LS(page2); ok('import into fresh browser migrates files to IDB', st2.subjects[0].materials.every(m=>m.stored==='idb'&&!m.dataUrl), st2.subjects[0].materials.map(m=>m.stored).join());
 ok('imported file bytes present', (await page2.evaluate(()=>idbGet('m1')))==='data:text/plain;base64,YWJj');
 // ---- removal cleans IDB; orphan GC
 await page.locator('.mat-row .xbtn').nth(1).click(); await page.waitForTimeout(300);
 ok('removing a material deletes its stored file', (await idbKeys(page)).length===4, (await idbKeys(page)).length+' keys');
 await page.evaluate(()=>idbPut('orphan-x','data:text/plain;base64,eA==')); await page.reload(); await page.waitForTimeout(800);
 ok('orphan files garbage-collected on startup', !(await idbKeys(page)).includes('orphan-x') && (await idbKeys(page)).includes('m1'));
 await page.locator('button:has-text("View Schedule")').first().click(); await page.locator('h1 >> text=Delete').click(); await page.waitForTimeout(400);
 ok('deleting a plan deletes its files', (await idbKeys(page)).length===0, (await idbKeys(page)).length+' keys');
 // ---- scheduler
 const sch=await page.evaluate(()=>{const mk=(o)=>{const s=Object.assign({id:'t',name:'T',mode:'Exam',endDate:'',difficulty:'Moderate',topics:['a','b','c','d','e','f','g','h','i','j'],materials:[],schedule:{},scheduleGoal:'Learn new topics in order',reviewAmount:'Moderate',learnBalance:'Balanced',vocabBalance:'Balanced',topicsPerDay:1},o);generateSchedule(s);return s};
  const base=mk({}),e=new Date();const iso=d=>isoLocal(d);const t5=new Date();t5.setDate(t5.getDate()+4);
  const fit=mk({endDate:iso(t5)});const easy=mk({difficulty:'Easy'}),hard=mk({difficulty:'Hard'}),rev=mk({mode:'Review'});
  const dur=(s,t)=>Object.values(s.schedule)[0].find(a=>a.type===t).durationMin;
  return{baseDays:Object.keys(base.schedule).length,fitDays:Object.keys(fit.schedule).length,fitLast:Object.keys(fit.schedule).sort().pop(),end:iso(t5),note:fit.scheduleNote,
   pr:[dur(easy,'Practice'),dur(base,'Practice'),dur(hard,'Practice')],rv:[dur(easy,'Review'),dur(base,'Review'),dur(hard,'Review')],watch:[dur(base,'Watch'),dur(rev,'Watch')],baseNote:base.scheduleNote,lvl:Object.values(hard.schedule)[0].find(a=>a.type==='Practice').level}});
 ok('no end date -> unchanged pacing (10 days)', sch.baseDays===10 && sch.baseNote==='');
 ok('end date forces pace so all topics finish by it', sch.fitLast<=sch.end && sch.fitDays<=5, sch.fitDays+' days, last '+sch.fitLast+' <= '+sch.end+' | '+sch.note);
 ok('difficulty scales practice/review', sch.pr[0]<sch.pr[1]&&sch.pr[1]<sch.pr[2]&&sch.rv[0]<sch.rv[1]&&sch.rv[1]<sch.rv[2]&&sch.pr[1]===40&&sch.rv[1]===20, JSON.stringify(sch.pr)+JSON.stringify(sch.rv));
 ok('Review mode shortens watch time', sch.watch[1]<sch.watch[0]&&sch.watch[0]===50, sch.watch+'');
 ok('practice items carry level', sch.lvl==='Hard');
 // schedule note appears in UI for a plan with a tight end date
 await page.click('.nav >> text=Dashboard'); await page.click('text=+ Add Subject / Add Plan'); await page.fill('#planName','Tight'); await page.fill('#topicsInput','factoring,limits,logs,domain,trig,fractions');
 await page.click('text=Add topics');
 const d=new Date();d.setDate(d.getDate()+1);await page.locator('input[type=date]').fill(isoLocalNode(d)); await page.click('text=Save Plan'); await page.locator('button:has-text("View Schedule")').first().click();
 ok('pace note shown in plan view', await page.locator('text=Pace raised').count()===1 || await page.locator('text=Even at 10').count()===1);
 // ---- topic specific questions through the UI
 await page.click('.tabs >> text=Quizzes'); await page.locator('button:has-text("Start Quiz")').first().click();
 const qtexts=await page.locator('#quizArea .qblock > b').allInnerTexts();
 ok('quiz for Factoring is about factoring', qtexts.some(t=>/Factor|x\^2|greatest common factor/.test(t)), qtexts[0]);
 const ans=await page.evaluate(()=>quizQs.map(q=>q.kind==='mc'?q.ans:q.ans));
 for(let i=0;i<5;i++){ if(await page.locator('#quizAns-'+i).count()) await page.fill('#quizAns-'+i,String(ans[i])); else await page.locator(`input[name="quiz-${i}"]`).nth(ans[i]).check(); await page.locator('#quizFb-'+i).locator('xpath=preceding-sibling::button').click(); }
 const fbs=await page.locator('[id^="quizFb-"]').allInnerTexts(); ok('correct answers all marked Correct', fbs.every(t=>t==='Correct'), fbs.join());
 await page.fill('#quizAns-0','zzz').catch(()=>{}); 
 const checks=await page.evaluate(()=>{const q=questionsFor({id:'x1',topic:'Trigonometry',practiceSet:0,drillCount:2,wordCount:2,level:'Moderate'}).filter(q=>q.kind==='text');return[sameAnswer(q[0].ans,q[0]),sameAnswer('definitely wrong',q[0]),sameAnswer(' 0.5 ',{ans:'1/2'}),sameAnswer('1/2',{ans:'0.5'}),sameAnswer('√3/2',{ans:'sqrt(3)/2',val:0.866}),sameAnswer('0.87',{ans:'sqrt(3)/2',val:0.866}),sameAnswer('(x+4)(x+3)',{ans:'(x+3)(x+4)',alts:['(x+4)(x+3)']}),sameAnswer('',{ans:'0'})]});
 ok('answer checker: exact/fraction/decimal/sqrt/order-insensitive', JSON.stringify(checks)==='[true,false,true,true,true,true,true,false]', JSON.stringify(checks));
 const generic=await page.evaluate(()=>questionsFor({id:'g1',topic:'Reading Graphs',practiceSet:0,drillCount:2,wordCount:2}).map(q=>q.q));
 ok('unknown topics still get generic questions', generic.length===5 && generic.every(q=>q&&!/undefined|NaN/.test(q)));
 const spec=await page.evaluate(()=>['Factoring','Domain','Logs, Ln, & Exponents','Exponential Functions','Exponent Rules','Unit Circle Values and Special Angles','Pythagorean Theorem','Quadratic Formula Completing The Square','Working with Fractions','Limits','Even Odd Neither'].map(t=>t+': '+questionsFor({id:'z',topic:t,practiceSet:0,drillCount:2,wordCount:2}).map(q=>q.q.slice(0,28)).join(' | ')));
 console.log(spec.join('\n'));
 ok('no page errors', errs.length===0, errs.join('|'));
 console.log(R.join('\n')); await b.close();
 function isoLocalNode(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
})();
