import {chromium} from '../probas/node_modules/playwright/index.mjs'
import {simulate,paxinaJpeg} from '../probas/galiciana.mjs'
import {serve} from '../probas/servidor.mjs'
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']})
const site=await serve(process.cwd()+'/')
try{
for(const width of [390,320]){
const p=await b.newPage({viewport:{width,height:width===320?640:844},hasTouch:true,isMobile:true,serviceWorkers:'block'})
let ids=[]
await simulate(p.context(),[])
await p.route('**/object-miniature.do?*',async r=>{ids.push(new URL(r.request().url()).searchParams.get('id'));await new Promise(ok=>setTimeout(ok,200));await r.fulfill({contentType:'image/jpeg',body:Buffer.from(paxinaJpeg,'base64')})})
await p.goto(site.url+'?captura')
if(width===320)await p.addStyleTag({content:'html{font-size:115%!important}'})
await p.evaluate(()=>new Promise(resolve=>{
const fav=Array.from({length:40},(_,i)=>({title:'Diario '+i,pos:1,imageId:String(50000+i),path:String(5000+i),at:Date.now()-i}))
const prefs={fav_json:fav,fav_folders:fav.map(x=>x.title),fav_folder_map:Object.fromEntries(fav.map(x=>[x.path+'|1',[x.title]]))}
const o=indexedDB.open('galiciana-de-peto',1);o.onsuccess=()=>{const t=o.result.transaction('state','readwrite');t.objectStore('state').put(Object.fromEntries(Object.entries(prefs).map(([k,v])=>[k,{type:'STRING',values:[JSON.stringify(v)]}])),'preferences');t.oncomplete=()=>{o.result.close();resolve()}}
}))
await p.reload()
for(const [n,sel] of [[1,'.explore-shelf-item img'],[2,'.archive-shelf-cover img']]){
ids=[]
const timings=await p.evaluate(async([n,s])=>{
const t=performance.now(),frame=()=>new Promise(r=>requestAnimationFrame(r)),imgs=()=>[...document.querySelectorAll(s)]
document.querySelectorAll('nav button')[n].click()
while(!imgs().length&&performance.now()-t<6000)await frame()
const mounted=Math.round(performance.now()-t)
while(!imgs().some(x=>x.naturalWidth)&&performance.now()-t<7000)await frame()
const first=Math.round(performance.now()-t)
await new Promise(r=>setTimeout(r,850))
return {mounted,first,total:imgs().length,visible:imgs().filter(x=>{const r=x.getBoundingClientRect();return r.width&&r.x<innerWidth&&r.y<innerHeight-80&&r.right>0&&r.bottom>0}).length,loaded:imgs().filter(x=>x.naturalWidth).length}
},[n,sel])
console.log(width,sel,JSON.stringify(timings),new Set(ids).size)
await p.screenshot({path:'./revision179/menu179-'+width+'-'+n+'.png'})
}
await p.context().close()
}
}finally{await b.close();await site.close()}
