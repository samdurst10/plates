import { S } from '../state.js';
import { $, esc } from '../lib/util.js';
import { FEELS, RANGE } from '../lib/constants.js';
import { getP } from '../model.js';
import { shot } from '../photos.js';
import { closeDetail } from './detail.js';
import { toast } from './toast.js';

let R = null; // {key, feel, cands, lo, hi, steps}
export function startRank(key, feel){
  closeDetail();
  const p = getP(key); if (!p) return;
  if (!feel){ R = { key, feel: '' }; return drawCmp(); }
  const cands = [...S.places.values()].filter(q => q.key !== key && q.type === p.type && q.score != null && q.bucket === feel).sort((a, b) => b.score - a.score).map(q => q.key);
  R = { key, feel, cands, lo: 0, hi: cands.length, steps: 0, est: Math.max(1, Math.ceil(Math.log2(cands.length + 1))) };
  if (!cands.length) return finishRank(0);
  drawCmp();
}
function placeCard(k, side){
  const p = getP(k);
  return `<button class="pick" data-side="${side}">${shot(p.cover || p.latest)}<span class="nm">${esc(p.name)}</span><span class="cm" style="display:block">${esc([p.cuisine, p.area].filter(Boolean).join(' · ')) || '&nbsp;'}</span></button>`;
}
function drawCmp(){
  const p = getP(R.key);
  if (!R.feel){
    $('#cmp').innerHTML = `<h2>How was ${esc(p.name)}?</h2><p class="hint">Pick a bucket, then compare it to places you’ve been.</p>
      <div class="seg feel">${FEELS.map(([k, l]) => `<button data-feel="${k}"><span class="dot ${k}"></span>${l}</button>`).join('')}</div>
      <div class="cmpb"><button data-c="skip">Not now</button></div>`;
  } else {
    const mid = Math.floor((R.lo + R.hi) / 2);
    $('#cmp').innerHTML = `<h2>Which did you like more?</h2><p class="hint">Comparison ${R.steps + 1} of about ${R.est}</p>
      <div class="pair">${placeCard(R.key, 'new')}<span class="vs">or</span>${placeCard(R.cands[mid], 'old')}</div>
      <div class="cmpb"><button data-c="tie">Too close to call</button><button data-c="skip">Skip for now</button></div>`;
  }
  $('#cov').classList.add('on');
}
async function finishRank(pos, tie){
  const { key, feel, cands } = R; R = null; $('#cov').classList.remove('on');
  const [lo, hi] = RANGE[feel], sc = k => S.places.get(k).score;
  let n;
  if (!cands.length) n = feel === 'love' ? 8.4 : feel === 'ok' ? 5 : 1.7;
  else if (tie) n = sc(cands[pos]);
  else { const above = pos > 0 ? sc(cands[pos - 1]) : hi, below = pos < cands.length ? sc(cands[pos]) : lo; n = (above + below) / 2; }
  n = Math.round(Math.min(hi, Math.max(lo, n)) * 10) / 10;
  const p = getP(key), v = p && p.latest;
  if (!v){ toast('Couldn’t save the ranking'); return; }
  try { await S.store.save({ ...v, score: n, feel: v.feel || feel }); toast(p.name + ' scored ' + n.toFixed(1)); } catch { toast('Couldn’t save the ranking'); }
}
$('#cmp').addEventListener('click', e => {
  if (!R) return;
  const f = e.target.closest('[data-feel]'); if (f) return startRank(R.key, f.dataset.feel);
  const c = e.target.closest('[data-c]');
  if (c){ if (c.dataset.c === 'skip'){ R = null; $('#cov').classList.remove('on'); } else finishRank(Math.min(Math.floor((R.lo + R.hi) / 2), R.cands.length - 1), true); return; }
  const pk = e.target.closest('[data-side]'); if (!pk) return;
  const mid = Math.floor((R.lo + R.hi) / 2);
  if (pk.dataset.side === 'new') R.hi = mid; else R.lo = mid + 1;
  R.steps++;
  if (R.lo >= R.hi) finishRank(R.lo); else drawCmp();
});

export function closeRank(){ R = null; $('#cov').classList.remove('on'); }
export const rankOpen = () => $('#cov').classList.contains('on');
