import { test } from 'node:test';
import assert from 'node:assert/strict';
import { msOf } from '../src/motion';

// A compilación escribe «220ms» como «.22s»: a folla, a nota e o visor duraban 0,22 ms.
test('as duracións da folla de estilos lense en milisegundos', () => {
  assert.equal(msOf('220ms'), 220);
  assert.equal(msOf('.22s'), 220);
  assert.equal(msOf(' 0.24s '), 240);
  assert.equal(msOf('180'), 180);
  assert.equal(msOf(''), undefined);
});
