const TOKEN_KEY = 'prodgived-vault.google-id-token';
const GSI_CALLBACK = 'vaultGsiOnload';
let gsiPromise = null;
let gsiInitialized = false;

export function readToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function storeToken(token) {
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch (error) {
    console.warn('No se pudo guardar el token de sesión.', error);
  }
}

export function clearToken() {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch (error) {
    console.warn('No se pudo limpiar el token de sesión.', error);
  }
}

function gsiReady() {
  if (window.google?.accounts?.id) {
    return Promise.resolve(window.google.accounts.id);
  }
  if (!gsiPromise) {
    gsiPromise = new Promise((resolve) => {
      window[GSI_CALLBACK] = () => resolve(window.google.accounts.id);
    });
  }
  return gsiPromise;
}

export async function renderSignInButton(element, clientId, onCredential) {
  if (!clientId) {
    throw new Error('El backend no devolvió GOOGLE_CLIENT_ID.');
  }
  const gsi = await gsiReady();
  gsi.initialize({
    client_id: clientId,
    use_fedcm_for_prompt: true,
    callback: (response) => {
      if (response.credential) {
        onCredential(response.credential);
      }
    },
  });
  gsiInitialized = true;
  gsi.renderButton(element, {
    theme: 'filled_black',
    size: 'large',
    shape: 'pill',
    text: 'signin_with',
    logo_alignment: 'left',
    width: 300,
  });
}

export function promptSilentSignIn() {
  if (!gsiInitialized) {
    return;
  }
  gsiReady()
    .then((gsi) => {
      try {
        gsi.prompt();
      } catch (error) {
        console.debug('Google One Tap no está disponible ahora.', error);
      }
    })
    .catch(() => undefined);
}

export function disableAutoSelect() {
  gsiReady()
    .then((gsi) => {
      try {
        gsi.disableAutoSelect();
      } catch (error) {
        console.debug('No se pudo desactivar la selección automática.', error);
      }
    })
    .catch(() => undefined);
}
