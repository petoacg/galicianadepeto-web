// Os achados do audit técnico da 0.7.75 (docs/auditorias/2026-12-22-impeccable-audit-0.7.75.md), un por un.
import {test, expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {serve} from './servidor.mjs';
import {simulate} from './galiciana.mjs';

let site;
test.beforeAll(async () => { site = await serve(fileURLToPath(new URL(process.env.GDP_SITE ?? '../', import.meta.url))); });
test.afterAll(async () => { await site?.close(); });
test.use({serviceWorkers: 'block', viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true});

const gardadas = Array.from({length: 4}, (_, i) => ({title: `Folla de proba ${i}`, path: String(1000 + i), pos: 1, imageId: String(50000 + i), parentTitle: '', at: Date.now() - i * 1000, date: `19${i}0-01-02`, snippets: []}));
async function gardados(page, context, hash = '#screen=saved') {
  await simulate(context, []);
  await page.goto(site.url + '#screen=legal');
  await page.evaluate(v => new Promise((ok, mal) => {
    const abre = indexedDB.open('galiciana-de-peto', 1);
    abre.onupgradeneeded = () => abre.result.createObjectStore('state');
    abre.onsuccess = () => { const t = abre.result.transaction('state', 'readwrite'); t.objectStore('state').put(v, 'preferences'); t.oncomplete = () => { abre.result.close(); ok(); }; t.onerror = () => mal(t.error); };
  }), Object.fromEntries(Object.entries({fav_json: gardadas, fav_folders: ['Cine', 'Gaitas'], fav_folder_map: {}}).map(([k, v]) => [k, {type: 'STRING', values: [JSON.stringify(v)]}])));
  await page.goto('about:blank'); await page.goto(site.url + hash);
}
/** O teléfono pide esta letra: a sonda de androidTextScale.ts mídea por este ancho. */
const letra = (context, escala) => context.addInitScript(e => {
  const real = window.getComputedStyle.bind(window);
  window.getComputedStyle = (el, p) => el?.style?.cssText?.includes('preferred-text-scale') ? {width: `${e * 100}px`} : real(el, p);
}, escala);
const semDesborde = async page => expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
/** O texto non sae pola dereita da pantalla (agarda a que a pantalla acabe de entrar). */
const cabe = l => expect.poll(() => l.evaluate(e => { const t = document.createRange(); t.selectNodeContents(e); return t.getBoundingClientRect().right - innerWidth; })).toBeLessThanOrEqual(0);
const tamaño = l => l.evaluate(e => parseFloat(getComputedStyle(e).fontSize));

for (const width of [320, 390]) test(`A1: o marco do elixido en Gardados píntase cos catro lados (${width} px)`, async ({page, context}) => {
  await page.setViewportSize({width, height: 844});
  await gardados(page, context);
  await page.locator('.archive-shelf-lead').click();
  await page.getByRole('button', {name: 'Seleccionar', exact: true}).click();
  await page.locator('.archive-native-hit input').first().click();
  const fila = page.locator('.archive-native-hit.picked');
  await expect(fila).toHaveCount(1);
  await page.waitForTimeout(400);
  const caixa = await fila.boundingBox();
  // Cor real a media altura do marco, á esquerda e á dereita da fila: antes a obra recortaba os dous lados.
  const foto = (await page.screenshot({scale: 'css'})).toString('base64');
  const [cor, esquerda, dereita] = await page.evaluate(async ([foto, x, y, w]) => {
    const i = new Image(); i.src = 'data:image/png;base64,' + foto; await i.decode();
    const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0);
    const p = (a, b) => [...g.getImageData(Math.round(a), Math.round(b), 1, 1).data].slice(0, 3);
    const mostra = document.createElement('i'); mostra.style.color = 'var(--primary)'; document.body.append(mostra);
    const cor = getComputedStyle(mostra).color.match(/\d+/g).slice(0, 3).map(Number); mostra.remove();
    return [cor, p(x - 9, y), p(x + w + 8, y)];
  }, [foto, caixa.x, caixa.y + caixa.height / 2, caixa.width]);
  for (const lado of [esquerda, dereita]) for (const n of [0, 1, 2]) expect(Math.abs(lado[n] - cor[n])).toBeLessThanOrEqual(6);
});

test('A2: coa letra do sistema, os títulos medran e seguen por riba do texto', async ({page, context}) => {
  await letra(context, 1.3);
  await gardados(page, context);
  const nome = page.locator('.archive-shelf-row .shelf-name>strong, .archive-shelf-row .archive-folder-row-name>span').first();
  await expect(nome).toBeVisible();
  const titulos = [page.locator('.archive-shelf-lead .archive-folder-row-name>span').first(), page.locator('.archive-shelf-head h2').first()];
  for (const t of titulos) { expect(await tamaño(t)).toBeGreaterThan(21); expect(await tamaño(t)).toBeGreaterThanOrEqual(await tamaño(nome)); }
  await semDesborde(page);
  await page.goto('about:blank'); await page.goto(site.url + '#screen=explore');
  await expect(page.locator('.explore-part-head h2').first()).toBeVisible();
  for (const t of await page.locator('.explore-day-date,.explore-part-head h2').all()) expect(await tamaño(t)).toBeGreaterThan(21);
  await semDesborde(page);
  await page.goto('about:blank'); await page.goto(site.url + '#screen=about');
  await expect(page.locator('.about-name')).toBeAttached();
  expect(await tamaño(page.locator('.about-name'))).toBeGreaterThan(23);
  expect(await tamaño(page.locator('.about-note').first())).toBeGreaterThan(18);
});

for (const [width, escala] of [[320, 1], [360, 1.5], [390, 2]]) for (const lingua of ['gl', 'es']) test(`A3: o aviso do vídeo que falla enténdese enteiro (${width} px, letra ${escala}, ${lingua})`, async ({page, context}) => {
  await page.setViewportSize({width, height: 844});
  await context.addInitScript(l => localStorage.setItem('ui_language', l), lingua);
  await letra(context, escala);
  await simulate(context, []);
  await page.goto(site.url + '#screen=record&media=video&path=501&title=Filme');
  await expect(page.locator('#main')).not.toBeEmpty(); await expect(page.locator('.native-home')).toHaveCount(0); // recargar xusto ao abrir podía coller a entrada de Inicio, que vai debaixo da ficha
  await context.route(/\.run\.app|galiciana\.gal/, route => route.abort());
  await page.reload();
  const caixa = page.locator('.video-player'), saída = caixa.getByRole('link', {name: /Abrir en Galiciana/});
  await expect(saída).toBeVisible({timeout: 20000});
  const c = await caixa.boundingBox(), s = await saída.boundingBox();
  expect(c.y + c.height - (s.y + s.height)).toBeGreaterThanOrEqual(12);
  expect(c.height).toBeGreaterThanOrEqual(c.width * 9 / 16 - 1);
  await cabe(saída); await cabe(caixa.locator('p'));
  await semDesborde(page);
});

for (const lingua of ['gl', 'es']) test(`A4: coa letra ao 200 %, a orde e o número de exemplares caben (${lingua})`, async ({page, context}) => {
  await context.addInitScript(l => localStorage.setItem('ui_language', l), lingua);
  await letra(context, 2);
  await gardados(page, context);
  const novo = page.locator('.archive-shelf-tools button').last();
  await expect(novo).toBeVisible(); await cabe(novo);
  await page.locator('.archive-shelf-lead').click();
  const orde = page.locator('.archive-sort-row .m3-menu-anchor>button');
  await expect(orde).toContainText(/Última activi?dade?/);
  await cabe(orde); await semDesborde(page);
  await page.getByRole('button', {name: 'Seleccionar', exact: true}).click();
  await page.locator('.archive-native-hit input').first().click();
  await cabe(page.locator('.pick-bar .pick-save'));
  await simulate(context, [], () => 0, {ano: () => `<html><body>${Array.from({length: 40}, (_, i) => `<a href="../catalogo_imagenes/grupo.do?path=${3000 + i}">1910-01-${i + 1}</a>`).join('')}</body></html>`});
  await page.goto('about:blank'); await page.goto(site.url + '#screen=hemeroteca&id=7&title=Gaceta');
  const conta = page.locator('.catalogue-year-row>span');
  await expect(conta).toContainText(/número/, {timeout: 15000});
  await cabe(conta); await semDesborde(page);
});

test('A6: volvendo co tabulador, o buscador de Resultados non queda baixo a cabeceira', async ({page, context}) => {
  await page.setViewportSize({width: 390, height: 500}); // baixa abondo para que a lista se desprace
  await simulate(context, []);
  await page.goto(site.url + '#screen=search&preset=' + encodeURIComponent(JSON.stringify({query: 'mestre canteiro', fullText: true})));
  await expect(page.locator('.hit').nth(1)).toBeVisible();
  await page.locator('.result-pick').focus();
  await page.evaluate(() => window.scrollTo(0, 90));
  expect(await page.evaluate(() => scrollY)).toBe(90);
  let vistos = 0;
  for (let i = 0; i < 10; i++) {
    await page.keyboard.press('Shift+Tab');
    const r = await page.evaluate(() => { const e = document.activeElement; return e.closest('.query-row') && {arriba: e.getBoundingClientRect().top, barra: document.querySelector('.page-title,.tab-root-bar').getBoundingClientRect().bottom}; });
    if (r) { vistos++; expect(r.arriba).toBeGreaterThanOrEqual(r.barra); }
  }
  expect(vistos).toBeGreaterThanOrEqual(2);
});

test('A8: en Gardados, ao seleccionar responde a fila enteira, tamén coa barra espazadora', async ({page, context}) => {
  await gardados(page, context);
  await page.locator('.archive-shelf-lead').click();
  await page.getByRole('button', {name: 'Seleccionar', exact: true}).click();
  const fila = page.locator('.archive-native-hit').nth(1), casa = fila.locator('input');
  const f = await fila.boundingBox(), c = await casa.boundingBox();
  await page.touchscreen.tap(f.x + f.width - 30, f.y + f.height - 20); // o oco baleiro da dereita
  await expect(casa).toBeChecked();
  await page.touchscreen.tap(c.x + c.width / 2, c.y + c.height + 10); // xusto por debaixo da casiña
  await expect(casa).not.toBeChecked();
  await casa.tap(); await expect(casa).toBeChecked();
  await fila.locator('.archive-preview').tap(); await expect(casa).not.toBeChecked();
  await casa.focus(); await page.keyboard.press('Space'); await expect(casa).toBeChecked();
  await expect(page).toHaveURL(/screen=saved/);
  await page.getByRole('button', {name: 'Cancelar', exact: true}).click();
  await fila.locator('.archive-preview').tap();
  await expect(page.locator('.native-viewer')).toBeVisible();
});
