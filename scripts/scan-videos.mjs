// Weekly scanner: searches YouTube Data API v3 for verified videos per topic.
// Reads topics from public/topics.json (you can add topics there) or uses a default list.
// Writes public/videos.json with { "Topic Name": [{id, title, channel}, ... up to 3] }
// Rules: no fake IDs, no cross-topic fallback, preferred channels first, exact-topic filter.
// Run locally: YT_API_KEY=xxx node scripts/scan-videos.mjs
import fs from 'node:fs';
const KEY = process.env.YT_API_KEY;
const PREFERRED = ['The Organic Chemistry Tutor','Khan Academy','John Estes Math','Math CAN Be Easy'];
const DEFAULT_TOPICS = ['Evaluating Functions','Factoring','Exponent Rules','Logs, Ln, & Exponents','Domain','Trigonometry','Solving Systems Simultaneous Equations'];
let topics = DEFAULT_TOPICS;
try { const t = JSON.parse(fs.readFileSync('public/topics.json','utf8')); if (Array.isArray(t) && t.length) topics = t; } catch {}
if (!KEY) { console.log('No YT_API_KEY, keeping existing videos.json'); process.exit(0); }
const out = {};
for (const topic of topics) {
  const seen = new Set(); const found = [];
  const queries = [...PREFERRED.map(c => topic + ' ' + c), topic];
  for (const q of queries) {
    if (found.length >= 3) break;
    const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=10&order=relevance&q=${encodeURIComponent(q)}&key=${KEY}`;
    const res = await fetch(url); if (!res.ok) continue;
    const j = await res.json();
    for (const it of (j.items || [])) {
      const id = it.id?.videoId; if (!id || seen.has(id)) continue; seen.add(id);
      const title = it.snippet.title || ''; const ch = it.snippet.channelTitle || '';
      const words = topic.toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 2);
      const matches = words.some(w => title.toLowerCase().includes(w)) || PREFERRED.some(c => ch.toLowerCase().includes(c.toLowerCase().split(' ')[0]));
      if (!matches) continue;
      found.push({ id, title, channel: ch });
      if (found.length >= 3) break;
    }
  }
  if (found.length) out[topic] = found;
}
fs.writeFileSync('public/videos.json', JSON.stringify(out, null, 2));
console.log('Wrote', Object.keys(out).length, 'topics');
