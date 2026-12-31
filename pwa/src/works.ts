import {tr} from './i18n';
import {api} from './api';
import {holdBackground} from './network';

export interface WorkPage {
 position: number;
 imageId?: string;
 label?: string;
}
export interface WorkInfo {
 path?: string;
 title?: string;
 hasText?: boolean;
 printed?: boolean;
 pdf?: boolean;
 media?: string;
 pages: WorkPage[];
}

/** The page index (METS) costs seconds through the script and rarely changes: the last ones are kept here. */
const WORKS='gdp-works';
// Optimize (13 dec): every row asks for it on every render, and parsing it each time cost ~100 ms of a slow
// phone when results arrive. It is read once; another tab that changes it makes it be read again.
let memo:Record<string,WorkInfo>|undefined,revision=0;
/** Changes whenever what the works cache knows changes, so anything derived from it (the archive snapshot) can tell it went stale. */
export const worksRevision=()=>revision;
const index=():Record<string,WorkInfo>=>{if(memo)return memo;try{memo=JSON.parse(localStorage.getItem(WORKS)||'{}') as Record<string,WorkInfo>}catch{memo={}}return memo!};
globalThis.addEventListener?.('storage',e=>{if(e.key===WORKS||e.key===null){memo=undefined;revision++}});
/** Entries from earlier versions do not say whether the work has text, nor carry the printed page numbers, nor whether a single «page» is a recording or a film, so they are read again. */
export function cachedWork(path:string):WorkInfo|undefined{const work=index()[path];return work&&typeof work.hasText==='boolean'&&work.printed===true&&(work.pages?.length!==1||typeof work.media==='string')?work:undefined}
/** (6 dec): the image a result names, as the viewer counts it, once the work's index is known, so results and viewer agree. */
export function knownPosition(path:string,imageId?:string|null):number|undefined{if(!imageId)return;const p=cachedWork(path)?.pages?.find(x=>x.imageId===imageId);return typeof p?.position==='number'?p.position:undefined}
export function rememberWork(path:string,work:WorkInfo){revision++;try{const all={...index()};delete all[path];all[path]={title:work.title,hasText:!!work.hasText,printed:true,...(work.pdf?{pdf:true}:{}),media:work.media||'',pages:(work.pages||[]).map(p=>({position:p.position,imageId:p.imageId,...(printedLabel(p.label)?{label:p.label}:{})}))};const keys=Object.keys(all);for(const k of keys.slice(0,Math.max(0,keys.length-12)))delete all[k];memo=all;localStorage.setItem(WORKS,JSON.stringify(all))}catch{/* only a shortcut */}}

/** The number printed on the page («9», «xii»), when the catalogue gives one; covers, endpapers and blanks have none. */
export function printedLabel(label?:string|null):string|undefined{const l=String(label??'').trim();return /^(?:\d{1,5}[a-z]?|[ivxlcdm]{1,8})$/i.test(l)?l:undefined}
/** The printed number of the image at `position`, from the work's index once it is known. */
export function knownLabel(path:string,position:number):string|undefined{return printedLabel(cachedWork(path)?.pages?.find(p=>p.position===position)?.label)}

/**
 * 9 dec: a page is named by the number printed on it, which is the one a researcher cites;
 * the image follows when the two differ: «Páxina 9 · imaxe 11». Without a printed number, the image's.
 * `position` may still be unknown (a result whose index is on its way): then only the printed number.
 */
export function pageName(page:{path:string;position:number|null;label?:string|null;pdfPage?:number},space=' '):string{
 if(page.pdfPage)return `${tr('Páxina','Página')}${space}${page.pdfPage}${space}${tr('do PDF','del PDF')}`;
 const printed=printedLabel(page.label)??(page.position?knownLabel(page.path,page.position):undefined);
 const word=tr('Páxina','Página'),image=tr('imaxe','imagen');
 if(printed&&page.position&&printed!==String(page.position))return `${word}${space}${printed}${space}· ${image}${space}${page.position}`;
 return `${word}${space}${printed??page.position??''}`.trim();
}
/** The number a page goes by in a sentence («Abrir a páxina 9»): the printed one when there is one. */
export function pageNumber(page:{path:string;position:number;label?:string|null;pdfPage?:number}):string{return page.pdfPage?String(page.pdfPage):printedLabel(page.label)??knownLabel(page.path,page.position)??String(page.position)}

export const workAhead=new Map<string,Promise<WorkInfo>>();
export function workForSearch(path:string):Promise<WorkInfo>{
 const cached=cachedWork(path);
 if(Array.isArray(cached?.pages)&&cached.pages.length)return Promise.resolve(cached);
 let request=workAhead.get(path);
 if(!request){
  request=api<WorkInfo>('work?path='+encodeURIComponent(path)).then(w=>{if(!Array.isArray(w?.pages)||!w.pages.length)throw Error('No page index');rememberWork(path,w);return w});
  workAhead.set(path,request);
  request.catch(()=>workAhead.delete(path));
 }
 return request;
}

/** 15 dec: the indexes of the works a reader is most likely to open next, asked for in the same instant so they travel to the
 * script as one batch; kept on the device like any other. Nothing is asked offline or on saved data. */
export function indexesAhead(paths:(string|undefined|null)[],max=12){
 if(holdBackground())return;
 for(const path of [...new Set(paths.filter((p):p is string=>!!p))].filter(p=>!cachedWork(p)).slice(0,max))void workForSearch(path).catch(()=>{});
}
