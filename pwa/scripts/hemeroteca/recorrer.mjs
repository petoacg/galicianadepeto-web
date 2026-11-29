// Recorre toda a Hemeroteca de Galiciana: o índice de cabeceiras (A–Z) e, de cada publicación, os
// seus números ano a ano. Garda un ficheiro por publicación en pwa/.hemeroteca/ e pódese parar e
// volver lanzar: salta as publicacións xa gardadas. Despois, dias.mjs fai os ficheiros da app.
// Devagar (dúas páxinas á vez, con pausas): Galiciana é de todos. Uso (desde pwa/):
//   node scripts/hemeroteca/recorrer.mjs && node scripts/hemeroteca/dias.mjs
import {B,html,parser,parse} from './galiciana.mjs';import {issuesSrc} from './numeros.mjs';
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs';
const dir=new URL('../../.hemeroteca/',import.meta.url);mkdirSync(dir,{recursive:true});
const at=name=>new URL(name,dir);const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const b=await parser();
const all=new Map();
for(const L of 'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ'){
 let pos=1;const seen=new Set();
 while(!seen.has(pos)){
  seen.add(pos);
  const url=B+'publicaciones/listar_cabeceras.do?letra='+encodeURIComponent(L)+'&posicion='+pos;
  const r=await parse((d,url)=>{const out=[];for(const tr of d.querySelectorAll('tr.nav_registro')){const a=tr.querySelector('a[href*="idPublicacion="]');if(!a)continue;const id=new URL(a.getAttribute('href'),url).searchParams.get('idPublicacion');const t=tr.querySelector('td a')?.textContent.trim().replace(/\s+/g,' ');const iso=s=>{const m=(s||'').match(/(\d{2})\/(\d{2})\/(\d{4})/);return m?m[3]+'-'+m[2]+'-'+m[1]:(s||'').trim()};out.push({id,title:t,count:+a.textContent.trim()||0,first:iso(tr.querySelector('.col_pub_primernum')?.textContent),last:iso(tr.querySelector('.col_pub_ultimonum')?.textContent)})}
   const L=new URL(url).searchParams.get('letra');const poss=[...d.querySelectorAll('a[href*="listar_cabeceras.do"]')].map(a=>new URL(a.getAttribute('href'),url)).filter(u=>u.searchParams.get('letra')===L).map(u=>+u.searchParams.get('posicion')).filter(Boolean);return {out,poss}},await html(url),url);
  for(const c of r.out)if(!all.has(c.id))all.set(c.id,c);
  const next=r.poss.filter(x=>x>pos).sort((a,b)=>a-b)[0];if(!next)break;pos=next;await sleep(250);
 }
}
const cab=[...all.values()];writeFileSync(at('cabeceiras.json'),JSON.stringify(cab));console.log('publicacións',cab.length);
let done=0;const failed=[];
async function one(c){
 const file=at(c.id+'.json');if(existsSync(file)){done++;return}
 const base=B+'publicaciones/numeros_por_mes.do?idPublicacion='+c.id;
 const first=await parse(issuesSrc,await html(base),base);
 // Cada número leva o ano da páxina onde saíu: as revistas só din o mes, e hai erros de tecleo no ano.
 const y0=(c.first||'').slice(0,4)||null;const issues=new Map(first.issues.map(i=>[i.path,{...i,year:y0}]));let bad=0;
 for(const y of first.years){const url=base+'&anyo='+y;const h=await html(url);if(!h){bad++;continue}
  for(const i of (await parse(issuesSrc,h,url)).issues)issues.set(i.path,{...i,year:y});await sleep(300)}
 const list=[...issues.values()].map(({context,...i})=>i);
 writeFileSync(file,JSON.stringify({id:c.id,title:c.title,count:c.count,first:c.first,last:c.last,years:first.years,bad,issues:list}));
 done++;if(bad||list.length<c.count*0.9)failed.push([c.id,list.length,c.count,bad]);
 if(done%20===0)console.log(done,'/',cab.length);
}
const queue=[...cab].sort((a,b)=>b.count-a.count);
await Promise.all([0,1].map(async()=>{while(queue.length){const c=queue.shift();try{await one(c)}catch(e){failed.push([c.id,'erro',String(e).slice(0,80)])}}}));
writeFileSync(at('fallos.json'),JSON.stringify(failed));console.log('feito',done,'fallos',failed.length);await b.close();
