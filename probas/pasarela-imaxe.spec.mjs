// Unha páxina demasiado grande para a pasarela inténtase en tamaños menores ata poder vela no visor.
import {test, expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {serve} from './servidor.mjs';
import {simulate, obra, paxinaJpeg} from './galiciana.mjs';

const root = fileURLToPath(new URL(process.env.GDP_SITE ?? '../', import.meta.url));
let site;
test.beforeAll(async () => { site = await serve(root); });
test.afterAll(async () => { await site?.close(); });

test('unha páxina grande de máis para a pasarela abre no visor cun tamaño menor', async ({browser}) => {
  const context = await browser.newContext({viewport: {width: 412, height: 860}}), log = [];
  await simulate(context, log);
  const anchos = [];
  // A carga directa falla (como cando Galiciana a bloquea); os dous primeiros tamaños exceden o límite.
  await context.route(/imagen_id\.do/, route => route.abort());
  await context.route(/script\.google\.com/, async route => {
    const {name, args} = JSON.parse(route.request().postData());
    if (name === 'recursoReferencia' && args[0] === 'jpeg') {
      const imageId = String(args[3]), width = Number(args[4]);
      if (imageId === '7003') anchos.push(width);
      const tooLarge = imageId === '7003' && width > 1200;
      const value = tooLarge ? {error: 'Imagen demasiado grande para la pasarela.', grande: true} : {jpeg: paxinaJpeg};
      return route.fulfill({json: {ok: true, value}, headers: {'access-control-allow-origin': '*'}});
    }
    return route.fallback();
  });
  const page = await context.newPage();
  try {
    await page.goto(site.url + `#screen=viewer&path=${obra.path}&page=3&imageId=7003&title=${encodeURIComponent(obra.title)}`);
    await expect(page.locator('.facsimile img.ready')).toBeVisible();
    await expect(page.locator('.viewer-too-large')).toHaveCount(0);
    await expect(page.locator('.viewer-progress')).toHaveCount(0);
    expect(anchos).toEqual([2400, 1600, 1200]);
  } finally { await context.close(); }
});
