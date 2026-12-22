// 22 dec: polido da crítica: borrar unha soa busca, o índice da Hemeroteca continuo e as marxes da publicación.
import {test, expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {serve} from './servidor.mjs';
import {simulate} from './galiciana.mjs';

let site;
test.beforeAll(async () => { site = await serve(fileURLToPath(new URL(process.env.GDP_SITE ?? '../', import.meta.url))); });
test.afterAll(async () => { await site?.close(); });
test.use({viewport: {width: 390, height: 844}});

test('Historial: «Editar» quita unha soa busca ou obra e «Desfacer» devólvea ao seu sitio', async ({page, context}) => {
  await simulate(context, []);
  await page.goto(site.url + '#screen=legal');
  await page.evaluate(agora => new Promise(ok => {
    localStorage.setItem('gdpeto-reading-history-on', '1');
    localStorage.setItem('gdpeto-reading-history', JSON.stringify([{path: '3000', title: 'Revista de proba', imageId: '70000', position: 2, at: agora - 3000}]));
    const open = indexedDB.open('galiciana-de-peto', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('state');
    open.onsuccess = () => { const t = open.result.transaction('state', 'readwrite');
      t.objectStore('state').put({search_history_json: {type: 'STRING', values: [JSON.stringify([{id: 'a', query: 'mestre canteiro', createdAt: agora - 1000}, {id: 'b', query: 'ponte vella', createdAt: agora - 2000}])]}}, 'preferences');
      t.oncomplete = () => { open.result.close(); ok(); }; };
  }), Date.now());
  await page.goto(site.url + '#screen=history');
  await page.reload();
  const filas = page.locator('.history-row strong');
  await expect(filas).toHaveText(['mestre canteiro', 'ponte vella', 'Revista de proba']);
  await page.getByRole('button', {name: 'Editar'}).click();
  await page.getByRole('button', {name: 'Quitar do historial: ponte vella'}).click();
  await expect(filas).toHaveText(['mestre canteiro', 'Revista de proba']);
  await page.getByRole('button', {name: 'Desfacer'}).click();
  await expect(filas).toHaveText(['mestre canteiro', 'ponte vella', 'Revista de proba']);
  await page.getByRole('button', {name: 'Quitar do historial: Revista de proba'}).click();
  await expect(filas).toHaveText(['mestre canteiro', 'ponte vella']);
  await page.getByRole('button', {name: 'Desfacer'}).click();
  await expect(filas).toHaveText(['mestre canteiro', 'ponte vella', 'Revista de proba']);
  await page.getByRole('button', {name: 'Feito'}).click();
  await expect(page.getByRole('button', {name: /^Quitar do historial/})).toHaveCount(0);
});

const indice = url => {
  const n = Number(new URL(url).searchParams.get('posicion') || 1);
  const titulos = Array.from({length: 20}, (_, i) => `<tr><td><a href="numeros_por_mes.do?idPublicacion=${n * 100 + i}">Gaceta de proba ${n}-${String(i + 1).padStart(2, '0')}</a></td></tr>`).join('');
  return `<html><body><table class="nav_registros">${titulos}</table>${n < 2 ? '<a href="listar_cabeceras.do?letra=A&posicion=2">2</a>' : '<a href="listar_cabeceras.do?letra=A&posicion=1">1</a>'}</body></html>`;
};

test('Hemeroteca: o índice segue ao chegar ao final, sen botón «Seguinte»', async ({page, context}) => {
  await simulate(context, [], () => 0, {indice});
  await page.goto(site.url + '#screen=hemeroteca');
  const filas = page.locator('.catalogue-list-row');
  await expect(filas).toHaveCount(20);
  await expect(page.locator('.catalogue-count')).toHaveText('Letra A · 20 títulos · seguen ao baixar');
  await expect(page.locator('.catalogue-pagination')).toHaveCount(0);
  await filas.last().scrollIntoViewIfNeeded();
  await expect(filas).toHaveCount(40);
  await expect(page.locator('.catalogue-count')).toHaveText('Letra A · 40 títulos');
  await expect(page.locator('.catalogue-end')).toHaveCount(0);
});

test('Publicación: «Ver o título completo» empeza na marxe do título', async ({page, context}) => {
  await simulate(context, []);
  await page.goto(site.url + '#screen=hemeroteca&id=1&title=' + encodeURIComponent('Gaceta de proba : boletín inventado de avisos e novas da comarca, con suplemento semanal'));
  const boton = page.getByRole('button', {name: 'Ver o título completo'});
  await expect(boton).toBeVisible();
  const [titulo, texto] = await page.evaluate(() => {
    const h = document.querySelector('.publication-title'), b = document.querySelector('.hemeroteca-content>.text-button'), r = document.createRange();
    r.selectNodeContents(b);
    return [h.getBoundingClientRect().left, r.getBoundingClientRect().left];
  });
  expect(Math.abs(texto - titulo)).toBeLessThanOrEqual(1);
});
