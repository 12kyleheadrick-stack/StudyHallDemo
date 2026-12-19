// Link reader for StudyMeadow (part of the same Cloudflare Worker as the video proxy).
//   GET /link?url=https://example.com/page
//   -> JSON { ok:true, title, kind:'html'|'text', lines:[{t,h}] }   for web pages and text
//   -> raw bytes with header X-Source-Type: pdf|docx|pptx          for documents (the browser reads them locally)
//   -> JSON { ok:false, reason }                                    reason: invalid|blocked|private|login|not_found|unsupported|too_large|timeout|unreachable|busy
// It fetches ONE public page a student pasted. It never forwards cookies or credentials, only follows https, refuses internal
// hosts and IP addresses (SSRF), re-checks every redirect, caps size and time, and rate-limits per visitor.
// Nothing is stored or logged by this code.

const BAD_SUFFIX = /\.(local|localhost|internal|localdomain|lan|home|corp|intranet|private|test|example|invalid|onion)$/i;
export function checkUrl(raw) {
  let u; try { u = new URL(String(raw || '').trim()); } catch { return { ok: false, reason: 'invalid' }; }
  if (u.protocol === 'http:') u.protocol = 'https:';
  if (u.protocol !== 'https:') return { ok: false, reason: 'invalid' };
  if (u.username || u.password) return { ok: false, reason: 'blocked' };
  if (u.port && u.port !== '443') return { ok: false, reason: 'blocked' };
  const h = u.hostname.toLowerCase().replace(/\.$/, '');
  if (!h || h.includes(':') || h.startsWith('[')) return { ok: false, reason: 'blocked' };          // IPv6 literals
  if (!h.includes('.') || h === 'localhost' || BAD_SUFFIX.test(h)) return { ok: false, reason: 'blocked' };
  const labels = h.split('.'); const tld = labels[labels.length - 1];
  if (!/^([a-z]{2,24}|xn--[a-z0-9-]{2,40})$/.test(tld)) return { ok: false, reason: 'blocked' };       // blocks 127.0.0.1, 2130706433, 0x7f.1, 10.0.0.1 ...
  if (labels.some(l => !l || l.length > 63 || !/^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/.test(l))) return { ok: false, reason: 'blocked' };
  u.hash = ''; return { ok: true, url: u };
}

export function googleExport(u) {
  const h = u.hostname.toLowerCase();
  if (h === 'docs.google.com') {
    let m = u.pathname.match(/^\/document\/d\/([\w-]{10,})/); if (m) return { url: new URL('https://docs.google.com/document/d/' + m[1] + '/export?format=txt'), google: true };
    m = u.pathname.match(/^\/presentation\/d\/([\w-]{10,})/); if (m) return { url: new URL('https://docs.google.com/presentation/d/' + m[1] + '/export/pptx'), google: true, kind: 'pptx' };
    if (/^\/spreadsheets\//.test(u.pathname)) return { reason: 'unsupported' };
  }
  if (h === 'drive.google.com') return { reason: 'unsupported' };
  return null;
}

const LINE_MAX = 90000; // the browser shows the free reader 400 characters of a paragraph and keeps the rest for Premium
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '-', mdash: '-', hellip: '...', rsquo: "'", lsquo: "'", ldquo: '"', rdquo: '"' };
const decode = s => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => { if (e[0] === '#') { const n = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return n > 31 && n < 1114112 ? String.fromCodePoint(n) : ' '; } return ENT[e.toLowerCase()] ?? ' '; });
export function htmlToLines(html) {
  let t = String(html).slice(0, 2_000_000);
  const title = decode((t.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [, ''])[1]).replace(/\s+/g, ' ').trim().slice(0, 120);
  t = t.replace(/<!--[\s\S]*?-->/g, ' ').replace(/<(script|style|noscript|svg|nav|footer|aside|form|iframe|template|select|button|head)\b[\s\S]*?<\/\1>/gi, ' ');
  t = t.replace(/<(h[1-4])\b[^>]*>([\s\S]*?)<\/\1>/gi, (m, tag, inner) => '\n@@H' + tag[1] + '@@' + inner.replace(/<[^>]+>/g, ' ') + '\n');
  t = t.replace(/<\/?(p|div|li|ul|ol|tr|br|section|article|table|blockquote|pre|dd|dt|h5|h6)\b[^>]*>/gi, '\n').replace(/<[^>]+>/g, ' ');
  const lines = [];
  for (const raw of decode(t).split('\n')) {
    let s = raw.replace(/\s+/g, ' ').trim(); if (!s) continue; let h = 0; const m = s.match(/^@@H(\d)@@\s*(.*)$/); if (m) { h = +m[1] === 1 ? 1 : +m[1] === 2 ? 2 : 3; s = m[2].trim(); }
    if (s.length < 2) continue; lines.push({ t: s.slice(0, LINE_MAX), h });
    if (lines.length >= 20000) break;
  }
  return { title, lines };
}
export function textToLines(text) {
  const lines = []; for (const raw of String(text).slice(0, 2_000_000).replace(/\r/g, '').split('\n')) { const s = raw.replace(/\s+/g, ' ').trim(); if (!s) continue; const m = s.match(/^(#{1,3})\s+(.*)$/); lines.push(m ? { t: m[2].slice(0, LINE_MAX), h: m[1].length } : { t: s.slice(0, LINE_MAX), h: 0 }); if (lines.length >= 20000) break; }
  return lines;
}

const BIN = { 'application/pdf': 'pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx', 'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'pptx' };
export function classify(ct, pathname) {
  const c = String(ct || '').split(';')[0].trim().toLowerCase();
  if (BIN[c]) return BIN[c]; if (/^text\/html|application\/xhtml/.test(c)) return 'html'; if (/^text\/(plain|markdown|csv)/.test(c)) return 'text';
  if (c === 'application/octet-stream' || c === '' || c === 'binary/octet-stream') { const e = (pathname.match(/\.([a-z0-9]+)$/i) || [])[1]; if (e && /^(pdf|docx|pptx)$/i.test(e)) return e.toLowerCase(); if (e && /^(txt|md|csv)$/i.test(e)) return 'text'; }
  return null;
}
async function readCapped(res, max) {
  if (!res.body) { const b = new Uint8Array(await res.arrayBuffer()); if (b.length > max) return null; return b; }
  const rd = res.body.getReader(); const parts = []; let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; n += value.length; if (n > max) { try { await rd.cancel(); } catch {} return null; } parts.push(value); }
  const out = new Uint8Array(n); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out;
}
const LOGIN_HOST = /(^|\.)(accounts\.google\.com|login\.microsoftonline\.com|login\.live\.com|auth0\.com|okta\.com|clever\.com)$/i;
const LOGIN_PATH = /\/(log-?in|sign-?in|sso|auth(enticate)?|session\/new|cas\/login|saml)\b/i;

// Returns {ok:true, kind, title?, lines?, bytes?} or {ok:false, reason}.
export async function readLink(rawUrl, fetchFn = fetch, { timeoutMs = 8000 } = {}) {
  const first = checkUrl(rawUrl); if (!first.ok) return first;
  let cur = first.url, kindHint = null, google = false;
  const g = googleExport(cur); if (g) { if (g.reason) return { ok: false, reason: g.reason }; cur = g.url; google = true; kindHint = g.kind || null; }
  const ac = new AbortController(); const timer = setTimeout(() => ac.abort(), timeoutMs);
  try {
    for (let hop = 0; hop < 5; hop++) {
      let res;
      try { res = await fetchFn(cur.href, { method: 'GET', redirect: 'manual', signal: ac.signal, headers: { 'User-Agent': 'StudyHallLinkReader/1.0 (reads one page a student pasted)', 'Accept': 'text/html,text/plain,application/pdf,application/vnd.openxmlformats-officedocument.*;q=0.9,*/*;q=0.1', 'Accept-Language': 'en' } }); }
      catch (e) { return { ok: false, reason: ac.signal.aborted ? 'timeout' : 'unreachable' }; }
      if (res.status >= 300 && res.status < 400) {
        const loc = res.headers.get('Location'); if (!loc) return { ok: false, reason: 'unreachable' };
        let next; try { next = new URL(loc, cur); } catch { return { ok: false, reason: 'unreachable' }; }
        if (LOGIN_HOST.test(next.hostname) || LOGIN_PATH.test(next.pathname)) return { ok: false, reason: google ? 'private' : 'login' };
        const c = checkUrl(next.href); if (!c.ok) return { ok: false, reason: 'blocked' }; cur = c.url; continue;
      }
      if (res.status === 401 || res.status === 403) return { ok: false, reason: 'private' };
      if (res.status === 404 || res.status === 410) return { ok: false, reason: 'not_found' };
      if (res.status === 429) return { ok: false, reason: 'unreachable' };
      if (!res.ok) return { ok: false, reason: 'unreachable' };
      const kind = kindHint || classify(res.headers.get('Content-Type'), cur.pathname); if (!kind) return { ok: false, reason: 'unsupported' };
      const declared = parseInt(res.headers.get('Content-Length') || '0', 10); const binary = kind === 'pdf' || kind === 'docx' || kind === 'pptx'; const max = binary ? 8_000_000 : 2_000_000;
      if (declared > max) return { ok: false, reason: 'too_large' };
      const body = await readCapped(res, max); if (!body) return { ok: false, reason: 'too_large' };
      if (binary) return { ok: true, kind, bytes: body };
      const text = new TextDecoder('utf-8', { fatal: false }).decode(body);
      if (kind === 'html') { if (/<input[^>]+type=["']?password/i.test(text)) { const r = htmlToLines(text); if (r.lines.reduce((a, l) => a + l.t.length, 0) < 1500) return { ok: false, reason: 'login' }; } const r = htmlToLines(text); return { ok: true, kind, title: r.title, lines: r.lines }; }
      return { ok: true, kind, title: '', lines: textToLines(text) };
    }
    return { ok: false, reason: 'unreachable' };
  } finally { clearTimeout(timer); }
}

// ---- Worker route: per-visitor and daily limits (best effort, free Cache API counters supplied by the caller) ----
export async function handleLink(req, env, cors, { bump, edge, fetchFn = fetch, now = new Date() }) {
  const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
  const u = new URL(req.url); const target = u.searchParams.get('url') || '';
  if (!target || target.length > 2000) return json({ ok: false, reason: 'invalid' }, 400);
  const perIp = parseInt(env.LINK_PER_IP_HOUR, 10) || 20, perDay = parseInt(env.LINK_DAILY, 10) || 1500;
  const ip = req.headers.get('CF-Connecting-IP') || 'unknown';
  if (edge && bump) {
    const day = await bump(edge, 'linkday|' + now.toISOString().slice(0, 10), 90000); if (day > perDay) return json({ ok: false, reason: 'busy' }, 429);
    const hr = await bump(edge, 'linkip|' + ip + '|' + now.toISOString().slice(0, 13), 3700); if (hr > perIp) return json({ ok: false, reason: 'busy' }, 429);
  }
  const r = await readLink(target, fetchFn);
  if (!r.ok) return json(r, r.reason === 'invalid' ? 400 : 200);
  if (r.bytes) return new Response(r.bytes, { headers: { ...cors, 'Content-Type': 'application/octet-stream', 'X-Source-Type': r.kind, 'Access-Control-Expose-Headers': 'X-Source-Type', 'Cache-Control': 'no-store' } });
  return json({ ok: true, kind: r.kind, title: r.title, lines: r.lines });
}
