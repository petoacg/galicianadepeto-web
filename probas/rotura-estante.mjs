// Proba de rotura do estante de Gardados e das follas (só para desenvolvemento, nunca se publica).
// Sementa datos extremos na base local, percorre estante, cartafoles, Reorganizar, «Organizar», «Mover a…»
// e a selección, e fai capturas e medidas.
// Uso: node rotura-estante.mjs [demo|peor|baleiro|un|mil] [carpeta de saída] [o412,o320,c412,l115]
import {chromium} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {mkdirSync} from 'node:fs';
import {serve} from './servidor.mjs';
import {simulate} from './galiciana.mjs';

const estado = process.argv[2] || 'peor', out = (process.argv[3] || '/tmp/rotura/') + estado + '/';
const modos = (process.argv[4] || 'o412,o320,c412,l115').split(',');
mkdirSync(out, {recursive: true});
const now = Date.now(), d = 864e5, SEP = ' › ';
const TIT200 = 'Boletín oficial de la provincia de Pontevedra : periódico oficial de la provincia, con las disposiciones, órdenes y anuncios de las autoridades civiles, militares, judiciales y eclesiásticas de la misma';
const NOTA4000 = ('Vicente Risco cita aquí a Otero Pedrayo e a Florentino Cuevillas a propósito da excursión a San Cibrao de Las; comprobar se é a mesma xuntanza que recolle A Nosa Terra en marzo. Ollo: o nome do fotógrafo aparece como «J. Pacheco» pero noutras notas é «José Pacheco Rodríguez». ').repeat(14).slice(0, 4000);
// Nomes no límite de 60 caracteres por nivel (maxLength do campo), cinco niveis de fondo.
const L1 = 'Prensa agraria e sindicalismo labrego en Ourense 1910-1936';
const L2 = L1 + SEP + 'Celanova', L3 = L2 + SEP + 'Sociedades de agricultores e gandeiros de Celanova e Bande';
const L4 = L3 + SEP + 'Actas', L5 = L4 + SEP + 'Xuntanzas de 1922, copias mecanografadas de Florentino Cuevil';
const FICHEIRO = 'Sindicatos_agrarios_Ourense_1910-1936_fotocopias_AHPOu'; // sen espazos, como quen nomea ficheiros
let fav = [], notes = {}, folders = [], map = {}, last = null;
const page = (i, o = {}) => ({title: o.title ?? 'El Pueblo Gallego : diario de la mañana', path: o.path ?? String(1000 + i), pos: o.pos ?? (i % 40) + 1, ...(o.sen ? {} : {imageId: o.img ?? String(50000 + i)}),
  parent: o.parent ?? `El Pueblo Gallego ${1930 + i % 20} xaneiro ${1 + i % 28}`, at: o.at ?? 0, ...(o.q ? {q: o.q} : {}), ...(o.snips ? {snips: o.snips} : {})});
const key = h => `${h.path}|${h.pos}`;
if (estado === 'demo') {
  fav = [page(1, {at: now - 36e5}), page(2, {at: now - d}), page(3, {at: now - 3 * d}), page(4, {at: now - 5 * d})];
  folders = ['Risco', 'Conde', 'Conde' + SEP + 'Cartas'];
  map = {[key(fav[1])]: ['Risco'], [key(fav[2])]: ['Conde'], [key(fav[3])]: ['Conde' + SEP + 'Cartas']};
  notes = {[key(fav[1])]: 'Risco cita a Otero'};
} else if (estado === 'peor') {
  fav = [
    page(1, {pos: 1284, title: TIT200, parent: TIT200 + ' 1912 marzo 4', at: now + 2 * d, q: 'Irmandade da Fala Coruña xuntanza',
      snips: ['…a Irmandade da Fala celebrou onte a súa xuntanza na Coruña, con asistencia de Antón Villar Ponte, Lois Porteiro Garea e outros moitos irmáns chegados de Ferrol, Santiago e Betanzos…']}), // data no futuro: copia dun móbil co reloxo adiantado
    page(2, {pos: 1, title: 'Galicia', parent: 'Galicia 1922 maio 1', at: now - 6e4}),
    page(3, {title: TIT200, parent: TIT200 + ' 1912 marzo 4', pos: 2, path: '1001', at: now - 2 * d}),
    page(4, {at: 0, sen: true}), // gardada antes de haber miniaturas
    page(7, {img: '404', at: now - 8 * d, title: 'Heraldo de Vigo'}), // miniatura que xa non existe page(5, {at: now - 3 * 365 * d, title: 'Nós : boletín mensual da cultura galega'}),
    page(6, {title: 'A Nosa Terra : semanario nacionalista', at: now - 4 * d}),
    ...Array.from({length: 24}, (_, i) => page(10 + i, {path: '7777', pos: i + 1, title: 'Vida Gallega : ilustración regional', parent: 'Vida Gallega 1925 febreiro 10', at: now - (i + 5) * d})),
    ...Array.from({length: 30}, (_, i) => page(40 + i, {at: i < 5 ? now - (i + 30) * d : 0}))];
  notes = {[key(fav[0])]: NOTA4000, [key(fav[1])]: 'Ok', [key(fav[3])]: 'Pacheco? 🤔\nver 1931\n\nPreguntar no arquivo', [key(fav[5])]: 'Risco'};
  folders = [L1, L2, L3, L4, L5, 'A', '📌 Pendente de citar', FICHEIRO, 'Sen nada aínda', 'Un de cada', 'Un de cada' + SEP + 'Fillo',
    ...Array.from({length: 12}, (_, i) => `Investigación ${i + 1}`), 'Recomendacións da casa'];
  map = {[key(fav[0])]: [L5, 'A', '📌 Pendente de citar', FICHEIRO, 'Investigación 1', 'Investigación 2', 'Investigación 3'],
    [key(fav[1])]: ['A'], [key(fav[3])]: [L1, 'Un de cada'], [key(fav[2])]: [L2], [key(fav[4])]: [FICHEIRO]};
  fav.slice(6, 30).forEach(h => { map[key(h)] = [L3]; });
  last = L5; // «Cartafol actual»: o máis fondo e longo
} else if (estado === 'un') {
  fav = [page(1, {pos: 1, at: now})]; notes = {[key(fav[0])]: 'Unha nota'}; folders = ['Un', 'Un' + SEP + 'Fillo']; map = {[key(fav[0])]: ['Un']}; last = 'Un';
} else if (estado === 'mil') {
  fav = Array.from({length: 1284}, (_, i) => page(i, {at: i < 300 ? now - i * 36e5 : 0, pos: (i % 60) + 1}));
  for (let i = 0; i < 1284; i += 7) notes[key(fav[i])] = 'Nota da páxina ' + i;
  folders = Array.from({length: 40}, (_, i) => `Investigación ${String(i + 1).padStart(2, '0')}`);
  for (let i = 0; i < 40; i++) folders.push(folders[i] + SEP + 'Fontes', folders[i] + SEP + 'Fontes' + SEP + 'Prensa');
  fav.forEach((h, i) => { map[key(h)] = [folders[i % 40], ...(i % 3 ? [] : [folders[i % 40] + SEP + 'Fontes'])]; });
  last = folders[0];
}
const prefs = {fav_json: fav, notes_json: notes, fav_folders: folders, fav_folder_map: map, search_saved_json: []};
const wrap = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, {type: 'STRING', values: [JSON.stringify(v)]}]));

const site = await serve(fileURLToPath(new URL('../pwa/experiments/apps-script-reference/build/pages/', import.meta.url)));
const b = await chromium.launch({channel: process.env.GDP_CHANNEL || undefined});
const informe = [];
const nota = (...a) => { const l = a.join(' '); informe.push(l); console.log(l); };

// Medidas: desbordes do documento, caixas que saen da pantalla, texto cortado sen xeito de lelo, textos raros.
const medir = () => {
  const W = innerWidth, o = [];
  if (document.documentElement.scrollWidth > W + 1) o.push('DOCUMENTO DESBORDA: ' + document.documentElement.scrollWidth + ' > ' + W);
  const visible = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
  for (const e of document.querySelectorAll('button, a, h1, h2, h3, p, span, small, label, input, li')) {
    if (!visible(e) || e.closest('.sr-only') || e.tagName === 'INPUT') continue;
    const r = e.getBoundingClientRect(), cs = getComputedStyle(e), txt = (e.innerText || e.value || '').trim().slice(0, 50);
    const fixed = e.closest('.m3-sheet, dialog, .m3-snackbar') || cs.position === 'fixed';
    if ((r.right > W + 1 || r.left < -1) && !e.closest('.archive-shelf-stack')) o.push(`FÓRA DA PANTALLA (${Math.round(r.left)}→${Math.round(r.right)}): <${e.tagName.toLowerCase()} class="${e.className}"> «${txt}»`);
    if (e.children.length === 0 && txt && e.scrollWidth > e.clientWidth + 1 && /hidden|clip/.test(cs.overflow + cs.overflowX) && cs.textOverflow !== 'ellipsis')
      o.push(`CORTADO SEN «…»: <${e.tagName.toLowerCase()} class="${e.className}"> «${txt}»`);
    if (e.children.length === 0 && txt && cs.textOverflow === 'ellipsis' && e.scrollWidth > e.clientWidth + 1 && !e.title && !e.closest('[title]') && !e.closest('[aria-label]'))
      o.push(`ELIPSE SEN TÍTULO: <${e.tagName.toLowerCase()} class="${e.className}"> «${txt}»`);
    void fixed;
  }
  const t = document.body.innerText;
  for (const m of t.matchAll(/\b(undefined|NaN|null|Invalid Date)\b|\b1 (páxinas|cartafoles|notas|seleccionadas)\b|\b0 (páxina|nota)\b|hai -\d|en -\d/g)) o.push('TEXTO: «' + m[0] + '»');
  // Ítems cuxas miniaturas non teñen proporción de papel (esmagadas)
  for (const i of document.querySelectorAll('.archive-shelf-cover, .archive-shelf-stack img, .archive-preview img, .shelf-sheet img')) {
    const r = i.getBoundingClientRect(); if (r.width && r.height && (r.width / r.height > 1.2)) o.push(`MINIATURA ESMAGADA ${Math.round(r.width)}×${Math.round(r.height)} <${i.className}>`);
  }
  return [...new Set(o)].slice(0, 40);
};

async function run(tag, {width = 412, scheme = 'dark', escala = 1} = {}) {
  const c = await b.newContext({viewport: {width, height: 915}, deviceScaleFactor: 2, colorScheme: scheme, isMobile: true, hasTouch: true, locale: 'gl-ES',
    userAgent: 'Mozilla/5.0 (Linux; Android 16; Pixel 10) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0 Mobile Safari/537.36'});
  await simulate(c, []);
  // Miniaturas: papel cun ton distinto por páxina; «404» non existe.
  await c.route(/object-miniature/, r => { const id = new URL(r.request().url()).searchParams.get('id');
    if (id === '404') return r.fulfill({status: 404, body: ''});
    const h = (Number(id) * 37) % 360; return r.fulfill({contentType: 'image/svg+xml', body: `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="420"><rect width="300" height="420" fill="hsl(${h} 25% 82%)"/><g fill="#555">${Array.from({length: 14}, (_, k) => `<rect x="24" y="${40 + k * 26}" width="${200 + (k * 13) % 50}" height="8"/>`).join('')}</g><text x="24" y="28" font-size="22" font-family="serif" fill="#222">${id}</text></svg>`}); });
  const p = await c.newPage(); p.setDefaultTimeout(6000);
  await p.goto(site.url); await p.waitForTimeout(1000);
  await p.evaluate(([v, last]) => new Promise(r => { localStorage.setItem('gdpeto-notas-soltas', '1');
    if (last) localStorage.setItem('gdpeto-ultimo-cartafol', JSON.stringify({name: last, at: Date.now()}));
    const o = indexedDB.open('galiciana-de-peto', 1); o.onupgradeneeded = () => o.result.createObjectStore('state');
    o.onsuccess = () => { const t = o.result.transaction('state', 'readwrite'); t.objectStore('state').put(v, 'preferences'); t.oncomplete = () => { o.result.close(); r(); }; }; }), [wrap(prefs), last]);
  const escalar = async () => { if (escala === 1) return; await p.evaluate(s => { const names = new Set();
    for (const sh of document.styleSheets) { try { for (const m of [...sh.cssRules].map(r => r.cssText).join('').matchAll(/--sp-(\d+(?:_\d+)?)/g)) names.add(m[1]); } catch {} }
    for (const n of names) document.documentElement.style.setProperty('--sp-' + n, (parseFloat(n.replace('_', '.')) * s) + 'px');
    document.documentElement.style.setProperty('--native-lh-proportional', '1'); document.documentElement.style.setProperty('--native-lh-independent', '0');
    dispatchEvent(new Event('resize')); }, escala); };
  const ir = async hash => { await p.goto(site.url + hash); await p.waitForTimeout(900); await escalar(); await p.waitForTimeout(300); };
  const shot = async (n, full = false) => { await p.waitForTimeout(500); await p.screenshot({path: `${out}${tag}-${n}.png`, fullPage: full});
    for (const l of await p.evaluate(medir)) nota(`[${estado} ${tag} ${n}]`, l); };
  const paso = async (n, f) => { try { await f(); } catch (e) { nota(`[${estado} ${tag} ${n}] NON SE PUIDO: ${String(e.message).split('\n')[0]}`); } };

  await paso('estante', async () => { const t0 = Date.now(); await ir('#screen=saved'); await p.waitForSelector('.archive-shelf, .archive-first', {timeout: 15000});
    nota(`[${estado} ${tag}] Gardados pinta en ${Date.now() - t0} ms`); await shot('1-estante'); await shot('1-estante-enteiro', true); });
  await paso('reorganizar', async () => { await p.getByRole('button', {name: 'Reorganizar'}).first().click(); await shot('2-reorganizar', true); await p.getByRole('button', {name: 'Feito'}).first().click(); });
  await paso('todo', async () => { const t0 = Date.now(); await p.locator('.archive-shelf-lead').click(); await p.waitForSelector('.archive-native-hit', {timeout: 15000});
    nota(`[${estado} ${tag}] Todo o gardado pinta en ${Date.now() - t0} ms`); await shot('3-todo'); await shot('3-todo-enteiro', true); });
  await paso('seleccion', async () => { await p.getByRole('button', {name: /^Seleccionar/}).first().click(); await p.locator('.archive-native-hit .archive-preview').first().click(); await shot('4-seleccion-1'); });
  await paso('organizar', async () => { await ir('#screen=saved&folder=' + encodeURIComponent('Archivador general'));
    await p.getByRole('button', {name: /^Organizar páxina/}).first().click(); await p.waitForSelector('.m3-sheet'); await shot('5-organizar');
    const lista = p.locator('.m3-sheet .shelf-sheet-scroll, .m3-sheet [class*=scroll]').first(); if (await lista.count()) await lista.evaluate(e => { e.scrollTop = e.scrollHeight; });
    await shot('5-organizar-fin');
    const dentro = p.getByRole('button', {name: /dentro/i}); if (await dentro.count()) { await dentro.first().click(); await shot('5-organizar-ramas'); } });
  if (estado === 'peor' || estado === 'un' || estado === 'demo') {
    const top = estado === 'peor' ? L1 : estado === 'un' ? 'Un' : 'Conde';
    await paso('cartafol', async () => { await ir('#screen=saved&folder=' + encodeURIComponent(top)); await shot('6-cartafol'); });
    if (estado === 'peor') await paso('fondo', async () => { await ir('#screen=saved&folder=' + encodeURIComponent(L5)); await shot('7-cartafol-fondo');
      await ir('#screen=saved&folder=' + encodeURIComponent(L3)); await shot('7-cartafol-24-paxinas', true);
      for (const f of [FICHEIRO, 'Un de cada', 'Sen nada aínda', '📌 Pendente de citar']) { await ir('#screen=saved&folder=' + encodeURIComponent(f)); await shot('8-' + f.replace(/[^a-z]/gi, '').slice(0, 12)); } });
    await paso('mover', async () => { await ir('#screen=saved&folder=' + encodeURIComponent(estado === 'peor' ? L5 : top));
      await p.getByRole('button', {name: 'Opcións do cartafol'}).click(); await p.getByRole('menuitem', {name: /Mover a/}).click(); await p.waitForSelector('.m3-sheet'); await shot('9-mover'); });
    await paso('renomear', async () => { await ir('#screen=saved&folder=' + encodeURIComponent(estado === 'peor' ? L5 : top));
      await p.getByRole('button', {name: 'Opcións do cartafol'}).click(); await p.getByRole('menuitem', {name: /Renomear/}).click(); await shot('10-renomear'); });
  }
  if (estado === 'mil') await paso('mil-cartafol', async () => { const t0 = Date.now(); await ir('#screen=saved&folder=' + encodeURIComponent(folders[0])); nota(`[mil ${tag}] cartafol con 32 páxinas en ${Date.now() - t0} ms`); await shot('6-cartafol'); });
  await c.close();
}
for (const m of modos) {
  if (m === 'o412') await run('o412');
  if (m === 'o320') await run('o320', {width: 320});
  if (m === 'c412') await run('c412', {scheme: 'light'});
  if (m === 'l115') await run('l115', {escala: 1.15});
}
await b.close(); await site.close();
