// Busca de Explorar (DESIGN.md › 6 dic 2026): el campo ocupa la fila y «Buscar» sólo su texto, a la misma altura.
// Nació del fallo de la 0.6.41, cuando el botón se comía el campo de Hemeroteca.
import {test, expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {serve} from './servidor.mjs';

const root = fileURLToPath(new URL(process.env.GDP_SITE ?? '../', import.meta.url));
let site;
test.beforeAll(async () => { site = await serve(root); });
test.afterAll(async () => { await site?.close(); });

for (const width of [320, 360, 412]) for (const screen of ['hemeroteca', 'data']) {
  test(`${screen} a ${width} px: o campo enche a fila e «Buscar» non a come`, async ({page}) => {
    await page.setViewportSize({width, height: 760});
    await page.goto(site.url + '#screen=' + screen);
    const form = page.locator('form.catalogue-search, form.data-search').first();
    await expect(form).toBeVisible();
    const box = await form.evaluate(f => {
      const [field, button] = [...f.children].map(c => c.getBoundingClientRect());
      return {field: field.width, button: button.width, buttonRight: button.right, fieldH: field.height, buttonH: button.height, view: innerWidth};
    });
    expect(box.field).toBeGreaterThan(box.button);
    expect(box.button).toBeLessThan(140);
    expect(box.buttonRight).toBeLessThanOrEqual(box.view - 16);
    expect(Math.abs(box.fieldH - box.buttonH)).toBeLessThanOrEqual(1);
  });
}
