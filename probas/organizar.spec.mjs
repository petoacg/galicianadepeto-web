// Pedro, 14 dic: o × da busca do visor quita busca e marcas; «Organizar» une nota e cartafoles; a cápsula non se move; o recorte non toca os bordos.
import {test, expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {serve} from './servidor.mjs';
import {simulate} from './galiciana.mjs';

const root = fileURLToPath(new URL(process.env.GDP_SITE ?? '../', import.meta.url));
let site;
test.beforeAll(async () => { site = await serve(root); });
test.afterAll(async () => { await site?.close(); });
const resultados = '#screen=search&preset=' + encodeURIComponent(JSON.stringify({query: 'mestre canteiro', fullText: true}));

async function abrir(browser) {
  const context = await browser.newContext({viewport: {width: 412, height: 860}, isMobile: true, hasTouch: true});
  await simulate(context, []); const page = await context.newPage();
  await page.goto(site.url + resultados); await page.locator('.thumb-button').first().click();
  await expect(page.locator('.native-viewer')).toBeVisible();
  return {context, page};
}

test('o × da busca do visor quita busca e marcas dunha vez', async ({browser}) => {
  const {context, page} = await abrir(browser);
  await expect(page.getByText(/Quitar busca e marcas/)).toHaveCount(0);
  await page.locator('.match-query').click();
  await page.locator('.viewer-query-field .icon-button').click();
  await expect(page.locator('.viewer-query-field input')).toHaveValue('');
  await page.keyboard.press('Escape');
  await expect(page.locator('.match-query')).toHaveCount(0);
  await expect(page.getByRole('button', {name: /^Buscar/}).first()).toBeVisible();
  await context.close();
});

test('a cápsula do visor garda as frechas dentro', async ({browser}) => {
  const {context, page} = await abrir(browser);
  await page.waitForTimeout(800);
  const caps = await page.locator('.viewer-bottom').boundingBox();
  for (const b of await page.locator('.viewer-footer > button').all()) {
    const r = await b.boundingBox();
    expect(r.x).toBeGreaterThanOrEqual(caps.x - 0.5);
    expect(r.x + r.width).toBeLessThanOrEqual(caps.x + caps.width + 0.5);
    expect(r.width).toBeGreaterThanOrEqual(44);
  }
  await context.close();
});

test('«Organizar» trae a nota e pechase con «Feito»', async ({browser}) => {
  const {context, page} = await abrir(browser);
  await page.getByRole('button', {name: /^Gardar páxina/}).first().click();
  await page.getByRole('button', {name: 'Organizar', exact: true}).click();
  const sheet = page.locator('.m3-sheet.fixed');
  await expect(sheet).toBeVisible();
  const alto = (await sheet.boundingBox()).height;
  await page.locator('.shelf-note').click();
  await page.locator('#reference-note').fill('Asemblea de canteiros en Vigo');
  await page.locator('.note-save').click();
  await expect(page.locator('.shelf-note.filled')).toContainText('Asemblea de canteiros');
  expect((await sheet.boundingBox()).height).toBeCloseTo(alto, 0);
  await page.locator('.shelf-done').click();
  await expect(sheet).toHaveCount(0);
  await context.close();
});

test('o marco do recorte nace lonxe dos bordos de xestos', async ({browser}) => {
  const {context, page} = await abrir(browser);
  await page.getByRole('button', {name: 'Accións desta páxina'}).click();
  await page.getByRole('button', {name: /Recortar fragmento/}).click();
  await page.waitForTimeout(600);
  const r = await page.locator('.crop-frame').boundingBox();
  expect(r.x).toBeGreaterThanOrEqual(24);
  expect(412 - (r.x + r.width)).toBeGreaterThanOrEqual(24);
  await context.close();
});

test('o recorte ampliado deixa mover o papel con dous dedos e estender o marco no bordo', async ({browser}) => {
  const {context, page} = await abrir(browser);
  await page.getByRole('button', {name: 'Accións desta páxina'}).click();
  await page.getByRole('button', {name: /Recortar fragmento/}).click();
  const view = page.locator('.viewer-viewport');
  await expect(page.locator('.crop-frame')).toBeVisible();
  // Reduce the initial selection so its right handle remains reachable after zoom.
  const east = await page.locator('.crop-handle.e').boundingBox();
  await page.mouse.move(east.x + east.width / 2, east.y + east.height / 2);
  await page.mouse.down();
  await page.mouse.move(165, east.y + east.height / 2, {steps: 8});
  await page.mouse.up();
  await page.mouse.dblclick(15, 400);
  await expect(page.locator('.facsimile-stage')).toHaveClass(/zoomed/);
  await expect.poll(() => view.evaluate(n => n.scrollHeight - n.clientHeight)).toBeGreaterThan(100);
  await expect.poll(() => view.evaluate(n => n.scrollWidth - n.clientWidth)).toBeGreaterThan(100);

  const selection = () => page.locator('.crop-frame').evaluate(n => {
    const image=document.querySelector('.facsimile img').getBoundingClientRect(),frame=n.getBoundingClientRect();
    return frame.width/image.width;
  });
  const initialWidth = await selection(), beforeEdge = await view.evaluate(n => n.scrollLeft);
  const handle = await page.locator('.crop-handle.e').boundingBox();
  await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
  await page.mouse.down();
  await page.mouse.move(405, handle.y + handle.height / 2, {steps: 8});
  await page.waitForTimeout(450);
  await page.mouse.up();
  await expect.poll(() => view.evaluate(n => n.scrollLeft)).toBeGreaterThan(beforeEdge + 15);
  expect(await selection()).toBeGreaterThan(initialWidth + .02);

  const cdp = await context.newCDPSession(page);
  const touch = (type, points) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: points.map(([id,x,y]) => ({id,x,y}))});
  const before = await view.evaluate(n => ({x:n.scrollLeft,y:n.scrollTop}));
  await touch('touchStart', [[1,165,450],[2,245,450]]);
  for (let step=1;step<=5;step++) await touch('touchMove', [[1,165-step*14,450-step*12],[2,245-step*14,450-step*12]]);
  await touch('touchEnd', []);
  await expect.poll(() => view.evaluate(n => n.scrollLeft)).toBeGreaterThan(before.x + 30);
  await expect.poll(() => view.evaluate(n => n.scrollTop)).toBeGreaterThan(before.y + 20);
  await expect(page.locator('.crop-frame')).toBeVisible();
  await context.close();
});
