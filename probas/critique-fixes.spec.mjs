import {test, expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {serve} from './servidor.mjs';
import {simulate} from './galiciana.mjs';

const root = fileURLToPath(new URL(process.env.GDP_SITE ?? '../', import.meta.url));
let site;
test.beforeAll(async () => {site = await serve(root);});
test.afterAll(async () => {await site?.close();});
const results = '<html><body><div class="navegacion_resultados">1 al 1 de 1</div><div class="nav_registros"><div class="nav_registro"><span class="titulo">El Pueblo Gallego</span><div class="unidad_textual"><a href="grupo.do?path=900001&amp;posicion=2&amp;idImagen=7002">Páxina 2</a><ul class="texto_ocurrencias"><li>O primeiro canteiro</li><li>Outro canteiro na páxina</li></ul></div></div></div></body></html>';
const route = '#screen=search&preset=' + encodeURIComponent(JSON.stringify({query: 'canteiro'}));

test('Resultados amosa un extracto por defecto e conserva o resto despregable', async ({page, context}) => {
  await simulate(context, [], () => 0, {resultados: () => results});
  await page.goto(site.url + route);
  const snippets = page.locator('.hit').first().locator('.snippet');
  await expect(snippets).toHaveCount(1);
  await page.locator('.hit').first().getByRole('button', {name: /Ver 1 máis/}).click();
  await expect(snippets).toHaveCount(2);
});

test('Filtros explica a busca en curso e recolle os temas sen perder opcións', async ({page, context}) => {
  await simulate(context, [], () => 9000, {resultados: () => results});
  await page.goto(site.url + route);
  await page.getByRole('button', {name: 'Filtros'}).click();
  await expect(page.getByRole('button', {name: 'Buscar de novo'})).toBeEnabled();
  await expect(page.locator('.search-form-footer [role="status"]')).toContainText('A busca anterior segue en marcha');
  const toggle = page.getByRole('button', {name: 'Tema orientativo'});
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('.search-theme-chips button')).toHaveCount(8);
});

test('o carrusel indica e anuncia a posición tras un desprazamento', async ({page, context}) => {
  const items = [2,3,4].map(position => ({path:'900001', position, imageId:String(7000+position), title:'El Pueblo Gallego', note:`Páxina ${position}`, zones:[]}));
  await simulate(context, [], () => 0, {recos:{items,publicado:1}});
  await page.goto(site.url);
  const row = page.locator('.house-recs-row'), position = page.locator('.house-recs-position');
  await expect(row.locator('.house-rec')).toHaveCount(3);
  await expect(position).toHaveText('1/3');
  await expect(row.locator('.house-rec').last()).toContainText('Recomendación 3 de 3');
  await row.evaluate(el => {el.scrollLeft = el.scrollWidth - el.clientWidth;});
  await expect(position).toHaveText('3/3');
});
