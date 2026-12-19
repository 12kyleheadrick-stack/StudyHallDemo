'use strict';
// AI-GENERATED SIMULATED FEEDBACK. Built from what a scripted student actually did in a real browser.
// Nothing here is a real customer review. Statements about the app come only from recorded evidence;
// where nothing was observed the review says so instead of inventing an opinion.
const { K, DEFAULT } = require('./knowledge');
const WEIGHT = { bug: 1.2, friction: 0.5, a11y: 0.4, motivation: 0.3, idea: 0, env: 0 };
const STYLE = { 'disorganized-hs': 'casual', 'college-overloaded': 'detailed', 'procrastinator': 'blunt', 'efficiency-pro': 'detailed', 'overwhelmed': 'simple', 'visual': 'enthusiastic', 'practice-first': 'enthusiastic', 'flashcard-heavy': 'casual', 'newbie': 'simple', 'techie': 'advanced', 'exam-crunch': 'blunt', 'todo-only': 'simple', 'busy': 'blunt', 'forgetful': 'casual', 'deep-understanding': 'detailed', 'two-tabs': 'detailed', 'syllabus-paster': 'detailed', 'own-way-answers': 'blunt', 'keyboard-plan': 'advanced' };
const FEATURE = { 'get a plan': 'creating a plan', 'look at today': 'the Today list', 'practice questions': 'practice questions', 'flashcards': 'flashcards', 'quick to-do list': 'the quick to-do list', 'settings': 'settings (hours and color)', 'stopwatch': 'the stopwatch', 'export data': 'export', 'come back later': 'my plan still being there when I came back' };
const lc = s => s.charAt(0).toLowerCase() + s.slice(1);
const info = f => K[f.kind] || DEFAULT;

function draftReview(T) {
  const P = T.persona, F = T.findings, steps = T.steps;
  let score = 5; for (const f of F) score -= WEIGHT[f.sev] ?? 0.3;
  score -= steps.filter(s => !s.ok).length * 0.4 + (T.gaveUp ? 1.5 : 0);
  // A problem limits the stars, however well the rest went: lost work or no plan = 1, wrong results = 2, anything broken or giving up = 3, any friction = 4.
  const limit = F.reduce((c, f) => Math.min(c, (K[f.kind] || {}).cap || (f.sev === 'bug' ? 3 : ['friction', 'a11y'].includes(f.sev) ? 4 : 5)), T.gaveUp || steps.some(s => !s.ok) ? 3 : 5);
  const rating = Math.max(1, Math.min(limit, Math.round(score)));
  const bugs = F.filter(f => f.sev === 'bug'), pain = F.filter(f => ['friction', 'a11y'].includes(f.sev));
  const okSteps = steps.filter(s => s.ok && FEATURE[s.name] && s.newFindings === 0);
  const fav = okSteps.find(s => s.name.includes(P.focus === 'flash' ? 'flash' : P.focus === 'practice' ? 'practice' : P.focus === 'todo' ? 'to-do' : 'plan')) || okSteps[0];
  const favorite = fav ? FEATURE[fav.name] : null;
  const lost = F.filter(f => f.kind === 'cannot-find').map(f => (f.text.match(/"([^"]+)"/) || [])[1]).filter(Boolean);
  const biggest = bugs[0] || pain[0] || F.find(f => f.sev === 'idea' || f.sev === 'motivation');
  const sug = biggest ? info(biggest).fix : null;
  const slow = steps.filter(s => s.ms > 8000).map(s => `${s.name} took ${(s.ms / 1000).toFixed(0)}s`);
  const again = rating >= 4 ? 'yes' : rating === 3 ? 'maybe' : 'no';
  const answers = {
    '1 liked most': favorite ? `${cap(favorite)} worked smoothly for me.` : 'Nothing stood out as a clear favorite this session.',
    '2 disliked': pain[0] ? pain[0].text : bugs[0] ? bugs[0].text : 'Nothing bothered me enough to mention.',
    '3 confused': F.filter(f => ['cannot-find', 'form-error', 'no-feedback', 'no-cta'].includes(f.kind)).map(f => f.text).slice(0, 2).join(' ') || 'Nothing confused me in the parts I tried.',
    '4 unnecessary': P.focus === 'todo' ? 'The planning features were more than I needed; I only wanted a list.' : F.some(f => f.kind === 'overwhelm') ? 'There were more buttons on the first screen than I needed.' : 'Nothing felt unnecessary in what I used.',
    '5 hard to find': lost.length ? `I looked for ${lost.map(x => `"${x}"`).join(', ')} and could not find it.` : 'Everything I looked for was findable.',
    '6 worked well': okSteps.length ? okSteps.map(s => FEATURE[s.name]).join(', ') + '.' : 'Little worked cleanly this session.',
    '7 slow/frustrating': [...slow, ...(T.pageErrors.length ? ['the app threw errors in the background'] : []), ...F.filter(f => ['tap-target', 'click-failed'].includes(f.kind)).map(f => lc(f.text.replace(/\.$/, '')))].join('; ') || 'Nothing felt slow.',
    '8 expected but missing': F.filter(f => ['no-deadline', 'no-hours', 'no-cta'].includes(f.kind)).map(f => f.text).join(' ') || 'Nothing I expected was missing in the parts I tried.',
    '9 use again if': sug ? `If this got fixed: ${sug}` : 'It already does what I need.',
    '10 stop using if': bugs.length ? 'It keeps breaking or loses my work.' : pain.length ? 'The friction above keeps happening.' : 'I would only stop if it started losing my plan.',
    '11 would change': sug || 'No changes needed from this session.',
    '12 recommend': again === 'yes' ? 'Yes, to friends who want something simple.' : again === 'maybe' ? 'Maybe, once the rough spots are smoothed out.' : 'Not yet, because of the problems above.',
  };
  const short = voice(STYLE[P.key] || 'casual', { P, rating, favorite, biggest, sug, again, bugs: bugs.length });
  return {
    label: 'AI-GENERATED SIMULATED FEEDBACK — not a real student review',
    draft: false, rating, short, favoriteFeature: favorite, biggestFrustration: biggest ? biggest.text : null, mostImportantSuggestion: sug, wouldContinue: again, answers,
    completedSteps: `${steps.filter(s => s.ok).length}/${steps.length}`,
    // kept for aggregation
    liked: favorite ? [`${cap(favorite)} worked smoothly.`] : [], disliked: pain.concat(bugs).map(f => f.text), suggestions: [...new Set(F.map(f => (K[f.kind] || {}).fix).filter(Boolean))],
  };
}
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
function voice(style, { P, rating, favorite, biggest, sug, again, bugs }) {
  const stars = '★'.repeat(rating) + '☆'.repeat(5 - rating);
  const fav = favorite ? lc(favorite) : null, bf = biggest ? lc(biggest.text.replace(/\.$/, '')) : null;
  const T = {
    casual: `${stars} ${fav ? `ok so ${fav} was actually fine. ` : ''}${bf ? `But ${bf}. ` : 'No real complaints. '}${again === 'yes' ? 'Would use again.' : again === 'maybe' ? 'Might use it.' : 'Probably not tbh.'}`,
    blunt: `${stars} ${bf ? `${cap(bf)}. That's the problem. ` : 'It did the job. '}${fav ? `${cap(fav)} was fine. ` : ''}${again === 'yes' ? 'I will keep it.' : 'I do not have time to fight an app.'}`,
    simple: `${stars} ${fav ? `I liked ${fav}; it was simple. ` : ''}${bf ? `I got stuck: ${bf}. ` : 'Easy to use. '}${again === 'no' ? 'I would not keep using it.' : 'I would keep using it.'}`,
    detailed: `${stars} I used it as ${P.label.toLowerCase()}. ${fav ? `${cap(fav)} was the strongest part. ` : ''}${bf ? `My main issue: ${bf}. ` : 'I did not hit any real problems. '}${sug ? `Suggestion: ${lc(sug)} ` : ''}${again === 'yes' ? 'I would keep it in my rotation.' : again === 'maybe' ? 'I am undecided until that is addressed.' : 'I would not rely on it as it stands.'}`,
    enthusiastic: `${stars} Really like the idea! ${fav ? `${cap(fav)} is my favorite part. ` : ''}${bf ? `Only complaint: ${bf}. ` : ''}${again === 'no' ? 'But it needs work first.' : 'Definitely coming back.'}`,
    advanced: `${stars} ${fav ? `${cap(fav)} is solid. ` : ''}${bf ? `Friction: ${bf}. ` : ''}${sug ? `I would want: ${lc(sug)} ` : ''}${again === 'yes' ? 'Usable daily.' : 'Not yet a daily driver.'}`,
  };
  return T[style] || T.casual;
}
module.exports = { draftReview };
