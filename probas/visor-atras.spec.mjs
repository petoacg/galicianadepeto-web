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

// emil-design-eng, 14 dic: coa páxina ampliada arrastrar nunca pasa de páxina; no bordo cede un pouco e volve.
test('coa páxina ampliada, arrastrar ata o bordo non pasa de páxina', async ({browser}) => {
  const context = await browser.newContext({viewport: {width: 412, height: 860}});
  await simulate(context, []); const page = await context.newPage();
  await page.goto(site.url + resultados); await page.locator('.thumb-button').first().click();
  await expect(page).toHaveURL(/page=2/); await expect(page.locator('.facsimile img.ready')).toBeVisible();
  const box = await page.locator('.viewer-viewport').boundingBox(), cx = box.x + box.width / 2, cy = box.y + box.height / 2;
  await page.mouse.dblclick(cx, cy);
  await expect.poll(() => page.locator('.facsimile').evaluate(n => n.offsetWidth)).toBeGreaterThan(box.width * 1.5);
  const stage = page.locator('.facsimile-stage');
  for (let i = 0; i < 3; i++) {
    await page.mouse.move(cx + 150, cy); await page.mouse.down(); await page.mouse.move(cx - 150, cy, {steps: 8});
    if (i === 2) expect(await stage.evaluate(n => n.style.transform)).toMatch(/translate\(-/);
    await page.mouse.up(); await page.waitForTimeout(400);
  }
  await expect(page).toHaveURL(/page=2/);
  expect(await stage.evaluate(n => n.style.transform)).toBe('');
  await context.close();
});
