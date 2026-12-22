import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const home = 'https://petoacg.github.io/galicianadepeto-web/';
const page = read('../public/404.html');

test('404.html leva ao inicio real nos dous idiomas, sen rutas relativas', () => {
  assert.equal(page.split(`href="${home}"`).length - 1, 2, 'falta a ligazón ao inicio en gallego ou en español');
  assert.ok(page.includes('lang="gl"') && page.includes('lang="es"'));
  assert.ok(!/(?:href|src)="(?!https:)/.test(page), 'GitHub Pages serve o 404 en calquera profundidade: nada de rutas relativas');
});

test('a compilación publica o 404.html e fixa o enderezo canónico', () => {
  const build = read('../experiments/apps-script-reference/build.mjs');
  assert.ok(build.includes("'404.html'"), 'build.mjs non copia o 404.html');
  assert.ok(build.includes('rel="canonical" href="\' + home'), 'build.mjs non escribe o canonical');
  const workflow = read('../../.github/workflows/publicar.yml');
  assert.equal(workflow.split('404.html').length - 1, 2, 'publicar.yml debe copiar e subir o 404.html');
});
