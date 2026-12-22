import {test, expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {serve} from './servidor.mjs';
import {simulate} from './galiciana.mjs';

const root = fileURLToPath(new URL(process.env.GDP_SITE ?? '../', import.meta.url));
let site;
test.beforeAll(async () => { site = await serve(root); });
test.afterAll(async () => { await site?.close(); });
test.use({serviceWorkers: 'block'});

const busca = '#screen=search&preset=' + encodeURIComponent(JSON.stringify({query: 'canteiro', fullText: true}));
// Trinta obras cunha páxina de número impreso cada unha: a imaxe só a sabe o índice da obra.
const obras = Array.from({length: 30}, (_, i) => String(910001 + i));
const resultados = () => `<html><body><div class="navegacion_resultados">1 al 30 de 30</div><div class="nav_registros">${obras.map((path, i) =>
  `<div class="nav_registro"><span class="titulo">Obra de proba ${i + 1}</span><div class="unidad_textual"><a href="grupo.do?path=${path}&amp;idImagen=7003" data-analytics-recordtitle="Obra de proba ${i + 1}">Página 9</a><ul class="texto_ocurrencias"><li>o canteiro da obra ${i + 1}</li></ul></div></div>`).join('')}</div></body></html>`;

test('unha busca só pide os índices do que se ve e do seguinte; ao baixar, os demais', async ({context, page}) => {
  const pedidos = [];
  await simulate(context, [], undefined, {resultados});
  await context.route(/\.run\.app/, route => {
    const {name, args} = JSON.parse(route.request().postData() || '{}');
    if (name === 'recursoReferencia' && args[0] === 'mets') pedidos.push(args[1]);
    return route.fallback();
  });
  await page.goto(site.url + busca);
  await expect(page.locator('.hit')).toHaveCount(30);
  await expect.poll(() => pedidos.length).toBeGreaterThan(3);
  await page.waitForTimeout(1000);
  const primeiro = [...pedidos];
  expect(primeiro.length).toBeLessThanOrEqual(16);
  expect(primeiro).toEqual(obras.slice(0, primeiro.length));
  await page.locator('.hit').last().scrollIntoViewIfNeeded();
  await expect.poll(() => pedidos).toContain(obras.at(-1));
});
