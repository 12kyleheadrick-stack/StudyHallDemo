// Anonymous "topics StudyMeadow did not recognise" counter (part of the same Cloudflare Worker).
//   POST /gaps   body {"names":["topic name", ...]}   -> 204 always (the visitor never needs to know)
// Only short topic names are accepted. Anything that looks like an email, link, phone/ID number or long sentence is dropped.
// Counts are kept per normalised name in the optional KV namespace GAPS. Without that binding this does nothing at all.
// No IP address, account or file is stored. The owner reads the list with `npx wrangler kv key list --binding GAPS`.
export function cleanGapName(raw) {
  let s = String(raw == null ? '' : raw).replace(/\s+/g, ' ').trim().toLowerCase();
  if (s.length < 3 || s.length > 60) return null;
  if (!/^[a-z0-9][a-z0-9 ,.'&()\/+:-]*[a-z0-9)]$/.test(s)) return null;      // letters, digits and light punctuation only
  if (/\d{4,}|@|https?|www\.|\.com|\.org|\.edu/.test(s)) return null;           // ids, phone numbers, emails, links
  if (s.split(' ').length > 8) return null;                                     // sentences are not topic names
  if (!/[a-z]{3}/.test(s)) return null;
  return s;
}
export function cleanGapList(body) {
  const names = body && Array.isArray(body.names) ? body.names.slice(0, 12) : [];
  const out = []; for (const n of names) { const c = cleanGapName(n); if (c && !out.includes(c)) out.push(c); }
  return out;
}
export async function handleGaps(req, env, cors, h) {
  const no = (status) => new Response(null, { status, headers: cors });
  if (req.method !== 'POST') return no(405);
  if (!env.GAPS) return no(204);
  const len = parseInt(req.headers.get('Content-Length') || '0', 10); if (len > 4000) return no(413);
  let body; try { body = JSON.parse((await req.text()).slice(0, 4000)); } catch { return no(400); }
  const names = cleanGapList(body); if (!names.length) return no(204);
  const ip = req.headers.get('CF-Connecting-IP') || 'unknown';
  if (h && h.edge) {
    if (await h.bump(h.edge, 'gapip|' + ip + '|' + new Date().toISOString().slice(0, 13), 3700) > 6) return no(204);       // per visitor per hour
  }
  // Free KV allows 1,000 writes a day (docs, 2026-12). Count every single write against a budget of 500 so the limit is never reached; the rest is dropped.
  const budget = parseInt(env.GAPS_WRITES_PER_DAY, 10) || 500;
  for (const n of names) {
    try {
      if (h && h.edge && await h.bump(h.edge, 'gapwrites|' + new Date().toISOString().slice(0, 10), 90000) > budget) break;
      const k = 'g:' + n; const cur = parseInt(await env.GAPS.get(k), 10) || 0;
      await env.GAPS.put(k, String(cur + 1), { expirationTtl: 60 * 60 * 24 * 120 });
    } catch (e) { break; }                                                                                                 // over a free limit or KV error: stop quietly
  }
  return no(204);
}
