import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const read = (rel: string) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');

test('T3 e T4: App ten ErrorBoundary en <main> e o efecto dos eventos globais non se re-rexistra en cada render', () => {
  const app = read('src/App.tsx');
  assert.match(app, /class AppErrorBoundary extends Component/);
  assert.match(app, /<main id="main" tabIndex=\{-1\}><AppErrorBoundary resetKey=\{key\}>/);
  assert.match(app, /window\.addEventListener\('gdpeto-open-saved',open\);window\.addEventListener\('gdpeto-open-shortcuts',help\);return\(\)=>\{[^}]+\}\},\[[^\]]*\]\);/);
});

test('T7: ningún texto de erro fóra de network.ts culpa á conexión cando hai rede', () => {
  const srcDir = new URL('../src/', import.meta.url);
  const offenders = readdirSync(srcDir)
    .filter(f => /\.(ts|tsx)$/.test(f) && f !== 'network.ts')
    .filter(f => /Comproba a conexi|Comprueba la conexi/i.test(read(`src/${f}`)));
  assert.deepEqual(offenders, []);
});

test('T8: InstallGate usa <main> nativo e a portada clicable da ficha é un <button>', () => {
  const gate = read('src/InstallGate.tsx');
  assert.match(gate, /<main className="install-gate"/);
  assert.ok(!gate.includes('role="main"'));
  const cat = read('src/Catalogue.tsx');
  assert.match(cat, /<button type="button" className=\{'record-cover'/);
});

test('T9 e E5: a Mesa respecta var(--app-font), KeyboardHelp escala con --sp-12 e <mark> ten aire lateral', () => {
  const p3 = read('src/estilos/paridade-3.css');
  assert.ok(!p3.includes("'Native Roboto',sans-serif"));
  assert.match(p3, /\.explore-day-field\.visible\{[^}]*font-size:var\(--sp-16,1rem\)/);
  assert.match(read('src/KeyboardHelp.css'), /font-size:\s*var\(--sp-12/);
  assert.match(read('src/estilos/estilos.css'), /mark\{padding:0 2px;border-radius:var\(--md-shape-xs\)/);
});

test('E2: 404.html respecta ui_theme e usa os tokens e forma de DESIGN.md', () => {
  const page = read('public/404.html');
  assert.ok(page.includes("localStorage.getItem('ui_theme')"));
  assert.ok(page.includes('#17191A') && page.includes('#F3F3EF'));
  assert.ok(page.includes('#8DCAE6') && page.includes('#225F7C'));
  assert.ok(page.includes('border-radius:24px'));
});
