import { renderSignInButton } from './auth.js';

const $ = (id) => document.getElementById(id);

export function showLogin(config, onCredential) {
  const email = config?.allowedEmail;
  $('login-email').hidden = !email;
  if (email) {
    $('login-email-text').textContent = email;
  }
  $('login-error').hidden = true;
  $('login').hidden = false;
  renderSignInButton($('gsi'), config?.clientId, onCredential).catch((error) => {
    console.error('Error al renderizar el login de Google.', error);
    $('login-error').hidden = false;
  });
}
