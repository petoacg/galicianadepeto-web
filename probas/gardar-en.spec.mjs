// Pedro, 14 dic: «Engadir a Conde» saía por unha regra que non se vía. O aviso é sempre «Páxina gardada · Organizar»,
// e na folla «Gardar en» o cartafol no que estás traballando vai primeiro, a un toque, sen repetirse debaixo.
import {test, expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {serve} from './servidor.mjs';
import {simulate} from './galiciana.mjs';

const root = fileURLToPath(new URL(process.env.GDP_SITE ?? '../', import.meta.url));
let site;
test.beforeAll(async () => { site = await serve(root); });
test.afterAll(async () => { await site?.close(); });
const resultados = '#screen=search&preset=' + encodeURIComponent(JSON.stringify({query: 'mestre canteiro', fullText: true}));

test('etiquetas de cartafoles con nomes parecidos marcan a súa propia caixa', async ({page,context}) => {
  await simulate(context, []);
  await page.goto(site.url + resultados);
  await page.getByRole('button',{name:/^Gardar páxina/}).first().click();
  await page.goto(site.url + '#screen=saved');
  for (const name of ['A B','A-B']) {
    await page.getByRole('button',{name:'Novo cartafol',exact:true}).first().click();
    await page.getByRole('alertdialog').getByRole('textbox').fill(name);
    await page.getByRole('alertdialog').getByRole('button',{name:'Crear'}).click();
    await expect(page.locator('.archive-shelf-row').filter({hasText:name}).first()).toBeVisible();
  }
  await page.goto(site.url + resultados);
  await page.getByRole('button',{name:/^Quitar de Gardados/}).first().click();
  await page.getByRole('button',{name:/^Gardar páxina/}).first().click();
  await page.getByRole('button',{name:'Organizar',exact:true}).click();
  const sheet=page.getByRole('dialog',{name:'Organizar'});
  const a=sheet.locator('label.shelf-pick').filter({hasText:'A B'});
  const b=sheet.locator('label.shelf-pick').filter({hasText:'A-B'});
  const aId=await a.getAttribute('for'),bId=await b.getAttribute('for');
  expect(aId).not.toBe(bId);
  await b.click();
  await expect(sheet.locator(`input[id="${bId}"]`)).toBeChecked();
  await expect(sheet.locator(`input[id="${aId}"]`)).not.toBeChecked();
});

test('gardar despois de estar nun cartafol ofrece Organizar, co cartafol actual primeiro', async ({page, context}) => {
  await simulate(context, []);
  await page.goto(site.url + resultados); await page.getByRole('button', {name: /^Gardar páxina/}).first().click();
  await expect(page.getByRole('button', {name: /^Quitar de Gardados/}).first()).toBeVisible();
  await page.goto(site.url + '#screen=saved');
  await page.getByRole('button', {name: 'Novo cartafol', exact: true}).click();
  await page.getByRole('alertdialog').getByRole('textbox').fill('Conde');
  await page.getByRole('alertdialog').getByRole('button', {name: 'Crear'}).click();
  await page.locator('.archive-shelf-row', {hasText: 'Conde'}).click(); await expect(page).toHaveURL(/folder=Conde/);
  await page.goto(site.url + resultados); await expect(page.locator('.hit').first()).toBeVisible();
  await page.getByRole('button', {name: /^Gardar páxina/}).first().click();
  await expect(page.getByRole('button', {name: 'Organizar', exact: true})).toBeVisible();
  await expect(page.getByRole('button', {name: /^Engadir a/})).toHaveCount(0);
  await page.getByRole('button', {name: 'Organizar', exact: true}).click();
  const actual = page.getByRole('checkbox', {name: 'Conde (cartafol actual)'});
  await actual.check(); await expect(actual).toBeChecked();
  await expect(page.locator('.shelf-sheet-group .shelf-pick', {hasText: 'Conde'})).toHaveCount(0);
});

// 17 dec: a única excepción, decidida por Pedro: a primeira vez que se garda algo, o aviso di onde queda
// («A túa primeira páxina. Está en Gardados · Organizar»); desde a segunda, «Páxina gardada · Organizar».
test('o primeiro gardado di onde queda; os seguintes, «Páxina gardada»', async ({page, context}) => {
  await simulate(context, []);
  await page.goto(site.url + resultados);
  const gardar = page.getByRole('button', {name: /^Gardar páxina/}).first();
  await gardar.click();
  await expect(page.getByText('A túa primeira páxina. Está en Gardados')).toBeVisible();
  await expect(page.getByRole('button', {name: 'Organizar', exact: true})).toBeVisible();
  await page.getByRole('button', {name: /^Quitar de Gardados/}).first().click();
  await gardar.click();
  await expect(page.getByText('Páxina gardada', {exact: true})).toBeVisible();
});
test('retirar en lote é atómico se falla o almacenamento', async ({page,context}) => {
 await simulate(context, []); await page.goto(site.url + resultados);
 await page.getByRole('button',{name:/^Gardar páxina/}).first().click();
 await expect(page.getByRole('button',{name:/^Quitar de Gardados/})).toHaveCount(1);
 await page.getByRole('button',{name:/^Gardar páxina/}).first().click();
 await expect(page.getByRole('button',{name:/^Quitar de Gardados/})).toHaveCount(2);
 await page.goto(site.url + '#screen=saved'); await page.getByRole('button',{name:/^Todo o gardado/}).click();
 await page.getByRole('button',{name:'Seleccionar',exact:true}).click(); await page.getByRole('button',{name:/^Seleccionar todas/}).click();
 await page.locator('.archive-pick-bar').getByRole('button',{name:'Cartafol'}).click();
 await page.getByRole('button',{name:'Novo cartafol'}).click(); await page.getByRole('textbox',{name:'Nome do cartafol'}).fill('Lote'); await page.getByRole('button',{name:'Crear',exact:true}).click();
 const check=page.locator('.shelf-row',{hasText:'Lote'}).getByRole('checkbox'); await expect(check).toBeChecked(); await expect(page.locator('.folder-sheet-add')).toHaveCount(0);
 const read = () => page.evaluate(() => new Promise((resolve,reject) => {const r=indexedDB.open('galiciana-de-peto',1);r.onerror=()=>reject(r.error);r.onsuccess=()=>{const db=r.result, t=db.transaction('state'), q=t.objectStore('state').get('preferences');q.onsuccess=()=>resolve(JSON.stringify(q.result.fav_folder_map));q.onerror=()=>reject(q.error);t.oncomplete=()=>db.close()}}));
 const before=await read();
 await page.evaluate(() => {const put=IDBObjectStore.prototype.put;let failed=false;IDBObjectStore.prototype.put=function(value,key){if(key==='preferences'&&!failed){failed=true;throw new DOMException('Full','QuotaExceededError')}return put.call(this,value,key)}});
 await check.click(); await expect(page.locator('.folder-sheet-error')).toBeVisible(); await expect(check).toBeChecked(); expect(await read()).toBe(before);
 await check.uncheck(); await expect(check).not.toBeChecked(); await expect.poll(read).not.toBe(before);
});
