import {test, expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {serve} from './servidor.mjs';
import {simulate} from './galiciana.mjs';

test('Atrás conserva a colección, a ficha e a posición sen volver pedilas', async ({page, context}) => {
  const site = await serve(fileURLToPath(new URL(process.env.GDP_SITE ?? '../', import.meta.url)));
  const calls = [];
  const cards = Array.from({length: 18}, (_, i) => {const title = i === 12 ? 'Cartografíadescriptivadelaprovinciahistorica da Coruña e os seus territorios' : `Obra de proba ${i}`;return `<div class="nav_registro"><!-- Id: ${900100 + i} --><div class="titulo"><a href="x" title="${title}">${title}</a></div><a href="grupo.do?path=${900200 + i}">Copia</a></div>`}).join('');
  await simulate(context, calls, () => 0, {ficha: `<html><body><div class="navegacion_resultados">1 al 18 de 18</div><div class="nav_registros">${cards}</div></body></html>`});
  try {
    await page.setViewportSize({width: 320, height: 700});
    await page.goto(site.url + '#screen=collections&code=MONOGRAFIA&title=Libros');
    await expect(page.locator('.collection-work')).toHaveCount(18);
    await page.locator('.collection-work').nth(12).click();
    await expect(page.locator('.catalogue-page.catalogue-record')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    expect(await page.locator('.catalogue-page.catalogue-record>.page-title h1').evaluate(el => getComputedStyle(el).paddingRight)).toBe('12px');
    await page.locator('.catalogue-page.catalogue-record .button').first().click();
    await expect(page.locator('.native-viewer')).toBeVisible();
    const callsBefore = calls.filter(x => x.startsWith('catalogoReferencia')).length;
    await page.locator('.viewer-back').click();
    await expect(page.locator('.catalogue-page.catalogue-record')).toBeVisible();
    await expect(page.locator('.catalogue-page.catalogue-record .list-skeleton')).toHaveCount(0);
    await page.locator('.catalogue-page.catalogue-record').evaluate(() => window.scrollTo(0, 0));
    await page.locator('.catalogue-page>.page-title .icon-button').click();
    await expect(page.locator('.collection-work')).toHaveCount(18);
    await expect(page.locator('.list-skeleton')).toHaveCount(0);
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(300);
    expect(calls.filter(x => x.startsWith('catalogoReferencia')).length).toBe(callsBefore);
  } finally { await site.close(); }
});
