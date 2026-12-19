import {distinctSearchIds,searchKey} from './searchIdentity';
import {rowKey} from './keys'
import {tr} from './i18n';
import { strFromU8, unzipSync, zipSync } from 'fflate'
import {MAX_BYTES,BackupMessage,object,utf8,sha256,strictJson,canonical,prefJson,jsonPref,fingerprint,validatePreferences,type Preferences,type Preference} from './preferences'
export * from './preferences'
export interface BackupPayload { preferences:Preferences; createdAt:number|bigint }
export interface Conflict { id:string; key:string; kind:string; localValue:string; incomingValue:string; createdAt:number|bigint }
export type Resolution = 'KEEP_BOTH'|'KEEP_LOCAL'|'TAKE_INCOMING'
export interface Counts { preferences:number; favorites:number; notes:number; folders:number; searches:number }
export interface BackupPreview { payload:BackupPayload; fingerprint:string; counts:Counts; currentCounts:Counts; conflicts:Conflict[] }

export async function exportBackup(preferences:Preferences,createdAt:number|bigint=Date.now()):Promise<Uint8Array> {
  const prefs=validatePreferences(preferences)
  const unsigned={format:'galiciana-peto-preferences',version:1,createdAt,preferences:prefs}
  const bytes=utf8(canonical({...unsigned,sha256:await sha256(utf8(canonical(unsigned)))}))
  if(bytes.length>MAX_BYTES)throw new BackupMessage(tr('A copia supera o límite de 8 MiB.','La copia supera el límite de 8 MiB.'))
  return zipSync({'manifest.json':bytes},{level:6})
}
export async function readBackup(bytes:Uint8Array):Promise<BackupPayload> {
  if(bytes.length>20*1024*1024)throw new BackupMessage(tr('O ficheiro supera o límite de 20 MiB.','El archivo supera el límite de 20 MiB.'))
  let count=0
  const files=unzipSync(bytes,{filter:file=>{count++;if(count!==1||file.name!=='manifest.json'||file.originalSize>MAX_BYTES)throw Error(tr('A copia contén ficheiros adicionais ou non permitidos.','La copia contiene archivos adicionales o no permitidos.'));return true}})
  if(count!==1||!files['manifest.json']||files['manifest.json'].length>MAX_BYTES)throw Error(tr('O ficheiro non contén unha copia válida.','El archivo no contiene una copia válida.'))
  const root=strictJson(strFromU8(files['manifest.json']))
  if(!object(root)||Object.keys(root).sort().join(',')!=='createdAt,format,preferences,sha256,version'||root.format!=='galiciana-peto-preferences'||root.version!==1)throw Error(tr('Versión ou estrutura de copia non compatible.','Versión o estructura de copia no compatible.'))
  if((typeof root.createdAt!=='number'&&typeof root.createdAt!=='bigint')||root.createdAt<0||typeof root.createdAt==='number'&&!Number.isSafeInteger(root.createdAt)||BigInt(root.createdAt)>9223372036854775807n)throw Error(tr('Data de copia non válida.','Fecha de copia inválida.'))
  if(typeof root.sha256!=='string'||!(/^[0-9a-f]{64}$/).test(root.sha256))throw Error(tr('Falta a comprobación de integridade.','Falta la comprobación de integridad.'))
  const {sha256:checksum,...unsigned}=root
  if(await sha256(utf8(canonical(unsigned)))!==checksum)throw new BackupMessage(tr('A copia está danada: non coincide a súa comprobación de integridade.','La copia está dañada: no coincide su comprobación de integridad.'))
  return {preferences:validatePreferences(root.preferences),createdAt:root.createdAt}
}
const safe=(fn:()=>any,fallback:any)=>{try{return fn()}catch{return fallback}}
const list=(p:Preferences,k:string):any[]=>{const a=prefJson(p,k,[]);if(!Array.isArray(a))throw Error(tr('Lista non válida.','Lista inválida.'));return a}
const map=(p:Preferences,k:string):Record<string,any>=>{const a=prefJson(p,k,{});if(!object(a))throw Error(tr('Mapa non válido.','Mapa inválido.'));return a}
export const conflictsOf=(p:Preferences):Conflict[]=>safe(()=>list(p,'backup_conflicts_json'),[])
export function counts(p:Preferences):Counts {
  const favs=safe(()=>list(p,'fav_json'),[])as any[];const notes=safe(()=>map(p,'notes_json'),{})as Record<string,any>;const keys=new Set(Object.keys(notes).filter(k=>typeof notes[k]==='string'&&notes[k].trim()))
  for(const h of favs){const k=rowKey(h);if(!Object.hasOwn(notes,k)&&typeof h.note==='string'&&h.note.trim())keys.add(k)}
  return {preferences:Object.keys(p).length,favorites:favs.length,notes:keys.size,folders:safe(()=>list(p,'fav_folders').length,0),searches:safe(()=>list(p,'search_history_json').length,0)+safe(()=>list(p,'search_saved_json').length,0)}
}
export async function mergePreferences(current:Preferences,incoming:Preferences,createdAt:number|bigint,resolutions:Record<string,Resolution>={}):Promise<{preferences:Preferences;conflicts:Conflict[]}> {
  const result=structuredClone(current),pending=new Map<string,Conflict>(),detected=new Map<string,Conflict>()
  for(const c of [...conflictsOf(current),...conflictsOf(incoming)])pending.set(c.id,c)
  const choose=async(key:string,kind:string,a:any,b:any)=>{if(canonical(a)===canonical(b))return a;const localValue=typeof a==='string'?a:canonical(a),incomingValue=typeof b==='string'?b:canonical(b);const id=kind+':'+key+':'+(await sha256(utf8(localValue+'\0'+incomingValue))).slice(0,24);const c={id,key,kind,localValue,incomingValue,createdAt};detected.set(id,c);const r=resolutions[id]??'KEEP_BOTH';if(r!=='KEEP_BOTH')pending.delete(id);else pending.set(id,c);return r==='TAKE_INCOMING'?b:a}
  const notesOf=(p:Preferences)=>{const n:Record<string,string>=Object.create(null);for(const h of safe(()=>list(p,'fav_json'),[]))if(typeof h.note==='string'&&h.note.trim())n[rowKey(h)]=h.note;const m=safe(()=>map(p,'notes_json'),{});if(Object.values(m).some(v=>typeof v!=='string'))return n;return {...n,...m}}
  const notes=notesOf(current);for(const [key,value]of Object.entries(notesOf(incoming)))notes[key]=Object.hasOwn(notes,key)?await choose(key,tr('Nota de referencia','Nota de referencia'),notes[key],value):value
  // One folder may come as plain text; «[Vigo] fotos» is that, not a broken list.
  const folders=(v:any):string[]=>{if(typeof v==='string'){if(v.trim().startsWith('['))try{const list=strictJson(v);if(Array.isArray(list))return folders(list)}catch{/* a plain name */}return v?[v]:[]}if(Array.isArray(v)&&v.every(n=>typeof n==='string'))return v;throw Error(tr('Cartafoles non válidos.','Carpetas inválidas.'))}
  const unique=(a:string[])=>a.filter((s,i)=>a.findIndex(x=>x.toLowerCase()===s.toLowerCase())===i)
  for(const [key,value]of Object.entries(incoming)){
    if(key==='backup_conflicts_json'||key==='notes_json')continue;const old=current[key];if(!old){result[key]=structuredClone(value);continue}if(canonical(old)===canonical(value))continue
    let combined:Preference|undefined
    try{
      if(old.type==='STRING_SET'&&value.type===old.type)combined={type:'STRING_SET',values:[...new Set([...old.values,...value.values])].sort()}
      else if(['fav_json','search_history_json','search_saved_json'].includes(key)){
        const rows=new Map<string,any>();
        const fav=key==='fav_json';
        // Some old backups share one draft ID across different searches, even
        // when each individual file contains only one of those variants.
        const recordKey=(r:any)=>{
          if(fav&&typeof r.path==='string')return rowKey(r);
          if(!fav&&typeof r.query==='string')return searchKey(r);
          return typeof r.id==='string'?r.id:canonical(r);
        };
        const entries=(source:Preferences)=>{
          const items=list(source,key);
          if(!items.every(object))throw Error(tr('Rexistro non válido.','Registro inválido.'));
          return items;
        };
        for(const r of entries(current))rows.set(recordKey(r),r);
        for(const r of entries(incoming)){const k=recordKey(r),prev=rows.get(k);if(!prev){rows.set(k,r);continue}if(fav){const row={...r};for(const[f,v]of Object.entries(prev))if(v!==null&&v!==''&&canonical(v)!=='[]')row[f]=v;const a={...prev},b={...r};delete a.note;delete b.note;const differing=Object.entries(b).some(([f,v])=>v!==null&&v!==''&&a[f]!=null&&a[f]!==''&&canonical(a[f])!==canonical(v));if(differing){const selected=await choose(k,'Contexto de página',a,b);if(canonical(selected)===canonical(b))for(const[f,v]of Object.entries(b))if(v!==null&&v!=='')row[f]=v}rows.set(k,row)}else rows.set(k,{...r,...prev})}
        combined=jsonPref(fav
          ? [...rows].map(([k,r])=>Object.hasOwn(notes,k)?{...r,note:notes[k]}:r)
          : distinctSearchIds([...rows.values()]))
      }else if(key==='fav_folders')combined=jsonPref(unique([...folders(prefJson(current,key,[])),...folders(prefJson(incoming,key,[]))]))
      else if(key==='fav_folder_map'){const m={...map(current,key)};for(const[k,v]of Object.entries(map(incoming,key)))m[k]=Object.hasOwn(m,k)?unique([...folders(m[k]),...folders(v)]):folders(v);combined=jsonPref(m)}
      else if(key==='fav_stash'){const m={...map(current,key)};for(const[k,v]of Object.entries(map(incoming,key)))m[k]=Object.hasOwn(m,k)?await choose(k,tr('Páxina arquivada','Página archivada'),m[k],v):v;combined=jsonPref(m)}
    }catch{combined=undefined}
    result[key]=combined??await choose(key,tr('Preferencia','Preferencia'),old,value)
  }
  if(Object.keys(notes).length||current.notes_json||incoming.notes_json)result.notes_json=jsonPref(notes)
  if(result.fav_json)try{result.fav_json=jsonPref(list(result,'fav_json').map(r=>{const k=rowKey(r);return Object.hasOwn(notes,k)?{...r,note:notes[k]}:r}))}catch{/* preserved typed bytes */}
  for(const [i,p]of [current,incoming].entries())if(p.notes_json)try{const m=map(p,'notes_json');if(Object.values(m).some(v=>typeof v!=='string'))throw Error(tr('Notas non interpretables.','Notas no interpretables.'))}catch{await choose(`notes_json:${i}`,tr('Ficheiro de notas non interpretable','Archivo de notas no interpretable'),'',p.notes_json.values.join('\n'))}
  if(pending.size)result.backup_conflicts_json=jsonPref([...pending.values()]);else delete result.backup_conflicts_json
  return {preferences:result,conflicts:[...detected.values()].filter(c=>pending.has(c.id))}
}
export async function previewBackup(payload:BackupPayload,current:Preferences):Promise<BackupPreview>{const merged=await mergePreferences(current,payload.preferences,payload.createdAt);return{payload,fingerprint:await fingerprint(current),counts:counts(payload.preferences),currentCounts:counts(current),conflicts:merged.conflicts}}
