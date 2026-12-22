// 13 dec (F1): un comentario de JSX mal pechado saíu en Resultados como texto, «/* … */».
// Cada pantalla, e Resultados e o visor cunha busca de verdade, non poden ensinar restos de código.
import {test, expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {serve} from './servidor.mjs';
import {simulate} from './galiciana.mjs';

const root = fileURLToPath(new URL(process.env.GDP_SITE ?? '../', import.meta.url));
let site;
test.beforeAll(async () => { site = await serve(root); });
test.afterAll(async () => { await site?.close(); });

const restos = /\/\*|\*\//;
const pantallas = ['home', 'explore', 'saved', 'hemeroteca', 'collections', 'history', 'about', 'searchhelp', 'legal'];

test('ningunha pantalla ensina «/*» nin «*/»', async ({page, context}) => {
  await simulate(context, []);
  await context.route(url => url.hostname !== '127.0.0.1' && !/galiciana|google|\.run\.app$/.test(url.hostname), route => route.abort());
  for (const screen of pantallas) {
    await page.goto(site.url + '#screen=' + screen);
    await expect(page.locator('#main')).not.toBeEmpty();
    await page.waitForTimeout(400);
    expect(await page.locator('body').innerText(), screen).not.toMatch(restos);
  }
  await page.goto(site.url);
  await page.getByRole('textbox', {name: 'A túa busca'}).fill('canteiro portada');
  await page.getByRole('textbox', {name: 'A túa busca'}).press('Enter');
  await expect(page.locator('.hit').first()).toBeVisible();
  expect(await page.locator('body').innerText(), 'Resultados').not.toMatch(restos);
  await page.locator('.hit').first().click();
  await expect(page.locator('h1.viewer-title')).toBeVisible();
  await page.waitForTimeout(400);
  expect(await page.locator('body').innerText(), 'visor').not.toMatch(restos);
});
