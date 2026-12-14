import {tr} from './i18n';

/**
 * Cartafoles inside cartafoles, as bookmarks in a browser. A folder is still one name in the same
 * list as ever (`fav_folders`), so the backup ZIP and the Android app keep working: a child is
 * stored as «Pai › Fillo». The APK shows that as one folder with that name until it learns the tree.
 */
export const SEP=' › ';
export const ARCHIVADOR='Archivador general';
export const same=(a:string,b:string)=>a.toLocaleLowerCase()===b.toLocaleLowerCase();
export const isArchivador=(name:string)=>same(name,ARCHIVADOR);
/** Only the general folder's stored name is translated; a path shows each part as it is. */
export const folderLabel=(name:string)=>isArchivador(name)?tr('Todo o gardado','Todo lo guardado'):name/* critique 9 dec: one name everywhere; the stored key stays «Archivador general» */;
export const parentOf=(name:string)=>{const at=name.lastIndexOf(SEP);return at<0?'':name.slice(0,at)};
export const leafOf=(name:string)=>{const at=name.lastIndexOf(SEP);return folderLabel(at<0?name:name.slice(at+SEP.length))};
export const depthOf=(name:string)=>name.split(SEP).length-1;
export const childName=(parent:string,name:string)=>(parent?parent+SEP:'')+name.replaceAll(SEP.trim(),'›').trim();
/** Whether `name` is `ancestor` or lies anywhere inside it. */
export const within=(name:string,ancestor:string)=>same(name,ancestor)||name.toLocaleLowerCase().startsWith(ancestor.toLocaleLowerCase()+SEP);
/** Every folder that should exist: each one and all the parents on its way (an older list may lack some). */
export function withParents(names:string[]):string[]{
 const out:string[]=[];
 for(const name of names){const parts=name.split(SEP);for(let i=1;i<=parts.length;i++){const path=parts.slice(0,i).join(SEP);if(!out.some(n=>same(n,path)))out.push(path)}}
 return out;
}
/** The folders directly inside `parent` ('' is the top), the general one never among them, in the order
 * they are kept (14 dec, Pedro: «que no se cambie el orden de las carpetas ya fijo»; Reorganizar changes it). */
export function childrenOf(names:string[],parent:string):string[]{
 return withParents(names).filter(n=>!isArchivador(n)&&same(parentOf(n),parent));
}
/** The stored list rewritten as the tree reads, siblings in the order `order` gives them. */
export function arranged(names:string[],order:(parent:string,kids:string[])=>string[]=(_,k)=>k):string[]{
 const walk=(p:string):string[]=>order(p,childrenOf(names,p)).flatMap(n=>[n,...walk(n)]);
 return [...names.filter(isArchivador),...walk('')];
}
/** One step up (-1) or down (+1) among its siblings; everything inside travels with it. */
export function stepFolder(names:string[],name:string,delta:number):string[]{
 return arranged(names,(p,kids)=>{if(!same(p,parentOf(name)))return kids;const i=kids.findIndex(n=>same(n,name)),j=i+delta;if(i<0||j<0||j>=kids.length)return kids;const out=[...kids];[out[i],out[j]]=[out[j],out[i]];return out});
}
/** Where a folder can go with «Mover a…»: the top or any folder outside itself, not where it already is. */
export function moveTargets(names:string[],name:string):string[]{
 return [...(parentOf(name)?['']:[]),...arranged(names).filter(n=>!isArchivador(n)&&!within(n,name)&&!same(n,parentOf(name)))];
}
/** The stored leaf of a path (not translated, unlike leafOf). */
export const rawLeaf=(name:string)=>name.slice(name.lastIndexOf(SEP)<0?0:name.lastIndexOf(SEP)+SEP.length);
/** The whole tree in reading order, each folder followed by what it holds. */
export function treeOrder(names:string[],parent=''):string[]{
 return childrenOf(names,parent).flatMap(n=>[n,...treeOrder(names,n)]);
}

/** Cartafoles as places you go back to (6 dec): when each was last opened, and the one you were just in.
 * Kept on this device only, so the backup format does not change. */
const OPENED='gdpeto-cartafoles-abertos',LAST='gdpeto-ultimo-cartafol',RECENT_MS=30*60_000
export function openedFolders():Record<string,number>{try{return JSON.parse(localStorage.getItem(OPENED)||'{}')??{}}catch{return {}}}
export function markOpened(name:string){try{const now=Date.now(),top=name.split(SEP)[0];localStorage.setItem(OPENED,JSON.stringify({...openedFolders(),[top]:now}));localStorage.setItem(LAST,JSON.stringify({name,at:now}))}catch{/* private mode */}}
/** The cartafol open now or left in the last half hour, if it still exists: «Engadir a …» after saving with the vieira. */
export function recentFolder(folders:string[]):string{try{const r=JSON.parse(localStorage.getItem(LAST)||'null');return r&&typeof r.name==='string'&&Date.now()-r.at<RECENT_MS&&folders.includes(r.name)?r.name:''}catch{return ''}}
