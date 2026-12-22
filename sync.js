/* StudyMeadow sync engine, PHASE 1 (see ACCOUNTS_AND_SYNC_PLAN.md). Inert: nothing in app.js calls it yet and it makes no network calls.
   It holds the pure parts of cross-device sync so they can be tested before any account service exists:
   merge (three-way, no data loss), what is synced, local key names for accounts and shared computers, and a push/pull engine that talks to a
   backend object with get(uid) and put(uid, record, expectedRev). Tests use an in-memory mock backend; the real backend arrives in phase 2.
   Rules kept from CLAUDE.md: never change the shape of saved data (sync metadata lives beside the state, not inside it), never touch studyPlannerV2. */
(function (root) {
  'use strict';
  var SYNC_KEYS = ['subjects', 'quickTasks', 'assignments', 'activity', 'settings', 'logged'];
  var MAX_BLOB = 900000; /* the size limit in server/firestore.rules */
  var eq = function (a, b) { return JSON.stringify(a) === JSON.stringify(b); };
  var clone = function (o) { return o === undefined ? undefined : JSON.parse(JSON.stringify(o)); };
  var isObj = function (o) { return o && typeof o === 'object' && !Array.isArray(o); };

  /* The part of the state that is synced. Never: stopwatch (running timer is per device), caches, flags. File bodies are not in state (IndexedDB), and any
     leftover inline dataUrl is dropped so a document stays small. */
  function syncable(state) {
    var out = {};
    SYNC_KEYS.forEach(function (k) { if (state && state[k] !== undefined) out[k] = clone(state[k]); });
    (out.subjects || []).forEach(function (s) { (s.materials || []).forEach(function (m) { if (m && m.dataUrl) { m.dataUrl = null; m.syncedNameOnly = true; } }); });
    return out;
  }

  /* Three-way merge of arrays of items that have an identity. base may be undefined (first sign-in): then it is a plain union.
     Item only on one side: if it was in base, the other side deleted it (kept if this side changed it since); if not in base it is new, keep it. */
  function mergeList(base, local, remote, idOf, both) {
    var bm = {}, lm = {}, rm = {}, order = [];
    (base || []).forEach(function (x) { bm[idOf(x)] = x; });
    (local || []).forEach(function (x) { var i = idOf(x); lm[i] = x; order.push(i); });
    (remote || []).forEach(function (x) { var i = idOf(x); rm[i] = x; if (!(i in lm)) order.push(i); });
    var out = [], hasBase = Array.isArray(base);
    order.forEach(function (i) {
      var L = lm[i], R = rm[i], B = bm[i];
      if (L !== undefined && R !== undefined) {
        if (eq(L, R)) out.push(L);
        else if (hasBase && B !== undefined && eq(L, B)) out.push(R);
        else if (hasBase && B !== undefined && eq(R, B)) out.push(L);
        else out.push(both(L, R, B));
      } else if (L !== undefined) { if (!(hasBase && B !== undefined && eq(L, B))) out.push(L); }
      else if (R !== undefined) { if (!(hasBase && B !== undefined && eq(R, B))) out.push(R); }
    });
    return out;
  }
  var idOrKey = function (x) { return x && (x.id || x.key || JSON.stringify(x)); };

  /* Both sides changed the same thing. A field only one side changed since base keeps that change; the winner (w) decides the rest, and everything when there is no base. */
  function mergeFields(w, l, b) {
    var out = Object.assign({}, w); if (!isObj(b) || !isObj(l)) return out;
    Object.keys(Object.assign({}, w, l)).forEach(function (k) { if (eq(w[k], b[k]) && !eq(l[k], b[k])) { if (l[k] === undefined) delete out[k]; else out[k] = l[k]; } });
    return out;
  }
  /* Quick tasks and assignments: done on either side stays done. */
  function mergeItem(a, b, c, localWins) { var m = mergeFields(localWins ? a : b, localWins ? b : a, c), d = a.done ? a : b.done ? b : null; if (d && !m.done) { m.done = true; if (d.doneAt) m.doneAt = d.doneAt; } return m; }

  function mergeBlocks(win, lose, base, fresh) {
    // Same date, both sides changed: keep the winner's blocks, but never lose a finished block, logged time or practice answers from the other side, or blocks of a topic only that side has (fresh).
    var bm = {}; (base || []).forEach(function (b) { if (b && b.id) bm[b.id] = b; });
    var lm = {}; (lose || []).forEach(function (b) { if (b && b.id) lm[b.id] = b; });
    var wm = {}; (win || []).forEach(function (b) { if (b && b.id) wm[b.id] = 1; });
    var out = (win || []).map(function (b) {
      var o = lm[b && b.id]; if (!o) return b; var m = mergeFields(b, o, bm[b.id]), d = b.done ? b : o.done ? o : null;
      if (d) { m.done = true; if (!m.doneAt && d.doneAt) m.doneAt = d.doneAt; }
      m.actualSec = Math.max(b.actualSec || 0, o.actualSec || 0); if (!m.actualSec && b.actualSec === undefined) delete m.actualSec;
      return m;
    });
    (lose || []).forEach(function (b) { if (b && b.id && !wm[b.id] && (b.done || b.actualSec || fresh[topicOf(b)])) out.push(b); });
    return out;
  }

  function topicOf(b) { return ' ' + String(b.topic == null ? '' : b.topic).replace(/^Vocab: /, ''); }
  function mergeSubject(L, R, B, localWins) {
    var w = localWins ? L : R, l = localWins ? R : L, out = clone(mergeFields(w, l, B)), fresh = {};
    // topics: the winner's list plus those only the other side has and did not just keep from base. A topic removed on one side can come back; one that was added is never lost.
    out.topics = (w.topics || []).slice(); (l.topics || []).forEach(function (t) { if (out.topics.indexOf(t) < 0 && !(B && (B.topics || []).indexOf(t) >= 0)) { out.topics.push(t); fresh[' ' + t] = 1; } });
    // a card changed on both sides: the winner's version
    var wc = {}; (w.cards || []).forEach(function (c) { wc[idOrKey(c)] = c; });
    out.cards = mergeList(B && B.cards, L.cards, R.cards, idOrKey, function (a, b) { return wc[idOrKey(a)] || a; });
    out.materials = mergeList(B && B.materials, L.materials, R.materials, idOrKey, function (a, b) { return localWins ? a : b; });
    out.vocabGone = Array.from(new Set([].concat(L.vocabGone || [], R.vocabGone || [])));
    var sched = {}; var dates = new Set(Object.keys(L.schedule || {}).concat(Object.keys(R.schedule || {})));
    dates.forEach(function (d) {
      var a = (L.schedule || {})[d], b = (R.schedule || {})[d], c = B && B.schedule && B.schedule[d];
      if (a === undefined) { sched[d] = b; return; } if (b === undefined) { sched[d] = a; return; }
      if (eq(a, b)) sched[d] = a; else if (c !== undefined && eq(a, c)) sched[d] = b; else if (c !== undefined && eq(b, c)) sched[d] = a;
      else sched[d] = mergeBlocks(localWins ? a : b, localWins ? b : a, c, fresh);
    });
    out.schedule = sched;
    out.topicMeta = Object.assign({}, l.topicMeta, w.topicMeta);
    Object.keys(out.topicMeta).forEach(function (t) {
      var a = (L.topicMeta || {})[t], b = (R.topicMeta || {})[t]; if (a && b && !eq(a, b)) out.topicMeta[t] = mergeFields(localWins ? a : b, localWins ? b : a, ((B && B.topicMeta) || {})[t]);
      if (a && b && (a.complete || b.complete)) out.topicMeta[t] = Object.assign({}, out.topicMeta[t], { complete: true });
    });
    return out;
  }

  /* The mark on a plan made with Premium: premium: {at: ms}. A damaged mark counts as none, which leaves the plan open. */
  function premiumMark(s) {
    var p = s && s.premium; return isObj(p) && typeof p.at === 'number' && isFinite(p.at) && p.at > 0 ? { at: p.at } : null;
  }
  /* A mark is never lost in a merge: each plan in out gets the earliest valid mark that it, a or b has for the same id. Inputs are not changed. */
  function keepMarks(out, a, b) {
    var best = Object.create(null);
    [out, a, b].forEach(function (list) { (Array.isArray(list) ? list : []).forEach(function (s) { var m = premiumMark(s); if (m && !(best[s.id] <= m.at)) best[s.id] = m.at; }); });
    return (out || []).map(function (s) {
      var at = s && best[s.id], m = premiumMark(s);
      return !at || (m && m.at === at) ? s : Object.assign({}, s, { premium: { at: at } });
    });
  }

  /* envelope: {state, meta:{t, s:{subjectId: ms}}}. meta says who changed what last; the larger time wins a both-sides-changed conflict. */
  function merge(base, local, remote) {
    var B = base && base.state, L = local.state, R = remote.state, lm = local.meta || { t: 0, s: {} }, rm = remote.meta || { t: 0, s: {} };
    var out = {};
    out.subjects = mergeList(B && B.subjects, L.subjects || [], R.subjects || [], function (s) { return s.id; }, function (a, b, c) {
      return mergeSubject(a, b, c, ((lm.s || {})[a.id] || 0) >= ((rm.s || {})[a.id] || 0));
    });
    out.subjects = keepMarks(out.subjects, L.subjects, R.subjects);
    var item = function (a, b, c) { return mergeItem(a, b, c, lm.t >= rm.t); };
    out.quickTasks = mergeList(B && B.quickTasks, L.quickTasks || [], R.quickTasks || [], idOrKey, item);
    out.assignments = mergeList(B && B.assignments, L.assignments || [], R.assignments || [], idOrKey, item);
    // activity: real time already studied, take the larger value per date and per field, never add.
    var act = {}, ad = new Set(Object.keys(L.activity || {}).concat(Object.keys(R.activity || {})));
    ad.forEach(function (d) {
      var a = (L.activity || {})[d], b = (R.activity || {})[d];
      if (a === undefined) { act[d] = b; return; } if (b === undefined) { act[d] = a; return; }
      if (isObj(a) && isObj(b)) { var m = Object.assign({}, a, b); Object.keys(m).forEach(function (k) { if (typeof a[k] === 'number' && typeof b[k] === 'number') m[k] = Math.max(a[k], b[k]); }); act[d] = m; }
      else act[d] = (a && a.sec || 0) >= (b && b.sec || 0) ? a : b;
    });
    out.activity = act;
    var mergeKV = function (bs, ls, rs) {
      var o = {}; var keys = new Set(Object.keys(ls || {}).concat(Object.keys(rs || {})));
      keys.forEach(function (k) {
        var a = (ls || {})[k], b = (rs || {})[k], c = (bs || {})[k];
        if (a === undefined) o[k] = b; else if (b === undefined) o[k] = a; else if (eq(a, b)) o[k] = a;
        else if (c !== undefined && eq(a, c)) o[k] = b; else if (c !== undefined && eq(b, c)) o[k] = a;
        else if (typeof a === 'number' && typeof b === 'number') o[k] = Math.max(a, b); else o[k] = lm.t >= rm.t ? a : b;
      });
      return o;
    };
    out.settings = mergeKV(B && B.settings, L.settings, R.settings);
    out.logged = mergeKV(B && B.logged, L.logged, R.logged);
    var meta = { t: Math.max(lm.t || 0, rm.t || 0), s: Object.assign({}, rm.s, lm.s) };
    Object.keys(meta.s).forEach(function (k) { meta.s[k] = Math.max((lm.s || {})[k] || 0, (rm.s || {})[k] || 0); });
    return { state: out, meta: meta };
  }

  /* Updates meta for what changed on this device since the last synced copy (base). A change is always later than what it was based on, even if another device's clock is ahead or this one was set back. */
  function stamp(state, base, meta, now) {
    var m = { t: (meta && meta.t) || 0, s: Object.assign({}, meta && meta.s) }, cur = syncable(state), B = base && base.state;
    if (!B || !eq(cur, B)) m.t = B ? Math.max(now, m.t + 1) : now;
    (cur.subjects || []).forEach(function (s) { var b = B && (B.subjects || []).find(function (x) { return x.id === s.id; }); if (!b || !eq(b, s)) m.s[s.id] = b ? Math.max(now, (m.s[s.id] || 0) + 1) : now; });
    return { state: cur, meta: m };
  }

  /* Blob: JSON, gzip + base64 when large (browser CompressionStream; Node 18+ has it too). Prefix tells the reader which. */
  var enc = { toB64: function (u8) { var s = ''; for (var i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); },
    fromB64: function (b) { var s = atob(b), u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; } };
  function pipe(bytes, ts) { return new Response(new Blob([bytes]).stream().pipeThrough(ts)).arrayBuffer().then(function (b) { return new Uint8Array(b); }); }
  function encode(env, limit) {
    var json = JSON.stringify(env); if (json.length < (limit || 200000) || typeof CompressionStream === 'undefined') return Promise.resolve('j:' + json);
    return pipe(new TextEncoder().encode(json), new CompressionStream('gzip')).then(function (u) { return 'z:' + enc.toB64(u); });
  }
  function decode(blob) {
    if (typeof blob !== 'string') return Promise.reject(new Error('bad blob'));
    if (blob.slice(0, 2) === 'j:') return Promise.resolve(JSON.parse(blob.slice(2)));
    if (blob.slice(0, 2) === 'z:') return pipe(enc.fromB64(blob.slice(2)), new DecompressionStream('gzip')).then(function (u) { return JSON.parse(new TextDecoder().decode(u)); });
    return Promise.reject(new Error('unknown blob format'));
  }

  /* Local storage names. Guest data keeps the existing key untouched. A signed-in own device caches under an account key; a shared computer keeps
     nothing in localStorage at all and everything in sessionStorage. */
  var keys = {
    guest: 'studyHallDemo_v1',
    account: function (uid) { return 'studyHallDemo_acct_' + uid; },
    base: function (uid) { return 'studyHallDemo_acct_' + uid + '_base'; },
    backup: 'studyHallDemo_v1_premerge_backup'
  };

  /* Before 2026-12-22 the base (no v) could be stored without the plans, so an item it names that this device does not have may be lost rather than deleted.
     Such items are taken out of an old base once: a returned item is better than a lost one. Everything else in it is still a good common ancestor. */
  function withoutOldDeletions(base, localState) {
    if (!base || base.v || !base.state) return base;
    var s = Object.assign({}, base.state);
    ['subjects', 'quickTasks', 'assignments'].forEach(function (k) {
      var here = {}; ((localState || {})[k] || []).forEach(function (x) { here[idOrKey(x)] = 1; });
      if (Array.isArray(s[k])) s[k] = s[k].filter(function (x) { return here[idOrKey(x)]; });
    });
    return Object.assign({}, base, { state: s });
  }

  /* Engine. opts: {backend, uid, store (get/set/remove like Storage), now(), deviceId}. Everything is async and never throws into the app: errors become status. */
  function createEngine(opts) {
    var st = { status: 'idle', error: null, rev: 0 };
    var now = opts.now || Date.now, store = opts.store, bk = keys.base(opts.uid);
    var readBase = function () { try { return JSON.parse(store.getItem(bk) || 'null'); } catch (e) { return null; } };
    /* opts.valid says whether this tab may still sync (same sign-in, no deletion under way). Asked right before every read, write and base update. */
    function allowed() { if (opts.valid && !opts.valid()) { var e = new Error('stopped'); e.code = 'stopped'; throw e; } }
    function pull() {
      return opts.backend.get(opts.uid).then(function (rec) { return rec ? decode(rec.blob).then(function (env) { return { env: env, rev: rec.rev }; }) : null; });
    }
    /* The base is the last copy this device and the account agreed on. Anything in the base but not in localState counts as deleted by the student, so the base may
       never be newer than the plans this device really holds. Therefore: the caller reads base() before it reads its own plans, one round uses one base even when it
       retries, and with opts.manualCommit the base only moves when the caller calls commit(merged, stored). If the plans or the base could not be stored (full browser), the
       new base is right for the plans in this tab's memory but not for the ones on disk, so it is kept in memory too and is gone after a reload. */
    var pending = null, inMemory = null;
    function readAny() { return inMemory ? JSON.parse(inMemory) : readBase(); }
    function commit(state, stored) {
      var p = pending; if (!p || p.state !== state) return; pending = null; inMemory = p.text;
      if (stored) try { store.setItem(bk, p.text); inMemory = null; } catch (e) { /* the older base on disk is safe */ }
    }
    /* One sync round: pull, merge, push. Returns the merged state for the app to adopt. retries covers other devices writing in between. */
    function sync(localState, base, tries) {
      if (base === undefined) base = readAny();
      base = withoutOldDeletions(base, localState); tries = tries == null ? 3 : tries; st.status = 'syncing'; pending = null;
      var local = stamp(localState, base, (base && base.meta) || { t: 0, s: {} }, now());
      return Promise.resolve().then(function () { allowed(); return pull(); }).then(function (r) {
        var merged = r ? merge(base, local, r.env) : local, expect = r ? r.rev : 0;
        if (r && eq(merged, r.env)) { st.rev = r.rev; return merged; }
        return encode(merged).then(function (blob) {
          allowed();
          if (blob.length >= MAX_BLOB) { var big = new Error('too big'); big.code = 'toobig'; throw big; }
          return opts.backend.put(opts.uid, { blob: blob, device: opts.deviceId || '', updatedAt: new Date(now()).toISOString(), schema: 1 }, expect).then(function (res) { st.rev = res.rev; return merged; });
        });
      }).then(function (merged) {
        allowed(); /* the base must never run ahead of plans this tab will not keep: missing items would look deleted */
        pending = { state: merged.state, text: JSON.stringify({ v: 2, state: merged.state, meta: merged.meta }) }; /* v 2: written after the plans; see withoutOldDeletions */
        if (!opts.manualCommit) commit(merged.state, true);
        st.status = 'ok'; st.error = null; return merged.state;
      }, function (e) {
        if (e && e.code === 'conflict' && tries > 0) return sync(localState, base, tries - 1);
        st.status = e && e.code === 'quota' ? 'paused' : e && e.code === 'toobig' ? 'toobig' : 'offline'; st.error = (e && e.code) || String(e); return null;
      });
    }
    return { sync: sync, base: readAny, commit: commit, baseExists: function () { return !!readAny(); }, status: function () { return Object.assign({}, st); } };
  }

  var api = { SYNC_KEYS: SYNC_KEYS, syncable: syncable, merge: merge, premiumMark: premiumMark, keepMarks: keepMarks, stamp: stamp, encode: encode, decode: decode, keys: keys, createEngine: createEngine };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.StudyHallSync = api;
})(typeof window !== 'undefined' ? window : globalThis);
