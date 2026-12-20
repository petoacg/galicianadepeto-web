import {test, expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {serve} from './servidor.mjs';
import {obra, simulate} from './galiciana.mjs';
const root=fileURLToPath(new URL(process.env.GDP_SITE??'../',import.meta.url));
let site;
test.beforeAll(async()=>{site=await serve(root)});
test.afterAll(async()=>{await site?.close()});
for(const width of [320,412]) for(const lang of ['gl','es']) test(`páxinas accesibles a ${width} en ${lang} con texto ampliado`,async({page,context})=>{
 await simulate(context,[]);
 await page.setViewportSize({width,height:740});
 await page.addInitScript(lang=>{localStorage.setItem('ui_language',lang);globalThis.gdpAppsScriptEndpoint='https://gdpeto-api-test.europe-southwest1.run.app/exec';const original=window.matchMedia.bind(window);window.matchMedia=q=>/display-mode:\s*standalone/.test(q)?original('all'):original(q)},lang);
 if(process.env.GDP_VITE_REVIEW){
  await page.addInitScript({path:'../pwa/experiments/apps-script-reference/alto.js'});
  await page.addInitScript({path:'../pwa/experiments/apps-script-reference/transport.js'});
 }
 await page.goto(site.url);
 await page.evaluate(()=>{for(const n of [12,13,14,16,20,22,24])document.documentElement.style.setProperty(`--sp-${n}`,`${n*1.15}px`)});
 const search=page.getByRole('textbox',{name:lang==='gl'?'A túa busca':'Tu búsqueda'});
 await search.fill('mestre canteiro');await search.press('Enter');
 await page.locator('.hit').first().click();
 await expect(page.locator('h1.viewer-title')).toContainText(obra.title);
 await page.getByRole('button',{name:lang==='gl'?'Buscar no documento':'Buscar en el documento'}).click();
 const group=page.getByRole('group',{name:lang==='gl'?'Páxinas con coincidencias':'Páginas con coincidencias'});
 await expect(group.locator('.doc-pages-label')).toHaveText(lang==='gl'?'Páxinas:':'Páginas:');
 const chips=group.locator('button');await expect(chips).toHaveText(['2','5']);
 for(const chip of await chips.all()){
  await chip.scrollIntoViewIfNeeded();
  const box=await chip.boundingBox();expect(box.width).toBeGreaterThanOrEqual(44);expect(box.height).toBeGreaterThanOrEqual(44);
  expect(box.x).toBeGreaterThanOrEqual(0);expect(box.x+box.width).toBeLessThanOrEqual(width);
 }
 await chips.last().click();
 await expect(page.getByText(lang==='gl'?'Páxina 5 de 6':'Página 5 de 6')).toBeVisible();
});
