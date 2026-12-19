import {test} from 'node:test'
import assert from 'node:assert/strict'
// A small localStorage for Node; the reminder only keeps one key there.
const mem=new Map<string,string>()
;(globalThis as any).localStorage={getItem:(k:string)=>mem.get(k)??null,setItem:(k:string,v:string)=>{mem.set(k,String(v))},removeItem:(k:string)=>{mem.delete(k)}}
const {backupStatus,recordBackup,lastBackup,daysSince,savedSignature}=await import('../src/backupReminder.ts')
const {exportBackup,readBackup,jsonPref}=await import('../src/backup.ts')

// With a localStorage present the interface starts in Galician (see i18n.ts), so the texts are checked in Galician.
const day=86400000
const prefs=(pages:number[],extra:Record<string,any>={})=>({fav_json:jsonPref(pages.map(pos=>({path:'123',pos,title:'Revista inventada'}))),search_history_json:jsonPref([]),...extra})

test('sin gardados no hay aviso ni fecha',()=>{
 mem.clear()
 assert.deepEqual(backupStatus(prefs([])),{last:null,pending:null})
})

test('con gardados y ninguna copia, avisa de que no están en ninguna copia',()=>{
 mem.clear()
 assert.deepEqual(backupStatus(prefs([1])),{last:null,pending:'Os teus gardados aínda non están en ningunha copia.'})
})

test('tras la copia: fecha y sin aviso; un gardado nuevo vuelve a avisar',()=>{
 mem.clear()
 const now=Date.UTC(2026,11,19,12)
 recordBackup(prefs([1]),now-3*day)
 assert.deepEqual(backupStatus(prefs([1]),lastBackup(),now),{last:'Última copia: hai 3 días',pending:null})
 assert.equal(backupStatus(prefs([1,2]),lastBackup(),now).pending,'Hai gardados novos que aínda non están en ningunha copia.')
 const conNota=prefs([1],{notes_json:jsonPref({'123|1':'Nota inventada'})})
 assert.ok(backupStatus(conNota,lastBackup(),now).pending,'una nota nueva también cuenta')
 const conCartafol=prefs([1],{fav_folders:jsonPref(['Conde'])})
 assert.ok(backupStatus(conCartafol,lastBackup(),now).pending,'un cartafol nuevo también cuenta')
})

test('lo que no es un gardado (buscas, preferencias, orden) no cuenta como cambio',()=>{
 const a=prefs([2,1],{fav_folders:jsonPref(['B','A'])})
 const b={...prefs([1,2],{fav_folders:jsonPref(['A','B'])}),search_history_json:jsonPref([{query:'mestre canteiro'}]),theme:{type:'STRING' as const,values:['dark']}}
 assert.equal(savedSignature(a).sig,savedSignature(b).sig)
})

test('hoy, ayer y días por calendario local',()=>{
 const noon=new Date(2026,11,19,12).getTime()
 assert.equal(daysSince(noon-2*3600000,noon),0)
 assert.equal(daysSince(new Date(2026,11,18,23).getTime(),new Date(2026,11,19,8).getTime()),1)
 mem.clear();recordBackup(prefs([1]),new Date(2026,11,18,23).getTime())
 assert.equal(backupStatus(prefs([1]),lastBackup(),new Date(2026,11,19,8).getTime()).last,'Última copia: onte')
})

test('el formato de los datos y del ZIP no cambia: la marca vive aparte',async()=>{
 mem.clear()
 const p=prefs([1])
 const before=structuredClone(p)
 recordBackup(p,1)
 assert.deepEqual(p,before)
 const copy=await readBackup(await exportBackup(p,1))
 assert.deepEqual(Object.keys(copy.preferences).sort(),Object.keys(p).sort())
 assert.deepEqual([...mem.keys()],['gdpeto-ultima-copia'])
})
