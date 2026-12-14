import { CONNECTION_LABELS } from './render.js';

const $ = (id) => document.getElementById(id);

let confirmCallback = null;

export function bindDialogs({ onVerify, onSignOut }) {
  $('btn-confirm-cancel').addEventListener('click', closeConfirm);
  $('confirm-modal').addEventListener('click', (event) => {
    if (event.target === $('confirm-modal')) {
      closeConfirm();
    }
  });
  $('btn-confirm-delete').addEventListener('click', () => {
    const callback = confirmCallback;
    closeConfirm();
    callback?.();
  });

  $('btn-settings-close').addEventListener('click', closeSettings);
  $('settings-modal').addEventListener('click', (event) => {
    if (event.target === $('settings-modal')) {
      closeSettings();
    }
  });
  $('btn-verify').addEventListener('click', onVerify);
  $('btn-signout').addEventListener('click', onSignOut);
}

export function openConfirm({ name, onConfirm }) {
  confirmCallback = onConfirm;
  $('confirm-name').textContent = name;
  $('confirm-modal').hidden = false;
}

export function closeConfirm() {
  $('confirm-modal').hidden = true;
  confirmCallback = null;
}

export function isConfirmOpen() {
  return !$('confirm-modal').hidden;
}

export function openSettings(state) {
  const chip = $('s-connection');
  chip.className = `pill-mode ${state.connection}`;
  chip.textContent = CONNECTION_LABELS[state.connection] ?? 'Sesión requerida';
  $('s-note').hidden = state.connection !== 'demo';
  $('s-backend').textContent = state.config?.backendAvailable ? 'Sí' : 'No (solo frontend)';
  $('s-tab').textContent = state.config?.sheetTab ?? 'Beats';
  $('s-sample-tab').textContent = state.config?.sampleTab ?? 'Samples';
  $('s-email').textContent = state.config?.allowedEmail ?? 'No configurada';
  $('s-count').textContent = state.beats.length;
  $('s-samples-count').textContent = state.samples.length;
  $('btn-signout').hidden = state.connection === 'demo';
  $('settings-modal').hidden = false;
}

export function closeSettings() {
  $('settings-modal').hidden = true;
}

export function isSettingsOpen() {
  return !$('settings-modal').hidden;
}
