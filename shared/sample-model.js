export const TIPOS_SAMPLE = ['Melodía', 'Vocal', 'Instrumento', 'Loop', 'Drum', 'Otro'];
export const ESTADOS_SAMPLE = ['Sin usar', 'En uso', 'Favorito'];

export const SAMPLE_COLUMNS = [
  'id',
  'nombre',
  'tipo',
  'bpm',
  'key',
  'origen',
  'link',
  'link_archivos',
  'estado',
  'fecha',
  'notas',
];

export class SampleValidationError extends Error {
  constructor(field, message) {
    super(message);
    this.name = 'SampleValidationError';
    this.field = field;
  }
}

export function generateSampleId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `s${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function asText(value) {
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return value === null || value === undefined ? '' : String(value).trim();
}

function asFecha(value) {
  const text = asText(value);
  return /^\d{4}-\d{2}-\d{2}$/.test(text) ? text : '';
}

function asBpm(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return Math.round(value);
  const text = asText(value);
  if (text === '') return null;
  const parsed = Number(text);
  return Number.isFinite(parsed) ? Math.round(parsed) : null;
}

function asEnumOrThrow(value, options, field) {
  const text = asText(value);
  if (!options.includes(text)) {
    throw new SampleValidationError(
      field,
      `"${text}" no es un valor válido para ${field}. Opciones válidas: ${options.join(', ')}.`,
    );
  }
  return text;
}

function asEnumOr(value, options, fallback) {
  const text = asText(value);
  return options.includes(text) ? text : fallback;
}

export function sanitizeSampleInput(input) {
  const raw = typeof input === 'object' && input !== null ? input : {};
  const nombre = asText(raw['nombre']);
  if (nombre === '') {
    throw new SampleValidationError('nombre', 'El nombre del sample es obligatorio.');
  }
  return {
    id: asText(raw['id']) || generateSampleId(),
    nombre,
    tipo: asEnumOrThrow(raw['tipo'], TIPOS_SAMPLE, 'tipo'),
    bpm: asBpm(raw['bpm']),
    key: asText(raw['key']),
    origen: asText(raw['origen']),
    link: asText(raw['link']),
    link_archivos: asText(raw['link_archivos']),
    estado: asEnumOrThrow(raw['estado'], ESTADOS_SAMPLE, 'estado'),
    fecha: asFecha(raw['fecha']),
    notas: asText(raw['notas']),
  };
}

export function sampleToRow(headers, sample) {
  const map = {
    id: sample.id,
    nombre: sample.nombre,
    tipo: sample.tipo,
    bpm: sample.bpm ?? '',
    key: sample.key,
    origen: sample.origen,
    link: sample.link,
    link_archivos: sample.link_archivos,
    estado: sample.estado,
    fecha: sample.fecha,
    notas: sample.notas,
  };
  return headers.map((header) => map[header] ?? '');
}

export function rowToSample(headers, row) {
  const index = (column) => {
    const at = headers.indexOf(column);
    return at >= 0 && at < row.length ? row[at] : '';
  };
  const id = asText(index('id'));
  if (id === '') return null;
  return {
    id,
    nombre: asText(index('nombre')) || id,
    tipo: asEnumOr(index('tipo'), TIPOS_SAMPLE, 'Otro'),
    bpm: asBpm(index('bpm')),
    key: asText(index('key')),
    origen: asText(index('origen')),
    link: asText(index('link')),
    link_archivos: asText(index('link_archivos')),
    estado: asEnumOr(index('estado'), ESTADOS_SAMPLE, 'Sin usar'),
    fecha: asFecha(index('fecha')),
    notas: asText(index('notas')),
  };
}
