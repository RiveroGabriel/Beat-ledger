export class ApiError extends Error {
  constructor(status, body) {
    super(body?.message || `Error HTTP ${status}`);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
  }
}

export function errorMessage(error, fallback) {
  if (error instanceof ApiError) {
    return error.body?.message || `Error HTTP ${error.status}`;
  }
  return fallback;
}

async function request(path, { method = 'GET', token, body } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  let response;
  try {
    response = await fetch(path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, { message: 'No hay conexión con el servidor.' });
  }
  const raw = await response.text();
  let data = null;
  if (raw.trim() !== '') {
    try {
      data = JSON.parse(raw);
    } catch (error) {
      console.debug('Respuesta no JSON del servidor.', error);
    }
  }
  if (!response.ok) {
    throw new ApiError(response.status, data);
  }
  return data;
}

export async function getConfig() {
  try {
    const response = await fetch('/api/config');
    if (!response.ok) return null;
    const data = await response.json();
    if (typeof data?.configured !== 'boolean') return null;
    return {
      configured: data.configured,
      clientId: typeof data.clientId === 'string' && data.clientId !== '' ? data.clientId : null,
      sheetTab: typeof data.sheetTab === 'string' && data.sheetTab !== '' ? data.sheetTab : 'Beats',
      sampleTab:
        typeof data.sampleTab === 'string' && data.sampleTab !== '' ? data.sampleTab : 'Samples',
      allowedEmail:
        typeof data.allowedEmail === 'string' && data.allowedEmail !== ''
          ? data.allowedEmail
          : null,
    };
  } catch {
    return null;
  }
}

export function listBeats(token) {
  return request('/api/beats', { token });
}

export function createBeat(token, beat) {
  return request('/api/beats', { method: 'POST', token, body: beat }).then((data) => data.beat);
}

export function updateBeat(token, id, beat) {
  return request(`/api/beats?id=${encodeURIComponent(id)}`, {
    method: 'PUT',
    token,
    body: beat,
  }).then((data) => data.beat);
}

export function deleteBeat(token, id) {
  return request(`/api/beats?id=${encodeURIComponent(id)}`, { method: 'DELETE', token });
}

export function listSamples(token) {
  return request('/api/samples', { token });
}

export function createSample(token, sample) {
  return request('/api/samples', { method: 'POST', token, body: sample }).then(
    (data) => data.sample,
  );
}

export function updateSample(token, id, sample) {
  return request(`/api/samples?id=${encodeURIComponent(id)}`, {
    method: 'PUT',
    token,
    body: sample,
  }).then((data) => data.sample);
}

export function deleteSample(token, id) {
  return request(`/api/samples?id=${encodeURIComponent(id)}`, { method: 'DELETE', token });
}
