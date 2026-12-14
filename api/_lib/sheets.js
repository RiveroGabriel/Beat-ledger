import { JWT } from 'google-auth-library';
import { sheets_v4 } from '@googleapis/sheets';
import {
  BEAT_COLUMNS,
  BeatValidationError,
  beatToRow,
  generateBeatId,
  rowToBeat,
  sanitizeBeatInput,
} from '../../shared/beat-model.js';
import {
  SAMPLE_COLUMNS,
  SampleValidationError,
  generateSampleId,
  rowToSample,
  sampleToRow,
  sanitizeSampleInput,
} from '../../shared/sample-model.js';
import {
  isBackendConfigured,
  privateKey,
  sampleTabName,
  serviceAccountEmail,
  sheetTabName,
  spreadsheetId,
} from './env.js';
import { ApiError } from './http.js';

let cachedClient = null;

function client() {
  if (!isBackendConfigured()) {
    throw new ApiError(
      503,
      'backend-not-configured',
      'Faltan credenciales de Google Sheets en el servidor.',
    );
  }
  if (cachedClient) {
    return cachedClient;
  }
  const auth = new JWT({
    email: serviceAccountEmail(),
    key: privateKey(),
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });
  cachedClient = new sheets_v4.Sheets({ auth });
  return cachedClient;
}

function tabRange(tab, spec) {
  const safe = tab.replace(/'/g, "''");
  return `'${safe}'!${spec}`;
}

function rangeEnd(columns) {
  return String.fromCharCode('A'.charCodeAt(0) - 1 + columns.length);
}

async function loadTabInfo(tab) {
  try {
    const response = await client().spreadsheets.get({
      spreadsheetId: spreadsheetId(),
      fields: 'sheets.properties',
    });
    const properties = (response.data.sheets ?? [])
      .map((sheet) => sheet.properties)
      .find((props) => props?.title === tab);
    if (!properties || properties.title === undefined) {
      throw new ApiError(
        404,
        'tab-missing',
        `No encontré la pestaña «${tab}» en la hoja de cálculo. Creala con ese nombre exacto.`,
      );
    }
    return { sheetId: properties.sheetId ?? undefined, title: properties.title };
  } catch (error) {
    throw mapGoogleError(error);
  }
}

async function ensureHeaders(tab, columns) {
  try {
    await client().spreadsheets.values.update({
      spreadsheetId: spreadsheetId(),
      range: tabRange(tab, 'A1'),
      valueInputOption: 'RAW',
      requestBody: { values: [[...columns]] },
    });
  } catch (error) {
    throw mapGoogleError(error);
  }
}

async function readTable(tab, columns) {
  const tabInfo = await loadTabInfo(tab);
  let values = [];
  try {
    const response = await client().spreadsheets.values.get({
      spreadsheetId: spreadsheetId(),
      range: tabRange(tab, `A1:${rangeEnd(columns)}`),
    });
    values = response.data.values ?? [];
  } catch (error) {
    throw mapGoogleError(error);
  }
  if (values.length === 0) {
    await ensureHeaders(tab, columns);
    return { tab: tabInfo, headers: [...columns], rows: [] };
  }
  const headers = values[0].map((value) => String(value));
  const missing = columns.filter((column) => !headers.includes(column));
  if (missing.length > 0) {
    throw new ApiError(
      409,
      'headers-mismatch',
      `La pestaña «${tabInfo.title}» no tiene los encabezados esperados. Faltan: ${missing.join(', ')}. Los encabezados deben ser exactamente: ${columns.join(' | ')}.`,
    );
  }
  return { tab: tabInfo, headers, rows: values.slice(1) };
}

function findRowIndex(headers, rows, id) {
  const idIndex = headers.indexOf('id');
  return rows.findIndex((row) => String(row[idIndex] ?? '') === id);
}

function tableRepository({
  tab,
  columns,
  sanitize,
  ValidationError,
  invalidCode,
  generateId,
  toRow,
  fromRow,
  label,
}) {
  function sanitizeInput(input) {
    try {
      return sanitize(input);
    } catch (error) {
      if (error instanceof ValidationError) {
        throw new ApiError(400, invalidCode, `Campo «${error.field}»: ${error.message}`);
      }
      throw error;
    }
  }

  return {
    async list() {
      const { headers, rows } = await readTable(tab, columns);
      const items = [];
      for (const row of rows) {
        const item = fromRow(headers, row);
        if (item !== null) {
          items.push(item);
        }
      }
      return items;
    },

    async create(input) {
      const item = sanitizeInput(input);
      const { headers, rows } = await readTable(tab, columns);
      const id = generateId();
      if (findRowIndex(headers, rows, id) !== -1) {
        throw new ApiError(
          409,
          'duplicate-id',
          'Se generó un id duplicado, reintentá en unos segundos.',
        );
      }
      const created = { ...item, id };
      try {
        await client().spreadsheets.values.append({
          spreadsheetId: spreadsheetId(),
          range: tabRange(tab, 'A1'),
          valueInputOption: 'RAW',
          insertDataOption: 'INSERT_ROWS',
          requestBody: { values: [toRow(headers, created)] },
        });
      } catch (error) {
        throw mapGoogleError(error);
      }
      return created;
    },

    async update(id, input) {
      const item = { ...sanitizeInput(input), id };
      const { headers, rows } = await readTable(tab, columns);
      const rowIndex = findRowIndex(headers, rows, id);
      if (rowIndex === -1) {
        throw new ApiError(
          404,
          `${label}-not-found`,
          `No encontré un ${label} con el id ${id} en la hoja.`,
        );
      }
      const sheetRow = rowIndex + 2;
      try {
        await client().spreadsheets.values.update({
          spreadsheetId: spreadsheetId(),
          range: tabRange(tab, `A${sheetRow}:${rangeEnd(columns)}${sheetRow}`),
          valueInputOption: 'RAW',
          requestBody: { values: [toRow(headers, item)] },
        });
      } catch (error) {
        throw mapGoogleError(error);
      }
      return item;
    },

    async remove(id) {
      const { tab: tabInfo, headers, rows } = await readTable(tab, columns);
      const rowIndex = findRowIndex(headers, rows, id);
      if (rowIndex === -1) {
        throw new ApiError(
          404,
          `${label}-not-found`,
          `No encontré un ${label} con el id ${id} en la hoja.`,
        );
      }
      if (tabInfo.sheetId === undefined) {
        throw new ApiError(
          500,
          'tab-id-missing',
          'No se pudo identificar la pestaña para eliminar la fila.',
        );
      }
      try {
        await client().spreadsheets.batchUpdate({
          spreadsheetId: spreadsheetId(),
          requestBody: {
            requests: [
              {
                deleteDimension: {
                  range: {
                    sheetId: tabInfo.sheetId,
                    dimension: 'ROWS',
                    startIndex: rowIndex + 1,
                    endIndex: rowIndex + 2,
                  },
                },
              },
            ],
          },
        });
      } catch (error) {
        throw mapGoogleError(error);
      }
    },
  };
}

const beatsRepo = tableRepository({
  tab: sheetTabName(),
  columns: BEAT_COLUMNS,
  sanitize: sanitizeBeatInput,
  ValidationError: BeatValidationError,
  invalidCode: 'invalid-beat',
  generateId: generateBeatId,
  toRow: beatToRow,
  fromRow: rowToBeat,
  label: 'beat',
});

const samplesRepo = tableRepository({
  tab: sampleTabName(),
  columns: SAMPLE_COLUMNS,
  sanitize: sanitizeSampleInput,
  ValidationError: SampleValidationError,
  invalidCode: 'invalid-sample',
  generateId: generateSampleId,
  toRow: sampleToRow,
  fromRow: rowToSample,
  label: 'sample',
});

export const listBeats = () => beatsRepo.list();
export const createBeat = (input) => beatsRepo.create(input);
export const updateBeat = (id, input) => beatsRepo.update(id, input);
export const deleteBeat = (id) => beatsRepo.remove(id);

export const listSamples = () => samplesRepo.list();
export const createSample = (input) => samplesRepo.create(input);
export const updateSample = (id, input) => samplesRepo.update(id, input);
export const deleteSample = (id) => samplesRepo.remove(id);

function mapGoogleError(error) {
  if (error instanceof ApiError) {
    return error;
  }
  const status = error?.response?.status ?? error?.code ?? 500;
  const raw = String(error?.message ?? '');
  if (status === 403 || /PERMISSION_DENIED|does not have access|caller does not have/i.test(raw)) {
    return new ApiError(
      403,
      'sheets-forbidden',
      'La cuenta de servicio no tiene permisos sobre la hoja. Compartila con el email de la cuenta de servicio como Editor.',
    );
  }
  if (status === 404 || /NOT_FOUND|Unable to parse range/i.test(raw)) {
    return new ApiError(
      404,
      'sheets-not-found',
      'No encontré la hoja de cálculo o la pestaña. Verificá GOOGLE_SHEET_ID y el nombre de la pestaña.',
    );
  }
  if (status === 401 || /UNAUTHENTICATED|invalid_grant|invalid_client/i.test(raw)) {
    return new ApiError(
      401,
      'sheets-credentials',
      'Las credenciales de la cuenta de servicio son inválidas. Revisá GOOGLE_SERVICE_ACCOUNT_EMAIL y GOOGLE_PRIVATE_KEY.',
    );
  }
  if (status === 429) {
    return new ApiError(
      429,
      'sheets-quota',
      'Google Sheets alcanzó el límite de peticiones por minuto. Esperá unos segundos y reintentá.',
    );
  }
  return new ApiError(
    502,
    'sheets-error',
    'Google Sheets respondió con un error inesperado. Revisá los logs en el dashboard de Vercel.',
  );
}
