/* Membership checks only. Never request AI reads here. */
(function (root) {
  'use strict';
  const session = root.StudyMeadowPremiumState.createSession();
  const on = () => ['premiumPay', 'aiPlans', 'accounts'].every(name => root.flag(name));
  const HOUR = 3600000, GAP = 5000, AGAIN = [30000, 120000, 600000]; // spaced retries after a failed check
  let owner, timer, retry, lastCheck = 0, generation = 0, failures = 0;
  // Looks at the clock at least hourly without using the network, so a corrected device clock is noticed.
  function schedule() {
    clearTimeout(timer);
    const { until } = session.decision();
    if (!until) return;
    timer = setTimeout(() => {
      if (session.decision().open) schedule();
      else automatic('deadline');
    }, Math.min(HOUR, Math.max(0, until - Date.now())));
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
    let answered = false;

    await session.check(async () => {
      const base = String(root.STUDYHALL_CONFIG?.videoApi || '').replace(/\/+$/, '');
      if (!base) return;
      // Renews an expired sign-in. Rejects when another tab changed the account.
      const token = await accounts.token();
      if (current !== generation) return;
      const response = await root.fetch(base + '/premium/status', {
        headers: { Authorization: 'Bearer ' + token }, redirect: 'error', cache: 'no-store'
      });
      const answer = response.ok ? await response.json() : null;
      // active() is false once another tab signed out, switched or deleted this account.
      if (!answer || current !== generation || uid !== accounts.uid() || !accounts.active()) return;
      answered = true;
      return answer;
    });
    if (current !== generation) return;
    schedule();
    failures = answered ? 0 : failures + 1;
    // One lost request must not keep a paying student out. An answer of "ended" is final and is not asked again.
    if (failures && failures <= AGAIN.length && !session.decision().open && accounts.active()) {
      clearTimeout(retry);
      retry = setTimeout(() => check('again'), AGAIN[failures - 1]);
    }
  }
  function accountChanged() {
    if (!on()) return;
    generation++;
    failures = 0;
    clearTimeout(timer);
    clearTimeout(retry);
    const accounts = root.StudyHallAccounts;
    const uid = accounts.uid();
    owner = uid;
    const storage = uid && accounts.store();
    session.accountChanged(uid, storage, !!uid && storage === root.sessionStorage);
    schedule();
    return check('account');
  }
  root.addEventListener('online', () => { failures = 0; automatic('online'); }); // tries made while offline do not count
  root.document.addEventListener('visibilitychange', () => {
    const since = Date.now() - lastCheck; // negative when the device clock was set back
    if (!root.document.hidden && on() && (since >= HOUR || since < 0 || session.decision().reason === 'connect' || (failures && !session.decision().open))) automatic('resume');
  });
  root.StudyHallPay = { on, check, accountChanged, answer: session.answer,
    open: () => !on() || session.decision().open };
})(globalThis);
