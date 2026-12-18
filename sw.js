// Service worker de la web publicada. build.mjs pone los valores de GDP_*.
const prefix = 'gdp-pages-';
const key = prefix + "5c45e95cc993";
// Lo que hace falta para abrir, y lo que además puede llegar después (PDF).
const startup = ["./","./index.html","./manifest.webmanifest","./icon-192.png","./icon-512.png","./icon.svg","./apple-touch-icon.png","./assets/app-PGR6PKTW.js","./assets/c-BLPRLDF5.js","./assets/c-DOCILBHJ.js","./assets/c-UMOHDHXO.js","./assets/c-646PJZNN.js","./assets/c-4SBLK2HL.js","./assets/c-5BMGRKIS.js","./assets/c-427Z5ASM.js","./assets/c-I3HQBHBH.js","./assets/c-U7T6ALQB.js","./assets/c-GHC3JSGC.js","./assets/c-JLHOBUCF.js","./assets/c-EGI6GDHM.js","./assets/c-F3KFZTPF.js","./assets/c-NMGVEFSF.js","./assets/c-2RHUSJ5B.js","./assets/c-WRRWVK3R.js","./assets/c-ABBNMCER.js","./assets/c-GPUCQPGU.js","./assets/c-6BVBOEDR.js","./assets/c-4PM7H6E7.js","./assets/c-HFJFEYSE.js","./assets/c-TR6Y4RBO.js","./assets/c-ZAGJCQDP.js","./assets/c-DZZLPDF7.js","./assets/c-SKFDXAO5.js","./assets/app-950ADAB4.css","./assets/transport-95936397.js","./fonts/Roboto-Android-708951ba.woff2","./fonts/MaterialSymbols-AndroidUI-846aab11.ttf","./fonts/MaterialSymbols-AndroidFilled-9d2efe1e.ttf"];
const kept = ["./assets/c-2LG7SOQG.js","./assets/c-2SVXPQSN.js","./assets/c-MSECQALX.js","./assets/c-NPUHNFPW.js","./assets/c-RYH5KLNL.js","./assets/c-T3MHMQ6G.js","./assets/c-VZXITSWG.js","./assets/c-ZMBWA7D2.js","./assets/pdf-6.5.438/LICENSE","./assets/pdf-6.5.438/cmaps/78-EUC-H.bcmap","./assets/pdf-6.5.438/cmaps/78-EUC-V.bcmap","./assets/pdf-6.5.438/cmaps/78-H.bcmap","./assets/pdf-6.5.438/cmaps/78-RKSJ-H.bcmap","./assets/pdf-6.5.438/cmaps/78-RKSJ-V.bcmap","./assets/pdf-6.5.438/cmaps/78-V.bcmap","./assets/pdf-6.5.438/cmaps/78ms-RKSJ-H.bcmap","./assets/pdf-6.5.438/cmaps/78ms-RKSJ-V.bcmap","./assets/pdf-6.5.438/cmaps/83pv-RKSJ-H.bcmap","./assets/pdf-6.5.438/cmaps/90ms-RKSJ-H.bcmap","./assets/pdf-6.5.438/cmaps/90ms-RKSJ-V.bcmap","./assets/pdf-6.5.438/cmaps/90msp-RKSJ-H.bcmap","./assets/pdf-6.5.438/cmaps/90msp-RKSJ-V.bcmap","./assets/pdf-6.5.438/cmaps/90pv-RKSJ-H.bcmap","./assets/pdf-6.5.438/cmaps/90pv-RKSJ-V.bcmap","./assets/pdf-6.5.438/cmaps/Add-H.bcmap","./assets/pdf-6.5.438/cmaps/Add-RKSJ-H.bcmap","./assets/pdf-6.5.438/cmaps/Add-RKSJ-V.bcmap","./assets/pdf-6.5.438/cmaps/Add-V.bcmap","./assets/pdf-6.5.438/cmaps/Adobe-CNS1-0.bcmap","./assets/pdf-6.5.438/cmaps/Adobe-CNS1-1.bcmap","./assets/pdf-6.5.438/cmaps/Adobe-CNS1-2.bcmap","./assets/pdf-6.5.438/cmaps/Adobe-CNS1-3.bcmap","./assets/pdf-6.5.438/cmaps/Adobe-CNS1-4.bcmap","./assets/pdf-6.5.438/cmaps/Adobe-CNS1-5.bcmap","./assets/pdf-6.5.438/cmaps/Adobe-CNS1-6.bcmap","./assets/pdf-6.5.438/cmaps/Adobe-CNS1-UCS2.bcmap","./assets/pdf-6.5.438/cmaps/Adobe-GB1-0.bcmap","./assets/pdf-6.5.438/cmaps/Adobe-GB1-1.bcmap","./assets/pdf-6.5.438/cmaps/Adobe-GB1-2.bcmap","./assets/pdf-6.5.438/cmaps/Adobe-GB1-3.bcmap","./assets/pdf-6.5.438/cmaps/Adobe-GB1-4.bcmap","./assets/pdf-6.5.438/cmaps/Adobe-GB1-5.bcmap","./assets/pdf-6.5.438/cmaps/Adobe-GB1-UCS2.bcmap","./assets/pdf-6.5.438/cmaps/Adobe-Japan1-0.bcmap","./assets/pdf-6.5.438/cmaps/Adobe-Japan1-1.bcmap","./assets/pdf-6.5.438/cmaps/Adobe-Japan1-2.bcmap","./assets/pdf-6.5.438/cmaps/Adobe-Japan1-3.bcmap","./assets/pdf-6.5.438/cmaps/Adobe-Japan1-4.bcmap","./assets/pdf-6.5.438/cmaps/Adobe-Japan1-5.bcmap","./assets/pdf-6.5.438/cmaps/Adobe-Japan1-6.bcmap","./assets/pdf-6.5.438/cmaps/Adobe-Japan1-UCS2.bcmap","./assets/pdf-6.5.438/cmaps/Adobe-Korea1-0.bcmap","./assets/pdf-6.5.438/cmaps/Adobe-Korea1-1.bcmap","./assets/pdf-6.5.438/cmaps/Adobe-Korea1-2.bcmap","./assets/pdf-6.5.438/cmaps/Adobe-Korea1-UCS2.bcmap","./assets/pdf-6.5.438/cmaps/B5-H.bcmap","./assets/pdf-6.5.438/cmaps/B5-V.bcmap","./assets/pdf-6.5.438/cmaps/B5pc-H.bcmap","./assets/pdf-6.5.438/cmaps/B5pc-V.bcmap","./assets/pdf-6.5.438/cmaps/CNS-EUC-H.bcmap","./assets/pdf-6.5.438/cmaps/CNS-EUC-V.bcmap","./assets/pdf-6.5.438/cmaps/CNS1-H.bcmap","./assets/pdf-6.5.438/cmaps/CNS1-V.bcmap","./assets/pdf-6.5.438/cmaps/CNS2-H.bcmap","./assets/pdf-6.5.438/cmaps/CNS2-V.bcmap","./assets/pdf-6.5.438/cmaps/ETHK-B5-H.bcmap","./assets/pdf-6.5.438/cmaps/ETHK-B5-V.bcmap","./assets/pdf-6.5.438/cmaps/ETen-B5-H.bcmap","./assets/pdf-6.5.438/cmaps/ETen-B5-V.bcmap","./assets/pdf-6.5.438/cmaps/ETenms-B5-H.bcmap","./assets/pdf-6.5.438/cmaps/ETenms-B5-V.bcmap","./assets/pdf-6.5.438/cmaps/EUC-H.bcmap","./assets/pdf-6.5.438/cmaps/EUC-V.bcmap","./assets/pdf-6.5.438/cmaps/Ext-H.bcmap","./assets/pdf-6.5.438/cmaps/Ext-RKSJ-H.bcmap","./assets/pdf-6.5.438/cmaps/Ext-RKSJ-V.bcmap","./assets/pdf-6.5.438/cmaps/Ext-V.bcmap","./assets/pdf-6.5.438/cmaps/GB-EUC-H.bcmap","./assets/pdf-6.5.438/cmaps/GB-EUC-V.bcmap","./assets/pdf-6.5.438/cmaps/GB-H.bcmap","./assets/pdf-6.5.438/cmaps/GB-V.bcmap","./assets/pdf-6.5.438/cmaps/GBK-EUC-H.bcmap","./assets/pdf-6.5.438/cmaps/GBK-EUC-V.bcmap","./assets/pdf-6.5.438/cmaps/GBK2K-H.bcmap","./assets/pdf-6.5.438/cmaps/GBK2K-V.bcmap","./assets/pdf-6.5.438/cmaps/GBKp-EUC-H.bcmap","./assets/pdf-6.5.438/cmaps/GBKp-EUC-V.bcmap","./assets/pdf-6.5.438/cmaps/GBT-EUC-H.bcmap","./assets/pdf-6.5.438/cmaps/GBT-EUC-V.bcmap","./assets/pdf-6.5.438/cmaps/GBT-H.bcmap","./assets/pdf-6.5.438/cmaps/GBT-V.bcmap","./assets/pdf-6.5.438/cmaps/GBTpc-EUC-H.bcmap","./assets/pdf-6.5.438/cmaps/GBTpc-EUC-V.bcmap","./assets/pdf-6.5.438/cmaps/GBpc-EUC-H.bcmap","./assets/pdf-6.5.438/cmaps/GBpc-EUC-V.bcmap","./assets/pdf-6.5.438/cmaps/H.bcmap","./assets/pdf-6.5.438/cmaps/HKdla-B5-H.bcmap","./assets/pdf-6.5.438/cmaps/HKdla-B5-V.bcmap","./assets/pdf-6.5.438/cmaps/HKdlb-B5-H.bcmap","./assets/pdf-6.5.438/cmaps/HKdlb-B5-V.bcmap","./assets/pdf-6.5.438/cmaps/HKgccs-B5-H.bcmap","./assets/pdf-6.5.438/cmaps/HKgccs-B5-V.bcmap","./assets/pdf-6.5.438/cmaps/HKm314-B5-H.bcmap","./assets/pdf-6.5.438/cmaps/HKm314-B5-V.bcmap","./assets/pdf-6.5.438/cmaps/HKm471-B5-H.bcmap","./assets/pdf-6.5.438/cmaps/HKm471-B5-V.bcmap","./assets/pdf-6.5.438/cmaps/HKscs-B5-H.bcmap","./assets/pdf-6.5.438/cmaps/HKscs-B5-V.bcmap","./assets/pdf-6.5.438/cmaps/Hankaku.bcmap","./assets/pdf-6.5.438/cmaps/Hiragana.bcmap","./assets/pdf-6.5.438/cmaps/KSC-EUC-H.bcmap","./assets/pdf-6.5.438/cmaps/KSC-EUC-V.bcmap","./assets/pdf-6.5.438/cmaps/KSC-H.bcmap","./assets/pdf-6.5.438/cmaps/KSC-Johab-H.bcmap","./assets/pdf-6.5.438/cmaps/KSC-Johab-V.bcmap","./assets/pdf-6.5.438/cmaps/KSC-V.bcmap","./assets/pdf-6.5.438/cmaps/KSCms-UHC-H.bcmap","./assets/pdf-6.5.438/cmaps/KSCms-UHC-HW-H.bcmap","./assets/pdf-6.5.438/cmaps/KSCms-UHC-HW-V.bcmap","./assets/pdf-6.5.438/cmaps/KSCms-UHC-V.bcmap","./assets/pdf-6.5.438/cmaps/KSCpc-EUC-H.bcmap","./assets/pdf-6.5.438/cmaps/KSCpc-EUC-V.bcmap","./assets/pdf-6.5.438/cmaps/Katakana.bcmap","./assets/pdf-6.5.438/cmaps/LICENSE","./assets/pdf-6.5.438/cmaps/NWP-H.bcmap","./assets/pdf-6.5.438/cmaps/NWP-V.bcmap","./assets/pdf-6.5.438/cmaps/RKSJ-H.bcmap","./assets/pdf-6.5.438/cmaps/RKSJ-V.bcmap","./assets/pdf-6.5.438/cmaps/Roman.bcmap","./assets/pdf-6.5.438/cmaps/UniCNS-UCS2-H.bcmap","./assets/pdf-6.5.438/cmaps/UniCNS-UCS2-V.bcmap","./assets/pdf-6.5.438/cmaps/UniCNS-UTF16-H.bcmap","./assets/pdf-6.5.438/cmaps/UniCNS-UTF16-V.bcmap","./assets/pdf-6.5.438/cmaps/UniCNS-UTF32-H.bcmap","./assets/pdf-6.5.438/cmaps/UniCNS-UTF32-V.bcmap","./assets/pdf-6.5.438/cmaps/UniCNS-UTF8-H.bcmap","./assets/pdf-6.5.438/cmaps/UniCNS-UTF8-V.bcmap","./assets/pdf-6.5.438/cmaps/UniGB-UCS2-H.bcmap","./assets/pdf-6.5.438/cmaps/UniGB-UCS2-V.bcmap","./assets/pdf-6.5.438/cmaps/UniGB-UTF16-H.bcmap","./assets/pdf-6.5.438/cmaps/UniGB-UTF16-V.bcmap","./assets/pdf-6.5.438/cmaps/UniGB-UTF32-H.bcmap","./assets/pdf-6.5.438/cmaps/UniGB-UTF32-V.bcmap","./assets/pdf-6.5.438/cmaps/UniGB-UTF8-H.bcmap","./assets/pdf-6.5.438/cmaps/UniGB-UTF8-V.bcmap","./assets/pdf-6.5.438/cmaps/UniJIS-UCS2-H.bcmap","./assets/pdf-6.5.438/cmaps/UniJIS-UCS2-HW-H.bcmap","./assets/pdf-6.5.438/cmaps/UniJIS-UCS2-HW-V.bcmap","./assets/pdf-6.5.438/cmaps/UniJIS-UCS2-V.bcmap","./assets/pdf-6.5.438/cmaps/UniJIS-UTF16-H.bcmap","./assets/pdf-6.5.438/cmaps/UniJIS-UTF16-V.bcmap","./assets/pdf-6.5.438/cmaps/UniJIS-UTF32-H.bcmap","./assets/pdf-6.5.438/cmaps/UniJIS-UTF32-V.bcmap","./assets/pdf-6.5.438/cmaps/UniJIS-UTF8-H.bcmap","./assets/pdf-6.5.438/cmaps/UniJIS-UTF8-V.bcmap","./assets/pdf-6.5.438/cmaps/UniJIS2004-UTF16-H.bcmap","./assets/pdf-6.5.438/cmaps/UniJIS2004-UTF16-V.bcmap","./assets/pdf-6.5.438/cmaps/UniJIS2004-UTF32-H.bcmap","./assets/pdf-6.5.438/cmaps/UniJIS2004-UTF32-V.bcmap","./assets/pdf-6.5.438/cmaps/UniJIS2004-UTF8-H.bcmap","./assets/pdf-6.5.438/cmaps/UniJIS2004-UTF8-V.bcmap","./assets/pdf-6.5.438/cmaps/UniJISPro-UCS2-HW-V.bcmap","./assets/pdf-6.5.438/cmaps/UniJISPro-UCS2-V.bcmap","./assets/pdf-6.5.438/cmaps/UniJISPro-UTF8-V.bcmap","./assets/pdf-6.5.438/cmaps/UniJISX0213-UTF32-H.bcmap","./assets/pdf-6.5.438/cmaps/UniJISX0213-UTF32-V.bcmap","./assets/pdf-6.5.438/cmaps/UniJISX02132004-UTF32-H.bcmap","./assets/pdf-6.5.438/cmaps/UniJISX02132004-UTF32-V.bcmap","./assets/pdf-6.5.438/cmaps/UniKS-UCS2-H.bcmap","./assets/pdf-6.5.438/cmaps/UniKS-UCS2-V.bcmap","./assets/pdf-6.5.438/cmaps/UniKS-UTF16-H.bcmap","./assets/pdf-6.5.438/cmaps/UniKS-UTF16-V.bcmap","./assets/pdf-6.5.438/cmaps/UniKS-UTF32-H.bcmap","./assets/pdf-6.5.438/cmaps/UniKS-UTF32-V.bcmap","./assets/pdf-6.5.438/cmaps/UniKS-UTF8-H.bcmap","./assets/pdf-6.5.438/cmaps/UniKS-UTF8-V.bcmap","./assets/pdf-6.5.438/cmaps/V.bcmap","./assets/pdf-6.5.438/cmaps/WP-Symbol.bcmap","./assets/pdf-6.5.438/pdf.worker.min.mjs","./assets/pdf-6.5.438/standard_fonts/FoxitDingbats.pfb","./assets/pdf-6.5.438/standard_fonts/FoxitFixed.pfb","./assets/pdf-6.5.438/standard_fonts/FoxitFixedBold.pfb","./assets/pdf-6.5.438/standard_fonts/FoxitFixedBoldItalic.pfb","./assets/pdf-6.5.438/standard_fonts/FoxitFixedItalic.pfb","./assets/pdf-6.5.438/standard_fonts/FoxitSerif.pfb","./assets/pdf-6.5.438/standard_fonts/FoxitSerifBold.pfb","./assets/pdf-6.5.438/standard_fonts/FoxitSerifBoldItalic.pfb","./assets/pdf-6.5.438/standard_fonts/FoxitSerifItalic.pfb","./assets/pdf-6.5.438/standard_fonts/FoxitSymbol.pfb","./assets/pdf-6.5.438/standard_fonts/LICENSE_FOXIT","./assets/pdf-6.5.438/standard_fonts/LICENSE_LIBERATION","./assets/pdf-6.5.438/standard_fonts/LiberationSans-Bold.ttf","./assets/pdf-6.5.438/standard_fonts/LiberationSans-BoldItalic.ttf","./assets/pdf-6.5.438/standard_fonts/LiberationSans-Italic.ttf","./assets/pdf-6.5.438/standard_fonts/LiberationSans-Regular.ttf","./assets/pdf-6.5.438/wasm/LICENSE_JBIG2","./assets/pdf-6.5.438/wasm/LICENSE_OPENJPEG","./assets/pdf-6.5.438/wasm/LICENSE_PDFJS_JBIG2","./assets/pdf-6.5.438/wasm/LICENSE_PDFJS_OPENJPEG","./assets/pdf-6.5.438/wasm/LICENSE_PDFJS_QCMS","./assets/pdf-6.5.438/wasm/LICENSE_PDFJS_QUICKJS","./assets/pdf-6.5.438/wasm/LICENSE_QCMS","./assets/pdf-6.5.438/wasm/LICENSE_QUICKJS","./assets/pdf-6.5.438/wasm/jbig2.wasm","./assets/pdf-6.5.438/wasm/jbig2_nowasm_fallback.js","./assets/pdf-6.5.438/wasm/openjpeg.wasm","./assets/pdf-6.5.438/wasm/openjpeg_nowasm_fallback.js","./assets/pdf-6.5.438/wasm/qcms_bg.wasm","./assets/pdf-6.5.438/wasm/quickjs-eval.js","./assets/pdf-6.5.438/wasm/quickjs-eval.wasm","./assets/reco-08fb7c23a9bf.webp","./assets/reco-276233662fca.webp","./assets/reco-2c6b31c50957.webp","./assets/reco-3221dd70d96e.webp","./assets/reco-5e1aef041972.webp","./assets/reco-bf1bba04cc1f.webp","./assets/reco-d0c6abe6df57.webp","./assets/reco-f89c6e703eb8.webp","./fonts/NotoSans-Regular-b85c38ec.ttf"];
// Sin cualquiera de estos la app no abre o abre sin diseño: la copia sólo vale si están todos.
const essential = ["./assets/app-PGR6PKTW.js","./assets/c-BLPRLDF5.js","./assets/c-DOCILBHJ.js","./assets/c-UMOHDHXO.js","./assets/c-646PJZNN.js","./assets/c-4SBLK2HL.js","./assets/c-5BMGRKIS.js","./assets/c-427Z5ASM.js","./assets/c-I3HQBHBH.js","./assets/c-U7T6ALQB.js","./assets/c-GHC3JSGC.js","./assets/c-JLHOBUCF.js","./assets/c-EGI6GDHM.js","./assets/c-F3KFZTPF.js","./assets/c-NMGVEFSF.js","./assets/c-2RHUSJ5B.js","./assets/c-WRRWVK3R.js","./assets/c-ABBNMCER.js","./assets/c-GPUCQPGU.js","./assets/c-6BVBOEDR.js","./assets/c-4PM7H6E7.js","./assets/c-HFJFEYSE.js","./assets/c-TR6Y4RBO.js","./assets/c-ZAGJCQDP.js","./assets/c-DZZLPDF7.js","./assets/c-SKFDXAO5.js","./assets/app-950ADAB4.css","./assets/transport-95936397.js"];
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
// 0.6.172: unha etiqueta absoluta ensanchaba Inicio e deixaba o diálogo de instalación fóra da pantalla.
// Se a versión nova espera porque hai outra xanela aberta, reparar só a folla de estilo daquela
// versión permite que a seguinte recarga xa funcione. Os datos persoais e o resto da caché non se modifican.
async function repair172() {
  const affected = 'gdp-pages-c9af3e64ffc9';
  if (!(await caches.has(affected))) return;
  const cache = await caches.open(affected);
  const url = new URL('./assets/app-1BB87983.css', self.location.href).href;
  const response = await cache.match(url);
  if (!response) return;
  const css = await response.text();
  const repair = '.house-rec{position:relative}';
  if (!css.includes(repair)) await cache.put(url, new Response(css + '\n' + repair, {headers: {'Content-Type':'text/css; charset=utf-8','Cache-Control':'no-cache'}}));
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
  } else if (url.pathname === home + 'manifest.webmanifest') event.respondWith(manifest(request));
  else if (hashed(url)) event.respondWith(asset(request));
  else if (url.pathname.startsWith(home + 'hoxe/mini/')) event.respondWith(cover(request));
});
