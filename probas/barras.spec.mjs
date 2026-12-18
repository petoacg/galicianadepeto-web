// Barras opacas nas pantallas táctiles (DESIGN.md › Arranque, 13 dic), tamén na app instalada:
// o 14 dic a barra de abaixo seguía ao 82 % porque as regras de `display-mode: standalone` eran máis concretas.
import {test, expect, devices} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {serve} from './servidor.mjs';
import {simulate} from './galiciana.mjs';

const root = fileURLToPath(new URL(process.env.GDP_SITE ?? '../', import.meta.url));
let site;
test.beforeAll(async () => { site = await serve(root); });
test.afterAll(async () => { await site?.close(); });

// Substitúe só a condición standalone e conserva as de ancho, contraste e tema.
async function simulateStandalone(page) {
  const count = await page.evaluate(() => {
    let count = 0;
    function walk(rules) {
      for (const rule of rules) {
        if (rule instanceof CSSMediaRule && rule.media.mediaText.includes('display-mode: standalone')) {
          rule.media.mediaText = rule.media.mediaText.replaceAll('(display-mode: standalone)', '(min-width: 0px)');
          count++;
        }
        if (rule.cssRules) walk(rule.cssRules);
      }
    }
    for (const sheet of document.styleSheets) {
      if (!sheet.href || new URL(sheet.href).origin === location.origin) walk(sheet.cssRules);
    }
    return count;
  });
  expect(count).toBeGreaterThan(0);
}

test.describe('Android instalado', () => {
  test.use({userAgent: devices['Pixel 7'].userAgent});
  for (const theme of ['dark', 'light']) test(`as pestanas da PWA Android comparten a cor da franxa do sistema (${theme})`, async ({page, context}) => {
    await simulate(context, []);
    await page.addInitScript(t => localStorage.setItem('ui_theme', t), theme);
    await page.goto(site.url);
    const nav = page.locator('.bottom-nav');
    await expect(nav).toBeVisible();
    await simulateStandalone(page);
    const manifest = await (await page.request.get(site.url + 'manifest.webmanifest')).json();
    const [r, g, b] = manifest.theme_color.slice(1).match(/../g).map(hex => parseInt(hex, 16));
    for (const name of ['Explorar', 'Gardados', 'Buscar']) {
      await nav.getByRole('button', {name, exact: true}).tap();
      await expect(nav).toHaveCSS('background-color', `rgb(${r}, ${g}, ${b})`);
      await expect(nav).toHaveCSS('background-image', 'none');
      await expect(nav).toHaveCSS('backdrop-filter', 'none');
      expect(await nav.evaluate(el => getComputedStyle(el).boxShadow)).not.toContain('inset');
      await expect(nav.locator('button[aria-current="page"]')).toHaveCSS('color', 'rgb(240, 240, 235)');
      await expect(nav.locator('button:not([aria-current])').first()).toHaveCSS('color', 'rgb(190, 194, 193)');
    }
  });
});

test('a WebAPK de Chrome 133 usa o fondo negro da franxa do sistema', async ({browser}) => {
  const context = await browser.newContext({...devices['Pixel 7'],
    userAgent: devices['Pixel 7'].userAgent.replace(/Chrome\/[\d.]+/, 'Chrome/133.0.0.0')});
  try {
    await simulate(context, []);
    const page = await context.newPage();
    await page.goto(site.url);
    const nav = page.locator('.bottom-nav');
    await expect(nav).toBeVisible();
    await simulateStandalone(page);
    await expect(nav).toHaveCSS('background-color', 'rgb(0, 0, 0)');
    await expect(nav).toHaveCSS('background-image', 'none');
  } finally { await context.close(); }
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
      await simulateStandalone(page);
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

for (const width of [360, 412]) test(`navegación principal ao pé da pantalla a ${width} px`, async ({page, context}) => {
  await page.setViewportSize({width, height: 860});
  await simulate(context, []);
  await page.goto(site.url);
  const nav = page.locator('.bottom-nav:visible');
  for (const [label, screen] of [['Explorar', 'explore'], ['Gardados', 'saved'], ['Buscar', 'home']]) {
    const tab = nav.getByRole('button', {name: label, exact: true});
    await tab.tap();
    await expect(nav).toHaveCount(1);
    await expect(nav.locator('[aria-current="page"]')).toHaveCount(1);
    await expect(tab).toHaveAttribute('aria-current', 'page');
    await expect.poll(() => new URLSearchParams(page.url().split('#')[1]).get('screen') || 'home').toBe(screen);
    await expect.poll(() => nav.evaluate(el => Math.abs(el.getBoundingClientRect().bottom - innerHeight))).toBeLessThanOrEqual(1);
  }
});
