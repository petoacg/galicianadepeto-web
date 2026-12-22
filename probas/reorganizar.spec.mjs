// Pedro, 14 dic: «que cuando se entre en una carpeta y se vuelva atrás al principal de Gardados, que no se cambie el
// orden de las carpetas ya fijo, pero que añada la opción de reorganizar y mover las carpetas arriba, abajo o dentro de otras».
import {test, expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {serve} from './servidor.mjs';
import {simulate} from './galiciana.mjs';

const root = fileURLToPath(new URL(process.env.GDP_SITE ?? '../', import.meta.url));
let site;
test.beforeAll(async () => { site = await serve(root); });
test.afterAll(async () => { await site?.close(); });
const resultados = '#screen=search&preset=' + encodeURIComponent(JSON.stringify({query: 'mestre canteiro', fullText: true}));

test('crear cartafol conserva o nome se falla o almacenamento e permite reintentar', async ({page,context}) => {
  await simulate(context, []); await page.goto(site.url + resultados);
  await page.getByRole('button',{name:/^Gardar páxina/}).first().click();
  await expect(page.getByRole('button',{name:/^Quitar de Gardados/}).first()).toBeVisible();
  await page.goto(site.url + '#screen=saved');
  await page.getByRole('button',{name:'Novo cartafol'}).first().click();
  const dialog=page.getByRole('alertdialog'), input=dialog.getByRole('textbox');
  await input.fill('Arquivo familiar');
  await page.evaluate(()=>{const original=IDBObjectStore.prototype.put;let failed=false;IDBObjectStore.prototype.put=function(value,key){if(key==='preferences'&&!failed){failed=true;throw new DOMException('Full','QuotaExceededError')}return original.call(this,value,key)}});
  await input.press('Enter');
  await expect(dialog.getByRole('alert')).toBeVisible(); await expect(input).toHaveValue('Arquivo familiar'); await expect(input).toBeFocused();
  await dialog.getByRole('button',{name:'Crear'}).click();
  await expect(dialog).toHaveCount(0); await expect(page.getByRole('button',{name:/^Arquivo familiar/})).toBeVisible();
});

test('crear cartafol informa mentres garda e conserva o diálogo ao premer Escape', async ({page,context}) => {
  await simulate(context, []); await page.goto(site.url + resultados);
  await page.getByRole('button',{name:/^Gardar páxina/}).first().click();
  await expect(page.getByRole('button',{name:/^Quitar de Gardados/}).first()).toBeVisible();
  await page.goto(site.url + '#screen=saved'); await page.getByRole('button',{name:'Novo cartafol'}).first().click();
  const dialog=page.getByRole('alertdialog'); await dialog.getByRole('textbox').fill('Memoria');
  await page.evaluate(()=>{const desc=Object.getOwnPropertyDescriptor(IDBTransaction.prototype,'oncomplete');let delayed=false;Object.defineProperty(IDBTransaction.prototype,'oncomplete',{...desc,set(fn){if(!delayed&&this.mode==='readwrite'){delayed=true;return desc.set.call(this,e=>setTimeout(()=>fn.call(this,e),1000))}return desc.set.call(this,fn)}})});
  await dialog.getByRole('button',{name:'Crear'}).click(); await expect(dialog.getByRole('status')).toHaveText('Gardando…');
  await page.keyboard.press('Escape'); await expect(dialog).toBeVisible();
  await expect(dialog).toHaveCount(0); await expect(page.getByRole('button',{name:/^Memoria/})).toBeVisible();
});

test('renomear conserva o nome e a navegación se falla e permite reintentar', async ({page,context}) => {
  await simulate(context, []); await page.goto(site.url + resultados);
  await page.getByRole('button',{name:/^Gardar páxina/}).first().click();
  await expect(page.getByRole('button',{name:/^Quitar de Gardados/}).first()).toBeVisible();
  await page.goto(site.url + '#screen=saved'); await page.getByRole('button',{name:'Novo cartafol'}).first().click();
  const dialog=page.getByRole('alertdialog'); await dialog.getByRole('textbox').fill('Origem');
  await dialog.getByRole('button',{name:'Crear'}).click(); await expect(dialog).toHaveCount(0);
  await page.getByRole('button',{name:/^Origem/}).click(); await expect(page).toHaveURL(/folder=Origem/);
  await page.getByRole('button',{name:'Opcións do cartafol'}).click(); await page.getByRole('menuitem',{name:'Renomear'}).click();
  const input=dialog.getByRole('textbox'); await input.fill('Destino');
  await page.evaluate(()=>{const original=IDBObjectStore.prototype.put;let failed=false;IDBObjectStore.prototype.put=function(value,key){if(key==='preferences'&&!failed){failed=true;throw new DOMException('Full','QuotaExceededError')}return original.call(this,value,key)}});
  await input.press('Enter'); await expect(dialog.getByRole('alert')).toBeVisible();
  await expect(input).toHaveValue('Destino'); await expect(input).toBeFocused(); await expect(page).toHaveURL(/folder=Origem/);
  await input.press('Enter'); await expect(dialog).toHaveCount(0); await expect(page).toHaveURL(/folder=Destino/);
  await expect(page.locator('.page-title h1')).toHaveText('Destino');
  await page.goBack(); await expect(page.getByRole('button',{name:/^Destino/})).toBeVisible();
});

test('a orde dos cartafoles non cambia ao entrar e volver; Reorganizar sobe, baixa e move dentro', async ({page, context}) => {
  await simulate(context, []);
  await page.goto(site.url + resultados); await page.getByRole('button', {name: /^Gardar páxina/}).first().click();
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
  await page.getByRole('button', {name: /^Quintas/}).click();
  await expect(page.locator('.page-title h1')).toHaveText('Quintas');
  await page.goBack();
  await expect(rows).toHaveText(['Conde', 'Gilberto', 'Quintas']);

  await page.getByRole('button', {name: 'Reorganizar'}).click();
  await page.getByRole('button', {name: 'Subir «Quintas»'}).click();
  await expect(rows).toHaveText(['Conde', 'Quintas', 'Gilberto']);
  await page.getByRole('button', {name: 'Mover «Gilberto» a…'}).click();
  // 14 dec (Pedro's video): a sheet, not a menu running off the screen. It shows where the cartafol lives, not tappable.
  const move = page.getByRole('dialog', {name: 'Mover «Gilberto»'});
  await expect(move.getByRole('button', {name: /^Primeiro nivel/})).toHaveCount(0);
  await move.evaluate(el => Promise.all(el.getAnimations().map(a => a.finished)));
  const box = await move.boundingBox(), view = page.viewportSize();
  expect(box.y).toBeGreaterThanOrEqual(0); expect(box.y + box.height).toBeLessThanOrEqual(view.height + 1);
  // Interrupt a destination's closing animation by tapping its opener again.
  // Cancelling the reopened sheet must not execute the old destination.
  await move.getByRole('button', {name: /^Conde/}).click();
  await expect(move).toHaveClass(/leaving/);
  await page.getByRole('button', {name: 'Mover «Gilberto» a…'}).evaluate(el=>el.click());
  await expect(move).not.toHaveClass(/leaving/);
  await move.getByRole('button',{name:'Cancelar'}).click();
  await expect(move).toHaveCount(0);
  await expect(rows).toHaveText(['Conde', 'Quintas', 'Gilberto']);
  await page.getByRole('button', {name: 'Mover «Gilberto» a…'}).click();
  await expect(move).toBeVisible();
  await move.getByRole('button', {name: /^Conde/}).click();
  await expect(rows).toHaveText(['Conde', 'Quintas']);
  await page.getByRole('button', {name: 'Feito'}).click();
  await page.reload();
  await expect(rows).toHaveText(['Conde', 'Quintas']);
  await page.getByRole('button', {name: /^Conde/}).click();
  await expect(page.getByRole('button', {name: /^Gilberto/})).toBeVisible();
  // Inside a cartafol the sheet offers «Primeiro nivel» and marks the cartafol it lives in, not tappable.
  await page.getByRole('button', {name: 'Reorganizar'}).click();
  await page.getByRole('button', {name: 'Mover «Gilberto» a…'}).click();
  const inner = page.getByRole('dialog', {name: 'Mover «Gilberto»'});
  await expect(inner.getByRole('button', {name: /^Primeiro nivel/})).toBeEnabled();
  await expect(inner.getByRole('button', {name: /^Conde.*Está aquí/})).toBeDisabled();
  await page.keyboard.press('Escape'); await expect(inner).toHaveCount(0);
});

test('Reorganizar a 320 px non parte un nome curto en dúas liñas', async ({page, context}) => {
  await page.setViewportSize({width: 320, height: 720});
  await simulate(context, []);
  await page.goto(site.url + resultados); await page.getByRole('button', {name: /^Gardar páxina/}).first().click();
  await expect(page.getByRole('button', {name: /^Quitar de Gardados/}).first()).toBeVisible();
  await page.goto(site.url + '#screen=saved');
  for (const n of ['Prensa', 'Fotografías']) {
    await page.getByRole('button', {name: 'Novo cartafol'}).first().click();
    await page.getByRole('alertdialog').getByRole('textbox').fill(n);
    await page.getByRole('alertdialog').getByRole('button', {name: 'Crear'}).click();
    await expect(page.getByRole('button', {name: new RegExp('^' + n)})).toBeVisible();
  }
  await page.getByRole('button', {name: 'Reorganizar'}).click();
  const names = page.locator('.archive-arrange-row .archive-folder-row-name>span:first-child');
  await expect(names).toHaveText(['Prensa', 'Fotografías']);
  const lines = await names.evaluateAll(els => els.map(el => Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight))));
  expect(lines).toEqual([1, 1]);
  const tools = await page.locator('.archive-arrange-tools button').evaluateAll(els => els.map(el => { const r = el.getBoundingClientRect(); return Math.min(r.width, r.height); }));
  expect(Math.min(...tools)).toBeGreaterThanOrEqual(48);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});
