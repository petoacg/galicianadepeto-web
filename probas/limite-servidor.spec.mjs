import {test, expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {serve} from './servidor.mjs';
import {simulate} from './galiciana.mjs';
import {rateWait, RATE_LIMIT_PER_MIN} from '../gateway/server.mjs';

const root = fileURLToPath(new URL(process.env.GDP_SITE ?? '../', import.meta.url));
let site;
test.beforeAll(async () => { site = await serve(root); });
test.afterAll(async () => { await site?.close(); });
test.use({serviceWorkers: 'block'});

const cors = {'access-control-allow-origin': '*', 'access-control-expose-headers': 'Retry-After'};
const busca = '#screen=search&preset=' + encodeURIComponent(JSON.stringify({query: 'canteiro', fullText: true}));

test('o servidor deixa pasar o cupo, di canto agardar e repono aos poucos', () => {
  const t = 1_000_000;
  for (let i = 0; i < RATE_LIMIT_PER_MIN; i++) expect(rateWait('proba', t)).toBe(0);
  expect(rateWait('proba', t)).toBe(1);
  expect(rateWait('outra', t)).toBe(0);
  expect(rateWait('proba', t + 1000)).toBe(0);
});

test('se o servidor pide agardar un pouco, a busca repítese soa', async ({context, page}) => {
  let cortes = 1;
  await simulate(context, []);
  await context.route(/\.run\.app/, route => /buscarReferencia/.test(route.request().postData() || '') && cortes-- > 0
    ? route.fulfill({status: 429, json: {ok: false, error: 'Demasiadas peticiones. Espera un momento.'}, headers: {...cors, 'retry-after': '1'}}) : route.fallback());
  await page.goto(site.url + busca);
  await expect(page.locator('.hit').first()).toBeVisible();
  expect(cortes).toBeLessThan(1);
});

test('se segue cheo, o aviso di que se agarde e non lle bota a culpa a Galiciana', async ({context, page}) => {
  await simulate(context, []);
  await context.route(/\.run\.app/, route => /buscarReferencia/.test(route.request().postData() || '')
    ? route.fulfill({status: 429, json: {ok: false, error: 'Demasiadas peticiones. Espera un momento.'}, headers: {...cors, 'retry-after': '40'}}) : route.fallback());
  await page.goto(site.url + busca);
  await expect(page.getByText(/Demasiadas consultas seguidas/).first()).toBeVisible();
  await expect(page.getByText(/Galiciana non responde/)).toHaveCount(0);
});
