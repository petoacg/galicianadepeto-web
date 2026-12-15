import test from 'node:test';
import assert from 'node:assert/strict';
import {childrenOf,treeOrder,withParents,within,childName,leafOf,parentOf} from '../src/folders';

test('a folder inside another is stored as one name, «Pai › Fillo»', () => {
  assert.equal(childName('Prensa', 'Faro'), 'Prensa › Faro');
  assert.equal(childName('', ' Cartas '), 'Cartas');
  assert.equal(parentOf('Prensa › Faro › 1936'), 'Prensa › Faro');
  assert.equal(leafOf('Prensa › Faro'), 'Faro');
});

// 14 dec: the folders keep the order the reader gave them (fav_folders), not the alphabet; the tree only puts each one before what it holds.
test('the tree lists each folder before what it holds, in the order kept, and adds missing parents', () => {
  const names = ['Archivador general', 'Prensa', 'Cartas', 'Prensa › Faro'];
  assert.deepEqual(withParents(['A › B › C']), ['A', 'A › B', 'A › B › C']);
  assert.deepEqual(childrenOf(names, ''), ['Prensa', 'Cartas']);
  assert.deepEqual(treeOrder(names), ['Prensa', 'Prensa › Faro', 'Cartas']);
});

test('within matches a folder and everything inside it, not names that only start alike', () => {
  assert.equal(within('Prensa › Faro', 'Prensa'), true);
  assert.equal(within('prensa', 'Prensa'), true);
  assert.equal(within('Prensas', 'Prensa'), false);
});
