// Pedro, 14 dic: «las tres» propuestas de la auditoría DX: atajos de teclado en Axustes, «Copiar detalles do erro» y «Desfacer» al eliminar cartafol.
import {test, expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {serve} from './servidor.mjs';
import {simulate, consultaBaleira} from './galiciana.mjs';

const root = fileURLToPath(new URL(process.env.GDP_SITE ?? '../', import.meta.url));
let site;
test.beforeAll(async () => { site = await serve(root); });
test.afterAll(async () => { await site?.close(); });

test('eliminar un cartafol ofrece Desfacer e devólveo ao seu sitio', async ({page, context}) => {
  await simulate(context, []);
  await page.goto(site.url + '#screen=search&preset=' + encodeURIComponent(JSON.stringify({query: 'mestre canteiro', fullText: true}))); await page.getByRole('button', {name: /^Gardar páxina/}).first().click();
  await expect(page.getByRole('button', {name: /^Quitar de Gardados/}).first()).toBeVisible();
  await page.goto(site.url + '#screen=saved');
  for (const n of ['Conde', 'Gilberto', 'Quintas']) {
    await page.getByRole('button', {name: 'Novo cartafol'}).first().click();
    await page.getByRole('alertdialog').getByRole('textbox').fill(n);
    await page.getByRole('alertdialog').getByRole('button', {name: 'Crear'}).click();
    await expect(page.getByRole('button', {name: new RegExp('^' + n)})).toBeVisible();
  }
  const rows = page.locator('.archive-shelf-group .archive-folder-row-name>span:first-child');
  await expect(rows).toHaveText(['Conde', 'Gilberto', 'Quintas']);
  await page.getByRole('button', {name: /^Gilberto/}).click();
  await page.getByRole('button', {name: 'Opcións do cartafol'}).click();
  await page.getByRole('menuitem', {name: 'Eliminar cartafol'}).click();
  await page.getByRole('alertdialog').getByRole('button', {name: 'Eliminar'}).click();
  const snack = page.getByText('Cartafol «Gilberto» eliminado');
  await expect(snack).toBeVisible();
  await expect(rows).toHaveText(['Conde', 'Quintas']);
  await page.getByRole('button', {name: 'Desfacer'}).click();
  await expect(rows).toHaveText(['Conde', 'Gilberto', 'Quintas']);
  await page.reload();
  await expect(rows).toHaveText(['Conde', 'Gilberto', 'Quintas']);
});

test('os atallos de teclado só se ven con punteiro fino', async ({page, browser}) => {
  const desktop = await browser.newContext({locale: 'gl-ES', viewport: {width: 1100, height: 800}, hasTouch: false, isMobile: false});
  const wide = await desktop.newPage();
  await wide.goto(site.url + '#screen=about');
  const group = wide.locator('.about-shortcuts');
  await expect(group.locator('kbd').first()).toBeHidden();
  await group.getByText('Atallos de teclado', {exact:true}).click();
  await expect(group.locator('kbd')).toContainText(['←', '→', '+', '−', '/', 'Intro', 'Esc']);
  await desktop.close();
  await page.goto(site.url + '#screen=about'); // o móvil (táctil) non os ve
  await expect(page.locator('.about-shortcuts')).toBeHidden();
});

test('«Copiar detalles do erro» copia versión, modo e mensaxe, sen o que se buscou', async ({page, context, browserName}) => {
  if (browserName === 'webkit') {
    // Playwright WebKit non admite os permisos de portapapeis de Chromium.
    await page.addInitScript(() => {
      let copied = '';
      Object.defineProperty(navigator, 'clipboard', {value: {
        writeText: async value => { copied = value; },
        readText: async () => copied,
      }, configurable: true});
    });
  } else {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  }
  await context.route(/script\.google(usercontent)?\.com/, route => route.abort());
  await page.goto(site.url + '#screen=search&preset=' + encodeURIComponent(JSON.stringify({query: 'segredo privado', fullText: true})));
  const error = page.locator('.error[role="alert"]');
  await expect(error).toBeVisible({timeout: 45000});
  await error.getByRole('button', {name: 'Copiar detalles do erro'}).click();
  await expect(error.getByRole('button', {name: 'Detalles copiados'})).toBeVisible();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toMatch(/^Galiciana de Peto \d+\.\d+\.\d+/);
  expect(copied).toMatch(/Mostrado: /);
  expect(copied).not.toContain('segredo privado');
});

// Copia dos teus datos (pantalla propia desde o 14 dic): garda un ZIP, abre unha copia e un ficheiro que non o é dá a mensaxe única.
test('Copia dos teus datos: gardar o ZIP, abrilo con vista previa e rexeitar un ficheiro que non é copia', async ({page, context}) => {
  await simulate(context, []);
  await page.goto(site.url + '#screen=backup');
  await expect(page.getByRole('heading', {name: 'Copia dos teus datos'})).toBeVisible();
  const [zip] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', {name: 'Gardar o ZIP'}).click()]);
  expect(zip.suggestedFilename()).toMatch(/^galiciana-de-peto-\d{4}-\d{2}-\d{2}\.zip$/);
  await expect(page.getByText(/^Copia gardada: /)).toBeVisible();
  const ficheiro = await zip.path();
  await page.locator('input[type=file]').setInputFiles(ficheiro);
  await expect(page.getByRole('heading', {name: 'Vista previa da copia'})).toBeVisible();
  await page.getByRole('button', {name: 'Cancelar a importación'}).click();
  await expect(page.getByRole('heading', {name: 'Vista previa da copia'})).toHaveCount(0);
  await page.locator('input[type=file]').setInputFiles({name: 'foto.zip', mimeType: 'application/zip', buffer: Buffer.from('isto non é un zip')});
  await expect(page.getByRole('alert')).toContainText('Este ficheiro non é unha copia válida de Galiciana de Peto. Os teus datos actuais non cambiaron.');
  await page.getByRole('button', {name: 'Volver'}).click();
  await expect(page.getByRole('heading', {name: 'Copia dos teus datos'})).toHaveCount(0);
});

// Auditoría de teclado y foco (14 dic): el foco no cae al fondo de la página ni deja fuera a quien usa teclado.
const escritorio = {hasTouch: false, isMobile: false, viewport: {width: 1100, height: 800}};

test('Copia dos teus datos: o foco non se perde ao gardar, abrir e cancelar, e a vista previa recibe o foco', async ({browser}) => {
  const ctx = await browser.newContext(escritorio); const page = await ctx.newPage(); await simulate(ctx, []);
  await page.goto(site.url + '#screen=backup');
  const gardar = page.getByRole('button', {name: 'Gardar o ZIP'});
  await gardar.focus();
  const [zip] = await Promise.all([page.waitForEvent('download'), page.keyboard.press('Enter')]);
  await expect(page.getByText(/^Copia gardada: /)).toBeVisible();
  await expect(gardar).toBeFocused();
  await page.locator('input[type=file]').setInputFiles(await zip.path());
  const previa = page.getByRole('heading', {name: 'Vista previa da copia'});
  await expect(previa).toBeFocused();
  await page.getByRole('button', {name: 'Cancelar a importación'}).focus();
  await page.keyboard.press('Enter');
  await expect(previa).toHaveCount(0);
  await expect(page.getByRole('button', {name: 'Abrir unha copia para importar'})).toBeFocused();
  await ctx.close();
});

test('«Desfacer» recibe o foco co teclado e non se pecha mentres o ten', async ({browser}) => {
  const ctx = await browser.newContext(escritorio); const page = await ctx.newPage(); await simulate(ctx, []);
  await page.goto(site.url + '#screen=search&preset=' + encodeURIComponent(JSON.stringify({query: 'mestre canteiro', fullText: true})));
  await page.getByRole('button', {name: /^Gardar páxina/}).first().click();
  await expect(page.getByRole('button', {name: /^Quitar de Gardados/}).first()).toBeVisible();
  await page.goto(site.url + '#screen=saved');
  await page.getByRole('button', {name: 'Novo cartafol'}).first().click();
  await page.getByRole('alertdialog').getByRole('textbox').fill('Conde');
  await page.keyboard.press('Enter');
  await page.getByRole('button', {name: /^Conde/}).click();
  await page.getByRole('button', {name: 'Opcións do cartafol'}).focus();
  await page.keyboard.press('Enter');
  await page.getByRole('menuitem', {name: 'Eliminar cartafol'}).click();
  await page.getByRole('alertdialog').getByRole('button', {name: 'Eliminar'}).focus();
  await page.keyboard.press('Enter');
  const desfacer = page.getByRole('button', {name: 'Desfacer'});
  await expect(desfacer).toBeFocused();
  await page.waitForTimeout(11000); // máis que os 10 s do aviso longo: co foco dentro non se pecha
  await expect(desfacer).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', {name: /^Conde/})).toBeVisible();
  await ctx.close();
});

// Auditoría UX (14 dic): C1, a copia dos datos tamén se chega desde Axustes; C2, quitar páxinas de Gardados ten «Desfacer».
test('Axustes ofrece «Copia dos teus datos» e Volver regresa a Axustes', async ({page, context}) => {
  await simulate(context, []);
  await page.goto(site.url + '#screen=about');
  await expect(page.getByRole('heading', {name: 'Os teus datos'})).toBeVisible();
  await page.getByRole('button', {name: /^Copia dos teus datos/}).click();
  await expect(page.getByRole('heading', {name: 'Copia dos teus datos', level: 1})).toBeVisible();
  await page.getByRole('button', {name: 'Volver'}).click();
  await expect(page.getByRole('heading', {name: 'Axustes'})).toBeVisible();
});

// Auditoría do 19 dic, proposta 2: Axustes lembra a última copia e avisa, discreto, dos gardados que aínda non están en ningunha.
test('Axustes amosa a última copia e avisa dos gardados sen copiar', async ({page, context}) => {
  await simulate(context, []);
  await page.goto(site.url + '#screen=about');
  const fila = page.getByRole('button', {name: /^Copia dos teus datos/});
  await expect(fila).toBeVisible();
  await expect(fila.locator('.about-backup-pending')).toHaveCount(0);
  await expect(fila.locator('.about-backup-last')).toHaveCount(0);
  await page.goto(site.url + '#screen=search&preset=' + encodeURIComponent(JSON.stringify({query: 'mestre canteiro', fullText: true})));
  await page.getByRole('button', {name: /^Gardar páxina/}).first().click();
  await expect(page.getByRole('button', {name: /^Quitar de Gardados/}).first()).toBeVisible();
  await page.goto(site.url + '#screen=about');
  await expect(fila.locator('.about-backup-pending')).toHaveText('Os teus gardados aínda non están en ningunha copia.');
  await fila.click();
  await Promise.all([page.waitForEvent('download'), page.getByRole('button', {name: 'Gardar o ZIP'}).click()]);
  await expect(page.getByText(/^Copia gardada: /)).toBeVisible();
  await page.getByRole('button', {name: 'Volver'}).click();
  await expect(fila.locator('.about-backup-last')).toHaveText('Última copia: hoxe');
  await expect(fila.locator('.about-backup-pending')).toHaveCount(0);
});

test('quitar unha páxina con nota desde Gardados ofrece «Desfacer» e devolve a páxina coa súa nota', async ({page, context}) => {
  await simulate(context, []);
  await page.goto(site.url + '#screen=search&preset=' + encodeURIComponent(JSON.stringify({query: 'mestre canteiro', fullText: true})));
  await page.getByRole('button', {name: /^Gardar páxina/}).first().click();
  await expect(page.getByRole('button', {name: /^Quitar de Gardados/}).first()).toBeVisible();
  await page.getByRole('button', {name: 'Nota'}).first().click();
  await page.locator('#reference-note').fill('Nota que non se debe perder');
  await page.locator('.note-editor .note-save').click();
  await expect(page.locator('#reference-note')).toHaveCount(0);
  await page.getByRole('button', {name: 'Gardados', exact: true}).click();
  await expect(page.getByRole('heading', {name: 'Gardados'}).first()).toBeVisible();
  await page.getByRole('button', {name: /^Todo o gardado/}).click();
  await page.getByRole('button', {name: 'Seleccionar'}).click();
  await page.getByRole('button', {name: /^Seleccionar todas/}).click();
  await page.getByRole('button', {name: 'Quitar', exact: true}).click();
  await page.getByRole('alertdialog').getByRole('button', {name: 'Quitar coas notas'}).click();
  await expect(page.getByText('Páxina e nota quitadas')).toBeVisible();
  await expect(page.locator('.archive-native-hit')).toHaveCount(0);
  await page.getByRole('button', {name: 'Desfacer'}).click();
  await expect(page.locator('.archive-native-hit')).toHaveCount(1);
  await expect(page.getByText('Nota que non se debe perder')).toBeVisible();
});

// Auditoría UX R2 (14 dic): una busca sin resultados explica que es o OCR, non pinta «0 obras», non ofrece «Reintentar» e cabe a 320, 360 e 412 px, tamén cunha consulta longa sen espazos.
test('busca sen resultados: mensaxe propia, sen erro falso e sen desbordar a 320, 360 e 412 px', async ({page, context}) => {
  await simulate(context, []);
  const longa = 'sen resultados ' + 'a'.repeat(90);
  for (const query of [consultaBaleira, longa]) {
    for (const width of [320, 360, 412]) {
      await page.setViewportSize({width, height: 780});
      await page.goto(site.url + '#screen=search&preset=' + encodeURIComponent(JSON.stringify({query, fullText: true})));
      await expect(page.locator('.result-empty strong')).toContainText('nas páxinas de Galiciana');
      await expect(page.locator('.result-empty')).toContainText('trabuca letras');
      await expect(page.getByText(/\b0 obras?\b/)).toHaveCount(0);
      await expect(page.getByRole('button', {name: 'Reintentar'})).toHaveCount(0);
      await expect(page.getByRole('alert')).toHaveCount(0);
      await expect(page.getByRole('button', {name: 'Buscar tamén páxinas sen todas as palabras'})).toBeVisible();
      const [scroll, client] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
      expect(scroll, `${query.length} caracteres a ${width}px`).toBeLessThanOrEqual(client);
      // o texto mesmo, non só a caixa: unha palabra longa non pode saír polo bordo dereito
      const letra = await page.locator('.result-empty strong').evaluate(e => {const r = document.createRange(); r.selectNodeContents(e); return Math.max(...[...r.getClientRects()].map(b => b.right));});
      expect(letra, `texto de ${query.length} caracteres a ${width}px`).toBeLessThanOrEqual(width);
    }
  }
});

// Auditoría UX R3 (14 dic): «Xestos no visor» en Axustes, só onde o dedo é a entrada principal (e os atallos de teclado, só con rato ou teclado).
test('Axustes: «Xestos no visor» só en táctil e «Atallos de teclado» só con rato', async ({page, context, browser}) => {
  await simulate(context, []);
  await page.goto(site.url + '#screen=about');
  await expect(page.locator('summary', {hasText: 'Xestos no visor'})).toBeVisible();
  await expect(page.getByText('Mantén o dedo quedo sobre a páxina')).toBeHidden();
  await page.locator('.about-gestures summary').click();
  await expect(page.getByText('Mantén o dedo quedo sobre a páxina')).toBeVisible();
  await expect(page.locator('summary', {hasText: 'Atallos de teclado'})).toBeHidden();
  const escritorio = await browser.newContext({hasTouch: false, isMobile: false, viewport: {width: 1100, height: 800}});
  const p2 = await escritorio.newPage(); await simulate(escritorio, []);
  await p2.goto(site.url + '#screen=about');
  await expect(p2.locator('summary', {hasText: 'Atallos de teclado'})).toBeVisible();
  await expect(p2.locator('summary', {hasText: 'Xestos no visor'})).toBeHidden();
  await escritorio.close();
});

// Auditoría UX R1 (14 dic): a pestaña «Gardados» leva a vieira, a mesma de «Gardar páxina»; o marcador queda só para «Busca gardada».
test('a pestaña Gardados usa a vieira e non o marcador', async ({page, context}) => {
  await simulate(context, []);
  await page.goto(site.url);
  const pestana = page.locator('.bottom-nav').getByRole('button', {name: 'Gardados'});
  await expect(pestana.locator('svg.shell-icon')).toHaveCount(1);
  await expect(pestana).not.toContainText('bookmarks');
  await expect(pestana).not.toHaveAttribute('aria-current', 'page');
  await pestana.click();
  await expect(pestana).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('heading', {name: 'Gardados'}).first()).toBeVisible();
});
