// Mac, 22 dic: Galiciana ás veces non entrega unha miniatura, ou o navegador a bloquea (ORB).
// Nunca se ve unha imaxe rota: queda o oco previsto (portada debuxada, símbolo ou fondo).
import {test, expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {serve} from './servidor.mjs';
import {simulate} from './galiciana.mjs';

const root = fileURLToPath(new URL(process.env.GDP_SITE ?? '../', import.meta.url));
let site;
test.beforeAll(async () => { site = await serve(root); });
test.afterAll(async () => { await site?.close(); });
test.use({serviceWorkers: 'block', viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true});

const rotas = page => page.evaluate(() => [...document.querySelectorAll('img')]
  .filter(i => i.complete && !i.naturalWidth && i.getBoundingClientRect().width > 0 && getComputedStyle(i).visibility !== 'hidden' && +getComputedStyle(i).opacity > 0)
  .map(i => `${i.className}|${i.parentElement?.className}`));

test('sen miniaturas de Galiciana non queda ningunha imaxe rota á vista', async ({context, page}) => {
  await simulate(context, []);
  await context.route(url => /object-miniature/.test(url.pathname), route => route.abort('blockedbyclient'));
  for (const hash of ['', '#screen=explore', '#screen=collections', '#screen=search&preset=' + encodeURIComponent(JSON.stringify({query: 'mestre canteiro', fullText: true}))]) {
    await page.goto(site.url + hash);
    await expect(page.locator('#main')).not.toBeEmpty();
    await page.waitForTimeout(1500);
    expect(await rotas(page), hash || 'Inicio').toEqual([]);
  }
  await page.locator('.thumb-button').first().click();
  await expect(page.locator('.facsimile img.ready')).toBeVisible();
  expect(await rotas(page), 'visor').toEqual([]);
});
