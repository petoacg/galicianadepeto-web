import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// O que antes repoñía .github/layout_apply.py en cada publicación xa vive na fonte.
// Estas probas impiden que volva atrás sen que se note.
const read = (file: string) => readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8');
const css = read('app.css'), components = read('components.tsx'), viewer = read('Viewer.tsx');

test('o ritmo de pestanas e páxinas segue na folla de estilos', () => {
  assert.ok(css.includes('1 dic 2026, layout.'));
  assert.ok(css.includes('1 dic 2026, layout 2.'));
  assert.ok(!css.includes('html body \nhtml body \n'), 'sen liñas «html body» soltas');
});

test('a frase de achegar vai na cápsula e non volve o crema', () => {
  assert.ok(!css.includes('#f4efe6'));
  assert.match(css, /\.viewer-bottom>\.viewer-zoom-hint[,{]/);
  assert.equal(css.split('page-standin').length - 1, 3, 'a miniatura de espera ten tres regras');
  assert.match(viewer, /<div className="viewer-bottom" ref=\{bottomRef\}>\{turnStatus&&/);
});

test('os menús paran enriba da barra de pestanas', () => {
  assert.ok(components.includes('roomBelow'));
  assert.ok(components.includes(".app:not(.reading) .bottom-nav"));
});

test('o visor está enteiro', () => {
  assert.ok(viewer.includes('export default function Viewer'));
});

test('a folla non volve encher de «html body» nin de !important', () => {
  // 19 dic 2026: quedan só as regras que precisan esa forza para gañar a outra; o resto non cambiaba nada na pantalla.
  assert.ok(css.split('html body ').length - 1 <= 14, 'html body');
  assert.ok(css.split('!important').length - 1 <= 23, '!important');
});

test('«Cargar máis» recibe o dedo en 48 px sen mudar o seu aspecto', () => {
  assert.match(css, /\.search-screen \.load-more\{position:relative;[^}]*min-height:40px/);
  assert.match(css, /\.search-screen \.load-more::before\{content:'';position:absolute;inset:-4px 0\}/);
});

const rules = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^[\s\S]*?--md-shape-full/, '--md-shape-full');

test('as cores e os radios saen das variables, non soltos nas regras', () => {
  // Fóra das definicións (--nome:#…) non queda ningunha cor escrita a man, salvo as sombras e o negro das máscaras.
  const loose = [...rules.matchAll(/(?<=[{;])\s*([\w-]+)\s*:([^;{}]*#[0-9a-f]{3,8}\b[^;{}]*)/gi)]
    .filter(([, name]) => !name.startsWith('--') && !/(shadow|mask)$/.test(name));
  assert.deepEqual(loose.map(([all]) => all.trim()), []);
  const radii = [...rules.matchAll(/border(?:-\w+)*-radius:([^;}]+)/g)].map(match => match[1]);
  assert.deepEqual(radii.filter(value => /\b(?:4|8|12|14|16|20|22|24|28|999)px/.test(value.replace(/calc\([^)]*\)[^)]*\)/g, ''))), []);
});
