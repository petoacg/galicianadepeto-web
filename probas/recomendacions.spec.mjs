// «Recomendacións da casa»: Inicio, el visor con la guía, y lo que hace el admin (Sinalar y Publicar).
import {test as base, expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {serve} from './servidor.mjs';
import {obra, simulate} from './galiciana.mjs';
const root = fileURLToPath(new URL(process.env.GDP_SITE ?? '../', import.meta.url));

const publicada = {publicado: 1, items: [{path: obra.path, position: 2, imageId: '7002', title: obra.title, note: 'Mirade o que fai o canteiro.',
  zones: [{x: .2, y: .2, w: .3, h: .05, ax: .25, ay: .22, text: 'Aquí, o mestre canteiro.'}, {x: .5, y: .7, w: .3, h: .1, ax: .6, ay: .75, text: 'E aquí, a ponte.'}]}]};

const test = base.extend({
  options: [{}, {option: true}],
  app: async ({context, page, options}, use) => {
    const site = await serve(root), errors = [], log = [];
    page.on('pageerror', error => errors.push(String(error)));
    await page.addInitScript(() => { const d = new Date(), day = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((v, i) => String(v).padStart(i ? 2 : 4, '0')).join('-');
      try { localStorage.setItem('gdpeto-hoxe-' + day, JSON.stringify({date: day, items: []})); } catch {} });
    await page.addInitScript(() => { const original = window.matchMedia.bind(window);
      window.matchMedia = query => /display-mode:\s*standalone/.test(query) ? original('all') : original(query); });
    await simulate(context, log, () => 0, options);
    await use({page, site, log, options});
    await site.close();
    expect(errors).toEqual([]);
  },
});

test.describe('quien visita', () => {
  test.use({options: {recos: publicada}});
  test('Inicio abre coas recomendacións, e o visor leva á zona co comentario e a súa liña', async ({app}) => {
    const {page} = app;
    await page.goto(app.site.url);
    const section = page.getByRole('region', {name: 'Recomendacións da casa'});
    await expect(section).toBeVisible();
    await expect(section).toContainText('O admin ensínache, ilusionado, a última parvada que atopou e insiste en que a vexas.');
    await expect(section).toContainText('Mirade o que fai o canteiro.');
    // First of Inicio's sections after the search.
    expect(await page.evaluate(() => document.querySelector('.native-home-search')?.nextElementSibling?.className)).toBe('house-recs');
    await section.getByRole('button').first().click();
    const card = page.getByRole('note', {name: 'Comentario do admin'});
    await expect(card).toContainText('Aquí, o mestre canteiro.');
    await expect(card).toContainText('1 de 2');
    await expect(page.locator('.zone-marks .zone')).toHaveCount(2);
    // The first zoom is closer than the whole page, and the zone sits above the card.
    await expect.poll(() => page.evaluate(() => document.querySelector('.facsimile').getBoundingClientRect().width / document.querySelector('.viewer-viewport').clientWidth)).toBeGreaterThan(1.3);
    await expect(page.locator('.guide-line')).not.toHaveClass(/hidden/);
    await page.waitForFunction(() => !document.querySelector('.facsimile').getAnimations({subtree: true}).length);
    const geometry = await page.evaluate(() => {const line = document.querySelector('.guide-ink'), card = document.querySelector('.guide-card').getBoundingClientRect(), f = document.querySelector('.facsimile img').getBoundingClientRect();
      return {y1: +line.getAttribute('y1'), y2: +line.getAttribute('y2'), x2: +line.getAttribute('x2'), cardTop: card.top, pointX: f.left + .25 * f.width, pointY: f.top + .22 * f.height};});
    expect(Math.abs(geometry.y1 - geometry.cardTop)).toBeLessThan(1);
    expect(Math.abs(geometry.x2 - geometry.pointX)).toBeLessThan(2);
    expect(Math.abs(geometry.y2 - geometry.pointY)).toBeLessThan(2);
    expect(geometry.y2).toBeLessThan(geometry.cardTop);
    await card.getByRole('button', {name: 'Seguinte fragmento'}).click();
    await expect(card).toContainText('E aquí, a ponte.');
    await card.getByRole('button', {name: 'Pechar o comentario'}).click();
    await expect(card).toHaveCount(0);
    await expect(page.locator('.zone-marks')).toHaveCount(0);
  });
});

test('sen nada publicado, Inicio non garda sitio nin mostra unha caixa baleira', async ({app}) => {
  await app.page.goto(app.site.url);
  await expect(app.page.getByRole('heading', {name: 'Galiciana de Peto', level: 1})).toBeVisible();
  await expect(app.page.locator('.house-recs')).toHaveCount(0);
  await expect(app.page.getByText('Obras destacadas')).toHaveCount(0);
});

test('o admin activa o modo con sete toques, sinala unha zona e publica', async ({app}) => {
  const {page} = app;
  await page.goto(app.site.url + '#screen=about');
  const version = page.getByText('Versión web instalable 0.6.0');
  for (let i = 0; i < 7; i++) await version.click();
  const dialog = page.getByRole('dialog', {name: 'Modo admin'});
  await dialog.getByLabel('Clave de admin').fill('clave-de-proba');
  await dialog.getByRole('button', {name: 'Activar'}).click();
  await expect(page.getByRole('heading', {name: 'Admin · Recomendacións da casa'})).toBeVisible();
  await page.goto(app.site.url + `#screen=viewer&path=${obra.path}&page=2&title=${encodeURIComponent(obra.title)}`);
  await expect(page.locator('.facsimile img.ready')).toBeVisible();
  await page.getByRole('button', {name: 'Accións desta páxina'}).click();
  await page.getByRole('button', {name: /Sinalar para Recomendacións/}).click();
  const box = await page.locator('.zone-draw').boundingBox();
  await page.mouse.move(box.x + box.width * .2, box.y + box.height * .15);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * .5, box.y + box.height * .2, {steps: 5});
  await page.mouse.up();
  await expect(page.getByRole('button', {name: 'Zona 1'})).toBeVisible();
  // A tap inside the zone moves the point of its line there.
  await page.mouse.click(box.x + box.width * .45, box.y + box.height * .18);
  await page.getByLabel('Comentario da zona 1').fill('Velaquí a parvada.');
  await page.getByRole('button', {name: 'Gardar', exact: true}).click();
  await expect(page.getByText('Zonas gardadas. Publícanse desde Axustes.')).toBeVisible();
  await page.goto(app.site.url + '#screen=about');
  const admin = page.getByRole('region', {name: 'Admin · Recomendacións da casa'});
  await expect(admin.locator('.admin-reco')).toHaveCount(1);
  await expect(admin).toContainText('Sen nota · 1 zona');
  await admin.getByRole('button', {name: 'Publicar'}).click();
  await expect(admin).toContainText('Publicado. Xa o ve todo o mundo en Inicio.');
  expect(app.log).toContain('publicar:clave-de-proba');
  const [item] = app.options.recos.items;
  expect(item.zones).toHaveLength(1);
  expect(item.zones[0].text).toBe('Velaquí a parvada.');
  expect(Math.abs(item.zones[0].ax - .45)).toBeLessThan(.02);
  expect(item.crop).toMatch(/^data:image\/jpeg;base64,/);
  await page.goto(app.site.url);
  await expect(page.getByRole('region', {name: 'Recomendacións da casa'})).toBeVisible();
});
