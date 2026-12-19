// Interrupt real viewer layers while their CSS/WAAPI motion is still running.
import {test,expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {serve} from './servidor.mjs';
import {obra,simulate} from './galiciana.mjs';

const root=fileURLToPath(new URL(process.env.GDP_SITE??'../',import.meta.url));
let site;
test.beforeAll(async()=>{site=await serve(root)});
test.afterAll(async()=>{await site?.close()});
test.use({serviceWorkers:'block'});
const viewer=`#screen=viewer&path=${obra.path}&page=2&imageId=7002&title=${encodeURIComponent(obra.title)}`;
async function open(browser){
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'no-preference'});
 await context.addInitScript(()=>{const original=matchMedia.bind(window);window.matchMedia=q=>/display-mode:\s*standalone/.test(q)?original('all'):original(q)});
 await simulate(context,[]);const page=await context.newPage();await page.goto(site.url+viewer);await page.locator('.native-viewer').waitFor();
 await page.getByRole('button',{name:'Accións desta páxina'}).waitFor();return {context,page};
}
for(const interruption of [90,210])test(`Escape interrompe Estoxo na entrada aos ${interruption} ms`,async({browser})=>{
 const {context,page}=await open(browser);const trigger=page.getByRole('button',{name:'Accións desta páxina'});
 await trigger.click();const sheet=page.locator('.m3-sheet');await expect(sheet).toBeVisible();await page.waitForTimeout(interruption);
 const before=await sheet.evaluate(e=>({y:e.getBoundingClientRect().y,h:e.getBoundingClientRect().height}));
 await page.keyboard.press('Escape');await expect(sheet).toHaveCount(0);await expect(trigger).toBeFocused();
 expect(before.y).toBeGreaterThan(0);expect(before.y).toBeLessThan(page.viewportSize().height);await context.close();
});
test('cinco cambios de sentido en menos dun segundo rematan no último estado e deixan o fondo usable',async({browser})=>{
 const {context,page}=await open(browser);const trigger=page.getByRole('button',{name:'Accións desta páxina'});
 for(let i=0;i<5;i++){
  if(i===0||!(await page.locator('.m3-sheet').count())){await trigger.click();await page.locator('.m3-sheet').waitFor()}
  else {await page.keyboard.press('Escape');await page.waitForTimeout(24);await trigger.click()}
  await page.waitForTimeout(28);
 }
 await expect(page.locator('.m3-sheet')).toBeVisible();
 await page.keyboard.press('Escape');await expect(page.locator('.m3-sheet')).toHaveCount(0);
 await trigger.click();await expect(page.locator('.m3-sheet')).toBeVisible();await page.keyboard.press('Escape');await expect(page.locator('.m3-sheet')).toHaveCount(0);
 await expect(page.locator('.viewer-viewport')).toBeVisible();await context.close();
});
test('a folla en saída reabre desde o disparador, sen esperar a que remate',async({browser})=>{
 const {context,page}=await open(browser);const trigger=page.getByRole('button',{name:'Accións desta páxina'});
 await trigger.click();const sheet=page.locator('.m3-sheet');await expect(sheet).toBeVisible();
 await page.keyboard.press('Escape');await page.waitForTimeout(55);await trigger.click();
 await expect(sheet).toBeVisible();await expect(sheet).not.toHaveClass(/leaving/);
 await page.keyboard.press('Escape');await expect(sheet).toHaveCount(0);await context.close();
});
