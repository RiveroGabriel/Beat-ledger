import { requireAuthorizedUser } from './_lib/auth.js';
import { ApiError, handleError, json, methodNotAllowed, readJsonBody } from './_lib/http.js';
import { createSample, deleteSample, listSamples, updateSample } from './_lib/sheets.js';

function sampleId(req) {
  const raw = req.query.id;
  const id = Array.isArray(raw) ? raw[0] : raw;
  if (typeof id !== 'string' || id.trim() === '') {
    throw new ApiError(400, 'missing-id', 'Falta el id del sample en la URL (?id=).');
  }
  return id;
}

export default async function handler(req, res) {
  if (
    req.method !== 'GET' &&
    req.method !== 'POST' &&
    req.method !== 'PUT' &&
    req.method !== 'DELETE'
  ) {
    methodNotAllowed(res, 'GET, POST, PUT, DELETE');
    return;
  }
  try {
    await requireAuthorizedUser(req);
    if (req.method === 'GET') {
      json(res, 200, await listSamples());
      return;
    }
    if (req.method === 'POST') {
      json(res, 201, { sample: await createSample(readJsonBody(req)) });
      return;
    }
    const id = sampleId(req);
    if (req.method === 'PUT') {
      json(res, 200, { sample: await updateSample(id, readJsonBody(req)) });
      return;
    }
    await deleteSample(id);
    json(res, 200, { ok: true, id });
  } catch (error) {
    handleError(res, error);
  }
}
