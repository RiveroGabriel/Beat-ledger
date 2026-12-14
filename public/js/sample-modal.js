import { validateSample } from './samples-model.js';
import { toast } from './toasts.js';
import { todayIso } from './utils.js';

const $ = (id) => document.getElementById(id);

const SAMPLE_FORM_FIELDS = [
  'nombre',
  'tipo',
  'bpm',
  'key',
  'fecha',
  'estado',
  'origen',
  'link',
  'link_archivos',
  'notas',
];

let current = null;

export function bindSampleForm() {
  const form = $('sample-form');
  $('btn-sample-close').addEventListener('click', closeSampleForm);
  $('btn-sample-cancel').addEventListener('click', closeSampleForm);
  $('btn-sample-close-view').addEventListener('click', closeSampleForm);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    submit();
  });
  $('btn-sample-save').addEventListener('click', submit);
}

export function openSampleForm({ mode, sample, onSave }) {
  current = { mode, sample: sample ?? null, onSave };
  const isView = mode === 'view';
  const form = $('sample-form');
  form.reset();
  for (const field of SAMPLE_FORM_FIELDS) {
    form.elements[field].disabled = isView;
  }
  $('sample-modal-title').textContent =
    mode === 'create' ? 'Nuevo Sample' : isView ? 'Ver Sample' : 'Editar Sample';
  $('sample-modal-sub').textContent =
    mode === 'create' ? 'Cargá el nombre y guardá cuando quieras.' : (sample?.nombre ?? '');
  $('btn-sample-save').hidden = isView;
  $('btn-sample-close-view').hidden = !isView;
  $('err-sample-nombre').hidden = true;

  if (sample) {
    for (const field of SAMPLE_FORM_FIELDS) {
      form.elements[field].value = sample[field] === null ? '' : String(sample[field]);
    }
  } else {
    form.elements['fecha'].value = todayIso();
  }

  $('sample-modal').hidden = false;
  if (!isView) {
    form.elements['nombre'].focus();
  }
}

export function closeSampleForm() {
  $('sample-modal').hidden = true;
  current = null;
}

export function isSampleFormOpen() {
  return !$('sample-modal').hidden;
}

function submit() {
  if (!current || current.mode === 'view') {
    closeSampleForm();
    return;
  }
  const form = $('sample-form');
  const raw = {};
  for (const field of SAMPLE_FORM_FIELDS) {
    raw[field] = form.elements[field].value;
  }
  raw.id = current.sample?.id ?? '';

  const result = validateSample(raw);
  if (!result.ok) {
    $('err-sample-nombre').hidden = result.field !== 'nombre';
    if (result.field === 'estado') {
      toast(result.error, 'error');
    }
    form.elements['nombre'].focus();
    return;
  }

  Promise.resolve(current.onSave(result.sample)).then((ok) => {
    if (ok) {
      closeSampleForm();
    }
  });
}
