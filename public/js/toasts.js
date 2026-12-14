import { icon } from './icons.js';

const TOAST_ICONS = { success: 'check', error: 'alert', info: 'info' };

export function toast(message, type = 'success') {
  const root = document.getElementById('toasts');
  if (!root) return;
  const element = document.createElement('div');
  element.className = `toast toast-${type}`;
  element.innerHTML = `${icon(TOAST_ICONS[type] ?? 'info', 14)}<span></span>`;
  element.querySelector('span').textContent = message;
  element.addEventListener('click', () => element.remove());
  root.appendChild(element);
  setTimeout(() => element.remove(), 3200);
}
