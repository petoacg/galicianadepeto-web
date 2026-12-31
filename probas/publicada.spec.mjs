// Pruebas de la web publicada, tal como llega al teléfono. No llaman a Galiciana ni al script de Google.
import {test as base, expect} from '@playwright/test';
import {readdir, stat, readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {scope, serve} from './servidor.mjs';
import {ficha, obra, obraPdf, obraSenTexto, simulate} from './galiciana.mjs';
const root = fileURLToPath(new URL(process.env.GDP_SITE ?? '../', import.meta.url));
const requireFromApp = createRequire(new URL('../pwa/package.json', import.meta.url));

const test = base.extend({
  site: async ({}, use) => { const site = await serve(root); await use(site); await site.close(); },
  app: async ({site, context, page}, use) => {
    const errors = [];
    page.on('pageerror', error => errors.push(String(error)));
    // Como instalada: en una pestaña normal saldría encima la pantalla de instalación.
    // «Tal día como hoxe» ya respondido hoy: en WebKit con service worker la petición saldría a la red real.
    await page.addInitScript(() => { const d = new Date(), day = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((v, i) => String(v).padStart(i ? 2 : 4, '0')).join('-');
      try { localStorage.setItem('gdpeto-hoxe-' + day, JSON.stringify({date: day, items: []})); } catch {} });
    await page.addInitScript(() => { const original = window.matchMedia.bind(window);
      window.matchMedia = query => /display-mode:\s*standalone/.test(query) ? original('all') : original(query); });
    await context.route(url => url.hostname !== '127.0.0.1', route => route.abort());
    await use({page, site, errors, ready: () => expect(page.getByRole('heading', {name: 'Galiciana de Peto', level: 1})).toBeVisible(),
      controlled: async () => {
        await page.evaluate(() => navigator.serviceWorker.ready);
        await page.waitForFunction(() => navigator.serviceWorker.controller);
      }});
    expect(errors).toEqual([]);
  },
});
// Lo que hace el navegador cuando la versión publicada cambia: la misma web con otro sw.js.
const newer = (file, body) => file === 'sw.js' ? Buffer.from(String(body).replace(/prefix \+ "\w+"/, 'prefix + "nova"'))
  : file === 'index.html' ? Buffer.from(String(body).replace('<html lang="gl">', '<html lang="gl" data-nova>')) : undefined;
// A versión nova aplícase cando Inicio leva un momento tranquilo e despois recarga: cunha máquina cargada pasa
// dos 5 s de costume. Cando Chrome a deixa atascada tarda máis de 45 s, así que esta espera segue descubríndoo.
const actualizada = page => expect(page.locator('html')).toHaveAttribute('data-nova', '', {timeout: 15_000});

test('abre en gallego y con un solo título', async ({app}) => {
  await app.page.goto(app.site.url); await app.ready();
  await expect(app.page.locator('h1')).toHaveCount(1);
  await expect(app.page.locator('html')).toHaveAttribute('lang', /^gl/);
});
test('los tres destinos abren', async ({app}) => {
  await app.page.goto(app.site.url); await app.ready();
  const bar = app.page.getByRole('navigation', {name: 'Navegación principal'});
  for (const name of ['Explorar', 'Gardados', 'Buscar']) {
    await bar.getByRole('button', {name, exact: true}).click();
    await expect(bar.getByRole('button', {name, exact: true})).toHaveAttribute('aria-current', 'page');
  }
});
test('no se sale de la pantalla a 360 px', async ({app}) => {
  await app.page.setViewportSize({width: 360, height: 740});
  await app.page.goto(app.site.url); await app.ready();
  expect(await app.page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});
test('la primera carga no trae las piezas del PDF', async ({app}) => {
  await app.page.goto(app.site.url); await app.ready(); await app.controlled();
  expect(app.site.state.requests.filter(path => /NotoSans|\/pdf-/.test(path))).toEqual([]);
  const scripts = app.site.state.requests.filter(path => path.endsWith('.js'));
  const sizes = await Promise.all([...new Set(scripts)].map(async path => (await stat(root + path.slice(scope.length))).size));
  expect(sizes.reduce((a, b) => a + b, 0)).toBeLessThan(842_000); // 839,8 KB (31 dec, ErrorBoundary en App e pulido técnico do bloque 2). 834,7 KB (22 dec, ir e volver coma follas sobre unha mesa, barra que cede ao teclado). 828,2 KB (22 dec, avisos de espera e textos da crítica 0.7.74). 827 KB (22 dec, imaxe para cada gravación). 822,5 KB (22 dec, un só criterio de movemento). 820 KB (22 dec, son e vídeo na ficha, portadas e fichas de Explorar). 806,6 KB (22 dec, volver á mesma fila 0.7.61). 803,7 KB (22 dec, pulido de movemento 0.7.52, arranque no toque 0.7.53 e arranxos do Pixel 0.7.54). 798,0 KB (20 dec, vistas de gardados, compartir ZIP, exportacións e atallos). 792,0 KB (20 dec, tras la ayuda de gestos y la persistencia). 791,4 KB (20 dec, persistencia pedida al gardar por primeira vez). 790,1 KB (20 dec, Subliñador «un xesto»: acciones extra del aviso). 789,4 KB (20 dec, snapshot compartido, memos de Gardados): 788,4 KB (19 dec): includes the separately loaded pinch-preview module, the «Última copia» reminder (2,1 KB) and the error report (3,3 KB; the report loads only on pressing its button) in the install cache.
});
test('para pintar Inicio sólo se precarga lo de Inicio', async () => {
  const html = await readFile(root + 'index.html', 'utf8');
  const first = [...html.matchAll(/<(?:link rel="modulepreload" href|script type="module" src)="\.\/(assets\/[\w.-]+\.js)"/g)].map(m => m[1]);
  const sizes = await Promise.all(first.map(async path => (await stat(root + path)).size));
  const texts = await Promise.all(first.map(path => readFile(root + path, 'utf8')));
  // 19 dec: Gardar en, la nota y la copia ZIP llegan con la pantalla que los usa, no al abrir la app.
  expect(first.filter((_, i) => /gdpeto-primeira-gardada|"manifest\.json"/.test(texts[i]))).toEqual([]);
  expect(sizes.reduce((a, b) => a + b, 0)).toBeLessThan(458_000); // 455,8 KB (31 dec, ErrorBoundary en App). 453 KB (22 dec, ir e volver coma follas sobre unha mesa). 446,2 KB (22 dec, un só criterio de movemento: despregar, deslizar e saír). 440 KB (22 dec, son e vídeo na lectura do catálogo); 431 KB (19 dec); antes, 480 KB.
});
test('abre sin conexión', async ({app, context}) => {
  await app.page.goto(app.site.url); await app.ready(); await app.controlled();
  await context.setOffline(true);
  await app.page.reload(); await app.ready();
});
test('los JSON de «Tal día» ya vistos abren sin conexión y los nunca vistos no rompen nada', async ({app, context}) => {
  await app.page.goto(app.site.url); await app.ready(); await app.controlled();
  const ask = path => app.page.evaluate(async url => { const r = await fetch(url); return [r.status, r.ok ? (await r.text()).length : 0]; }, path);
  const online = await ask('./dias/publicacions.json');
  expect(online[0]).toBe(200);
  await app.page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => app.page.evaluate(async () => !!(await (await caches.open('gdp-dias')).match(new URL('./dias/publicacions.json', location.href))))).toBe(true);
  await context.setOffline(true);
  expect(await ask('./dias/publicacions.json')).toEqual(online);
  expect((await ask('./hoxe/2026-12.json'))[0]).toBe(504);
});
test('abre aunque la red no responda', async ({app}) => {
  await app.page.goto(app.site.url); await app.ready(); await app.controlled();
  app.site.state.stall = true;
  const start = Date.now();
  await app.page.reload({waitUntil: 'commit'}); await app.ready();
  expect(Date.now() - start).toBeLessThan(4000);
});
test('la versión nueva se aplica al abrir y sólo baja lo que cambió', async ({app}) => {
  await app.page.goto(app.site.url); await app.ready(); await app.controlled();
  // Una pieza del PDF ya usada debe seguir guardada después de actualizar.
  const pdf = (await readdir(root + 'fonts')).find(name => name.startsWith('NotoSans'));
  await app.page.evaluate(path => fetch(path).then(r => r.arrayBuffer()), 'fonts/' + pdf);
  app.site.state.change = newer; app.site.state.requests.length = 0;
  await app.page.reload();
  await actualizada(app.page); await app.ready();
  expect(app.site.state.requests.filter(path => /\/(assets|fonts)\//.test(path))).toEqual([]);
  expect(await app.page.evaluate(async path => !!(await caches.match(new URL(path, location.href).href)), 'fonts/' + pdf)).toBe(true);
  expect((await app.page.evaluate(() => caches.keys())).filter(name => name.startsWith('gdp-pages-'))).toEqual(['gdp-pages-nova']);
});
test('la versión nueva conserva el tema y revalida el manifiesto de la instalación anterior', async ({app, context}) => {
  const {site, page} = app;
  const manifest = () => page.evaluate(async () => (await (await fetch('./manifest.webmanifest')).json()).theme_color);
  site.state.change = (file, body) => file === 'manifest.webmanifest' ? String(body).replace('#212425','#13212D') : undefined;
  await page.goto(site.url); await app.ready(); await app.controlled();
  expect(await manifest()).toBe('#13212D');
  await page.evaluate(() => localStorage.setItem('ui_theme','light'));
  site.state.change = newer;
  expect(await manifest()).toBe('#212425');
  await page.reload();
  await actualizada(page);
  await app.ready(); await app.controlled();
  await expect(page.locator('meta[name=theme-color]')).toHaveAttribute('content','#FCFCF9');
  await context.setOffline(true);
  expect(await manifest()).toBe('#212425');
});

test('a actualización repara a folla da 0.6.172 mesmo se outra xanela atrasa a activación', async ({app, context}) => {
  const {page,site}=app;
  await page.goto(site.url); await app.ready(); await app.controlled();
  const other=await context.newPage();
  await other.goto(site.url);
  await other.waitForFunction(()=>navigator.serviceWorker.controller);
  try {
    await page.evaluate(async()=>{
      const cache=await caches.open('gdp-pages-c9af3e64ffc9');
      await cache.put(new URL('./assets/app-1BB87983.css',location.href),new Response('.house-rec{display:flex}',{headers:{'Content-Type':'text/css'}}));
      localStorage.setItem('test-recovery-preserves','yes');
    });
    site.state.change=newer;
    await page.evaluate(async()=>{const reg=await navigator.serviceWorker.getRegistration();await reg.update()});
    await page.waitForFunction(async()=>!!(await navigator.serviceWorker.getRegistration()).waiting);
    const repaired=()=>page.evaluate(async()=>{
      const cache=await caches.open('gdp-pages-c9af3e64ffc9');
      const response=await cache.match(new URL('./assets/app-1BB87983.css',location.href));
      return response?.text();
    });
    await expect.poll(repaired).toContain('.house-rec{position:relative}');
    const gate=()=>page.evaluate(async()=>{
      const cache=await caches.open('gdp-pages-c9af3e64ffc9');
      const response=await cache.match(new URL('./assets/c-6BLKMTOC.js',location.href));
      return response?.status;
    });
    await expect.poll(gate).toBe(200);
    expect(await page.evaluate(()=>localStorage.getItem('test-recovery-preserves'))).toBe('yes');
    expect((await page.request.get(site.url+'abrir.html')).ok()).toBe(true);
  }finally{await other.close()}
});

test('si no está guardada entera, se abre desde la red', async ({app}) => {
  await app.page.goto(app.site.url); await app.ready(); await app.controlled();
  await app.page.evaluate(async () => { for (const name of await caches.keys()) { const cache = await caches.open(name);
    for (const request of await cache.keys()) if (/\/assets\/app-.*js$/.test(request.url)) await cache.delete(request); } });
  await app.page.reload(); await app.ready();
});
for (const [que, archivo] of [['el diseño', /\/assets\/app-.*css$/], ['un trozo del programa', /\/assets\/c-.*js$/], ['el transporte', /\/assets\/transport-.*js$/]])
test('si falta ' + que + ' y el servidor ya cambió, se abre la versión nueva', async ({app}) => {
  await app.page.goto(app.site.url); await app.ready(); await app.controlled();
  await app.page.evaluate(async source => { for (const name of await caches.keys()) { const cache = await caches.open(name);
    for (const request of await cache.keys()) if (new RegExp(source).test(request.url)) await cache.delete(request); } }, archivo.source);
  app.site.state.change = newer;
  await app.page.reload(); await app.ready();
  await expect(app.page.locator('html')).toHaveAttribute('data-nova', '');
});
test('el aviso de actualización terminada se anuncia sólo una vez', async ({app}) => {
  await app.page.goto(app.site.url); await app.ready(); await app.controlled();
  const notice = app.page.getByRole('status').filter({hasText: 'Actualizouse á versión'});
  await expect(notice).toHaveCount(0);
  app.site.state.change = newer; await app.page.reload();
  await actualizada(app.page);
  await expect(notice).toBeVisible();
  await expect(app.page.getByRole('alertdialog')).toHaveCount(0);
  const nav = app.page.getByRole('navigation',{name:'Navegación principal'});
  await nav.getByRole('button',{name:'Gardados',exact:true}).click();
  await expect(notice).toHaveCount(0);
  await nav.getByRole('button',{name:'Buscar',exact:true}).click();
  await expect(notice).toHaveCount(0);
  await app.page.reload(); await app.ready();
  await expect(notice).toHaveCount(0);
});
// Chrome non remata o cambio se unha petición esperta o service worker vello mentres se activa o novo:
// «Tal día» pedía as súas portadas aos 3 s, case ao mesmo tempo. Aquí coinciden sempre.
test('mentres se activa a versión nova, Inicio non pide nada', async ({app}) => {
  const {page, site} = app;
  await page.addInitScript(() => {
    const held = [], later = window.setTimeout.bind(window), post = ServiceWorker.prototype.postMessage;
    window.setTimeout = (fn, delay, ...rest) => delay === 3000 ? (held.push(fn), 0) : later(fn, delay, ...rest);
    ServiceWorker.prototype.postMessage = function(message, ...rest) {
      if (message.type === 'AUTO_ACTIVATE') {
        const at = performance.now(), ask = window.fetch;
        sessionStorage.setItem('proba-retidos', String(held.length)); sessionStorage.setItem('proba-pedidos', '');
        window.fetch = (url, ...more) => { sessionStorage.setItem('proba-pedidos', sessionStorage.getItem('proba-pedidos') + ' ' + url); return ask(url, ...more); };
        sessionStorage.setItem('proba-calma', String(performance.getEntriesByType('resource').every(e => at - e.responseEnd > 250)));
        for (const fn of held.splice(0)) later(fn, 0);
      }
      return post.call(this, message, ...rest);
    };
  });
  await page.goto(site.url); await app.ready(); await app.controlled();
  site.state.change = newer; await page.reload();
  await actualizada(page); await app.ready();
  const seen = await page.evaluate(() => ['retidos', 'pedidos', 'calma'].map(name => sessionStorage.getItem('proba-' + name)));
  expect(Number(seen[0])).toBeGreaterThan(0);
  expect(seen.slice(1)).toEqual(['', 'true']);
});
test('se o navegador retén o cambio de versión, Inicio segue respondendo e actualízase cando chega', async ({app}) => {
  const {page, site} = app;
  await page.addInitScript(() => {
    const post = ServiceWorker.prototype.postMessage;
    // Acepta e non activa, como fai Chrome cando o service worker vello segue ocupado.
    ServiceWorker.prototype.postMessage = function(message, transfer) {
      if (message.type !== 'AUTO_ACTIVATE') return post.call(this, message, transfer);
      globalThis.probaAceptado = (globalThis.probaAceptado ?? 0) + 1; transfer[0].postMessage(true);
    };
  });
  await page.goto(site.url); await app.ready(); await app.controlled();
  site.state.change = newer; await page.reload();
  await page.waitForFunction(() => globalThis.probaAceptado);
  await expect.poll(() => page.evaluate(() => document.getElementById('root').inert), {timeout: 3500}).toBe(false);
  await page.getByRole('heading', {name: 'Galiciana de Peto', level: 1}).click();
  await page.waitForTimeout(1600);
  expect(await page.evaluate(() => [globalThis.probaAceptado, document.getElementById('root').inert])).toEqual([1, false]);
  await page.evaluate(async () => (await navigator.serviceWorker.getRegistration()).waiting.postMessage({type: 'ACTIVATE'}));
  await actualizada(page); await app.ready();
});
test('una versión pendiente no interrumpe una nota en edición', async ({app, context}) => {
  await simulate(context, []);
  const {page} = app;
  await page.goto(app.site.url); await app.ready(); await app.controlled();
  await busca(page, 'mestre canteiro');
  await page.locator('.thumb-button').first().click();
  await page.getByRole('button',{name:'Estoxo'}).click();
  await page.getByRole('button',{name:'Nota de referencia'}).click();
  await page.locator('#reference-note').fill('Pista aínda sen gardar');
  app.site.state.change = newer;
  await page.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update());
  await page.waitForFunction(async () => !!(await navigator.serviceWorker.getRegistration()).waiting);
  await page.waitForTimeout(1600);
  await expect(page.locator('#reference-note')).toHaveValue('Pista aínda sen gardar');
  await expect(page.locator('html')).not.toHaveAttribute('data-nova');
  await page.locator('.note-save').click();
  await page.waitForFunction(()=>!history.state?.gdpOverlay);
  await page.getByRole('button',{name:'Volver',exact:true}).click(); await expect(page).toHaveURL(/screen=search/);
  await page.getByRole('navigation',{name:'Navegación principal'}).getByRole('button',{name:'Buscar',exact:true}).click();
  await actualizada(page);
});
test('a outra xanela aberta conserva a súa sesión; actualizarase ao quedar libre', async ({app, context}) => {
  const {page} = app;
  await page.goto(app.site.url); await app.ready(); await app.controlled();
  const other = await context.newPage();
  await other.goto(app.site.url);
  await other.waitForFunction(() => !!navigator.serviceWorker.controller);
  app.site.state.change = newer;
  await page.reload(); await app.ready();
  await page.waitForFunction(async () => !!(await navigator.serviceWorker.getRegistration()).waiting);
  await page.waitForTimeout(1800);
  await expect(page.locator('html')).not.toHaveAttribute('data-nova');
  await expect(other.locator('html')).not.toHaveAttribute('data-nova');
  await other.close();
  await page.reload();
  await actualizada(page);
  await app.ready();
});
test('a actualización espera mentres o documento está a pantalla completa', async ({app}) => {
  const {page} = app;
  await page.goto(app.site.url); await app.ready(); await app.controlled();
  await page.evaluate(()=>document.documentElement.requestFullscreen());
  await expect.poll(()=>page.evaluate(()=>!!document.fullscreenElement)).toBe(true);
  app.site.state.change = newer;
  await page.evaluate(async ()=>(await navigator.serviceWorker.getRegistration()).update());
  await page.waitForFunction(async()=>!!(await navigator.serviceWorker.getRegistration()).waiting);
  await page.waitForTimeout(1600);
  await expect(page.locator('html')).not.toHaveAttribute('data-nova');
  await expect.poll(()=>page.evaluate(()=>!!document.fullscreenElement)).toBe(true);
  await page.evaluate(()=>document.exitFullscreen());
  await actualizada(page);
});
test('al compartir el enlace hay título, texto e imagen', async ({site, request}) => {
  const page = await (await request.get(site.url)).text();
  for (const name of ['og:title', 'og:description', 'og:image', 'og:url']) expect(page).toContain('property="' + name + '"');
  const image = page.match(/og:image" content="[^"]*\/([\w.-]+)"/)[1];
  expect((await request.get(site.url + image)).status()).toBe(200);
});
test('buscar, abrir una página y saltar con un chip', async ({app, context}) => {
  const log = []; await simulate(context, log);
  const {page} = app;
  await page.goto(app.site.url); await app.ready();
  await page.getByRole('textbox', {name: 'A túa busca'}).fill('mestre canteiro');
  await page.getByRole('textbox', {name: 'A túa busca'}).press('Enter');
  await expect(page.getByText(obra.title).first()).toBeVisible();
  await expect(page.locator('.hit')).toHaveCount(2);
  await page.locator('.hit').first().click();
  await expect(page.locator('h1.viewer-title')).toContainText(obra.title);
  await expect(page.getByText('Páxina 2 de 6')).toBeVisible();
  await expect(page.locator('.ocr-overlay rect').first()).toBeVisible();
  // Solo se anticipa la siguiente imagen en el sentido de lectura.
  const images=()=>[...new Set(log.filter(x => x.startsWith('imaxe:')))].sort();
  await expect.poll(images).toEqual(['imaxe:7002','imaxe:7003']);
  await expect(page.locator('.viewer-bottom')).toContainText('Mesa de traballo');
  await expect(page.locator('.viewer-bottom .match-page-chip,.match-scan')).toHaveCount(0);
  const next=page.getByRole('button',{name:'Seguinte coincidencia'});
  await next.click();
  await expect(page.locator('.match-query small')).toContainText('2/2');
  await next.click();
  await expect(page.locator('.match-query small')).toContainText('1/2');
  await expect(page.locator('.viewer-header')).toContainText('Páxina 2 de 6');
  await page.getByRole('button',{name:'Buscar no documento'}).click();
  await expect(page.locator('.doc-pages-label')).toHaveText('Páxinas:');
  await expect(page.locator('.doc-pages button')).toHaveText(['2','5']);
  expect(images()).toEqual(['imaxe:7002','imaxe:7003']);
  await page.locator('.match-page-chip', {hasText: '5'}).click();
  await expect(page.locator('.match-query')).toContainText('mestre canteiro');
  await expect(page.getByText('Páxina 5 de 6')).toBeVisible();
  await expect(page.locator('.facsimile img').first()).toBeVisible();
  await page.goBack();
  await expect(page.locator('.hit')).toHaveCount(2);
});
const busca = async (page, text) => {
  await page.getByRole('textbox', {name: 'A túa busca'}).fill(text);
  await page.getByRole('textbox', {name: 'A túa busca'}).press('Enter');
};
for (const reducedMotion of ['no-preference', 'reduce']) test(`a entrada dos resultados e das pestanas é breve e non se repite ao volver (${reducedMotion})`, async ({app, context}) => {
  await simulate(context, []);
  const {page} = app;
  await page.emulateMedia({reducedMotion});
  await page.addInitScript(() => {
    globalThis.__arrivals = [];
    const animate = Element.prototype.animate;
    Element.prototype.animate = function(frames, options) {
      if(this.id==='main'||this.matches('.page-copy,.work-heading,.hit,.actions-tip')) globalThis.__arrivals.push({target:this.id||this.className,frames,options});
      return animate.call(this,frames,options);
    };
  });
  await page.goto(app.site.url); await app.ready();
  const nav = page.getByRole('navigation', {name:'Navegación principal'});
  await nav.getByRole('button',{name:'Gardados',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Gardados',exact:true})).toBeVisible();
  const tab = await page.evaluate(()=>globalThis.__arrivals.filter(a=>a.target==='main'));
  // Since 0.7.52 a tab arrives in 280 ms with a 10 px lift; the screen left behind is a still copy that starts fading on the tap (22 dec).
  // With reduced motion, a single 140 ms fade and nothing moves.
  if(reducedMotion==='reduce') {
    expect(tab).toHaveLength(1);
    expect(tab[0].frames.every(frame=>!frame.transform)).toBe(true);
    expect(tab[0].options.duration).toBe(140);
  } else {
    const fades = await page.evaluate(()=>globalThis.__arrivals.filter(a=>/page-copy/.test(a.target))), lift = tab.find(a=>a.frames[0].transform);
    expect(fades.length).toBeGreaterThan(0); expect(Number(fades.at(-1).frames[1].opacity)).toBe(0);
    expect(fades.every(a=>a.options.duration<=280)).toBe(true); expect(lift.options.duration).toBeLessThanOrEqual(280);
    expect(lift.frames[0].transform).toBe('translateY(10px) scale(.992)');
  }
  await nav.getByRole('button',{name:'Buscar',exact:true}).click();
  await busca(page,'mestre canteiro');
  await expect(page.locator('.hit')).toHaveCount(2);
  const arrivals = () => page.evaluate(()=>globalThis.__arrivals.filter(a=>a.target!=='main'&&!/page-copy/.test(a.target)));
  const first = await arrivals();
  if(reducedMotion==='reduce') expect(first).toHaveLength(0);
  else {
    // Since 0.7.47 the first rows (up to six) rise in 380 ms, 42 ms apart.
    expect(first.length).toBeGreaterThan(0); expect(first.length).toBeLessThanOrEqual(6);
    expect(first.every(a=>a.options.duration+a.options.delay<=380+5*42)).toBe(true);
  }
  await page.locator('.thumb-button').first().click();
  await expect(page).toHaveURL(/screen=viewer/);
  await page.goBack(); await expect(page.locator('.hit')).toHaveCount(2);
  // Since 0.7.53 the screen comes back on the task after the tap's frame: wait until Resultados is the active screen.
  await expect(page.locator('h1.viewer-title')).toHaveCount(0);
  if(reducedMotion!=='reduce') await expect.poll(async()=>(await arrivals()).length).toBeGreaterThan(first.length);
  const after = await arrivals();
  expect(after.slice(0, first.length)).toEqual(first);
  const returned = after.slice(first.length);
  if(reducedMotion==='reduce') expect(returned).toHaveLength(0);
  else {
    expect(returned).toHaveLength(1);
    expect(returned[0].target).toBe('hit');
    expect(returned[0].frames[0]).toHaveProperty('backgroundColor');
  }
});
test('a axuda inicial e os controis seguen visibles con letra grande a 320 px', async ({app, context}) => {
  await simulate(context, []);
  const {page, site}=app;
  await page.setViewportSize({width:320,height:690});
  await page.goto(site.url); await app.ready();
  await page.evaluate(()=>{document.documentElement.style.fontSize='18.4px';window.dispatchEvent(new Event('resize'));});
  const mainHeading=page.locator('.tab-root-bar h1');
  expect(await mainHeading.evaluate(el=>parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThan(22);
  const input=page.getByRole('textbox',{name:'A túa busca'});
  const initialY=(await input.boundingBox()).y;
  await page.getByRole('button',{name:'Como buscar'}).focus();
  await expect.poll(async()=>Math.abs((await input.boundingBox()).y-initialY)).toBeLessThan(1);
  await page.getByRole('button',{name:'Como buscar'}).click();
  await expect(page.locator('.search-help-intro')).toBeVisible();
  expect(await page.locator('.search-help-intro').evaluate(el=>parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThan(16);
  await page.getByRole('button',{name:'Atrás',exact:true}).click(); await app.ready();
  await busca(page,'mestre canteiro');
  const tip=page.locator('.actions-tip');
  await expect(tip).toBeVisible();
  await expect.poll(()=>tip.evaluate(el=>{
    const bounds=el.getBoundingClientRect(),nav=document.querySelector('.bottom-nav').getBoundingClientRect();
    const first=document.querySelector('.hit-content').getBoundingClientRect();
    return bounds.top>=0&&bounds.bottom<=nav.top&&bounds.bottom<=first.top;
  })).toBe(true);
  await tip.getByRole('button',{name:'Entendido'}).click();
  const controls=page.locator('.result-controls');
  expect(await controls.evaluate(el=>new Set([...el.querySelectorAll('.text-button')].map(b=>Math.round(b.getBoundingClientRect().top))).size)).toBe(1);
  await page.getByRole('button',{name:'Filtros',exact:true}).click();
  await expect(page.locator('.search-theme-chips .native-chip')).toHaveCount(0);
  await page.getByRole('button',{name:'Tema orientativo'}).click();
  await expect(page.locator('.search-theme-chips .native-chip')).toHaveCount(8);
  expect(await page.locator('.search-theme-chips').evaluate(el=>el.scrollWidth<=el.clientWidth&&el.getBoundingClientRect().top>document.querySelector('.search-form-toggle').getBoundingClientRect().top)).toBe(true);
});
test('una búsqueda que se deja a medias no se pide dos veces y avisa si tarda', async ({app, context}) => {
  const log = []; await simulate(context, log, () => 8500);
  const {page} = app;
  await page.goto(app.site.url); await app.ready();
  await busca(page, 'mestre');
  await page.waitForTimeout(500);
  await page.goBack(); await app.ready();
  await busca(page, 'mestre');
  await expect(page.getByText('A busca segue se cambias de pantalla')).toBeVisible({timeout: 8000});
  await expect(page.locator('.hit')).toHaveCount(2);
  await expect(page.getByText('A busca segue se cambias de pantalla')).toHaveCount(0);
  expect(log.filter(x => x === 'buscarReferencia:mestre')).toHaveLength(1);
});
// A cleared cache can retain only the opaque generation marker, never a query or result.
const cachedSearches = page => page.evaluate(()=>new Promise((resolve,reject)=>{
  const open=indexedDB.open('gdp-buscas',1);
  open.onerror=()=>reject(open.error);
  open.onsuccess=()=>{
    const read=open.result.transaction('buscas').objectStore('buscas').getAll();
    read.onerror=()=>reject(read.error);
    read.onsuccess=()=>{
      open.result.close();
      resolve(read.result.filter(row=>row.key!=='@generation'||Object.keys(row).length!==2||typeof row.at!=='string'));
    };
  };
}));

test('borrar o historial noutra xanela invalida a resposta pendente',async({app,context})=>{
  await simulate(context,[]);
  const {page}=app;
  await page.goto(app.site.url);
  await busca(page,'mestre');
  await expect(page.locator('.hit').first()).toBeVisible();
  await expect(page.locator('.m3-linear-progress')).toHaveCount(0);
  const other=await context.newPage();
  let release, intercepted=false;
  const gate=new Promise(resolve=>{release=resolve});
  await other.route('**/*',async r=>{
    if(r.request().postData()?.includes('buscarReferencia')){
      intercepted=true;
      await gate;
    }
    await r.fallback();
  });
  try{
    await other.goto(app.site.url+'?captura');
    await busca(other,'canteiro');
    await expect.poll(()=>intercepted).toBe(true);
    await page.goto(app.site.url+'#screen=history');
    await page.getByRole('button',{name:'Borrar o historial'}).click();
    await page.getByRole('alertdialog').getByRole('button',{name:'Borrar'}).click();
    await expect(page.locator('.history-row')).toHaveCount(0);
    release();
    await expect(other.locator('.hit').first()).toBeVisible();
    await expect(other.locator('.m3-linear-progress')).toHaveCount(0);
    expect(await cachedSearches(page)).toEqual([]);
    await page.reload();
    await expect(page.getByRole('heading',{name:'Historial',exact:true})).toBeVisible();
    await expect(page.locator('.history-row')).toHaveCount(0);
  }finally{release();await other.close()}
});
test('una búsqueda hecha se abre al momento al volver, y se borra con las recientes', async ({app, context}) => {
  const log = []; let wait = 0; await simulate(context, log, () => wait);
  const {page} = app;
  await page.goto(app.site.url); await app.ready();
  await busca(page, 'mestre'); await expect(page.locator('.hit')).toHaveCount(2);
  wait = 6000;
  await page.waitForTimeout(400); await page.goBack(); await app.ready(); await page.reload(); await app.ready();
  await busca(page, 'mestre');
  await expect(page.locator('.hit')).toHaveCount(2, {timeout: 2000});
  // Y se refresca por detrás, sin vaciar la lista (los primeros resultados se leen por adelantado mientras tanto).
  const busca_ = () => log.filter(x => /^(buscarReferencia|resposta):/.test(x)).at(-1);
  expect(busca_()).toBe('buscarReferencia:mestre');
  await expect.poll(busca_, {timeout: 8000}).toBe('resposta:mestre');
  await expect(page.locator('.hit')).toHaveCount(2);
  await expect(page.locator('.m3-linear-progress')).toHaveCount(0);
  expect(await cachedSearches(page)).toHaveLength(1);
  await page.goBack(); await app.ready();
  await page.goto(app.site.url + '#screen=history');
  await page.getByRole('button', {name: 'Borrar o historial'}).click();
  await page.getByRole('alertdialog').getByRole('button', {name: 'Borrar'}).click();
  await expect.poll(()=>cachedSearches(page)).toEqual([]);
});
test('las variantes van de una en una y se paran al salir', async ({app, context}) => {
  const log = []; await simulate(context, log, text => text.startsWith('"') ? 0 : 1200);
  const {page} = app;
  await page.goto(app.site.url); await app.ready();
  await busca(page, '"mestre canteiro vello"');
  await expect(page.getByText('Comprobando outras grafías no OCR…')).toBeVisible();
  await expect.poll(() => log.filter(x => x.startsWith('buscarReferencia')).length).toBeGreaterThan(2);
  const pedidas = log.filter(x => x.startsWith('buscarReferencia:') && !x.includes('"')).length, respondidas = log.filter(x => x.startsWith('resposta:') && !x.includes('"')).length;
  expect(pedidas - respondidas).toBeLessThanOrEqual(1);
  await page.goBack(); await app.ready();
  await page.waitForTimeout(300); const antes = log.filter(x => x.startsWith('buscarReferencia')).length;
  await page.waitForTimeout(3500);
  expect(log.filter(x => x.startsWith('buscarReferencia')).length).toBe(antes);
});
const abreFicha = async ({page, site}) => page.goto(site.url + '#screen=record&url=' + encodeURIComponent('https://biblioteca.galiciana.gal/es/consulta/registro.do?id=1'));
test('la ficha enseña sus datos y abre la copia con páginas, no el PDF', async ({app, context}) => {
  const log = []; await simulate(context, log, undefined, {ficha: ficha()});
  await abreFicha(app);
  const {page} = app;
  await expect(page.getByRole('heading', {name: 'Datos do catálogo'})).toBeVisible();
  await expect(page.locator('dd', {hasText: 'Canteiros'})).toContainText('Pontes');
  await page.getByRole('button', {name: 'Abrir copia dixital'}).click();
  await expect(page.getByText('Páxina 1 de 6')).toBeVisible();
  expect(log).not.toContain('recursoReferencia:mets:' + obraPdf);
});
test('un título bibliográfico longo ten sitio na ficha e no visor', async ({app, context}) => {
  const fullTitle = '[Copia de las Reales Cédulas originales expedidas a favor de los interesados en la Real Fábrica de Mantelería de la Ciudad de La Coruña y sus ordenanzas]';
  const abbreviated = '[Copia de las Reales Cédulas originales expedidas a favor de los interesados ... ]';
  await simulate(context, [], undefined, {ficha: ficha().replace(obra.title, fullTitle)});
  const {page, site} = app;
  await page.setViewportSize({width: 320, height: 700});
  await page.goto(site.url + '#screen=record&url=' + encodeURIComponent('https://biblioteca.galiciana.gal/es/consulta/registro.do?id=1') + '&title=' + encodeURIComponent(abbreviated));
  const header = page.locator('.catalogue-record > .page-title');
  await expect(header.getByRole('heading', {level: 1})).toHaveText('Ficha do catálogo');
  await expect(page.locator('.catalogue-record > h2')).toHaveText(fullTitle);
  expect(await header.evaluate(el => el.getBoundingClientRect().height)).toBeLessThanOrEqual(80);
  expect(await header.evaluate(el => getComputedStyle(el).paddingTop)).toBe('8px');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.getByRole('button', {name: 'Abrir copia dixital'}).click();
  const viewerTitle = page.locator('.native-viewer .viewer-heading strong');
  await expect(viewerTitle).toHaveText(fullTitle);
  await expect(page.getByText('Páxina 1 de 6')).toBeVisible();
  for (const width of [320, 412]) {
    await page.setViewportSize({width, height: 700});
    const lines = await viewerTitle.evaluate(el => el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight));
    expect(lines).toBeCloseTo(2, 1);
    expect(await page.locator('.viewer-header').evaluate(el => {
      const area = el.getBoundingClientRect();
      return [...el.querySelectorAll('button')].every(button => {
        const bounds = button.getBoundingClientRect();
        return bounds.left >= area.left && bounds.right <= area.right && bounds.height >= 44;
      });
    })).toBe(true);
  }
  await page.locator('.viewer-back').click();
  await expect(page.locator('.catalogue-record > h2')).toHaveText(fullTitle);
});
test('una obra que solo está en PDF se lee y se amplía en el visor', async ({app, context}) => {
  const {PDFDocument, rgb} = requireFromApp('pdf-lib');
  const pdf = await PDFDocument.create();
  for (const color of [rgb(0, .7, 0), rgb(.8, 0, 0)]) {
    pdf.addPage([200, 300]).drawRectangle({x: 0, y: 0, width: 200, height: 300, color});
  }
  await simulate(context, [], undefined, {ficha: ficha(obraPdf), pdf: await pdf.saveAsBase64()});
  await abreFicha(app);
  const {page} = app;
  await page.getByRole('button', {name: 'Abrir copia dixital'}).click();
  const first = page.getByRole('img', {name: 'Páxina 1 de 2'});
  await expect(first).toBeVisible();
  expect(await first.evaluate(el => el.getContext('2d').getImageData(10, 10, 1, 1).data[1])).toBeGreaterThan(100);
  const width = (await first.boundingBox()).width;
  await page.getByRole('button', {name: 'Ampliar', exact: true}).click();
  await expect.poll(async () => (await first.boundingBox()).width).toBeGreaterThan(width);
  await page.getByRole('button', {name: 'Páxina seguinte'}).click();
  const second = page.getByRole('img', {name: 'Páxina 2 de 2'});
  await expect(second).toBeVisible();
  expect(await second.evaluate(el => el.getContext('2d').getImageData(10, 10, 1, 1).data[0])).toBeGreaterThan(160);
  await page.locator('.viewer-header').getByRole('button',{name:'Gardar páxina'}).click();
  // 20 dec: the aviso of the vieira offers only «Organizar»; the Subliñador is always in sight.
  await expect(page.locator('.m3-snackbar').getByRole('button',{name:'Subliñador'})).toHaveCount(0);
  await page.locator('.research-tools .pen').click();
  const sheet=await page.locator('.pdf-paper .passage-layer.editing').boundingBox();
  await page.mouse.move(sheet.x+40,sheet.y+70);await page.mouse.down();await page.mouse.move(sheet.x+90,sheet.y+100,{steps:4});await page.mouse.up();
  await expect(page.locator('.pdf-paper .passage-layer.editing')).toHaveCount(1);
  await expect(page.locator('.pdf-paper .passage-layer i')).toHaveCount(1);
  await expect(page.locator('.m3-snackbar:not([aria-hidden])')).toContainText('Subliñado gardado');
  await page.locator('.research-tools .pen').click();
  await expect(page.locator('.pdf-paper .passage-layer.editing')).toHaveCount(0);
  await page.emulateMedia({reducedMotion:'reduce'});
  const kit=async()=>{await page.getByRole('button',{name:'Estoxo'}).click();await page.getByRole('button',{name:'Amosar os meus subliñados'}).click()};
  await kit();
  await expect(page.locator('.pdf-paper .passage-layer')).toHaveCSS('opacity','0');
  await kit();
  await expect(page.locator('.pdf-paper .passage-layer')).toHaveCSS('opacity','1');
  await page.getByRole('button',{name:'Páxina anterior',exact:true}).click();
  await expect(first).toBeVisible();
  await expect(page.locator('.pdf-paper .passage-layer i')).toHaveCount(0);
  await page.getByRole('button', {name:'Volver', exact:true}).click();
  await expect(page.getByRole('heading', {name: 'Datos do catálogo'})).toBeVisible();
});
test('o PDF conserva a páxina interna, a súa nota e o texto, mesmo ao volver', async ({app, context}) => {
  const {PDFDocument, StandardFonts, rgb} = requireFromApp('pdf-lib');
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  for (const [letter, color] of [['Primeira', rgb(0, .7, 0)], ['Segunda', rgb(.8, 0, 0)]]) {
    const sheet = pdf.addPage([letter==='Segunda'?220:200, 300]);
    sheet.drawRectangle({x: 0, y: 0, width: 200, height: 300, color});
    sheet.drawText(letter, {x: 10, y: 100, font, size: 15});
  }
  await simulate(context, [], undefined, {ficha: ficha(obraPdf), pdf: await pdf.saveAsBase64()});
  const {page} = app;
  await context.grantPermissions(['clipboard-read','clipboard-write']);
  await page.setViewportSize({width: 320, height: 690});
  await abreFicha(app);
  await page.getByRole('button', {name:'Abrir copia dixital'}).click();
  await expect(page.getByRole('img', {name:'Páxina 1 de 2'})).toBeVisible();
  await page.getByRole('button', {name:'Gardar páxina'}).click();
  await expect(page.getByRole('button', {name:'Quitar de Gardados'})).toBeVisible();
  await page.getByRole('button', {name:'Páxina seguinte'}).click();
  await expect(page.getByRole('img', {name:'Páxina 2 de 2'})).toBeVisible();
  await expect(page.getByRole('button', {name:'Gardar páxina'})).toBeVisible();
  await page.getByRole('button', {name:'Accións desta páxina'}).click();
  await expect(page.getByRole('heading', {name:'Lectura e fonte'})).toBeVisible();
  await expect(page.getByRole('link',{name:'Abrir o PDF en Galiciana'})).toContainText('Abrir PDF orixinal');
  await expect(page.locator('.viewer-actions a[href*="imagen_id"]')).toHaveCount(1);
  await page.keyboard.press('Escape');await page.getByRole('button',{name:'Estoxo'}).click();
  await page.getByRole('button', {name:'Nota de referencia'}).click();
  await page.getByRole('dialog').getByRole('textbox').fill('Pista que aparece no folio 2');
  await page.locator('.note-editor .note-save').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button', {name:'Estoxo'}).click();
  await page.getByRole('button', {name:/^Ler texto$/}).click();
  await expect(page.locator('.ocr-text')).toHaveText('Segunda');
  await page.getByRole('button',{name:'Copiar texto',exact:true}).click();
  await expect(page.getByRole('status').filter({hasText:'Texto copiado'})).toBeVisible();
  expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe('Segunda');
  await page.getByRole('button', {name:'Pechar texto'}).click();
  await expect(page).toHaveURL(/pdfPage=2/);
  await page.waitForFunction(()=>!history.state?.gdpOverlay);
  await page.reload();
  await expect(page.getByRole('img', {name:'Páxina 2 de 2'})).toBeVisible();
  await page.getByRole('button', {name:/Ir á páxina/}).click();
  await page.getByRole('alertdialog').getByRole('textbox').fill('1');
  await page.getByRole('button', {name:'Ir', exact:true}).click();
  await expect(page.getByRole('img', {name:'Páxina 1 de 2'})).toBeVisible();
  await page.getByRole('button', {name:'Páxina seguinte'}).click();
  await expect(page.getByRole('img', {name:'Páxina 2 de 2'})).toBeVisible();
  await page.goto(app.site.url+'#screen=saved');
  await page.getByText('Todo o gardado', {exact:true}).click();
  await expect(page.getByText('Pista que aparece no folio 2')).toBeVisible();
  await page.getByRole('button',{name:'Seleccionar',exact:true}).click();
  await page.getByRole('checkbox',{name:'Seleccionar a páxina 2'}).check();
  const fontkitChunks=[];
  for(const name of await readdir(root+'assets'))if(name.startsWith('c-')&&(await stat(root+'assets/'+name)).size>600_000)fontkitChunks.push(name);
  expect(fontkitChunks.length).toBeGreaterThan(0);
  const beforePdfExport=app.site.state.requests.length;
  await page.getByRole('button',{name:'Descargar (1)'}).click();
  const download=page.waitForEvent('download');
  await page.getByRole('button',{name:'PDF único'}).click();
  const exported=await PDFDocument.load(await readFile(await (await download).path()));
  expect(exported.getPageCount()).toBe(1);
  expect(exported.getPage(0).getWidth()).toBe(220);
  expect(app.site.state.requests.slice(beforePdfExport).some(path=>fontkitChunks.some(chunk=>path.endsWith('/assets/'+chunk)))).toBe(false);
  await expect(page.locator('.archive-downloading')).toHaveCount(0);
  await page.getByRole('button',{name:'Descargar (1)'}).click();
  const jpeg=page.waitForEvent('download');
  await page.getByRole('button',{name:'JPEG',exact:true}).click();
  const bytes=await readFile(await (await jpeg).path());
  expect([...bytes.subarray(0,2)]).toEqual([255,216]);
  await expect(page.locator('.archive-downloading')).toHaveCount(0);
  await page.getByRole('button',{name:'Cancelar',exact:true}).click();
  await page.getByRole('button', {name:/Abrir a páxina 2/}).click();
  await expect(page.getByRole('img', {name:'Páxina 2 de 2'})).toBeVisible();
  await page.getByRole('button', {name:'Volver', exact:true}).click();
  await expect(page.getByRole('button', {name:/Abrir a páxina 2/})).toBeVisible();
  await context.route(url=>url.searchParams.get('idImagen')==='8001', route=>route.abort());
  await context.route(/script\.google\.com/, route=>JSON.parse(route.request().postData()).name==='pdfReferencia'?route.abort():route.fallback());
  await context.route(url=>url.hostname.endsWith('.run.app')&&url.pathname==='/pdf', route=>route.abort());
  await context.setOffline(true);
  await page.getByRole('button', {name:/Abrir a páxina 2/}).click();
  const notice=page.locator('.pdf-error');
  await expect(notice).toContainText('Non se puido abrir o PDF aquí.');
  await expect(page.locator('#root .connection')).toBeHidden();
  await notice.getByRole('button', {name:'Ver a nota'}).click();
  await expect(page.getByRole('dialog').getByRole('textbox')).toHaveValue('Pista que aparece no folio 2');
});
test('si Galiciana no entrega el PDF, se puede reintentar o abrir su original', async ({app, context}) => {
  const log = []; await simulate(context, log, undefined, {ficha: ficha(obraPdf)});
  await abreFicha(app);
  const {page} = app;
  await page.getByRole('button', {name: 'Abrir copia dixital'}).click();
  await expect(page.getByText('Non se puido abrir o PDF aquí.')).toBeVisible();
  await expect(page.getByRole('button', {name: 'Reintentar'})).toBeVisible();
  await expect(page.getByRole('link', {name: 'Abrir o PDF en Galiciana'})).toHaveAttribute('href', /idImagen=8001$/);
  await page.waitForTimeout(1500);
  await expect(page.getByText('Comproba a conexión')).toHaveCount(0);
  await expect(page.getByText('Páxina 1 de 1')).toHaveCount(0);
  await page.getByRole('button', {name: 'Accións desta páxina'}).click();
  await expect(page.getByText('Descargar páxina')).toHaveCount(0);
});
test('abrir otra página no pide el texto, que se pide al abrirlo; y un fallo no se dice «sin texto»', async ({app, context}) => {
  const log = []; let falla = true; await simulate(context, log, undefined, {fallos: args => args[0] === 'ocr' && falla});
  const {page} = app;
  await page.goto(app.site.url); await app.ready();
  await busca(page, 'mestre canteiro'); await page.locator('.hit').first().click();
  await expect(page.locator('.ocr-overlay rect').first()).toBeVisible();
  await page.waitForTimeout(1600);
  expect(log.filter(x => x.startsWith('recursoReferencia:ocr'))).toEqual([]);
  // Las marcas de la siguiente se leen por adelantado; las de la abierta, una sola vez. El otro resultado espera a que lo abran.
  expect(log.filter(x => x.startsWith('recursoReferencia:alto')).sort()).toEqual(['recursoReferencia:alto:2', 'recursoReferencia:alto:3']);
  await page.getByRole('button', {name: 'Seguinte', exact: true}).click();
  await expect(page.getByText('Páxina 3 de 6')).toBeVisible();
  await page.waitForTimeout(700);
  await page.getByRole('button', {name: 'Anterior', exact: true}).click();
  await expect(page.getByText('Páxina 2 de 6')).toBeVisible();
  expect(log.filter(x => /alto:[23]$/.test(x))).toHaveLength(2);
  await page.getByRole('button', {name: 'Estoxo'}).click();
  await page.getByRole('button', {name: /^Ler texto$/}).click();
  await expect(page.getByText('Non se puido cargar o texto desta páxina')).toBeVisible();
  falla = false;
  await page.getByRole('button', {name: 'Reintentar'}).click();
  await expect(page.locator('.ocr-text')).toHaveText('O mestre canteiro');
});
test('en una obra sin texto no se pide ni se ofrece revisarlo', async ({app, context}) => {
  const log = []; await simulate(context, log, undefined, {ficha: ficha().replaceAll(obra.path, obraSenTexto)});
  await abreFicha(app);
  const {page} = app;
  await page.getByRole('button', {name: 'Abrir copia dixital'}).click();
  await expect(page.getByText('Páxina 1 de 6')).toBeVisible();
  await page.getByRole('button', {name: 'Buscar na páxina', exact: true}).click();
  await page.getByRole('textbox', {name: 'Buscar nesta páxina'}).fill('mestre');
  await page.getByRole('textbox', {name: 'Buscar nesta páxina'}).press('Enter');
  await expect(page.getByText('Esta páxina non ten texto recoñecido dispoñible.')).toBeVisible();
  await expect(page.getByRole('button', {name: /^Buscar nas \d+ páxinas$/})).toHaveCount(0);
  await expect(page.getByRole('button', {name: 'Reintentar'})).toHaveCount(0);
  expect(log.filter(x => /:(alto|ocr):/.test(x))).toEqual([]);
});
test('lo guardado y sus notas se abren sin conexión', async ({app, context, browserName}) => {
  // En WebKit, Playwright no intercepta lo que pide el service worker: buscaría en la Galiciana real.
  test.skip(browserName === 'webkit', 'WebKit no simula la red tras el service worker');
  const log = []; await simulate(context, log);
  const {page} = app;
  await page.goto(app.site.url); await app.ready(); await app.controlled();
  await busca(page, 'mestre canteiro');
  await page.locator('.hit').first().getByRole('button', {name: 'Gardar páxina'}).click();
  await expect(page.locator('.hit').first().getByRole('button', {name: 'Quitar de Gardados'})).toBeVisible();
  await context.setOffline(true);
  await page.goto(app.site.url); await app.ready();
  await page.getByRole('navigation', {name: 'Navegación principal'}).getByRole('button', {name: 'Gardados', exact: true}).click();
  await page.getByRole('button', {name: /^Todo o gardado/}).click(); // F7: a portada é sempre o estante
  await expect(page.getByText(obra.title).first()).toBeVisible();
  await page.getByRole('button', {name: /^Opcións da páxina/}).first().click();
  await page.getByRole('menuitem', {name: /nota de referencia/i}).click();
  await expect(page.getByRole('dialog')).toBeVisible();
});
// 17 dic (crítica F3): no visor sen rede, unha páxina gardada non manda a Gardados (de onde se veu): di que se verá
// cando volva a rede, que a nota está a salvo, e abre a nota.
test('una página guardada sin conexión ofrece su nota, no «Abrir Gardados»', async ({app, context, browserName}) => {
  test.skip(browserName === 'webkit', 'WebKit no simula la red tras el service worker');
  await simulate(context, []);
  const {page} = app;
  await page.goto(app.site.url); await app.ready(); await app.controlled();
  await busca(page, 'mestre canteiro');
  await page.getByRole('button', {name: /^Abrir a páxina/}).first().click();
  // A imaxe da páxina seguinte non chega nunca ao dispositivo: gárdase con nota e pídese de novo sen rede.
  await expect(page.locator('.facsimile img.ready')).toBeVisible();
  await context.route(url => url.searchParams?.get('idImagen') === '7003', route => route.abort());
  // A vía alternativa tampouco debe entregar a páxina antes de quedar sen rede.
  await context.route(/script\.google\.com/, route => {
    const {name, args} = JSON.parse(route.request().postData());
    return name === 'imagenReferencia' && args[0].includes('idImagen=7003&') ? route.abort() : route.fallback();
  });
  // E a de Cloud Run (GET /media e /image).
  await context.route(url => url.hostname.endsWith('.run.app') && /idImagen(=|%3D)7003/.test(url.search), route => route.abort());
  await page.getByRole('button', {name: 'Seguinte', exact: true}).click();
  await expect(page.locator('.viewer-page-count')).toHaveText('Imaxe 3');
  await page.getByRole('button', {name: 'Gardar páxina'}).click();
  await page.getByRole('button', {name: 'Estoxo'}).click();
  await page.getByRole('button', {name: 'Nota de referencia'}).click();
  await page.getByRole('dialog').getByRole('textbox').fill('Cita para o capítulo 2');
  await page.locator('.note-editor .note-save').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button', {name: 'Anterior', exact: true}).click();
  await expect(page.locator('.viewer-page-count')).toHaveText('Imaxe 2');
  await context.setOffline(true);
  await page.getByRole('button', {name: 'Seguinte', exact: true}).click();
  const erro = page.locator('.native-viewer .error');
  await expect(erro).toContainText('Esta páxina vese cando volva a rede. A túa nota está a salvo.');
  await expect(erro.getByRole('button', {name: 'Abrir Gardados'})).toHaveCount(0);
  await erro.getByRole('button', {name: 'Ver a nota'}).click();
  await expect(page.getByRole('dialog').getByRole('textbox')).toHaveValue('Cita para o capítulo 2');
});
test('todo lo que nombra el service worker existe', async ({site, request}) => {
  const worker = await (await request.get(site.url + 'sw.js')).text();
  const read = name => JSON.parse(worker.match(new RegExp(`const ${name} = ([^;]+);`))[1]);
  const pdfPrefix = read('pdfPrefix');
  const paths = [...new Set([...read('startup'), ...read('compactKept').map(path => path.startsWith('@') ? pdfPrefix + path.slice(1) : path), ...read('essential')])];
  for (const path of paths) expect((await request.get(new URL(path, site.url).href)).status(), path).toBe(200);
});
// La app instalada vuelve del segundo plano sin recargar: al volver tiene que mirar si hay versión nueva.
test('al volver a Inicio se busca y aplica una versión nueva si la app está libre', async ({app}) => {
  await app.page.addInitScript(() => { const real = Date.now.bind(Date); globalThis.__skew = 0; Date.now = () => real() + globalThis.__skew; });
  await app.page.goto(app.site.url); await app.ready(); await app.controlled();
  app.site.state.change = newer;
  // Menos de un minuto después no vuelve a preguntar.
  await app.page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await app.page.waitForTimeout(500);
  await expect(app.page.locator('html')).not.toHaveAttribute('data-nova');
  await app.page.evaluate(() => { globalThis.__skew = 120_000; document.dispatchEvent(new Event('visibilitychange')); });
  await actualizada(app.page);
});
test('en Axustes se busca a man e actualiza automaticamente', async ({app}) => {
  await app.page.goto(app.site.url + '#screen=about'); await app.controlled();
  const row = app.page.locator('.about-row').filter({hasText: 'Actualizacións'});
  await row.getByRole('button', {name: 'Comprobar'}).click();
  await expect(row.getByText('Xa tes a última versión.')).toBeVisible();
  app.site.state.change = newer;
  await row.getByRole('button', {name: 'Comprobar'}).click();
  await actualizada(app.page);
});

test('Estoxo PDF permite revisar a cita e recortar cunha ligazón', async ({app,context})=>{
  const {PDFDocument}=requireFromApp('pdf-lib');
  const doc=await PDFDocument.create();
  doc.addPage([300,400]).drawText('ANTES  GALICIA  DESPUES',{x:20,y:290,size:17});
  await simulate(context,[],undefined,{ficha:ficha(obraPdf),pdf:await doc.saveAsBase64()});
  await abreFicha(app);
  const {page}=app;
  await page.getByRole('button',{name:'Abrir copia dixital'}).click();
  await page.locator('.pdf-paper canvas').waitFor();
  await page.locator('.research-tools button').first().click();
  const layer=page.locator('.pdf-paper .passage-layer');
  await layer.waitFor();
  const b=await layer.boundingBox();
  await page.mouse.move(b.x+b.width*.29,b.y+b.height*.14);
  await page.mouse.down();
  await page.mouse.move(b.x+b.width*.5,b.y+b.height*.4,{steps:5});
  await page.mouse.up();
  await page.getByRole('button',{name:'Copiar cita'}).click();
  const transcription=page.locator('.research-quote textarea').first();
  await expect(transcription).toHaveValue('GALICIA');
  const copy=page.locator('.research-quote').getByRole('button',{name:'Copiar cita',exact:true});
  await expect(copy).toBeDisabled();
  await transcription.fill('CORRECCIÓN');
  await page.locator('.quote-check input').check();
  await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{throw Error('denied')}}}));
  await copy.click();
  const manual=page.getByLabel('Cita completa para copiar');
  await expect(manual).toBeFocused();
  expect(await manual.inputValue()).toContain('«CORRECCIÓN»');
  expect(await manual.evaluate(e=>e.selectionEnd-e.selectionStart===e.value.length)).toBe(true);
  await page.getByText('Recortar fragmento').click();
  await page.getByRole('switch',{name:'Engadir ligazón'}).click();
  await page.getByRole('button',{name:'Recortar',exact:true}).click();
  await expect(page.locator('.clip-box img')).toBeVisible();
});
test('Acerca de copia un informe de erro coa versión e os últimos erros, sen a busca', async ({app, context}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], {origin: new URL(app.site.url).origin});
  await app.page.goto(app.site.url + '#screen=search&q=avoa+secreta'); await app.page.waitForLoadState('load');
  await app.page.evaluate(() => { setTimeout(() => { Promise.reject(new Error('proba sen gestionar https://exemplo.test/x?q=avoa')); }); });
  await expect.poll(() => app.page.evaluate(() => localStorage.getItem('gdp_error_log') || '')).toContain('proba sen gestionar');
  await app.page.goto(app.site.url + '#screen=about');
  await app.page.locator('summary').filter({hasText: /^Acerca de$/}).click();
  await app.page.getByRole('button', {name: 'Copiar informe de erro'}).click();
  await expect(app.page.getByText('Informe copiado. Pégao nunha mensaxe.')).toBeVisible();
  const text = await app.page.evaluate(() => navigator.clipboard.readText());
  const version = (await readFile(new URL('../pwa/src/version.ts', import.meta.url), 'utf8')).match(/APP_VERSION = '(.*)'/)[1];
  expect(text).toContain(`Versión: ${version}`);
  expect(text).toMatch(/search · promesa: Error: proba sen gestionar https:\/\/exemplo\.test\/x/);
  expect(text).not.toMatch(/avoa|secreta/);
  app.errors.length = 0; // o erro provocado é o que se quería rexistrar
});
