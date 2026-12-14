export const CANALES = ['@prodgived', 'Español'];
export const ESTILOS = ['Detroit', 'Detroit Sample', 'Chill Detroit', 'Español', 'Otro'];
export const ESTADOS = ['Boceto', 'Mezcla', 'Listo', 'Hacer video', 'Publicado'];
export const TIENE_SAMPLE_VALUES = ['SI', 'NO'];

export const BEAT_COLUMNS = [
  'id',
  'nombre_trabajo',
  'nombre_final',
  'canal',
  'estilo',
  'bpm',
  'key',
  'estado',
  'tiene_sample',
  'detalle_sample',
  'fecha',
  'link_beatstars',
  'link_youtube',
  'link_archivos',
  'notas',
];

export const SEO_WARNING_WORDS = ['chill', 'night', 'nights', 'cold', 'dream', 'dreams'];

export class BeatValidationError extends Error {
  constructor(field, message) {
    super(message);
    this.name = 'BeatValidationError';
    this.field = field;
  }
}

export function hasSeoWarning(nombreFinal) {
  const value = String(nombreFinal ?? '')
    .trim()
    .toLowerCase();
  return SEO_WARNING_WORDS.some((word) => value.includes(word));
}

export function youtubeTitle(beat) {
  return `[FREE] ${beat.estilo} Type Beat - "${beat.nombre_final}" | Prod. Gived`;
}

export function generateBeatId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `b${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export function estadoSlug(estado) {
  return String(estado ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-');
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
    throw new BeatValidationError(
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

export function sanitizeBeatInput(input) {
  const raw = typeof input === 'object' && input !== null ? input : {};
  const nombreFinal = asText(raw['nombre_final']);
  if (nombreFinal === '') {
    throw new BeatValidationError('nombre_final', 'El nombre final del beat es obligatorio.');
  }
  return {
    id: asText(raw['id']) || generateBeatId(),
    nombre_trabajo: asText(raw['nombre_trabajo']),
    nombre_final: nombreFinal,
    canal: asEnumOrThrow(raw['canal'], CANALES, 'canal'),
    estilo: asEnumOrThrow(raw['estilo'], ESTILOS, 'estilo'),
    bpm: asBpm(raw['bpm']),
    key: asText(raw['key']),
    estado: asEnumOrThrow(raw['estado'], ESTADOS, 'estado'),
    tiene_sample: asEnumOrThrow(raw['tiene_sample'], TIENE_SAMPLE_VALUES, 'tiene_sample'),
    detalle_sample: asText(raw['detalle_sample']),
    fecha: asFecha(raw['fecha']),
    link_beatstars: asText(raw['link_beatstars']),
    link_youtube: asText(raw['link_youtube']),
    link_archivos: asText(raw['link_archivos']),
    notas: asText(raw['notas']),
  };
}

export function beatToRow(headers, beat) {
  const map = {
    id: beat.id,
    nombre_trabajo: beat.nombre_trabajo,
    nombre_final: beat.nombre_final,
    canal: beat.canal,
    estilo: beat.estilo,
    bpm: beat.bpm ?? '',
    key: beat.key,
    estado: beat.estado,
    tiene_sample: beat.tiene_sample,
    detalle_sample: beat.detalle_sample,
    fecha: beat.fecha,
    link_beatstars: beat.link_beatstars,
    link_youtube: beat.link_youtube,
    link_archivos: beat.link_archivos,
    notas: beat.notas,
  };
  return headers.map((header) => map[header] ?? '');
}

export function rowToBeat(headers, row) {
  const index = (column) => {
    const at = headers.indexOf(column);
    return at >= 0 && at < row.length ? row[at] : '';
  };
  const id = asText(index('id'));
  if (id === '') return null;
  return {
    id,
    nombre_trabajo: asText(index('nombre_trabajo')),
    nombre_final: asText(index('nombre_final')) || id,
    canal: asEnumOr(index('canal'), CANALES, '@prodgived'),
    estilo: asEnumOr(index('estilo'), ESTILOS, 'Otro'),
    bpm: asBpm(index('bpm')),
    key: asText(index('key')),
    estado: asEnumOr(index('estado'), ESTADOS, 'Boceto'),
    tiene_sample: asEnumOr(index('tiene_sample'), TIENE_SAMPLE_VALUES, 'NO'),
    detalle_sample: asText(index('detalle_sample')),
    fecha: asFecha(index('fecha')),
    link_beatstars: asText(index('link_beatstars')),
    link_youtube: asText(index('link_youtube')),
    link_archivos: asText(index('link_archivos')),
    notas: asText(index('notas')),
  };
}
