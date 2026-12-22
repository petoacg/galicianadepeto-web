import 'fake-indexeddb/auto'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {zipSync,strToU8} from 'fflate'
// Some Node versions have no window-style addEventListener, which src/works.ts calls on load.
;(globalThis as any).addEventListener??=()=>{}
const {readBackup,importFailure,BackupMessage,strictJson}=await import('../src/backup.ts')
const {friendlyError}=await import('../src/api.ts')
const {store,storageCause}=await import('../src/storage.ts')

// Texts are checked in Spanish: outside a browser the interface stays in Spanish (see i18n.ts).
const INVALID='Este archivo no es una copia válida de Galiciana de Peto. Tus datos actuales no han cambiado. Prueba con otro archivo o haz una copia nueva en Ajustes.'
const zip=(manifest:string)=>zipSync({'manifest.json':strToU8(manifest)})
const failure=async(bytes:Uint8Array)=>{const quiet=console.warn;console.warn=()=>{};try{await readBackup(bytes)}catch(e){return importFailure(e)}finally{console.warn=quiet}throw Error('la copia no debía leerse')}

test('un archivo que no es una copia da un solo mensaje claro, sin texto técnico',async()=>{
 const cases:[string,Uint8Array][]=[
  ['no es un zip',strToU8('hola, esto no es un zip')],
  ['cadena incompleta',zip('{"createdAt":"abc')],
  ['objeto incompleto',zip('{"a":1')],
  ['valor inválido',zip('{"a":x}')],
  ['campo duplicado',zip('{"a":1,"a":2}')],
  ['sin la estructura de una copia',zip('{"hola":1}')],
  ['zip vacío',zipSync({})],
 ]
 for(const [name,bytes] of cases){
  const e=await failure(bytes)
  assert.equal(e.message,INVALID,name)
  assert.doesNotMatch(e.message,/incompleto|inválido|duplicado|fav_json|undefined/i,name)
 }
})

test('una copia dañada o demasiado grande conserva su mensaje propio',async()=>{
 const damaged=zip(JSON.stringify({createdAt:1,format:'galiciana-peto-preferences',preferences:{},sha256:'0'.repeat(64),version:1}))
 assert.match((await failure(damaged)).message,/dañada/)
 assert.ok((await failure(damaged)) instanceof BackupMessage)
 assert.match((await failure(new Uint8Array(21*1024*1024))).message,/20 MiB/)
})

test('los textos sueltos del lector de copias ya no salen en bruto',()=>{
 for(const source of ['"abc','{"a":1','{"a":x}','[1',' "\\u00e1']){
  try{strictJson(source)}catch(e){assert.ok(e instanceof Error);assert.ok(!(e instanceof BackupMessage))}
 }
 assert.equal(importFailure(new Error('Objeto incompleto.')).message,INVALID)
})

test('friendlyError: una busca no admitida no se dice «inesperada»',()=>{
 const revisa='Revisa la búsqueda: tiene algún dato que Galiciana no admite (demasiado largo o vacío).'
 for(const m of ['Consulta no válida.','Operador no admitido','Texto demasiado largo','Necesita una consulta'])assert.equal(friendlyError(m),revisa,m)
 assert.equal(friendlyError('TypeError: x is undefined'),'Se produjo un error inesperado. Vuelve a intentarlo.')
 assert.equal(friendlyError('Esta opción no disponible en la pasarela'),'Se produjo un error inesperado. Vuelve a intentarlo.')
 assert.equal(friendlyError('Esta opción no disponible en Apps Script'),'Se produjo un error inesperado. Vuelve a intentarlo.')
 assert.match(friendlyError('Failed to fetch'),/No hay conexión/)
})

test('un guardado que falla da la causa probable',async()=>{
 const put=IDBObjectStore.prototype.put
 IDBObjectStore.prototype.put=function(){const r=put.apply(this,arguments as any);this.transaction.abort();return r}
 const quiet=console.warn;console.warn=()=>{}
 try{
  await assert.rejects(store.saveSearch({query:'Vigo',title:'',author:'',place:'',yearFrom:'',yearTo:'',section:'',advanced:false,fullText:true}),(e:Error)=>{
   assert.match(e.message,/^No se pudo guardar\. El contenido anterior se conserva\./)
   assert.ok(e.message.endsWith(storageCause()))
   return true
  })
 }finally{IDBObjectStore.prototype.put=put;console.warn=quiet}
 assert.match(storageCause(),/espacio.*navegador no bloquea/)
})

test('a rede do servidor e os fallos internos non se ensinan en inglés',()=>{
 const rede='Galiciana no responde ahora. Vuelve a intentarlo en unos minutos.'
 for(const m of ['fetch failed','terminated','This operation was aborted','read ECONNRESET','getaddrinfo ENOTFOUND biblioteca.galiciana.gal','503'])assert.equal(friendlyError(m),rede,m)
 assert.equal(friendlyError('Unexpected token < in JSON at position 0'),'Se produjo un error inesperado. Vuelve a intentarlo.')
 assert.equal(friendlyError('The operation was aborted due to timeout'),'Galiciana tarda demasiado en responder. Vuelve a intentarlo.')
 // The app's own sentences go through unchanged.
 assert.equal(friendlyError('No se pudo cargar la lista de ese día. Vuelve a intentarlo.'),'No se pudo cargar la lista de ese día. Vuelve a intentarlo.')
})
