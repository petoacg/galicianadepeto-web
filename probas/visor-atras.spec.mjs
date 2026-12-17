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

// Nunha páxina ampliada, os catro cantos quedan á vista e o bordo non rebota nin pasa de páxina.
for (const width of [320, 412]) test(`a páxina ampliada deixa ler os cantos e detense no bordo a ${width} px`, async ({browser}) => {
  const context = await browser.newContext({viewport: {width, height: 860}});
  await simulate(context, []); const page = await context.newPage();
  await page.goto(site.url + resultados); await page.locator('.thumb-button').first().click();
  await expect(page).toHaveURL(/page=2/); await expect(page.locator('.facsimile img.ready')).toBeVisible();
  await page.waitForTimeout(250);
  const box = await page.locator('.viewer-viewport').boundingBox(), cx = box.x + box.width / 2, cy = box.y + box.height / 2;
  const anchor = await page.locator('.facsimile').evaluate((image, point) => {const r=image.getBoundingClientRect();return {x:(point.x-r.left)/r.width,y:(point.y-r.top)/r.height}}, {x:cx,y:cy});
  await page.mouse.dblclick(cx, cy);
  await expect.poll(() => page.locator('.facsimile').evaluate(n => n.offsetWidth)).toBeGreaterThan(box.width * 1.5);
  await expect.poll(() => page.locator('.facsimile').evaluate((image, point) => {const r=image.getBoundingClientRect();return Math.max(Math.abs(r.left+point.anchor.x*r.width-point.x),Math.abs(r.top+point.anchor.y*r.height-point.y))}, {x:cx,y:cy,anchor})).toBeLessThan(3);
  const stage = page.locator('.facsimile-stage');
  await expect(stage).toHaveClass(/zoomed/);
  const corners = await page.locator('.viewer-viewport').evaluate(area => {
    const image = area.querySelector('.facsimile'), top = document.querySelector('.viewer-top'), bottom = document.querySelector('.viewer-bottom');
    area.scrollTo(0, 0);
    const first = image.getBoundingClientRect(), viewport = area.getBoundingClientRect();
    area.scrollTo(area.scrollWidth, area.scrollHeight);
    const last = image.getBoundingClientRect();
    return {left:first.left-viewport.left, top:first.top-top.getBoundingClientRect().bottom,
      right:viewport.right-last.right, bottom:bottom.getBoundingClientRect().top-last.bottom};
  });
  expect(corners.left).toBeGreaterThanOrEqual(15);
  expect(corners.top).toBeGreaterThanOrEqual(0);
  expect(corners.right).toBeGreaterThanOrEqual(15);
  expect(corners.bottom).toBeGreaterThanOrEqual(7);
  for (let i = 0; i < 3; i++) {
    await page.mouse.move(cx + 150, cy); await page.mouse.down(); await page.mouse.move(cx - 150, cy, {steps: 8});
    expect(await stage.evaluate(n => n.style.transform)).toBe('');
    await page.mouse.up();
  }
  await expect(page).toHaveURL(/page=2/);
  expect(await stage.evaluate(n => n.style.transform)).toBe('');
  await context.close();
});
