/* StudyMeadow accounts, PHASE 2 (see ACCOUNTS_AND_SYNC_PLAN.md). Loaded always, but app.js only starts it when flag('accounts') is on, so with the flag
   off nothing here runs and no request is made. Talks to Firebase Authentication and Cloud Firestore over plain fetch (REST, no SDK).
   The web API key in the page is a public identifier; it is restricted to the site's origin in the Google Cloud console. Passwords go only to Google. */
(function (root) {
  'use strict';
  var S = root.StudyHallSync, SESSION_KEY = 'studyHallDemo_session', IDLE_MS = 30 * 60 * 1000, WAIT_MS = 15000, PULL_MS = 5 * 60 * 1000;
  var cfg = {}; try { cfg = JSON.parse(((document.querySelector('meta[name="studyhall-firebase"]') || {}).content) || '{}'); } catch (e) { cfg = {}; }
  var host = null, session = null, ui = { busy: false, msg: '', err: '', choice: null, confirmDelete: false }, engine = null, timer = null, lastSync = 0, lastActive = Date.now();
  var IT = 'https://identitytoolkit.googleapis.com/v1/', ST = 'https://securetoken.googleapis.com/v1/token', FS = 'https://firestore.googleapis.com/v1/';
  var NICE = { EMAIL_EXISTS: 'That email already has an account. Try signing in.', INVALID_LOGIN_CREDENTIALS: 'Wrong email or password.', INVALID_PASSWORD: 'Wrong email or password.', EMAIL_NOT_FOUND: 'Wrong email or password.', INVALID_EMAIL: 'That email address does not look right.', MISSING_PASSWORD: 'Enter a password.', USER_DISABLED: 'This account is disabled.', CREDENTIAL_TOO_OLD_LOGIN_REQUIRED: 'For safety, sign out, sign in again, then retry.' };
  var nice = function (code) { code = String(code || ''); if (/^WEAK_PASSWORD/.test(code)) return 'Use a password with at least 6 characters.'; if (/^TOO_MANY_ATTEMPTS/.test(code)) return 'Too many tries. Wait a few minutes and try again.'; return NICE[code] || 'Something went wrong. Check your connection and try again.'; };
  var ready = function () { return !!(cfg.apiKey && cfg.projectId); };

  function store(shared) { return shared ? root.sessionStorage : root.localStorage; }
  function saveSession() { try { var st = store(session.shared); st.setItem(SESSION_KEY, JSON.stringify(session)); return true; } catch (e) { return false; } }
  function readSession() { var r = null, shared = false; try { r = root.sessionStorage.getItem(SESSION_KEY); shared = !!r; if (!r) r = root.localStorage.getItem(SESSION_KEY); var s = r && JSON.parse(r); if (s && s.uid && s.refreshToken) { s.shared = shared; return s; } } catch (e) {} return null; }
  // A login keeps its identity through token rotation. Older saved sessions
  // have no loginId and remain usable until the next explicit sign-in.
  function current(owner) {
    if (!owner || owner !== session) return false;
    var saved = readSession();
    return !!saved && saved.uid === owner.uid && saved.shared === owner.shared && saved.loginId === owner.loginId;
  }
  function requireCurrent(owner) {
    if (!current(owner)) throw new Error('Account changed in another tab');
  }
  /* Set while an account is being deleted ('busy' and the time), and kept ('half') if only its cloud copy could be removed. Every tab of that account stops syncing, also after a reload.
     Signing in again clears it, unless a deletion is running right now. */
  function deletingKey(s) { return 'studyHallDemo_deleting_' + s.uid; }
  function deleting(s) {
    var v = ''; try { v = store(s.shared).getItem(deletingKey(s)) || ''; } catch (e) {}
    var since = v.indexOf('busy ') === 0 ? Number(v.slice(5)) : 0; /* a deletion that was cut off no longer counts once the student has signed in after it */
    return since && s.signedInAt > since && Date.now() - since >= 60000 ? '' : v;
  }
  function setDeleting(s, value) { try { if (value) store(s.shared).setItem(deletingKey(s), value); else store(s.shared).removeItem(deletingKey(s)); } catch (e) {} }
  function deletionRunning(s) { var since = Date.now() - Number(deleting(s).replace('busy ', '')); return since >= 0 && since < 60000; }
  var HALF_DELETED = 'Your cloud copy was removed but the account was not, so saving to your account is paused. Save a backup file in Settings first. Then sign out, sign in again and delete again.';
  var NOT_FINISHED = 'Deleting your account did not finish, so saving to your account is paused. Save a backup file in Settings first. Then sign out and sign in again. After that, delete it again, or keep using it.';
  var NO_ROOM = 'Nothing was deleted. This browser has no room to keep your plans after the account is gone. Tap "Save a backup file" in Settings first, or press the button again to delete the account and its plans.';
  function clearSession() { try { if (current(session)) store(session.shared).removeItem(SESSION_KEY); } catch (e) {} session = null; engine = null; }

  /* A request that never answers counts as failed after a while, so that nothing waits for it for good. */
  function post(url, body, form) {
    var stop = new AbortController(), t = setTimeout(function () { stop.abort(); }, 25000), end = function () { clearTimeout(t); };
    return fetch(url, { method: 'POST', signal: stop.signal, headers: { 'Content-Type': form ? 'application/x-www-form-urlencoded' : 'application/json' }, body: form ? body : JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) { var e = new Error('http'); e.code = (j.error && j.error.message) || ('HTTP_' + r.status); throw e; } return j; }); }).then(function (j) { end(); return j; }, function (e) { end(); throw e; });
  }
  /* The sign-in itself was ended (password changed, account closed): trying again cannot help, only signing in again. */
  var ENDED = 'Your sign-in has ended, for example because the password was changed. Type your password to sign in again and keep saving.';
  function isOver(e) { return /^(TOKEN_EXPIRED|USER_DISABLED|USER_NOT_FOUND|INVALID_REFRESH_TOKEN)/.test((e && e.code) || ''); }
  function takeTokens(from) { session.idToken = from.idToken; session.refreshToken = from.refreshToken; session.expiresAt = from.expiresAt; ui.ended = false; if (ui.err === ENDED || ui.err === OFFLINE) ui.err = ''; }
  /* After signing in again: go on where it stopped. */
  function resume() { tries = 0; if (!recheck(0) && !ui.starting) syncNow({ force: true }); }
  function fromAuth(j, email) { return { uid: j.localId || j.user_id, email: email || j.email || '', idToken: j.idToken || j.id_token, refreshToken: j.refreshToken || j.refresh_token, expiresAt: Date.now() + (parseInt(j.expiresIn || j.expires_in, 10) || 3600) * 1000 - 60000 }; }
  function refresh(force) {
    var owner = session;
    if (!current(owner)) return Promise.reject(new Error('signed out'));
    if (!force && Date.now() < session.expiresAt) return Promise.resolve(session.idToken);
    return post(ST + '?key=' + encodeURIComponent(cfg.apiKey), 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(session.refreshToken), true).then(function (j) { requireCurrent(owner); var n = fromAuth(j, owner.email); if (n.uid !== owner.uid) throw new Error('Account changed'); session.idToken = n.idToken; session.refreshToken = n.refreshToken || session.refreshToken; session.expiresAt = n.expiresAt; ui.ended = false; saveSession(); return session.idToken; }, function (e) { if (isOver(e) && current(owner)) ui.ended = true; throw e; });
  }
  var lookupSeq = 0; /* only the newest lookup may change the verified flag: an old answer that arrives late must not undo a newer one */
  function lookup() { var owner = session, seq = ++lookupSeq; return refresh(true).then(function (t) { requireCurrent(owner); return post(IT + 'accounts:lookup?key=' + encodeURIComponent(cfg.apiKey), { idToken: t }); }).then(function (j) { requireCurrent(owner); var u = (j.users || [])[0] || {}; if (seq !== lookupSeq) return !!session.emailVerified; session.emailVerified = !!u.emailVerified; saveSession(); return session.emailVerified; }); }

  /* Firestore backend for the sync engine: users/{uid}. rev is the document's updateTime (used as the write precondition). */
  function docUrl(uid) { return FS + 'projects/' + encodeURIComponent(cfg.projectId) + '/databases/(default)/documents/users/' + encodeURIComponent(uid); }
  function fsFetch(method, url, body, retried) {
    var owner = session;
    return refresh(false).then(function (t) {
      requireCurrent(owner);
      return fetch(url, { method: method, headers: { Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }).then(function (r) {
        requireCurrent(owner);
        if (r.status === 401 && !retried) return refresh(true).then(function () { requireCurrent(owner); return fsFetch(method, url, body, true); });
        return r.json().catch(function () { return {}; }).then(function (j) { requireCurrent(owner); return { status: r.status, json: j }; });
      });
    });
  }
  var backend = {
    get: function (uid) { return fsFetch('GET', docUrl(uid)).then(function (r) { if (r.status === 404) return null; if (r.status !== 200) throw fsErr(r); var f = r.json.fields || {}; return { blob: (f.blob || {}).stringValue, rev: r.json.updateTime }; }); },
    put: function (uid, rec, expect) {
      var q = ['schema', 'device', 'updatedAt', 'blob'].map(function (k) { return 'updateMask.fieldPaths=' + k; });
      q.push(expect ? 'currentDocument.updateTime=' + encodeURIComponent(expect) : 'currentDocument.exists=false');
      var f = { schema: { integerValue: String(rec.schema || 1) }, device: { stringValue: rec.device || '' }, updatedAt: { stringValue: rec.updatedAt }, blob: { stringValue: rec.blob } };
      return fsFetch('PATCH', docUrl(uid) + '?' + q.join('&'), { fields: f }).then(function (r) { if (r.status !== 200) throw fsErr(r); return { rev: r.json.updateTime }; });
    }
  };
  function fsErr(r) { var st = (r.json.error || {}).status, e = new Error('firestore ' + r.status); e.code = (r.status === 409 || st === 'ABORTED' || st === 'FAILED_PRECONDITION') ? 'conflict' : (r.status === 429 || st === 'RESOURCE_EXHAUSTED') ? 'quota' : 'error'; return e; }

  function deviceId() { try { var d = root.localStorage.getItem('studyHallDemo_device'); if (!d) { d = Math.random().toString(36).slice(2, 10); root.localStorage.setItem('studyHallDemo_device', d); } return d; } catch (e) { return ''; } }
  /* Deleting an account must never leave a subscription running, and only the server knows if there is one. Answers 'none', 'stopped' (it will not renew) or null (no usable answer). */
  function askPremium(what, token, ms) {
    var base = String((root.STUDYHALL_CONFIG || {}).videoApi || '').replace(/\/+$/, ''), stop = new AbortController(), t = setTimeout(function () { stop.abort(); }, ms);
    return fetch(base + '/premium/' + what, { method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: '{}', redirect: 'error', cache: 'no-store', signal: stop.signal })
      .then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { return j && j.nothing === true ? 'none' : j && (j.renews === false || j.ok === true) ? 'stopped' : null; }).catch(function () { return null; })
      .then(function (x) { clearTimeout(t); return x; });
  }
  var removing = null; /* the sign-in whose account this tab is deleting right now. Until that ends, nothing else can be done with the account here: a sign-out in between would lose the plans. */
  var slow = false, noCopy = false, OTHER_TAB = 'This account is already being deleted in another tab. If that tab is closed, try again in a minute.';
  var NOT_STOPPED = 'Nothing was deleted. We could not make sure that Premium stops renewing. Try again in a few minutes, or email studymeadow.helpdesk@gmail.com.';
  function getEngine() { var owner = session; if (!engine) engine = S.createEngine({ manualCommit: true, valid: function () { return current(owner) && !deleting(owner) && !removing; }, backend: backend, uid: session.uid, store: store(session.shared), deviceId: deviceId() }); return engine; }
  var hasData = function (st) { return !!(st && st.subjects && st.subjects.length); };
  var hasWork = function (st) { return hasData(st) || ['quickTasks', 'assignments'].some(function (k) { return (st[k] || []).length; }) || Object.keys(st.activity || {}).length > 0; };
  var snap = function () { return JSON.stringify(S.syncable(host.getState())); };

  /* One sync round. Adopts the merged state only if the student did not change anything while it was running. */
  function syncNow(opts) {
    opts = opts || {}; if (removing) return Promise.resolve(null); /* nothing goes up while the account is being deleted */
    if (current(session) && session.emailVerified && deleting(session)) {
      var running = deletionRunning(session);
      if (running) { clearTimeout(timer); timer = setTimeout(function () { syncNow(); }, 61000); }
      if (opts.force) { ui.msg = ''; ui.err = running ? 'Saving to your account is paused because this account was being deleted a moment ago. It starts again within a minute if the account still exists.' : deleting(session) === 'half' ? HALF_DELETED : NOT_FINISHED; host.render(); }
      return Promise.resolve(null);
    }
    /* While the student has not answered "combine or keep the account's plans" (or "add this device's plans?"), nothing is uploaded, even when signing out. */
    if (!current(session) || !session.emailVerified || ui.choice || ui.addGuest || ui.starting || ui.ended || (ui.answering && !opts.decided) || (ui.busy && !opts.force)) return Promise.resolve(null);
    dirtyAt = 0; var looks = function () { return [ui.msg, ui.err, !!ui.choice, !!ui.confirmSignOut].join('|'); }, was;
    /* base first, then this device's plans including what another tab just stored: tabs store plans first and the base second, so the base read here is never the newer one */
    var sess = session, eng = getEngine(), base = eng.base && eng.base(); /* the checks are for a browser that still holds an older sync.js or app.js */ if (host.refresh) host.refresh();
    var before = snap(), beforeSt = JSON.parse(before), local = S.syncable(host.getState());
    if (opts.force) { ui.msg = 'Saving to your account...'; ui.err = ''; host.render(); } was = looks();
    var held = false, guard = !opts.decided && !eng.baseExists() ? function (r) { if (r && !eng.baseExists() && hasWork(opts.local || local)) { held = true; return true; } return false; } : null;
    var began = roundAt = Date.now(), over = function () { if (roundAt === began) roundAt = 0; };
    return eng.sync(opts.local || local, base, undefined, guard).then(function (merged) {
      over();
      if (held && current(sess)) { ui.choice = true; ui.msg = ''; host.render(); return null; }
      if (!current(sess)) return null; /* signed out or switched account while syncing: drop the result, never write it into someone else's storage */
      lastSync = Date.now();
      if (merged) {
        opts.clean = snap() === before; /* false: something changed here meanwhile, so the account does not have it yet */
        if (opts.clean) { if (JSON.stringify(S.syncable(merged)) !== before) host.adopt(merged); }
        else { /* the student changed things while syncing: keep their newer edits on top of what came back; the next sync pushes them */
          var zero = { t: 0, s: {} }, b = { state: beforeSt, meta: zero }, l = S.stamp(host.getState(), b, zero, Date.now());
          host.adopt(S.merge(b, l, { state: S.syncable(merged), meta: zero }).state);
        }
        /* If this browser could not store the plans (full), the base on disk must stay the old one. Otherwise the next start would find them missing and delete them from the account. */
        if (eng.commit) eng.commit(merged, !host.isSaved || host.isSaved());
        if (host.synced) host.synced();
      }
      var s = getEngine().status().status; ui.msg = s === 'ok' ? 'Saved to your account just now.' : ''; ui.err = trouble(); if (merged) ui.choice = null;
      /* There is no button for this, so a save that failed is tried again without the student: after 30 s, then less often, up to every 10 minutes. */
      if (s === 'ok' && opts.clean && ui.confirmSignOut) ui.confirmSignOut = false; /* saved after all: nothing to warn about */
      if (ui.ended) misses = 0; else if (s === 'offline' || s === 'paused') schedule(Math.min(30000 * Math.pow(2, misses++), 600000)); else misses = 0;
      if (looks() !== was) { if (opts.force) host.render(); else host.update(); } /* a save in the background that changes nothing on screen leaves the page alone */
      return merged;
    }).then(null, function (e) { over(); throw e; });
  }
  var OFFLINE = 'Offline or busy. Your plans are safe on this device and we will keep trying.';
  /* What keeps this account from being saved, in words. Empty when nothing is known to be wrong. */
  function trouble() {
    if (deleting(session)) return deleting(session) === 'half' ? HALF_DELETED : NOT_FINISHED;
    if (ui.ended) return ENDED;
    var s = getEngine().status().status;
    return s === 'paused' ? 'Saving to your account is paused for now (free limit reached). Your plans are safe on this device and we will keep trying.' : s === 'toobig' ? 'Your plans are too big for your account. They are safe on this device. Press "Save a backup file" in Settings to keep a copy.' : s === 'offline' ? OFFLINE : '';
  }
  /* While the sign-out warning is open, no other message may take its place: it says that work would be lost. */
  function errText() { return ui.confirmSignOut ? unsavedText() : ui.err; }
  var misses = 0, dirtyAt = 0; /* failed saves in a row; the first change that is not saved yet */
  function schedule(ms) {
    clearTimeout(timer);
    timer = setTimeout(function () { if (current(session) && session.emailVerified && (ui.busy || ui.starting || ui.answering)) return schedule(); syncNow(); }, ms || 60000);
  }
  /* A minute after the last change, but never more than three minutes after the first: a student who keeps typing is saved too. */
  function changed() { if (!session || !session.emailVerified) return; var now = Date.now(); if (!dirtyAt) dirtyAt = now; schedule(Math.max(1000, Math.min(60000, dirtyAt + 180000 - now))); }
  /* Fetches what other devices saved, if this device last asked longer ago than `age`. Otherwise it asks once that time is up. */
  var pullTimer = null, roundAt = 0, checkAt = 0; /* roundAt: when the running save began; checkAt: when the account was last asked after a reload */
  /* The check after a reload failed and waits for its next turn: ask now, because the student is here. Answers whether it was waiting. */
  function recheck(gap) { if (removing || !waiting || !current(waiting.owner)) return false; if (Date.now() - checkAt >= gap) startCheck(waiting.owner); return true; }
  function pullSoon(age) {
    if (!document.hidden && recheck(15000)) return;
    if (roundAt && Date.now() - roundAt < 30000) return; /* one is under way */
    if (!session || !session.emailVerified || document.hidden) return; var wait = lastSync + age - Date.now(); clearTimeout(pullTimer);
    if (wait <= 0) syncNow(); else pullTimer = setTimeout(function () { if (!document.hidden && Date.now() - lastSync >= age) syncNow(); }, wait + 50);
  }

  function guestState() { try { var r = root.localStorage.getItem(S.keys.guest); return r ? JSON.parse(r) : null; } catch (e) { return null; } }
  /* What this device keeps after an account is deleted: the account's plans and the guest plans. A plan that is in both and was changed as a guest since it was added to the account is kept twice. */
  function plansToKeep(st) {
    var g = guestState() || {}, added = {}, mine = {}, acct = JSON.parse(JSON.stringify(st));
    try { (JSON.parse(root.localStorage.getItem(S.keys.backup) || '{}').subjects || []).forEach(function (x) { added[x.id] = JSON.stringify(x); }); } catch (e) {}
    var both = S.merge(null, { state: acct, meta: { t: 1, s: {} } }, { state: g, meta: { t: 0, s: {} } }).state;
    var out = Object.assign({}, g, acct, both); out.subjects = (acct.subjects || []).slice();
    out.subjects.forEach(function (x) { mine[x.id] = JSON.stringify(x); });
    (g.subjects || []).forEach(function (x) {
      var text = JSON.stringify(x); if (!mine[x.id]) out.subjects.push(x);
      else if (mine[x.id] !== text && added[x.id] !== text) out.subjects.push(Object.assign({}, x, { id: x.id + '-guest-' + Date.now().toString(36), name: x.name + ' (guest copy)' }));
    });
    return JSON.stringify(out);
  }
  /* The plans stored on this device are missing or damaged. Without the base, sync only adds what the account has; with it, every missing plan would count as deleted. */
  function dropBase() { try { store(session.shared).removeItem(S.keys.base(session.uid)); } catch (e) {} engine = null; }
  function acctKey() { return S.keys.account(session.uid); }

  /* Another tab of this sign-in already answered "add this device's plans?". */
  function answeredElsewhere() { var s = current(session) && readSession(); if (!s || s.askGuest !== false) return false; session.askGuest = false; return true; }
  /* After a successful sign-in or sign-up. Moves the app onto this account's local storage, then syncs. */
  function begin(guestChoice) {
    if (session.askGuest) answeredElsewhere();
    var st = store(session.shared), key = acctKey(), local = null;
    try { var r = st.getItem(key); local = r ? JSON.parse(r) : null; } catch (e) {}
    if (!local || !Array.isArray(local.subjects)) { local = null; dropBase(); }
    /* askGuest is kept with the sign-in: true while "add this device's plans?" waits for an answer (also after a reload), false once answered. */
    if (!session.shared && session.askGuest !== false && (!local || session.askGuest || (!hasWork(local) && !getEngine().baseExists()))) {
      var g = guestState();
      if (hasData(g)) {
        if (guestChoice === 'add') {
          local = local && hasWork(local) ? Object.assign({}, g, local, S.merge(null, { state: local, meta: { t: 1, s: {} } }, { state: g, meta: { t: 0, s: {} } }).state) : g; dropBase(); /* after a reload the student may already have added something to the account's own plans: keep both */
          try { root.localStorage.setItem(S.keys.backup, JSON.stringify(g)); } catch (e) {}
        } else if (!guestChoice) { session.askGuest = true; saveSession(); ui.addGuest = true; ui.busy = false; ui.msg = ''; host.render(); return Promise.resolve(null); }
      }
    }
    if (host.pauseTimer) host.pauseTimer(key); /* a guest timer left running would count these hours for the guest */
    host.switchStore(st, key, local);
    if (!host.isSaved || host.isSaved()) { session.askGuest = false; saveSession(); } /* only once the plans are stored here: with a full browser the question comes back at the next start */
    var owner = session, mine = ++firstSeq; /* firstSeq: once a retry has started, an older first read may no longer change the account's status */
    ui.unread = true; ui.starting = true; /* unread: nothing is known about this account yet; starting: until the account has been read and the combine question decided, nothing uploads (not even on sign-out) */
    setTimeout(function () { if (current(owner) && ui.starting) { firstSeq++; tries = 0; startCheck(owner); } }, 31000); /* a first read that never answers is tried again on its own */
    return lookup().then(function (ok) {
      requireCurrent(owner);
      if (!ok) { if (current(owner)) ui.starting = ui.unread = false; ui.msg = ui.unsent ? '' : 'We sent you a verification email. Open it and tap the link. When you come back to this tab we will notice on our own.'; if (ui.unsent) ui.err = UNSENT; host.render(); return null; }
      return backend.get(session.uid).then(function (remote) {
        if (current(owner)) ui.starting = ui.unread = false;
        requireCurrent(owner);
        if (remote && hasData(host.getState()) && !getEngine().baseExists()) { ui.choice = true; host.render(); return null; }
        return syncNow({ force: true });
      }, function (e) {
        /* The account could not be read, so the combine question cannot be asked yet: go back to "not confirmed" (nothing uploads), and the student tries again. */
        if (current(owner) && mine === firstSeq) { session.emailVerified = false; saveSession(); }
        throw e;
      });
    }).then(null, function (e) { if (current(owner)) ui.starting = false; throw e; });
  }
  var UNSENT = 'Your account was created, but the verification email could not be sent. Press "Send email again".';
  var tries = 0, firstSeq = 0, waiting = null; /* waiting: the first check that failed and is due to be tried again */
  function startCheck(owner) {
    /* Bound to the login that was open at the reload: a retry never runs for another account. */
    if (waiting) { clearTimeout(waiting.timer); waiting = null; }
    if (!current(owner)) return; checkAt = Date.now();
    if (removing) { waiting = { owner: owner, timer: setTimeout(function () { startCheck(owner); }, 15000) }; return; } /* a deletion goes first; if it fails, the check goes on */
    var unsure = function () { return !!(session === owner && hasWork(host.getState()) && !getEngine().baseExists()); };
    var over = false; /* one attempt: it ends once, by an answer, an error or the 30 second limit */
    var again = function () { if (over) return; over = true; clearTimeout(limit); if (!current(owner)) return; waiting = { owner: owner, timer: ui.ended ? 0 : setTimeout(function () { startCheck(owner); }, ++tries < 4 ? 15000 : Math.min(60000 * (tries - 3), 600000)) }; var say = ui.ended ? ENDED : OFFLINE; if (!removing && !ui.busy && (!ui.err || ui.err === OFFLINE) && ui.err !== say) { ui.err = say; host.update(); } };
    var reached = function () { if (ui.err === OFFLINE || ui.err === ENDED) ui.err = ''; };
    var limit = setTimeout(again, 30000); /* a request that never answers must not block syncing for good */
    lookup().then(function (ok) {
      if (over) return null; if (removing) return again(); over = true; clearTimeout(limit); reached(); ui.unread = false;
      if (!ok) { if (current(owner)) { ui.starting = false; ui.busy = false; } if (host.unverified) host.unverified(); host.render(); return null; }
      /* After a reload the question is gone from memory: ask again when both this device and the account hold plans and nothing has been combined yet. */
      over = false; limit = setTimeout(again, 30000);
      return backend.get(owner.uid).then(function (remote) {
        if (over) return null; if (removing) return again(); over = true; clearTimeout(limit);
        if (!current(owner)) return null;
        ui.starting = false; ui.busy = false;
        if (remote && unsure()) { ui.choice = true; host.render(); return null; }
        return syncNow();
      }, again);
    }, again).then(null, again);
  }
  function fail(e) { ui.busy = false; ui.err = session && !current(session) ? '' : nice(e && e.code); ui.msg = ''; host.render(); }

  /* The answer to the combine question. Without a result, for whatever reason, the question stays open, unless another tab has settled it. */
  function answer(opts) {
    var sess = session, end = function (m) { ui.answering = false; if (!m && current(sess) && !getEngine().baseExists()) ui.choice = true; /* a base: another tab answered meanwhile */ }; ui.choice = null; ui.answering = true; opts.force = opts.decided = true;
    return syncNow(opts).then(function (m) { end(m); host.render(); }, function (e) { end(null); fail(e); });
  }
  var acts = {
    signUp: function (shared) { return account('signUp', shared, true); },
    signIn: function (shared) { return account('signInWithPassword', shared, false); },
    confirmEmail: function () {
      var code = ui.verifyCode; if (!code) return; ui.busy = true; host.render();
      return post(IT + 'accounts:update?key=' + encodeURIComponent(cfg.apiKey), { oobCode: code }).then(function () {
        ui.verifyCode = ''; ui.err = '';
        if (session) { ui.msg = 'Email confirmed.'; return begin().then(function () { ui.busy = false; host.render(); }, fail); }
        ui.busy = false; ui.msg = 'Email confirmed. Now sign in below.'; host.render();
      }, function (e) { ui.verifyCode = ''; ui.busy = false; if (session && session.emailVerified) { ui.err = ''; ui.msg = 'Your email is already confirmed.'; host.render(); return; } ui.err = 'That confirmation link was already used or has expired. If you are signed in, press "I have verified my email". Otherwise sign in and press "Send email again".'; ui.msg = ''; host.render(); });
    },
    newPassword: function () {
      var code = ui.resetCode, pw = (document.getElementById('acctNewPw') || {}).value || ''; if (!code) return;
      if (pw.length < 6) { ui.err = 'Use a password with at least 6 characters.'; host.render(); return; }
      ui.busy = true; host.render();
      return post(IT + 'accounts:resetPassword?key=' + encodeURIComponent(cfg.apiKey), { oobCode: code, newPassword: pw }).then(function () {
        ui.resetCode = ''; ui.busy = false; ui.err = ''; ui.msg = session ? 'Password changed.' : 'Password changed. Now sign in with the new password.'; host.render();
      }, function () { ui.resetCode = ''; ui.busy = false; ui.err = 'That reset link was already used or has expired. Use "Forgot password" to get a new one.'; ui.msg = ''; host.render(); });
    },
    pasteLink: function () {
      var raw = ((document.getElementById('acctLink') || {}).value || '').trim(), code = '';
      try { code = new URL(raw).searchParams.get('oobCode') || ''; } catch (e) {}
      if (!code && /^[A-Za-z0-9_-]{20,}$/.test(raw)) code = raw;
      if (!code) { ui.err = 'Paste the whole link from the email (it starts with https://).'; host.render(); return; }
      ui.verifyCode = code; return acts.confirmEmail();
    },
    verified: function () { ui.busy = true; host.render(); return begin().then(function () { ui.busy = false; host.render(); }, fail); },
    /* The same person signs in again without leaving: what is on screen is kept, also on a shared computer. */
    again: function () {
      var sess = session, pw = (document.getElementById('acctAgainPw') || {}).value || ''; if (!pw) { ui.err = 'Enter your password.'; host.render(); return; }
      ui.busy = true; ui.err = ui.msg = ''; host.render();
      return post(IT + 'accounts:signInWithPassword?key=' + encodeURIComponent(cfg.apiKey), { email: sess.email, password: pw, returnSecureToken: true }).then(function (j) {
        requireCurrent(sess); var n = fromAuth(j, sess.email); if (n.uid !== sess.uid) { ui.busy = false; ui.err = 'That email now belongs to a different account. Save a backup file in Settings, then sign out.'; host.render(); return; }
        ui.busy = false; takeTokens(n); saveSession(); host.render(); resume();
      }).then(null, fail);
    },
    resend: function () { return refresh(true).then(function (t) { return post(IT + 'accounts:sendOobCode?key=' + encodeURIComponent(cfg.apiKey), { requestType: 'VERIFY_EMAIL', idToken: t }); }).then(function () { ui.unsent = session.unsent = false; saveSession(); ui.msg = 'Verification email sent again.'; ui.err = ''; host.render(); }, fail); },
    reset: function () {
      var em = (document.getElementById('acctEmail') || {}).value || ''; if (!em.trim()) { ui.err = 'Type your email above first.'; host.render(); return; }
      return post(IT + 'accounts:sendOobCode?key=' + encodeURIComponent(cfg.apiKey), { requestType: 'PASSWORD_RESET', email: em.trim() }).then(function () { ui.msg = 'If that email has an account, a reset link is on its way.'; ui.err = ''; host.render(); }, function (e) { if (e && e.code === 'EMAIL_NOT_FOUND') { ui.msg = 'If that email has an account, a reset link is on its way.'; ui.err = ''; host.render(); } else fail(e); });
    },
    /* Leaves a link from an email aside (it keeps working), so that the student can sign in. */
    dropLink: function () { ui.resetCode = ui.verifyCode = ''; ui.err = ui.msg = ''; host.render(); },
    stay: function () { outSeq++; ui.confirmSignOut = false; ui.msg = ''; ui.err = session ? trouble() : ''; host.render(); }, /* also stops a sign-out that still waits for an answer */
    addGuest: function () { ui.addGuest = false; ui.busy = true; host.render(); return begin('add').then(function () { ui.busy = false; host.render(); }, fail); },
    skipGuest: function () { ui.addGuest = false; ui.busy = true; host.render(); return begin('skip').then(function () { ui.busy = false; host.render(); }, fail); },
    signOutAnyway: function () { return signOut(true, 'Signed out. Changes that were not saved to your account were discarded.'); },
    /* While an answer is carried out no other save may start: without a base it would ask the same question again. If it fails, the question stays open. */
    combine: function () { return answer({}); },
    cloud: function () {
      /* Nothing on this device counts, so nothing may look deleted: no base. This device's plans are replaced only once the account's have arrived: an empty list stored in between would look like deletions to another tab. */
      dropBase();
      return answer({ local: { subjects: [], quickTasks: [], assignments: [], activity: {}, settings: {}, logged: {} } });
    },
    signOut: function () { return signOut(); },
    del: function () {
      if (removing) return;
      if (deletionRunning(session)) { ui.confirmDelete = false; ui.msg = ''; ui.err = OTHER_TAB; host.render(); return; }
      if (!ui.confirmDelete) { ui.confirmDelete = true; host.render(); return; }
      /* Set the plans aside before anything is deleted, away from the guest plans so nobody else is offered them. If there is no room, say so and let the student decide. */
      var sess = session, cloudGone = false, drop = sess.shared, KEEP = 'studyHallDemo_v1_keep_' + sess.uid, saved = null, agreed = ui.err === NO_ROOM;
      if (!drop) {
        try { saved = plansToKeep(host.getState()); root.localStorage.setItem(KEEP, saved); }
        catch (e) { saved = null; if (!agreed) { ui.msg = ''; ui.err = NO_ROOM; host.render(); return; } drop = true; }
      }
      var forget = function () { try { root.localStorage.removeItem(KEEP); } catch (e) {} };
      /* Before Premium is sold nobody can have a subscription, so a missing answer changes nothing. After that, nothing is deleted without one. premiumSold in app.js remembers that for good: members stay when the flags are turned off again. */
      var sold = typeof root.flag === 'function' && (!!(root.STUDYHALL_CONFIG || {}).premiumSold || root.flag('billing') || root.flag('premiumPay')), premium = null, token;
      removing = sess; slow = false; noCopy = drop; var mark = ''; var slowly = setTimeout(function () { slow = true; if (removing === sess) host.render(); }, 20000); ui.confirmDelete = ui.confirmSignOut = false; ui.err = ui.msg = ''; ui.busy = true; host.render();
      /* One fresh token, taken before anything is removed, does both steps. A sign-in in another tab must not stop this halfway: that would leave a login without its data. */
      return refresh(true).then(function (t) {
        token = t; return askPremium('cancel', t, sold ? 20000 : 5000);
      }).then(function (answer) {
        var t = token; premium = answer; if (sold && !premium) { var e = new Error('premium'); e.premium = true; throw e; }
        requireCurrent(sess); /* nothing is gone yet: if another tab changed accounts during the question, stop here */
        if (deletionRunning(sess)) { var other = new Error('other tab'); other.tab = true; throw other; }
        mark = 'busy ' + Date.now(); setDeleting(sess, mark);
        return fetch(docUrl(sess.uid), { method: 'DELETE', headers: { Authorization: 'Bearer ' + t } }).then(function (r) {
          if (!r.ok && r.status !== 404) throw new Error('delete ' + r.status);
          cloudGone = true;
          var login = function () { return post(IT + 'accounts:delete?key=' + encodeURIComponent(cfg.apiKey), { idToken: t }); };
          /* No answer: it may have worked, so ask once more. A login that is gone is what we wanted. */
          return login().catch(function (e) { if (e && e.code) throw e; return login(); }).catch(function (e) { if (!e || e.code !== 'USER_NOT_FOUND') throw e; });
        });
      })
        .then(function () {
          clearTimeout(slowly); removing = null;
          if (session !== sess) { forget(); setDeleting(sess, ''); return; } /* the locked card and signOut() prevent this. If it ever happens, what is on screen belongs to someone else: leave every stored plan alone */
          if (sold || premium === 'stopped') askPremium('leave', token, 20000).then(function (ok) { if (!ok) askPremium('leave', token, 20000); }); /* ends it now. Renewal is already off, so nothing waits for this */
          var kept = typeof root.flag === 'function' && root.flag('aiPlans') ? ' If you used Premium, a small record of it stays for about a year (see the privacy policy).' : '';
          var lost = '', put = function (text) { try { root.localStorage.setItem(S.keys.guest, text); return true; } catch (e) { return false; } };
          var clear = function () { try { store(sess.shared).removeItem(S.keys.account(sess.uid)); store(sess.shared).removeItem('studyHallDemo_premium_' + sess.uid); store(sess.shared).removeItem('studyHallDemo_backup_' + S.keys.account(sess.uid)); store(sess.shared).removeItem(S.keys.base(sess.uid)); store(sess.shared).removeItem(S.keys.account(sess.uid) + '_corrupt_backup'); if (root.dropCopies) root.dropCopies(S.keys.account(sess.uid)); } catch (e) {} };
          if (!drop) {
            var latest = plansToKeep(host.getState()); forget(); /* its room is what the guest plans now need */
            if (!put(latest)) { clear(); if (!put(latest)) { put(saved); lost = ' Changes made while the account was being deleted could not be kept.'; } }
          }
          clear();
          var msg = 'Your account and cloud data were deleted. ' + (sess.shared ? 'Plans from this shared session were not kept.' : drop ? 'Its plans were not kept on this device.' : 'Plans on this device were kept.') + lost + kept;
          ui.busy = false; return signOut(true, msg).then(function () { setDeleting(sess, ''); });
        }, function (e) {
          var moved = !cloudGone && !current(sess); clearTimeout(slowly); removing = null; if (!(e && e.tab)) forget(); ui.busy = false; ui.msg = ''; if (cloudGone || (mark && deleting(sess) === mark)) setDeleting(sess, cloudGone ? 'half' : ''); /* never the mark of a deletion that runs in another tab */
          ui.err = e && e.tab ? OTHER_TAB : moved ? 'Your sign-in changed in another tab, so this tab stopped deleting the account.' + (premium === 'stopped' ? ' Premium will not renew.' : '') : e && e.premium ? NOT_STOPPED : nice(e && e.code) + ' ' + (cloudGone ? HALF_DELETED : 'Your account was not deleted.') + (premium === 'stopped' ? ' Premium will not renew.' : ''); host.render();
        });
    }
  };
  function account(kind, sharedArg, isNew) {
    var em = ((document.getElementById('acctEmail') || {}).value || '').trim(), pw = (document.getElementById('acctPw') || {}).value || '', shared = (document.getElementById('acctShared') || {}).checked;
    if (isNew && !(document.getElementById('acctAge') || {}).checked) { ui.err = 'Accounts are for people 18 or older. Tick the box to confirm that and that you have read the privacy policy, or keep using StudyMeadow without an account (no sign-in needed).'; host.render(); return; }
    if (!em || !pw) { ui.err = 'Enter your email and password.'; host.render(); return; }
    ui.busy = true; ui.err = ''; ui.msg = 'Working...'; host.render();
    var previous = readSession();
    return post(IT + 'accounts:' + kind + '?key=' + encodeURIComponent(cfg.apiKey), { email: em, password: pw, returnSecureToken: true }).then(function (j) {
      var sendEmail = function () { return post(IT + 'accounts:sendOobCode?key=' + encodeURIComponent(cfg.apiKey), { requestType: 'VERIFY_EMAIL', idToken: j.idToken }); };
      /* The account exists even when this tab cannot use it, so its verification email still has to go out. */
      var stop = function (problem) {
        var show = function (created) { ui.busy = false; ui.msg = ''; ui.err = created + problem; host.render(); };
        if (!isNew) return show('');
        return sendEmail().then(function () { show('Your account was created and we sent a verification email. '); }, function () { show('Your account was created. After signing in, choose Send email again. '); });
      };
      var saved = readSession();
      if (saved?.uid !== previous?.uid || saved?.loginId !== previous?.loginId || saved?.shared !== previous?.shared) return stop('Your sign-in changed in another tab. Reload before signing in again.');
      session = fromAuth(j, em); session.signedInAt = Date.now(); session.loginId = Array.from(root.crypto.getRandomValues(new Uint32Array(4))).join('-'); session.shared = !!shared; session.emailVerified = false;
      if (!saveSession()) { session = null; return stop('Could not save your sign-in. Check browser storage and sign in again.'); }
      if (!deletionRunning(session)) setDeleting(session, ''); engine = null; ui.ended = false; lastActive = Date.now();
      var owner = session;
      var go = function () { requireCurrent(owner); return begin().then(function () { ui.busy = false; host.render(); }); };
      /* The account exists from here on, so this tab moves to its plans whether or not the email went out. Otherwise the guest's plans would be taken for the account's. */
      if (isNew) return Promise.race([sendEmail().then(function () { return true; }, function () { return false; }), new Promise(function (late) { setTimeout(function () { late(false); }, 10000); })]).then(function (sent) { ui.unsent = session.unsent = !sent; saveSession(); return go(); });
      return go();
    }).then(null, fail);
  }
  /* Trying again only helps when a save can happen at all. */
  function tooBig() { return getEngine().status().status === 'toobig'; }
  function canSave() { return !!(session && session.emailVerified && !ui.choice && !ui.addGuest && !ui.ended && !deleting(session) && !tooBig()); }
  function unsavedText() {
    if (canSave()) return 'Your latest changes are not saved to your account yet. Check your connection and try again, or sign out anyway and lose them.';
    var why = ui.ended ? 'your sign-in has ended (you can sign in again after pressing "Stay signed in")' : !session.emailVerified ? 'your email is not confirmed' : ui.choice || ui.addGuest ? 'there is a question about your plans to answer first' : tooBig() ? 'your plans are too big for it (you can save a backup file below)' : 'saving to your account is paused';
    return 'Your latest changes are not saved to your account yet, because ' + why + '. Stay signed in to keep them, or sign out anyway and lose them.';
  }
  var outSeq = 0; /* the newest sign-out attempt; an older one that ends later does nothing */
  function signOut(skipSync, message) {
    var done = function () {
      var shared = session && session.shared, uid = session && session.uid;
      /* Shared computer: every StudyMeadow key in this tab goes, the account's backup date too. */
      var tidy = function () { if (!shared || !uid) return; try { Object.keys(root.sessionStorage).forEach(function (k) { if (/^studyHallDemo_/.test(k)) root.sessionStorage.removeItem(k); }); } catch (e) {} };
      clearTimeout(timer); clearTimeout(pullTimer); misses = dirtyAt = 0;
      clearSession(); ui = { busy: false, msg: message || 'Signed out.', err: '', choice: null, confirmDelete: false, addGuest: false, confirmSignOut: false };
      host.switchStore(root.localStorage, S.keys.guest, null); tidy(); host.render(); /* tidy last: closing the account's screens must not write anything back */
    };
    if (!session || removing) return Promise.resolve();
    if (skipSync) { done(); return Promise.resolve(); }
    var sess = session, tries = 3, mine = ++outSeq; if (ui.confirmSignOut) { ui.confirmSignOut = false; ui.err = ''; host.render(); } /* "Try again" */
    if (host.pauseTimer) host.pauseTimer(); /* a running timer is not synced: record its time first */
    var round = function () {
      var o = { force: true };
      return syncNow(o).then(function (m) { return m && !o.clean && current(sess) && --tries > 0 ? round() : !!(m && o.clean); });
    };
    /* A server that never answers must not hold the student here. The requests themselves go on, because a big upload on a slow line can take longer; a late answer still counts. */
    var late = false, slow = new Promise(function (done) { setTimeout(function () { late = true; done(false); }, WAIT_MS); });
    /* A reload's first check (a second or so) comes first: signing out in that moment waits for it instead of showing the unsaved-changes warning. */
    var waitStart = function () { return new Promise(function (res) { var n = 0; (function chk() { if (!(ui.starting || ui.answering) || !current(sess) || ++n > 40) res(); else setTimeout(chk, 250); })(); }); };
    recheck(0); /* also "Try again": the next turn may be minutes away */
    var saving = session.emailVerified ? waitStart().then(function () { return current(sess) ? round() : false; }) : Promise.resolve(false);
    saving.then(function (clean) { if (late && clean && current(sess) && ui.confirmSignOut) { ui.confirmSignOut = false; ui.err = ''; host.render(); } });
    return Promise.race([saving, slow]).then(function (clean) {
      if (removing || !current(sess) || mine !== outSeq) return; /* a deletion that began while this waited goes first */
      var saved = clean && !deleting(sess), kept = !sess.shared && (!host.isSaved || host.isSaved()); /* kept: this browser stores the latest changes and keeps them */
      /* on a shared computer sign-out deletes the local copy: never do that silently if the latest edits are not in the cloud */
      var agreed = (getEngine().base() || {}).state || {}; /* what the account had last: deleting all of it is a change too */
      if (!kept && !saved && (hasWork(host.getState()) || hasWork(agreed))) { ui.confirmSignOut = true; ui.err = unsavedText(); ui.msg = ''; host.render(); return; }
      done();
    });
  }

  /* Public */
  function card() {
    var e = host.esc, inp = 'style="max-width:320px;width:100%"';
    var h = '<div class="card" style="max-width:640px" id="acctCard"><h2>Account</h2>';
    if (!ready()) return h + '<div class="small">Accounts are not configured on this site.</div></div>';
    if (session && !current(session)) return h + (ui.err ? '<p role="alert">' + e(ui.err) + '</p>' : '') + '<p role="alert">Your sign-in changed in another tab, so nothing is saved to an account from here. Save any edits on this device before reloading.</p></div>';
    if (removing) return h + '<div class="small" role="status">Deleting your account. ' + (slow ? 'This is taking longer than usual. You can reload this page' + (noCopy ? '.' : ': your plans stay on this device.') : 'Keep this page open.') + '</div><div class="flex mt"><button class="btn btn-small" disabled>Sign out</button><button class="btn btn-small" disabled>Delete my account</button></div></div>';
    if (errText()) h += '<div class="small" role="alert" style="color:#d33">' + e(errText()) + '</div>';
    if (ui.msg) h += '<div class="small" role="status">' + e(ui.msg) + '</div>';
    if (ui.resetCode) h += '<div class="panel mt"><b>Choose a new password</b><div class="mt"><label class="label" for="acctNewPw">New password</label><input id="acctNewPw" type="password" autocomplete="new-password" ' + inp + '></div><div class="flex mt"><button class="btn" onclick="acct(\'newPassword\')"' + (ui.busy ? ' disabled' : '') + '>Set new password</button></div></div>';
    if (ui.verifyCode) h += '<div class="panel mt"><b>Confirm your email</b><div class="small">Press the button to finish verifying your email address.</div><div class="flex mt"><button class="btn" onclick="acct(\'confirmEmail\')"' + (ui.busy ? ' disabled' : '') + '>Confirm my email</button></div></div>';
    if (session && ui.addGuest) {
      h += '<div class="panel mt"><b>Add the plans on this device to your account?</b><div class="small">This device already has plans (made before you signed in). Only choose Add if they are yours.</div><div class="flex mt"><button class="btn" onclick="acct(\'addGuest\')">Add my plans</button><button class="btn btn-small" onclick="acct(\'skipGuest\')">Start with my account only</button></div></div>';
    } else if (session) {
      h += '<div class="mt">Signed in as <b>' + e(session.email) + '</b>' + (session.shared ? ' <span class="small">(shared computer: nothing is kept here after you sign out)</span>' : '') + '</div>';
      if (ui.confirmSignOut) h += '<div class="flex mt">' + (canSave() ? '<button class="btn" onclick="acct(\'signOut\')">Try again</button>' : '') + '<button class="btn' + (canSave() ? ' btn-small' : '') + '" onclick="acct(\'stay\')">Stay signed in</button><button class="btn btn-small" onclick="acct(\'signOutAnyway\')">Sign out anyway</button></div>';
      else if (ui.ended) h += '<div class="panel mt"><b>Sign in again</b><div class="small">Your plans and latest changes stay here.</div><div class="mt"><label class="label" for="acctAgainPw">Password</label><input id="acctAgainPw" type="password" autocomplete="current-password" ' + inp + '></div><div class="flex mt"><button class="btn" onclick="acct(\'again\')"' + (ui.busy ? ' disabled' : '') + '>Sign in again</button></div></div>';
      else if (ui.choice) h += '<div class="panel mt"><b>This device and your account both have plans.</b><div class="small">Combining keeps everything from both. Nothing is deleted.</div><div class="flex mt"><button class="btn" onclick="acct(\'combine\')">Combine both (recommended)</button><button class="btn btn-small" onclick="acct(\'cloud\')">Use my account copy only</button></div></div>';
      else if (!session.emailVerified) h += '<div class="flex mt"><button class="btn" onclick="acct(\'verified\')">I have verified my email</button><button class="btn btn-small" onclick="acct(\'resend\')">Send email again</button></div><div class="small mt">Tap the link in the email, then come back here. This page checks by itself. If the link page says "already used", that is fine: your email is probably confirmed already.</div>';
      else if (!ui.err) h += '<div class="small mt" id="acctAuto">Your plans save to your account by themselves. Sign in on another device and they are there too.</div>';
      h += '<div class="flex mt"><button class="btn btn-small" onclick="acct(\'signOut\')">Sign out</button><button class="btn btn-small" onclick="acct(\'del\')">' + (ui.confirmDelete ? 'Really delete my account and cloud data?' : 'Delete my account') + '</button></div>';
      if (ui.confirmDelete && root.flag('premiumPay')) h += '<p class="small mt">Paid time that is left is lost, and plans made with Premium on this device become view only.</p>';
    } else if (root.flag('profileMenu')) {
      h += '<div class="small">Optional. With an account your plans are on every device you use (ages 18 and up). Without one, StudyMeadow works fully and stays in this browser only.</div><div class="flex mt"><button class="btn" onclick="pfAuth(\'up\')">Create account</button><button class="btn-ghost" onclick="pfAuth(\'in\')">Sign in</button></div>';
    } else {
      h += '<div class="small">Optional. Sign in to keep your plans on every device (accounts are for ages 18 and up). Without an account, StudyMeadow works fully and stays on this browser only.</div>';
      h += '<div class="mt"><label class="label" for="acctEmail">Email</label><input id="acctEmail" type="email" autocomplete="username" ' + inp + '></div><div class="mt"><label class="label" for="acctPw">Password</label><input id="acctPw" type="password" autocomplete="current-password" ' + inp + '></div>';
      h += '<label class="flex mt" style="flex-wrap:nowrap;align-items:flex-start"><input type="checkbox" id="acctShared" style="width:14px;height:14px;flex:none;margin-top:4px"> This is a shared computer (keep nothing here after I sign out)</label>';
      h += '<label class="flex mt" style="flex-wrap:nowrap;align-items:flex-start"><input type="checkbox" id="acctAge" style="width:14px;height:14px;flex:none;margin-top:4px"> <span>I am 18 or older and have read the <a href="privacy.html" target="_blank" rel="noopener">privacy policy</a> (needed to create an account)</span></label>';
      h += '<div class="flex mt"><button class="btn" onclick="acct(\'signIn\')"' + (ui.busy ? ' disabled' : '') + '>Sign in</button><button class="btn btn-small" onclick="acct(\'signUp\')"' + (ui.busy ? ' disabled' : '') + '>Create account</button><button class="btn btn-small" onclick="acct(\'reset\')">Forgot password</button></div>';
    }
    return h + '</div>';
  }
  /* Called before the app loads its state: which storage and key to use. */
  // The app also asks about storage when rendering backup reminders.
  // Only startup can bind a persisted login to this tab's study state.
  var initializedStorage = false;
  function storage() {
    if (!initializedStorage) { session = readSession(); initializedStorage = true; }
    return session ? { store: store(session.shared), key: S.keys.account(session.uid) } : null;
  }
  function init(h) {
    host = h; if (!ready() || !S) return api;
    lastActive = Date.now();
    root.addEventListener('storage', function (event) {
      if ((event.key === SESSION_KEY || event.key === null) && session && !current(session)) {
        clearTimeout(timer);
        if (root.toastSticky) root.toastSticky('Sign-in changed in another tab, so nothing is saved to an account from here. Save any edits before reloading.');
      } else if (event.key === SESSION_KEY && session && ui.ended && readSession().refreshToken !== session.refreshToken) { takeTokens(readSession()); host.update(); resume(); /* signed in again in another tab */
      } else if (event.key === SESSION_KEY && ui.addGuest && answeredElsewhere()) {
        /* The plans are stored just before the answer, so this tab now opens the same ones. */
        ui.addGuest = false; ui.busy = true; host.render(); begin().then(function () { ui.busy = false; host.render(); }, fail);
      } else if (event.newValue && ui.choice && current(session) && event.storageArea === store(session.shared) && event.key === S.keys.base(session.uid)) {
        /* Another tab combined the plans, or saved them just after this tab read the account. The plans are stored just before that note, so there is nothing left to ask. */
        ui.choice = null; host.update(); if (ui.busy) schedule(1000); else syncNow(); /* nobody pressed anything here: a playing video stays */
      }
    });
    try {
      var q = new URLSearchParams(root.location.search);
      var md = q.get('mode');
      if ((md === 'verifyEmail' || md === 'resetPassword') && q.get('oobCode')) {
        if (md === 'resetPassword') ui.resetCode = q.get('oobCode'); else ui.verifyCode = q.get('oobCode');
        q.delete('mode'); q.delete('oobCode'); q.delete('apiKey'); q.delete('lang'); q.delete('continueUrl');
        var qs = q.toString(); root.history.replaceState(null, '', root.location.pathname + (qs ? '?' + qs : '') + root.location.hash);
      }
    } catch (e) {}
    ['click', 'keydown'].forEach(function (t) { document.addEventListener(t, function () { var idle = Date.now() - lastActive > PULL_MS; lastActive = Date.now(); if (idle) pullSoon(60000); }, true); });
    setInterval(function () { if (session && session.shared && !ui.confirmSignOut && Date.now() - lastActive > IDLE_MS) signOut(false, 'Signed out after 30 minutes of no use.'); }, 60000);
    /* Waiting for the email link: when the student comes back to this tab, ask the server if the email is confirmed yet. While the tab stays open the check repeats, slower each time (10 s, 20 s, ... at most every 2 minutes), so an idle tab makes few requests. A confirmed email only needs the first upload: nothing is reloaded from storage, so unsaved changes are safe. */
    var watching = false, watchDelay = 10000;
    var watchVerify = function () {
      if (watching || !session || session.emailVerified || !current(session) || ui.busy || ui.choice || ui.addGuest || ui.verifyCode || ui.resetCode || document.hidden) return;
      watching = true; var owner = session;
      lookup().then(function (ok) {
        watching = false; if (session === owner && !ok && ui.unread) { ui.unread = false; ui.err = ''; host.render(); }
        if (!ok || session !== owner || ui.busy || ui.addGuest || ui.choice) return;
        ui.busy = true; ui.msg = ''; host.render();
        /* The same rule as signing in: if this account already has plans in the cloud (it was confirmed and used on another device) and this device has plans of its own, ask first. */
        return backend.get(session.uid).then(function (remote) {
          if (session !== owner || !current(owner)) return null;
          if (remote && hasData(host.getState()) && !getEngine().baseExists()) { ui.choice = true; ui.busy = false; host.render(); return null; }
          return syncNow({ force: true, adoptAlways: !getEngine().baseExists() });
        }).then(function () { ui.busy = false; host.render(); }, function (e) {
          /* The cloud could not be read, so the choice has not been made: go back to waiting, and try again on the next check. */
          if (session === owner && current(owner)) { session.emailVerified = false; ui.unread = true; saveSession(); }
          ui.busy = false; fail(e);
        });
      }, function () { watching = false; });
    };
    var watchSoon = function () { watchDelay = 10000; watchVerify(); };
    var watchTick = function () { watchVerify(); watchDelay = Math.min(watchDelay * 2, 120000); setTimeout(watchTick, watchDelay); };
    document.addEventListener('visibilitychange', watchSoon);
    root.addEventListener('focus', watchSoon);
    setTimeout(watchTick, watchDelay);
    document.addEventListener('visibilitychange', function () { if (document.hidden && session && session.emailVerified) syncNow(); else pullSoon(60000); });
    root.addEventListener('focus', function () { pullSoon(60000); });
    /* A tab that stays open in front of a student asks every 5 minutes. It stops after 30 minutes without a touch, and the next touch asks again. */
    setInterval(function () { if (Date.now() - lastActive < IDLE_MS && Date.now() - lastSync >= PULL_MS - 1000) pullSoon(0); }, 60000);
    /* back online: save what waited, right away */
    root.addEventListener('online', function () { if (removing) return; if (recheck(0)) return; if (current(session) && session.emailVerified && !ui.busy && !ui.starting && !ui.choice && !ui.addGuest) syncNow(); });
    /* Plans set aside by a deletion that was cut off: the account copy is still here, so the spare one only takes up room. */
    if (session && !deletionRunning(session)) { try { if (root.localStorage.getItem(S.keys.account(session.uid))) root.localStorage.removeItem('studyHallDemo_v1_keep_' + session.uid); } catch (e) {} }
    if (session && host.loadedOk && !host.loadedOk()) dropBase();
    if (session && session.unsent && !session.emailVerified) ui.unsent = true;
    if (session && deleting(session)) ui.err = deleting(session) === 'half' ? HALF_DELETED : NOT_FINISHED;
    if (session) {
      /* Until this first check ends, nothing may upload: the combine question is not known yet. If the account cannot be reached the check is simply tried again (every 15 s, then every minute), and the guard stays on: no upload, and no question that might offer to replace plans with an empty account. */
      if (session.askGuest && hasData(guestState())) ui.addGuest = true; /* the reload came before the answer: ask again, and the answer starts the first check */
      else { ui.starting = true; var firstOwner = session; setTimeout(function () { startCheck(firstOwner); }, 1200); }
    }
    return api;
  }
  /* What the profile menu and the sign-in screens draw from (profile.js). A copy: changing it changes nothing here. */
  function info() {
    return { ready: ready(), active: !!session, moved: !!(session && !current(session)), email: session ? session.email : '', shared: !!(session && session.shared), verified: !!(session && session.emailVerified), removing: !!removing, deleting: !!(session && deleting(session)),
      busy: !!(ui.busy || ui.answering), starting: !!ui.starting, unread: !!ui.unread, unsent: !!ui.unsent, ended: !!(session && ui.ended), err: errText() || '', msg: ui.msg || '', choice: !!ui.choice, addGuest: !!(session && ui.addGuest), confirmSignOut: !!ui.confirmSignOut, verifyCode: !!ui.verifyCode, resetCode: !!ui.resetCode };
  }
  var api = { info: info, uid: function () { return session && session.uid; }, store: function () { return session && store(session.shared); }, init: init, storage: storage, card: card, act: function (a, b) { if (removing) return; if (session && !current(session)) { host.render(); return; } var f = acts[a]; if (f) return f(b); }, changed: changed, accountId: function () { return current(session) ? session.uid : null; }, active: function () { return current(session); }, verified: function () { return !!(current(session) && session.emailVerified); }, token: function () { return refresh(false); }, wantsSettings: function () { return !!(ui.verifyCode || ui.resetCode || ui.addGuest); } };
  root.StudyHallAccounts = api;
})(window);
