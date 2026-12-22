// Os trece achados da crítica da 0.7.74 (docs/auditorias/2026-12-22-impeccable-critica-pwa-0.7.74.md), un por un.
import {test, expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {serve} from './servidor.mjs';
import {simulate} from './galiciana.mjs';

let site;
test.beforeAll(async () => { site = await serve(fileURLToPath(new URL(process.env.GDP_SITE ?? '../', import.meta.url))); });
test.afterAll(async () => { await site?.close(); });
test.use({serviceWorkers: 'block', viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true});

const cors = {'access-control-allow-origin': '*'}, base = 'https://biblioteca.galiciana.gal/es/consulta/';
const campo = (nome, valor) => `<p class="ficha_valor"><span class="etiqueta">${nome}: </span><span class="valor"><span class="field_value">${valor}</span></span></p>`;
const ficha = `<html><body><div class="ficha">${campo('Título', 'Versos de proba')}${campo('Autor/Productor', 'Autora Inventada, Ana')}${campo('Publicación, Producción, Distribución, etc.', 'Vigo : Imprenta de proba, 1922')}${campo('Derechos', 'In Copyright (InC)')}${campo('Otros temas relacionados', 'Poesía')}</div></body></html>`;
const lista = `<html><body><div class="navegacion_resultados">1 al 6 de 6</div><div class="nav_registros">${Array.from({length: 6}, (_, i) => `<div class="nav_registro"><!-- Id: ${i + 1} --><div class="titulo"><a href="x" title="Versos de proba">Versos de proba</a></div><span class="Z3988" title="rft.au=Asociaci%C3%B3n+Inventada+de+Amigos+do+Mar&rft.date=1922"></span></div>`).join('')}</div></body></html>`;
/** Galiciana de proba para o catálogo; `espera` retén a resposta das coleccións. */
async function catalogo(context, espera) {
  await simulate(context, []);
  await context.route(/\.run\.app/, async route => {
    const pedido = route.request(); if (pedido.method() !== 'POST') return route.fallback();
    const {name, args} = JSON.parse(pedido.postData());
    const da = (nome, a) => nome === 'catalogoReferencia' && !/cabeceras|numeros_por_mes/.test(a[0]) ? {ok: true, value: /registro\.do\?id=/.test(a[0]) ? ficha : lista} : null;
    const todo = name === 'lote' ? args[0].map(c => da(c.name, c.args)) : [da(name, args)];
    if (!todo.every(Boolean)) return route.fallback();
    await espera?.();
    return route.fulfill({json: name === 'lote' ? {ok: true, value: todo} : todo[0], headers: cors});
  });
}
const coleccion = '#screen=collections&code=MONOGRAFIA&title=Libros';
const rexistro = '#screen=record&url=' + encodeURIComponent(base + 'registro.do?id=1');
const semDesborde = async page => expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

test('H1: unha colección lenta énchese de ocos e aos 3 s di que Galiciana tarda, sen mover nada', async ({page, context}) => {
  let solta; const porta = new Promise(r => { solta = r; });
  await catalogo(context, () => porta);
  await page.goto(site.url + coleccion);
  const ocos = page.locator('.work-grid[role="status"] .collection-work'), conta = page.locator('.catalogue-count').first();
  await expect(ocos.first()).toBeVisible();
  const alto = () => ocos.first().evaluate(e => e.getBoundingClientRect().top);
  const antes = await alto();
  expect(await ocos.last().evaluate(e => e.getBoundingClientRect().bottom)).toBeGreaterThan(844 - 80);
  await expect(conta).not.toContainText('tardando');
  await expect(conta).toHaveText('Galiciana está tardando máis do habitual…', {timeout: 6000});
  expect(await alto()).toBe(antes);
  solta();
  await expect(conta).toHaveText('6 obras');
  await expect(page.locator('.work-grid[role="status"]')).toHaveCount(0);
});

test('H2: con rede, ningún fallo manda mirar a conexión; sen rede, si', async ({page, context}) => {
  await simulate(context, []);
  await page.goto(site.url + '#screen=record&media=audio&path=501&title=Son');
  await expect(page.locator('#main')).not.toBeEmpty(); await expect(page.locator('.native-home')).toHaveCount(0); // recargar xusto ao abrir podía coller a entrada de Inicio, que vai debaixo da ficha
  await context.route(/\.run\.app|galiciana\.gal/, route => route.abort());
  await page.reload();
  const fallo = page.locator('.media-failed p');
  await expect(fallo).toHaveText('Non se puido reproducir a gravación. Téntao de novo.', {timeout: 20000});
  await context.setOffline(true);
  await page.locator('.media-failed').getByRole('button', {name: 'Reintentar'}).click();
  await expect(fallo).toHaveText('Non se puido reproducir a gravación. Comproba a conexión e téntao de novo.', {timeout: 20000});
});

for (const [lingua, textos] of [['gl', ['Con dereitos de autor · In Copyright (InC)', 'Outros temas relacionados', 'Rexistro orixinal']], ['es', ['Con derechos de autor · In Copyright (InC)', 'Otros temas relacionados', 'Registro original']]])
  test(`H3, H4, H6, H8 e H10: a ficha di quen e cando, na lingua de quen le e sen repetir o título (${lingua})`, async ({page, context}) => {
    await context.addInitScript(l => localStorage.setItem('ui_language', l), lingua);
    await catalogo(context);
    await page.goto(site.url + rexistro);
    await expect(page.locator('.catalogue-record h2')).toHaveText('Versos de proba');
    await expect(page.locator('.catalogue-record h2 + .record-byline')).toHaveText('Autora Inventada, Ana · 1922');
    await expect(page.locator('dt', {hasText: /^T[ií]tulo$/})).toHaveCount(0);
    await expect(page.locator('.catalogue-provenance dd')).toHaveText(textos[0]);
    await expect(page.locator('dt').getByText(textos[1], {exact: true})).toBeVisible();
    const fóra = page.locator('.catalogue-provenance .external');
    await expect(fóra).toContainText(textos[2]); await expect(fóra.locator('svg,.material-icon')).toHaveCount(1);
    await semDesborde(page);
  });

test('H8: desde a colección, autor e ano xa están na ficha antes de que chegue', async ({page, context}) => {
  let solta = () => {}, porta = Promise.resolve();
  await catalogo(context, () => porta);
  await page.goto(site.url + coleccion);
  await expect(page.locator('.collection-work[data-place]')).toHaveCount(6);
  // H11: o punto queda coa autora; se o ano baixa de liña, non a empeza.
  expect(await page.locator('.collection-work[data-place] > small').first().textContent()).toBe('Asociación Inventada de Amigos do Mar\u00a0· 1922');
  porta = new Promise(r => { solta = r; });
  await page.locator('.collection-work[data-place]').first().click();
  solta();
  await expect(page.locator('.record-byline')).toHaveText('Asociación Inventada de Amigos do Mar · 1922');
});

test('H5: a Cronoloxía e os Índices usan o mesmo selector', async ({page, context}) => {
  await simulate(context, []);
  const forma = l => l.evaluate(e => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); return [Math.round(r.height), s.borderTopLeftRadius, s.borderTopColor]; });
  const elixida = l => l.evaluate(e => { const s = getComputedStyle(e); return [s.backgroundColor, s.color, s.fontSize, s.fontWeight]; });
  await page.goto(site.url + '#screen=data');
  const [caixa, botón] = [await forma(page.locator('.data-modes')), await elixida(page.locator('.data-modes [aria-pressed="true"]'))];
  await page.evaluate(v => new Promise((ok, mal) => {
    const abre = indexedDB.open('galiciana-de-peto', 1);
    abre.onupgradeneeded = () => abre.result.createObjectStore('state');
    abre.onsuccess = () => { const t = abre.result.transaction('state', 'readwrite'); t.objectStore('state').put({fav_json: {type: 'STRING', values: [JSON.stringify(v)]}}, 'preferences'); t.oncomplete = () => { abre.result.close(); ok(); }; t.onerror = () => mal(t.error); };
  }), [{title: 'Folla de proba', path: '1000', pos: 1, imageId: '50000', parentTitle: '', at: Date.now(), date: '1910-01-02', snippets: []}]);
  await page.goto('about:blank'); await page.goto(site.url + '#screen=saved');
  await page.getByRole('button', {name: 'Cronoloxía'}).click();
  await expect(page.locator('.saved-view-switch')).toBeVisible();
  await expect.poll(() => forma(page.locator('.saved-view-switch'))).toEqual(caixa);
  await expect.poll(() => elixida(page.locator('.saved-view-switch [aria-selected="true"]'))).toEqual(botón);
});

test('H6: en Fontes e formatos as ligazóns que saen levan a icona, non a palabra', async ({page, context}) => {
  await simulate(context, []);
  await page.goto(site.url + '#screen=data&mode=sources');
  const ligazóns = page.locator('.data-content a[target="_blank"]');
  await expect(ligazóns).toHaveCount(2);
  for (const l of await ligazóns.all()) { await expect(l.locator('svg,.material-icon')).toHaveCount(1); expect(await l.evaluate(e => e.firstChild.textContent)).not.toMatch(/navegador/); }
});

for (const width of [320, 390]) test(`H7 e H9: o abecedario chega ao bordo e ábrese enteiro (${width} px)`, async ({page, context}) => {
  await page.setViewportSize({width, height: 844});
  await simulate(context, [], () => 0, {indice: () => '<html><body><table><tr><td><a href="numeros_por_mes.do?idPublicacion=7">Gaceta de proba</a></td></tr></table></body></html>'});
  await page.goto(site.url + '#screen=hemeroteca');
  const tira = page.locator('.letter-strip'), todas = page.locator('.letter-head button');
  await expect(tira).toBeVisible();
  const c = await tira.boundingBox(); expect([c.x, c.x + c.width]).toEqual([0, width]);
  expect(Math.round((await tira.locator('button').first().boundingBox()).x)).toBe(20);
  await semDesborde(page);
  await todas.click();
  await expect(todas).toHaveAttribute('aria-expanded', 'true');
  await expect(tira).toHaveCount(0);
  const letras = page.locator('.letter-all button');
  await expect(letras).toHaveCount(27);
  for (const l of await letras.all()) { const b = await l.boundingBox(); expect(b.x).toBeGreaterThanOrEqual(19); expect(b.x + b.width).toBeLessThanOrEqual(width - 19); expect(Math.min(b.width, b.height)).toBeGreaterThanOrEqual(47.5); }
  // Elixir unha letra: a grella recóllese e a tira queda centrada nela.
  await page.locator('.letter-all').getByRole('button', {name: 'Letra T'}).click();
  await expect(page.locator('.letter-all')).toHaveCount(0);
  const t = tira.getByRole('button', {name: 'Letra T'});
  await expect(t).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(async () => { const b = await t.boundingBox(); return b.x >= 0 && b.x + b.width <= width; }).toBe(true);
  await expect(todas).toHaveAttribute('aria-expanded', 'false');
  await semDesborde(page);
});

test('H12: o marco dun resultado elixido deixa 8 px arriba e aos lados, e nada se move', async ({page, context}) => {
  await simulate(context, []);
  await page.goto(site.url + '#screen=search&preset=' + encodeURIComponent(JSON.stringify({query: 'mestre canteiro', fullText: true})));
  await expect(page.locator('.hit').nth(1)).toBeVisible();
  await page.getByRole('button', {name: 'Seleccionar', exact: true}).click();
  const sitios = () => page.locator('.hit :is(.thumb-button,.hit-page,input)').evaluateAll(l => l.map(e => { const r = e.getBoundingClientRect(); return [r.x, r.y].map(Math.round); }));
  await page.waitForTimeout(500);
  const antes = await sitios();
  for (const i of [0, 1]) await page.locator('.hit input[type="checkbox"]').nth(i).click();
  await expect(page.locator('.hit.picked')).toHaveCount(2);
  expect(await sitios()).toEqual(antes);
  const m = await page.evaluate(() => {
    const [a, b] = [...document.querySelectorAll('.hit.picked')].map(e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e, '::after'); return {top: r.top + parseFloat(s.top), left: r.left + parseFloat(s.left), bottom: r.bottom - 1 - parseFloat(s.bottom)}; }), foto = document.querySelector('.hit.picked .thumbnail').getBoundingClientRect(), conta = document.querySelector('.work-count').getBoundingClientRect();
    return {lado: foto.left - a.left - 2, arriba: foto.top - a.top - 2, conta: a.top - conta.bottom, entre: b.top - a.bottom};
  });
  expect([m.lado, m.arriba]).toEqual([8, 8]); expect(m.conta).toBeGreaterThanOrEqual(8); expect(m.entre).toBeGreaterThanOrEqual(8);
});

test('H13: no teléfono, Axustes non fala do teclado', async ({page, context}) => {
  await simulate(context, []);
  await page.goto(site.url + '#screen=about');
  await page.locator('summary', {hasText: 'Axuda e navegación'}).click();
  await expect(page.getByRole('button', {name: 'Como funciona a busca'})).toBeVisible();
  await expect(page.locator('.about-keyboard')).toBeHidden();
});
test.describe('con rato e teclado', () => {
  test.use({isMobile: false, hasTouch: false, viewport: {width: 1200, height: 800}});
  test('H13: os atallos seguen aí', async ({page, context}) => {
    await simulate(context, []);
    await page.goto(site.url + '#screen=about');
    await page.locator('summary', {hasText: 'Axuda e navegación'}).click();
    await expect(page.locator('.about-keyboard')).toBeVisible();
  });
});
