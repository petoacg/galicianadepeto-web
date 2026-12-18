/**
 * Axustes › Tema: dark unless the user picks light or «Como o teléfono» (Pedro, 9 dec: start dark by default).
 * The choice is a data-theme on <html>; app.css keys its light palette on it.
 */
export type Theme = 'system' | 'light' | 'dark';
const KEY = 'ui_theme';

export function theme(): Theme {
  try { const v = localStorage.getItem(KEY); return v === 'light' || v === 'system' ? v : 'dark'; } catch { return 'dark'; }
}

/** Publish the same resolved palette to the browser and the installed window. */
function syncBars() {
  const style = getComputedStyle(document.documentElement);
  const light = style.colorScheme === 'light';
  const surface = style.getPropertyValue('--md-surface').trim();
  if (surface) document.querySelector('meta[name=theme-color]')?.setAttribute('content', surface);
  document.querySelector('meta[name=color-scheme]')?.setAttribute('content', light ? 'light' : 'dark');
  document.querySelector('meta[name=apple-mobile-web-app-status-bar-style]')?.setAttribute('content', light ? 'default' : 'black');
}

function apply(t: Theme) {
  const root = document.documentElement;
  // The whole screen changes palette in one frame: no chip or switch fading from the old colours.
  root.dataset.themeSwitching = '';
  if (t === 'system') delete root.dataset.theme; else root.dataset.theme = t;
  requestAnimationFrame(() => requestAnimationFrame(() => delete root.dataset.themeSwitching));
  syncBars();
}

export function chooseTheme(t: Theme) {
  try { localStorage.setItem(KEY, t); } catch { /* applies for this visit */ }
  apply(t);
}

if (typeof document !== 'undefined') {
  apply(theme());
  matchMedia('(prefers-color-scheme: light)').addEventListener('change', syncBars);
  window.addEventListener('pageshow', syncBars);
  window.addEventListener('storage', event => { if (!event.key || event.key === KEY) apply(theme()); });
}
