import {canonical,prefJson,type Preferences} from './preferences'
import {rowKey} from './keys'
import {tr} from './i18n'

/** «Última copia» (19 dec audit, proposal 2): when the last ZIP was saved and a fingerprint of what it held.
 * It lives in its own localStorage key, outside the stored data and outside the ZIP: the format of the saved data does not change. */
const KEY='gdpeto-ultima-copia'
export interface LastBackup { at:number; sig:string }

const safe=<T>(fn:()=>T,fallback:T):T=>{try{return fn()}catch{return fallback}}
const names=(v:unknown):string[]=>Array.isArray(v)?v.filter((n):n is string=>typeof n==='string'):typeof v==='string'&&v?[v]:[]

/** Only what a person saved: pages, notes, folders and what goes in each. Search history and settings do not count. */
export function savedSignature(p:Preferences):{sig:string;hasSaved:boolean}{
 const rows=safe(()=>prefJson(p,'fav_json',[]),[]) as unknown
 const pages=Array.isArray(rows)?[...new Set(rows.filter(r=>r&&typeof r==='object').map(r=>rowKey(r)))].sort():[]
 const notesRaw=safe(()=>prefJson(p,'notes_json',{}),{}) as Record<string,unknown>
 const notes:Record<string,string>={}
 if(notesRaw&&typeof notesRaw==='object')for(const [k,v] of Object.entries(notesRaw))if(typeof v==='string'&&v.trim())notes[k]=v.trim()
 if(Array.isArray(rows))for(const r of rows)if(r&&typeof r.note==='string'&&r.note.trim()&&!notes[rowKey(r)])notes[rowKey(r)]=r.note.trim()
 const folders=[...new Set(names(safe(()=>prefJson(p,'fav_folders',[]),[])))].sort()
 const mapRaw=safe(()=>prefJson(p,'fav_folder_map',{}),{}) as Record<string,unknown>
 const map:Record<string,string[]>={}
 if(mapRaw&&typeof mapRaw==='object')for(const [k,v] of Object.entries(mapRaw)){const n=[...new Set(names(v))].sort();if(n.length)map[k]=n}
 const hasSaved=pages.length>0||Object.keys(notes).length>0||folders.length>0
 const text=canonical({pages,notes,folders,map})
 // FNV-1a, 32 bits, twice with different seeds: it only tells "the same as the copy" from "something changed".
 const hash=(seed:number)=>{let h=seed>>>0;for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,16777619)>>>0}return h.toString(16).padStart(8,'0')}
 return {sig:hash(2166136261)+hash(0x9747b28c),hasSaved}
}

export function lastBackup():LastBackup|null{
 try{const v=JSON.parse(localStorage.getItem(KEY)??'null');return v&&typeof v.at==='number'&&Number.isFinite(v.at)&&typeof v.sig==='string'?{at:v.at,sig:v.sig}:null}catch{return null}
}
/** After saving the ZIP, or after replacing the data with a copy (then the data is exactly that copy). */
export function recordBackup(p:Preferences,at:number=Date.now()){
 try{localStorage.setItem(KEY,JSON.stringify({at,sig:savedSignature(p).sig}))}catch{/* without storage there is only no reminder */}
}

/** Whole days between two moments, by the local calendar: yesterday at 23:00 is one day ago at 08:00. */
export function daysSince(at:number,now:number=Date.now()):number{
 const day=(t:number)=>{const d=new Date(t);return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())}
 return Math.max(0,Math.round((day(now)-day(at))/86400000))
}

export interface BackupStatus { last:string|null; pending:string|null }
export function backupStatus(p:Preferences,last:LastBackup|null=lastBackup(),now:number=Date.now()):BackupStatus{
 const {sig,hasSaved}=savedSignature(p)
 let lastText:string|null=null
 if(last){const d=daysSince(last.at,now);lastText=d===0?tr('Última copia: hoxe','Última copia: hoy'):d===1?tr('Última copia: onte','Última copia: ayer'):tr(`Última copia: hai ${d} días`,`Última copia: hace ${d} días`)}
 const pending=!hasSaved||last?.sig===sig?null:last?tr('Hai gardados novos que aínda non están en ningunha copia.','Hay guardados nuevos que aún no están en ninguna copia.'):tr('Os teus gardados aínda non están en ningunha copia.','Tus guardados aún no están en ninguna copia.')
 return {last:lastText,pending}
}
