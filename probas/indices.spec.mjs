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
