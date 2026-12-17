// Pedro, 14 dic: «Engadir a Conde» saía por unha regra que non se vía. O aviso é sempre «Páxina gardada · Organizar»,
// e na folla «Gardar en» o cartafol no que estás traballando vai primeiro, a un toque, sen repetirse debaixo.
import {test, expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {serve} from './servidor.mjs';
import {simulate} from './galiciana.mjs';

const root = fileURLToPath(new URL(process.env.GDP_SITE ?? '../', import.meta.url));
let site;
test.beforeAll(async () => { site = await serve(root); });
test.afterAll(async () => { await site?.close(); });
const resultados = '#screen=search&preset=' + encodeURIComponent(JSON.stringify({query: 'mestre canteiro', fullText: true}));

test('gardar despois de estar nun cartafol ofrece Organizar, co cartafol actual primeiro', async ({page, context}) => {
  await simulate(context, []);
  await page.goto(site.url + resultados); await page.getByRole('button', {name: /^Gardar páxina/}).first().click();
  await expect(page.getByRole('button', {name: /^Quitar de Gardados/}).first()).toBeVisible();
  await page.goto(site.url + '#screen=saved');
  await page.getByRole('button', {name: 'Novo cartafol', exact: true}).click();
  await page.getByRole('alertdialog').getByRole('textbox').fill('Conde');
  await page.getByRole('alertdialog').getByRole('button', {name: 'Crear'}).click();
  await page.locator('.archive-shelf-row', {hasText: 'Conde'}).click(); await expect(page).toHaveURL(/folder=Conde/);
  await page.goto(site.url + resultados); await expect(page.locator('.hit').first()).toBeVisible();
  await page.getByRole('button', {name: /^Gardar páxina/}).first().click();
  await expect(page.getByRole('button', {name: 'Organizar', exact: true})).toBeVisible();
  await expect(page.getByRole('button', {name: /^Engadir a/})).toHaveCount(0);
  await page.getByRole('button', {name: 'Organizar', exact: true}).click();
  const actual = page.getByRole('checkbox', {name: 'Conde (cartafol actual)'});
  await actual.check(); await expect(actual).toBeChecked();
  await expect(page.locator('.shelf-sheet-group .shelf-pick', {hasText: 'Conde'})).toHaveCount(0);
});

// 17 dec: a única excepción, decidida por Pedro: a primeira vez que se garda algo, o aviso di onde queda
// («A túa primeira páxina. Está en Gardados · Organizar»); desde a segunda, «Páxina gardada · Organizar».
test('o primeiro gardado di onde queda; os seguintes, «Páxina gardada»', async ({page, context}) => {
  await simulate(context, []);
  await page.goto(site.url + resultados);
  const gardar = page.getByRole('button', {name: /^Gardar páxina/}).first();
  await gardar.click();
  await expect(page.getByText('A túa primeira páxina. Está en Gardados')).toBeVisible();
  await expect(page.getByRole('button', {name: 'Organizar', exact: true})).toBeVisible();
  await page.getByRole('button', {name: /^Quitar de Gardados/}).first().click();
  await gardar.click();
  await expect(page.getByText('Páxina gardada', {exact: true})).toBeVisible();
});
