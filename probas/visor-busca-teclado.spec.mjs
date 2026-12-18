// Pedro, 15 dic (vídeo): ao baixar o teclado, o campo «Buscar nesta páxina» quedaba aberto, tapaba o alto da páxina e
// agochaba a cápsula, e nada o pechaba. Agora a busca vive mentres se escribe: péchase ao irse o teclado, e o teclado
// só tapa a páxina, que nin mingua nin salta.
import {test, expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {serve} from './servidor.mjs';
import {simulate} from './galiciana.mjs';

const root = fileURLToPath(new URL(process.env.GDP_SITE ?? '../', import.meta.url));
let site;
test.beforeAll(async () => { site = await serve(root); });
test.afterAll(async () => { await site?.close(); });
const resultados = '#screen=search&preset=' + encodeURIComponent(JSON.stringify({query: 'mestre canteiro', fullText: true}));
const alto = 860, teclado = 340;

async function abrir(browser) {
  const context = await browser.newContext({viewport: {width: 412, height: alto}, isMobile: true, hasTouch: true});
  await simulate(context, []); const page = await context.newPage();
  await page.goto(site.url + resultados); await page.locator('.thumb-button').first().click();
  await expect(page.locator('.facsimile img.ready')).toBeVisible();
  await expect(page.locator('.viewer-footer')).toBeVisible();
  return {context, page};
}
const caixa = page => page.locator('.facsimile').evaluate(n => { const r = n.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.width)]; });

test('ao baixar o teclado a busca péchase e volve a cápsula', async ({browser}) => {
  const {context, page} = await abrir(browser);
  try {
    await page.locator('.match-query').click();
    await expect(page.locator('.viewer-search input')).toBeFocused();
    await expect(page.locator('.viewer-footer')).toHaveCount(0);
    await page.setViewportSize({width: 412, height: alto - teclado}); await page.waitForTimeout(150);
    await expect(page.locator('.viewer-search')).toBeVisible();
    await page.setViewportSize({width: 412, height: alto});
    await expect(page.locator('.viewer-search')).toHaveCount(0);
    await expect(page.locator('.viewer-footer')).toBeVisible();
    await expect(page.locator('.match-query')).toContainText('mestre canteiro');
  } finally { await context.close(); }
});

test('co × e o teclado abaixo, o visor queda limpo e coa cápsula', async ({browser}) => {
  const {context, page} = await abrir(browser);
  try {
    await page.locator('.match-query').click();
    await page.setViewportSize({width: 412, height: alto - teclado}); await page.waitForTimeout(150);
    await page.getByRole('button', {name: 'Quitar a busca e as coincidencias'}).click();
    await expect(page.locator('.viewer-search input')).toHaveValue('');
    await page.setViewportSize({width: 412, height: alto});
    await expect(page.locator('.viewer-search')).toHaveCount(0);
    await expect(page.locator('.match-query')).toHaveCount(0);
    await expect(page.locator('.viewer-footer')).toBeVisible();
  } finally { await context.close(); }
});

test('o teclado só tapa a páxina: nin mingua nin se move', async ({browser}) => {
  const {context, page} = await abrir(browser);
  try {
    await page.getByRole('button', {name: 'Buscar na páxina'}).click();
    await expect(page.locator('.viewer-search input')).toBeFocused();
    const antes = await caixa(page);
    await page.setViewportSize({width: 412, height: alto - teclado}); await page.waitForTimeout(200);
    expect(await caixa(page)).toEqual(antes);
    await page.setViewportSize({width: 412, height: alto}); await page.waitForTimeout(200);
    expect(await caixa(page)).toEqual(antes);
  } finally { await context.close(); }
});

test('sen teclado (escritorio), a busca segue aberta ata Buscar ou Esc', async ({browser}) => {
  const context = await browser.newContext({viewport: {width: 1280, height: 860}});
  await simulate(context, []); const page = await context.newPage();
  try {
    await page.goto(site.url + resultados); await page.locator('.thumb-button').first().click();
    await page.locator('.match-query').click();
    await page.locator('.viewer-search input').blur(); await page.waitForTimeout(300);
    await expect(page.locator('.viewer-search')).toBeVisible();
    await page.locator('.viewer-search input').focus(); await page.keyboard.press('Escape');
    await expect(page.locator('.viewer-search')).toHaveCount(0);
  } finally { await context.close(); }
});
