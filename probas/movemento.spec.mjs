// Un só criterio de movemento (DESIGN.md, 22 dec): o que pasa dentro dunha pantalla móvese coma o que pasa entre pantallas.
// Mídese cada fotograma: que hai camiño entre o principio e o final, que dá a volta desde onde está e que o teclado e
// «reducir movemento» non esperan por nada.
import {test, expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {serve} from './servidor.mjs';
import {simulate} from './galiciana.mjs';

let site;
test.beforeAll(async () => { site = await serve(fileURLToPath(new URL(process.env.GDP_SITE ?? '../', import.meta.url))); });
test.afterAll(async () => { await site?.close(); });
test.use({serviceWorkers: 'block', viewport: {width: 412, height: 839}, isMobile: true, hasTouch: true});

const agora = Date.now();
const lecturas = Array.from({length: 12}, (_, i) => ({path: String(3000 + i), title: `Revista de proba ${i}`, imageId: String(70000 + i), position: 1, at: agora - i * 1000}));
const gardadas = Array.from({length: 4}, (_, i) => ({title: `Folla de proba ${i}`, path: String(1000 + i), pos: 1, imageId: String(50000 + i), parentTitle: '', at: agora - i * 1000, date: '1910-01-02', snippets: []}));
const datos = {fav_json: gardadas, fav_folders: ['Cine', 'Gaitas', 'Quesos'], fav_folder_map: {}};
async function abrir(page, context, hash) {
  await simulate(context, []);
  await page.goto(site.url + '#screen=legal');
  await page.evaluate(([valores, ler]) => new Promise((ok, mal) => {
    localStorage.setItem('gdpeto-reading-history-on', '1'); localStorage.setItem('gdpeto-reading-history', JSON.stringify(ler));
    const abre = indexedDB.open('galiciana-de-peto', 1);
    abre.onupgradeneeded = () => abre.result.createObjectStore('state');
    abre.onsuccess = () => { const t = abre.result.transaction('state', 'readwrite'); t.objectStore('state').put(valores, 'preferences'); t.oncomplete = () => { abre.result.close(); ok(); }; t.onerror = () => mal(t.error); };
  }), [Object.fromEntries(Object.entries(datos).map(([k, v]) => [k, {type: 'STRING', values: [JSON.stringify(v)]}])), lecturas]);
  await page.goto('about:blank'); await page.goto(site.url + hash);
}
/** Preme `botón` e anota, fotograma a fotograma, a medida de `que`; `outra` volve premer aos tantos milisegundos. */
const gravar = (botón, que, medida, outra) => botón.evaluate((b, [que, medida, outra]) => new Promise(done => {
  const serie = [], comezo = performance.now();
  const mira = () => { const e = document.querySelector(que), r = e?.getBoundingClientRect(); serie.push(r ? Math.round(medida === 'opacidade' ? getComputedStyle(e).opacity * 100 : r[medida]) : null);
    if (performance.now() - comezo < 900) requestAnimationFrame(mira); else done(serie); };
  b.click(); if (outra) setTimeout(() => b.click(), outra); requestAnimationFrame(mira);
}), [que, medida, outra]);
/** Valores distintos polos que pasa: un salto dá un ou dous; un camiño, moitos. */
const pasos = serie => new Set(serie.filter(v => v !== null)).size;
const opcións = page => page.getByRole('button', {name: /Opcións/}).first();
const resultados = '#screen=search&preset=' + encodeURIComponent(JSON.stringify({query: 'mestre canteiro', fullText: true}));

test('un desplegable abre e pecha coma un caixón, e o de abaixo vai con el', async ({page, context}) => {
  await abrir(page, context, resultados); await expect(opcións(page)).toBeVisible(); await page.waitForTimeout(700);
  const abre = await gravar(opcións(page), '.reveal', 'height');
  expect(pasos(abre)).toBeGreaterThan(4); expect(abre.at(-1)).toBeGreaterThan(20);
  const pecha = await gravar(opcións(page), '.reveal', 'height');
  expect(pasos(pecha)).toBeGreaterThan(4); expect(pecha.at(-1)).toBeNull();
});

test('un desplegable interrompido dá a volta desde onde está', async ({page, context}) => {
  await abrir(page, context, resultados); await expect(opcións(page)).toBeVisible(); await page.waitForTimeout(700);
  const serie = (await gravar(opcións(page), '.reveal', 'height', 110)).filter(v => v !== null), alto = Math.max(...serie), cima = serie.indexOf(alto);
  expect(serie.at(-1)).toBeLessThan(alto);
  // Despois do cumio só baixa: nunca salta ao aberto de todo nin volve empezar.
  serie.slice(cima).forEach((v, i, s) => i && expect(v).toBeLessThanOrEqual(s[i - 1] + 1));
});

test('ao quitar unha fila do Historial, as demais deslízanse ao seu sitio e a que marcha apágase', async ({page, context}) => {
  await abrir(page, context, '#screen=history');
  await page.getByRole('button', {name: 'Editar'}).click(); await page.waitForTimeout(700);
  const seguinte = await page.locator('.history-row').nth(2).getAttribute('data-place');
  const serie = await gravar(page.locator('.history-row').nth(1).getByRole('button', {name: /^Quitar/}), `[data-place="${seguinte}"]`, 'top');
  expect(pasos(serie)).toBeGreaterThan(5);
  await expect(page.locator('.leaving-row')).toHaveCount(0); await expect(page.locator('.history-row')).toHaveCount(11);
  await page.getByRole('button', {name: 'Desfacer'}).click();
  await expect(page.locator('.history-row')).toHaveCount(12);
});

test('Reorganizar move o cartafol á vista, sen saltar', async ({page, context}) => {
  await abrir(page, context, '#screen=saved');
  await page.getByRole('button', {name: 'Reorganizar'}).click(); await page.waitForTimeout(700);
  const fila = page.locator('.archive-arrange-row').nth(1), nome = await fila.getAttribute('data-place');
  const serie = await gravar(fila.getByRole('button', {name: /arriba|subir/i}), `[data-place="${nome}"]`, 'top');
  expect(pasos(serie)).toBeGreaterThan(5); expect(serie.at(-1)).toBeLessThan(serie[0]);
});

test('entrar nun cartafol é navegar: a pantalla nova chega dun lado', async ({page, context}) => {
  await abrir(page, context, '#screen=hemeroteca'); await page.waitForTimeout(900);
  const camiño = await page.evaluate(() => new Promise(done => {
    const xs = [], t = performance.now(); location.hash = '#screen=hemeroteca&id=77&title=Xornal%20de%20proba';
    const mira = () => { xs.push(Math.round(new DOMMatrix(getComputedStyle(document.getElementById('main')).transform).e)); if (performance.now() - t < 800) requestAnimationFrame(mira); else done(xs); };
    requestAnimationFrame(mira);
  }));
  expect(pasos(camiño)).toBeGreaterThan(4); expect(camiño.at(-1)).toBe(0);
});

test('co teclado e con movemento reducido, o desplegable xa está', async ({page, context}) => {
  await abrir(page, context, resultados); await expect(opcións(page)).toBeVisible(); await page.waitForTimeout(700);
  await page.keyboard.press('Tab');
  expect(pasos(await gravar(opcións(page), '.reveal', 'height'))).toBe(1);
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.locator('.result-details').tap();
  await gravar(opcións(page), '.reveal', 'height'); await expect(page.locator('.reveal')).toHaveCount(0);
  expect(pasos(await gravar(opcións(page), '.reveal', 'height'))).toBe(1);
});
