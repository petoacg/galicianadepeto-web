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
