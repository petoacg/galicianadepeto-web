import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// design-full.md › Aviso legal: el de Galiciana manda sobre sus documentos; el código es GPL-3.0-only.
const texts = ['legal_gl.json', 'legal.json'].map(name => [name, readFileSync(new URL('../src/' + name, import.meta.url), 'utf8')] as const);
const about = readFileSync(new URL('../src/About.tsx', import.meta.url), 'utf8');

for (const [name, text] of texts) {
  test(`${name} sends readers to Galiciana's own legal notice`, () => {
    assert.ok(text.includes('https://biblioteca.galiciana.gal/es/contenido/avisolegal.do'), 'missing the link to Galiciana\'s legal notice');
  });
  test(`${name} licenses the code GPL-3.0-only, never Creative Commons`, () => {
    assert.ok(text.includes('GPL-3.0'));
    assert.ok(!/CC BY|Creative Commons/i.test(text), 'a Creative Commons licence is back');
  });
}
test('Axustes links the GPL-3.0, not a Creative Commons licence', () => {
  assert.ok(about.includes('gnu.org/licenses/gpl-3.0'));
  assert.ok(!/CC BY|creativecommons/i.test(about));
});
