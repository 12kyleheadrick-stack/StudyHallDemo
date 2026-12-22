// A pretend Firebase (sign-in and Firestore) for browser tests. Nothing reaches Google. Used by accounts.e2e.js and datasafety.e2e.js.
'use strict';
function fakeFirebase() {
  const users = {}, docs = {}, tokens = {}; let n = 0, ts = 0; const hits = []; const s = { users, docs, hits, quota: false };
  s.used = {}; s.verify = email => { Object.values(users).filter(u => u.email === email).forEach(u => { u.verified = true; }); };
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'content-type': 'application/json' };
  const send = (route, status, body) => route.fulfill({ status, headers: cors, body: JSON.stringify(body) });
  const tok = u => { const t = 'tok' + (++n); tokens[t] = u.uid; return t; };
  const auth = u => ({ localId: u.uid, email: u.email, idToken: tok(u), refreshToken: 'rt-' + u.uid, expiresIn: '3600' });
  s.attach = async ctx => {
    await ctx.route(/https:\/\/(identitytoolkit|securetoken|firestore)\.googleapis\.com\/.*/, async route => {
      const req = route.request(); const url = new URL(req.url()); const m = req.method(); hits.push(m + ' ' + url.pathname);
      if (m === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
      let body = {}; try { body = JSON.parse(req.postData() || '{}'); } catch (e) { body = Object.fromEntries(new URLSearchParams(req.postData() || '')); }
      const p = url.pathname;
      if (p.endsWith('accounts:signUp')) { if (Object.values(users).some(u => u.email === body.email)) return send(route, 400, { error: { message: 'EMAIL_EXISTS' } }); const u = { uid: 'u' + (Object.keys(users).length + 1), email: body.email, pw: body.password, verified: false }; users[u.uid] = u; return send(route, 200, auth(u)); }
      if (p.endsWith('accounts:signInWithPassword')) { const u = Object.values(users).find(x => x.email === body.email && x.pw === body.password); return u ? send(route, 200, auth(u)) : send(route, 400, { error: { message: 'INVALID_LOGIN_CREDENTIALS' } }); }
      if (p.endsWith('accounts:sendOobCode')) return send(route, 200, {});
      if (p.endsWith('accounts:lookup')) { const u = users[tokens[body.idToken]]; return u ? send(route, 200, { users: [{ emailVerified: u.verified }] }) : send(route, 400, { error: { message: 'INVALID_ID_TOKEN' } }); }
      if (p.endsWith('accounts:update')) { const e = (body.oobCode || '').replace('good-', ''); const us = Object.values(users).filter(u => u.email === e); if (!body.oobCode.startsWith('good-') || !us.length || s.used[body.oobCode]) return send(route, 400, { error: { message: 'INVALID_OOB_CODE' } }); s.used[body.oobCode] = 1; us.forEach(u => { u.verified = true; }); return send(route, 200, { email: e }); }
      if (p.endsWith('accounts:resetPassword')) { const e = (body.oobCode || '').replace('reset-', ''); const u = Object.values(users).find(x => x.email === e); if (!body.oobCode.startsWith('reset-') || !u || s.used[body.oobCode]) return send(route, 400, { error: { message: 'INVALID_OOB_CODE' } }); s.used[body.oobCode] = 1; u.pw = body.newPassword; return send(route, 200, { email: e }); }
      if (p.endsWith('accounts:delete')) { delete users[tokens[body.idToken]]; return send(route, 200, {}); }
      if (p.endsWith('/token')) { const u = users[(body.refresh_token || '').replace('rt-', '')]; return u ? send(route, 200, { id_token: tok(u), refresh_token: body.refresh_token, expires_in: '3600', user_id: u.uid }) : send(route, 400, { error: { message: 'TOKEN_EXPIRED' } }); }
      const dm = /\/documents\/users\/([^/]+)$/.exec(p);
      if (dm) {
        const uid = decodeURIComponent(dm[1]); const bearer = (req.headers()['authorization'] || '').replace('Bearer ', ''); const u = users[tokens[bearer]];
        if (!u || u.uid !== uid) return send(route, 403, { error: { status: 'PERMISSION_DENIED' } });
        if (s.quota) return send(route, 429, { error: { status: 'RESOURCE_EXHAUSTED' } });
        if (m === 'GET') return docs[uid] ? send(route, 200, { fields: { blob: { stringValue: docs[uid].blob } }, updateTime: docs[uid].t }) : send(route, 404, { error: { status: 'NOT_FOUND' } });
        if (m === 'DELETE') { delete docs[uid]; return send(route, 200, {}); }
        if (m === 'PATCH') {
          if (!u.verified) return send(route, 403, { error: { status: 'PERMISSION_DENIED' } });
          const want = url.searchParams.get('currentDocument.updateTime'), mustNew = url.searchParams.get('currentDocument.exists') === 'false';
          if ((mustNew && docs[uid]) || (want && (!docs[uid] || docs[uid].t !== want))) return send(route, 409, { error: { status: 'ABORTED' } });
          docs[uid] = { blob: body.fields.blob.stringValue, t: '2026-12-13T00:00:' + String(++ts).padStart(2, '0') + 'Z' }; return send(route, 200, { updateTime: docs[uid].t });
        }
      }
      return send(route, 404, {});
    });
  };
  return s;
}
module.exports = { fakeFirebase };
