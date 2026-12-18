import {tr} from './i18n';
import {installedApp} from './Fullscreen';

/**
 * How to install. The web works in a browser tab from the first visit: nobody has to install
 * an app before seeing whether it helps. This screen opens only when asked (Acerca de, or the
 * offer after the first saved page, both through ?instalar). Chrome, Edge and Samsung Internet on Android hand over their own install dialog;
 * Safari, Firefox and the iPhone browsers have none, so a short drawn guide shows the way.
 */
export type InstallEvent=Event&{prompt:()=>Promise<void>;userChoice:Promise<{outcome:'accepted'|'dismissed'}>};
let deferred:InstallEvent|undefined;
export const installPrompt=()=>deferred;
export const takeInstallPrompt=()=>{const event=deferred;deferred=undefined;return event};
export const installListeners=new Set<()=>void>();
if(typeof window!=='undefined'){
 // The browser may offer installation before React starts: keep it from the first moment.
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e as InstallEvent;installListeners.forEach(l=>l())});
 window.addEventListener('appinstalled',()=>{deferred=undefined;installListeners.forEach(l=>l())});
}

export function installGateWanted():boolean{
 if(typeof window==='undefined'||installedApp())return false;
 const params=new URLSearchParams(location.search);
 // ?captura: the store screenshots of the manifest are taken from the app itself, without this screen.
 if(params.has('captura'))return false;
 return params.has('instalar');
}
/**
 * The aim is that people end up installing it, without a wall in front of the app. Not installed,
 * the app offers it exactly as it offers a new version once installed (App.tsx): a line at the top
 * and, once each time the app opens, a dialog. Acerca de switches it off for good. The choice
 * belongs to this browser, so it is not part of the backup.
 */
const OFFER='gdp_install_offer';
export const installOfferSupported=()=>typeof window!=='undefined'&&!installedApp()&&!new URLSearchParams(location.search).has('captura');
export function installOfferOn():boolean{if(!installOfferSupported())return false;try{return localStorage.getItem(OFFER)!=='0'}catch{return true}}
export function setInstallOfferOn(on:boolean){try{localStorage.setItem(OFFER,on?'1':'0')}catch{/* stays as it was for this visit */}}
// Opens the install screen in place, without reloading (30 nov: nothing makes you wait). The screen keeps its own
// history entry, so Back closes it and returns to the same screen, as when it was a page of its own.
let pushedGate=false;
const showGate=()=>{pushedGate=true;history.pushState(history.state,'',location.pathname+'?instalar'+location.hash);window.dispatchEvent(new Event('gdpeto-open-install'))};
// From a dialog, its Back entry goes first, or leaving it would also undo the install screen's entry.
export const openInstall=()=>{if(!installOfferSupported())return;if(!(history.state as {gdpOverlay?:boolean}|null)?.gdpOverlay){showGate();return}let done=false;const go=()=>{if(done)return;done=true;window.removeEventListener('popstate',later);showGate()},later=()=>setTimeout(go);window.addEventListener('popstate',later);setTimeout(go,400)};
export const installWhy=()=>tr('Instalada vai mellor: ábrese ao momento desde a icona e sen barras do navegador.','Instalada va mejor: se abre al momento desde el icono y sin barras del navegador.');

export function closeInstall(){
 if(pushedGate){pushedGate=false;history.back();return}
 if(location.search)history.replaceState(history.state,'',location.pathname+location.hash);
}
export function installGateClosed(){
 if(new URLSearchParams(location.search).has('instalar'))return false;
 pushedGate=false;return true;
}
