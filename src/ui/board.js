import { S } from '../state.js';
import { $, $$, esc, fmtDate, norm, uniq } from '../lib/util.js';
import { FEELS, FEEL_LABEL, SECTIONS, SORTS, TYPE_NAME } from '../lib/constants.js';
import { buildPlaces, feelOf, inT, scoreText, typeOf } from '../model.js';
import { shot } from '../photos.js';
import { enhanceSelects } from './dropdown.js';

function buildFilters(pool){
  const opt = (id, label, vals) => vals.length ? `<select id="f-${id}" aria-label="${label}"><option value="">${label}: any</option>${vals.map(v => `<option value="${esc(v[0])}">${esc(v[1])}</option>`).join('')}</select>` : '';
  const cu = uniq(pool.map(x => (x.cuisine || '').trim())).sort(), ar = uniq(pool.map(x => (x.area || '').trim())).sort();
  const pr = uniq(pool.map(x => x.price)).sort(), tg = uniq(pool.flatMap(x => x.tags || [])).sort();
  let html = opt('cuisine', 'Cuisine', cu.map(c => [c, c])) + opt('area', 'Neighborhood', ar.map(a => [a, a])) + opt('price', 'Price', pr.map(p => [String(p), $$(p)])) + opt('tag', 'Tag', tg.map(t => [t, t]));
  if (S.view !== 'want') html += opt('feel', 'Rating', FEELS.map(([k]) => [k, FEEL_LABEL[k]]));
  html += `<button class="clear" id="clearF" hidden>Clear filters</button>`;
  if (html !== S.lastFiltersHTML){ $('#filters').innerHTML = html; S.lastFiltersHTML = html; }
  for (const k of Object.keys(S.F)){
    const s = $('#f-' + k); if (!s){ S.F[k] = ''; continue; }
    if (![...s.options].some(o => o.value === S.F[k])) S.F[k] = '';
    s.value = S.F[k]; s.classList.toggle('on', !!S.F[k]);
  }
  $('#clearF').hidden = !Object.values(S.F).some(Boolean);
}
const passes = (x, feel) => (!S.F.cuisine || x.cuisine === S.F.cuisine) && (!S.F.area || x.area === S.F.area) && (!S.F.price || String(x.price) === S.F.price)
  && (!S.F.tag || (x.tags || []).includes(S.F.tag)) && (!S.F.feel || feel === S.F.feel);

function renderBoard(){
  const ranked = buildPlaces();
  const visits = S.items.filter(x => x.kind === 'visit' && inT(x)), wants = S.items.filter(x => x.kind === 'want' && inT(x));
  const plist = [...S.places.values()].filter(inT);
  $('#n-been').textContent = visits.length ? ' ' + visits.length : ''; $('#n-rank').textContent = plist.length ? ' ' + plist.length : ''; $('#n-want').textContent = wants.length ? ' ' + wants.length : '';
  $('#cuisines').innerHTML = uniq(S.items.map(x => x.cuisine)).map(c => `<option value="${esc(c)}">`).join('');
  $('#areas').innerHTML = uniq(S.items.map(x => x.area)).map(c => `<option value="${esc(c)}">`).join('');
  $('#names').innerHTML = uniq([...S.places.values()].map(p => p.name).concat(wants.map(w => w.name))).map(c => `<option value="${esc(c)}">`).join('');
  const q = norm($('#q').value), s = $('#sort').value;
  const hit = (...parts) => !q || parts.flat().join(' ').toLowerCase().includes(q);
  const B = $('#board');
  const after = () => { const n = Object.values(S.F).filter(Boolean).length; $('#fcount').textContent = n ? ' · ' + n : ''; };

  if (S.view === 'rank'){
    buildFilters(plist.map(p => ({ ...p, feel: p.bucket || p.feel }))); after();
    if (!plist.length){ B.innerHTML = `<div class="grid"><div class="empty"><b>Nothing ranked yet</b>Add a spot and say how it was. You’ll compare it head-to-head to build your rankings.</div></div>`; return; }
    const okp = p => passes(p, p.bucket || p.feel) && hit(p.name, p.cuisine, p.area, p.tags, p.with, p.type === 'bar' ? 'bar' : '', p.visits.map(v => (v.dishes || []).map(d => d.t)));
    const meta = p => [p.cuisine, p.area, $$(p.price), p.visits.length > 1 ? p.visits.length + ' visits' : ''].filter(Boolean).map(esc).join(' · ');
    let html = '';
    for (const ty of ['food','bar']){
      if (S.T !== 'all' && S.T !== ty) continue;
      const mine = plist.filter(p => p.type === ty); if (!mine.length) continue;
      const rk = ranked.filter(p => p.type === ty);
      html += `<div class="menu"><h2>${TYPE_NAME[ty]}</h2><p class="sub">${rk.length} ranked, best first</p>`;
      let any = false;
      for (const f of ['love','ok','meh']){
        const rows = rk.filter(p => p.bucket === f && okp(p)); if (!rows.length) continue; any = true;
        html += `<h3 class="sec">${SECTIONS[f]}</h3>` + rows.map(p => `<button class="mi" data-open-place="${esc(p.key)}"><span class="no">${p.rank}</span><span class="ml"><span class="nm">${esc(p.name)}</span><span class="dots"></span>${scoreText(p)}</span><span class="ms">${meta(p)}</span></button>`).join('');
      }
      const U = mine.filter(p => p.score == null && okp(p));
      if (U.length){ any = true; html += `<h3 class="sec">Not ranked yet</h3>` + U.map(p => `<div class="ur"><span class="nm">${esc(p.name)}</span><span class="ms">${p.feel ? `<span class="dot ${p.feel}"></span> ${esc(FEEL_LABEL[p.feel])}` : 'No rating yet'}</span><button class="lk" data-a="rank" data-key="${esc(p.key)}">Rank it</button></div>`).join(''); }
      if (!any) html += `<p class="sub" style="margin-top:30px">Nothing matches. Try a different search or filter.</p>`;
      html += '</div>';
    }
    B.innerHTML = html || `<div class="grid"><div class="empty"><b>Nothing here</b>No ${S.T === 'bar' ? 'bars' : 'restaurants'} yet.</div></div>`;
    return;
  }

  if (S.view === 'been'){
    buildFilters(visits); after();
    const list = visits.filter(v => passes(v, feelOf(v)) && hit(v.name, v.cuisine, v.area, v.notes, v.tags || [], v.with || [], typeOf(v) === 'bar' ? 'bar' : '', (v.dishes || []).map(d => d.t)));
    const sc = v => { const p = S.places.get(norm(v.name)); return p && p.score != null ? p.score : -1; };
    list.sort((a, b) => s === 'az' ? a.name.localeCompare(b.name) : s === 'score' ? sc(b) - sc(a) || (b.date || '').localeCompare(a.date || '') : (b.date || '').localeCompare(a.date || '') || b.at - a.at);
    if (!list.length){ B.innerHTML = `<div class="grid"><div class="empty">${visits.length ? '<b>Nothing matches</b>Try a different search or filter.' : (S.T === 'bar' ? '<b>No bars yet</b>Add the first bar you want to remember.' : '<b>Set the table</b>Add your first spot. A photo of the food or drink is the best part.')}</div></div>`; return; }
    B.innerHTML = '<div class="grid">' + list.map(x => { const p = S.places.get(norm(x.name));
      return `<button class="card" data-open="${esc(x.id)}">${shot(x, x.id === S.justAdded && Date.now() < S.devUntil ? 'dev' : '')}
        <span class="ct"><span class="nm">${esc(x.name)}</span>${p && p.score != null ? scoreText(p) : ''}</span>
        <span class="cm" style="display:block">${typeOf(x) === 'bar' ? '<span class="kind">Bar</span> · ' : ''}${[x.cuisine, fmtDate(x.date)].filter(Boolean).map(esc).join(' · ')}${x.again ? ' · <span class="back">go back</span>' : ''}</span></button>`; }).join('') + '</div>';
    return;
  }

  buildFilters(wants); after();
  const list = wants.filter(w => passes(w, '') && hit(w.name, w.cuisine, w.area, w.notes, w.tags || [], typeOf(w) === 'bar' ? 'bar' : ''));
  list.sort((a, b) => s === 'az' ? a.name.localeCompare(b.name) : s === 'top' ? (b.must ? 1 : 0) - (a.must ? 1 : 0) || b.at - a.at : b.at - a.at);
  let html = `<div class="menu"><h2>Hungry for</h2><p class="sub">Places to try. Tick one off when you’ve been and it lands on your table.</p>`;
  if (!list.length) html += `<p class="sub" style="margin-top:30px">${wants.length ? 'Nothing matches. Try a different search or filter.' : 'Nothing here yet. Add places friends rave about so you don’t forget them.'}</p>`;
  html += list.map(x => `<div class="wl"><button class="cb" data-a="went" data-id="${esc(x.id)}" aria-label="I went to ${esc(x.name)}"></button>
    <div><div class="nm">${esc(x.name)}${x.must ? '<span class="must">must go</span>' : ''}</div><div class="ms">${typeOf(x) === 'bar' ? '<span class="kind">Bar</span> · ' : ''}${[x.cuisine, x.area, $$(x.price)].filter(Boolean).map(esc).join(' · ')}</div>
    ${x.notes ? `<p>${esc(x.notes)}</p>` : ''}${(x.tags || []).length ? '<div class="tg">' + x.tags.map(t => `<span>${esc(t)}</span>`).join('') + '</div>' : ''}</div>
    <div class="la"><button data-a="edit" data-id="${esc(x.id)}">Edit</button><button data-a="del" data-id="${esc(x.id)}">Remove</button></div></div>`).join('');
  B.innerHTML = html + '</div>';
}
export function setView(v){
  S.view = v; S.F = { cuisine:'', area:'', price:'', tag:'', feel:'' }; S.lastFiltersHTML = '';
  document.querySelectorAll('.tab').forEach(t => t.setAttribute('aria-selected', t.dataset.v === v));
  $('#sort').innerHTML = SORTS[v].map(([k, l]) => `<option value="${k}">${l}</option>`).join('');
  $('#sort').hidden = v === 'rank';
  $('#addBtn').textContent = v === 'want' ? 'Add a place' : 'Add a spot';
  render();
}

export function render(){ renderBoard(); enhanceSelects(); }
