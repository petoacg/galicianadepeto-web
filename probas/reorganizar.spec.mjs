// Pedro, 14 dic: «que cuando se entre en una carpeta y se vuelva atrás al principal de Gardados, que no se cambie el
// orden de las carpetas ya fijo, pero que añada la opción de reorganizar y mover las carpetas arriba, abajo o dentro de otras».
import {test, expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {serve} from './servidor.mjs';
import {simulate} from './galiciana.mjs';

const root = fileURLToPath(new URL(process.env.GDP_SITE ?? '../', import.meta.url));
let site;
test.beforeAll(async () => { site = await serve(root); });
test.afterAll(async () => { await site?.close(); });
const resultados = '#screen=search&preset=' + encodeURIComponent(JSON.stringify({query: 'mestre canteiro', fullText: true}));

test('a orde dos cartafoles non cambia ao entrar e volver; Reorganizar sobe, baixa e move dentro', async ({page, context}) => {
  await simulate(context, []);
  await page.goto(site.url + resultados); await page.getByRole('button', {name: /^Gardar páxina/}).first().click();
  await expect(page.getByRole('button', {name: /^Quitar de Gardados/}).first()).toBeVisible();
  await page.goto(site.url + '#screen=saved');
  for (const n of ['Conde', 'Gilberto', 'Quintas']) {
    await page.getByRole('button', {name: 'Novo cartafol'}).first().click();
    await page.getByRole('alertdialog').getByRole('textbox').fill(n);
    await page.getByRole('alertdialog').getByRole('button', {name: 'Crear'}).click();
    await expect(page.getByRole('button', {name: new RegExp('^' + n)})).toBeVisible();
  }
  const rows = page.locator('.archive-shelf-group .archive-folder-row-name>span:first-child');
  await expect(rows).toHaveText(['Conde', 'Gilberto', 'Quintas']);
  await page.getByRole('button', {name: /^Quintas/}).click();
  await expect(page.locator('.page-title h1')).toHaveText('Quintas');
  await page.goBack();
  await expect(rows).toHaveText(['Conde', 'Gilberto', 'Quintas']);

  await page.getByRole('button', {name: 'Reorganizar'}).click();
  await page.getByRole('button', {name: 'Subir «Quintas»'}).click();
  await expect(rows).toHaveText(['Conde', 'Quintas', 'Gilberto']);
  await page.getByRole('button', {name: 'Mover «Gilberto» a…'}).click();
  // 14 dec (Pedro's video): a sheet, not a menu running off the screen. It shows where the cartafol lives, not tappable.
  const move = page.getByRole('dialog', {name: 'Mover «Gilberto»'});
  await expect(move.getByRole('button', {name: /^Primeiro nivel/})).toHaveCount(0);
  await move.evaluate(el => Promise.all(el.getAnimations().map(a => a.finished)));
  const box = await move.boundingBox(), view = page.viewportSize();
  expect(box.y).toBeGreaterThanOrEqual(0); expect(box.y + box.height).toBeLessThanOrEqual(view.height + 1);
  // Interrupt a destination's closing animation by tapping its opener again.
  // Cancelling the reopened sheet must not execute the old destination.
  await move.getByRole('button', {name: /^Conde/}).click();
  await expect(move).toHaveClass(/leaving/);
  await page.getByRole('button', {name: 'Mover «Gilberto» a…'}).evaluate(el=>el.click());
  await expect(move).not.toHaveClass(/leaving/);
  await move.getByRole('button',{name:'Cancelar'}).click();
  await expect(move).toHaveCount(0);
  await expect(rows).toHaveText(['Conde', 'Quintas', 'Gilberto']);
  await page.getByRole('button', {name: 'Mover «Gilberto» a…'}).click();
  await expect(move).toBeVisible();
  await move.getByRole('button', {name: /^Conde/}).click();
  await expect(rows).toHaveText(['Conde', 'Quintas']);
  await page.getByRole('button', {name: 'Feito'}).click();
  await page.reload();
  await expect(rows).toHaveText(['Conde', 'Quintas']);
  await page.getByRole('button', {name: /^Conde/}).click();
  await expect(page.getByRole('button', {name: /^Gilberto/})).toBeVisible();
  // Inside a cartafol the sheet offers «Primeiro nivel» and marks the cartafol it lives in, not tappable.
  await page.getByRole('button', {name: 'Reorganizar'}).click();
  await page.getByRole('button', {name: 'Mover «Gilberto» a…'}).click();
  const inner = page.getByRole('dialog', {name: 'Mover «Gilberto»'});
  await expect(inner.getByRole('button', {name: /^Primeiro nivel/})).toBeEnabled();
  await expect(inner.getByRole('button', {name: /^Conde.*Está aquí/})).toBeDisabled();
  await page.keyboard.press('Escape'); await expect(inner).toHaveCount(0);
});
