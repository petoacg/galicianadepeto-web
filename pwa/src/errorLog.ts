/**
 * A short memory of the last unhandled errors, so someone who meets a failure can copy a report from
 * Axustes › Acerca de and send it. It lives only in this browser (localStorage), never leaves it by
 * itself and keeps no saved content: screen name, version, time and a trimmed message. It is not
 * part of the data copy.
 */
import {APP_VERSION} from './version';

const KEY='gdp_error_log';
const MAX=20;
const MESSAGE=240;

export interface LoggedError {at:string;version:string;screen:string;kind:'error'|'promesa';message:string;where?:string}

/** Addresses lose their query and fragment, where a search or a title could travel. */
export function cleanText(text:string,max=MESSAGE):string{
 const plain=String(text).replace(/\b(https?|blob|file):\/\/[^\s'"()<>]+/g,url=>{try{const u=new URL(url);return u.protocol==='blob:'?'blob:':u.origin+u.pathname}catch{return url.split(/[?#]/)[0]}}).replace(/\s+/g,' ').trim();
 return plain.length>max?plain.slice(0,max-1)+'…':plain;
}
/** Only the name of the screen, never the rest of the address (document, page, query). */
function currentScreen():string{
 try{return (new URLSearchParams(location.hash.slice(1)).get('screen')||'home').replace(/[^\w-]/g,'').slice(0,24)}catch{return '?'}
}
export function readErrors():LoggedError[]{
 try{const list=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(list)?list.filter(e=>e&&typeof e.message==='string').slice(-MAX):[]}catch{return []}
}
export function logError(kind:LoggedError['kind'],message:string,where?:string){
 const entry:LoggedError={at:new Date().toISOString(),version:APP_VERSION,screen:currentScreen(),kind,message:cleanText(message||'(sen mensaxe)')};
 if(where)entry.where=cleanText(where,120);
 const list=readErrors();
 const last=list[list.length-1];
 // The same failure repeated in a loop counts once, so it does not push out the earlier ones.
 if(last&&last.message===entry.message&&last.where===entry.where&&last.screen===entry.screen)list[list.length-1]=entry;
 else list.push(entry);
 try{localStorage.setItem(KEY,JSON.stringify(list.slice(-MAX)))}catch{/* full or blocked storage: nothing to keep */}
}
export function clearErrors(){try{localStorage.removeItem(KEY)}catch{/* nothing to clear */}}

const reasonText=(reason:unknown)=>reason instanceof Error?`${reason.name}: ${reason.message}`:typeof reason==='string'?reason:(()=>{try{return JSON.stringify(reason)??String(reason)}catch{return String(reason)}})();
const firstFrame=(stack?:string)=>stack?.split('\n').map(s=>s.trim()).find(s=>/:\d+:\d+\)?$/.test(s));

export function startErrorLog(target:Pick<Window,'addEventListener'>=window){
 target.addEventListener('error',(event:Event)=>{
  const e=event as ErrorEvent;
  // A resource that fails to load (an image, a script) arrives here without a message; the screen already says so.
  if(!e.message&&!e.error)return;
  const where=e.filename?`${e.filename}:${e.lineno}:${e.colno}`:firstFrame((e.error as Error|undefined)?.stack);
  logError('error',e.error instanceof Error?`${e.error.name}: ${e.error.message}`:e.message,where);
 });
 target.addEventListener('unhandledrejection',(event:Event)=>{
  const reason=(event as PromiseRejectionEvent).reason;
  logError('promesa',reasonText(reason),reason instanceof Error?firstFrame(reason.stack):undefined);
 });
}
