// Proba de rotura de Resultados e do visor (só para desenvolvemento, nunca se publica).
// Galiciana simulada con datos extremos pero verosímiles; nada sae á rede.
// Uso: node rotura-resultados.mjs <demo|peor|baleiro|un|mil> <ancho> <dark|light> <gl|es> <1|1.15> <saída/>
import {chromium} from '@playwright/test';
import {mkdirSync} from 'node:fs';
import {serve} from './servidor.mjs';
const [estado = 'peor', W = '412', tema = 'dark', lingua = 'gl', escala = '1', out = '/tmp/rotura/'] = process.argv.slice(2);
mkdirSync(out, {recursive: true});
const b64 = t => Buffer.from(t).toString('base64');
const BOP = 'Boletín oficial de la provincia de Pontevedra : periódico oficial de la provincia, con las disposiciones, órdenes y anuncios de las autoridades civiles, militares, judiciales y eclesiásticas';
const QUERY = {demo: 'canteiro', peor: '"Irmandade da Fala" Vicente Risco Otero Pedrayo Florentino López Cuevillas Ourense', baleiro: 'Castelao Rianxo 1886 Rodríguez', un: 'Risco', mil: 'Castelao'}[estado];
const snip = (i, extra = '') => `…na xuntanza da <b>Irmandade da Fala</b> de Ourense falaron <b>Vicente Risco</b> e <b>Otero Pedrayo</b> sobre a revista Nós e o folleto número ${i}${extra}…`;
// Unha unidade = unha páxina atopada; Galiciana dá ata 12 extractos por páxina.
const unit = (path, title, page, snippets, {sinNumero = false, en = ''} = {}) => `<div class="unidad_textual"><a href="grupo.do?path=${path}${sinNumero ? '' : '&posicion=' + page}&idImagen=${7000 + page}" data-analytics-recordtitle="${title}">${sinNumero ? 'Página -' : 'Páxina ' + page}</a>${en ? `<span>En: ${en}</span>` : ''}<ul class="texto_ocurrencias">${snippets.map(s => `<li>${s}</li>`).join('')}</ul></div>`;
const card = (title, units) => `<div class="nav_registro"><span class="titulo">${title}</span>${units}</div>`;
const ficha = (title, autor, datos) => `<div class="nav_registro"><span class="titulo"><a href="registro.do?id=555">${title}</a></span><span class="autor">${autor}</span><span class="datos_publicacion">${datos}</span></div>`;
const page = (nav, cards) => `<html><body><div class="navegacion_resultados">${nav}</div><div class="nav_registros">${cards.join('')}</div></body></html>`;
const obras = {};// path → número de páxinas da obra, para o METS do visor
const html = () => {
  if (estado === 'baleiro') return '<html><body><p>No se han encontrado resultados</p></body></html>';
  if (estado === 'un') { obras['910001'] = 1; return page('1 al 1 de 1', [card('Nós: Número 1 - 1920 outubro 30', unit('910001', 'Nós: Número 1 - 1920 outubro 30', 1, ['…Vicente <b>Risco</b>…']))]); }
  if (estado === 'demo') { obras['900001'] = 6; return page('1 al 2 de 2', [card('El Agro: Año I Número 3 - 1930 junio 15', unit('900001', 'El Agro: Año I Número 3 - 1930 junio 15', 4, ['O mestre <b>canteiro</b> traballou na ponte', 'Outro <b>canteiro</b> de Muros'])), card('Galicia: Número 12 - 1923 maio 2', unit('900002', 'Galicia: Número 12 - 1923 maio 2', 2, ['…o <b>canteiro</b> de Allariz…']))]); }
  if (estado === 'mil') return page('1 al 20 de 1.284', Array.from({length: 20}, (_, w) => { const p = String(930000 + w), t = `El Pueblo Gallego : rotativo de la mañana: Año ${10 + w} Número ${4000 + w} - 19${30 + w % 40} julio ${1 + w % 28}`; obras[p] = 24; return card(t, Array.from({length: 12}, (_, i) => unit(p, t, i + 1, [`…<b>Castelao</b> debuxou para a portada ${i}…`])).join('')); }));
  // peor: cada obra rompe unha cousa distinta, como os datos de verdade.
  obras['920001'] = 1284; obras['920002'] = 4; obras['920003'] = 2; obras['920004'] = 8; obras['920005'] = 3;
  const t1 = BOP + ': Año LXXVII Número 148 - 1912 marzo 4';
  return page('1 al 20 de 12.847', [
    // 1: título de 200+ caracteres, páxina 1.284 e decenas de extractos en 30 páxinas.
    card(t1, Array.from({length: 30}, (_, i) => unit('920001', t1, 1255 + i, Array.from({length: i === 0 ? 12 : 2}, (_, k) => snip(k, k === 3 ? ', e despois a Comisión Provincial de Monumentos Históricos e Artísticos de Ourense acordou' : '')))).join('')),
    // 2: título curto, unha soa páxina e un extracto con OCR corrido sen espazos.
    card('Nós: Número 1 - 1920 outubro 30', unit('920002', 'Nós: Número 1 - 1920 outubro 30', 1, ['…IrmandadedaFaladaCoruñaeOurensereunidasnoCentroGallegoconVicenteRiscoeOteroPedrayo…'])),
    // 3: sen data nin número no título, e a páxina sen número impreso.
    card('Galicia: revista regional', unit('920003', 'Galicia: revista regional', 2, [snip(1)], {sinNumero: true})),
    // 4: data incompleta («s.f.») e o título pai só en «En:».
    card('Número s.n. - s.f.', unit('920004', 'Número s.n. - s.f.', 7, [snip(2), snip(3)], {en: 'A Nosa Terra : idearium da Irmandade da Fala de Ourense e da Coruña'})),
    // 5: extracto que só ten unha palabra e un punto.
    card('El Miño: Número 23 - 1918 enero 9', unit('920005', 'El Miño: Número 23 - 1918 enero 9', 3, ['<b>Risco</b>.'])),
    // 6: obra que Galiciana só ten como ficha do catálogo, co autor e o pé de imprenta longos.
    ficha('Memoria de la Comisión Provincial de Monumentos Históricos y Artísticos de Orense correspondiente a los años de 1918 a 1923, con un apéndice de documentos inéditos', 'López Cuevillas, Florentino (1886-1958) ; Risco, Vicente (1884-1963) ; Otero Pedrayo, Ramón (1888-1976)', 'Ourense : Imprenta de La Popular, 1924'),
  ]);
};
const mets = n => `<mets xmlns="http://www.loc.gov/METS/" xmlns:xlink="http://www.w3.org/1999/xlink"><fileSec><fileGrp>${Array.from({length: n}, (_, i) => `<file ID="F${i + 1}"><FLocat xlink:href="https://biblioteca.galiciana.gal/gl/catalogo_imagenes/imagen_id.cmd?idImagen=${7000 + i + 1}"/></file><file ID="A${i + 1}"><FLocat xlink:href="https://biblioteca.galiciana.gal/es/catalogo_imagenes/descargarAlto.cmd?path=x&amp;posicion=${i + 1}"/></file>`).join('')}</fileGrp></fileSec><structMap>${Array.from({length: n}, (_, i) => `<div ORDER="${i + 1}"><fptr FILEID="F${i + 1}"/><fptr FILEID="A${i + 1}"/></div>`).join('')}</structMap></mets>`;
// ALTO: no peor caso a busca aparece 48 veces na páxina.
const words = ['Irmandade', 'da', 'Fala', 'Vicente', 'Risco', 'Otero', 'Pedrayo', 'canteiro', 'Castelao'];
const alto = `<alto><Layout><Page WIDTH="1000" HEIGHT="1400">${Array.from({length: estado === 'peor' ? 48 : 2}, (_, i) => `<String CONTENT="${words[i % words.length]}" HPOS="${60 + (i % 6) * 150}" VPOS="${80 + Math.floor(i / 6) * 160}" WIDTH="120" HEIGHT="30"/>`).join('')}</Page></Layout></alto>`;
const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1400"><rect width="1000" height="1400" fill="#e8e2d4"/></svg>';
const site = await serve(new URL('../pwa/experiments/apps-script-reference/build/pages/', import.meta.url).pathname);
const browser = await chromium.launch();
const ctx = await browser.newContext({viewport: {width: +W, height: 900}, colorScheme: tema, hasTouch: true, isMobile: true});
const cors = {'access-control-allow-origin': '*'};
await ctx.route(u => u.hostname !== '127.0.0.1', async route => {
  const url = new URL(route.request().url());
  if (url.hostname === 'script.google.com' || url.hostname.endsWith('.run.app')) {
    const {name, args} = JSON.parse(route.request().postData());
    const one = (name, args) => {
      const value = name === 'buscarReferencia' ? {estado: 200, html: html(), cursor: null}
        : name === 'leerRecomendaciones' ? {items: [], publicado: 0}
        : name === 'recursoReferencia' ? (args[0] === 'mets' ? {mets: b64(mets(obras[args[1]] ?? 4))} : args[0] === 'alto' ? {alto: b64(alto)} : args[0] === 'ocr' ? {ocr: b64('Irmandade da Fala')} : undefined)
        : name === 'catalogoReferencia' ? '<html><body><p>Sen números</p></body></html>' : undefined;
      return value ? {ok: true, value} : {ok: false, error: 'simulado'}; };
    const json = name === 'lote' ? {ok: true, value: args[0].map(x => one(x.name, x.args))} : one(name, args);
    return route.fulfill({json, headers: cors}).catch(() => {});
  }
  if (/imagen_id|object-miniature/.test(url.pathname)) return route.fulfill({contentType: 'image/svg+xml', body: svg});
  return route.abort();
});
const p = await ctx.newPage();
const errors = []; p.on('pageerror', e => errors.push(e.message));
await p.goto(site.url); await p.evaluate(([t, l]) => { localStorage.setItem('ui_theme', t); localStorage.setItem('ui_language', l) }, [tema, lingua]);
const scale = () => escala === '1' ? 0 : p.evaluate(s => { const css = [...document.styleSheets].flatMap(x => { try { return [...x.cssRules].map(r => r.cssText) } catch { return [] } }).join(' '); const r = document.documentElement; for (const n of new Set(css.match(/--sp-[\w]+/g) || [])) { const v = parseFloat(n.slice(5).replace('_', '.')); if (!isNaN(v)) r.style.setProperty(n, (v * s).toFixed(2) + 'px') } r.style.setProperty('--native-lh-proportional', '1'); r.style.setProperty('--native-lh-independent', '0') }, +escala);
const shot = async (name, full = true) => { await scale(); await p.waitForTimeout(300); await p.screenshot({path: out + name + '.png', fullPage: full}) };
await p.goto(site.url + '#screen=search&preset=' + encodeURIComponent(JSON.stringify({query: QUERY})));
await p.reload(); await p.waitForTimeout(4000);
await shot('resultados');
const more = p.getByRole('button', {name: /Ver \d+ m[áa]s/}).first();
if (await more.count()) { await more.click(); await p.waitForTimeout(500); await shot('resultados-abertos'); }
const hit = p.locator('.hit').first();
if (await hit.count()) {
  await hit.locator('.hit-open, .work-page, button.hit-main').first().click().catch(() => hit.click());
  await p.waitForTimeout(3500); await shot('visor', false);
  const notes = p.getByRole('button', {name: /Nota/}).first();
  if (await notes.count()) { await notes.click().catch(() => {}); await p.waitForTimeout(800); await shot('visor-nota', false); }
}
console.log(JSON.stringify({estado, W, tema, lingua, escala, errors}));
await browser.close(); await site.close();
