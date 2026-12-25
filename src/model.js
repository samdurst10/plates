import { S } from './state.js';
import { norm, uniq } from './lib/util.js';
import { RANGE } from './lib/constants.js';
import { photoSrc } from './photos.js';

export const typeOf = x => x && x.type === 'bar' ? 'bar' : 'food';
export const inT = x => S.T === 'all' || typeOf(x) === S.T;
export const bucketOf = n => n >= 6.7 ? 'love' : n >= 3.4 ? 'ok' : 'meh';
export const hasScore = v => typeof v.score === 'number' && isFinite(v.score);
export const feelOf = v => v.feel || (hasScore(v) ? bucketOf(v.score) : v.rating >= 4 ? 'love' : v.rating === 3 ? 'ok' : v.rating ? 'meh' : '');
export const getP = k => S.places.get(k) || (S.pending && S.pending.key === k ? S.pending : null);

export function buildPlaces(){
  S.places = new Map();
  const visits = S.items.filter(x => x.kind === 'visit').sort((a, b) => (a.date || '').localeCompare(b.date || '') || a.at - b.at);
  for (const v of visits){
    const k = norm(v.name); let p = S.places.get(k);
    if (!p){ p = { key: k, visits: [] }; S.places.set(k, p); }
    p.visits.push(v); p.type = typeOf(v); p.name = v.name; p.cuisine = v.cuisine || p.cuisine; p.area = v.area || p.area; p.price = v.price || p.price;
    if (feelOf(v)) p.feel = feelOf(v);
    if (photoSrc(v)) p.cover = v;
    if (hasScore(v)) p.manual = v.score;
  }
  const r = S.items.find(x => x.kind === 'rank');
  S.lists = { love:[], ok:[], meh:[] };
  for (const f of ['love','ok','meh']) S.lists[f] = uniq(((r && r.lists && r.lists[f]) || []).filter(k => S.places.has(k) && S.places.get(k).manual == null));
  for (const p of S.places.values()){
    p.tags = uniq(p.visits.flatMap(v => v.tags || []));
    p.with = uniq(p.visits.flatMap(v => v.with || []));
    p.latest = p.visits[p.visits.length - 1]; p.score = null; p.rank = null; p.bucket = null;
  }
  for (const f of ['love','ok','meh']){
    const L = S.lists[f], [lo, hi] = RANGE[f];
    L.forEach((k, i) => { const p = S.places.get(k); p.bucket = f; p.score = Math.round((L.length === 1 ? hi : hi - (hi - lo) * i / (L.length - 1)) * 10) / 10; });
  }
  for (const p of S.places.values()) if (p.manual != null){ p.score = Math.round(p.manual * 10) / 10; p.bucket = bucketOf(p.score); }
  const ranked = [...S.places.values()].filter(p => p.score != null).sort((a, b) => b.score - a.score);
  const cnt = { food: 0, bar: 0 }; ranked.forEach(p => p.rank = ++cnt[p.type]);
  return ranked;
}

export const scoreText = p => p && p.score != null ? `<span class="sc ${p.bucket}">${p.score.toFixed(1)}</span>` : `<span class="sc un">unranked</span>`;
