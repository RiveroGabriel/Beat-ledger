import { clearToken, disableAutoSelect, promptSilentSignIn, readToken } from './auth.js';
import {
  ApiError,
  createBeat as apiCreateBeat,
  deleteBeat as apiDeleteBeat,
  errorMessage,
  listBeats as apiListBeats,
  updateBeat as apiUpdateBeat,
} from './api.js';
import { demoSeedBeats } from './model.js';
import { getState, setState } from './state.js';
import { toast } from './toasts.js';

const BEATS_KEY = 'prodgived-vault.beats.v1';

function readLocal() {
  let raw = null;
  try {
    raw = localStorage.getItem(BEATS_KEY);
  } catch (error) {
    console.warn('No se pudo leer el almacenamiento local.', error);
  }
  if (raw !== null) {
    try {
      const parsed = JSON.parse(raw);
      if (
        Array.isArray(parsed) &&
        parsed.every((item) => item && typeof item.id === 'string' && item.id !== '')
      ) {
        return parsed;
      }
    } catch (error) {
      console.debug('Datos locales corruptos, se restaura el catálogo demo.', error);
    }
  }
  const seed = demoSeedBeats();
  writeLocal(seed);
  return seed;
}

function writeLocal(beats) {
  try {
    localStorage.setItem(BEATS_KEY, JSON.stringify(beats));
  } catch (error) {
    console.warn('No se pudo guardar en el almacenamiento local.', error);
  }
}

export function isDemo() {
  return getState().connection === 'demo';
}

export function init(config) {
  if (!config || !config.configured) {
    setState({ connection: 'demo', beats: readLocal() });
    return Promise.resolve();
  }
  if (!readToken()) {
    setState({ connection: 'login-required' });
    promptSilentSignIn();
    return Promise.resolve();
  }
  return loadRemote();
}

export function reload() {
  if (isDemo()) {
    setState({ beats: readLocal() });
    toast('Datos locales recargados.', 'info');
    return Promise.resolve();
  }
  if (!readToken()) {
    setState({ connection: 'login-required' });
    return Promise.resolve();
  }
  return loadRemote();
}

export function loadRemote() {
  setState({ loading: true, connection: 'connecting' });
  return apiListBeats(readToken())
    .then((beats) => {
      setState({
        beats: Array.isArray(beats) ? beats : [],
        connection: 'connected',
        loading: false,
      });
    })
    .catch((error) => {
      setState({ loading: false });
      handleApiError(error, 'No se pudieron cargar los beats desde Google Sheets.', true);
    });
}

function handleApiError(error, fallback, isLoad) {
  if (error instanceof ApiError && error.status === 401) {
    clearToken();
    disableAutoSelect();
    setState({ connection: 'login-required' });
    promptSilentSignIn();
    toast('Tu sesión expiró. Volvé a iniciar sesión.', 'error');
    return false;
  }
  if (isLoad) {
    setState({ connection: 'error' });
  }
  toast(errorMessage(error, fallback), 'error');
  return false;
}

function isOnlyEstado(changes) {
  const keys = Object.keys(changes);
  return keys.length === 1 && keys[0] === 'estado';
}

export function createBeat(beat) {
  if (isDemo()) {
    setState((state) => ({ beats: [beat, ...state.beats] }));
    writeLocal(getState().beats);
    toast('Beat guardado');
    return Promise.resolve(true);
  }
  return apiCreateBeat(readToken(), beat)
    .then((created) => {
      setState((state) => ({ beats: [created, ...state.beats] }));
      toast('Beat guardado');
      return true;
    })
    .catch((error) => handleApiError(error, 'No se pudo guardar el beat en Google Sheets.', false));
}

export function updateBeat(id, changes) {
  const current = getState().beats.find((beat) => beat.id === id);
  if (!current) {
    toast('El beat que querés editar ya no existe en la lista.', 'error');
    return Promise.resolve(false);
  }
  const merged = { ...current, ...changes, id };
  if (isDemo()) {
    setState((state) => ({ beats: state.beats.map((beat) => (beat.id === id ? merged : beat)) }));
    writeLocal(getState().beats);
    toast(isOnlyEstado(changes) ? 'Estado actualizado' : 'Beat actualizado');
    return Promise.resolve(true);
  }
  return apiUpdateBeat(readToken(), id, merged)
    .then((updated) => {
      setState((state) => ({
        beats: state.beats.map((beat) => (beat.id === id ? updated : beat)),
      }));
      toast(isOnlyEstado(changes) ? 'Estado actualizado' : 'Beat actualizado');
      return true;
    })
    .catch((error) =>
      handleApiError(error, 'No se pudo actualizar el beat en Google Sheets.', false),
    );
}

export function removeBeat(id) {
  if (isDemo()) {
    setState((state) => ({ beats: state.beats.filter((beat) => beat.id !== id) }));
    writeLocal(getState().beats);
    toast('Beat eliminado');
    return Promise.resolve(true);
  }
  return apiDeleteBeat(readToken(), id)
    .then(() => {
      setState((state) => ({ beats: state.beats.filter((beat) => beat.id !== id) }));
      toast('Beat eliminado');
      return true;
    })
    .catch((error) =>
      handleApiError(error, 'No se pudo eliminar el beat en Google Sheets.', false),
    );
}

export function signOut() {
  clearToken();
  disableAutoSelect();
  setState({ connection: 'login-required', beats: [] });
  return Promise.resolve();
}
