import './styles/index.css';
import { S } from './state.js';
import { $ } from './lib/util.js';
import { initStorage } from './storage.js';
import { render, setView } from './ui/board.js';
import { closeDetail, openDetail } from './ui/detail.js';
import { closeForm, formOpen, openForm, setFromWant } from './ui/form.js';
import { closeRank, rankOpen, startRank } from './ui/rank.js';
import { queueAssetDelete, toast } from './ui/toast.js';
import './ui/theme.js';

async function act(a, id, key){
  if (a === 'close') return closeDetail();
  if (a === 'rank'){ const p = S.places.get(key); if (p) startRank(key, p.bucket || p.feel || ''); return; }
  const it = S.items.find(x => x.id === id); if (!it) return;
  if (a === 'edit') openForm(it.kind, it);
  else if (a === 'again') openForm('visit', null, { name: it.name, cuisine: it.cuisine, area: it.area, price: it.price, type: it.type });
  else if (a === 'went'){ openForm('visit', null, it); setFromWant(it); }
  else if (a === 'del' && S.store){
    closeDetail(); await S.store.remove(it.id); toast((it.kind === 'want' ? 'Removed ' : 'Took down ') + it.name, it);
    if (it.photo) queueAssetDelete(it.photo);
  }
}
$('#board').addEventListener('click', e => {
  const o = e.target.closest('[data-open]'); if (o){ const x = S.items.find(i => i.id === o.dataset.open); if (x) openDetail(x); return; }
  const op = e.target.closest('[data-open-place]'); if (op){ const p = S.places.get(op.dataset.openPlace); if (p) openDetail(p.cover || p.latest); return; }
  const b = e.target.closest('[data-a]'); if (b) act(b.dataset.a, b.dataset.id, b.dataset.key);
});
$('#det').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) act(b.dataset.a, b.dataset.id, b.dataset.key); });
$('#filters').addEventListener('change', e => { const s = e.target.closest('select'); if (!s) return; S.F[s.id.slice(2)] = s.value; render(); });
$('#filters').addEventListener('click', e => { if (e.target.id === 'clearF'){ S.F = { cuisine:'', area:'', price:'', tag:'', feel:'' }; render(); } });
$('#addBtn').addEventListener('click', () => openForm(S.view === 'want' ? 'want' : 'visit'));
document.querySelectorAll('.tab').forEach(t => t.addEventListener('click', () => setView(t.dataset.v)));
$('#q').addEventListener('input', render);
$('#fbtn').addEventListener('click', () => { const f = $('#filters'), o = f.hidden; f.hidden = !o; $('#fbtn').setAttribute('aria-expanded', o); });
$('#sort').addEventListener('change', render);
$('#types').addEventListener('click', e => { const b = e.target.closest('[data-ty]'); if (!b) return; S.T = b.dataset.ty; document.querySelectorAll('#types button').forEach(x => x.setAttribute('aria-pressed', x === b)); S.lastFiltersHTML = ''; render(); });
$('#dov').addEventListener('click', e => { if (e.target.id === 'dov') closeDetail(); });
$('#cov').addEventListener('click', e => { if (e.target.id === 'cov') closeRank(); });
document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (rankOpen()) closeRank(); else if (formOpen()) closeForm(); else closeDetail(); });

setView('been');
initStorage(render);
