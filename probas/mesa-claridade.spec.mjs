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
 const passageChunk=await (async()=>{for(const name of await readdir(`${root}/assets`))if(name.startsWith('c-')&&(await readFile(`${root}/assets/${name}`,'utf8')).includes('Toca ou arrastra para subliñar'))return name;return undefined})();
 expect(passageChunk,'production asset containing the Subliñador').toBeTruthy();
 await page.route(`**/assets/${passageChunk}`,async request=>{seen=true;await gate;await request.continue()});
 await page.goto(site.url+route);await page.locator('.facsimile img.ready').first().waitFor();
 const capsule=page.locator('.viewer-bottom'),button=page.getByRole('button',{name:'Subliñador'}),height=await capsule.evaluate(element=>element.getBoundingClientRect().height);
 await button.click();await expect.poll(()=>seen,{timeout:5000}).toBe(true);
 await expect(button).toHaveAttribute('aria-busy','true');await expect(button).toHaveAccessibleName('Abrindo o Subliñador…');
 await expect(button.locator('.passage-load-progress')).toBeVisible();
 expect(await capsule.evaluate(element=>element.getBoundingClientRect().height)).toBe(height);
 release();await expect(page.locator('.passages.editing')).toBeVisible();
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
 await page.locator('.research-tools button').first().click();
 async function draw(y){const b=await page.locator('.passage-layer.editing').boundingBox();await page.mouse.move(b.x+b.width*.2,b.y+b.height*y);await page.mouse.down();await page.mouse.move(b.x+b.width*.5,b.y+b.height*(y+.1),{steps:3});await page.mouse.up()}
 await draw(.2);
 await expect(page.getByLabel(lang==='gl'?'Engadir subliñado':'Añadir subrayado')).toContainText(lang==='gl'?'Novo':'Nuevo');
 await page.getByLabel(lang==='gl'?'Engadir subliñado':'Añadir subrayado').click();
 await draw(.5);
 const editing=await page.getByRole('group',{name:lang==='gl'?'Subliñados':'Subrayados'}).locator('button').evaluateAll(buttons=>buttons.map(button=>{const r=button.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}}));
 for(const b of editing){expect(b.w).toBeGreaterThanOrEqual(43.99);expect(b.h).toBeGreaterThanOrEqual(43.99);expect(b.x).toBeGreaterThanOrEqual(0);expect(b.x+b.w).toBeLessThanOrEqual(320.1);expect(Math.abs(b.y-editing[0].y)).toBeLessThan(1)}
 await page.locator('.passage-save').click();
 const group=page.getByRole('group',{name:lang==='gl'?'Subliñados':'Subrayados'});
 const marker=group.getByRole('button',{name:lang==='gl'?'Subliñado 1 de 2':'Subrayado 1 de 2'});
 await expect(marker.locator('svg.svg-icon[aria-hidden=true]')).toHaveAttribute('width','14');
 const boxes=await group.locator('button').evaluateAll(buttons=>buttons.map(button=>{const r=button.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}}));
 expect(boxes).toHaveLength(6);
 for(const b of boxes){expect(b.w).toBeGreaterThanOrEqual(43.99);expect(b.h).toBeGreaterThanOrEqual(43.99);expect(b.x).toBeGreaterThanOrEqual(0);expect(b.x+b.w).toBeLessThanOrEqual(320.1);expect(Math.abs(b.y-boxes[0].y)).toBeLessThan(1)}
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
 await expect(page.getByText('Non se puido recortar o fragmento.',{exact:false})).toBeVisible();
 await expect(page.getByRole('button',{name:'Reintentar'})).toBeVisible();
});

});
