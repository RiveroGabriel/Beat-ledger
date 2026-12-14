const REQUIRED_VARS = [
  'GOOGLE_SERVICE_ACCOUNT_EMAIL',
  'GOOGLE_PRIVATE_KEY',
  'GOOGLE_SHEET_ID',
  'GOOGLE_CLIENT_ID',
  'GOOGLE_ALLOWED_EMAIL',
];

export function isBackendConfigured() {
  return REQUIRED_VARS.every((name) => Boolean(process.env[name]));
}

export function missingEnvVars() {
  return REQUIRED_VARS.filter((name) => !process.env[name]);
}

export function sheetTabName() {
  return process.env.GOOGLE_SHEET_TAB || 'Beats';
}

export function sampleTabName() {
  return process.env.GOOGLE_SAMPLE_TAB || 'Samples';
}

export function spreadsheetId() {
  return process.env.GOOGLE_SHEET_ID;
}

export function serviceAccountEmail() {
  return process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
}

export function privateKey() {
  return (process.env.GOOGLE_PRIVATE_KEY || '').replace(/\\n/g, '\n').trim();
}
