// Atrás no teléfono (DESIGN.md › Movemento, regra 12): o que está aberto por riba péchase coa petición de peche do sistema, sen
// deixar un paso no historial, para que o xesto non ensine unha foto vella da páxina. Un toque no bordo non é un toque na folla.
import {test, expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {serve} from './servidor.mjs';
import {obra, simulate} from './galiciana.mjs';

let site;
test.beforeAll(async () => { site = await serve(fileURLToPath(new URL(process.env.GDP_SITE ?? '../', import.meta.url))); });
test.afterAll(async () => { await site?.close(); });
const ruta = `#screen=viewer&path=${obra.path}&page=2&imageId=7002&title=${encodeURIComponent(obra.title)}`;

async function abrir(page, context) {
  await simulate(context, []); await page.goto(site.url + ruta);
  await page.locator('.facsimile img.ready').first().waitFor(); await page.waitForTimeout(500);
  const cdp = await context.newCDPSession(page), toque = (type, p) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: p ? [{x: p[0], y: p[1], id: 0}] : []});
  return async (...puntos) => { await toque('touchStart', puntos[0]); for (const p of puntos.slice(1)) { await page.waitForTimeout(16); await toque('touchMove', p); } await toque('touchEnd'); };
}
const lapis = page => page.locator('.research-tools .pen');
async function subliñar(page, dedo) {
  await lapis(page).click(); await page.locator('.passage-layer.editing').waitFor();
  const b = await page.locator('.facsimile').boundingBox(), p = (x, y) => [b.x + b.width * x, b.y + b.height * y];
  await dedo(p(.2, .3), p(.4, .32), p(.7, .35)); await expect(page.locator('.passage-layer i')).toHaveCount(1);
}

test('Atrás apaga o Subliñador sen paso no historial, e o subliñado non desaparece nin un fotograma', async ({page, context}) => {
  const dedo = await abrir(page, context), pasos = await page.evaluate(() => history.length);
  await subliñar(page, dedo);
  expect(await page.evaluate(() => [history.length, !!history.state?.gdpOverlay])).toEqual([pasos, false]);
  const vistos = await page.evaluate(() => new Promise(ok => {
    const s = [], c = performance.now(); window.__atras();
    const m = () => { s.push(document.querySelectorAll('.passage-layer i').length); if (performance.now() - c < 500) requestAnimationFrame(m); else ok(s); }; m();
  }));
  expect(Math.min(...vistos)).toBe(1);
  await expect(lapis(page)).toHaveAttribute('aria-pressed', 'false');
  expect(await page.evaluate(() => [location.hash.includes('page=2'), window.__abertos.length])).toEqual([true, 0]);
});

test('sen CloseWatcher, Atrás apágao como antes', async ({page, context}) => {
  await page.addInitScript(() => { delete window.CloseWatcher; });
  const dedo = await abrir(page, context); await subliñar(page, dedo);
  expect(await page.evaluate(() => !!history.state?.gdpOverlay)).toBe(true);
  await page.evaluate(() => history.back());
  await expect(lapis(page)).toHaveAttribute('aria-pressed', 'false'); await expect(page.locator('.passage-layer i')).toHaveCount(1);
  expect(await page.evaluate(() => location.hash)).toContain('page=2');
});

test('cada Atrás pecha só a capa de arriba, e pechar pola app non deixa ningunha petición á espera', async ({page, context}) => {
  await abrir(page, context); const pasos = await page.evaluate(() => history.length);
  await page.getByRole('button', {name: 'Estoxo'}).click(); const folla = page.locator('.m3-sheet').first(); await expect(folla).toBeVisible();
  expect(await page.evaluate(() => window.__atras())).toBe(true);
  await expect(page.locator('.m3-sheet:not([aria-hidden])')).toHaveCount(0);
  await lapis(page).click(); await page.locator('.passage-layer.editing').waitFor(); await lapis(page).click();
  await expect(lapis(page)).toHaveAttribute('aria-pressed', 'false');
  expect(await page.evaluate(() => [window.__abertos.length, history.length])).toEqual([0, pasos]);
});

test('un toque no bordo non agocha os mandos; no medio da folla, si', async ({page, context}) => {
  const dedo = await abrir(page, context), ancho = page.viewportSize().width, quieto = page.locator('.app.quiet');
  for (const x of [8, ancho - 8]) { await dedo([x, 400]); await page.waitForTimeout(500); await expect(quieto).toHaveCount(0); }
  await dedo([ancho / 2, 400]); await expect(quieto).toHaveCount(1);
});

test('ao volver co xesto, Inicio xa ten a lectura nova no primeiro fotograma', async ({page, context}) => {
  await simulate(context, []); await page.goto(site.url); await page.waitForTimeout(700);
  await page.evaluate(h => { location.hash = h; }, ruta); await page.locator('.facsimile img.ready').first().waitFor(); await page.waitForTimeout(700);
  const visto = await page.evaluate(() => new Promise(ok => {
    Object.defineProperty(PopStateEvent.prototype, 'hasUAVisualTransition', {configurable: true, get: () => true});
    const mira = () => { const t = document.querySelector('.native-continue'); if (document.querySelector('.native-home')) ok(t?.textContent ?? 'sen tarxeta'); else requestAnimationFrame(mira); };
    history.back(); requestAnimationFrame(mira);
  }));
  expect(visto).toMatch(/Páxina\s2|Páx/); expect(visto).toContain('2');
});
