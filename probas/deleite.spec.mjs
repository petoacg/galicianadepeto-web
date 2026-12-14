// Delight (14 dec, /impeccable delight): small touches that come from the product itself.
import {test, expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {serve} from './servidor.mjs';
import {simulate} from './galiciana.mjs';
const root = fileURLToPath(new URL(process.env.GDP_SITE ?? '../', import.meta.url));
let site;
test.beforeAll(async () => { site = await serve(root); });
test.afterAll(async () => { await site?.close(); });
const resultados = '#screen=search&preset=' + encodeURIComponent(JSON.stringify({query: 'mestre canteiro', fullText: true}));

test('sen conexión, o erro leva a Gardados', async ({page, context}) => {
  await simulate(context, []);
  await page.route(url => url.hostname === 'script.google.com', route => route.abort('internetdisconnected'));
  await page.goto(site.url + resultados);
  const alert = page.getByRole('alert').filter({hasText: 'Non hai conexión'}).first();
  await expect(alert).toBeVisible();
  await alert.getByRole('button', {name: 'Abrir Gardados'}).click();
  await expect(page.getByRole('heading', {level: 1, name: 'Gardados'})).toBeVisible();
});

test('«Tal día como hoxe» marca o aniversario redondo, e só ese', async ({page, context}) => {
  await simulate(context, []);
  await page.goto(site.url);
  const cien = page.locator('.on-this-day-card:not(.on-this-day-placeholder) .on-this-day-year span', {hasText: 'hai 100 anos'});
  await expect(cien).toHaveClass(/round/);
  const primary = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--primary').trim());
  expect(await cien.evaluate(e => getComputedStyle(e).color)).not.toBe(await page.locator('.on-this-day-card:not(.on-this-day-placeholder) .on-this-day-year span', {hasText: 'hai 60 anos'}).evaluate(e => getComputedStyle(e).color));
  await expect(page.locator('.on-this-day-card:not(.on-this-day-placeholder) .on-this-day-year span', {hasText: 'hai 60 anos'})).not.toHaveClass(/round/);
  expect(primary).not.toBe('');
});
