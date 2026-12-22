// Galiciana pode devolver o mesmo orixinal aínda que se lle pida un ancho menor.
import {test, expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {serve} from './servidor.mjs';
import {simulate, obra} from './galiciana.mjs';

const root = fileURLToPath(new URL(process.env.GDP_SITE ?? '../', import.meta.url));
let site;
test.beforeAll(async () => { site = await serve(root); });
test.afterAll(async () => { await site?.close(); });

test('unha páxina grande abre no visor aínda que Galiciana ignore o ancho', async ({browser}) => {
  const context = await browser.newContext({viewport: {width: 412, height: 860}}), log = [];
  await simulate(context, log);
  const imaxes = [];
  // A carga directa falla (como cando Galiciana a bloquea); todos os anchos exceden o límite.
  // Só a de Galiciana: a pasarela de Cloud Run tamén leva «imagen_id.do» no seu parámetro url.
  await context.route(u => u.hostname === 'biblioteca.galiciana.gal' && u.pathname.endsWith('imagen_id.do'), route => route.abort());
  await context.route(/script\.google\.com|\.run\.app/, async route => {
    const req = route.request(), url = new URL(req.url());
    if (req.method() === 'GET') {
      if (url.pathname === '/media') { imaxes.push(url.searchParams.get('url')); return route.fallback(); }
      if (url.pathname === '/image') {
        imaxes.push(url.searchParams.get('ancho'));
        return route.fulfill({status: 413, json: {ok: false, error: 'Imagen demasiado grande para la pasarela.'}, headers: {'access-control-allow-origin': '*'}});
      }
      return route.fallback();
    }
    const {name, args} = JSON.parse(req.postData());
    if (name === 'imagenReferencia') imaxes.push(args[0]);
    if (name === 'recursoReferencia' && args[0] === 'jpeg') {
      imaxes.push(args[4]);
      const value = {error: 'Imagen demasiado grande para la pasarela.', grande: true};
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
    await expect(page.locator('.facsimile img.ready')).toHaveJSProperty('naturalWidth', 100);
    expect(imaxes).toEqual(['https://biblioteca.galiciana.gal/es/catalogo_imagenes/imagen_id.do?idImagen=7003&formato=jpg&ancho=7000']);
  } finally { await context.close(); }
});
