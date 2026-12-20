// Shared by tests/premium.test.mjs and tests/billing.test.mjs: a fake Durable Object storage and made-up memberships.
export class Store {
  constructor() { this.m = new Map(); }
  async get(k) { await 0; const v = this.m.get(k); return v && structuredClone(v); }
  async put(k, v) { await 0; this.m.set(k, structuredClone(v)); }
  async delete(k) { await 0; return this.m.delete(k); }
  async getAlarm() { return this.alarm || null; }
  async setAlarm(t) { this.alarm = t; }
  async list({ prefix = '', startAfter, limit = Infinity } = {}) {
    return new Map([...this.m].filter(([k]) => k.startsWith(prefix) && (startAfter === undefined || k > startAfter)).sort(([a], [b]) => a < b ? -1 : 1).slice(0, limit).map(([k, v]) => [k, structuredClone(v)]));
  }
}
/* What the ledger knows about one subscription. from and to: start and end of the newest paid month. */
export const memberFacts = (from, to, over = {}) => ({ subId: 's1', customer: 'cus_1', live: true, renews: true, paid: { from, to }, refunded: false, disputed: false, failed: false, processing: false, ...over });
export const memberUser = (from, to, over = {}) => { const f = { ...memberFacts(from, to, over), ticket: 1 }; return { jobs: {}, ticket: 1, subs: { [f.subId]: f } }; };
