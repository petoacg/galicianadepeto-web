import {pdfPageNumber} from './keys';
import {activateWaiting,checkIfStale,markUpdateReady,setUpdateRegistration,subscribeUpdate,updateState,versionChanged} from './updates';
import {keyboardInput} from './layers';
import {tr} from './i18n';
import {useEffect,useLayoutEffect,useRef,useState,Suspense,lazy,use,createElement,memo,type ComponentType} from 'react';
import {flushSync} from 'react-dom';
import {Download,WifiOff} from 'lucide-react';
import type {Hit,Route,SearchPreset} from './types';
import {emptyPreset} from './api';
import {PageTitle,MaterialIcon,ShellIcon,consumeOverlayEntry,whenSettled,BackToTop} from './components';
// Every screen is in the bundle from the start, as in the app: moving between them never
// shows a loading text.
/**
 * The big screens come in their own files so opening the app asks only for Inicio. They are asked for
 * as soon as the app is idle and, once here, render at once (no fallback frame): a tap never waits.
 */
function screen<P extends object>(load:()=>Promise<{default:ComponentType<P>}>){
 let got:ComponentType<P>|undefined,wait:Promise<void>|undefined;
 const fetch=()=>wait??=load().then(m=>{got=m.default},e=>{wait=undefined;throw e});
 const Screen=(props:P)=>{if(!got)use(fetch());return createElement(got!,props)};
 return Object.assign(Screen,{preload:fetch});
}
const Search=screen(()=>import('./Search')),Viewer=screen(()=>import('./Viewer')),Catalogue=screen(()=>import('./Catalogue')),Archive=screen(()=>import('./Archive')),BackupScreen=screen(()=>import('./BackupScreen'));
/** Resultados stays mounted under the viewer. While it is hidden and stays hidden, the parent's changes (every page turn rewrites the route) do not redraw it; its own state still updates. */
const KeptSearch=memo(Search,(before,after)=>!before.active&&!after.active);
const About=screen<{onBack:()=>void;onLegal:()=>void;onHistory:()=>void;onBackup:()=>void;onSearchHelp:()=>void}>(()=>import('./About').then(m=>({default:m.About}))),Legal=screen<{onBack:()=>void}>(()=>import('./About').then(m=>({default:m.Legal})));
const preloadScreens=()=>{for(const s of [Search,Viewer,Archive,Catalogue,About])void s.preload().catch(()=>{/* offline before sw.js kept it: the tap asks again */})};
import {FullscreenOffer} from './Fullscreen';
import {closeInstall,installGateWanted,installOfferOn,installWhy,openInstall} from './installState';
const InstallGate=lazy(()=>import('./InstallGate').catch(()=>({default:InstallUnavailable})));
function InstallUnavailable({onContinue}:{onContinue:()=>void}){return <div className="content"><p>{tr('Non se puido abrir a axuda de instalación.','No se pudo abrir la ayuda de instalación.')}</p><button className="text-button" onClick={()=>{closeInstall();onContinue()}}>{tr('Seguir no navegador','Seguir en el navegador')}</button></div>}
import {AlertDialog,NoticeSnackbar} from './Dialogs';
import {APP_VERSION} from './version';
import {describeOrigin,screenKey,screenTitle,settleFocus} from './screenFocus';
/** Navigation starts moving on the frame of the tap and stays interactive. A short fade softens
 * tab changes, with a small directional offset for hierarchical steps. The next navigation cancels prior motion.
 * Keyboard actions and reduced motion skip the entrance. Returning to results keeps them still. */
let pendingRoute=0,lastIndex=0,lastScreen='',lastFolder:unknown,arriving:Animation[]=[],viaTab=false,backFromViewer=false;
/** The bottom bar asks for the next change: tabs are siblings, so they do not move. */
const markTabChange=()=>{viaTab=true;setTimeout(()=>{viaTab=false},400)};
const EASE_OUT='cubic-bezier(.22,1,.36,1)';
const EASE_IOS='cubic-bezier(.33,.86,.45,1)';
function motionMs(token:string,fallback:number){const raw=getComputedStyle(document.documentElement).getPropertyValue(token).trim();const value=parseFloat(raw);if(!Number.isFinite(value))return fallback;return raw.endsWith('ms')?value:raw.endsWith('s')?value*1000:value}
// Reuse any decoded card cover (Hoxe, Recomendacións, Search, Gardados) for shared flight into the viewer and back.
let coverKey='',clickedCover='';
if(typeof document!=='undefined'){
 document.addEventListener('click',e=>{
  const el=e.target instanceof Element?e.target.closest('[data-cover]'):null;
  clickedCover=el?(el.getAttribute('data-cover')||''):'';
 },true);
}
function coverTransition(next:Route,back:boolean){
 const hit=next.screen==='viewer'?next.hit as Hit:undefined;
 const leavingKey=back&&next.screen!=='viewer'?coverKey:'';
 const key=hit?(hit.fromToday?.path||clickedCover):leavingKey;
 if(hit){coverKey=key;clickedCover='';}
 else if(back)coverKey='';
 if(!key||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const card=`[data-cover="${CSS.escape(key)}"] img`;
 const source=document.querySelector(hit?card:'.facsimile');
 if(!source)return;
 const from=source.getBoundingClientRect();
 if(!from.width||from.width>innerWidth+1||from.bottom<0||from.top>innerHeight)return;
 const isFragment=!!hit&&!!source.closest('.house-rec-image.fragment');
 let held:HTMLImageElement|undefined;
 const fly=()=>{
  held?.remove();held=undefined;
  const img=(hit?source:document.querySelector(card)) as HTMLImageElement|null;
  const viewer=hit?document.querySelector('.native-viewer'):null;
  if(hit&&(!viewer||viewer.querySelector('.facsimile[aria-busy="false"]')))return false;
  const to=document.querySelector(hit?'.facsimile':card)?.getBoundingClientRect();
  if(!img?.naturalWidth||!to?.width||to.bottom<0||to.top>innerHeight)return false;
  const ghost=img.cloneNode() as HTMLImageElement;
  ghost.className='cover-flight';ghost.alt='';ghost.loading='eager';
  ghost.style.cssText=`position:fixed;pointer-events:none;z-index:${viewer?25:20};object-fit:cover;object-position:${isFragment?'center':'top'};transform-origin:0 0;left:${to.x}px;top:${to.y}px;width:${to.width}px;height:${to.height}px;border-radius:${hit?'6px':'4px'};box-shadow:0 12px 32px rgba(0,0,0,.32);will-change:transform,opacity`;
  document.body.append(ghost);
  const duration=motionMs('--motion-viewer-arrival',420);
  const a=ghost.animate([{transform:`translate(${from.x-to.x}px,${from.y-to.y}px) scale(${from.width/to.width},${from.height/to.height})`},{transform:'none'}],{duration,easing:EASE_IOS});
  const fade=ghost.animate([{opacity:1,offset:hit?.72:.66},{opacity:0}],{duration,easing:'ease-out'});
  a.onfinish=a.oncancel=()=>ghost.remove();
  arriving.push(a,fade);
  if(hit){const dest=document.querySelector<HTMLElement>('.facsimile');if(dest)arriving.push(dest.animate([{opacity:0,offset:0},{opacity:0,offset:.64},{opacity:1,offset:.92}],{duration,easing:'ease-out'}));}
  return true;
 };
 /** While the viewer is being built, the cover stays where the finger left it, above the screen that fades. */
 const hold=()=>{
  if(!hit||!(source as HTMLImageElement).naturalWidth)return;
  held=source.cloneNode() as HTMLImageElement;
  held.className='cover-flight';held.alt='';
  held.style.cssText=`position:fixed;pointer-events:none;z-index:20;object-fit:cover;object-position:${isFragment?'center':'top'};left:${from.x}px;top:${from.y}px;width:${from.width}px;height:${from.height}px;border-radius:6px`;
  document.body.append(held);
 };
 const drop=()=>{held?.remove();held=undefined};
 return Object.assign(fly,{hold,drop});
}
function withTransition(next:Route,apply:()=>void){
 const index=Number((history.state as {gdpetoIndex?:number}|null)?.gdpetoIndex??0),changed=next.screen!==lastScreen||next.screen==='saved'&&next.folder!==lastFolder;
 // A newer step replaces one still waiting to be drawn (see below) and gives the taps back.
 const main=document.getElementById('main');main?.style.removeProperty('pointer-events');
 if(!changed){lastIndex=index;pendingRoute++;apply();return}
 const back=index<lastIndex;
 backFromViewer=back&&lastScreen==='viewer';
 const tab=viaTab;viaTab=false;
 lastIndex=index;lastScreen=next.screen;lastFolder=next.folder;
 arriving.forEach(a=>a.cancel());arriving=[];pendingRoute++;
 if(keyboardInput()||typeof main?.animate!=='function'){apply();return}
 const navBefore=!!document.querySelector('.bottom-nav');
 const fly=coverTransition(next,backFromViewer);
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const token=pendingRoute;
 // Building the next screen takes a few frames on a slow phone. Instead of freezing the old one
 // meanwhile, it starts fading on the compositor in this very frame (with a cover, the cover
 // stays where the finger left it), and the new screen is built right after that frame is out.
 // The arrival then starts from wherever that fade got to, never brighter than before: on a fast
 // phone the fade lasts a frame and the arrival is the one it always was. The old screen takes
 // no taps while it leaves, so a double tap cannot open two steps.
 if(!reduce){
  const leaving=main.animate([{opacity:1},{opacity:fly?.18:.25}],{duration:140,easing:'cubic-bezier(.4,0,1,1)',fill:'forwards'});
  arriving.push(leaving);fly?.hold();main.style.pointerEvents='none';
  requestAnimationFrame(()=>setTimeout(()=>{
   if(token!==pendingRoute){fly?.drop();return}
   const from=Number(getComputedStyle(main).opacity)||1;
   try{flushSync(apply)}finally{main.style.removeProperty('pointer-events')}
   leaving.cancel();arrive(from);
  },0));
  return;
 }
 flushSync(apply);
 arrive();
 function arrive(from?:number){
 if(!main)return;
 const shared=fly?.();if(!shared)fly?.drop();
 // Tabs are siblings: a short fade keeps the change legible without moving the controls.
 // When opening a document, its shared cover flight is the lead; the screen settles on
 // that same beat so the facsimile does not seem to arrive before its viewer.
 const sharedViewer=next.screen==='viewer'&&!!shared;
 const routeDuration=tab?motionMs('--motion-route-tab',280):sharedViewer?motionMs('--motion-viewer-arrival',420):motionMs('--motion-route',380);
 const routeStart=Math.min(from??1,sharedViewer?.18:tab?.25:.32);
 if(reduce)arriving.push(main.animate([{opacity:.84},{opacity:1}],{duration:140,easing:'linear'}));
 else arriving.push(main.animate([{opacity:routeStart},{opacity:1}],{duration:routeDuration,easing:sharedViewer?EASE_IOS:EASE_OUT}));
 if(!shared&&!reduce){
  if(tab)arriving.push(main.animate([{transform:'translateY(10px) scale(.992)'},{transform:'none'}],{duration:routeDuration,easing:EASE_OUT}));
  else if(!(back&&next.screen==='search'))arriving.push(main.animate([{transform:`translateX(${(back?-24:32)}px) scale(${back?.992:.988})`},{transform:'none'}],{duration:routeDuration,easing:EASE_IOS}));
 }
 // The bottom bar stays put between tabs; coming back from the viewer (which has none) it glides in
 // with the screen, same curve and length, so both land on the same frame.
 const nav=document.querySelector<HTMLElement>('.bottom-nav');
 if(nav&&!navBefore){
  if(reduce)arriving.push(nav.animate([{opacity:0},{opacity:1}],{duration:140,easing:'linear'}));
  else arriving.push(nav.animate([{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:routeDuration,easing:EASE_IOS}));
 }
 }
}
import Home from './Home';
import {DayPage} from './OnThisDay';
import {Explore} from './Explore';
// Screens reached from a menu, not a tab, come in their own file; sw.js keeps them, so offline they still open.
// About and Legal use screen() above so idle preload removes the «Abrindo…» flash on Axustes.
import History from './History';
const SearchHelp=lazy(()=>import('./SearchHelp').then(m=>({default:m.SearchHelp})));
const KeyboardHelp=lazy(()=>import('./KeyboardHelp').then(m=>({default:m.KeyboardHelp})));
import {activeTab,RootHistoryNavigator,type NavigationState} from './navigation';
function routeFromLocation():Route{try{const p=new URLSearchParams(location.hash.slice(1));const screen=p.get('screen')||'home';if(screen==='viewer'){return {screen,hit:{path:p.get('path')||'',position:Math.max(1,Number(p.get('page'))||1),pdfPage:pdfPageNumber(p.get('pdfPage')),imageId:p.get('imageId')||undefined,label:p.get('label')||undefined,...(p.get('provisional')&&p.get('imageId')?{provisional:true}:{}),title:p.get('title')||'Documento de Galiciana',savedQuery:p.get('query')||'',snippets:[]},...(p.get('quiet')?{quiet:true}:{})}}if(screen==='search')return{screen,preset:{...emptyPreset,...JSON.parse(p.get('preset')||'{}')}};return {screen,...Object.fromEntries(p)}}catch{return{screen:'home'}}}
function routeUrl(route:Route){const p=new URLSearchParams({screen:route.screen});if(route.screen==='viewer'){const h=route.hit as Hit;for(const[k,v]of Object.entries({path:h.path,page:h.position,pdfPage:h.pdfPage,imageId:h.imageId,label:h.label,provisional:h.provisional?'1':'',title:h.title,query:h.savedQuery}))if(v)p.set(k,String(v));if(route.quiet)p.set('quiet','1');}else for(const[k,v]of Object.entries(route))if(k!=='screen'&&v!=null)p.set(k,typeof v==='object'?JSON.stringify(v):String(v));return '#'+p}
/** What a screen wrote about itself while a sheet, dialog or menu was on top: its own step gets it when that one is left. */
const rewritten=new Map<number,{state:NavigationState<Route>;url:string}>();
import type {ArchiveSnapshot} from './storage';
export default function App(){
 const readerArchive=useRef<ArchiveSnapshot | undefined>(undefined);
 const lastViewerHit=useRef<Hit | undefined>(undefined);const [nav]=useState(()=>new RootHistoryNavigator<Route>({state:()=>history.state,locationRoute:routeFromLocation,routeUrl,replace:(state,next)=>{const covered=!!(history.state as {gdpOverlay?:boolean}|null)?.gdpOverlay,url=routeUrl(next);if(covered)rewritten.set(state.gdpetoIndex,{state,url});else rewritten.delete(state.gdpetoIndex);history.replaceState(covered?{...state,gdpOverlay:true}:state,'',url)},push:(state,next)=>{rewritten.delete(state.gdpetoIndex);if(consumeOverlayEntry())history.replaceState(state,'',routeUrl(next));else history.pushState(state,'',routeUrl(next))},go:delta=>{history.go(consumeOverlayEntry()&&delta<0?delta-1:delta)},scroll:()=>window.scrollY,changed:next=>withTransition(next,()=>setRoute(next))},{screen:'home'}));// The screen the app opened on counts as the last one, so a link straight into the viewer does not
 // treat its first page turn as a change of screen (the whole screen would fade in again).
 const [route,setRoute]=useState<Route>(()=>{const first=nav.route;if(!lastScreen){lastScreen=first.screen;lastFolder=first.folder}return first}),[online,setOnline]=useState(navigator.onLine),[askInstall,setAskInstall]=useState(false),[showShortcuts,setShowShortcuts]=useState(false),[updated,setUpdated]=useState(()=>versionChanged(APP_VERSION)),[gate,setGate]=useState(installGateWanted);
 const focusSearchAfterShortcut=useRef(false);
 useEffect(()=>{
  if(route.screen!=='home'||!focusSearchAfterShortcut.current)return;
  focusSearchAfterShortcut.current=false;
  requestAnimationFrame(()=>document.querySelector<HTMLInputElement>('.native-home-search input')?.focus());
 },[route.screen]);
 useEffect(()=>{
  const onKey=(event:KeyboardEvent)=>{
   if(event.defaultPrevented||event.isComposing||event.ctrlKey||event.metaKey)return;
   if(document.querySelector('dialog[open],.m3-sheet-scrim,.m3-dialog-scrim,.modal-backdrop'))return;
   const target=event.target as HTMLElement|null;
   if(target?.closest('input,textarea,select,[contenteditable="true"],[role="textbox"]'))return;
   if(event.key==='?'&&!event.altKey){event.preventDefault();setShowShortcuts(true);return}
   if(event.key==='/'&&!event.altKey&&!event.shiftKey&&route.screen!=='viewer'){event.preventDefault();focusSearchAfterShortcut.current=true;markTabChange();if(route.screen==='home')requestAnimationFrame(()=>document.querySelector<HTMLInputElement>('.native-home-search input')?.focus());else whenSettled(()=>nav.selectTab('home'));return}
   if(!event.altKey||event.shiftKey)return;
   const tab=({'1':'home','2':'explore','3':'saved'} as const)[event.key as '1'|'2'|'3'];
   if(!tab)return;
   event.preventDefault();
   focusSearchAfterShortcut.current=tab==='home';
   markTabChange();
   whenSettled(()=>nav.selectTab(tab));
   if(tab==='home'&&route.screen==='home')requestAnimationFrame(()=>document.querySelector<HTMLInputElement>('.native-home-search input')?.focus());
  };
  window.addEventListener('keydown',onKey);
  return()=>window.removeEventListener('keydown',onKey);
 },[nav,route.screen]);
 const historyIndex=()=>Number((history.state as {gdpetoIndex?:number}|null)?.gdpetoIndex??0);
 const origins=useRef(new Map<number,ReturnType<typeof describeOrigin>>()),shown=useRef({key:screenKey(route),screen:route.screen,index:historyIndex(),gate});
 function navigate(next:Route,replace=false){whenSettled(()=>{
  // A screen that only rewrites its own step, with nothing pressed, keeps what was noted.
  const origin=describeOrigin();if(origin||!replace)origins.current.set(historyIndex(),origin);
  // A step taken from inside a tab stays in that tab (see activeTab).
  const roots=['home','explore','saved'];
  if(!roots.includes(next.screen)&&next.tab===undefined)next={...next,tab:activeTab(route.screen,route.tab)};
  nav.navigate(next,replace);
 })}
 useEffect(()=>{document.title=gate?'Galiciana de Peto':screenTitle(route)},[route,gate]);
 const key=screenKey(route);
 useEffect(()=>{
  const before=shown.current,index=historyIndex();shown.current={key,screen:route.screen,index,gate};
  if(gate||before.key===key&&before.gate===gate)return;
  // Back returns to the control it left from; a change within the screen keeps the one just pressed.
  const back=index<before.index,within=!back&&before.screen===route.screen;
  return settleFocus(origins.current.get(back?index:within?before.index:-1),back);
 },[key,gate]);
 const back=()=>whenSettled(()=>nav.back());
 const home=()=>whenSettled(()=>nav.goHome());
 useEffect(()=>{const open=()=>navigate({screen:'saved'});const help=()=>setShowShortcuts(true);window.addEventListener('gdpeto-open-saved',open);window.addEventListener('gdpeto-open-shortcuts',help);return()=>{window.removeEventListener('gdpeto-open-saved',open);window.removeEventListener('gdpeto-open-shortcuts',help)}});
 useEffect(()=>{const idle=window.requestIdleCallback??((f:()=>void)=>setTimeout(f,200));idle(preloadScreens)},[]);
 useEffect(()=>{history.scrollRestoration='manual';const pop=()=>{const now=history.state as {gdpetoIndex?:number;gdpOverlay?:boolean}|null,mine=now&&!now.gdpOverlay?rewritten.get(now.gdpetoIndex??-1):undefined;if(mine){rewritten.delete(mine.state.gdpetoIndex);history.replaceState(mine.state,'',mine.url)}/* 14 dec (Pedro: «al retroceder tras el zoom… paginaciones repetidas»): Atrás from the full-screen step only leaves full screen. If pages were turned there, the step below still holds the old page: it takes the page being read. */const was=routeNow.current,land=(history.state as {route?:Route}|null)?.route;if(was?.screen==='viewer'&&was.quiet&&land?.screen==='viewer'&&!land.quiet){const a=was.hit as Hit|undefined,b=land.hit as Hit|undefined;if(a&&b&&a.path===b.path&&(a.position!==b.position||a.pdfPage!==b.pdfPage)){const next={...land,hit:a};history.replaceState({...(history.state as object),route:next},'',routeUrl(next))}}nav.handlePop()};const connection=()=>{setOnline(navigator.onLine);if(navigator.onLine)checkIfStale()};const fresh=()=>checkIfStale();document.addEventListener('visibilitychange',fresh);window.addEventListener('popstate',pop);window.addEventListener('hashchange',pop);nav.ready();window.addEventListener('online',connection);window.addEventListener('offline',connection);if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').then(reg=>{setUpdateRegistration(reg);reg.addEventListener('updatefound',()=>{const worker=reg.installing;worker?.addEventListener('statechange',()=>{if(worker.state==='installed'&&navigator.serviceWorker.controller)markUpdateReady()})})}).catch(()=>{});return()=>{document.removeEventListener('visibilitychange',fresh);window.removeEventListener('popstate',pop);window.removeEventListener('hashchange',pop);window.removeEventListener('online',connection);window.removeEventListener('offline',connection)}},[]);
 // Back to a screen puts it where it was. Its covers and lists arrive after the first frame, so until the page is
 // tall enough the place is kept (2.5 s at most); a touch, wheel or key from the person ends that at once.
 useLayoutEffect(()=>{const target=history.state?.gdpetoScroll||0;window.scrollTo(0,target);if(!target||Math.abs(window.scrollY-target)<2)return;
  let done=false;const main=document.querySelector('main')??document.body,stop=()=>{if(done)return;done=true;grow.disconnect();clearTimeout(limit);for(const k of ['wheel','touchstart','pointerdown','keydown'])removeEventListener(k,stop)};
  const grow=new ResizeObserver(()=>{if(done)return;window.scrollTo(0,target);if(Math.abs(window.scrollY-target)<2)stop()});grow.observe(main);
  const limit=setTimeout(stop,2500);for(const k of ['wheel','touchstart','pointerdown','keydown'])addEventListener(k,stop,{passive:true});return stop},[route]);
 const entryScreen=route.screen==='home'||route.screen==='about';
 const showUpdate=updated&&!gate&&entryScreen,noticeShown=useRef(false);
 useEffect(()=>{if(showUpdate)noticeShown.current=true;else if(updated&&noticeShown.current)setUpdated(false)},[showUpdate,updated]);
 // Automatic updates may reload only an idle, visible entry screen. Reading, editing,
 // publishing, other tabs and the browser's fullscreen session take priority.
 const routeNow=useRef(route);routeNow.current=route;
 useEffect(()=>{
  if(gate||askInstall||!entryScreen)return;
  let timer=0,stopped=false;
  const schedule=(delay=1200)=>{clearTimeout(timer);if(!stopped&&updateState()==='ready')timer=window.setTimeout(attempt,delay)};
  const attempt=()=>{
   if(document.hidden)return;
   if(document.fullscreenElement||history.state?.gdpOverlay||document.activeElement?.matches('input:not([type=checkbox]),textarea,[contenteditable=true]')||document.querySelector('dialog[open],.m3-menu-scrim,.m3-sheet-scrim,.m3-dialog-scrim,.modal-backdrop,.m3-snackbar,.admin-recos')){schedule(1000);return}
   void activateWaiting().then(applied=>{if(!applied)schedule(30_000)});
  };
  const changed=()=>schedule(),unsubscribe=subscribeUpdate(changed);
  const events=['visibilitychange','fullscreenchange','pointerdown','keydown','input'];
  for(const event of events)document.addEventListener(event,changed);
  schedule();return()=>{stopped=true;clearTimeout(timer);unsubscribe();for(const event of events)document.removeEventListener(event,changed)};
 },[route.screen,gate,askInstall]);
 const open=(hit:Hit)=>navigate({screen:'viewer',hit});const search=(preset:SearchPreset)=>navigate({screen:'search',preset});const isViewer=route.screen==='viewer';
 useLayoutEffect(()=>{
  if(route.screen==='viewer')lastViewerHit.current=route.hit as Hit;
  else {lastViewerHit.current=undefined;readerArchive.current=undefined}
 },[route]);
 // Audit 13 dic (tirón ao volver do visor): Resultados queda montada e escondida debaixo do visor, así volver non a constrúe de novo e o sitio é exacto.
 const keptSearch=useRef<Route|null>(null);if(route.screen==='search')keptSearch.current=route;else if(!isViewer)keptSearch.current=null;const kr=keptSearch.current;
 useEffect(()=>{const open=()=>setGate(true);window.addEventListener('gdpeto-open-install',open);return()=>window.removeEventListener('gdpeto-open-install',open)},[]);
 // Nothing is mounted under the installation screen: it would load pictures and take the focus unseen.
 if(gate)return <div className="app"><Suspense fallback={<div className="content" role="status">{tr('Abrindo…','Abriendo…')}</div>}><InstallGate onContinue={()=>setGate(false)}/></Suspense></div>;
 return <div className={'app '+(isViewer?'reading':'')+(isViewer&&route.quiet?' quiet':'')}><a className="skip-link" href="#main" onClick={e=>{e.preventDefault();document.getElementById('main')?.focus()}}>{tr('Saltar ao contido','Saltar al contenido')}</a>{!online&&<div className="connection" role="status"><WifiOff size={16}/>{tr('Sen conexión. Os teus gardados e notas consérvanse; os documentos precisan internet.','Sin conexión. Tus guardados y notas se conservan; los documentos requieren internet.')}</div>}{installOfferOn()&&route.screen==='home'&&online&&<aside className="update-banner" aria-label={tr('Instalación da aplicación','Instalación de la aplicación')}><span>{tr('Instala a aplicación','Instala la aplicación')}</span><button className="text-button" onClick={()=>{if(!document.querySelector('dialog[open]'))setAskInstall(true)}}><Download size={16}/>{'Instalar'}</button></aside>}{showShortcuts&&<Suspense fallback={null}><KeyboardHelp onClose={()=>setShowShortcuts(false)}/></Suspense>}{askInstall&&<AlertDialog title={tr('Instala a app de Galiciana de Peto','Instala la app de Galiciana de Peto')} text={installWhy()} confirm={'Instalar'} dismiss={tr('Agora non','Ahora no')} onConfirm={()=>{setAskInstall(false);openInstall()}} onCancel={()=>setAskInstall(false)}/>}<main id="main" tabIndex={-1}><Suspense fallback={<div className="content route-suspense" role="status">{tr('Abrindo…','Abriendo…')}</div>}>{kr&&<div className={'kept-search'+(route.screen==='search'?'':' away')} inert={route.screen!=='search'||undefined} aria-hidden={route.screen!=='search'||undefined}><KeptSearch active={route.screen==='search'} key={JSON.stringify(kr.preset)} onShowFolder={folder=>navigate({screen:'saved',folder})} preset={kr.preset as SearchPreset||emptyPreset} onHistory={()=>navigate({screen:'history'})} initialForm={Boolean(kr.form)} onBack={back} onOpen={open} onSubmit={(p,fromForm)=>navigate({screen:'search',preset:p},!fromForm)} onFilters={()=>navigate({screen:'search',preset:kr.preset,form:true})} onGuide={()=>navigate({screen:'searchhelp'})} onRecord={r=>navigate({screen:'record',url:r.recordUrl,title:r.title})} pickingStep={kr.picking===true} onPickingStep={on=>on?navigate({...kr,picking:true}):back()}/></div>}{route.screen==='home'?<Home initialArchive={readerArchive.current} initialReading={lastViewerHit.current} onOpen={open} onOpenReco={(hit,guide)=>navigate({screen:'viewer',hit,guide})} onSearch={search} navigate={navigate}/>:route.screen==='search'?null:isViewer?<Viewer onDay={date=>navigate({screen:'day',date,edition:'covers'})} archiveRef={readerArchive} key={(route.hit as Hit)?.path} onShowFolder={folder=>navigate({screen:'saved',folder})} hit={route.hit as Hit} guide={typeof route.guide==='string'?route.guide:undefined} onBack={back} onChange={h=>navigate({screen:'viewer',hit:h,...(route.quiet?{quiet:true}:{})},true)} quiet={Boolean(route.quiet)} onQuiet={q=>{if(q)navigate({...route,quiet:true},true);else if(route.quiet){const{quiet:_,...plain}=route;navigate(plain as Route,true)}}}/>:route.screen==='explore'?<Explore navigate={navigate}/>:route.screen==='history'||route.screen==='reading'?<History onBack={back} onOpen={open} onSearch={search} onSettings={()=>navigate({screen:'about'})}/>:route.screen==='saved'?<Archive restorePosition={backFromViewer} route={route} navigate={navigate} onHome={home} onBack={back} onOpen={open} onSearch={search} onBackup={()=>navigate({screen:'backup'})}/>:route.screen==='backup'?<><BackupScreen onBack={back} onHome={home}/><StorageSafety/></>:['hemeroteca','collections','record','data'].includes(route.screen)?<div className="catalogue-shell"><Catalogue route={route} navigate={navigate} onBack={back} onOpen={open}/></div>:route.screen==='day'?<DayPage coversOnly={route.edition==='covers'} date={String(route.date??'')} onBack={back} onOpen={open} onPick={d=>navigate({screen:'day',date:d},true)}/>:route.screen==='legal'?<Legal onBack={back}/>:route.screen==='searchhelp'?<SearchHelp onBack={back} onSearch={query=>navigate({screen:'search',preset:{...emptyPreset,query}})}/>:route.screen==='about'?<About onBack={back} onLegal={()=>navigate({screen:'legal'})} onHistory={()=>navigate({screen:'history'})} onBackup={()=>navigate({screen:'backup'})} onSearchHelp={()=>navigate({screen:'searchhelp'})}/>:<><PageTitle title={tr('Páxina non atopada','Página no encontrada')} onBack={back}/><div className="content"><button className="button" onClick={home}>{tr('Volver ao inicio','Volver al inicio')}</button></div></>}</Suspense></main>{/* 14 dec (Pedro, «write all»): «Arriba» in every long list, not only Resultados, which has its own */!isViewer&&route.screen!=='search'&&<BackToTop key={route.screen+JSON.stringify(route)} hidden={false}/>}{showUpdate&&<NoticeSnackbar notice={{text:tr(`Actualizouse á versión ${APP_VERSION}`,`Actualizada a la versión ${APP_VERSION}`),long:false}} onClose={()=>setUpdated(false)}/>} {showUpdate?null:<FullscreenOffer initialOffer={!installOfferOn()} bottom={()=>isViewer?(route.quiet?0:(document.querySelector<HTMLElement>('.viewer-bottom')?.offsetHeight??0)):(document.querySelector<HTMLElement>('.bottom-nav')?.offsetHeight??0)}/>}{!isViewer&&<nav className="bottom-nav" aria-label={'Navegación principal'}>{[['home','Buscar'],['explore','Explorar'],['saved',tr('Gardados','Guardados')]].map(([screen,label]:any)=><button key={screen} className={(screen===activeTab(route.screen,route.tab)?'active':'')} onPointerDown={()=>{if(screen==='saved')void Archive.preload().catch(()=>{})}} onClick={()=>{markTabChange();whenSettled(()=>nav.selectTab(screen))}} aria-current={screen===activeTab(route.screen,route.tab)?'page':undefined} aria-keyshortcuts={screen==='home'?'Alt+1':screen==='explore'?'Alt+2':'Alt+3'}><span>{screen==='saved'?<ShellIcon size={24} selected={screen===activeTab(route.screen,route.tab)} still/>:<MaterialIcon name={screen==='home'?'search':'explore'}/>}</span>{label}</button>)}</nav>}</div>
}
function StorageSafety(){const [persistent,setPersistent]=useState<boolean|null>(null),[message,setMessage]=useState('');useEffect(()=>{void navigator.storage?.persisted?.().then(setPersistent)},[]);return <section className="content small storage-safety"><p className="storage-label">{tr('Almacenamento neste navegador','Almacenamiento en este navegador')}</p><p className="muted">{persistent?tr('O navegador non borrará o arquivo para liberar espazo.','El navegador no borrará el archivo para liberar espacio.'):tr('O navegador pode borrar o arquivo se precisa espazo.','El navegador puede borrar el archivo si necesita espacio.')} {tr('Borrar os datos do sitio ou desinstalar o navegador tamén o elimina.','Borrar los datos del sitio o desinstalar el navegador también lo elimina.')}</p>{persistent===false&&navigator.storage?.persist&&<button className="text-button" onClick={async()=>{try{const granted=await navigator.storage.persist();setPersistent(granted);setMessage(granted?tr('O navegador non borrará o arquivo para liberar espazo.','El navegador no borrará el archivo para liberar espacio.'):tr('O navegador non o concedeu. O teu arquivo segue dispoñible; garda unha copia ZIP.','El navegador no lo ha concedido. Tu archivo sigue disponible; guarda una copia ZIP.'))}catch{setMessage(tr('Non se puido consultar o permiso. Garda unha copia ZIP.','No se pudo consultar el permiso. Guarda una copia ZIP.'))}}}>{tr('Pedir ao navegador que non borre o arquivo','Pedir al navegador que no borre el archivo')}</button>}{message&&<p role="status">{message}</p>}</section>}
