// Busca de Explorar (DESIGN.md › 6 dic 2026): el campo ocupa la fila. Desde el 13 dic (F6), «Buscar» es la lupa dentro del campo.
// Nació del fallo de la 0.6.41, cuando el botón se comía el campo de Hemeroteca.
import {test, expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {serve} from './servidor.mjs';

const root = fileURLToPath(new URL(process.env.GDP_SITE ?? '../', import.meta.url));
let site;
test.beforeAll(async () => { site = await serve(root); });
test.afterAll(async () => { await site?.close(); });

for (const width of [320, 360, 412]) for (const screen of ['hemeroteca', 'data']) {
  // Desde la crítica del 13 dic (noche, F6): el buscador común; la lupa va dentro del campo, que ocupa la fila.
  test(`${screen} a ${width} px: o campo enche a fila e a lupa vai dentro`, async ({page}) => {
    await page.setViewportSize({width, height: 760});
    await page.goto(site.url + '#screen=' + screen);
    const form = page.locator('form.catalogue-search, form.data-search').first();
    await expect(form).toBeVisible();
    const box = await form.evaluate(f => {
      const field = f.querySelector('.native-search-field').getBoundingClientRect(), go = f.querySelector('.home-search-go').getBoundingClientRect(), row = f.getBoundingClientRect();
      return {field: field.width, row: row.width, goLeft: go.left, goRight: go.right, fieldLeft: field.left, fieldRight: field.right, view: innerWidth};
    });
    expect(box.field).toBeGreaterThanOrEqual(box.row - 1);
    expect(box.goLeft).toBeGreaterThan(box.fieldLeft);
    expect(box.goRight).toBeLessThanOrEqual(box.fieldRight);
    expect(box.fieldRight).toBeLessThanOrEqual(box.view - 16);
  });
}
