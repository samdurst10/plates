// State shared between modules. Anything used by only one module lives in that module.
export const S = {
  items: [],            // every saved record: visits, wants, and the legacy ranking record
  view: 'been',         // been | rank | want
  T: 'all',             // all | food | bar
  F: { cuisine: '', area: '', price: '', tag: '', feel: '' },
  store: null,          // { save(item), remove(id) }
  assets: null,         // photo storage { upload, delete, url }; null keeps photos inline
  isLocal: false,
  places: new Map(),    // derived from items by buildPlaces()
  lists: { love: [], ok: [], meh: [] },
  pending: null,        // place just saved, about to be ranked
  justAdded: null,
  devUntil: 0,
  lastFiltersHTML: '',
};
