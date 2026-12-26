/* StudyMeadow profile menu and sign-in screens (flag `profileMenu`, off until Kyle approves screenshots). With the flag off nothing here runs.
   Draws the round button at the top right with its menu (account, themes, sound, backup, settings) and the full-page sign-in and sign-up screens.
   It only draws and forwards: signing in, saving and deleting stay in accounts.js (act, info), and themes in app.js. */
(function (root) {
  'use strict';
  var SOUND_KEY = 'studyHallDemo_sound', h = null, open = false, page = 'main', leaving = false, last = null, unsure = false, title = '';
  var mode = 'in', showPw = false, sentTo = '', newPw = false, sent = false;
  var doc = root.document, $ = function (id) { return doc.getElementById(id); };
  var info = function () { var i = h.acc && h.acc.info(); return i && i.ready ? i : null; }; /* null: accounts are off or not set up */
  var icon = function (d) { return '<svg class="pf-ic" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="' + d + '"/></svg>'; };
  var I = {
    person: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5', theme: 'M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.5-2.2-.6-1.5.3-2.8 2-2.8H18a3 3 0 0 0 3-3c0-5.5-4-10-9-10ZM7.5 11.5h.01M10.5 7.5h.01M15 8h.01',
    sound: 'M4 9.5v5h3.5L12 18.5v-13L7.5 9.5ZM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11', backup: 'M12 4v11m-4-4 4 4 4-4M5 19h14', gear: 'M4 7h8m4 0h4M4 17h4m4 0h8M16 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M12 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
    help: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .8-1 1.7M12 16.7h.01', out: 'M14 4H5v16h9M10 12h10m-3.5-3.5L20 12l-3.5 3.5', on: 'M9 6l6 6-6 6', back: 'M15 6l-6 6 6 6', mail: 'M3 6h18v12H3ZM3 7l9 6.5L21 7'
  };

  /* ===== sound (kept per device, not part of the study plans) ===== */
  var TONES = [['beep', 'Beep'], ['chime', 'Chime'], ['soft', 'Soft']];
  function sound() {
    var s = {}; try { s = JSON.parse(root.localStorage.getItem(SOUND_KEY) || '{}') || {}; } catch (e) {}
    return { on: s.on !== false, vol: typeof s.vol === 'number' && s.vol >= 0 && s.vol <= 100 ? s.vol : 50, tone: TONES.some(function (t) { return t[0] === s.tone; }) ? s.tone : 'beep' };
  }
  function setSound(k, v) { var s = sound(); s[k] = v; try { root.localStorage.setItem(SOUND_KEY, JSON.stringify(s)); } catch (e) {} }
  /* The default (beep at 50) is the sound the timer has always made. */
  function play() {
    var s = sound(); if (!s.on || !s.vol) return;
    try {
      var C = root.AudioContext || root.webkitAudioContext; if (!C) return;
      var c = new C(), peak = 0.08 * s.vol / 50, end = 0, final;
      ({ beep: [[880, 0, 0.4]], chime: [[659, 0, 0.5], [988, 0.18, 0.9]], soft: [[440, 0, 1.1]] })[s.tone].forEach(function (n) {
        var o = c.createOscillator(), g = c.createGain(), t = c.currentTime + n[1]; o.frequency.value = n[0]; g.gain.setValueAtTime(peak, t);
        if (s.tone !== 'beep') g.gain.exponentialRampToValueAtTime(0.0001, t + n[2]);
        o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + n[2]); if (n[1] + n[2] >= end) { end = n[1] + n[2]; final = o; }
      });
      final.onended = function () { c.close(); }; /* only after the last note: an earlier one would cut it off */
    } catch (e) {}
  }

  /* ===== menu ===== */
  /* Something about the account waits for the student. */
  function needs(i) { return !!(i && i.active && !i.busy && (!i.starting || i.ended) && (i.moved || i.choice || i.addGuest || !i.verified || i.ended || i.confirmSignOut || i.deleting)); }
  function status(i) {
    if (i.moved) return 'Your sign-in changed in another tab';
    if (i.removing) return 'Deleting your account';
    if (i.deleting) return 'Saving to your account is paused';
    if (i.confirmSignOut) return 'Your latest changes are not saved yet';
    if (i.choice || i.addGuest) return 'One question about your plans';
    if (i.ended) return 'Sign in again to keep saving';
    if (i.busy || (i.starting && !i.err)) return 'Checking your account';
    if (i.unread || i.starting) return 'Your account could not be reached yet';
    if (!i.verified) return 'Confirm your email to save your plans';
    return i.err ? 'Not saved to your account yet' : 'Plans save to your account';
  }
  function avatar(i) { return i && i.active ? '<span class="pf-av" aria-hidden="true">' + h.esc((i.email || '?').charAt(0).toUpperCase()) + '</span>' : '<span class="pf-av pf-guest" aria-hidden="true">' + icon(I.person) + '</span>'; }
  function row(id, ic, label, value, call, more) { return '<button type="button" class="pf-row" id="' + id + '" onclick="' + call + '"' + (leaving && id === 'pfOut' ? ' disabled' : '') + '>' + icon(ic) + '<span class="pf-l">' + label + '</span>' + (value ? '<span class="pf-v">' + value + '</span>' : '') + (more ? icon(I.on) : '') + '</button>'; }
  function top(title) { return '<div class="pf-top"><button type="button" class="pf-back" id="pfBack" aria-label="Back to the menu" onclick="pfPage(\'main\')">' + icon(I.back) + '</button><b>' + title + '</b></div>'; }
  function mainHTML(i) {
    var th = h.theme(), s = sound(), out = '';
    if (i && i.active) {
      out += '<div class="pf-who">' + avatar(i) + '<div class="pf-id"><b>' + h.esc(i.email) + '</b><span class="pf-st' + (needs(i) || i.err ? ' pf-warn' : '') + '">' + status(i) + '</span></div></div>';
      if (needs(i)) out += '<div class="pf-cta"><button type="button" class="btn" id="pfFix" onclick="pfFix()">' + (i.choice || i.addGuest ? 'Answer the question' : i.ended ? 'Sign in again' : i.unread ? 'Try again' : !i.verified && !i.moved && !i.deleting && !i.confirmSignOut ? 'Confirm email' : 'See what to do') + '</button></div>';
    } else if (i) {
      out += '<div class="pf-who">' + avatar(i) + '<div class="pf-id"><b>You are not signed in</b><span class="pf-st">Your plans are saved in this browser only</span></div></div><div class="pf-cta"><button type="button" class="btn" id="pfUp" onclick="pfAuth(\'up\')">Create account</button><button type="button" class="btn-ghost" id="pfIn" onclick="pfAuth(\'in\')">Sign in</button></div>';
    }
    out += '<div class="pf-list">' + (i && i.active ? row('pfAcct', I.person, 'Account', '', "pfSettings('acctCard')") : '') +
      (th ? row('pfThemes', I.theme, 'Themes', h.esc(th.name), "pfPage('themes')", true) : '') + row('pfSound', I.sound, 'Sound', s.on && s.vol ? s.vol + '%' : 'Off', "pfPage('sound')", true) +
      row('pfBackup', I.backup, 'Back up plans', '', "pfSettings('backup-card')") + row('pfAll', I.gear, 'All settings', '', "pfSettings('')") + '</div>' +
      (i && i.active ? '<div class="pf-list">' + row('pfOut', I.out, leaving ? 'Saving and signing out…' : 'Sign out', '', 'pfOut()') + '</div>' : '') +
      '<div class="pf-foot"><a href="mailto:studymeadow.helpdesk@gmail.com">Get help</a><a href="privacy.html" target="_blank" rel="noopener">Privacy policy</a></div>';
    return out;
  }
  function themesHTML() {
    var t = h.theme();
    return top('Themes') + '<div class="seg pf-seg" role="group" aria-label="Light or dark">' + [['auto', 'Auto'], ['light', 'Light'], ['dark', 'Dark']].map(function (m) { return '<button type="button" id="pfMode-' + m[0] + '" aria-pressed="' + (t.mode === m[0]) + '" onclick="setThemeMode(\'' + m[0] + '\')">' + m[1] + '</button>'; }).join('') + '</div>' +
      '<div class="pf-themes" role="group" aria-label="Color theme">' + t.list.map(function (x) { return '<button type="button" class="pf-th" id="pfTh-' + x[0] + '" aria-pressed="' + (t.id === x[0]) + '" onclick="setTheme(\'' + x[0] + '\')"><span class="thm pf-dot" data-theme="' + x[0] + '" data-tone="' + t.tone + '" aria-hidden="true"><i></i></span><span>' + h.esc(x[1]) + '</span></button>'; }).join('') + '</div>';
  }
  function soundHTML() {
    var s = sound();
    return top('Sound') + '<div class="pf-box"><label class="pf-sw" for="pfOn"><span><b>Timer sound</b><span class="pf-st">Plays when a focus timer or a break ends</span></span><input type="checkbox" role="switch" id="pfOn"' + (s.on ? ' checked' : '') + ' onchange="pfSoundOn()"></label>' +
      '<label class="pf-lab" for="pfVol">Volume <span id="pfVolN">' + s.vol + '%</span></label><input type="range" id="pfVol" min="0" max="100" step="5" value="' + s.vol + '" oninput="pfVol()"' + (s.on ? '' : ' disabled') + '>' +
      '<div class="pf-lab" id="pfToneL">Tone</div><div class="seg pf-seg" role="group" aria-labelledby="pfToneL">' + TONES.map(function (t) { return '<button type="button" id="pfTone-' + t[0] + '" aria-pressed="' + (s.tone === t[0]) + '" onclick="pfTone(\'' + t[0] + '\')"' + (s.on ? '' : ' disabled') + '>' + t[1] + '</button>'; }).join('') + '</div>' +
      '<button type="button" class="btn-ghost pf-wide" id="pfPlay" onclick="pfPlay()"' + (s.on ? '' : ' disabled') + '>Play it</button><div class="pf-st">These choices stay on this device.</div></div>';
  }
  function build(i) {
    var dot = needs(i), name = i && i.active ? 'Profile and settings, signed in as ' + i.email + (dot ? '. ' + status(i) : '') : 'Profile and settings';
    return h.hx('<button type="button" class="pf-btn" id="pfBtn" aria-expanded="' + open + '" aria-controls="pfPanel" aria-label="' + h.esc(name) + '" title="Profile and settings" onclick="pfToggle()">' + avatar(i) + (dot ? '<span class="pf-badge" aria-hidden="true"></span>' : '') + '</button>' +
      '<div class="pf-panel" id="pfPanel" role="dialog" aria-label="Profile and settings"' + (open ? '' : ' hidden') + '>' + (!open ? '' : page === 'themes' && h.theme() ? themesHTML() : page === 'sound' ? soundHTML() : mainHTML(i)) + '</div>');
  }
  /* Draws the button and, when open, the menu. Called after every render; the focus and the scroll place inside the menu are kept. */
  function paint() {
    var bar = doc.querySelector('.topbar-inner'), box = $('profile'), i = info(); if (!bar) return;
    doc.documentElement.classList.add('profile-menu');
    if (!box) { box = doc.createElement('div'); box.id = 'profile'; box.className = 'pf'; bar.appendChild(box); }
    if (last && i && last.active && !i.active) { leaving = unsure = false; page = 'main'; if (h.view() !== 'settings' && h.view() !== 'auth' && i.msg) h.toast(i.msg, 6000); }
    /* Confirmed while the student was elsewhere in the app: say so, but only once nothing is left to answer. */
    if (i && i.active && !i.busy && !i.starting) {
      if (!i.verified && !i.unread) unsure = true;
      else if (i.verified && !i.choice && !i.addGuest && unsure) { unsure = false; if (h.view() !== 'auth' && !i.err) h.toast('Email confirmed. Your plans now save to your account.', 5000); }
    }
    last = i;
    follow();
    /* The button that was pressed is off during the request, which drops the focus: give it back when the answer is an error. */
    if (sent && !(i && i.busy)) { var lost = !doc.activeElement || doc.activeElement === doc.body; sent = false; if (lost && i && i.err && h.view() === 'auth') { var to = $('acctPw') || $('acctNewPw') || $('acctEmail'); if (to) to.focus({ preventScroll: true }); } }
    var html = build(i);
    if (box._html === html) return;
    var f = box.contains(doc.activeElement) && doc.activeElement.id, y = ($('pfPanel') || {}).scrollTop || 0; painting = true; box.innerHTML = box._html = html; $('pfPanel').scrollTop = y; if (f && $(f)) $(f).focus({ preventScroll: true }); painting = false;
  }
  var painting = false;
  /* A new sign-in step is a new page: the focus goes to its heading, so a screen reader reads it. After the last step it goes to the plans. */
  function follow() {
    var el = h.view() === 'auth' && $('auH'), now = el ? el.textContent : ''; if (now === title) return; title = now;
    if (!el) el = $('app');
    if (!open) el.focus({ preventScroll: true });
  }
  function close(focus) { if (!open) return; open = false; page = 'main'; paint(); if (focus && $('pfBtn')) $('pfBtn').focus({ preventScroll: true }); }
  function openAuth(m) { mode = m === 'up' || m === 'reset' ? m : 'in'; showPw = false; sentTo = ''; close(); if (h.acc && !info().active) h.acc.act('dropLink'); h.go('auth'); }
  function settings(place) {
    close(); h.go('settings'); if (!place) return;
    var el = $(place) || doc.querySelector('.' + place), bar = doc.querySelector('.topbar'); if (!el) return;
    root.scrollTo(0, el.getBoundingClientRect().top + root.scrollY - bar.offsetHeight - 16);
    var t = el.querySelector('h2'); if (t) { t.tabIndex = -1; t.focus({ preventScroll: true }); }
  }

  /* ===== sign-in screens: one full page (view 'auth'), drawn from what accounts.js says ===== */
  /* Runs before a page is drawn. A finished sign-in leaves the screens by itself. */
  function route() {
    if (h.view() !== 'auth') return; var i = info();
    if (!i) { h.setView('dashboard'); return; }
    if (i.active) showPw = false;
    newPw = i.active && (newPw || /^Password changed/.test(i.msg)); /* kept: the first save may still run and would replace the message */
    if (i.moved || i.ended || (i.active && i.deleting) || i.removing || i.confirmSignOut) { h.setView('settings'); return; }
    if (i.active && i.verified && !i.busy && !i.starting && !i.choice && !i.addGuest && !i.verifyCode && !i.resetCode) { h.setView('dashboard'); mode = 'in'; unsure = false; var done = newPw; newPw = false; h.toast(done ? 'Password changed.' : i.err ? 'You are signed in. ' + i.err : 'You are signed in. Your plans save to your account.', 5000); }
  }
  /* Where the app goes when it changes to another person's plans (sign-in, sign-out). */
  function nextView(was) { var i = info(); if (i && !i.active && /minutes of no use/.test(i.msg)) { mode = 'in'; return 'auth'; } /* nobody was there to see a short message */ return was === 'auth' || was === 'settings' ? was : 'dashboard'; }
  function field(id, label, type, auto, note, extra) {
    return '<div class="au-f"><div class="au-fl"><label for="' + id + '">' + label + '</label>' + (extra || '') + '</div><div class="au-in"><input id="' + id + '" type="' + (type === 'password' && showPw ? 'text' : type) + '" autocomplete="' + auto + '"' + (type === 'email' ? ' inputmode="email" autocapitalize="none" spellcheck="false" placeholder="you@example.com"' : ' autocapitalize="none" spellcheck="false"') + (note ? ' aria-describedby="' + id + 'N"' : '') + '>' +
      (type === 'password' ? '<button type="button" class="au-eye" id="auEye" aria-label="' + (showPw ? 'Hide' : 'Show') + ' password" onclick="pfEye()">' + (showPw ? 'Hide' : 'Show') + '</button>' : '') + '</div>' + (note ? '<div class="small" id="' + id + 'N">' + note + '</div>' : '') + '</div>';
  }
  function tick(id, text) { return '<label class="au-ck"><input type="checkbox" id="' + id + '"><span>' + text + '</span></label>'; }
  function submit(label, busy) { return '<button type="submit" class="btn au-go" id="auGo"' + (busy ? ' disabled' : '') + '>' + (busy ? 'One moment…' : label) + '</button>'; }
  function link(call, label, id) { return '<button type="button" class="au-a" id="' + id + '" onclick="' + call + '">' + label + '</button>'; }
  function button(name, label, ghost, busy) { return '<button type="button" class="' + (ghost ? 'btn-ghost' : 'btn') + ' au-go" id="au-' + name + '" onclick="acct(\'' + name + '\')"' + (busy ? ' disabled' : '') + '>' + label + '</button>'; }
  function screen(i) {
    var e = h.esc, b = i.busy, t = function (title, sub) { return '<h1 id="auH" tabindex="-1">' + title + '</h1>' + (sub ? '<p class="au-sub">' + sub + '</p>' : ''); };
    var say = (i.err ? '<p class="au-err" role="alert">' + e(i.err) + '</p>' : '') + (i.msg && !b && !i.err ? '<p class="au-ok" role="status">' + e(i.msg) + '</p>' : '');
    var form = function (what, inner) { return '<form class="au-form" data-auth="' + what + '" novalidate>' + inner + '</form>'; };
    if (i.resetCode) return t('Choose a new password') + say + form('newPassword', field('acctNewPw', 'New password', 'password', 'new-password', 'At least 6 characters.') + submit('Save new password', b)) + '<p class="au-sw">' + link("pfLink()", i.active ? 'Not now' : 'Back to sign in', 'auIn') + '</p>';
    if (i.verifyCode) return t('Confirm your email', 'One tap and your account is ready.') + say + button('confirmEmail', b ? 'One moment…' : 'Confirm my email', false, b) + '<p class="au-sw">' + link("pfLink()", 'Not now', 'auIn') + '</p>';
    if (i.active) {
      if (i.addGuest) return t('Bring your plans with you?', 'This device already has plans, made before you signed in. Add them only if they are yours.') + say + button('addGuest', 'Add my plans') + button('skipGuest', 'Start with my account only', true);
      if (i.choice) return t('Your account already has plans', 'This device has plans too. Combining keeps everything from both, and nothing is deleted.') + say + button('combine', 'Combine both (recommended)') + button('cloud', 'Use my account copy only', true);
      if (b || i.starting) return t('One moment…', 'Getting your account ready.') + '<div class="au-load" role="status" aria-label="Loading"></div>';
      if (i.unread) return t('We could not finish signing you in', 'Your account is fine. Check your connection and try again.') + say + button('verified', 'Try again') + '<p class="au-sw">' + link("pfLeave()", 'Continue without it for now', 'auLater') + '</p>';
      return '<div class="au-big">' + icon(I.mail) + '</div>' + (i.unsent ? t('Confirm your email', 'Your account is ready. One step is left: confirming <b>' + e(i.email) + '</b>.') : t('Check your email', 'We sent a link to <b>' + e(i.email) + '</b>. Tap it, then come back here. This page notices by itself. No email? Look in your spam folder.')) + (i.err || /again/.test(i.msg) ? say : '') + button('verified', 'I have verified my email') + button('resend', 'Send email again', true) +
        '<p class="au-sw">' + link("pfLeave()", 'Continue to my plans', 'auLater') + ' · ' + link("pfOut()", 'Use another account', 'auOther') + '</p>';
    }
    if (mode === 'reset' && sentTo) return '<div class="au-big">' + icon(I.mail) + '</div>' + t('Check your email', 'If <b>' + e(sentTo) + '</b> has an account, a link to choose a new password is on its way. It can take a minute. Look in your spam folder too.') + '<button type="button" class="btn au-go" id="auBackIn" onclick="pfMode(\'in\')">Back to sign in</button>';
    if (mode === 'reset') return t('Forgot your password?', 'Type your email and we will send you a link to choose a new one.') + say + form('reset', field('acctEmail', 'Email', 'email', 'username') + submit('Send the link', b)) + '<p class="au-sw">' + link("pfMode('in')", 'Back to sign in', 'auIn') + '</p>';
    var shared = tick('acctShared', 'This is a shared computer <span class="small">Nothing is kept here after you sign out.</span>');
    if (mode === 'up') return t('Create your account', 'Free, and your plans follow you to every device.') + say + form('signUp', field('acctEmail', 'Email', 'email', 'username') + field('acctPw', 'Password', 'password', 'new-password', 'At least 6 characters.') +
      tick('acctAge', 'I am 18 or older and have read the <a href="privacy.html" target="_blank" rel="noopener">privacy policy</a>') + shared + submit('Create account', b)) + '<p class="au-sw">Already have an account? ' + link("pfMode('in')", 'Sign in', 'auIn') + '</p>';
    return t('Welcome back', 'Sign in to see your plans.') + say + form('signIn', field('acctEmail', 'Email', 'email', 'username') + field('acctPw', 'Password', 'password', 'current-password', '', link("pfMode('reset')", 'Forgot password?', 'auForgot')) + shared + submit('Sign in', b)) + '<p class="au-sw">New to StudyMeadow? ' + link("pfMode('up')", 'Create an account', 'auUp') + '</p>';
  }
  function authHTML() {
    var i = info(); if (!i) return '';
    return '<section class="au" aria-labelledby="auH"><div class="au-art">' + h.scene() + '<div class="au-say"><p class="au-h">Your study plan, wherever you study.</p><ul><li>Start on your laptop, carry on from your phone</li><li>Everything saves by itself</li><li>No account? StudyMeadow works without one</li></ul></div></div>' +
      '<div class="au-main"><button type="button" class="au-x" id="auClose" onclick="closeSettings()">&lsaquo; Back</button><div class="au-box">' + screen(i) + '</div></div></section>';
  }

  /* ===== handlers (called through data-click) ===== */
  var on = {
    pfToggle: function () { open = !open; page = 'main'; paint(); },
    pfPage: function (p) { var from = page; page = p; paint(); var el = $(p === 'main' ? from === 'themes' ? 'pfThemes' : 'pfSound' : 'pfBack'); if (el) el.focus({ preventScroll: true }); if ($('pfPanel')) $('pfPanel').scrollTop = 0; },
    pfAuth: openAuth,
    pfMode: function (m) { mode = m; sentTo = ''; h.acc.act('stay'); root.scrollTo(0, 0); var t = $('auH'); if (t) t.focus({ preventScroll: true }); },
    pfSettings: settings,
    pfFix: function () { var i = info(); if (i && !i.moved && !i.ended && !i.deleting && !i.confirmSignOut) { close(); h.go('auth'); } else settings('acctCard'); },
    pfLink: function () { mode = 'in'; h.acc.act('dropLink'); },
    pfLeave: function () { h.go('dashboard'); },
    pfEye: function () { showPw = !showPw; h.render(); },
    /* Signing out saves first. If that fails, the question is on the account card. */
    pfOut: function () { if (leaving) return; var from = h.view(); leaving = true; paint(); Promise.resolve(h.acc.act('signOut')).catch(function () {}).then(function () { leaving = false; var i = info(); if (i && i.active) { if (!i.confirmSignOut && !i.removing) paint(); else if (open || h.view() === from) settings('acctCard'); else { paint(); h.toast('You are still signed in, because your latest changes are not saved yet. See your profile menu.', 7000); } } else { close(); paint(); if (h.view() !== 'auth') $('pfBtn').focus({ preventScroll: true }); } }); },
    pfSoundOn: function () { setSound('on', $('pfOn').checked); paint(); if (sound().on) play(); },
    pfVol: function () { setSound('vol', Number($('pfVol').value)); $('pfVolN').textContent = sound().vol + '%'; $('profile')._html = build(info()); /* already on screen: a redraw during a drag would drop the handle */ },
    pfTone: function (t) { setSound('tone', t); paint(); play(); },
    pfPlay: play
  };
  function init(host) {
    h = host; Object.keys(on).forEach(function (k) { root[k] = on[k]; });
    doc.addEventListener('pointerdown', function (e) { if (open && !$('profile').contains(e.target)) close(); }, true);
    doc.addEventListener('focusin', function (e) { if (open && !painting && e.target !== doc.body && !$('profile').contains(e.target)) close(); });
    doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && open) { e.preventDefault(); if (page !== 'main') on.pfPage('main'); else close(true); } });
    root.addEventListener('storage', function () { setTimeout(paint, 0); }); /* signed out in another tab */
    doc.addEventListener('submit', function (e) {
      var what = e.target.getAttribute && e.target.getAttribute('data-auth'); if (!what) return; e.preventDefault();
      if ((info() || {}).busy) return; sent = true;
      if (what !== 'reset') { h.acc.act(what); return; }
      var to = $('acctEmail').value.trim(); Promise.resolve(h.acc.act('reset')).then(function () { if (to && !info().err && h.view() === 'auth') { sentTo = to; h.render(); } });
    });
  }
  root.StudyHallProfile = { init: init, paint: paint, route: route, nextView: nextView, authHTML: authHTML, openAuth: openAuth, play: play };
})(window);
