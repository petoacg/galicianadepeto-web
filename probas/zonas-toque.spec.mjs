// 22 dic (auditorías): zonas de toque de 44 px sen mudar o que se ve, foco ao cancelar un cartafol novo e frase cando falla «Ver ese día».
import {test, expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {serve} from './servidor.mjs';
import {simulate} from './galiciana.mjs';

const root = fileURLToPath(new URL(process.env.GDP_SITE ?? '../', import.meta.url));
let site;
test.beforeAll(async () => { site = await serve(root); });
test.afterAll(async () => { await site?.close(); });
test.use({viewport: {width: 320, height: 720}});

const R = '#screen=search&preset=' + encodeURIComponent(JSON.stringify({query: 'mestre canteiro', fullText: true}));
/** Píxeles que responden ao dedo ao longo do eixe, medidos desde o centro do control. */
const alcance = (control, eixe) => control.evaluate((el, eixe) => {
  const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  let n = 0;
  for (let d = -40; d < 40; d++) if (el.contains(document.elementFromPoint(x + (eixe === 'x' ? d + .5 : 0), y + (eixe === 'y' ? d + .5 : 0)))) n++;
  return n;
}, eixe);

test('os controis baixos das auditorías responden en 44 px', async ({page, context}) => {
  await simulate(context, []);
  await page.goto(site.url + R);
  const titulo = page.locator('.search-screen .work-title').first();
  await expect(titulo).toBeVisible();
  expect(await alcance(titulo, 'y')).toBeGreaterThanOrEqual(44);
  await page.getByRole('button', {name: /^Gardar páxina/}).first().click();
  await expect(page.getByRole('button', {name: /^Quitar de Gardados/}).first()).toBeVisible();
  await page.locator('.thumb-button').first().click();
  const fonte = page.locator('.native-viewer .source-title');
  await expect(fonte).toBeVisible();
  await page.waitForTimeout(800);
  expect(await alcance(fonte, 'y')).toBeGreaterThanOrEqual(44);
  await page.locator('.viewer-top').getByRole('button').last().click();
  await page.getByText('Outros controis de lectura').click();
  expect((await page.locator('.native-viewer select, .m3-sheet select').first().boundingBox()).height).toBeGreaterThanOrEqual(44);

  await page.goto(site.url + '#screen=saved');
  for (const name of ['Novo cartafol']) {
    const boton = page.getByRole('button', {name}).first();
    await expect(boton).toBeVisible(); await expect(page.locator('#main.arriving')).toHaveCount(0);
    expect(await alcance(boton, 'y')).toBeGreaterThanOrEqual(44);
  }
  await page.getByRole('button', {name: /^Todo/}).click();
  const mais = page.getByRole('button', {name: /^Opcións da páxina/}).first();
  await expect(mais).toBeVisible();
  await page.waitForTimeout(600);
  expect(await alcance(mais, 'x')).toBeGreaterThanOrEqual(44);
});

test('cancelar «Novo cartafol» devolve o foco ao botón, e o campo abre co teclado', async ({page, context}) => {
  await simulate(context, []);
  await page.goto(site.url + R);
  await page.getByRole('button', {name: /^Gardar páxina/}).first().click();
  await expect(page.getByRole('button', {name: /^Quitar de Gardados/}).first()).toBeVisible();
  await page.goto(site.url + '#screen=saved');
  const boton = page.getByRole('button', {name: 'Novo cartafol'}).first();
  await boton.click();
  const dialogo = page.getByRole('alertdialog');
  await expect(dialogo.getByRole('textbox')).toBeFocused();
  await dialogo.getByRole('button', {name: 'Cancelar'}).click();
  await expect(dialogo).toHaveCount(0);
  await expect(boton).toBeFocused();
});

test('se falla a lista dun día, dise cunha frase', async ({page, context}) => {
  await simulate(context, []);
  await context.route('**/dias/**', route => route.fulfill({status: 503, body: ''}));
  await page.goto(site.url + '#screen=day&date=1926-05-13');
  await expect(page.getByRole('alert')).toContainText('Non se puido cargar a lista dese día.');
});
