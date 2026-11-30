// Looking for a new version of the app (service worker). The browser only checks on a full load,
// and the installed app on Android comes back from the background without reloading: so the app
// checks itself on every return to the foreground (at most once a minute), when the connection
// comes back, and when asked from Axustes.
export type UpdateState = 'idle' | 'checking' | 'latest' | 'ready' | 'error';

let registration: ServiceWorkerRegistration | undefined;
let state: UpdateState = 'idle';
let last = 0;
const listeners = new Set<() => void>();

function set(next: UpdateState) {state = next; for (const fn of listeners) fn();}
export const updateState = () => state;
export const updateRegistration = () => registration;
export function subscribeUpdate(fn: () => void) {listeners.add(fn); return () => {listeners.delete(fn);};}

/** A new worker has finished installing and waits for «Actualizar». */
export function markUpdateReady() {set('ready');}

export function setUpdateRegistration(reg: ServiceWorkerRegistration) {
  registration = reg;
  last = Date.now(); // registering already made the browser look
  if (reg.waiting && navigator.serviceWorker.controller) set('ready');
}

/** Asks the server for sw.js. With `manual`, every outcome is reported (Axustes shows it). */
export async function checkForUpdate(manual = false) {
  if (state === 'ready' || state === 'checking') return;
  if (!registration) {if (manual) set('error'); return;}
  last = Date.now();
  if (manual) set('checking');
  try {
    await registration.update();
    const worker = registration.installing;
    if (worker) await new Promise<void>(done => {
      const on = () => {if (worker.state === 'installed' || worker.state === 'redundant') {worker.removeEventListener('statechange', on); done();}};
      worker.addEventListener('statechange', on);
      on();
    });
    if (registration.waiting && navigator.serviceWorker.controller) set('ready');
    else if (manual) set('latest');
  } catch {
    if (manual) set('error');
  }
}

/** Back in the foreground or back online: look again if the last look is over a minute old. */
export function checkIfStale() {
  if (document.visibilityState === 'visible' && Date.now() - last > 60_000) void checkForUpdate();
}
