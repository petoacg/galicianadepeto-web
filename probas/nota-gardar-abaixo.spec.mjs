// 17 dec: no editor da Nota, con cambios sen gardar, «Gardar» tamén abaixo, á altura do polgar. Co teclado aberto
// (a páxina encolle: interactive-widget=resizes-content) queda xusto enriba del. Sen cambios, non está.
import {test, expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {serve} from './servidor.mjs';
import {simulate} from './galiciana.mjs';

const root = fileURLToPath(new URL(process.env.GDP_SITE ?? '../', import.meta.url));
let site;
test.beforeAll(async () => { site = await serve(root); });
test.afterAll(async () => { await site?.close(); });
const resultados = '#screen=search&preset=' + encodeURIComponent(JSON.stringify({query: 'mestre canteiro', fullText: true}));

test('«Gardar» á altura do polgar mentres hai cambios, tamén co teclado aberto', async ({page, context}) => {
  await simulate(context, []);
  await page.setViewportSize({width: 412, height: 860});
  await page.goto(site.url + resultados);
  await page.locator('.hit').first().getByRole('button', {name: /nota/i}).first().click();
  const editor = page.locator('dialog.note-editor');
  const abaixo = editor.locator('.note-editor-actions').getByRole('button', {name: 'Gardar'});
  await expect(editor.getByRole('textbox')).toBeFocused();
  await expect(abaixo).toHaveCount(0);
  await editor.getByRole('textbox').fill('Cita para o capítulo 2');
  await expect(abaixo).toBeVisible();
  // O teclado: a páxina encolle 330 px; o botón segue enteiro, pegado ao bordo de abaixo.
  await page.setViewportSize({width: 412, height: 530});
  // main.tsx copies visualViewport.height to --visible-height on the next animation frame.
  await expect.poll(() => page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--visible-height')))).toBe(530);
  const box = await abaixo.boundingBox();
  expect(box.y + box.height).toBeLessThanOrEqual(530);
  expect(box.y + box.height).toBeGreaterThan(530 - 72);
  await abaixo.click();
  await expect(editor).toHaveCount(0);
  await expect(page.getByText('Nota gardada')).toBeVisible();
});
