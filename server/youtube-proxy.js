// Optional video-search proxy for StudyHall (Cloudflare Worker / any fetch-style runtime).
// The YouTube Data API key lives ONLY here, as the secret YT_API_KEY. It never reaches the browser.
//
//   GET /?subject=Biology&topic=Mitosis&level=Moderate&desc=...
//   -> { items: [{ id, title, channel, thumb, durationSec, description, embeddable }] }
//
// Env: YT_API_KEY (secret), ALLOWED_ORIGIN (e.g. https://yourname.github.io), optional CACHE (KV namespace).
// Quota: Google's quota page (developers.google.com/youtube/v3/determine_quota_cost, checked 2026-12-12) lists a default of
// 100 search.list calls a day and 10,000 units for other endpoints (check your Google Cloud console). Responses are cached for 7 days (Cloudflare Cache API, plus optional KV) to stay inside it.

const ISO_DUR = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/;
export function parseDuration(iso) {
  const m = ISO_DUR.exec(iso || ''); if (!m) return 0;
  return (+m[1] || 0) * 86400 + (+m[2] || 0) * 3600 + (+m[3] || 0) * 60 + (+m[4] || 0);
}

// Higher is better. Rewards topic words in the title, a 5-25 minute length, and embeddability.
export function score(v, topic, level) {
  const words = String(topic).toLowerCase().split(/\W+/).filter(w => w.length > 2);
  const title = v.title.toLowerCase();
  let s = words.length ? 40 * words.filter(w => title.includes(w)).length / words.length : 0;
  const min = v.durationSec / 60;
  if (min >= 5 && min <= 25) s += 25; else if (min > 25 && min <= 45) s += 10; else if (min < 3 || min > 90) s -= 30;
  if (level === 'Easy' && min <= 15) s += 5;
  if (v.embeddable) s += 15;
  if (/\b(shorts?|reaction|compilation|prank)\b/i.test(v.title)) s -= 40;
  return s;
}

export function rank(items, topic, level) {
  return items.map(v => ({ v, s: score(v, topic, level) })).sort((a, b) => b.s - a.s).map(x => x.v);
}

export async function search(env, { subject, topic, level, desc }, fetchFn = fetch) {
  const q = [topic, subject, 'explained lesson'].filter(Boolean).join(' ');
  const base = 'https://www.googleapis.com/youtube/v3/';
  const sr = await fetchFn(base + 'search?' + new URLSearchParams({ part: 'snippet', type: 'video', maxResults: '12', q, safeSearch: 'strict', videoEmbeddable: 'true', relevanceLanguage: 'en', key: env.YT_API_KEY }));
  if (!sr.ok) throw new Error('search ' + sr.status);
  const ids = ((await sr.json()).items || []).map(i => i.id && i.id.videoId).filter(Boolean);
  if (!ids.length) return [];
  const vr = await fetchFn(base + 'videos?' + new URLSearchParams({ part: 'snippet,contentDetails,status', id: ids.join(','), key: env.YT_API_KEY }));
  if (!vr.ok) throw new Error('videos ' + vr.status);
  const items = ((await vr.json()).items || []).map(v => ({
    id: v.id, title: v.snippet.title, channel: v.snippet.channelTitle,
    thumb: 'https://i.ytimg.com/vi/' + v.id + '/mqdefault.jpg', durationSec: parseDuration(v.contentDetails.duration),
    description: String(v.snippet.description || '').slice(0, 200), embeddable: !!(v.status && v.status.embeddable)
  }));
  return rank(items, topic, level).slice(0, 4);
}

export default {
  async fetch(req, env) {
    const cors = { 'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN || 'null', 'Vary': 'Origin' };
    if (req.method === 'OPTIONS') return new Response(null, { headers: { ...cors, 'Access-Control-Allow-Methods': 'GET' } });
    if (!env.YT_API_KEY) return new Response(JSON.stringify({ error: 'not configured' }), { status: 503, headers: cors });
    const u = new URL(req.url); const p = Object.fromEntries(['subject', 'topic', 'level', 'desc'].map(k => [k, (u.searchParams.get(k) || '').slice(0, 120)]));
    if (!p.topic) return new Response(JSON.stringify({ error: 'topic required' }), { status: 400, headers: cors });
    const key = 'v1|' + p.subject + '|' + p.topic + '|' + p.level;
    try {
      // Cache API (free, no setup) keyed by topic only, so every visitor shares one search. Optional KV adds a longer-lived copy.
      const cacheKey = new Request('https://cache.invalid/' + encodeURIComponent(key));
      const edge = typeof caches !== 'undefined' ? caches.default : null;
      const hitEdge = edge && await edge.match(cacheKey);
      if (hitEdge) return new Response(await hitEdge.text(), { headers: { ...cors, 'Content-Type': 'application/json', 'X-Cache': 'hit' } });
      const hit = env.CACHE && await env.CACHE.get(key);
      const body = hit || JSON.stringify({ items: await search(env, p) });
      if (env.CACHE && !hit) await env.CACHE.put(key, body, { expirationTtl: 604800 });
      if (edge) await edge.put(cacheKey, new Response(body, { headers: { 'Cache-Control': 'public, max-age=604800' } }));
      return new Response(body, { headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=3600' } });
    } catch (e) { return new Response(JSON.stringify({ error: 'upstream' }), { status: 502, headers: cors }); }
  }
};
