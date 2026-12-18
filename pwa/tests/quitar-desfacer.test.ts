import 'fake-indexeddb/auto'
import {test} from 'node:test'
import assert from 'node:assert/strict'
;(globalThis as any).addEventListener??=()=>{}
const {store,hitKey}=await import('../src/storage.ts')
const a={title:'Diario A',path:'901',position:1,snippets:['Texto'],savedQuery:'Galicia'}
const b={title:'Diario B',path:'902',position:2,snippets:['Texto'],savedQuery:'Galicia'}

test('quitar páxinas coas notas e desfacer devolve páxinas, notas e cartafoles',async()=>{
 await store.toggleSaved(a);await store.toggleSaved(b)
 await store.saveNote(a,'Nota da páxina A')
 await store.createFolder('Conde');await store.setFolders(a,['Conde'])
 const before=(await store.snapshot()).hits.filter(h=>[a,b].some(p=>hitKey(p as any)===hitKey(h)))
 await store.removeSaved(before.map(hitKey as any),true)
 let s=await store.snapshot()
 assert.equal(s.hits.length,0);assert.equal(s.notes[hitKey(a as any)]??'','')
 await store.restoreSaved(before)
 s=await store.snapshot()
 assert.equal(s.hits.length,2)
 assert.equal(s.notes[hitKey(a as any)],'Nota da páxina A')
 assert.deepEqual(s.folderMap[hitKey(a as any)],['Conde'])
})

test('desfacer non pisa unha nota máis nova nin duplica unha páxina que volveu a gardarse',async()=>{
 const before=(await store.snapshot()).hits.filter(h=>hitKey(h)===hitKey(a as any))
 await store.removeSaved(before.map(hitKey as any),true)
 await store.toggleSaved(a);await store.saveNote(a,'Nota nova')
 await store.restoreSaved(before)
 const s=await store.snapshot()
 assert.equal(s.hits.filter(h=>hitKey(h)===hitKey(a as any)).length,1)
 assert.equal(s.notes[hitKey(a as any)],'Nota nova')
})

test('desfacer é idempotente e conserva unha eliminación posterior da nota',async()=>{
 const page={title:'Documento C',path:'903',position:3,snippets:[]};
 await store.saveNote(page,'Nota inicial');
 const prior=(await store.snapshot()).hits.find(h=>hitKey(h)===hitKey(page))!;
 await store.removeSaved([hitKey(page)],true);
 await store.restoreSaved([prior]);
 await store.restoreSaved([prior]);
 assert.equal((await store.snapshot()).hits.filter(h=>hitKey(h)===hitKey(page)).length,1);
 await store.removeSaved([hitKey(page)],true);
 await store.toggleSaved(page);await store.saveNote(page,'');
 await store.restoreSaved([prior]);
 const state=await store.snapshot();
 assert.equal(state.hits.filter(h=>hitKey(h)===hitKey(page)).length,1);
 assert.equal(state.notes[hitKey(page)],'');
});
