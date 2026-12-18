import { requireAuthorizedUser } from './_lib/auth.js';
import { ApiError, handleError, json, methodNotAllowed, readJsonBody } from './_lib/http.js';
import { createBeat, deleteBeat, listBeats, updateBeat } from './_lib/sheets.js';

function beatId(req) {
  const raw = req.query.id;
  const id = Array.isArray(raw) ? raw[0] : raw;
  if (typeof id !== 'string' || id.trim() === '') {
    throw new ApiError(400, 'missing-id', 'Falta el id del beat en la URL (?id=).');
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
      json(res, 200, await listBeats());
      return;
    }
    if (req.method === 'POST') {
      json(res, 201, { beat: await createBeat(readJsonBody(req)) });
      return;
    }
    const id = beatId(req);
    if (req.method === 'PUT') {
      json(res, 200, { beat: await updateBeat(id, readJsonBody(req)) });
      return;
    }
    await deleteBeat(id);
    json(res, 200, { ok: true, id });
  } catch (error) {
    handleError(res, error);
  }
}
