import { S } from '../state.js';
import { $ } from '../lib/util.js';

let lastDeleted = null, toastTimer, pendingAssetDel = null;

export function toast(msg, restore){
  if (pendingAssetDel) flushAsset();
  lastDeleted = restore || null; $('#toastMsg').textContent = msg; $('#undo').hidden = !restore;
  $('#toast').classList.add('on'); clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('#toast').classList.remove('on'); flushAsset(); lastDeleted = null; }, 6000);
}
function flushAsset(){ if (pendingAssetDel && S.assets) S.assets.delete(pendingAssetDel).catch(() => {}); pendingAssetDel = null; }
$('#undo').addEventListener('click', async () => {
  pendingAssetDel = null; clearTimeout(toastTimer); $('#toast').classList.remove('on');
  if (lastDeleted && S.store){ const r = lastDeleted; lastDeleted = null; try { await S.store.save(r); } catch {} }
});

// Delete a photo once the undo window has passed.
export const queueAssetDelete = id => { pendingAssetDel = id; };
