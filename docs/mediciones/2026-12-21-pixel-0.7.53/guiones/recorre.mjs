// Recorre pantallas, menús y submenús pulsando cada botón con el dedo. MODE=sim: Galiciana simulada; MODE=real: catálogo con red real.
import fs from 'node:fs';import {OUT,net,observe,takeOb,tactil,enable} from './comun.mjs';import {sleep,adb,http,connect,pageOf} from './cdp.mjs';
const MODE=process.env.MODE||'sim',LIMITE=+(process.env.MIN||12)*60000,OUTF=OUT+'recorrido-'+(process.env.TAG||MODE)+'.json';
const pre=JSON.stringify({query:'canteiro'}),enc=o=>'#'+new URLSearchParams(o);
const V={screen:'viewer',path:'900001',page:'2',title:'Boletín de proba',query:'canteiro'};
const SETS={
 visor:[['Visor',enc(V),3]],
 sim:[['Inicio',enc({screen:'home'}),2],['Resultados',enc({screen:'search',preset:pre}),2],['Filtros',enc({screen:'search',preset:pre,form:'true'}),2],['Gardados',enc({screen:'saved'}),2],['Axustes',enc({screen:'about'}),2],['Copia',enc({screen:'backup'}),1],['Historial',enc({screen:'history'}),2],['Axuda de busca',enc({screen:'searchhelp'}),1],['Legal',enc({screen:'legal'}),1],['Explorar',enc({screen:'explore'}),1]],
 real2:[['Coleccións',enc({screen:'collections'}),1],['Índices',enc({screen:'data',mode:'indices'}),1],['Día',enc({screen:'day',date:'1946-12-21'}),1]],
 real:[['Explorar',enc({screen:'explore'}),1],['Hemeroteca',enc({screen:'hemeroteca'}),1],['Hemeroteca A',enc({screen:'hemeroteca',letter:'A'}),1],['Coleccións',enc({screen:'collections'}),1],['Índices',enc({screen:'data',mode:'indices'}),1],['Fontes',enc({screen:'data',mode:'sources'}),0],['OAI',enc({screen:'data',mode:'oai'}),0],['Día',enc({screen:'day',date:'1946-12-21'}),1]]};
const guard=()=>{const no=()=>Promise.resolve();window.__fora=[];const f=n=>(...a)=>{window.__fora.push(n);return Promise.resolve()};
 try{Object.defineProperty(navigator,'share',{value:f('compartir')});Object.defineProperty(navigator,'canShare',{value:()=>true});Object.defineProperty(navigator,'clipboard',{value:{writeText:f('portapapeis'),write:f('portapapeis'),readText:()=>Promise.resolve('')}})}catch{}
 window.open=()=>{window.__fora.push('fiestra');return null};window.print=()=>window.__fora.push('imprimir');window.confirm=()=>{window.__fora.push('confirm');return false};window.alert=no;
 Element.prototype.requestFullscreen=f('pantalla completa');HTMLInputElement.prototype.showPicker=()=>window.__fora.push('selector');
 const c=HTMLElement.prototype.click;HTMLElement.prototype.click=function(){if(this.matches('a[download],input[type=file],a[target=_blank]')){window.__fora.push('descarga/ficheiro');return}return c.call(this)};
 addEventListener('click',e=>{const a=e.target.closest?.('a[href],input[type=file],label');if(a&&(a.matches('input[type=file]')||a.querySelector?.('input[type=file]')||a.href&&new URL(a.href).origin!==location.origin)){e.preventDefault();window.__fora.push('externo')}},true)};
const list=()=>{const top=[...document.querySelectorAll('dialog[open],[role=dialog],[role=menu],.m3-sheet')].filter(d=>d.getBoundingClientRect().height>0).at(-1)||document.querySelector('.app')||document.body;
 const seen={},out=[];for(const e of top.querySelectorAll('button,[role=button],[role=menuitem],summary,[role=tab],[role=switch]')){const r=e.getBoundingClientRect();if(!r.width||!r.height||e.disabled||e.closest('[inert]')||getComputedStyle(e).visibility==='hidden')continue;
  const label=(e.getAttribute('aria-label')||e.textContent||'').trim().replace(/\s+/g,' ').slice(0,60),cls=(e.className||'').toString().split(' ')[0],k=label.replace(/\d+/g,'N');if(!label||seen[k])continue;seen[k]=1;seen['c:'+cls]=(seen['c:'+cls]||0)+1;if(cls&&seen['c:'+cls]>14)continue;out.push(label)}return out};
const spot=label=>{const top=[...document.querySelectorAll('dialog[open],[role=dialog],[role=menu],.m3-sheet')].filter(d=>d.getBoundingClientRect().height>0).at(-1)||document;
 for(const e of top.querySelectorAll('button,[role=button],[role=menuitem],summary,[role=tab],[role=switch]')){const l=(e.getAttribute('aria-label')||e.textContent||'').trim().replace(/\s+/g,' ').slice(0,60);let r=e.getBoundingClientRect();if(l!==label||!r.width)continue;
  const a=e.checkVisibility();if(r.top<60||r.bottom>innerHeight-70||r.left<0||r.right>innerWidth){e.scrollIntoView({block:'center',inline:'center',behavior:'instant'});r=e.getBoundingClientRect()}const x=r.x+r.width/2,y=r.y+r.height/2,h=document.elementFromPoint(x,y);return{x,y,tapado:!(h&&(e.contains(h)||h.contains(e)))}}return null};
const state=()=>({pantalla:history.state?.route?.screen??new URLSearchParams(location.hash.slice(1)).get('screen'),capas:[...document.querySelectorAll('dialog[open],[role=dialog],[role=menu],.m3-sheet')].filter(d=>d.getBoundingClientRect().height>0).map(d=>(d.className||d.tagName).toString().split(' ').slice(0,2).join('.')),fora:window.__fora?.splice(0),erroVisible:[...document.querySelectorAll('[role=alert],.error,.error-box')].filter(e=>e.getBoundingClientRect().height>0).length,visible:document.visibilityState});
let page,cdp,origin,finish;const res={modo:MODE,nodos:[],saltados:[]};const t0=Date.now(),save=()=>fs.writeFileSync(OUTF,JSON.stringify(res));
if(MODE==='sim'){const L=await import('./lib.mjs');const e=await L.setup({root:'/tmp/gdp-web-0753/'});({page,cdp}=e);origin=e.site.url;await cdp.send('Network.enable');await cdp.send('Log.enable');finish=L.finish}
else if(MODE==='app'){const U='https://petoacg.github.io/galicianadepeto-web/';adb('shell','-n','am start -W -n '+adb('shell','-n','cmd package resolve-activity --brief -c android.intent.category.LAUNCHER '+process.env.GDP_WEBAPK).trim().split('\n').at(-1).trim());let t;for(let i=0;i<40&&!t;i++){await sleep(250);t=(await http('/json/list')).find?.(x=>x.type==='page'&&x.url.startsWith(U))}
 cdp=await connect(t.id);page=pageOf(cdp);await enable(cdp);origin=U;
 await page.goto(U);await sleep(2500);globalThis.LS=await page.evaluate(()=>JSON.stringify(localStorage));
 await page.locator('[data-cover]:not([data-cover^="reco"])').tap();await sleep(6000);const hv=await page.evaluate(()=>location.hash);SETS.app=[['Visor real',hv,3],['Resultados reais',enc({screen:'search',preset:pre}),2],['Gardados',enc({screen:'saved'}),0],['Axustes',enc({screen:'about'}),1]];
 finish=async()=>{await page.evaluate(v=>{const o=JSON.parse(v);for(const k of Object.keys(localStorage))if(!(k in o))localStorage.removeItem(k);for(const k in o)localStorage.setItem(k,o[k])},globalThis.LS);await page.goto(U);await sleep(1500);cdp.close()}}
else{const {serve}=await import('/tmp/gdp-web-0753/probas/servidor.mjs');const site=await serve('/tmp/gdp-web-0753/'),O='http://127.0.0.1:5173';adb('reverse','tcp:5173','tcp:'+new URL(site.url).port);const mark=O+'/marca-'+process.pid;adb('shell','-n',`am start -a android.intent.action.VIEW -d ${mark} --ez create_new_tab true com.android.chrome`);
 let id;for(let i=0;i<40&&!id;i++){await sleep(250);id=(await http('/json/list')).find?.(x=>x.url===mark)?.id}
 finish=async()=>{if(cdp){await cdp.send('Page.navigate',{url:'about:blank'}).catch(()=>{});await cdp.send('Storage.clearDataForOrigin',{origin:O,storageTypes:'all'}).catch(()=>{})}if(id)await http('/json/close/'+id).catch(()=>{});try{adb('reverse','--remove','tcp:5173')}catch{}};
 cdp=await connect(id);page=pageOf(cdp);await enable(cdp);origin=O+'/galicianadepeto-web/';
 await cdp.send('Page.addScriptToEvaluateOnNewDocument',{source:"(()=>{const o=matchMedia.bind(window);window.matchMedia=q=>/display-mode:\\s*standalone/.test(q)?o('all'):o(q);navigator.serviceWorker.register=()=>new Promise(()=>{});Object.defineProperty(navigator,'language',{get:()=>'gl-ES'})})()"})}
const n=net(cdp);
try{for(const f of[observe,guard])await cdp.send('Page.addScriptToEvaluateOnNewDocument',{source:'('+f+')()'});
 await cdp.send('Page.setInterceptFileChooserDialog',{enabled:true}).catch(()=>{});
 let k=0;const espera=MODE==='sim'?1600:3500;
 const load=async h=>{await page.goto(origin+(MODE==='app'?'?r='+(++k):'?r='+(++k))+h);await sleep(espera)};
 const tap=async l=>{for(let i=0;i<12;i++){const p=await page.evaluate(spot,l);if(p&&!p.tapado){await page.tapXY(p.x,p.y);return true}await sleep(120)}return false};
 const measureTap=async(ruta,l)=>{n.take();await page.evaluate(takeOb);await page.evaluate(()=>{window.__rec.on=true;window.__rec.frames=[]});if(!await tap(l)){res.saltados.push([...ruta,l].join(' › '));return null}await sleep(MODE==='sim'?1000:2200);
  const o=await page.evaluate(takeOb),s=await page.evaluate(state),t=await page.evaluate(tactil),x=n.take(),fr=await page.evaluate(()=>{window.__rec.on=false;return window.__rec.frames});let maxF=0;for(let i=1;i<fr.length;i++)maxF=Math.max(maxF,fr[i]-fr[i-1]);
  const r={ruta:[...ruta,l].map(q=>MODE==='app'?q.slice(0,40):q),...s,inp:o.eventos.length?Math.max(...o.eventos.map(e=>e.d)):null,espera:Math.max(0,...o.eventos.map(e=>e.espera)),proc:Math.max(0,...o.eventos.map(e=>e.proc)),loaf:o.loaf,maxFrame:Math.round(maxF),cls:o.cls,shifts:o.shifts.filter(z=>!z.input),consola:x.consola,rede:x.resumo,lentas:x.peticions.filter(p=>p.ms>800).map(p=>({u:p.u,call:p.call,ms:p.ms,bytes:p.bytes})),tactil:t};res.nodos.push(r);save();return r};
 if(MODE==='sim'&&!process.env.SETS){await load(enc(V));for(const l of await page.evaluate(list))if(/^Gardar/.test(l)){await tap(l);await sleep(800);res.semente=l;break}}
 for(const s of(process.env.SETS||MODE).split(','))for(const[nome,h,prof]of SETS[s]){await load(h);const t=await page.evaluate(tactil),o=await page.evaluate(takeOb),x=n.take();res.nodos.push({ruta:[nome],...(await page.evaluate(state)),cls:o.cls,shifts:o.shifts,loaf:o.loaf,consola:x.consola,rede:x.resumo,lentas:x.peticions.filter(p=>p.ms>800).map(p=>({u:p.u,call:p.call,ms:p.ms,bytes:p.bytes})),tactil:t});save();
  if(!prof)continue;const cola=(await page.evaluate(list)).filter(l=>!/^(home|search|explore|bookmark)?(Buscar|Explorar|Gardados)$/.test(l)||nome==='Inicio').map(l=>[l]);const vistos=new Set(cola.map(c=>c[0]));
  while(cola.length){const c=cola.shift();if(Date.now()-t0>LIMITE){res.saltados.push([nome,...c].join(' › ')+' (tempo)');continue}
   if(MODE!=='sim'&&/publicar|admin/i.test(c.join()))continue;if(MODE==='app'&&/gardar|eliminar|borrar|quitar|baleirar|restaurar|importar|actualizar|desfacer|aplicar|limpar|nova|crear|renomear|mover/i.test(c.at(-1))){res.saltados.push([nome,...c].join(' › ')+' (non se toca na app)');continue}
   try{await load(h);let ok=true;for(const l of c.slice(0,-1)){ok=await tap(l);if(!ok)break;await sleep(700)}if(!ok){res.saltados.push([nome,...c].join(' › '));continue}
   const antes=await page.evaluate(state),r=await measureTap([nome,...c.slice(0,-1)],c.at(-1));if(!r)continue;
   if(r.visible!=='visible')throw Error('pestaña oculta');
   if(c.length<prof&&r.capas.length&&r.pantalla===antes.pantalla&&r.capas.join()!==antes.capas.join())for(const l of await page.evaluate(list))if(!vistos.has(l)){vistos.add(l);cola.push([...c,l])}}catch(e){res.saltados.push([nome,...c].join(' › ')+' ERRO '+e.message.slice(0,80));if(/oculta|timeout/.test(e.message))await sleep(500)}
  }}
}finally{res.minutos=+((Date.now()-t0)/60000).toFixed(1);save();await finish()}
console.log(JSON.stringify({n:res.nodos.length,saltados:res.saltados.length,min:res.minutos}));process.exit(0);
