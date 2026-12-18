import {test} from 'node:test';
import assert from 'node:assert/strict';
import {preloadPage,ratioHint,rememberRatio} from '../src/pageImages';

test('as proporcións recentes consérvanse e a táboa ten límite',()=>{
  for(let i=0;i<256;i++)rememberRatio('img:'+i,100,150);
  rememberRatio('img:0',120,180);
  rememberRatio('img:256',110,160);
  assert.deepEqual(ratioHint('x','0'),[120,180]);
  assert.equal(ratioHint('x','1'),undefined);
  assert.deepEqual(ratioHint('x','256'),[110,160]);
});

test('pasar á páxina anticipada sobe a prioridade sen duplicar a petición',async()=>{
  const original=globalThis.Image;
  const images:HTMLImageElement[]=[];
  globalThis.Image=class {
    constructor(){images.push(this as unknown as HTMLImageElement)}
  } as unknown as typeof Image;
  try{
    const pending=preloadPage('test',3,'123','ahead');
    assert.equal(images[0].fetchPriority,'low');
    const active=preloadPage('test',3,'123');
    assert.equal(images[0].fetchPriority,'high');
    assert.equal(images.length,1);
    images[0].onload!(new Event('load'));
    assert.equal(await pending,await active);
  }finally{globalThis.Image=original}
});
