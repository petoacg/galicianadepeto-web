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
  test('Inicio abre coas recomendacións co fragmento, e o visor leva á zona coas observacións', async ({app}) => {
    const {page} = app;
    await page.goto(app.site.url);
    const section = page.getByRole('region', {name: 'Recomendacións da casa'});
    await expect(section).toBeVisible();
    await expect(section).toContainText('O admin ensínache, ilusionado, a última parvada que atopou e insiste en que a vexas.');
    await expect(section).toContainText('Mirade o que fai o canteiro.');
    // First of Inicio's sections after the search.
    expect(await page.evaluate(() => document.querySelector('.native-home-search')?.nextElementSibling?.className)).toBe('house-recs');
    // The card shows the marked fragment, framed from the page itself, filling its 4:3 window.
    await expect(section.locator('img.house-rec-frame.framed')).toBeVisible();
    const frame = await section.locator('.house-rec-image').first().evaluate(box => {const b = box.getBoundingClientRect(), i = box.querySelector('img').getBoundingClientRect(); return {wide: i.width / b.width, covers: i.left <= b.left + .5 && i.right >= b.right - .5 && i.top <= b.top + .5 && i.bottom >= b.bottom - .5};});
    expect(frame.wide).toBeGreaterThan(2);
    expect(frame.covers).toBe(true);
    // The viewer's amber corners round the zone, inside the card's window.
    const corners = await section.locator('.house-rec-zone').first().evaluate(z => {const b = z.parentElement.getBoundingClientRect(), r = z.getBoundingClientRect(); return {inside: r.left >= b.left - .5 && r.right <= b.right + .5 && r.top >= b.top - .5 && r.bottom <= b.bottom + .5, wide: r.width / b.width};});
    expect(corners.inside).toBe(true);
    expect(corners.wide).toBeGreaterThan(.4);
    await section.getByRole('button').first().click();
    const card = page.getByRole('note', {name: 'Observacións do admin'});
    await expect(card).toContainText('Observacións:');
    await expect(card).not.toContainText('Recomendación da casa');
    await expect(card).toContainText('Aquí, o mestre canteiro.');
    await expect(card).toContainText('1 de 2');
    await expect(page.locator('.zone-marks .zone')).toHaveCount(2);
    // The first zoom is closer than the whole page, and the zone sits above the card.
    await expect.poll(() => page.evaluate(() => document.querySelector('.facsimile').getBoundingClientRect().width / document.querySelector('.viewer-viewport').clientWidth)).toBeGreaterThan(1.3);
    // No line and no point: the marks and the zoom say where to look.
    await expect(page.locator('.guide-line, .zone-point, .guide-dot')).toHaveCount(0);
    await page.waitForFunction(() => !document.querySelector('.facsimile').getAnimations({subtree: true}).length);
    const geometry = await page.evaluate(() => {const card = document.querySelector('.guide-card').getBoundingClientRect(), f = document.querySelector('.facsimile img').getBoundingClientRect();
      return {cardTop: card.top, zoneBottom: f.top + .25 * f.height, zoneTop: f.top + .2 * f.height};});
    expect(geometry.zoneBottom).toBeLessThan(geometry.cardTop);
    expect(geometry.zoneTop).toBeGreaterThan(0);
    await card.getByRole('button', {name: 'Seguinte fragmento'}).click();
    await expect(card).toContainText('E aquí, a ponte.');
    await card.getByRole('button', {name: 'Pechar as observacións'}).click();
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
  await page.getByLabel('Comentario da zona 1').fill('Velaquí a parvada.');
  await page.getByRole('button', {name: 'Gardar', exact: true}).click();
  await expect(page.getByText('Zonas gardadas. Publícanse desde Axustes.')).toBeVisible();
  await page.goto(app.site.url + '#screen=about');
  const admin = page.getByRole('region', {name: 'Admin · Recomendacións da casa'});
  await expect(admin.locator('.admin-reco')).toHaveCount(1);
  await expect(admin).toContainText('Sen nota · 1 zona');
  await expect(admin.locator('img.house-rec-frame.framed')).toBeVisible();
  // A second page in the folder comes first (the newest saved); the arrows put it second.
  await page.goto(app.site.url + `#screen=viewer&path=${obra.path}&page=3&title=${encodeURIComponent(obra.title)}`);
  await expect(page.locator('.facsimile img.ready')).toBeVisible();
  await page.getByRole('button', {name: 'Accións desta páxina'}).click();
  await page.getByRole('button', {name: /Sinalar para Recomendacións/}).click();
  await page.getByRole('checkbox', {name: 'Toda a publicación'}).check();
  await page.getByRole('button', {name: 'Gardar', exact: true}).click();
  await expect(page.getByText('Zonas gardadas. Publícanse desde Axustes.')).toBeVisible();
  await page.goto(app.site.url + '#screen=about');
  await expect(admin.locator('.admin-reco')).toHaveCount(2);
  await expect(admin.locator('.admin-reco').first()).toContainText('Toda a publicación');
  await expect(admin.locator('.admin-reco').first()).toContainText('1 · ');
  await admin.getByRole('button', {name: 'Mover despois (agora no posto 1)'}).click();
  await expect(admin.locator('.admin-reco').first()).toContainText('1 zona');
  await expect(admin.getByRole('button', {name: 'Mover despois (agora no posto 2)'})).toBeDisabled();
  await expect(admin.getByRole('button', {name: 'Mover antes (agora no posto 2)'})).toBeFocused();
  await page.reload();
  await expect(admin.locator('.admin-reco').first()).toContainText('1 zona');
  await admin.getByRole('button', {name: 'Publicar'}).click();
  await expect(admin).toContainText('Publicado. Xa o ve todo o mundo en Inicio.');
  expect(app.log).toContain('publicar:clave-de-proba');
  const [item, second] = app.options.recos.items;
  expect(item.zones).toHaveLength(1);
  expect(item.zones[0].text).toBe('Velaquí a parvada.');
  expect(item.crop).toBeUndefined();
  expect(second.position).toBe(3);
  expect(second.whole).toBe(true);
  await page.goto(app.site.url);
  await expect(page.getByRole('region', {name: 'Recomendacións da casa'})).toBeVisible();
});
