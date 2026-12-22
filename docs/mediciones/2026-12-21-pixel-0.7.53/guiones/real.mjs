// Compilación 0.7.53 local en una pestaña propia, sin interceptar nada: servidor y Galiciana reales.
import fs from 'node:fs';import {adb,http,sleep,connect,pageOf} from './cdp.mjs';import {OUT,net,observe,enable,step,scroll} from './comun.mjs';
const {serve}=await import('/tmp/gdp-web-0753/probas/servidor.mjs');
const site=await serve('/tmp/gdp-web-0753/'),port=new URL(site.url).port,O='http://127.0.0.1:5173';
adb('reverse','tcp:5173','tcp:'+port);let cdp,id;const res={pasos:[],scroll:[]};
const save=()=>fs.writeFileSync(OUT+'visor-rede-real.json',JSON.stringify(res));
try{
 const mark=O+'/marca-'+process.pid;adb('shell','-n',`am start -a android.intent.action.VIEW -d ${mark} --ez create_new_tab true com.android.chrome`);
 for(let i=0;i<40&&!id;i++){await sleep(250);id=(await http('/json/list')).find?.(x=>x.url===mark)?.id}
 cdp=await connect(id);const page=pageOf(cdp),env={cdp,page},n=net(cdp);await enable(cdp);
 await cdp.send('Page.addScriptToEvaluateOnNewDocument',{source:"(()=>{const o=matchMedia.bind(window);window.matchMedia=q=>/display-mode:\\s*standalone/.test(q)?o('all'):o(q);navigator.serviceWorker.register=()=>new Promise(()=>{});Object.defineProperty(navigator,'language',{get:()=>'gl-ES'})})()"});
 await cdp.send('Page.addScriptToEvaluateOnNewDocument',{source:'('+observe+')()'});
 await page.goto(O+'/galicianadepeto-web/');await sleep(4000);
 const st=async(l,a,ms)=>{res.pasos.push(await step(env,n,l,a,ms));save()};
 await st('Busca «canteiro»',async()=>{const f=await page.evaluate(()=>{const e=document.querySelector('input[type=search],main input,main textarea');const r=e.getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}});await page.tapXY(f.x,f.y);await sleep(300);await cdp.send('Input.insertText',{text:'canteiro'});for(const type of['keyDown','keyUp'])await cdp.send('Input.dispatchKeyEvent',{type,key:'Enter',code:'Enter',windowsVirtualKeyCode:13,text:type==='keyDown'?'\r':undefined})},9000);
 res.scroll.push(await scroll(env,'Resultados'));save();
 await page.evaluate(()=>scrollTo(0,0));await page.goto(O+'/galicianadepeto-web/');await sleep(3000);
 await st('Abrir portada (Tal día)',()=>page.locator('[data-cover]:not([data-cover^="reco"])').tap(),7000);
 for(const i of[1,2,3])await st('Seguinte '+i,()=>page.getByRole('button',{name:'Seguinte'}).tap(),4000);
 await st('Estoxo',()=>page.getByRole('button',{name:'Estoxo'}).tap(),2000);
}catch(e){res.erro=e.message;console.log('ERRO',e.message)}finally{save();
 if(cdp){await cdp.send('Page.navigate',{url:'about:blank'}).catch(()=>{});await cdp.send('Storage.clearDataForOrigin',{origin:O,storageTypes:'all'}).catch(()=>{})}
 if(id)await http('/json/close/'+id).catch(()=>{});try{adb('reverse','--remove','tcp:5173')}catch{};}
console.log(JSON.stringify({pasos:res.pasos.map(({peticions,eventos,...r})=>r),scroll:res.scroll}));process.exit(0);
