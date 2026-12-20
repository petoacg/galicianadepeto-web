import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cachedRecos, cleanRecos, cleanZone, isRecoFolder, recoHit} from '../src/recoData';
import {zoneTarget} from '../src/Recomendacions';

test('Recomendacións: only valid pages, at most 8, without repeats, as the gateway checks them', () => {
  const many = Array.from({length: 12}, (_, i) => ({path: String(100 + i), position: 1, title: 'A', note: 'n'}));
  assert.equal(cleanRecos(many).length, 8);
  assert.deepEqual(cleanRecos([{path: '1', position: 2}, {path: '1', position: 2}, {path: '../x', position: 1}, {path: '3', position: 0}, null]).map(r => r.path), ['1']);
  assert.equal(cleanRecos('nope').length, 0);
  const [r] = cleanRecos([{path: '5', position: 3, title: '  ', note: ' por que \n', imageId: '77', whole: true, zones: [{x: .1, y: .1, w: .2, h: .2}], crop: 'javascript:alert(1)'}]);
  assert.equal(r.title, 'Documento');
  assert.equal(r.note, 'por que');
  assert.equal(r.whole, true);
  assert.deepEqual(r.zones, [], 'a whole publication opens on its first page, without zones');
  assert.equal(r.crop, undefined, 'only a JPEG picture is kept');
  assert.equal(recoHit(r).position, 1);
  assert.equal(recoHit(r).imageId, undefined);
});

test('Recomendacións: a zone stays inside the page and its point inside the zone', () => {
  assert.equal(cleanZone({x: .5, y: .5, w: .001, h: .3}), null, 'a zone too thin to see is dropped');
  const z = cleanZone({x: .9, y: -1, w: .5, h: .2, ax: 5, ay: -3, text: 'x'.repeat(900)})!;
  assert.equal(z.x + z.w, 1);
  assert.equal(z.y, 0);
  assert.equal(z.ax, 1);
  assert.equal(z.ay, 0);
  assert.equal(z.text.length, 600);
  const c = cleanZone({x: .2, y: .2, w: .2, h: .2})!;
  assert.ok(Math.abs(c.ax - .3) < 1e-9 && Math.abs(c.ay - .3) < 1e-9, 'without a point the line reaches the middle');
});

test('Recomendacións: the folder is found in either language and the first zoom is not too close', () => {
  assert.ok(isRecoFolder(' recomendaciones de la casa '));
  assert.ok(isRecoFolder('Recomendacións da casa'));
  assert.ok(!isRecoFolder('Admin'));
  const area = {width: 400, height: 700}, page: [number, number] = [2000, 3000];
  const small = zoneTarget({x: .4, y: .4, w: .05, h: .02, ax: 0, ay: 0, text: ''}, area, page);
  assert.equal(small, 4, 'a tiny zone stops at 4×, with context around it');
  const wide = zoneTarget({x: 0, y: .1, w: .9, h: .2, ax: 0, ay: 0, text: ''}, area, page);
  assert.equal(wide, 1, 'a zone already wide is not zoomed');
  const tall = zoneTarget({x: .3, y: .1, w: .1, h: .6, ax: 0, ay: 0, text: ''}, area, page);
  assert.ok(tall < 1.1, 'a tall zone leaves room for the comment below');
});

test('Recomendacións: a first visit shows the list the page brings; the newer one wins', () => {
  const kept = new Map<string, string>();
  const g = globalThis as {localStorage?: unknown; gdpRecsSnapshot?: unknown};
  const before = {localStorage: g.localStorage, snapshot: g.gdpRecsSnapshot};
  g.localStorage = {getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k)};
  try {
    g.gdpRecsSnapshot = undefined;
    assert.equal(cachedRecos(), null, 'nothing kept and nothing in the page');
    g.gdpRecsSnapshot = {items: [{path: '1', position: 2, title: 'Da páxina', note: ''}, {path: '../x', position: 1}], publicado: 20};
    assert.deepEqual(cachedRecos()?.items.map(r => r.title), ['Da páxina'], 'the page copy is checked like the gateway answer');
    kept.set('gdp-recomendacions', JSON.stringify({items: [{path: '3', position: 1, title: 'Gardada', note: ''}], publicado: 30}));
    assert.equal(cachedRecos()?.items[0].title, 'Gardada', 'what the phone kept is newer');
    kept.set('gdp-recomendacions', JSON.stringify({items: [], publicado: 10}));
    assert.equal(cachedRecos()?.items[0].title, 'Da páxina', 'the page was published after');
    kept.set('gdp-recomendacions', '{nope');
    g.gdpRecsSnapshot = 'nope';
    assert.equal(cachedRecos(), null);
  } finally { g.localStorage = before.localStorage; g.gdpRecsSnapshot = before.snapshot; }
});
