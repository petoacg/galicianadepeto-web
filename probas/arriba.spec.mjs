// «Arriba» en Resultados (Pedro, 13 dic: «cuando se baja mucho luego hay que recorrer todo el scroll contrario»).
// Sae só ao subir despois de baixar moito, escóndese ao baixar e usa o scroll nativo ata o título.
import {test, expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {serve} from './servidor.mjs';
import {simulate} from './galiciana.mjs';

const root = fileURLToPath(new URL(process.env.GDP_SITE ?? '../', import.meta.url));
let site;
test.beforeAll(async () => { site = await serve(root); });
test.afterAll(async () => { await site?.close(); });
const resultados = '#screen=search&preset=' + encodeURIComponent(JSON.stringify({query: 'mestre canteiro', fullText: true}));

test('«Arriba» aparece ao subir tras baixar moito e leva ao principio', async ({page, context}) => {
  await simulate(context, []);
  // Unha pantalla baixa para que dúas pantallas caiban nos resultados simulados.
  await page.setViewportSize({width: 412, height: 200});
  await page.goto(site.url + resultados); await expect(page.locator('.hit')).toHaveCount(2);
  const arriba = page.locator('.back-to-top');
  await expect(arriba).toBeHidden();
  await page.mouse.move(200, 150);
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight - innerHeight - 80));
  await page.waitForTimeout(150);
  await page.mouse.wheel(0, 60);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(2 * 200 + 60);
  await expect(arriba).toBeHidden();
  await page.mouse.wheel(0, -60); await expect(arriba).toBeVisible();
  await page.mouse.wheel(0, 60); await expect(arriba).toBeHidden();
  await page.mouse.wheel(0, -60); await expect(arriba).toBeVisible();
  await arriba.click();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  await expect(page.locator('h1').filter({visible: true})).toBeFocused();
  await expect(arriba).toBeHidden();
});

// 14 dic (learn-taste, «write all»): «Arriba» en toda lista longa, non só en Resultados. Aquí, «Todo o gardado».
test('«Arriba» tamén en Gardados', async ({page, context}) => {
  await simulate(context, []);
  await page.goto(site.url + resultados);
  for (const n of [0, 1]) { await page.getByRole('button', {name: /^Gardar páxina/}).first().click(); await expect(page.getByRole('button', {name: /^Quitar de Gardados/})).toHaveCount(n + 1); }
  await page.goto(site.url + '#screen=saved'); await page.locator('.archive-shelf-lead').click();
  await expect(page.locator('.archive-work').first()).toBeVisible();
  await page.setViewportSize({width: 412, height: 200});
  const arriba = page.locator('.back-to-top');
  await page.mouse.move(200, 120);
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight)); await page.waitForTimeout(150);
  await page.mouse.wheel(0, -60); await expect(arriba).toBeVisible();
  await arriba.click();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  await expect(arriba).toBeHidden();
});
