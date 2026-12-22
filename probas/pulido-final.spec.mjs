// Pulido de toda a app (DESIGN.md › Espacio, 22 dec): a mesma marxe, o mesmo aire baixo a cabeceira, o papel con radio 6
// e a mesma forma en listas e seleccións.
import {test, expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {serve} from './servidor.mjs';
import {simulate} from './galiciana.mjs';

let site;
test.beforeAll(async () => { site = await serve(fileURLToPath(new URL(process.env.GDP_SITE ?? '../', import.meta.url))); });
test.afterAll(async () => { await site?.close(); });
test.use({serviceWorkers: 'block', isMobile: true, hasTouch: true});

const agora = Date.now();
const gardadas = Array.from({length: 4}, (_, i) => ({title: `Folla de proba ${i}`, path: String(1000 + i), pos: 1, imageId: String(50000 + i), parentTitle: '', at: agora - i * 1000, date: `19${i}0-01-02`, note: i < 2 ? `Nota inventada ${i}` : '', snippets: []}));
const datos = {fav_json: gardadas, fav_folders: ['Cine', 'Cine › Carteis', 'Gaitas'], fav_folder_map: {}};
async function abrir(page, context, hash) {
  await simulate(context, []);
  await page.goto(site.url + '#screen=legal');
  await page.evaluate(valores => new Promise((ok, mal) => {
    const abre = indexedDB.open('galiciana-de-peto', 1);
    abre.onupgradeneeded = () => abre.result.createObjectStore('state');
    abre.onsuccess = () => { const t = abre.result.transaction('state', 'readwrite'); t.objectStore('state').put(valores, 'preferences'); t.oncomplete = () => { abre.result.close(); ok(); }; t.onerror = () => mal(t.error); };
  }), Object.fromEntries(Object.entries(datos).map(([k, v]) => [k, {type: 'STRING', values: [JSON.stringify(v)]}])));
  await page.goto('about:blank'); await page.goto(site.url + hash);
}
/** Esquerda do texto (non da caixa) e distancia ao bordo de abaixo da cabeceira. */
const lugar = l => l.evaluate(e => {
  const r = document.createRange(); r.selectNodeContents(e);
  const t = r.getBoundingClientRect(), b = document.querySelector('.page-title,.tab-root-bar').getBoundingClientRect().bottom;
  return {texto: Math.round(t.left), caixa: Math.round(e.getBoundingClientRect().left), aire: Math.round(e.getBoundingClientRect().top - b)};
});
const semDesborde = async page => expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

for (const width of [320, 390]) test.describe(`a ${width} px`, () => {
  test.use({viewport: {width, height: 844}});

  test('listas e buscadores empezan a 16 px da cabeceira; textos e axustes, a 24', async ({page, context}) => {
    for (const [hash, que, aire] of [
      ['#screen=saved', '.archive-search', 16], ['#screen=saved&view=timeline', '.saved-view-switch', 16], ['#screen=collections&code=M&title=L', '.catalogue-search', 16],
      ['#screen=data', '.data-intro>p', 16], ['#screen=hemeroteca', '.hemeroteca-content>h2', 16], ['#screen=about', '.about-group h2', 24], ['#screen=searchhelp', '.search-help-intro', 24], ['#screen=nada', '.not-found>p', 24],
    ]) {
      await abrir(page, context, hash);
      if (hash.endsWith('timeline') && !await page.locator(que).count()) await page.getByRole('button', {name: 'Cronoloxía'}).click();
      await expect(page.locator(que).first()).toBeVisible();
      await expect.poll(async () => (await lugar(page.locator(que).first())).aire, {message: hash}).toBe(aire);
      expect((await lugar(page.locator(que).first())).caixa, hash).toBe(20);
      await semDesborde(page);
    }
  });

  test('Gardados: cartafoles, cronoloxía e notas seguen a marxe da pantalla', async ({page, context}) => {
    await abrir(page, context, '#screen=saved');
    const portada = page.locator('.archive-shelf-group .archive-shelf-cover').first();
    await expect(portada).toBeVisible();
    await expect.poll(async () => (await lugar(portada)).caixa).toBe(20);
    await page.locator('.archive-shelf-row').filter({hasText: 'Cine'}).click();
    const dentro = page.locator('.archive-tree-block .archive-shelf-cover').first();
    await expect(dentro).toBeVisible();
    await expect.poll(async () => (await lugar(dentro)).caixa).toBe(20);
    expect(await page.locator('.archive-tree-block').evaluate(e => getComputedStyle(e).borderTopWidth)).toBe('0px');
    await page.goBack();
    await page.getByRole('button', {name: 'Recortes e notas'}).click();
    const dato = page.locator('.saved-gallery-meta').first();
    await expect(dato).toHaveText(/^[^·]*Nota de referencia\u00a0· /);
    for (const boton of await page.locator('.saved-view-switch button').all()) expect(await boton.evaluate(e => e.scrollWidth <= e.clientWidth)).toBe(true);
    await semDesborde(page);
  });
});

test.describe('formas', () => {
  test.use({viewport: {width: 390, height: 844}});

  test('a selección ten o mesmo marco en Gardados que en Resultados', async ({page, context}) => {
    await abrir(page, context, '#screen=saved');
    await page.locator('.archive-shelf-lead').click();
    await page.getByRole('button', {name: 'Seleccionar', exact: true}).click();
    expect((await lugar(page.locator('.archive-select-all'))).texto).toBe(20);
    await page.locator('.archive-preview').first().click();
    const marco = await page.locator('.archive-native-hit.picked').evaluate(e => { const s = getComputedStyle(e, '::after'); return [s.top, s.left, s.borderTopWidth, s.borderTopLeftRadius]; });
    expect(marco).toEqual(['6px', '-10px', '2px', '8px']);
    await expect.poll(() => page.evaluate(() => { const b = document.querySelector('.pick-bar').getBoundingClientRect(), s = document.querySelector('.pick-bar .pick-save').getBoundingClientRect(); return Math.round(b.bottom - s.bottom); })).toBeGreaterThanOrEqual(4);
  });

  test('o papel leva radio 6 e a fila de Gardado hai pouco chega ao bordo', async ({page, context}) => {
    await abrir(page, context, '#screen=home');
    const fila = page.locator('.native-saved-gallery');
    await expect(fila.locator('.native-saved-item').first()).toBeVisible();
    expect(await fila.evaluate(e => { const r = e.getBoundingClientRect(); return [r.left, r.right - innerWidth]; })).toEqual([0, 0]);
    expect((await lugar(fila.locator('.native-saved-item').first())).caixa).toBe(20);
    await semDesborde(page);
    expect(await page.evaluate(() => ['collection-preview', 'record-cover', 'section-tile-image'].map(c => { const e = document.createElement('span'); e.className = c; document.body.append(e); const r = getComputedStyle(e).borderTopLeftRadius; e.remove(); return r; }))).toEqual(['6px', '6px', '6px']);
  });

  test('Axustes: a frecha sempre á dereita e o mesmo oco pechado', async ({page, context}) => {
    await abrir(page, context, '#screen=about');
    await expect(page.locator('.about-preference').nth(1)).toBeVisible();
    const altos = await page.locator('.about-preference').evaluateAll(es => es.slice(0, 2).map(e => Math.round(e.getBoundingClientRect().height)));
    expect(Math.abs(altos[0] - altos[1])).toBeLessThanOrEqual(1);
    const acerca = page.locator('.native-about summary').filter({hasText: 'Acerca de'});
    expect(parseFloat(await acerca.evaluate(e => getComputedStyle(e, '::after').marginInlineStart))).toBeGreaterThan(100);
  });
});
