import {test} from 'node:test'
import assert from 'node:assert/strict'
import {pageName,printedLabel} from '../src/works.ts'
import {tr} from '../src/i18n.ts'
const named=(printed:string|number,image?:number)=>tr('Páxina','Página')+' '+printed+(image?` · ${tr('imaxe','imagen')} ${image}`:'')
test('pages are named by their printed number, with the image when they differ',()=>{
 assert.equal(pageName({path:'1',position:11,label:'9'}),named(9,11))
 assert.equal(pageName({path:'1',position:9,label:'9'}),named(9))
 assert.equal(pageName({path:'1',position:3}),named(3))
 assert.equal(pageName({path:'1',position:null,label:'9'}),named(9))
 assert.equal(pageName({path:'1',position:1,label:'[Cuberta]'}),named(1))
 assert.equal(printedLabel('xii'),'xii');assert.equal(printedLabel('Pág. 4'),undefined)
})
