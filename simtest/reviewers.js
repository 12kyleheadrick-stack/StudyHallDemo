'use strict';
// Three independent simulated product reviewers. Each reads only the students' recorded evidence and
// reviews through its own lens, then results are combined. AI-generated interpretation, not fact.
const { K, DEFAULT } = require('./knowledge');
const AREA_LENS = {
  experience: ['cannot-find', 'form-error', 'no-feedback', 'no-questions', 'empty-today', 'no-cta', 'no-hours', 'no-deadline', 'click-failed', 'step-failed', 'tap-target', 'keyboard', 'overloaded-day', 'no-catch-up', 'misspelled-topic', 'admin-topics', 'right-marked-wrong', 'unbelievable-time'],
  product: ['no-deadline', 'schedule-past-deadline', 'procrastination', 'abandon', 'no-hours', 'no-feedback', 'todo-first', 'export'],
  minimal: ['overwhelm', 'no-cta', 'todo-first', 'tap-target', 'small-text', 'contrast', 'layout', 'unlabeled'],
};
function review(traces, groups) {
  const out = [];
  const count = (kinds) => groups.filter(g => kinds.includes(g.kind));
  const ex = count(AREA_LENS.experience).sort((a, b) => b.types - a.types);
  out.push({ reviewer: 'Reviewer 1: Student Experience Analyst', lens: 'confusing workflows, friction, unnecessary steps', points: ex.slice(0, 5).map(g => `${(K[g.kind] || DEFAULT).title} (${g.types} student type(s), ${g.count} sessions). ${(K[g.kind] || DEFAULT).why}`), fallback: 'Students reached their goals without recorded friction this period.' });
  const pr = count(AREA_LENS.product).sort((a, b) => b.types - a.types);
  out.push({ reviewer: 'Reviewer 2: Product and Feature Analyst', lens: 'missing features, improving what exists, value of suggestions', points: pr.slice(0, 5).map(g => `${(K[g.kind] || DEFAULT).title}: improve ${(K[g.kind] || DEFAULT).area} first. Value: ${(K[g.kind] || DEFAULT).benefit}. Seen by ${g.types} student type(s)${g.types < 2 ? ', so treat as unvalidated (single type)' : ''}.`), fallback: 'No recurring gaps in existing features were observed; no new features recommended.' });
  const mn = count(AREA_LENS.minimal).sort((a, b) => b.types - a.types);
  const bloatRisks = groups.filter(g => /Medium|High/.test((K[g.kind] || DEFAULT).risk) && !/^Low/.test((K[g.kind] || DEFAULT).risk)).map(g => `Caution on "${(K[g.kind] || DEFAULT).title}": ${(K[g.kind] || DEFAULT).risk}`);
  out.push({ reviewer: 'Reviewer 3: Minimalism and Design Analyst', lens: 'clutter, consistency, would the fix add bloat', points: mn.slice(0, 4).map(g => `${(K[g.kind] || DEFAULT).title}: ${(K[g.kind] || DEFAULT).fix}`).concat(bloatRisks.slice(0, 3)), fallback: 'No clutter signals; recommend making no design changes on this evidence.' });
  for (const r of out) { if (!r.points.length) r.points = [r.fallback]; delete r.fallback; }
  const agree = groups.filter(g => AREA_LENS.experience.includes(g.kind) && (AREA_LENS.minimal.includes(g.kind) || AREA_LENS.product.includes(g.kind)));
  return { reviewers: out, combined: agree.length ? `Agreed by two or more reviewers: ${agree.map(g => (K[g.kind] || DEFAULT).title).join('; ')}.` : 'No issue was flagged by more than one reviewer.' };
}
module.exports = { review };
