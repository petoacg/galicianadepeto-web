// Dev-only break-ui harness for the viewer. No production code or data is changed.
// node rotura-mesa.mjs [demo|worst|empty|one] [320|412] [dark|light] [1|1.15] [--inspect]
import {chromium,webkit} from '@playwright/test';
import {fileURLToPath} from 'node:url';
import {mkdirSync} from 'node:fs';
import {serve} from './servidor.mjs';
import {simulate, obra} from './galiciana.mjs';

const state = process.argv[2] || 'worst';
const width = Number(process.argv[3] || 320);
const scheme = process.argv[4] || 'dark';
const scale = Number(process.argv[5] || 1);
const inspect = process.argv.includes('--inspect');
const direction = process.argv[6] || 'ltr';
const out = '/tmp/gdp-rotura-mesa';
mkdirSync(out, {recursive:true});
const title = 'Boletín oficial de la provincia de Pontevedra : periódico oficial de la provincia, con las disposiciones, órdenes y anuncios de las autoridades civiles, militares, judiciales y eclesiásticas de la misma';
const note = ('Vicente Risco cita aquí a Otero Pedrayo e a Florentino Cuevillas; comprobar se é a mesma xuntanza que recolle A Nosa Terra en marzo. ').repeat(40).slice(0,4000);
const folder = 'Prensa agraria e sindicalismo labrego en Ourense 1910-1936';
const hit = {path:obra.path,pos:2,imageId:'7002',title,parent:title+' · 4 de marzo de 1912',at:Date.now()};
const wrap = o => Object.fromEntries(Object.entries(o).map(([k,v])=>[k,{type:'STRING',values:[JSON.stringify(v)]}]));
const site = await serve(fileURLToPath(new URL('../pwa/experiments/apps-script-reference/build/pages/',import.meta.url)));
const browser = await (process.env.GDP_ENGINE==='webkit'?webkit:chromium).launch({headless:!inspect});
const context = await browser.newContext({viewport:{width,height:800},isMobile:true,hasTouch:true,colorScheme:scheme,deviceScaleFactor:2});
await simulate(context,[]);
const page = await context.newPage();
page.setDefaultTimeout(5000);
const errors=[];
const limitations=[];
page.on('pageerror',e=>errors.push(String(e)));
await page.goto(site.url);

async function seed(which){
 await page.evaluate(t=>localStorage.setItem('ui_theme',t),scheme);
 const records=which==='empty'?[]:which==='one'?[{...hit,title:'Nós',parent:'Nós · 1 de xaneiro de 1920'}]:which==='demo'?[{...hit,title:obra.title,parent:obra.title}]:[hit];
 const k=`${obra.path}|2`;
 const prefs={fav_json:records,notes_json:which==='worst'?{[k]:note}:which==='one'?{[k]:'Pista breve'}:{},fav_folders:which==='worst'?[folder,folder+' › Actas','A']:[],fav_folder_map:which==='worst'?{[k]:[folder,folder+' › Actas']}: {},search_saved_json:[]};
 await page.evaluate(v=>new Promise((resolve,reject)=>{
  const o=indexedDB.open('galiciana-de-peto',1);
  o.onupgradeneeded=()=>o.result.createObjectStore('state');
  o.onerror=()=>reject(o.error);
  o.onsuccess=()=>{const t=o.result.transaction('state','readwrite');t.objectStore('state').put(v,'preferences');t.oncomplete=()=>{o.result.close();resolve()};t.onerror=()=>reject(t.error)};
 }),wrap(prefs));
}
const viewerHash=which=>`#screen=viewer&path=${obra.path}&page=2&imageId=7002&title=${encodeURIComponent(which==='worst'?title:which==='one'?'Nós':obra.title)}`;
async function overlay(){
 await page.evaluate(()=>{
  const el=document.createElement('nav');el.id='break-ui-toggle';el.setAttribute('aria-label','Dev data');
  Object.assign(el.style,{position:'fixed',left:'50%',bottom:'4px',transform:'translateX(-50%)',zIndex:'9999',display:'flex',gap:'2px',padding:'3px',background:'#555',borderRadius:'999px',font:'12px system-ui',boxShadow:'0 2px 6px #0008'});
  for(const s of ['demo','worst','empty','one']){const b=document.createElement('button');b.textContent=s;b.type='button';b.style.cssText='border:0;border-radius:999px;padding:4px 8px;background:#fff;color:#111;min-height:28px';b.setAttribute('aria-pressed',String(new URLSearchParams(location.search).get('data')===s));b.onclick=()=>{void window.switchBreakFixture(s)};el.append(b)}
  document.body.append(el);
 });
}
async function switchTo(which){
 await seed(which);
 await page.goto(site.url+`?data=${which}`+viewerHash(which));
 await page.locator('.native-viewer').waitFor();
 if(direction==='rtl')await page.evaluate(()=>document.documentElement.dir='rtl');
 if(scale!==1)await page.evaluate(s=>{for(const sh of document.styleSheets){try{const names=new Set([...sh.cssRules].map(r=>r.cssText).join('').matchAll(/--sp-(\d+(?:_\d+)?)/g).map(m=>m[1]));for(const n of names)document.documentElement.style.setProperty('--sp-'+n,(parseFloat(n.replace('_','.'))*s)+'px')}catch{}}document.documentElement.style.setProperty('--native-lh-proportional','1');document.documentElement.style.setProperty('--native-lh-independent','0')},scale);
 await overlay();
 await page.locator('.viewer-viewport img.ready').waitFor({timeout:15000}).catch(()=>{});
 await page.waitForTimeout(300);
}
await page.exposeFunction('switchBreakFixture',switchTo);
await switchTo(state);
const issues=[];
async function check(label){
 await page.waitForTimeout(400);
 await page.locator('#break-ui-toggle').evaluate(el=>el.style.display='none');
 await page.screenshot({path:`${out}/${state}-${width}-${scheme}-${scale}-${label}.png`});
 await page.locator('#break-ui-toggle').evaluate(el=>el.style.display='flex');
 const found=await page.evaluate(()=>{
  const w=innerWidth,issues=[];
  if(document.documentElement.scrollWidth>w+1)issues.push(`document scrollWidth ${document.documentElement.scrollWidth}>${w}`);
  for(const el of document.querySelectorAll('button,input,textarea,.m3-sheet,.note-editor,.crop-frame,.viewer-action-tile')){
   if(el.closest('#break-ui-toggle'))continue;
   const cs=getComputedStyle(el),r=el.getBoundingClientRect();if(cs.visibility==='hidden'||cs.display==='none'||r.width===0||r.height===0)continue;
   if(r.width>w+1)issues.push(`${el.className||el.tagName}: width ${Math.round(r.width)}>${w}`);
   if(el.matches('button')&&r.width<40&&r.height<40&&!el.closest('.viewer-viewport'))issues.push(`${el.className||el.tagName}: touch target ${Math.round(r.width)}x${Math.round(r.height)}`);
   if(el.matches('input,textarea')&&r.right>w+1)issues.push(`${el.className||el.tagName}: input right ${Math.round(r.right)}>${w}`);
  }
  const actions=[...document.querySelectorAll('.m3-dialog-actions button')].map(e=>e.getBoundingClientRect());
  for(let i=0;i<actions.length;i++)for(let j=i+1;j<actions.length;j++){
   const a=actions[i],b=actions[j];if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)issues.push('dialog actions overlap');
  }
  const toolLabels=[...document.querySelectorAll('.research-tools button span:not(.material-icon)')].filter(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&s.visibility!=='hidden'}).map(e=>({label:e.textContent?.trim(),r:e.getBoundingClientRect()}));
  for(let i=0;i<toolLabels.length;i++)for(let j=i+1;j<toolLabels.length;j++){
   const a=toolLabels[i].r,b=toolLabels[j].r;if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)issues.push(`viewer tool labels overlap: ${toolLabels[i].label} / ${toolLabels[j].label}`);
  }
  return [...new Set(issues)];
 });
 for(const issue of found)issues.push(`${label}: ${issue}`);
}
await check('viewer');
await page.getByRole('button',{name:'Estoxo'}).click();await check('estoxo');
if(state!=='empty'){
 await page.getByRole('button',{name:'Nota de referencia'}).click();await check('nota');
 await page.getByRole('button',{name:/Pechar|Cerrar/}).first().click().catch(()=>page.keyboard.press('Escape'));
 await page.getByRole('button',{name:'Estoxo'}).click();
 await page.getByRole('button',{name:/^Cartafol:/}).click();await check('cartafol');
 await page.getByRole('button',{name:'Feito'}).click();
 if(await page.getByRole('button',{name:'Subliñador'}).isEnabled()){
  await page.getByRole('button',{name:'Subliñador'}).click();await check('sublinador');
  await page.keyboard.press('Escape');
  await page.getByRole('button',{name:'Estoxo'}).click();
  await page.getByRole('button',{name:'Recortar fragmento'}).click();await check('recorte');
  await page.keyboard.press('Escape');
  await page.getByRole('button',{name:'Estoxo'}).click();
  await page.getByRole('button',{name:'Descargar páxina'}).click();await check('descarga');
  await page.keyboard.press('Escape');
 }else limitations.push('Image fixture did not become ready; skipped image-dependent controls');
 await page.getByRole('button',{name:'Accións desta páxina'}).click();await check('zoom-e-fonte');
}
console.log(JSON.stringify({state,width,scheme,scale,direction,issues,errors,limitations,screenshots:out},null,2));
if(inspect)await new Promise(resolve=>process.once('SIGINT',resolve));
await context.close();await browser.close();await site.close();
if(errors.length||issues.length)process.exitCode=1;
