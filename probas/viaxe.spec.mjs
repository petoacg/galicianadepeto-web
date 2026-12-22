// Ir e volver (DESIGN.md › Movemento): as pantallas son follas sobre unha mesa. Entrar trae a nova por riba, volver aparta a de
// arriba, as pestanas fúndense e a portada tocada viaxa sempre. Mídese cada fotograma, desde o toque ata que todo está quieto.
import {test, expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {serve} from './servidor.mjs';
import {paxinaJpeg, simulate} from './galiciana.mjs';

let site;
test.beforeAll(async () => { site = await serve(fileURLToPath(new URL(process.env.GDP_SITE ?? '../', import.meta.url))); });
test.afterAll(async () => { await site?.close(); });
test.use({serviceWorkers: 'block', viewport: {width: 412, height: 839}, isMobile: true, hasTouch: true});

const agora = Date.now();
const lecturas = [{path: '900001', title: 'Boletín de proba', imageId: '7002', position: 2, at: agora}];
const gardadas = Array.from({length: 24}, (_, i) => ({title: `Folla de proba ${i}`, path: i ? String(1000 + i) : '900001', pos: i ? 1 : 3, imageId: i ? String(50000 + i) : '7003', parentTitle: '', at: agora - i * 1000, date: '1910-01-02', snippets: []}));
const resultados = '#screen=search&preset=' + encodeURIComponent(JSON.stringify({query: 'mestre canteiro', fullText: true}));
// Dous extractos na mesma páxina, para «Ver 1 máis».
const dousExtractos = '<html><body><div class="navegacion_resultados">1 al 1 de 1</div><div class="nav_registros"><div class="nav_registro"><span class="titulo">El Pueblo Gallego</span><div class="unidad_textual"><a href="grupo.do?path=900001&amp;posicion=2&amp;idImagen=7002">Páxina 2</a><ul class="texto_ocurrencias"><li>O primeiro canteiro</li><li>Outro canteiro na páxina</li></ul></div></div></div></body></html>';
async function abrir(page, context, hash = '', opcións = {}) {
  await simulate(context, [], () => 0, opcións);
  await context.route(/object-miniature/, r => r.fulfill({contentType: 'image/jpeg', body: Buffer.from(paxinaJpeg, 'base64'), headers: {'access-control-allow-origin': '*'}}));
  await page.goto(site.url + '#screen=legal');
  await page.evaluate(([favs, ler]) => new Promise((ok, mal) => {
    localStorage.setItem('gdpeto-reading-history-on', '1'); localStorage.setItem('gdpeto-reading-history', JSON.stringify(ler));
    const abre = indexedDB.open('galiciana-de-peto', 1);
    abre.onupgradeneeded = () => abre.result.createObjectStore('state');
    abre.onsuccess = () => { const t = abre.result.transaction('state', 'readwrite'); t.objectStore('state').put({fav_json: {type: 'STRING', values: [JSON.stringify(favs)]}, last_reading: {type: 'STRING', values: [JSON.stringify({path: '900001', title: 'Boletín de proba', pos: 2, imageId: '7002', at: Date.now()})]}}, 'preferences'); t.oncomplete = () => { abre.result.close(); ok(); }; t.onerror = () => mal(t.error); };
  }), [gardadas, lecturas]);
  await page.goto('about:blank'); await page.goto(site.url + hash); await page.waitForTimeout(900);
}
/** Fotograma a fotograma: onde está a pantalla real e a copia da que marcha, canto se ven e se queda algún oco sen nada. */
const gravar = page => page.evaluate(() => {
  const x = el => new DOMMatrixReadOnly(getComputedStyle(el).transform).m41, vese = el => Number(getComputedStyle(el).opacity);
  window.__serie = []; const comezo = performance.now();
  const mira = () => {
    const main = document.getElementById('main'), copia = document.querySelector('.page-copy'), voo = document.querySelector('.cover-flight'), folla = document.querySelector('#main .facsimile');
    window.__serie.push({main: Math.round(x(main)), luz: vese(main), copia: copia && Math.round(x(copia)), luzCopia: copia && vese(copia), voo: !!voo, luzVoo: voo && vese(voo), folla: folla && vese(folla), avisos: document.querySelectorAll('.m3-snackbar').length});
    if (performance.now() - comezo < 1300) requestAnimationFrame(mira);
  };
  requestAnimationFrame(mira);
});
const serie = async page => { await page.waitForTimeout(1500); return page.evaluate(() => window.__serie); };
/** Algo ocupa a pantalla en todo momento: nunca se ve o fondo só. */
const senOcos = s => s.forEach(f => expect(Math.max(f.luz, f.luzCopia ?? 0, f.voo ? f.luzVoo : 0), JSON.stringify(f)).toBeGreaterThan(.7));
const quieta = async page => { await expect(page.locator('.page-copy,.page-shade,.cover-flight')).toHaveCount(0); await expect(page.locator('#main')).toHaveCSS('opacity', '1'); await expect(page.locator('#main')).toHaveCSS('transform', 'none'); await expect(page.locator('#main')).not.toHaveCSS('pointer-events', 'none'); };
const axustes = page => page.getByRole('button', {name: 'Axustes'}).first();

test('entrar trae a pantalla nova por riba e volver apártaa polo mesmo lado', async ({page, context}) => {
  await abrir(page, context); await gravar(page); await axustes(page).tap();
  const vai = await serie(page); senOcos(vai); await quieta(page);
  expect(Math.max(...vai.map(f => f.main))).toBeGreaterThan(100);           // entra desde a dereita
  expect(Math.min(...vai.map(f => f.copia ?? 0))).toBeLessThan(-30);        // a de abaixo cede un pouco
  await gravar(page); await page.locator('.page-title .icon-button').first().tap();
  const volve = await serie(page); senOcos(volve); await quieta(page);
  expect(Math.max(...volve.map(f => f.copia ?? 0))).toBeGreaterThan(200);   // marcha por onde veu
  expect(Math.min(...volve.map(f => f.main))).toBeLessThan(-20);            // e a de abaixo xa estaba
  await expect(page.locator('.native-home')).toBeVisible();
});

test('as pestanas fúndense, sen ir a un lado', async ({page, context}) => {
  await abrir(page, context); await gravar(page); await page.locator('.bottom-nav button').nth(1).tap();
  const s = await serie(page); senOcos(s); await quieta(page);
  expect(s.every(f => Math.abs(f.main) < 2 && Math.abs(f.copia ?? 0) < 2)).toBe(true);
  expect(s.some(f => f.luzCopia !== null && f.luzCopia < .6)).toBe(true);
});

test('o Atrás que xa moveu o teléfono non se move outra vez', async ({page, context}) => {
  await abrir(page, context); await axustes(page).tap(); await page.waitForTimeout(700);
  await page.evaluate(() => { const o = Object.getOwnPropertyDescriptor(PopStateEvent.prototype, 'hasUAVisualTransition'); Object.defineProperty(PopStateEvent.prototype, 'hasUAVisualTransition', {configurable: true, get: () => true}); window.__o = o; });
  await gravar(page); await page.evaluate(() => history.back());
  const s = await serie(page); await quieta(page);
  await expect(page.locator('.native-home')).toBeVisible();
  expect(s.every(f => f.copia === null && f.main === 0 && f.luz === 1)).toBe(true);
});

for (const [nome, que] of [['«Continuar lendo»', '.native-continue'], ['«Gardado hai pouco»', '.native-saved-item']]) test(`a portada de ${nome} viaxa, tamén a segunda vez, e a folla nunca queda en branco`, async ({page, context}) => {
  await abrir(page, context);
  for (const volta of [1, 2]) {
    const tarxeta = page.locator(que).first(); await tarxeta.scrollIntoViewIfNeeded(); await expect.poll(() => tarxeta.locator('img').evaluate(i => i.naturalWidth)).toBeGreaterThan(0); await page.waitForTimeout(300);
    await gravar(page); await tarxeta.tap(); const s = await serie(page);
    expect(s.some(f => f.voo), `viaxe ${volta}`).toBe(true); senOcos(s); await quieta(page);
    // Desde que a portada chega, vese ela ou a folla enteira: a pantalla non escurece ao pousar.
    s.filter(f => f.folla !== null).forEach(f => expect(Math.max(f.folla, f.voo ? f.luzVoo : 0), JSON.stringify(f)).toBeGreaterThan(.9));
    await page.locator('.viewer-back').tap(); await page.waitForTimeout(700); await quieta(page);
  }
});

test('volver a metade do camiño segue desde onde está', async ({page, context}) => {
  await abrir(page, context); await gravar(page); await axustes(page).tap(); await page.waitForTimeout(170); await page.evaluate(() => history.back());
  const s = await serie(page); await quieta(page); await expect(page.locator('.native-home')).toBeVisible();
  // A folla que entraba dá a volta: a súa copia nace onde ía, non no sitio nin fóra.
  const cambio = s.findIndex((f, i) => i > 2 && f.copia !== null && s[i - 1].copia !== null && s[i - 1].copia <= 0 && f.copia > 0);
  if (cambio > 0) expect(Math.abs(s[cambio].copia - s[cambio - 1].main)).toBeLessThan(140);
  senOcos(s);
});

test('dúas pestanas seguidas acaban na última', async ({page, context}) => {
  await abrir(page, context); const nav = page.locator('.bottom-nav button');
  await nav.nth(1).tap(); await page.waitForTimeout(90); await nav.nth(2).tap(); await page.waitForTimeout(90); await nav.nth(1).tap();
  await page.waitForTimeout(800); await quieta(page); await expect(nav.nth(1)).toHaveAttribute('aria-current', 'page');
});

test('co teclado e con movemento reducido nada se despraza', async ({page, context}) => {
  await abrir(page, context); await axustes(page).focus(); await gravar(page); await page.keyboard.press('Enter');
  let s = await serie(page); expect(s.every(f => f.copia === null && f.main === 0)).toBe(true);
  await page.emulateMedia({reducedMotion: 'reduce'}); await gravar(page); await page.locator('.page-title .icon-button').first().tap();
  s = await serie(page); expect(s.every(f => f.copia === null && f.main === 0)).toBe(true); await quieta(page);
});

test('o aviso queda no seu sitio ao cambiar de pestana, un só, e por riba da barra ao volver do visor', async ({page, context}) => {
  await abrir(page, context, resultados);
  const vieira = page.getByRole('button', {name: /^Gardar páxina/}).first(), aviso = page.locator('.m3-snackbar').first();
  await expect(vieira).toBeVisible(); await page.locator('.thumb-button').first().tap(); await page.locator('.facsimile img.ready').waitFor(); await page.waitForTimeout(700);
  await page.locator('.viewer-back').tap(); await page.waitForTimeout(700); await vieira.tap(); await expect(aviso).toBeVisible(); await page.waitForTimeout(400);
  const barra = await page.locator('.bottom-nav').evaluate(e => e.getBoundingClientRect().top), caixa = await aviso.boundingBox();
  expect(caixa.y + caixa.height).toBeLessThanOrEqual(barra);
  await page.evaluate(() => { window.__altos = []; const c = performance.now(); const m = () => { const a = [...document.querySelectorAll('.m3-snackbar')]; window.__altos.push(a.map(e => e.getBoundingClientRect().top)); if (performance.now() - c < 700) requestAnimationFrame(m); }; requestAnimationFrame(m); });
  await page.locator('.bottom-nav button').nth(1).tap(); await page.waitForTimeout(900);
  const altos = await page.evaluate(() => window.__altos);
  altos.forEach(a => { expect(a.length).toBeLessThanOrEqual(1); a.forEach(y => expect(Math.abs(y - caixa.y)).toBeLessThan(40)); });
});

test('«Ver N máis» desprégase e «Mostrar menos» recólleo, con camiño', async ({page, context}) => {
  await abrir(page, context, resultados, {resultados: () => dousExtractos});
  const botón = page.locator('.excerpt-toggle').first(); await expect(botón).toBeVisible();
  for (const abre of [true, false]) {
    const altos = await botón.evaluate(b => new Promise(ok => { const e = b.closest('.snippets'), s = [], c = performance.now(); const m = () => { s.push(Math.round(e.getBoundingClientRect().height)); if (performance.now() - c < 600) requestAnimationFrame(m); else ok(s); }; b.click(); requestAnimationFrame(m); }));
    expect(new Set(altos).size, JSON.stringify(altos)).toBeGreaterThan(4);
    expect(Math.sign(altos.at(-1) - altos[0])).toBe(abre ? 1 : -1);
  }
});

test('a barra de abaixo apártase con calquera campo e volve ao saír del', async ({page, context}) => {
  await abrir(page, context, resultados); const barra = page.locator('.bottom-nav');
  await page.locator('.query-row input').tap(); await expect(barra).toHaveCSS('opacity', '0');
  await page.locator('.query-row input').evaluate(e => e.blur()); await expect(barra).toHaveCSS('opacity', '1');
});

test('un dedo que nace no bordo non pasa páxina; máis adentro, si', async ({page, context}) => {
  await abrir(page, context, resultados); await page.locator('.thumb-button').first().tap(); await page.locator('.facsimile img.ready').waitFor(); await page.waitForTimeout(700);
  const cdp = await context.newCDPSession(page), toque = (type, x) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: x === undefined ? [] : [{x, y: 420, id: 0}]});
  const deslizar = async (a, b) => { await toque('touchStart', a); for (let i = 1; i <= 10; i++) { await toque('touchMove', a + (b - a) * i / 10); await page.waitForTimeout(16); } await toque('touchEnd'); await page.waitForTimeout(700); };
  const páxina = () => page.evaluate(() => new URLSearchParams(location.hash.slice(1)).get('page') ?? location.hash);
  const lido = () => page.evaluate(() => localStorage.getItem('gdpeto-reading-history')), antes = await páxina();
  await deslizar(200, 20); const outra = await páxina(); expect(outra).not.toBe(antes);
  const lidoAntes = JSON.parse(await lido())[0].position;
  await deslizar(4, 300); expect(await páxina()).toBe(outra); await deslizar(408, 120); expect(await páxina()).toBe(outra);
  expect(JSON.parse(await lido())[0].position).toBe(lidoAntes);
  await deslizar(60, 330); expect(await páxina()).toBe(antes);
});
