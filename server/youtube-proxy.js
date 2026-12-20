// Optional video-search proxy for StudyMeadow (Cloudflare Worker / any fetch-style runtime).
// The YouTube Data API key lives ONLY here, as the secret YT_API_KEY. It never reaches the browser.
//
//   GET /?subject=Biology&topic=Mitosis&level=Moderate&module=Cells
//   -> { items: [{ id, title, channel, thumb, durationSec, description, embeddable }] }
//
// Env: YT_API_KEY (secret), ALLOWED_ORIGIN (e.g. https://yourname.github.io; several allowed, comma-separated), optional CACHE (KV namespace).
// Quota: Google's quota page (developers.google.com/youtube/v3/determine_quota_cost, checked 2026-12-12) lists a default of
// 100 search.list calls a day and 10,000 units for other endpoints (check your Google Cloud console). Responses are cached for 7 days (Cloudflare Cache API, plus optional KV) to stay inside it.

const ISO_DUR = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/;
export function parseDuration(iso) {
  const m = ISO_DUR.exec(iso || ''); if (!m) return 0;
  return (+m[1] || 0) * 86400 + (+m[2] || 0) * 3600 + (+m[3] || 0) * 60 + (+m[4] || 0);
}

// How a search is worded and which results count as teaching the topic: server/video-rank.js.
export const rank = (items, want) => rankVideos(items, want).map(x => x.v);
// What the browser gets: the fields used for ranking (tags, views, category) stay here.
const forClient = v => ({ id: v.id, title: v.title, channel: v.channel, thumb: v.thumb, durationSec: v.durationSec, description: v.description.slice(0, 200), embeddable: v.embeddable });

export async function search(env, p, fetchFn = fetch, { raw = false } = {}) {
  const base = 'https://www.googleapis.com/youtube/v3/';
  // maxResults does not change the cost: 25 candidates or 5, it is one search.
  const sr = await fetchFn(base + 'search?' + new URLSearchParams({ part: 'snippet', type: 'video', maxResults: '25', q: buildQuery(p), safeSearch: 'strict', videoEmbeddable: 'true', relevanceLanguage: 'en', key: env.YT_API_KEY }));
  if (!sr.ok) throw new Error('search ' + sr.status);
  const ids = ((await sr.json()).items || []).map(i => i.id && i.id.videoId).filter(Boolean);
  if (!ids.length) return [];
  const vr = await fetchFn(base + 'videos?' + new URLSearchParams({ part: 'snippet,contentDetails,status,statistics', id: ids.join(','), key: env.YT_API_KEY }));
  if (!vr.ok) throw new Error('videos ' + vr.status);
  const items = ((await vr.json()).items || []).map(v => ({
    id: v.id, title: v.snippet.title, channel: v.snippet.channelTitle,
    thumb: 'https://i.ytimg.com/vi/' + v.id + '/mqdefault.jpg', durationSec: parseDuration(v.contentDetails.duration),
    description: String(v.snippet.description || '').slice(0, 600), embeddable: !!(v.status && v.status.embeddable),
    tags: (v.snippet.tags || []).slice(0, 30), category: String(v.snippet.categoryId || ''), lang: v.snippet.defaultAudioLanguage || '', views: Number(v.statistics && v.statistics.viewCount) || 0,
    pos: ids.indexOf(v.id)
  }));
  return raw ? items : rank(items, p).slice(0, 4).map(forClient);
}

// ---- Abuse and quota guard (best effort: the free Cache API is per data centre, so counts are approximate) ----
// A caller cannot make us search for arbitrary text: the topic is validated and normalized, the cache key ignores level and case,
// each IP gets a small hourly allowance of NEW searches, and a daily budget stops us before Google's quota runs out.
export function normalizeParams(p) {
  const clean = v => String(v || '').normalize('NFKC').replace(/\s+/g, ' ').trim().slice(0, 120);
  const short = t => t.length <= 80 ? t : t.slice(0, 81).replace(/\s+\S*$/, '').slice(0, 80);
  return { subject: clean(p.subject), topic: short(clean(cleanTopic(p.topic))), level: ['Easy', 'Moderate', 'Hard'].includes(p.level) ? p.level : '', module: clean(p.module) };
}
export const validTopic = t => t.length >= 2 && t.length <= 80 && /^[\p{L}\p{N} .,'&()\-:+\/=%^*?]+$/u.test(t);
// Keyed by the search itself, so "Calculus 2" and "MAC 2312 Calculus II syllabus" share one search.
export const cacheKeyFor = p => 'v3|' + buildQuery(p).toLowerCase();
export function pacificDate(now = new Date()) { return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(now); }
export async function bump(edge, key, ttlSec) {
  if (!edge) return 0;
  const req = new Request('https://cache.invalid/count/' + encodeURIComponent(key));
  const hit = await edge.match(req); const n = (hit ? parseInt(await hit.text(), 10) || 0 : 0) + 1;
  await edge.put(req, new Response(String(n), { headers: { 'Cache-Control': 'public, max-age=' + ttlSec } })); return n;
}
export async function allowNewSearch(edge, env, ip, now = new Date()) {
  const budget = parseInt(env.DAILY_SEARCH_BUDGET, 10) || 80, perIp = parseInt(env.IP_SEARCHES_PER_HOUR, 10) || 10;
  const day = await bump(edge, 'day|' + pacificDate(now), 90000); if (day > budget) return { ok: false, why: 'daily budget used' };
  const hr = await bump(edge, 'ip|' + ip + '|' + now.toISOString().slice(0, 13), 3700); if (hr > perIp) return { ok: false, why: 'too many new searches from this address' };
  return { ok: true };
}

import { rankVideos, buildQuery, cleanTopic } from './video-rank.js';
import { handleLink } from './link-reader.js';
import { handleGaps } from './gaps.js';
import { handlePremium } from './premium.js';
import { handleBilling } from './billing.js';
export { PremiumLedger } from './premium.js';

export default {
  async fetch(req, env, ctx) {
    // ALLOWED_ORIGIN may list several origins separated by commas; the request's own Origin is echoed only if listed, else the first one.
    const allowed = String(env.ALLOWED_ORIGIN || '').split(',').map(x => x.trim()).filter(Boolean);
    const reqOrigin = req.headers.get('Origin') || '';
    const cors = { 'Access-Control-Allow-Origin': allowed.includes(reqOrigin) ? reqOrigin : (allowed[0] || 'null'), 'Vary': 'Origin' };
    if (req.method === 'OPTIONS') return new Response(null, { headers: { ...cors, 'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Allow-Headers': 'Content-Type, Authorization' } });
    const u = new URL(req.url);
    if (/^\/(ai|admin)\//.test(u.pathname)) return handlePremium(req, env, cors, { originOk: allowed.includes(reqOrigin), waitUntil: p => ctx && ctx.waitUntil(p) });
    if (u.pathname.startsWith('/premium/') || u.pathname === '/stripe/webhook') return handleBilling(req, env, cors, { originOk: allowed.includes(reqOrigin), origin: reqOrigin });
    if (u.pathname === '/link') return handleLink(req, env, cors, { bump, edge: typeof caches !== 'undefined' ? caches.default : null });
    if (u.pathname === '/gaps') return handleGaps(req, env, cors, { bump, edge: typeof caches !== 'undefined' ? caches.default : null });
    if (!env.YT_API_KEY) return new Response(JSON.stringify({ error: 'not configured' }), { status: 503, headers: cors });
    const p = normalizeParams(Object.fromEntries(['subject', 'topic', 'level', 'module'].map(k => [k, u.searchParams.get(k) || ''])));
    if (!p.topic) return new Response(JSON.stringify({ error: 'topic required' }), { status: 400, headers: cors });
    if (!validTopic(p.topic)) return new Response(JSON.stringify({ error: 'invalid topic' }), { status: 400, headers: cors });
    const key = cacheKeyFor(p);
    const respond = (raw, xcache) => new Response(JSON.stringify({ items: rank(raw, p).slice(0, 4).map(forClient) }), { headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=3600', 'X-Cache': xcache } });
    try {
      // Cache API (free, no setup) keyed by topic only, so every visitor shares one search. Raw candidates are cached; ranking by level happens per request.
      const cacheKey = new Request('https://cache.invalid/' + encodeURIComponent(key));
      const edge = typeof caches !== 'undefined' ? caches.default : null;
      const hitEdge = edge && await edge.match(cacheKey);
      if (hitEdge) return respond(JSON.parse(await hitEdge.text()).items || [], 'hit');
      const hit = env.CACHE && await env.CACHE.get(key);
      let raw;
      if (hit) raw = JSON.parse(hit).items || [];
      else {
        const g = await allowNewSearch(edge, env, req.headers.get('CF-Connecting-IP') || 'unknown');
        if (!g.ok) return new Response(JSON.stringify({ error: 'busy', reason: g.why }), { status: 429, headers: { ...cors, 'Retry-After': '3600' } });
        raw = await search(env, p, fetch, { raw: true });
        const body = JSON.stringify({ items: raw });
        if (env.CACHE) await env.CACHE.put(key, body, { expirationTtl: 604800 });
      }
      if (edge) await edge.put(cacheKey, new Response(JSON.stringify({ items: raw }), { headers: { 'Cache-Control': 'public, max-age=604800' } }));
      return respond(raw, hit ? 'kv' : 'miss');
    } catch (e) { return new Response(JSON.stringify({ error: 'upstream' }), { status: 502, headers: cors }); }
  }
};
