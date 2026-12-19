// The simpler review screen (flag calmReview) keeps controls, sources and extras folded. Opens all of them, so checks can read every topic.
// Does nothing on the older screen. Folds report their state a moment after opening, so wait before the Edit buttons redraw the page.
module.exports = async p => {
  if (!await p.locator('.ik-calm').count()) return;
  await p.evaluate(() => document.querySelectorAll('.ik-calm details:not([open])').forEach(d => { d.open = true; })); await p.waitForTimeout(80);
  await p.evaluate(() => [...document.querySelectorAll('.ik-edit[aria-expanded="false"]')].forEach(b => ikEdit(b.id.slice(5)))); await p.waitForTimeout(80);
};
