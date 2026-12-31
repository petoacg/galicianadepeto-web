import { build, transform } from 'esbuild';
import { build as viteBuild } from 'vite';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { mkdir, readFile, readdir, writeFile, copyFile, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const project = new URL('../../', import.meta.url);
const output = new URL('./build/', import.meta.url);
// Fonts the page asks for only when a character needs them (unicode-range).
const lazyFonts = [];
// «Tal día como hoxe»: the month the app is built in travels inside it (src/hoxe-mes.json), so the
// first opening shows it with no request at all; the other months are files in hoxe/ the app asks
// for itself (OnThisDay.tsx). They come from scripts/hoxe-precalcular.mjs.
const hoxeFiles = await (await import('node:fs/promises')).readdir(new URL('public/hoxe/', project)).catch(() => []);
// Only exact, dated issues count. Match the day grid's one entry per publication.
const editions = new Map();
async function monthWithCounts(name) {
  const days = JSON.parse(await readFile(new URL('public/hoxe/'+name,project),'utf8'));
  for (const issue of Object.values(days).flat()) {
    if (!issue.exact) continue;
    const year = issue.day.slice(0,4);
    if (!editions.has(year)) {
      const file = await readFile(new URL('public/dias/'+year+'.json',project),'utf8').catch(e=>{if(e.code!=='ENOENT')throw e;return '{}'});
      editions.set(year,JSON.parse(file));
    }
    const entries = editions.get(year)[issue.day.slice(5)] ?? [];
    const count = new Set(entries.filter(row=>!row[3]).map(row=>row[0])).size;
    if (count>1) issue.covers=count;
  }
  return days;
}
const thisMonth = new Date().toISOString().slice(0, 7);
await writeFile(new URL('src/hoxe-mes.json', project), JSON.stringify(hoxeFiles.includes(thisMonth + '.json')
  ? {month: thisMonth, days: await monthWithCounts(thisMonth+'.json')} : {month: '', days: {}}));
const { outputFiles } = await build({
  absWorkingDir: fileURLToPath(project),
  entryPoints: ['src/main.tsx'],
  outdir: 'out',
  write: false,
  bundle: true,
  minify: true,
  format: 'iife',
  target: 'es2022',
  define: { 'process.env.NODE_ENV': '"production"' },
  jsx: 'automatic',
  external: ['/fonts/*'],
});
const script = outputFiles.find(file => file.path.endsWith('.js')).text;
let css = outputFiles.find(file => file.path.endsWith('.css')).text;
for (const match of [...css.matchAll(/url\(["']?\/fonts\/([\w.-]+)["']?\)/g)]) {
  const name = match[1];
  const font = await readFile(new URL('public/fonts/' + name, project));
  const mime = name.endsWith('.woff2') ? 'font/woff2' : 'font/ttf';
  css = css.replace(match[0], 'url(data:' + mime + ';base64,' + font.toString('base64') + ')');
}
const pdfFont = await readFile(new URL('public/fonts/NotoSans-Regular.ttf', project));
const transport = (await readFile(new URL('./transport.js', import.meta.url), 'utf8')).replace('GDP_PDF_FONT_BASE64', () => pdfFont.toString('base64'));
const alto = await readFile(new URL('./alto.js', import.meta.url), 'utf8');
const pack = js => gzipSync(JSON.stringify({ css, script: alto + transport + '\n' + js })).toString('base64');
const packed = pack(script);
const html = `<!doctype html>
<html lang="gl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,interactive-widget=resizes-content">
<meta name="color-scheme" content="dark light">
<title>Galiciana de Peto</title>
<script>try{var t=localStorage.getItem('ui_theme');if(t!=='system')document.documentElement.dataset.theme=t==='light'?'light':'dark'}catch(e){}</script>
<style>body{background:#17191A;color:#F0F0EB;font:16px system-ui;margin:0}#gdp-splash{position:fixed;inset:0;z-index:200;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:28px;background:#17191A;transition:opacity .2s cubic-bezier(.2,0,0,1)}#gdp-splash.out{opacity:0;pointer-events:none}#gdp-splash svg{width:76px;height:76px}#gdp-splash .bar{position:relative;width:112px;height:3px;border-radius:2px;background:#2C4451;overflow:hidden}#gdp-splash .bar::after{content:'';position:absolute;top:0;bottom:0;left:0;width:40%;border-radius:2px;background:#8DCAE6;animation:gdp-splash 1.2s cubic-bezier(.4,0,.2,1) infinite}@keyframes gdp-splash{from{transform:translateX(-100%)}to{transform:translateX(250%)}}#gdp-splash p{margin:0;max-width:280px;text-align:center;color:#BEC2C1;font-size:14px;line-height:20px}.gdp-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}@media (prefers-reduced-motion:reduce){#gdp-splash{transition-duration:.15s;transition-timing-function:linear}#gdp-splash .bar::after{width:40%;transform:none;animation:none}}@media (prefers-color-scheme:light){body,#gdp-splash{background:#F3F3EF;color:#202323}#gdp-splash .bar{background:#DCEAF0}#gdp-splash .bar::after{background:#225F7C}#gdp-splash p{color:#505658}}/* Tema escollido en Axustes: manda sobre o modo do teléfono. */html[data-theme=dark]{color-scheme:dark}html[data-theme=light]{color-scheme:light}html[data-theme=light] body,html[data-theme=light] #gdp-splash{background:#F3F3EF;color:#202323}html[data-theme=light] #gdp-splash .bar{background:#DCEAF0}html[data-theme=light] #gdp-splash .bar::after{background:#225F7C}html[data-theme=dark] body,html[data-theme=dark] #gdp-splash{background:#17191A;color:#F0F0EB}html[data-theme=dark] #gdp-splash .bar{background:#2C4451}html[data-theme=dark] #gdp-splash .bar::after{background:#8DCAE6}html[data-theme=light] #gdp-splash p{color:#505658}html[data-theme=dark] #gdp-splash p{color:#BEC2C1}</style>
</head><body><div id="gdp-splash" role="status"><svg viewBox="0 0 28 28" aria-hidden="true"><path d="M2.2 12.9 C2.2 6.1 7.4 1.6 14 1.6 S25.8 6.1 25.8 12.9 L20.2 21.8 Q14 27.4 7.8 21.8 Z" fill="#7ec8e3" stroke="#12384f" stroke-width=".9" stroke-linejoin="round"/><g stroke="#12384f" stroke-width=".8" stroke-linecap="round"><path d="M14 21.8 L14 3.4"/><path d="M14 21.8 L9 4.3"/><path d="M14 21.8 L19 4.3"/><path d="M14 21.8 L5 7.1"/><path d="M14 21.8 L23 7.1"/><path d="M14 21.8 L3 11.4"/><path d="M14 21.8 L25 11.4"/></g></svg><div class="bar"></div><span class="gdp-sr" id="gdp-splash-text">Abrindo Galiciana de Peto…</span></div><div id="root"></div><script>try{if(localStorage.getItem('ui_language')==='es')document.getElementById('gdp-splash-text').textContent='Abriendo Galiciana de Peto…'}catch(e){}</script>
<script>
(async function () {
  const root = document.getElementById('root');
  try {
    const bytes = Uint8Array.from(atob('${packed}'), c => c.charCodeAt(0));
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    const bundle = await new Response(stream).json();
    const style = document.createElement('style');
    style.textContent = bundle.css;
    document.head.append(style);
    const script = document.createElement('script');
    script.textContent = bundle.script;
    document.body.append(script);
  } catch (error) {
    const splash = document.getElementById('gdp-splash'); splash.querySelector('.bar')?.remove(); const note = document.createElement('p'); note.textContent = (()=>{try{return localStorage.getItem('ui_language')==='es'}catch(e){return false}})() ? 'No se pudo iniciar Galiciana de Peto. Vuelve a cargar la página.' : 'Non se puido iniciar Galiciana de Peto. Volve cargar a páxina.'; splash.append(note);
    console.error(error);
  }
})();
</script></body></html>`;
await mkdir(output, { recursive: true });
await writeFile(new URL('Index.txt', output), html);

const endpoint = process.env.GDP_APPS_SCRIPT_URL;
// GitHub Pages needs only the client. The standalone Apps Script build also needs the gateway source.
// The gateway source is not in this repository: GDP_CODE_GS names it when a copy is wanted next to Index.txt.
if (!endpoint && process.env.GDP_CODE_GS) {
  await writeFile(new URL('Code.txt', output), await readFile(process.env.GDP_CODE_GS));
}
if (endpoint) {
  const apiUrl = new URL(endpoint);
  const isAppsScript = apiUrl.origin === 'https://script.google.com' && /^\/macros\/s\/[\w-]+\/exec$/.test(apiUrl.pathname);
  const isCloudRun = apiUrl.protocol === 'https:' && apiUrl.hostname.endsWith('.run.app') && apiUrl.pathname === '/exec';
  if ((!isAppsScript && !isCloudRun) || apiUrl.search || apiUrl.hash) {
    throw Error('GDP_APPS_SCRIPT_URL debe ser una URL de despliegue /exec.');
  }
  const site = new URL('./pages/', output);
  await mkdir(site, {recursive:true});
  // GitHub Pages serves files on their own, compressed: the app is split by need. The PDF
  // tools and their font arrive only when a PDF is asked for; everything is kept by sw.js.
  await rm(new URL('assets/',site),{recursive:true,force:true});
  await rm(new URL('fonts/',site),{recursive:true,force:true});
  const appVersion = (await readFile(new URL('src/version.ts',project),'utf8')).match(/APP_VERSION = '([^']+)'/)?.[1];
  if (!appVersion) throw Error('No se pudo leer la versión de src/version.ts.');
  const viteResult = await viteBuild({
    root: fileURLToPath(project),
    configFile: false,
    logLevel: 'silent',
    esbuild: { jsx: 'automatic' },
    define: { 'process.env.NODE_ENV': '"production"' },
    // The number lives in index.html (gdpAppVersion), not inside a chunk: a chunk's name changes with
    // its content and with that of every chunk it imports, so a version bump used to rename them all.
    plugins: [{
      name: 'version-in-page',
      resolveId(id, importer) {
        if (importer && importer.includes('/src/') && /(^|\/)version(\.ts)?$/.test(id)) return '\0gdp-version';
      },
      load(id) {
        if (id === '\0gdp-version') return "export const APP_VERSION=globalThis.gdpAppVersion||'';";
      },
    }],
    build: {
      write: false,
      target: 'es2022',
      minify: 'esbuild',
      cssCodeSplit: false,
      modulePreload: false,
      assetsInlineLimit: 0,
      rollupOptions: {
        input: { app: fileURLToPath(new URL('src/main.tsx', project)) },
        external: [/^\/fonts\//],
        output: {
          format: 'es',
          entryFileNames: '[name]-[hash].js',
          chunkFileNames: 'c-[hash].js',
          assetFileNames: '[name]-[hash][extname]',
          experimentalMinChunkSize: 3000,
        },
      },
    },
  });
  const viteOutput = Array.isArray(viteResult) ? viteResult[0].output : viteResult.output;
  const jsChunks = viteOutput.filter(item => item.type === 'chunk');
  const cssAssets = viteOutput.filter(item => item.type === 'asset' && item.fileName.endsWith('.css'));
  const chunkByName = new Map(jsChunks.map(c => [c.fileName, c]));
  await mkdir(new URL('assets/',site),{recursive:true});
  await mkdir(new URL('fonts/',site),{recursive:true});
  const files = [];
  // A vella axuda diferida segue dispoñible para xanelas que aínda executan a 0.6.172.
  await copyFile(new URL('public/compat/c-6BLKMTOC.js',project),new URL('assets/c-6BLKMTOC.js',site));
  files.push('./assets/c-6BLKMTOC.js');
  // The reader and its decoding resources are optional. The worker and its fonts never load at startup.
  const pdfPackage = new URL('node_modules/pdfjs-dist/', project);
  const {version:pdfVersion} = JSON.parse(await readFile(new URL('package.json',pdfPackage),'utf8'));
  const pdfPath=`assets/pdf-${pdfVersion}/`;
  const addPdfAsset=async(source,target=source)=>{
    await mkdir(new URL(pdfPath+target.slice(0,target.lastIndexOf('/')+1),site),{recursive:true});
    await copyFile(new URL(source,pdfPackage),new URL(pdfPath+target,site));
    files.push('./'+pdfPath+target);
  };
  await addPdfAsset('LICENSE');
  await addPdfAsset('legacy/build/pdf.worker.min.mjs','pdf.worker.min.mjs');
  for(const directory of ['cmaps','standard_fonts','wasm']){
    for(const entry of await readdir(new URL(directory+'/',pdfPackage),{withFileTypes:true})){
      if(entry.isFile())await addPdfAsset(directory+'/'+entry.name);
    }
  }
  // Cards published before crops were included. Keep on demand, outside the startup cache.
  const crops = {};
  const directory = new URL('public/recomendacions/', project);
  for (const file of (await readdir(directory).catch(() => [])).sort()) {
    if (!/^\d{1,12}(-\d{1,7}){4}\.webp$/.test(file)) continue;
    const bytes = await readFile(new URL(file, directory));
    const name = './assets/reco-' + createHash('sha256').update(bytes).digest('hex').slice(0,12) + '.webp';
    await writeFile(new URL(name, site), bytes);
    files.push(name);
    crops[file.slice(0,-5)] = name;
  }
  // Discover the cover at publication time. Only a local, fingerprinted filename
  // goes into the page. A changed or withdrawn recommendation is never rendered here.
  let firstCrop, recosSnapshot = '';
  if (process.env.GITHUB_ACTIONS === 'true') {
    try {
      const response = await fetch(apiUrl, {
        method:'POST', headers:{'Content-Type':'text/plain;charset=UTF-8'},
        body: JSON.stringify({name:'leerRecomendaciones',args:[]}),
        signal: AbortSignal.timeout(6000),
      });
      const result = await response.json();
      const first = result.ok && result.value?.items?.[0], z = first?.zones?.[0];
      const rawItems = result.ok && Array.isArray(result.value?.items) ? result.value.items : null;
      const snapItems = [];
      if (rawItems) {
        for (const item of rawItems) {
          const iz = item?.zones?.[0];
          const key = item?.imageId && iz && !item.whole
            ? [item.imageId,...[iz.x,iz.y,iz.w,iz.h].map(v=>Math.round(v*1e6))].join('-')
            : '';
          if (key && !crops[key] && typeof item.crop === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(item.crop)) {
            const bytes = Buffer.from(item.crop.slice('data:image/jpeg;base64,'.length), 'base64');
            const name = './assets/reco-' + createHash('sha256').update(bytes).digest('hex').slice(0,12) + '.jpg';
            await writeFile(new URL(name, site), bytes);
            files.push(name);
            crops[key] = name;
          }
          const {crop:_crop, ...light} = item;
          snapItems.push(light);
        }
      }
      // The list itself goes with the page (without inline base64 crops, extracted above as assets):
      // Inicio paints the cards without waiting for the gateway, and the gateway's answer replaces
      // it as soon as it arrives (recoData.ts, cachedRecos).
      const listed = rawItems ? JSON.stringify({items:snapItems,publicado:Number(result.value.publicado)||0}) : '';
      if (listed && listed.length <= 20000) recosSnapshot = '<script>globalThis.gdpRecsSnapshot=' + listed.replace(/</g,'\\u003c') + ';</script>';
      if (first?.imageId && z && !first.whole) {
        firstCrop = crops[[first.imageId,...[z.x,z.y,z.w,z.h].map(v=>Math.round(v*1e6))].join('-')];
      }
    } catch { console.warn('A portada cargarase coa resposta de recomendacións.'); }
  }
  const homeRecos='(!location.hash||/^(#screen=home)(?:&|$)/.test(location.hash))&&!new URLSearchParams(location.search).has("instalar")';
  const coverHint = firstCrop ? '<script>if('+homeRecos+'&&!navigator.serviceWorker?.controller&&!navigator.connection?.saveData){try{'+
    'if(!localStorage.getItem("gdp-recomendacions")){const l=document.createElement("link");l.as="image";l.rel="preload";'+
    'l.fetchPriority="high";l.href='+JSON.stringify(firstCrop)+';document.head.append(l)}}catch{}}</script>' : '';
  let entryJs, entryCss;
  // Fonts carry their fingerprint too: an update downloads only what really changed.
  const fontFiles = new Set(), startupFonts = [];
  const publishFont = async name => {
    const bytes = await readFile(new URL('public/fonts/' + name, project));
    const dot = name.lastIndexOf('.');
    const published = name.slice(0,dot) + '-' + createHash('sha256').update(bytes).digest('hex').slice(0,8) + name.slice(dot);
    await writeFile(new URL('fonts/' + published, site), bytes);
    fontFiles.add(published);
    return published;
  };
  const pdfFontName = await publishFont('NotoSans-Regular.ttf');
  for (const asset of cssAssets) {
    let text = typeof asset.source === 'string' ? asset.source : Buffer.from(asset.source).toString('utf8');
    const named = new Map([['NotoSans-Regular.ttf', pdfFontName]]);
    for (const [, f] of text.matchAll(/url\(["']?\/fonts\/([\w.-]+)["']?\)/g)) if (!named.has(f)) {
      named.set(f, await publishFont(f));
      if (!lazyFonts.includes(f)) startupFonts.push(named.get(f));
    }
    text = text.replace(/url\(["']?\/fonts\/([\w.-]+)["']?\)/g, (_, f) => 'url(../fonts/' + named.get(f) + ')');
    // The name is the fingerprint of what is written, fonts included.
    entryCss = 'app-' + createHash('sha256').update(text).digest('hex').slice(0,8).toUpperCase() + '.css';
    await writeFile(new URL('assets/' + entryCss, site), text);
    files.push('./assets/' + entryCss);
  }
  for (const chunk of jsChunks) {
    const name = chunk.fileName;
    let text = chunk.code.replaceAll('"/sw.js"','"./sw.js"');
    // Un registro en la raíz del dominio dejaría la web sin sw.js (y sin modo sin conexión) sin dar ningún error.
    if (text.includes('"/sw.js"')) throw Error(name + ': el service worker debe registrarse con ./sw.js, no con /sw.js.');
    if (chunk.isEntry) { entryJs = name; if (!/serviceWorker\.register\("\.\/sw\.js"/.test(text)) throw Error(name + ': falta serviceWorker.register("./sw.js").'); }
    await writeFile(new URL('assets/' + name, site), text);
    files.push('./assets/' + name);
  }
  const entryChunk = chunkByName.get(entryJs);
  const startupChunks = (entryChunk?.imports ?? []).filter(i => i.endsWith('.js'));
  const textFont = startupFonts.find(f => f.startsWith('Roboto-Android'));
  const iconFont = startupFonts.find(f => f.startsWith('MaterialSymbols-AndroidUI'));
  const filledFont = startupFonts.find(f => f.startsWith('MaterialSymbols-AndroidFilled'));
  if (!textFont || !iconFont || !filledFont) throw Error('No se encontraron las fuentes de arranque.');
  const transportSource = alto + (await readFile(new URL('./transport.js', import.meta.url), 'utf8')).replace(
    "return new Response(decode('GDP_PDF_FONT_BASE64'), {headers:{'Content-Type':'font/ttf'}});",
    "return fetchOriginal(new URL('fonts/" + pdfFontName + "', document.baseURI));");
  if (transportSource.includes('GDP_PDF_FONT_BASE64')) throw Error('transport.js: no se pudo cambiar la fuente del PDF.');
  const pagesTransport = (await transform(transportSource, {target:'es2022',minify:true})).code
    + 'globalThis.gdpCrops=' + JSON.stringify(crops) + ';';
  const transportName = 'transport-' + createHash('sha256').update(pagesTransport).digest('hex').slice(0,8) + '.js';
  await writeFile(new URL('assets/' + transportName, site), pagesTransport);
  files.push('./assets/' + transportName);
  const loaderStart = html.indexOf('<script>\n(async function');
  const failure = html.slice(html.indexOf("const splash = document.getElementById('gdp-splash')", loaderStart), html.indexOf('console.error(error);', loaderStart));
  // What WhatsApp, Telegram and the rest show when the link is shared.
  const home = 'https://petoacg.github.io/galicianadepeto-web/';
  const about = JSON.parse(await readFile(new URL('public/manifest.webmanifest',project),'utf8')).description + ' Aplicación independente.';
  const preview = '<link rel="canonical" href="' + home + '"><meta name="description" content="' + about + '">' + Object.entries({type:'website',site_name:'Galiciana de Peto',title:'Galiciana de Peto',
    description:about,url:home,image:home+'compartir.jpg','image:width':1200,'image:height':630,'image:type':'image/jpeg',
    'image:alt':'Galiciana de Peto: persoas, lugares e historias entre as súas páxinas',locale:'gl_ES','locale:alternate':'es_ES'})
    .map(([name,value]) => '<meta property="og:' + name + '" content="' + value + '">').join('') + '<meta name="twitter:card" content="summary_large_image">';

  const earlyRecos='<script>if('+homeRecos+'&&!globalThis.google?.script?.run){' +
    'const control=new AbortController(),timer=setTimeout(()=>control.abort(),90000);' +
    'globalThis.gdpRecsEarly=fetch(globalThis.gdpAppsScriptEndpoint,{method:"POST",credentials:"omit",headers:{"Content-Type":"text/plain;charset=UTF-8"},body:\'{"name":"leerRecomendaciones","args":[]}\',signal:control.signal})' +
    '.then(async r=>{const v=await r.json();if(!r.ok||!v.ok)throw Error(v.error||"recomendacions");return v.value}).finally(()=>clearTimeout(timer));' +
    'globalThis.gdpRecsEarly.catch(()=>{});}</script>';
  // The app's stylesheet goes after the splash's inline style, so the app's body rules win.
  const page = html.slice(0, loaderStart).replace('<title>', () =>
    preview + (process.env.GDP_ALLOW_INDEXING === '1' ? '' : '<meta name="robots" content="noindex, nofollow">') + '<meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="GdPeto"><meta name="theme-color" content="#212425"><meta name="apple-mobile-web-app-status-bar-style" content="black"><script>try{var t=localStorage.getItem(\'ui_theme\');if(t===\'light\'||t===\'system\'&&matchMedia(\'(prefers-color-scheme: light)\').matches){document.querySelector(\'meta[name=theme-color]\').content=\'#FCFCF9\';document.querySelector(\'meta[name=apple-mobile-web-app-status-bar-style]\').content=\'default\'}}catch(e){}</script>' +
    '<link rel="manifest" href="./manifest.webmanifest"><link rel="icon" href="./icon.svg">' +
    '<link rel="apple-touch-icon" href="./apple-touch-icon.png">' +
    '<link rel="preconnect" href="https://biblioteca.galiciana.gal"><link rel="preconnect" href="' + apiUrl.origin + '" crossorigin>' +
    // Fonts the first screen needs, asked for with the page instead of after the stylesheet: the
    // icons always (they stay blank until their font arrives); Roboto only where it is the letter,
    // not on Apple devices, which read in their own (main.tsx, html.apple).
    '<script>(function(){function p(h,t){var l=document.createElement("link");l.rel="preload";l.as="font";l.type=t;l.crossOrigin="";l.href=h;document.head.appendChild(l)}' +
    'p("./fonts/' + iconFont + '","font/ttf");p("./fonts/' + filledFont + '","font/ttf");if(/Macintosh|iPhone|iPad|iPod/.test(navigator.userAgent))document.documentElement.classList.add("apple");else p("./fonts/' + textFont + '","font/woff2")})()</script>' +
    '<script>globalThis.gdpAppVersion=' + JSON.stringify(appVersion) + ';globalThis.gdpAppsScriptEndpoint=' + JSON.stringify(apiUrl.href) + ';globalThis.gdpFail=function(){' + failure + 'navigator.serviceWorker?.getRegistration().then(r=>r?.waiting?.postMessage({type:"ACTIVATE"}));};</script>' + earlyRecos + coverHint + recosSnapshot + '<title>').replace('</head>', () => '<link rel="stylesheet" href="./assets/' + entryCss + '"></head>') +
    '<script src="./assets/' + transportName + '"></script>' +
    // Start the one Home request while the module graph loads. Its first published crop can
    // then be discovered before React mounts; the full page keeps its existing viewer warmup.
    '<script>if('+homeRecos+'){' +
    'globalThis.gdpRecsEarly??=fetch("/api/recomendacions").then(async r=>{const v=await r.json();if(!r.ok||v.error)throw Error(v.error||"recomendacions");return v});' +
    'globalThis.gdpRecsEarly.then(v=>{const first=v.items?.[0],z=first?.zones?.[0];if(!first?.imageId||first.whole||first.crop||!z)return;' +
    'const key=[first.imageId,...[z.x,z.y,z.w,z.h].map(n=>Math.round(n*1e6))].join("-");const src=globalThis.gdpCrops?.[key];if(!src||[...document.querySelectorAll("link[as=image]")].some(l=>l.getAttribute("href")===src))return;' +
    'const link=document.createElement("link");link.rel="preload";link.as="image";link.href=src;link.fetchPriority="high";document.head.append(link)},()=>{});' +
    '}</script>' +
    // The pieces the app imports on start are asked for with it, not after it arrives.
    startupChunks.map(c => '<link rel="modulepreload" href="./assets/' + c + '">').join('') +
    '<script type="module" src="./assets/' + entryJs + '" onerror="gdpFail()"></script></body></html>';
  await writeFile(new URL('index.html',site),page);
  // Unha entrada de rede para recuperar a app cando unha xanela conserva o servizo anterior.
  await writeFile(new URL('abrir.html',site),page);
  await rm(new URL('hoxe/',site),{recursive:true,force:true});
  await mkdir(new URL('hoxe/',site),{recursive:true});
  for (const name of hoxeFiles.filter(n => /^\d{4}-\d{2}\.json$/.test(n))) await writeFile(new URL('hoxe/'+name,site),JSON.stringify(await monthWithCounts(name)));
  // Own covers for the days whose Galiciana miniature is too small (scripts/hoxe-miniaturas.mjs).
  await mkdir(new URL('hoxe/mini/',site),{recursive:true});
  for (const name of (await (await import('node:fs/promises')).readdir(new URL('public/hoxe/mini/', project)).catch(() => [])).filter(n => /^\d+\.webp$/.test(n))) await copyFile(new URL('public/hoxe/mini/'+name,project),new URL('hoxe/mini/'+name,site));
  // «Un día na hemeroteca»: one file per year of every number in the Hemeroteca (scripts/hemeroteca/).
  await rm(new URL('dias/',site),{recursive:true,force:true});
  await mkdir(new URL('dias/',site),{recursive:true});
  for (const name of (await (await import('node:fs/promises')).readdir(new URL('public/dias/', project)).catch(() => [])).filter(n => /\.json$/.test(n))) await copyFile(new URL('public/dias/'+name,project),new URL('dias/'+name,site));
  await writeFile(new URL('.nojekyll',site),'');
  // The repository's description: what the app does and how to install it, step by step.
  await copyFile(new URL('pages-README.md',project),new URL('README.md',site));
  const manifest = JSON.parse(await readFile(new URL('public/manifest.webmanifest',project),'utf8'));
  Object.assign(manifest,{id:'./',start_url:'./',scope:'./',
    // Lets the browser tab know the app is already installed on this phone (getInstalledRelatedApps).
    related_applications:[{platform:'webapp',url:'https://petoacg.github.io/galicianadepeto-web/manifest.webmanifest'}]});
  for (const icon of manifest.icons) icon.src = '.' + icon.src;
  for (const shot of manifest.screenshots ?? []) shot.src = '.' + shot.src;
  // Shortcuts (long press on the icon) and the share target live under the site's folder too.
  for (const cut of manifest.shortcuts ?? []) { cut.url = '.' + cut.url; for (const icon of cut.icons ?? []) icon.src = '.' + icon.src; }
  if (manifest.share_target) manifest.share_target.action = '.' + manifest.share_target.action;
  // The store-like install sheet of Chrome shows these images.
  await mkdir(new URL('screenshots/',site),{recursive:true});
  for (const shot of manifest.screenshots ?? []) await copyFile(new URL('public'+shot.src.slice(1),project),new URL(shot.src.slice(2),site));
  await writeFile(new URL('manifest.webmanifest',site),JSON.stringify(manifest));
  for (const name of ['icon.svg','icon-any-192.png','icon-any-512.png','icon-192.png','icon-512.png','apple-touch-icon.png','install-badge.svg','compartir.jpg','404.html']) {
    await copyFile(new URL('public/'+name,project),new URL(name,site));
  }
  // What the entry imports directly is needed to open; what it asks for with import() is not.
  const shared = new Set();
  const follow = name => { for (const file of chunkByName.get(name)?.imports ?? []) {
    if (file.endsWith('.js') && !shared.has('./assets/' + file)) { shared.add('./assets/' + file); follow(file); }
  } };
  follow(entryJs);
  // The screens the entry asks for once idle are kept with it when sw.js installs: offline, and after
  // an update, they open from the cache like the rest of what is essential.
  const later = new Set();
  const skipFromStartup = chunk => !chunk
    || /\/src\/(InstallGate|KeyboardHelp|PdfReader|recoCrop|errorReport)\./.test(chunk.facadeModuleId || '')
    || chunk.moduleIds.some(id => /node_modules\/(pdf-lib|@pdf-lib|pdfjs-dist)\//.test(id));
  for (const file of entryChunk?.dynamicImports ?? []) {
    if (!file.endsWith('.js') || skipFromStartup(chunkByName.get(file))) continue;
    const one = new Set();
    const walk = f => {
      if (one.has(f) || f === entryJs) return;
      one.add(f);
      for (const i of chunkByName.get(f)?.imports ?? []) if (i.endsWith('.js')) walk(i);
    };
    walk(file);
    for (const f of one) if (!shared.has('./assets/' + f)) later.add('./assets/' + f);
  }
  const startup = ['./','./index.html','./manifest.webmanifest','./icon-any-192.png','./icon-any-512.png','./icon-192.png','./icon-512.png','./icon.svg','./apple-touch-icon.png','./assets/'+entryJs,...shared,...later,'./assets/'+entryCss,'./assets/'+transportName,...startupFonts.map(f=>'./fonts/'+f)];
  // The version covers every published byte, so a change in any of them reaches the phones.
  const fingerprint = createHash('sha256');
  const kept = [...files,...[...fontFiles].map(f=>'./fonts/'+f)].sort();
  for (const path of new Set([...startup.slice(1),...kept])) fingerprint.update(path).update(await readFile(new URL(path,site)));
  const template = await readFile(new URL('./sw.template.js', import.meta.url), 'utf8');
  fingerprint.update(template);
  const pdfPrefix='./'+pdfPath;
  const values = {GDP_VERSION:fingerprint.digest('hex').slice(0,12),GDP_STARTUP:startup,GDP_PDF_PREFIX:pdfPrefix,GDP_KEPT:kept.filter(p=>!startup.includes(p)).map(path=>path.startsWith(pdfPrefix)?'@'+path.slice(pdfPrefix.length):path),GDP_ESSENTIAL:['./assets/'+entryJs,...shared,...later,'./assets/'+entryCss,'./assets/'+transportName]};
  const worker = template.replace(/= (GDP_\w+);/g, (_, name) => '= ' + JSON.stringify(values[name]) + ';').replace('prefix + GDP_VERSION', () => 'prefix + ' + JSON.stringify(values.GDP_VERSION));
  if (/= GDP_|\+ GDP_/.test(worker)) throw Error('sw.template.js: quedan valores sin poner.');
  await writeFile(new URL('sw.js',site), worker);
}
