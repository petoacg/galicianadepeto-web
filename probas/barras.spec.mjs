// Barras opacas nas pantallas táctiles (DESIGN.md › Arranque, 13 dic), tamén na app instalada:
// o 14 dic a barra de abaixo seguía ao 82 % porque as regras de `display-mode: standalone` eran máis concretas.
import {test, expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {serve} from './servidor.mjs';
import {simulate} from './galiciana.mjs';

const root = fileURLToPath(new URL(process.env.GDP_SITE ?? '../', import.meta.url));
let site;
test.beforeAll(async () => { site = await serve(root); });
test.afterAll(async () => { await site?.close(); });

for (const theme of ['dark', 'light']) test(`a barra de abaixo é opaca no móbil coa app instalada (${theme})`, async ({browser}) => {
  const context = await browser.newContext({viewport: {width: 412, height: 860}, isMobile: true, hasTouch: true});
  await simulate(context, []); await context.addInitScript(t => localStorage.setItem('ui_theme', t), theme);
  const page = await context.newPage();
  await page.goto(site.url); await expect(page.locator('.bottom-nav')).toBeVisible();
  // Chromium non deixa emular `display-mode`: as súas regras actívanse a man, no mesmo sitio da folla.
  const rules = await page.evaluate(() => { let k = 0; const walk = list => { for (const r of list) { if (r instanceof CSSMediaRule && /^\(display-mode: ?standalone\)$/.test(r.media.mediaText)) { r.media.mediaText = 'all'; k++ } if (r.cssRules) walk(r.cssRules) } }; for (const s of document.styleSheets) { try { walk(s.cssRules) } catch { /* outra orixe */ } } return k; });
  expect(rules).toBeGreaterThan(0);
  const nav = await page.locator('.bottom-nav').evaluate(n => { const s = getComputedStyle(n); return {color: s.backgroundColor, blur: s.backdropFilter}; });
  expect(nav.color).toMatch(/^rgb\(/); expect(nav.blur).toBe('none');
  await context.close();
});

// DESIGN.md › Arranque (learn-taste, 14 dic): as catro barras compróbanse coa app instalada e en pantalla completa,
// non só no navegador, porque dúas veces se viron ben no navegador e transparentes na app.
const barras = [['.page-title', '#screen=history'], ['.tab-root-bar', '#screen=saved'], ['.archive-section-bar', '#screen=backup'], ['.bottom-nav', '#screen=home']];
for (const theme of ['dark', 'light']) for (const mode of ['instalada', 'pantalla completa']) test(`as catro barras son opacas no móbil (${mode}, ${theme})`, async ({browser}) => {
  const context = await browser.newContext({viewport: {width: 412, height: 860}, isMobile: true, hasTouch: true});
  await simulate(context, []); await context.addInitScript(t => localStorage.setItem('ui_theme', t), theme);
  for (const [bar, hash] of barras) {
    const page = await context.newPage();
    await page.goto(site.url + hash); await expect(page.locator(bar).first()).toBeVisible();
    if (mode === 'instalada') {
      const rules = await page.evaluate(() => { let k = 0; const walk = list => { for (const r of list) { if (r instanceof CSSMediaRule && /^\(display-mode: ?standalone\)$/.test(r.media.mediaText)) { r.media.mediaText = 'all'; k++ } if (r.cssRules) walk(r.cssRules) } }; for (const s of document.styleSheets) { try { walk(s.cssRules) } catch { /* outra orixe */ } } return k; });
      expect(rules).toBeGreaterThan(0);
    } else {
      await page.locator(bar).first().click({position: {x: 2, y: 2}, force: true});
      await page.evaluate(() => document.documentElement.requestFullscreen()); await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(true);
    }
    const s = await page.locator(bar).first().evaluate(n => { const c = getComputedStyle(n); return {color: c.backgroundColor, blur: c.backdropFilter}; });
    expect(s.color, `${bar} en ${hash}`).toMatch(/^rgb\(/); expect(s.blur, `${bar} en ${hash}`).toBe('none');
    await page.close();
  }
  await context.close();
});
