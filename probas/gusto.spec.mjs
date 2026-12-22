// Reglas de gusto (DESIGN.md › Letra y Color): nunca cursiva ni brillo en el texto.
import {test, expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const fonte = new URL('../pwa/src/', import.meta.url);
const css = [...readFileSync(new URL('app.css', fonte), 'utf8').matchAll(/@import '\.\/([^']+)'/g)].map(m => readFileSync(new URL(m[1], fonte), 'utf8')).join('\n');

test('sen cursiva en toda a app', () => {
  expect(css.match(/font-style\s*:\s*italic|font\s*:\s*italic|<em>|<i>/g) ?? []).toEqual([]);
});

test('sen brillo no texto (text-shadow)', () => {
  expect(css.match(/text-shadow\s*:\s*(?!none)[^;}]+/g) ?? []).toEqual([]);
});

// DESIGN.md › Arranque: no iPhone a app instalada nunca usa a barra translúcida (iOS difuminaba o título do visor, 12 dec).
test('barra de estado do iPhone opaca, nunca black-translucent', () => {
  for (const file of ['../pwa/index.html', '../pwa/experiments/apps-script-reference/build.mjs'])
    expect(readFileSync(fileURLToPath(new URL(file, import.meta.url)), 'utf8')).not.toMatch(/black-translucent/);
});

// DESIGN.md › Espazo: todo bloque dunha pantalla empeza na marxe de 20 px; a reixa de obras tamén (12 dec).
test('a reixa dunha colección aliña co buscador', async ({page, context}) => {
  const {serve} = await import('./servidor.mjs');
  const {simulate} = await import('./galiciana.mjs');
  const site = await serve(fileURLToPath(new URL(process.env.GDP_SITE ?? '../', import.meta.url)));
  const card = n => `<div class="nav_registro"><!-- Id: ${900100 + n} --><div class="titulo"><a href="x" title="Obra de proba ${n}">Obra de proba ${n}</a></div><a href="grupo.do?path=${900200 + n}">Copia</a></div>`;
  await simulate(context, [], () => 0, {ficha: `<html><body>${[1, 2, 3, 4].map(card).join('')}</body></html>`});
  try {
    await page.setViewportSize({width: 412, height: 900});
    await page.goto(site.url + '#screen=collections&code=MONOGRAFIA&title=Libros');
    const first = page.locator('.collection-work').first();
    await expect(first).toBeVisible({timeout: 15000}); await expect(page.locator('#main.arriving')).toHaveCount(0);
    // Nunha soa lectura: a lista pode volver pintarse entre dúas.
    const lados = () => page.evaluate(() => ['.catalogue-collections .catalogue-search', '.collection-work'].map(q => Math.round(document.querySelector(q)?.getBoundingClientRect().x ?? -1)));
    await expect.poll(lados).toEqual([20, 20]);
  } finally { await site.close(); }
});

// DESIGN.md › colors › primary-action: en escuro, o texto do botón principal é grafito (#212425), non azul mariño (20 dec).
test('botón principal escuro: texto grafito sobre celeste', async ({page, context}) => {
  const {serve} = await import('./servidor.mjs');
  const {simulate} = await import('./galiciana.mjs');
  const site = await serve(fileURLToPath(new URL(process.env.GDP_SITE ?? '../', import.meta.url)));
  await simulate(context, []);
  try {
    await page.goto(site.url + '#screen=explore');
    const button = page.locator('.m3-filled-button').first();
    await expect(button).toBeVisible({timeout: 15000});
    await expect(button).toHaveCSS('color', 'rgb(33, 36, 37)');
    await expect(button).toHaveCSS('background-color', 'rgb(141, 202, 230)');
  } finally { await site.close(); }
});
