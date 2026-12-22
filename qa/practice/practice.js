// Practice payments, for the test server only. It calls the same /premium/ routes the app will use.
// Refresh uses POST /premium/refresh, not GET /premium/status: a browser sends no Origin on a same-site GET, and the server insists on one.
(function () {
  'use strict';
  var KEY = 'practiceSession', $ = function (id) { return document.getElementById(id); }, session = null;
  var cfg = JSON.parse(document.querySelector('meta[name="studyhall-firebase"]').content);
  var NAMES = { state: 'Premium', canBuy: 'Can buy', renews: 'Renews', until: 'Paid until', graceUntil: 'Extra days until', failed: 'Last charge failed', processing: 'Payment processing', limit: 'Plans a month', used: 'Plans used', trialAvailable: 'Trial available', plansOpen: 'Premium plans open' };
  var ERRORS = { sign_in: 'Your sign-in ran out. Sign in again.', verify_email: 'Confirm your email address in StudyMeadow first.', already_member: 'You already have Premium, and it renews.', keep_premium: 'You already have Premium until the paid date. Use Keep Premium.', processing: 'A payment is still processing. Press Refresh in a minute.', ended: 'There is no subscription to change.', buy_later: 'You have used this month\u2019s Premium reading limit. You can buy again when a new calendar month starts, counted in UTC time.', sales_paused: 'Buying is off or paused on the test server.', too_many: 'Too many tries today.', upstream: 'Stripe refused or did not answer. Look in Stripe under Developers, Logs.', origin: 'The server does not accept this address.' };
  var AUTH = { INVALID_LOGIN_CREDENTIALS: 'Wrong email or password.', INVALID_PASSWORD: 'Wrong email or password.', EMAIL_NOT_FOUND: 'Wrong email or password.' };
  function say(t) { $('msg').textContent = t; }
  function busy(on) { document.querySelectorAll('button').forEach(function (b) { b.disabled = on; }); }
  function show() { $('signIn').hidden = !!session; $('tools').hidden = !session; $('who').textContent = session ? session.email : ''; }
  function leave(text) { session = null; sessionStorage.removeItem(KEY); $('facts').textContent = ''; show(); say(text); }
  function word(k, v) { return /ntil$/.test(k) ? (v ? new Date(v).toLocaleString() : 'none') : v === true ? 'yes' : v === false ? 'no' : String(v); }
  function facts(s) { var d = $('facts'); d.textContent = ''; Object.keys(NAMES).forEach(function (k) { if (!(k in s)) return; var a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = NAMES[k]; b.textContent = word(k, s[k]); d.append(a, b); }); }
  function stripePage(u) { try { var x = new URL(u); return x.protocol === 'https:' && (x.hostname === 'stripe.com' || x.hostname.endsWith('.stripe.com')); } catch (e) { return false; } }
  async function go(name, done) {
    busy(true); say('Working...');
    try {
      var r = await fetch('/premium/' + name, { method: 'POST', headers: { Authorization: 'Bearer ' + session.idToken } }), j = await r.json();
      if (r.status === 401) return leave(ERRORS.sign_in);
      if (j.error) return say((ERRORS[j.error] || 'The server said no.') + ' (' + j.error + ')');
      if (j.url) { if (!stripePage(j.url)) return say('The server sent an address that is not Stripe.'); location.assign(j.url); return; }
      if (j.nothing) return say('There is no subscription to cancel.');
      facts(j); say(done || 'Done at ' + new Date().toLocaleTimeString() + '.');
    } catch (e) { say('The test server did not answer. Try again.'); } finally { busy(false); }
  }
  $('signIn').addEventListener('submit', async function (e) {
    e.preventDefault(); busy(true); say('Signing in...'); var email = $('email').value.trim(), j;
    try {
      var r = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=' + encodeURIComponent(cfg.apiKey), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: email, password: $('pw').value, returnSecureToken: true }) });
      j = await r.json(); $('pw').value = '';
      if (!r.ok) { var m = (j.error && j.error.message) || 'HTTP ' + r.status; say(AUTH[m] || (/referer|blocked|permission denied/i.test(m) ? 'Google does not allow sign-in from this address yet. Add it to the key\'s allowed list, then wait a few minutes.' : 'Sign-in failed: ' + m)); return; }
      session = { email: email, idToken: j.idToken }; sessionStorage.setItem(KEY, JSON.stringify(session)); show();
    } catch (x) { say('Could not reach Google. Try again.'); return; } finally { busy(false); }
    go('refresh');
  });
  $('buttons').addEventListener('click', function (e) { var b = e.target.closest('[data-go]'); if (b) go(b.dataset.go); });
  $('signOut').addEventListener('click', function () { leave('Signed out.'); });
  var back = new URLSearchParams(location.search).get('premium'); if (back) history.replaceState(null, '', location.pathname);
  try { session = JSON.parse(sessionStorage.getItem(KEY)); } catch (e) { session = null; }
  show(); if (session) go('refresh', { 'return': 'Back from Stripe after paying.', cancelled: 'You left the payment page without paying.', card: 'Back from the card page.' }[back]);
})();
