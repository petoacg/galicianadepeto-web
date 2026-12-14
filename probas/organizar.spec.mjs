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
