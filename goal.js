/* StudyMeadow goal reader (flag `goalSteer`): turns "teach me weeks 6 to 8 only, my exam is in 1 week" into choices the planner already has.
   Pure rules, in the browser, no AI and no network. What it does not understand it leaves alone, and the page shows the student what was understood.
   read(text, today) -> { scope, exam, review, balance, date, off, chips }     inScope(lines, scope) -> which lines of the material belong to the asked part */
(function (root) {
  'use strict';
  const UNITS = [['week', 'weeks?|wks?\\.?'], ['chapter', 'chapters?|chs?\\.?'], ['unit', 'units?'], ['module', 'modules?|mods?\\.?'], ['lesson', 'lessons?'], ['section', 'sections?'], ['lecture', 'lectures?|lecs?\\.?']];
  const ANY = UNITS.map(u => u[1]).join('|'), unitOf = w => UNITS.find(u => new RegExp('^(?:' + u[1] + ')$', 'i').test(w))[0];
  const WORDS = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, couple: 2 }, NUM = '\\d{1,3}|a couple(?: of)?|' + Object.keys(WORDS).filter(w => w !== 'couple').join('|');
  const num = w => /^\d/.test(w) ? +w : WORDS[w.toLowerCase().replace(/^a (couple).*/, '$1')] || 0;
  const EXAM = '(?:exam|test|quiz|midterm|final)', DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const addDays = (iso, n) => new Date(Date.parse(iso + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
  const addMonths = (iso, n) => { const [y, m, d] = iso.split('-').map(Number), last = new Date(Date.UTC(y, m - 1 + n + 1, 0)).getUTCDate(); return new Date(Date.UTC(y, m - 1 + n, Math.min(d, last))).toISOString().slice(0, 10); };
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  /* 6,7,8,10 -> "6 to 8 and 10" */
  function listText(ns) { const runs = []; ns.forEach(n => { const l = runs[runs.length - 1]; if (l && n === l[1] + 1) l[1] = n; else runs.push([n, n]); }); const t = runs.flatMap(r => r[1] > r[0] + 1 ? [r[0] + ' to ' + r[1]] : r[1] > r[0] ? [String(r[0]), String(r[1])] : [String(r[0])]); return t.length > 1 ? t.slice(0, -1).join(', ') + ' and ' + t[t.length - 1] : t[0]; }
  const scopeText = s => (s.nums.length > 1 ? s.unit + 's ' : s.unit + ' ') + listText(s.nums);

  const NOT_THESE = /\b(?:skip(?:ping)?|except(?: for)?|excluding|not|without|leave out|ignore|don['’]?t (?:need|want|include|cover)|no need for|done with|finished|apart from|besides)\b/i;
  const KNOWN = /\b(?:already|i) (?:know|understand|learn(?:ed|t)|did|covered|finished|studied|mastered)\b/i;
  const MORE_WISH = /\b(?:review|practi[cs]e|videos?|quiz|exam|test|refresh|questions?|problems?)\b/i;
  /* "week 6-8", "weeks 6, 7 and 8", "the week through 6-8", "chapter 3 to chapter 5", "up to unit 4" */
  function scopes(t) {
    const N = '(\\d{1,2})(?!\\d|[.:/]\\d|\\s*(?:%|st|nd|rd|th|am|pm|days?|hours?|minutes?|videos?|questions?|problems?)\\b)', SEP = '\\s*(?:-|–|—|to|thru|through|until|and|&|,(?:\\s*and)?|or)\\s*(?:(?:' + ANY + ')\\s*)?#?';
    const re = new RegExp('\\b(' + ANY + ')\\s*(?:(?:through|thru|from|numbers?|no\\.?|of)\\s+)?#?' + N + '((?:' + SEP + N + ')*)', 'ig'), take = [], drop = [], knew = []; let prev = null, end = 0;
    for (let m; (m = re.exec(t));) {
      const before = t.slice(0, m.index), clause = before.split(/[.;!?,\n]|\s*\b(?:but|however|then|so|just|only)\b/i).pop();
      /* "my exam is in week 8", "due week 8", "by week 8" say when, not what */
      if (/\b(?:exams?|tests?|quiz(?:zes)?|midterms?|finals?|due|class(?:es)?|break)\b[^,]{0,12}\b(?:is|are|in|on|during|of|at)\s*(?:the\s+)?$/i.test(before) || /\b(?:by|before|due|starts?|until|currently in|now in|we(?:['’]re| are) (?:in|on)|i(?:['’]?m| am) (?:in|on))\s*(?:the\s+)?$/i.test(before)) continue;
      const unit = unitOf(m[1]), nums = new Set([+m[2]]); let last = +m[2];
      const rest = new RegExp('\\s*(-|–|—|to|thru|through|until|and|&|,(?:\\s*and)?|or)\\s*(?:(?:' + ANY + ')\\s*)?#?(\\d{1,2})', 'ig');
      for (let r; (r = rest.exec(m[3]));) { const n = +r[2]; if (/^(?:-|–|—|to|thru|through|until)$/i.test(r[1]) && n > last && n - last < 60) for (let i = last; i <= n; i++) nums.add(i); else nums.add(n); last = n; }
      if (/\b(?:up to|through|thru|everything (?:to|until))\s*(?:the\s+)?$/i.test(before) && nums.size === 1) for (let i = 1; i < last; i++) nums.add(i);
      const s = { unit, nums: [...nums].filter(n => n > 0).sort((a, b) => a - b), at: m.index }; if (!s.nums.length) continue;
      const go = prev && /^[\s,&]*(?:and|or)?\s*$/i.test(t.slice(end, m.index)) ? prev : NOT_THESE.test(clause) ? drop : KNOWN.test(clause) ? knew : take; go.push(s); prev = go; end = m.index + m[0].length;
    }
    return { take, drop, knew };
  }
  const merge = l => l.length ? { unit: l[0].unit, nums: [...new Set(l.filter(s => s.unit === l[0].unit).flatMap(s => s.nums))].sort((a, b) => a - b) } : null;

  function when(t, today) {
    if (!today) return null; const unitDays = (n, u) => /^d/i.test(u) ? addDays(today, n) : /^w/i.test(u) ? addDays(today, 7 * n) : addMonths(today, n); let m;
    const asks = new RegExp('\\b(?:' + EXAM + 's?|midterms|finals|due|deadline|ready|prepared?|finish|done|learn|study|plan|schedule|teach|review(?:ing)?|cram)\\b', 'i').test(t); if (!asks) return null;
    if ((m = new RegExp('\\b(?:in|within|over the next|for the next|have|only have|(?:is|are|its|it[\'’]s)) (?:just |only |about |like )?(' + NUM + ') (?:more )?(days?|weeks?|months?)\\b(?! (?:ago|of|before|behind|worth|straight|each|per|review|plan))', 'i').exec(t)) || (m = new RegExp('\\b(' + NUM + ') (days?|weeks?|months?) (?:from (?:now|today)|away|left|to (?:study|learn|prepare|review|get ready))\\b', 'i').exec(t))) {
      const n = num(m[1]); if (n > 0 && !(/^m/i.test(m[2]) && n > 12) && !(/^w/i.test(m[2]) && n > 52)) return { date: unitDays(n, m[2]), said: 'in ' + n + ' ' + m[2].toLowerCase().replace(/s$/, '') + (n === 1 ? '' : 's') };
    }
    if (new RegExp('\\b' + EXAM + 's?\\b[^.!?]{0,30}\\b(?<!after )tomorrow\\b|\\btomorrow\\b[^.!?]{0,25}\\b' + EXAM + '\\b', 'i').test(t)) return { date: addDays(today, 1), said: 'tomorrow' };
    return null;
  }

  function read(text, today) {
    const t = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 600), out = { text: t, scope: null, skip: null, exam: 0, review: false, videos: 0, practice: 0, balance: '', date: '', off: null, chips: [] }; if (!t) return out;
    const s = scopes(t); let take = merge(s.take), drop = merge(s.drop.concat(take ? s.knew : []));
    if (!take && s.knew.length) { if (MORE_WISH.test(t.replace(KNOWN, ''))) take = merge(s.knew); else drop = merge(s.drop.concat(s.knew)); }
    if (take && drop && drop.unit === take.unit) { const left = take.nums.filter(n => !drop.nums.includes(n)); if (left.length) take = { unit: take.unit, nums: left }; drop = null; }
    out.scope = take; out.skip = drop;
    const ex = new RegExp('\\b(?:' + EXAM + ')\\s*#?(\\d{1,2})\\b(?!\\s*(?:st|nd|rd|th|days?|weeks?|months?|questions?|[/:]\\d))', 'i').exec(t); if (ex && !take) out.exam = +ex[1];
    const noNoun = t.replace(/\breview (?:packets?|sheets?|guides?|slides?|sessions?|questions?|problems?)\b/ig, ' ');
    const learned = /\b(?:already|i(?:['’]?ve)?) (?:have )?(?:already )?(?:learn(?:ed|t)|studied|covered|went over|know|understand|did|took|taken)\s+(?:most of |all of |all )?(?:it|this|that|them|these|those|everything|all|most|the (?:material|content|topics?|stuff|class|course|unit|chapters?|lessons?))\b|\balready (?:learn(?:ed|t)|studied|covered) (?:in class\b|$)/i.test(noNoun);
    const again = /\b(?:i(?:['’]?m| am)? (?:just |only |mostly )?reviewing|(?:just|only|need to|want to|a|quick|to|me) (?:a )?(?:quick )?(?:review|recap|refresher?)|brush(?:ing)? up|refresh my|recap)\b/i.test(noNoun);
    out.review = (learned || again || (!!take && !s.take.length)) && !/\b(?:never|haven['’]?t|have not|didn['’]?t|did not|don['’]?t|do not) (?:really |yet |even )?(?:learn(?:ed|t)?|stud(?:y|ied)|cover(?:ed)?|know|understand|review(?:ed)?)\b|\bfrom (?:the (?:beginning|start)|scratch)\b/i.test(t);
    const amount = noun => { const less = new RegExp('\\b(?:no|fewer|less|without|skip(?: the)?|not (?:many|much)|don[\'’]?t (?:want|need|like)(?: to watch)?(?: any| many| the)?)\\s+(?:\\w+\\s+)?' + noun, 'i'), only = new RegExp('\\b(?:only|just|mostly|mainly|nothing but)\\s+(?:want |need |give me |do |watch |the )*(?:\\w+\\s+)?' + noun + '|' + noun + ' only\\b', 'i'),
      more = new RegExp('\\b(?:more|extra|additional|lots of|a lot of|plenty of|many|tons of|focus on|heavy on|watch(?:ing)?)\\s+(?:\\w+\\s+){0,2}?' + noun, 'i'); return less.test(t) ? -1 : only.test(t) ? 2 : more.test(t) ? 1 : 0; };
    const V = '(?:videos?|lectures?(?! \\d))\\b', P = '(?:practi[cs]e|problems?|questions?|quiz(?:zes)?|exercises?|mini[- ]?tests?)\\b';
    out.videos = amount(V); out.practice = amount(P); if (!out.practice && /\bvideos?\b[^.;]{0,30}\b(?:and|&|plus) (?:more |some )?(?:practi[cs]e|problems?|questions?)\b/i.test(t) && out.videos > 0) out.practice = 1; if (!out.videos && /\b(?:practi[cs]e|problems?|questions?)\b[^.;]{0,30}\b(?:and|&|plus) (?:more |some )?videos?\b/i.test(t) && out.practice > 0) out.videos = 1;
    const v = out.videos, p = out.practice;
    out.balance = v > 0 && p > 0 ? 'More of Both' : p === 2 || (v < 0 && p > 0) ? 'Mostly Practice' : v === 2 || (p < 0 && v > 0) ? 'Mostly Videos' : p > 0 || v < 0 ? 'More Practice' : v > 0 || p < 0 ? 'More Videos' : '';
    const w = when(t, today); if (w) out.date = w.date;
    /* study days */
    const dayRe = '(sun|mon|tues?|wed(?:nes)?|thu(?:rs)?|fri|sat(?:ur)?)(?:day)?s?';
    if (/\b(?:only|just)(?: (?:study|work|free))? (?:on |during )?(?:the )?weekends?\b|\bweekends? only\b/i.test(t)) out.off = [1, 2, 3, 4, 5];
    else if (/\b(?:no|not(?: on)?|skip(?:ping)?|except(?: on)?|without|don['’]?t (?:want to )?(?:study|work)(?: on)?|can['’]?t (?:study|work)(?: on)?|off on)(?: the)? weekends?\b|\bweekends? off\b|\b(?:only|just)(?: on)? weekdays\b|\bweekdays only\b/i.test(t)) out.off = [0, 6];
    else { const m = new RegExp("\\b(?:no (?:studying|study|work)(?: on)?|not on|except(?: on)?|don['’]?t (?:want to )?(?:study|work) on|can['’]?t (?:study|work)(?: on)?|(?:have |take )?off on)\\s+(" + dayRe + '(?:(?:\\s*,\\s*|\\s*,?\\s+(?:and|or)\\s+)' + dayRe + ')*)\\b', 'i').exec(t); if (m) { const l = (m[1].match(/[a-z]+/ig) || []).map(x => DAYS.findIndex(d => x.length > 2 && d.startsWith(x.toLowerCase().replace(/s$/, '').slice(0, 3)))).filter(n => n >= 0); if (l.length && l.length < 7) out.off = [...new Set(l)].sort(); } }
    /* the words the student sees */
    const c = out.chips, add = (k, x) => c.push({ k, t: x });
    if (take) add('scope', 'Only ' + scopeText(take)); if (drop) add('skip', 'Leave out ' + scopeText(drop)); if (out.exam) add('exam', 'Prepare for ' + ex[0].toLowerCase().replace(/\s*#?(\d)/, ' $1'));
    if (out.review) add('review', 'Review, not new learning');
    const BAL = { 'More of Both': 'More videos and more practice', 'Mostly Practice': 'Mostly practice', 'Mostly Videos': 'Mostly videos', 'More Practice': 'More practice', 'More Videos': 'More videos' }; if (out.balance) add('balance', BAL[out.balance]);
    if (w) add('date', 'Finish ' + (w.said === 'tomorrow' ? 'by ' : '') + w.said);
    if (out.off) add('days', out.off.length === 5 && !out.off.includes(0) ? 'Study on weekends only' : out.off.join() === '0,6' ? 'No studying on weekends' : 'No studying on ' + out.off.map(n => cap(DAYS[n]) + 's').join(' and '));
    return out;
  }

  /* Which lines belong to the asked weeks, chapters or exam. lines: [{t, row?}] -> null when the material has no such numbers, else {keep: [bool], seen: [numbers], some, all} */
  const cellsOf = l => { const r = typeof l.row === 'string' ? l.row : String(l.t); return /[\t|]/.test(r) ? r.split(/[\t|]/).map(x => x.trim()) : null; };
  function labels(lines, unit) {
    const word = UNITS.find(u => u[0] === unit)[1], range = '#?(\\d{1,2})(?!\\d|[/:]\\d)(?:\\s*(?:-|–|—|to|&|and)\\s*(\\d{1,2})(?!\\d|[/:.]\\d))?', start = new RegExp('^[\\s*•●#>-]*(?:' + word + ')\\s*' + range, 'i'), cell = new RegExp('^(?:' + word + ')?\\s*' + range + '\\b', 'i'), inside = new RegExp('(?:^|[|\\t(:–—-]\\s*)(?:' + word + ')\\s*' + range, 'i');
    const span = m => { const a = +m[1], b = m[2] ? +m[2] : a; return b >= a && b - a < 30 ? Array.from({ length: b - a + 1 }, (_, i) => a + i) : [a]; }; let col = -1;
    return lines.map(l => { const t = String(l.t), c = cellsOf(l);
      if (c && c.length > 1) { const h = c.findIndex(x => new RegExp('^(?:' + word + ')\\s*(?:#|no\\.?|number)?$', 'i').test(x)); if (h >= 0) { col = h; return null; } if (col >= 0 && col < c.length) { const m = cell.exec(c[col]); if (m) return span(m); } } else if (!c && t.trim() && col >= 0 && t.length > 60) col = -1;
      const m = start.exec(t) || (unit !== 'week' && inside.exec(c ? c.join('|') : t)); if (m) return span(m);
      if (unit === 'chapter' || unit === 'unit') { const d = /^[\s*•-]*(\d{1,2})\.\d{1,2}\b/.exec(t); if (d) return [+d[1]]; } return null; });
  }
  function inScope(lines, goal) {
    const scope = goal.scope || goal.skip; lines = lines || [];
    if (scope) {
      const l = labels(lines, scope.unit), seen = [...new Set(l.flatMap(x => x || []))].sort((a, b) => a - b); if (!seen.length) return null; let now = null;
      const keep = l.map(x => { if (x) now = x; const hit = !!now && now.some(n => scope.nums.includes(n)); return goal.scope ? hit : !hit; }); return { keep, seen, some: keep.some(Boolean), all: keep.every(Boolean) };
    }
    if (goal.exam) { /* a class schedule with its exams in it: what comes between the exam before and this one */
      const at = lines.map((l, i) => { const c = cellsOf(l), parts = (c || [String(l.t).replace(/^[\s*•-]*(?:(?:week|wk|day|class|lecture)\s*\d+|[\d/]{3,10}|[a-z]{3,9}\.? \d{1,2})\s*[:–—-]?\s*/i, '')]).map(x => new RegExp('^(?:unit |midterm )?' + EXAM + '\\s*#?(\\d{1,2})\\b', 'i').exec(x.trim())), m = parts.find(Boolean); return m && String(l.t).trim().split(/\s+/).length <= 14 ? [+m[1], i] : null; }).filter(Boolean);
      const me = at.find(x => x[0] === goal.exam); if (!me || at.filter(x => x[0] === goal.exam).length > 1) return null; const before = at.filter(x => x[1] < me[1]).pop(), from = before ? before[1] + 1 : 0;
      const rows = labels(lines, 'week').map((x, i) => x || /^\s*(?:\d{1,2}\/\d{1,2}|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.? \d{1,2})\b/i.test(String(lines[i].t))), n = (a, b) => rows.slice(a, b).filter(Boolean).length; if (n(from, me[1]) < 2 || n(me[1] + 1, lines.length) < 1) return null;
      const keep = lines.map((_, i) => i >= from && i < me[1]); return { keep, seen: at.map(x => x[0]), some: true, all: false };
    }
    return null;
  }
  const API = { read, inScope, scopeText, listText };
  root.StudyHallGoal = API; if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
