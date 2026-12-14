export const TIPOS_SAMPLE = ['Melodía', 'Vocal', 'Instrumento', 'Loop', 'Drum', 'Otro'];
export const ESTADOS_SAMPLE = ['Sin usar', 'En uso', 'Favorito'];

export function tipoSlug(tipo) {
  return String(tipo ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-');
}

export function validateSample(raw) {
  const nombre = String(raw.nombre ?? '').trim();
  if (nombre === '') {
    return { ok: false, field: 'nombre', error: 'El nombre del sample es obligatorio.' };
  }
  const estado = String(raw.estado ?? '').trim();
  if (!ESTADOS_SAMPLE.includes(estado)) {
    return { ok: false, field: 'estado', error: 'Elegí un estado válido.' };
  }
  const tipoRaw = String(raw.tipo ?? '').trim();
  const tipo = TIPOS_SAMPLE.includes(tipoRaw) ? tipoRaw : 'Otro';
  const bpmRaw = String(raw.bpm ?? '').trim();
  const bpm = bpmRaw === '' || !Number.isFinite(Number(bpmRaw)) ? null : Math.round(Number(bpmRaw));
  const fechaRaw = String(raw.fecha ?? '').trim();
  const fecha = /^\d{4}-\d{2}-\d{2}$/.test(fechaRaw) ? fechaRaw : '';
  const text = (value) => String(value ?? '').trim();
  return {
    ok: true,
    sample: {
      id: text(raw.id) || generateSampleId(),
      nombre,
      tipo,
      bpm,
      key: text(raw.key),
      origen: text(raw.origen),
      link: text(raw.link),
      link_archivos: text(raw.link_archivos),
      estado,
      fecha,
      notas: text(raw.notas),
    },
  };
}

export function filterSamples(samples, filters) {
  const search = filters.search.trim().toLowerCase();
  return samples.filter((sample) => {
    if (filters.tipo !== '' && sample.tipo !== filters.tipo) return false;
    if (filters.estado !== '' && sample.estado !== filters.estado) return false;
    if (search !== '') {
      const haystack = `${sample.nombre} ${sample.origen} ${sample.notas}`.toLowerCase();
      if (!haystack.includes(search)) return false;
    }
    return true;
  });
}

export function hasActiveSampleFilters(filters) {
  return filters.search.trim() !== '' || filters.tipo !== '' || filters.estado !== '';
}

export function computeSampleStats(samples) {
  let enUso = 0;
  let favoritos = 0;
  let sinUsar = 0;
  for (const sample of samples) {
    if (sample.estado === 'En uso') enUso++;
    if (sample.estado === 'Favorito') favoritos++;
    if (sample.estado === 'Sin usar') sinUsar++;
  }
  return { total: samples.length, enUso, favoritos, sinUsar };
}

function generateSampleId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `s${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function demoSeedSamples() {
  return [
    {
      id: 'demo-charlene',
      nombre: "Charlene - I've never been to me",
      tipo: 'Melodía',
      bpm: 138,
      key: 'C# minor',
      origen: 'YouTube (1977, ballad)',
      link: 'https://www.youtube.com/results?search_query=charlene+i+have+never+been+to+me',
      link_archivos: 'https://drive.google.com/drive/folders/charlene-stems-demo',
      estado: 'En uso',
      fecha: '2026-05-12',
      notas:
        'Dato de demostración. Sample principal de NEON FUNERAL: recortar el puente y saturar.',
    },
    {
      id: 'demo-vocal-dry',
      nombre: 'Vocal ad-lib dry',
      tipo: 'Vocal',
      bpm: null,
      key: '',
      origen: 'Grabado en casa',
      link: '',
      link_archivos: 'https://drive.google.com/drive/folders/vocal-dry-demo',
      estado: 'Favorito',
      fecha: '2026-02-03',
      notas: 'Doblar con más aire para el hook.',
    },
    {
      id: 'demo-bongo-92',
      nombre: 'Bongo loop 92',
      tipo: 'Drum',
      bpm: 92,
      key: '',
      origen: 'Splice (pack demo)',
      link: '',
      link_archivos: '',
      estado: 'Sin usar',
      fecha: '2026-08-19',
      notas: 'Filtrar arriba para que no choque con los hats.',
    },
    {
      id: 'demo-piano-nocturno',
      nombre: 'Piano nocturno Am',
      tipo: 'Instrumento',
      bpm: 120,
      key: 'A minor',
      origen: 'Grabado en casa',
      link: '',
      link_archivos: 'https://drive.google.com/drive/folders/piano-nocturno-demo',
      estado: 'Sin usar',
      fecha: '2026-10-30',
      notas: 'Probarlo con más reverb y a medio voicing.',
    },
  ];
}
