import { OAuth2Client } from 'google-auth-library';
import { isBackendConfigured } from './env.js';
import { ApiError } from './http.js';

export async function requireAuthorizedUser(req) {
  if (!isBackendConfigured()) {
    throw new ApiError(
      503,
      'backend-not-configured',
      'El backend no tiene las credenciales de Google configuradas.',
    );
  }
  const authorization = req.headers.authorization ?? '';
  const token = authorization.startsWith('Bearer ') ? authorization.slice(7).trim() : '';
  if (token === '') {
    throw new ApiError(
      401,
      'missing-token',
      'Necesitás iniciar sesión con Google para usar el vault.',
    );
  }
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const client = new OAuth2Client(clientId);
  let payload;
  try {
    payload = (await client.verifyIdToken({ idToken: token, audience: clientId })).getPayload();
  } catch (error) {
    console.warn('Verificación de ID token fallida.', error);
    throw new ApiError(
      401,
      'invalid-token',
      'Tu sesión no es válida o expiró. Volvé a iniciar sesión.',
    );
  }
  if (!payload || !payload.email || !payload.email_verified) {
    throw new ApiError(
      403,
      'email-not-verified',
      'La cuenta de Google no tiene un email verificado.',
    );
  }
  const allowed = (process.env.GOOGLE_ALLOWED_EMAIL ?? '').trim().toLowerCase();
  if (payload.email.toLowerCase() !== allowed) {
    throw new ApiError(
      403,
      'forbidden',
      'Esta cuenta de Google no está autorizada a usar Prod.Gived Vault.',
    );
  }
}
