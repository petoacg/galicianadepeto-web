import 'fake-indexeddb/auto'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {readBackup,exportBackup,canonical,mergePreferences,jsonPref,prefJson,fingerprint,strictJson,counts} from '../src/backup.ts'
import {store} from '../src/storage.ts'
const hit={title:'Diario sintético',path:'123',position:2,snippets:['Texto ficticio'],savedQuery:'Galicia'}
test('Android v1 independent fixture preserves typed unknowns, bytes and tombstones',async()=>{
 const input=await readBackup(new Uint8Array(await readFile(new URL('./fixtures/android-v1-synthetic.zip',import.meta.url))))
 assert.equal(input.preferences.future_long.values[0],'9223372036854775807')
 assert.equal(input.preferences.future_text.values[0],'Galicia\n\b"á')
 assert.equal(counts(input.preferences).notes,0)
 const again=await readBackup(await exportBackup(input.preferences,input.createdAt))
 assert.equal(canonical(again),canonical(input))
 assert.throws(()=>strictJson('{"a":1,"a":2}'),/duplicado/)
})
test('merge retains deletion, preserves differing incoming note as a conflict and resolves explicitly',async()=>{
 const a={notes_json:jsonPref({'123|2':''})},b={notes_json:jsonPref({'123|2':'Nota antigua'})}
 const merged=await mergePreferences(a,b,1)
 assert.equal(prefJson(merged.preferences,'notes_json',{})['123|2'],'')
 assert.equal(merged.conflicts.length,1)
 const resolved=await mergePreferences(a,b,1,{[merged.conflicts[0].id]:'TAKE_INCOMING'})
 assert.equal(prefJson(resolved.preferences,'notes_json',{})['123|2'],'Nota antigua')
 assert.equal(resolved.conflicts.length,0)
})
test('transactional store keeps orphan notes, canonical deletion and rejects stale restore',async()=>{
 await store.saveNote(hit,'Nota sintética')
 assert.equal((await store.snapshot()).hits.length,1)
 await store.removeSaved(['123|2'])
 assert.equal((await store.snapshot()).annotated[0].note,'Nota sintética')
 await store.saveNote(hit,'')
 assert.equal((await store.snapshot()).annotated.length,0)
 const before=await store.preferences(),stamp=await fingerprint(before)
 await store.createFolder('Prueba')
 await assert.rejects(()=>store.replacePreferences(before,stamp),/cambiaron/)
 assert.deepEqual((await store.snapshot()).folders,['Prueba'])
 await store.toggleSaved(hit)
 assert.equal((await store.snapshot()).hits[0].note,'')
 await assert.rejects(()=>store.saveNote(hit,'x'.repeat(4001)),/4000/)
 assert.equal((await store.snapshot()).hits[0].note,'')
})
test('Android favorites_browse restores exact keys and preserves scroll/future fields on update',async()=>{
 const prefs=await store.preferences();prefs.favorites_browse=jsonPref({folder:'Prensa',query:'Galicia',notesOnly:true,sort:'Fecha',ascending:false,index:8,offset:42,folderIndex:2,folderOffset:10,future:{keep:true}})
 await store.replacePreferences(prefs)
 const before=await store.favoritesBrowse();assert.equal(before.sort,'Fecha');assert.equal(before.notesOnly,true)
 await store.saveFavoritesBrowse({folder:'Historia',query:'Vigo',notesOnly:false,sort:'Autor',ascending:true})
 const after=await store.favoritesBrowse();assert.equal(after.query,'Vigo');assert.equal(after.folder,'Historia');assert.equal(after.index,8);assert.equal(after.folderOffset,10);assert.deepEqual(after.future,{keep:true})
 const roundtrip=await readBackup(await exportBackup(await store.preferences(),1));assert.equal(prefJson(roundtrip.preferences,'favorites_browse',{}).sort,'Autor')
})
test('web anchor is additive and leaves native browse positions and unknown data intact',async()=>{
 const before=await store.favoritesBrowse()
 await store.saveFavoritesAnchor({key:'123|2',offset:-18.5,context:'synthetic-context'})
 const after=await store.favoritesBrowse()
 assert.equal(after.index,before.index);assert.equal(after.folderOffset,before.folderOffset);assert.deepEqual(after.future,before.future)
 assert.deepEqual(after.webAnchor,{key:'123|2',offset:-18.5,context:'synthetic-context'})
 await store.saveFavoritesBrowse({folder:'Prensa',query:'Vigo',notesOnly:false,sort:'Titulo',ascending:true})
 assert.deepEqual((await store.favoritesBrowse()).webAnchor,after.webAnchor)
})
test('9 dec: a page saved under its printed number joins its image, keeping both notes and cartafoles',async()=>{
 const printed={title:'A Academia',path:'1424858',position:9,imageId:'13745393',label:'9',snippets:['…Castelao e Rafael Dieste.'],savedQuery:'Castelao'}
 const image={...printed,position:11,label:undefined,snippets:['Castelao'],savedQuery:''}
 await store.saveNote(printed,'Nota de Resultados')
 await store.setFolders(printed,['Seoane'])
 // The viewer's vieira on the same page no longer adds a second entry: the row moves to the image.
 await store.toggleSaved(image).catch(()=>{})
 let snap=await store.snapshot()
 let rows=snap.hits.filter(h=>h.path==='1424858')
 assert.equal(rows.length,0,'the viewer toggled the one page off, as its vieira showed it saved')
 // Two rows saved before the fix: one under 9, one under 11, both of image 13745393.
 await store.saveNote(printed,'Nota de Resultados')
 await store.setFolders(printed,['Seoane'])
 await store.replacePreferences({...(await store.preferences()),fav_json:jsonPref([...prefJson(await store.preferences(),'fav_json',[]),{title:'A Academia',path:'1424858',pos:11,imageId:'13745393',snips:'Castelao',q:'',note:'Nota do visor',at:5}]),notes_json:jsonPref({...prefJson(await store.preferences(),'notes_json',{}),'1424858|11':'Nota do visor'})})
 assert.equal(await store.settleWork('1424858',[{position:11,imageId:'13745393',label:'9'}]),true)
 snap=await store.snapshot();rows=snap.hits.filter(h=>h.path==='1424858')
 assert.equal(rows.length,1)
 assert.equal(rows[0].position,11)
 assert.equal(rows[0].label,'9')
 assert.match(rows[0].note??'',/Nota de Resultados/);assert.match(rows[0].note??'',/Nota do visor/)
 assert.deepEqual(snap.folderMap['1424858|11'],['Seoane'])
 assert.equal(snap.folderMap['1424858|9'],undefined)
 assert.equal(snap.notes['1424858|9'],undefined)
 assert.equal(await store.settleWork('1424858',[{position:11,imageId:'13745393',label:'9'}]),false,'nothing to write the second time')
})
// 13 dec: without the work's index a provisional result is saved with its image and the number it showed; settleWork moves it to the image's place when the index arrives.
test('a provisional result is saved with its image and settled when the index arrives',async()=>{
 await store.toggleSaved({title:'X',path:'555',position:3,imageId:'77',provisional:true,snippets:[]})
 assert.ok((await store.snapshot()).hits.some(h=>h.path==='555'&&h.imageId==='77'))
 await store.settleWork('555',[{position:5,imageId:'77',label:'3'}])
 const kept=(await store.snapshot()).hits.filter(h=>h.path==='555')
 assert.deepEqual(kept.map(h=>[h.position,h.imageId]),[[5,'77']])
})

test('PDF pages retain separate notes, folders and the old first-page key through ZIP export/import',async()=>{
 const doc={title:'Documento PDF de proba',path:'777999',position:1,imageId:'9998',snippets:[]};
 await store.saveNote(doc,'Nota antiga da primeira páxina');
 const first={...doc,pdfPage:1},second={...doc,pdfPage:2},third={...doc,pdfPage:3};
 assert.equal(await store.isSaved(first),true);
 await store.rememberReading(first);
 assert.equal((await store.snapshot()).hits.find(h=>h.path===doc.path)?.pdfPage,1);
 assert.equal(await store.isSaved(second),false);
 await store.savePageWithReference(second,'Nota da segunda páxina','Cartafol PDF');
 await store.saveNote(third,'Nota da terceira páxina');
 await store.rememberReading(second);
 await store.settleWork(doc.path,[{position:1,imageId:'9998'}]);
 const data=await store.snapshot();
 assert.equal(data.notes['777999|1'],'Nota antiga da primeira páxina');
 assert.equal(data.notes['777999|1|pdf:2'],'Nota da segunda páxina');
 assert.deepEqual(data.folderMap['777999|1|pdf:2'],['Cartafol PDF']);
 assert.equal(data.reading?.pdfPage,2);
 const restored=await readBackup(await exportBackup(await store.preferences()));
 await store.replacePreferences(restored.preferences);
 const after=await store.snapshot();
 assert.deepEqual(after.hits.filter(h=>h.path===doc.path).map(h=>[h.pdfPage??1,h.note]).sort((a,b)=>Number(a[0])-Number(b[0])),[[1,'Nota antiga da primeira páxina'],[2,'Nota da segunda páxina'],[3,'Nota da terceira páxina']]);
 await store.removeSaved(['777999|1|pdf:2']);
 assert.equal((await store.snapshot()).annotated.find(h=>h.pdfPage===2&&h.path===doc.path)?.note,'Nota da segunda páxina');
 await store.restoreLooseNotes();
 assert.equal(await store.isSaved(second),true);
 assert.equal(await store.isSaved(first),true);
});
test('marcas privadas viaxan coa páxina, conservan nota e desfacer, e poden quitarse',async()=>{
 await store.replacePreferences({})
 const marks=[{x:.2,y:.3,w:.1,h:.6},{x:.65,y:.1,w:0,h:0}]
 await store.saveNote(hit,'Referencia')
 await store.savePassages(hit,marks)
 const zip=await exportBackup(await store.preferences())
 await store.replacePreferences({})
 await store.replacePreferences((await readBackup(zip)).preferences)
 let page=(await store.snapshot()).hits[0]
 assert.deepEqual(page.passages,marks)
 assert.equal(page.note,'Referencia')
 await store.toggleSaved(page)
 await store.restoreSaved([page])
 assert.deepEqual((await store.snapshot()).hits[0].passages,marks)
 await store.savePassages(page,[])
 page=(await store.snapshot()).hits[0]
 assert.equal(page.passages,undefined)
 assert.equal(page.note,'Referencia')
})
