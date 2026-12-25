import { S } from '../state.js';
import { $, $$, esc, fmtDate, norm } from '../lib/util.js';
import { FEEL_LABEL } from '../lib/constants.js';
import { feelOf, scoreText, typeOf } from '../model.js';
import { photoSrc, shot } from '../photos.js';

export function openDetail(x){
  const p = S.places.get(norm(x.name)), f = feelOf(x);
  const total = [...S.places.values()].filter(q => q.rank && p && q.type === p.type).length;
  const meta = [typeOf(x) === 'bar' ? 'Bar' : '', x.cuisine, x.area, $$(x.price), fmtDate(x.date)].filter(Boolean).map(esc).join(' · ');
  const sec = (h, body) => body ? `<div class="dsec"><h4>${h}</h4>${body}</div>` : '';
  $('#det').innerHTML = `${photoSrc(x) ? shot(x) : ''}<div class="dbody">
    <div class="dh"><h2>${esc(x.name)}</h2>${p && p.score != null ? scoreText(p) : ''}</div>
    <p class="dm">${meta}${p && p.rank ? ` · #${p.rank} of ${total}` : ''}${p && p.visits.length > 1 ? ` · ${p.visits.length} visits` : ''}</p>
    ${sec('How it was', f ? `<p><span class="dot ${f}"></span> ${esc(FEEL_LABEL[f])}${x.again ? ' · would go back' : ''}</p>` : '')}
    ${sec(typeOf(x) === 'bar' ? 'What I drank' : 'What I got', (x.dishes || []).length ? '<ul>' + x.dishes.map(d => `<li>${esc(d.t)}${d.fav ? ' <span class="fav">★</span>' : ''}</li>`).join('') + '</ul>' : '')}
    ${sec('Went with', (x.with || []).length ? `<p>${x.with.map(esc).join(', ')}</p>` : '')}
    ${sec('Vibe', (x.tags || []).length ? '<div class="tg">' + x.tags.map(t => `<span>${esc(t)}</span>`).join('') + '</div>' : '')}
    ${sec('Notes', x.notes ? `<p>${esc(x.notes)}</p>` : '')}
    <div class="dacts"><button data-a="edit" data-id="${esc(x.id)}">Edit</button><button data-a="again" data-id="${esc(x.id)}">Log another visit</button><button data-a="rank" data-key="${esc(norm(x.name))}">${p && p.score != null ? 'Re-rank' : 'Rank it'}</button><button class="del" data-a="del" data-id="${esc(x.id)}">Delete</button><button class="x" data-a="close">Close</button></div></div>`;
  $('#dov').classList.add('on');
}
export const closeDetail = () => $('#dov').classList.remove('on');
