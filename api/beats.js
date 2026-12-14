import { requireAuthorizedUser } from './_lib/auth.js';
import { handleError, json, methodNotAllowed, readJsonBody } from './_lib/http.js';
import { createBeat, listBeats } from './_lib/sheets.js';

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    methodNotAllowed(res, 'GET, POST');
    return;
  }
  try {
    await requireAuthorizedUser(req);
    if (req.method === 'GET') {
      json(res, 200, await listBeats());
      return;
    }
    json(res, 201, { beat: await createBeat(readJsonBody(req)) });
  } catch (error) {
    handleError(res, error);
  }
}
