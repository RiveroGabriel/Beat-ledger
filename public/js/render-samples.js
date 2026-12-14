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

function cardHtml(sample) {
  return `<article class="beat-card">
    <header class="beat-card-head">
      <div class="beat-card-titles">
        <div class="beat-name">${esc(sample.nombre)}</div>
        ${sample.origen !== '' ? `<div class="beat-work">${esc(sample.origen)}</div>` : ''}
      </div>
      ${estadoSelectHtml(sample)}
    </header>
    <div class="beat-card-meta">
      ${tipoBadgeHtml(sample)}
      ${sample.bpm !== null ? `<span class="pill mono">${esc(sample.bpm)} BPM</span>` : ''}
      ${sample.key !== '' ? `<span class="pill mono">${esc(sample.key)}</span>` : ''}
      ${sample.fecha !== '' ? `<span class="pill mono">${esc(sample.fecha)}</span>` : ''}
    </div>
    ${sample.notas !== '' ? `<div class="beat-card-notas">${esc(sample.notas)}</div>` : ''}
    <footer class="beat-card-foot">
      ${linksHtml(sample)}
      ${actionsHtml(sample)}
    </footer>
  </article>`;
}

function skeletonHtml() {
  return '<tr class="skeleton-tr"><td colspan="7"><div class="skeleton-bar"></div></td></tr>'.repeat(
    4,
  );
}

export function renderSampleTable(state) {
  const shell = $('sample-shell');
  shell.classList.toggle('is-loading', state.loadingSamples);
  const samples = filterSamples(state.samples, state.sampleFilters);

  if (state.loadingSamples && state.samples.length === 0) {
    $('sample-tbody').innerHTML = skeletonHtml();
    $('sample-cards-wrap').innerHTML = '';
    $('sample-empty').hidden = true;
    $('sample-table-wrap').hidden = false;
    return;
  }

  const empty = samples.length === 0;
  $('sample-empty').hidden = !empty;
  $('sample-table-wrap').hidden = empty;
  $('sample-cards-wrap').hidden = empty;
  $('sample-tbody').innerHTML = empty ? '' : samples.map(rowHtml).join('');
  $('sample-cards-wrap').innerHTML = empty ? '' : samples.map(cardHtml).join('');
}
