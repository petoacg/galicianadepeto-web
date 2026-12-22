// App instalada: red, servidor y Galiciana de verdad. Sólo navega y se desplaza; ni busca, ni abre documentos, ni guarda.
import fs from 'node:fs';import {adb,http,sleep,connect,pageOf} from './cdp.mjs';import {OUT,med,net,observe,heap,enable,step,scroll} from './comun.mjs';
const PKG=process.env.GDP_WEBAPK,URLP='https://petoacg.github.io/galicianadepeto-web/';
const act=adb('shell','-n',`cmd package resolve-activity --brief -c android.intent.category.LAUNCHER ${PKG}`).trim().split('\n').at(-1).trim();
const launch=()=>{const o=adb('shell','-n',`am start -W -n ${act}`);return{estado:/LaunchState: (\w+)/.exec(o)?.[1],totalMs:+(/TotalTime: (\d+)/.exec(o)?.[1]??NaN)}};
const find=async()=>{const l=(await http('/json/list')).filter?.(t=>t.type==='page'&&t.url.startsWith(URLP))??[];if(l.length>1)throw Error('hay más de una ventana de la app');return l[0]};
const res={quente:[],arranque:[],pantallas:[],scroll:[]};let env,n;
const save=()=>fs.writeFileSync(OUT+(process.env.TAG||'app-instalada')+'.json',JSON.stringify(res));
const attach=async()=>{let t;for(let i=0;i<60&&!(t=await find());i++)await sleep(150);if(!t)throw Error('la app no aparece');const cdp=await connect(t.id);env={cdp,page:pageOf(cdp),id:t.id};n=net(cdp);await enable(cdp)};
const already=await find();res.abertaAntes=!!already;
const mode=process.argv[2];
if(mode==='arranque'){
 for(let i=0;i<+(process.argv[3]||5);i++){const t=await find();if(t){await http('/json/close/'+t.id);await sleep(1200)}
  const l=launch();await sleep(4500);await attach();await env.page.evaluate(observe);await sleep(400);
  const p=await env.page.evaluate(()=>{const c=h=>/run\.app$/.test(h)?'servidor':/galiciana\.gal$/.test(h)?'galiciana':h===location.hostname?'web':'outro';const nav=performance.getEntriesByType('navigation')[0],o=window.__ob,g={};for(const r of performance.getEntriesByType('resource')){const k=g[c(new URL(r.name).hostname)]??={n:0,bytes:0,sw:0,sinRede:0,maxMs:0};k.n++;k.bytes+=r.transferSize;if(r.workerStart)k.sw++;if(!r.transferSize)k.sinRede++;k.maxMs=Math.max(k.maxMs,Math.round(r.duration))}
   return{version:document.documentElement.innerHTML.match(/0\.7\.\d+/)?.[0],standalone:matchMedia('(display-mode: standalone)').matches,w:innerWidth,h:innerHeight,dpr:devicePixelRatio,reducido:matchMedia('(prefers-reduced-motion: reduce)').matches,oscuro:matchMedia('(prefers-color-scheme: dark)').matches,tipo:nav.type,ttfb:Math.round(nav.responseStart),dcl:Math.round(nav.domContentLoadedEventEnd),load:Math.round(nav.loadEventEnd),fcp:Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime??-1),lcp:Math.round(o.lcp),lcpEl:o.lcpEl,cls:+o.cls.toFixed(4),shifts:o.shifts,loaf:o.loaf,longTasks:o.long,recursos:g}});
  const sw=await env.page.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();return{controla:!!navigator.serviceWorker.controller,activo:r?.active?.state,esperando:!!r?.waiting,instalando:!!r?.installing,caches:(await caches.keys()).length,appJs:[...document.scripts].map(s=>s.src.split('/').pop()).filter(x=>/^app-/.test(x))[0],usoMB:+((await navigator.storage.estimate()).usage/1048576).toFixed(1)}});
  res.arranque.push({lanzamiento:l,...p,sw,...await heap(env.cdp)});env.cdp.close();save()}
 for(let i=0;i<3;i++){adb('shell','-n','input keyevent 3');await sleep(2500);res.quente.push(launch());await sleep(1200)}
}else{
 if(!already)launch();await attach();await env.page.evaluate(observe);await sleep(1500);
 const p=env.page,nav=r=>p.locator('.bottom-nav').getByRole('button',{name:r}).tap(),st=async(l,a,ms)=>{try{res.pantallas.push(await step(env,n,l,a,ms))}catch(e){res.pantallas.push({label:l,erro:e.message.slice(0,150)})}save()};
 const sc=async l=>{try{res.scroll.push(await scroll(env,l))}catch(e){res.scroll.push({label:l,erro:e.message.slice(0,150)})}n.take();save()};
 try{await sc('Inicio');
 await st('Explorar',()=>nav(/Explorar/),4000);await sc('Explorar');
 await st('Gardados',()=>nav(/G(a|ua)rdados/),4000);await sc('Gardados');
 await st('Inicio (volta)',()=>nav(/Buscar/),2000);
 await st('Axustes',()=>p.getByRole('button',{name:/^A(x|j)ustes$/}).first().tap(),2000);await sc('Axustes');
 await st('Atrás a Inicio',()=>p.goBack(),2000);
 for(const[l,h]of[['Hemeroteca','screen=hemeroteca'],['Coleccións','screen=collections'],['Índices','screen=data&mode=indices'],['Fontes','screen=data&mode=sources'],['Día','screen=day&date=1946-12-21'],['Historial','screen=history'],['Copia','screen=backup'],['Axuda de busca','screen=searchhelp'],['Legal','screen=legal'],['Filtros','screen=search&form=true']]){await st(l,()=>p.evaluate(h=>{location.hash=h},h),3500);await sc(l)}
 await p.evaluate(()=>{location.hash='screen=home'});await sleep(1500);
 await st('Explorar (2ª vez)',()=>nav(/Explorar/),2500);
 await st('Inicio (final)',()=>nav(/Buscar/),1500);
 }finally{res.final=await p.evaluate(()=>history.state?.route?.screen);save();env.cdp.close()}
}
console.log(JSON.stringify({arranque:res.arranque.map(({loaf,shifts,...a})=>a),quente:res.quente,pantallas:res.pantallas.map(({peticions,eventos,...r})=>r),scroll:res.scroll,final:res.final}));process.exit(0);
