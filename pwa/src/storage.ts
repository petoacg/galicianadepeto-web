import {searchKey as criteria,distinctSearchIds} from './searchIdentity';
import {forgetSearches} from './searches';
import {tr} from './i18n';
import {within,withParents,same} from './folders';
import {cachedWork,knownLabel,knownPosition,printedLabel,worksRevision} from './works';
import {hitKey,rowKey,pdfPageNumber,parsePageKey} from './keys';
import type { Hit, Passage, SearchPreset } from './types'
import { canonical, fingerprint, jsonPref, prefJson, validatePreferences, type Preferences } from './preferences'
export type SavedSearch = SearchPreset & {id:string;createdAt:number}
export interface ArchiveSnapshot {hits:Hit[];annotated:Hit[];notes:Record<string,string>;folders:string[];folderMap:Record<string,string[]>;searches:SavedSearch[];recent:SavedSearch[];draft:SearchPreset|null;reading:Hit|null}
export {hitKey} from './keys'
/** What deleteFolder took away, to give it back: the folder list as it was and, per page, the folders it left. */
export interface FolderUndo {order:string[];links:Record<string,string[]>}
/** What a screen shows for a store failure: our own text, already in the reader's language. */
export const failureText=(e:unknown)=>e instanceof Error?e.message:tr('Non se puido completar a operación. Os teus datos consérvanse.','No se pudo completar la operación. Tus datos se conservan.')
/** What most often stops a save in an installed PWA; said once, wherever a save can fail. */
export const storageCause=()=>tr('Comproba que o dispositivo ten espazo e que o navegador non bloquea os datos do sitio.','Comprueba que el dispositivo tiene espacio y que el navegador no bloquea los datos del sitio.')
const listeners=new Set<()=>void>()
let channel:BroadcastChannel|undefined
/** The last snapshot, shared by every screen that asks for it. Any write (here, in another tab, a draft) or a change in the works cache drops it. */
let generation=0,shared:{generation:number;works:number;value:Promise<ArchiveSnapshot>}|undefined
const forgetSnapshot=()=>{generation++;shared=undefined}
function notify(){forgetSnapshot();listeners.forEach(fn=>fn());channel?.postMessage('changed')}
let dbPromise:Promise<IDBDatabase>|undefined
function database():Promise<IDBDatabase>{
 if(!dbPromise)dbPromise=new Promise((resolve,reject)=>{if(typeof indexedDB==='undefined'){reject(Error(tr('Este navegador non ofrece almacenamento local.','Este navegador no ofrece almacenamiento local.')));return}const request=indexedDB.open('galiciana-de-peto',1);request.onupgradeneeded=()=>request.result.createObjectStore('state');request.onsuccess=()=>{const db=request.result;db.onversionchange=()=>{db.close();dbPromise=undefined};resolve(db)};request.onerror=()=>{dbPromise=undefined;reject(request.error??Error(tr('Non se puido abrir o arquivo local.','No se pudo abrir el archivo local.')))};request.onblocked=()=>reject(Error(tr('Pecha outras pestanas da aplicación para actualizar o arquivo local.','Cierra otras pestañas de la aplicación para actualizar el archivo local.')))})
 return dbPromise
}
function writeError(){
 return Error(tr('Non se puido gardar. Consérvase o contido anterior.','No se pudo guardar. El contenido anterior se conserva.')+' '+storageCause());
}
// Keep each keystroke small. Reads, backups and imports still see one atomic preference set.
const draftKey='search_draft_json';
async function preferencesTransaction(change?:(prefs:Preferences)=>void):Promise<Preferences>{
 if(change)forgetSnapshot();
 const db=await database();
 return new Promise((resolve,reject)=>{
  const tx=db.transaction('state',change?'readwrite':'readonly');
  const table=tx.objectStore('state');
  const archive=table.get('preferences'), draft=table.get(draftKey);
  let prefs:Preferences, failure:unknown;
  draft.onsuccess=()=>{
   try{
    prefs=archive.result??Object.create(null);
    if(draft.result!==undefined)prefs[draftKey]=draft.result;
    if(!change)return;
    change(prefs);
    const checked=validatePreferences(prefs);
    if(checked[draftKey])table.put(checked[draftKey],draftKey);
    else table.delete(draftKey);
    delete checked[draftKey];
    table.put(checked,'preferences');
   }catch(e){failure=e;tx.abort()}
  };
  tx.oncomplete=()=>{if(change)forgetSnapshot();resolve(prefs)};
  tx.onerror=tx.onabort=()=>reject(failure??(change?writeError():Error(tr('Non se puido ler o arquivo local.','No se pudo leer el archivo local.'))));
 });
}
function readPreferences(){return preferencesTransaction()}
async function update(fn:(prefs:Preferences)=>void){
 await preferencesTransaction(fn);
 notify();
}
async function saveDraft(s:SearchPreset){
 forgetSnapshot();
 const db=await database();
 return new Promise<void>((resolve,reject)=>{
  const tx=db.transaction('state','readwrite');
  tx.objectStore('state').put(jsonPref(searchRecord(s)),draftKey);
  tx.oncomplete=()=>{forgetSnapshot();resolve()};
  tx.onerror=tx.onabort=()=>reject(writeError());
 });
}
function records(p:Preferences,key='fav_json'):Record<string,any>[]{const value=prefJson(p,key,[]);if(!Array.isArray(value)||value.some(v=>!v||typeof v!=='object'||Array.isArray(v)))throw Error(tr('O arquivo contén rexistros ilexibles. Consérvanse os datos e bloquéanse os cambios para evitar perdas.','El archivo contiene registros ilegibles. Se conservan los datos y se bloquean los cambios para evitar pérdidas.'));return key==='search_saved_json'||key==='search_history_json'?distinctSearchIds(value):value}
function mapping(p:Preferences,key:string):Record<string,any>{const v=prefJson(p,key,{});if(!v||typeof v!=='object'||Array.isArray(v))throw Error(tr('O arquivo contén datos ilexibles. Consérvanse sen cambios.','El archivo contiene datos ilegibles. Se conservan sin cambios.'));return v}
function noteMap(p:Preferences):Record<string,string>{const n=mapping(p,'notes_json');if(Object.values(n).some(v=>typeof v!=='string'))throw Error(tr('Non se poden ler as Notas de referencia. Os datos consérvanse.','No se pueden leer las Notas de referencia. Los datos se conservan.'));return n}
/** A folder list, or one folder written as plain text. A name that starts with «[» (as «[Vigo] fotos») is a name, not a broken list. */
function names(raw:any):string[]{if(Array.isArray(raw)&&raw.every(v=>typeof v==='string'))return raw;if(typeof raw!=='string')return [];if(raw.startsWith('['))try{const list=JSON.parse(raw);if(Array.isArray(list))return names(list)}catch{/* a plain name */}return raw?[raw]:[]}
const text=(p:Preferences,k:string)=>p[k]?.type==='STRING'?p[k].values[0]:undefined
function passages(value:unknown):Passage[]|undefined{
 if(!Array.isArray(value))return
 const clean=value.filter(p=>p&&[p.x,p.y,p.w,p.h].every(n=>Number.isFinite(n)&&n>=0)&&p.x+p.w<=1.000001&&p.y+p.h<=1.000001)
 return clean.length?clean.map(({x,y,w,h})=>({x,y,w,h})):undefined
}
const asHit=(r:Record<string,any>,p:Preferences,n:Record<string,string>):Hit=>({passages:passages(r.passages),title:String(r.title||text(p,`work_${r.path}`)||`Documento ${r.path}`),path:String(r.path??''),position:Math.max(1,Number(r.pos)||1),pdfPage:pdfPageNumber(r.pdfPage)??((Number(r.pos)||1)===1&&cachedWork(String(r.path))?.pdf?1:undefined),imageId:r.imageId||undefined,parentTitle:r.parent||text(p,`workp_${r.path}`)||undefined,snippets:Array.isArray(r.snips)?r.snips.map(String):String(r.snips??'').split('\n\n').filter(Boolean),label:printedLabel(r.label),savedQuery:r.q||'',savedAt:Number(r.at)||0,note:Object.hasOwn(n,rowKey(r))?n[rowKey(r)]:r.note||''})
const toRecord=(h:Hit)=>({title:h.title,path:h.path,pos:h.position,...(h.pdfPage?{pdfPage:h.pdfPage}:{}),imageId:h.imageId??'',label:printedLabel(h.label)??knownLabel(h.path,h.position)??'',parent:h.parentTitle??'',snips:h.snippets.join('\n\n'),q:h.savedQuery??'',note:h.note??''})
/** A page's last activity (saved, noted, filed): what «Última actividade» and each cartafol's «última» read. Old rows have none. */
function touch(p:Preferences,key:string){const rows=records(p);if(rows.some(r=>rowKey(r)===key))writeFavs(p,rows.map(r=>rowKey(r)===key?{...r,at:Date.now()}:r))}
function writeFavs(p:Preferences,rows:Record<string,any>[]){p.fav_json_previous=p.fav_json??jsonPref([]);p.fav_json=jsonPref(rows)}
const joinText=(a='',b='')=>!a.trim()?b:!b.trim()||a.includes(b)?a:b.includes(a)?b:`${a}\n\n${b}`
/** A result still on Galiciana's printed number is never saved under it: the work's index gives its image first. */
function settled(h:Hit):Hit{if(!h.provisional)return h;const position=knownPosition(h.path,h.imageId);const {provisional:_,...rest}=h;
 // Audit 13 dic (nota que non se gardaba): sen o índice da obra, gárdase co número que deu o resultado e a imaxe; settleWork corrixe a clave cando chega o índice.
 return{...rest,position:position??h.position}}
/**
 * 9 dec: Results used to save a page under the number printed on it (9) and the viewer under its image (11),
 * so one page could be saved twice, and «Abrir orixinal» opened another image. A row whose image the work's index places
 * elsewhere moves there; rows that land on the same page become one, keeping both notes, searches and cartafoles.
 * Returns whether anything changed. When another page really sits at the old number, what was filed there is copied, not moved.
 */
function settleRows(p:Preferences,path:string,image:(id:string)=>{position:number;label?:string}|undefined):boolean{
 const rows=records(p),notes=noteMap(p),moves:[string,string][]=[];let changed=false;
 for(const r of rows){
  if(String(r.path)!==path)continue;
  const before=rowKey(r);if(Object.hasOwn(notes,before))r.note=notes[before];
  const at=r.imageId?image(String(r.imageId)):undefined;if(!at)continue;
  if(at.label&&!r.label){r.label=at.label;changed=true}
  if(at.position===(Number(r.pos)||1))continue;
  r.pos=at.position;moves.push([before,rowKey(r)]);changed=true;
 }
 if(!changed)return false;
 const merged:Record<string,any>[]=[],byKey=new Map<string,Record<string,any>>();
 for(const r of rows){const key=rowKey(r),twin=byKey.get(key);if(!twin){byKey.set(key,r);merged.push(r);continue}
  twin.snips=[...new Set([...String(twin.snips??'').split('\n\n'),...String(r.snips??'').split('\n\n')].filter(Boolean))].join('\n\n');
  if(r.passages)twin.passages=[...(passages(twin.passages)??[]),...(passages(r.passages)??[])];
  twin.q=twin.q||r.q;twin.note=joinText(twin.note,r.note);twin.label=twin.label||r.label;twin.imageId=twin.imageId||r.imageId;if(r.pdfPage&&!twin.pdfPage)twin.pdfPage=r.pdfPage;twin.at=Math.max(Number(twin.at)||0,Number(r.at)||0)}
 const folders=mapping(p,'fav_folder_map'),stash=mapping(p,'fav_stash'),kept=new Set(merged.map(rowKey));
 for(const[from,to]of moves){
  if(folders[from])folders[to]=[...new Set([...names(folders[to]),...names(folders[from])])];
  if(stash[from]&&!stash[to])stash[to]={...stash[from],pos:Number(to.split('|')[1])};
  if(!kept.has(from)){delete notes[from];delete folders[from];delete stash[from]}
 }
 for(const r of merged)if(String(r.path)===path&&(String(r.note??'').trim()||Object.hasOwn(notes,rowKey(r))))notes[rowKey(r)]=String(r.note??'');
 const reading=prefJson(p,'last_reading',null),there=reading?.path===path&&reading.imageId?image(String(reading.imageId)):undefined;
 if(there&&there.position!==reading.pos)p.last_reading=jsonPref({...reading,pos:there.position,label:reading.label||there.label||''});
 writeFavs(p,merged);p.notes_json=jsonPref(notes);p.fav_folder_map=jsonPref(folders);p.fav_stash=jsonPref(stash);
 return true;
}
/** Before a page is saved, noted or filed: a row of the same image saved under another number is moved to this one. */
function settleFor(p:Preferences,h:Hit){if(h.imageId&&records(p).some(r=>String(r.path)===h.path&&r.imageId===h.imageId&&(Number(r.pos)||1)!==h.position))settleRows(p,h.path,id=>id===h.imageId?{position:h.position,label:printedLabel(h.label)}:undefined)}
function rememberWork(p:Preferences,h:Hit){if(h.title&& !/^Documento(?:\s|$)/i.test(h.title)){p[`work_${h.path}`]={type:'STRING',values:[h.title]};p[`workp_${h.path}`]={type:'STRING',values:[h.parentTitle??'']}}}
function savedRecord(h:Hit,stash:Record<string,any>,notes:Record<string,string>){
 const key=hitKey(h),prior=stash[key]??{};
 const row={...prior,...toRecord(h),at:Date.now()};
 if(!h.snippets.length&&prior.snips)row.snips=prior.snips;
 if(!h.savedQuery&&prior.q)row.q=prior.q;
 if(!h.imageId&&prior.imageId)row.imageId=prior.imageId;
 if(Object.hasOwn(notes,key))row.note=notes[key];
 return row;
}
function addSaved(p:Preferences,page:Hit){
 const h=settled(page);
 settleFor(p,h);
 const rows=records(p);
 if(rows.some(r=>rowKey(r)===hitKey(h)))return;
 rows.unshift(savedRecord(h,mapping(p,'fav_stash'),noteMap(p)));
 writeFavs(p,rows);
 rememberWork(p,h);
}
function searchRecord(s:SearchPreset):SavedSearch{return{query:s.query,title:s.title??'',author:s.author??'',place:s.place??'',yearFrom:s.yearFrom??'',yearTo:s.yearTo??'',section:s.section??'',advanced:s.advanced??false,fullText:s.fullText??true,id:s.id??crypto.randomUUID(),createdAt:s.createdAt??Date.now()}}
function prependSearch(p:Preferences,key:string,s:SearchPreset){
 const list=records(p,key) as SavedSearch[];
 const identity=criteria(s);
 const same=list.find(r=>criteria(r)===identity);
 // Reuse only the ID of this exact search in this list, never the ID of its source draft.
 const row=searchRecord({...s,id:same?.id,createdAt:undefined});
 return [row,...list.filter(r=>criteria(r)!==identity)];
}
async function readSnapshot():Promise<ArchiveSnapshot>{
  const p=await readPreferences(),notes=noteMap(p),stash=mapping(p,'fav_stash');
  const hits=records(p).map(r=>asHit(r,p,notes)).filter(h=>/^\d+$/.test(h.path));
  const byKey=new Map<string,Hit>(),annotated=new Map<string,Hit>();
  for(const hit of hits){
   const key=hitKey(hit);
   if(!byKey.has(key))byKey.set(key,hit);
   if(hit.note?.trim())annotated.set(key,hit);
  }
  for(const [key,note] of Object.entries(notes)){
   if(!note.trim())continue;
   const match=parsePageKey(key);
   if(!match)continue;
   const hit=byKey.get(key)??asHit({...stash[key],...match},p,notes);
   annotated.set(key,{...hit,note});
  }
  const folders=names(prefJson(p,'fav_folders',[]));
  const folderMap=Object.fromEntries(Object.entries(mapping(p,'fav_folder_map')).map(([k,v])=>[k,names(v)]));
  const last=prefJson(p,'last_reading',null);
  return {
   hits,annotated:[...annotated.values()],notes,folders,folderMap,
   searches:records(p,'search_saved_json') as SavedSearch[],
   recent:records(p,'search_history_json') as SavedSearch[],
   draft:prefJson(p,'search_draft_json',null),
   reading:last?.path?asHit(last,p,notes):null,
  };
}
/** Al gardar por primeira vez pídese ao navegador que non borre os datos para liberar espazo (só unha vez por dispositivo; non cambia o que se garda). */
function askPersistence(){
  try{
    if(!navigator.storage?.persist||localStorage.getItem('gdp-persist-asked'))return;
    localStorage.setItem('gdp-persist-asked','1');
    void navigator.storage.persisted().then(done=>done?undefined:navigator.storage.persist()).catch(()=>{});
  }catch{/* sen almacenamento ou sen permiso: o botón de Axustes segue valendo */}
}
export const store={
 subscribe(fn:()=>void){listeners.add(fn);if(typeof BroadcastChannel!=='undefined'&&!channel){channel=new BroadcastChannel('galiciana-de-peto');channel.onmessage=()=>{forgetSnapshot();listeners.forEach(f=>f())}}return()=>{listeners.delete(fn)}},
 preferences:readPreferences,
 async saveFavoritesAnchor(anchor:{key:string;offset:number;context:string}){await update(p=>{p.favorites_browse=jsonPref({...mapping(p,'favorites_browse'),webAnchor:anchor})})},
 async favoritesBrowse():Promise<Record<string,unknown>>{return structuredClone(mapping(await readPreferences(),'favorites_browse'))},
 async saveFavoritesBrowse(state:{folder:string;query:string;notesOnly:boolean;sort:string;ascending:boolean}){await update(p=>{p.favorites_browse=jsonPref({...mapping(p,'favorites_browse'),...state})})},
 snapshot():Promise<ArchiveSnapshot>{
  const works=worksRevision();
  if(shared&&shared.generation===generation&&shared.works===works)return shared.value;
  const entry={generation,works,value:readSnapshot()};
  shared=entry;
  entry.value.catch(()=>{if(shared===entry)shared=undefined});
  return entry.value;
 },
 async isSaved(h:Hit){return(await this.snapshot()).hits.some(x=>hitKey(x)===hitKey(h)||(!h.pdfPage&&!x.pdfPage&&!!h.imageId&&x.path===h.path&&x.imageId===h.imageId))},
 async savePages(pages:Hit[]){
  askPersistence();
  let added=0;
  await update(p=>{
   const batch=pages.map(settled);
   const images=new Map(records(p).filter(r=>r.imageId).map(r=>[r.path+'|'+r.imageId,Number(r.pos)||1]));
   for(const h of batch){
    const previous=h.imageId&&images.get(h.path+'|'+h.imageId);
    if(previous&&previous!==h.position)settleFor(p,h);
   }
   const rows=records(p),keys=new Set(rows.map(rowKey));
   const stash=mapping(p,'fav_stash'),notes=noteMap(p),fresh=[];
   for(const h of batch){
    const key=hitKey(h);
    if(keys.has(key))continue;
    fresh.push(savedRecord(h,stash,notes));
    keys.add(key);
    rememberWork(p,h);
   }
   added=fresh.length;
   if(added)writeFavs(p,[...fresh.reverse(),...rows]);
  });
  return added;
 },
 async toggleSaved(page:Hit){askPersistence();let selected=false;const h=settled(page);await update(p=>{settleFor(p,h);const rows=records(p),key=hitKey(h),found=rows.find(r=>rowKey(r)===key);if(found){const stash=mapping(p,'fav_stash');stash[key]=found;p.fav_stash=jsonPref(stash);writeFavs(p,rows.filter(r=>rowKey(r)!==key))}else{addSaved(p,h);selected=true}});return selected},
 /** A note is part of its page (Pedro, 6 dec): Gardados removes both when asked; the shell elsewhere keeps the note for «Desfacer». */
 async removeSaved(keys:string[],withNotes=false){await update(p=>{const rows=records(p),stash=mapping(p,'fav_stash');for(const r of rows)if(keys.includes(rowKey(r)))stash[rowKey(r)]=withNotes?{...r,note:''}:r;if(withNotes){const n=noteMap(p);for(const k of keys)delete n[k];p.notes_json=jsonPref(n)}p.fav_stash=jsonPref(stash);writeFavs(p,rows.filter(r=>!keys.includes(rowKey(r))))})},
 /** «Desfacer» after Gardados removed pages (14 dec): each page comes back from the stash, and its note with it unless a newer one exists. */
 async restoreSaved(pages:Hit[]){await update(p=>{for(const page of pages){const h=settled(page),key=hitKey(h);addSaved(p,h);const note=page.note?.trim()?page.note:'';if(!note)continue;const n=noteMap(p);if(Object.hasOwn(n,key))continue;n[key]=note;p.notes_json=jsonPref(n);writeFavs(p,records(p).map(r=>rowKey(r)===key?{...r,note}:r))}})},
 async savePassages(page:Hit,items:Passage[]){
  const h=settled(page);
  await update(p=>{
   settleFor(p,h);
   if(items.length)addSaved(p,h);
   const rows=records(p),row=rows.find(r=>rowKey(r)===hitKey(h));
   if(!row)throw Error('Missing saved page');
   if(items.length)row.passages=passages(items);else delete row.passages;
   row.at=Date.now();writeFavs(p,rows)
  })
 },
 async saveNote(page:Hit,value:string){const h=settled(page);if(value.length>4000)throw Error(tr('A Nota de referencia admite ata 4000 caracteres.','La Nota de referencia admite hasta 4000 caracteres.'));await update(p=>{settleFor(p,h);const note=value.trim()?value:'',key=hitKey(h);if(note)addSaved(p,h);const n=noteMap(p);n[key]=note;p.notes_json=jsonPref(n);const stash=mapping(p,'fav_stash');if(stash[key])stash[key]={...stash[key],note};p.fav_stash=jsonPref(stash);const rows=records(p);writeFavs(p,rows.map(r=>rowKey(r)===key?{...r,note,at:Date.now()}:r));rememberWork(p,h)})},
 async savePageWithReference(page:Hit,note:string,folder:string){
  const h=settled(page)
  if(note.length>4000)throw Error(tr('A Nota de referencia admite ata 4000 caracteres.','La Nota de referencia admite hasta 4000 caracteres.'))
  await update(p=>{
   addSaved(p,h)
   touch(p,hitKey(h))
   const key=hitKey(h),notes=noteMap(p)
   notes[key]=note
   p.notes_json=jsonPref(notes)
   const name=folder.trim()
   if(name){
    const folders=names(prefJson(p,'fav_folders',[]))
    const existing=folders.find(value=>value.toLowerCase()===name.toLowerCase())
    if(!existing)p.fav_folders=jsonPref([...folders,name])
    const assignments=mapping(p,'fav_folder_map')
    assignments[key]=[...new Set([...names(assignments[key]),existing??name])]
    p.fav_folder_map=jsonPref(assignments)
   }
  })
 },
 /** Settles a work's saved pages on the images its index gives (settleRows). Writes nothing when they already agree. */
 async settleWork(path:string,pages:{position:number;imageId?:string|null;label?:string|null}[]){const byId=new Map(pages.filter(x=>x.imageId&&Number.isInteger(x.position)).map(x=>[String(x.imageId),{position:x.position,label:printedLabel(x.label)}]));if(!byId.size)return false;const stale=records(await readPreferences()).some(r=>{const at=String(r.path)===path&&r.imageId?byId.get(String(r.imageId)):undefined;return !!at&&(at.position!==(Number(r.pos)||1)||(!!at.label&&!r.label))});if(!stale)return false;let changed=false;await update(p=>{changed=settleRows(p,path,id=>byId.get(id))});return changed},
 async foldersFor(h:Hit){return(await this.snapshot()).folderMap[hitKey(h)]??[]},
 async setFolders(page:Hit,values:string[]){const h=settled(page);await update(p=>{settleFor(p,h);const m=mapping(p,'fav_folder_map'),clean=[...new Set(values.map(v=>v.trim()).filter(Boolean))];if(clean.length)m[hitKey(h)]=clean;else delete m[hitKey(h)];p.fav_folder_map=jsonPref(m);touch(p,hitKey(h))})},
 /** Once per device (6 dec): a note whose page was taken out of Gardados comes back as a saved page, since a note is part of its page. */
 async restoreLooseNotes(){let back=0;await update(p=>{const n=noteMap(p),rows=records(p),stash=mapping(p,'fav_stash'),have=new Set(rows.map(r=>rowKey(r)));for(const[key,note]of Object.entries(n)){const match=parsePageKey(key);if(!note.trim()||!match||have.has(key))continue;rows.push({...stash[key],...match,note,at:0});back++}if(back)writeFavs(p,rows)});return back},
 async addToFolder(keys:string[],name:string){await update(p=>{const m=mapping(p,'fav_folder_map');for(const key of keys)m[key]=[...new Set([...names(m[key]),name])];p.fav_folder_map=jsonPref(m)})},
 async removeFromFolder(keys:string[],name:string){await update(p=>{const m=mapping(p,'fav_folder_map');for(const key of keys){const now=names(m[key]);if(!now.some(n=>same(n,name)))continue;const rest=now.filter(n=>!same(n,name));if(rest.length)m[key]=rest;else delete m[key];touch(p,key)}p.fav_folder_map=jsonPref(m)})},
 async createFolder(name:string){const clean=name.trim();if(!clean)throw Error(tr('Escribe o nome do cartafol.','Escribe el nombre de la carpeta.'));await update(p=>{const f=names(prefJson(p,'fav_folders',[]));for(const n of withParents([clean]))if(!f.some(x=>x.toLowerCase()===n.toLowerCase()))f.push(n);p.fav_folders=jsonPref(f)})},
 /** Renames a folder everywhere it is used (Android LocalStore.renameFolder). */
 async renameFolder(from:string,to:string){const old=from.trim(),next=to.trim();
  if(!next)throw Error(tr('Escribe o nome do cartafol.','Escribe el nombre de la carpeta.'));
  if(old.toLowerCase()==='archivador general'||next.toLowerCase()==='archivador general')throw Error(tr('O arquivador xeral non se renomea.','El archivador general no se renombra.'));
  await update(p=>{const list=names(prefJson(p,'fav_folders',[]));
   if(old.toLowerCase()!==next.toLowerCase()&&list.some(n=>n.toLowerCase()===next.toLowerCase()))throw Error(tr('Xa existe un cartafol con ese nome.','Ya existe una carpeta con ese nombre.'));
   // A folder takes everything inside it along: «Vello › Fillo» becomes «Novo › Fillo».
   const moved=(n:string)=>within(n,old)?next+n.slice(old.length):n;
   p.fav_folders=jsonPref(list.map(moved));
   const m=mapping(p,'fav_folder_map');for(const[k,v]of Object.entries(m))m[k]=names(v).map(moved);p.fav_folder_map=jsonPref(m)})},
 /** Rewrites the order of `fav_folders` (Reorganizar, 14 dec); the set of folders never changes here. */
 async arrangeFolders(change:(list:string[])=>string[]){await update(p=>{const list=names(prefJson(p,'fav_folders',[])),next=change(list);const key=(l:string[])=>l.map(n=>n.toLowerCase()).sort().join('\n');if(key(next)!==key(withParents(list)))throw Error(tr('Non se puido reordenar.','No se pudo reordenar.'));p.fav_folders=jsonPref(next)})},
 async deleteFolder(name:string){if(name.toLowerCase()==='archivador general')throw Error(tr('O arquivador xeral non se elimina.','El archivador general no se elimina.'));const undo:FolderUndo={order:[],links:{}};await update(p=>{undo.order=names(prefJson(p,'fav_folders',[]));undo.links={};p.fav_folders=jsonPref(undo.order.filter(n=>!within(n,name)));const m=mapping(p,'fav_folder_map');for(const[k,v]of Object.entries(m)){const all=names(v),keep=all.filter(n=>!within(n,name));if(keep.length===all.length)continue;undo.links[k]=all.filter(n=>within(n,name));if(keep.length)m[k]=keep;else delete m[k]}p.fav_folder_map=jsonPref(m)});return undo},
 /** Undoes deleteFolder: the folders return to their place and each page to its folders. Whatever changed in between is kept. */
 async restoreFolder(undo:FolderUndo){await update(p=>{const now=names(prefJson(p,'fav_folders',[])),back=new Set(undo.order),gone=undo.order.filter(n=>!now.includes(n));p.fav_folders=jsonPref([...undo.order.filter(n=>now.includes(n)||gone.includes(n)),...now.filter(n=>!back.has(n))]);const rows=new Set(records(p).map(r=>rowKey(r))),m=mapping(p,'fav_folder_map');for(const[k,list]of Object.entries(undo.links)){if(!rows.has(k))continue;m[k]=[...new Set([...names(m[k]),...list])]}p.fav_folder_map=jsonPref(m)})},
 async saveSearch(s:SearchPreset){await update(p=>{p.search_saved_json=jsonPref(prependSearch(p,'search_saved_json',s))})},
 /** Puts a saved search back where it was: «Desfacer» after removing it in Historial. */
 async restoreSearch(r:SavedSearch,at:number){
  await update(p=>{
   const list=records(p,'search_saved_json') as SavedSearch[];
   const identity=criteria(r);
   if(list.some(x=>criteria(x)===identity))return;
   const restored=list.some(x=>x.id===r.id)?{...r,id:crypto.randomUUID()}:r;
   list.splice(Math.min(Math.max(at,0),list.length),0,restored);
   p.search_saved_json=jsonPref(list);
  })
 },
 async removeSearch(id:string,recent=false){if(recent)await forgetSearches();await update(p=>{const key=recent?'search_history_json':'search_saved_json';p[key]=jsonPref(records(p,key).filter(r=>r.id!==id))})},
 async clearRecent(){await forgetSearches();await update(p=>{p.search_history_json=jsonPref([])})},
 async rememberSearch(s:SearchPreset){if(![s.query,s.title,s.author,s.place,s.yearFrom,s.yearTo,s.section].some(v=>String(v??'').trim()))return;await update(p=>{p.search_history_json=jsonPref(prependSearch(p,'search_history_json',s).slice(0,40));p.search_draft_json=jsonPref(searchRecord(s))})},
 saveDraft,
 async rememberReading(page:Hit){const h=page.provisional?{...page,position:knownPosition(page.path,page.imageId)??page.position,provisional:false}:page;await update(p=>{p.last_reading=jsonPref(toRecord(h));if(h.pdfPage===1){const rows=records(p),old=rows.find(r=>rowKey(r)===hitKey(h));if(old&&!old.pdfPage)writeFavs(p,rows.map(r=>r===old?{...r,pdfPage:1}:r))}rememberWork(p,h)})},
 async replacePreferences(next:Preferences,expectedFingerprint?:string){const validated=validatePreferences(next);const before=await readPreferences();if(expectedFingerprint&&await fingerprint(before)!==expectedFingerprint)throw Error(tr('Os teus datos cambiaron desde a vista previa. Volve abrir a copia antes de importala.','Tus datos cambiaron desde la vista previa. Reabre la copia antes de importarla.'));const expected=canonical(before);await update(p=>{if(canonical(p)!==expected)throw Error(tr('Os teus datos cambiaron. Volve abrir a vista previa da copia.','Tus datos cambiaron. Reabre la vista previa de la copia.'));for(const key of Object.keys(p))delete p[key];Object.assign(p,validated)})},
}
