import { S } from './state.js';
import { $ } from './lib/util.js';

let onChange = () => {};

const LS = 'plates-v1';
const localStore = {
  load(){ try { return JSON.parse(localStorage.getItem(LS) || '[]'); } catch { return []; } },
  persist(){ try { localStorage.setItem(LS, JSON.stringify(S.items)); return true; } catch { return false; } },
  async save(it){ const i = S.items.findIndex(x => x.id === it.id); i >= 0 ? S.items[i] = it : S.items.push(it); if (!this.persist()) throw { code: 'quota_exceeded' }; onChange(); },
  async remove(id){ S.items = S.items.filter(x => x.id !== id); this.persist(); onChange(); }
};

// The only place that decides where data lives. A synced store replaces localStore here.
export async function initStorage(render){
  onChange = render;
  S.store = localStore; S.isLocal = true; S.items = localStore.load();
  $('#saveNote').textContent = 'Saving on this device only.';
  render();
}
