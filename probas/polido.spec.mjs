// Pulido do 6 dec 2026 (DESIGN.md › «Pulido global»): o que se arranxou queda vixiado.
import {test, expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {serve} from './servidor.mjs';

const root = fileURLToPath(new URL(process.env.GDP_SITE ?? '../', import.meta.url));
let site;
test.beforeAll(async () => { site = await serve(root); });
test.afterAll(async () => { await site?.close(); });

test('Hemeroteca: mentres carga, a silueta da lista vai baixo o buscador e nada salta ao chegar', async ({page, context}) => {
  await context.route(/script\.google(usercontent)?\.com/, async route => { await new Promise(r => setTimeout(r, 2500)); await route.continue().catch(() => {}); });
  await page.setViewportSize({width: 360, height: 800});
  await page.goto(site.url + '#screen=hemeroteca');
  const skeleton = page.locator('.hemeroteca-content .list-skeleton');
  await expect(skeleton).toBeVisible();
  const [form, rows] = await Promise.all([page.locator('form.catalogue-search').boundingBox(), skeleton.boundingBox()]);
  expect(rows.y).toBeGreaterThanOrEqual(form.y + form.height + 16);
  const top = (await page.locator('.hemeroteca-content > h2').boundingBox()).y;
  await expect(skeleton).toHaveCount(0, {timeout: 30000});
  expect((await page.locator('.hemeroteca-content > h2').boundingBox()).y).toBe(top);
});

for (const language of ['gl', 'es']) test(`Resultados a 320 px (${language}): Filtros, Orde e Seleccionar caben nunha fila`, async ({page, context}) => {
  await context.addInitScript(l => localStorage.setItem('ui_language', l), language);
  await page.setViewportSize({width: 320, height: 760});
  await page.goto(site.url + '#screen=search&preset=' + encodeURIComponent(JSON.stringify({query: 'Vigo'})));
  const pick = page.locator('.result-pick');
  await expect(pick).toBeVisible({timeout: 45000});
  const box = await page.locator('.result-controls').evaluate(row => {
    const buttons = [...row.querySelectorAll('.text-button')].map(b => b.getBoundingClientRect());
    const pick = row.querySelector('.result-pick');
    return {tops: new Set(buttons.map(b => Math.round(b.top))).size, right: pick.getBoundingClientRect().right, fits: pick.scrollWidth <= pick.clientWidth, view: innerWidth};
  });
  expect(box.tops).toBe(1);
  expect(box.fits).toBe(true);
  expect(box.right).toBeLessThanOrEqual(box.view);
});
