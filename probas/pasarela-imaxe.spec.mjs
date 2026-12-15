// Auditoría da pasarela, C3 (15 dic): unha páxina que a pasarela non reenvía por grande dío ao momento, sen reintentar
// nin agardar, e o visor ofrece «Abrir en Galiciana» no canto dunha espera de máis dun minuto.
import {test, expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {serve} from './servidor.mjs';
import {simulate, obra} from './galiciana.mjs';

const root = fileURLToPath(new URL(process.env.GDP_SITE ?? '../', import.meta.url));
let site;
test.beforeAll(async () => { site = await serve(root); });
test.afterAll(async () => { await site?.close(); });

test('unha páxina grande de máis para a pasarela leva a Galiciana, sen reintentos', async ({browser}) => {
  const context = await browser.newContext({viewport: {width: 412, height: 860}}), log = [];
  await simulate(context, log);
  let pedidas = 0;
  // A carga directa falla (como cando Galiciana a bloquea) e a pasarela responde que é grande de máis.
  await context.route(/imagen_id\.do/, route => route.abort());
  await context.route(/script\.google\.com/, async route => {
    const {name, args} = JSON.parse(route.request().postData());
    if (name === 'recursoReferencia' && args[0] === 'jpeg') {
      pedidas++;
      return route.fulfill({json: {ok: true, value: {error: 'Imagen demasiado grande para la pasarela.', grande: true}}, headers: {'access-control-allow-origin': '*'}});
    }
    return route.fallback();
  });
  const page = await context.newPage();
  try {
    await page.goto(site.url + `#screen=viewer&path=${obra.path}&page=3&imageId=7003&title=${encodeURIComponent(obra.title)}`);
    const aviso = page.locator('.viewer-too-large');
    await expect(aviso).toContainText('demasiado grande');
    const ligazon = aviso.getByRole('link', {name: 'Abrir en Galiciana'});
    await expect(ligazon).toHaveAttribute('href', new RegExp(`grupo\\.do\\?path=${obra.path}&presentacion=pagina&posicion=3`));
    await expect(ligazon).toHaveAttribute('target', '_blank');
    await expect(page.locator('.viewer-progress')).toHaveCount(0);
    await page.waitForTimeout(1200);
    expect(pedidas).toBe(1);
    await expect(page.getByRole('button', {name: 'Reintentar'})).toHaveCount(0);
  } finally { await context.close(); }
});
