import {chromium} from '../probas/node_modules/playwright/index.mjs'
import {simulate,paxinaJpeg} from '../probas/galiciana.mjs'
import {serve} from '../probas/servidor.mjs'
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']})
const site=await serve(process.argv[2]||process.cwd()+'/')
try{for(let n=0;n<Number(process.argv[3]||4);n++){
const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'})
let log=[]
await simulate(p.context(),log,()=>400)
await p.route('**/imagen_id.do?*',async r=>{log.push('full:'+new URL(r.request().url()).searchParams.get('idImagen'));await new Promise(ok=>setTimeout(ok,350));await r.fulfill({contentType:'image/jpeg',body:Buffer.from(paxinaJpeg,'base64')})})
await p.route('**/object-miniature.do?*',async r=>{await new Promise(ok=>setTimeout(ok,120));await r.fulfill({contentType:'image/jpeg',body:Buffer.from(paxinaJpeg,'base64')})})
await p.goto(site.url+'?captura',{waitUntil:'domcontentloaded'})
await p.locator('input:visible').first().fill('canteiro')
const result=await p.evaluate(async()=>{
const $=s=>document.querySelector(s),sleep=ms=>new Promise(r=>setTimeout(r,ms)),frame=()=>new Promise(r=>requestAnimationFrame(r)),data={},now=()=>performance.now()
async function measure(label,button,ready,feedback){
 const start=now();$(button).click()
 let f
 while(!ready()){
 if(!f&&feedback&&$(feedback))f=Math.round(now()-start)
 if(now()-start>7000)throw Error(label+' '+document.body.innerText.slice(-160))
 await frame()
 }
 await frame();data[label]=Math.round(now()-start);if(f)data[label+'Feedback']=f
}
const img=i=>()=>$('.facsimile img.ready')?.src.includes('700'+i)
await measure('results','.home-search-go',()=>$('.hit'),'.m3-linear-progress')
await measure('open','.hit',img(2),'.native-viewer')
await sleep(180)
await measure('fast','[aria-label="Seguinte"]',img(3))
await sleep(1600)
await measure('pause','[aria-label="Seguinte"]',img(4))
await sleep(300)
await measure('back','[aria-label="Anterior"]',img(3))
return data
})
console.log(JSON.stringify({n,result,images:log.filter(x=>x.startsWith('full:'))}))
await p.context().close()
}}finally{await b.close();await site.close()}
