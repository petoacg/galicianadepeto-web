// Al tocar, la pantalla que se va empieza a moverse en ese mismo fotograma, mientras se construye la siguiente
// (en un teléfono lento, montar la siguiente congelaba la anterior antes de empezar a moverse).
import {test, expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {serve} from './servidor.mjs';
import {simulate} from './galiciana.mjs';

const root = fileURLToPath(new URL(process.env.GDP_SITE ?? '../', import.meta.url));
let site;
test.beforeAll(async () => { site = await serve(root); });
test.afterAll(async () => { await site?.close(); });
test.use({serviceWorkers: 'block', viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, contextOptions: {reducedMotion: 'no-preference'}});

async function inicio(context, page) {
  await context.addInitScript(() => { const o = matchMedia.bind(window); window.matchMedia = q => /display-mode:\s*standalone/.test(q) ? o('all') : o(q); });
  await simulate(context, []);
  await page.goto(site.url);
  await page.locator('.native-home').waitFor();
  // Cada animación de la pantalla, y si Inicio seguía ahí cuando empezó.
  await page.evaluate(() => {
    window.__main = [];
    const animate = Element.prototype.animate;
    Element.prototype.animate = function(frames, options) {
      if (this.id === 'main') window.__main.push({inicio: !!this.querySelector('.native-home'), opacidade: frames.map(f => f.opacity ?? null)});
      return animate.call(this, frames, options);
    };
  });
}

test('ao tocar Axustes, Inicio xa se está fundindo antes de que chegue a pantalla nova', async ({context, page}) => {
  await inicio(context, page);
  await page.getByRole('button', {name: 'Axustes'}).first().tap();
  await expect(page.locator('.native-home')).toHaveCount(0);
  const [primeira, ...resto] = await page.evaluate(() => window.__main);
  // Lo primero que se mueve es Inicio, que se funde antes de que exista la pantalla nueva; la llegada no empieza más clara.
  expect(primeira).toEqual({inicio: true, opacidade: [1, .25]});
  expect(resto.find(a => a.opacidade[0] !== null)).toMatchObject({inicio: false});
  expect(resto.find(a => a.opacidade[0] !== null).opacidade[0]).toBeLessThanOrEqual(.32);
  await expect(page.locator('#main')).not.toHaveCSS('pointer-events', 'none');
  // Atrás: un solo paso, aunque se tocase dúas veces mentres marchaba.
  await page.goBack();
  await expect(page.locator('.native-home')).toBeVisible();
});

test('dous toques seguidos nunha pestana só abren un paso', async ({context, page}) => {
  await inicio(context, page);
  const pasos = await page.evaluate(() => history.length);
  const explorar = page.locator('.bottom-nav').getByRole('button', {name: /Explorar/});
  await explorar.tap();
  await explorar.tap({force: true}).catch(() => {});
  await expect(page.locator('.native-home')).toHaveCount(0);
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => history.length)).toBeLessThanOrEqual(pasos + 1);
  await expect(page.locator('#main')).toHaveCSS('opacity', '1');
});

test('con movemento reducido a pantalla cambia no mesmo toque, sen fundido previo', async ({browser}) => {
  const context = await browser.newContext({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, reducedMotion: 'reduce', serviceWorkers: 'block'});
  const page = await context.newPage();
  await inicio(context, page);
  await page.getByRole('button', {name: 'Axustes'}).first().tap();
  await expect(page.locator('.native-home')).toHaveCount(0);
  const animacions = await page.evaluate(() => window.__main);
  expect(animacions.length).toBeGreaterThan(0);
  expect(animacions.every(a => !a.inicio)).toBe(true);
  await context.close();
});

