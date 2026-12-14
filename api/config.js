import { isBackendConfigured, missingEnvVars, sampleTabName, sheetTabName } from './_lib/env.js';
import { handleError, json, methodNotAllowed } from './_lib/http.js';

export default function handler(req, res) {
  try {
    if (req.method !== 'GET') {
      methodNotAllowed(res, 'GET');
      return;
    }
    const configured = isBackendConfigured();
    json(res, 200, {
      configured,
      clientId: process.env.GOOGLE_CLIENT_ID ?? null,
      sheetTab: sheetTabName(),
      sampleTab: sampleTabName(),
      allowedEmail: process.env.GOOGLE_ALLOWED_EMAIL ?? null,
      ...(configured ? {} : { missing: missingEnvVars() }),
    });
  } catch (error) {
    handleError(res, error);
  }
}
