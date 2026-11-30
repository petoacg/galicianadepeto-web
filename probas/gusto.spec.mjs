// Reglas de gusto de Pedro (DESIGN.md › Letra y Color): nunca cursiva ni brillo en el texto.
import {test, expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const css = readFileSync(fileURLToPath(new URL('../pwa/src/app.css', import.meta.url)), 'utf8');

test('sen cursiva en toda a app', () => {
  expect(css.match(/font-style\s*:\s*italic|font\s*:\s*italic|<em>|<i>/g) ?? []).toEqual([]);
});

test('sen brillo no texto (text-shadow)', () => {
  expect(css.match(/text-shadow\s*:\s*(?!none)[^;}]+/g) ?? []).toEqual([]);
});
