import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fragmentStripLayout} from '../src/downloads';

test('the caption strip is added under the crop, at the documented sizes',()=>{
 const phone=fragmentStripLayout(390);
 assert.equal(phone.titleSize,22);
 assert.equal(phone.metaSize,18);
 assert.equal(phone.rule,2);
 assert.equal(phone.padX,16);
 assert.equal(phone.padY,16);
 assert.equal(phone.gap,4);
 assert.equal(phone.titleLine,28);
 assert.equal(phone.metaLine,23);
 assert.equal(phone.stripHeight,87);
 assert.equal(phone.stripHeight,phone.padY+phone.titleLine+phone.gap+phone.metaLine+phone.padY);

 const narrow=fragmentStripLayout(100);
 assert.equal(narrow.titleSize,22);
 assert.equal(narrow.metaSize,18);
 assert.equal(narrow.rule,2);
 assert.equal(narrow.padX,4);
 assert.equal(narrow.padY,4);
 assert.equal(narrow.gap,1);
 assert.equal(narrow.stripHeight,60);

 const wide=fragmentStripLayout(3900);
 assert.equal(wide.titleSize,72);
 assert.equal(wide.metaSize,56);
 assert.equal(wide.rule,8);
 assert.equal(wide.padX,160);
 assert.equal(wide.gap,40);
 assert.equal(wide.stripHeight,523);
});
