// Local decisions for existing marked plans only. Purchases and new AI reads
// always require the server. This module does not fetch or change study data.
(function (root) {
  'use strict';
  const WEEK = 7 * 86400000;
  const CLOCK_TOLERANCE = 120000; // small device clock corrections never move the deadline
  const timestamp = n => Number.isSafeInteger(n) && n > 0 && n <= 8640000000000000;
  const closed = reason => ({ open: false, reason, until: 0 });
  const open = until => ({ open: true, reason: '', until });

  function valid(a) {
    if (!a || !timestamp(a.at) || !timestamp(a.now) || typeof a.plansOpen !== 'boolean') return false;
    if (!a.plansOpen) return a.state === 'none' || a.state === 'ended';
    if (a.state === 'developer' || a.state === 'extra') return true;
    if (!timestamp(a.until)) return false;
    if (a.state === 'member' && a.renews === true) {
      return a.graceUntil === a.until + WEEK && a.graceUntil > a.now;
    }
    return (a.state === 'trial' || a.state === 'member') && a.renews === false && a.until > a.now;
  }

  // Deadlines returned to the UI use device time. Only elapsed time since
  // receipt matters, even if this device is several days ahead of the server.
  function decide({ signedIn, answer, firstFail, now }) {
    if (!signedIn) return closed('signin');
    if (!valid(answer)) {
      if (!timestamp(firstFail)) return open(0); // first status check pending
      if (now < firstFail - CLOCK_TOLERANCE) return closed('connect');
      return now < firstFail + WEEK ? open(firstFail + WEEK) : closed('connect');
    }
    if (!answer.plansOpen) return closed('ended');
    if (answer.state === 'developer') return open(0);
    if (now < answer.at - CLOCK_TOLERANCE) return closed('connect');
    const extra = answer.state === 'extra';
    const renewing = answer.state === 'member' && answer.renews;
    const end = renewing ? answer.graceUntil : answer.until;
    const deadline = answer.at + (extra ? WEEK : end - answer.now);
    return now < deadline ? open(deadline) : closed(extra || renewing ? 'connect' : 'ended');
  }

  // Supply the same storage as the account's plans. Only persist known
  // response fields, never credentials, request details or server errors.
  function createSession(clock = Date.now, timeoutMs = 15000) {
    let account = null;
    function readSaved() {
      let saved;
      try {
        const raw = account.storage.getItem(account.key);
        // Never restore unchanged storage over a live answer if a write failed.
        if (raw === account.lastRead) return;
        account.lastRead = raw;
        saved = JSON.parse(raw);
      } catch { return; }
      // With equal server times the stored one counts, so all tabs end up with the same answer.
      if (valid(saved?.answer) && (!account.answer || saved.answer.now >= account.answer.now)) {
        account.answer = saved.answer;
        account.firstFail = 0;
      } else if (!account.answer && timestamp(saved?.firstFail)) {
        account.firstFail = Math.min(account.firstFail || Infinity, saved.firstFail);
      }
      // Tabs can save at the same moment, and the older answer may land last. The tab that knows better puts its answer back,
      // but only one it got from the server itself: a damaged one it once read here must not come back.
      if (saved && account.answer && account.answer === account.own && !(valid(saved.answer) && saved.answer.now >= account.answer.now)) save();
    }
    function accountChanged(uid, storage, shared = false) {
      const key = 'studyHallDemo_premium_' + uid;
      if (uid && account?.key === key && account.storage === storage && account.shared === shared) {
        readSaved();
        return;
      }
      if (account && account.shared) {
        try { account.storage.removeItem(account.key); } catch { /* storage unavailable */ }
      }
      account = null;
      if (!uid) return;
      account = { storage, key, shared, answer: null, firstFail: 0, started: 0, accepted: 0 };
      readSaved();
    }
    function save() {
      try {
        const raw = JSON.stringify({ answer: account.answer, firstFail: account.firstFail });
        account.storage.setItem(account.key, raw);
        account.lastRead = raw;
      } catch { /* memory still works when browser storage is full */ }
    }
    function decision() {
      if (account) readSaved(); // another tab may have heard that Premium ended, or began again
      return decide({ signedIn: !!account, answer: account?.answer, firstFail: account?.firstFail, now: clock() });
    }
    async function check(fetchStatus) {
      if (!account) return;
      readSaved(); // another tab may already have an answer
      const owner = account, request = ++owner.started, previous = owner.answer, startedAt = clock();
      let result, timer;
      // The offline week starts with the first try, not when it fails: closing the app before the answer must not start it again each time.
      if (!account.answer && !account.firstFail) { account.firstFail = startedAt; save(); }
      try {
        const timeout = new Promise(resolve => { timer = setTimeout(resolve, timeoutMs); });
        result = await Promise.race([fetchStatus(), timeout]);
      } catch { /* retain the last known decision */ }
      finally { clearTimeout(timer); }
      if (owner !== account) return;
      // Another tab may have saved a more recent status while we were waiting.
      readSaved();
      const at = clock(), answer = { at };
      // After sleep the network callback can run before the timeout.
      if (at - startedAt > timeoutMs) result = null;
      for (const field of ['now', 'state', 'plansOpen', 'until', 'graceUntil', 'renews', 'failed',
        'processing', 'limit', 'used', 'remaining', 'resets', 'trialAvailable', 'canBuy', 'canManage']) {
        if (result && Object.prototype.hasOwnProperty.call(result, field)) answer[field] = result[field];
      }
      if (valid(answer)) {
        // Answers that overlap are ordered by the server's clock, and by which
        // was asked last when that is equal. A damaged timestamp already in
        // the cache must not defeat every live check.
        const newer = account.answer !== previous && account.answer?.now - answer.now;
        if (newer > 0 || (newer === 0 && (request < owner.accepted || account.answer !== account.own))) return;
        owner.accepted = request;
        account.answer = account.own = answer;
        account.firstFail = 0;
      } else if (!account.answer && !account.firstFail) {
        account.firstFail = Math.min(at, startedAt + timeoutMs);
      } else return;
      save();
    }
    return { accountChanged, check, decision, answer: () => account?.answer || null };
  }

  const api = { decide, createSession };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.StudyMeadowPremiumState = api;
})(globalThis);
