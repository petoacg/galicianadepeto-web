import './theme';
import {startNativeTextScale} from './androidTextScale';
import {createRoot} from 'react-dom/client';
import App from './App';
import './app.css';
import {startRipples} from './ripple';
import {trackInputModality} from './layers';
import {startLaunches} from './launch';
import {unlocked,showGate} from './gate';
startNativeTextScale([0.1, 0.15, 0.2, 0.25, 0.4, 0.5, 11.0, 12.0, 12.8, 13.6, 14.0, 14.4, 14.8, 15.2, 16, 16.8, 17.2, 17.6, 18.4, 19.2, 20.0, 20.8, 22.0, 23.2, 24, 28.0, 30.4, 32.0, 34.0, 36.0, 40.0]);
// Browser controls and Fullscreen API transitions can resize the visible area before CSS viewport
// units settle; some browsers signal the latter with fullscreenchange but no visualViewport resize.
const viewport = window.visualViewport;
if (viewport) {
  // The variable is inherited by the whole page, so every change restyles everything: write it at
  // most once a frame, and only when the height really changed (animation-performance).
  let last = '', queued = 0;
  const updateVisibleHeight = () => {
    queued = 0;
    const next = `${Math.round(viewport.height)}px`;
    if (viewport.scale === 1 && next !== last) {
      last = next;
      document.documentElement.style.setProperty('--visible-height', next);
    }
  };
  const scheduleVisibleHeight = () => {
    if (!queued) queued = requestAnimationFrame(updateVisibleHeight);
  };
  viewport.addEventListener('resize', scheduleVisibleHeight);
  window.addEventListener('resize', scheduleVisibleHeight);
  window.addEventListener('orientationchange', scheduleVisibleHeight);
  document.addEventListener('fullscreenchange', scheduleVisibleHeight);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    if (queued) cancelAnimationFrame(queued);
    queued = 0;
    scheduleVisibleHeight();
  });
  updateVisibleHeight();
  // The on-screen keyboard is up when a field has focus and the visible height has dropped well
  // below the tallest seen at this width. Then the tab bar steps aside, as on a phone's own apps.
  const tallest = new Map<number, number>();
  let keyboardQueued = 0;
  const updateKeyboard = () => {
    keyboardQueued = 0;
    const width = Math.round(window.innerWidth), height = viewport.height, top = Math.max(tallest.get(width) || 0, height);
    tallest.set(width, top);
    const field = document.activeElement, typing = field instanceof HTMLElement && (field.matches('input:not([type=checkbox]):not([type=radio]):not([type=range]),textarea,select') || field.isContentEditable);
    document.documentElement.classList.toggle('keyboard', typing && top - height > 120);
  };
  const scheduleKeyboard = () => { if (!keyboardQueued) keyboardQueued = requestAnimationFrame(updateKeyboard); };
  viewport.addEventListener('resize', scheduleKeyboard);
  document.addEventListener('focusin', scheduleKeyboard);
  document.addEventListener('focusout', scheduleKeyboard);
  updateKeyboard();
}
// Apple devices read in Apple's own letter (DESIGN.md › Typography); the rest keep Roboto.
if(/Macintosh|iPhone|iPad|iPod/.test(navigator.userAgent))document.documentElement.classList.add('apple');
// Closed to the public while it is unfinished (gate.ts): without the key, only a quiet page.
void unlocked().then(open=>{
 if(!open){showGate();return}
 startLaunches();
 createRoot(document.getElementById('root')!).render(<App/>);
 startRipples();
 trackInputModality();
 // The startup screen leaves with a short fade once the first screen has been painted.
 requestAnimationFrame(()=>requestAnimationFrame(()=>{const splash=document.getElementById('gdp-splash');if(!splash)return;splash.classList.add('out');setTimeout(()=>splash.remove(),260)}));
});
