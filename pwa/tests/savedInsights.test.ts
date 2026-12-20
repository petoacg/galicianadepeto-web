import test from 'node:test';
import assert from 'node:assert/strict';
import {groupHitsByDecade, collectGalleryEntries} from '../src/savedInsightsData.ts';

const baseHit = (overrides: Record<string, unknown>) => ({
  path: '100',
  position: 1,
  title: 'El Pueblo Gallego',
  imageId: '999',
  snippets: [],
  ...overrides,
});

test('groupHitsByDecade agrupa por décadas e separa as sen data', () => {
  const {buckets, undated} = groupHitsByDecade([
    baseHit({path: '1', title: 'El Pueblo Gallego 01/07/1975'}),
    baseHit({path: '2', title: 'Faro de Vigo 12/04/1978'}),
    baseHit({path: '3', title: 'La Voz de Galicia', parentTitle: '1923'}),
    baseHit({path: '4', title: 'Documento sen ano'}),
  ] as any);
  assert.deepEqual(buckets.map(b => b.label), ['1920s', '1970s']);
  assert.equal(buckets[1].hits.length, 2);
  assert.equal(undated.length, 1);
});

test('collectGalleryEntries inclúe notas e recortes (Passage)', () => {
  const entries = collectGalleryEntries([
    baseHit({path: '1', position: 2, note: 'Referencia útil'}),
    baseHit({path: '2', position: 5, passages: [{x: 0.1, y: 0.2, w: 0.4, h: 0.1}]}),
    baseHit({path: '3', position: 1}),
  ] as any, {});
  assert.equal(entries.length, 2);
  assert.equal(entries[0].kind, 'note');
  assert.equal(entries[1].kind, 'passage');
});
