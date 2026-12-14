// Pedro, 14 dic: «en el visor cuando se retrocede tras el zoom se generan paginaciones raras o repetidas».
// Atrás desde a pantalla completa só sae dela e queda na páxina que se le; nunca volve a unha páxina xa deixada.
import {test, expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {serve} from './servidor.mjs';
import {simulate} from './galiciana.mjs';

const root = fileURLToPath(new URL(process.env.GDP_SITE ?? '../', import.meta.url));
let site;
test.beforeAll(async () => { site = await serve(root); });
test.afterAll(async () => { await site?.close(); });
const resultados = '#screen=search&preset=' + encodeURIComponent(JSON.stringify({query: 'mestre canteiro', fullText: true}));

for (const saida of ['Atrás', 'botón']) test(`saír da pantalla completa (${saida}) despois de pasar páxinas non repite páxinas`, async ({browser}) => {
  const context = await browser.newContext({viewport: {width: 412, height: 860}, isMobile: true, hasTouch: true});
  await simulate(context, []); const page = await context.newPage();
  await page.goto(site.url + resultados); await page.locator('.thumb-button').first().click();
  await expect(page).toHaveURL(/page=2/);
  const box = await page.locator('.viewer-viewport').boundingBox();
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  await expect(page.locator('.restore-controls')).toBeVisible();
  await page.keyboard.press('ArrowRight'); await expect(page).toHaveURL(/page=3/);
  await page.keyboard.press('ArrowRight'); await expect(page).toHaveURL(/page=4/);
  if (saida === 'Atrás') await page.goBack(); else await page.locator('.restore-controls').click();
  await expect(page.locator('.restore-controls')).toHaveCount(0);
  await expect(page).toHaveURL(/page=4/);
  await page.goBack(); await expect(page).toHaveURL(/screen=search/);
  await context.close();
});
