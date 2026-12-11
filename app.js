// Smart Study Planner - base build, no prefilled data, no confidence cards
const KEY='studyPlannerV2';
let state = load();
let currentSubjectId=null, currentTab='schedule', weekOffset=0, showAllWeeks=false, editingId=null, draftTopics=[], draftFiles=[], stopSec=0, stopTimer=null, stopRunning=false, activeTask=null;
let videoCache = {};
function load(){ try{ const s=JSON.parse(localStorage.getItem(KEY)); if(s&&s.subjects) return s; }catch(e){} return {subjects:[], settings:{availability:{Monday:2,Tuesday:2,Wednesday:2,Thursday:2,Friday:2,Saturday:2,Sunday:2}, theme:{hex:'#FFFFFF',autoAccent:true}, preferredChannels:[], ytApiKey:''}, quickTasks:[], videos:{}}; }
function save(){ localStorage.setItem(KEY, JSON.stringify(state)); }
function fmtDate(d){ return d.toISOString().slice(0,10); }
function todayStr(){ return fmtDate(new Date()); }
function addDays(d,n){ const x=new Date(d); x.setDate(x.getDate()+n); return x; }
function mondayOf(d){ const x=new Date(d); const day=(x.getDay()+6)%7; x.setDate(x.getDate()-day); return x; }
function hash(s){ let h=2166136261; for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619);} return h>>>0; }
function rng(seed){ let t=seed+0x6D2B79F5; return function(){ t=Math.imul(t^t>>>15,t|1); t^=t+Math.imul(t^t>>>7,t|61); return ((t^t>>>14)>>>0)/4294967296; }; }
function esc(s){ return String(s||'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }
// Topic normalization - messy input -> clean topic
const ALIASES={
'evaluating with messy inputs':'Evaluating Functions','evaluating functions':'Evaluating Functions','even/odd/neither':'Even Odd Neither','even odd neither':'Even Odd Neither',
'working with 1/n factors':'Factoring','fraction/exponent manipulation':'Working with Fractions','solving polynomial/rational/radical equations':'Simplifying Rational Expressions',
'rewriting radicals as powers':'Exponent Rules','ln vs. log10 vs. e':'Logs, Ln, & Exponents','area of a triangle with trig':'Trigonometry','solving systems/simultaneous equations':'Solving Systems Simultaneous Equations',
'quadratic formula/completing the square':'Quadratic Formula Completing The Square','setting up one-variable models':'Setting up One Variable Models','area/volume/surface area':'Area Volume Surface Area',
'limit algebra at infinity':'Limits','modeling from tables/word problems':'Modeling From Tables Word Problems','domain with fractions':'Domain','difference quotient':'Difference Quotient',
'composition':'Composition and Decomposition','inverse':'Inverse Functions','transformations':'Transformations','factoring':'Factoring','absolute value':'Absolute Value','exponent rules':'Exponent Rules',
'exponential functions':'Exponential Functions','logs':'Logs, Ln, & Exponents','unit circle':'Unit Circle Values and Special Angles','trigonometry':'Trigonometry','pythagorean':'Pythagorean Theorem',
'distance formula':'Distance Formula','summation':'Summation Formulas','riemann':'Expanding Binomials Inside Riemann Sums','limits':'Limits','reading graphs':'Reading Graphs','intercepts':'Finding Intercepts and Zeros','piecewise':'Piecewise Functions','inequalities':'Inequalities and Sign Charts'};
const HARD={'Difference Quotient':'Hard'};
function normalizeTopic(raw){
  const t=raw.trim().toLowerCase().replace(/\s+/g,' ');
  if(!t) return null;
  if(ALIASES[t]) return {name:ALIASES[t], difficulty:HARD[ALIASES[t]]||'Moderate', original:raw.trim(), note:''};
  // partial match
  for(const k in ALIASES){ if(t.includes(k)||k.includes(t)) return {name:ALIASES[k], difficulty:HARD[ALIASES[k]]||'Moderate', original:raw.trim(), note:''}; }
  const name=t.split(' ').map(w=>w.charAt(0).toUpperCase()+w.slice(1)).join(' ');
  return {name, difficulty:'Moderate', original:raw.trim(), note:''};
}
function titleCase(s){ return s.split(' ').map(w=>w.charAt(0).toUpperCase()+w.slice(1)).join(' '); }
// Schedule generation
function buildSchedule(plan){
  const start=new Date(); start.setHours(0,0,0,0);
  let end=plan.endDate? new Date(plan.endDate+'T00:00:00'): addDays(start,27);
  if(end<start) end=addDays(start,27);
  const tasks=[];
  const avail=state.settings.availability||{};
  // each topic: Watch 50, Practice 40, Review 30
  let queue=[];
  plan.topics.forEach(tp=>{ queue.push({topic:tp.name,type:'Watch',minutes:50}); queue.push({topic:tp.name,type:'Practice',minutes:40}); queue.push({topic:tp.name,type:'Review',minutes:30}); });
  let day=new Date(start), qi=0;
  while(qi<queue.length && day<=addDays(end,14)){
    const dow=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][day.getDay()];
    const hrs=parseFloat(avail[dow]||0);
    let budget=hrs*60;
    if(budget<=0){ day=addDays(day,1); continue; }
    while(budget>0 && qi<queue.length){
      const q=queue[qi];
      if(q.minutes<=budget){ tasks.push({id:'t'+hash(plan.id+q.topic+q.type+tasks.length)+'_'+tasks.length, topic:q.topic, type:q.type, minutes:q.minutes, date:fmtDate(day), done:false}); budget-=q.minutes; qi++; }
      else break;
    }
    day=addDays(day,1);
  }
  return tasks;
}
// Views
function showView(v){
  ['dashboard','subject','edit','settings'].forEach(x=>document.getElementById('view-'+x).classList.toggle('hidden', x!==v));
  document.getElementById('navDash').classList.toggle('active', v==='dashboard');
  document.getElementById('navSet').classList.toggle('active', v==='settings');
  if(v==='dashboard') renderDashboard();
  if(v==='settings') renderSettings();
}
function togglePlanner(){ const p=document.getElementById('plannerPanel'); p.classList.toggle('hidden'); }
function goToday(){ weekOffset=0; renderDashboard(); if(currentSubjectId) renderSubject(); }
function changeWeek(d){ weekOffset+=d; renderDashboard(); if(currentSubjectId) renderSubject(); }
function loadEarlier(){ showAllWeeks=true; renderSubject(); }
function setTab(t){ currentTab=t; ['schedule','flash','quiz'].forEach(x=>{ document.getElementById('tab'+(x==='schedule'?'Schedule':x==='flash'?'Flash':'Quiz')).classList.toggle('active', x===t); document.getElementById('panel-'+x).classList.toggle('hidden', x!==t); }); if(t==='flash') renderFlash(); if(t==='quiz') renderQuiz(); }
// Dashboard
function totals(sub){ const total=sub.tasks.reduce((a,b)=>a+b.minutes,0)/60; const done=sub.tasks.filter(t=>t.done).reduce((a,b)=>a+b.minutes,0)/60; return {total,done,pct: total? Math.round(done/total*100):0}; }
function renderDashboard(){
  const subs=state.subjects||[];
  const allTasks=subs.flatMap(s=>s.tasks||[]);
  const total=allTasks.reduce((a,b)=>a+b.minutes,0)/60; const done=allTasks.filter(t=>t.done).reduce((a,b)=>a+b.minutes,0)/60; const pct=total?Math.round(done/total*100):0;
  document.getElementById('dashProgressText').textContent=done.toFixed(1)+'h / '+total.toFixed(1)+'h - '+pct+'%';
  document.getElementById('dashProgressBar').style.width=pct+'%';
  document.getElementById('emptyDash').style.display=subs.length?'none':'block';
  document.getElementById('subjectList').innerHTML=subs.map(s=>{ const t=totals(s); return `<div class="card subject"><div class="row" style="justify-content:space-between"><div><b>${esc(s.name)}</b><div class="small">${t.done.toFixed(1)}h / ${t.total.toFixed(1)}h - ${t.pct}%</div><div class="progress"><i style="width:${t.pct}%"></i></div></div><div class="row"><button class="pill" onclick="openEdit('${s.id}')">Edit</button><button class="pill" onclick="deleteSubject('${s.id}')">Delete</button><button class="pill" onclick="openSubject('${s.id}')">View Schedule</button></div></div></div>`; }).join('');
  renderPlanner();
}
function weekStart(){ const base=mondayOf(new Date()); return addDays(base, weekOffset*7); }
function weekLabel(){ const s=weekStart(); const e=addDays(s,6); const f=d=>d.toLocaleDateString('en-US',{month:'short',day:'numeric'}); return 'Week of '+f(s)+' - '+f(e); }
function renderPlanner(){
  const ws=weekStart(); document.getElementById('plannerDate').textContent=new Date().toLocaleDateString('en-US',{weekday:'long',month:'short',day:'numeric'});
  document.getElementById('plannerWeekLabel').textContent=weekLabel();
  const days=[]; for(let i=0;i<7;i++){ const d=addDays(ws,i); const isToday=fmtDate(d)===todayStr(); days.push(`<div class="daypill ${isToday?'active':''}"><b>${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][i]}</b>${d.getDate()}</div>`); }
  document.getElementById('plannerDays').innerHTML=days.join('');
  const all=state.subjects.flatMap(s=>s.tasks.map(t=>({...t,subject:s.name,subjectId:s.id})));
  const todayTasks=all.filter(t=>t.date===todayStr()); const tomTasks=all.filter(t=>t.date===fmtDate(addDays(new Date(),1)));
  const renderT=(t)=>`<div class="task"><label><input type="checkbox" ${t.done?'checked':''} onchange="toggleTask('${t.subjectId}','${t.id}',this.checked)"> <b>${esc(t.subject)}</b> — ${esc(t.topic)} • ${t.type} • ${t.minutes} min</label><br><button class="pill" onclick="openSubject('${t.subjectId}')">View</button></div>`;
  document.getElementById('plannerToday').innerHTML=todayTasks.length? todayTasks.map(renderT).join(''):'<p class="small">No sessions today.</p>';
  document.getElementById('plannerTomorrow').innerHTML=tomTasks.length? tomTasks.map(renderT).join(''):'<p class="small">Nothing up next.</p>';
  const planned=todayTasks.reduce((a,b)=>a+b.minutes,0)/60; const done=todayTasks.filter(t=>t.done).reduce((a,b)=>a+b.minutes,0)/60;
  document.getElementById('plannerSummary').textContent=planned.toFixed(1)+' hrs planned today • '+done.toFixed(1)+' hrs done';
  document.getElementById('plannerProgress').style.width=(planned? Math.round(done/planned*100):0)+'%';
  // quick tasks
  const qt=(state.quickTasks||[]).filter(q=>q.date===todayStr());
  if(qt.length){ document.getElementById('plannerToday').innerHTML+=qt.map(q=>`<div class="task"><label><input type="checkbox" ${q.done?'checked':''} onchange="toggleQuick('${q.id}',this.checked)"> ${esc(q.text)}</label></div>`).join(''); }
}
function toggleTask(sid,tid,checked){ const s=state.subjects.find(x=>x.id===sid); const t=s.tasks.find(x=>x.id===tid); t.done=checked; save(); renderDashboard(); if(currentSubjectId===sid) renderSubject(); }
function toggleQuick(id,checked){ const q=state.quickTasks.find(x=>x.id===id); q.done=checked; save(); renderDashboard(); }
function addQuickTask(){ const inp=document.getElementById('quickTaskInput'); const txt=inp.value.trim(); if(!txt) return; state.quickTasks.push({id:'q'+Date.now(), text:txt, date:todayStr(), done:false}); inp.value=''; save(); renderDashboard(); }
function deleteSubject(id){ if(!confirm('Delete this plan?')) return; state.subjects=state.subjects.filter(s=>s.id!==id); save(); renderDashboard(); }
// Subject view
function openSubject(id){ currentSubjectId=id; weekOffset=0; showAllWeeks=false; showView('subject'); renderSubject(); }
function renderSubject(){
  const s=state.subjects.find(x=>x.id===currentSubjectId); if(!s) return showView('dashboard');
  document.getElementById('subjTitle').textContent=s.name;
  document.getElementById('subjEditBtn').onclick=()=>openEdit(s.id);
  document.getElementById('subjDelBtn').onclick=()=>{ deleteSubject(s.id); showView('dashboard'); };
  const t=totals(s); document.getElementById('subjProgressText').textContent=t.done.toFixed(1)+'h / '+t.total.toFixed(1)+'h - '+t.pct+'%'; document.getElementById('subjProgressBar').style.width=t.pct+'%';
  document.getElementById('subjWeekLabel').textContent=weekLabel();
  const ws=weekStart(); let daysHtml=''; for(let i=0;i<7;i++){ const d=addDays(ws,i); const isToday=fmtDate(d)===todayStr(); daysHtml+=`<div class="daypill ${isToday?'active':''}"><b>${['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'][i]}</b>${d.toLocaleDateString('en-US',{month:'short',day:'numeric'})}</div>`; }
  document.getElementById('subjDays').innerHTML=daysHtml;
  // day list: show current week, or all if showAllWeeks
  const weeksToShow=showAllWeeks? 8:1;
  let html='';
  for(let w=0;w<weeksToShow;w++){
    const ws2=addDays(weekStart(), w*7); const we=addDays(ws2,6);
    html+=`<div class="weekbar">— Week of ${ws2.toLocaleDateString('en-US',{month:'short',day:'numeric'})} - ${we.toLocaleDateString('en-US',{month:'short',day:'numeric'})} • Week ${w+1} —</div>`;
    for(let i=0;i<7;i++){ const d=addDays(ws2,i); const ds=fmtDate(d); const tasks=s.tasks.filter(t=>t.date===ds);
      html+=`<div class="card" style="margin-top:10px"><b>${d.toLocaleDateString('en-US',{weekday:'long',month:'short',day:'numeric'})}${ds===todayStr()?' — Today':''}</b>${tasks.length?'':'<div class="small">No sessions — rest day</div>'}`;
      tasks.forEach(task=>{
        html+=`<div class="task"><label><input type="checkbox" ${task.done?'checked':''} onchange="toggleTask('${s.id}','${task.id}',this.checked)"> <b>${esc(task.type)}</b> — ${esc(task.type)}: ${esc(task.topic)} • ${task.minutes} min • ${esc(task.topic)}</label> <button class="pill" onclick="startTask('${s.id}','${task.id}')">Start</button> <button class="pill" onclick="openPractice('${esc(task.topic)}')">Practice</button></div>`;
        if(task.type==='Watch'){ const vids=getCachedVideos(task.topic); if(vids.length){ vids.slice(0,3).forEach(v=>{ html+=`<div class="video"><b>${esc(v.title)}</b><div class="small">${esc(v.channel||'YouTube')}</div><a href="https://www.youtube.com/watch?v=${v.id}" target="_blank" rel="noopener"><button class="pill">Watch on YouTube</button></a></div>`; }); } else { html+=`<div class="video"><b>Practice-only</b><div class="small">No verified video for this topic yet. Add a YouTube API key in Settings to load 3 verified videos, or paste a verified watch link below.</div><div class="row"><input id="vid-${task.id}" placeholder="https://www.youtube.com/watch?v=..."><button class="pill" onclick="addVerifiedVideo('${esc(task.topic)}','vid-${task.id}')">Add verified video</button></div></div>`; } }
      });
      html+=`</div>`;
    }
  }
  document.getElementById('subjDaysList').innerHTML=html;
  // flash/quiz selects
  const topics=[...new Set(s.tasks.map(t=>t.topic))];
  document.getElementById('flashTopic').innerHTML=topics.map(t=>`<option>${esc(t)}</option>`).join('');
  document.getElementById('quizTopic').innerHTML=topics.map(t=>`<option>${esc(t)}</option>`).join('');
  document.getElementById('stopLogged').textContent='Logged today: '+Math.floor(stopSec/60)+':'+String(stopSec%60).padStart(2,'0');
  updateStopDisplay();
}
function startTask(sid,tid){ const s=state.subjects.find(x=>x.id===sid); const t=s.tasks.find(x=>x.id===tid); activeTask=t; document.getElementById('stopLabel').textContent=t.type+': '+t.topic+' • study'; if(!stopRunning){ stopRunning=true; startStopTimer(); } }
function startStopTimer(){ if(stopTimer) clearInterval(stopTimer); stopTimer=setInterval(()=>{ if(stopRunning){ stopSec++; updateStopDisplay(); } },1000); }
function updateStopDisplay(){ const m=Math.floor(stopSec/60), sec=stopSec%60; document.getElementById('stopTime').textContent=String(m).padStart(2,'0')+':'+String(sec).padStart(2,'0'); }
function toggleStop(){ stopRunning=!stopRunning; if(stopRunning) startStopTimer(); }
function takeBreak(){ const len=document.getElementById('breakLen').value; alert('Break: '+len+' — timer paused.'); stopRunning=false; }
function resetStop(){ stopSec=0; stopRunning=false; if(stopTimer) clearInterval(stopTimer); updateStopDisplay(); }
// Edit
function openEdit(id){ editingId=id; draftTopics=[]; draftFiles=[]; const s=id? state.subjects.find(x=>x.id===id):null;
  document.getElementById('fName').value=s? s.name:''; document.getElementById('fMode').value=s? s.mode:'Exam'; document.getElementById('fEnd').value=s? (s.endDate||''):''; document.getElementById('fDiff').value=s? (s.difficulty||'Moderate'):'Moderate'; document.getElementById('fPrompt').value=s? (s.prompt||''):''; document.getElementById('fTopics').value=''; document.getElementById('fChannels').value=s? (s.channels||[]).join(', '): state.settings.preferredChannels.join(', ');
  if(s){ draftTopics=s.topics.map(t=>({...t})); draftFiles=s.files||[]; }
  renderDraftTopics(); renderDraftFiles(); showView('edit'); }
function renderDraftTopics(){ document.getElementById('topicList').innerHTML=draftTopics.map((t,i)=>`<div class="topicrow"><span><b>${esc(t.name)}</b> • ${esc(t.difficulty)}${t.original&&t.original.toLowerCase()!==t.name.toLowerCase()?` • You typed: '${esc(t.original)}'`:''}</span><button onclick="removeDraftTopic(${i})">×</button></div>`).join(''); }
function removeDraftTopic(i){ draftTopics.splice(i,1); renderDraftTopics(); }
function addTopicsFromInput(){ const raw=document.getElementById('fTopics').value; if(!raw.trim()) return; raw.split(',').map(x=>x.trim()).filter(Boolean).forEach(r=>{ const n=normalizeTopic(r); if(n && !draftTopics.find(d=>d.name===n.name)) draftTopics.push(n); }); document.getElementById('fTopics').value=''; renderDraftTopics(); }
function addLink(){ const title=document.getElementById('linkTitle').value.trim(); const url=document.getElementById('linkUrl').value.trim(); if(!url) return; draftFiles.push({name:title||url, url, type:'link'}); document.getElementById('linkTitle').value=''; document.getElementById('linkUrl').value=''; renderDraftFiles(); }
function renderDraftFiles(){ document.getElementById('fileList').innerHTML=draftFiles.map((f,i)=>`<div class="topicrow"><span>${esc(f.name)} ${f.size?`• ${(f.size/1024).toFixed(1)} KB`:''} ${f.url?`<a href="${esc(f.url)}" target="_blank">Open</a>`:''} ${f.data?`<a href="${f.data}" download="${esc(f.name)}">Download</a>`:''}</span><button onclick="draftFiles.splice(${i},1);renderDraftFiles()">×</button></div>`).join(''); }
function savePlan(){
  const name=document.getElementById('fName').value.trim(); if(!name){ alert('Add a plan name'); return; }
  if(!draftTopics.length){ alert('Add at least 1 topic'); return; }
  const channels=document.getElementById('fChannels').value.split(',').map(x=>x.trim()).filter(Boolean);
  const plan={id:editingId||'s'+Date.now(), name, mode:document.getElementById('fMode').value, endDate:document.getElementById('fEnd').value, difficulty:document.getElementById('fDiff').value, prompt:document.getElementById('fPrompt').value, topics:draftTopics, channels, files:draftFiles};
  plan.tasks=buildSchedule(plan);
  if(editingId){ const idx=state.subjects.findIndex(s=>s.id===editingId); // preserve done flags by topic+type
    const old=state.subjects[idx]; plan.tasks.forEach(nt=>{ const o=old.tasks.find(ot=>ot.topic===nt.topic&&ot.type===nt.type); if(o) nt.done=o.done; }); state.subjects[idx]=plan; }
  else state.subjects.push(plan);
  if(channels.length) state.settings.preferredChannels=[...new Set([...state.settings.preferredChannels, ...channels])];
  save(); showView('dashboard'); renderDashboard(); openSubject(plan.id);
}
// Settings
function renderSettings(){
  const av=state.settings.availability||{}; const days=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
  document.getElementById('availGrid').innerHTML=days.map(d=>`<div><label>${d}</label><input id="av-${d}" value="${av[d]??2}"></div>`).join('');
  document.getElementById('ytKey').value=state.settings.ytApiKey||'';
  document.getElementById('ytStatus').textContent=state.settings.ytApiKey? 'Key saved (in this browser only)':'No key saved';
  document.getElementById('chanList').innerHTML=(state.settings.preferredChannels||[]).map((c,i)=>`<div class="topicrow"><span>${i+1}. ${esc(c)}</span><span><button onclick="moveChannel(${i},-1)">↑</button> <button onclick="moveChannel(${i},1)">↓</button> <button onclick="removeChannel(${i})">Remove</button></span></div>`).join('')||'<p class="small">No preferred channels yet.</p>';
  applyThemeUI();
}
function saveSettings(){ const days=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday']; days.forEach(d=>{ const v=parseFloat(document.getElementById('av-'+d).value); state.settings.availability[d]=isNaN(v)?0:v; }); save(); alert('Availability saved'); }
function addChannel(){ const v=document.getElementById('chanInput').value.trim(); if(!v) return; state.settings.preferredChannels.push(v); document.getElementById('chanInput').value=''; save(); renderSettings(); }
function removeChannel(i){ state.settings.preferredChannels.splice(i,1); save(); renderSettings(); }
function moveChannel(i,d){ const a=state.settings.preferredChannels; const j=i+d; if(j<0||j>=a.length) return; [a[i],a[j]]=[a[j],a[i]]; save(); renderSettings(); }
function saveYTKey(){ state.settings.ytApiKey=document.getElementById('ytKey').value.trim(); save(); document.getElementById('ytStatus').textContent='Key saved'; }
async function testYTKey(){ const k=state.settings.ytApiKey||document.getElementById('ytKey').value.trim(); if(!k){ document.getElementById('ytStatus').textContent='Paste a key first'; return; } try{ const r=await fetch(`https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=1&q=math&key=${encodeURIComponent(k)}`); const j=await r.json(); document.getElementById('ytStatus').textContent=r.ok?'Key works ✓':'Key error: '+(j.error?.message||r.status); }catch(e){ document.getElementById('ytStatus').textContent='Network error: '+e.message; } }
// Theme - white default, contrast-checked readability
// Every text color is picked by WCAG contrast against its background, so no
// white-on-white or black-on-black can happen. Auto-accent OFF no longer
// forces dark text on a dark background.
function hexToRgb(h){ h=h.replace('#',''); return {r:parseInt(h.slice(0,2),16), g:parseInt(h.slice(2,4),16), b:parseInt(h.slice(4,6),16)}; }
function rgbToHex(r,g,b){ return '#'+[r,g,b].map(x=>Math.max(0,Math.min(255,Math.round(x)))).map(x=>x.toString(16).padStart(2,'0')).join('').toUpperCase(); }
function luminance(r,g,b){ const f=c=>{ c/=255; return c<=0.03928? c/12.92: Math.pow((c+0.055)/1.055,2.4); }; return 0.2126*f(r)+0.7152*f(g)+0.0722*f(b); }
function contrastRatio(l1,l2){ const hi=Math.max(l1,l2), lo=Math.min(l1,l2); return (hi+0.05)/(lo+0.05); }
function pickInk(bgHex){ const {r,g,b}=hexToRgb(bgHex); const lum=luminance(r,g,b); return contrastRatio(lum,0) >= contrastRatio(lum,1) ? '#111111' : '#FFFFFF'; }
function mixHex(hex,target,amt){ const a=hexToRgb(hex), b=hexToRgb(target); return rgbToHex(a.r+(b.r-a.r)*amt, a.g+(b.g-a.g)*amt, a.b+(b.b-a.b)*amt); }
function applyTheme(){
  const hex=(state.settings.theme.hex||'#FFFFFF').toUpperCase(); const {r,g,b}=hexToRgb(hex);
  const lum=luminance(r,g,b); const isLight = lum > 0.35;
  const ink = pickInk(hex);
  const muted = ink==='#111111' ? '#5C5C5C' : '#C7C7C7';
  // Surfaces are always a step away from the background, in the right direction
  const card = isLight ? mixHex(hex,'#000000',0.06) : mixHex(hex,'#FFFFFF',0.08);
  const surface = isLight ? '#FFFFFF' : mixHex(hex,'#FFFFFF',0.13);
  const surfaceInk = pickInk(surface);
  const surfaceMuted = surfaceInk==='#111111' ? '#5C5C5C' : '#C7C7C7';
  const border = isLight ? mixHex(hex,'#000000',0.14) : mixHex(hex,'#FFFFFF',0.22);
  const inputBg = isLight ? '#FFFFFF' : mixHex(hex,'#FFFFFF',0.10);
  const pillBg = isLight ? '#FFFFFF' : mixHex(hex,'#FFFFFF',0.10);
  const pillInk = pickInk(pillBg);
  const pillBorder = isLight ? mixHex(hex,'#000000',0.16) : mixHex(hex,'#FFFFFF',0.25);
  // Active pill is inverted from the pill itself, so it always reads
  const pillActiveBg = pillInk; const pillActiveInk = pillBg;
  const root=document.documentElement.style;
  root.setProperty('--main', hex);
  root.setProperty('--ink', ink);
  root.setProperty('--muted', muted);
  root.setProperty('--card', card);
  root.setProperty('--surface', surface);
  root.setProperty('--surface-ink', surfaceInk);
  root.setProperty('--surface-muted', surfaceMuted);
  root.setProperty('--border', border);
  root.setProperty('--input-bg', inputBg);
  root.setProperty('--input-ink', pickInk(inputBg));
  root.setProperty('--pill-bg', pillBg);
  root.setProperty('--pill-ink', pillInk);
  root.setProperty('--pill-border', pillBorder);
  root.setProperty('--pill-active-bg', pillActiveBg);
  root.setProperty('--pill-active-ink', pillActiveInk);
  root.setProperty('--accent', ink);
  root.setProperty('--shadow', isLight ? '0 1px 2px rgba(0,0,0,.06)' : '0 1px 2px rgba(0,0,0,.35)');
  const pv=document.getElementById('colorPreview'); if(pv){ pv.style.background=hex; pv.style.borderColor=border; document.getElementById('colorHexLabel').textContent=hex; document.getElementById('hexInput').value=hex; document.getElementById('rRange').value=r; document.getElementById('gRange').value=g; document.getElementById('bRange').value=b; document.getElementById('rVal').textContent=r; document.getElementById('gVal').textContent=g; document.getElementById('bVal').textContent=b; document.getElementById('autoAccent').checked=state.settings.theme.autoAccent!==false; }
}
function applyThemeUI(){ applyTheme(); }
function setPreset(hex){ state.settings.theme.hex=hex; save(); applyTheme(); }
function applyThemeFromInputs(){
  const hex=document.getElementById('hexInput').value.trim(); if(/^#[0-9A-Fa-f]{6}$/.test(hex)){ state.settings.theme.hex=hex.toUpperCase(); }
  state.settings.theme.autoAccent=document.getElementById('autoAccent').checked; save(); applyTheme(); alert('Theme applied');
}
// Data
function exportData(){ const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='study-planner-export.json'; a.click(); }
function prepareImport(){ document.getElementById('importJson').value=JSON.stringify(state,null,2); }
function doImport(){ if(!document.getElementById('confirmImport').checked){ alert('Check the understand box first'); return; } try{ const j=JSON.parse(document.getElementById('importJson').value); if(j.subjects) state.subjects=[...state.subjects, ...j.subjects]; if(j.settings) state.settings={...state.settings, ...j.settings}; save(); renderDashboard(); renderSettings(); alert('Imported'); }catch(e){ alert('Invalid JSON: '+e.message); } }
function clearAll(){ if(!document.getElementById('confirmClear').checked){ alert('Check the understand box first'); return; } if(!confirm('Delete all data?')) return; localStorage.removeItem(KEY); state=load(); save(); renderDashboard(); renderSettings(); showView('dashboard'); }
// Files - drag & drop
document.addEventListener('DOMContentLoaded', ()=>{
  const dz=document.getElementById('dropZone'); const fi=document.getElementById('fileInput');
  if(dz){ dz.addEventListener('dragover',e=>{e.preventDefault();}); dz.addEventListener('drop',e=>{e.preventDefault(); handleFiles(e.dataTransfer.files);}); }
  if(fi){ fi.addEventListener('change',()=>handleFiles(fi.files)); }
  ['rRange','gRange','bRange'].forEach(id=>{ const el=document.getElementById(id); if(el) el.addEventListener('input',()=>{ const r=+document.getElementById('rRange').value, g=+document.getElementById('gRange').value, b=+document.getElementById('bRange').value; const hex=rgbToHex(r,g,b); document.getElementById('hexInput').value=hex; document.getElementById('colorHexLabel').textContent=hex; document.getElementById('colorPreview').style.background=hex; document.getElementById('rVal').textContent=r; document.getElementById('gVal').textContent=g; document.getElementById('bVal').textContent=b; }); });
  loadVideosJson(); renderDashboard(); applyTheme();
});
function handleFiles(list){ [...list].forEach(f=>{ if(f.size<4*1024*1024){ const rd=new FileReader(); rd.onload=()=>{ draftFiles.push({name:f.name,size:f.size,type:f.type,data:rd.result}); renderDraftFiles(); }; rd.readAsDataURL(f); } else { draftFiles.push({name:f.name,size:f.size,type:f.type,note:'Name-only — over 4 MB'}); renderDraftFiles(); } }); }
function openPractice(topic){ currentSubjectId=currentSubjectId; showView('subject'); setTab('quiz'); const sel=document.getElementById('quizTopic'); if(sel) sel.value=topic; renderQuiz(); }
// Init
window.addEventListener('load',()=>{ renderDashboard(); applyTheme(); });
