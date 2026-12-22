// Cliente CDP mínimo para el Chrome de un Android conectado por USB. Sólo se engancha a UN destino.
import {EventEmitter} from 'node:events';
import {execFileSync} from 'node:child_process';
export const PORT=+(process.env.CDP_PORT||19222);
export const adb=(...a)=>execFileSync('adb',a,{encoding:'utf8',timeout:20000,stdio:['ignore','pipe','pipe']});
export const sleep=ms=>new Promise(r=>setTimeout(r,ms));
export const http=async(path,method='GET')=>{const r=await fetch('http://localhost:'+PORT+path,{method,signal:AbortSignal.timeout(10000)});const t=await r.text();try{return JSON.parse(t)}catch{return t}};
export async function connect(id){
 const ws=new WebSocket(`ws://localhost:${PORT}/devtools/page/${id}`);const em=new EventEmitter();em.setMaxListeners(0);
 await new Promise((ok,no)=>{ws.onopen=ok;ws.onerror=()=>no(Error('ws'));setTimeout(()=>no(Error('ws timeout')),10000)});
 let n=0;const wait=new Map();
 ws.onmessage=m=>{const d=JSON.parse(m.data);if(d.id){const w=wait.get(d.id);if(w){wait.delete(d.id);clearTimeout(w.t);d.error?w.no(Error(w.method+': '+d.error.message)):w.ok(d.result)}}else em.emit(d.method,d.params)};
 em.send=(method,params={})=>new Promise((ok,no)=>{const id=++n;wait.set(id,{ok,no,method,t:setTimeout(()=>{wait.delete(id);no(Error('timeout '+method))},30000)});ws.send(JSON.stringify({id,method,params}))});
 em.close=()=>ws.close();return em;
}
// Imitación de lo justo de la API de Playwright que usan lib.mjs, bench.mjs y galiciana.mjs.
export function pageOf(cdp){
 const evaluate=async(fn,arg)=>{const expression=typeof fn==='string'?fn:`(${fn})(${JSON.stringify(arg)??''})`;const r=await cdp.send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value};
 const tapXY=async(x,y)=>{await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})};
 const finder=q=>{const vis=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&!e.closest('[inert]')&&getComputedStyle(e).visibility!=='hidden'};
  const name=e=>(e.getAttribute('aria-label')||(e.getAttribute('aria-labelledby')||'').split(' ').map(i=>document.getElementById(i)?.textContent||'').join(' ').trim()||e.textContent||e.title||'').trim();
  const ok=s=>q.re?new RegExp(q.re,q.fl).test(s):q.text==null||s.toLowerCase().includes(q.text.toLowerCase());
  let l=[...(q.within?document.querySelector(q.within)?.querySelectorAll(q.sel)??[]:document.querySelectorAll(q.sel))].filter(e=>vis(e)&&ok(name(e)));
  // exact name first, then what is really on top at its centre
  if(q.text)l.sort((a,b)=>(name(b)===q.text)-(name(a)===q.text));
  for(const e of l){let r=e.getBoundingClientRect();if(r.top<0||r.bottom>innerHeight){e.scrollIntoView({block:'center',behavior:'instant'});r=e.getBoundingClientRect()}const x=r.x+r.width/2,y=r.y+r.height/2,h=document.elementFromPoint(x,y);if(h&&(e.contains(h)||h.contains(e)))return{x,y}}return null};
 const loc=q=>({first(){return this},getByRole:(role,o={})=>loc({...sel(role,o),within:q.sel}),
  async tap(){let last;for(let i=0;i<100;i++){const p=await evaluate(finder,q);if(p&&last&&p.x===last.x&&p.y===last.y)return tapXY(p.x,p.y);last=p;await sleep(50)}throw Error('no encontrado '+JSON.stringify(q))},
  async there(){return!!(await evaluate(finder,q))}});
 const txt=t=>t instanceof RegExp?{re:t.source,fl:t.flags}:{text:t};
 const sel=(role,{name}={})=>({sel:role==='button'?'button,[role=button]':`[role=${role}]`,...txt(name)});
 return {evaluate,tapXY,cdp,waitForTimeout:sleep,on(){},touchscreen:{tap:tapXY},
  locator:(s,{hasText}={})=>loc({sel:s,...txt(hasText)}),getByRole:(r,o)=>loc(sel(r,o)),
  async goto(url){const l=new Promise(r=>cdp.once('Page.loadEventFired',r));await cdp.send('Page.navigate',{url});await Promise.race([l,sleep(20000)])},
  async goBack(){const h=await cdp.send('Page.getNavigationHistory');await cdp.send('Page.navigateToHistoryEntry',{entryId:h.entries[h.currentIndex-1].id})}};
}
export async function routing(cdp,patterns=[{urlPattern:'https://*'}]){
 const routes=[];
 cdp.on('Fetch.requestPaused',async e=>{const id=e.requestId,u=new URL(e.request.url);
  const fulfill=async({status=200,json,headers={},contentType,body}={})=>{const h={...headers};if(json!==undefined){body=JSON.stringify(json);contentType??='application/json'}if(contentType)h['content-type']=contentType;await cdp.send('Fetch.fulfillRequest',{requestId:id,responseCode:status,responseHeaders:Object.entries(h).map(([name,value])=>({name,value:String(value)})),body:Buffer.from(body??'').toString('base64')})};
  try{
   if(e.request.method==='OPTIONS')return await fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*, content-type','access-control-allow-methods':'*'}});
   const r=routes.findLast(([m])=>m(u));if(!r)return await cdp.send('Fetch.failRequest',{requestId:id,errorReason:'BlockedByClient'});
   await r[1]({request:()=>({method:()=>e.request.method,url:()=>e.request.url,postData:()=>e.request.postData}),fulfill,abort:()=>cdp.send('Fetch.failRequest',{requestId:id,errorReason:'Failed'})});
  }catch(x){if(!/Invalid InterceptionId|timeout|closed/i.test(x.message))console.log('ruta',x.message)}});
 await cdp.send('Fetch.enable',{patterns});
 return {route:async(m,h)=>{routes.push([m,h])}};
}
