let state = {
  booted: false,
  connection: 'demo',
  section: 'beats',
  loading: false,
  loadingSamples: false,
  beats: [],
  samples: [],
  filters: { search: '', canal: '', estilo: '', estado: '', sample: '' },
  sampleFilters: { search: '', tipo: '', estado: '' },
  config: null,
};

const listeners = new Set();

export function getState() {
  return state;
}

export function setState(patch) {
  const changes = typeof patch === 'function' ? patch(state) : patch;
  state = { ...state, ...changes };
  for (const listener of listeners) {
    listener(state);
  }
}

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
