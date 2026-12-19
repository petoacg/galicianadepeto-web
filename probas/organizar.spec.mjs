// Pedro, 14 dic: o × da busca do visor quita busca e marcas; «Organizar» une nota e cartafoles; a cápsula non se move; o recorte non toca os bordos.
import {test, expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {serve} from './servidor.mjs';
import {simulate} from './galiciana.mjs';

const root = fileURLToPath(new URL(process.env.GDP_SITE ?? '../', import.meta.url));
let site;
test.beforeAll(async () => { site = await serve(root); });
test.afterAll(async () => { await site?.close(); });
const resultados = '#screen=search&preset=' + encodeURIComponent(JSON.stringify({query: 'mestre canteiro', fullText: true}));

async function abrir(browser, width = 412) {
  const context = await browser.newContext({viewport: {width, height: 860}, isMobile: true, hasTouch: true});
  await simulate(context, []); const page = await context.newPage();
  await page.goto(site.url + resultados); await page.locator('.thumb-button').first().click();
  await expect(page.locator('.native-viewer')).toBeVisible();
  return {context, page};
}

test('o × da busca do visor quita busca e marcas dunha vez', async ({browser}) => {
  const {context, page} = await abrir(browser);
  await expect(page.getByText(/Quitar busca e marcas/)).toHaveCount(0);
  await page.locator('.match-query').click();
  await page.locator('.viewer-query-field .icon-button').click();
  await expect(page.locator('.viewer-query-field input')).toHaveValue('');
  await page.keyboard.press('Escape');
  await expect(page.locator('.match-query')).toHaveCount(0);
  await expect(page.getByRole('button', {name: /^Buscar/}).first()).toBeVisible();
  await context.close();
});

test('a cápsula do visor garda as frechas dentro', async ({browser}) => {
  const {context, page} = await abrir(browser);
  await page.waitForTimeout(800);
  const caps = await page.locator('.viewer-bottom').boundingBox();
  for (const b of await page.locator('.viewer-footer button').all()) {
    const r = await b.boundingBox();
    expect(r.x).toBeGreaterThanOrEqual(caps.x - 0.5);
    expect(r.x + r.width).toBeLessThanOrEqual(caps.x + caps.width + 0.5);
    expect(r.width).toBeGreaterThanOrEqual(44);
  }
  await context.close();
});

test('«Organizar» trae a nota e pechase con «Feito»', async ({browser}) => {
  const {context, page} = await abrir(browser);
  await page.getByRole('button', {name: /^Gardar páxina/}).first().click();
  await page.getByRole('button', {name: 'Organizar', exact: true}).click();
  const sheet = page.locator('.m3-sheet.fixed');
  await expect(sheet).toBeVisible();
  const alto = (await sheet.boundingBox()).height;
  await page.locator('.shelf-note').click();
  await page.locator('#reference-note').fill('Asemblea de canteiros en Vigo');
  await page.locator('.note-save').click();
  await expect(page.locator('.shelf-note.filled')).toContainText('Asemblea de canteiros');
  expect((await sheet.boundingBox()).height).toBeCloseTo(alto, 0);
  await page.locator('.shelf-done').click();
  await expect(sheet).toHaveCount(0);
  await context.close();
});

test('o marco do recorte nace lonxe dos bordos de xestos', async ({browser}) => {
  const {context, page} = await abrir(browser);
  await page.getByRole('button', {name: 'Estoxo'}).click();
  await page.getByRole('button', {name: /Recortar fragmento/}).click();
  await page.waitForTimeout(600);
  const r = await page.locator('.crop-frame').boundingBox();
  expect(r.x).toBeGreaterThanOrEqual(24);
  expect(412 - (r.x + r.width)).toBeGreaterThanOrEqual(24);
  await context.close();
});

test('arrastrar o recorte só despraza: nin disposición nova nin cambio de tamaño', async ({browser}) => {
  const {context, page} = await abrir(browser);
  await page.getByRole('button', {name: 'Estoxo'}).click();
  await page.getByRole('button', {name: /Recortar fragmento/}).click();
  await page.waitForTimeout(600);
  const se = await page.locator('.crop-handle.se').boundingBox();
  await page.mouse.move(se.x + se.width / 2, se.y + se.height / 2);
  await page.mouse.down();
  await page.mouse.move(se.x - 80, se.y - 120, {steps: 8});
  await page.mouse.up();
  await page.waitForTimeout(300);
  const frame = page.locator('.crop-frame');
  const before = await frame.boundingBox();
  const size = () => frame.evaluate(n => n.style.width + ' ' + n.style.height);
  const sizeBefore = await size();
  const cdp = await context.newCDPSession(page);
  await cdp.send('Performance.enable');
  const layouts = async () => (await cdp.send('Performance.getMetrics')).metrics.find(m => m.name === 'LayoutCount').value;
  const start = await layouts();
  await page.mouse.move(before.x + before.width / 2, before.y + before.height / 2);
  await page.mouse.down();
  for (let i = 1; i <= 20; i++) await page.mouse.move(before.x + before.width / 2 + i * 2, before.y + before.height / 2 + i * 2);
  const moved = await layouts() - start;
  await page.mouse.up();
  expect(moved).toBe(0);
  expect(await size()).toBe(sizeBefore);
  const after = await frame.boundingBox();
  expect(after.x).toBeGreaterThan(before.x + 20);
  expect(after.y).toBeGreaterThan(before.y + 20);
  expect(after.width).toBeCloseTo(before.width, 1);
  // O veo segue a deixar o oco exactamente baixo o marco.
  const hole = await page.locator('.crop-dim').evaluate(n => n.style.clipPath);
  expect(hole).toContain('evenodd');
  await context.close();
});

test('os bordos do recorte axústanse con toques e teclado sen arrastrar', async ({browser}) => {
  const {context, page} = await abrir(browser);
  await page.getByRole('button', {name: 'Estoxo'}).click();
  await page.getByRole('button', {name: /Recortar fragmento/}).click();
  const frame = page.locator('.crop-frame');
  const width = async () => (await frame.boundingBox()).width;
  await page.getByRole('button', {name: 'Axustar bordos'}).click();
  await expect(page.locator('#crop-steps')).toBeVisible();
  await page.getByRole('combobox', {name: 'Bordo que queres axustar'}).selectOption('e');
  const before = await width();
  await page.getByRole('button', {name: 'Reducir polo bordo escollido'}).click();
  await expect.poll(width).toBeLessThan(before - 2);
  const reduced = await width();
  await page.getByRole('button', {name: 'Ampliar polo bordo escollido'}).click();
  await expect.poll(width).toBeGreaterThan(reduced + 2);
  await expect(page.getByRole('status')).toContainText('Bordo dereito');
  const handle = page.getByRole('button', {name: 'Bordo dereito'});
  await handle.focus();
  const keyboardBefore = await width();
  await page.keyboard.press('ArrowLeft');
  await expect.poll(width).toBeLessThan(keyboardBefore - 2);
  await page.keyboard.press('ArrowRight');
  await expect.poll(width).toBeGreaterThan(keyboardBefore - 1);
  await context.close();
});

test('os controis do recorte caben en 320 px sen tapar as accións', async ({browser}) => {
  const {context, page} = await abrir(browser, 320);
  await page.getByRole('button', {name: 'Estoxo'}).click();
  await page.getByRole('button', {name: /Recortar fragmento/}).click();
  await page.getByRole('button', {name: 'Axustar bordos'}).click();
  const controls = page.locator('.crop-steps');
  const bounds = await controls.boundingBox();
  expect(bounds.x).toBeGreaterThanOrEqual(0);
  expect(bounds.x + bounds.width).toBeLessThanOrEqual(320);
  await expect(page.getByRole('button', {name: 'Cancelar', exact: true})).toBeVisible();
  await expect(page.getByRole('button', {name: 'Recortar', exact: true})).toBeVisible();
  await page.getByRole('combobox', {name: 'Bordo que queres axustar'}).selectOption('s');
  await page.getByRole('button', {name: 'Reducir polo bordo escollido'}).click();
  await expect(page.locator('.crop-bar [role=status]')).toContainText('Bordo inferior');
  await context.close();
});

test('o recorte ampliado deixa mover o papel con dous dedos e estender o marco no bordo', async ({browser}) => {
  const {context, page} = await abrir(browser);
  await page.getByRole('button', {name: 'Estoxo'}).click();
  await page.getByRole('button', {name: /Recortar fragmento/}).click();
  const view = page.locator('.viewer-viewport');
  await expect(page.locator('.crop-frame')).toBeVisible();
  // Reduce the initial selection so its right handle remains reachable after zoom.
  const east = await page.locator('.crop-handle.e').boundingBox();
  await page.mouse.move(east.x + east.width / 2, east.y + east.height / 2);
  await page.mouse.down();
  await page.mouse.move(165, east.y + east.height / 2, {steps: 8});
  await page.mouse.up();
  await page.mouse.dblclick(15, 400);
  await expect(page.locator('.facsimile-stage')).toHaveClass(/zoomed/);
  await expect.poll(() => view.evaluate(n => n.scrollHeight - n.clientHeight)).toBeGreaterThan(100);
  await expect.poll(() => view.evaluate(n => n.scrollWidth - n.clientWidth)).toBeGreaterThan(100);

  const selection = () => page.locator('.crop-frame').evaluate(n => {
    const image=document.querySelector('.facsimile img').getBoundingClientRect(),frame=n.getBoundingClientRect();
    return frame.width/image.width;
  });
  const initialWidth = await selection(), beforeEdge = await view.evaluate(n => n.scrollLeft);
  const handle = await page.locator('.crop-handle.e').boundingBox();
  await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
  await page.mouse.down();
  await page.mouse.move(405, handle.y + handle.height / 2, {steps: 8});
  await page.waitForTimeout(450);
  await page.mouse.up();
  await expect.poll(() => view.evaluate(n => n.scrollLeft)).toBeGreaterThan(beforeEdge + 15);
  expect(await selection()).toBeGreaterThan(initialWidth + .02);

  const cdp = await context.newCDPSession(page);
  const touch = (type, points) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: points.map(([id,x,y]) => ({id,x,y}))});
  const before = await view.evaluate(n => ({x:n.scrollLeft,y:n.scrollTop}));
  const widthBeforePinch=await page.locator('.facsimile').evaluate(n=>n.style.width);
  await touch('touchStart', [[1,165,450],[2,245,450]]);
  await touch('touchMove', [[1,151,438],[2,231,438]]);
  await page.waitForTimeout(32);
  expect(await page.locator('.facsimile').evaluate(n=>n.style.width)).toBe(widthBeforePinch);
  expect(await page.locator('.facsimile').evaluate(n=>n.style.transform)).not.toBe('');
  for (let step=2;step<=5;step++) await touch('touchMove', [[1,165-step*14,450-step*12],[2,245-step*14,450-step*12]]);
  await touch('touchEnd', []);
  await expect(page.locator('.facsimile')).toHaveCSS('transform','none');
  await expect.poll(() => view.evaluate(n => n.scrollLeft)).toBeGreaterThan(before.x + 30);
  await expect.poll(() => view.evaluate(n => n.scrollTop)).toBeGreaterThan(before.y + 20);
  await expect(page.locator('.crop-frame')).toBeVisible();
  await context.close();
});

test('Desfacer conserva a páxina orixinal, nota e cartafol aínda despois de xirar', async ({browser}) => {
  const {context,page}=await abrir(browser,390);
  try {
    await expect(page.locator('.viewer-page-count')).toHaveText('Imaxe 2');
    await page.getByRole('button',{name:'Estoxo'}).click();
    await page.getByRole('button',{name:'Nota de referencia'}).click();
    await page.locator('#reference-note').fill('Pista que pertence exclusivamente a páxina 2');
    await page.locator('.note-save').click();
    await page.getByRole('button',{name:'Organizar',exact:true}).click();
    const sheet=page.locator('.m3-sheet.fixed');
    await sheet.getByRole('button',{name:'Novo cartafol'}).click();
    await sheet.getByRole('textbox',{name:'Nome do cartafol'}).fill('Pistas de investigación');
    await sheet.getByRole('button',{name:'Crear',exact:true}).click();
    const folder=sheet.locator('.shelf-pick').filter({hasText:'Pistas de investigación'}).first();
    await expect(folder).toContainText('1 páxina');
    await sheet.getByRole('button',{name:'Feito',exact:true}).click();
    await page.getByRole('button',{name:'Quitar de Gardados',exact:true}).click();
    await page.getByRole('alertdialog').getByRole('button',{name:'Quitar as dúas'}).click();
    await expect(page.getByRole('button',{name:'Desfacer',exact:true})).toBeVisible();
    await page.getByRole('button',{name:'Seguinte',exact:true}).click();
    await expect(page.locator('.viewer-page-count')).toHaveText('Imaxe 3');
    await page.getByRole('button',{name:'Desfacer',exact:true}).click();
    await expect(page.locator('.viewer-page-count')).toHaveText('Imaxe 3');
    await expect(page.getByRole('button',{name:'Gardar páxina',exact:true})).toBeVisible();
    await page.setViewportSize({width:320,height:690});
    await page.goto(site.url+'#screen=saved');
    await page.evaluate(()=>document.documentElement.style.fontSize='18.4px');
    await page.locator('.archive-shelf-row').filter({hasText:'Pistas de investigación'}).click();
    await expect(page.locator('.archive-native-hit')).toHaveCount(1);
    await expect(page.locator('.archive-native-hit')).toHaveAttribute('data-page-key','900001|2');
    await expect(page.getByText('Pista que pertence exclusivamente a páxina 2')).toBeVisible();
    const row=page.locator('.archive-sort-row');
    expect(await row.evaluate(el=>el.querySelector('.m3-menu-anchor').getBoundingClientRect().right<=el.getBoundingClientRect().right+.5)).toBe(true);
    await page.getByRole('button',{name:'Seleccionar',exact:true}).click();
    const bar=page.locator('.archive-pick-bar');
    expect(await bar.evaluate(el=>[...el.querySelectorAll('button')].every(b=>{const r=b.getBoundingClientRect();return r.left>=12&&r.right<=innerWidth-12&&r.height>=44&&r.width>=44}))).toBe(true);
  } finally {await context.close()}
});

test('o visor táctil permite ampliar e copiar o texto de toda a páxina', async ({browser, browserName}) => {
  const {context,page}=await abrir(browser,390);
  try {
    if (browserName === 'webkit') {
      // Playwright WebKit non admite eses permisos: comproba o texto cun portapapeis simulado.
      await page.evaluate(() => {
        let copied = '';
        Object.defineProperty(navigator, 'clipboard', {configurable:true, value:{
          writeText: async value => { copied = value }, readText: async () => copied,
        }});
      });
    } else await context.grantPermissions(['clipboard-read','clipboard-write']);
    const img=page.locator('.facsimile img.ready');
    await expect(img).toBeVisible();
    const before=(await img.boundingBox()).width;
    await page.getByRole('button',{name:'Accións desta páxina'}).click();
    await page.getByRole('button',{name:'Achegar',exact:true}).click();
    await expect.poll(async()=>(await img.boundingBox()).width).toBeGreaterThan(before);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await page.getByRole('button',{name:'Estoxo'}).click();
    await page.getByRole('button',{name:/Ler e copiar texto/}).click();
    await expect(page.locator('.ocr-text')).toHaveText('O mestre canteiro');
    await page.getByRole('button',{name:'Copiar texto',exact:true}).click();
    await expect(page.getByRole('status').filter({hasText:'Texto copiado'})).toBeVisible();
    expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe('O mestre canteiro');
  } finally {await context.close()}
});
