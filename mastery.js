/* StudyMeadow Mastery lock (flag `masterylock`, off by default). Loaded always, but app.js only starts it when the flag is on, so with the flag
   off nothing here runs. When the lock is on a topic cannot be checked off until (1) its video has really been played to about 90% in the
   embedded player and (2) the best first-try score on its practice set is at least the pass mark (80% unless changed), and the next topic
   in the plan stays locked until then. The settings are protected by a 4 to 6 digit PIN stored as a salted PBKDF2 hash, plus a one-time
   recovery code. No server, no account, no cost. Honest limit: this is a PIN on this device; clearing the browser's data removes it.
   Video progress comes from the YouTube iframe's own postMessage events (no YouTube script is loaded, so the CSP is unchanged). */
(function (root) {
  'use strict';
  var KEY = 'masteryLock', YT = 'https://www.youtube-nocookie.com', ITER = 100000, WATCH_FRAC = 0.9;
  var D = null, ui = { mode: null, err: '', code: '', busy: false }, fails = 0, waitUntil = 0;
  var vt = { last: null, playing: false, dur: 0, saveAt: 0 };
  var api = { _now: function () { return Date.now(); } };

  function supported() { return !!(root.crypto && root.crypto.subtle && root.crypto.getRandomValues && root.isSecureContext !== false); }
  function cfg() { var st = D.state(); var c = st.settings[KEY]; return (c && typeof c === 'object' && !Array.isArray(c)) ? c : null; }
  function cfgW() { var st = D.state(); var c = cfg(); if (!c) { c = {}; st.settings[KEY] = c; } return c; }
  function passPct() { var c = cfg(); var p = c && +c.pct; return p >= 50 && p <= 100 ? p : 80; }
  /* checkpoints between study days (flag reviewStops in app.js) have their own pass mark */
  function checkPct() { var c = cfg(); var p = c && +c.cpPct; return p >= 50 && p <= 100 ? p : 75; }
  function checksOn() { return !!(D.checks && D.checks()); }
  function active() { var c = D && cfg(); return !!(c && c.on === true && c.pin && c.pin.s && c.pin.h); }
  function hasPin() { var c = D && cfg(); return !!(c && c.pin && c.pin.s && c.pin.h); }

  /* ---- hashing ---- */
  function b64(buf) { var a = new Uint8Array(buf), s = ''; for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return root.btoa(s); }
  function unb64(t) { var s = root.atob(t), a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; }
  function derive(secret, salt) {
    var enc = new TextEncoder().encode(secret);
    return root.crypto.subtle.importKey('raw', enc, 'PBKDF2', false, ['deriveBits']).then(function (k) {
      return root.crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unb64(salt), iterations: ITER }, k, 256);
    }).then(b64);
  }
  function seal(secret) { var salt = b64(root.crypto.getRandomValues(new Uint8Array(16))); return derive(secret, salt).then(function (h) { return { s: salt, h: h }; }); }
  function same(a, b) { if (a.length !== b.length) return false; var r = 0; for (var i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }
  function verify(secret, rec) { if (!rec || !rec.s || !rec.h) return Promise.resolve(false); return derive(secret, rec.s).then(function (h) { return same(h, rec.h); }); }
  function newCode() {
    var A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', r = root.crypto.getRandomValues(new Uint8Array(12)), s = '';
    for (var i = 0; i < 12; i++) { s += A[r[i] % A.length]; if (i % 4 === 3 && i < 11) s += '-'; }
    return s;
  }
  function normCode(c) { return String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
  function tooMany() { var w = waitUntil - api._now(); return w > 0 ? 'Too many wrong tries. Wait ' + Math.ceil(w / 1000) + ' seconds.' : ''; }
  function miss() { fails++; if (fails >= 5) { fails = 0; waitUntil = api._now() + 30000; } }

  /* ---- per-topic state (all new optional fields under topicMeta[t].mastery) ---- */
  function mOf(s, t) { var m = D.metaOf(s, t); if (!m.mastery || typeof m.mastery !== 'object') m.mastery = {}; return m.mastery; }
  function mPeek(s, t) { var m = D.peekMeta(s, t).mastery; return m && typeof m === 'object' ? m : {}; }

  function videoInfo(s, t, m) {
    if (!D.topicBlocks(s, t).Watch.length) return { st: 'none' };
    var cur = D.videoOf(s, t);
    if (!cur) return { st: 'novideo' };
    if (!cur.embeddable) return { st: 'noembed' };
    var rec = (m.vids || {})[cur.id] || { sec: 0 }, dur = rec.dur || cur.durationSec || 0;
    var pct = dur > 0 ? Math.min(100, Math.floor(rec.sec / dur * 100)) : 0;
    return { st: (dur > 0 && rec.sec >= dur * WATCH_FRAC) ? 'ok' : 'watching', pct: pct, id: cur.id };
  }
  function gate(s, t) {
    var m = mPeek(s, t), parent = m.parent === true, pass = passPct();
    var v = videoInfo(s, t, m), best = +m.best || 0;
    var hasQ = D.topicBlocks(s, t).Practice.length > 0 && D.hasPractice(s, t);
    var p = !hasQ ? { st: 'none' } : { st: best >= pass ? 'ok' : 'need', best: best };
    var vOk = parent || v.st === 'none' || v.st === 'ok', pOk = parent || p.st === 'none' || p.st === 'ok';
    var needs = [], msg = '';
    if (!vOk) {
      if (v.st === 'novideo') msg = 'No video has been picked for this topic yet. Pick one in the Video section. If none can play here, a parent can approve the topic with the PIN.';
      else if (v.st === 'noembed') msg = "This topic's video can't be played inside StudyMeadow, so it can't count while the Mastery lock is on. A parent can approve the topic with the PIN.";
      else msg = 'Watch the video in the player here (' + v.pct + '% played, about 90% needed).';
      needs.push(msg);
    }
    if (!pOk) needs.push('score ' + pass + '% on practice (best so far ' + best + '%)');
    var reason = '';
    if (!vOk && (v.st === 'novideo' || v.st === 'noembed')) reason = msg; /* a video that cannot play is the real blocker: say so plainly */
    else if (needs.length === 2) reason = 'Watch the video, then score ' + pass + '% on practice.';
    else if (needs.length === 1) reason = needs[0].charAt(0).toUpperCase() + needs[0].slice(1) + (/[.)]$/.test(needs[0]) ? '' : '.');
    return { ok: vOk && pOk, videoOk: vOk, practiceOk: pOk, v: v, p: p, parent: parent, pass: pass, best: best, reason: reason };
  }
  function locked(s, t) {
    if (!active()) return '';
    var i = (s.topics || []).indexOf(t);
    if (i <= 0 || D.done(s, t)) return '';
    var prev = s.topics[i - 1];
    if (!D.done(s, prev)) return 'Locked: check off “' + prev + '” first.';
    return D.checkLock ? D.checkLock(s, t) : '';
  }
  function canComplete(s, t) { var g = gate(s, t), l = locked(s, t); return { ok: !l && g.ok, reason: l || g.reason, gate: g }; }

  /* What the app should do when someone clicks the topic checkbox. null = allow. */
  function blockToggle(s, t, completing) {
    if (!active()) return null;
    if (completing) { var c = canComplete(s, t); return c.ok ? null : { msg: c.reason }; }
    return gate(s, t).ok ? null : { pin: true };
  }
  function blockBlock(s, a, completing) {
    if (!active() || !completing) return null;
    var t = D.baseTopic(a), g = gate(s, t);
    if (a.type === 'Watch' && !g.videoOk) return { msg: g.reason };
    if (a.type === 'Practice' && !g.practiceOk) return { msg: g.reason };
    return null;
  }

  /* ---- practice: score = questions answered right on the first try. In a mini test too, although it gives 3 tries (Kyle, 2026-12-24). ---- */
  function onAnswer(s, t, a, qi, ok, n) {
    if (!active() || !n) return;
    a.mFirst = a.mFirst || {}; a.mMiss = a.mMiss || {};
    if (ok) { if (!a.mMiss[qi]) a.mFirst[qi] = true; } else a.mMiss[qi] = a.mMiss[qi] || true; /* a mini test counts the wrong tries here */
    rescore(s, t, a, n);
  }
  /* Only marks of questions this set really has: after a change of level a set can be shorter than the marks that were kept. */
  function firstPct(a, n) { var f = a.mFirst || {}, k = 0; for (var i = 0; i < n; i++) if (f[i]) k++; return n ? Math.floor(k / n * 100) : 0; }
  function rescore(s, t, a, n) { var pct = firstPct(a, n), m = mOf(s, t); if (pct > (+m.best || 0)) m.best = pct; }

  /* ---- video progress from the iframe's postMessage events ---- */
  function credit(s, t, cur, dv, dur) {
    if (D.paused?.(s)) return; /* a view-only plan records nothing; an older app.js from the browser cache has no such check */
    var m = mOf(s, t); m.vids = m.vids || {};
    var r = m.vids[cur.id] = m.vids[cur.id] || { sec: 0, dur: 0 };
    var was = r.dur > 0 && r.sec >= r.dur * WATCH_FRAC;
    r.dur = dur || cur.durationSec || r.dur || 0;
    r.sec = Math.min(r.sec + dv, r.dur || r.sec + dv);
    var now = r.dur > 0 && r.sec >= r.dur * WATCH_FRAC, tm = api._now();
    if ((now && !was) || tm - vt.saveAt > 5000) { vt.saveAt = tm; D.save(); }
    refresh();
  }
  function onMessage(e) {
    if (!D || !active() || e.origin !== YT) return;
    var fr = document.querySelector('iframe[data-ml]');
    if (!fr || e.source !== fr.contentWindow) return;
    var d = e.data; if (typeof d === 'string') { try { d = JSON.parse(d); } catch (x) { return; } }
    if (!d || typeof d !== 'object') return;
    var info = null;
    if ((d.event === 'infoDelivery' || d.event === 'initialDelivery') && d.info && typeof d.info === 'object') info = d.info;
    else if (d.event === 'onStateChange' && typeof d.info === 'number') info = { playerState: d.info };
    if (!info) return;
    var s = D.curSubject(), t = D.topicTop();
    if (!s || t == null) return;
    var cur = D.videoOf(s, t);
    if (!cur || D.playing() !== cur.id || fr.getAttribute('data-vid') !== cur.id) return;
    if (typeof info.duration === 'number' && info.duration > 0) vt.dur = info.duration;
    if (typeof info.playerState === 'number') { vt.playing = info.playerState === 1; if (!vt.playing) vt.last = null; }
    if (typeof info.currentTime === 'number' && vt.playing) {
      var tm = api._now();
      if (vt.last) {
        var dv = info.currentTime - vt.last.t, dw = (tm - vt.last.w) / 1000;
        /* Only real play time counts: a jump ahead (a skip) is far bigger than the wall clock allows, so it earns nothing. */
        if (dv > 0 && dv <= dw * 2.25 + 0.6) credit(s, t, cur, dv, vt.dur);
      }
      vt.last = { t: info.currentTime, w: tm };
    }
  }
  root.addEventListener('message', onMessage);
  document.addEventListener('load', function (e) {
    var el = e.target;
    if (!el || el.tagName !== 'IFRAME' || !el.hasAttribute('data-ml')) return;
    vt.last = null; vt.playing = false; vt.dur = 0;
    try {
      el.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), YT);
      el.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'addEventListener', args: ['onStateChange'], id: 1, channel: 'widget' }), YT);
    } catch (x) { /* player not reachable: the topic then needs a parent's approval */ }
  }, true);

  /* ---- topic page box and in-place refresh (never re-render while the player plays: that would restart the video) ---- */
  function boxInner(s, t) {
    var g = gate(s, t), l = locked(s, t), e = D.esc, h = '<b>Mastery lock is on</b>';
    if (g.parent) return h + '<div class="small mt">A parent approved this topic with the PIN. You can check it off.</div>';
    h += '<ul class="ml-list">';
    h += '<li id="mlVid">Video: ' + (g.v.st === 'none' ? 'no video in this plan for this topic, so nothing to watch.' : g.v.st === 'ok' ? '✓ watched.' : g.v.st === 'watching' ? g.v.pct + '% played (about 90% needed, skipping ahead does not count).' : e(g.reason && !g.videoOk ? (g.v.st === 'novideo' ? 'no video picked yet.' : "can't be played inside StudyMeadow.") : '')) + '</li>';
    h += '<li id="mlPrac">Practice: ' + (g.p.st === 'none' ? 'this topic has no practice questions, so only the video counts.' : g.p.st === 'ok' ? '✓ best score ' + g.best + '% (needed ' + g.pass + '%).' : 'best score ' + g.best + '%, needed ' + g.pass + '%. Questions you get right on the first try count; retries are fine.') + '</li></ul>';
    if (!g.ok) h += '<div class="small" id="mlReason" role="status">' + e(g.reason) + '</div>' + (hasPin() ? '<div class="flex mt"><button class="btn-ghost btn-small" onclick="mlApprove(\'' + D.jsq(s.id) + '\',\'' + D.jsq(t) + '\')">Parent: approve with PIN</button></div>' : '');
    else h += '<div class="small" id="mlReason" role="status">Done. You can check this topic off now.</div>';
    if (l) h += '<div class="small">' + e(l) + '</div>';
    return h;
  }
  function topicBox(s, t) { return active() ? '<div class="notice ml-box" id="mlBox" role="region" aria-label="Mastery lock">' + boxInner(s, t) + '</div>' : ''; }
  function refresh() {
    if (!D || !active()) return;
    var box = document.getElementById('mlBox'), s = D.curSubject(), t = D.topicTop();
    if (!box || !s || t == null) return;
    box.innerHTML = D.hx(boxInner(s, t));
    var chk = document.querySelector('.tc-page .tc-chk');
    if (chk) { var c = canComplete(s, t); chk.disabled = !c.ok && !D.done(s, t); }
  }
  function chkAttr(s, t, done) {
    if (!active() || done) return '';
    var c = canComplete(s, t);
    return c.ok ? '' : ' disabled title="' + D.esc(c.reason) + '"';
  }
  function cardNote(s, t, done) {
    if (!active() || done) return '';
    var l = locked(s, t);
    if (l) return ' · <span class="ml-chip">🔒 ' + D.esc(l.replace(/^Locked: /, 'Locked until you ').replace(/ first\.$/, '.')) + '</span>';
    var c = canComplete(s, t);
    /* Before the topic is opened no video has been looked for yet, so that is not a problem to report: say what to do. The topic page explains a video that cannot be found. */
    var g = c.gate, why = g.v.st === 'novideo' ? 'watch the video' + (g.practiceOk ? '' : ', then score ' + g.pass + '% on practice') : c.reason.replace(/\.$/, '');
    return c.ok ? '' : ' · <span class="ml-chip">Needs: ' + D.esc(why) + '</span>';
  }
  function embedQuery() {
    if (!active()) return '';
    var o = ''; try { if (/^https?:$/.test(root.location.protocol)) o = '&origin=' + encodeURIComponent(root.location.origin); } catch (x) { }
    return '&enablejsapi=1' + o;
  }
  function iframeAttrs(id) { return active() ? ' data-ml="1" data-vid="' + D.esc(id) + '"' : ''; }

  /* ---- PIN prompt (modal) ---- */
  function askPin(title, ok) {
    var box = document.getElementById('confirmBox'); if (!box) return;
    var prev = document.activeElement;
    box.innerHTML = '<div class="cb" role="alertdialog" aria-modal="true" aria-labelledby="mlPT"><p id="mlPT" style="margin:0 0 10px">' + D.esc(title) + '</p><input id="mlPinIn" type="password" inputmode="numeric" autocomplete="off" maxlength="6" aria-label="PIN" style="max-width:160px"><div class="small ml-err" id="mlPinErr" role="alert"></div><div class="flex mt"><button class="btn" id="mlPinOk">Continue</button><button class="btn-ghost" id="cbNo">Cancel</button></div></div>';
    box.classList.add('show');
    var inp = document.getElementById('mlPinIn'), err = document.getElementById('mlPinErr');
    var close = function () { box.classList.remove('show'); box.innerHTML = ''; if (prev && prev.focus) try { prev.focus(); } catch (x) { } };
    var go = function () {
      var w = tooMany(); if (w) { err.textContent = w; return; }
      if (!/^\d{4,6}$/.test(inp.value)) { err.textContent = 'The PIN is 4 to 6 digits.'; return; }
      verify(inp.value, cfg() && cfg().pin).then(function (good) {
        if (good) { fails = 0; close(); ok(); } else { miss(); err.textContent = tooMany() || "That PIN doesn't match."; inp.value = ''; inp.focus(); }
      });
    };
    document.getElementById('mlPinOk').onclick = go;
    document.getElementById('cbNo').onclick = close;
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); go(); } });
    inp.focus();
  }

  /* ---- settings card ---- */
  function field(id, label, extra) { return '<div class="label">' + label + '</div><input id="' + id + '" type="password" inputmode="numeric" autocomplete="off" maxlength="' + (extra || 6) + '" aria-label="' + label + '" style="max-width:200px">'; }
  function card() {
    if (!D) return '';
    var c = cfg() || {}, h = '<div class="card mt ml-card" id="mlCard" style="max-width:640px"><h2>Mastery lock <span class="opt">optional</span></h2>';
    if (!supported()) return h + '<div class="small">This browser cannot store a PIN safely on this page (it needs a secure https page), so the Mastery lock is unavailable here.</div></div>';
    if (ui.code) {
      return h + '<div class="notice" role="status"><b>Your recovery code</b><div class="ml-code" id="mlCode">' + D.esc(ui.code) + '</div><div class="small">Write it down and keep it somewhere safe. It is shown only once. If the PIN is forgotten, this code lets you set a new PIN.</div><div class="flex mt"><button class="btn btn-small" onclick="mlDone()">I saved it</button></div></div></div>';
    }
    var err = ui.err ? '<div class="small ml-err" role="alert">' + D.esc(ui.err) + '</div>' : '';
    if (!hasPin()) {
      h += '<div class="small">When this is on, a topic can’t be checked off until its video has been watched (about 90% played) and its practice score is at least ' + passPct() + '%. The next topic stays locked until then. A PIN protects the setting. It is a PIN on this device, so clearing the browser’s data removes it.</div>';
      if (ui.mode === 'setup') h += field('mlP1', 'Choose a PIN (4 to 6 digits)') + field('mlP2', 'Type the PIN again') + err + '<div class="flex mt"><button class="btn btn-small" onclick="mlSetup()">Turn on</button><button class="btn-ghost btn-small" onclick="mlOpen(\'\')">Cancel</button></div>';
      else h += '<div class="flex mt"><button class="btn btn-small" onclick="mlOpen(\'setup\')">Set up Mastery lock</button></div>';
      return h + '</div>';
    }
    h += '<div class="small">' + (c.on ? '<b>On.</b> Topics need the video watched and ' : '<b>Off.</b> When on, topics need the video watched and ') + 'at least <b>' + passPct() + '%</b> on practice, and the next topic stays locked until then.' + (checksOn() ? ' Checkpoints between study days need <b>' + checkPct() + '%</b> before the next topics open.' : '') + '</div>';
    if (ui.mode === 'pct') {
      var opts = function (now) { return [50, 60, 70, 75, 80, 85, 90, 95, 100].map(function (n) { return '<option value="' + n + '"' + (n === now ? ' selected' : '') + '>' + n + '%</option>'; }).join(''); }, ops = opts(passPct());
      h += '<div class="label">Pass mark for practice</div><select id="mlPct" aria-label="Pass mark for practice" style="max-width:160px">' + ops + '</select>' + (checksOn() ? '<div class="label">Pass mark for checkpoints</div><select id="mlCpPct" aria-label="Pass mark for checkpoints" style="max-width:160px">' + opts(checkPct()) + '</select>' : '') + err + '<div class="flex mt"><button class="btn btn-small" onclick="mlPct()">Save</button><button class="btn-ghost btn-small" onclick="mlOpen(\'\')">Cancel</button></div>';
    } else if (ui.mode === 'pin') {
      h += field('mlOld', 'Current PIN') + field('mlP1', 'New PIN (4 to 6 digits)') + field('mlP2', 'New PIN again') + err + '<div class="flex mt"><button class="btn btn-small" onclick="mlChangePin()">Change PIN</button><button class="btn-ghost btn-small" onclick="mlOpen(\'\')">Cancel</button></div>';
    } else if (ui.mode === 'forgot') {
      h += '<div class="small mt">Enter the recovery code from when the PIN was set. It works once, and you get a new one.</div>' + field('mlRec', 'Recovery code', 20).replace('type="password" inputmode="numeric"', 'type="text"').replace('style="max-width:200px"', 'style="max-width:260px" autocapitalize="characters"') + field('mlP1', 'New PIN (4 to 6 digits)') + field('mlP2', 'New PIN again') + err + '<div class="flex mt"><button class="btn btn-small" onclick="mlForgot()">Reset PIN</button><button class="btn-ghost btn-small" onclick="mlOpen(\'\')">Cancel</button></div>';
    } else {
      h += err + '<div class="flex mt">' + (c.on ? '<button class="btn btn-small" onclick="mlOffAsk()">Turn off</button>' : '<button class="btn btn-small" onclick="mlOn()">Turn on</button>') + '<button class="btn-ghost btn-small" onclick="mlOpen(\'pct\')">Change pass mark</button><button class="btn-ghost btn-small" onclick="mlOpen(\'pin\')">Change PIN</button><button class="btn-ghost btn-small" onclick="mlOpen(\'forgot\')">Forgot PIN?</button><button class="btn-ghost btn-small" onclick="mlNewCode()">New recovery code</button></div>';
    }
    return h + '</div>';
  }

  function val(id) { var el = document.getElementById(id); return el ? el.value : ''; }
  function fail(msg) { ui.err = msg; ui.busy = false; D.render(); }
  function checkNew(a, b) { if (!/^\d{4,6}$/.test(a)) return 'The PIN must be 4 to 6 digits.'; if (a !== b) return 'The two PINs are different.'; return ''; }
  var W = {
    mlOpen: function (m) { ui.mode = m || null; ui.err = ''; D.render(); },
    mlDone: function () { ui.code = ''; ui.mode = null; D.render(); },
    mlSetup: function () {
      var p = val('mlP1'), bad = checkNew(p, val('mlP2')); if (bad) return fail(bad);
      var code = newCode();
      Promise.all([seal(p), seal(normCode(code))]).then(function (r) {
        var c = cfgW(); c.pin = r[0]; c.rec = r[1]; c.on = true; c.pct = passPct(); D.save(); ui.code = code; ui.mode = null; ui.err = ''; D.render();
      }, function () { fail('Could not set the PIN in this browser.'); });
    },
    mlOn: function () { cfgW().on = true; D.save(); ui.err = ''; D.render(); D.toast('Mastery lock is on'); },
    mlOffAsk: function () { askPin('Enter the PIN to turn off the Mastery lock.', function () { cfgW().on = false; D.save(); ui.err = ''; D.render(); D.toast('Mastery lock is off'); }); },
    mlPct: function () {
      var n = +val('mlPct'), k = +val('mlCpPct'); if (!(n >= 50 && n <= 100)) return fail('Pick a pass mark.');
      var apply = function () { cfgW().pct = n; if (k >= 50 && k <= 100) cfgW().cpPct = k; D.save(); ui.mode = null; ui.err = ''; D.render(); D.toast(k ? 'Pass marks saved' : 'Pass mark is ' + n + '%'); };
      if (active()) askPin('Enter the PIN to change the pass mark.', apply); else apply();
    },
    mlChangePin: function () {
      var w = tooMany(); if (w) return fail(w);
      var bad = checkNew(val('mlP1'), val('mlP2')); if (bad) return fail(bad);
      var np = val('mlP1');
      verify(val('mlOld'), cfg().pin).then(function (ok) {
        if (!ok) { miss(); return fail(tooMany() || "The current PIN doesn't match."); }
        fails = 0; return seal(np).then(function (rec) { cfgW().pin = rec; D.save(); ui.mode = null; ui.err = ''; D.render(); D.toast('PIN changed'); });
      });
    },
    mlForgot: function () {
      var w = tooMany(); if (w) return fail(w);
      var bad = checkNew(val('mlP1'), val('mlP2')); if (bad) return fail(bad);
      var np = val('mlP1'), rc = normCode(val('mlRec'));
      verify(rc, cfg().rec).then(function (ok) {
        if (!ok) { miss(); return fail(tooMany() || "That recovery code doesn't match."); }
        fails = 0; var code = newCode();
        return Promise.all([seal(np), seal(normCode(code))]).then(function (r) { var c = cfgW(); c.pin = r[0]; c.rec = r[1]; D.save(); ui.code = code; ui.mode = null; ui.err = ''; D.render(); });
      });
    },
    mlNewCode: function () {
      askPin('Enter the PIN to make a new recovery code. The old one stops working.', function () {
        var code = newCode(); seal(normCode(code)).then(function (rec) { cfgW().rec = rec; D.save(); ui.code = code; D.render(); });
      });
    },
    mlApprove: function (sid, t) {
      var plan = function () { return D.state().subjects.filter(function (x) { return x.id === sid; })[0]; };
      if (D.refuse?.(plan())) return;
      askPin('Parent approval for “' + t + '”. Enter the PIN.', function () {
        var s = plan(); if (!s || D.refuse?.(s)) return;
        mOf(s, t).parent = true; D.save(); D.render(); D.toast('Approved. The topic can be checked off.');
      });
    }
  };
  Object.keys(W).forEach(function (k) { root[k] = W[k]; });

  api.init = function (deps) {
    D = deps;
    var st = D.state(); if (!st.settings || typeof st.settings !== 'object') return;
    var c = cfg(); if (c && c.on === true && !hasPin()) { c.on = false; } /* a lock without a PIN could never be turned off */
  };
  api.active = active; api.hasPin = hasPin; api.locked = locked; api.gate = gate; api.canComplete = canComplete;
  api.blockToggle = blockToggle; api.blockBlock = blockBlock; api.onAnswer = onAnswer; api.askPin = askPin;
  api.topicBox = topicBox; api.card = card; api.chkAttr = chkAttr; api.cardNote = cardNote; api.embedQuery = embedQuery; api.iframeAttrs = iframeAttrs;
  api.refresh = refresh; api.passPct = passPct; api.checkPct = checkPct; api.firstPct = firstPct; api.rescore = rescore;
  root.StudyHallMastery = api;
})(window);
