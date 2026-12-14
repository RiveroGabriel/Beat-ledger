import { clearToken, disableAutoSelect, promptSilentSignIn, readToken } from './auth.js';
import {
  ApiError,
  createSample as apiCreateSample,
  deleteSample as apiDeleteSample,
  errorMessage,
  listSamples as apiListSamples,
  updateSample as apiUpdateSample,
} from './api.js';
import { demoSeedSamples } from './samples-model.js';
import { getState, setState } from './state.js';
import { toast } from './toasts.js';

const SAMPLES_KEY = 'prodgived-vault.samples.v1';

function readLocal() {
  let raw = null;
  try {
    raw = localStorage.getItem(SAMPLES_KEY);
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
      console.debug('Datos locales de samples corruptos, se restaura el demo.', error);
    }
  }
  const seed = demoSeedSamples();
  writeLocal(seed);
  return seed;
}

function writeLocal(samples) {
  try {
    localStorage.setItem(SAMPLES_KEY, JSON.stringify(samples));
  } catch (error) {
    console.warn('No se pudo guardar en el almacenamiento local.', error);
  }
}

export function enterDemo() {
  setState({ samples: readLocal() });
}

export function reload() {
  const connection = getState().connection;
  if (connection === 'demo') {
    setState({ samples: readLocal() });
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
  setState({ loadingSamples: true });
  return apiListSamples(readToken())
    .then((samples) => {
      setState({ samples: Array.isArray(samples) ? samples : [], loadingSamples: false });
    })
    .catch((error) => {
      setState({ loadingSamples: false });
      handleApiError(error, 'No se pudieron cargar los samples desde Google Sheets.');
    });
}

function handleApiError(error, fallback) {
  if (error instanceof ApiError && error.status === 401) {
    clearToken();
    disableAutoSelect();
    setState({ connection: 'login-required', samples: [] });
    promptSilentSignIn();
    toast('Tu sesión expiró. Volvé a iniciar sesión.', 'error');
    return false;
  }
  toast(errorMessage(error, fallback), 'error');
  return false;
}

function isOnlyEstado(changes) {
  const keys = Object.keys(changes);
  return keys.length === 1 && keys[0] === 'estado';
}

export function createSample(sample) {
  if (getState().connection === 'demo') {
    setState((state) => ({ samples: [sample, ...state.samples] }));
    writeLocal(getState().samples);
    toast('Sample guardado');
    return Promise.resolve(true);
  }
  return apiCreateSample(readToken(), sample)
    .then((created) => {
      setState((state) => ({ samples: [created, ...state.samples] }));
      toast('Sample guardado');
      return true;
    })
    .catch((error) => handleApiError(error, 'No se pudo guardar el sample en Google Sheets.'));
}

export function updateSample(id, changes) {
  const current = getState().samples.find((sample) => sample.id === id);
  if (!current) {
    toast('El sample que querés editar ya no existe en la lista.', 'error');
    return Promise.resolve(false);
  }
  const merged = { ...current, ...changes, id };
  if (getState().connection === 'demo') {
    setState((state) => ({ samples: state.samples.map((s) => (s.id === id ? merged : s)) }));
    writeLocal(getState().samples);
    toast(isOnlyEstado(changes) ? 'Estado actualizado' : 'Sample actualizado');
    return Promise.resolve(true);
  }
  return apiUpdateSample(readToken(), id, merged)
    .then((updated) => {
      setState((state) => ({ samples: state.samples.map((s) => (s.id === id ? updated : s)) }));
      toast(isOnlyEstado(changes) ? 'Estado actualizado' : 'Sample actualizado');
      return true;
    })
    .catch((error) => handleApiError(error, 'No se pudo actualizar el sample en Google Sheets.'));
}

export function removeSample(id) {
  if (getState().connection === 'demo') {
    setState((state) => ({ samples: state.samples.filter((sample) => sample.id !== id) }));
    writeLocal(getState().samples);
    toast('Sample eliminado');
    return Promise.resolve(true);
  }
  return apiDeleteSample(readToken(), id)
    .then(() => {
      setState((state) => ({ samples: state.samples.filter((sample) => sample.id !== id) }));
      toast('Sample eliminado');
      return true;
    })
    .catch((error) => handleApiError(error, 'No se pudo eliminar el sample en Google Sheets.'));
}
