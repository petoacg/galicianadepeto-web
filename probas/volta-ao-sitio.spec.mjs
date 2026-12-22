// 22 dec: ao volver do visor a «Todo o gardado» a lista saltaba. As filas fóra da pantalla teñen unha
// altura estimada ata que se debuxan, así que os mesmos píxeles eran outra fila. Agora vólvese á fila, non aos píxeles,
// e en todas as pantallas: aquí mírase cada fotograma xa pintado, non só como queda ao final.
import {test, expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {serve} from './servidor.mjs';
import {simulate} from './galiciana.mjs';
import {atras} from './telefono.mjs';

let site;
test.beforeAll(async () => { site = await serve(fileURLToPath(new URL(process.env.GDP_SITE ?? '../', import.meta.url))); });
test.afterAll(async () => { await site?.close(); });

const agora = Date.now(), hora = 36e5;
const gardadas = [], notas = {}, cartafoles = {};
for (let i = 0; i < 70; i++) for (let k = 0; k <= i % 3; k++) {
  const path = String(1000 + i), pos = 1 + k * 2, chave = `${path}|${pos}`;
  gardadas.push({title: `Folla de proba ${1900 + i % 5 * 10}`, path, pos, imageId: String(50000 + i * 10 + k), parentTitle: i % 4 ? '' : 'Boletín de proba cun título longo que ocupa máis dunha liña no teléfono', at: agora - i * hora - k});
  if (i % 5 === 0) notas[chave] = 'Nota inventada ' + 'longa '.repeat(i % 4 * 8);
  if (i % 3 === 0) cartafoles[chave] = ['Proba'];
}
const lecturas = Array.from({length: 140}, (_, i) => ({path: String(3000 + i), title: `Revista de proba ${i}`, imageId: String(70000 + i), position: 1 + i % 9, at: agora - i * hora}));
const datos = {fav_json: gardadas, notes_json: notas, fav_folders: ['Proba'], fav_folder_map: cartafoles};
const fichas = Array.from({length: 60}, (_, i) => `<div class="nav_registro"><!-- Id: ${900100 + i} --><div class="titulo"><a href="x" title="Obra de proba ${i}">x</a></div><a href="grupo.do?path=${900200 + i}">Copia</a></div>`).join('');
const coleccion = `<html><body><div class="navegacion_resultados">1 al 60 de 60</div><div class="nav_registros">${fichas}</div></body></html>`;

async function abrir(page, context, hash, extra = {}) {
  await simulate(context, [], () => 0, {ficha: coleccion, recos: {items: Array.from({length: 6}, (_, i) => ({path: String(2001 + i), position: 2 + i, imageId: String(60001 + i), title: 'Revista de proba', parentTitle: `Revista de proba ${i + 1}`, note: 'Portada debuxada.', zones: []})), publicado: agora}});
  await page.goto(site.url + '#screen=legal');
  await page.evaluate(([valores, ler]) => new Promise((ok, mal) => {
    localStorage.setItem('gdpeto-reading-history-on', '1'); localStorage.setItem('gdpeto-reading-history', JSON.stringify(ler));
    const abre = indexedDB.open('galiciana-de-peto', 1);
    abre.onupgradeneeded = () => abre.result.createObjectStore('state');
    abre.onsuccess = () => { const t = abre.result.transaction('state', 'readwrite'); t.objectStore('state').put(valores, 'preferences'); t.oncomplete = () => { abre.result.close(); ok(); }; t.onerror = () => mal(t.error); };
  }), [Object.fromEntries(Object.entries({...datos, ...extra}).map(([k, v]) => [k, {type: 'STRING', values: [JSON.stringify(v)]}])), lecturas]);
  await page.goto(site.url + hash); await page.reload();
}
async function baixar(page, px) {
  for (let y = 0; y < px; y += 400) { await page.mouse.wheel(0, 400); await page.waitForTimeout(50); }
  await page.waitForTimeout(300);
}
/** Filas á vista e a súa altura na páxina, sen contar o movemento da entrada. */
const filas = page => page.evaluate(() => window.__filas());
async function vixiar(page) {
  await page.evaluate(() => {
    window.__filas = () => { const fóra = {}; for (const e of document.querySelectorAll('#main [data-place]')) {
      if (e.closest('.kept-search.away')) continue; const r = e.getBoundingClientRect(); if (r.bottom < 70 || r.top > innerHeight - 90) continue;
      let y = -scrollY; for (let n = e; n; n = n.offsetParent) y += n.offsetTop; fóra[e.dataset.place] = Math.round(y); } return fóra; };
  });
}
/** Dende aquí, anota cada fotograma xa pintado cando a pantalla `saír` xa non está: a mensaxe chega despois do pintado, e só
 *  conta se a pantalla nova xa estaba posta antes del. */
const gravar = (page, saír) => page.evaluate(saír => {
  window.__pintado = [];
  const fotograma = () => { const posta = !document.querySelector(saír), c = new MessageChannel();
    c.port1.onmessage = () => { if (posta) __pintado.push({filas: window.__filas?.(), scroll: Math.round(scrollY), y: [...document.querySelectorAll('#main [data-place]')].filter(e => !e.closest('.kept-search.away')).map(e => [e.dataset.place, e.getBoundingClientRect().top])});
      if (__pintado.length < 40) requestAnimationFrame(fotograma); };
    c.port2.postMessage(0); };
  requestAnimationFrame(fotograma);
}, saír);
/** En ningún fotograma unha fila que segue aí está noutro sitio. `perdoa`: filas que cambian de sitio con razón. */
async function noMesmoSitio(page, antes, perdoa = []) {
  await expect.poll(() => page.evaluate(() => __pintado.length)).toBeGreaterThan(30);
  const pintado = await page.evaluate(() => __pintado.map(p => p.filas)), chaves = Object.keys(antes).filter(k => !perdoa.includes(k));
  expect(chaves.length).toBeGreaterThan(0);
  for (const [i, agora] of [...pintado, await filas(page)].entries()) {
    const vistas = chaves.filter(k => k in agora);
    expect(vistas.length, `fotograma ${i}: ningunha fila de antes á vista (${JSON.stringify(agora)})`).toBeGreaterThan(0);
    for (const k of vistas) expect(Math.abs(agora[k] - antes[k]), `fotograma ${i}, fila ${k}`).toBeLessThanOrEqual(2);
  }
}
/** Preme algo da fila que está polo medio. */
const premer = (page, dentro = '') => page.evaluate(dentro => {
  const fila = [...document.querySelectorAll('#main [data-place]')].filter(e => !e.closest('.kept-search.away') && e.getBoundingClientRect().top > 150)[1];
  (dentro ? fila.querySelector(dentro) : fila).click(); return fila.dataset.place;
}, dentro);

const TODO = '#screen=saved&folder=Archivador%20general';
for (const [nome, hash, fondo, extra] of [
  ['Todo o gardado, preto do comezo', TODO, 800], ['Todo o gardado, lonxe', TODO, 3200], ['Todo o gardado, ao fondo', TODO, 9200],
  ['un cartafol', '#screen=saved&folder=Proba', 2400],
  ['Gardados por título', TODO, 3200, {favorites_browse: {sort: 'Titulo', ascending: false, query: ''}}],
]) test(`do visor a ${nome}: a lista está onde estaba desde o primeiro fotograma`, async ({page, context}) => {
  await abrir(page, context, hash, extra); await expect(page.locator('.archive-native-hit').first()).toBeVisible();
  await baixar(page, fondo); await vixiar(page); const antes = await filas(page);
  await premer(page, '.archive-preview'); await expect(page.locator('.native-viewer')).toBeVisible(); await page.waitForTimeout(600);
  await gravar(page, '.native-viewer'); await page.goBack(); await noMesmoSitio(page, antes);
  // A entrada crece desde o que se ve: nunha lista de miles de píxeles crecer desde o seu centro facíaa esvarar.
  const esvara = await page.evaluate(() => { const [k] = __pintado[0].y.find(([, y]) => y > 100); const v = __pintado.map(p => p.y.find(x => x[0] === k)?.[1]).filter(y => y !== undefined); return Math.max(...v) - Math.min(...v); });
  expect(esvara).toBeLessThan(6);
});

test('se a páxina aberta se quita de Gardados no visor, as veciñas seguen no seu sitio', async ({page, context}) => {
  await abrir(page, context, TODO); await expect(page.locator('.archive-native-hit').first()).toBeVisible();
  await baixar(page, 2400); await vixiar(page); const antes = await filas(page);
  const quitada = await premer(page, '.archive-preview'); await expect(page.locator('.native-viewer')).toBeVisible();
  await page.evaluate(chave => new Promise(ok => { const a = indexedDB.open('galiciana-de-peto', 1); a.onsuccess = () => { const t = a.result.transaction('state', 'readwrite'), s = t.objectStore('state'), g = s.get('preferences');
    g.onsuccess = () => { const p = g.result, v = JSON.parse(p.fav_json.values[0]).filter(h => `${h.path}|${h.pos}` !== chave); s.put({...p, fav_json: {type: 'STRING', values: [JSON.stringify(v)]}}, 'preferences'); }; t.oncomplete = () => { a.result.close(); ok(); }; }; }), quitada);
  await page.goBack(); await expect(page.locator(`[data-place="${quitada}"]`)).toHaveCount(0);
  const arriba = Object.keys(antes)[0]; await expect(page.locator(`[data-place="${arriba}"]`)).toBeVisible();// o visor xa marchou
  const agora = await filas(page); expect(Math.abs(agora[arriba] - antes[arriba])).toBeLessThanOrEqual(2);
});

test('a folla «Gardar en» ábrese e péchase con Atrás sen mover a lista', async ({page, context}) => {
  await abrir(page, context, TODO); await expect(page.locator('.archive-native-hit').first()).toBeVisible();
  await baixar(page, 3200); await vixiar(page); const antes = await filas(page);
  await premer(page, '.folder-action'); await expect(page.getByRole('dialog')).toBeVisible();
  await gravar(page, 'nada'); await atras(page); await expect(page.getByRole('dialog')).toHaveCount(0); await noMesmoSitio(page, antes);
});

test('a cronoloxía e os recortes de Gardados conservan a década aberta e o sitio', async ({page, context}) => {
  await abrir(page, context, TODO + '&vista=timeline'); await page.locator('.saved-decade-row').nth(1).click();
  await baixar(page, 1200); await vixiar(page); const antes = await filas(page); await premer(page);
  await expect(page.locator('.native-viewer')).toBeVisible(); await gravar(page, '.native-viewer'); await page.goBack(); await noMesmoSitio(page, antes);
  await expect(page.locator('.saved-decade-row').nth(1)).toHaveAttribute('aria-expanded', 'true');
});

test('Historial: a obra aberta sobe á cabeza e as de arredor non se moven', async ({page, context}) => {
  await abrir(page, context, '#screen=history'); await expect(page.locator('.history-row').first()).toBeVisible();
  await baixar(page, 5200); await vixiar(page); const antes = await filas(page), aberta = await premer(page, '.history-open');
  // As de debaixo da aberta soben para pechar o seu oco; as de enriba quedan.
  const chaves = Object.keys(antes), abaixo = chaves.slice(chaves.indexOf(aberta));
  await expect(page.locator('.native-viewer')).toBeVisible(); await gravar(page, '.native-viewer'); await page.goBack(); await noMesmoSitio(page, antes, abaixo);
});

for (const [nome, hash, fondo, lapela, outra] of [['Inicio', '#screen=home', 600, 0, 2], ['Explorar', '#screen=explore', 400, 1, 2]])
  test(`${nome}: cambiar de lapela e volver non a move`, async ({page, context}) => {
    await abrir(page, context, hash); await page.waitForTimeout(1200); await baixar(page, fondo);
    const antes = await page.evaluate(() => scrollY), lapelas = page.locator('.bottom-nav button'); expect(antes).toBeGreaterThan(200);
    await lapelas.nth(outra).click(); await expect(page.locator('.archive')).toBeVisible(); await page.waitForTimeout(500);
    await gravar(page, '.archive'); await lapelas.nth(lapela).click(); await expect.poll(() => page.evaluate(() => __pintado.length)).toBe(40);
    expect([...new Set(await page.evaluate(() => __pintado.map(p => p.scroll)))]).toEqual([antes]);
  });

test('Gardados conserva a súa entrada chanzada ao chegar desde Inicio, e ao volver do visor non a repite', async ({page, context}) => {
  await context.addInitScript(() => { window.__entradas = []; const animar = Element.prototype.animate; Element.prototype.animate = function (...a) { if (this.matches('.archive-shelf-row, .archive-native-hit')) window.__entradas.push(a[1].delay); return animar.apply(this, a); }; });
  await abrir(page, context, '#screen=home');
  await expect(page.locator('.native-saved')).toBeVisible();
  await page.locator('.bottom-nav').getByText('Gardados', {exact: true}).click();
  await expect.poll(() => page.evaluate(() => window.__entradas.length)).toBeGreaterThan(1);
  expect(await page.evaluate(() => window.__entradas.every((espera, i) => espera === i * 42))).toBe(true);
  await page.locator('.archive-shelf-row').first().click(); await expect(page.locator('.archive-native-hit').first()).toBeVisible(); await page.waitForTimeout(500);
  await premer(page, 'button'); await expect(page.locator('.native-viewer')).toBeVisible();
  await page.waitForTimeout(500); await page.evaluate(() => { window.__entradas.length = 0; });
  await page.goBack(); await expect(page.locator('.archive-native-hit').first()).toBeVisible(); await page.waitForTimeout(500);
  expect(await page.evaluate(() => window.__entradas.length)).toBe(0);
});
