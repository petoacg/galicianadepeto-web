// 17 dec: nun libro a páxina impresa 1 é a imaxe 3. A cápsula di «Páx. 1 · 3/6», e «Ir á páxina» leva á páxina
// impresa e di a que imaxe vai. Sen número impreso (ou igual ao da imaxe), a cápsula queda como sempre: «Páx. 2 / 6».
import {test, expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {serve} from './servidor.mjs';
import {simulate, obra} from './galiciana.mjs';

const root = fileURLToPath(new URL(process.env.GDP_SITE ?? '../', import.meta.url));
let site;
test.beforeAll(async () => { site = await serve(root); });
test.afterAll(async () => { await site?.close(); });

// O índice da obra xa no dispositivo, coas dúas primeiras imaxes sen número (cuberta e garda).
const indice = {[obra.path]: {title: obra.title, hasText: true, printed: true, pages: Array.from({length: obra.pages}, (_, i) =>
  ({position: i + 1, imageId: String(7001 + i), ...(i >= 2 ? {label: String(i - 1)} : {})}))}};
const visor = page => `#screen=viewer&path=${obra.path}&page=${page}&imageId=${7000 + page}&title=${encodeURIComponent(obra.title)}`;

async function abrir(browser, page) {
  const context = await browser.newContext({viewport: {width: 412, height: 860}});
  await simulate(context, []);
  await context.addInitScript(works => { if (!localStorage.getItem('gdp-works')) localStorage.setItem('gdp-works', JSON.stringify(works)); }, indice);
  const tab = await context.newPage();
  await tab.goto(site.url + visor(page));
  await expect(tab.locator('.facsimile img.ready')).toBeVisible();
  return {context, tab};
}

test('a cápsula di primeiro o número impreso e «Ir á páxina» vai a el', async ({browser}) => {
  const {context, tab} = await abrir(browser, 3);
  try {
    const contador = tab.locator('.viewer-page-count');
    await expect(contador).toHaveText('Páx. 1 · 3/6');
    await expect(contador).toHaveAccessibleName('Páx. 1 · 3/6, ir á páxina');
    await expect(contador).toHaveAccessibleDescription('Páxina 1 segundo Galiciana, imaxe 3 de 6');
    await expect(tab).toHaveTitle(/páx\. 1 · imaxe 3/);
    await expect(tab.locator('.facsimile')).toHaveAccessibleName(/Páxina 1 segundo Galiciana, imaxe 3 de 6/);
    await contador.click();
    await tab.keyboard.type('2');
    await expect(tab.locator('.m3-field-help')).toHaveText('Imaxe 4 de 6');
    await tab.keyboard.press('Enter');
    await expect(contador).toHaveText('Páx. 2 · 4/6');
  } finally { await context.close(); }
});

test('sen número impreso, a cápsula conta só imaxes', async ({browser}) => {
  const {context, tab} = await abrir(browser, 2);
  try {
    const contador = tab.locator('.viewer-page-count');
    await expect(contador).toHaveText('Páx. 2 / 6');
    await expect(contador).toHaveAccessibleName('Páx. 2 / 6, ir á páxina');
  } finally { await context.close(); }
});

test('o historial conserva o número impreso e a posición da imaxe', async ({browser}) => {
  const {context, tab}=await abrir(browser,3);
  try {
    await tab.evaluate(()=>localStorage.setItem('gdpeto-reading-history-on','1'));
    await tab.reload();
    await expect(tab.locator('.viewer-page-count')).toHaveText('Páx. 1 · 3/6');
    await expect.poll(()=>tab.evaluate(()=>JSON.parse(localStorage.getItem('gdpeto-reading-history')||'[]')[0]?.label)).toBe('1');
    await tab.goto(site.url+'#screen=history');
    await expect(tab.locator('.history-open').first()).toContainText('Páxina 1 · imaxe 3');
    await tab.locator('.history-open').first().click();
    await expect(tab.locator('.viewer-page-count')).toHaveText('Páx. 1 · 3/6');
  } finally {await context.close();}
});
