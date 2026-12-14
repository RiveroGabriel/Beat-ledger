import { hasSeoWarning, validateBeat } from './model.js';
import { toast } from './toasts.js';
import { todayIso } from './utils.js';

const $ = (id) => document.getElementById(id);

const FORM_FIELDS = [
  'nombre_trabajo',
  'nombre_final',
  'canal',
  'estilo',
  'estado',
  'bpm',
  'key',
  'fecha',
  'detalle_sample',
  'link_beatstars',
  'link_youtube',
  'link_archivos',
  'notas',
];

let current = null;

export function bindBeatForm() {
  const form = $('beat-form');
  $('btn-close-form').addEventListener('click', closeBeatForm);
  $('btn-cancel-form').addEventListener('click', closeBeatForm);
  $('btn-close-view').addEventListener('click', closeBeatForm);
  $('btn-sample-no').addEventListener('click', () => syncSampleButtons('NO'));
  $('btn-sample-si').addEventListener('click', () => syncSampleButtons('SI'));
  form.elements['nombre_final'].addEventListener('input', () => {
    $('seo-alert').hidden = !hasSeoWarning(form.elements['nombre_final'].value);
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    submit();
  });
  $('btn-save-form').addEventListener('click', submit);
}

export function openBeatForm({ mode, beat, onSave }) {
  current = { mode, beat: beat ?? null, onSave };
  const isView = mode === 'view';
  const form = $('beat-form');
  form.reset();
  for (const field of FORM_FIELDS) {
    form.elements[field].disabled = isView;
  }
  $('btn-sample-no').disabled = isView;
  $('btn-sample-si').disabled = isView;
  $('modal-title').textContent =
    mode === 'create' ? 'Nuevo Beat' : isView ? 'Ver Beat' : 'Editar Beat';
  $('modal-sub').textContent =
    mode === 'create'
      ? 'Cargá mínimo el nombre final y guardá cuando quieras.'
      : (beat?.nombre_final ?? '');
  $('btn-save-form').hidden = isView;
  $('btn-close-view').hidden = !isView;
  $('seo-alert').hidden = true;
  $('err-nombre-final').hidden = true;

  if (beat) {
    for (const field of FORM_FIELDS) {
      form.elements[field].value = beat[field] === null ? '' : String(beat[field]);
    }
    syncSampleButtons(beat.tiene_sample);
    $('seo-alert').hidden = !hasSeoWarning(beat.nombre_final);
  } else {
    form.elements['fecha'].value = todayIso();
    syncSampleButtons('NO');
  }

  $('beat-modal').hidden = false;
  if (!isView) {
    form.elements['nombre_final'].focus();
  }
}

export function closeBeatForm() {
  $('beat-modal').hidden = true;
  current = null;
}

export function isBeatFormOpen() {
  return !$('beat-modal').hidden;
}

function syncSampleButtons(value) {
  const si = $('btn-sample-si');
  const no = $('btn-sample-no');
  no.classList.toggle('active', value === 'NO');
  si.classList.toggle('active', value === 'SI');
  si.classList.toggle('active-si', value === 'SI');
  const highlighted = value === 'SI';
  $('field-detalle').classList.toggle('highlighted', highlighted);
  $('sample-hint').hidden = !highlighted;
}

function submit() {
  if (!current || current.mode === 'view') {
    closeBeatForm();
    return;
  }
  const form = $('beat-form');
  const raw = {};
  for (const field of FORM_FIELDS) {
    raw[field] = form.elements[field].value;
  }
  raw.tiene_sample = $('btn-sample-si').classList.contains('active') ? 'SI' : 'NO';
  raw.id = current.beat?.id ?? '';

  const result = validateBeat(raw);
  if (!result.ok) {
    $('err-nombre-final').hidden = result.field !== 'nombre_final';
    if (result.field === 'estado') {
      toast(result.error, 'error');
    }
    form.elements['nombre_final'].focus();
    return;
  }

  Promise.resolve(current.onSave(result.beat)).then((ok) => {
    if (ok) {
      closeBeatForm();
    }
  });
}
