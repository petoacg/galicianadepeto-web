// Lo que se abre encima de una pantalla: menús, hojas, diálogos, portada y selección. Y dónde queda el foco.
import {test as base, expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {serve} from './servidor.mjs';
import {obra, simulate} from './galiciana.mjs';
import {atras} from './telefono.mjs';
// The catalogue writes this title in sentence case; the app writes a title with no capitals as a name (auditoría 6 dec).
const nome = 'Boletín de proba'; // F11 (12 dec): só os números de xornal se escriben como nome
// WebKit en el Mac, como Safari, sólo pasa por botones y enlaces con Opción+Tab (Tab va de campo en campo).
let TAB = 'Tab', SHIFT_TAB = 'Shift+Tab';
base.beforeEach(({browserName}) => { if (browserName === 'webkit' && process.platform === 'darwin') { TAB = 'Alt+Tab'; SHIFT_TAB = 'Alt+Shift+Tab'; } });
const root = fileURLToPath(new URL(process.env.GDP_SITE ?? '../', import.meta.url));
const test = base.extend({
  instalada: [true, {option: true}],
  web: async ({context, page, instalada}, use) => {
    const site = await serve(root), errors = [], log = [];
    // WebKit da por fallo de CORS una petición simulada que se corta al recargar la página; la app no la ve.
    page.on('pageerror', error => { if (!/due to access control checks/.test(String(error))) errors.push(String(error)); });
    if (instalada) await page.addInitScript(() => { const original = window.matchMedia.bind(window);
      window.matchMedia = query => /display-mode:\s*standalone/.test(query) ? original('all') : original(query); });
    await simulate(context, log);
    await use({page, log, open: async (hash = '') => { await page.goto(site.url + hash); }});
    expect(errors).toEqual([]); await site.close();
  },
});
test.use({serviceWorkers: 'block', contextOptions: {reducedMotion: 'reduce'}});
const resultados = '#screen=search&preset=' + encodeURIComponent(JSON.stringify({query: 'mestre canteiro', fullText: true}));
const visor = `#screen=viewer&path=${obra.path}&page=2&imageId=7002&title=${encodeURIComponent(obra.title)}`;
const foco = page => page.evaluate(() => { const e = document.activeElement; return (e.getAttribute('aria-label') || e.textContent || e.tagName).trim(); });
const dentro = (page, selector) => page.evaluate(s => !!document.activeElement.closest(s), selector);
/** Tab y Mayús+Tab, más veces que controles hay: el foco no sale y lo de detrás no responde. */
async function encerrado(page, selector, veces = 30) {
  expect(await dentro(page, selector)).toBe(true);
  for (let i = 0; i < veces; i++) { await page.keyboard.press(i < veces * .7 ? TAB : SHIFT_TAB); expect(await dentro(page, selector)).toBe(true); }
}
async function cabe(page) {
  const box = await page.getByRole('menu').boundingBox(), {width, height} = page.viewportSize();
  expect(box.x).toBeGreaterThanOrEqual(0); expect(box.x + box.width).toBeLessThanOrEqual(width);
  expect(box.y).toBeGreaterThanOrEqual(0); expect(box.y + box.height).toBeLessThanOrEqual(height);
}
/** Abre con el teclado y cierra de las tres maneras; siempre en la misma pantalla y con el foco en su botón. */
async function seCierra(page, button, title) {
  const menu = page.getByRole('menu'), url = page.url();
  for (const close of [() => page.keyboard.press('Escape'), () => atras(page), () => page.mouse.click(4, page.viewportSize().height - 4), () => page.keyboard.press(TAB)]) {
    await button.focus(); await page.keyboard.press('Enter');
    await expect(menu).toBeVisible(); await cabe(page);
    expect(await dentro(page, '[role=menu]')).toBe(true);
    await close();
    await expect(menu).toHaveCount(0); await expect(button).toBeFocused();
    await page.waitForTimeout(150);
    expect(page.url()).toBe(url); await expect(page.locator('h1').first()).toHaveText(title);
  }
}
test('el pie de «Seleccionar» se lee entero, a 360, 412 y 1280', async ({web: {page, open}}) => {
  await open(resultados); await expect(page.locator('.hit')).toHaveCount(2);
  await page.getByRole('button', {name: 'Seleccionar'}).click();
  for (const picked of [false, true]) {
    if (picked) await page.locator('.hit').first().click();
    for (const width of [360, 412, 1280]) {
      await page.setViewportSize({width, height: 800});
      const bar = await page.locator('.pick-bar').boundingBox(), text = await page.locator('.pick-bar span').boundingBox(), button = await page.locator('.pick-save').boundingBox();
      expect(text.width).toBeGreaterThan(150); expect(bar.height).toBeLessThan(90);
      expect(text.x + text.width).toBeLessThanOrEqual(button.x); expect(button.width).toBeLessThan(160);
    }
  }
  await expect(page.locator('.pick-bar span')).toHaveText('1 páxina seleccionada');
  await page.locator('.pick-save').click();
  await expect(page.getByRole('button', {name: 'Entendido'}).last()).toBeVisible();
});
test('el menú de orden: teclado, Escape, Atrás y toque fuera', async ({web: {page, open}}) => {
  await open(resultados); await expect(page.locator('.hit')).toHaveCount(2);
  const button = page.getByRole('button', {name: /^Orde:/}); await seCierra(page, button, 'Resultados');
  await button.press('ArrowDown'); expect(await foco(page)).toContain('Relevancia');
  await page.keyboard.press('ArrowDown'); expect(await foco(page)).toContain('Máis recentes');
  await page.keyboard.press('ArrowDown'); expect(await foco(page)).toContain('Máis antigos');
  await page.keyboard.press('End'); expect(await foco(page)).toContain('Título Z–A'); // F18: sen orde por autor nas páxinas
  await page.keyboard.press('ArrowDown'); expect(await foco(page)).toContain('Relevancia');
  await page.keyboard.press('ArrowUp'); expect(await foco(page)).toContain('Título Z–A'); // F18: sen orde por autor nas páxinas
  await page.keyboard.press('Home'); expect(await foco(page)).toContain('Relevancia');
  // Tocar fuera sólo cierra: no abre el resultado que hay debajo.
  await page.locator('.m3-menu-scrim').click({position: {x: 200, y: 600}});
  await expect(page.getByRole('menu')).toHaveCount(0); await expect(page.locator('h1')).toHaveText('Resultados');
});
test('los menús de Gardados caben y se cierran; de ahí se abren sus diálogos', async ({web: {page, open}}) => {
  // Sin nada gardado non hai árbore de cartafoles (DESIGN.md › 6 dic 2026): primeiro, unha páxina.
  await open(resultados); await page.getByRole('button', {name: 'Gardar páxina 2'}).click();
  await expect(page.getByRole('button', {name: 'Quitar de Gardados a páxina 2'})).toBeVisible();
  await open('#screen=saved');
  for (const name of ['Cartafol primeiro', 'Segundo cartafol', 'Terceiro']) {
    await page.getByRole('button', {name: 'Novo cartafol', exact: true}).click();
    await page.getByRole('alertdialog').getByRole('textbox').fill(name);
    await page.getByRole('alertdialog').getByRole('button', {name: 'Crear'}).click();
    await expect(page.locator('.archive-folder-row', {hasText: name})).toBeVisible();
  }
  await seCierra(page, page.getByRole('button', {name: 'Máis accións de Gardados'}), 'Gardados');
  // A folder opens as its own step, with its own ⋮.
  await page.locator('.archive-folder-row', {hasText: 'Terceiro'}).click();
  await expect(page).toHaveURL(/folder=Terceiro/); await expect(page.locator('h1')).toHaveText('Terceiro');
  const menu = page.getByRole('button', {name: 'Opcións do cartafol'});
  for (const width of [360, 412]) { await page.setViewportSize({width, height: 740}); await seCierra(page, menu, 'Terceiro'); }
  await menu.press('Enter'); await page.getByRole('menuitem', {name: 'Eliminar cartafol'}).click();
  await encerrado(page, '.m3-dialog', 10);
  await page.keyboard.press('Escape'); await expect(page.getByRole('alertdialog')).toHaveCount(0);
  await expect(menu).toBeFocused(); await page.waitForTimeout(150);
  await page.goBack(); await expect(page.locator('h1')).toHaveText('Gardados');
  await page.getByRole('button', {name: 'Máis accións de Gardados'}).click();
  await page.getByRole('menuitem', {name: 'Copia dos teus datos'}).click();
  await expect(page.locator('h1')).toHaveText('Copia dos teus datos'); await expect(page.locator('h1')).toBeFocused();
  await page.goBack(); await expect(page.locator('h1')).toHaveText('Gardados');
  await expect(page.getByRole('button', {name: 'Máis accións de Gardados'})).toBeFocused();
});
test('las hojas y diálogos del visor retienen el foco y lo devuelven', async ({web: {page, open}}) => {
  await open(visor); await expect(page.locator('.facsimile img').first()).toBeVisible();
  const more = page.getByRole('button', {name: 'Accións desta páxina'});
  await more.focus(); await page.keyboard.press('Enter'); await expect(page.getByRole('dialog')).toBeVisible();
  await encerrado(page, '.m3-sheet');
  await page.keyboard.press('Escape'); await expect(page.getByRole('dialog')).toHaveCount(0); await expect(more).toBeFocused();
  const go = page.getByRole('button', {name: /ir á páxina/});
  await go.focus(); await page.keyboard.press('Enter'); await encerrado(page, '.m3-dialog', 12);
  await page.keyboard.press('Escape'); await expect(page.getByRole('alertdialog')).toHaveCount(0); await expect(go).toBeFocused();
  // De la hoja a otra cosa: al cerrarla, el foco vuelve al botón de la hoja y nada queda bloqueado.
  for (const [name, selector] of [[/^Nota de referencia/, '.note-editor'], [/^Cartafol/, '.m3-sheet'], [/^Descargar páxina/, '.m3-dialog'], [/^Ler texto/, '.m3-sheet']]) {
    await page.getByRole('button',{name:'Estoxo'}).focus(); await page.keyboard.press('Enter');
    await page.getByRole('dialog').getByRole('button', {name}).press('Enter');
    await expect(page.locator(selector)).toBeVisible(); await expect(page.locator('.estoxo')).toHaveCount(0);
    if (selector !== '.note-editor') await encerrado(page, selector, 14);
    await page.keyboard.press('Escape'); await expect(page.locator(selector)).toHaveCount(0);
    await expect(page.getByRole('button',{name:'Estoxo'})).toBeFocused(); expect(await page.locator('[inert]').count()).toBe(0);
    await page.waitForTimeout(100);
  }
});
test('«Gardar en» crea un cartafol dentro doutro, retén o foco e Escape a pecha', async ({web: {page, open}}) => {
  await open(visor); await expect(page.locator('.facsimile img').first()).toBeVisible();
  await page.getByRole('button', {name: 'Estoxo'}).click();
  await page.getByRole('button', {name: /^Cartafol/}).click();
  await page.getByRole('button', {name: 'Novo cartafol'}).click();
  await page.getByRole('textbox', {name: 'Nome do cartafol'}).fill('Prensa');
  await page.getByRole('button', {name: 'Crear', exact: true}).click();
  await page.getByRole('button', {name: 'Novo cartafol'}).click();
  await page.getByRole('textbox', {name: 'Nome do cartafol'}).fill('Faro');
  await page.getByRole('button', {name: /^Dentro de/}).click();
  await page.getByRole('radio', {name: 'Prensa'}).click();
  await page.getByRole('button', {name: 'Crear', exact: true}).click();
  // The child sits inside its parent's branch, opened for it, one step in (20 px), and comes already ticked.
  const child = page.locator('.shelf-node .shelf-node > .shelf-row', {hasText: 'Faro'});
  await expect(child.locator('.shelf-pick')).toHaveCSS('padding-left', '32px'); await expect(child.getByRole('checkbox')).toBeChecked();
  await encerrado(page, '.m3-sheet', 20);
  await page.keyboard.press('Escape'); await expect(page.locator('.m3-sheet')).toHaveCount(0);
});
test('«Gardar en»: pechar a folla crea o cartafol que quedou escrito e garda a páxina nel', async ({web: {page, open}}) => {
  await open(visor); await expect(page.locator('.facsimile img').first()).toBeVisible();
  await page.getByRole('button', {name: 'Estoxo'}).click();
  await page.getByRole('button', {name: /^Cartafol/}).click();
  await page.getByRole('button', {name: 'Novo cartafol'}).click();
  await page.getByRole('textbox', {name: 'Nome do cartafol'}).fill('Sen premer Crear');
  await page.keyboard.press('Escape');
  await expect(page.locator('.m3-sheet')).toHaveCount(0);
  await page.getByRole('button', {name: 'Estoxo'}).click();
  await page.getByRole('button', {name: /^Cartafol/}).click();
  await expect(page.locator('.shelf-row', {hasText: 'Sen premer Crear'}).getByRole('checkbox')).toBeChecked();
});
test('descartar una nota: Escape vuelve al texto y no repite la pregunta', async ({web: {page, open}}) => {
  await open(resultados); await expect(page.locator('.hit')).toHaveCount(2);
  const add = page.getByRole('button', {name: 'Engadir nota de referencia á páxina 2'}); await add.click();
  await page.locator('#reference-note').fill('Texto de proba');
  await page.keyboard.press('Escape'); await expect(page.getByRole('alertdialog')).toBeVisible();
  await page.keyboard.press('Escape'); await expect(page.getByRole('alertdialog')).toHaveCount(0);
  await expect(page.locator('#reference-note')).toHaveValue('Texto de proba');
  await page.locator('.note-editor .note-save').click(); // a da cabeceira (17 dec: con cambios hai outra abaixo)
  await expect(page.locator('.note-editor')).toHaveCount(0);
  // 9 dic: con nota, el botón dice que la abre.
  await expect(page.getByRole('button', {name: 'Ver a nota de referencia da páxina 2'})).toBeFocused();
});
test('cambiar de pantalla dice cuál es y lleva el foco; volver lo devuelve', async ({web: {page, open}}) => {
  await open(); await expect(page).toHaveTitle('Galiciana de Peto');
  await page.getByRole('button', {name: 'Buscar con filtros'}).press('Enter');
  await expect(page).toHaveTitle('Buscar · Galiciana de Peto'); await expect(page.locator('h1')).toBeFocused();
  await page.goBack(); await expect(page.getByRole('button', {name: 'Buscar con filtros'})).toBeFocused();
  await open(resultados); await page.reload(); await expect(page.locator('.hit')).toHaveCount(2);
  await expect(page).toHaveTitle('Resultados: mestre canteiro · Galiciana de Peto');
  const thumb = page.getByRole('button', {name: 'Abrir a páxina 5'}); await thumb.press('Enter');
  await expect(page).toHaveTitle(`${nome}, páx. 5 · Galiciana de Peto`);
  // Resultados queda escondida baixo o visor (audit 13 dic): o título que conta é o que se ve.
  await expect(page.locator('h1').filter({visible: true})).toBeFocused();
  await expect(page.getByRole('button', {name: 'Anterior', exact: true})).toBeEnabled();
  await page.getByRole('button', {name: 'Anterior', exact: true}).press('Enter');
  await expect(page).toHaveTitle(`${nome}, páx. 4 · Galiciana de Peto`);
  await expect(page.getByRole('button', {name: 'Anterior', exact: true})).toBeFocused();
  await page.getByRole('button', {name: 'Volver'}).press('Enter');
  await expect(page).toHaveTitle('Resultados: mestre canteiro · Galiciana de Peto'); await expect(thumb).toBeFocused();
});
test('Escape cierra la búsqueda del visor y vuelve a la lupa', async ({web: {page, open}}) => {
  await open(visor); await expect(page.locator('.facsimile img').first()).toBeVisible();
  await page.getByRole('button', {name: 'Buscar no documento'}).click();
  await expect(page.getByRole('textbox', {name: 'Buscar no documento'})).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('.viewer-search')).toHaveCount(0); await expect(page.getByRole('button', {name: 'Buscar no documento'})).toBeFocused();
});
test('las referencias salen en gallego', async ({web: {page, open}}) => {
  await open(resultados); await page.getByRole('button', {name: 'Gardar páxina 2'}).click();
  await expect(page.getByRole('button', {name: 'Quitar de Gardados a páxina 2'})).toBeVisible();
  await page.getByRole('navigation', {name: 'Navegación principal'}).getByRole('button', {name: 'Gardados', exact: true}).click();
  await expect(page.getByRole('button', {name: /^Todo o gardado/})).toBeVisible(); // F7: a portada é sempre o estante
  await page.getByRole('button', {name: 'Máis accións de Gardados'}).click();
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('menuitem', {name: 'Exportar referencias'}).click()]);
  const text = await (await import('node:fs/promises')).readFile(await file.path(), 'utf8');
  for (const part of ['este ficheiro non inclúe imaxes', 'Páxina 2', 'Fonte: https://', 'consulta as condicións de dereitos']) expect(text).toContain(part);
  expect(text).not.toMatch(/Página|Fuente|Carpetas|imágenes/);
});
test.describe('sin instalar', () => {
  test.use({instalada: false});
  // DESIGN.md › Como una app instalada: la web se usa sin instalar; instalar se ofrece, no se exige.
  // 1 dic 2026: la franja sigue desde el principio. El diálogo ya no se abre solo, ni al actuar ni al volver.
  test('sin instalar se entra en Buscar; la franja ofrece instalar y el diálogo sólo sale al tocarla', async ({web: {page, open}}) => {
    await open(); await expect(page.getByRole('heading', {name: 'Galiciana de Peto', level: 1})).toBeVisible();
    await expect(page.locator('.install-gate')).toHaveCount(0);
    await expect(page.locator('.update-banner')).toContainText('Instala a aplicación');
    const dialog = page.getByRole('alertdialog', {name: 'Instala a app de Galiciana de Peto'});
    await page.waitForTimeout(1200); await expect(dialog).toHaveCount(0);
    await page.locator('.bottom-nav').getByRole('button', {name: 'Explorar'}).click();
    await page.evaluate(() => window.scrollBy(0, 300));
    await page.getByRole('button', {name: /Hemeroteca/}).first().click();
    await page.waitForTimeout(1200); await expect(dialog).toHaveCount(0);
    // 9 dic: la franja sólo en Inicio; las pantallas de tarea guardan su sitio.
    await expect(page.locator('.update-banner')).toHaveCount(0);
    await page.goBack(); await page.goBack();
    await expect(page.locator('.update-banner')).toContainText('Instala a aplicación');
    await page.locator('.update-banner').getByRole('button', {name: 'Instalar'}).click();
    const again = page.getByRole('alertdialog', {name: 'Instala a app de Galiciana de Peto'});
    await expect(again).toBeVisible();
    // Abierto con el dedo, el foco va al diálogo y ningún botón parece pulsado (30 nov).
    expect(await page.evaluate(() => document.activeElement?.classList.contains('m3-dialog'))).toBe(true);
    // «Instalar» abre la pantalla de instalar sin recargar, y Atrás vuelve a la app.
    await page.evaluate(() => { window.sinRecargar = true; });
    await again.getByRole('button', {name: 'Instalar'}).click();
    await expect(page.locator('.install-gate')).toBeVisible();
    expect(await page.evaluate(() => window.sinRecargar)).toBe(true);
    // Atrás volve onde se tocou a franxa: Inicio.
    await page.goBack(); await expect(page.locator('.install-gate')).toHaveCount(0);
    await expect(page.getByRole('heading', {name: 'Galiciana de Peto', level: 1})).toBeVisible();
    expect(await page.evaluate(() => window.sinRecargar)).toBe(true);
  });
  test('la pantalla de instalar es lo único que hay: ni foco detrás ni miniaturas', async ({web: {page, log, open}}) => {
    const thumbs = []; page.on('request', r => { if (/object-miniature|imagen_id/.test(r.url())) thumbs.push(r.url()); });
    await open('?instalar'); await expect(page.locator('.install-gate')).toBeVisible();
    for (let i = 0; i < 8; i++) { await page.keyboard.press(TAB); expect(await page.evaluate(() => document.activeElement === document.body || !!document.activeElement.closest('.install-gate'))).toBe(true); }
    await page.waitForTimeout(800); expect(thumbs).toEqual([]); expect(log).toEqual([]);
    await page.getByRole('button', {name: 'Seguir no navegador'}).press('Enter');
    await expect(page.getByRole('heading', {name: 'Galiciana de Peto', level: 1})).toBeFocused();
  });
  test('aceptar la instalación no confirma que Android ya creó el icono', async ({web: {page, open}}) => {
    await page.addInitScript(() => {
      navigator.getInstalledRelatedApps = async () => window.gdpInstalled ? [{platform: 'webapp'}] : [];
    });
    await open('?instalar');
    await page.evaluate(() => {
      const event = new Event('beforeinstallprompt', {cancelable: true});
      event.prompt = async () => { window.dispatchEvent(new Event('appinstalled')); };
      event.userChoice = Promise.resolve({outcome: 'accepted'});
      window.dispatchEvent(event);
    });
    await page.getByRole('button', {name: 'Instalar a app', exact: true}).click();
    const status = page.locator('.install-gate-actions').getByRole('status');
    await expect(status).toContainText('Pediches instalar a app');
    await expect(status).not.toContainText('Xa a tes instalada');
    await page.evaluate(() => { window.gdpInstalled=true; document.dispatchEvent(new Event('visibilitychange')); });
    await expect(status).toContainText('Xa a tes instalada');
  });
});

// 20 dic: la ayuda de los gestos vive en «Lectura e fonte», recogida y con la lupa por delante; la página no se mueve al abrirla.
test('«Lectura e fonte» lleva la Axuda de los gestos, con la lupa, recogida', async ({web: {page, open}}) => {
  await open(visor); const img = page.locator('.facsimile img.ready').first(); await expect(img).toBeVisible();
  const antes = await img.boundingBox();
  await page.getByRole('button', {name: 'Accións desta páxina'}).click();
  await expect(page.getByRole('heading', {name: 'Lectura e fonte'})).toBeVisible();
  const axuda = page.getByRole('button', {name: /^Axuda/});
  await expect(axuda).toContainText('Lupa de lectura'); await expect(axuda).toHaveAttribute('aria-expanded', 'false');
  await expect(page.getByText('Mantén o dedo quedo sobre a páxina')).toBeHidden();
  await axuda.click(); await expect(axuda).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByText('Mantén o dedo quedo sobre a páxina')).toBeVisible();
  await expect(page.locator('#viewer-help dt')).toHaveText(['Lupa de lectura', 'Achegar', 'Pasar de páxina']);
  expect(await img.boundingBox()).toEqual(antes);
  await page.keyboard.press('Escape'); await expect(page.getByRole('heading', {name: 'Lectura e fonte'})).toHaveCount(0);
  await page.getByRole('button', {name: 'Accións desta páxina'}).click();
  await expect(page.getByRole('button', {name: /^Axuda/})).toHaveAttribute('aria-expanded', 'false');
});

// DESIGN.md › Movimiento (web): con el teclado nada se anima, y dos Intro seguidos pasan dos páginas.
test('con el teclado no se anima nada y no se pierde ninguna tecla', async ({web: {page, open}}) => {
  await page.emulateMedia({reducedMotion:'no-preference'});
  await open(visor); await expect(page).toHaveTitle(`${nome}, páx. 2 · Galiciana de Peto`);
  const trigger=page.getByRole('button', {name: /Accións desta páxina/}); await trigger.focus();
  await page.keyboard.down('Space');
  expect(await trigger.evaluate(el=>getComputedStyle(el).transform)).toBe('none');
  expect(await trigger.evaluate(el=>getComputedStyle(el).transitionDuration)).toBe('0s');
  await page.keyboard.up('Space');
  const sheet = page.locator('.m3-sheet'); await expect(sheet).toBeVisible();
  expect(await sheet.evaluate(el => el.getAnimations().length)).toBe(0);
  await page.keyboard.press('Escape'); await expect(sheet).toHaveCount(0);
  const save=page.getByRole('button',{name:'Gardar páxina'});await save.focus();await page.keyboard.press('Space');
  const snack=page.locator('.m3-snackbar');await expect(snack).toBeVisible();
  expect(await snack.evaluate(el=>getComputedStyle(el).transform)).toBe('none');
  expect(await snack.evaluate(el=>getComputedStyle(el).transitionDuration)).toBe('0s');
  const next = page.getByRole('button', {name: /^Seguinte/}).first();
  await next.focus(); await page.keyboard.press('Enter'); await page.keyboard.press('Enter');
  await expect(page).toHaveTitle(`${nome}, páx. 4 · Galiciana de Peto`);
});

// DESIGN.md › Movimiento (web): con «reducir movimiento» la página sigue al dedo; sólo el final no se anima.
test('con reducir movimiento la página sigue al dedo', async ({web: {page, open}, browserName}) => {
  test.skip(browserName !== 'chromium', 'los toques simulados van por CDP');
  await page.emulateMedia({reducedMotion: 'reduce'});
  await open(visor); await expect(page).toHaveTitle(`${nome}, páx. 2 · Galiciana de Peto`);
  await expect(page.locator('.facsimile img.ready')).toBeVisible();
  const cdp = await page.context().newCDPSession(page), box = await page.locator('.viewer-viewport').boundingBox(), y = box.y + box.height / 2;
  const touch = (type, x) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: x === undefined ? [] : [{x, y, id: 0}]});
  await touch('touchStart', 330); for (let x = 320; x >= 230; x -= 10) await touch('touchMove', x);
  expect(await page.locator('.viewer-viewport').evaluate(el => new DOMMatrixReadOnly(getComputedStyle(el).transform).m41)).toBeLessThan(-80);
  await touch('touchEnd');
});
// DESIGN.md › Movement: reduced motion uses static, partial loading feedback and opacity-only layer fades.
test('con reducir movimiento los cargadores quedan estáticos y la hoja aparece con un fundido', async ({web: {page, open}}) => {
  await open(visor); await expect(page).toHaveTitle(`${nome}, páx. 2 · Galiciana de Peto`);
  const progress = await page.evaluate(() => { const bar = document.createElement('div'); bar.className = 'm3-linear-progress'; document.body.append(bar);
    const style = getComputedStyle(bar, '::after'), result = {animation: style.animationName, transform: style.transform,width:parseFloat(style.width)/bar.getBoundingClientRect().width}; bar.remove(); return result; });
  expect(progress.animation).toBe('none'); expect(progress.transform).toBe('none'); expect(progress.width).toBeCloseTo(.4,2);
  await page.getByRole('button', {name: /Accións desta páxina/}).click();
  const sheet = page.locator('.m3-sheet'),veil=page.locator('.m3-sheet-veil'); await expect(sheet).toBeVisible();
  expect(await sheet.evaluate(el => getComputedStyle(el).transitionDuration)).toBe('0s');
  expect(await veil.evaluate(el => getComputedStyle(el).transitionDuration)).toBe('0.15s');
});

test('Axustes enlaza a apertura das preferencias e deixa as accións de teclado instantáneas',async({web:{page,open}})=>{
  await page.emulateMedia({reducedMotion:'no-preference'});await open('#screen=about');
  const details=page.locator('.native-about details').filter({hasText:'Tema'}).first(),summary=details.locator('summary'),body=details.locator('.about-disclosure');
  await summary.click();await expect(details).toHaveAttribute('open','');
  expect(await body.evaluate(el=>getComputedStyle(el).transitionDuration)).toContain('0.32s');
  await page.waitForTimeout(360);await summary.focus();await page.keyboard.press('Enter');
  await expect(details).not.toHaveAttribute('open','');
  expect(await body.evaluate(el=>getComputedStyle(el).transitionDuration)).toBe('0s');
});

test('Axustes non anima a apertura dunha preferencia con reducir movemento',async({web:{page,open}})=>{
  await page.emulateMedia({reducedMotion:'reduce'});await open('#screen=about');
  const details=page.locator('.native-about details').filter({hasText:'Tema'}).first(),summary=details.locator('summary'),body=details.locator('.about-disclosure');
  expect(await body.evaluate(el=>getComputedStyle(el).transitionDuration)).toBe('0s');
  await summary.click();await expect(details).toHaveAttribute('open','');
  expect(await body.evaluate(el=>getComputedStyle(el).transitionDuration)).toBe('0s');
});

// DESIGN.md › Movimiento (web): ninguna animación hace esperar; la pantalla nueva responde mientras llega.
test('al cambiar de pantalla, un toque durante la llegada no se pierde', async ({web: {page, open}}) => {
  await page.emulateMedia({reducedMotion: 'no-preference'});
  // Counts the arrivals started on #main: on a slow machine the animation may already be over when looked at.
  await page.addInitScript(() => { window.arrivals = 0; const animate = Element.prototype.animate;
    Element.prototype.animate = function (...args) { if (this.id === 'main') window.arrivals++; return animate.apply(this, args); }; });
  await open('#screen=home'); const tabs = page.locator('.bottom-nav button'); await expect(tabs).toHaveCount(3);
  const home = await tabs.nth(0).boundingBox();
  // As pestanas non chegan animadas (tócanse moito); unha pantalla nova dentro de Explorar, si.
  await tabs.nth(1).click(); await page.getByRole('button', {name: /Hemeroteca/}).first().click(); await page.waitForTimeout(50);
  // Antes, mientras la pantalla nueva llegaba, la página era una imagen y el toque se perdía. Y lo
  // que llega de lado no ensancha la página, que en el móvil movería la barra de abajo.
  await expect.poll(() => page.evaluate(() => window.arrivals)).toBeGreaterThan(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
  await page.mouse.click(home.x + home.width / 2, home.y + home.height / 2);
  await expect(page).toHaveURL(/screen=home/);
});

// Como una app instalada: lo que se comparte desde otra app abre como búsqueda (sin sus enlaces),
// la página se comparte con el menú del sistema y las franjas siguen el tema al ocultar los controles.
test('compartir hacia la app busca; compartir una página usa el menú del sistema', async ({web: {page, open}}) => {
  await page.addInitScript(() => { window.shared = []; navigator.share = data => { window.shared.push(data); return Promise.resolve(); }; });
  await open(visor); await expect(page).toHaveTitle(`${nome}, páx. 2 · Galiciana de Peto`);
  await expect(page.locator('meta[name=theme-color]')).toHaveAttribute('content', '#212425');
  await page.getByRole('button', {name: 'Estoxo'}).click();
  await page.getByRole('button', {name: /Compartir páxina/}).click();
  await expect.poll(() => page.evaluate(() => window.shared.length)).toBe(1);
  const [data] = await page.evaluate(() => window.shared);
  expect(data.title).toBe(`${obra.title}, Páxina 2`);
  expect(data.url).toContain('#screen=viewer'); expect(data.url).not.toContain('quiet');
  expect(data.text).toContain('galiciana.gal');
  // A fresh load, not a reload: with the sheet just closed, a slow machine may rewrite the address first.
  await page.goto('about:blank'); await open(visor + '&quiet=1');
  await expect(page.locator('meta[name=theme-color]')).toHaveAttribute('content', '#212425');
  await open('?text=' + encodeURIComponent('mestre canteiro https://exemplo.gal/artigo') + '&title=Artigo');
  await expect(page).toHaveTitle('Resultados: mestre canteiro · Galiciana de Peto');
  expect(new URL(page.url()).searchParams.has('text')).toBe(false);
});

test('a referencia compartida conserva o folio e permite recuperarse dun erro', async ({web: {page, open}}) => {
  await page.addInitScript(() => {
    window.shared = [];
    window.copiedReference = '';
    navigator.share = async data => { window.shared.push(data); throw new Error('share failed'); };
    Object.defineProperty(navigator, 'clipboard', {value: {writeText: async text => { window.copiedReference = text; }}, configurable: true});
  });
  await open(visor + '&label=1');
  await page.getByRole('button', {name: 'Estoxo'}).click();
  await page.getByRole('button', {name: 'Compartir páxina'}).click();
  await expect.poll(() => page.evaluate(() => window.copiedReference)).toContain('Páxina 1 · imaxe 2');
  expect((await page.evaluate(() => window.shared[0])).title).toContain('Páxina 1 · imaxe 2');
  expect((await page.evaluate(() => window.shared[0])).text).toContain('Numeración proporcionada por Galiciana');
  expect(await page.evaluate(() => window.copiedReference)).toContain('Numeración proporcionada por Galiciana');
  await expect(page.getByText('Non se puido compartir. Ligazón e referencia copiadas.')).toBeVisible();
  await page.getByRole('button', {name: 'Seguinte', exact: true}).click();
  await expect(page).toHaveURL(/page=3/);
  await page.getByRole('button', {name: 'Estoxo'}).click();
  await page.getByRole('button', {name: 'Compartir páxina'}).click();
  await expect.poll(() => page.evaluate(() => window.shared[1]?.title)).toContain('Páxina 3');
});

test('se falla copiar, a referencia completa segue seleccionable sen perder a nota', async ({web: {page, open}}) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', {value: {writeText: async () => { throw new Error('denied'); }}, configurable: true}));
  await open(visor + '&label=1');
  await page.getByRole('button', {name: 'Estoxo'}).click();
  await page.getByRole('button', {name: 'Nota de referencia'}).click();
  await page.locator('#reference-note').fill('Pista que non debe perderse');
  await page.getByRole('button', {name: 'Copiar referencia'}).click();
  const reference = page.getByLabel('Referencia para copiar');
  await expect(reference).toHaveValue(/Páxina 1 · imaxe 2/);
  await expect(reference).toHaveValue(/Numeración proporcionada por Galiciana/);
  await expect(page.locator('#reference-note')).toHaveValue('Pista que non debe perderse');
});

test('desde la búsqueda, las páginas sin número abren con su número y se pasan', async ({web: {page, open}}) => {
  await open('#screen=search&preset=' + encodeURIComponent(JSON.stringify({query: 'canteiro portada', fullText: true})));
  // Galiciana no les pone número: sale del índice de la obra, y cada una queda por separado.
  for (const n of [3, 4]) await expect(page.getByRole('button', {name: `Abrir a páxina ${n}`, exact: true})).toBeVisible();
  await expect(page.getByText(/páxina (null|–)/i)).toHaveCount(0);
  await page.getByRole('button', {name: 'Abrir a páxina 4', exact: true}).click();
  await expect(page.getByText('Páxina 4 de 6').first()).toBeVisible();
  await page.getByRole('button', {name: 'Seguinte', exact: true}).click();
  await expect(page.getByText('Páxina 5 de 6').first()).toBeVisible();
});

// DESIGN.md › Colors: la app empieza en oscuro (9 dic) aunque el teléfono esté en claro; con «Como o teléfono» lo sigue. El marco de lectura sigue el tema.
test.describe('modo claro', () => {
  test.use({colorScheme: 'light'});
  test('los controles y el marco del visor siguen el tema del teléfono', async ({web: {page, open}}) => {
    await open(); await expect(page.getByRole('heading', {name: 'Galiciana de Peto', level: 1})).toBeVisible();
    const fondo = () => page.evaluate(() => getComputedStyle(document.querySelector('.native-home')).backgroundColor);
    expect(await fondo()).toBe('rgb(23, 25, 26)');
    await page.evaluate(() => localStorage.setItem('ui_theme', 'system')); await page.reload();
    await expect(page.getByRole('heading', {name: 'Galiciana de Peto', level: 1})).toBeVisible();
    expect(await fondo()).toBe('rgb(243, 243, 239)');
    await expect(page.locator('meta[name=theme-color]')).toHaveAttribute('content', '#FCFCF9');
    await open(visor); await expect(page.locator('.native-viewer')).toBeVisible();
    for (const bar of ['.viewer-top','.viewer-bottom'])
      await expect(page.locator(bar)).toHaveCSS('background-color','rgb(252, 252, 249)');
    await expect(page.locator('.viewer-viewport')).toHaveCSS('background-color','rgb(217, 213, 203)');
    await expect(page.locator('meta[name=theme-color]')).toHaveAttribute('content', '#FCFCF9');
    const titulo = page.locator('.native-viewer .viewer-heading strong');
    await expect(titulo).toHaveText(obra.title);
    expect(await titulo.evaluate(el => getComputedStyle(el).color)).toBe('rgb(32, 35, 35)');
    await page.emulateMedia({colorScheme:'dark'});
    await expect(page.locator('.viewer-viewport')).toHaveCSS('background-color','rgb(28, 26, 23)');
    await expect(page.locator('.facsimile img').first()).toHaveCSS('filter','none');
  });
});
for (const [failureAt, dismissal] of [[1, 'escape'], [2, 'escape'], [3, 'escape'], [2, 'drag']]) {
 test(`Organizar conserva e recupera o nome se falla a escritura ${failureAt} ao pechar con ${dismissal}`, async ({web: {page, open}}) => {
  if (dismissal === 'drag') await page.emulateMedia({reducedMotion: 'no-preference'});
  await open(visor); await expect(page.locator('.facsimile img').first()).toBeVisible();
  await page.getByRole('button', {name: 'Estoxo'}).click();
  await page.getByRole('button', {name: /^Cartafol/}).click();
  await page.getByRole('button', {name: 'Novo cartafol'}).click();
  const field = page.getByRole('textbox', {name: 'Nome do cartafol'});
  await field.fill('Cartafol recuperado');
  await page.evaluate(at => { const put = IDBObjectStore.prototype.put; let writes = 0; IDBObjectStore.prototype.put = function(value, key) { if (key === 'preferences' && ++writes === at) throw new DOMException('Full', 'QuotaExceededError'); return put.call(this, value, key); }; }, failureAt);
  if (dismissal === 'escape') await page.keyboard.press('Escape');
  else { const handle = page.locator('.m3-sheet-handle').last(); const box = await handle.boundingBox(); await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down(); await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 + 250, {steps: 8}); await page.mouse.up(); }
  await expect(field).toBeVisible(); await expect(field).toHaveValue('Cartafol recuperado');
  await expect(page.locator('.folder-sheet-error')).toBeVisible();
  await page.getByRole('button', {name: 'Feito'}).click();
  await expect(page.locator('.m3-sheet')).toHaveCount(0);
  await page.getByRole('button', {name: 'Estoxo'}).click(); await page.getByRole('button', {name: /^Cartafol/}).click();
  await expect(page.locator('.shelf-row', {hasText: 'Cartafol recuperado'}).getByRole('checkbox')).toBeChecked();
 });
}
test('Organizar espera Crear antes de pechar e conserva a asignación', async ({web: {page, open}}) => {
 await open(visor); await expect(page.locator('.facsimile img').first()).toBeVisible();
 await page.getByRole('button', {name: 'Estoxo'}).click(); await page.getByRole('button', {name: /^Cartafol/}).click();
 await page.getByRole('button', {name: 'Novo cartafol'}).click(); await page.getByRole('textbox', {name: 'Nome do cartafol'}).fill('Crear e pechar');
 await page.evaluate(() => { const dialog = [...document.querySelectorAll('.m3-sheet')].at(-1); [...dialog.querySelectorAll('button')].find(b => b.textContent.trim() === 'Crear').click(); [...dialog.querySelectorAll('button')].find(b => b.textContent.trim() === 'Feito').click(); });
 await expect(page.locator('.m3-sheet')).toHaveCount(0);
 await page.getByRole('button', {name: 'Estoxo'}).click(); await page.getByRole('button', {name: /^Cartafol/}).click();
 await expect(page.locator('.shelf-row', {hasText: 'Crear e pechar'}).getByRole('checkbox')).toBeChecked();
});
test('Organizar non deixa marcada unha selección que non se puido gardar', async ({web: {page, open}}) => {
 await open(visor); await expect(page.locator('.facsimile img').first()).toBeVisible();
 await page.getByRole('button', {name: 'Estoxo'}).click(); await page.getByRole('button', {name: /^Cartafol/}).click();
 await page.getByRole('button', {name: 'Novo cartafol'}).click(); await page.getByRole('textbox', {name: 'Nome do cartafol'}).fill('Carpeta probada'); await page.getByRole('button', {name: 'Crear'}).click();
 const check = page.locator('.shelf-row', {hasText: 'Carpeta probada'}).getByRole('checkbox'); await expect(check).toBeChecked();
 await expect(page.locator('.folder-sheet-add')).toHaveCount(0);
 await page.evaluate(() => { const put = IDBObjectStore.prototype.put; let failed = false; IDBObjectStore.prototype.put = function(value, key) { if (key === 'preferences' && !failed) { failed = true; throw new DOMException('Full', 'QuotaExceededError'); } return put.call(this, value, key); }; });
 await check.click(); await expect(page.locator('.folder-sheet-error')).toBeVisible(); await expect(check).toBeChecked();
});
test('Crear lento conserva as outras eleccións e non perde o nome editado', async ({web: {page, open}}) => {
 await open(visor); await expect(page.locator('.facsimile img').first()).toBeVisible();
 await page.getByRole('button',{name:'Estoxo'}).click(); await page.getByRole('button',{name:/^Cartafol/}).click();
 await page.getByRole('button',{name:'Novo cartafol'}).click(); const input=page.getByRole('textbox',{name:'Nome do cartafol'});
 await input.fill('Primeiro'); await page.getByRole('button',{name:'Crear',exact:true}).click();
 const first=page.locator('.shelf-row',{hasText:'Primeiro'}).getByRole('checkbox'); await expect(first).toBeChecked(); await expect(page.locator('.folder-sheet-add')).toHaveCount(0);
 await page.getByRole('button',{name:'Novo cartafol'}).click(); await input.fill('Segundo');
 await page.evaluate(() => {const descriptor=Object.getOwnPropertyDescriptor(IDBTransaction.prototype,'oncomplete'); let delayed=false;Object.defineProperty(IDBTransaction.prototype,'oncomplete',{...descriptor,set(fn){if(!delayed&&this.mode==='readwrite'){delayed=true;return descriptor.set.call(this,e=>setTimeout(()=>fn.call(this,e),1200))}return descriptor.set.call(this,fn)}})});
 await page.getByRole('button',{name:'Crear',exact:true}).click();
 await expect(input).toBeDisabled(); await expect(page.locator('.folder-sheet-add').getByRole('button',{name:'Cancelar'})).toBeDisabled();
 await first.uncheck(); await expect(first).not.toBeChecked();
 const second=page.locator('.shelf-row',{hasText:'Segundo'}).getByRole('checkbox'); await expect(second).toBeChecked(); await expect(page.locator('.folder-sheet-add')).toHaveCount(0);
 await page.getByRole('button',{name:'Feito'}).click(); await expect(page.locator('.m3-sheet')).toHaveCount(0);
 await page.getByRole('button',{name:'Estoxo'}).click(); await page.getByRole('button',{name:/^Cartafol/}).click();
 await expect(page.locator('.shelf-row',{hasText:'Primeiro'}).getByRole('checkbox')).not.toBeChecked();
 await expect(page.locator('.shelf-row',{hasText:'Segundo'}).getByRole('checkbox')).toBeChecked();
});
