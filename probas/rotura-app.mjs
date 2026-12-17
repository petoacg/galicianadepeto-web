// Proba de rotura do resto da app (só para desenvolvemento, nunca se publica): Inicio, Historial, Lendo,
// Explorar e unha colección, Recomendacións, Axustes, editor de Nota e Copia dos teus datos.
// Galiciana e a pasarela simuladas con datos extremos pero verosímiles; nada sae á rede.
// Uso: node rotura-app.mjs [demo|peor|baleiro|un|mil] [carpeta de saída] [o412,o320,c412,ce412,l115]
import {chromium, devices} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {mkdirSync} from 'node:fs';
import {serve} from './servidor.mjs';

const estado = process.argv[2] || 'peor', out = (process.argv[3] || '/tmp/rotura-app/') + estado + '/';
const modos = (process.argv[4] || 'o412,o320,c412,l115').split(',');
mkdirSync(out, {recursive: true});
const now = Date.now(), d = 864e5;
const BOP = 'Boletín oficial de la provincia de Pontevedra : periódico oficial de la provincia, con las disposiciones, órdenes y anuncios de las autoridades civiles, militares, judiciales y eclesiásticas de la misma';
const NOTA4000 = ('Vicente Risco cita aquí a Otero Pedrayo e a Florentino Cuevillas a propósito da excursión a San Cibrao de Las; comprobar se é a mesma xuntanza que recolle A Nosa Terra en marzo. Ollo: o nome do fotógrafo aparece como «J. Pacheco» pero noutras notas é «José Pacheco Rodríguez». ').repeat(14).slice(0, 4000);
const rec = (i, o = {}) => ({title: o.title ?? 'El Pueblo Gallego : diario de la mañana', path: o.path ?? String(1000 + i), pos: o.pos ?? 1 + i % 40,
  parent: o.parent ?? `El Pueblo Gallego ${1930 + i % 20} xaneiro ${1 + i % 28}`, at: o.at ?? now - i * 36e5, ...(o.sen ? {} : {imageId: String(50000 + i)})});
const key = h => `${h.path}|${h.pos}`;

// —— Datos por estado ——
let fav = [], notes = {}, history = [], saved = [], reading = [], last = null, recos = [], works = [];
if (estado === 'demo') {
  fav = [rec(1), rec(2), rec(3)]; notes = {[key(fav[0])]: 'Risco cita a Otero'};
  history = [{query: 'Vicente Risco', createdAt: now - 36e5}, {query: 'canteiro', fullText: true, createdAt: now - d}];
  saved = [{id: 's1', query: 'Irmandade da Fala', createdAt: now - 2 * d}];
  reading = [{path: '1001', title: 'Nós', parentTitle: 'Nós 1920 outubro 30', imageId: '50001', position: 3, at: now - 36e5}];
  last = rec(1, {pos: 3});
  recos = [{path: '2001', position: 2, imageId: '60001', title: 'Galicia', parentTitle: 'Galicia 1923 maio 2', note: 'A primeira foto de Castelao en Rianxo.', zones: []}];
  works = [{t: 'Follas novas', a: 'Rosalía de Castro', y: '1880'}, {t: 'Cantares gallegos', a: 'Rosalía de Castro', y: '1863'}];
} else if (estado === 'peor') {
  fav = [rec(1, {title: BOP, parent: BOP + ' 1912 marzo 4', pos: 1284}), rec(2, {title: 'Galicia', parent: 'Galicia', sen: true}), ...Array.from({length: 10}, (_, i) => rec(10 + i))];
  notes = {[key(fav[0])]: NOTA4000, [key(fav[1])]: 'Ok 🤔\n\n\nver 1931'};
  history = [
    {query: '"Sociedade de agricultores" AND (Celanova OR Bande OR Lobios OR Muíños OR Entrimo) NOT Ourense NOT "Diario de Orense"', title: BOP, author: 'López Cuevillas, Florentino (1886-1958)', place: 'Ourense', yearFrom: '1910', yearTo: '1936', section: 'Prensa e revistas', advanced: true, fullText: true, createdAt: now + 2 * d},
    {query: 'a', createdAt: now - 6e4}, {query: 'IrmandadedaFaladaCoruñaeOurensereunidasnoCentroGallego', createdAt: now - 3 * 365 * d},
    {query: '', author: 'Risco', createdAt: 0}, {query: '<b>Castelao</b> &amp; Rianxo', createdAt: now - 40 * d},
    ...Array.from({length: 40}, (_, i) => ({query: 'Busca número ' + (i + 1), createdAt: now - (i + 2) * d}))];
  saved = history.slice(0, 5).map((h, i) => ({...h, id: 's' + i}));
  reading = [{path: '1001', title: BOP, parentTitle: BOP + ' 1912 marzo 4', imageId: '50001', position: 1284, at: now - 6e4},
    {path: '1002', title: 'Nós', parentTitle: null, imageId: null, position: 1, at: 0},
    ...Array.from({length: 498}, (_, i) => ({path: String(3000 + i), title: 'El Pueblo Gallego', parentTitle: `El Pueblo Gallego ${1930 + i % 20} xaneiro ${1 + i % 28}`, imageId: String(70000 + i), position: 1 + i % 30, at: now - i * 36e5}))];
  last = rec(1, {title: BOP, parent: BOP + ' 1912 marzo 4', pos: 1284});
  recos = [
    {path: '2001', position: 1284, imageId: '60001', title: BOP, parentTitle: BOP + ' 1912 marzo 4', note: NOTA4000.slice(0, 900), zones: [{x: .1, y: .1, w: .5, h: .2, ax: .1, ay: .1, text: 'Irmandade da Fala'}]},
    {path: '2002', position: 1, title: 'Nós', note: '', zones: []}, // sen miniatura nin nota
    ...Array.from({length: 10}, (_, i) => ({path: String(2010 + i), position: 2 + i, imageId: String(60010 + i), title: 'Vida Gallega', parentTitle: `Vida Gallega 1925 febreiro ${i + 1}`, note: 'Castelao debuxa a portada.', zones: []}))];
  works = [
    {t: 'Memoria de la Comisión Provincial de Monumentos Históricos y Artísticos de Orense correspondiente a los años de 1918 a 1923, con un apéndice de documentos inéditos', a: 'López Cuevillas, Florentino (1886-1958) ; Risco, Vicente (1884-1963) ; Otero Pedrayo, Ramón (1888-1976)', y: '1924'},
    {t: 'Nós', a: '', y: ''}, {t: 'Follas novas', a: 'Castro, Rosalía de (1837-1885)', y: '[1880?]', sen: true},
    {t: 'Ensaio_historico_sobre_a_cultura_galega_IrmandadesDaFala_1916-1931', a: 'Risco', y: '1933'},
    ...Array.from({length: 20}, (_, i) => ({t: 'Cantares gallegos ' + (i + 1), a: 'Castro, Rosalía de', y: String(1863 + i)}))];
} else if (estado === 'un') {
  fav = [rec(1)]; notes = {[key(fav[0])]: 'Unha'}; history = [{query: 'Risco', createdAt: now}]; saved = [{id: 's1', query: 'Risco', createdAt: now}];
  reading = [{path: '1001', title: 'Nós', parentTitle: 'Nós 1920', imageId: '50001', position: 1, at: now}]; last = rec(1, {pos: 1});
  recos = [{path: '2001', position: 1, imageId: '60001', title: 'Galicia', parentTitle: 'Galicia 1923', note: 'Unha.', zones: []}]; works = [{t: 'Nós', a: 'Risco', y: '1920'}];
} else if (estado === 'mil') {
  fav = Array.from({length: 1284}, (_, i) => rec(i)); for (let i = 0; i < 1284; i += 3) notes[key(fav[i])] = 'Nota ' + i;
  history = Array.from({length: 200}, (_, i) => ({query: 'Busca ' + i, createdAt: now - i * 36e5})); saved = history.slice(0, 120).map((h, i) => ({...h, id: 's' + i}));
  reading = Array.from({length: 500}, (_, i) => ({path: String(3000 + i), title: 'El Pueblo Gallego', parentTitle: 'El Pueblo Gallego ' + i, imageId: String(70000 + i), position: 1, at: now - i * 6e4}));
  last = rec(1); recos = Array.from({length: 40}, (_, i) => ({path: String(2000 + i), position: 1, imageId: String(60000 + i), title: 'Galicia', parentTitle: 'Galicia ' + i, note: 'Nota ' + i, zones: []}));
  works = Array.from({length: 60}, (_, i) => ({t: 'Obra ' + (i + 1), a: 'Autor ' + i, y: String(1850 + i)}));
}
const prefs = {fav_json: fav, notes_json: notes, fav_folders: [], fav_folder_map: {}, search_history_json: history, search_saved_json: saved, ...(last ? {last_reading: last} : {})};
const wrap = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, {type: 'STRING', values: [JSON.stringify(v)]}]));

// —— Galiciana simulada ——
const esc = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const coleccion = () => `<html><body><div class="navegacion_resultados">1 al ${works.length} de ${estado === 'peor' ? '12.847' : works.length}</div><div class="nav_registros">${works.map((w, i) =>
  `<div class="nav_registro"><!-- Id: ${474000 + i} --><span class="titulo"><a href="registro.do?id=${474000 + i}" title="${esc(w.t)}">${esc(w.t.slice(0, 60))}...</a></span>${w.sen ? '' : `<img src="https://biblioteca.galiciana.gal/es/media/object-miniature.do?id=${80000 + i}">`}<a href="grupo.do?path=${880000 + i}" data-analytics-grouptitle="Copia digital">Copia digital</a><span class="Z3988" title="${esc(new URLSearchParams({...(w.a ? {'rft.au': w.a} : {}), ...(w.y ? {'rft.date': w.y} : {})}).toString())}"></span></div>`).join('')}</div></body></html>`;
const b64 = t => Buffer.from(t).toString('base64');
const mets = n => `<mets xmlns="http://www.loc.gov/METS/" xmlns:xlink="http://www.w3.org/1999/xlink"><fileSec><fileGrp>${Array.from({length: n}, (_, i) => `<file ID="F${i + 1}"><FLocat xlink:href="https://biblioteca.galiciana.gal/gl/catalogo_imagenes/imagen_id.cmd?idImagen=${7000 + i + 1}"/></file>`).join('')}</fileGrp></fileSec></mets>`;
const papel = id => { const h = (Number(id) * 37) % 360; return `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="420"><rect width="300" height="420" fill="hsl(${h} 25% 82%)"/><g fill="#555">${Array.from({length: 14}, (_, k) => `<rect x="24" y="${40 + k * 26}" width="${200 + (k * 13) % 50}" height="8"/>`).join('')}</g></svg>`; };
const responder = (name, args) => {
  if (name === 'leerRecomendaciones') return {ok: true, value: {items: recos, publicado: now - 3 * d}};
  if (name === 'catalogoReferencia') { const u = String(args[0]);
    if (/resultados_busqueda|resultados_ocr/.test(u)) return {ok: true, value: estado === 'baleiro' ? '<html><body><p>No se han encontrado resultados</p></body></html>' : coleccion()};
    return {ok: true, value: '<html><body><p>Sen números</p></body></html>'}; }
  if (name === 'recursoReferencia' && args[0] === 'mets') return {ok: true, value: {mets: b64(mets(estado === 'peor' ? 1284 : 6))}};
  if (name === 'imagenReferencia') return {ok: true, value: {mime: 'image/svg+xml', base64: b64(papel(7001))}};
  return {ok: false, error: 'simulado'};
};

const site = await serve(fileURLToPath(new URL('../pwa/experiments/apps-script-reference/build/pages/', import.meta.url)));
const b = await chromium.launch({channel: process.env.GDP_CHANNEL || undefined});
const nota = (...a) => console.log(a.join(' '));
const medir = () => {
  const W = innerWidth, o = [];
  if (document.documentElement.scrollWidth > W + 1) o.push('DOCUMENTO DESBORDA: ' + document.documentElement.scrollWidth + ' > ' + W);
  for (const e of document.querySelectorAll('button, a, h1, h2, h3, p, span, small, label, li, strong')) {
    const r = e.getBoundingClientRect(); if (!r.width || !r.height || e.closest('.sr-only')) continue;
    const cs = getComputedStyle(e), txt = (e.innerText || '').trim().slice(0, 50);
    if ((r.right > W + 1 || r.left < -1) && ![...function*(){for(let a=e.parentElement;a;a=a.parentElement)yield a}()].some(a=>/auto|scroll/.test(getComputedStyle(a).overflowX))) o.push(`FÓRA DA PANTALLA (${Math.round(r.left)}→${Math.round(r.right)}): <${e.tagName.toLowerCase()} class="${e.className}"> «${txt}»`);
    if (e.children.length === 0 && txt && e.scrollWidth > e.clientWidth + 1 && /hidden|clip/.test(cs.overflow + cs.overflowX) && cs.textOverflow !== 'ellipsis') o.push(`CORTADO SEN «…»: <${e.tagName.toLowerCase()} class="${e.className}"> «${txt}»`);
  }
  for (const m of document.body.innerText.matchAll(/\b(undefined|NaN|null|Invalid Date|\[object Object\])\b|\b1 (páxinas|buscas|obras|notas|resultados)\b|hai -\d|en -\d/g)) o.push('TEXTO: «' + m[0] + '»');
  return [...new Set(o)].slice(0, 30);
};

async function run(tag, {width = 412, scheme = 'dark', escala = 1, language = 'gl'} = {}) {
  const c = await b.newContext({...devices['Pixel 7'], viewport: {width, height: 915}, colorScheme: scheme, locale: language === 'es' ? 'es-ES' : 'gl-ES'});
  await c.route(u => u.hostname !== '127.0.0.1', async route => {
    const r = route.request(), url = new URL(r.url());
    if (url.hostname === 'script.google.com') { const {name, args} = JSON.parse(r.postData());
      const json = name === 'lote' ? {ok: true, value: args[0].map(x => responder(x.name, x.args))} : responder(name, args);
      return route.fulfill({json, headers: {'access-control-allow-origin': '*'}}).catch(() => {}); }
    if (/object-miniature|imagen_id/.test(url.pathname)) return route.fulfill({contentType: 'image/svg+xml', body: papel(url.searchParams.get('id') || url.searchParams.get('idImagen') || 1)});
    return route.abort();
  });
  const p = await c.newPage(); p.setDefaultTimeout(6000);
  const errores = [], fallos = []; p.on('pageerror', e => errores.push(e.message));
  await p.goto(site.url); await p.waitForTimeout(800);
  await p.evaluate(([v, reading, tema, lingua]) => new Promise(r => { localStorage.setItem('ui_theme', tema); localStorage.setItem('ui_language', lingua); localStorage.setItem('gdpeto-reading-history-on', '1'); localStorage.setItem('gdpeto-reading-history', JSON.stringify(reading));
    const o = indexedDB.open('galiciana-de-peto', 1); o.onupgradeneeded = () => o.result.createObjectStore('state');
    o.onsuccess = () => { const t = o.result.transaction('state', 'readwrite'); t.objectStore('state').put(v, 'preferences'); t.oncomplete = () => { o.result.close(); r(); }; }; }), [wrap(prefs), reading, scheme, language]);
  await p.reload(); await p.waitForTimeout(800);
  const display = await p.evaluate(() => ({theme: document.documentElement.dataset.theme, coarse: matchMedia('(pointer:coarse)').matches}));
  if (display.theme !== scheme || !display.coarse) throw Error(`Perfil visual incorrecto: ${JSON.stringify(display)}`);
  const escalar = async () => { if (escala === 1) return; await p.evaluate(s => { const names = new Set();
    for (const sh of document.styleSheets) { try { for (const m of [...sh.cssRules].map(r => r.cssText).join('').matchAll(/--sp-(\d+(?:_\d+)?)/g)) names.add(m[1]); } catch {} }
    for (const n of names) document.documentElement.style.setProperty('--sp-' + n, (parseFloat(n.replace('_', '.')) * s) + 'px');
    document.documentElement.style.setProperty('--native-lh-proportional', '1'); document.documentElement.style.setProperty('--native-lh-independent', '0'); dispatchEvent(new Event('resize')); }, escala); };
  const ir = async hash => { await p.goto(site.url + hash); await p.waitForTimeout(1500); await escalar(); await p.waitForTimeout(400); };
  const shot = async (n, full = true) => { await p.waitForTimeout(400);
    await p.screenshot({path: `${out}${tag}-${n}-viewport.png`});
    if (full) await p.screenshot({path: `${out}${tag}-${n}.png`, fullPage: true});
    for (const l of await p.evaluate(medir)) nota(`[${estado} ${tag} ${n}]`, l); };
  const paso = async (n, f) => { try { await f(); } catch (e) { const message=`[${estado} ${tag} ${n}] NON SE PUIDO: ${String(e.message).split('\n')[0]}`; fallos.push(message); nota(message); } };

  await paso('inicio', async () => { await ir('#screen=home'); await p.waitForTimeout(1500); await shot('1-inicio'); });
  await paso('historial', async () => { await ir('#screen=history'); await shot('2-historial'); });
  await paso('lendo', async () => { await ir('#screen=reading'); await shot('3-lendo', false); });
  await paso('explorar', async () => { await ir('#screen=explore'); await p.waitForTimeout(1200); await shot('4-explorar'); });
  await paso('coleccion', async () => { await p.locator('.explore-shelf-item').first().click(); await p.waitForTimeout(2500); await escalar(); await shot('5-coleccion'); });
  await paso('axustes', async () => { await ir('#screen=about');
    const mobile = await p.evaluate(() => ({shortcuts: getComputedStyle(document.querySelector('.about-shortcuts')).display, gestures: getComputedStyle(document.querySelector('.about-gestures')).display}));
    if (mobile.shortcuts !== 'none' || mobile.gestures === 'none') throw Error(`Axustes non parece móbil: ${JSON.stringify(mobile)}`);
    await shot('6-axustes', false);
    // Full-page captures temporarily resize Chromium and may paint desktop-only shortcuts.
    // Scroll the real mobile viewport instead; its media queries remain unchanged.
    for (let i = 1; i <= 4; i++) { await p.evaluate(y => scrollTo(0, y), i * 720); await p.waitForTimeout(100);
      await p.screenshot({path: `${out}${tag}-6-axustes-${i}.png`}); }
  });
  await paso('copia', async () => { await ir('#screen=backup'); await shot('7-copia'); });
  if (fav.length) await paso('nota', async () => { await ir('#screen=saved&folder=' + encodeURIComponent('Archivador general'));
    await p.getByRole('button', {name: /^(Opcións da páxina|Opciones de la página)/}).first().click(); await p.getByRole('menuitem', {name: /nota de referencia/i}).first().click(); await p.waitForTimeout(600); await shot('8-nota', false); });
  if (errores.length) nota(`[${estado} ${tag}] ERROS JS: ${[...new Set(errores)].join(' | ').slice(0, 400)}`);
  await c.close();
  if (fallos.length || errores.length) throw Error(`Proba visual incompleta: ${fallos.length} pasos e ${errores.length} erros JavaScript`);
}
for (const m of modos) {
  if (m === 'o412') await run('o412');
  if (m === 'o320') await run('o320', {width: 320});
  if (m === 'c412') await run('c412', {scheme: 'light'});
  if (m === 'ce412') await run('ce412', {scheme: 'light', language: 'es'});
  if (m === 'l115') await run('l115', {escala: 1.15});
}
await b.close(); await site.close();
