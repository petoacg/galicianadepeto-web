import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// O que antes repoñía .github/layout_apply.py en cada publicación xa vive na fonte.
// Estas probas impiden que volva atrás sen que se note.
const read = (file: string) => readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8');
// app.css só importa os trozos de src/estilos; as regras viven neles, na orde das importacións.
const css = [...read('app.css').matchAll(/@import '\.\/([^']+)'/g)].map(m => read(m[1])).join('\n'), components = read('components.tsx'), viewer = read('Viewer.tsx');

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

test('fóra do visor os espazos van de 4 en 4, con 2 e 6 só para o pequeno', () => {
  // As axudas ópticas (11 e 15 ao lado dun bordo de 1 px, 3 arredor da casilla) quedan á parte; a Mesa e o visor teñen as súas medidas.
  const own = /viewer|passage|crop-|m3-checkbox|shelf-tick|research|zone-|admin-|doc-|match-|pdf-|reading|loupe|timeline-strip|estoxo/;
  const off = [...rules.matchAll(/([^{};]*)\{([^{}]*)\}/g)].filter(([, selector]) => !own.test(selector)).flatMap(([, selector, body]) =>
    [...body.matchAll(/(?<![-\w])(?:padding|margin|gap|row-gap|column-gap)[\w-]*:([^;}]+)/g)]
      .filter(([, value]) => /(?<![\w.])-?(?:5|7|9|10|13|14|18|22)px/.test(value)).map(([all]) => `${selector.trim()} ${all}`));
  assert.deepEqual(off, []);
  assert.match(css, /\.archive-shelf-group>\.archive-shelf-row\{position:relative;gap:16px/);
});

test('as iconas miden segundo a súa función', () => {
  assert.match(components, /export type IconSize=16\|18\|24\|28\|48;/);
  assert.match(components, /function MaterialIcon\(\{[^}]*\}:\{name:string;size\?:IconSize;/);
});

test('fóra do visor ningún texto baixa de 12 nin queda en 13', () => {
  const small = [...rules.matchAll(/([^{};]*)\{([^{}]*)\}/g)]
    .filter(([, selector, body]) => !/viewer|estoxo|native-viewer/.test(selector) && /--sp-1[13],|\.6875rem|\.8125rem/.test(body.replace(/--sp-1[13]:/g, '')));
  assert.deepEqual(small.map(([, selector]) => selector.trim()), []);
});

test('todos os tamaños da escala medran coa letra do sistema', () => {
  // main.tsx leva a lista a man: un tamaño novo que non se apunte alí queda quieto (pasou co 18). O 13 só é da Mesa e do visor.
  const list = read('main.tsx').match(/startNativeTextScale\(\[([^\]]+)\]/)![1].split(',').map(n => String(Number(n)).replace('.', '_'));
  const used = new Set([...css.matchAll(/var\(--sp-([\d_]+)/g)].map(match => match[1]));
  assert.deepEqual([...used].filter(size => !list.includes(size)), ['13']);
  // En Axustes ningún texto leva o tamaño escrito a man.
  assert.deepEqual([...rules.matchAll(/([^{};]*about[^{};]*)\{([^{}]*)\}/g)].filter(([, , body]) => /font-size:[\d.]/.test(body)).map(([, selector]) => selector.trim()), []);
});

test('a obra de Gardados pinta fóra de si máis do que sobresae o marco do elixido', () => {
  assert.match(css, /\.picked::after\{[^}]*inset:6px calc\(2px - var\(--pick-reach\)\) 1px/);
  assert.match(css, /\.archive-work\{overflow-clip-margin:var\(--pick-reach\)\}/);
});
