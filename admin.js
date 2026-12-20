/* Developer dashboard (read-only). The Worker decides who is the owner (ADMIN_UIDS secret); this page holds no data and no secrets.
   The sign-in token stays in memory, so closing or reloading the page signs out. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id), meta = n => document.querySelector('meta[name="' + n + '"]').content;
  const fb = JSON.parse(meta('studyhall-firebase')), api = meta('studyhall-video-api');
  const E = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const usd = n => '$' + (n / 1e6).toFixed(n < 1e6 ? 4 : 2), num = n => Number(n || 0).toLocaleString('en-US');
  const LINKS = [['Accounts and sign-ups (Firebase)', 'https://console.firebase.google.com/project/' + encodeURIComponent(fb.projectId) + '/authentication/users'], ['AI spending and credits (Claude Console)', 'https://platform.claude.com/'], ['Worker usage (Cloudflare)', 'https://dash.cloudflare.com/'], ['Payments and refunds (Stripe)', 'https://dashboard.stripe.com/']];
  let token = '';
  const say = m => { $('msg').textContent = m; };
  function show(s) {
    const key = new Date(s.now).toISOString().slice(0, 7), m = s.months[key] || { spent: 0, held: 0, calls: 0, plans: 0, failed: 0, trials: 0 };
    const tile = (t, v) => '<div><dt>' + E(t) + '</dt><dd>' + E(v) + '</dd></div>';
    const warn = s.level === 'soon' || s.level === 'now' ? '<section class="warn" role="status"><h1>Add AI money ' + E(s.level) + '</h1><p>' + E(s.reason) + '</p><p><b>Suggested: $' + num(s.suggestUsd) + ' a month</b></p><p>To add money: raise the monthly amount, and make sure the Anthropic account has that much credit.</p></section>' : '';
    const look = (s.problems || []).length ? '<section class="warn"><h2>Needs a look</h2><ul>' + s.problems.map(x => '<li>' + E(x) + '</li>').join('') + '</ul></section>' : '';
    const pay = 'inGrace' in s, day = t => t ? new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'None yet'; // an older Worker does not send payment figures
    $('dash').innerHTML = warn + look + '<h1>This month</h1><dl>' + tile('Premium reader', s.aiOn ? 'On' : 'Off') + tile('AI spending', usd(m.spent)) + tile('Monthly cap', usd(s.budget)) + tile('Study plans read', num(m.plans)) + tile('Failed reads', num(m.failed)) + tile('Trials started', num(m.trials)) + (pay ? tile('New purchases', s.sales ? 'On' : 'Off') : '') + '</dl>'
      + (m.held ? '<p class="soft">' + usd(m.held) + ' more is set aside for reads that are running or never reported back.</p>' : '')
      + '<h2>Members</h2><dl>' + tile('On trial now', num(s.activeTrials)) + tile('Paying members now', num(s.activePremium)) + (pay ? tile('In the 7 extra days', num(s.inGrace)) + tile('Cancelled, still paid', num(s.cancelled)) + tile('Last Stripe notice', day(s.lastNotice)) : '') + tile('Trials ever', num(s.trialsEver)) + tile('Plans per member', s.limit + ' a month') + (s.memberCap ? tile('AI spending limit per member', usd(s.memberCap).replace(/00$/, '') + ' a month') : '') + '</dl>'
      + '<h2>By month</h2><div class="scroll" tabindex="0" role="region" aria-label="Figures by month"><table><thead><tr><th scope="col">Month</th><th scope="col">Plans</th><th scope="col">Failed</th><th scope="col">Trials</th><th scope="col">Spending</th></tr></thead><tbody>'
      + (Object.keys(s.months).sort().reverse().map(k => '<tr><td>' + E(k) + '</td><td>' + num(s.months[k].plans) + '</td><td>' + num(s.months[k].failed) + '</td><td>' + num(s.months[k].trials) + '</td><td>' + usd(s.months[k].spent) + '</td></tr>').join('') || '<tr><td colspan="5">Nothing yet.</td></tr>') + '</tbody></table></div>'
      + '<h2>Other dashboards</h2><ul>' + LINKS.map(l => '<li><a href="' + E(l[1]) + '" target="_blank" rel="noopener noreferrer">' + E(l[0]) + '</a></li>').join('') + '</ul><p><button type="button" id="again">Refresh</button></p>';
    $('again').addEventListener('click', load); $('login').hidden = true; $('dash').hidden = false; $('out').hidden = false;
  }
  function signOut(m) { token = ''; $('dash').hidden = true; $('dash').textContent = ''; $('out').hidden = true; $('login').hidden = false; say(m || ''); }
  async function load() {
    say('Loading…');
    try {
      const r = await fetch(api + '/admin/stats', { headers: { Authorization: 'Bearer ' + token } }), j = await r.json();
      if (r.status === 403) return signOut('This account is not the owner account.');
      if (r.status === 401) return signOut('Please sign in again.');
      if (!r.ok) throw new Error('http'); show(j); say('');
    } catch (e) { if ($('dash').hidden) signOut('The dashboard service could not be reached.'); else say('Could not refresh. These are the last figures.'); }
  }
  $('login').addEventListener('submit', async e => {
    e.preventDefault(); const pw = $('pw').value; $('pw').value = ''; say('Signing in…');
    try {
      const r = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=' + encodeURIComponent(fb.apiKey), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: $('email').value.trim(), password: pw, returnSecureToken: true }) });
      const j = await r.json(); if (!r.ok) { const m = (j.error || {}).message || ''; return say(/TOO_MANY/.test(m) ? 'Too many tries. Wait a few minutes.' : /PASSWORD|CREDENTIALS|EMAIL/.test(m) ? 'Wrong email or password.' : 'Google did not accept sign-in from this page. Open it on studymeadow.app.'); } token = j.idToken; await load();
    } catch (err) { say('Could not sign in. Check your connection.'); }
  });
  $('out').addEventListener('click', () => signOut('Signed out.'));
})();
