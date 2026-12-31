// Service worker de la web publicada. build.mjs pone los valores de GDP_*.
const prefix = 'gdp-pages-';
const key = prefix + "2ac95e9b6e7a";
// Lo que hace falta para abrir, y lo que además puede llegar después (PDF).
const startup = ["./","./index.html","./manifest.webmanifest","./icon-any-192.png","./icon-any-512.png","./icon-192.png","./icon-512.png","./icon.svg","./apple-touch-icon.png","./assets/app-UCD4LRTF.js","./assets/c-UNI6EBAS.js","./assets/c-EV4QZ2IF.js","./assets/c-I2ATSAZN.js","./assets/c-6QCFMR4E.js","./assets/c-HDYSX3O2.js","./assets/c-QXWC5DYG.js","./assets/c-5XFANLTS.js","./assets/c-5DTTX7HH.js","./assets/c-Z253YMIV.js","./assets/c-427Z5ASM.js","./assets/c-ECEHCLD5.js","./assets/c-Z35Y6KFE.js","./assets/c-GNL5FX27.js","./assets/c-MF3F44LJ.js","./assets/c-DOCILBHJ.js","./assets/c-3K55TNTM.js","./assets/c-WZQT7QET.js","./assets/c-6ENSOKGM.js","./assets/c-WU27MQIQ.js","./assets/c-YDAWLDKK.js","./assets/c-EN4MQ4TI.js","./assets/c-75HMA2F5.js","./assets/c-PA5GVID4.js","./assets/c-MPAZ6MAZ.js","./assets/c-PS5IK7OI.js","./assets/c-BYEX2OFX.js","./assets/c-RNHN6FKY.js","./assets/c-3HN7OU4I.js","./assets/c-2RRNXCFR.js","./assets/c-I3HQBHBH.js","./assets/c-XGD24BVU.js","./assets/c-XXVJGMYG.js","./assets/c-ROVEZTMU.js","./assets/c-F56W7AUS.js","./assets/c-SZEMRBNH.js","./assets/c-NUPQ6VXV.js","./assets/c-TIRUDVBB.js","./assets/c-NFSH3WD4.js","./assets/c-QGHGTQH6.js","./assets/c-F75HXWHA.js","./assets/c-DHYIPLFR.js","./assets/c-ZAMWW3AB.js","./assets/app-2C6E5A94.css","./assets/transport-532a3c19.js","./fonts/Roboto-Android-708951ba.woff2","./fonts/MaterialSymbols-AndroidUI-846aab11.ttf","./fonts/MaterialSymbols-AndroidFilled-9d2efe1e.ttf"];
const pdfPrefix = "./assets/pdf-6.5.438/";
const compactKept = ["./assets/app-19248D28.css","./assets/app-95B81F42.css","./assets/app-980C0F0A.css","./assets/app-982FC867.css","./assets/app-DA1E77D1.css","./assets/app-E00D8043.css","./assets/c-2ILLFKI3.js","./assets/c-4BB2AEP4.js","./assets/c-6BLKMTOC.js","./assets/c-7WUS4J6Q.js","./assets/c-AEREHYH5.js","./assets/c-ERST4UAW.js","./assets/c-HTBEZ3F3.js","./assets/c-JCO3DLVY.js","./assets/c-KQAXJTHB.js","./assets/c-L33M2ETH.js","./assets/c-MSECQALX.js","./assets/c-T3MHMQ6G.js","./assets/c-UPMNC3IV.js","./assets/c-Y2SUDM4T.js","./assets/c-Z4WUXB7G.js","./assets/c-Z72BCVRE.js","./assets/c-ZMBWA7D2.js","@LICENSE","@cmaps/78-EUC-H.bcmap","@cmaps/78-EUC-V.bcmap","@cmaps/78-H.bcmap","@cmaps/78-RKSJ-H.bcmap","@cmaps/78-RKSJ-V.bcmap","@cmaps/78-V.bcmap","@cmaps/78ms-RKSJ-H.bcmap","@cmaps/78ms-RKSJ-V.bcmap","@cmaps/83pv-RKSJ-H.bcmap","@cmaps/90ms-RKSJ-H.bcmap","@cmaps/90ms-RKSJ-V.bcmap","@cmaps/90msp-RKSJ-H.bcmap","@cmaps/90msp-RKSJ-V.bcmap","@cmaps/90pv-RKSJ-H.bcmap","@cmaps/90pv-RKSJ-V.bcmap","@cmaps/Add-H.bcmap","@cmaps/Add-RKSJ-H.bcmap","@cmaps/Add-RKSJ-V.bcmap","@cmaps/Add-V.bcmap","@cmaps/Adobe-CNS1-0.bcmap","@cmaps/Adobe-CNS1-1.bcmap","@cmaps/Adobe-CNS1-2.bcmap","@cmaps/Adobe-CNS1-3.bcmap","@cmaps/Adobe-CNS1-4.bcmap","@cmaps/Adobe-CNS1-5.bcmap","@cmaps/Adobe-CNS1-6.bcmap","@cmaps/Adobe-CNS1-UCS2.bcmap","@cmaps/Adobe-GB1-0.bcmap","@cmaps/Adobe-GB1-1.bcmap","@cmaps/Adobe-GB1-2.bcmap","@cmaps/Adobe-GB1-3.bcmap","@cmaps/Adobe-GB1-4.bcmap","@cmaps/Adobe-GB1-5.bcmap","@cmaps/Adobe-GB1-UCS2.bcmap","@cmaps/Adobe-Japan1-0.bcmap","@cmaps/Adobe-Japan1-1.bcmap","@cmaps/Adobe-Japan1-2.bcmap","@cmaps/Adobe-Japan1-3.bcmap","@cmaps/Adobe-Japan1-4.bcmap","@cmaps/Adobe-Japan1-5.bcmap","@cmaps/Adobe-Japan1-6.bcmap","@cmaps/Adobe-Japan1-UCS2.bcmap","@cmaps/Adobe-Korea1-0.bcmap","@cmaps/Adobe-Korea1-1.bcmap","@cmaps/Adobe-Korea1-2.bcmap","@cmaps/Adobe-Korea1-UCS2.bcmap","@cmaps/B5-H.bcmap","@cmaps/B5-V.bcmap","@cmaps/B5pc-H.bcmap","@cmaps/B5pc-V.bcmap","@cmaps/CNS-EUC-H.bcmap","@cmaps/CNS-EUC-V.bcmap","@cmaps/CNS1-H.bcmap","@cmaps/CNS1-V.bcmap","@cmaps/CNS2-H.bcmap","@cmaps/CNS2-V.bcmap","@cmaps/ETHK-B5-H.bcmap","@cmaps/ETHK-B5-V.bcmap","@cmaps/ETen-B5-H.bcmap","@cmaps/ETen-B5-V.bcmap","@cmaps/ETenms-B5-H.bcmap","@cmaps/ETenms-B5-V.bcmap","@cmaps/EUC-H.bcmap","@cmaps/EUC-V.bcmap","@cmaps/Ext-H.bcmap","@cmaps/Ext-RKSJ-H.bcmap","@cmaps/Ext-RKSJ-V.bcmap","@cmaps/Ext-V.bcmap","@cmaps/GB-EUC-H.bcmap","@cmaps/GB-EUC-V.bcmap","@cmaps/GB-H.bcmap","@cmaps/GB-V.bcmap","@cmaps/GBK-EUC-H.bcmap","@cmaps/GBK-EUC-V.bcmap","@cmaps/GBK2K-H.bcmap","@cmaps/GBK2K-V.bcmap","@cmaps/GBKp-EUC-H.bcmap","@cmaps/GBKp-EUC-V.bcmap","@cmaps/GBT-EUC-H.bcmap","@cmaps/GBT-EUC-V.bcmap","@cmaps/GBT-H.bcmap","@cmaps/GBT-V.bcmap","@cmaps/GBTpc-EUC-H.bcmap","@cmaps/GBTpc-EUC-V.bcmap","@cmaps/GBpc-EUC-H.bcmap","@cmaps/GBpc-EUC-V.bcmap","@cmaps/H.bcmap","@cmaps/HKdla-B5-H.bcmap","@cmaps/HKdla-B5-V.bcmap","@cmaps/HKdlb-B5-H.bcmap","@cmaps/HKdlb-B5-V.bcmap","@cmaps/HKgccs-B5-H.bcmap","@cmaps/HKgccs-B5-V.bcmap","@cmaps/HKm314-B5-H.bcmap","@cmaps/HKm314-B5-V.bcmap","@cmaps/HKm471-B5-H.bcmap","@cmaps/HKm471-B5-V.bcmap","@cmaps/HKscs-B5-H.bcmap","@cmaps/HKscs-B5-V.bcmap","@cmaps/Hankaku.bcmap","@cmaps/Hiragana.bcmap","@cmaps/KSC-EUC-H.bcmap","@cmaps/KSC-EUC-V.bcmap","@cmaps/KSC-H.bcmap","@cmaps/KSC-Johab-H.bcmap","@cmaps/KSC-Johab-V.bcmap","@cmaps/KSC-V.bcmap","@cmaps/KSCms-UHC-H.bcmap","@cmaps/KSCms-UHC-HW-H.bcmap","@cmaps/KSCms-UHC-HW-V.bcmap","@cmaps/KSCms-UHC-V.bcmap","@cmaps/KSCpc-EUC-H.bcmap","@cmaps/KSCpc-EUC-V.bcmap","@cmaps/Katakana.bcmap","@cmaps/LICENSE","@cmaps/NWP-H.bcmap","@cmaps/NWP-V.bcmap","@cmaps/RKSJ-H.bcmap","@cmaps/RKSJ-V.bcmap","@cmaps/Roman.bcmap","@cmaps/UniCNS-UCS2-H.bcmap","@cmaps/UniCNS-UCS2-V.bcmap","@cmaps/UniCNS-UTF16-H.bcmap","@cmaps/UniCNS-UTF16-V.bcmap","@cmaps/UniCNS-UTF32-H.bcmap","@cmaps/UniCNS-UTF32-V.bcmap","@cmaps/UniCNS-UTF8-H.bcmap","@cmaps/UniCNS-UTF8-V.bcmap","@cmaps/UniGB-UCS2-H.bcmap","@cmaps/UniGB-UCS2-V.bcmap","@cmaps/UniGB-UTF16-H.bcmap","@cmaps/UniGB-UTF16-V.bcmap","@cmaps/UniGB-UTF32-H.bcmap","@cmaps/UniGB-UTF32-V.bcmap","@cmaps/UniGB-UTF8-H.bcmap","@cmaps/UniGB-UTF8-V.bcmap","@cmaps/UniJIS-UCS2-H.bcmap","@cmaps/UniJIS-UCS2-HW-H.bcmap","@cmaps/UniJIS-UCS2-HW-V.bcmap","@cmaps/UniJIS-UCS2-V.bcmap","@cmaps/UniJIS-UTF16-H.bcmap","@cmaps/UniJIS-UTF16-V.bcmap","@cmaps/UniJIS-UTF32-H.bcmap","@cmaps/UniJIS-UTF32-V.bcmap","@cmaps/UniJIS-UTF8-H.bcmap","@cmaps/UniJIS-UTF8-V.bcmap","@cmaps/UniJIS2004-UTF16-H.bcmap","@cmaps/UniJIS2004-UTF16-V.bcmap","@cmaps/UniJIS2004-UTF32-H.bcmap","@cmaps/UniJIS2004-UTF32-V.bcmap","@cmaps/UniJIS2004-UTF8-H.bcmap","@cmaps/UniJIS2004-UTF8-V.bcmap","@cmaps/UniJISPro-UCS2-HW-V.bcmap","@cmaps/UniJISPro-UCS2-V.bcmap","@cmaps/UniJISPro-UTF8-V.bcmap","@cmaps/UniJISX0213-UTF32-H.bcmap","@cmaps/UniJISX0213-UTF32-V.bcmap","@cmaps/UniJISX02132004-UTF32-H.bcmap","@cmaps/UniJISX02132004-UTF32-V.bcmap","@cmaps/UniKS-UCS2-H.bcmap","@cmaps/UniKS-UCS2-V.bcmap","@cmaps/UniKS-UTF16-H.bcmap","@cmaps/UniKS-UTF16-V.bcmap","@cmaps/UniKS-UTF32-H.bcmap","@cmaps/UniKS-UTF32-V.bcmap","@cmaps/UniKS-UTF8-H.bcmap","@cmaps/UniKS-UTF8-V.bcmap","@cmaps/V.bcmap","@cmaps/WP-Symbol.bcmap","@pdf.worker.min.mjs","@standard_fonts/FoxitDingbats.pfb","@standard_fonts/FoxitFixed.pfb","@standard_fonts/FoxitFixedBold.pfb","@standard_fonts/FoxitFixedBoldItalic.pfb","@standard_fonts/FoxitFixedItalic.pfb","@standard_fonts/FoxitSerif.pfb","@standard_fonts/FoxitSerifBold.pfb","@standard_fonts/FoxitSerifBoldItalic.pfb","@standard_fonts/FoxitSerifItalic.pfb","@standard_fonts/FoxitSymbol.pfb","@standard_fonts/LICENSE_FOXIT","@standard_fonts/LICENSE_LIBERATION","@standard_fonts/LiberationSans-Bold.ttf","@standard_fonts/LiberationSans-BoldItalic.ttf","@standard_fonts/LiberationSans-Italic.ttf","@standard_fonts/LiberationSans-Regular.ttf","@wasm/LICENSE_JBIG2","@wasm/LICENSE_OPENJPEG","@wasm/LICENSE_PDFJS_JBIG2","@wasm/LICENSE_PDFJS_OPENJPEG","@wasm/LICENSE_PDFJS_QCMS","@wasm/LICENSE_PDFJS_QUICKJS","@wasm/LICENSE_QCMS","@wasm/LICENSE_QUICKJS","@wasm/jbig2.wasm","@wasm/jbig2_nowasm_fallback.js","@wasm/openjpeg.wasm","@wasm/openjpeg_nowasm_fallback.js","@wasm/qcms_bg.wasm","@wasm/quickjs-eval.js","@wasm/quickjs-eval.wasm","./assets/reco-0eb1a1f1e2f4.jpg","./assets/reco-8c2f78a70706.jpg","./assets/reco-8c6e047eab80.jpg","./assets/reco-acd6b1866e2d.jpg","./assets/reco-b0ddd8d19134.jpg","./assets/reco-e961c2a2949d.jpg","./assets/reco-f7f448cf71a4.jpg","./assets/reco-fc7a60751048.jpg","./fonts/NotoSans-Regular-b85c38ec.ttf"];
const kept = compactKept.map(path => path.startsWith('@') ? pdfPrefix + path.slice(1) : path);
// Sin cualquiera de estos la app no abre o abre sin diseño: la copia sólo vale si están todos.
const essential = ["./assets/app-UCD4LRTF.js","./assets/c-UNI6EBAS.js","./assets/c-EV4QZ2IF.js","./assets/c-I2ATSAZN.js","./assets/c-6QCFMR4E.js","./assets/c-HDYSX3O2.js","./assets/c-QXWC5DYG.js","./assets/c-5XFANLTS.js","./assets/c-5DTTX7HH.js","./assets/c-Z253YMIV.js","./assets/c-427Z5ASM.js","./assets/c-ECEHCLD5.js","./assets/c-Z35Y6KFE.js","./assets/c-GNL5FX27.js","./assets/c-MF3F44LJ.js","./assets/c-DOCILBHJ.js","./assets/c-3K55TNTM.js","./assets/c-WZQT7QET.js","./assets/c-6ENSOKGM.js","./assets/c-WU27MQIQ.js","./assets/c-YDAWLDKK.js","./assets/c-EN4MQ4TI.js","./assets/c-75HMA2F5.js","./assets/c-PA5GVID4.js","./assets/c-MPAZ6MAZ.js","./assets/c-PS5IK7OI.js","./assets/c-BYEX2OFX.js","./assets/c-RNHN6FKY.js","./assets/c-3HN7OU4I.js","./assets/c-2RRNXCFR.js","./assets/c-I3HQBHBH.js","./assets/c-XGD24BVU.js","./assets/c-XXVJGMYG.js","./assets/c-ROVEZTMU.js","./assets/c-F56W7AUS.js","./assets/c-SZEMRBNH.js","./assets/c-NUPQ6VXV.js","./assets/c-TIRUDVBB.js","./assets/c-NFSH3WD4.js","./assets/c-QGHGTQH6.js","./assets/c-F75HXWHA.js","./assets/c-DHYIPLFR.js","./assets/c-ZAMWW3AB.js","./assets/app-2C6E5A94.css","./assets/transport-532a3c19.js"];
const hashed = url => url.pathname.includes('/assets/') || url.pathname.includes('/fonts/');

// Los archivos con huella no cambian nunca: si la versión anterior ya los tiene, no se vuelven a
// descargar. El resto se pide sin pasar por la copia de 10 minutos del navegador.
async function fill(cache, path) {
  const url = new URL(path, self.location.href);
  const known = hashed(url) ? await caches.match(url.href) : undefined;
  const response = known || await fetch(new Request(url.href, {cache: hashed(url) ? 'default' : 'reload'}));
  if (!response.ok) throw Error(path + ': ' + response.status);
  await cache.put(url.href, response);
}
// 0.6.172: unha etiqueta absoluta ensanchaba Inicio e deixaba o diálogo de instalación fóra da pantalla.
// Se a versión nova espera porque hai outra xanela aberta, reparar só a folla de estilo daquela
// versión permite que a seguinte recarga xa funcione. Os datos persoais e o resto da caché non se modifican.
async function repair172() {
  const affected = 'gdp-pages-c9af3e64ffc9';
  if (!(await caches.has(affected))) return;
  const cache = await caches.open(affected);
  const url = new URL('./assets/app-1BB87983.css', self.location.href).href;
  const response = await cache.match(url);
  if (response) {
    const css = await response.text();
    const repair = '.house-rec{position:relative}';
    if (!css.includes(repair)) await cache.put(url, new Response(css + '\n' + repair, {headers: {'Content-Type':'text/css; charset=utf-8','Cache-Control':'no-cache'}}));
  }
  const gate = new URL('./assets/c-6BLKMTOC.js', self.location.href).href;
  if (!(await cache.match(gate))) {
    try {
      const compatible = await fetch(new Request(gate, {cache:'reload'}));
      if (compatible.ok) await cache.put(gate, compatible);
    } catch { /* a folla aínda se pode reparar sen rede */ }
  }
}
// Sólo lo esencial hace fallar la instalación: un icono o una fuente que no llega no debe impedir tener la app sin conexión.
self.addEventListener('install', event => event.waitUntil(
  caches.open(key).then(async cache => {
    await repair172().catch(() => {});
    const results = await Promise.allSettled(startup.map(path => fill(cache, path)));
    const failed = startup.filter((path, i) => results[i].status === 'rejected' && (essential.includes(path) || path === './' || path === './index.html'));
    if (failed.length) throw results[startup.indexOf(failed[0])].reason;
  })));

// An older client can still request its manual update. New clients only activate at a safe time.
self.addEventListener('message', event => {
  if (event.data?.type === 'ACTIVATE') event.waitUntil(self.skipWaiting());
  if (event.data?.type !== 'AUTO_ACTIVATE') return;
  event.waitUntil((async () => {
    const clients = await self.clients.matchAll({type: 'window', includeUncontrolled: true});
    const alone = clients.every(client => client.id === event.source?.id || !client.url.startsWith(self.registration.scope));
    const accepted = alone && Date.now() <= event.data.deadline;
    event.ports[0]?.postMessage(accepted);
    if (accepted) await self.skipWaiting();
  })());
});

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
// por detrás (sw.js) y se aplica cando a aplicación está libre. Sin copia completa, se pide a la red.
async function open(request) {
  const cache = await caches.open(key);
  const [page, ...files] = await Promise.all(['./', ...essential].map(path => cache.match(path)));
  if (page && files.every(Boolean)) return page;
  try { return await fetch(request); } catch { return page || Response.error(); }
}
// No network: an ordinary «gateway timeout» answer. The image or script fails as it would without a
// service worker, and Safari reports nothing (a rejected fetch or Response.error() it logs as a page error).
const offline = () => new Response('', {status: 504, statusText: 'Sen rede'});
// Chrome consulta o mesmo manifesto que xa coñece a instalación. Revalidalo pola rede
// evita devolver unha copia HTTP antiga; sen rede serve o da versión activa.
async function manifest(request) {
  const response = await fetch(request, {cache: 'no-cache'}).catch(offline);
  if (response.ok) return response;
  const cache = await caches.open(key);
  return await cache.match('./manifest.webmanifest') || response;
}
async function asset(request) {
  const cache = await caches.open(key);
  const hit = await cache.match(request) || await caches.match(request);
  if (hit) return hit;
  const response = await fetch(request).catch(offline);
  if (response.ok) { const copy = response.clone(); cache.put(request, copy).catch(() => {}); }
  return response;
}
// «Tal día»: as portadas propias (hoxe/mini/) non cambian; unha vez vistas ábrense ao momento e sen rede.
// Van á parte, para que unha versión nova non as borre; mantense unha caché LRU das 60 últimas usadas.
async function cover(request) {
  const cache = await caches.open('gdp-portadas');
  const hit = await cache.match(request);
  if (hit) {
    // Reinsertar para marcarla como usada recentemente (LRU real en orde de chaves).
    await cache.delete(request).catch(() => {});
    await cache.put(request, hit.clone()).catch(() => {});
    return hit;
  }
  // A cover never seen, without network: «Sen miniatura», with no error in the page.
  const response = await fetch(request).catch(offline);
  if (response.ok) {
    await cache.put(request, response.clone()).catch(() => {});
    const keys = await cache.keys();
    await Promise.all(keys.slice(0, Math.max(0, keys.length - 60)).map(old => cache.delete(old)));
  }
  return response;
}
// «Tal día» e Explorar: os JSON de hoxe/ e dias/ (ata ~9 MB en total) non cambian case nunca. Gárdanse só os que a persoa
// consulta (nada se baixa de antemán), en caché propia que unha versión nova non borra. Ábrense da copia e
// actualízanse por detrás; sen rede, valen os que xa se viron.
async function data(event) {
  const request = event.request;
  const cache = await caches.open('gdp-dias');
  const hit = await cache.match(request);
  const fresh = fetch(request).then(async response => {
    if (response.ok) await cache.put(request, response.clone()).catch(() => {});
    return response;
  }).catch(() => undefined);
  if (hit) { event.waitUntil(fresh); return hit; }
  return await fresh || offline();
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
  } else if (url.pathname === home + 'manifest.webmanifest') event.respondWith(manifest(request));
  else if (hashed(url)) event.respondWith(asset(request));
  else if (url.pathname.startsWith(home + 'hoxe/mini/')) event.respondWith(cover(request));
  else if (/\.json$/.test(url.pathname) && (url.pathname.startsWith(home + 'hoxe/') || url.pathname.startsWith(home + 'dias/'))) event.respondWith(data(event));
});
