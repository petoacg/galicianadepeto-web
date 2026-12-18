import './theme';
import {startNativeTextScale} from './androidTextScale';
import {createRoot} from 'react-dom/client';
import App from './App';
import './app.css';
import {startRipples} from './ripple';
import {trackInputModality} from './layers';
import {startLaunches} from './launch';
import {updateAtLaunch} from './updates';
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
}
// Apple devices read in Apple's own letter (DESIGN.md › Typography); the rest keep Roboto.
if(/Macintosh|iPhone|iPad|iPod/.test(navigator.userAgent))document.documentElement.classList.add('apple');
if (/Android/i.test(navigator.userAgent)) {
  const root = document.documentElement;
  root.classList.add('android');
  // Chrome's WebAPK could not use the manifest colour for the system navigation bar before M153.
  const chrome = navigator.userAgent.match(/Chrome\/(\d+)/);
  if (chrome && Number(chrome[1]) < 153) root.classList.add('legacy-android-nav');
}
startLaunches();
void updateAtLaunch().then(applied=>{
 if(applied)return;
 createRoot(document.getElementById('root')!).render(<App/>);
 // The startup screen leaves after the first screen has painted. Its reduced-motion style keeps
 // the opacity fade but removes the moving loader and shortens the fade.
 requestAnimationFrame(()=>requestAnimationFrame(()=>{const splash=document.getElementById('gdp-splash');if(!splash)return;const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;splash.classList.add('out');setTimeout(()=>splash.remove(),reduce?180:260)}));
});
startRipples();
// 13 dic: en Android, manter o dedo nunha miniatura que é un botón abría o menú do navegador («Descargar imaxe»). Un control non ofrece iso; o texto e as imaxes de contido seguen como estaban.
document.addEventListener('contextmenu',e=>{const t=e.target as Element|null;if(t instanceof HTMLImageElement&&t.closest('button,[role=button],[data-ripple]'))e.preventDefault()});
trackInputModality();
