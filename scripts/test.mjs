import assert from 'node:assert/strict';
import {
  BEAT_COLUMNS,
  BeatValidationError,
  beatToRow,
  estadoSlug,
  generateBeatId,
  hasSeoWarning,
  rowToBeat,
  sanitizeBeatInput,
  todayIso,
  youtubeTitle,
} from '../shared/beat-model.js';
import { computeStats, filterBeats, hasActiveFilters, validateBeat } from '../public/js/model.js';
import configHandler from '../api/config.js';
import beatsHandler from '../api/beats.js';
import beatIdHandler from '../api/beats/[id].js';
import samplesHandler from '../api/samples.js';
import sampleIdHandler from '../api/samples/[id].js';
import {
  SAMPLE_COLUMNS,
  SampleValidationError,
  generateSampleId,
  rowToSample,
  sampleToRow,
  sanitizeSampleInput,
} from '../shared/sample-model.js';
import {
  computeSampleStats,
  filterSamples,
  hasActiveSampleFilters,
  tipoSlug,
  validateSample,
} from '../public/js/samples-model.js';

const tests = [];
let passed = 0;
let failed = 0;

function test(name, fn) {
  tests.push([name, fn]);
}

const sampleBeat = {
  id: 'beat-1',
  nombre_trabajo: ' about us 225bpm fminor ',
  nombre_final: ' STARDOM ',
  canal: '@prodgived',
  estilo: 'Detroit',
  bpm: '142',
  key: 'F minor',
  estado: 'Publicado',
  tiene_sample: 'NO',
  detalle_sample: '',
  fecha: '2026-03-10',
  link_beatstars: 'https://beatstars.example/stardom',
  link_youtube: 'https://youtube.example/watch?v=1',
  link_archivos: '',
  notas: ' master enviado ',
};

console.log('\n[1] Modelo compartido (shared/beat-model.js)');

test('youtubeTitle arma el formato exacto para YouTube', () => {
  assert.equal(
    youtubeTitle({ estilo: 'Detroit', nombre_final: 'STARDOM' }),
    '[FREE] Detroit Type Beat - "STARDOM" | Prod. Gived',
  );
});

test('hasSeoWarning detecta palabras sin importar mayúsculas', () => {
  assert.equal(hasSeoWarning('Cold NIGHTS'), true);
  assert.equal(hasSeoWarning('Velvet Dreams'), true);
  assert.equal(hasSeoWarning('STARDOM'), false);
  assert.equal(hasSeoWarning('   '), false);
});

test('sanitizeBeatInput normaliza y recorta un beat válido', () => {
  const beat = sanitizeBeatInput(sampleBeat);
  assert.equal(beat.nombre_final, 'STARDOM');
  assert.equal(beat.nombre_trabajo, 'about us 225bpm fminor');
  assert.equal(beat.bpm, 142);
  assert.equal(beat.notas, 'master enviado');
  assert.equal(beat.id, 'beat-1');
});

test('sanitizeBeatInput rechaza nombre_final vacío', () => {
  assert.throws(
    () => sanitizeBeatInput({ ...sampleBeat, nombre_final: '   ' }),
    BeatValidationError,
  );
});

test('sanitizeBeatInput rechaza estado inválido', () => {
  assert.throws(
    () => sanitizeBeatInput({ ...sampleBeat, estado: 'Cualquiera' }),
    BeatValidationError,
  );
});

test('sanitizeBeatInput sin id genera uno automáticamente', () => {
  const beat = sanitizeBeatInput({
    nombre_final: 'X',
    estado: 'Boceto',
    canal: 'Español',
    estilo: 'Otro',
    tiene_sample: 'NO',
  });
  assert.ok(typeof beat.id === 'string' && beat.id.length > 5);
});

test('beatToRow + rowToBeat hacen ida y vuelta sin perder datos', () => {
  const clean = sanitizeBeatInput(sampleBeat);
  const row = beatToRow(BEAT_COLUMNS, clean);
  const back = rowToBeat(BEAT_COLUMNS, row);
  assert.deepEqual(back, clean);
});

test('rowToBeat es tolerante con valores desconocidos', () => {
  const beat = rowToBeat(['id', 'estado', 'canal', 'estilo'], ['x1', 'Raro', 'Nada', 'Zzz']);
  assert.equal(beat.estado, 'Boceto');
  assert.equal(beat.canal, '@prodgived');
  assert.equal(beat.estilo, 'Otro');
});

test('rowToBeat ignora filas sin id', () => {
  assert.equal(rowToBeat(['id'], ['']), null);
});

test('estadoSlug genera clases CSS seguras', () => {
  assert.equal(estadoSlug('Hacer video'), 'hacer-video');
});

test('todayIso devuelve formato YYYY-MM-DD', () => {
  assert.match(todayIso(), /^\d{4}-\d{2}-\d{2}$/);
});

test('generateBeatId devuelve un id tipo UUID', () => {
  assert.match(generateBeatId(), /^[0-9a-f-]{36}$/);
});

console.log('\n[2] Lógica del frontend (public/js/model.js)');

test('validateBeat valida campos obligatorios', () => {
  assert.equal(validateBeat({ nombre_final: '', estado: 'Boceto' }).ok, false);
  assert.equal(validateBeat({ nombre_final: '   ', estado: 'Boceto' }).ok, false);
  const result = validateBeat({
    nombre_final: ' NUEVO ',
    estado: 'Listo',
    bpm: '140',
    canal: 'Español',
    estilo: 'Español',
    tiene_sample: 'SI',
  });
  assert.equal(result.ok, true);
  assert.equal(result.beat.nombre_final, 'NUEVO');
  assert.equal(result.beat.bpm, 140);
  assert.equal(result.beat.tiene_sample, 'SI');
});

const catalog = [
  sanitizeBeatInput(sampleBeat),
  {
    ...sampleBeat,
    id: 'b2',
    nombre_final: 'NEON FUNERAL',
    estilo: 'Detroit Sample',
    estado: 'Hacer video',
    tiene_sample: 'SI',
    detalle_sample: 'Charlene',
    notas: '',
  },
  {
    ...sampleBeat,
    id: 'b3',
    nombre_final: 'SÓRDIDO',
    canal: 'Español',
    estilo: 'Español',
    estado: 'Mezcla',
    tiene_sample: 'NO',
  },
  {
    ...sampleBeat,
    id: 'b4',
    nombre_final: 'VELVET HOURS',
    estilo: 'Chill Detroit',
    estado: 'Listo',
    tiene_sample: 'NO',
    notas: 'pads',
  },
];

test('filterBeats filtra por canal', () => {
  const out = filterBeats(catalog, {
    search: '',
    canal: 'Español',
    estilo: '',
    estado: '',
    sample: '',
  });
  assert.equal(out.length, 1);
  assert.equal(out[0].nombre_final, 'SÓRDIDO');
});

test('filterBeats busca en nombre, sample y notas', () => {
  assert.equal(
    filterBeats(catalog, { search: 'charlene', canal: '', estilo: '', estado: '', sample: '' })
      .length,
    1,
  );
  assert.equal(
    filterBeats(catalog, { search: 'pads', canal: '', estilo: '', estado: '', sample: '' }).length,
    1,
  );
  assert.equal(
    filterBeats(catalog, { search: 'nada-por-aqui', canal: '', estilo: '', estado: '', sample: '' })
      .length,
    0,
  );
});

test('filterBeats combina filtros y búsqueda', () => {
  const out = filterBeats(catalog, {
    search: 'velvet',
    canal: '@prodgived',
    estilo: 'Chill Detroit',
    estado: 'Listo',
    sample: 'NO',
  });
  assert.equal(out.length, 1);
});

test('computeStats calcula total, publicados, pendientes y con sample', () => {
  const stats = computeStats(catalog);
  assert.equal(stats.total, 4);
  assert.equal(stats.publicados, 1);
  assert.equal(stats.pendientes, 2);
  assert.equal(stats.conSample, 1);
});

test('hasActiveFilters detecta filtros activos', () => {
  assert.equal(
    hasActiveFilters({ search: '', canal: '', estilo: '', estado: '', sample: '' }),
    false,
  );
  assert.equal(
    hasActiveFilters({ search: '   ', canal: '', estilo: '', estado: '', sample: 'NO' }),
    true,
  );
});

console.log('\n[3] Funciones de Vercel (sin credenciales)');

function mockRes() {
  return {
    statusCode: 200,
    headers: {},
    body: null,
    setHeader(key, value) {
      this.headers[key] = value;
      return this;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      this.body = data;
      return this;
    },
  };
}

test('GET /api/config responde estado de configuración', async () => {
  const res = mockRes();
  await configHandler({ method: 'GET', headers: {} }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.configured, false);
  assert.equal(Array.isArray(res.body.missing), true);
  assert.equal(res.body.missing.length, 5);
  assert.equal(res.body.sheetTab, 'Beats');
  assert.equal(res.body.sampleTab, 'Samples');
});

test('GET /api/beats sin sesión responde 503 con mensaje claro', async () => {
  const res = mockRes();
  await beatsHandler({ method: 'GET', headers: {} }, res);
  assert.equal(res.statusCode, 503);
  assert.equal(res.body.error, 'backend-not-configured');
});

test('POST /api/beats sin sesión responde 503', async () => {
  const res = mockRes();
  await beatsHandler({ method: 'POST', headers: {}, body: {} }, res);
  assert.equal(res.statusCode, 503);
});

test('PUT /api/beats/:id sin sesión responde 503', async () => {
  const res = mockRes();
  await beatIdHandler({ method: 'PUT', headers: {}, query: { id: 'x' }, body: {} }, res);
  assert.equal(res.statusCode, 503);
});

test('DELETE /api/beats/:id con token inválido responde 401', async () => {
  process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL = 'test@example.iam.gserviceaccount.com';
  process.env.GOOGLE_PRIVATE_KEY = 'test-key';
  process.env.GOOGLE_SHEET_ID = 'test-sheet';
  process.env.GOOGLE_CLIENT_ID = 'test-client';
  process.env.GOOGLE_ALLOWED_EMAIL = 'test@example.com';
  const res = mockRes();
  await beatIdHandler(
    { method: 'DELETE', headers: { authorization: 'Bearer invalido' }, query: { id: 'x' } },
    res,
  );
  delete process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  delete process.env.GOOGLE_PRIVATE_KEY;
  delete process.env.GOOGLE_SHEET_ID;
  delete process.env.GOOGLE_CLIENT_ID;
  delete process.env.GOOGLE_ALLOWED_EMAIL;
  assert.equal(res.statusCode, 401);
  assert.equal(res.body.error, 'invalid-token');
});

test('Métodos no permitidos responden 405 con Allow', async () => {
  const res = mockRes();
  await beatsHandler({ method: 'PATCH', headers: {} }, res);
  assert.equal(res.statusCode, 405);
  assert.equal(res.headers.Allow, 'GET, POST');
});

const sampleInput = {
  id: 'sample-1',
  nombre: ' Charlene ',
  tipo: 'Melodía',
  bpm: '138',
  key: 'C# minor',
  origen: ' YouTube (1977) ',
  link: 'https://youtube.example/charlene',
  link_archivos: '',
  estado: 'En uso',
  fecha: '2026-05-12',
  notas: ' recortar el puente ',
};

console.log('\n[4] Modelo de samples (shared/sample-model.js)');

test('sanitizeSampleInput normaliza y recorta un sample válido', () => {
  const sample = sanitizeSampleInput(sampleInput);
  assert.equal(sample.nombre, 'Charlene');
  assert.equal(sample.origen, 'YouTube (1977)');
  assert.equal(sample.bpm, 138);
  assert.equal(sample.notas, 'recortar el puente');
  assert.equal(sample.id, 'sample-1');
});

test('sanitizeSampleInput rechaza nombre vacío', () => {
  assert.throws(
    () => sanitizeSampleInput({ ...sampleInput, nombre: '   ' }),
    SampleValidationError,
  );
});

test('sanitizeSampleInput rechaza tipo inválido', () => {
  assert.throws(
    () => sanitizeSampleInput({ ...sampleInput, tipo: 'Cualquiera' }),
    SampleValidationError,
  );
});

test('sanitizeSampleInput rechaza estado inválido', () => {
  assert.throws(
    () => sanitizeSampleInput({ ...sampleInput, estado: 'Perdido' }),
    SampleValidationError,
  );
});

test('sampleToRow + rowToSample hacen ida y vuelta sin perder datos', () => {
  const clean = sanitizeSampleInput(sampleInput);
  const row = sampleToRow(SAMPLE_COLUMNS, clean);
  const back = rowToSample(SAMPLE_COLUMNS, row);
  assert.deepEqual(back, clean);
});

test('rowToSample es tolerante con valores desconocidos', () => {
  const sample = rowToSample(['id', 'tipo', 'estado'], ['s1', 'Raro', 'Perdido']);
  assert.equal(sample.tipo, 'Otro');
  assert.equal(sample.estado, 'Sin usar');
});

test('rowToSample ignora filas sin id', () => {
  assert.equal(rowToSample(['id'], ['']), null);
});

test('generateSampleId devuelve un id tipo UUID', () => {
  assert.match(generateSampleId(), /^[0-9a-f-]{36}$/);
});

test('tipoSlug genera clases CSS sin acentos', () => {
  assert.equal(tipoSlug('Melodía'), 'melodia');
  assert.equal(tipoSlug('Instrumento'), 'instrumento');
});

console.log('\n[5] Lógica de samples (public/js/samples-model.js)');

test('validateSample valida campos obligatorios', () => {
  assert.equal(validateSample({ nombre: '', estado: 'Sin usar' }).ok, false);
  assert.equal(validateSample({ nombre: '   ', estado: 'En uso' }).ok, false);
  const result = validateSample({
    nombre: ' Bongo 92 ',
    tipo: 'Drum',
    estado: 'Favorito',
    bpm: '92',
    fecha: '2026-08-19',
  });
  assert.equal(result.ok, true);
  assert.equal(result.sample.nombre, 'Bongo 92');
  assert.equal(result.sample.bpm, 92);
  assert.equal(result.sample.tipo, 'Drum');
  assert.equal(result.sample.estado, 'Favorito');
});

const sampleCatalog = [
  { id: 's1', nombre: 'Charlene', tipo: 'Melodía', estado: 'En uso', origen: 'YouTube', notas: '' },
  {
    id: 's2',
    nombre: 'Vocal dry',
    tipo: 'Vocal',
    estado: 'Favorito',
    origen: 'Casa',
    notas: 'doblar',
  },
  { id: 's3', nombre: 'Bongo loop', tipo: 'Drum', estado: 'Sin usar', origen: 'Splice', notas: '' },
  {
    id: 's4',
    nombre: 'Piano Am',
    tipo: 'Instrumento',
    estado: 'Sin usar',
    origen: 'Casa',
    notas: '',
  },
];

test('filterSamples filtra por tipo', () => {
  const out = filterSamples(sampleCatalog, { search: '', tipo: 'Vocal', estado: '' });
  assert.equal(out.length, 1);
  assert.equal(out[0].nombre, 'Vocal dry');
});

test('filterSamples busca en nombre, origen y notas', () => {
  assert.equal(filterSamples(sampleCatalog, { search: 'splice', tipo: '', estado: '' }).length, 1);
  assert.equal(filterSamples(sampleCatalog, { search: 'doblar', tipo: '', estado: '' }).length, 1);
  assert.equal(
    filterSamples(sampleCatalog, { search: 'nada-por-aqui', tipo: '', estado: '' }).length,
    0,
  );
});

test('filterSamples combina tipo, estado y búsqueda', () => {
  const out = filterSamples(sampleCatalog, {
    search: 'piano',
    tipo: 'Instrumento',
    estado: 'Sin usar',
  });
  assert.equal(out.length, 1);
  assert.equal(out[0].nombre, 'Piano Am');
});

test('computeSampleStats calcula total, en uso, favoritos y sin usar', () => {
  const stats = computeSampleStats(sampleCatalog);
  assert.equal(stats.total, 4);
  assert.equal(stats.enUso, 1);
  assert.equal(stats.favoritos, 1);
  assert.equal(stats.sinUsar, 2);
});

test('hasActiveSampleFilters detecta filtros activos', () => {
  assert.equal(hasActiveSampleFilters({ search: '', tipo: '', estado: '' }), false);
  assert.equal(hasActiveSampleFilters({ search: '  ', tipo: 'Drum', estado: '' }), true);
});

console.log('\n[6] Funciones /api/samples (sin credenciales)');

test('GET /api/samples sin sesión responde 503 con mensaje claro', async () => {
  const res = mockRes();
  await samplesHandler({ method: 'GET', headers: {} }, res);
  assert.equal(res.statusCode, 503);
  assert.equal(res.body.error, 'backend-not-configured');
});

test('POST /api/samples sin sesión responde 503', async () => {
  const res = mockRes();
  await samplesHandler({ method: 'POST', headers: {}, body: {} }, res);
  assert.equal(res.statusCode, 503);
});

test('PUT /api/samples/:id sin sesión responde 503', async () => {
  const res = mockRes();
  await sampleIdHandler({ method: 'PUT', headers: {}, query: { id: 'x' }, body: {} }, res);
  assert.equal(res.statusCode, 503);
});

test('DELETE /api/samples/:id con token inválido responde 401', async () => {
  process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL = 'test@example.iam.gserviceaccount.com';
  process.env.GOOGLE_PRIVATE_KEY = 'test-key';
  process.env.GOOGLE_SHEET_ID = 'test-sheet';
  process.env.GOOGLE_CLIENT_ID = 'test-client';
  process.env.GOOGLE_ALLOWED_EMAIL = 'test@example.com';
  const res = mockRes();
  await sampleIdHandler(
    { method: 'DELETE', headers: { authorization: 'Bearer invalido' }, query: { id: 'x' } },
    res,
  );
  delete process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  delete process.env.GOOGLE_PRIVATE_KEY;
  delete process.env.GOOGLE_SHEET_ID;
  delete process.env.GOOGLE_CLIENT_ID;
  delete process.env.GOOGLE_ALLOWED_EMAIL;
  assert.equal(res.statusCode, 401);
  assert.equal(res.body.error, 'invalid-token');
});

test('Métodos no permitidos en samples responden 405 con Allow', async () => {
  const res = mockRes();
  await samplesHandler({ method: 'PATCH', headers: {} }, res);
  assert.equal(res.statusCode, 405);
  assert.equal(res.headers.Allow, 'GET, POST');
});

for (const [name, fn] of tests) {
  try {
    await fn();
    passed++;
    console.log(`  ok  ${name}`);
  } catch (error) {
    failed++;
    console.error(`FAIL  ${name}`);
    console.error(`      ${error?.message ?? error}`);
  }
}

console.log(`\nResultado: ${passed} pruebas OK, ${failed} fallidas.`);
process.exit(failed === 0 ? 0 : 1);
