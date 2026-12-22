// Recorrido por la web publicada con un móvil emulado y Galiciana real.
const W=process.env.W54; const {chromium}=await import(W+'/probas/node_modules/playwright/index.mjs');
import {mkdtempSync} from 'node:fs'; import {tmpdir} from 'node:os'; import {join} from 'node:path';
const OUT=process.env.OUT, URL0='https://petoacg.github.io/galicianadepeto-web/';
const ctx=await chromium.launchPersistentContext(mkdtempSync(join(tmpdir(),'gdp-vivo-')),{channel:'chrome',headless:false,viewport:{width:390,height:844},deviceScaleFactor:2.625,isMobile:true,hasTouch:true,locale:'gl-ES',serviceWorkers:'allow',userAgent:'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Mobile Safari/537.36'});
await ctx.addInitScript(()=>{const o=matchMedia.bind(window);window.matchMedia=q=>/display-mode:\s*standalone/.test(q)?o('all'):o(q);});
const page=ctx.pages()[0]||await ctx.newPage();
const errs=[],reqs=[];const log=(...a)=>console.log(new Date().toISOString().slice(14,19),...a);
page.on('console',m=>{if(['error','warning'].includes(m.type()))errs.push(m.type()+': '+m.text().slice(0,250)+' @'+(m.location().url||'').slice(0,140))});
page.on('pageerror',e=>errs.push('pageerror: '+e.message));
const cdp=await ctx.newCDPSession(page);await cdp.send('Network.enable');const byId={};
cdp.on('Network.requestWillBeSent',e=>{let n='';try{const b=JSON.parse(e.request.postData||'');n=b.name==='lote'?'lote['+b.args[0].map(c=>c.name)+']':b.name||''}catch{}byId[e.requestId]={t:Date.now(),url:e.request.url,n,m:e.request.method};reqs.push(byId[e.requestId])});
cdp.on('Network.responseReceived',e=>{const r=byId[e.requestId];if(r){r.status=e.response.status;r.disk=e.response.fromDiskCache;r.sw=e.response.fromServiceWorker}});
cdp.on('Network.loadingFinished',e=>{const r=byId[e.requestId];if(r)r.kb=Math.round(e.encodedDataLength/1024)});
cdp.on('Network.loadingFailed',e=>{const r=byId[e.requestId];if(r)r.fail=e.errorText+(e.canceled?' (cancelada)':'')});
await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
const recos=()=>reqs.filter(r=>/leerRecomendaciones/.test(r.n)).length;
const shot=n=>page.screenshot({path:`${OUT}/${n}.png`}).catch(()=>{});
const step=async(n,f)=>{try{await f()}catch(e){log('FALLO',n,e.message.split('\n').slice(0,3).join(' | '));await shot('fallo-'+n)}};
const ready=()=>page.locator('.facsimile img.ready').first().waitFor({timeout:40000});
await step('inicio',async()=>{await page.goto(URL0);await page.locator('.native-home').waitFor();await page.waitForTimeout(5000);await shot('1-inicio');log('recomendaciones tras abrir',recos());
 log('SW',JSON.stringify(await page.evaluate(async()=>{const r=await navigator.serviceWorker.ready;return{activo:r.active?.state,espera:!!r.waiting,caches:await caches.keys(),version:document.documentElement.outerHTML.match(/0\.7\.\d+/)?.[0]}})))});
for(let i=1;i<3;i++)await step('volta'+i,async()=>{await page.getByRole('button',{name:'Axustes'}).first().tap();await page.locator('.native-home').waitFor({state:'detached'});await page.waitForTimeout(900);
 if(i===1){const t=await page.locator('#main').innerText();log('Axustes versión',t.match(/0\.7\.\d+/)?.[0]);await shot('2-axustes')}
 await page.goBack();await page.locator('.native-home').waitFor();await page.waitForTimeout(2500);log('recomendaciones tras volver',i,recos())});
let cover;await step('explorar',async()=>{await page.locator('.bottom-nav').getByRole('button',{name:/Explorar/}).tap();await page.locator('.explore-masthead img').waitFor({timeout:40000});await page.waitForTimeout(3000);cover=await page.locator('.explore-masthead img').getAttribute('src');
 log('portada',cover.slice(0,160),JSON.stringify(reqs.filter(r=>r.url===cover)));await shot('3-explorar')});
await step('buscar',async()=>{await page.goto(URL0+'#screen=search&preset='+encodeURIComponent(JSON.stringify({query:'mestre canteiro',fullText:true})));await page.locator('.thumb-button').first().waitFor({timeout:40000});await page.waitForTimeout(1500);await shot('4-resultados');await page.locator('.thumb-button').first().tap();await ready();await page.waitForTimeout(3500);await shot('5-visor');log('visor',await page.evaluate(()=>{const i=document.querySelector('.facsimile img.ready');return i.naturalWidth+'x'+i.naturalHeight+' '+location.hash.slice(0,120)}),'marcas',await page.locator('.ocr-overlay rect').count())});
await step('coincidencia',async()=>{await page.evaluate(()=>{window.__m=[];const f=()=>{const i=document.querySelector('.facsimile img.ready'),r=document.querySelector('.ocr-overlay rect'),s=document.querySelector('.ocr-overlay');if(i&&s){const a=i.getBoundingClientRect(),b=(r||s).getBoundingClientRect();window.__m.push([a.width,(b.x-a.x)/a.width,(b.y-a.y)/a.height])}if(window.__m.length<150)requestAnimationFrame(f)};f()});
 await page.getByRole('button',{name:'Seguinte coincidencia'}).tap();await page.waitForTimeout(2500);const m=await page.evaluate(()=>window.__m);const w=m.map(x=>x[0]),d=k=>Math.max(...m.map(x=>x[k]))-Math.min(...m.map(x=>x[k]));
 log('coincidencia: ancho página',Math.min(...w).toFixed(0),'→',Math.max(...w).toFixed(0),'desvío marca (px de página)',(d(1)*Math.max(...w)).toFixed(2),(d(2)*Math.max(...w)*1.35).toFixed(2),'muestras',m.length);await shot('6-coincidencia')});
await step('pasar',async()=>{for(let i=1;i<=6;i++){const b=page.getByRole('button',{name:'Seguinte',exact:true});if(!await b.count()||!await b.isEnabled()){log('sin Seguinte en',i);break}
 const ev=[];cdp.removeAllListeners('Tracing.dataCollected');cdp.on('Tracing.dataCollected',d=>ev.push(...d.value));await cdp.send('Tracing.start',{categories:'devtools.timeline,disabled-by-default-devtools.timeline.frame,cc,viz,benchmark',transferMode:'ReportEvents'});
 await page.evaluate(()=>{window.__f=[];window.__on=1;window.__src=document.querySelector('.facsimile img.ready')?.src;const t=x=>{__f.push(x);if(window.__on)requestAnimationFrame(t)};requestAnimationFrame(t)});
 await b.tap();await page.waitForTimeout(1200);const f=await page.evaluate(()=>{window.__on=0;return window.__f});const done=new Promise(r=>cdp.once('Tracing.tracingComplete',r));await cdp.send('Tracing.end');await done;
 const iv=f.slice(1).map((x,j)=>x-f[j]);const pr=ev.filter(e=>e.name==='PipelineReporter'&&e.ph==='b').map(e=>({ts:e.ts,s:(e.args?.frame_reporter||e.args?.chrome_frame_reporter||{}).state})).sort((a,b)=>a.ts-b.ts);let c=0,run=0,drop=0;for(const p of pr){if(p.s==='STATE_DROPPED'){drop++;c++;run=Math.max(run,c)}else if(/PRESENTED/.test(p.s||''))c=0}
 const dec=ev.filter(e=>/^Decode( LazyPixelRef| Image)?$|ImageDecodeTask|Decode LazyPixelRef/.test(e.name)&&e.ph==='X').map(e=>Math.round(e.dur/1000)).filter(x=>x>4);
 await ready();await page.waitForTimeout(3000);const s=await page.evaluate(()=>{const i=document.querySelector('.facsimile img.ready');return{nova:i.src!==window.__src,tam:i.naturalWidth+'x'+i.naturalHeight}});
 log('Seguinte',i,JSON.stringify({peor_raf:Math.round(Math.max(...iv)),raf_perdidos:iv.reduce((n,d)=>n+Math.max(0,Math.round(d/16.67)-1),0),comp_perdidos:drop,racha:run,descodificar:dec,...s}))}await shot('7-tras-pasar')});
await step('volver-explorar',async()=>{const antes=reqs.filter(r=>r.url===cover).length;await page.getByRole('button',{name:'Volver'}).first().tap();await page.waitForTimeout(1200);await page.locator('.bottom-nav').getByRole('button',{name:/Explorar/}).tap();await page.locator('.explore-masthead img').waitFor({timeout:30000});await page.waitForTimeout(3000);const c2=await page.locator('.explore-masthead img').getAttribute('src');
 log('Explorar otra vez: misma portada',c2===cover,'peticiones antes/después',antes,reqs.filter(r=>r.url===cover).length,JSON.stringify(reqs.filter(r=>r.url===cover)));await shot('8-explorar-volta')});
log('recomendaciones en total',recos());
log('peticiones con fallo',JSON.stringify(reqs.filter(r=>r.fail||r.status>=400).map(r=>[r.status,r.fail,r.n,r.url.slice(0,120)])));
log('imágenes grandes',JSON.stringify(reqs.filter(r=>r.kb>500).map(r=>[r.kb,r.url.slice(-70)])));
log('consola',errs.length,JSON.stringify(errs,null,1));
await ctx.close();
