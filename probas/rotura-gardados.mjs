// Proba de rotura de Gardados (só para desenvolvemento, nunca se publica).
// Sementa datos extremos na base local dun navegador de proba e fai capturas.
// Uso: node rotura-gardados.mjs [demo|peor|baleiro|un|mil] [saída]   (servidor en http://localhost:8765)
import {chromium} from '@playwright/test';
const estado=process.argv[2]||'peor',out=process.argv[3]||'/tmp/';
const now=Date.now(),d=864e5,SEP=' › ';
const TIT200='Boletín oficial de la provincia de Pontevedra : periódico oficial de la provincia, con las disposiciones, órdenes y anuncios de las autoridades civiles, militares, judiciales y eclesiásticas de la misma';
const NOTA4000=('Vicente Risco cita aquí a Otero Pedrayo e a Florentino Cuevillas a propósito da excursión a San Cibrao de Las; comprobar se é a mesma xuntanza que recolle A Nosa Terra en marzo. Ollo: o nome do fotógrafo aparece como «J. Pacheco» pero noutras notas é «José Pacheco Rodríguez». ').repeat(14).slice(0,4000);
const LONGF='Prensa agraria e sindicalismo labrego en Ourense 1910-1936';// 57 caracteres (límite 60 por nivel)
let fav=[],notes={},folders=[],map={},searches=[];
const page=(i,o={})=>({title:o.title??'El Pueblo Gallego : diario de la mañana',path:String(1000+i),pos:o.pos??(i%40)+1,parent:o.parent??`El Pueblo Gallego ${1930+i%20} xaneiro ${1+i%28}`,at:o.at??0,...(o.q?{q:o.q}:{}),...(o.snips?{snips:o.snips}:{})});
if(estado==='demo'){
 fav=[page(1,{at:now-36e5}),page(2,{at:now-d}),page(3,{at:now-3*d})];notes={'1002|3':'Risco cita a Otero'};folders=['Risco'];map={'1002|3':['Risco']};searches=[{id:'s1',query:'Vicente Risco',createdAt:1}];
}else if(estado==='peor'){
 fav=[
  page(1,{pos:1,title:TIT200,parent:TIT200+' 1912 marzo 4',at:now-6e4,snips:['…a Irmandade da Fala celebrou onte a súa xuntanza na Coruña, con asistencia de Antón Villar Ponte, Lois Porteiro Garea e outros moitos irmáns chegados de Ferrol, Santiago e Betanzos…'],q:'Irmandade da Fala Coruña xuntanza'}),
  page(2,{pos:1,title:'Galicia',parent:'Galicia 1922 maio 1',at:now-d}),
  page(3,{title:TIT200,parent:TIT200+' 1912 marzo 4',pos:2,at:now-2*d}),
  page(4,{at:0}),page(5,{at:0,title:'Céltiga : revista gallega de Buenos Aires'}),
  ...Array.from({length:40},(_,i)=>page(10+i,{at:i<5?now-(i+3)*d:0}))];
 notes={'1001|1':NOTA4000,'1002|1':'Ok','1004|5':'Pacheco? 🤔 ver 1931'};
 folders=[LONGF,LONGF+SEP+'Celanova',LONGF+SEP+'Celanova'+SEP+'Sociedades de agricultores e gandeiros de Celanova e Bande','A',...Array.from({length:12},(_,i)=>`Investigación ${i+1}`),'Recomendacións da casa'];
 map={'1001|1':[LONGF+SEP+'Celanova'+SEP+'Sociedades de agricultores e gandeiros de Celanova e Bande'],'1002|1':['A'],'1004|5':[LONGF],'1003|2':[LONGF+SEP+'Celanova']};
 searches=[{id:'s1',query:'"Sociedade de agricultores" AND (Celanova OR Bande) NOT Ourense',title:TIT200,yearFrom:'1910',yearTo:'1936',createdAt:1},{id:'s2',query:'a',createdAt:2}];
}else if(estado==='un'){fav=[page(1,{pos:1,at:now})];notes={'1001|1':'Unha nota'};folders=['Un'];map={'1001|1':['Un']};searches=[{id:'s1',query:'Risco',createdAt:1}];
}else if(estado==='mil'){
 fav=Array.from({length:1000},(_,i)=>page(i,{at:i<300?now-i*36e5:0,pos:(i%60)+1}));
 for(let i=0;i<1000;i+=7)notes[`${1000+i}|${(i%60)+1}`]='Nota da páxina '+i;
 folders=Array.from({length:30},(_,i)=>`Investigación ${String(i+1).padStart(2,'0')}`);
 fav.forEach((h,i)=>{map[`${h.path}|${h.pos}`]=[folders[i%30]]});
 searches=Array.from({length:50},(_,i)=>({id:'s'+i,query:'Busca '+i,createdAt:i}));
}
const prefs={fav_json:fav,notes_json:notes,fav_folders:folders,fav_folder_map:map,search_saved_json:searches};
const wrap=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,{type:'STRING',values:[JSON.stringify(v)]}]));
const b=await chromium.launch();
async function run(tag,{width=412,scheme='dark',zoom=false}={}){
 const c=await b.newContext({viewport:{width,height:915},deviceScaleFactor:2,colorScheme:scheme,userAgent:'Mozilla/5.0 (Linux; Android 16; Pixel 10) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0 Mobile Safari/537.36'});
 const p=await c.newPage();await p.goto('http://localhost:8765/');await p.waitForTimeout(1200);
 await p.evaluate(v=>new Promise(r=>{localStorage.setItem('gdpeto-notas-soltas','1');const o=indexedDB.open('galiciana-de-peto',1);o.onupgradeneeded=()=>o.result.createObjectStore('state');o.onsuccess=()=>{const t=o.result.transaction('state','readwrite');t.objectStore('state').put(v,'preferences');t.oncomplete=()=>{o.result.close();r()}}}),wrap(prefs));
 await p.reload();await p.waitForTimeout(1200);if(zoom)await p.addStyleTag({content:'html{font-size:200%!important}'});await p.evaluate(()=>dispatchEvent(new Event('resize')));await p.waitForTimeout(200);
 const shot=async n=>{await p.waitForTimeout(700);await p.screenshot({path:`${out}${estado}-${tag}-${n}.png`});const o=await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth);if(o)console.log(tag,n,'DESBORDA EN HORIZONTAL')};
 const t0=Date.now();await p.click('nav >> text=Gardados');await p.waitForSelector('.archive-shelf, .archive-groups, .empty-state, main',{timeout:15000});console.log(tag,'Gardados abre en',Date.now()-t0,'ms');await shot('portada');
 if(await p.$('.archive-shelf-row.main')){const t1=Date.now();await p.click('.archive-shelf-row.main');await p.waitForTimeout(300);console.log(tag,'Todo o gardado abre en',Date.now()-t1,'ms');await shot('todo');
  if(estado==='peor'){await p.mouse.wheel(0,900);await shot('todo-2');await p.evaluate(()=>scrollTo(0,0));
   await p.click('text=Con nota');await shot('connota');await p.click('text=Con nota');await p.goto('http://localhost:8765/');await p.waitForTimeout(800);await p.click('nav >> text=Gardados');await p.waitForTimeout(600);
   await p.click('.archive-shelf-row >> text=Prensa agraria');await shot('cartafol');if(await p.$('.select-chip[aria-pressed="true"]')){console.log(tag,'ROTURA: «Con nota» segue posto ao entrar noutro cartafol');await p.click('.select-chip[aria-pressed="true"]');await shot('cartafol-sen-filtro')}
   await p.click('text=Celanova >> nth=0');await shot('fillo');await p.click('text=Sociedades de agricultores');await shot('neto');
   await p.goto('http://localhost:8765/');await p.waitForTimeout(800);await p.click('nav >> text=Gardados');await p.waitForTimeout(600);await p.click('.archive-shelf-row >> text=Investigación 1');if(await p.$('text=Con nota')&&!await p.$('.select-chip[aria-pressed="true"]'))await p.click('text=Con nota');await shot('sen-notas');}}
 await p.goto('http://localhost:8765/');await p.waitForTimeout(800);if(zoom)await p.addStyleTag({content:'html{font-size:200%!important}'});await p.evaluate(()=>dispatchEvent(new Event('resize')));await p.waitForTimeout(200);
 const h=await p.$('text=Historial');if(h){await h.click();await shot('historial')}
 await c.close();
}
const modos=process.argv[4]?process.argv[4].split(','):['oscuro'];
for(const m of modos){if(m==='oscuro')await run('o412');if(m==='320')await run('o320',{width:320});if(m==='claro')await run('c412',{scheme:'light'});if(m==='zoom')await run('z412',{zoom:true})}
await b.close();
