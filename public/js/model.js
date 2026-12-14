export const CANALES = ['@prodgived', 'Español'];
export const ESTILOS = ['Detroit', 'Detroit Sample', 'Chill Detroit', 'Español', 'Otro'];
export const ESTADOS = ['Boceto', 'Mezcla', 'Listo', 'Hacer video', 'Publicado'];
export const TIENE_SAMPLE_VALUES = ['SI', 'NO'];

const SEO_WORDS = ['chill', 'night', 'nights', 'cold', 'dream', 'dreams'];

export function youtubeTitle(beat) {
  return `[FREE] ${beat.estilo} Type Beat - "${beat.nombre_final}" | Prod. Gived`;
}

export function hasSeoWarning(nombreFinal) {
  const value = String(nombreFinal ?? '')
    .trim()
    .toLowerCase();
  return SEO_WORDS.some((word) => value.includes(word));
}

export function estadoSlug(estado) {
  return String(estado ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-');
}

export function generateBeatId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `b${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function text(value) {
  return String(value ?? '').trim();
}

function bpmValue(value) {
  if (value === null || value === undefined || String(value).trim() === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.round(parsed) : null;
}

function fechaValue(value) {
  const raw = text(value);
  return /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : '';
}

function enumOr(value, options, fallback) {
  const raw = text(value);
  return options.includes(raw) ? raw : fallback;
}

export function validateBeat(raw) {
  const nombreFinal = text(raw.nombre_final);
  if (nombreFinal === '') {
    return { ok: false, field: 'nombre_final', error: 'El nombre final es obligatorio.' };
  }
  const estado = text(raw.estado);
  if (!ESTADOS.includes(estado)) {
    return { ok: false, field: 'estado', error: 'Elegí un estado válido.' };
  }
  return {
    ok: true,
    beat: {
      id: text(raw.id) || generateBeatId(),
      nombre_trabajo: text(raw.nombre_trabajo),
      nombre_final: nombreFinal,
      canal: enumOr(raw.canal, CANALES, '@prodgived'),
      estilo: enumOr(raw.estilo, ESTILOS, 'Otro'),
      bpm: bpmValue(raw.bpm),
      key: text(raw.key),
      estado,
      tiene_sample: text(raw.tiene_sample) === 'SI' ? 'SI' : 'NO',
      detalle_sample: text(raw.detalle_sample),
      fecha: fechaValue(raw.fecha),
      link_beatstars: text(raw.link_beatstars),
      link_youtube: text(raw.link_youtube),
      link_archivos: text(raw.link_archivos),
      notas: text(raw.notas),
    },
  };
}

export function filterBeats(beats, filters) {
  const search = filters.search.trim().toLowerCase();
  return beats.filter((beat) => {
    if (filters.canal !== '' && beat.canal !== filters.canal) return false;
    if (filters.estilo !== '' && beat.estilo !== filters.estilo) return false;
    if (filters.estado !== '' && beat.estado !== filters.estado) return false;
    if (filters.sample !== '' && beat.tiene_sample !== filters.sample) return false;
    if (search !== '') {
      const haystack =
        `${beat.nombre_final} ${beat.nombre_trabajo} ${beat.detalle_sample} ${beat.notas}`.toLowerCase();
      if (!haystack.includes(search)) return false;
    }
    return true;
  });
}

export function hasActiveFilters(filters) {
  return (
    filters.search.trim() !== '' ||
    filters.canal !== '' ||
    filters.estilo !== '' ||
    filters.estado !== '' ||
    filters.sample !== ''
  );
}

export function computeStats(beats) {
  let publicados = 0;
  let pendientes = 0;
  let conSample = 0;
  for (const beat of beats) {
    if (beat.estado === 'Publicado') publicados++;
    if (beat.estado === 'Listo' || beat.estado === 'Hacer video') pendientes++;
    if (beat.tiene_sample === 'SI') conSample++;
  }
  return { total: beats.length, publicados, pendientes, conSample };
}

export function demoSeedBeats() {
  return [
    {
      id: 'demo-stardom',
      nombre_trabajo: 'about us 225bpm fminor',
      nombre_final: 'STARDOM',
      canal: '@prodgived',
      estilo: 'Detroit',
      bpm: 142,
      key: 'F minor',
      estado: 'Publicado',
      tiene_sample: 'NO',
      detalle_sample: '',
      fecha: '2026-03-10',
      link_beatstars: 'https://www.beatstars.com/prodgived/beat/stardom-142',
      link_youtube: 'https://www.youtube.com/watch?v=q8zK1vT3xYw',
      link_archivos: 'https://www.dropbox.com/scl/fo/stardom-stems-demo?dl=1',
      notas: 'Dato de demostración. Referencia: bounce de Detroit moderno, hats secos.',
    },
    {
      id: 'demo-neon-funeral',
      nombre_trabajo: 'dark strings 138 3am csharpminor',
      nombre_final: 'NEON FUNERAL',
      canal: '@prodgived',
      estilo: 'Detroit Sample',
      bpm: 138,
      key: 'C# minor',
      estado: 'Hacer video',
      tiene_sample: 'SI',
      detalle_sample: 'YouTube: Charlene - I have never been to me (1977)',
      fecha: '2026-06-21',
      link_beatstars: 'https://www.beatstars.com/prodgived/beat/neon-funeral-138',
      link_youtube: '',
      link_archivos: 'https://drive.google.com/drive/folders/neon-funeral-stems-demo',
      notas: 'Clippear el sample con más saturación antes de grabar el video.',
    },
    {
      id: 'demo-sordido',
      nombre_trabajo: 'drill es 92 gm voz demo',
      nombre_final: 'SÓRDIDO',
      canal: 'Español',
      estilo: 'Español',
      bpm: 92,
      key: 'G minor',
      estado: 'Mezcla',
      tiene_sample: 'NO',
      detalle_sample: '',
      fecha: '2026-09-05',
      link_beatstars: '',
      link_youtube: '',
      link_archivos: 'https://drive.google.com/drive/folders/sordido-sessions-demo',
      notas: 'Revisar el low-end en el celular. Falta la segunda voz del hook.',
    },
    {
      id: 'demo-velvet-hours',
      nombre_trabajo: 'chill detroit 120 amaj pads',
      nombre_final: 'VELVET HOURS',
      canal: '@prodgived',
      estilo: 'Chill Detroit',
      bpm: 120,
      key: 'A major',
      estado: 'Listo',
      tiene_sample: 'NO',
      detalle_sample: '',
      fecha: '2026-11-28',
      link_beatstars: 'https://www.beatstars.com/prodgived/beat/velvet-hours-120',
      link_youtube: '',
      link_archivos: '',
      notas: 'Subir el volumen de los pads +2dB en la mezcla final.',
    },
  ];
}
