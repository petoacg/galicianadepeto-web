// Medición de fluidez de la PWA (21 dic 2026). Usa el Playwright y el simulador de Galiciana de probas/.
// GDP_WEB: clon de galicianadepeto-web (por defecto, el de la nube). GDP_CHROME=1: Chrome del sistema con ventana (Mac).
const WEB = process.env.GDP_WEB || '/home/user/galicianadepeto-web';
const {chromium} = await import(WEB + '/probas/node_modules/playwright/index.mjs');
const {serve} = await import(WEB + '/probas/servidor.mjs');
const {obra, simulate} = await import(WEB + '/probas/galiciana.mjs');
export {obra};
export const recos = {publicado: 1, items: [2,3,4].map(p=>({path: obra.path, position: p, imageId: String(7000+p), title: obra.title, note: 'Nota inventada '+p}))};
const CATS = ['devtools.timeline','disabled-by-default-devtools.timeline','disabled-by-default-devtools.timeline.frame','blink.animations','cc','viz','benchmark','rail'].join(',');
export async function setup({root=WEB+'/', cpu=+(process.env.GDP_CPU||4), theme='light', reduce=false}={}) {
  const site = await serve(root);
  const browser = await chromium.launch(process.env.GDP_CHROME ? {channel:'chrome', headless:false} : {executablePath:'/opt/pw-browsers/chromium', headless:true});
  const context = await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,locale:'gl-ES',serviceWorkers:'block',colorScheme:theme,reducedMotion:reduce?'reduce':'no-preference'});
  await context.addInitScript(()=>{const o=matchMedia.bind(window);window.matchMedia=q=>/display-mode:\s*standalone/.test(q)?o('all'):o(q);
    // Recorder: rAF intervals + long animation frames, started/stopped by the harness.
    window.__rec={on:false,frames:[],loaf:[]};
    const tick=t=>{if(window.__rec.on)window.__rec.frames.push(t);requestAnimationFrame(tick)};requestAnimationFrame(tick);
    try{new PerformanceObserver(l=>{if(!window.__rec.on)return;for(const e of l.getEntries())window.__rec.loaf.push({start:e.startTime,dur:e.duration,block:e.blockingDuration,render:e.renderStart?e.startTime+e.duration-e.renderStart:0,style:e.styleAndLayoutStart?e.startTime+e.duration-e.styleAndLayoutStart:0,scripts:e.scripts.map(s=>({inv:s.invoker,src:(s.sourceURL||'').split('/').pop()+':'+(s.sourceFunctionName||''),dur:Math.round(s.duration),layout:Math.round(s.forcedStyleAndLayoutDuration)}))})}).observe({type:'long-animation-frame',buffered:false})}catch{}
  });
  await simulate(context, [], () => 0, {recos});
  const jpg=(await import('node:fs')).readFileSync(new URL(process.env.GDP_JPG||'./paxina.jpg', import.meta.url));
  await context.route(u=>/\/image$|\/media$|imagen_id\.do/.test(u.pathname)&&u.hostname!=='127.0.0.1'&&!/8001/.test(u.search),async r=>{if(globalThis.IMG_DELAY)await new Promise(d=>setTimeout(d,globalThis.IMG_DELAY));return r.fulfill({contentType:'image/jpeg',body:jpg,headers:{'access-control-allow-origin':'*'}}).catch(()=>{})});
  // NOBLUR=1: the modal veils without backdrop-filter, to compare.
  if (process.env.NOBLUR) await context.addInitScript(()=>addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent='*{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}';document.head.append(s)}));
  const page = await context.newPage();
  page.on('pageerror', e=>console.log('ERR', e.message));
  const cdp = await context.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:cpu});
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:1.6*1024*1024/8,uploadThroughput:750*1024/8});
  return {site, browser, context, page, cdp, async close(){await browser.close();await site.close()}};
}
/** Runs action, records `ms` of frames. Returns stats + trace analysis. */
export async function measure(env, label, action, ms=900, {trace=true}={}) {
  const {page, cdp} = env;
  let events=[];
  if (trace) {
    cdp.removeAllListeners('Tracing.dataCollected');
    cdp.on('Tracing.dataCollected', d=>events.push(...d.value));
    await cdp.send('Tracing.start',{categories:CATS,transferMode:'ReportEvents'});
  }
  await page.evaluate(()=>{window.__rec.on=true;window.__rec.frames=[];window.__rec.loaf=[];window.__rec.t0=performance.now()});
  let rec;
  try { await action(); await page.waitForTimeout(ms); }
  finally {
    rec = await page.evaluate(()=>{window.__rec.on=false;return window.__rec});
    if (trace) { const done=new Promise(r=>cdp.once('Tracing.tracingComplete',r)); await cdp.send('Tracing.end'); await done; }
  }
  const iv=[]; for(let i=1;i<rec.frames.length;i++) iv.push(rec.frames[i]-rec.frames[i-1]);
  const sorted=[...iv].sort((a,b)=>a-b);
  const dropped=iv.reduce((n,d)=>n+Math.max(0,Math.round(d/16.67)-1),0);
  const res={label, rafFrames:iv.length, rafDropped:dropped, maxFrame:Math.round(sorted.at(-1)||0), p95:Math.round(sorted[Math.floor(sorted.length*.95)]||0),
    loafCount:rec.loaf.length, loafMax:Math.round(Math.max(0,...rec.loaf.map(l=>l.dur))), loafTotal:Math.round(rec.loaf.reduce((s,l)=>s+l.dur,0)),
    topScripts:rec.loaf.flatMap(l=>l.scripts).sort((a,b)=>b.dur-a.dur).slice(0,4)};
  if (trace) Object.assign(res, analyse(events));
  return res;
}
function analyse(ev){
  // Compositor frames: PipelineReporter top-level slices carry state.
  let presented=0, droppedC=0, smooth=0, dfm=0;
  const fails=new Set(), nodeOf={};
  for(const e of ev){
    const fr=e.name==='PipelineReporter'&&e.ph==='b'&&(e.args?.frame_reporter||e.args?.chrome_frame_reporter);
    if(fr){const s=fr.state;if(s==='STATE_PRESENTED_ALL'||s==='STATE_PRESENTED_PARTIAL')presented++;else if(s==='STATE_DROPPED'){droppedC++;if(fr.affects_smoothness)smooth++;}}
    if(e.name==='DroppedFrame')dfm++;
    if(e.name==='Animation'&&e.ph==='b')nodeOf[e.id2?.local||e.id]=(e.args?.data?.nodeName||'')+'('+(e.args?.data?.displayName||'')+')';
    if(e.name==='Animation' && e.args?.data?.compositeFailed) fails.add((nodeOf[e.id2?.local||e.id]||'?')+'='+e.args.data.compositeFailed);
    if(false) fails.add((e.args.data.displayName||e.args.data.name||'')+'#'+(e.args.data.nodeName||'')+':'+e.args.data.compositeFailed+':'+JSON.stringify(e.args.data.unsupportedProperties||[]));
  }
  // Main-thread long tasks (RunTask > 50ms) on renderer main.
  const main=ev.filter(e=>e.name==='RunTask'&&e.ph==='X'&&e.dur>50000);
  const layout=ev.filter(e=>e.name==='Layout'&&e.ph==='X').reduce((s,e)=>s+e.dur,0)/1000;
  const style=ev.filter(e=>e.name==='UpdateLayoutTree'&&e.ph==='X').reduce((s,e)=>s+e.dur,0)/1000;
  const paint=ev.filter(e=>(e.name==='Paint'||e.name==='PaintImage')&&e.ph==='X').reduce((s,e)=>s+e.dur,0)/1000;
  const raster=ev.filter(e=>/RasterTask|RasterizerTask/.test(e.name)&&e.ph==='X').reduce((s,e)=>s+e.dur,0)/1000;
  const decode=ev.filter(e=>/Decode/.test(e.name)&&e.ph==='X').reduce((s,e)=>s+e.dur,0)/1000;
  // Animation windows: async Animation events (b/e by id). Only the ones that move something big.
  const open={}, wins=[];
  for(const e of ev){ if(e.name!=='Animation')continue; const id=e.id2?.local||e.id;
    if(e.ph==='b'){open[id]={ts:e.ts,node:e.args?.data?.nodeName||'',prop:e.args?.data?.displayName||''};}
    else if(e.ph==='e'&&open[id]){wins.push({...open[id],end:e.ts});delete open[id];} }
  for(const id in open) wins.push({...open[id],end:Infinity});
  // The screen that leaves moves only until the next one is built, so a short run of MAIN or of the viewer's bars counts too (22 dec).
  const big=wins.filter(w=>/MAIN|page-copy|viewer-(?:top|bottom)|cover-flight|facsimile|m3-sheet|menu|dialog|turn-layer|bottom-nav|toast|snackbar|note/i.test(w.node)&&w.end-w.ts>(/MAIN|viewer-(?:top|bottom)/.test(w.node)?16000:60000));
  const frames=ev.filter(e=>e.name==='PipelineReporter'&&e.ph==='b').map(e=>({ts:e.ts,state:(e.args?.frame_reporter||{}).state})).sort((a,b)=>a.ts-b.ts);
  // Desde el dedo: el primer «pointerdown». Antes contaba desde cualquier evento anterior y sumaba esperas que no eran de la app
  // (el vuelo de portada daba 122 ms cuando eran 52). Sin toque (teclado, Atrás), desde el primer evento, como antes.
  const first=l=>l.map(e=>e.ts).sort((a,b)=>a-b)[0];
  const firstInput=first(ev.filter(e=>e.name==='EventDispatch'&&e.args?.data?.type==='pointerdown'))??first(ev.filter(e=>/EventDispatch|InputLatency|LatencyInfo.Flow/.test(e.name)));
  let inAnimDropped=0, run=0, worstRun=0;
  for(const f of frames){const inside=big.some(w=>f.ts>=w.ts&&f.ts<=w.end);if(!inside)continue;
    if(f.state==='STATE_DROPPED'){inAnimDropped++;run++;worstRun=Math.max(worstRun,run)}else if(/PRESENTED/.test(f.state))run=0;}
  const draws=ev.filter(e=>e.name==='DirectRenderer::DrawFrame'&&e.ph==='X').map(e=>e.dur/1000).sort((a,b)=>a-b);
  // Longest stretch with frames expected but none shown, from the touch on: what the eye reads as a freeze.
  let freeze=0,cur=0;for(const f of frames){if(firstInput&&f.ts<firstInput)continue;if(f.state==='STATE_DROPPED'){cur++;freeze=Math.max(freeze,cur)}else if(/PRESENTED/.test(f.state))cur=0}
  const animStart=big.length?Math.min(...big.map(w=>w.ts)):undefined;
  const animated=[...new Set(big.map(w=>w.node.replace(/ class='([^' ]*)[^']*'/,'.$1')+'('+w.prop+')'))].join(' ');
  return {freezeFrames:freeze, drawMedian: draws.length?+draws[draws.length>>1].toFixed(1):null, animated, inAnimDropped, worstDropRun:worstRun, startDelay: animStart&&firstInput?Math.round((animStart-firstInput)/1000):null,
    compPresented:presented, compDropped:droppedC, compDroppedSmooth:smooth, devtoolsDropped:dfm, longTasks:main.length, longMax:Math.round(Math.max(0,...main.map(e=>e.dur/1000))), layoutMs:Math.round(layout), styleMs:Math.round(style), paintMs:Math.round(paint), rasterMs:Math.round(raster), decodeMs:Math.round(decode), compositeFailed:[...fails]};
}
