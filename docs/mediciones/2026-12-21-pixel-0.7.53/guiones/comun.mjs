import {measure} from './lib.mjs';import {sleep} from './cdp.mjs';
export const OUT='/tmp/medir-fluidez/pixel-2026-12-21/';
export const med=a=>{const s=a.filter(x=>x!=null).sort((x,y)=>x-y);return s.length?s[s.length>>1]:null};
const cls=h=>/run\.app$/.test(h)?'servidor':/galiciana\.gal$/.test(h)?'galiciana':/^petoacg\.github\.io$|^127\.0\.0\.1$/.test(h)?'web':/google/.test(h)?'google':'outro';
// Nada de consultas, títulos ni parámetros: sólo clase de servidor, ruta sin números y nombre de la llamada.
const clean=u=>{try{const x=new URL(u);return cls(x.hostname)+x.pathname.replace(/\d{3,}/g,'N').slice(0,90)}catch{return'?'}};
export function net(cdp){const m=new Map(),con=[];
 cdp.on('Network.requestWillBeSent',e=>{let call;try{const j=JSON.parse(e.request.postData);call=j.name==='lote'?'lote:'+j.args[0].map(c=>c.name).join('+'):j.name}catch{}m.set(e.requestId,{u:clean(e.request.url),c:cls(new URL(e.request.url).hostname),call,method:e.request.method,type:e.type,t0:e.timestamp})});
 cdp.on('Network.requestServedFromCache',e=>{const r=m.get(e.requestId);if(r)r.cache='memoria'});
 cdp.on('Network.responseReceived',e=>{const r=m.get(e.requestId);if(!r)return;const s=e.response;Object.assign(r,{status:s.status,mime:s.mimeType,proto:s.protocol,ttfb:Math.round(s.timing?.receiveHeadersEnd??0)});if(s.fromServiceWorker)r.cache='sw';else if(s.fromDiskCache)r.cache='disco'});
 cdp.on('Network.loadingFinished',e=>{const r=m.get(e.requestId);if(r){r.ms=Math.round((e.timestamp-r.t0)*1000);r.bytes=e.encodedDataLength}});
 cdp.on('Network.loadingFailed',e=>{const r=m.get(e.requestId);if(r){r.fail=e.canceled?'cancelada':e.errorText;r.ms=Math.round((e.timestamp-r.t0)*1000)}});
 const scrub=t=>String(t).replace(/https?:\/\/\S+/g,u=>clean(u)).replace(/\d{4,}/g,'N').slice(0,200);
 cdp.on('Runtime.consoleAPICalled',e=>{if(/error|warn/.test(e.type))con.push({nivel:e.type,texto:scrub(e.args.map(a=>a.value??a.description??'').join(' '))})});
 cdp.on('Runtime.exceptionThrown',e=>con.push({nivel:'excepcion',texto:scrub(e.exceptionDetails.exception?.description||e.exceptionDetails.text)}));
 cdp.on('Log.entryAdded',e=>{if(/error|warning/.test(e.entry.level))con.push({nivel:'log-'+e.entry.level,texto:scrub(e.entry.text+' '+(e.entry.url||''))})});
 return {take(){const l=[...m.values()];m.clear();const c=con.splice(0);const g={};for(const r of l){const k=g[r.c]??={n:0,bytes:0,cache:0,fallos:0,lat:[]};k.n++;k.bytes+=r.bytes||0;if(r.cache)k.cache++;if(r.fail&&r.fail!=='cancelada'||r.status>=400)k.fallos++;if(r.ms&&!r.cache)k.lat.push(r.ms)}for(const k of Object.values(g)){k.msMed=med(k.lat);k.msMax=k.lat.length?Math.max(...k.lat):null;delete k.lat}return{resumo:g,peticions:l.map(({t0,...r})=>r),consola:c}}};
}
export const observe=()=>{if(window.__ob)return;const o=window.__ob={lcp:0,cls:0,shifts:[],ev:[],loaf:[],long:[]};
 const w=(type,f,x={})=>{try{new PerformanceObserver(l=>l.getEntries().forEach(f)).observe({type,buffered:true,...x})}catch{}};
 w('largest-contentful-paint',e=>{o.lcp=e.startTime;o.lcpEl=(e.element?.tagName||'')+'.'+(e.element?.className||'').toString().split(' ')[0]});
 w('layout-shift',e=>{if(!e.hadRecentInput)o.cls+=e.value;o.shifts.push({t:Math.round(e.startTime),v:+e.value.toFixed(4),input:e.hadRecentInput,el:e.sources?.slice(0,3).map(s=>(s.node?.nodeName||'')+'.'+(s.node?.className||'').toString().split(' ')[0])})});
 w('event',e=>{if(e.interactionId)o.ev.push({n:e.name,d:e.duration,espera:Math.round(e.processingStart-e.startTime),proc:Math.round(e.processingEnd-e.processingStart)})},{durationThreshold:16});
 w('longtask',e=>o.long.push(Math.round(e.duration)));
 w('long-animation-frame',e=>o.loaf.push({t:Math.round(e.startTime),d:Math.round(e.duration),block:Math.round(e.blockingDuration),s:e.scripts.slice(0,3).map(s=>({inv:s.invokerType,src:(s.sourceURL||'').split('/').pop().split('?')[0]+':'+s.sourceFunctionName,d:Math.round(s.duration)}))}));
 // rAF recorder that measure() reads
 if(!window.__rec){window.__rec={on:false,frames:[],loaf:[]};const tick=t=>{if(window.__rec.on)window.__rec.frames.push(t);requestAnimationFrame(tick)};requestAnimationFrame(tick)}
 navigator.wakeLock?.request('screen').catch(()=>{})};
export const takeOb=()=>{const o=window.__ob;const r={eventos:o.ev.splice(0),loaf:o.loaf.splice(0),longTasks:o.long.splice(0),cls:+o.cls.toFixed(4),shifts:o.shifts.splice(0)};o.cls=0;return r};
export const heap=async cdp=>{const m=Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x=>[x.name,x.value]));return{heapMB:+(m.JSHeapUsedSize/1048576).toFixed(1),heapTotalMB:+(m.JSHeapTotalSize/1048576).toFixed(1),nodos:m.Nodes,listeners:m.JSEventListeners}};
export const enable=async cdp=>{for(const d of['Page','Runtime','Network','Log','Performance'])await cdp.send(d+'.enable')};
export async function step(env,n,label,action,ms=3000){n.take();await env.page.evaluate(takeOb);await action();await sleep(ms);const o=await env.page.evaluate(takeOb),x=n.take();const t=await env.page.evaluate(tactil);return{label,...x,...o,tactil:t,...await heap(env.cdp),inp:o.eventos.length?Math.max(...o.eventos.map(e=>e.d)):null}}
// Desplazamiento con el dedo sintetizado, tres pantallas abajo y arriba, con traza; de la traza sólo quedan las cifras.
export async function scroll(env,label){const v=await env.page.evaluate(()=>({w:innerWidth,h:innerHeight,alto:document.scrollingElement.scrollHeight}));
 const g=d=>env.cdp.send('Input.synthesizeScrollGesture',{x:Math.round(v.w/2),y:Math.round(v.h*(d<0?.7:.3)),yDistance:d*Math.round(v.h*.5),speed:1800,gestureSourceType:'touch',preventFling:false,repeatCount:3,repeatDelayMs:100});
 const y0=await env.page.evaluate(()=>scrollY);let y1;const r=await measure(env,label,async()=>{await g(-1);y1=await env.page.evaluate(()=>scrollY);await g(1)},500);
 return{label,altoPantallas:+(v.alto/v.h).toFixed(1),movido:Math.round(y1-y0),rafMedian:r.rafMedian,rafFrames:r.rafFrames,rafDropped:r.rafDropped,maxFrame:r.maxFrame,p95:r.p95,loafMax:r.loafMax,propio:r.own&&{presentados:r.own.compPresented,perdidos:r.own.compDropped,perdidosSuavidade:r.own.compDroppedSmooth,racha:r.own.freezeFrames,longMax:r.own.longMax,rasterMs:r.own.rasterMs,decodeMs:r.own.decodeMs}}}

// Medidas de móvil (Impeccable audit y emil mobile-native): tamaños táctiles, campos, desborde. Sin textos de la persona.
export const tactil=()=>{const vis=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden'&&!e.closest('[inert]')};
 const b=[...document.querySelectorAll('button,a[href],[role=button],input,select,textarea')].filter(vis).map(e=>{const r=e.getBoundingClientRect(),c=getComputedStyle(e),a=getComputedStyle(e,'::after'),bf=getComputedStyle(e,'::before');return{sel:e.tagName.toLowerCase()+'.'+(e.className||'').toString().trim().split(/\s+/).slice(0,2).join('.'),w:Math.round(r.width),h:Math.round(r.height),fs:parseFloat(c.fontSize),ta:c.touchAction,us:c.userSelect,ext:[a,bf].some(p=>p.content!=='none'&&p.position==='absolute'&&/-/.test(p.inset+p.top+p.left))}});
 const g=(f)=>Object.values(b.filter(f).reduce((o,x)=>{const k=x.sel;(o[k]??={...x,n:0}).n++;return o},{})).slice(0,12);
 return{total:b.length,menos44:g(x=>(x.w<44||x.h<44)),menos24:g(x=>x.w<24||x.h<24),campos16:g(x=>/^(input|textarea|select)/.test(x.sel)&&x.fs<16),seleccionables:b.filter(x=>x.sel.startsWith('button')&&x.us!=='none').length,desborde:document.documentElement.scrollWidth>innerWidth,theme:document.querySelector('meta[name=theme-color]')?.content,nodos:document.querySelectorAll('*').length}};
