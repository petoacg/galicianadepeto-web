// 22 dec: as portadas «respiran» só mentres veñen. As que xa estaban no teléfono chegaban antes de que a pantalla
// rematase de montarse, o aviso de chegada perdíase e quedaban latexando sen fin; e ao volver do visor empezaban outra vez.
import {test, expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {serve} from './servidor.mjs';
import {simulate} from './galiciana.mjs';

let site;
test.beforeAll(async () => { site = await serve(fileURLToPath(new URL(process.env.GDP_SITE ?? '../', import.meta.url))); });
test.afterAll(async () => { await site?.close(); });

const papel = '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="170"><rect width="120" height="170" fill="#ddd"/></svg>';
async function preparar(context) {
  await simulate(context, []);
  await context.route(/object-miniature/, route => route.fulfill({contentType: 'image/svg+xml', body: papel, headers: {'Cache-Control': 'max-age=86400'}}));
  // As portadas dese día xa se viron: o seu enderezo está gardado no teléfono.
  await context.addInitScript(() => { const ler = Storage.prototype.getItem; Storage.prototype.getItem = function (k) { return ler.call(this, k) ?? (String(k).startsWith('gdpeto-portada-') ? '9' + String(k).slice(15) : null); }; });
}
/** Portadas xa cargadas que seguen latexando. */
const latexando = page => page.evaluate(() => [...document.querySelectorAll('.day-page-issue img')].filter(i => i.complete && i.naturalWidth && i.getAnimations().some(a => a.effect.getTiming().iterations === Infinity)).length);
const cargadas = page => page.evaluate(() => [...document.querySelectorAll('.day-page-issue img')].filter(i => i.complete && i.naturalWidth).length);

test('unha portada que xa chegou non segue latexando, nin volve empezar ao regresar do visor', async ({page, context}) => {
  await preparar(context);
  await page.goto(site.url + '#screen=day&date=1925-02-03');
  await expect.poll(() => cargadas(page)).toBeGreaterThan(3); await page.waitForTimeout(400);
  expect(await latexando(page), 'na primeira visita').toBe(0);
  for (let volta = 1; volta <= 3; volta++) {
    await page.evaluate(() => { window.__vistas = new Set([...document.querySelectorAll('.day-page-issue img')].filter(i => i.complete && i.naturalWidth).map(i => i.src)); });
    await page.locator('.day-page-issue').nth(1).click(); await expect(page.locator('.native-viewer')).toBeVisible(); await page.waitForTimeout(500);
    // Conta as xa vistas que empezan a latexar ao volver, aínda que logo paren.
    await page.evaluate(() => { window.__latexos = 0; document.addEventListener('animationstart', e => { if (e.animationName === 'gdp-breathe' && e.target.matches('.day-page-issue img') && __vistas.has(e.target.src)) window.__latexos++; }, true); });
    await page.goBack(); await expect.poll(() => cargadas(page)).toBeGreaterThan(3); await page.waitForTimeout(400);
    expect(await latexando(page), `volta ${volta}`).toBe(0);
    expect(await page.evaluate(() => window.__latexos), `volta ${volta}: empezaron outra vez`).toBe(0);
  }
});

test('unha portada latexa mentres vén e para ao chegar, tamén a que aínda non chegara ao volver do visor', async ({page, context}) => {
  await preparar(context);
  const pendentes = []; let deixar = false;
  await context.route(/object-miniature/, async route => { if (!deixar) await new Promise(ok => pendentes.push(ok)); await route.fulfill({contentType: 'image/svg+xml', body: papel}).catch(() => {}); });
  const agardan = () => page.evaluate(() => [...document.querySelectorAll('.day-page-issue img')].slice(0, 4).map(i => i.getAnimations().some(a => a.animationName === 'gdp-breathe' && a.playState === 'running')));
  await page.goto(site.url + '#screen=day&date=1925-02-03');
  await expect.poll(agardan).toEqual([true, true, true, true]);
  await page.locator('.day-page-issue').nth(1).click(); await expect(page.locator('.native-viewer')).toBeVisible(); await page.waitForTimeout(500);
  await page.goBack(); await expect.poll(agardan, 'ao volver seguen vindo').toEqual([true, true, true, true]);
  deixar = true; for (const ok of pendentes) ok();
  await expect.poll(() => cargadas(page)).toBeGreaterThan(3); await expect.poll(agardan, 'xa chegaron').toEqual([false, false, false, false]);
});
