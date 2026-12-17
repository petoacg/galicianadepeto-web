// Service worker de la web publicada. build.mjs pone los valores de GDP_*.
const prefix = 'gdp-pages-';
const key = prefix + "fd352b944ecb";
// Lo que hace falta para abrir, y lo que además puede llegar después (PDF).
const startup = ["./","./index.html","./manifest.webmanifest","./icon-192.png","./icon-512.png","./icon.svg","./apple-touch-icon.png","./assets/app-US275E2J.js","./assets/c-JLHOBUCF.js","./assets/c-SEMJDITR.js","./assets/c-PH2IBS2O.js","./assets/c-IVED2XZM.js","./assets/c-LSHILW3C.js","./assets/c-JOOWCBUS.js","./assets/c-427Z5ASM.js","./assets/c-I3HQBHBH.js","./assets/c-RCMC4NUQ.js","./assets/c-XMOX64LM.js","./assets/c-2J6V7TAQ.js","./assets/c-DOCILBHJ.js","./assets/c-MIS4HS73.js","./assets/c-LQXSROED.js","./assets/c-GY5YQMSN.js","./assets/c-2XQJRQMA.js","./assets/c-M5ZBV57B.js","./assets/c-XJWO7RYU.js","./assets/c-VMNITBZY.js","./assets/c-LJP7ZWW3.js","./assets/c-3FTIDURE.js","./assets/c-C26YHQIH.js","./assets/c-TDAJMEQ3.js","./assets/c-JPPJUHD4.js","./assets/app-E6FDFA58.css","./assets/transport-a4802d04.js","./fonts/Roboto-Android-708951ba.woff2","./fonts/MaterialSymbols-AndroidUI-846aab11.ttf","./fonts/MaterialSymbols-AndroidFilled-9d2efe1e.ttf"];
const kept = ["./assets/c-4ABTDGTZ.js","./assets/c-D4TZVFI5.js","./assets/c-EHDRM2U6.js","./assets/c-MSECQALX.js","./assets/c-UW2PRYP5.js","./assets/c-VD2IU4DD.js","./assets/reco-08fb7c23a9bf.webp","./assets/reco-276233662fca.webp","./assets/reco-2c6b31c50957.webp","./assets/reco-3221dd70d96e.webp","./assets/reco-5e1aef041972.webp","./assets/reco-bf1bba04cc1f.webp","./assets/reco-d0c6abe6df57.webp","./assets/reco-f89c6e703eb8.webp","./fonts/NotoSans-Regular-b85c38ec.ttf"];
// Sin cualquiera de estos la app no abre o abre sin diseño: la copia sólo vale si están todos.
const essential = ["./assets/app-US275E2J.js","./assets/c-JLHOBUCF.js","./assets/c-SEMJDITR.js","./assets/c-PH2IBS2O.js","./assets/c-IVED2XZM.js","./assets/c-LSHILW3C.js","./assets/c-JOOWCBUS.js","./assets/c-427Z5ASM.js","./assets/c-I3HQBHBH.js","./assets/c-RCMC4NUQ.js","./assets/c-XMOX64LM.js","./assets/c-2J6V7TAQ.js","./assets/c-DOCILBHJ.js","./assets/c-MIS4HS73.js","./assets/c-LQXSROED.js","./assets/c-GY5YQMSN.js","./assets/c-2XQJRQMA.js","./assets/c-M5ZBV57B.js","./assets/c-XJWO7RYU.js","./assets/c-VMNITBZY.js","./assets/c-LJP7ZWW3.js","./assets/c-3FTIDURE.js","./assets/c-C26YHQIH.js","./assets/c-TDAJMEQ3.js","./assets/c-JPPJUHD4.js","./assets/app-E6FDFA58.css","./assets/transport-a4802d04.js"];
const hashed = url => url.pathname.includes('/assets/') || url.pathname.includes('/fonts/');

// Los archivos con huella no cambian nunca: si la versión anterior ya los tiene, no se vuelven a
// descargar. El resto se pide sin pasar por la copia de 10 minutos del navegador.
async function fill(cache, path) {
  const url = new URL(path, self.location.href);
  const known = hashed(url) ? await caches.match(url.href) : undefined;
  const response = known || await fetch(new Request(url.href, {cache: 'reload'}));
  if (!response.ok) throw Error(path + ': ' + response.status);
  await cache.put(url.href, response);
}
// Sólo lo esencial hace fallar la instalación: un icono o una fuente que no llega no debe impedir tener la app sin conexión.
self.addEventListener('install', event => event.waitUntil(
  caches.open(key).then(async cache => {
    const results = await Promise.allSettled(startup.map(path => fill(cache, path)));
    const failed = startup.filter((path, i) => results[i].status === 'rejected' && (essential.includes(path) || path === './' || path === './index.html'));
    if (failed.length) throw results[startup.indexOf(failed[0])].reason;
  })));

// The app's "Actualizar" button asks the waiting worker to take over (as the gateway build's sw does).
self.addEventListener('message', event => { if (event.data && event.data.type === 'ACTIVATE') self.skipWaiting(); });

// Al actualizar se conservan las piezas opcionales que siguen siendo las mismas (las del PDF).
async function tidy() {
  const cache = await caches.open(key);
  for (const path of kept) {
    const href = new URL(path, self.location.href).href;
    if (await cache.match(href)) continue;
    const old = await caches.match(href);
    if (old) await cache.put(href, old);
  }
  const names = await caches.keys();
  await Promise.all(names.filter(name => name.startsWith(prefix) && name !== key).map(name => caches.delete(name)));
  await self.clients.claim();
}
self.addEventListener('activate', event => event.waitUntil(tidy()));

// La app se abre con la copia guardada, sin esperar a la red. La versión nueva la busca el navegador
// por detrás (sw.js) y se ofrece con «Actualizar». Sin copia completa, se pide a la red.
async function open(request) {
  const cache = await caches.open(key);
  const [page, ...files] = await Promise.all(['./', ...essential].map(path => cache.match(path)));
  if (page && files.every(Boolean)) return page;
  try { return await fetch(request); } catch { return page || Response.error(); }
}
// No network: an ordinary «gateway timeout» answer. The image or script fails as it would without a
// service worker, and Safari reports nothing (a rejected fetch or Response.error() it logs as a page error).
const offline = () => new Response('', {status: 504, statusText: 'Sen rede'});
async function asset(request) {
  const cache = await caches.open(key);
  const hit = await cache.match(request) || await caches.match(request);
  if (hit) return hit;
  const response = await fetch(request).catch(offline);
  if (response.ok) { const copy = response.clone(); cache.put(request, copy).catch(() => {}); }
  return response;
}
// «Tal día»: as portadas propias (hoxe/mini/) non cambian; unha vez vistas ábrense ao momento e sen rede.
// Van á parte, para que unha versión nova non as borre; quedan as 30 últimas.
async function cover(request) {
  const cache = await caches.open('gdp-portadas');
  const hit = await cache.match(request);
  if (hit) return hit;
  // A cover never seen, without network: «Sen miniatura», with no error in the page.
  const response = await fetch(request).catch(offline);
  if (response.ok) {
    await cache.put(request, response.clone()).catch(() => {});
    const keys = await cache.keys();
    await Promise.all(keys.slice(0, Math.max(0, keys.length - 30)).map(old => cache.delete(old)));
  }
  return response;
}
const home = new URL('./', self.location.href).pathname;
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || !url.href.startsWith(self.registration.scope)) return;
  if (request.mode === 'navigate') {
    if (url.pathname === home || url.pathname === home + 'index.html') event.respondWith(open(request));
    // Otra dirección de la web sin red: la app guardada en lugar de la página de error del navegador.
    else event.respondWith(fetch(request).catch(() => open(request)));
  } else if (hashed(url)) event.respondWith(asset(request));
  else if (url.pathname.startsWith(home + 'hoxe/mini/')) event.respondWith(cover(request));
});
