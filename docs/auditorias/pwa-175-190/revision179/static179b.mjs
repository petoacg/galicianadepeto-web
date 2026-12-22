import {chromium} from '../probas/node_modules/playwright/index.mjs'
import {serve} from '../probas/servidor.mjs'
import {obra,simulate} from './sim179.mjs'
const publicada = {publicado: 1, items: [{path: obra.path, position: 2, imageId: '12526514', title: obra.title, note: 'Mirade o que fai o canteiro.',
  zones: [{x:.335930,y:.510166,w:.162320,h:.139355, ax: .25, ay: .22, text: 'Aquí, o mestre canteiro.'}, {x: .5, y: .7, w: .3, h: .1, ax: .6, ay: .75, text: 'E aquí, a ponte.'}]}]};
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']})
const site=await serve(process.cwd()+'/')
try{for(const wait of [0,1500,0,1500]){
 const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block',reducedMotion:'reduce'})
 const log=[];await simulate(ctx,log,()=>0,{recos:publicada})
 const p=await ctx.newPage();
 await p.addInitScript(()=>{Object.defineProperty(navigator,'connection',{value:{effectiveType:'4g',saveData:false}})})
 await p.route('**/imagen_id.do?*',async r=>{await new Promise(ok=>setTimeout(ok,350));await r.fallback()})
 p.setDefaultTimeout(35000)
 await p.goto(site.url+'?captura',{waitUntil:'commit'})
 console.log(wait,JSON.stringify(await p.evaluate(async wait=>{
 const frame=()=>new Promise(r=>requestAnimationFrame(r)),now=()=>performance.now()
 let img
 while(!(img=document.querySelector('.house-rec img[src*="reco-"]'))||!img.naturalWidth)await frame()
 const home=now()
 if(wait)await new Promise(r=>setTimeout(r,wait))
 const t=now();document.querySelector('.house-rec').click()
 while(!document.querySelector('.facsimile img.ready[src*="12526514"]')&&now()-t<7000)await frame()
 await frame()
 return {delay:Math.round(t-home),total:Math.round(now()-t),requests:performance.getEntriesByType('resource').filter(e=>e.name.includes('imagen_id')).map(e=>[e.name.split('?')[1],Math.round(e.startTime-t)])}
 },wait)))
 await ctx.close()
}}finally{await b.close();await site.close()}
