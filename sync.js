/* StudyMeadow sync engine, PHASE 1 (see ACCOUNTS_AND_SYNC_PLAN.md). Inert: nothing in app.js calls it yet and it makes no network calls.
   It holds the pure parts of cross-device sync so they can be tested before any account service exists:
   merge (three-way, no data loss), what is synced, local key names for accounts and shared computers, and a push/pull engine that talks to a
   backend object with get(uid) and put(uid, record, expectedRev). Tests use an in-memory mock backend; the real backend arrives in phase 2.
   Rules kept from CLAUDE.md: never change the shape of saved data (sync metadata lives beside the state, not inside it), never touch studyPlannerV2. */
(function (root) {
  'use strict';
  var SYNC_KEYS = ['subjects', 'quickTasks', 'assignments', 'activity', 'settings', 'logged'];
  var MAX_BLOB = 900000; /* the size limit in server/firestore.rules */
  /* Same content, whatever the order of the keys: devices write the same data with keys in different order. The order of a list does count. */
  function eq(a, b) {
    if (a === b) return true; if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
    if (Array.isArray(a)) return a.length === b.length && a.every(function (x, i) { return eq(x, b[i]); });
    return Object.keys(a).every(function (k) { return eq(a[k], b[k]); }) && Object.keys(b).every(function (k) { return b[k] === undefined || a[k] !== undefined; });
  }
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

  /* Puts what only list has into order, each right before the item that follows it in list; what list has at its end goes to the end. */
  function placeNew(order, list) {
    for (var i = list.length - 1; i >= 0; i--) if (order.indexOf(list[i]) < 0) { if (i === list.length - 1) order.push(list[i]); else order.splice(order.indexOf(list[i + 1]), 0, list[i]); }
    return order;
  }

  /* Both orders in one: w's, unless only l changed the order since b, then l's. */
  function mergeOrder(w, l, b) {
    var kept = function (list) { return list.filter(function (i) { return b.indexOf(i) >= 0 && w.indexOf(i) >= 0 && l.indexOf(i) >= 0; }); };
    return eq(kept(w), kept(b)) && !eq(kept(l), kept(b)) ? placeNew(l.slice(), w) : placeNew(w.slice(), l);
  }

  /* Three-way merge of arrays of items that have an identity. base may be undefined (first sign-in): then it is a plain union.
     Item only on one side: if it was in base, the other side deleted it (kept if this side changed it since); if not in base it is new, keep it. */
  function mergeList(base, local, remote, idOf, both) {
    var bm = {}, lm = {}, rm = {}, order = [];
    (base || []).forEach(function (x) { bm[idOf(x)] = x; });
    (local || []).forEach(function (x) { var i = idOf(x); lm[i] = x; order.push(i); });
    (remote || []).forEach(function (x) { rm[idOf(x)] = x; });
    /* Order: the other side's, with what is only here put in its place, so that two devices settle on one order. Unless the order was changed here since base: then this side's. */
    var common = function (l) { return (l || []).map(idOf).filter(function (i) { return i in bm && i in lm && i in rm; }); }, moved = Array.isArray(base) && !eq(common(base), common(local));
    var rest = (remote || []).map(idOf); order = moved ? placeNew(order, rest) : placeNew(rest, order);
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

  /* Not filled in yet: missing, '', 0, false, [] or {}. The screens save all their boxes together, so an empty box is no edit when base had nothing there either. */
  var blank = function (x) { return !x || (typeof x === 'object' && !Object.keys(x).length); };
  /* Fields that are lists by name or number, where each entry stands on its own. Other objects (a video, a goal) are one value and never mixed. */
  var MAPS = ['correct', 'mFirst', 'mMiss', 'missed', 'moduleDesc', 'recall'], MARKS = ['correct', 'mFirst', 'mMiss'], noMarks = function (b) { return MARKS.every(function (k) { return blank(b[k]); }); };
  /* Both sides changed the same thing. A field only one side changed since base keeps that change; the winner (w) decides fields both changed. Where base has nothing, or there is no base,
     a field only one side filled in is kept. */
  function mergeFields(w, l, b) {
    var out = Object.assign({}, w); if (!isObj(l)) return out; if (!isObj(b)) b = {};
    Object.keys(Object.assign({}, w, l)).forEach(function (k) {
      if (eq(w[k], l[k])) return;
      if (MAPS.indexOf(k) >= 0 && isObj(w[k]) && isObj(l[k])) out[k] = mergeFields(w[k], l[k], b[k]);
      else if (blank(b[k]) ? blank(w[k]) && !blank(l[k]) : eq(w[k], b[k])) { if (l[k] === undefined) delete out[k]; else out[k] = l[k]; }
    });
    return out;
  }
  var lines = function (t) { return t === '' ? [] : t.split('\n'); };
  /* pairs of equal lines in the same order: the longest common subsequence. A part too large for that (over 4 million comparisons) is first split at the lines that occur once on both sides,
     without any such line compared by its differences only (few differences: any size), and with very many differences halved. Matching never gives up on a large part: every unmatched line is
     kept from both sides, so the text would double. */
  var pairs = function (a, b) { var out = []; match(a, b, 0, a.length, 0, b.length, out); return out; };
  var match = function (a, b, s, as, t, bs, out) {
    var e = 0, i, j; while (s < as && t < bs && a[s] === b[t]) out.push([s++, t++]);
    while (as - e > s && bs - e > t && a[as - 1 - e] === b[bs - 1 - e]) e++;
    var n = as - e - s, m = bs - e - t;
    if (n && m && (n < 2 || n * m <= 4e6)) {
      var L = []; for (i = 0; i <= n; i++) L.push(new Uint16Array(m + 1));
      for (i = n - 1; i >= 0; i--) for (j = m - 1; j >= 0; j--) L[i][j] = a[s + i] === b[t + j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
      for (i = 0, j = 0; i < n && j < m;) if (a[s + i] === b[t + j]) out.push([s + i++, t + j++]); else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++;
    } else if (n && m) {
      var seen = new Map(), at = function (l, k, x) { var c = seen.get(l); if (!c) seen.set(l, c = [0, 0, 0, 0]); c[k]++; c[k + 2] = x; };
      for (i = s; i < s + n; i++) at(a[i], 0, i); for (j = t; j < t + m; j++) at(b[j], 1, j);
      /* lines only one side has cannot match: go on without them */
      var A = [], C = [], sub = []; for (i = s; i < s + n; i++) if (seen.get(a[i])[1]) A.push(i); for (j = t; j < t + m; j++) if (seen.get(b[j])[0]) C.push(j);
      if (A.length < n || C.length < m) { match(A.map(function (x) { return a[x]; }), C.map(function (x) { return b[x]; }), 0, A.length, 0, C.length, sub); sub.forEach(function (x) { out.push([A[x[0]], C[x[1]]]); }); for (i = e; i > 0; i--) out.push([as - i, bs - i]); return; }
      /* the longest run, in the same order on both sides, of the lines that occur once */
      var top = [], prev = new Map(); seen.forEach(function (c) { if (c[0] !== 1 || c[1] !== 1) return; var lo = 0, hi = top.length; while (lo < hi) { var k = (lo + hi) >> 1; if (top[k][3] < c[3]) lo = k + 1; else hi = k; } if (lo) prev.set(c, top[lo - 1]); top[lo] = c; });
      var mark = []; for (var c = top[top.length - 1]; c; c = prev.get(c)) mark.push(c); mark.reverse();
      if (mark.length) { i = s; j = t; mark.forEach(function (c) { match(a, b, i, c[2], j, c[3], out); out.push([c[2], c[3]]); i = c[2] + 1; j = c[3] + 1; }); match(a, b, i, s + n, j, t + m, out); }
      else if (few(a, b, s, t, n, m, out)) { /* done */ }
      else if (n * m > 4e8) { match(a, b, s, s + (n >> 1), t, t + (m >> 1), out); match(a, b, s + (n >> 1), s + n, t + (m >> 1), t + m, out); }
      else { /* no such line: halve the left part and find where the right part splits best, which gives the longest common subsequence too (Hirschberg) */
        var mid = s + (n >> 1), row = function (from, to, step) { /* longest match of that half with the first (from the end: last) x lines of the right part */
          var p = new Uint32Array(m + 1), q = new Uint32Array(m + 1); for (var i = from; i !== to; i += step) { for (var x = 1; x <= m; x++) q[x] = a[i] === b[step > 0 ? t + x - 1 : t + m - x] ? p[x - 1] + 1 : Math.max(p[x], q[x - 1]); var h = p; p = q; q = h; } return p; };
        var up = row(s, mid, 1), down = row(s + n - 1, mid - 1, -1), cut = 0; for (j = 1; j <= m; j++) if (up[j] + down[m - j] > up[cut] + down[m - cut]) cut = j;
        match(a, b, s, mid, t, t + cut, out); match(a, b, mid, s + n, t + cut, t + m, out);
      }
    }
    for (i = e; i > 0; i--) out.push([as - i, bs - i]);
  };
  /* Longest common subsequence of n and m lines that differ in at most 2,000 lines (Myers). False if there are more differences; then nothing is added to out. */
  var few = function (a, b, s, t, n, m, out) {
    var max = 2000, v = new Int32Array(2 * max + 3), mid = max + 1, steps = [], d, k, x, y, found = false;
    for (d = 0; d <= max && !found; d++) {
      steps.push(v.slice(mid - d - 1, mid + d + 2));
      for (k = -d; k <= d; k += 2) {
        x = k === -d || k !== d && v[mid + k - 1] < v[mid + k + 1] ? v[mid + k + 1] : v[mid + k - 1] + 1; y = x - k;
        while (x < n && y < m && a[s + x] === b[t + y]) { x++; y++; }
        v[mid + k] = x; if (x >= n && y >= m) { found = true; break; }
      }
    }
    if (!found) return false;
    var got = []; x = n; y = m;
    for (d = steps.length - 1; d >= 0; d--) {
      var p = steps[d], at = d + 1; k = x - y;
      var up = k === -d || k !== d && p[at + k - 1] < p[at + k + 1], px = up ? p[at + k + 1] : p[at + k - 1], py = px - (up ? k + 1 : k - 1), sx = d ? up ? px : px + 1 : 0;
      while (x > sx) { x--; y--; got.push([s + x, t + y]); }
      x = px; y = py;
    }
    for (d = got.length - 1; d >= 0; d--) out.push(got[d]);
    return true;
  };
  /* Where a cursor at pos in the text old belongs in the text now: at the same letter of the same line. In a line that was changed or is gone: counted from the end of the change that is nearer. */
  function textPlace(old, now, pos) {
    var O = lines(old), N = lines(now), i = 0, at = 0, a = 0, b = 0, c = 0, d = 0, len = function (l, to) { var n = 0; for (var k = 0; k < to; k++) n += l[k].length + 1; return n; };
    while (i < O.length - 1 && at + O[i].length < pos) at += O[i++].length + 1;
    var ps = pairs(O, N).concat([[O.length, N.length]]);
    for (var k = 0; k < ps.length; k++) { if (ps[k][0] === i && i < O.length) return len(N, ps[k][1]) + pos - at; if (ps[k][0] >= i) { c = ps[k][0]; d = ps[k][1]; break; } a = ps[k][0] + 1; b = ps[k][1] + 1; }
    var x = O.slice(a, c).join('\n'), y = N.slice(b, d).join('\n'), q = pos - len(O, a), p = 0; while (p < x.length && p < y.length && x[p] === y[p]) p++;
    return Math.min(now.length, len(N, b) + (q <= p ? q : Math.max(p, y.length - (x.length - q))));
  }
  /* A student's own text changed on both sides since base: the result has every line either side wrote since then, and leaves out a line of base that one side removed or rewrote.
     So nothing newly written is lost, and a line both sides rewrote is there in both versions, one under the other. Without base every line of both is kept, equal ones once. */
  function mergeText(w, l, base) {
    w = String(w == null ? '' : w); l = String(l == null ? '' : l); base = String(base == null ? '' : base);
    if (w === l || l === base) return w; if (w === base) return l;
    /* Compares x with the common copy o. add: the new lines, by the line of o they stand before. has: the lines of o still in x. inside: places in the middle of a replaced part. exact: lines replaced one for one.
       A part replaced by as many lines as it had is taken line by line, so every new line has its exact place. */
    var against = function (o, x) {
      var r = { add: [], has: [], inside: [], exact: [] }, at = 0, from = 0, g;
      pairs(o, x).concat([[o.length, x.length]]).forEach(function (p) {
        if (p[1] - from === p[0] - at) for (g = at; g < p[0]; g++) { r.add[g] = [x[from + g - at]]; r.exact[g] = true; }
        else { r.add[at] = x.slice(from, p[1]); for (g = at + 1; g < p[0]; g++) r.inside[g] = true; }
        r.has[p[0]] = true; at = p[0] + 1; from = p[1] + 1; });
      return r;
    };
    var O = lines(base), W = against(O, lines(w)), L2 = against(O, lines(l)), out = [], a = [], b = [];
    var add = function (to, from, g) { (from || []).forEach(function (x) { to.push([x, g]); }); }, text = function (x) { return x[0]; };
    /* The new lines of both sides for the same part of the common copy: equal ones once, the others in the order of their places. */
    var put = function () {
      var x = 0, y = 0;
      pairs(a.map(text), b.map(text)).concat([[a.length, b.length]]).forEach(function (p) { while (x < p[0] || y < p[1]) out.push((y >= p[1] || x < p[0] && a[x][1] <= b[y][1] ? a[x++] : b[y++])[0]); if (x < a.length) out.push(a[x][0]); x++; y++; });
      a = []; b = [];
    };
    /* Two equal new lines are the same change only if they replace the same part. In different places the student wrote the line twice, and both stay. */
    for (var g = 0; g <= O.length; g++) {
      if (!W.inside[g] && !L2.inside[g]) put();
      /* a line put in front of this one is not the line this one was changed to */
      if (L2.exact[g] && W.has[g]) { add(a, W.add[g], g); put(); add(b, L2.add[g], g); }
      else if (W.exact[g] && L2.has[g]) { add(b, L2.add[g], g); put(); add(a, W.add[g], g); }
      else { add(a, W.add[g], g); add(b, L2.add[g], g); }
      if (g < O.length && W.has[g] && L2.has[g]) { put(); out.push(O[g]); }
    }
    put();
    return out.join('\n');
  }
  /* A schedule block holds groups of fields that only mean something together. Each group comes from one side as a whole. The questions of a practice block follow from SET (and its id and topic). */
  var PART = ['part', 'parts', 'sd'], LAYOUT = PART.concat('type', 'topic', 'durationMin'), VIDEO = ['video', 'savedVideo'], SET = ['practiceSet', 'drillCount', 'wordCount', 'level', 'aiSet'];
  function group(b, keys) { return keys.map(function (k) { return b && !blank(b[k]) ? b[k] : null; }); }
  /* One schedule block on both sides. Every group and every other field (done too) comes from the side that changed it since the common copy b; if both did, from the side whose plan is used
     (planner, or else the winner w). Marks are combined when both sides answered the same questions. Time is the larger one. */
  function mergeBlock(w, l, b, planner) {
    var from = planner || w, other = from === w ? l : w, out = mergeFields(from, other, b);
    var same = function (keys) { return eq(group(w, keys), group(l, keys)); };
    var pick = function (keys) { var o = group(b, keys), mine = eq(group(from, keys), o), theirs = eq(group(other, keys), o); return mine && !theirs ? other : !mine && theirs ? from : null; };
    var take = function (keys, side) { keys.forEach(function (k) { if (side[k] === undefined) delete out[k]; else out[k] = side[k]; }); };
    take(VIDEO, pick(VIDEO) || from);
    take(LAYOUT, planner && !same(PART) ? planner : pick(LAYOUT) || from); /* parts are numbered across the whole topic: only the side that planned it knows them */
    var marked = noMarks(from) ? other : from; /* qv says which questions the marks belong to, so it always comes with them */
    if (!same(SET.concat('topic'))) take(SET.concat(MARKS, 'qv', 'started'), !same(['topic']) ? (eq(out.topic, from.topic) ? from : other) : b && pick(SET) || marked);
    else if (!same(['qv'])) { if (noMarks(w) && noMarks(l)) out.qv = w.qv || l.qv; else take(MARKS.concat('qv'), marked); }
    var sec = Math.max(w.actualSec || 0, l.actualSec || 0); if (sec) out.actualSec = sec;
    return out;
  }
  var each = function (s, f) { Object.keys(s || {}).forEach(function (d) { (Array.isArray(s[d]) ? s[d] : []).forEach(function (x) { if (x) f(x, d); }); }); };
  /* The topics with a block that was finished, timed or answered since the common copy b. */
  function studied(s, b) {
    var old = Object.create(null), out = Object.create(null), kind = function (x) { return x.id + '|' + x.type + '|' + topicOf(x); }, work = function (x) { return [!!x.done, x.actualSec || 0, group(x, MARKS)]; };
    each(b, function (x) { old[kind(x)] = x; });
    each(s, function (x) { var o = old[kind(x)]; if ((x.done || x.actualSec || !noMarks(x)) && !(o && eq(work(o), work(x)))) out[topicOf(x)] = 1; });
    return out;
  }
  /* The schedule of a plan that changed on both sides. The unit is a topic: when one side planned it again (moved, split, added or removed blocks), all its blocks come from that side, on that side's days.
     Then ticks, time and marks of the other side are put on the same blocks. topics = the topics the merged plan has, wt and lt those each side has: a topic that one side had removed
     and that is still in the plan is taken whole from the side that kept it. */
  function mergeSchedule(w, l, b, topics, wt, lt) {
    /* ids used for two different blocks, on one side or on two: there the type and topic tell them apart */
    var kind = function (x) { return x.id + '|' + x.type + '|' + topicOf(x); }, shared = Object.create(null), seen = Object.create(null);
    [w, l, b].forEach(function (s) { each(s, function (x) { if (x.id && seen[x.id] && seen[x.id] !== kind(x)) shared[x.id] = 1; seen[x.id] = kind(x); }); });
    var index = function (s) {
      var r = { by: Object.create(null), shape: Object.create(null), ids: [], n: 0 };
      /* An older version could leave one block on two days. Such copies become one: the last one, which findBlock in app.js uses, with the work done on the others added. */
      each(s, function (x, d) {
        var id = shared[x.id] ? kind(x) : x.id, n = 0, had;
        if (!id) { do id = d + '|' + n++ + '|' + JSON.stringify(x); while (r.by[id]); } /* equal blocks without an id are separate blocks */
        had = r.by[id]; r.by[id] = { b: had ? mergeBlock(x, had.b, null) : x, d: d, id: id, at: d + '|' + (1e6 + r.n++), used: had && x };
      });
      r.ids = Object.keys(r.by).sort(function (p, q) { return r.by[p].at < r.by[q].at ? -1 : 1; });
      r.ids.forEach(function (id) { var e = r.by[id], x = e.b, t = e.t = topicOf(x); (r.shape[t] = r.shape[t] || []).push([id, e.d, x.type, x.part || 0, x.parts || 0, x.sd || 0]); });
      return r;
    };
    var W = index(w), L = index(l), B = b ? index(b) : null, use = Object.create(null), out = {}, placed = Object.create(null), has = function (list, t) { return !Array.isArray(list) || list.indexOf(t) >= 0; };
    /* the copy the app uses was unticked since: that counts, although another copy is still ticked */
    if (B) [W, L].forEach(function (S) { S.ids.forEach(function (id) { var e = S.by[id], o = B.by[id]; if (e.used && !e.used.done && o && (o.used || o.b).done) { e.b.done = false; delete e.b.doneAt; } }); });
    /* undefined: neither side planned it again; true: take the winner's; false: the other side's */
    Object.keys(Object.assign({}, W.shape, L.shape)).forEach(function (t) {
      var a = W.shape[t], c = L.shape[t], o = B && B.shape[t];
      if (eq(a, c)) return; use[t] = !(B && eq(a, o)); var listed = topics.indexOf(t) >= 0, mine = has(wt, t);
      if (mine !== has(lt, t)) use[t] = listed ? mine : !mine; /* not listed: it stays removed, so only finished work of it is kept */ else if (listed || !B) { if (!a) use[t] = false; else if (!c) use[t] = true; }
    });
    var put = function (e, x) { if (placed[e.id]) return; placed[e.id] = 1; (out[e.d] = out[e.d] || Object.create(null))[e.id] = x; };
    [W, L].forEach(function (S) { S.ids.forEach(function (id) {
      var e = S.by[id], a = W.by[id], c = L.by[id], u = use[e.t]; if (S !== (u === false ? L : W)) return;
      put(e, a && c ? mergeBlock(a.b, c.b, B && B.by[id] && B.by[id].b, u === undefined ? null : u ? a.b : c.b) : e.b);
    }); });
    /* finished or timed blocks the chosen side does not have, unless it dropped them knowing they were finished */
    [W, L].forEach(function (S) { S.ids.forEach(function (id) { var e = S.by[id], o = B && B.by[id]; if (!placed[id] && (e.b.done || e.b.actualSec || !noMarks(e.b)) && !(o && o.d === e.d && eq(o.b, e.b))) put(e, e.b); }); });
    /* the order within a day: like topics, the winner's unless only the other side changed it, and what one side added stays where it was put */
    Object.keys(out).forEach(function (d) {
      var day = function (S) { return S ? S.ids.filter(function (id) { return S.by[id].d === d; }) : []; };
      out[d] = mergeOrder(day(W), day(L), day(B)).filter(function (id) { return out[d][id]; }).map(function (id) { return out[d][id]; });
    });
    return out;
  }

  function topicOf(b) { return String(b.topic == null ? '' : b.topic).replace(/^Vocab: /, ''); }
  function mergeSubject(L, R, B, localWins) {
    var w = localWins ? L : R, l = localWins ? R : L, out = clone(mergeFields(w, l, B));
    // topics: both lists together, without those one side removed since the common copy. One that was added is never lost.
    // A removed topic comes back if the other side studied it meanwhile. Only its finished blocks would not do: the app marks no topic as done that is not in the list, so Today would show it as open work.
    var wt = w.topics || [], lt = l.topics || [], bt = B && B.topics || [], bs = B && B.schedule, work = studied(l.schedule, bs), mine = studied(w.schedule, bs);
    out.topics = mergeOrder(wt, lt, bt).filter(function (t) { var inW = wt.indexOf(t) >= 0, inL = !Array.isArray(l.topics) || lt.indexOf(t) >= 0; return bt.indexOf(t) < 0 || (inW && inL) || (inW ? mine[t] : work[t]); });
    out.cards = mergeList(B && B.cards, L.cards, R.cards, idOrKey, function (a, b, c) { return mergeFields(localWins ? a : b, localWins ? b : a, c); });
    out.materials = mergeList(B && B.materials, L.materials, R.materials, idOrKey, function (a, b) { return localWins ? a : b; });
    out.vocabGone = Array.from(new Set([].concat(R.vocabGone || [], L.vocabGone || [])));
    out.schedule = mergeSchedule(w.schedule, l.schedule, B && B.schedule, out.topics, w.topics, l.topics);
    out.topicMeta = Object.assign({}, l.topicMeta, w.topicMeta);
    Object.keys(out.topicMeta).forEach(function (t) {
      var a = (L.topicMeta || {})[t], b = (R.topicMeta || {})[t]; if (!a || !b || eq(a, b)) return;
      var wm = localWins ? a : b, lm = localWins ? b : a, bm = ((B && B.topicMeta) || {})[t], m = out.topicMeta[t] = mergeFields(wm, lm, bm);
      if (typeof wm.notes === 'string' && typeof lm.notes === 'string') m.notes = mergeText(wm.notes, lm.notes, bm && bm.notes);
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
    var item = function (a, b, c) { return lm.t >= rm.t ? mergeFields(a, b, c) : mergeFields(b, a, c); };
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
    function sync(localState, base, tries, guard) {
      if (base === undefined) base = readAny();
      base = withoutOldDeletions(base, localState); tries = tries == null ? 3 : tries; st.status = 'syncing'; pending = null;
      var local = stamp(localState, base, (base && base.meta) || { t: 0, s: {} }, now());
      return Promise.resolve().then(function () { allowed(); return pull(); }).then(function (r) {
        if (guard && guard(r)) { var held = new Error('held'); held.code = 'held'; throw held; } /* the caller must ask the student first: nothing is merged or uploaded */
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
        if (e && e.code === 'conflict' && tries > 0) return sync(localState, base, tries - 1, guard);
        if (e && e.code === 'held') { st.status = 'idle'; st.error = null; return null; }
        st.status = e && e.code === 'quota' ? 'paused' : e && e.code === 'toobig' ? 'toobig' : 'offline'; st.error = (e && e.code) || String(e); return null;
      });
    }
    return { sync: sync, base: readAny, commit: commit, baseExists: function () { return !!readAny(); }, status: function () { return Object.assign({}, st); } };
  }

  var api = { SYNC_KEYS: SYNC_KEYS, syncable: syncable, merge: merge, mergeText: mergeText, textPlace: textPlace, premiumMark: premiumMark, keepMarks: keepMarks, stamp: stamp, encode: encode, decode: decode, keys: keys, createEngine: createEngine };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.StudyHallSync = api;
})(typeof window !== 'undefined' ? window : globalThis);
