export function esc(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export function isSafeLink(value) {
  return typeof value === 'string' && /^https?:\/\//i.test(value.trim());
}

export async function copyToClipboard(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (error) {
    console.debug('Clipboard API no disponible, se intenta el método clásico.', error);
  }
  return legacyCopy(text);
}

function legacyCopy(text) {
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  try {
    textarea.select();
    return document.execCommand('copy');
  } catch (error) {
    console.debug('No se pudo copiar al portapapeles.', error);
    return false;
  } finally {
    textarea.remove();
  }
}
