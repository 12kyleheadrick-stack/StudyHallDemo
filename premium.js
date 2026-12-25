/* StudyMeadow Premium reader and the "free reader can make mistakes" notice. Loaded before intake-ui.js; does nothing unless a flag is on.
   Flags: detectorNotice = the notice alone. aiPlans = the notice plus the Premium offer (needs the Worker's /ai routes, server/premium.js).
   aiTopics = "Suggest topics for me": topics for a written request without files (needs aiPlans too).
   Course text leaves the device only after the student presses a Premium button that says so. */
(function (root) {
  'use strict';
  const MAX_BYTES = 88000;            // the Worker refuses more than 90,000
  const seen = new WeakMap();         // draft -> {key, free, topics, cut, id}: one answer per set of files, kept in memory only
  const PORTAL = 'https://billing.stripe.com/p/login/dRm7sL2bjg8n4ZNa1e3gk00'; // Stripe's public sign-in page for our customers, for when our own server cannot answer
  const E = s => root.esc(String(s));
  const aiOn = () => root.flag('aiPlans') && root.flag('coverage') && root.flag('accounts') && !!base();
  const suggestOn = () => aiOn() && root.flag('aiTopics');
  const practiceOn = () => aiOn() && root.flag('aiPractice');
  const base = () => String((root.STUDYHALL_CONFIG || {}).videoApi || '').replace(/\/+$/, '');
  const acct = () => root.StudyHallAccounts;
  const day = t => new Date(t).toLocaleDateString(undefined, { month: 'long', day: 'numeric' });
  const SENT = goal => '<p class="small">Premium sends the text of your files' + (goal ? ', your goal and how you like to study' : '') + ' to StudyMeadow’s server and to Anthropic, whose AI reads it. Leave out anything private. <a href="privacy.html" target="_blank" rel="noopener">Privacy policy</a></p>';
  const COUNTS = goal => '<p class="small">One plan is used each time Premium finds topics in your files, even if you do not build the plan.' + (goal ? ' Reading again with a changed goal uses another one.' : '') + '</p>';
  const SORRY = '<p>The free reader can miss topics or pick the wrong ones. We’re sorry about that, and we’re working to improve it. Please check the list before you build your plan.</p>';

  async function call(path, body) {
    const token = await acct().token();
    const r = await fetch(base() + path, { method: body ? 'POST' : 'GET', headers: Object.assign({ Authorization: 'Bearer ' + token }, body ? { 'Content-Type': 'application/json' } : {}), body: body ? JSON.stringify(body) : undefined });
    const j = await r.json().catch(() => ({ error: 'upstream' })); if (!r.ok || j.error) { const e = new Error(j.error || 'upstream'); e.info = j; throw e; } return j;
  }
  /* The same steps for a written request without files. */
  const WISH = {
    sent: '<p class="small">Premium sends what you wrote, your class name if you entered one, and a list of StudyMeadow’s own topic names to StudyMeadow’s server and to Anthropic, whose AI picks the topics. Leave out anything private. <a href="privacy.html" target="_blank" rel="noopener">Privacy policy</a></p>',
    counts: '<p class="small">One plan is used each time Premium suggests topics, even if you do not build the plan. Asking again with changed words uses another one.</p>',
    why: {
      no_topics: () => 'Premium could not find topics for this. Name the subject or skill you want to learn, such as “the first 2 weeks of macroeconomics”. This did not use up a plan.',
      too_many_failed: () => 'Premium could not find topics many times this month, so it is paused for your account until next month.',
      too_long: () => 'This is too long for Premium. Shorten it and try again. This did not use up a plan.',
      in_progress: () => 'Premium is still working on this. Wait a minute, then try again.'
    }
  };
  const flat = s => String(s).normalize('NFKC').replace(/[|\s]+/g, ' ').toLowerCase().trim();
  /* The text the app read, with long paragraphs whole. Anything left out sets cut, so the student is told. The Worker takes at most 20 sources. */
  function pack(sources, extra = '') {
    const enc = new TextEncoder(), size = t => Math.max(enc.encode(t).length, enc.encode(t.normalize('NFKC')).length); let left = MAX_BYTES - (extra ? size(extra) + 100 : 0), cut = false; const out = [];
    for (const s of sources) {
      const lines = [];
      for (const l of s.lines) { if (l.row === null) continue; let t = l.row || (l.h ? '# ' : '') + (l.full || l.t); // row: a table row put back together (intake-ui.js)
       
        let n = size(t) + 1; if (n > left - 60) { cut = true; if (left < 400) break; let lo = 0, hi = t.length; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (size(t.slice(0, mid)) + 1 <= left - 60) lo = mid; else hi = mid - 1; } t = t.slice(0, lo); n = size(t) + 1; left -= n; lines.push(t); break; } left -= n; lines.push(t); }
      left -= 60; if (lines.length) out.push({ name: s.name, text: lines.join('\n') });
    }
    const texts = out.map(s => s.text), send = texts.slice(0, 19); if (texts.length > 19) send.push(texts.slice(19).join('\n'));
    return { sources: out, send, cut };
  }

  /* ---- One dialog, redrawn per step. Escape presses #cbNo (see app.js). ---- */
  let closeNow = null;
  function dialog(title, html, buttons) {
    const box = document.getElementById('confirmBox'), back = box.classList.contains('show') ? dialog.back : document.activeElement; dialog.back = back;
    box.innerHTML = '<div class="cb pm" role="dialog" aria-modal="true" aria-labelledby="pmT" aria-describedby="pmB"><h2 id="pmT" tabindex="-1">' + E(title) + '</h2><div id="pmB">' + html + '</div><div class="pm-btns">' + buttons.map((b, i) => '<button type="button" ' + (b.back ? 'id="cbNo" ' : '') + 'class="' + (i || b.back ? 'btn-ghost' : 'btn') + '" data-pm="' + i + '">' + E(b.label) + '</button>').join('') + '</div></div>';
    box.classList.add('show');
    closeNow = () => { box.classList.remove('show'); box.innerHTML = ''; closeNow = null; if (back && back.isConnected) back.focus(); };
    buttons.forEach((b, i) => box.querySelector('[data-pm="' + i + '"]').addEventListener('click', () => { if (b.keep) return b.go(); closeNow(); if (b.go) b.go(); }));
    box.firstChild.addEventListener('keydown', e => { if (e.key !== 'Tab') return; const f = [...box.querySelectorAll('button,a[href]')], a = document.activeElement; if (e.shiftKey && (a === f[0] || a.id === 'pmT')) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && a === f[f.length - 1]) { e.preventDefault(); f[0].focus(); } });
    document.getElementById('pmT').focus();
  }

  const WHY = {
    limit: i => 'You have used all ' + i.limit + ' Premium plans for this period.' + (i.resets < i.until ? ' You get ' + i.limit + ' more on ' + day(i.resets) + '.' : ''),
    too_many: () => 'Too many tries today. Try Premium again tomorrow.',
    too_many_failed: () => 'Premium could not read your files many times this month, so it is paused for your account until next month.',
    member_cap: i => 'Premium has reached its reading limit for your account this month.' + (i.resets < i.until ? ' It starts again on ' + day(i.resets) + '.' : '') + ' This did not use up a plan.',
    repeat_reserved: () => 'Premium could not repeat this read for free, because that could use up plans you have not used yet. If you have plans left, you can try again and it will use one.',
    budget: () => 'Premium is paused right now. This did not use up a plan.',
    off: () => 'Premium is paused right now. This did not use up a plan.',
    too_long: () => 'These files are too long for Premium. Remove some and try again. This did not use up a plan.',
    no_topics: () => 'Premium found no topics in this material. This did not use up a plan.',
    trial_used: () => 'This account has already used its free trial.',
    in_progress: () => 'Premium is still reading these files. Wait a minute, then try again.'
  };
  const why = (e, wish) => ((wish && WISH.why[e.message]) || WHY[e.message] || (() => 'Premium could not ' + (wish ? 'do' : 'read') + ' this right now. Check your connection, or try again in a minute.'))(e.info || {});

  /* Another tab signed this account out or switched it. Its answers must not be shown here. */
  const moved = () => dialog('Your account changed', '<p>You signed out or switched accounts in another tab. Reload this page to continue.</p>', [{ label: 'Close', back: true }]);

  /* Asks before files are read. Returns false when there is nothing to ask. next({ai:null}) = free reader, next({ai:[...]}) = Premium answer.
     wish = {kind, names, asked, own}: no files, the goal is a request for topics. kind = the subject area, from the request or else the class. asked = the student pressed the button; own = there are typed topics to go on with instead. */
  function gate({ draft, sources, course, goal = '', prefs = '', apart, beforeRead, next, wish }) {
    if (!aiOn() && !root.flag('detectorNotice')) return false;
    const uid = acct().accountId(), mine = () => !!uid && uid === acct().accountId();
    goal = goal.trim(); if (!goal) prefs = '';
    const sent = pack(sources, goal && goal + ' '.repeat(200)), key = JSON.stringify([course || '', sent.sources, uid || '', ...(goal ? [goal] : []), ...(wish ? ['wish', wish.kind || ''] : [])]); let memo = seen.get(draft);
    /* Paid suggestions stay with the draft (intake-ui.js saves it), so a reload, Back or going back to earlier words never asks for them twice. */
    const had = wish && ((draft.wishes || []).find(w => w.key === key) || (!apart && lastWish(key))); /* apart: the student must first hear that a separate plan is made */ if (had && !(draft.wishes || []).includes(had)) draft.wishes = [...(draft.wishes || []), had].slice(-5);
    if (had) { next({ ai: had.topics, order: '', goal: null, cut: false, wish: had.wish }); return true; }
    if (!memo || memo.key !== key) seen.set(draft, memo = { key, id: crypto.randomUUID ? crypto.randomUUID() : 'r' + Date.now() + Math.random().toString(36).slice(2) });
    if (memo.topics) { next({ ai: memo.topics, order: memo.order, goal: memo.goal, cut: sent.cut, wish: memo.wish }); return true; }
    if (memo.free && !(wish && (wish.asked || !wish.own))) return false;
    const free = { label: wish ? 'Use only my topics' : 'Use the free reader', go: () => { memo.free = true; next({ ai: null }); } }, back = { label: 'Go back', back: true };
    const ways = wish && !wish.own ? [back] : [free, back], FREE = wish && !wish.own ? '<p class="small">Or go back and type your own topics. That is free.</p>' : '', sentNote = wish ? WISH.sent : SENT(goal), countNote = wish ? WISH.counts : COUNTS(goal);
    if (!aiOn()) { dialog('Please check your topics', SORRY, [{ ...free, label: 'Continue' }, back]); return true; }

    const APART = apart ? '<p>Premium will make a separate plan called “' + E(apart.to) + '”. “' + E(apart.from) + '” stays as it is. Changes you have not saved there are not kept.</p>' : '';
    const failed = e => dialog('Premium could not finish', '<p>' + E(why(e, wish)) + '</p>' + FREE, ways);
    let live = 0;
    const read = trial => {
      closeNow();
      if (beforeRead && beforeRead(() => sendRead(trial))) return;
      sendRead(trial);
    };
    const sendRead = async trial => {
      if (!mine()) return moved();
      const me = ++live; dialog(wish ? 'Choosing topics…' : 'Reading your files…', '<p role="status">This can take up to half a minute.</p>', [{ label: 'Go back', back: true, go: () => { live++; } }]);
      try {
        if (trial) await call('/ai/trial', {});
        if (!mine()) throw Error('moved');
        if (me !== live) return; // Go back while the trial was starting: nothing is sent and no plan is used
        if (memo.prefs == null) memo.prefs = prefs; // as first sent: a retry repeats the same request, and changing them later is no reason to pay for another read
        const r = await call('/ai/plan', wish ? { requestId: memo.id, consent: true, suggest: true, course: course || '', goal, names: memo.names || (memo.names = wish.names) } : { requestId: memo.id, consent: true, course: course || '', ...(goal ? { goal, prefs: memo.prefs } : {}), sources: sent.send.map(text => ({ text })) });
        if (!mine()) throw Error('moved');
        if (wish) { memo.topics = r.topics.map(t => ({ name: t.name, unit: t.unit || '', status: 'included', quote: '', src: '' })); memo.wish = { title: r.title || '', about: r.about || '' }; memo.goal = null; memo.order = ''; draft.wishes = [...(draft.wishes || []), { key, topics: memo.topics, wish: memo.wish }].slice(-5); try { sessionStorage.setItem(LAST, JSON.stringify(draft.wishes[draft.wishes.length - 1])); } catch (e) { /* storage blocked: it stays in memory */ } }
        else {
        const texts = sent.sources.map(s => flat(s.text)), from = q => (sent.sources[Math.max(0, texts.findIndex(x => x.includes(flat(q))))] || sent.sources[0]).name;
        memo.topics = r.topics.map(t => ({ name: t.name, status: t.status, quote: t.quote, unit: t.unit || '', src: from(t.quote), ...(goal && r.goal ? { wanted: t.wanted !== false } : {}) })); memo.goal = (goal && r.goal) || null; memo.order = r.order || ''; }
        if (me !== live) return; closeNow(); next({ ai: memo.topics, order: memo.order, goal: memo.goal, cut: sent.cut, wish: memo.wish });
        if (r.usage && r.usage.limit) root.toast(r.usage.remaining + ' of ' + r.usage.limit + ' Premium plans left.');
      } catch (e) { if (e.message === 'conflict' || e.message === 'repeat_reserved') memo.id = 'r' + Date.now() + Math.random().toString(36).slice(2); if (me === live) { if (mine()) failed(e); else moved(); } }
    };
    const offer = canStart => dialog(wish ? 'Let Premium pick the topics?' : 'Want more accurate topics?', (wish ? '<p><b>Premium uses AI to turn what you wrote into a list of topics.</b> You check the list before anything is planned. Try' : SORRY + '<p><b>Premium reads your files with AI and gives better results.</b> Try') + ' 3 plans free for 7 days. No card needed. The trial ends automatically.' + (root.flag('billing') ? ' A separate subscription costs $4.99 USD per month plus applicable tax for up to 20 plans.' : '') + '</p>' + (canStart ? countNote + APART + sentNote : '') + FREE,
      [canStart ? { label: 'Start my free trial', keep: true, go: () => read(true) } : { label: 'Get 7 days free', keep: true, go: needAccount }, ...ways]);
    const needAccount = () => dialog('Premium needs an account', '<p>Create an account or sign in from Settings, and confirm your email. Accounts are for ages 18 and up.</p><p>Then start your plan again.' + (wish ? ' Your request will be filled in for you. Anything else you typed has to be added again.' : ' You will need to add your files again too.') + '</p>' + FREE, [{ label: 'Open Settings', go: () => { if (wish) keepAsk(goal); root.go('settings'); } }, ...ways]);
    if (!acct().active()) { offer(false); return true; }
    if (!acct().verified()) { needAccount(); return true; }
    const me = ++live; dialog('Checking your account…', '<p role="status">One moment.</p>', [...ways.filter(b => b !== back), { label: 'Go back', back: true, go: () => { live++; } }]);
    call('/ai/status').then(s => {
      if (me !== live || !closeNow) return;
      if (!mine()) return moved();
      if (s.tier === 'free') return s.trialAvailable ? offer(true) : dialog(wish ? 'Premium is unavailable' : 'Please check your topics', (wish ? '<p>Your account has no Premium right now.' : SORRY + '<p>Premium is unavailable.') + (root.flag('billing') ? ' Check Settings for your options.' : '') + '</p>' + FREE, ways);
      if (s.remaining === 0) { const short = s.short || { why: 'limit' }; return failed(Object.assign(new Error(short.why), { info: { ...s, ...short } })); } // short: plans are left, but the money for them is not
      dialog(wish ? 'Let Premium pick the topics?' : 'Read these files with Premium?', (wish ? '<p>From what you wrote: “' + E(goal) + '”</p>' : '') + '<p>' + (s.limit ? 'You have <b>' + s.remaining + ' of ' + s.limit + '</b> Premium plans left.' : 'Developer account: no plan limit.') + '</p>' + (s.limit ? countNote : '') + APART + sentNote, [{ label: wish ? 'Suggest topics' : 'Read with Premium', keep: true, go: () => read(false) }, ...ways]);
    }, e => { if (me === live && closeNow) { if (mine()) failed(e); else moved(); } });
    return true;
  }
  /* AI practice for one topic (flag aiPractice). Asks first, sends the topic, and gives the checked questions to done(). */
  const DRILL = {
    sent: '<p class="small">Premium sends the topic, its unit, your class name if you entered one, the difficulty, and any AI questions you already have for it to StudyMeadow’s server and to Anthropic, whose AI writes the questions. Your answers are not sent. <a href="privacy.html" target="_blank" rel="noopener">Privacy policy</a></p>',
    label: '<p>AI can make mistakes. A second AI pass solves every question again, and only questions with the same answer both times are kept.</p>',
    why: {
      no_practice: () => 'Premium could not make reliable practice for this topic, so it shows none. This did not use up anything.',
      limit: i => 'You have used the ' + i.limit + ' practice sets of your free trial. Your plans still work.',
      member_cap: i => 'You have reached the practice limit for now.' + (i.resets < i.until ? ' It starts again on ' + day(i.resets) + '.' : '') + ' Practice you already have still works, and so do your plans.',
      too_many: () => 'That is a lot of practice for one day. Try again tomorrow.',
      too_many_failed: () => 'Premium could not make practice many times this month, so it is paused for your account until next month. Your plans still work.',
      budget: () => 'AI practice is paused right now. Your plans still work.', off: () => 'AI practice is paused right now. Your plans still work.',
      in_progress: () => 'Premium is still writing the questions you asked for. Wait a minute, then try again.',
      premium_required: () => 'AI practice is part of Premium, and your account has no Premium right now.'
    }
  };
  let drillRun = 0, writing = 0; // one set at a time: a second one could push out the first, which is paid for
  function practice({ topic, course, unit, level, avoid, again, done }) {
    if (!practiceOn()) return;
    const uid = acct().accountId(), mine = () => !!uid && uid === acct().accountId(), back = { label: 'Go back', back: true, go: () => { drillRun++; } }, title = again ? 'Write new questions with AI?' : 'Write practice with AI?';
    /* A new id for every set. If the answer is lost on the way, asking again writes and counts a new set: the server keeps no questions, so there is none to send again. */
    const body = { requestId: crypto.randomUUID ? crypto.randomUUID() : 'r' + Date.now() + Math.random().toString(36).slice(2), consent: true, topic: String(topic).slice(0, 120), course: String(course).slice(0, 80), unit: String(unit).slice(0, 60), level, avoid: avoid.slice(0, 24).map(q => q.slice(0, 160)) };
    if (writing) return dialog('One moment', '<p>' + E(DRILL.why.in_progress()) + '</p>', [{ label: 'Close', back: true }]);
    const failed = e => dialog('No new questions', '<p>' + E((DRILL.why[e.message] || (() => 'Premium could not do this right now. Check your connection, or try again in a minute.'))(e.info || {})) + '</p>', [{ label: 'Close', back: true }]);
    const send = async trial => {
      if (!mine()) return moved(); const me = ++drillRun; writing++;
      dialog('Writing and checking questions…', '<p role="status">This can take up to a minute.</p>', [back]);
      try { if (trial) await call('/ai/trial', {}); if (!mine()) throw Error('moved'); if (me !== drillRun) return; /* Go back while the trial was starting: nothing is sent and no set is used */ const r = await call('/ai/practice', body); if (!mine()) { if (me === drillRun) moved(); return; } if (me === drillRun) closeNow(); done(r.questions, me !== drillRun); /* after Go back the set is paid for, so it is kept */ if (r.usage && r.usage.limit) root.toast(r.usage.remaining + ' of ' + r.usage.limit + ' trial practice sets left.'); }
      catch (e) { if (me === drillRun) { if (mine()) failed(e); else moved(); } } finally { writing--; }
    };
    const about = '<p>For <b>' + E(topic) + '</b>, up to 8 questions.' + (again ? ' They replace the ones you have now, and your marks on those in every part of this topic.' : '') + '</p>';
    const needAccount = () => dialog('Premium needs an account', '<p>Create an account or sign in from Settings, and confirm your email. Accounts are for ages 18 and up.</p>', [{ label: 'Open Settings', go: () => root.go('settings') }, back]);
    if (!acct().active() || !acct().verified()) return needAccount();
    const me = ++drillRun; dialog('Checking your account…', '<p role="status">One moment.</p>', [back]);
    call('/ai/status').then(s => {
      if (me !== drillRun || !closeNow) return; if (!mine()) return moved();
      if (s.tier === 'free') return s.trialAvailable ? dialog('Try AI practice free', about + '<p>Premium is free for 7 days, with 3 plans and 3 practice sets. No card needed. The trial ends automatically.</p>' + DRILL.label + DRILL.sent, [{ label: 'Start my free trial', keep: true, go: () => send(true) }, back]) : failed(Object.assign(new Error('premium_required'), { info: s }));
      dialog(title, about + DRILL.label + (s.tier === 'trial' ? '<p class="small">Your trial has 3 practice sets.</p>' : '') + DRILL.sent, [{ label: 'Write questions', keep: true, go: () => send(false) }, back]);
    }, e => { if (me === drillRun && closeNow) { if (mine()) failed(e); else moved(); } });
  }
  /* The last paid answer of this tab. An answer that comes after Go back opens no review, so a reload would lose it. The key holds the account, so nobody else gets it. */
  const LAST = 'studyHallDemo_lastask';
  const lastWish = key => { try { const w = JSON.parse(sessionStorage.getItem(LAST) || 'null'); return w && w.key === key && Array.isArray(w.topics) ? w : null; } catch (e) { return null; } };
  /* A request written before signing in waits for the next new plan in this tab, once. */
  const ASK = 'studyHallDemo_ask';
  const keepAsk = goal => { try { sessionStorage.setItem(ASK, JSON.stringify({ goal, uid: acct().accountId() || '' })); } catch (e) { /* storage blocked: the request has to be written again */ } };
  const takeAsk = () => { try { const t = suggestOn() && sessionStorage.getItem(ASK); if (!t) return ''; sessionStorage.removeItem(ASK); const o = JSON.parse(t); return !o.uid || o.uid === acct().accountId() ? String(o.goal || '') : ''; /* written in an account: only for that account */ } catch (e) { return ''; } };
  /* This draft already has suggested topics, so a new review asks for them again instead of dropping them. */
  const suggested = draft => !!(draft.wishes || []).length;
  const filesNote = () => aiOn() ? 'Files stay on this device unless you choose Premium.' : 'Files stay on this device.';
  const returning = () => ['return', 'cancelled', 'card'].includes(new URLSearchParams(location.search).get('premium'));
  function settings() {
    if (!acct().active() || !base()) return '';
    return '<section class="card mt"><h2>Premium</h2><p>' +
      (returning() ? 'Back from Stripe? Check your current status below.' : 'Check your plan allowance or manage billing.') +
      '</p><button type="button" class="btn" id="pmBilling">Premium and billing</button></section>';
  }
  document.addEventListener('click', e => {
    if (e.target.id !== 'pmBilling' || !root.flag('billing') || !acct().active()) return;
    const uid = acct().accountId();
    const back = { label: 'Close', back: true };
    if (!acct().verified()) return dialog('Verify your email', '<p>Confirm your email before managing Premium.</p>', [back]);
    async function load(action) {
      if (!uid || uid !== acct().accountId()) return moved();
      dialog('Checking Premium', '<p>Please wait...</p>', [back]);
      const pending = closeNow;
      const current = () => { if (pending !== closeNow) return false; if (uid === acct().accountId()) return true; moved(); return false; };
      try {
        const trial = action === 'trial';
        const s = await call(trial ? '/ai/trial' : '/premium/' + action, action === 'status' ? undefined : {});
        if (!current()) return;
        if (action === 'checkout' || action === 'card') {
          const url = new URL(s.url);
          if (url.origin !== (action === 'card' ? 'https://billing.stripe.com' : 'https://checkout.stripe.com')) throw Error();
          closeNow();
          return root.location.assign(url.href);
        }
        const buttons = [];
        const add = (label, op) => buttons.push({ label, keep: true, go: () => load(op) });
        let html = '';
        if (s.processing) html += '<p>Payment is processing. Check again shortly.</p>';
        const lapsed = s.state === 'member' && s.renews && s.canManage === false; // Stripe gave up on the renewal, the extra days are still running
        if (lapsed) html += '<p>Your renewal payment did not go through, so your subscription ended.' + (s.canBuy ? ' Subscribe again to keep Premium.' : '') + '</p>';
        else if (s.failed) html += '<p>A payment failed. Check your payment method in Stripe.</p>';
        if (trial || s.state === 'trial' || s.state === 'member') {
          html += '<p>' + (s.state === 'member' ? (s.renews && !lapsed ? 'Renewal is on.' : 'Renewal is off.') : 'Free trial.') +
            ' ' + E(s.remaining) + ' of ' + E(s.limit) + ' plans left until ' + E(day(s.graceUntil && Date.now() >= s.until ? s.graceUntil : s.until)) + '.</p>';
        } else if (!s.processing) html += '<p>' + (s.state === 'extra' ? 'Your trial ended. Existing plans remain available.' : s.state === 'ended' ? 'Premium has ended.' : s.state === 'developer' ? 'Developer account.' : 'No active subscription.') + '</p>';
        if (s.canManage || (s.canManage == null && (s.state === 'member' || s.failed))) {
          html += '<p>Manage invoices or cancel at the end of the paid period. To change cards, select your subscription, change the payment method and save it.</p>';
          add('Manage subscription', 'card');
        }
        if (aiOn() && s.trialAvailable) {
          html += '<p>3 plans in 7 days. No card or automatic charge.</p>';
          add('Start free trial', 'trial');
        }
        if (aiOn() && s.canBuy && s.canManage === false) {
          html += '<p>Subscribe now for up to 20 plans per month. $4.99 USD plus applicable tax, charged today and monthly until canceled. Buying ends any trial.</p>';
          add('Continue to Stripe', 'checkout');
        }
        add('Refresh status', 'refresh');
        dialog('StudyMeadow Premium', html + '<p><a href="terms.html" target="_blank" rel="noopener">Terms of Service</a> &middot; <a href="privacy.html" target="_blank" rel="noopener">Privacy</a></p>', [...buttons, back]);
      } catch (err) {
        if (!current()) return;
        if (action === 'refresh' && err.message === 'too_many') return load('status');
        const reasons = new Map([
          ['too_many', 'Daily request limit reached. Try tomorrow or contact support for cancellation.'],
          ['trial_used', 'This account already used its free trial.'],
          ['sales_paused', 'Nobody new can start Premium right now. Nothing was charged. Please try again later.'],
          ['buy_later', 'You can subscribe again next month. Nothing was charged.'],
          ['ended', 'There is no active subscription to manage.'],
          ['sign_in', 'Please sign in again.'],
          ['processing', 'Payment is still processing. Check again shortly.'],
          ['keep_premium', 'Your paid period has not ended yet.'],
          ['already_member', 'You already have Premium.']
        ]);
        dialog('Billing unavailable', '<p>' + (reasons.get(err.message) || 'We could not confirm your billing details. Check your status before trying again.') +
          (reasons.has(err.message) ? '' : '</p><p>To cancel or change your card right now, <a href="' + PORTAL + '" target="_blank" rel="noopener">sign in on Stripe’s billing page</a> with the email you paid with.') +
          '</p><p><a href="mailto:studymeadow.helpdesk@gmail.com">Contact support</a></p>',
          [{ label: 'Check status', keep: true, go: () => load('status') }, back]);
      }
    }
    const refresh = returning();
    if (refresh) {
      const url = new URL(location.href);
      url.searchParams.delete('premium');
      history.replaceState(history.state, '', url);
    }
    load(refresh ? 'refresh' : 'status');
  });

  root.StudyHallPremium = { settings, returning, gate, practice, practiceOn, suggestOn, suggested, takeAsk, filesNote, pack };
})(window);
