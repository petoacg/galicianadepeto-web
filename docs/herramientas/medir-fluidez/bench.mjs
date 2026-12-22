// Mediana de N cargas limpias por escena: node bench.mjs <raíz publicada> <N> escena1,escena2…
// Columnas: delay = ms del toque al primer fotograma animado; inAnimDropped = fotogramas perdidos con la animación en marcha;
// drawMs = mediana del coste del compositor por fotograma; compDropped = fotogramas perdidos en toda la ventana.
import {setup, measure} from './lib.mjs';
const [,,root,N='5',list='tab,push,voo,turn,estoxo']=process.argv;
const med=a=>{const s=a.filter(x=>x!=null).sort((x,y)=>x-y);return s.length?s[Math.floor(s.length/2)]:null};
const viewer=async p=>{await p.locator("[data-cover]").first().tap();await p.waitForTimeout(3000)};
const S={
 tab:[null,p=>p.locator('.bottom-nav').getByRole('button',{name:/Explorar/}).tap()],
 push:[null,p=>p.getByRole('button',{name:'Axustes'}).first().tap()],
 back:[async p=>{await p.getByRole('button',{name:'Axustes'}).first().tap();await p.waitForTimeout(1500)},p=>p.goBack()],
 voo:[null,p=>p.locator("[data-cover]").first().tap()],
 volver:[viewer,p=>p.getByRole('button',{name:'Volver'}).tap()],
 turn:[viewer,p=>p.getByRole('button',{name:'Seguinte'}).tap()],
 estoxo:[viewer,p=>p.getByRole('button',{name:'Estoxo'}).tap()],
 menu:[viewer,p=>p.getByRole('button',{name:'Accións desta páxina'}).tap()],
 ler:[async p=>{await viewer(p);await p.getByRole('button',{name:'Estoxo'}).tap();await p.waitForTimeout(900)},p=>p.locator('.viewer-action-tile',{hasText:/Ler/}).tap()],
 pechar:[async p=>{await viewer(p);await p.getByRole('button',{name:'Estoxo'}).tap();await p.waitForTimeout(900)},p=>p.touchscreen.tap(195,60)],
 lenta:[async p=>{await viewer(p);globalThis.IMG_DELAY=1200},async p=>{for(let i=0;i<3;i++)await p.getByRole('button',{name:'Seguinte'}).tap()}],
};
const out={};
for(const name of list.split(',')){
 const rows=[];
 for(let i=0;i<+N;i++){globalThis.IMG_DELAY=0;const env=await setup({root});try{await env.page.goto(env.site.url);await env.page.waitForTimeout(3500);const [pre,act]=S[name];if(pre)await pre(env.page);
  rows.push(await measure(env,name,()=>act(env.page),name==='lenta'?2600:900));}catch(e){console.error(name,e.message.split('\n')[0])}finally{await env.close()}}
 const r={delay:med(rows.map(r=>r.startDelay)),freeze:med(rows.map(r=>r.freezeFrames)),rafDropped:med(rows.map(r=>r.rafDropped)),inAnimDropped:med(rows.map(r=>r.inAnimDropped)),worstRun:med(rows.map(r=>r.worstDropRun)),loafMax:med(rows.map(r=>r.loafMax)),compDropped:med(rows.map(r=>r.compDropped)),drawMs:med(rows.map(r=>r.drawMedian)),n:rows.length};
 out[name]=r;console.log(name.padEnd(8),JSON.stringify(r));
}
console.log(JSON.stringify(out));
