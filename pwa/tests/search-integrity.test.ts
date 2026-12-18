import 'fake-indexeddb/auto';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {store} from '../src/storage';
import {jsonPref,mergePreferences,exportBackup,readBackup} from '../src/backup';
import {searchKey} from '../src/searchIdentity';
import {forgetSearches,searchGeneration,keepView,previousView} from '../src/searches';

const one={query:'Pontevedra',yearFrom:'1900',yearTo:'1909',id:'legacy',advanced:true};
const two={...one,yearTo:'1929'};
test('variantes dun borrador, eliminación, desfacer e combinación de copias',async()=>{
 await store.replacePreferences({});
 await store.saveDraft(one);
 const draft=(await store.snapshot()).draft!;
 await store.saveSearch(draft);
 await store.saveSearch({...draft,yearTo:'1929'});
 const fresh=(await store.snapshot()).searches;
 assert.notEqual(fresh[0].id,fresh[1].id);
 const old={search_saved_json:jsonPref([one,two])};
 const backup=await readBackup(await exportBackup(old,1));
 const other={search_saved_json:jsonPref([{...one,id:'other',query:'Vigo'}])};
 const merged=await mergePreferences(backup.preferences,other,2);
 await store.replacePreferences(merged.preferences);
 const saved=(await store.snapshot()).searches;
 assert.equal(new Set(saved.map(s=>s.id)).size,3);
 await store.removeSearch(saved[0].id);
 assert.deepEqual((await store.snapshot()).searches.map(s=>s.query),['Pontevedra','Vigo']);
 await store.restoreSearch(saved[0],0);
 assert.deepEqual((await store.snapshot()).searches,saved);
});

test('gardar un lote dúas veces non quita páxinas nin notas',async()=>{
 await store.replacePreferences({});
 const pages=[1,2,3].map(position=>({position,title:'Proba',path:'123',snippets:[]}));
 await store.saveNote(pages[0],'Nota previa');
 const counts=await Promise.all([store.savePages(pages),store.savePages(pages)]);
 assert.deepEqual(counts,[2,0]);
 const snapshot=await store.snapshot();
 assert.equal(snapshot.hits.length,3);
 assert.equal(snapshot.annotated[0].note,'Nota previa');
});

test('a identidade ignora metadatos e filtros baleiros pero distingue períodos e ámbitos',()=>{
 assert.equal(searchKey({query:' Vigo  ',advanced:true}),searchKey({id:'1',query:'Vigo'}));
 assert.notEqual(searchKey(one),searchKey(two));
 assert.notEqual(searchKey(one),searchKey({...one,fullText:false}));
});

test('a vista anterior caduca, ten límite e non reaparece tras borrar',async()=>{
 const gen=searchGeneration(),now=Date.now();
 const view={data:{hits:[],groups:[],nextUrls:[],sortUrls:{},incomplete:false,globalSortAvailable:false},sort:'Relevancia',asc:false,scroll:3};
 for(let i=0;i<21;i++)keepView(String(i),view,gen,now);
 assert.equal(previousView('0'),undefined);
 assert.ok(previousView('20'));
 keepView('expired',view,gen,now-7*3600_000);
 assert.equal(previousView('expired'),undefined);
 await forgetSearches();
 keepView('20',view,gen,now);
 assert.equal(previousView('20'),undefined);
});

test('dúas copias antigas co mesmo identificador e distintos anos conservan ambas as buscas',async()=>{
 const saved=(q:typeof one)=>({search_saved_json:jsonPref([q])});
 const merged=await mergePreferences(saved(one),saved(two),3);
 await store.replacePreferences(merged.preferences);
 const rows=(await store.snapshot()).searches;
 assert.deepEqual(rows.map(r=>r.yearTo),['1909','1929']);
 assert.notEqual(rows[0].id,rows[1].id);
});

test('repetir a combinación e desfacer tras volver gardar non duplica buscas',async()=>{
 const saved=(q:typeof one)=>({search_saved_json:jsonPref([q])});
 let prefs=saved(one);
 for(let i=0;i<3;i++)prefs=(await mergePreferences(prefs,saved(two),i)).preferences as typeof prefs;
 await store.replacePreferences(prefs);
 const rows=(await store.snapshot()).searches;
 assert.deepEqual(rows.map(r=>r.yearTo),['1909','1929']);
 await store.removeSearch(rows[0].id);
 await store.saveSearch(rows[0]);
 await store.restoreSearch(rows[0],0);
 assert.deepEqual((await store.snapshot()).searches.map(r=>r.yearTo),['1909','1929']);
});

test('o borrador sobrevive á copia e non reaparece tras substituíla',async()=>{
 await store.replacePreferences({search_draft_json:jsonPref(one)});
 assert.equal((await store.snapshot()).draft?.yearTo,'1909');
 await Promise.all([store.saveDraft(one),store.saveDraft(two)]);
 await store.saveSearch(one);
 const copy=await readBackup(await exportBackup(await store.preferences(),1));
 await store.replacePreferences({});
 assert.equal((await store.snapshot()).draft,null);
 await store.replacePreferences(copy.preferences);
 assert.equal((await store.snapshot()).draft?.yearTo,'1929');
});

test('unha resposta doutra xanela non repón a caché borrada',async()=>{
 const other=await import('../src/searches.ts?second-window');
 const {keptSearch}=await import('../src/searches');
 const original=globalThis.fetch;
 let release!:(r:Response)=>void;
 globalThis.fetch=()=>new Promise(resolve=>{release=resolve});
 try{
  const request=other.firstResults(one,new AbortController().signal);
  await forgetSearches();
  release(Response.json({hits:[{path:'123',position:1}],groups:[]}));
  await request;
  await new Promise(resolve=>setTimeout(resolve,50));
  assert.equal(await keptSearch(one),undefined);
 }finally{globalThis.fetch=original}
});
