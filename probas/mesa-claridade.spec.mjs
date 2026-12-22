import {test, expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {readdir,readFile} from 'node:fs/promises';
import {serve} from './servidor.mjs';
import {obra, simulate} from './galiciana.mjs';

const root=fileURLToPath(new URL(process.env.GDP_SITE??'../',import.meta.url));
let site;
test.beforeAll(async()=>{site=await serve(root)});
test.afterAll(async()=>{await site.close()});
const route=`#screen=viewer&path=${obra.path}&page=2&imageId=7002&title=${encodeURIComponent(obra.title)}`;

test.describe('confirmación de carga do Subliñador',()=>{
 test.use({serviceWorkers:'block'});
 test('anuncia a carga do seu módulo sen cambiar a altura da cápsula',async({page,context})=>{
 await simulate(context,[]);
 let release,seen=false;const gate=new Promise(resolve=>release=resolve);
 const passageChunk=await (async()=>{for(const name of await readdir(`${root}/assets`))if(name.startsWith('c-')&&(await readFile(`${root}/assets/${name}`,'utf8')).includes('Subliñado gardado'))return name;return undefined})();
 expect(passageChunk,'production asset containing the Subliñador').toBeTruthy();
 await page.route(`**/assets/${passageChunk}`,async request=>{seen=true;await gate;await request.continue()});
 await page.goto(site.url+route);await page.locator('.facsimile img.ready').first().waitFor();
 const capsule=page.locator('.viewer-bottom'),button=page.getByRole('button',{name:'Subliñador'}),height=await capsule.evaluate(element=>element.getBoundingClientRect().height);
 await button.click();await expect.poll(()=>seen,{timeout:5000}).toBe(true);
 await expect(button).toHaveAttribute('aria-busy','true');await expect(button).toHaveAccessibleName('Abrindo o Subliñador…');
 await expect(button.locator('.passage-load-progress')).toBeVisible();
 expect(await capsule.evaluate(element=>element.getBoundingClientRect().height)).toBe(height);
 release();await expect(page.locator('.passage-layer.editing')).toBeVisible();
 await expect(page.locator('.passage-loading-button')).toHaveCount(0);
 });
});

for(const scale of [1,1.15]) for(const lang of ['gl','es']) test(`os contadores e o folio caben a 320 (${lang}, ${scale})`,async({page,context})=>{
 await simulate(context,[]);
 await page.setViewportSize({width:320,height:680});
 if(lang==='es')await page.addInitScript(()=>localStorage.setItem('ui_language','es'));
 await page.goto(site.url+route);
 await page.locator('.facsimile img.ready').first().waitFor();
 await page.evaluate(scale=>{for(const n of [12,13,14,16,20,22,24])document.documentElement.style.setProperty(`--sp-${n}`,`${n*scale}px`)},scale);
 const count=page.locator('.viewer-page-count');
 await expect(count).toHaveAttribute('title',lang==='gl'?'Ir á páxina':'Ir a la página');
 await expect(count).toHaveCSS('text-decoration-line','underline');
 const pen=page.locator('.research-tools .pen');
 await pen.click();
 await expect(page.locator('.desk-name')).toHaveText(lang==='gl'?'Arrastra no texto':'Arrastra sobre el texto');
 const fits=async locator=>{for(const b of await locator.evaluateAll(buttons=>buttons.filter(b=>b.offsetParent).map(button=>{const r=button.getBoundingClientRect();return {x:r.x,w:r.width,h:r.height}}))){expect(b.w).toBeGreaterThanOrEqual(43.99);expect(b.h).toBeGreaterThanOrEqual(35.99);expect(b.x).toBeGreaterThanOrEqual(0);expect(b.x+b.w).toBeLessThanOrEqual(320.1)}};
 await fits(page.locator('.viewer-footer button'));
 const b=await page.locator('.passage-layer.editing').boundingBox();await page.mouse.move(b.x+b.width*.2,b.y+b.height*.2);await page.mouse.down();await page.mouse.move(b.x+b.width*.5,b.y+b.height*.3,{steps:3});await page.mouse.up();
 const snack=page.locator('.m3-snackbar:not([aria-hidden])');
 await expect(snack).toContainText(lang==='gl'?'Subliñado gardado':'Subrayado guardado');
 await expect(snack.getByRole('button',{name:lang==='gl'?'Desfacer':'Deshacer'})).toBeVisible();
 await fits(snack.locator('button'));
 await pen.click();
 await count.click();
 await expect(page.getByRole('alertdialog',{name:lang==='gl'?'Ir á páxina':'Ir a la página'})).toBeVisible();
});

test('Nota gardada non duplica o Subliñador cando está á vista',async({page,context})=>{
 await simulate(context,[]);await page.goto(site.url+route);
 await page.locator('.facsimile img.ready').first().waitFor();
 await page.getByRole('button',{name:'Estoxo'}).click();
 await page.getByRole('button',{name:'Nota de referencia'}).click();
 await page.locator('#reference-note').fill('Pista gardada');
 await page.locator('.note-editor>.toolbar').getByRole('button',{name:'Gardar',exact:true}).click();
 const snack=page.locator('.m3-snackbar');await expect(snack).toContainText('Nota gardada');
 await expect(snack.getByRole('button',{name:'Subliñador'})).toHaveCount(0);
 await expect(page.locator('.research-tools').getByRole('button',{name:'Subliñador'})).toBeVisible();
 await expect(snack.getByRole('button',{name:'Organizar'})).toBeVisible();
});

test.describe('Recorte con rede simulada',()=>{
 test.use({serviceWorkers:'block'});
 test('O recorte anúnciase como preparación antes de descargar',async({page,context})=>{
 await simulate(context,[]);
 await page.goto(site.url+route);await page.locator('.facsimile img.ready').first().waitFor();
 await page.getByRole('button',{name:'Estoxo'}).click();await page.getByRole('button',{name:'Recortar fragmento'}).click();
 await page.evaluate(()=>{const fetchOriginal=window.fetch;let release;const gate=new Promise(resolve=>{release=resolve});window.__releaseCrop=release;window.fetch=async (...args)=>{await gate;return fetchOriginal(...args)}});
 await page.getByRole('button',{name:'Recortar',exact:true}).click();
 const snack=page.locator('.m3-snackbar:not([aria-hidden=true])');
 await expect(snack).toContainText('Preparando o recorte');
 await expect(snack).not.toContainText('Gardando o fragmento');
 await page.evaluate(()=>window.__releaseCrop());
 // The simulated Cloud Run gateway now serves the original (GET /image): the crop is made once the download is let through.
 await expect(page.getByRole('dialog',{name:'Recorte de prensa'})).toBeVisible();
});

});

// 20 dec (Pedro): «la imagen del visor jamás se mueve de altura por nada», and the Mesa keeps its size while the Subliñador is used.
test('o Subliñador non move a páxina nin cambia o tamaño da Mesa en ningún paso',async({page,context})=>{
 await page.addInitScript(()=>localStorage.setItem('gdp_zoom_hint','1'));
 await simulate(context,[]);await page.goto(site.url+route);
 await page.locator('.facsimile img.ready').first().waitFor();
 await page.getByRole('button',{name:'Buscar na páxina'}).click();
 await page.getByRole('textbox',{name:'Buscar nesta páxina'}).fill('canteiro');await page.keyboard.press('Enter');
 const where=()=>page.evaluate(()=>[document.querySelector('.facsimile'),document.querySelector('.viewer-bottom')].map(e=>{const r=e.getBoundingClientRect();return [r.top,r.height,r.width].map(Math.round)}));
 await page.waitForTimeout(300);
 const before=await where(),pen=page.locator('.research-tools .pen'),layer=page.locator('.passage-layer');
 const steps=[];
 await pen.click();await page.locator('.passage-layer.editing').waitFor();steps.push(await where());
 let b=await layer.boundingBox();
 await page.mouse.move(b.x+b.width*.1,b.y+b.height*.3);await page.mouse.down();await page.mouse.move(b.x+b.width*.45,b.y+b.height*.36,{steps:5});await page.mouse.up();
 await expect(layer.locator('i')).toHaveCount(1);steps.push(await where());
 // The pen stays on after saving (20 dec, Pedro's video).
 await expect(pen).toHaveAttribute('aria-pressed','true');
 const mark=await layer.locator('i').boundingBox();await page.mouse.click(mark.x+mark.width/2,mark.y+mark.height/2);
 await expect(page.locator('.m3-snackbar:not([aria-hidden])')).toContainText('Subliñado 1 de 1');steps.push(await where());
 await page.locator('.m3-snackbar:not([aria-hidden])').getByRole('button',{name:'Quitar este subliñado'}).click();
 await expect(layer.locator('i')).toHaveCount(0);steps.push(await where());
 await expect(page.locator('.facsimile-stage.zoomed')).toHaveCount(0);
 for(const step of steps)expect(step).toEqual(before);
 // Nothing in the Mesa comes or goes: the same buttons, in the same places.
 await expect(page.locator('.viewer-bottom .passages')).toHaveCount(0);
});
