import {chromium} from '../probas/node_modules/playwright/index.mjs'
import {simulate,paxinaJpeg} from '../probas/galiciana.mjs'
import {serve} from '../probas/servidor.mjs'
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']})
const site=await serve(process.cwd()+'/')
try{
for(const width of [390,320]){
const p=await b.newPage({viewport:{width,height:width===320?640:844},hasTouch:true,isMobile:true,serviceWorkers:'block'})
let ids=[]
await simulate(p.context(),[],()=>400,{resultados:()=>'<html><body><div class="navegacion_resultados">1 al 1 de 1</div><div class="nav_registros"><div class="nav_registro"><span class="titulo">Proba</span>'+Array.from({length:40},(_,i)=>'<div class="unidad_textual"><a href="grupo.do?path=900001&amp;posicion='+(i+1)+'&amp;idImagen='+(7001+i)+'">Páxina '+(i+1)+'</a><ul class="texto_ocurrencias"><li>O primeiro canteiro</li></ul></div>').join('')+'</div></div></body></html>'})
await p.route('**/object-miniature.do?*',async r=>{ids.push(new URL(r.request().url()).searchParams.get('id'));await new Promise(ok=>setTimeout(ok,200));await r.fulfill({contentType:'image/jpeg',body:Buffer.from(paxinaJpeg,'base64')})})
await p.goto(site.url+'?captura')
if(width===320)await p.addStyleTag({content:'html{font-size:115%!important}'})
await p.locator('input:visible').first().fill('canteiro')
for(const [n,sel] of [[3,'.hit img']]){
ids=[]
const timings=await p.evaluate(async([n,s])=>{
const t=performance.now(),frame=()=>new Promise(r=>requestAnimationFrame(r)),imgs=()=>[...document.querySelectorAll(s)]
document.querySelector('.home-search-go').click()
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
