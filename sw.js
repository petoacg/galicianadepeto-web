// Service worker de la web publicada. build.mjs pone los valores de GDP_*.
const prefix = 'gdp-pages-';
const key = prefix + "e29d1ed64350";
// Lo que hace falta para abrir, y lo que además puede llegar después (PDF).
const startup = ["./","./index.html","./manifest.webmanifest","./icon-192.png","./icon-512.png","./icon.svg","./apple-touch-icon.png","./assets/app-RDTQCGOE.js","./assets/c-JLHOBUCF.js","./assets/c-3LRC6S4J.js","./assets/c-2P5HKEMD.js","./assets/c-N5NPJ364.js","./assets/c-VS3FDPHU.js","./assets/c-IARY4GV2.js","./assets/c-XDW5KKCC.js","./assets/c-L3KZDQK7.js","./assets/c-427Z5ASM.js","./assets/c-I3HQBHBH.js","./assets/c-YKG4BHBY.js","./assets/c-DOCILBHJ.js","./assets/c-W5K7WP46.js","./assets/c-4ZU7FBGR.js","./assets/c-VL6C23MM.js","./assets/c-B2DUOR57.js","./assets/c-PGQBCUBD.js","./assets/c-IZUS77KA.js","./assets/c-RA355ALG.js","./assets/c-HHMR3HCG.js","./assets/c-SWYAVIFW.js","./assets/c-WKT2M7N7.js","./assets/c-LOBQY57W.js","./assets/c-UMPGMLBE.js","./assets/app-E6FDFA58.css","./assets/transport-cdc5bc87.js","./fonts/Roboto-Android-708951ba.woff2","./fonts/MaterialSymbols-AndroidUI-846aab11.ttf","./fonts/MaterialSymbols-AndroidFilled-9d2efe1e.ttf"];
const kept = ["./assets/c-4ABTDGTZ.js","./assets/c-MSECQALX.js","./assets/c-SZNTHBN3.js","./assets/c-UW2PRYP5.js","./assets/c-VUZDMN6Q.js","./assets/c-YXSY325I.js","./fonts/NotoSans-Regular-b85c38ec.ttf"];
// Sin cualquiera de estos la app no abre o abre sin diseño: la copia sólo vale si están todos.
const essential = ["./assets/app-RDTQCGOE.js","./assets/c-JLHOBUCF.js","./assets/c-3LRC6S4J.js","./assets/c-2P5HKEMD.js","./assets/c-N5NPJ364.js","./assets/c-VS3FDPHU.js","./assets/c-IARY4GV2.js","./assets/c-XDW5KKCC.js","./assets/c-L3KZDQK7.js","./assets/c-427Z5ASM.js","./assets/c-I3HQBHBH.js","./assets/c-YKG4BHBY.js","./assets/c-DOCILBHJ.js","./assets/c-W5K7WP46.js","./assets/c-4ZU7FBGR.js","./assets/c-VL6C23MM.js","./assets/c-B2DUOR57.js","./assets/c-PGQBCUBD.js","./assets/c-IZUS77KA.js","./assets/c-RA355ALG.js","./assets/c-HHMR3HCG.js","./assets/c-SWYAVIFW.js","./assets/c-WKT2M7N7.js","./assets/c-LOBQY57W.js","./assets/c-UMPGMLBE.js","./assets/app-E6FDFA58.css","./assets/transport-cdc5bc87.js"];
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
