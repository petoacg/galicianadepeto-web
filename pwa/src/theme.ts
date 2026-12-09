/**
 * Axustes › Tema: dark unless the user picks light or «Como o teléfono» (Pedro, 9 dec: start dark by default).
 * The choice is a data-theme on <html>; app.css keys its light palette on it. The reader stays dark.
 */
export type Theme = 'system' | 'light' | 'dark';
const KEY = 'ui_theme';

export function theme(): Theme {
  try { const v = localStorage.getItem(KEY); return v === 'light' || v === 'system' ? v : 'dark'; } catch { return 'dark'; }
}

/** Whether the screens are light now, by choice or by the phone. */
export function isLight(): boolean {
  const t = theme();
  return t === 'system' ? matchMedia('(prefers-color-scheme: light)').matches : t === 'light';
}

function apply(t: Theme) {
  const root = document.documentElement;
  // The whole screen changes palette in one frame: no chip or switch fading from the old colours (Emil).
  root.dataset.themeSwitching = '';
  if (t === 'system') delete root.dataset.theme; else root.dataset.theme = t;
  requestAnimationFrame(() => requestAnimationFrame(() => delete root.dataset.themeSwitching));
  window.dispatchEvent(new Event('gdpeto-theme'));
}

export function chooseTheme(t: Theme) {
  try { localStorage.setItem(KEY, t); } catch { /* applies for this visit */ }
  apply(t);
}

if (typeof document !== 'undefined') apply(theme());
