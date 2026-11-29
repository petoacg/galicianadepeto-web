// Pide páxinas a Galiciana con curl e a súa cookie (Node fetch queda na páxina de control) e lese o HTML nunha páxina en branco.
import {chromium} from '../../../probas/node_modules/playwright/index.mjs';
export const B='https://biblioteca.galiciana.gal/es/';
import {execFile} from 'node:child_process';
const JAR=new URL('../../.hemeroteca/cookies.txt',import.meta.url).pathname;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const curl=url=>new Promise(res=>execFile('curl',['-s','-L','--compressed','-m','60','-c',JAR,'-b',JAR,'-A','Mozilla/5.0 (Macintosh)',url],{maxBuffer:64<<20,encoding:'latin1'},(e,out)=>res(e?'':out)));
export async function html(url){
 for(let t=0;t<6;t++){const s=await curl(url);if(s.length>3000)return Buffer.from(s,'latin1').toString(/charset=iso-8859-1/i.test(s.slice(0,2000))?'latin1':'utf8');await sleep(1000*(t+1))}
 return '';
}
let page;
export async function parser(){const b=await chromium.launch();page=await b.newPage();return b}
export const parse=(fn,html,url)=>page.evaluate(([src,html,url])=>{const d=new DOMParser().parseFromString(html,'text/html');return (0,eval)('('+src+')')(d,url)},[fn.toString(),html,url]);
