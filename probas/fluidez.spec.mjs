// Al tocar, la pantalla que se va empieza a moverse en ese mismo fotograma, mientras se construye la siguiente
// (en un teléfono lento, montar la siguiente congelaba la anterior antes de empezar a moverse).
import {test, expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {serve} from './servidor.mjs';
import {simulate} from './galiciana.mjs';

const root = fileURLToPath(new URL(process.env.GDP_SITE ?? '../', import.meta.url));
let site;
test.beforeAll(async () => { site = await serve(root); });
test.afterAll(async () => { await site?.close(); });
test.use({serviceWorkers: 'block', viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, contextOptions: {reducedMotion: 'no-preference'}});

async function inicio(context, page) {
  await context.addInitScript(() => { const o = matchMedia.bind(window); window.matchMedia = q => /display-mode:\s*standalone/.test(q) ? o('all') : o(q); });
  await simulate(context, []);
  await page.goto(site.url);
  await page.locator('.native-home').waitFor();
  // Cada animación de la pantalla, y si Inicio seguía ahí cuando empezó.
  await page.evaluate(() => {
    window.__main = [];
    const animate = Element.prototype.animate;
    Element.prototype.animate = function(frames, options) {
      if (this.id === 'main' || this.classList.contains('page-copy')) window.__main.push({copia: this.id !== 'main', chegou: !document.querySelector('#main .native-home'), inicio: !!this.querySelector('.native-home'), camiño: frames.map(f => f.transform ?? null)});
      return animate.call(this, frames, options);
    };
  });
}

test('ao tocar Axustes, Inicio xa se está movendo antes de que chegue a pantalla nova', async ({context, page}) => {
  await inicio(context, page);
  await page.getByRole('button', {name: 'Axustes'}).first().tap();
  await expect(page.locator('.native-home')).toHaveCount(0);
  const todas = await page.evaluate(() => window.__main), primeira = todas.find(a => a.camiño[1]);
  // O primeiro que se move é o propio Inicio, cando a pantalla nova aínda non existe; despois entra a nova desde a dereita.
  expect(primeira).toMatchObject({copia: false, inicio: true, chegou: false});
  expect(primeira.camiño[1]).toMatch(/translateX\(-\d/);
  expect(todas.find(a => !a.copia && a.chegou && a.camiño[0])).toMatchObject({chegou: true, camiño: [expect.stringMatching(/translateX\(\d/), 'none']});
  await expect(page.locator('#main')).not.toHaveCSS('pointer-events', 'none');
  // Atrás: un solo paso, aunque se tocase dúas veces mentres marchaba.
  await page.goBack();
  await expect(page.locator('.native-home')).toBeVisible();
});

test('dous toques seguidos nunha pestana só abren un paso', async ({context, page}) => {
  await inicio(context, page);
  const pasos = await page.evaluate(() => history.length);
  const explorar = page.locator('.bottom-nav').getByRole('button', {name: /Explorar/});
  await explorar.tap();
  await explorar.tap({force: true}).catch(() => {});
  await expect(page.locator('.native-home')).toHaveCount(0);
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => history.length)).toBeLessThanOrEqual(pasos + 1);
  await expect(page.locator('#main')).toHaveCSS('opacity', '1');
});

test('con movemento reducido a pantalla cambia no mesmo toque, sen nada previo', async ({browser}) => {
  const context = await browser.newContext({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, reducedMotion: 'reduce', serviceWorkers: 'block'});
  const page = await context.newPage();
  await inicio(context, page);
  await page.getByRole('button', {name: 'Axustes'}).first().tap();
  await expect(page.locator('.native-home')).toHaveCount(0);
  const animacions = await page.evaluate(() => window.__main);
  expect(animacions.length).toBeGreaterThan(0);
  expect(animacions.every(a => !a.inicio)).toBe(true);
  await context.close();
});


// Pixel 10, 21 dic: cada páxina de Galiciana son ~11,5 megapíxeles e descodificala no medio do xiro perdía 8–11 fotogramas seguidos.
// A páxina seguinte, lida por adiantado, xa chega descodificada antes de que se pase a ela.
test('a páxina seguinte lida por adiantado xa está descodificada antes do xiro', async ({context, page}) => {
  await context.addInitScript(() => {
    window.__decode = [];
    const decode = HTMLImageElement.prototype.decode;
    HTMLImageElement.prototype.decode = function() { window.__decode.push(this.src); return decode.call(this); };
  });
  await simulate(context, []);
  await page.goto(site.url + '#screen=search&preset=' + encodeURIComponent(JSON.stringify({query: 'mestre canteiro', fullText: true})));
  await page.locator('.thumb-button').first().click();
  await expect(page.locator('.facsimile img.ready')).toBeVisible();
  const visible = await page.locator('.facsimile img.ready').getAttribute('src');
  await expect.poll(() => page.evaluate(() => window.__decode.filter(src => /imagen_id\.do/.test(src)).length)).toBeGreaterThan(0);
  expect(await page.evaluate(() => window.__decode)).not.toContain(visible);
});

// Pixel 10, 21 dic: ao ir a unha coincidencia, as marcas (un <svg>, sen offsetLeft) recibían a orixe «NaNpx NaNpx»,
// escalaban arredor do seu propio centro e separábanse da páxina mentres durase o achegamento.
test('ao achegar unha coincidencia, as marcas escalan dende o mesmo punto ca páxina', async ({context, page}) => {
  await context.addInitScript(() => {
    window.__orixes = [];
    const animate = Element.prototype.animate;
    Element.prototype.animate = function(frames, options) {
      if (this.closest?.('.facsimile') && this.parentElement?.classList.contains('facsimile')) window.__orixes.push({svg: this instanceof SVGElement, orixe: frames[0]?.transformOrigin});
      return animate.call(this, frames, options);
    };
  });
  await simulate(context, []);
  await page.goto(site.url + '#screen=search&preset=' + encodeURIComponent(JSON.stringify({query: 'mestre canteiro', fullText: true})));
  await page.locator('.thumb-button').first().click();
  await expect(page.locator('.ocr-overlay rect').first()).toBeVisible();
  await page.getByRole('button', {name: 'Seguinte coincidencia'}).tap();
  await expect.poll(() => page.evaluate(() => window.__orixes.filter(a => a.svg).length)).toBeGreaterThan(0);
  const orixes = await page.evaluate(() => window.__orixes);
  for (const {orixe} of orixes) expect(orixe).toMatch(/^-?\d+(\.\d+)?px -?\d+(\.\d+)?px$/);
  // Marcas e imaxe parten da esquina da páxina: a mesma orixe.
  expect(new Set(orixes.map(a => a.orixe.split(' ').map(v => Math.round(parseFloat(v))).join(' '))).size).toBe(1);
});

// Pixel 10, 21 dic: a portada do día de Explorar (~2,6 MB) baixábase de novo en cada volta despois de ler unhas páxinas:
// o visor só garda as últimas e, no teléfono, o navegador solta as imaxes grandes que ninguén sostén.
// Chrome de escritorio non as solta, así que se conta cantas veces se lle pide a imaxe ao navegador.
test('volver a Explorar despois de ler non volve pedir a portada do día', async ({context, page}) => {
  await context.addInitScript(() => {
    Object.defineProperty(navigator, 'connection', {value: {saveData: true, effectiveType: '4g', addEventListener() {}, removeEventListener() {}}});
    window.__pedidas = [];
    const src = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
    Object.defineProperty(HTMLImageElement.prototype, 'src', {...src, set(value) { if (!this.isConnected) window.__pedidas.push(String(value)); src.set.call(this, value); }});
  });
  await simulate(context, []);
  await page.goto(site.url + '#screen=explore');
  await expect(page.locator('.explore-masthead img')).toBeVisible();
  const portada = await page.locator('.explore-masthead img').getAttribute('src');
  await page.goto(site.url + '#screen=search&preset=' + encodeURIComponent(JSON.stringify({query: 'mestre canteiro', fullText: true})));
  await page.locator('.thumb-button').first().click();
  for (let i = 0; i < 4; i++) {
    await expect(page.locator('.facsimile img.ready')).toBeVisible();
    await page.getByRole('button', {name: 'Seguinte', exact: true}).click();
  }
  await expect(page.locator('.facsimile img.ready')).toBeVisible();
  await page.getByRole('button', {name: 'Volver'}).click();
  await page.locator('.bottom-nav').getByRole('button', {name: /Explorar/}).click();
  await expect(page.locator('.explore-masthead img')).toBeVisible();
  expect(await page.evaluate(url => window.__pedidas.filter(u => u === url).length, portada)).toBe(1);
});
