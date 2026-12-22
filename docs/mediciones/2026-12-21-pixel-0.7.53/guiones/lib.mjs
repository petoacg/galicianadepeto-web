// Medición de fluidez de la PWA (21 dic 2026). Usa el Playwright y el simulador de Galiciana de probas/.
// GDP_WEB: clon de galicianadepeto-web (por defecto, el de la nube). GDP_CHROME=1: Chrome del sistema con ventana (Mac).
const WEB = process.env.GDP_WEB || '/home/user/galicianadepeto-web';
import {connect,pageOf,routing,adb,http,sleep} from './cdp.mjs';
const {serve} = await import(WEB + '/probas/servidor.mjs');
const {obra, simulate} = await import(WEB + '/probas/galiciana.mjs');
export {obra};
export const recos = {publicado: 1, items: [2,3,4].map(p=>({path: obra.path, position: p, imageId: String(7000+p), title: obra.title, note: 'Nota inventada '+p}))};
const CATS = ['devtools.timeline','disabled-by-default-devtools.timeline','disabled-by-default-devtools.timeline.frame','blink.animations','cc','viz','benchmark','rail'].join(',');

const initFn=()=>{const o=matchMedia.bind(window);window.matchMedia=q=>/display-mode:\s*standalone/.test(q)?o('all'):o(q);
    // Recorder: rAF intervals + long animation frames, started/stopped by the harness.
    window.__rec={on:false,frames:[],loaf:[]};
    const tick=t=>{if(window.__rec.on)window.__rec.frames.push(t);requestAnimationFrame(tick)};requestAnimationFrame(tick);
    try{new PerformanceObserver(l=>{if(!window.__rec.on)return;for(const e of l.getEntries())window.__rec.loaf.push({start:e.startTime,dur:e.duration,block:e.blockingDuration,render:e.renderStart?e.startTime+e.duration-e.renderStart:0,style:e.styleAndLayoutStart?e.startTime+e.duration-e.styleAndLayoutStart:0,scripts:e.scripts.map(s=>({inv:s.invoker,src:(s.sourceURL||'').split('/').pop()+':'+(s.sourceFunctionName||''),dur:Math.round(s.duration),layout:Math.round(s.forcedStyleAndLayoutDuration)}))})}).observe({type:'long-animation-frame',buffered:false})}catch{}
  };
const jpg=(await import('node:fs')).readFileSync(new URL('./paxina.jpg', import.meta.url));
let S;
async function start(root){
  const site=await serve(root);const port=new URL(site.url).port;
  adb('reverse','tcp:'+port,'tcp:'+port);
  const mark='http://127.0.0.1:'+port+'/marca-'+process.pid;
  adb('shell','-n',`am start -a android.intent.action.VIEW -d ${mark} --ez create_new_tab true ${process.env.PKG||'com.android.chrome'}`);
  let t;for(let i=0;i<40&&!t;i++){await sleep(250);t=(await http('/json/list')).find?.(x=>x.url===mark)}
  if(!t){try{adb('reverse','--remove','tcp:'+port)}catch{};throw Error('sin pestaña propia')}
  const cdp=await connect(t.id),page=pageOf(cdp);
  S={site,port,id:t.id,cdp,page,origin:'http://127.0.0.1:'+port};
  await cdp.send('Page.enable');await cdp.send('Runtime.enable');
  cdp.on('Runtime.exceptionThrown',e=>console.log('ERR',e.exceptionDetails.exception?.description?.split('\n')[0]||e.exceptionDetails.text));
  const add=f=>cdp.send('Page.addScriptToEvaluateOnNewDocument',{source:'('+f+')()'});
  await add(initFn);
  await add(()=>{Object.defineProperty(navigator,'language',{get:()=>'gl-ES'});Object.defineProperty(navigator,'languages',{get:()=>['gl-ES','gl']});
    if(navigator.serviceWorker)navigator.serviceWorker.register=()=>new Promise(()=>{});
    addEventListener('load',()=>navigator.wakeLock?.request('screen').then(l=>{window.__wl='ok'},e=>{window.__wl=String(e)}))});
  if(process.env.NOBLUR)await add(()=>addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent='*{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}';document.head.append(s)}));
  await cdp.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value:process.env.THEME||'light'}]});
  const context=await routing(cdp);
  await simulate(context,[],()=>0,{recos});
  await context.route(u=>/\/image$|\/media$|imagen_id\.do/.test(u.pathname)&&!/8001/.test(u.search),async r=>{if(globalThis.IMG_DELAY)await new Promise(d=>setTimeout(d,globalThis.IMG_DELAY));return r.fulfill({contentType:'image/jpeg',body:jpg,headers:{'access-control-allow-origin':'*'}}).catch(()=>{})});
}
export async function setup({root=WEB+'/'}={}) {
  if(!S)await start(root);
  await http('/json/activate/'+S.id);
  await S.cdp.send('Storage.clearDataForOrigin',{origin:S.origin,storageTypes:'all'});
  return {...S,async close(){await S.page.goto('about:blank').catch(()=>{})}};
}
export async function finish(){ if(!S)return;
  await S.cdp.send('Storage.clearDataForOrigin',{origin:S.origin,storageTypes:'all'}).catch(()=>{});
  await http('/json/close/'+S.id).catch(()=>{});S.cdp.close();
  try{adb('reverse','--remove','tcp:'+S.port)}catch{}
  await S.site.close();
}
export const info=()=>S;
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
  const base=sorted[Math.floor(sorted.length/2)]||0;
  const res={label, rafMedian:+base.toFixed(2), hz:base?Math.round(1000/base):null, rafDroppedHz:iv.reduce((n,d)=>n+Math.max(0,Math.round(d/8.333)-1),0), rafOver12:iv.filter(d=>d>12.5).length, raf:iv.map(x=>+x.toFixed(1)), rafFrames:iv.length, rafDropped:dropped, maxFrame:Math.round(sorted.at(-1)||0), p95:Math.round(sorted[Math.floor(sorted.length*.95)]||0),
    loafCount:rec.loaf.length, loafMax:Math.round(Math.max(0,...rec.loaf.map(l=>l.dur))), loafTotal:Math.round(rec.loaf.reduce((s,l)=>s+l.dur,0)),
    topScripts:rec.loaf.flatMap(l=>l.scripts).sort((a,b)=>b.dur-a.dur).slice(0,4)};
  if (trace) {const pid=events.find(e=>e.name==='EventDispatch')?.pid;const own=events.filter(e=>e.pid===pid);Object.assign(res, analyse(events));if(pid)res.own=analyse(own);globalThis.LAST_TRACE=own;}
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
  const big=wins.filter(w=>/MAIN|cover-flight|facsimile|m3-sheet|menu|dialog|turn-layer|bottom-nav|toast|snackbar|note/i.test(w.node)&&w.end-w.ts>60000);
  const frames=ev.filter(e=>e.name==='PipelineReporter'&&e.ph==='b').map(e=>({ts:e.ts,state:(e.args?.frame_reporter||{}).state})).sort((a,b)=>a.ts-b.ts);
  const firstInput=ev.filter(e=>/EventDispatch|InputLatency|LatencyInfo.Flow/.test(e.name)).map(e=>e.ts).sort((a,b)=>a-b)[0];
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
