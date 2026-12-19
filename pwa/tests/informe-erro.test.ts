import {test} from 'node:test'
import assert from 'node:assert/strict'

const memory=new Map<string,string>()
;(globalThis as any).localStorage={getItem:(k:string)=>memory.get(k)??null,setItem:(k:string,v:string)=>{memory.set(k,String(v))},removeItem:(k:string)=>{memory.delete(k)}}
;(globalThis as any).location={hash:'#screen=viewer&path=123&title=Carta+privada&query=meu+avó'}
const {logError,readErrors,clearErrors,startErrorLog,cleanText}=await import('../src/errorLog.ts')
const {errorReport}=await import('../src/errorReport.ts')
const {APP_VERSION}=await import('../src/version.ts')
const env={ua:'Mozilla/5.0 (Linux; Android 14) Proba',width:360,height:780,dpr:3,online:true,sw:true}
const ctx={lang:'gl',theme:'dark',installed:true,history:false}

test('garda só a pantalla, a versión e a mensaxe, sen a busca nin o título',()=>{
 clearErrors()
 logError('error','TypeError: falla en https://script.google.com/macros/s/X/exec?q=meu+avó&p=1','https://exemplo.test/assets/index.js?v=2:10:5')
 const [e]=readErrors()
 assert.equal(e.screen,'viewer')
 assert.equal(e.version,APP_VERSION)
 assert.match(e.message,/script\.google\.com\/macros\/s\/X\/exec/)
 assert.doesNotMatch(JSON.stringify(e),/avó|Carta|privada|q=/)
 assert.equal(e.where,'https://exemplo.test/assets/index.js')
})

test('conserva só os últimos 20 e conta unha vez o mesmo erro seguido',()=>{
 clearErrors()
 for(let i=0;i<30;i++)logError('error',`erro ${i}`)
 logError('error','erro 29');logError('error','erro 29')
 const list=readErrors()
 assert.equal(list.length,20)
 assert.equal(list[0].message,'erro 10')
 assert.equal(list.at(-1)!.message,'erro 29')
})

test('recolle window.onerror e unhandledrejection',()=>{
 clearErrors()
 const handlers:Record<string,(e:any)=>void>={}
 startErrorLog({addEventListener:((type:string,fn:any)=>{handlers[type]=fn}) as any})
 handlers.error({message:'Script error.',error:new RangeError('fóra de rango'),filename:'https://exemplo.test/a.js',lineno:3,colno:7})
 handlers.error({message:'',error:null})// unha imaxe que non carga non é un erro do código
 handlers.unhandledrejection({reason:new Error('sen rede')})
 const list=readErrors()
 assert.equal(list.length,2)
 assert.equal(list[0].message,'RangeError: fóra de rango')
 assert.equal(list[0].where,'https://exemplo.test/a.js:3:7')
 assert.equal(list[1].kind,'promesa')
 assert.equal(list[1].message,'Error: sen rede')
})

test('o informe leva versión, navegador, axustes e erros, o máis recente primeiro',()=>{
 clearErrors()
 logError('error','primeiro');logError('promesa','segundo')
 const text=errorReport(ctx,readErrors(),env)
 assert.match(text,new RegExp(`Versión: ${APP_VERSION.replace(/\./g,'\\.')}`))
 assert.match(text,/Android 14/)
 assert.match(text,/360×780 px · escala 3/)
 assert.match(text,/Idioma: gl · tema: dark · historial: non/)
 assert.ok(text.indexOf('segundo')<text.indexOf('primeiro'))
 assert.match(errorReport(ctx,[],env),/Sen erros rexistrados\./)
})

test('un rexistro estragado non rompe nada',()=>{
 memory.set('gdp_error_log','{non é json')
 assert.deepEqual(readErrors(),[])
 logError('error','despois')
 assert.equal(readErrors().length,1)
 assert.equal(cleanText('a'.repeat(500)).length,240)
})
