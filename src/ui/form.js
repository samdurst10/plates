import { S } from '../state.js';
import { $, esc, norm, today, uid, uniq } from '../lib/util.js';
import { BAR_KINDS, BAR_TAGS, CUISINES, FEELS, HOODS, PRESET_TAGS } from '../lib/constants.js';
import { bucketOf, hasScore, typeOf } from '../model.js';
import { photoSrc, placeholder, shrink } from '../photos.js';
import { setupAC } from './autocomplete.js';
import { render, setView } from './board.js';
import { closeDetail } from './detail.js';
import { startRank } from './rank.js';
import { toast } from './toast.js';

let editing = null, formKind = 'visit', fromWant = null, photo = null;
let fType = 'food', fFeel = '', fPrice = 0, fTags = [];

function drawType(){
  $('#fType').innerHTML = [['food','Restaurant'],['bar','Bar']].map(([k, l]) => `<button type="button" data-ty="${k}" aria-pressed="${fType === k}">${l}</button>`).join('');
  const bar = fType === 'bar';
  $('#cuLbl').innerHTML = (bar ? 'Kind of bar' : 'Cuisine') + ' <small>optional</small>';
  $('#fCuisine').placeholder = bar ? 'Cocktail bar' : 'Italian';
  $('#dishLbl').innerHTML = (bar ? 'What you drank' : 'What you got') + ' <small>optional · ★ marks a standout</small>';
  document.querySelectorAll('#fDishes input').forEach(i => i.placeholder = bar ? 'Negroni' : 'Cacio e pepe');
  $('#nmLbl').textContent = bar ? 'Bar' : 'Restaurant';
  $('#addDish').textContent = bar ? '+ Add a drink' : '+ Add a dish';
}
function drawSeg(){
  $('#fFeel').innerHTML = FEELS.map(([k, l]) => `<button type="button" data-f="${k}" aria-pressed="${fFeel === k}"><span class="dot ${k}"></span>${l}</button>`).join('');
  $('#fPrice').innerHTML = [1,2,3,4].map(n => `<button type="button" data-p="${n}" aria-pressed="${fPrice === n}">${'$'.repeat(n)}</button>`).join('');
  const all = uniq([...(fType === 'bar' ? BAR_TAGS : PRESET_TAGS), ...S.items.filter(x => typeOf(x) === fType).flatMap(x => x.tags || []), ...fTags]);
  $('#fTags').innerHTML = all.map(t => `<button type="button" data-t="${esc(t)}" aria-pressed="${fTags.includes(t)}">${esc(t)}</button>`).join('');
}
function drawPhoto(){
  const pv = $('#pv');
  if (photo){ pv.innerHTML = ''; const im = document.createElement('img'); im.src = photo.url; im.alt = ''; pv.appendChild(im); }
  else pv.innerHTML = placeholder({ name: $('#fName').value, cuisine: $('#fCuisine').value, type: fType });
  $('#dropT').textContent = photo ? 'Change photo' : 'Add a photo'; $('#rmPhoto').hidden = !photo;
}
function dishRow(d = { t: '', fav: false }){
  const r = document.createElement('div'); r.className = 'drow';
  r.innerHTML = `<input type="text" placeholder="${fType === 'bar' ? 'Negroni' : 'Cacio e pepe'}" aria-label="Dish"><button type="button" class="fv" aria-pressed="${!!d.fav}" aria-label="Standout dish">★</button><button type="button" class="rm" aria-label="Remove dish">×</button>`;
  r.querySelector('input').value = d.t; $('#fDishes').appendChild(r); return r;
}
export function openForm(kind, item = null, prefill = null){
  closeDetail(); formKind = kind; editing = item; fromWant = null; const src = item || prefill || {};
  $('#fTitle').textContent = kind === 'want' ? (item ? 'Edit place' : 'Add to your list') : (item ? 'Edit spot' : 'Add a spot');
  $('#visitFields').hidden = kind !== 'visit'; $('#wantFields').hidden = kind !== 'want';
  $('#photoField').hidden = kind !== 'visit' || (!S.assets && !S.isLocal);
  $('#notesLbl').innerHTML = kind === 'want' ? 'Why / who recommended it <small>optional</small>' : 'Notes <small>optional</small>';
  $('#fName').value = src.name || ''; $('#fCuisine').value = src.cuisine || ''; $('#fArea').value = src.area || '';
  $('#fNotes').value = item ? (item.notes || '') : (kind === 'want' ? (src.notes || '') : '');
  $('#fDate').value = (item && item.date) || today();
  fType = src.type === 'bar' ? 'bar' : (!item && !prefill && S.T === 'bar') ? 'bar' : 'food'; drawType();
  setScore(item && hasScore(item) ? item.score : null);
  fFeel = item ? (item.feel || '') : ''; fPrice = src.price || 0; fTags = [...(item ? item.tags || [] : src.tags || [])];
  $('#fWith').value = item ? (item.with || []).join(', ') : '';
  $('#newTag').value = ''; drawSeg();
  $('#fDishes').innerHTML = ''; ((item && item.dishes) || []).forEach(dishRow); if (kind === 'visit' && !$('#fDishes').children.length) dishRow();
  $('#fAgain').checked = !!(item && item.again); $('#fMust').checked = !!(item && item.must);
  photo = item && photoSrc(item) ? { url: photoSrc(item), id: item.photo, data: item.photoData } : null; drawPhoto();
  $('#fPhoto').value = ''; $('#fErr').textContent = ''; $('#ov').classList.add('on'); setTimeout(() => $('#fName').focus(), 30);
}
export function closeForm(){ if (photo && photo.file) URL.revokeObjectURL(photo.url); $('#ov').classList.remove('on'); editing = null; fromWant = null; photo = null; }
function pickFile(f){
  if (!f || !f.type.startsWith('image/')){ $('#fErr').textContent = 'That doesn’t look like an image.'; return; }
  if (photo && photo.file) URL.revokeObjectURL(photo.url);
  photo = { file: f, url: URL.createObjectURL(f) }; $('#fErr').textContent = ''; drawPhoto();
}
function addTag(){ const t = $('#newTag').value.trim().slice(0, 30); if (t && !fTags.includes(t)) fTags.push(t); $('#newTag').value = ''; drawSeg(); }

function setScore(n){
  const r = $('#fScoreR'), i = $('#fScore');
  if (n == null){ i.value = ''; r.value = 7; r.classList.add('unset'); }
  else { i.value = n.toFixed(1); r.value = n; r.classList.remove('unset'); }
}
function readScore(){
  const v = $('#fScore').value.trim(); if (v === '') return null;
  const n = Math.round(Math.min(10, Math.max(0, parseFloat(v))) * 10) / 10; return isFinite(n) ? n : null;
}
$('#fScoreR').addEventListener('input', e => { $('#fScore').value = (+e.target.value).toFixed(1); e.target.classList.remove('unset'); });
$('#fScore').addEventListener('input', e => { const n = readScore(); if (n != null){ $('#fScoreR').value = n; $('#fScoreR').classList.remove('unset'); } });
$('#fScore').addEventListener('blur', () => setScore(readScore()));
$('#clrScore').addEventListener('click', () => setScore(null));

$('#form').addEventListener('submit', async e => {
  e.preventDefault();
  const name = $('#fName').value.trim();
  if (!name){ $('#fErr').textContent = 'Add the restaurant name.'; $('#fName').focus(); return; }
  if (!S.store){ $('#fErr').textContent = 'Still loading — try again in a moment.'; return; }
  if ($('#newTag').value.trim()) addTag();
  const base = { kind: formKind, type: fType, name, cuisine: $('#fCuisine').value.trim(), area: $('#fArea').value.trim(), price: fPrice, tags: [...fTags], notes: $('#fNotes').value.trim(), at: editing ? editing.at : Date.now() };
  $('#saveBtn').disabled = true; $('#saveBtn').textContent = 'Saving…';
  let rankAfter = null;
  try {
    if (formKind === 'visit'){
      const scv = readScore();
      const it = { ...base, date: $('#fDate').value || today(), feel: fFeel || (scv != null ? bucketOf(scv) : ''), again: $('#fAgain').checked,
        with: uniq($('#fWith').value.split(',').map(s => s.trim())),
        dishes: [...$('#fDishes').children].map(r => ({ t: r.querySelector('input').value.trim(), fav: r.querySelector('.fv').getAttribute('aria-pressed') === 'true' })).filter(d => d.t) };
      if (scv != null) it.score = scv;
      const old = editing ? editing.photo : null;
      if (photo && photo.file){
        $('#saveBtn').textContent = 'Developing…';
        if (S.assets){ const { blob } = await shrink(photo.file, 1600, 0.85); const r = await S.assets.upload(blob, { type: 'image/jpeg' }); it.photo = r.id; }
        else { const { data } = await shrink(photo.file, 520, 0.72); it.photoData = data; }
      } else if (photo){ if (photo.id) it.photo = photo.id; if (photo.data) it.photoData = photo.data; }
      it.id = editing ? editing.id : uid();
      if (photo && photo.file){ S.justAdded = it.id; S.devUntil = Date.now() + 2500; }
      await S.store.save(it);
      if (S.assets && old && old !== it.photo) S.assets.delete(old).catch(() => {});
      const k = norm(name);
      const others = S.items.filter(v => v.kind === 'visit' && v.id !== it.id && norm(v.name) === k);
      const isLatest = others.every(v => (v.date || '') <= it.date);
      const fl = it.feel;
      if (scv == null && fl && isLatest && !others.some(hasScore) && !S.lists[fl].includes(k)){ rankAfter = [k, fl]; S.pending = { key: k, type: typeOf(it), name: it.name, cuisine: it.cuisine, area: it.area, latest: it, cover: photoSrc(it) ? it : null, visits: [it] }; }
    } else { await S.store.save({ ...base, must: $('#fMust').checked, id: editing ? editing.id : uid() }); }
    if (fromWant){ const w = fromWant; await S.store.remove(w.id); toast('Moved from your list onto the wall', w); }
    const k = formKind; closeForm();
    if (k === 'visit' && S.view === 'want') setView('been'); else render();
    if (rankAfter) setTimeout(() => startRank(...rankAfter), 250);
  } catch (err) {
    const c = err && err.code;
    $('#fErr').textContent = c === 'too_large' ? 'That photo is too big — try another.' : c === 'quota_exceeded' || c === 'quota_or_state' ? 'Storage is full — delete a few old entries or photos.' : 'Couldn’t save — check your connection and try again.';
  }
  $('#saveBtn').disabled = false; $('#saveBtn').textContent = 'Save';
});
$('#fType').addEventListener('click', e => { const b = e.target.closest('[data-ty]'); if (!b) return; fType = b.dataset.ty; drawType(); drawSeg(); if (!photo) drawPhoto(); });
$('#fFeel').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (!b) return; fFeel = fFeel === b.dataset.f ? '' : b.dataset.f; drawSeg(); });
$('#fPrice').addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (!b) return; const n = +b.dataset.p; fPrice = fPrice === n ? 0 : n; drawSeg(); });
$('#fTags').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; const t = b.dataset.t; fTags = fTags.includes(t) ? fTags.filter(x => x !== t) : [...fTags, t]; drawSeg(); });
$('#addTagBtn').addEventListener('click', addTag);
$('#newTag').addEventListener('keydown', e => { if (e.key === 'Enter'){ e.preventDefault(); addTag(); } });
$('#fPhoto').addEventListener('change', e => pickFile(e.target.files[0]));
$('#drop').addEventListener('dragover', e => { e.preventDefault(); $('#drop').classList.add('over'); });
$('#drop').addEventListener('dragleave', () => $('#drop').classList.remove('over'));
$('#drop').addEventListener('drop', e => { e.preventDefault(); $('#drop').classList.remove('over'); pickFile(e.dataTransfer.files[0]); });
$('#rmPhoto').addEventListener('click', () => { if (photo && photo.file) URL.revokeObjectURL(photo.url); photo = null; drawPhoto(); });
$('#fCuisine').addEventListener('input', () => { if (!photo) drawPhoto(); });
$('#cancel').addEventListener('click', closeForm);
$('#ov').addEventListener('click', e => { if (e.target.id === 'ov') closeForm(); });
$('#addDish').addEventListener('click', () => dishRow().querySelector('input').focus());
$('#fDishes').addEventListener('click', e => {
  const r = e.target.closest('.drow'); if (!r) return;
  if (e.target.closest('.rm')) r.remove();
  else if (e.target.closest('.fv')){ const b = e.target.closest('.fv'); b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); }
});
$('#fDishes').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input')){ e.preventDefault(); dishRow().querySelector('input').focus(); } });

export const setFromWant = it => { fromWant = it; };
export const formOpen = () => $('#ov').classList.contains('on');

const mine = (field, ty) => uniq(S.items.filter(x => (x.kind === 'visit' || x.kind === 'want') && (!ty || typeOf(x) === ty)).sort((a, b) => b.at - a.at).map(x => (x[field] || '').trim()));
setupAC($('#fCuisine'), () => fType === 'bar' ? BAR_KINDS : CUISINES);
setupAC($('#fArea'), () => uniq([...mine('area'), ...HOODS]));
$('#fName').removeAttribute('list');
