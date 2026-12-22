// ¿Las marcas siguen pegadas a la página mientras se acerca? Galiciana real; además, pasar página en un documento grande.
const W=process.env.W54,V=process.env.V||'live'; const {chromium}=await import(W+'/probas/node_modules/playwright/index.mjs');
const {serve}=await import(W+'/probas/servidor.mjs'); const site=V==='live'?null:await serve(V); const U=site?site.url:'https://petoacg.github.io/galicianadepeto-web/';
const b=await chromium.launch({channel:'chrome',headless:false});const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2.625,isMobile:true,hasTouch:true,locale:'gl-ES',serviceWorkers:'block'});
const p=await c.newPage();p.setDefaultTimeout(25000);const cdp=await c.newCDPSession(p);const errs=[];p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')errs.push(m.text().slice(0,160))});p.on('pageerror',e=>errs.push('pageerror '+e.message));
await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
await p.goto(U+'#screen=search&preset='+encodeURIComponent(JSON.stringify({query:'mestre canteiro',fullText:true})));await p.locator('.thumb-button').first().tap();await p.locator('.ocr-overlay rect').first().waitFor();await p.waitForTimeout(2500);
for(let k=1;k<=2;k++){await p.evaluate(()=>{window.__m=[];const t0=performance.now();const f=()=>{const i=document.querySelector('.facsimile img.ready'),s=document.querySelector('.ocr-overlay');if(i&&s){const a=i.getBoundingClientRect(),q=s.getBoundingClientRect();window.__m.push([a.width,q.left-a.left,q.top-a.top,q.right-a.right,q.bottom-a.bottom])}if(performance.now()-t0<1500)requestAnimationFrame(f)};f()});
 await p.getByRole('button',{name:'Seguinte coincidencia'}).tap();await p.waitForTimeout(2000);
 console.log(V,'coincidencia',k,JSON.stringify(await p.evaluate(()=>{const m=window.__m,w=m.map(x=>x[0]);return{muestras:m.length,ancho_min:Math.round(Math.min(...w)),ancho_max:Math.round(Math.max(...w)),anchos_distintos:new Set(w.map(Math.round)).size,separacion_max_px:+Math.max(...m.flatMap(x=>x.slice(1).map(Math.abs))).toFixed(2)}})))}
console.log(V,'consola',JSON.stringify([...new Set(errs)]));await b.close();await site?.close();
