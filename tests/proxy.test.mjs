import { search, rank, parseDuration } from '../server/youtube-proxy.js';
import assert from 'node:assert';
assert.equal(parseDuration('PT18M5S'), 1085); assert.equal(parseDuration('PT1H2M'), 3720);
const fake = async url => {
  const u = String(url);
  if (u.includes('/search')) return { ok: true, json: async () => ({ items: [{ id: { videoId: 'aaaaaaaaaaa' } }, { id: { videoId: 'bbbbbbbbbbb' } }] }) };
  return { ok: true, json: async () => ({ items: [
    { id: 'aaaaaaaaaaa', snippet: { title: 'Cat compilation', channelTitle: 'X', description: '' }, contentDetails: { duration: 'PT1M' }, status: { embeddable: true } },
    { id: 'bbbbbbbbbbb', snippet: { title: 'Mitosis explained', channelTitle: 'Bio', description: 'cells' }, contentDetails: { duration: 'PT10M' }, status: { embeddable: true } }] }) };
};
const r = await search({ YT_API_KEY: 'k' }, { subject: 'Biology', topic: 'Mitosis', level: 'Moderate' }, fake);
assert.equal(r[0].id, 'bbbbbbbbbbb'); assert.equal(r[0].durationSec, 600); assert.ok(r[0].thumb.startsWith('https://i.ytimg.com/'));
assert.equal(rank([], 'x').length, 0);
console.log('proxy tests passed');
