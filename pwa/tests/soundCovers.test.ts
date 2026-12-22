import test from 'node:test';
import assert from 'node:assert/strict';
import {soundCover, withSoundCovers} from '../src/soundCovers.ts';

const disco = (id: number, title: string, creator?: string) => ({recordUrl: 'registro.do?id=' + id, title, creator, kind: 'audio'});
const idOf = (url?: string) => /id=(\d+)/.exec(decodeURIComponent(url ?? ''))?.[1];

test('primeiro a imaxe propia, despois quen interpreta, despois o tipo de canto', () => {
  const lista = withSoundCovers([
    {...disco(1, 'Campás'), thumbnailUrl: 'propia'},
    disco(2, 'A-la-la de Mazaricos', 'Cántigas da Terra (Grupo musical)'),
    disco(3, "Alalá de Betanzos ; Canto d'arrieiro", 'Real Coro Toxos e Froles'),
    disco(4, 'Foliada da montaña', "Aires d'a terra (Grupo musical)"),
    disco(5, 'Foliada de Orense ; Alalá de Bande', 'Coral de Ruada'),
    disco(6, 'Xa fun a Marín', 'Agrupación Artística de Vigo'),
  ]);
  assert.equal(lista[0].thumbnailUrl, 'propia');
  assert.deepEqual(lista.slice(1).map(w => idOf(w.thumbnailUrl)), ['11267645', '12857758', '13688096', '11487423', '13702644']);
});
test('nunha lista non se repite imaxe mentres queden libres, e ningunha gravación queda sen ela', () => {
  const oito = withSoundCovers(Array.from({length: 8}, (_, i) => disco(100 + i, 'Foliada ' + i)));
  assert.equal(new Set(oito.slice(0, 7).map(w => w.thumbnailUrl)).size, 7);
  assert.ok(oito.every(w => w.thumbnailUrl));
});
test('a ficha leva a mesma imaxe que a súa tarxeta', () => {
  const [, segunda] = withSoundCovers([disco(201, 'Foliada'), disco(202, 'Foliada')]);
  assert.equal(soundCover(disco(202, 'Foliada')).imageId, idOf(segunda.thumbnailUrl));
});
test('só as gravacións levan imaxe prestada', () => {
  const libro = {title: 'Foliada', kind: undefined, recordUrl: 'x'};
  assert.equal(withSoundCovers([libro])[0], libro);
});
