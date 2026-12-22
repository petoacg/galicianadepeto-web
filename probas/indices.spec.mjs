// 14 dic: o SPARQL de Índices pídese desde o navegador (Apps Script non chega a ese servidor) e non pasa pola pasarela.
import {test, expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {serve} from './servidor.mjs';
import {simulate} from './galiciana.mjs';

const root = fileURLToPath(new URL(process.env.GDP_SITE ?? '../', import.meta.url));
let site;
test.beforeAll(async () => { site = await serve(root); });
test.afterAll(async () => { await site?.close(); });

test('Índices: o SPARQL vai directo ao servidor e mostra os resultados', async ({browser}) => {
  const context = await browser.newContext({viewport: {width: 412, height: 860}, isMobile: true, hasTouch: true});
  const log = [], direct = [];
  await simulate(context, log);
  await context.route(/datos-abertos\.galiciana\.gal/, route => {
    const request = route.request(); direct.push(request.method());
    return route.fulfill({json: {results: {bindings: [{concept: {value: 'http://x/1'}, label: {value: 'Persoa de proba'}}]}}, headers: {'access-control-allow-origin': '*'}});
  });
  const page = await context.newPage();
  await page.goto(site.url + '#screen=data&mode=indices&category=personas&q=proba');
  await expect(page.getByText('Persoa de proba')).toBeVisible();
  expect(direct).toEqual(['GET']);
  expect(log.filter(x => x.startsWith('catalogoReferencia'))).toEqual([]);
  await context.close();
});

test('o índice pide todo o que coincide, di cantos hai e amosa o resto en «Cargar máis»', async ({browser}) => {
  const context = await browser.newContext({viewport: {width: 412, height: 860}, isMobile: true, hasTouch: true});
  await simulate(context, []);
  const asked = [];
  // 130 persoas, a primeira repetida coa etiqueta noutra lingua, e sen orde.
  const bindings = Array.from({length: 130}, (_, i) => ({concept: {value: 'http://x/' + i}, label: {value: 'Persoa ' + String(129 - i).padStart(3, '0')}}));
  bindings.push({concept: {value: 'http://x/0'}, label: {value: 'Persoa 129'}});
  await context.route(/datos-abertos\.galiciana\.gal/, route => {
    asked.push(new URL(route.request().url()).searchParams.get('query'));
    return route.fulfill({json: {results: {bindings}}, headers: {'access-control-allow-origin': '*'}});
  });
  const page = await context.newPage();
  await page.goto(site.url + '#screen=data&mode=indices&category=personas&q=persoa');
  await expect(page.getByText('Resultados de «persoa» · 130 resultados')).toBeVisible();
  const rows = page.locator('.catalogue-data .catalogue-list-row');
  await expect(rows).toHaveCount(50);
  await expect(rows.first()).toContainText('Persoa 000');
  await page.getByRole('button', {name: 'Cargar máis'}).click();
  await page.getByRole('button', {name: 'Cargar máis'}).click();
  await expect(rows).toHaveCount(130);
  await expect(page.getByRole('button', {name: 'Cargar máis'})).toHaveCount(0);
  expect(asked[0]).toMatch(/LIMIT 1001$/);
  await context.close();
});
