// Synthetic server timestamps and storage. No browser, network or credentials.
const assert = require('node:assert/strict');
const { decide, createSession } = require('../premium-state.js');
const day = 86400000, start = Date.UTC(2027, 0, 31, 12);
const trial = { state: 'trial', plansOpen: true, now: start, at: start, until: start + day, renews: false, graceUntil: 0 };
const cancelled = { ...trial, state: 'member' };
const renewing = { ...cancelled, renews: true, graceUntil: start + 8 * day };
const ended = { ...trial, state: 'ended', plansOpen: false, until: start - day };
const extra = { ...ended, state: 'extra', plansOpen: true };
const at = (answer, now, firstFail = 0) => decide({ signedIn: true, answer, firstFail, now });
const tests = [];
const test = (name, check) => tests.push({ name, check });
const closed = reason => ({ open: false, reason, until: 0 });
test('signed out ignores a paid answer', () => {
  assert.deepEqual(decide({ signedIn: false, answer: renewing, now: start }), closed('signin'));
});
test('a denial overrides the outage window', () => {
  assert.deepEqual(at(ended, start, start), closed('ended'));
  assert.deepEqual(at({ ...ended, state: 'none', until: 0 }, start), closed('ended'));
});
for (const [name, answer, duration, reason] of [
  ['trial', trial, 1, 'ended'], ['cancelled', cancelled, 1, 'ended'],
  ['renewing', renewing, 8, 'connect'], ['sales paused', extra, 7, 'connect'],
  ['first outage', null, 7, 'connect'], ['corrupt cache', { ...trial, until: 'bad' }, 7, 'connect']
]) {
  test(name + ' changes exactly at its deadline', () => {
    const until = start + duration * day;
    assert.deepEqual(at(answer, until - 1, start), { open: true, reason: '', until });
    assert.deepEqual(at(answer, until, start), closed(reason));
  });
}
for (const skew of [-10, 10]) test('device clock skew ' + skew + ' days', () => {
  const local = start + skew * day, answer = { ...trial, at: local };
  assert.deepEqual(at(answer, local), { open: true, reason: '', until: local + day });
  assert.deepEqual(at(answer, local + day), closed('ended'));
});
test('failed renewal stays open only for the remaining grace period', () => {
  const answer = { ...renewing, now: start + 7 * day, failed: true };
  assert.equal(at(answer, start).until, start + day);
  assert.deepEqual(at(answer, start + day), closed('connect'));
});
test('developer access has no renewal deadline', () => {
  assert.deepEqual(at({ ...trial, state: 'developer', until: 0 }, start), { open: true, reason: '', until: 0 });
});
test('untrusted answers cannot supply arbitrary deadlines', () => {
  for (const answer of [{}, { ...trial, now: NaN }, { ...trial, at: Infinity },
    { ...renewing, graceUntil: start + 80 * day }, { ...trial, plansOpen: 'false' }]) {
    assert.deepEqual(at(answer, start + 7 * day, start), closed('connect'));
  }
});

function fixture() {
  let now = start;
  const data = new Map();
  const storage = {
    getItem: key => data.get(key), setItem: (key, value) => data.set(key, value),
    removeItem: key => data.delete(key)
  };
  const session = () => createSession(() => now);
  return { data, storage, session, advance: ms => { now += ms; } };
}
const fail = async () => { throw new Error('offline'); };
test('repeated failures across reloads never extend the first outage', async () => {
  const f = fixture();
  for (const hours of [0, 24, 144]) {
    f.advance(hours * 3600000);
    const s = f.session();
    s.accountChanged('a', f.storage);
    await s.check(fail);
    assert.equal(s.decision().open, hours !== 144);
  }
});
test('a real answer clears first failure and survives subsequent outages', async () => {
  const f = fixture(), s = f.session();
  s.accountChanged('a', f.storage);
  await s.check(fail);
  await s.check(async () => ended);
  await s.check(fail);
  assert.deepEqual(s.decision(), closed('ended'));
  assert.equal(JSON.parse(f.data.get('studyHallDemo_premium_a')).firstFail, 0);
  await s.check(async () => renewing);
  assert.equal(s.decision().open, true);
});
test('a first check that ends after the account is gone writes nothing, whatever came back', async () => {
  for (const result of [null, renewing]) {
    const f = fixture(), s = f.session(); let here = true, finish;
    s.accountChanged('a', f.storage);
    const pending = s.check(() => new Promise(resolve => { finish = resolve; }), () => here);
    here = false; f.data.clear(); finish(result); // removing an account removes its record
    assert.equal(await pending, false);
    assert.equal(f.data.size, 0); assert.equal(s.answer(), null);
  }
});
test('shared sign-out clears the cache and drops an old reply even after signing back in', async () => {
  const f = fixture(), s = f.session();
  s.accountChanged('a', f.storage, true);
  await s.check(async () => ended);
  let finish;
  const pending = s.check(() => new Promise(resolve => { finish = resolve; }));
  s.accountChanged(null);
  assert.equal(f.data.size, 0);
  s.accountChanged('a', f.storage, true);
  finish(renewing);
  await pending;
  assert.equal(s.answer(), null);
  assert.equal(f.data.size, 0);
});
test('account switches isolate replies and restore the personal cache', async () => {
  const f = fixture(), s = f.session();
  s.accountChanged('a', f.storage);
  await s.check(async () => ended);
  const pending = s.check(async () => renewing);
  s.accountChanged('b', f.storage);
  await pending;
  assert.equal(s.answer(), null);
  s.accountChanged('a', f.storage);
  assert.deepEqual(s.decision(), closed('ended'));
});
test('an older response cannot overwrite a later check', async () => {
  const f = fixture(), s = f.session();
  s.accountChanged('a', f.storage);
  let finish;
  const pending = s.check(() => new Promise(resolve => { finish = resolve; }));
  await s.check(async () => ended);
  finish(renewing);
  await pending;
  assert.deepEqual(s.decision(), closed('ended'));
});
test('a failed second check cannot discard a valid first reply', async () => {
  for (const answer of [renewing, ended]) {
    const f = fixture(), s = f.session();
    s.accountChanged('a', f.storage);
    let finish;
    const pending = s.check(() => new Promise(resolve => { finish = resolve; }));
    await s.check(fail);
    finish(answer);
    await pending;
    assert.equal(s.answer()?.state, answer.state);
  }
});
test('a second tab going offline keeps the first tab’s answer or earliest failure', async () => {
  for (const answer of [renewing, ended, null]) {
    const f = fixture(), a = f.session(), b = f.session(), reload = f.session();
    a.accountChanged('a', f.storage);
    b.accountChanged('a', f.storage);
    await a.check(async () => answer);
    const first = a.decision(), saved = JSON.parse(f.data.get('studyHallDemo_premium_a')); // before the second tab writes anything
    assert.equal(first.until, answer === null ? start + 7 * day : answer === ended ? 0 : start + 8 * day);
    f.advance(day);
    await b.check(fail);
    reload.accountChanged('a', f.storage);
    for (const s of [b, reload, a]) assert.deepEqual(s.decision(), first);
    const now = JSON.parse(f.data.get('studyHallDemo_premium_a'));
    assert.deepEqual([now.answer, now.firstFail], [saved.answer, saved.firstFail]);
  }
});
test('closing the app before the first answer never starts the offline week again', async () => {
  const f = fixture();
  for (let i = 0; i < 16; i++) {
    const s = f.session();
    s.accountChanged('a', f.storage);
    s.check(() => new Promise(() => {})); // closed before the answer or the timeout
    assert.equal(s.decision().open, i < 14, 'half day ' + i);
    f.advance(day / 2);
  }
  const s = f.session();
  s.accountChanged('a', f.storage);
  await s.check(async () => ({ ...renewing, now: start + 8 * day, until: start + 9 * day, graceUntil: start + 16 * day }));
  assert.equal(s.decision().open, true);
});
test('two answers with the same server time: every tab ends up with the one saved last', async () => {
  for (const [one, two] of [[renewing, ended], [ended, renewing]]) {
    const f = fixture(), a = f.session(), b = f.session();
    a.accountChanged('a', f.storage);
    b.accountChanged('a', f.storage);
    await a.check(async () => one);
    await b.check(async () => two);
    assert.equal(b.decision().open, two.plansOpen);
    assert.deepEqual(a.decision(), b.decision());
  }
});
test('an older status from another tab cannot replace a newer denial', async () => {
  const f = fixture(), a = f.session(), b = f.session();
  a.accountChanged('a', f.storage);
  b.accountChanged('a', f.storage);
  let finish;
  const pending = b.check(() => new Promise(resolve => { finish = resolve; }));
  await a.check(async () => ({ ...ended, now: start + 1 }));
  finish(renewing);
  await pending;
  assert.deepEqual(b.decision(), closed('ended'));
});
test('overlapping checks: the newest server time wins, whichever was asked first', async () => {
  const active = { ...renewing, now: start + 1000 };
  for (const [late, open] of [[{ ...ended, now: start + 2000 }, false], [{ ...ended, now: start + 500 }, true], [{ ...ended, now: start + 1000 }, true]]) {
    const f = fixture(), s = f.session(); s.accountChanged('a', f.storage);
    let finish; const first = s.check(() => new Promise(resolve => { finish = resolve; }));
    await s.check(async () => active);
    finish(late); await first;
    assert.equal(s.decision().open, open);
    assert.equal(JSON.parse(f.data.get('studyHallDemo_premium_a')).answer.state, open ? 'member' : 'ended');
  }
});
test('a damaged future cache cannot permanently override the live server', async () => {
  const f = fixture(), s = f.session();
  const answer = { ...ended, now: start + 100 * day };
  f.data.set('studyHallDemo_premium_a', JSON.stringify({ answer }));
  s.accountChanged('a', f.storage);
  await s.check(async () => trial);
  assert.equal(s.decision().until, start + day);
});
test('rolling the clock behind receipt requires a new check instead of extending access', () => {
  assert.deepEqual(at(trial, start - day), closed('connect'));
  assert.deepEqual(at(null, start - day, start), closed('connect'));
});
test('a clock set back after the end does not reopen a trial offline, also after a reload', async () => {
  const f = fixture(); let s = f.session();
  s.accountChanged('a', f.storage);
  await s.check(async () => ({ ...trial, until: start + 7 * day }));
  f.advance(5 * day); assert.equal(s.decision().open, true);
  f.advance(3 * day); assert.deepEqual(s.decision(), closed('ended'));
  f.advance(-3 * day); assert.deepEqual(s.decision(), closed('connect'));
  s = f.session(); s.accountChanged('a', f.storage);
  await s.check(fail);
  assert.deepEqual(s.decision(), closed('connect'));
});
test('a clock set back during the first outage does not extend it', async () => {
  const f = fixture(); let s = f.session();
  s.accountChanged('a', f.storage); await s.check(fail);
  f.advance(8 * day); s.decision(); f.advance(-4 * day);
  s = f.session(); s.accountChanged('a', f.storage);
  assert.deepEqual(s.decision(), closed('connect'));
});
test('a clock that was wrong in the future never keeps a member out once online, in any tab', async () => {
  const f = fixture(); let s = f.session(); const other = f.session();
  s.accountChanged('a', f.storage); await s.check(async () => renewing); other.accountChanged('a', f.storage);
  f.advance(400 * day); s.decision(); other.decision(); f.advance(-400 * day + 1000);
  assert.deepEqual(s.decision(), closed('connect'));
  await s.check(async () => ({ ...renewing, now: start + 1000 }));
  assert.equal(s.decision().open, true);
  f.advance(120000); assert.equal(s.decision().open, true);
  other.reload(); assert.equal(other.decision().open, true);
  s = f.session(); s.accountChanged('a', f.storage); assert.equal(s.decision().open, true);
});
test('noting the time never brings back a record that was removed or replaces a newer answer', async () => {
  const f = fixture(), s = f.session(), other = f.session(), key = 'studyHallDemo_premium_a';
  s.accountChanged('a', f.storage); await s.check(async () => trial); other.accountChanged('a', f.storage);
  f.advance(120000); await s.check(async () => ({ ...renewing, now: start + 120000 })); f.advance(120000); other.decision();
  assert.equal(JSON.parse(f.data.get(key)).answer.state, 'member');
  f.data.delete(key); f.advance(120000); s.decision(); assert.equal(f.data.has(key), false);
});
test('small clock corrections preserve the original deadline', () => {
  for (const delta of [1, 119999, 120000, 120001]) {
    for (const answer of [trial, null]) {
      const actual = at(answer, start - delta, start);
      assert.deepEqual(actual, delta <= 120000 ? at(answer, start, start) : closed('connect'));
    }
  }
});
test('sleeping through a lookup cannot restart a trial deadline', async () => {
  const f = fixture(), s = f.session();
  s.accountChanged('a', f.storage);
  await s.check(async () => trial);
  await s.check(async () => { f.advance(2 * day); return trial; });
  assert.deepEqual(s.decision(), closed('ended'));
});
test('a failed cache repair cannot bring back a damaged value during this session', async () => {
  const f = fixture(), s = f.session();
  f.data.set('studyHallDemo_premium_a', JSON.stringify({ answer: { ...ended, now: start + 100 * day } }));
  f.storage.setItem = () => { throw new Error('quota'); };
  s.accountChanged('a', f.storage);
  await s.check(async () => trial);
  s.accountChanged('a', f.storage);
  assert.equal(s.answer().state, 'trial');
  await s.check(async () => renewing);
  assert.equal(s.decision().until, start + 8 * day);
});
test('a response without the server clock cannot erase a real deadline', async () => {
  const f = fixture(), s = f.session();
  s.accountChanged('a', f.storage);
  const oldServer = async () => ({ ...renewing, now: undefined });
  await s.check(oldServer);
  assert.equal(s.decision().until, start + 7 * day);
  await s.check(async () => trial);
  await s.check(oldServer);
  assert.equal(s.decision().until, start + day);
});
test('status persistence does not need Object.hasOwn and excludes private fields', async () => {
  const f = fixture(), s = f.session(), original = Object.hasOwn;
  s.accountChanged('a', f.storage);
  try {
    Object.hasOwn = undefined;
    await s.check(async () => ({ ...trial, unexpected: 'private' }));
  } finally { Object.hasOwn = original; }
  assert.deepEqual(s.answer(), trial);
  assert.equal(f.data.get('studyHallDemo_premium_a').includes('private'), false);
});
test('duplicate auth notifications preserve shared status and in-flight checks', async () => {
  const f = fixture(), s = f.session();
  s.accountChanged('a', f.storage, true);
  await s.check(async () => ended);
  const next = s.check(async () => trial);
  s.accountChanged('a', f.storage, true);
  assert.deepEqual(s.decision(), closed('ended'));
  await next;
  assert.equal(s.answer().state, 'trial');
});
test('a stalled first check has a finite outage window', async () => {
  const f = fixture(), s = createSession(() => start, 1);
  s.accountChanged('a', f.storage);
  await s.check(() => new Promise(() => {}));
  assert.equal(s.decision().until, start + 7 * day);
});
test('news saved by another tab counts at the next decision, without a message between them', async () => {
  const f = fixture(), one = f.session(), two = f.session();
  for (const s of [one, two]) { s.accountChanged('a', f.storage); await s.check(async () => renewing); assert.equal(s.decision().open, true); }
  await one.check(async () => ({ ...ended, now: start + 1000 }));
  assert.deepEqual(two.decision(), closed('ended'));
  await one.check(async () => ({ ...renewing, now: start + 2000 }));
  assert.equal(two.decision().open, true);
  f.data.set('studyHallDemo_premium_a', JSON.stringify({ answer: { ...ended, at: start }, firstFail: 0 }));
  assert.equal(two.decision().open, true, 'an older answer never replaces a newer one');
});
test('two tabs saving at the same moment: the tab with the newer answer puts it back', async () => {
  const f = fixture(), key = 'studyHallDemo_premium_a', one = f.session(), two = f.session();
  for (const s of [one, two]) { s.accountChanged('a', f.storage); await s.check(async () => renewing); }
  const older = f.data.get(key);
  await two.check(async () => ({ ...ended, now: start + 1000 }));
  f.data.set(key, older); // the other tab read before that and saved after it
  assert.deepEqual(two.decision(), closed('ended'));
  const fresh = f.session(); fresh.accountChanged('a', f.storage);
  assert.deepEqual(fresh.decision(), closed('ended'));
  assert.deepEqual(one.decision(), closed('ended'));
  f.data.delete(key); two.decision();
  assert.equal(f.data.size, 0, 'a removed record stays removed');
});
test('two tabs with an answer of the same moment: the one saved first counts in both', async () => {
  const f = fixture(), one = f.session(), two = f.session(); let finish;
  for (const s of [one, two]) { s.accountChanged('a', f.storage); await s.check(async () => renewing); }
  const slow = two.check(() => new Promise(resolve => { finish = resolve; }));
  await one.check(async () => ({ ...ended, now: start + 1000 }));
  finish({ ...renewing, now: start + 1000 }); await slow;
  for (const s of [one, two]) assert.deepEqual(s.decision(), closed('ended'));
});
test('a damaged future answer in another tab does not come back over a live one', async () => {
  const f = fixture(), key = 'studyHallDemo_premium_a', one = f.session(), two = f.session();
  f.data.set(key, JSON.stringify({ answer: { ...renewing, now: start + 400 * day, until: start + 401 * day, graceUntil: start + 408 * day }, firstFail: 0 }));
  for (const s of [one, two]) s.accountChanged('a', f.storage);
  await one.check(async () => ended); two.decision();
  assert.deepEqual(one.decision(), closed('ended'));
  assert.equal(JSON.parse(f.data.get(key)).answer.state, 'ended');
});
test('no request when signed out, damaged cache and storage errors are recoverable', async () => {
  const f = fixture(), s = f.session();
  let calls = 0;
  await s.check(async () => { calls++; return trial; });
  assert.equal(calls, 0);
  f.data.set('studyHallDemo_premium_a', '{bad');
  s.accountChanged('a', f.storage);
  assert.equal(s.answer(), null);
  f.storage.setItem = () => { throw new Error('quota'); };
  await s.check(async () => trial);
  assert.equal(s.decision().until, start + day);
});
test('the end of access is the known deadline, also when the server confirms it later', async () => {
  const f = fixture(), s = f.session();
  s.accountChanged('a', f.storage);
  await s.check(async () => trial);
  assert.equal(s.endedAt(), 0);
  f.advance(day + 5 * 3600000);
  assert.equal(s.endedAt(), start + day);
  await s.check(async () => ({ ...ended, now: start + day + 5 * 3600000, until: start + day }));
  assert.equal(s.endedAt(), start + day);
  f.advance(day);
  await s.check(async () => ({ ...ended, now: start + 2 * day + 5 * 3600000, until: start + day }));
  assert.equal(s.endedAt(), start + day);
  const reload = f.session();
  reload.accountChanged('a', f.storage);
  assert.equal(reload.endedAt(), start + day);
});
test('access that ends without notice ends when the answer arrived, in every tab', async () => {
  const f = fixture(), a = f.session(), b = f.session();
  a.accountChanged('a', f.storage);
  await a.check(async () => renewing);
  b.accountChanged('a', f.storage);
  f.advance(3600000);
  await a.check(async () => ({ ...ended, now: start + 3600000 }));
  f.advance(3600000);
  b.accountChanged('a', f.storage);
  assert.equal(a.endedAt(), start + 3600000);
  assert.equal(b.endedAt(), start + 3600000);
  await b.check(async () => ({ ...ended, now: start + 7200000 }));
  assert.equal(b.endedAt(), start + 3600000);
});
test('a new membership clears the old end, and nothing is known when signed out', async () => {
  const f = fixture(), s = f.session();
  assert.equal(s.endedAt(), 0);
  s.accountChanged('a', f.storage);
  assert.equal(s.endedAt(), 0);
  await s.check(async () => ended);
  assert.equal(s.endedAt(), start);
  await s.check(async () => ({ ...renewing, now: start + 1 }));
  assert.equal(s.endedAt(), 0);
  f.advance(9 * day);
  assert.equal(s.endedAt(), start + 8 * day - 1);
});
test('a check says whether its answer could be used', async () => {
  const f = fixture(), s = f.session();
  s.accountChanged('a', f.storage);
  assert.equal(await s.check(async () => ({ ...renewing, now: undefined })), false);
  assert.equal(await s.check(fail), false);
  assert.equal(await s.check(async () => ended), true);
});
test('a damaged or future saved end is ignored', () => {
  for (const endedAt of ['x', -1, start + day]) {
    const f = fixture(), s = f.session();
    f.data.set('studyHallDemo_premium_a', JSON.stringify({ answer: ended, firstFail: 0, endedAt }));
    s.accountChanged('a', f.storage);
    assert.equal(s.endedAt(), start);
  }
});
// A promise that never settles does not keep Node running: without its own timer such a test would end the run early, as a success.
const LIMIT = 10000;
const limited = check => {
  let timer;
  return Promise.race([check(), new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('no result after ' + LIMIT + ' ms')), LIMIT); })])
    .finally(() => clearTimeout(timer));
};
let ran = 0, failed = 0;
process.on('exit', () => {
  if (ran === tests.length) return;
  console.error('FAIL only ' + ran + ' of ' + tests.length + ' tests ran');
  process.exitCode = 1;
});
(async () => {
  for (const { name, check } of tests) {
    try { await limited(check); console.log('PASS ' + name); }
    catch (error) { failed++; console.error('FAIL ' + name, error); }
    ran++;
  }
  console.log(ran - failed + ' passed, ' + failed + ' failed');
  if (failed) process.exitCode = 1;
})();
