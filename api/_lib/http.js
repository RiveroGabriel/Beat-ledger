export class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

export function json(res, status, body) {
  res.status(status).json(body);
}

export function fail(res, status, code, message) {
  json(res, status, { error: code, message });
}

export function handleError(res, err) {
  if (err instanceof ApiError) {
    fail(res, err.status, err.code, err.message);
    return;
  }
  console.error('[prodgived-vault api]', err);
  fail(
    res,
    500,
    'internal-error',
    'Error inesperado del servidor. Revisá los logs de la función en el dashboard de Vercel.',
  );
}

export function methodNotAllowed(res, allowed) {
  res.setHeader('Allow', allowed);
  fail(res, 405, 'method-not-allowed', `Método no permitido. Usá: ${allowed}.`);
}

export function readJsonBody(req) {
  const body = req.body;
  if (typeof body === 'object' && body !== null) return body;
  if (typeof body === 'string' && body.trim() !== '') {
    try {
      const parsed = JSON.parse(body);
      if (typeof parsed === 'object' && parsed !== null) return parsed;
    } catch (error) {
      console.debug('El body recibido no es JSON válido.', error);
    }
  }
  return {};
}
