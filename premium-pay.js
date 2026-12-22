/* Membership checks only. Never refresh credentials or request AI reads here. */
(function (root) {
  'use strict';
  const session = root.StudyMeadowPremiumState.createSession();
  const on = () => ['premiumPay', 'aiPlans', 'accounts'].every(name => root.flag(name));
  let waiting = false, owner, timer, lastCheck = 0, generation = 0;
  function schedule() {
    clearTimeout(timer);
    const { until } = session.decision();
    if (!until) return;
    // Long subscriptions exceed the browser timeout range.
    timer = setTimeout(() => {
      if (Date.now() < until) schedule();
      else check('deadline');
    }, Math.min(2147483647, Math.max(0, until - Date.now())));
  }
  async function check(why) {
    if (!on()) return;
    const accounts = root.StudyHallAccounts;
    const uid = accounts.uid();
    if (!uid || uid !== owner) return;
    const current = generation;

    await session.check(async () => {
      const base = String(root.STUDYHALL_CONFIG?.videoApi || '').replace(/\/+$/, '');
      const token = accounts.currentToken();
      waiting = !token;
      if (!base || !token) return;
      lastCheck = Date.now();
      const response = await root.fetch(base + '/premium/status', {
        headers: { Authorization: 'Bearer ' + token }, redirect: 'error', cache: 'no-store'
      });
      if (response.ok && current === generation && uid === accounts.uid()) return response.json();
    });
    if (current === generation) schedule();
  }
  function accountChanged() {
    if (!on()) return;
    generation++;
    waiting = false;
    clearTimeout(timer);
    const accounts = root.StudyHallAccounts;
    const uid = accounts.uid();
    owner = uid;
    const storage = uid && accounts.store();
    session.accountChanged(uid, storage, !!uid && storage === root.sessionStorage);
    schedule();
    return check('account');
  }
  root.addEventListener('online', () => check('online'));
  root.document.addEventListener('visibilitychange', () => {
    if (!root.document.hidden && on() && Date.now() - lastCheck >= 3600000) check('resume');
  });
  root.StudyHallPay = { on, check, accountChanged, answer: session.answer,
    tokenReady: () => waiting && check('token'),
    open: () => !on() || session.decision().open };
})(globalThis);
