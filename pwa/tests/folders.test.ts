import test from 'node:test';
import assert from 'node:assert/strict';
import {childrenOf,treeOrder,withParents,within,childName,leafOf,parentOf} from '../src/folders';

test('a folder inside another is stored as one name, «Pai › Fillo»', () => {
  assert.equal(childName('Prensa', 'Faro'), 'Prensa › Faro');
  assert.equal(childName('', ' Cartas '), 'Cartas');
  assert.equal(parentOf('Prensa › Faro › 1936'), 'Prensa › Faro');
  assert.equal(leafOf('Prensa › Faro'), 'Faro');
});

test('the tree lists each folder before what it holds, and adds missing parents', () => {
  const names = ['Archivador general', 'Prensa › Faro', 'Cartas', 'Prensa'];
  assert.deepEqual(withParents(['A › B › C']), ['A', 'A › B', 'A › B › C']);
  assert.deepEqual(childrenOf(names, ''), ['Cartas', 'Prensa']);
  assert.deepEqual(treeOrder(names), ['Cartas', 'Prensa', 'Prensa › Faro']);
});

test('within matches a folder and everything inside it, not names that only start alike', () => {
  assert.equal(within('Prensa › Faro', 'Prensa'), true);
  assert.equal(within('prensa', 'Prensa'), true);
  assert.equal(within('Prensas', 'Prensa'), false);
});
