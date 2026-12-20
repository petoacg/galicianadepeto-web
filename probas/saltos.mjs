// Saltos de deseño (só para desenvolvemento, nunca se publica): carga cada pantalla en frío, con rede lenta
// (Slow 4G de DevTools, CPU ×4 no móbil) e coa pasarela e as miniaturas tardando o que tardan de verdade,
// a 390 e a 1440 px. Rexistra cada desprazamento (Layout Instability API), o que se moveu e cara a onde,
// e grava un vídeo con cada salto marcado en vermello.
// Uso: node saltos.mjs <etiqueta> [pantallas separadas por comas] [movil,escritorio]
//   saída: /tmp/saltos/<etiqueta>/ (informe.md, saltos.json e un .webm por pantalla e ancho)
import {chromium} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {mkdirSync, writeFileSync, renameSync} from 'node:fs';
import {serve} from './servidor.mjs';
import {simulate} from './galiciana.mjs';

const etiqueta = process.argv[2] || 'antes', so = process.argv[3] ? process.argv[3].split(',') : null;
const anchos = (process.argv[4] || 'movil,escritorio').split(',');
const out = (process.env.GDP_SALTOS || '/tmp/saltos/') + etiqueta + '/'; mkdirSync(out, {recursive: true});
const now = Date.now(), d = 864e5;

// —— Datos dunha persoa que xa usa a app ——
const rec = (i, o = {}) => ({title: o.title ?? 'El Pueblo Gallego : diario de la mañana', path: String(900001), position: 2 + (i % 3) * 3, parentTitle: o.parent ?? `El Pueblo Gallego 193${i % 10} xaneiro ${1 + i % 28}`,
  savedAt: now - i * 36e5, imageId: String(50000 + i)});
const fav = Array.from({length: 14}, (_, i) => ({...rec(i), path: String(1000 + i), position: 1 + i}));
const prefs = {fav_json: fav, notes_json: {[`${fav[0].path}|${fav[0].position}`]: 'Risco cita aquí a Otero Pedrayo.'}, fav_folders: ['Risco', 'Irmandades', 'Irmandades › Coruña'],
  fav_folder_map: {[`${fav[0].path}|${fav[0].position}`]: ['Risco'], [`${fav[1].path}|${fav[1].position}`]: ['Irmandades › Coruña']},
  search_history_json: [{query: 'mestre canteiro', fullText: true, createdAt: now - 36e5}, {query: 'Vicente Risco', createdAt: now - d}],
  search_saved_json: [{id: 's1', query: 'Irmandade da Fala', createdAt: now - 2 * d}],
  last_reading: {title: 'Boletín de proba', path: '900001', position: 2, parent: 'Boletín de proba 1912', imageId: '8002', at: now - 6e5}};
const reading = Array.from({length: 30}, (_, i) => ({path: String(3000 + i), title: 'Nós', parentTitle: `Nós 192${i % 10} outubro ${1 + i % 28}`, imageId: String(70000 + i), position: 1 + i % 9, at: now - i * 36e5}));
const recos = {items: Array.from({length: 6}, (_, i) => ({path: String(2001 + i), position: 2 + i, imageId: String(60001 + i), title: 'Vida Gallega', parentTitle: `Vida Gallega 1925 febreiro ${i + 1}`, note: 'Castelao debuxa a portada.', zones: []})), publicado: now - 3 * d};
const wrap = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, {type: 'STRING', values: [JSON.stringify(v)]}]));

// —— O que tarda cada cousa ——
const espera = ms => new Promise(r => setTimeout(r, ms));
const hash = s => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const pasarela = name => name === 'buscarReferencia' ? 2200 : 1400 + hash(name) % 700;   // Pasarela (latencia simulada): 1,4–2,2 s
const miniatura = id => 300 + hash(id) % 1500;                                          // cada miniatura ao seu ritmo
const papel = id => { const h = (Number(id) * 37) % 360; return `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="420"><rect width="300" height="420" fill="hsl(${h} 25% 82%)"/><g fill="#555">${Array.from({length: 14}, (_, k) => `<rect x="24" y="${40 + k * 26}" width="${200 + (k * 13) % 50}" height="6"/>`).join('')}</g></svg>`; };
const esc = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const obras = Array.from({length: 24}, (_, i) => ({t: ['Follas novas', 'Cantares gallegos', 'Memoria de la Comisión Provincial de Monumentos de Orense', 'Nós'][i % 4] + (i > 3 ? ' ' + i : ''), a: 'Castro, Rosalía de (1837-1885)', y: String(1863 + i)}));
const coleccion = () => `<html><body><div class="navegacion_resultados">1 al 24 de 24</div><div class="nav_registros">${obras.map((w, i) =>
  `<div class="nav_registro"><!-- Id: ${474000 + i} --><span class="titulo"><a href="registro.do?id=${474000 + i}" title="${esc(w.t)}">${esc(w.t)}</a></span><img src="https://biblioteca.galiciana.gal/es/media/object-miniature.do?id=${80000 + i}"/><a href="grupo.do?path=${474000 + i}">ver</a><span class="Z3988" title="rft.au=${encodeURIComponent(w.a)}&amp;rft.date=${w.y}"></span></div>`).join('')}</div></body></html>`;

const site = await serve(fileURLToPath(new URL('../pwa/experiments/apps-script-reference/build/pages/', import.meta.url)));
const b = await chromium.launch({channel: process.env.GDP_CHANNEL || undefined});
async function rede(c, lento) {
  await simulate(c, [], () => 0, {recos});
  await c.route(u => u.hostname !== '127.0.0.1', async route => {
    const r = route.request(), url = new URL(r.url());
    if (/object-miniature/.test(url.pathname)) { const id = url.searchParams.get('id') || 1; if (lento) await espera(miniatura(id)); return route.fulfill({contentType: 'image/svg+xml', body: papel(id)}).catch(() => {}); }
    if (url.hostname === 'script.google.com' || url.hostname.endsWith('.run.app')) {
      const {name, args} = JSON.parse(r.postData() || '{}'), calls = name === 'lote' ? args[0] : [{name, args}];
      if (lento) await espera(Math.max(...calls.map(x => pasarela(x.name))));
      const col = x => x.name === 'catalogoReferencia' && /resultados_busqueda|resultados_ocr/.test(x.args[0]);
      if (calls.some(col)) { const one = x => col(x) ? {ok: true, value: coleccion()} : {ok: false, error: 'simulado'};
        return route.fulfill({json: name === 'lote' ? {ok: true, value: calls.map(one)} : one(calls[0]), headers: {'access-control-allow-origin': '*'}}).catch(() => {}); }
      return route.fallback();
    }
    if (url.pathname.endsWith('imagen_id.do') && lento) await espera(900);
    return route.fallback();
  });
}

// Un estado sementado unha vez (IndexedDB e localStorage), e cada medida parte del sen caché nin service worker.
const sementar = await b.newContext({serviceWorkers: 'block'}); await rede(sementar, false);
const ps = await sementar.newPage(); await ps.goto(site.url); await ps.waitForTimeout(800);
await ps.evaluate(([v, reading]) => new Promise(r => { localStorage.setItem('gdpeto-reading-history-on', '1'); localStorage.setItem('gdpeto-reading-history', JSON.stringify(reading));
  localStorage.setItem('gdpeto-ultimo-cartafol', JSON.stringify({name: 'Risco', at: Date.now()}));
  const o = indexedDB.open('galiciana-de-peto', 1); o.onupgradeneeded = () => o.result.createObjectStore('state');
  o.onsuccess = () => { const t = o.result.transaction('state', 'readwrite'); t.objectStore('state').put(v, 'preferences'); t.oncomplete = () => { o.result.close(); r(); }; }; }), [wrap(prefs), reading]);
await ps.reload(); await ps.waitForTimeout(1500);
const estado = await sementar.storageState({indexedDB: true}); await sementar.close();

// O observador: cada desprazamento, o que se moveu (sen o seu texto) e un recadro vermello no vídeo.
const observador = () => {
  window.__shifts = []; window.__fase = 'carga'; let lastInput = -1e9;
  for (const k of ['pointerdown', 'keydown']) addEventListener(k, () => { lastInput = performance.now(); }, true);
  const path = n => { const parts = []; for (let e = n, k = 0; e && e.nodeType === 1 && k < 3; e = e.parentElement, k++) parts.unshift(e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + [...e.classList].slice(0, 3).map(c => '.' + c).join('')); return parts.join(' > '); };
  const flash = r => { const f = document.createElement('div'); Object.assign(f.style, {position: 'fixed', left: r.x + 'px', top: r.y + 'px', width: r.width + 'px', height: r.height + 'px', outline: '3px solid red', zIndex: 2147483647, pointerEvents: 'none', transition: 'opacity 1s'}); document.documentElement.append(f); setTimeout(() => { f.style.opacity = '0'; }, 50); setTimeout(() => f.remove(), 1100); };
  new PerformanceObserver(list => { for (const e of list.getEntries()) {
    window.__shifts.push({t: Math.round(e.startTime), value: e.value, afterInput: e.hadRecentInput || e.startTime - lastInput < 500, fase: window.__fase,
      sources: e.sources.map(s => ({node: path(s.node), interactive: !!s.node?.closest?.('a,button,input,select,textarea,[role=button],[role=tab]') || !!s.node?.querySelector?.('a,button,input,[role=button]'),
        from: [s.previousRect.x, s.previousRect.y, s.previousRect.width, s.previousRect.height].map(Math.round), to: [s.currentRect.x, s.currentRect.y, s.currentRect.width, s.currentRect.height].map(Math.round)}))});
    e.sources.forEach(s => flash(s.currentRect)); } }).observe({type: 'layout-shift', buffered: true});
};

const R = '#screen=search&preset=' + encodeURIComponent(JSON.stringify({query: 'mestre canteiro', fullText: true}));
// Pantallas: onde se carga e, se hai, o que fai alguén despois (o fluxo).
const pantallas = {
  inicio: {hash: '#screen=home'},
  resultados: {hash: R, fluxo: async p => { await p.getByRole('button', {name: /^Gardar páxina 2/}).click(); await p.waitForTimeout(1500); await p.getByRole('button', {name: /^Orde:/}).click(); await p.waitForTimeout(600); await p.keyboard.press('Escape'); }},
  buscar: {hash: '#screen=search', fluxo: async p => { const f = p.getByRole('searchbox').or(p.getByRole('combobox')).first(); await f.click(); await f.fill('mestre canteiro'); await f.press('Enter'); }},
  visor: {hash: R, fluxo: async p => { await p.locator('.thumb-button').first().click(); await p.waitForURL(/screen=viewer/); await p.waitForTimeout(3500); await p.getByRole('button', {name: 'Seguinte', exact: true}).click(); }},
  explorar: {hash: '#screen=explore'},
  coleccion: {hash: '#screen=explore', fluxo: async p => { await p.locator('.explore-shelf-item').first().click(); }},
  hemeroteca: {hash: '#screen=hemeroteca'},
  gardados: {hash: '#screen=saved', fluxo: async p => { await p.getByRole('button', {name: /^Todo o gardado/}).click(); }},
  cartafol: {hash: '#screen=saved&folder=Risco'},
  historial: {hash: '#screen=history'},
  lendo: {hash: '#screen=reading'},
  axustes: {hash: '#screen=about'},
  copia: {hash: '#screen=backup'},
};
const medidas = {movil: {viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, deviceScaleFactor: 2, cpu: 4}, escritorio: {viewport: {width: 1440, height: 900}, cpu: 1}};

function cls(shifts) { let best = 0, win = 0, start = -1, last = -1;
  for (const s of shifts.filter(x => !x.afterInput)) { if (s.t - last > 1000 || s.t - start > 5000) { win = 0; start = s.t; } win += s.value; last = s.t; best = Math.max(best, win); } return best; }

const todo = {};
for (const [nome, def] of Object.entries(pantallas)) { if (so && !so.includes(nome)) continue;
  for (const ancho of anchos) { const m = medidas[ancho];
    const c = await b.newContext({...m, cpu: undefined, storageState: estado, serviceWorkers: 'block', locale: 'gl-ES', recordVideo: {dir: out + 'tmp/', size: m.viewport}});
    await rede(c, true); await c.addInitScript(observador);
    const p = await c.newPage(); const cdp = await c.newCDPSession(p);
    await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled', {cacheDisabled: true});
    await cdp.send('Network.emulateNetworkConditions', {offline: false, latency: 562.5, downloadThroughput: 1.6e6 / 8 * .9, uploadThroughput: 750e3 / 8 * .9});
    if (m.cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', {rate: m.cpu});
    let erro = '';
    try {
      await p.goto(site.url + def.hash, {waitUntil: 'load', timeout: 60000}); await p.waitForLoadState('networkidle', {timeout: 30000}).catch(() => {}); await p.waitForTimeout(3000);
      if (def.fluxo) { await p.evaluate(() => { window.__fase = 'fluxo'; }); await def.fluxo(p); await p.waitForLoadState('networkidle', {timeout: 30000}).catch(() => {}); await p.waitForTimeout(3000); }
    } catch (e) { erro = String(e.message).split('\n')[0]; }
    const shifts = await p.evaluate(() => window.__shifts).catch(() => []);
    const video = p.video(); await c.close(); if (video) renameSync(await video.path(), `${out}${nome}-${ancho}.webm`);
    todo[`${nome}-${ancho}`] = {erro, cls: cls(shifts.filter(s => s.fase === 'carga')), shifts};
    console.log(`${nome}-${ancho}: CLS ${cls(shifts.filter(s => s.fase === 'carga')).toFixed(3)} · ${shifts.length} saltos (${shifts.filter(s => s.sources.some(x => x.interactive) && !s.afterInput).length} moven algo tocable sen toque)${erro ? ' · ERRO ' + erro : ''}`);
  } }
writeFileSync(out + 'saltos.json', JSON.stringify(todo, null, 1));
let md = `# Saltos (${etiqueta})\n\n| Pantalla | CLS carga | Saltos | Movendo algo tocable | Tras un toque |\n|---|---|---|---|---|\n`;
for (const [k, v] of Object.entries(todo)) md += `| ${k} | ${v.cls.toFixed(3)} | ${v.shifts.length} | ${v.shifts.filter(s => s.sources.some(x => x.interactive)).length} | ${v.shifts.filter(s => s.afterInput).length} |\n`;
for (const [k, v] of Object.entries(todo)) { if (!v.shifts.length) continue; md += `\n## ${k}\n`;
  for (const s of v.shifts) md += `- ${s.t} ms · ${s.fase} · ${s.value.toFixed(4)}${s.afterInput ? ' · tras toque' : ''}\n` + s.sources.map(x => `  - \`${x.node}\`${x.interactive ? ' (tocable)' : ''} ${x.from.join(',')} → ${x.to.join(',')}\n`).join(''); }
writeFileSync(out + 'informe.md', md);
await b.close(); await site.close();
