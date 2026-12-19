/**
 * The report Axustes › Acerca de copies. Loaded only when the button is pressed, so the first load
 * carries just the small capture in errorLog.ts.
 */
import {APP_VERSION} from './version';
import {cleanText,readErrors,type LoggedError} from './errorLog';

export interface ReportContext {lang:string;theme:string;installed:boolean;history:boolean;fontSize?:string}
/** The text the button copies: what is needed to understand a failure, and nothing the person saved. */
export function errorReport(ctx:ReportContext,errors:LoggedError[]=readErrors(),env:{ua:string;width:number;height:number;dpr:number;online:boolean;sw:boolean}=browserEnv()):string{
 const lines=[
  `Galiciana de Peto · informe de erro`,
  `Versión: ${APP_VERSION}`,
  `Data: ${new Date().toISOString()}`,
  `Navegador: ${cleanText(env.ua,300)}`,
  `Pantalla: ${env.width}×${env.height} px · escala ${env.dpr}${ctx.fontSize?` · letra ${ctx.fontSize}`:''}`,
  `Instalada: ${ctx.installed?'si':'non'} · en liña: ${env.online?'si':'non'} · service worker: ${env.sw?'si':'non'}`,
  `Idioma: ${ctx.lang} · tema: ${ctx.theme} · historial: ${ctx.history?'si':'non'}`,
  '',
  errors.length?`Últimos erros (${errors.length}):`:'Sen erros rexistrados.',
  ...errors.slice().reverse().map(e=>`- ${e.at} · ${e.version} · ${e.screen} · ${e.kind}: ${e.message}${e.where?` (${e.where})`:''}`),
 ];
 return lines.join('\n');
}
function browserEnv(){
 return {ua:navigator.userAgent,width:window.innerWidth,height:window.innerHeight,dpr:Math.round(window.devicePixelRatio*100)/100,online:navigator.onLine,sw:!!navigator.serviceWorker?.controller};
}
/** Clipboard API first; the old textarea path where it is missing or refused (http, older WebViews). */
export async function copyText(text:string):Promise<boolean>{
 try{if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(text);return true}}catch{/* falls back below */}
 try{
  const area=document.createElement('textarea');
  area.value=text;area.setAttribute('readonly','');area.style.position='fixed';area.style.opacity='0';
  document.body.appendChild(area);area.select();
  const ok=document.execCommand('copy');area.remove();return ok;
 }catch{return false}
}
