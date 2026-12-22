// Os espazos de Explorar: o son escóitase, o vídeo vese, as portadas din o que son e ningunha colección acaba nun erro sen saída.
import {test, expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {serve} from './servidor.mjs';
import {simulate, paxinaJpeg} from './galiciana.mjs';
import {rangoPedido, esMp3, fichaUnica} from '../gateway/server.mjs';

const root = fileURLToPath(new URL(process.env.GDP_SITE ?? '../', import.meta.url));
const cors = {'access-control-allow-origin': '*'}, base = 'https://biblioteca.galiciana.gal/es/consulta/';
let site;
test.beforeAll(async () => { site = await serve(root); });
test.afterAll(async () => { await site?.close(); });
test.use({serviceWorkers: 'block'});

/** Catro segundos de silencio: abonda para reproducir, avanzar e pasar de pista. */
const wav = (() => { const rate = 8000, data = rate * 4, b = Buffer.alloc(44 + data, 128); b.write('RIFF', 0); b.writeUInt32LE(36 + data, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate, 28); b.writeUInt16LE(1, 32); b.writeUInt16LE(8, 34); b.write('data', 36); b.writeUInt32LE(data, 40); return b; })();
const grupo = (path, kind, label, id = 'gr') => `<a id="${id}${path}" href="../catalogo_imagenes/grupo.do?path=${path}" data-analytics-grouptitle="${label}"><i class="media-icon media-${kind}"></i></a>`;
const mets = (id, mime) => `<mets xmlns="http://www.loc.gov/METS/" xmlns:xlink="http://www.w3.org/1999/xlink"><fileSec><fileGrp><file ID="F1" MIMETYPE="${mime}"><FLocat xlink:href="https://biblioteca.galiciana.gal/gl/catalogo_imagenes/imagen_id.do?idImagen=${id}"/></file></fileGrp></fileSec><structMap><div><fptr FILEID="F1"/></div></structMap></mets>`;
const campo = (name, value) => `<p class="ficha_valor"><span class="etiqueta">${name}: </span><span class="valor"><span class="field_value"><bdi>${value}</bdi></span></span></p>`;
const ficha = (title, body) => `<html><head></head><body><div id="contenido"><div class="ficha">${body}${campo('Título', title)}${campo('Derechos', 'In Copyright (InC)')}${campo('Descripción física', '1 disco')}</div></div></body></html>`;
const tarxeta = (id, title, extra) => `<div class="nav_registro"><!-- Id: ${id} --><div class="titulo"><a href="x" title="${title}">${title}</a></div>${extra}</div>`;
const mini = id => `<img src="../media/object-miniature.do?id=${id}">`, son = '<img src="/i/tm_sonoro.png">', video = '<img src="/i/tm_video.png">';

const fichas = {
  1: ficha('Foliada e alalá', son + grupo(501, 'audio', 'Pista 1 - Foliada de proba') + grupo(502, 'audio', 'Pista 2 - Alalá de proba')),
  2: ficha('O botafumeiro', video + grupo(503, 'video', 'Obxecto dixital')),
  3: ficha('Cartel gardado', '<p>Copia digital no disponible por derechos de autor o acceso restringido</p>'),
  4: ficha('Campás de proba', `<div class="imagen_favorita">${mini(4)}</div>` + son + grupo(501, 'audio', 'Audio') + grupo(900001, 'image', 'Imaxe')),
};
const listas = {
  SONS: `<div class="navegacion_resultados">1 al 2 de 1.234</div><div class="nav_registros">${tarxeta(1, 'Foliada : e alalá', son + mini(1))}${tarxeta(4, 'Campás de proba', son + mini(4) + grupo(900001, 'image', 'Imaxe', 'fav'))}</div>`,
  AUDIOVISUA: `<div class="nav_registros">${tarxeta(2, 'O botafumeiro', video + mini(2) + grupo(503, 'video', 'Vídeo'))}</div>`,
};
async function galiciana(context, {audio = 'ben', fotos = []} = {}) {
  const log = [];
  await simulate(context, log);
  await context.route(/object-miniature\.do/, route => route.fulfill({contentType: 'image/jpeg', body: Buffer.from(paxinaJpeg, 'base64')}));
  await context.route(/biblioteca\.galiciana\.gal.*idImagen=(8101|8102|8103)/, route => { log.push('directo'); return audio === 'nada' ? route.abort() : route.fulfill({contentType: 'audio/wav', body: wav}); });
  const catalogo = (url, form) => {
    if (form && /campas/.test(form)) return fichas[4].replace('<head>', `<head><meta name="gdp-ficha" content="${base}registro.do?id=4">`);
    const id = /registro\.do\?id=(\d+)/.exec(url)?.[1];
    if (/arpadhub/.test(url) && id) { fotos.push(id); return `<html><body><div class="ficha">${campo('Título', 'Foto')}</div><img src="https://arquivo.galiciana.gal/arpadweb/gl/catalogo_imagenes/imagen_id.do?idImagen=77${id}"></body></html>`; }
    if (id) return fichas[id];
    if (/arpadhub/.test(url)) return `<html><body><div class="nav_registros">${Array.from({length: 20}, (_, i) => tarxeta(100 + i, 'Foto ' + i, '')).join('')}</div></body></html>`;
    return `<html><body>${listas[/busq_secbib=(\w+)/.exec(url)?.[1]] ?? ''}</body></html>`;
  };
  await context.route(/\.run\.app/, route => {
    const request = route.request(), url = new URL(request.url());
    if (url.pathname === '/audio') {
      log.push('audio:' + url.searchParams.get('id'));
      if (audio !== 'ben') return route.fulfill({status: 502, json: {ok: false}, headers: cors});
      const range = rangoPedido(request.headers().range, wav.length);
      return route.fulfill(range ? {status: 206, contentType: 'audio/wav', headers: {...cors, 'accept-ranges': 'bytes', 'content-range': `bytes ${range.inicio}-${range.fin}/${wav.length}`}, body: wav.subarray(range.inicio, range.fin + 1)} : {contentType: 'audio/wav', body: wav});
    }
    if (request.method() !== 'POST') return route.fallback();
    const {name, args} = JSON.parse(request.postData());
    const answer = (name, args) => name === 'recursoReferencia' && args[0] === 'mets' && +args[1] < 600
      ? {ok: true, value: {mets: Buffer.from(mets(8100 + +args[1] - 500, +args[1] === 503 ? 'video/mp4' : 'audio/mpeg')).toString('base64')}}
      : name === 'catalogoReferencia' && !/numeros_por_mes/.test(args[0]) ? {ok: true, value: catalogo(args[0], args[1])} : null;
    if (name === 'lote') { const all = args[0].map(c => answer(c.name, c.args)); return all.every(Boolean) ? route.fulfill({json: {ok: true, value: all}, headers: cors}) : route.fallback(); }
    const one = answer(name, args);
    return one ? route.fulfill({json: one, headers: cors}) : route.fallback();
  });
  return log;
}
const abrirFicha = (page, id) => page.goto(site.url + '#screen=record&url=' + encodeURIComponent(`${base}registro.do?id=${id}`));

test('un disco escóitase na súa ficha, avanza e pasa de pista', async ({context, page}) => {
  const log = await galiciana(context); await abrirFicha(page, 1);
  const audio = page.locator('.sound-player audio');
  await expect(page.locator('.sound-tracks li')).toHaveText(['Foliada de proba', 'Alalá de proba']);
  expect(await audio.evaluate(a => a.paused)).toBe(true); // nada soa sen pedilo
  await page.getByRole('button', {name: 'Escoitar Foliada de proba'}).click();
  await expect.poll(() => audio.evaluate(a => a.currentTime)).toBeGreaterThan(0.2);
  await page.getByRole('button', {name: 'Pausar Foliada de proba'}).click();
  expect(await audio.evaluate(a => a.paused)).toBe(true);
  const slider = page.getByRole('slider', {name: 'Momento da gravación'});
  await expect(slider).toBeEnabled();
  await slider.focus(); await page.keyboard.press('End');
  await expect.poll(() => audio.evaluate(a => a.currentTime)).toBeGreaterThan(3);
  await page.locator('.sound-tracks button').nth(1).click();
  await expect(page.locator('.sound-now strong')).toHaveText('Alalá de proba');
  await expect.poll(() => audio.evaluate(a => !a.paused && a.currentTime > 0)).toBe(true);
  await expect(page.locator('.sound-tracks [aria-current]')).toHaveText('Alalá de proba');
  expect(log).toContain('audio:8102'); expect(log).not.toContain('directo');
  await expect(page.getByRole('button', {name: 'Abrir copia dixital'})).toHaveCount(0);
  await expect(page.locator('dt').getByText('Dereitos', {exact: true})).toBeVisible();
  await expect(page.locator('dt').getByText('Descrición física', {exact: true})).toBeVisible();
});
test('ao rematar unha cara segue a outra', async ({context, page}) => {
  await galiciana(context); await abrirFicha(page, 1);
  await page.getByRole('button', {name: 'Escoitar Foliada de proba'}).click();
  await expect(page.locator('.sound-now strong')).toHaveText('Alalá de proba', {timeout: 9000});
  await expect.poll(() => page.locator('audio').evaluate(a => !a.paused)).toBe(true);
});
test('se o servidor falla, o son vén directo de Galiciana; se fallan os dous, dío e hai saída', async ({context, page}) => {
  const log = await galiciana(context, {audio: 'directo'}); await abrirFicha(page, 1);
  await page.getByRole('button', {name: 'Escoitar Foliada de proba'}).click();
  await expect.poll(() => page.locator('audio').evaluate(a => a.currentTime)).toBeGreaterThan(0.1);
  expect(log).toContain('directo');
  const outra = await context.newPage(); await context.route(/idImagen=81/, r => r.abort()); await abrirFicha(outra, 1);
  await expect(outra.locator('.media-failed[role=alert]')).toContainText('Non se puido reproducir a gravación');
  await expect(outra.getByRole('link', {name: 'Abrir en Galiciana'})).toHaveAttribute('href', /grupo\.do\?path=501/);
  await expect(outra.getByRole('button', {name: 'Reintentar'})).toBeVisible();
});
test('un disco con imaxe deixa vela no visor', async ({context, page}) => {
  await galiciana(context); await abrirFicha(page, 4);
  await expect(page.locator('.sound-now strong')).toHaveText('Campás de proba'); // «Audio» non é un nome
  await page.getByRole('button', {name: 'Ver a imaxe'}).click();
  await expect(page.locator('.native-viewer')).toBeVisible();
});
test('un vídeo vese na súa ficha, tamén desde unha ligazón vella do visor', async ({context, page}) => {
  await galiciana(context); await abrirFicha(page, 2);
  const player = page.locator('.video-player video');
  await expect(player).toHaveAttribute('src', /idImagen=8103/);
  await expect(player).toHaveAttribute('controls', '');
  expect(await player.evaluate(v => v.autoplay)).toBe(false);
  await page.goto(site.url + '?vella#screen=viewer&path=503&page=1&title=O%20botafumeiro');
  await expect(page.locator('.video-player video')).toHaveAttribute('src', /idImagen=8103/);
  await expect(page.locator('.native-viewer')).toHaveCount(0);
  await expect(page.locator('.catalogue-record h2')).toHaveText('O botafumeiro');
});
test('unha obra restrinxida dío arriba', async ({context, page}) => {
  await galiciana(context); await abrirFicha(page, 3);
  await expect(page.locator('.record-notice')).toContainText('dereitos de autor ou o acceso restrinxido');
});
test('as listas din o que é cada obra, cantas hai e non repiten logotipos', async ({context, page}) => {
  await galiciana(context);
  await page.goto(site.url + '#screen=collections&code=SONS&title=Son');
  const works = page.locator('.collection-work');
  await expect(works).toHaveCount(2);
  await expect(page.locator('.catalogue-count')).toHaveText('2 de 1.234 obras');
  // Sen imaxe propia, unha relacionada; coa propia, a propia. As dúas levan a marca de son.
  await expect(works.nth(0).locator('img.thumbnail')).toHaveAttribute('src', /object-miniature\.do\?id=12857758$/);
  await expect(works.nth(1).locator('img.thumbnail')).toHaveAttribute('src', /object-miniature\.do\?id=4$/);
  await expect(page.locator('.collection-work .play-mark')).toHaveCount(2);
  // A ficha leva a mesma imaxe e di de onde vén; a que ten imaxe propia non precisa dicilo.
  await works.nth(0).click();
  await expect(page.locator('.record-cover img')).toHaveAttribute('src', /id=12857758$/);
  await expect(page.locator('.cover-note')).toHaveText('Imaxe relacionada: «Alalá», revista da coral Os Rumorosos');
  await abrirFicha(page, 4);
  await expect(page.locator('.sound-player')).toBeVisible();
  await expect(page.locator('.cover-note')).toHaveCount(0);
  await page.goto(site.url + '?v#screen=collections&code=AUDIOVISUA&title=Vídeos');
  await expect(page.locator('.collection-work .play-mark')).toHaveCount(1);
  await page.locator('.collection-work').click();
  await expect(page.locator('.video-player')).toBeVisible();
});
test('se a imaxe relacionada falla, queda o símbolo «Son» e nada máis', async ({context, page}) => {
  await galiciana(context);
  await context.route(/object-miniature\.do/, route => route.abort());
  await page.goto(site.url + '#screen=collections&code=SONS&title=Son');
  const first = page.locator('.collection-work').first();
  await expect(first.locator('.explore-cover-kind')).toHaveText('Son');
  await expect(first.locator('.play-mark')).toBeHidden();
  await first.click();
  await expect(page.locator('.sound-player')).toBeVisible();
  await expect(page.locator('.record-cover')).toBeHidden();
  await expect(page.locator('.cover-note')).toBeHidden();
});
test('a colección de son ten portada en Explorar, coma as demais', async ({context, page}) => {
  await galiciana(context);
  await page.goto(site.url + '#screen=explore');
  const covers = page.locator('.explore-shelf-item:not(.waiting)');
  await expect(covers).toHaveCount(8);
  for (const cover of await covers.all()) { await cover.scrollIntoViewIfNeeded(); await expect(cover.locator('img')).toHaveCount(1); }
  await expect(page.locator('.explore-shelf-item .explore-cover-kind')).toHaveCount(0);
});
test('unha busca cunha soa obra amósaa', async ({context, page}) => {
  await galiciana(context);
  await page.goto(site.url + '#screen=collections&code=SONS&title=Son&q=campas');
  await expect(page.locator('.collection-work strong')).toHaveText(['Campás de proba']);
  await page.locator('.collection-work').click();
  await expect(page.locator('.sound-player')).toBeVisible();
});
test('as fotos do portal piden a súa portada só ao achegarse', async ({context, page}) => {
  const fotos = []; await galiciana(context, {fotos});
  await page.goto(site.url + '#screen=collections&code=FOTOS&title=Portal');
  await expect(page.locator('.collection-work img.thumbnail').first()).toHaveAttribute('src', /arpadweb\/gl\/media\/object-miniature\.do\?id=77100/);
  expect(fotos.length).toBeLessThan(16);
  await page.locator('.collection-work').last().scrollIntoViewIfNeeded();
  await expect(page.locator('.collection-work').last().locator('img')).toHaveCount(1);
});
for (const lang of ['gl', 'es']) test(`unha familia de coleccións búscase enteira e ábrese enteira (${lang})`, async ({context, page}) => {
  await galiciana(context); await page.addInitScript(l => localStorage.setItem('ui_language', l), lang);
  await page.setViewportSize({width: 320, height: 740});
  await page.goto(site.url + '#screen=collections&parentCode=ARQUIVOS&title=Arquivos');
  await expect(page.locator('.section-tile')).toHaveCount(2);
  await expect(page.locator('.section-tile img')).toHaveCount(2);
  const all = page.getByRole('button', {name: lang === 'gl' ? /Ver todas as obras/ : /Ver todas las obras/});
  await expect(all).toBeVisible();
  // A Biblioteca só ten dous arquivos: dise onde están os demais.
  const mais = page.getByRole('link', {name: lang === 'gl' ? /Máis arquivos no Arquivo Dixital/ : /Más archivos en el Arquivo Dixital/});
  await expect(mais).toHaveAttribute('href', new RegExp(`arquivo\\.galiciana\\.gal/arpadweb/${lang}/consulta/indice_campo`));
  await expect(mais).toHaveAttribute('target', '_blank');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.locator('.catalogue-search input').fill('teatro'); await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/code=ARQUIVOS.*q=teatro/);
});
test('o servidor corta o son polo trozo pedido e só segue fichas da Biblioteca', () => {
  expect(rangoPedido('bytes=0-99', 1000)).toEqual({inicio: 0, fin: 99});
  expect(rangoPedido('bytes=900-', 1000)).toEqual({inicio: 900, fin: 999});
  expect(rangoPedido('bytes=-100', 1000)).toEqual({inicio: 900, fin: 999});
  expect(rangoPedido('bytes=0-5000', 1000)).toEqual({inicio: 0, fin: 999});
  expect(rangoPedido('bytes=1000-', 1000)).toBe(false);
  expect(rangoPedido(undefined, 1000)).toBe(null);
  expect(rangoPedido('bytes=0-1,4-5', 1000)).toBe(null);
  expect(esMp3(Buffer.from('ID3xxxx'))).toBe(true); expect(esMp3(Buffer.from('<html>'))).toBe(false);
  const from = base + 'resultados_ocr.do';
  expect(fichaUnica('../consulta/registro.do?control=BDG123456', from)).toBe(base + 'registro.do?control=BDG123456');
  expect(fichaUnica('https://outra.example/es/consulta/registro.do?id=1', from)).toBe(null);
  expect(fichaUnica('../consulta/registro.do?control=<x>', from)).toBe(null);
});

/** Os números dunha publicación: portada pequena, número e data, coma no Historial. */
const numero = (n, data) => `<li><a href="grupo.do?path=${600 + n}" data-analytics-grouptitle="Copia dixital" data-analytics-recordtitle="Xornal de proba: Número ${n} - ${data}">Copia dixital</a></li>`;
async function publicacion(context, total) {
  const pedidos = [];
  await simulate(context, []);
  await context.route(/\.run\.app/, route => {
    const request = route.request(); if (request.method() !== 'POST') return route.fallback();
    const {name, args} = JSON.parse(request.postData()), calls = name === 'lote' ? args[0] : [{name, args}];
    const value = calls.map(c => c.name === 'catalogoReferencia'
      ? {ok: true, value: `<html><body><p class="publicacion"><span class="valor"><a>Xornal de proba</a></span></p><a href="?anyo=1932">1932</a><ul>${Array.from({length: total}, (_, i) => numero(i + 1, `1932 ${['xaneiro', 'febreiro'][+(i > 27)]} ${i % 28 + 1}`)).join('')}</ul></body></html>`}
      : (pedidos.push(c.args[1]), {ok: true, value: {mets: Buffer.from(mets(9000 + +c.args[1], 'image/jpeg')).toString('base64')}}));
    return route.fulfill({json: name === 'lote' ? {ok: true, value} : value[0], headers: cors});
  });
  await context.route(/object-miniature\.do/, route => route.fulfill({contentType: 'image/jpeg', body: Buffer.from(paxinaJpeg, 'base64')}));
  return pedidos;
}
for (const lang of ['gl', 'es']) test(`os números dunha publicación levan portada, número e data escrita (${lang})`, async ({context, page}) => {
  const pedidos = await publicacion(context, 56);
  await page.addInitScript(l => localStorage.setItem('ui_language', l), lang);
  await page.setViewportSize({width: 320, height: 740});
  await page.goto(site.url + '#screen=hemeroteca&id=77&title=Xornal%20de%20proba&year=1932');
  const rows = page.locator('.issue-row');
  await expect(rows).toHaveCount(56);
  await expect(rows.first().locator('strong')).toHaveText('Número 1');
  await expect(rows.first().locator('small')).toHaveText(lang === 'gl' ? '1 de xaneiro de 1932' : '1 de enero de 1932');
  await expect(rows.first().locator('img.thumbnail')).toHaveAttribute('src', /id=9601/);
  await page.waitForTimeout(500);
  expect(new Set(pedidos).size).toBeLessThan(20); // só as filas próximas piden a súa portada
  const before = await rows.first().evaluate(el => el.offsetHeight);
  expect(before).toBeGreaterThanOrEqual(64);
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await expect(rows.last().locator('img.thumbnail')).toBeVisible();
  expect(await rows.last().evaluate(el => el.offsetHeight)).toBe(before);
  expect(new Set(pedidos).size).toBeLessThan(40); // as do medio, pasadas de présa, non se piden
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await rows.last().click();
  await expect(page.locator('.native-viewer')).toBeVisible();
  await page.locator('.viewer-back').click();
  await expect(rows.last()).toBeInViewport();
});

/** Conta os voos de portada: cada un é unha copia da imaxe que se move ata o seu sitio. */
const espiar = page => page.addInitScript(() => { globalThis.voos = []; new MutationObserver(list => { for (const m of list) for (const n of m.addedNodes) if (n.classList?.contains('cover-flight')) requestAnimationFrame(() => { const a = n.getAnimations?.().find(a => a.effect.getKeyframes().some(k => k.transform && k.transform !== 'none')); if (a) globalThis.voos.push({ms: a.effect.getTiming().duration, x: parseFloat(n.style.left), y: parseFloat(n.style.top), w: parseFloat(n.style.width), h: parseFloat(n.style.height)}); }); }).observe(document, {childList: true, subtree: true}); });
const lista = Array.from({length: 14}, (_, i) => tarxeta(4, 'Obra de proba ' + i, mini(300 + i)).replace('Id: 4', `Id: ${40 + i}`)).join('');
async function coleccion(context, page) {
  await galiciana(context); listas.MONOGRAFIA = `<div class="nav_registros">${lista}</div>`;
  for (let i = 0; i < 14; i++) fichas[40 + i] = ficha('Obra de proba ' + i, `<div class="imagen_favorita">${mini(300 + i)}</div>` + grupo(900001, 'image', 'Copia dixital'));
  await espiar(page);
  await page.goto(site.url + '#screen=collections&code=MONOGRAFIA&title=Libros');
  await expect(page.locator('.collection-work img').first()).toBeVisible();
}
test('a portada tocada voa á cabeceira da ficha e volve á súa tarxeta', async ({context, page}) => {
  await coleccion(context, page);
  const card = page.locator('.collection-work').nth(9);
  await card.scrollIntoViewIfNeeded(); await expect(card.locator('img')).toHaveJSProperty('complete', true);
  await page.waitForTimeout(500);
  await card.tap();
  const cover = page.locator('.record-cover');
  await expect(cover).toBeVisible();
  await expect(page.getByRole('button', {name: 'Abrir copia dixital'})).toBeVisible();
  await expect.poll(() => page.evaluate(() => voos.length)).toBe(1);
  await expect(page.locator('.cover-flight')).toHaveCount(0);
  const [voo] = await page.evaluate(() => voos), box = await cover.boundingBox();
  expect(voo.ms).toBe(420);
  for (const [a, b] of [[voo.x, box.x], [voo.y, box.y], [voo.w, box.width], [voo.h, box.height]]) expect(Math.abs(a - b)).toBeLessThan(3);
  await page.locator('.page-title .icon-button').tap();
  await expect.poll(() => page.evaluate(() => voos.length)).toBe(2);
  await expect(card).toBeInViewport();
});
test('da ficha ao visor e volta, cada portada volve ao seu sitio', async ({context, page}) => {
  await coleccion(context, page);
  await page.waitForTimeout(400); await page.locator('.collection-work').first().tap();
  await expect(page.getByRole('button', {name: 'Abrir copia dixital'})).toBeVisible();
  await page.waitForTimeout(500); await page.locator('.record-cover').tap();
  await expect(page.locator('.native-viewer')).toBeVisible();
  await page.waitForTimeout(500); await page.locator('.viewer-back').tap();
  await expect(page.locator('.record-cover')).toBeVisible();
  await page.waitForTimeout(500); await page.locator('.page-title .icon-button').tap();
  await expect(page.locator('.collection-work')).toHaveCount(14);
  await expect(page.locator('.cover-flight')).toHaveCount(0);
});
test('con teclado ou movemento reducido a portada non voa', async ({context, page}) => {
  await coleccion(context, page);
  await page.locator('.collection-work').first().focus(); await page.keyboard.press('Enter');
  await expect(page.locator('.record-cover')).toBeVisible(); await page.waitForTimeout(300);
  expect(await page.evaluate(() => voos.length)).toBe(0);
  await page.emulateMedia({reducedMotion: 'reduce'}); await page.goBack();
  await page.locator('.collection-work').nth(1).tap();
  await expect(page.locator('.record-cover')).toBeVisible(); await page.waitForTimeout(300);
  expect(await page.evaluate(() => voos.length)).toBe(0);
});
for (const theme of ['dark', 'light']) test(`os nomes dos campos da ficha non parecen ligazóns e lense ben (${theme})`, async ({context, page}) => {
  await galiciana(context); await page.addInitScript(t => localStorage.setItem('ui_theme', t), theme);
  await abrirFicha(page, 3);
  const dt = page.locator('.catalogue-field dt').first(); await expect(dt).toBeVisible();
  const {name, link, ratio} = await dt.evaluate(el => {
    const lum = c => { const [r, g, b] = c.match(/[\d.]+/g).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
    let bg = el; while (/, 0\)|transparent/.test(getComputedStyle(bg).backgroundColor) && bg.parentElement) bg = bg.parentElement;
    const name = getComputedStyle(el).color, a = lum(name), b = lum(getComputedStyle(bg).backgroundColor);
    return {name, link: getComputedStyle(document.querySelector('.catalogue-provenance .external')).color, ratio: (Math.max(a, b) + .05) / (Math.min(a, b) + .05)};
  });
  expect(name).not.toBe(link); expect(ratio).toBeGreaterThan(4.5);
  expect(await page.locator('.catalogue-provenance dt').first().evaluate(el => getComputedStyle(el).color)).toBe(name);
});
