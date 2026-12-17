// 17 dec: dentro dun cartafol, o ⋮ dunha páxina ofrece «Sacar deste cartafol»: sae só de aí, segue en Gardados
// coa súa nota, e «Desfacer» devólvea. «Quitar de Gardados» segue quitándoa de todo.
import {test, expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {serve} from './servidor.mjs';
import {simulate} from './galiciana.mjs';

const root = fileURLToPath(new URL(process.env.GDP_SITE ?? '../', import.meta.url));
let site;
test.beforeAll(async () => { site = await serve(root); });
test.afterAll(async () => { await site?.close(); });
const resultados = '#screen=search&preset=' + encodeURIComponent(JSON.stringify({query: 'mestre canteiro', fullText: true}));

test('«Sacar deste cartafol» deixa a páxina en Gardados e Desfacer devólvea', async ({page, context}) => {
  await simulate(context, []);
  await page.goto(site.url + resultados); await page.getByRole('button', {name: /^Gardar páxina/}).first().click();
  await expect(page.getByRole('button', {name: /^Quitar de Gardados/}).first()).toBeVisible();
  await page.goto(site.url + '#screen=saved');
  await page.getByRole('button', {name: 'Novo cartafol'}).first().click();
  await page.getByRole('alertdialog').getByRole('textbox').fill('Capítulo 2');
  await page.getByRole('alertdialog').getByRole('button', {name: 'Crear'}).click();
  await page.getByRole('button', {name: /^Todo o gardado/}).click();
  await page.getByRole('button', {name: /^Opcións da páxina/}).first().click();
  // Fóra dun cartafol non hai nada que sacar.
  await expect(page.getByRole('menuitem', {name: 'Sacar deste cartafol'})).toHaveCount(0);
  await page.getByRole('menuitem', {name: 'Organizar en cartafoles'}).click();
  const marca = page.getByRole('checkbox', {name: /^Capítulo 2/});
  await marca.check(); await expect(marca).toBeChecked();
  await page.getByRole('button', {name: 'Feito'}).click();
  await page.goto(site.url + '#screen=saved');
  await page.getByRole('button', {name: /^Capítulo 2/}).click();
  await expect(page.locator('.page-title h1')).toHaveText('Capítulo 2');
  const fila = page.getByRole('button', {name: /^Opcións da páxina/});
  await expect(fila).toHaveCount(1);
  await fila.click();
  await page.getByRole('menuitem', {name: 'Sacar deste cartafol'}).click();
  await expect(fila).toHaveCount(0);
  await expect(page.getByText('Páxina sacada de «Capítulo 2»')).toBeVisible();
  await page.getByRole('button', {name: 'Desfacer'}).click();
  await expect(fila).toHaveCount(1);
  // Sacada outra vez, segue en Todo o gardado.
  await fila.click();
  await page.getByRole('menuitem', {name: 'Sacar deste cartafol'}).click();
  await expect(fila).toHaveCount(0);
  await page.goto(site.url + '#screen=saved');
  await page.getByRole('button', {name: /^Todo o gardado/}).click();
  await expect(page.getByRole('button', {name: /^Opcións da páxina/})).toHaveCount(1);
});
