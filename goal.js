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
  /* Numbers up to 60 stand for "to the end": "week 6 onward" */
  const scopeText = s => { const open = s.nums[s.nums.length - 1] === 60 && s.nums.length > 1; let n = s.nums; if (open) { let i = n.length - 1; while (i > 0 && n[i - 1] === n[i] - 1) i--; n = n.slice(0, i + 1); } return (n.length > 1 ? s.unit + 's ' : s.unit + ' ') + listText(n) + (open ? ' onward' : ''); };

  /* ---- which part of the material ----
     Each "weeks 6-8" is read together with the words right before it. Where a sentence could mean two things nothing is read: a missing choice costs a click, a wrong one costs the exam. */
  const SMALL = '(?:me|to|up|about|any|all|of|the|my|on|over|in|from|for|anything|stuff|material|topics?|content|work|with|again|this|please)', NEG = "(?:do not|does not|did not|have not|has not|is not|am not|are not|can not|could not|would not|don'?t|doesn'?t|didn'?t|haven'?t|hasn'?t|isn'?t|can'?t|won'?t|wouldn'?t|never|not|no need to|no reason to|without)";
  const VERB = '(?:want|need|include|cover|teach|do|study|studying|give|show|add|learn|review|reviewing|care|put|plan|schedule|see|have|bother|worry|be|tested|covering|doing|going|wanna|required)', DROPV = '(?:skip(?:ping)?|exclud(?:e|ing)|omit(?:ting)?|remov(?:e|ing)|drop(?:ping)?|cut(?:ting)?(?: out)?|leav(?:e|ing) out|ignor(?:e|ing))';
  const END = '(?:\\s+' + SMALL + ')*\\s*$', rx = p => new RegExp(p, 'i');
  const R = {
    noDrop: rx('\\b' + NEG + '\\b[^.;]{0,25}\\b' + DROPV + END), notJust: rx("(?:\\bnot|n't|\\bmore than)\\b[^.;,]{0,20}\\b(?:just|only|limited to)\\b[^.;,]*$"),
    drop: rx('\\b(?:' + DROPV + '|except(?:ing)?(?: for)?|without|nothing|apart from|besides|other than|aside from|minus|no|not|but not|done with|finished with|no need for|no need to (?:do|study|cover|learn|review))' + END),
    allBut: rx('\\b(?:everything|anything|all(?:\\s+(?:of|the|my|\\w+s))*|every \\w+)\\s+but(?:\\s+(?:for|the|not))*\\s*$'), negVerb: rx('\\b' + NEG + '(?:\\s+(?:really|even|to|' + VERB + '))+' + END),
    known: rx("\\b(?:already|i|i'?ve|we|we'?ve|have)\\s+(?:(?:already|just|mostly|basically|have|really|feel|am)\\s+)*(?:know|knew|understand|understood|learned|learnt|did|done|covered|finished|completed|studied|mastered|got|passed|good|comfortable|confident)" + END + "|\\b(?:finished|mastered|completed|(?:i'?m|am|feel) (?:good|done|fine|ok|okay|comfortable|confident))" + END),
    negKnown: rx('\\b(?:' + NEG + ')\\b[^.;,]{0,22}\\b(?:know|understand|understood|get|got|learn(?:ed|t)|finish(?:ed)?|cover(?:ed)?|studied|complete(?:d)?|done|did|mastered|started|good|comfortable|confident|sure|remember)\\b'),
    trap: rx('\\b(?:' + NEG + '|' + DROPV + '|except|no)\\b'), more: rx("\\b(?:more|extra|additional|most|especially|particularly|mostly|mainly|emphasi[sz]e|emphasis|struggl\\w*|weak|hard(?:er|est)?|stuck|confused|lost|bad|behind|less|fewer|easier)\\b"),
    when: rx("\\b(?:exams?|tests?|quiz(?:zes)?|midterms?|finals?|due|class(?:es)?|break|semester|school)\\b[^,]{0,12}\\b(?:is|are|in|on|during|of|at|after|starts?)\\s*(?:the\\s+)?$"), when2: rx("\\b(?:by|due|starts|currently (?:in|on)|now (?:in|on)|we(?:'?re| are) (?:in|on|at)|i(?:'?m| am) (?:in|on|at)|during|class (?:is )?(?:in|on|at))\\s*(?:the\\s+)?$"),
    examOn: rx("\\b(?:exams?|tests?|quiz(?:zes)?|midterms?|finals?)\\b[^,.;]{0,12}\\b(?:on|over|about|of)\\s*(?:the\\s+)?$"),
    /* "skip everything except chapter 5", "I know everything but week 5": two negatives, so just that part */
    unsure: rx("\\b(?:maybe|might|perhaps|possibly|probably|not sure)\\b[^.;,]*$"),
    twice: rx("\\b(?:" + DROPV + "|know|understand|learn(?:ed|t)|did|done|covered|finished|studied|mastered|nothing)\\b[^.;,]{0,20}\\b(?:everything|anything|all(?:\\s+(?:of|the|my|\\w+s))*|every \\w+|it all)\\s+(?:but|except(?: for)?|besides|apart from|other than)" + END), nothingBut: rx('\\bnothing\\s+(?:but|except|besides|other than)' + END), onlyKnow: rx("\\b(?:i|we)\\s+(?:only|just)\\s+(?:know|knew|understand|learned|learnt|did|covered|finished|studied)" + END),
    /* a clear wish right before the part. Without one the part is not read, whatever else the sentence says. */
    wish: rx("(?:^|\\b(?:teach|cover|covers|covering|learn|study|studying|review|reviewing|focus|help|helps|prepare|prep|ready|plan|schedule|include|do|show|give|need|want|practi[cs]e|over|work on|working on|quiz me|cram|make|build|create|understand|catch up|master|finish|complete|only|just|now|for|bio|biology|chem|chemistry|physics|math|algebra|geometry|calc|calculus|history|stats|statistics|economics|psychology|science|anatomy)\\b)(?:\\s+(?!(?:before|after|past|until|till|than|comes|move|no|not|nothing|because|when|if|started|start|finished|done|got|was|were|is|are|end|stop|at)\\b)[\\w']+){0,6}\\s*$"),
    bareWish: rx('^(?:\\s|\\b(?:please|the|hi|hey|ok|okay|ap|us|world|my|to|all|of|everything|in|from|i|me|it|its|and|now)\\b)*$'),
    onlyBefore: rx("\\b(?:only|just|nothing but)(?:\\s+(?:the|to|do|for|on|about|study|teach me|want|need|cover|material|from|in))*\\s*$"), upTo: rx('\\b(?:up to|through|thru|everything (?:to|until|till))\\s*(?:the\\s+|and including\\s+)?$'), before: rx('\\b(?:everything|all(?: \\w+)?|anything|stuff|material|topics?|content) (?:before|prior to)\\s*(?:the\\s+)?$'),
    after: rx('\\b(?:everything|all(?: \\w+)?|anything|stuff|material|topics?|content|start(?:ing)?|begin(?:ning)?) (?:after|past)\\s*(?:the\\s+)?$'), since: rx('\\b(?:(?:start|begin)(?:ning|ing)?(?: (?:me|it|the plan|the schedule|studying))?(?: off)? (?:from|at|on|in)|starting with|beginning with|everything (?:from|since)|(?:teach|show|take) me from)\\s*(?:the\\s+)?$'), startWith: rx('\\bstart (?:me |off )?with\\s*(?:the\\s+)?$')
  };
  const COVER_ALL = /\b(?:cover|teach|include|do|review|keep|learn|study|see|want|need)\s+(?:me\s+)?(?:everything|all of it|the rest|the whole thing|all the (?:material|chapters|weeks|units|topics))\b(?!\s+(?:up|through|thru|until|till|before|after|from|since|in|for|about|on|but|except|to)\b)|\beverything else\b|\bthe rest too\b/i;
  /* an exam alone is no wish for the known part: "I already know chapter 1. My exam is in a week" */
  const MORE_WISH = /\b(?:review|practi[cs]e|videos?|refresh|questions?|problems?|(?:quiz|test) me|(?:exam|test|quiz|midterm|final)(?: is)? (?:on|about|over|covers) (?:it|them|this|that|these|those|both))\b/i;
  /* "I already know chapter 1. Review everything else": the wish is about the other parts */
  const OTHERS = /\b(?:everything|anything|all|what(?:ever)?)(?:'s| is)? (?:else|left|remaining)\b|\bthe (?:rest|remaining|remainder|others?)\b|\b(?:all|any) (?:of )?(?:the |my )?others?\b/i;
  const CARD = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
  /* usual typos, and numbers in words next to a unit: "weks six to eight", "the first 3 chapters", "the 3rd week" */
  function plain(t) {
    t = t.replace(/[’`]/g, "'").replace(/\b(?:al+redy|allready|alrdy)\b/ig, 'already').replace(/\bwe+ks?\b|\bwee?eks?\b/ig, w => /s$/i.test(w) ? 'weeks' : 'week').replace(/\bcha?p?t[er]{0,2}s?\b|\bchaper(s?)\b/ig, w => /s$/i.test(w) ? 'chapters' : 'chapter').replace(/\bskp\b/ig, 'skip').replace(/\bdont\b/ig, "don't").replace(/\bcannot\b/ig, 'can not');
    const w = CARD.join('|'), digits = x => x.replace(new RegExp('\\b(?:' + w + ')\\b', 'ig'), n => CARD.indexOf(n.toLowerCase()) + 1);
    t = t.replace(new RegExp('\\b(?:' + ANY + ')\\s+(?:' + w + ')\\b(?:\\s*(?:-|–|,|to|through|thru|and|&)\\s*(?:and\\s+)?(?:' + w + ')\\b)*', 'ig'), digits);
    t = t.replace(new RegExp('\\b(?:the\\s+)?first\\s+(\\d{1,2}|' + w + ')\\s+(' + ANY + ')(?=\\s|[.,;!?]|$)', 'ig'), (_, n, u) => u + ' 1-' + digits(n)); return t.replace(new RegExp('\\b(\\d{1,2})(?:st|nd|rd|th)\\s+(week|chapter|unit|module|lesson|section|lecture)\\b', 'ig'), '$2 $1');
  }
  const SPAN = new RegExp('\\b(?:between|(?:start|begin)(?:ing|ning)? (?:at|from|on|in|with))\\s+(?:the\\s+)?(' + ANY + ')\\s*#?(\\d{1,2})\\s*,?\\s*(?:and|then|to)?\\s*(?:(?:end|stop|finish)(?:ing)? (?:at|on|in|with|after))?\\s*(?:the\\s+)?(?:' + ANY + ')?\\s*#?(\\d{1,2})\\b(?!\\s*(?:days?|hours?|weeks?|months?|videos?|[/:]))', 'ig');
  const LAST = 60, upFrom = n => Array.from({ length: LAST - n + 1 }, (_, i) => n + i);
  function scopes(raw) {
    const t = plain(raw).replace(SPAN, (all, u, a, b) => /between|end|stop|finish/i.test(all) && +b > +a ? 'only ' + u + ' ' + a + '-' + b : all), N = '(\\d{1,2})(?!\\d|[.:/]\\d|\\s*(?:%|st|nd|rd|th|am|pm|days?|hours?|hrs?|minutes?|mins?|times?|videos?|questions?|problems?|pages?)\\b)';
    const head = new RegExp('\\b(' + ANY + ')\\s*(?:(through|thru|from|numbers?|no\\.?|of)\\s+)?#?' + N, 'ig'), next = new RegExp('^\\s*(-|–|—|to|thru|through|until|till|and|&|,(?:\\s*and)?|or|plus|(?=\\s\\d))\\s*(?:(' + ANY + ')\\s*)?#?' + N, 'i');
    const less = new RegExp('^[\\s,(]*(?:but|and|just)?\\s*(?:except(?: for)?|minus|without|skip(?:ping)?|not|excluding|leave out|leaving out|no|but)\\s+(?:for\\s+)?(?:number\\s+)?' + N, 'i');
    const onward = /^\s*(?:\+|(?:and|or)\s+(?:up|above|later|after|beyond|on(?:wards?)?)\b|on(?:wards?)?\b(?!\s+(?:my|the|a|mon|tue|wed|thu|fri|sat|sun))|forward\b|(?:to|until|till|through) the end\b)/i;
    const out = { take: [], drop: [], knew: [], unclear: false, rest: false }, firsts = [], unread = []; let prev = null, prevExam = false, end = 0;
    for (let m; (m = head.exec(t));) {
      const unit = unitOf(m[1]), nums = new Set([+m[3]]); let last = +m[3], at = m.index + m[0].length;
      for (let r; (r = next.exec(t.slice(at)));) { if (r[2] && (unitOf(r[2]) !== unit || !/^(?:-|–|—|to|thru|through|until|till)$/i.test(r[1]))) break; /* a part named with its own word is read on its own: "chapter 5, chapter 4 is done" */ const n = +r[3]; if (/^(?:-|–|—|to|thru|through|until|till)$/i.test(r[1]) && n > last && n - last < LAST) for (let i = last; i <= n; i++) nums.add(i); else nums.add(n); last = n; at += r[0].length; }
      const before = t.slice(0, m.index), gap = t.slice(end, m.index), sentence = gap.split(/[.;!?\n]/).pop(), fresh = prev === null || sentence !== gap, joined = !fresh && /^[\s,&]*(?:(?:and|or|also|plus|then|as well as|even)\b[\s,]*)*(?:the\s+)?$/i.test(gap);
      const clause = sentence.split(/,|\b(?:but|however|then|so|just|only|instead|because|since i)\b|\band\s+(?=(?:teach|do|study|show|give|start|cover|focus|learn|help|include|want|need|review|go|i|i'm|make|have|also)\b)/i).pop();
      let kind = 'take', open = 0; head.lastIndex = at; const o = onward.exec(t.slice(at)); if (o) { open = 1; at += o[0].length; }
      const tail = t.slice(at), onlyAfter = /^\s*(?:material |stuff |content |topics? |please )?(?:only\b|and (?:nothing else|that'?s it)\b)/i.test(tail);
      /* what the rest of the clause says about it: "chapters 1-3 are done", "chapter 5 can be skipped", "week 3 is hard" */
      const rest = tail.split(/[.;,!?\n]|\b(?:but|however|then|because|so|now)\b|\band\s+(?=(?:i|we|give|teach|show|my|the|more|then|no|make|please|start|skip|do)\b)/i)[0].split(new RegExp('\\b(?:' + ANY + ')\\s*#?\\d', 'i'))[0].replace(/\b(?:(?:but|and)\s+)?(?:not|no|skip|without|except(?: for)?)\s*$/i, ''), asks = /\b(?:should|do|can|may) (?:i|we)\b|\bis it (?:ok|okay|fine)\b/i.test(sentence);
      const said = /(?:n't|\bnot|\bno)\s+(?:\w+\s+)?(?:need(?:ed)?|on|in|included|necessary|required|important|part)\b|\b(?:can|could|should|may) be (?:skipped|left out|dropped|removed|ignored)\b|\bcan wait\b|\bis optional\b/i.test(rest) ? 'drop'
        : /^\s*(?:(?:material|stuff|content|is|are|was|were|i|i've|we|we've|have|all|both|pretty|very|super|really|mostly|too)\s+)*(?:done|finished|completed?|covered|easy|fine|already|know|understand|learned|learnt|mastered)\b/i.test(rest) && !/n't|\bnot\b/i.test(rest) ? 'knew'
        : /n't\b|\b(?:not|hard|difficult|confus\w*|later|down|end|less|last|before|mov\w*|was|were|will|can|could|should)\b|\b(?:is|are)\b(?!\s+(?:in|on|due|this|next|tomorrow|what|all)\b)/i.test(rest) ? 'other' : '';
      const first = kind === 'take' && (/\bfirst\b/i.test(rest) || R.startWith.test(sentence)) && !said, exam = joined && prevExam || /* "my exam covers chapters 1-3 and chapter 5" */ R.examOn.test(before) || /\b(?:exams?|tests?|quiz|midterm|final)\b[^.;,]{0,20}\b(?:covers?|includes?|has)\s*(?:the\s+)?$/i.test(before);
      if (asks || R.unsure.test(sentence)) kind = '';
      else if (R.nothingBut.test(sentence) || R.twice.test(sentence) && !R.noDrop.test(sentence) && !new RegExp('\\b' + NEG + '\\b', 'i').test(sentence)) { kind = 'take'; if (R.twice.test(sentence)) out.rest = true; }
      else if (R.noDrop.test(sentence) || R.notJust.test(sentence)) kind = '';
      else if (R.allBut.test(sentence)) kind = 'drop';
      else if (R.onlyKnow.test(sentence)) kind = 'knew';
      else if (joined && !said) kind = prev;
      else if (R.negKnown.test(clause)) kind = '';
      else if (R.known.test(clause)) kind = 'knew';
      else if (R.negVerb.test(clause) || R.drop.test(clause)) kind = /^\s*(?:down|short|to (?:one|a|\d))\b/i.test(rest) || !fresh && prev === 'knew' && /\bbut\b/i.test(gap) ? '' : 'drop';
      else if (R.trap.test(clause)) kind = '';
      else if (said) kind = said === 'other' ? '' : said;
      else if (first) kind = '';
      else if (R.when.test(before) && !(R.examOn.test(before) && (unit !== 'week' || nums.size > 1)) || (unit === 'week' || !/\bduring\s*$/i.test(before)) && R.when2.test(before)) kind = '';
      else if (R.more.test(clause) && !onlyAfter && !R.onlyBefore.test(sentence)) kind = '';
      else if (!(onlyAfter || R.onlyBefore.test(sentence) || R.examOn.test(before) || R.wish.test(clause) && clause.trim() || R.bareWish.test(clause) && !/^\s*(?!(?:only|please|material|stuff|content|topics?|for|on|in|and|to|is|are|except|excluding|but|without|minus|skip|by|due|section|sections|lesson|lessons)\b)[a-z]/i.test(rest) || [R.upTo, R.before, R.after, R.since].some(x => x.test(before))
        || unit !== 'week' && /^\s*(?:exams?|tests?|quiz|midterm)\b/i.test(rest) || /^\s*(?:is|are) (?:on|in) (?:the|my) (?:exam|test|quiz|midterm|final)\b/i.test(rest))) kind = '';
      if (kind === 'take' && nums.size === 1) {
        if (R.upTo.test(before)) for (let i = 1; i < last; i++) nums.add(i); else if (R.before.test(before)) { nums.delete(last); for (let i = 1; i < last; i++) nums.add(i); }
        else if (R.after.test(before)) { nums.delete(last); last++; nums.add(last); open = 1; } else if (R.since.test(before)) open = 1;
      } else if (kind === 'take' && R.since.test(before) && !/[-–—]|to|thr/i.test(t.slice(m.index + m[0].length, at))) open = 1;
      if (open) upFrom(last).forEach(n => nums.add(n));
      /* "weeks 6-8 but not 7" */
      for (let r; (r = less.exec(t.slice(at)));) { at += r[0].length; const cut = [+r[1]]; let l = +r[1]; for (let q; (q = next.exec(t.slice(at))) && !q[2];) { const n = +q[3]; if (/^(?:-|–|—|to|thru|through|until|till)$/i.test(q[1]) && n > l) for (let i = l; i <= n; i++) cut.push(i); else cut.push(n); l = n; at += q[0].length; } if (kind === 'take' || kind === 'drop') cut.forEach(n => nums.delete(n)); }
      head.lastIndex = at; end = at; prev = kind; prevExam = exam; const l = [...nums].filter(n => n > 0).sort((a, b) => a - b); if (/^\s*(?:and|&)\s*$/i.test(gap) && /^\s*(?:are|were)\b/i.test(rest) && (said === 'knew' || said === 'drop') && out.take.length) out[said].push(out.take.pop()); /* "weeks 1-3 and week 5 are done" */
      if (l.length) (kind ? out[kind] : first ? firsts : unread).push({ unit, nums: l, exam });
    }
    if (out.take.length) out.take.push(...firsts); /* "weeks 1-4 first, then weeks 5-8": both. Alone, "chapter 4 first" is an order, not a limit. */
    if (out.take.some(s => !s.exam)) out.take = out.take.filter(s => !s.exam); /* what the student asks for, not all that the exam covers */
    if (unread.some(u => out.knew.some(k => k.nums.some(n => u.nums.includes(n))))) out.knew = [];
    out.unread = unread.length;
    if (out.take.length && COVER_ALL.test(t)) out.take = [];
    /* weeks and chapters in one wish cannot both be followed; a section or lesson inside one chapter is read as that chapter */
    const units = l => [...new Set(l.map(s => s.unit))], INNER = ['section', 'lesson', 'lecture'];
    for (const k of ['take', 'drop', 'knew']) if (units(out[k]).length > 1) { const big = out[k].filter(s => !INNER.includes(s.unit)); if (k === 'take' && units(big).length === 1 && big.length === 1 && big[0].nums.length === 1) out[k] = big; else { out[k] = []; out.unclear = true; } }
    /* "skip week 2, I already know chapter 4": the two cannot be counted together */
    if (units(out.take.concat(out.drop, out.knew)).length > 1) out.unclear = true;
    if (out.unclear) out.take = out.drop = out.knew = [];
    return out;
  }
  const merge = l => l.length ? { unit: l[0].unit, nums: [...new Set(l.flatMap(s => s.nums))].sort((a, b) => a - b) } : null;

  /* ---- when ---- */
  const MON = 'jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?', MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  function dayOf(y, m, d, today) { const make = yy => { const x = new Date(Date.UTC(yy, m - 1, d)); return x.getUTCMonth() === m - 1 && x.getUTCDate() === d ? x.toISOString().slice(0, 10) : ''; }; if (y) { const s = make(y < 100 ? 2000 + y : y); return s >= today ? s : ''; } const s = make(+today.slice(0, 4)); return s && s >= today ? s : make(+today.slice(0, 4) + 1); }
  function when(t, today) {
    if (!today) return null; t = t.replace(new RegExp('\\b(' + MON + ')\\.', 'ig'), '$1').replace(new RegExp('\\b((?:' + MON + ')\\s+\\d{1,2}(?:st|nd|rd|th)?|\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+)?(?:' + MON + '))\\s*,\\s*(?=20\\d\\d\\b)', 'ig'), '$1 '); /* the year stays with its day */
    t = t.replace(new RegExp('\\b((?:sun|mon|tues?|wed(?:nes)?|thu(?:rs?)?|fri|sat(?:ur)?)(?:day)?)\\s*,\\s*(?=(?:the\\s+)?(?:(?:' + MON + ')\\b|\\d{1,2}(?:/|st|nd|rd|th|\\s+(?:of\\s+)?(?:' + MON + ')\\b)))', 'ig'), '$1 '); /* "Friday, January 8" is one date */
    if (!new RegExp('\\b(?:' + EXAM + 's?|midterms|finals|due|deadline|ready|prepared?|finish|done|learn|study|plan|schedule|teach|need|want|review(?:ing)?|cram)\\b', 'i').test(t)) return null;
    const examRe = new RegExp('\\b(?:' + EXAM + 's?|midterms|finals|due|deadline)\\b', 'i'), PAST = /\b(?:learn(?:ed|t)|took|taken|studied|was|were|missed|ago|last|finished|covered|failed|passed|started)\b/i;
    const parts = t.split(/[.;!?,\n]+(?=\s|$)|\bbut\b|\band\s+(?=(?:the|my|our|i|we|it|its|it's)\b)/i).filter(x => x.trim()), test = new RegExp('\\b(?:' + EXAM + 's?|midterms|finals)\\b', 'i');
    /* the test first, then other due dates, then the rest; a test that is over or not there gives no date */
    const over = new RegExp("\\b(?:no|not an?|isn't an?) (?:\\w+ )?" + EXAM + "|\\b(?:was|were|had|took|failed|passed|cancell?ed|birthday)\\b|(?:\\bnot|n['’]?t) (?:on|in|this|next|until|till|due|for|today|tomorrow|(?:" + DAYS.map(d => d.slice(0, 3)).join('|') + ")[a-z]*|(?:" + MON + "))\\b", 'i'), live = parts.filter(x => !over.test(x)), order = live.filter(x => test.test(x)).concat(live.filter(x => !test.test(x) && examRe.test(x)), live.filter(x => !examRe.test(x) && !PAST.test(x)));
    const unitDays = (n, u) => /^d/i.test(u) ? addDays(today, n) : /^w/i.test(u) ? addDays(today, 7 * n) : addMonths(today, n), by = 'by your test', dow = new Date(today + 'T00:00:00Z').getUTCDay();
    const dates = x => (x.match(new RegExp('\\b(?:' + MON + ')\\s+\\d{1,2}|\\b\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+)?(?:' + MON + ')\\b|\\b\\d{1,2}/\\d{1,2}\\b', 'ig')) || []).length;
    if (!live.some(x => test.test(x)) && live.reduce((n, x) => n + dates(x), 0) > 1) return null; /* a date for each part cannot be followed */
    for (const c of order) {
      const ex = examRe.test(c); let m, date = '';
      if ((m = new RegExp('\\b(?:in|within|over the next|for the next|have|only have|(?:is|are|its|it\'s)) (?:just |only |about |like )?(' + NUM + ') (?:more )?(days?|weeks?|months?)\\b(?! (?:ago|of|before|behind|worth|straight|each|per|review|plan))', 'i').exec(c)) || (m = new RegExp('\\b(' + NUM + ') (days?|weeks?|months?) (?:from (?:now|today)|away|left|(?:until|till?|before) (?:my|the|our)|to (?:study|learn|prepare|review|get ready))\\b', 'i').exec(c))) {
        const n = num(m[1]); if (n > 0 && !(/^m/i.test(m[2]) && n > 12) && !(/^w/i.test(m[2]) && n > 52)) return { date: unitDays(n, m[2]), said: 'in ' + n + ' ' + m[2].toLowerCase().replace(/s$/, '') + (n === 1 ? '' : 's') };
      }
      const near = ex || /\b(?:by|before|until|till|due|ready)\b/i.test(c); if (!near) continue;
      if (new RegExp('\\b' + EXAM + 's?\\b[^.!?]{0,30}\\b(?<!after )tomorrow\\b|\\btomorrow\\b[^.!?]{0,25}\\b' + EXAM + '\\b', 'i').test(c)) return { date: addDays(today, 1), said: 'by tomorrow' };
      const many = c.match(new RegExp('\\b(?:' + MON + ')\\s+\\d{1,2}|\\b\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+)?(?:' + MON + ')\\b|\\b\\d{1,2}/\\d{1,2}\\b', 'ig')) || []; if (many.length > 1) return null;
      const wd = /\b(sun|mon|tues?|wed(?:nes)?|thu(?:rs?)?|fri|sat(?:ur)?)(?:day)?\b(?!s)/i.exec(c), dowOf = wd ? DAYS.findIndex(x => x.startsWith(wd[1].toLowerCase().slice(0, 3))) : -1;
      if ((m = new RegExp('\\b(' + MON + ')\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b(?:\\s+(\\d{4}))?', 'i').exec(c))) date = dayOf(+m[3] || 0, MONTHS.indexOf(m[1].slice(0, 3).toLowerCase()) + 1, +m[2], today);
      else if ((m = new RegExp('\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?(' + MON + ')\\b(?:\\s+(\\d{4}))?', 'i').exec(c))) date = dayOf(+m[3] || 0, MONTHS.indexOf(m[2].slice(0, 3).toLowerCase()) + 1, +m[1], today);
      else if ((m = /(?:\b(?:on|by|is|its|it's|due|before|until|till|for|(?:sun|mon|tues?|wed(?:nes)?|thu(?:rs?)?|fri|sat(?:ur)?)(?:day)?)\s+|\(|:\s*)(\d{1,2})\/(\d{1,2})(?:\/(\d{4}|\d{2}))?(?![\d/])(?!\s+of\b)/i.exec(c))) date = dayOf(+m[3] || 0, +m[1], +m[2], today);
      else if (wd && (m = /day,?\s+(?:the\s+)?(\d{1,2})(?:st|nd|rd|th)\b/i.exec(c))) { for (let i = 1; i < 62 && !date; i++) { const x = addDays(today, i); if (+x.slice(8) === +m[1] && new Date(x + 'T00:00:00Z').getUTCDay() === dowOf) date = x; } if (!date) return null; }
      else if (!/\b(?:every|each)\b/i.test(c) && (m = /\b(this|next|on|is|by|before|until|till|coming|starts?)\s+(?:this\s+|next\s+)?(sun|mon|tues?|wed(?:nes)?|thu(?:rs?)?|fri|sat(?:ur)?)(?:day)?\b(?!s)/i.exec(c))) { const d = DAYS.findIndex(x => x.startsWith(m[2].toLowerCase().slice(0, 3))); let n = (d - dow + 7) % 7 || 7; if (/\bnext\s/i.test(m[0]) && n <= (7 - dow) % 7) n += 7; date = addDays(today, n); }
      else if (/\bnext week\b/i.test(c)) date = addDays(today, (8 - dow) % 7 || 7);
      if (date && many.length && wd && new Date(date + 'T00:00:00Z').getUTCDay() !== dowOf) return null; /* "Friday January 6" that is no Friday */
      if (date && date <= addDays(today, 370)) return { date, said: ex ? by : 'in time' };
    }
    return null;
  }

  function read(text, today) {
    const t = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 600), out = { text: t, scope: null, skip: null, exam: 0, review: false, videos: 0, practice: 0, balance: '', date: '', off: null, chips: [] }; if (!t) return out;
    const s = scopes(t); out.unclear = s.unclear; let take = merge(s.take), drop = merge(s.drop.concat(take ? s.knew : []));
    if (!take && s.knew.length) { if (!s.drop.length && !s.unread && MORE_WISH.test(t) && !OTHERS.test(t)) take = merge(s.knew); else drop = merge(s.drop.concat(s.knew)); }
    if (take && drop && drop.unit === take.unit) { const left = take.nums.filter(n => !drop.nums.includes(n)); if (left.length) take = { unit: take.unit, nums: left }; drop = null; }
    out.scope = take; out.skip = drop;
    /* "I failed exam 1, get me ready for exam 2": the one still to come. Two at once ("exams 1 and 2") cannot be followed. */
    const named = [...t.matchAll(new RegExp('\\b(?:' + EXAM + ')s?\\s*#?(\\d{1,2})\\b(?!\\s*(?:st|nd|rd|th|days?|weeks?|months?|questions?|(?:' + MON + ')\\b|[/:]\\d))(\\s*(?:-|and|&|to)\\s*#?\\d)?', 'ig'))];
    const over = /\b(?:failed|took|passed|bombed|did|finished|aced|had|got|after|since|done with|not|don['’]?t|won['’]?t|isn['’]?t|unlike)\b[^.;,!?]*$/i, past = behindThem(t, named.map(m => ({ at: m.index, end: m.index + m[0].length })), over);
    const exams = named.filter((m, i) => !past[i]), ex = exams[0];
    if (ex && !take && !exams.some(m => m[2]) && new Set(exams.map(m => m[1])).size === 1) { out.exam = +ex[1]; out.quiz = /^quiz/i.test(ex[0]); }
    const noNoun = t.replace(/\breview (?:packets?|sheets?|guides?|slides?|sessions?|questions?|problems?)\b/ig, ' ');
    const learned = /\b(?:already|i(?:['’]?ve)?) (?:have )?(?:already )?(?:learn(?:ed|t)|studied|covered|went over|know|understand|did|took|taken)\s+(?:most of |all of |all )?(?:it|this|that|them|these|those|everything|all|most|the (?:material|content|topics?|stuff|class|course|unit|chapters?|lessons?))\b|\balready (?:learn(?:ed|t)|studied|covered) (?:in class\b|$)/i.test(noNoun);
    const again = /\b(?:i(?:['’]?m| am)? (?:just |only |mostly )?reviewing|(?:just|only|need to|want to|a|quick|to|me) (?:a )?(?:quick )?(?:review|recap|refresher?)|brush(?:ing)? up|refresh my|recap)\b/i.test(noNoun);
    out.review = (learned || again || (!!take && !s.take.length)) && !s.rest && !/\b(?:never|haven['’]?t|have not|didn['’]?t|did not|don['’]?t|do not) (?:really |yet |even )?(?:learn(?:ed|t)?|stud(?:y|ied)|cover(?:ed)?|know|understand|review(?:ed)?)\b|\bfrom (?:the (?:beginning|start)|scratch)\b/i.test(t);
    const said = t.replace(/(?:\bnot|n['’]t|\bdont|\bmore than)\b[^.,;]{0,20}?\b(?:just|only|mostly)\b(?:\s+(?:watch\w*|do|get|have))?/ig, ' ').replace(/\b(?:do not|don['’]?t) mind\b[^.,;]*/ig, ' ').replace(/\b(?:no|not|without)\s+(?:any\s+)?(?:practi[cs]\w+|problems?|videos?|quiz\w*)\s+on\s+(?:the\s+)?(?=weekend|sun|mon|tue|wed|thu|fri|sat)/ig, ' '), amount = noun => { const less = new RegExp('\\b(?:too many|too much|enough|stop giving me|tired of|no|fewer|less|without|skip(?: the)?|not (?:many|much)|(?:do not|don[\'’]?t) (?:want|need|like)(?: to watch)?(?: any| many| the)?)\\s+(?:\\w+\\s+)?' + noun, 'i'), only = new RegExp('\\b(?:only|just|mostly|mainly|nothing but)\\s+(?:want |need |give me |do |watch |the )*(?:\\w+\\s+)?' + noun + '|' + noun + ' only\\b', 'i'),
      more = new RegExp('\\b(?:more|extra|additional|lots of|a lot of|plenty of|many|tons of|focus on|heavy on|watch(?:ing)?)\\s+(?:\\w+\\s+){0,2}?' + noun, 'i'); return less.test(said) ? -1 : only.test(said) ? 2 : more.test(said) ? 1 : 0; };
    const V = '(?:videos?|lectures?(?! \\d))\\b', P = '(?:practi[cs]e|problems?|questions?|quiz(?:zes)?|exercises?|mini[- ]?tests?)\\b';
    out.videos = amount(V); out.practice = amount(P); if (!out.practice && /\bvideos?\b[^.;]{0,30}\b(?:and|&|plus) (?:more |some )?(?:practi[cs]e|problems?|questions?)\b/i.test(t) && out.videos > 0) out.practice = 1; if (!out.videos && /\b(?:practi[cs]e|problems?|questions?)\b[^.;]{0,30}\b(?:and|&|plus) (?:more |some )?videos?\b/i.test(t) && out.practice > 0) out.videos = 1;
    const v = out.videos, p = out.practice;
    out.balance = v > 0 && p > 0 ? 'More of Both' : p === 2 || (v < 0 && p > 0) ? 'Mostly Practice' : v === 2 || (p < 0 && v > 0) ? 'Mostly Videos' : p > 0 || v < 0 ? 'More Practice' : v > 0 || p < 0 ? 'More Videos' : '';
    const w = when(plain(t), today); if (w) { out.date = w.date; out.said = w.said; }
    /* study days */
    const DAY1 = '(?:sun|mon|tues?|wed(?:nes)?|thu(?:rs)?|fri|sat(?:ur)?)(?:day)?s?', idx = x => DAYS.findIndex(d => d.startsWith(x.toLowerCase().slice(0, 3)));
    let td = t.replace(/\bnot (?:just|only)\b[^.,;]{0,20}\bweekends?\b/ig, ' ').replace(new RegExp('\\b(' + DAY1 + ')\\s*(?:to|through|thru|-|–)\\s*(' + DAY1 + ')\\b', 'ig'), (_, a, b) => { const l = []; for (let i = idx(a); ; i = (i + 1) % 7) { l.push(DAYS[i]); if (i === idx(b) || l.length > 7) break; } return l.join(' and '); });
    if (new RegExp('\\bweekends?\\s*(?:,|or|and|&)\\s*(?:on\\s+)?' + DAY1 + '\\b|\\b' + DAY1 + '\\s*(?:,|or|and|&)\\s*(?:on\\s+)?(?:the\\s+)?weekends?\\b', 'i').test(td)) td = td.replace(/\b(?:the )?weekends?\b/ig, 'saturday and sunday');
    const dayRe = '(sun|mon|tues?|wed(?:nes)?|thu(?:rs)?|fri|sat(?:ur)?)(?:day)?s?';
    if (/\b(?:only|just)(?: (?:study|work|free))? (?:on |during )?(?:the )?weekends?\b|\bweekends? only\b/i.test(td)) out.off = [1, 2, 3, 4, 5];
    else if (/\bno (?:studying|study|work|practi[cs]e|practi[cs]ing|homework|problems|videos?) on (?:the )?weekends?\b|\b(?:no|not(?: on)?|skip(?:ping)?|except(?: on)?|without|don['’]?t (?:want to )?(?:study|work)(?: on)?|can['’]?t (?:study|work)(?: on)?|off on)(?: the)? weekends?\b|\bweekends? off\b|\b(?:only|just)(?: on)? weekdays\b|\bweekdays only\b/i.test(td)) out.off = [0, 6];
    else { const list = x => (x.match(/[a-z]+/ig) || []).map(x => DAYS.findIndex(d => x.length > 2 && d.startsWith(x.toLowerCase().replace(/s$/, '').slice(0, 3)))).filter(n => n >= 0), LIST = '(' + dayRe + '(?:(?:\\s*,\\s*(?:and\\s+)?|\\s*,?\\s+(?:and|or|&)\\s+)' + dayRe + ')*)\\b', on = new RegExp('\\b(?:only|just)\\s+(?:able to |want to |free to )?(?:study|work|free|available)\\s+(?:on\\s+)?' + LIST + '|\\b(?:study|work|free|available)(?:ing)?\\s+only\\s+(?:on\\s+)?' + LIST + '|\\bonly\\s+on\\s+' + LIST, 'i').exec(td); if (on && !new RegExp(EXAM, 'i').test(on[0])) { const l = list(on[0].replace(/^\D*?(?=\b(?:sun|mon|tue|wed|thu|fri|sat))/i, '')); if (l.length) out.off = [0, 1, 2, 3, 4, 5, 6].filter(n => !l.includes(n)); }
      const m = !on && new RegExp("\\b(?:no (?:studying|study|work|practi[cs]e|practi[cs]ing|homework)(?: on)?|not on|except(?: on)?|don['’]?t (?:want to )?(?:study|work) on|can['’]?t (?:study|work)(?: on)?|(?:have |take )?off on)\\s+(" + dayRe + '(?:(?:\\s*,\\s*|\\s*,?\\s+(?:and|or)\\s+)' + dayRe + ')*)\\b', 'i').exec(td); if (m && !(/^not/i.test(m[0]) && new RegExp('\\b' + EXAM + 's?\\b[^.;,!?]*$', 'i').test(td.slice(0, m.index)))) { const l = (m[1].match(/[a-z]+/ig) || []).map(x => DAYS.findIndex(d => x.length > 2 && d.startsWith(x.toLowerCase().replace(/s$/, '').slice(0, 3)))).filter(n => n >= 0); if (l.length && l.length < 7) out.off = [...new Set(l)].sort(); } }
    /* the words the student sees */
    const c = out.chips, add = (k, x) => c.push({ k, t: x });
    if (take) add('scope', 'Only ' + scopeText(take)); if (drop) add('skip', 'Leave out ' + scopeText(drop)); if (out.exam) add('exam', 'Prepare for ' + ex[0].toLowerCase().replace(/\s*#?(\d)/, ' $1'));
    if (out.review) add('review', 'Review, not new learning');
    const BAL = { 'More of Both': 'More videos and more practice', 'Mostly Practice': 'Mostly practice', 'Mostly Videos': 'Mostly videos', 'More Practice': 'More practice', 'More Videos': 'More videos' }; if (out.balance) add('balance', BAL[out.balance]);
    if (w) add('date', 'Finish ' + w.said);
    if (out.off) add('days', out.off.join() === '1,2,3,4,5' ? 'Study on weekends only' : out.off.join() === '0,6' ? 'No studying on weekends' : out.off.length > 3 ? 'Study on ' + [0, 1, 2, 3, 4, 5, 6].filter(n => !out.off.includes(n)).map(n => cap(DAYS[n]) + 's').join(' and ') + ' only' : 'No studying on ' + out.off.map(n => cap(DAYS[n]) + 's').join(' and '));
    return out;
  }

  /* Which lines belong to the asked weeks, chapters or exam. lines: [{t, row?}] -> null when the material has no such numbers, else {keep: [bool], seen: [numbers], some, all} */
  /* Which of the exams in a sentence are over. "I passed exam 1 and I'm studying for exam 2" is about exam 2; "I took exam 1 last month and exam 2 last week" is about neither:
     an exam that follows one that is over is over too, unless a new sentence begins or the words between them look ahead. */
  const AHEAD = /\b(?:study(?:ing)?|prep\w*|ready|review\w*|need\w*|want\w*|wanna|gotta|must|should|for|now|next|have|coming|upcoming|help|teach|learn|focus\w*|onto|on to|then it['’]?s|i['’]?m|i am|we['’]?re|going|working|start\w*|cram\w*)\b/i, SOON = /^\s*(?:is|['’]s|will|comes?|coming|next|tomorrow|soon)\b/i, DONE = /^\s*(?:is|was|are|were|['’]s) (?:both |already |now |finally )?(?:done|over|finished|behind)\b/i;
  function behindThem(t, at, over) {
    const past = []; at.forEach((m, i) => { const gap = t.slice(i ? at[i - 1].end : 0, m.at), rest = t.slice(m.end); past.push(DONE.test(rest) || (!i || /[.;!?]/.test(gap) ? over.test(gap) : over.test(gap) || (past[i - 1] && !SOON.test(rest) && !(/^\s*,\s*$/.test(gap) && /^\s*on\s/i.test(rest)) && !AHEAD.test(gap)))); });
    /* "exam 1 and exam 2 are done": both */
    for (let i = at.length - 1; i > 0; i--) if (DONE.test(t.slice(at[i].end)) && /^\s*(?:,|and|&|plus|,\s*and)\s*(?:the |my )?$/i.test(t.slice(at[i - 1].end, at[i].at))) { past[i - 1] = true; at = at.map((m, k) => k === i - 1 ? { ...m, end: at[i].end } : m); }
    return past;
  }
  const cellsOf = l => { const r = typeof l.row === 'string' ? l.row : String(l.t); return /[\t|]/.test(r) ? r.split(/[\t|]/).map(x => x.trim()) : null; };
  function labels(lines, unit) {
    const word = UNITS.find(u => u[0] === unit)[1], range = '#?(\\d{1,2})(?!\\d|[/:]\\d)(?:\\s*(?:-|–|—|to|&|and)\\s*(\\d{1,2})(?!\\d|[/:.]\\d))?', start = new RegExp('^[\\s*•●#>-]*(?:' + word + ')\\s*' + range, 'i'), cell = new RegExp('^(?:' + word + ')?\\s*' + range + '\\b', 'i'), inside = new RegExp('(?:^|[|\\t(:–—-]\\s*)(?:' + word + ')\\s*' + range, 'i');
    const span = m => { const a = +m[1], b = m[2] ? +m[2] : a; return b >= a && b - a < 30 ? Array.from({ length: b - a + 1 }, (_, i) => a + i) : [a]; }; let col = -1;
    const words = new RegExp('^([\\s*•●#>-]*(?:' + word + ')\\s+)(' + CARD.join('|') + ')\\b', 'i'), last = new RegExp('\\(\\s*(?:' + word + ')\\s*' + range + '\\s*\\)\\s*$', 'i');
    return lines.map(l => { const t = String(l.t).replace(words, (_, a, n) => a + (CARD.indexOf(n.toLowerCase()) + 1)), c = cellsOf(l);
      if (c && c.length > 1) { const h = c.findIndex(x => new RegExp('^(?:' + word + ')\\s*(?:#|no\\.?|number)?$', 'i').test(x)); if (h >= 0) { col = h; return null; } if (col >= 0 && col < c.length) { const m = cell.exec(c[col]); if (m) return span(m); } } else if (!c && t.trim() && col >= 0 && t.length > 60) col = -1;
      const m = start.exec(t) || last.exec(t) || (unit !== 'week' && inside.exec(c ? c.join('|') : t)); if (m) return span(m);
      if (unit === 'chapter' || unit === 'unit') { const d = /^[\s*•-]*(\d{1,2})\.\d{1,2}\b/.exec(t); if (d) return [+d[1]]; } return null; });
  }
  function inScope(lines, goal) {
    const scope = goal.scope || goal.skip; lines = lines || [];
    if (scope) {
      const l = labels(lines, scope.unit), seen = [...new Set(l.flatMap(x => x || []))].sort((a, b) => a - b); if (!seen.length) return null; let now = null;
      const keep = l.map((x, i) => { if (x) now = x; else if (/^\s*(?:appendix|grading|grade breakdown|polic(?:y|ies)|attendance|office hours|textbook|required (?:text|materials)|academic integrity|references|index|glossary)\b/i.test(String(lines[i].t))) now = null; const hit = !!now && now.some(n => scope.nums.includes(n)); return goal.scope ? hit : !hit; }); return { keep, seen, some: keep.some(Boolean), all: keep.every(Boolean) };
    }
    if (goal.exam) { /* a class schedule with its exams in it: what comes between the exam before and this one */
      const at = lines.map((l, i) => { const c = cellsOf(l), parts = (c || [String(l.t).replace(/^[\s*•-]*(?:(?:week|wk|day|class|lecture)\s*\d+|[\d/]{3,10}|(?!exam|test|quiz|midterm|final)[a-z]{3,9}\.? \d{1,2})\s*[:–—-]?\s*/i, '')]).map(x => new RegExp('^(?:unit |midterm )?' + EXAM + '\\s*#?(\\d{1,2})\\b', 'i').exec(x.trim())), m = parts.find(Boolean); return m && String(l.t).trim().split(/\s+/).length <= 14 ? [+m[1], i, /quiz/i.test(m[0])] : null; }).filter(Boolean);
      /* a quiz between two exams does not end the part the next exam is about */
      const mine = at.filter(x => x[0] === goal.exam && x[2] === !!goal.quiz), me = mine[0]; if (mine.length !== 1) return null; const before = at.filter(x => x[1] < me[1] && (goal.quiz || !x[2])).pop(), head = before ? before[1] + 1 : 0;
      const rows = labels(lines, 'week').map((x, i) => x || /^\s*(?:\d{1,2}\/\d{1,2}|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.? \d{1,2})\b/i.test(String(lines[i].t))), n = (a, b) => rows.slice(a, b).filter(Boolean).length; if (n(head, me[1]) < 2 || n(me[1] + 1, lines.length) < 1) return null;
      const from = before ? head : rows.findIndex(Boolean); /* the first exam: from the first week, not the grading and rules above the schedule */
      const top = rows.findIndex(Boolean), wide = Math.max(0, ...lines.map((l, i) => rows[i] ? (cellsOf(l) || []).filter(Boolean).length : 0)), titled = i => { const c = cellsOf(lines[i]) || []; return c.length >= wide && c.some(x => /^(?:topics?(?: covered)?|(?:lecture|lesson|class|weekly) topics?|subjects?|subject matter|content|themes?|material|descriptions?)$/i.test(x)); }, header = [top - 1, top - 2, top - 3].find(i => i >= 0 && titled(i)), isHead = i => wide > 1 && i === header; /* the header says which column holds the topics */
      const keep = lines.map((_, i) => isHead(i) || (i >= from && i < me[1] && !at.some(x => x[1] === i))); return { keep, seen: at.map(x => x[0]), some: true, all: false };
    }
    return null;
  }

  /* ---- flag `oneSetup`: the exams of a class schedule, the exam a goal names, and "the algebra in these topics" ---- */
  const KEY = (word, n) => { const w = word.toLowerCase(); return w === 'final' ? 'final' : w === 'midterm' ? 'midterm' + (n ? ' ' + n : '') : 'exam ' + n; };
  /* The exam a student is studying for: 'exam 2', 'midterm', 'final' or ''. What is said before an exam counts for that exam only. Two at once give ''. */
  const PASSED = /\b(?:failed|took|taken|passed|bombed|did|finished|aced|had|got|after|since|done with|over with|not|no|don['’]?t|won['’]?t|isn['’]?t|unlike|skip|before)\b[^.;,!?]*$/i;
  function wantedExam(raw) {
    const t = plain(String(raw || '').replace(/\s+/g, ' ').slice(0, 600)).replace(/\b(?:(?:have|has|had|did)(?: not|n['’]?t)|not) (?:yet |even |really )*(?:started|begun|begin|start|stud(?:y|ied))\b|\b(?:do not|don['’]?t|not) (?:want to |going to |wanna )?(?:fail|bomb)\b/ig, 'need').replace(/\b(ready|prepared?|study|studying|review(?:ing)?|learn(?:ed)?|done|finish(?:ed)?|time|days?|weeks?) before (?=(?:the |my )?(?:exam|test|midterm|final|first|second|third|fourth|\d))/ig, '$1 for ').replace(new RegExp('\\b(exam|test|midterm)\\s+(one|two|three|four|five|six)\\b', 'ig'), (_, w, n) => w + ' ' + (CARD.indexOf(n.toLowerCase()) + 1)).replace(/\b(?:the |my )?(first|second|third|fourth|1st|2nd|3rd|4th)\s+(exam|test|midterm)\b/ig, (_, n, w) => w + ' ' + (/^(?:f(?:i)|1)/i.test(n) ? 1 : /^(?:s|2)/i.test(n) ? 2 : /^(?:t|3)/i.test(n) ? 3 : 4));
    const all = [...t.matchAll(new RegExp('\\b(?:(exam|test)s?\\s*#?(\\d{1,2})|(midterm)(?: exam| test)?s?(?:\\s*#?(\\d))?|(final)s?(?: exam| test)?)\\b(?!\\s*(?:st|nd|rd|th|days?|weeks?|months?|questions?|grades?|projects?|papers?|essays?|drafts?|chapters?|units?|lessons?|sections?|parts?|topics?|answers?|modules?|(?:' + MON + ')\\b|[/:]\\d))(\\s*(?:-|and|&|to)\\s*#?\\d)?', 'ig'))].map(m => ({ at: m.index, end: m.index + m[0].length, key: KEY(m[1] || m[3] || m[5], m[2] || m[4]), two: !!m[6] })), past = behindThem(t, all, PASSED);
    const left = all.filter((m, i) => !past[i]); return left.length && !left.some(m => m.two) && new Set(left.map(m => m.key)).size === 1 ? left[0].key : '';
  }
  /* The exams in a class schedule and the lines each one covers. lines: [{t, row?}] -> null, or [{key, name, sub, keep: [bool] | null, line}]; keep null = everything.
     An exam counts only on a row of the schedule. "(Weeks 1-4)" on that row decides; without it, an exam covers what comes after the exam before. A final covers the whole class unless the text says it does not. */
  function examParts(lines) {
    lines = lines || []; const text = l => typeof l.row === 'string' ? l.row : l.row === null ? '' : String(l.t), all = lines.map(text);
    const of = Object.fromEntries(UNITS.map(u => [u[0], labels(lines, u[0])])), dated = new RegExp('^\\s*(?:\\d{1,2}\\/\\d{1,2}|(?:' + MON + ')\\.? \\d{1,2})\\b', 'i'), rows = all.map((t, i) => UNITS.some(u => of[u[0]][i]) || dated.test(t)), first = rows.indexOf(true), last = rows.lastIndexOf(true); if (first < 0) return null;
    const LEAD = new RegExp('^[\\s*•-]*(?:(?:' + ANY + '|day|class|session)\\s*#?\\d+(?:\\s*[-–]\\s*\\d+)?|[\\d/]{3,10}|(?:' + MON + ')\\.? \\d{1,2})\\s*[:–—-]?\\s*', 'i');
    const MARK = /^(?:(?:the|your|our|in[- ]class|cumulative|comprehensive|unit|chapter|written|major)\s+)*(?:(exam|test)\s*#?(\d{1,2})|(midterm)(?: exam| test)?(?:\s*#?(\d))?|(final)(?: exam| test|s?\s*$|s?(?=\s*[(:–—-])))(?!\w)(.*)$/i, NOT = /^\s*[-–—:(]?\s*(?:review|prep|practice|corrections?|returned|results|grades?|make-?up|project|paper|registration|policy)\b/i;
    const at = []; all.forEach((t, i) => { if (i < first || i > last + 3 || /%/.test(t) || t.split(/\s+/).length > 16) return; const parts = /[\t|]/.test(t) ? t.split(/[\t|]/).slice(rows[i] ? 1 : 0) : [t.replace(LEAD, '')]; for (const c of parts) { const m = MARK.exec(c.trim()); if (m && !NOT.test(m[6])) { at.push({ key: KEY(m[1] || m[3] || m[5], m[2] || m[4]), i, rest: m[6] }); return; } } });
    const marks = at.filter((m, i) => !at.slice(0, i).some(x => x.key === m.key && !rows.slice(x.i + 1, m.i).some(Boolean))); /* one exam written on two lines */
    if (new Set(marks.map(m => m.key)).size !== marks.length) return null; /* the same exam in two places: which one is right cannot be told */
    /* "Week 4: Exam 1 (Chapters 1-2)" says what the exam covers, not that chapter 1 starts here */
    const bare = lines.map((l, i) => { const m = marks.find(x => x.i === i); if (!m) return l; const cut = x => { const k = x.search(/\b(?:exam|test|midterm|final)\b/i); return k < 0 ? x : x.slice(0, k); }; return typeof l.row === 'string' ? { t: cut(l.row), row: cut(l.row) } : { t: cut(String(l.t)) }; }); UNITS.forEach(u => { of[u[0]] = labels(bare, u[0]); });
    const isMark = i => marks.some(m => m.i === i), name = k => cap(k === 'final' ? 'final exam' : k), the = k => (k === 'midterm' ? 'the ' : '') + k, whole = all.join('\n'), partial = /\b(?:not|non|isn['’]?t|is not)[- ]?(?:be )?(?:cumulative|comprehensive)\b/i.test(whole);
    const parts = marks.filter(m => m.key !== 'final').map(m => {
      const x = new RegExp('\\b(' + ANY + ')\\s*#?(\\d{1,2}(?:\\s*(?:-|–|—|to|through|thru|,\\s*and|and|&|,)\\s*#?\\d{1,2}(?!\\d|:\\d|\\s*(?:points?|pts|[ap]\\.?m\\b|min|hours?|questions?|%)))*)(?![\\d.]*\\d)', 'i').exec(m.rest), all1 = /\b(?:cumulative|comprehensive)\b/i.test(m.rest) && !/\b(?:not|non|isn['’]?t)\b/i.test(m.rest), before = all1 ? null : marks.filter(o => o.i < m.i && o.key !== 'final').pop(), from = before ? before.i + 1 : first; let keep = null, sub = '';
      if (x) { const unit = unitOf(x[1]), nums = x[2].split(/\s*(?:,\s*and|and|&|,)\s*/i).flatMap(p => { const [a, b = a] = (p.match(/\d+/g) || []).map(Number); return Array.from({ length: Math.max(1, Math.min(60, b - a + 1)) }, (_, i) => a + i); }); let now = null; const k = of[unit].map((l, i) => { if (l) now = l; else if (rows[i] && unit === 'week') now = null; return i >= first && i <= last + 3 && !isMark(i) && !!now && now.some(n => nums.includes(n)); }); if (k.some(Boolean)) { keep = k; sub = cap(scopeText({ unit, nums })); } }
      if (!keep) { const topicToo = i => all[i].split(/[\t|]/).filter(c => /\p{L}{3}/u.test(c)).length > 1; /* its own row too when a topic is on it: "2 | Enzymes | Exam 1" */ keep = lines.map((_, i) => i >= from && i <= m.i && (!isMark(i) || topicToo(i))); const unit = UNITS.map(u => u[0]).find(u => keep.filter((k, i) => k && of[u][i]).length >= 2), nums = unit ? [...new Set(keep.flatMap((k, i) => k && of[unit][i] || []))].sort((a, b) => a - b) : []; sub = nums.length ? cap(scopeText({ unit, nums })) : ''; }
      return { key: m.key, name: name(m.key), sub, keep, line: all[m.i] };
    }).filter(p => p.keep.some(Boolean));
    if (!parts.length) return null;
    parts.loose = lines.map((_, i) => i >= first && i < marks.filter(m => m.key !== 'final').pop().i && !isMark(i) && !parts.some(p => p.keep[i])); /* taught before the last exam, but no exam names it */
    const fin = marks.find(m => m.key === 'final'), lastExam = marks.filter(m => m.key !== 'final').pop();
    if (fin && partial && fin.i > lastExam.i) parts.push({ key: 'final', name: name('final'), sub: 'After ' + the(lastExam.key), keep: lines.map((_, i) => i > lastExam.i && i < fin.i), line: all[fin.i] });
    else if (fin || /\bfinals? exam(?:s|ination)?\b|\bcumulative final\b/i.test(whole) && !partial) parts.push({ key: 'final', name: name('final'), sub: 'Everything in the class', keep: null, line: fin ? all[fin.i] : '' });
    else if (rows.some((r, i) => r && i > lastExam.i && !isMark(i))) parts.push({ key: 'rest', name: 'What comes after ' + the(lastExam.key), sub: '', keep: lines.map((_, i) => i > lastExam.i && i <= last), line: '' });
    return parts;
  }
  /* "the algebra in these calculus topics", "the math I need for this physics packet" -> {area, name}, else null. Never from a sentence that says the student already knows it. */
  const AREA = [['algebra', 'algebra(?:ic)?'], ['trig', 'trig(?:onometry|onometric)?'], ['geometry', 'geometr(?:y|ic)'], ['arithmetic', 'arithmetic'], ['math', 'math(?:s|ematics|ematical)?'], ['basics', 'basics?|fundamentals?|foundations?|foundational|prerequisites?|background']];
  function behind(raw) {
    const t = String(raw || '').replace(/\s+/g, ' ').slice(0, 600);
    for (const [area, word] of AREA) {
      const m = new RegExp('(?:^|[^.;!?]*?)\\b(?:' + word + ')\\b(?: (?:concepts?|skills?|topics?|parts?|ideas?|stuff|material|knowledge|principles?|problems?|and|the|basics?|foundations?)){0,3} (?:(?:that (?:is |are |goes |go )?|which (?:is |are )?)?(?:used |needed |required |hidden |found )?(?:in|inside|within|behind|under|underneath|for)|(?<=\\b(?:parts?|side|bits?) )of|(?:that )?(?:i need|you need|is needed|are needed|i(?: wi)?ll need) (?:for|to (?:understand|do|learn|solve))|(?:these|those|this)(?= .*\\b(?:need|use|rely|depend|build)))\\s+(?:all )?(?:of )?(?:these|this|those|that|the|my|our)\\b(?! (?:[\\w-]+ )?(?:test|exam|quiz|final|midterm|summer|semester|year|week|month|morning|weekend|class|course|subject)\\b)', 'i').exec(t);
      if (!m) continue; const rest = t.slice(m.index + m[0].length), lead = m[0].replace(new RegExp('\\b(?:' + word + ')\\b[^]*$', 'i'), '');
      /* "calculus and algebra", "the math in this is easy, teach me the physics": more is asked than the basics, so nothing is guessed */
      if (/\b(?:and|or|plus)(?: also)?\s*(?:the |some )?$|[&,]\s*(?:the |some )?$/i.test(lead) || /\b(?:good|great|fine|comfortable|confident|okay|ok|solid|strong|done|easy)\b/i.test(lead.replace(/\b(?:not|no|never|get|be|become|n['’]t)\s+(?:\w+\s+)?(?:good|great|strong|confident|comfortable|solid)\b/ig, '')) || /\bit['’]?s the\b|\b(?:boring|confuses|confusing)\b/i.test(rest) || /^[^.;!?]*\b(?:easy|fine|simple|good|okay|ok|clear|no problem|not)\b/i.test(rest) || /\b(?:teach me|help(?: me)? with|learn|focus on|explain|cover|study|need|want)\s+(?!(?:to )?(?:it|that|them|this|these|more|lots|extra|practice|videos?|pass|for|the (?:basics|practice))\b)/i.test(rest)) return null;
      if (!/\b(?:already|not|don['’]?t|skip|without|except|no|know|understand)\b/i.test(m[0].replace(/\bto (?:know|understand)\b|\b(?:do not|don['’]?t|cannot|can['’]?t|never) (?:really |fully |even )*(?:know|understand|get|remember)\b|\b(?:not|no) (?:very |so |that |really )*(?:good|great|strong|confident|sure|comfortable)\b/ig, ''))) return { area, name: { trig: 'trigonometry', basics: 'basics' }[area] || area };
    }
    return null;
  }
  const API = { read, inScope, scopeText, listText, examParts, wantedExam, behind };
  root.StudyHallGoal = API; if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
