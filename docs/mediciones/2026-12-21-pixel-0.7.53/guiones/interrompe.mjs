// emil:interrupt-ui en el teléfono: cerrar una hoja a medio abrir y cambiar de pestaña a medio camino. Datos simulados.
import fs from 'node:fs';import {setup,finish} from './lib.mjs';import {OUT} from './comun.mjs';const res=[];
const rec=()=>{window.__m=[];const f=()=>{const s=document.querySelector('.m3-sheet'),r=s?.getBoundingClientRect();window.__m.push([Math.round(performance.now()),r&&r.height?Math.round(r.top):null,s?+getComputedStyle(s).opacity:null]);window.__h=requestAnimationFrame(f)};f()};
const e=await setup({root:'/tmp/gdp-web-0753/'}),p=e.page;
try{for(const corte of[80,160,280]){await p.goto(e.site.url);await p.waitForTimeout(3000);await p.locator('[data-cover]:not([data-cover^="reco"])').tap();await p.waitForTimeout(2500);
 const c=await p.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(b=>(b.getAttribute('aria-label')||b.textContent).includes('Estoxo')).getBoundingClientRect();return{x:b.x+b.width/2,y:b.y+b.height/2}});
 await p.evaluate(rec);await p.tapXY(c.x,c.y);await p.waitForTimeout(corte);await p.tapXY(200,60);await p.waitForTimeout(700);
 const m=await p.evaluate(()=>{cancelAnimationFrame(window.__h);return window.__m}),y=m.filter(x=>x[1]!=null);let salto=0;for(let i=1;i<y.length;i++)salto=Math.max(salto,Math.abs(y[i][1]-y[i-1][1]));
 res.push({proba:'pechar Estoxo aos '+corte+' ms',pechada:m.at(-1)[1]==null,saltoMaxPx:salto,mostras:y})}
 await p.goto(e.site.url);await p.waitForTimeout(3000);await p.locator('.bottom-nav').getByRole('button',{name:/Explorar/}).tap();await p.waitForTimeout(60);const b=await p.evaluate(()=>{const r=[...document.querySelectorAll('.bottom-nav button')][2].getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}});await p.tapXY(b.x,b.y);await p.waitForTimeout(1200);
 res.push({proba:'Explorar e Gardados seguidos',...(await p.evaluate(()=>({pantalla:history.state?.route?.screen,opacidade:getComputedStyle(document.querySelector('#main')).opacity})))});
}catch(x){res.push({erro:x.message})}finally{fs.writeFileSync(OUT+'interrupcions.json',JSON.stringify(res));await finish()}
console.log(JSON.stringify(res.map(({mostras,...r})=>r)));process.exit(0)
