import { ESTADOS, computeStats, estadoSlug, filterBeats } from './model.js';
import { tipoSlug } from './samples-model.js';
import { icon } from './icons.js';
import { esc, isSafeLink } from './utils.js';

const $ = (id) => document.getElementById(id);

let lastSection = null;

export const CONNECTION_LABELS = {
  demo: 'Modo Local / Demo',
  connecting: 'Conectando...',
  connected: 'Conectado a Google Sheets',
  error: 'Error de conexión',
  'login-required': 'Iniciá sesión',
};

export function renderConnection(state) {
  const chip = $('conn-chip');
  chip.className = `conn conn-${state.connection}`;
  $('conn-text').textContent = CONNECTION_LABELS[state.connection] ?? 'Iniciá sesión';
  $('demo-banner').hidden = state.connection !== 'demo';
  $('login').hidden = state.connection !== 'login-required';
  $('app').hidden = state.connection === 'login-required';
}

export function renderSection(state) {
  const isBeats = state.section === 'beats';
  $('view-beats').hidden = !isBeats;
  $('view-samples').hidden = isBeats;
  $('section-title').textContent = isBeats ? 'Beats' : 'Samples';
  $('btn-new-label').textContent = isBeats ? 'Nuevo Beat' : 'Nuevo Sample';
  $('btn-new').title = isBeats ? 'Crear un beat nuevo' : 'Crear un sample nuevo';
  $('nav-count-beats').textContent = String(state.beats.length);
  $('nav-count-samples').textContent = String(state.samples.length);
  document.querySelectorAll('.nav-item').forEach((item) => {
    item.classList.toggle('active', item.dataset.section === state.section);
  });
  document.querySelectorAll('.vt-btn').forEach((btn) => {
    const activeView = btn.dataset.section === 'beats' ? state.beatsView : state.samplesView;
    btn.classList.toggle('active', btn.dataset.view === activeView);
  });
  if (lastSection !== state.section) {
    lastSection = state.section;
    $('search-input').value = isBeats ? state.filters.search : state.sampleFilters.search;
  }
}

export function renderStats(state) {
  const stats = computeStats(state.beats);
  $('stat-total').textContent = stats.total;
  $('stat-publicados').textContent = stats.publicados;
  $('stat-pendientes').textContent = stats.pendientes;
  $('stat-sample').textContent = stats.conSample;
}

function applyOrden(list, orden) {
  if (orden === 'antiguos') {
    return [...list].sort((a, b) => (a.fecha || '').localeCompare(b.fecha || ''));
  }
  if (orden === 'az') {
    return [...list].sort((a, b) =>
      a.nombre_final.localeCompare(b.nombre_final, 'es', { sensitivity: 'base' }),
    );
  }
  return [...list].sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''));
}

function estadoOptions(selected) {
  return ESTADOS.map(
    (estado) =>
      `<option value="${esc(estado)}"${estado === selected ? ' selected' : ''}>${esc(estado)}</option>`,
  ).join('');
}

function canalBadgeHtml(beat) {
  return `<span class="badge canal-${beat.canal === 'Español' ? 'es' : 'pg'}">${esc(beat.canal)}</span>`;
}

function sampleBadgeHtml(beat) {
  return `<span class="badge sample-${beat.tiene_sample.toLowerCase()}">${esc(beat.tiene_sample)}</span>`;
}

function estadoSelectHtml(beat) {
  return (
    `<select data-estado-select data-id="${esc(beat.id)}" class="estado-select estado-${estadoSlug(beat.estado)}"` +
    ` aria-label="Estado de ${esc(beat.nombre_final)}">${estadoOptions(beat.estado)}</select>`
  );
}

function linksHtml(beat) {
  const items = [
    { url: beat.link_youtube, cls: 'link-yt', title: 'Ver en YouTube', ic: 'youtube', size: 16 },
    { url: beat.link_beatstars, cls: 'link-bs', title: 'Ver en BeatStars', ic: 'star', size: 15 },
    {
      url: beat.link_archivos,
      cls: 'link-files',
      title: 'Abrir archivos / stems',
      ic: 'folder',
      size: 15,
    },
  ];
  return `<div class="links">${items
    .map((item) => {
      if (!isSafeLink(item.url)) {
        return `<span class="link-icon ${item.cls}" title="Sin link cargado">${icon(item.ic, item.size)}</span>`;
      }
      return (
        `<a class="link-icon ${item.cls}" href="${esc(item.url.trim())}" target="_blank"` +
        ` rel="noopener noreferrer" title="${esc(item.title)}">${icon(item.ic, item.size)}</a>`
      );
    })
    .join('')}</div>`;
}

function actionsHtml(beat) {
  const id = esc(beat.id);
  return `<div class="actions">
    <button type="button" class="icon-btn" data-action="view" data-id="${id}" title="Ver detalle" aria-label="Ver detalle">${icon('eye', 15)}</button>
    <button type="button" class="icon-btn" data-action="edit" data-id="${id}" title="Editar" aria-label="Editar">${icon('pencil', 15)}</button>
    <button type="button" class="icon-btn" data-action="copy" data-id="${id}" title="Copiar título de YouTube" aria-label="Copiar título de YouTube">${icon('copy', 15)}</button>
    <button type="button" class="icon-btn danger" data-action="delete" data-id="${id}" title="Eliminar" aria-label="Eliminar">${icon('trash', 15)}</button>
  </div>`;
}

function rowHtml(beat) {
  return `<tr>
    <td class="col-beat">
      <div class="beat-name">${esc(beat.nombre_final)}</div>
      ${beat.nombre_trabajo !== '' ? `<div class="beat-work">${esc(beat.nombre_trabajo)}</div>` : ''}
      ${canalBadgeHtml(beat)}
    </td>
    <td><span class="estilo">${esc(beat.estilo)}</span></td>
    <td class="cell-mono">
      <div>${beat.bpm === null ? '—' : esc(beat.bpm)} <span class="unit">BPM</span></div>
      <div class="dim">${esc(beat.key === '' ? '—' : beat.key)}</div>
    </td>
    <td>${estadoSelectHtml(beat)}</td>
    <td>${sampleBadgeHtml(beat)}</td>
    <td class="cell-mono cell-date">${esc(beat.fecha === '' ? '—' : beat.fecha)}</td>
    <td>${linksHtml(beat)}</td>
    <td>${actionsHtml(beat)}</td>
  </tr>`;
}

function beatCardHtml(beat) {
  const bannerClass = `banner-${tipoSlug(beat.estilo)}`;
  return `<article class="beatcard">
    <div class="beatcard-banner ${bannerClass}">
      <span class="banner-bpm mono">${beat.bpm === null ? '—' : esc(beat.bpm)}<small>BPM</small></span>
      <span class="banner-key mono">${esc(beat.key === '' ? '—' : beat.key)}</span>
    </div>
    <div class="beatcard-body">
      <div class="beatcard-head">
        <h3 class="beatcard-title">${esc(beat.nombre_final)}</h3>
        ${estadoSelectHtml(beat)}
      </div>
      ${beat.nombre_trabajo !== '' ? `<p class="beatcard-sub mono">${esc(beat.nombre_trabajo)}</p>` : ''}
      <div class="beatcard-tags">
        ${canalBadgeHtml(beat)}
        <span class="pill pill-estilo">${esc(beat.estilo)}</span>
        ${sampleBadgeHtml(beat)}
      </div>
      <div class="beatcard-meta mono">
        ${icon('clock', 12)}
        <span>${esc(beat.fecha === '' ? '—' : beat.fecha)}</span>
      </div>
    </div>
    <footer class="beatcard-foot">
      ${linksHtml(beat)}
      ${actionsHtml(beat)}
    </footer>
  </article>`;
}

function skeletonRows() {
  return '<tr class="skeleton-tr"><td colspan="8"><div class="skeleton-bar"></div></td></tr>'.repeat(
    4,
  );
}

function skeletonCards() {
  const card =
    '<article class="beatcard skeleton-card">' +
    '<div class="sk sk-banner"></div>' +
    '<div class="sk sk-line" style="width: 68%"></div>' +
    '<div class="sk sk-line" style="width: 42%"></div>' +
    '<div class="sk sk-line" style="width: 88%"></div>' +
    '</article>';
  return card.repeat(8);
}

export function renderTable(state) {
  const shell = $('table-shell');
  shell.classList.toggle('is-loading', state.loading);
  const beats = applyOrden(filterBeats(state.beats, state.filters), state.filters.orden);
  const showGrid = state.beatsView === 'grid';
  const loadingFirst = state.loading && state.beats.length === 0;
  const empty = !loadingFirst && beats.length === 0;

  $('table-empty').hidden = !empty;
  if (loadingFirst) {
    $('tbody').innerHTML = skeletonRows();
    $('cards-wrap').innerHTML = skeletonCards();
  } else if (empty) {
    $('tbody').innerHTML = '';
    $('cards-wrap').innerHTML = '';
  } else {
    $('tbody').innerHTML = beats.map(rowHtml).join('');
    $('cards-wrap').innerHTML = beats.map(beatCardHtml).join('');
  }
  $('table-wrap').hidden = showGrid || empty;
  $('cards-wrap').hidden = !showGrid || empty;
}
