import 'fake-indexeddb/auto'
import {test} from 'node:test'
import assert from 'node:assert/strict'
;(globalThis as any).addEventListener??=()=>{}
const {store,hitKey}=await import('../src/storage.ts')
const page={title:'Diario sintético',path:'900',position:1,snippets:['Texto'],savedQuery:'Galicia'}

test('eliminar un cartafol y desfacer devolve o cartafol, o seu sitio e as páxinas',async()=>{
 await store.toggleSaved(page)
 for(const n of ['Cine','Gaitas','Quesos'])await store.createFolder(n)
 await store.createFolder('Gaitas › Dentro')
 await store.setFolders(page,['Gaitas','Quesos'])
 const before=(await store.snapshot()).folders
 const undo=await store.deleteFolder('Gaitas')
 let after=await store.snapshot()
 assert.ok(!after.folders.some(n=>n.startsWith('Gaitas')))
 assert.deepEqual(after.folderMap[hitKey(page as any)],['Quesos'])
 // lo que cambie entre medias se conserva: un cartafol novo
 await store.createFolder('Novo')
 await store.restoreFolder(undo)
 after=await store.snapshot()
 assert.deepEqual(after.folders.filter(n=>before.includes(n)),before)
 assert.ok(after.folders.includes('Novo'))
 assert.deepEqual([...after.folderMap[hitKey(page as any)]].sort(),['Gaitas','Quesos'])
})

test('desfacer non devolve a un cartafol unha páxina que xa non está gardada',async()=>{
 await store.createFolder('Solo')
 await store.setFolders(page,['Solo'])
 const undo=await store.deleteFolder('Solo')
 await store.toggleSaved(page) // quítase de Gardados
 await store.restoreFolder(undo)
 const s=await store.snapshot()
 assert.ok(s.folders.includes('Solo'))
 assert.equal(s.folderMap[hitKey(page as any)],undefined)
})
