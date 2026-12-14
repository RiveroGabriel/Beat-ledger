import { estadoSlug } from './model.js';
import {
  ESTADOS_SAMPLE,
  TIPOS_SAMPLE,
  computeSampleStats,
  filterSamples,
  tipoSlug,
} from './samples-model.js';
import { icon } from './icons.js';
import { esc, isSafeLink } from './utils.js';

const $ = (id) => document.getElementById(id);

export function renderSampleStats(state) {
  const stats = computeSampleStats(state.samples);
  $('stat-samples-total').textContent = stats.total;
  $('stat-samples-en-uso').textContent = stats.enUso;
  $('stat-samples-favoritos').textContent = stats.favoritos;
  $('stat-samples-sin-usar').textContent = stats.sinUsar;
}

function applyOrden(list, orden) {
  if (orden === 'antiguos') {
    return [...list].sort((a, b) => (a.fecha || '').localeCompare(b.fecha || ''));
  }
  if (orden === 'az') {
    return [...list].sort((a, b) =>
      a.nombre.localeCompare(b.nombre, 'es', { sensitivity: 'base' }),
    );
  }
  return [...list].sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''));
}

function estadoOptions(selected) {
  return ESTADOS_SAMPLE.map(
    (estado) =>
      `<option value="${esc(estado)}"${estado === selected ? ' selected' : ''}>${esc(estado)}</option>`,
  ).join('');
}

function tipoBadgeHtml(sample) {
  return `<span class="badge tipo-${tipoSlug(sample.tipo)}">${esc(sample.tipo)}</span>`;
}

function estadoSelectHtml(sample) {
  return (
    `<select data-estado-sample-select data-id="${esc(sample.id)}" class="estado-select estado-${estadoSlug(sample.estado)}"` +
    ` aria-label="Estado de ${esc(sample.nombre)}">${estadoOptions(sample.estado)}</select>`
  );
}

function linksHtml(sample) {
  const items = [
    {
      url: sample.link,
      cls: 'link-src',
      title: 'Abrir el origen del sample',
      ic: 'link',
      size: 15,
    },
    {
      url: sample.link_archivos,
      cls: 'link-files',
      title: 'Abrir archivos del sample',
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

function actionsHtml(sample) {
  const id = esc(sample.id);
  return `<div class="actions">
    <button type="button" class="icon-btn" data-action="view" data-id="${id}" title="Ver detalle" aria-label="Ver detalle">${icon('eye', 15)}</button>
    <button type="button" class="icon-btn" data-action="edit" data-id="${id}" title="Editar" aria-label="Editar">${icon('pencil', 15)}</button>
    <button type="button" class="icon-btn danger" data-action="delete" data-id="${id}" title="Eliminar" aria-label="Eliminar">${icon('trash', 15)}</button>
  </div>`;
}

function rowHtml(sample) {
  return `<tr>
    <td class="col-sample">
      <div class="beat-name">${esc(sample.nombre)}</div>
      ${sample.origen !== '' ? `<div class="beat-work">${esc(sample.origen)}</div>` : ''}
    </td>
    <td>${tipoBadgeHtml(sample)}</td>
    <td class="cell-mono">
      <div>${sample.bpm === null ? '—' : esc(sample.bpm)} <span class="unit">BPM</span></div>
      <div class="dim">${esc(sample.key === '' ? '—' : sample.key)}</div>
    </td>
    <td>${estadoSelectHtml(sample)}</td>
    <td class="cell-mono cell-date">${esc(sample.fecha === '' ? '—' : sample.fecha)}</td>
    <td>${linksHtml(sample)}</td>
    <td>${actionsHtml(sample)}</td>
  </tr>`;
}

function sampleCardHtml(sample) {
  const bannerClass = `banner-${tipoSlug(sample.tipo)}`;
  return `<article class="beatcard">
    <div class="beatcard-banner ${bannerClass}">
      <span class="banner-bpm mono">${sample.bpm === null ? '—' : esc(sample.bpm)}<small>BPM</small></span>
      <span class="banner-key mono">${esc(sample.key === '' ? '—' : sample.key)}</span>
    </div>
    <div class="beatcard-body">
      <div class="beatcard-head">
        <h3 class="beatcard-title">${esc(sample.nombre)}</h3>
        ${estadoSelectHtml(sample)}
      </div>
      ${sample.origen !== '' ? `<p class="beatcard-sub mono">${esc(sample.origen)}</p>` : ''}
      <div class="beatcard-tags">
        ${tipoBadgeHtml(sample)}
        <span class="pill pill-estilo">${esc(sample.tipo)}</span>
      </div>
      <div class="beatcard-meta mono">
        ${icon('clock', 12)}
        <span>${esc(sample.fecha === '' ? '—' : sample.fecha)}</span>
      </div>
      ${sample.notas !== '' ? `<p class="beatcard-notas">${esc(sample.notas)}</p>` : ''}
    </div>
    <footer class="beatcard-foot">
      ${linksHtml(sample)}
      ${actionsHtml(sample)}
    </footer>
  </article>`;
}

function skeletonRows() {
  return '<tr class="skeleton-tr"><td colspan="7"><div class="skeleton-bar"></div></td></tr>'.repeat(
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

export function renderSampleTable(state) {
  const shell = $('sample-shell');
  shell.classList.toggle('is-loading', state.loadingSamples);
  const samples = applyOrden(
    filterSamples(state.samples, state.sampleFilters),
    state.sampleFilters.orden,
  );
  const showGrid = state.samplesView === 'grid';
  const loadingFirst = state.loadingSamples && state.samples.length === 0;
  const empty = !loadingFirst && samples.length === 0;

  $('sample-empty').hidden = !empty;
  if (loadingFirst) {
    $('sample-tbody').innerHTML = skeletonRows();
    $('sample-cards-wrap').innerHTML = skeletonCards();
  } else if (empty) {
    $('sample-tbody').innerHTML = '';
    $('sample-cards-wrap').innerHTML = '';
  } else {
    $('sample-tbody').innerHTML = samples.map(rowHtml).join('');
    $('sample-cards-wrap').innerHTML = samples.map(sampleCardHtml).join('');
  }
  $('sample-table-wrap').hidden = showGrid || empty;
  $('sample-cards-wrap').hidden = !showGrid || empty;
}
