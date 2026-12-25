import { S } from './state.js';
import { esc, hash, norm } from './lib/util.js';
import { typeOf } from './model.js';

export const photoSrc = x => x && x.photo && S.assets ? S.assets.url(x.photo) : (x && x.photoData && x.photoData.startsWith('data:image/') ? x.photoData : '');
export function placeholder(x){
  if (typeOf(x) === 'bar') return `<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="100" height="100" style="fill:var(--phbar)"/><circle cx="50" cy="50" r="40" fill="none" style="stroke:var(--phl)" stroke-width="1" stroke-dasharray="2 3"/><circle cx="50" cy="50" r="22" fill="none" style="stroke:var(--phl)" stroke-width="1"/></svg>`;
  const t = ['--ph1','--ph2','--ph3'][hash(norm(x.cuisine || x.name)) % 3];
  return `<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="100" height="100" style="fill:var(${t})"/><circle cx="50" cy="50" r="30" fill="none" style="stroke:var(--phl)" stroke-width="1"/></svg>`;
}
export const shot = (x, cls = '') => { const s = photoSrc(x); return `<div class="shot ${cls}">${s ? `<img src="${esc(s)}" alt="Photo from ${esc(x.name)}" loading="lazy">` : placeholder(x)}</div>`; };
export function shrink(file, max, q){
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => { const k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas');
      c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url); c.toBlob(b => b ? res({ blob: b, data: c.toDataURL('image/jpeg', q) }) : rej(), 'image/jpeg', q); };
    im.onerror = () => { URL.revokeObjectURL(url); rej(); }; im.src = url;
  });
}
