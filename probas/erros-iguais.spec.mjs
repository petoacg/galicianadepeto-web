// 22 dec: o mesmo fallo de rede tiña tres aspectos segundo a pantalla. Agora é sempre o mesmo bloque: aviso, «Reintentar» e detalles.
import {test, expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {serve} from './servidor.mjs';
import {obra, simulate} from './galiciana.mjs';

let site;
test.beforeAll(async () => { site = await serve(fileURLToPath(new URL(process.env.GDP_SITE ?? '../', import.meta.url))); });
test.afterAll(async () => { await site?.close(); });

test('en Resultados, un fallo leva a icona, «Reintentar» e os detalles, e reintentar trae os resultados', async ({page, context}) => {
  await simulate(context, []);
  let cortada = true;
  await context.route(url => url.hostname.endsWith('.run.app'), route => cortada && route.request().method() === 'POST' ? route.abort() : route.fallback());
  await page.goto(site.url + '#screen=search&preset=' + encodeURIComponent(JSON.stringify({query: 'mestre canteiro', fullText: true})));
  const erro = page.locator('.error[role="alert"]');
  await expect(erro).toBeVisible({timeout: 25000});
  await expect(erro).toHaveClass(/remote-error/); await expect(erro.locator('p svg')).toBeVisible();
  await expect(erro.getByRole('button')).toHaveText([/Reintentar/, /Abrir Gardados/, /Copiar detalles do erro/]);
  cortada = false;
  await erro.getByRole('button', {name: 'Reintentar'}).click();
  await expect(page.locator('.hit').first()).toBeVisible(); await expect(erro).toHaveCount(0);
});

test('en Axustes, a frecha cara abaixo desprega e a lateral cambia de pantalla', async ({page, context}) => {
  await simulate(context, []); await page.goto(site.url + '#screen=about');
  const idioma = page.locator('.about-preference summary').first();
  // A frecha é un canto xirado: 45° mira abaixo e 225° arriba.
  const xiro = () => idioma.evaluate(e => { const m = new DOMMatrix(getComputedStyle(e, '::after').transform); return Math.round(Math.atan2(m.b, m.a) * 180 / Math.PI + 360) % 360; });
  await expect.poll(xiro).toBe(45); await idioma.click(); await expect.poll(xiro).toBe(225);
});

test('nos Índices, o fallo leva o mesmo bloque dentro das marxes', async ({page, context}) => {
  await simulate(context, []);
  await context.route(url => url.hostname.endsWith('.run.app'), route => route.request().method() === 'POST' ? route.abort() : route.fallback());
  await page.goto(site.url + '#screen=data&mode=indices&category=materias&q=canteiros');
  const erro = page.locator('.catalogue-data .error.remote-error');
  await expect(erro).toBeVisible({timeout: 25000}); await expect(page.locator('.catalogue-data [role="alert"]')).toHaveCount(1);
  await expect(erro.getByRole('button', {name: 'Reintentar'})).toBeVisible();
  expect((await erro.boundingBox()).x).toBeGreaterThanOrEqual(16);
});

test('no visor, a conexión só se nomea cando non a hai', async ({page, context}) => {
  await simulate(context, []);
  await context.route(url => url.hostname !== '127.0.0.1' && (/idImagen(=|%3D)7002/.test(url.search) || /^\/(media|image)$/.test(url.pathname)), route => route.abort());
  await page.goto(site.url + `#screen=viewer&path=${obra.path}&page=2&imageId=7002&title=${encodeURIComponent(obra.title)}`);
  const erro = page.locator('.native-viewer .error');
  await expect(erro).toBeVisible({timeout: 25000});
  await expect(erro).toContainText('Non se puido abrir a páxina. Téntao de novo.'); await expect(erro).not.toContainText('conexión');
});

test('no día da hemeroteca, o fallo leva o mesmo bloque, cos dous botóns á mesma altura', async ({page, context}) => {
  await simulate(context, []); await context.route(/\/dias\/[\w-]+\.json/, route => route.abort());
  await page.goto(site.url + '#screen=day&date=1925-02-03');
  const erro = page.locator('#main .error.remote-error'); await expect(erro).toHaveCount(1);
  const [reintentar, gardados] = await Promise.all(['Reintentar', 'Abrir Gardados'].map(async name => { const c = await erro.getByRole('button', {name}).boundingBox(); return c.y + c.height / 2; }));
  expect(Math.abs(reintentar - gardados)).toBeLessThanOrEqual(1);
});
