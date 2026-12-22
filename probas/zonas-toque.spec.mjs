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

test('se falla a lista dun día, dise cunha frase', async ({page, context}) => {
  await simulate(context, []);
  await context.route('**/dias/**', route => route.fulfill({status: 503, body: ''}));
  await page.goto(site.url + '#screen=day&date=1926-05-13');
  await expect(page.getByRole('alert')).toContainText('Non se puido cargar a lista dese día.');
});
