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
  4: ficha('Campás de proba', son + grupo(501, 'audio', 'Audio') + grupo(900001, 'image', 'Imaxe')),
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
  await expect(works.nth(0).locator('.explore-cover-kind')).toHaveText('Son');
  await expect(works.nth(1).locator('img.thumbnail')).toHaveCount(1);
  await page.goto(site.url + '?v#screen=collections&code=AUDIOVISUA&title=Vídeos');
  await expect(page.locator('.collection-work .play-mark')).toHaveCount(1);
  await page.locator('.collection-work').click();
  await expect(page.locator('.video-player')).toBeVisible();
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
