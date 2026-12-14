import { requireAuthorizedUser } from './_lib/auth.js';
import { handleError, json, methodNotAllowed, readJsonBody } from './_lib/http.js';
import { createSample, listSamples } from './_lib/sheets.js';

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    methodNotAllowed(res, 'GET, POST');
    return;
  }
  try {
    await requireAuthorizedUser(req);
    if (req.method === 'GET') {
      json(res, 200, await listSamples());
      return;
    }
    json(res, 201, { sample: await createSample(readJsonBody(req)) });
  } catch (error) {
    handleError(res, error);
  }
}
