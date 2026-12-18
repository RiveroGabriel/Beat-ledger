import * as api from './api.js';
import * as auth from './auth.js';
import * as beats from './beats.js';
import * as samples from './samples.js';
import {
  bindDialogs,
  closeConfirm,
  closeSettings,
  isConfirmOpen,
  isSettingsOpen,
  openConfirm,
  openSettings,
} from './dialogs.js';
import { showLogin } from './login.js';
import { bindBeatForm, closeBeatForm, isBeatFormOpen, openBeatForm } from './modal.js';
import {
  bindSampleForm,
  closeSampleForm,
  isSampleFormOpen,
  openSampleForm,
} from './sample-modal.js';
import { hasActiveFilters, youtubeTitle } from './model.js';
import { hasActiveSampleFilters } from './samples-model.js';
import { renderConnection, renderSection, renderStats, renderTable } from './render.js';
import { renderSampleStats, renderSampleTable } from './render-samples.js';
import { getState, setState, subscribe } from './state.js';
import { toast } from './toasts.js';
import { copyToClipboard } from './utils.js';

const $ = (id) => document.getElementById(id);

let loginRendered = false;

function onStateChange(state) {
  renderConnection(state);
  renderSection(state);
  if (state.connection === 'login-required' && !loginRendered) {
    loginRendered = true;
    showLogin(state.config, onCredential);
  } else if (state.connection !== 'login-required') {
    loginRendered = false;
  }
  const searchValue = state.section === 'beats' ? state.filters.search : state.sampleFilters.search;
  $('btn-clear-search').hidden = searchValue === '';
  if (state.section === 'beats') {
    renderStats(state);
    renderTable(state);
    $('btn-clear-filters').hidden = !hasActiveFilters(state.filters);
  } else {
    renderSampleStats(state);
    renderSampleTable(state);
    $('btn-clear-sample-filters').hidden = !hasActiveSampleFilters(state.sampleFilters);
  }
}

function onCredential(credential) {
  auth.storeToken(credential);
  void beats.loadRemote();
  void samples.loadRemote();
}

function findBeat(id) {
  return getState().beats.find((beat) => beat.id === id) ?? null;
}

function findSample(id) {
  return getState().samples.find((sample) => sample.id === id) ?? null;
}

function openForm(mode, beat) {
  openBeatForm({
    mode,
    beat,
    onSave: (built) => {
      if (mode === 'edit' && beat) {
        return beats.updateBeat(beat.id, built);
      }
      return beats.createBeat(built);
    },
  });
}

function openSampleFormFor(mode, sample) {
  openSampleForm({
    mode,
    sample,
    onSave: (built) => {
      if (mode === 'edit' && sample) {
        return samples.updateSample(sample.id, built);
      }
      return samples.createSample(built);
    },
  });
}

async function copyTitle(beat) {
  const ok = await copyToClipboard(youtubeTitle(beat));
  toast(
    ok ? 'Título de YouTube copiado' : 'No se pudo copiar el título.',
    ok ? 'success' : 'error',
  );
}

function setFilter(key, value) {
  setState((state) => ({ filters: { ...state.filters, [key]: value } }));
}

function setSampleFilter(key, value) {
  setState((state) => ({ sampleFilters: { ...state.sampleFilters, [key]: value } }));
}

function onRowAction(event) {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const beat = findBeat(button.dataset.id);
  if (!beat) return;
  switch (button.dataset.action) {
    case 'view':
      openForm('view', beat);
      break;
    case 'edit':
      openForm('edit', beat);
      break;
    case 'copy':
      void copyTitle(beat);
      break;
    case 'delete':
      openConfirm({
        name: beat.nombre_final,
        onConfirm: () => void beats.removeBeat(beat.id),
      });
      break;
  }
}

function onSampleRowAction(event) {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const sample = findSample(button.dataset.id);
  if (!sample) return;
  switch (button.dataset.action) {
    case 'view':
      openSampleFormFor('view', sample);
      break;
    case 'edit':
      openSampleFormFor('edit', sample);
      break;
    case 'delete':
      openConfirm({
        name: sample.nombre,
        onConfirm: () => void samples.removeSample(sample.id),
      });
      break;
  }
}

function onEstadoChange(event) {
  const select = event.target.closest('[data-estado-select]');
  if (!select) return;
  const beat = findBeat(select.dataset.id);
  if (!beat) return;
  const estado = select.value;
  select.value = beat.estado;
  if (estado !== beat.estado) {
    void beats.updateBeat(beat.id, { estado });
  }
}

function onSampleEstadoChange(event) {
  const select = event.target.closest('[data-estado-sample-select]');
  if (!select) return;
  const sample = findSample(select.dataset.id);
  if (!sample) return;
  const estado = select.value;
  select.value = sample.estado;
  if (estado !== sample.estado) {
    void samples.updateSample(sample.id, { estado });
  }
}

function setSection(section) {
  if (section !== 'beats' && section !== 'samples') return;
  if (getState().section === section) return;
  setState({ section });
}

function bindNav() {
  document.querySelectorAll('.nav-item').forEach((item) => {
    item.addEventListener('click', () => setSection(item.dataset.section));
  });
}

function bindHeader() {
  $('btn-new').addEventListener('click', () => {
    if (getState().section === 'beats') {
      openForm('create', null);
    } else {
      openSampleFormFor('create', null);
    }
  });
  $('btn-reload').addEventListener('click', () => {
    if (getState().section === 'beats') {
      void beats.reload();
    } else {
      void samples.reload();
    }
  });
  $('btn-settings').addEventListener('click', () => openSettings(getState()));
}

function bindSearch() {
  $('search-input').addEventListener('input', (event) => {
    if (getState().section === 'beats') {
      setFilter('search', event.target.value);
    } else {
      setSampleFilter('search', event.target.value);
    }
  });
  $('btn-clear-search').addEventListener('click', () => {
    $('search-input').value = '';
    if (getState().section === 'beats') {
      setFilter('search', '');
    } else {
      setSampleFilter('search', '');
    }
  });
}

function bindFilters() {
  $('filter-canal').addEventListener('change', (event) => setFilter('canal', event.target.value));
  $('filter-estilo').addEventListener('change', (event) => setFilter('estilo', event.target.value));
  $('filter-estado').addEventListener('change', (event) => setFilter('estado', event.target.value));
  $('filter-sample').addEventListener('change', (event) => setFilter('sample', event.target.value));
  $('filter-orden').addEventListener('change', (event) => setFilter('orden', event.target.value));
  $('btn-clear-filters').addEventListener('click', () => {
    $('filter-canal').value = '';
    $('filter-estilo').value = '';
    $('filter-estado').value = '';
    $('filter-sample').value = '';
    $('filter-orden').value = '';
    setState({ filters: { search: '', canal: '', estilo: '', estado: '', sample: '', orden: '' } });
  });
}

function bindSampleFilters() {
  $('filter-tipo').addEventListener('change', (event) =>
    setSampleFilter('tipo', event.target.value),
  );
  $('filter-estado-sample').addEventListener('change', (event) =>
    setSampleFilter('estado', event.target.value),
  );
  $('filter-orden-sample').addEventListener('change', (event) =>
    setSampleFilter('orden', event.target.value),
  );
  $('btn-clear-sample-filters').addEventListener('click', () => {
    $('filter-tipo').value = '';
    $('filter-estado-sample').value = '';
    $('filter-orden-sample').value = '';
    setState({ sampleFilters: { search: '', tipo: '', estado: '', orden: '' } });
  });
}

function bindViewToggles() {
  $('btn-view-grid').addEventListener('click', () => setState({ beatsView: 'grid' }));
  $('btn-view-list').addEventListener('click', () => setState({ beatsView: 'list' }));
  $('btn-sample-view-grid').addEventListener('click', () => setState({ samplesView: 'grid' }));
  $('btn-sample-view-list').addEventListener('click', () => setState({ samplesView: 'list' }));
}

function bindTable() {
  $('tbody').addEventListener('click', onRowAction);
  $('cards-wrap').addEventListener('click', onRowAction);
  $('tbody').addEventListener('change', onEstadoChange);
  $('cards-wrap').addEventListener('change', onEstadoChange);
}

function bindSampleTable() {
  $('sample-tbody').addEventListener('click', onSampleRowAction);
  $('sample-cards-wrap').addEventListener('click', onSampleRowAction);
  $('sample-tbody').addEventListener('change', onSampleEstadoChange);
  $('sample-cards-wrap').addEventListener('change', onSampleEstadoChange);
}

function bindKeyboard() {
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (isBeatFormOpen()) closeBeatForm();
    if (isSampleFormOpen()) closeSampleForm();
    if (isConfirmOpen()) closeConfirm();
    if (isSettingsOpen()) closeSettings();
  });
}

function syncSamples() {
  const connection = getState().connection;
  if (connection === 'demo') {
    samples.enterDemo();
  } else if (connection === 'connected') {
    void samples.loadRemote();
  }
}

function bindAll() {
  bindNav();
  bindHeader();
  bindSearch();
  bindFilters();
  bindSampleFilters();
  bindViewToggles();
  bindTable();
  bindSampleTable();
  bindBeatForm();
  bindSampleForm();
  bindDialogs({
    onVerify: async () => {
      closeSettings();
      const config = await api.getConfig();
      setState({ config: config === null ? null : { ...config, backendAvailable: true } });
      await beats.reload();
      syncSamples();
    },
    onSignOut: async () => {
      closeSettings();
      await beats.signOut();
      setState({ samples: [] });
      toast('Sesión cerrada.', 'info');
    },
  });
  bindKeyboard();
}

async function boot() {
  bindAll();
  const config = await api.getConfig();
  setState({ config: config === null ? null : { ...config, backendAvailable: true } });
  await beats.init(config);
  setState({ booted: true });
  $('boot').hidden = true;
  syncSamples();
}

subscribe(onStateChange);
void boot();
