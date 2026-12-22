import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { EASE, WAVE } from '../src/motion';
import { placeKey } from '../src/navigation';

// Un só criterio de movemento (DESIGN.md, 22 dec): dúas curvas, os tempos nos --motion-*, e unha soa peza para cada cousa.
const src = new URL('../src/', import.meta.url), css = new URL('estilos/', src);
const code = readdirSync(src).filter(f => /\.tsx?$/.test(f)).map(f => [f, readFileSync(new URL(f, src), 'utf8')] as const);
const styles = readdirSync(css).filter(f => f.endsWith('.css')).map(f => [f, readFileSync(new URL(f, css), 'utf8')] as const);
const all = styles.map(([, s]) => s).join('\n');

test('as curvas escríbense nun só sitio; o visor conserva a súa', () => {
  const loose = code.filter(([f]) => f !== 'motion.ts').flatMap(([f, s]) => (s.match(/cubic-bezier\([^)]*\)/g) ?? []).map(c => `${f} ${c}`));
  assert.deepEqual(loose, ['Viewer.tsx cubic-bezier(.32,.72,0,1)']);
  assert.deepEqual(styles.filter(([, s]) => s.replace(/--ease-[a-z]+:cubic-bezier/g, '').includes('cubic-bezier(')).map(([f]) => f), []);
  assert.ok(all.includes(`--ease-out:${EASE.out}`) && all.includes(`--ease-drawer:${EASE.move}`));
});

test('cada tempo que le o código existe na folla de estilos, e a saída dura menos ca entrada', () => {
  const read = new Set(code.flatMap(([, s]) => s.match(/--motion-[a-z-]+/g) ?? []));
  const time = (name: string) => Number(new RegExp(`${name}:(\\d+)ms`).exec(all)?.[1]);
  for (const name of read) assert.ok(time(name) > 0, `falta ${name}`);
  for (const pair of ['reveal', 'menu', 'dialog', 'sheet']) assert.ok(time(`--motion-${pair}-exit`) < time(`--motion-${pair}`), pair);
  assert.ok(time('--motion-leave') < time('--motion-glide'));
});

test('a onda é curta e os seus pasos menguan', () => {
  const steps = WAVE.slice(1).map((d, i) => d - WAVE[i]);
  assert.ok(WAVE.at(-1)! <= 200);
  steps.slice(1).forEach((s, i) => assert.ok(s < steps[i]));
});

test('entrar noutro sitio da mesma pantalla tamén é navegar', () => {
  const differs = (a: object, b: object) => assert.notEqual(placeKey(a as never), placeKey(b as never));
  const same = (a: object, b: object) => assert.equal(placeKey(a as never), placeKey(b as never));
  differs({ screen: 'collections' }, { screen: 'collections', code: 'SONS' });
  differs({ screen: 'hemeroteca' }, { screen: 'hemeroteca', id: '77' });
  differs({ screen: 'saved' }, { screen: 'saved', folder: 'Cine' });
  differs({ screen: 'search' }, { screen: 'search', form: true });
  same({ screen: 'hemeroteca', letter: 'A' }, { screen: 'hemeroteca', letter: 'B' });
  same({ screen: 'collections', code: 'SONS' }, { screen: 'collections', code: 'SONS', q: 'gaita' });
});

test('o que se desprega leva sempre a mesma frecha e a mesma peza', () => {
  for (const [f, s] of code) assert.ok(!/\?'expand_less':'expand_more'/.test(s), `${f}: usa Chevron e Reveal`);
  for (const [f, s] of code) for (const d of s.match(/<details[^>]*>/g) ?? []) assert.match(d, /\bfolds\b/, `${f}: ${d}`);
  for (const [f, s] of code) if (f !== 'components.tsx') assert.ok(!/className="pick-bar/.test(s), `${f}: usa PickBar`);
});
