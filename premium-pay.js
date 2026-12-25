/* Membership checks only. Never request AI reads here. */
(function (root) {
  'use strict';
  const session = root.StudyMeadowPremiumState.createSession();
  const on = () => ['premiumPay', 'aiPlans', 'accounts'].every(name => root.flag(name));
  const HOUR = 3600000, EARLY = 60000, GAP = 5000, AGAIN = [30000, 120000, 600000]; // spaced retries after a failed check
  let owner, timer, retry, early = 0, lastCheck = 0, generation = 0, failures = 0;
  const changed = () => { root.accessChanged?.(); }; // app.js compares, stops the timer and redraws
  // Looks at the clock at least hourly without using the network, so a corrected device clock is noticed.
  function schedule() {
    clearTimeout(timer);
    const { until } = session.decision();
    if (!until) return;
    // Ask once shortly before a known end: the student may have paid on another device.
    const left = until - Date.now(), end = session.ending(), ask = early !== end && left > 0;
    timer = setTimeout(() => {
      if (ask && until - Date.now() <= EARLY && session.decision().open) { early = end; schedule(); automatic('ending'); return; }
      changed();
      if (session.decision().open) schedule();
      else automatic('deadline');
    }, Math.min(HOUR, Math.max(0, ask ? left - EARLY : left)));
  }
  // A flapping connection or an odd end time must not flood the server. The last request is delayed, never dropped.
  function automatic(why) {
    clearTimeout(retry);
    const wait = lastCheck + GAP - Date.now();
    if (wait > 0 && wait <= GAP) retry = setTimeout(() => check(why), wait);
    else return check(why);
  }
  async function check(why) {
    if (!on()) return;
    const accounts = root.StudyHallAccounts;
    const uid = accounts.uid();
    if (!uid || uid !== owner) return;
    const current = generation;
    lastCheck = Date.now();

    // active() is false once another tab signed out, switched or deleted this account.
    const here = () => current === generation && uid === accounts.uid() && accounts.active();
    const answered = await session.check(async () => {
      const base = String(root.STUDYHALL_CONFIG?.videoApi || '').replace(/\/+$/, '');
      if (!base) return;
      // Renews an expired sign-in. Rejects when another tab changed the account.
      const token = await accounts.token();
      if (current !== generation) return;
      const response = await root.fetch(base + '/premium/status', {
        headers: { Authorization: 'Bearer ' + token }, redirect: 'error', cache: 'no-store'
      });
      const answer = response.ok ? await response.json() : null;
      return answer;
    }, here);
    if (current !== generation) return;
    schedule();
    changed();
    failures = answered ? 0 : failures + 1;
    // One lost request must not keep a paying student out. An answer of "ended" is final and is not asked again.
    if (failures && failures <= AGAIN.length && !session.decision().open && accounts.active()) {
      clearTimeout(retry);
      retry = setTimeout(() => check('again'), AGAIN[failures - 1]);
    }
  }
  // Reads the stored answer of the signed-in account, without the network. Runs before saved plans are loaded.
  function restore() {
    if (!on()) return;
    const accounts = root.StudyHallAccounts;
    const uid = accounts.uid();
    const storage = uid && accounts.store();
    session.accountChanged(uid, storage, !!uid && storage === root.sessionStorage);
    return uid;
  }
  function accountChanged() {
    if (!on()) return;
    generation++;
    failures = early = 0;
    clearTimeout(timer);
    clearTimeout(retry);
    owner = restore();
    schedule();
    changed();
    return check('account');
  }
  root.addEventListener('online', () => { failures = 0; automatic('online'); }); // tries made while offline do not count
  // Another tab saved a newer answer.
  root.addEventListener('storage', event => {
    if (!on() || !owner || event.key !== 'studyHallDemo_premium_' + owner) return;
    session.reload();
    schedule();
    changed();
  });
  root.document.addEventListener('visibilitychange', () => {
    const since = Date.now() - lastCheck; // negative when the device clock was set back
    if (!root.document.hidden && on() && (since >= HOUR || since < 0 || session.decision().reason === 'connect' || (!session.decision().open && (failures || root.anyPaused?.())))) automatic('resume'); // a view-only plan: the student may just have paid somewhere else
  });
  root.StudyHallPay = { on, check, again: () => automatic('refused'), restore, accountChanged, answer: session.answer, endedAt: session.endedAt,
    // When the trial ends (the server's date), during its last two days. Otherwise 0.
    trialEnds: () => { const answer = session.answer(); if (!on() || answer?.state !== 'trial') return 0; const { open, until } = session.decision(); return open && until - Date.now() <= 48 * HOUR ? answer.until : 0; },
    // Something to start or buy right now, for a student whose plan is view only.
    offer: () => { const answer = session.answer(); return !!answer && !!(answer.canBuy || (answer.state === 'none' && answer.trialAvailable)); },
    reason: () => session.decision().reason,
    open: () => !on() || session.decision().open };
})(globalThis);
