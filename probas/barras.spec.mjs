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
    const surface = theme === 'light' ? 'rgb(252, 252, 249)' : 'rgb(33, 36, 37)';
    await expect(page.locator('meta[name=theme-color]')).toHaveAttribute('content', theme === 'dark' ? manifest.theme_color : '#FCFCF9');
    for (const name of ['Explorar', 'Gardados', 'Buscar']) {
      await nav.getByRole('button', {name, exact: true}).tap();
      await expect(nav).toHaveCSS('background-color', surface);
      await expect(nav).toHaveCSS('background-image', 'none');
      await expect(nav).toHaveCSS('backdrop-filter', 'none');
      expect(await nav.evaluate(el => getComputedStyle(el).boxShadow)).not.toContain('inset');
      await expect(nav.locator('button[aria-current="page"]')).toHaveCSS('color', theme === 'light' ? 'rgb(32, 35, 35)' : 'rgb(240, 240, 235)');
      await expect(nav.locator('button:not([aria-current])').first()).toHaveCSS('color', theme === 'light' ? 'rgb(80, 86, 88)' : 'rgb(190, 194, 193)');
    }
  });
});

test('Axustes cambia a barra e a zona segura en directo, e segue o sistema só ao elixilo', async ({page, context}) => {
  await simulate(context, []);
  await page.emulateMedia({colorScheme:'light'});
  await page.goto(site.url + '#screen=about');
  const summary = page.locator('summary').filter({hasText:'Tema'});
  await summary.click();
  await simulateStandalone(page);
  const surface = page.locator('.bottom-nav');
  const check = async light => {
    const inset = await page.locator('#root').evaluate(el => getComputedStyle(el, '::after').backgroundColor);
    expect(inset).toBe(light ? 'rgb(252, 252, 249)' : 'rgb(33, 36, 37)');
    await expect(surface).toHaveCSS('background-color', light ? 'rgb(252, 252, 249)' : 'rgb(33, 36, 37)');
    await expect(page.locator('meta[name=theme-color]')).toHaveAttribute('content', light ? '#FCFCF9' : '#212425');
    await expect(page.locator('meta[name=apple-mobile-web-app-status-bar-style]')).toHaveAttribute('content', light ? 'default' : 'black');
    await expect(page.locator('html')).toHaveCSS('color-scheme', light ? 'light' : 'dark');
  };
  await check(false);
  await page.getByRole('button',{name:'Claro',exact:true}).click();
  await page.emulateMedia({colorScheme:'dark'}); await check(true);
  await page.getByRole('button',{name:'Escuro',exact:true}).click(); await check(false);
  await page.getByRole('button',{name:'Como o teléfono',exact:true}).click();
  await page.emulateMedia({colorScheme:'light'}); await check(true);
  await page.emulateMedia({colorScheme:'dark'}); await check(false);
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
