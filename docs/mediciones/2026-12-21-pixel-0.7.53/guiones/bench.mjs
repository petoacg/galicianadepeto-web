// Mediana de N cargas limpias por escena: node bench.mjs <raíz publicada> <N> escena1,escena2…
// Columnas: delay = ms del toque al primer fotograma animado; inAnimDropped = fotogramas perdidos con la animación en marcha;
// drawMs = mediana del coste del compositor por fotograma; compDropped = fotogramas perdidos en toda la ventana.
import fs from 'node:fs';import {adb} from './cdp.mjs';import {gzipSync} from 'node:zlib';
import {setup, measure, finish} from './lib.mjs';
const [,,root,N='5',list='tab,push,voo,turn,estoxo']=process.argv;
const med=a=>{const s=a.filter(x=>x!=null).sort((x,y)=>x-y);return s.length?s[Math.floor(s.length/2)]:null};
const COVER='[data-cover]:not([data-cover^="reco"])';
const viewer=async p=>{await p.locator(COVER).tap();await p.waitForTimeout(3000)};
const S={
 tab:[null,p=>p.locator('.bottom-nav').getByRole('button',{name:/Explorar/}).tap()],
 push:[null,p=>p.getByRole('button',{name:'Axustes'}).first().tap()],
 back:[async p=>{await p.getByRole('button',{name:'Axustes'}).first().tap();await p.waitForTimeout(1500)},p=>p.goBack()],
 voo:[null,p=>p.locator(COVER).tap()],
 volver:[viewer,p=>p.getByRole('button',{name:'Volver'}).tap()],
 turn:[viewer,p=>p.getByRole('button',{name:'Seguinte'}).tap()],
 estoxo:[viewer,p=>p.getByRole('button',{name:'Estoxo'}).tap()],
 menu:[viewer,p=>p.getByRole('button',{name:'Accións desta páxina'}).tap()],
 ler:[async p=>{await viewer(p);await p.getByRole('button',{name:'Estoxo'}).tap();await p.waitForTimeout(900)},p=>p.locator('.viewer-action-tile',{hasText:/Ler/}).tap()],
 pechar:[async p=>{await viewer(p);await p.getByRole('button',{name:'Estoxo'}).tap();await p.waitForTimeout(900)},p=>p.touchscreen.tap(195,60)],
 lenta:[async p=>{await viewer(p);globalThis.IMG_DELAY=1200},async p=>{for(let i=0;i<3;i++)await p.getByRole('button',{name:'Seguinte'}).tap()}],
};
const out={},raw={},OUT='/tmp/medir-fluidez/pixel-2026-12-21/'+(process.env.TAG||'animacions');
try{
for(const name of list.split(',')){
 const rows=[];
 for(let i=0;i<+N;i++){globalThis.IMG_DELAY=0;const env=await setup({root});try{await env.page.goto(env.site.url);await env.page.waitForTimeout(3500);const [pre,act]=S[name];if(pre)await pre(env.page);
  const vs=await env.page.evaluate(()=>({v:document.visibilityState,wl:window.__wl,w:innerWidth,h:innerHeight,dpr:devicePixelRatio,rm:matchMedia('(prefers-reduced-motion: reduce)').matches}));if(vs.v!=='visible')throw Error('pestaña no visible');raw.env=vs;
  rows.push(await measure(env,name,()=>act(env.page),name==='lenta'?2600:900));rows.at(-1).estado=await env.page.evaluate(()=>({pantalla:history.state?.route?.screen,dialogos:[...document.querySelectorAll('dialog[open],[role=dialog]')].filter(d=>d.getBoundingClientRect().height>0).map(d=>d.className||d.tagName),overlay:!!history.state?.gdpOverlay,pagina:history.state?.route?.hit?.page??history.state?.route?.hit?.position}));if(i===0&&globalThis.LAST_TRACE)fs.writeFileSync(OUT+'-'+name+'.trace.json.gz',gzipSync(JSON.stringify(globalThis.LAST_TRACE)));}catch(e){console.error(name,e.message.split('\n')[0])}finally{await env.close()}}
 raw[name]=rows;let temp=null;try{temp=+adb('shell','-n','dumpsys battery').match(/temperature: (\d+)/)[1]/10}catch{};const r={hz:med(rows.map(r=>r.hz)),rafMedian:med(rows.map(r=>r.rafMedian)),rafDroppedHz:med(rows.map(r=>r.rafDroppedHz)),ownInAnim:med(rows.map(r=>r.own?.inAnimDropped)),ownWorst:med(rows.map(r=>r.own?.worstDropRun)),ownComp:med(rows.map(r=>r.own?.compDropped)),ownPresented:med(rows.map(r=>r.own?.compPresented)),delay:med(rows.map(r=>r.startDelay)),freeze:med(rows.map(r=>r.freezeFrames)),rafDropped:med(rows.map(r=>r.rafDropped)),inAnimDropped:med(rows.map(r=>r.inAnimDropped)),worstRun:med(rows.map(r=>r.worstDropRun)),loafMax:med(rows.map(r=>r.loafMax)),compDropped:med(rows.map(r=>r.compDropped)),drawMs:med(rows.map(r=>r.drawMedian)),n:rows.length,temp};
 out[name]=r;console.log(name.padEnd(8),JSON.stringify(r),[...new Set(rows.map(x=>JSON.stringify(x.estado)))].join(' | '));
}
fs.writeFileSync(OUT+'.json',JSON.stringify({resumo:out,raw}));
}finally{await finish()}
process.exit(0);
