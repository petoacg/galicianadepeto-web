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
export function subscribeUpdate(fn: () => void) {listeners.add(fn); return () => {listeners.delete(fn);};}

/** A new worker has finished installing and waits for a safe opening. */
export function markUpdateReady() {set('ready');}

export function setUpdateRegistration(reg: ServiceWorkerRegistration) {
  registration = reg;
  last = Date.now(); // registering already made the browser look
  if (reg.waiting && navigator.serviceWorker.controller) set('ready');
}

/** Asks the server for sw.js. With `manual`, every outcome is reported (Axustes shows it). */
export async function checkForUpdate(manual = false) {
  if (state === 'ready') { if (manual) set('ready'); return; }
  if (state === 'checking') return;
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

// A fresh visit can use a waiting worker during the existing splash, without waiting for the network.
const APPLIED = 'gdp-update-applied';
let activating = false;
export async function activateWaiting(reg = registration): Promise<boolean> {
  const worker = reg?.waiting, sw = navigator.serviceWorker;
  if (!worker || !sw?.controller || activating || document.hidden || document.fullscreenElement) return false;
  activating = true;
  const root = document.getElementById('root')!;
  root.inert = true;
  root.setAttribute('aria-busy', 'true');
  const previous = sw.controller;
  const channel = new MessageChannel();
  return new Promise<boolean>(resolve => {
    let timer: ReturnType<typeof setTimeout>, settled = false;
    const finish = (applied: boolean) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      sw.removeEventListener('controllerchange', changed);
      channel.port1.close();
      if (applied) {
        try { sessionStorage.setItem(APPLIED, '1'); } catch { /* version tracking still works */ }
        location.reload();
      } else {
        root.inert = false;
        root.removeAttribute('aria-busy');
        activating = false;
      }
      resolve(applied);
    };
    const changed = () => { if (sw.controller && sw.controller !== previous) finish(true); };
    sw.addEventListener('controllerchange', changed);
    channel.port1.onmessage = event => {
      if (!event.data) { finish(false); return; }
      clearTimeout(timer);
      timer = setTimeout(() => finish(false), 10_000);
    };
    timer = setTimeout(() => finish(false), 1500);
    try { worker.postMessage({type: 'AUTO_ACTIVATE', deadline: Date.now() + 1200}, [channel.port2]); }
    catch { finish(false); }
  });
}

export async function updateAtLaunch(): Promise<boolean> {
  if (!navigator.serviceWorker?.controller) return false;
  try {
    const reg = await Promise.race([navigator.serviceWorker.getRegistration(), new Promise<undefined>(resolve => setTimeout(resolve, 200))]);
    return await activateWaiting(reg);
  } catch { return false; }
}

export function versionChanged(version: string): boolean {
  let applied = false;
  try {
    applied = sessionStorage.getItem(APPLIED) === '1';
    sessionStorage.removeItem(APPLIED);
    const previous = localStorage.getItem('gdp-last-seen-version');
    localStorage.setItem('gdp-last-seen-version', version);
    return applied || !!previous && previous !== version;
  } catch { return applied; }
}
