// Videos - verified only, no fake IDs, no cross-topic fallback
// Sources: 1) public/videos.json (weekly scanner), 2) user-added verified links, 3) YouTube API v3 search when key is saved
async function loadVideosJson(){
  try{ const r=await fetch('public/videos.json'); if(r.ok){ const j=await r.json(); videoCache={...j, ...(state.videos||{})}; } else { videoCache={...(state.videos||{})}; } }catch(e){ videoCache={...(state.videos||{})}; }
  // If API key exists, refresh videos for existing topics in background
  if(state.settings.ytApiKey){ state.subjects.forEach(s=>{ [...new Set(s.tasks.map(t=>t.topic))].forEach(t=>searchYouTube(t)); }); }
}
function getCachedVideos(topic){ return videoCache[topic]||state.videos?.[topic]||[]; }
function extractVideoId(url){
  try{ const u=new URL(url); if(u.hostname.includes('youtu.be')) return u.pathname.slice(1); const v=u.searchParams.get('v'); if(v) return v; if(u.pathname.startsWith('/shorts/')) return u.pathname.split('/')[2]; }catch(e){} return null;
}
function addVerifiedVideo(topic, inputId){
  const url=document.getElementById(inputId).value.trim(); const id=extractVideoId(url);
  if(!id){ alert('Paste a full YouTube watch link'); return; }
  // Verify via oEmbed - if YouTube says it does not exist, reject
  fetch(`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${id}&format=json`).then(r=>{ if(!r.ok) throw new Error('Not found'); return r.json(); }).then(j=>{
    if(!state.videos) state.videos={};
    if(!state.videos[topic]) state.videos[topic]=[];
    if(!state.videos[topic].find(v=>v.id===id)) state.videos[topic].push({id, title:j.title, channel:j.author_name});
    videoCache[topic]=state.videos[topic]; save(); renderSubject(); alert('Verified video added for '+topic);
  }).catch(()=>alert('That video could not be verified. Check the link.'));
}
// YouTube API - better search: preferred channels first, exact-topic filter, no cross-topic fallback
async function searchYouTube(topic){
  const key=state.settings.ytApiKey; if(!key) return [];
  const channels=state.settings.preferredChannels||[];
  const seen=new Set(); const out=[];
  const queries=[];
  channels.forEach(ch=>queries.push(topic+' '+ch));
  queries.push(topic); // general fallback, still same topic only
  for(const q of queries){
    if(out.length>=3) break;
    try{
      const r=await fetch(`https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=10&order=relevance&q=${encodeURIComponent(q)}&key=${encodeURIComponent(key)}`);
      if(!r.ok) continue; const j=await r.json();
      for(const it of (j.items||[])){
        const id=it.id?.videoId; if(!id||seen.has(id)) continue; seen.add(id);
        const title=it.snippet.title||''; const chName=it.snippet.channelTitle||'';
        // exact-topic filter: title must share a keyword with topic, or channel is preferred
        const topicWords=topic.toLowerCase().split(/[^a-z0-9]+/).filter(w=>w.length>2);
        const titleLow=title.toLowerCase();
        const matches=topicWords.some(w=>titleLow.includes(w)) || channels.some(c=>chName.toLowerCase().includes(c.toLowerCase().split(' ')[0]));
        if(!matches) continue;
        out.push({id, title, channel:chName});
        if(out.length>=3) break;
      }
    }catch(e){}
  }
  if(out.length){ if(!state.videos) state.videos={}; state.videos[topic]=out; videoCache[topic]=out; save(); if(currentSubjectId) renderSubject(); }
  return out;
}
// Flashcards & Quizzes - different numbers daily, harder topics harder questions
function flashForTopic(topic){
  const base=[
    {q:'What is '+topic+'?', a:'Define it in your own words, then give one example. Check with a worked example.'},
    {q:'Give one example of '+topic, a:'Work it step by step. If you get stuck, break it into smaller steps.'},
    {q:'What is the most common mistake in '+topic+'?', a:'Skipping steps, sign errors, or forgetting the domain / restrictions.'}
  ];
  if(topic==='Evaluating Functions') return [
    {q:'If f(x)=2x+3, what is f(4)?', a:'f(4)=2(4)+3=11'},
    {q:'What does f(a) mean?', a:'Replace every x with a, then simplify.'},
    {q:'If f(x)=x^2-1, what is f(-2)?', a:'(-2)^2-1=3'}
  ];
  if(topic==='Factoring') return [
    {q:'Factor x^2+5x+6', a:'(x+2)(x+3)'},
    {q:'Factor x^2-9', a:'(x-3)(x+3) — difference of squares'},
    {q:'What do you look for first when factoring?', a:'A common factor, then pattern: trinomial, difference of squares, grouping.'}
  ];
  if(topic==='Exponent Rules') return [
    {q:'Simplify x^3 * x^4', a:'x^7 — add exponents when bases match'},
    {q:'Simplify (x^2)^3', a:'x^6 — multiply exponents'},
    {q:'What is x^0?', a:'1 (for x != 0)'}
  ];
  return base;
}
function renderFlash(){
  const sel=document.getElementById('flashTopic'); const topic=sel? sel.value:''; if(!topic) return;
  const cards=flashForTopic(topic);
  document.getElementById('flashList').innerHTML=cards.map((c,i)=>`<div class="flash" onclick="this.querySelector('.ans').classList.toggle('hidden')"><b>${c.q}</b><div class="ans hidden" style="margin-top:10px">${c.a}</div><div class="small">Click to flip</div></div>`).join('');
}
function genPractice(topic, dateStr){
  const seed=hash(topic+dateStr); const R=rng(seed); const hard = topic==='Difference Quotient';
  const out=[];
  for(let i=0;i<5;i++){
    const a=2+Math.floor(R()*8), b=2+Math.floor(R()*8), c=1+Math.floor(R()*9), x=1+Math.floor(R()*5);
    if(topic==='Evaluating Functions' || topic==='Working with Fractions' && i%2===0){
      const val=a*x*x+b*x+c; out.push({q:`If f(x)=${a}x^2+${b}x+${c}, find f(${x}).`, ans:String(val)});
    } else if(topic==='Factoring'){
      const p=1+Math.floor(R()*5), qv=1+Math.floor(R()*5); out.push({q:`Factor x^2+${p+qv}x+${p*qv}`, ans:`(x+${p})(x+${qv})`});
    } else if(topic==='Exponent Rules'){
      out.push({q:`Simplify x^${a} * x^${b}`, ans:`x^${a+b}`});
    } else if(topic==='Logs, Ln, & Exponents'){
      out.push({q:`Evaluate log_${a} (${Math.pow(a, 1+Math.floor(R()*3))})`, ans:String(1+Math.floor(R()*3))});
    } else if(hard){
      out.push({q:`Difference quotient: find [f(x+h)-f(x)]/h for f(x)=${a}x+${b} (simplify)`, ans:String(a)});
    } else {
      // generic: evaluating
      const val=a*x+b; out.push({q:`If f(x)=${a}x+${b}, find f(${x}).`, ans:String(val)});
    }
  }
  return out;
}
function renderQuiz(){
  const sel=document.getElementById('quizTopic'); const topic=sel? sel.value:''; if(!topic) return;
  const qs=genPractice(topic, todayStr());
  document.getElementById('quizList').innerHTML=qs.map((q,i)=>`<div class="quizq"><b>Q${i+1}.</b> ${q.q}<br><input id="quizAns-${i}" placeholder="Your answer"><button class="pill" onclick="checkQuiz(${i},'${q.ans.replace(/'/g,"")}')">Check</button><span class="small" id="quizRes-${i}"></span></div>`).join('')+`<p class="small">Numbers change daily — come back tomorrow for a new set.</p>`;
}
function checkQuiz(i, correct){
  const v=(document.getElementById('quizAns-'+i).value||'').trim().replace(/\s+/g,'');
  const ok=v===String(correct).replace(/\s+/g,'') || v.replace(/^\(x\+/,'')===String(correct);
  document.getElementById('quizRes-'+i).textContent= ok? ' Correct ✓' : ' Not yet — try again. Answer: '+correct;
}
