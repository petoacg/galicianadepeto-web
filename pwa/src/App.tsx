import {checkIfStale,markUpdateReady,setUpdateRegistration,subscribeUpdate,updateRegistration,updateState} from './updates';
import {keyboardInput} from './layers';
import {tr} from './i18n';
import {useEffect,useLayoutEffect,useRef,useState,Suspense} from 'react';
import {flushSync} from 'react-dom';
import {Search as SearchIcon,Compass,Bookmark,ArrowRight,Info,Newspaper,Library,Database,Download,WifiOff,RefreshCw} from 'lucide-react';
import type {Hit,Route,SearchPreset} from './types';
import {emptyPreset,BASE,identity,thumb,errorText,api} from './api';
import {PageTitle,ShellIcon,Thumbnail,Destination,External,Status,MaterialIcon,TabRootBar,consumeOverlayEntry,whenSettled} from './components';
// Every screen is in the bundle from the start, as in the app: moving between them never
// shows a loading text.
import Search from './Search';
import Viewer from './Viewer';
import Catalogue from './Catalogue';
import Archive from './Archive';
import {FullscreenOffer} from './Fullscreen';
import {InstallGate,installGateWanted,installOfferOn,installWhy,openInstall} from './InstallGate';
import {AlertDialog} from './FolderSheet';
import {describeOrigin,screenKey,screenTitle,settleFocus} from './screenFocus';
/**
 * Changing screen: the new screen is there at once and takes taps from the first frame; it only
 * arrives with a subtle fade (220 ms) and 1/18 of the width of travel (260 ms), from the right going
 * forward and from the left going back, except when returning to search results. No view transition: while one plays, the page is a picture
 * and every tap is lost (Apple: never lock out input). A new change interrupts the arrival.
 * Reduced motion keeps a short fade; the keyboard, nothing. Steps within a screen do not move.
 */
let lastIndex=0,lastScreen='',arriving:Animation[]=[],viaTab=false,backFromViewer=false;
/** The bottom bar asks for the next change: tabs are siblings, so they cross-fade in place. */
const markTabChange=()=>{viaTab=true;setTimeout(()=>{viaTab=false},400)};
const EASE_OUT='cubic-bezier(.23,1,.32,1)';
function withTransition(next:{screen:string},apply:()=>void){
 const index=Number((history.state as {gdpetoIndex?:number}|null)?.gdpetoIndex??0),back=index<lastIndex,changed=next.screen!==lastScreen;
 backFromViewer=back&&lastScreen==='viewer';
 const tab=viaTab;viaTab=false;
 lastIndex=index;lastScreen=next.screen;
 arriving.forEach(a=>a.cancel());arriving=[];
 const main=document.getElementById('main');
 if(!changed||keyboardInput()||typeof main?.animate!=='function'){apply();return}
 const navBefore=!!document.querySelector('.bottom-nav');
 flushSync(apply);
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 // Tabs (video 30 nov): the old 21 px slide with a .92 fade read as a jolt, and sliding implied
 // «forward» between siblings. A tab now fades in place from nothing, quick enough not to wait on.
 if(tab){arriving.push(main.animate([{opacity:0},{opacity:1}],reduce?{duration:120,easing:'linear'}:{duration:160,easing:EASE_OUT}));return}
 arriving.push(main.animate([{opacity:.92},{opacity:1}],reduce?{duration:150,easing:'linear'}:{duration:back?200:220,easing:EASE_OUT}));
 if(!reduce&&!(back&&next.screen==='search'))arriving.push(main.animate([{transform:`translateX(${(back?-1:1)*innerWidth/18}px)`},{transform:'none'}],{duration:back?240:260,easing:EASE_OUT}));
 // The bottom bar stays put between tabs; coming back from the viewer (which has none) it fades in
 // with the screen, same curve and length, so both land on the same frame.
 const nav=document.querySelector<HTMLElement>('.bottom-nav');
 if(nav&&!navBefore)arriving.push(nav.animate([{opacity:0},{opacity:1}],reduce?{duration:150,easing:'linear'}:{duration:back?200:220,easing:EASE_OUT}));
}
import {store,type ArchiveSnapshot} from './storage';
import legal from './legal.json';
import Home from './Home';
import {isLight} from './theme';
import {noteVisit} from './readingHistory';
import {DayPicker,DayPage} from './OnThisDay';
import {About,Legal} from './About';
import History from './History';
import {SearchHelp} from './SearchHelp';
import {activeTab,RootHistoryNavigator,type NavigationState} from './navigation';
function routeFromLocation():Route{try{const p=new URLSearchParams(location.hash.slice(1));const screen=p.get('screen')||'home';if(screen==='viewer'){return {screen,hit:{path:p.get('path')||'',position:Math.max(1,Number(p.get('page'))||1),imageId:p.get('imageId')||undefined,title:p.get('title')||tr('Documento de Galiciana','Documento de Galiciana'),savedQuery:p.get('query')||'',snippets:[]},...(p.get('quiet')?{quiet:true}:{})}}if(screen==='search')return{screen,preset:{...emptyPreset,...JSON.parse(p.get('preset')||'{}')}};return {screen,...Object.fromEntries(p)}}catch{return{screen:'home'}}}
function routeUrl(route:Route){const p=new URLSearchParams({screen:route.screen});if(route.screen==='viewer'){const h=route.hit as Hit;for(const[k,v]of Object.entries({path:h.path,page:h.position,imageId:h.imageId,title:h.title,query:h.savedQuery}))if(v)p.set(k,String(v));if(route.quiet)p.set('quiet','1');}else for(const[k,v]of Object.entries(route))if(k!=='screen'&&v!=null)p.set(k,typeof v==='object'?JSON.stringify(v):String(v));return '#'+p}
/** What a screen wrote about itself while a sheet, dialog or menu was on top: its own step gets it when that one is left. */
const rewritten=new Map<number,{state:NavigationState<Route>;url:string}>();
// Closing the dialog goes back one history entry, which cancels a reload already started: reload after it.
function reloadAfterDialog(){const go=()=>location.reload();if(!(history.state as {gdpOverlay?:boolean}|null)?.gdpOverlay){go();return}window.addEventListener('popstate',()=>setTimeout(go,50),{once:true});setTimeout(go,3000)}
let offeredNotice=false; // the dialog opens once per opening of the app
// The install dialog waits for the first thing the person does in this opening: any button, link, menu or search,
// but not changing tab nor scrolling (Pedro, 30 nov, night). Touching the search field to type does not count;
// searching does. The line at the top is there from the start; updates do not wait.
let actedThisOpening=false;
const ACTION='button,a[href],[role=button],[role=menuitem],[role=tab],summary,select,input[type=checkbox],input[type=radio],input[type=date]';
const acted=()=>{if(actedThisOpening)return;actedThisOpening=true;window.dispatchEvent(new Event('gdp-acted'))};
if(typeof window!=='undefined'){
 window.addEventListener('gdp-results',acted);
 document.addEventListener('click',e=>{const el=(e.target as Element|null)?.closest?.(ACTION);if(!el||el.closest('.bottom-nav,.update-banner,dialog,.skip-link'))return;acted()},true);
}
export default function App(){const [nav]=useState(()=>new RootHistoryNavigator<Route>({state:()=>history.state,locationRoute:routeFromLocation,routeUrl,replace:(state,next)=>{const covered=!!(history.state as {gdpOverlay?:boolean}|null)?.gdpOverlay,url=routeUrl(next);if(covered)rewritten.set(state.gdpetoIndex,{state,url});else rewritten.delete(state.gdpetoIndex);history.replaceState(covered?{...state,gdpOverlay:true}:state,'',url)},push:(state,next)=>{rewritten.delete(state.gdpetoIndex);if(consumeOverlayEntry())history.replaceState(state,'',routeUrl(next));else history.pushState(state,'',routeUrl(next))},go:delta=>{history.go(consumeOverlayEntry()&&delta<0?delta-1:delta)},scroll:()=>window.scrollY,changed:next=>withTransition(next,()=>setRoute(next))},{screen:'home'}));// The screen the app opened on counts as the last one, so a link straight into the viewer does not
 // treat its first page turn as a change of screen (the whole screen would fade in again).
 const [route,setRoute]=useState<Route>(()=>{const first=nav.route;if(!lastScreen)lastScreen=(first as {screen:string}).screen;return first}),[online,setOnline]=useState(navigator.onLine),[update,setUpdate]=useState<ServiceWorkerRegistration>(),[askUpdate,setAskUpdate]=useState(false),[heldOn,setHeldOn]=useState<Route>(),[gate,setGate]=useState(installGateWanted),[install,setInstall]=useState<any>(),[fatal,setFatal]=useState('');
 // The status bar takes the colour of what is under it; reading with the controls hidden, the page's.
 // The status bar takes the colour at the top of the screen, light or dark as the phone is; the reader is always dark.
 const [light,setLight]=useState(isLight);
  useEffect(()=>{const q=matchMedia('(prefers-color-scheme: light)'),change=()=>setLight(isLight());q.addEventListener('change',change);window.addEventListener('gdpeto-theme',change);return()=>{q.removeEventListener('change',change);window.removeEventListener('gdpeto-theme',change)}},[]);
 useEffect(()=>{const top=route.screen==='viewer'?(route.quiet?'#1C1A17':'#162029'):getComputedStyle(document.documentElement).getPropertyValue('--md-surface').trim();document.querySelector('meta[name="theme-color"]')?.setAttribute('content',top)},[route.screen,route.screen==='viewer'&&route.quiet,light]);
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
 useEffect(()=>{history.scrollRestoration='manual';const pop=()=>{const now=history.state as {gdpetoIndex?:number;gdpOverlay?:boolean}|null,mine=now&&!now.gdpOverlay?rewritten.get(now.gdpetoIndex??-1):undefined;if(mine){rewritten.delete(mine.state.gdpetoIndex);history.replaceState(mine.state,'',mine.url)}nav.handlePop()};const connection=()=>{setOnline(navigator.onLine);if(navigator.onLine)checkIfStale()};const prompt=(e:Event)=>{setInstall(e)};const fresh=()=>checkIfStale();const ready=subscribeUpdate(()=>{if(updateState()!=='ready')return;if(performance.now()>3000)setHeldOn(routeNow.current);setUpdate(updateRegistration())});const ask=()=>setAskUpdate(true);window.addEventListener('gdpeto-ask-update',ask);document.addEventListener('visibilitychange',fresh);window.addEventListener('popstate',pop);window.addEventListener('hashchange',pop);nav.ready();window.addEventListener('online',connection);window.addEventListener('offline',connection);window.addEventListener('beforeinstallprompt',prompt);if('serviceWorker'in navigator)navigator.serviceWorker.register('/sw.js').then(reg=>{setUpdateRegistration(reg);reg.addEventListener('updatefound',()=>{const worker=reg.installing;worker?.addEventListener('statechange',()=>{if(worker.state==='installed'&&navigator.serviceWorker.controller)markUpdateReady()})})}).catch(()=>{});return()=>{ready();window.removeEventListener('gdpeto-ask-update',ask);document.removeEventListener('visibilitychange',fresh);window.removeEventListener('popstate',pop);window.removeEventListener('hashchange',pop);window.removeEventListener('online',connection);window.removeEventListener('offline',connection);window.removeEventListener('beforeinstallprompt',prompt)}},[]);
 useLayoutEffect(()=>{window.scrollTo(0,history.state?.gdpetoScroll||0)},[route]);
  // Axustes › Historial de lectura (off by default): one line per work opened in the reader.
  const viewerPath=route.screen==='viewer'?(route.hit as Hit)?.path:undefined;
  useEffect(()=>{if(viewerPath)noteVisit(route.hit as Hit)},[viewerPath]);
 // One notice, one place (Pedro, 30 nov): not installed, it offers installing; installed, a new version. A line at the top and,
 // once each time the app opens, a dialog. Never in the viewer, never over a dialog, sheet or snackbar: it waits until they go.
 // A version that lands while someone is reading waits for the next screen: nothing pushes the text down under their eyes (Emil, 30 nov).
 const routeNow=useRef(route);routeNow.current=route;const quietPage=useRef<unknown>(undefined);
 const notice:'install'|'update'|undefined=installOfferOn()?'install':update&&heldOn!==route?'update':undefined;
 const [actedYet,setActedYet]=useState(actedThisOpening);useEffect(()=>{if(actedYet)return;const done=()=>setActedYet(true);window.addEventListener('gdp-acted',done);return()=>window.removeEventListener('gdp-acted',done)},[actedYet]);
 useEffect(()=>{if(!notice||askUpdate||offeredNotice||route.screen==='viewer'||gate||(notice==='install'&&!actedYet))return;let t=0;const busy=()=>!!document.querySelector('dialog[open],.m3-menu-scrim,.m3-sheet-scrim,.m3-dialog-scrim,.modal-backdrop,.m3-snackbar');const look=()=>{if(offeredNotice)return;if(busy()){t=window.setTimeout(look,1000);return}offeredNotice=true;setAskUpdate(true)};t=window.setTimeout(look,400);return()=>clearTimeout(t)},[notice,askUpdate,route.screen,gate,actedYet]);
 const open=(hit:Hit)=>navigate({screen:'viewer',hit});const search=(preset:SearchPreset)=>navigate({screen:'search',preset});const isViewer=route.screen==='viewer';
 useEffect(()=>{const open=()=>setGate(true);window.addEventListener('gdpeto-open-install',open);return()=>window.removeEventListener('gdpeto-open-install',open)},[]);
 // Nothing is mounted under the installation screen: it would load pictures and take the focus unseen.
 if(gate)return <div className="app"><InstallGate onContinue={()=>setGate(false)}/></div>;
 return <div className={'app '+(isViewer?'reading':'')}><a className="skip-link" href="#main" onClick={e=>{e.preventDefault();document.getElementById('main')?.focus()}}>{tr('Saltar ao contido','Saltar al contenido')}</a>{!online&&<div className="connection" role="status"><WifiOff size={16}/>{tr('Sen conexión. Os teus gardados e notas consérvanse; os documentos precisan internet.','Sin conexión. Tus guardados y notas se conservan; los documentos requieren internet.')}</div>}<div role="status" style={{display:'contents'}}>{notice&&!isViewer&&<div className="update-banner"><span>{notice==='install'?tr('Instala a aplicación','Instala la aplicación'):tr('Nova versión dispoñible','Nueva versión disponible')}</span><button className="text-button" onClick={()=>{if(document.querySelector('dialog[open]'))return;setAskUpdate(true)}}>{notice==='install'?<Download size={16}/>:<RefreshCw size={16}/>}{notice==='install'?tr('Instalar','Instalar'):tr('Actualizar','Actualizar')}</button></div>}</div>{askUpdate&&notice==='install'&&<AlertDialog title={tr('Instala a app de Galiciana de Peto','Instala la app de Galiciana de Peto')} text={installWhy()} confirm={tr('Instalar','Instalar')} dismiss={tr('Agora non','Ahora no')} onConfirm={()=>{setAskUpdate(false);openInstall()}} onCancel={()=>setAskUpdate(false)}/>}{askUpdate&&notice!=='install'&&update&&<AlertDialog title={tr('Hai unha versión nova da aplicación','Hay una versión nueva de la aplicación')} text={tr('Ao actualizar, a aplicación volverá cargar. Garda antes o que esteas escribindo.','Al actualizar, la aplicación se volverá a cargar. Guarda antes lo que estés escribiendo.')} confirm={tr('Actualizar','Actualizar')} dismiss={tr('Agora non','Ahora no')} onConfirm={()=>{setAskUpdate(false);navigator.serviceWorker.addEventListener('controllerchange',reloadAfterDialog,{once:true});update.waiting?.postMessage({type:'ACTIVATE'})}} onCancel={()=>setAskUpdate(false)}/>}<main id="main" tabIndex={-1}><Suspense fallback={<div className="content" role="status">{tr('Abrindo…','Abriendo…')}</div>}>{route.screen==='home'?<Home onOpen={open} onOpenReco={(hit,guide)=>navigate({screen:'viewer',hit,guide})} onSearch={search} navigate={navigate}/>:route.screen==='search'?<Search key={JSON.stringify(route.preset)} preset={route.preset as SearchPreset||emptyPreset} onHistory={()=>navigate({screen:'history'})} initialForm={Boolean(route.form)} onBack={back} onOpen={open} onSubmit={(p,fromForm)=>navigate({screen:'search',preset:p},!fromForm)} onFilters={()=>navigate({screen:'search',preset:route.preset,form:true})} onGuide={()=>navigate({screen:'searchhelp'})} onRecord={r=>navigate({screen:'record',url:r.recordUrl,title:r.title})} pickingStep={route.picking===true} onPickingStep={on=>on?navigate({...route,picking:true}):back()}/>:isViewer?<Viewer key={(route.hit as Hit)?.path} hit={route.hit as Hit} guide={typeof route.guide==='string'?route.guide:undefined} onBack={back} onChange={h=>navigate({screen:'viewer',hit:h,...(route.quiet?{quiet:true}:{})},true)} onHome={home} quiet={Boolean(route.quiet)} onQuiet={q=>{if(q){quietPage.current=(route.hit as Hit)?.position;navigate({...route,quiet:true})}else if(route.quiet){/* Back only if the pushed step is on this very page; after turning pages it would land on the old one. */if(quietPage.current===(route.hit as Hit)?.position)back();else{const{quiet:_,...plain}=route;navigate(plain as Route,true)}}}}/>:route.screen==='explore'?<Explore navigate={navigate}/>:route.screen==='history'||route.screen==='reading'?<History onBack={back} onOpen={open} onSearch={search} onSettings={()=>navigate({screen:'about'})}/>:['saved','backup'].includes(route.screen)?<><Archive restorePosition={backFromViewer} route={route} navigate={navigate} onHome={home} view={route.screen as 'saved'|'backup'} onBack={back} onOpen={open} onSearch={search} onBackup={()=>navigate({screen:'backup'})}/>{route.screen==='backup'&&<StorageSafety/>}</>:['hemeroteca','collections','record','data'].includes(route.screen)?<div className="catalogue-shell"><Catalogue route={route} navigate={navigate} onBack={back} onOpen={open}/></div>:route.screen==='day'?<DayPage date={String(route.date??'')} onBack={back} onOpen={open}/>:route.screen==='legal'?<Legal onBack={back}/>:route.screen==='searchhelp'?<SearchHelp onBack={back} onSearch={query=>navigate({screen:'search',preset:{...emptyPreset,query}})}/>:route.screen==='about'?<About onBack={back} onLegal={()=>navigate({screen:'legal'})} onHistory={()=>navigate({screen:'history'})}/>:<><PageTitle title={tr('Páxina non atopada','Página no encontrada')} onBack={back}/><div className="content"><button className="button" onClick={home}>{tr('Volver ao inicio','Volver al inicio')}</button></div></>}</Suspense></main>{installOfferOn()?null:<FullscreenOffer bottom={()=>isViewer?(route.quiet?0:(document.querySelector<HTMLElement>('.viewer-bottom')?.offsetHeight??0)):(document.querySelector<HTMLElement>('.bottom-nav')?.offsetHeight??0)}/>}{!isViewer&&<nav className="bottom-nav" aria-label={tr('Navegación principal','Navegación principal')}>{[['home',tr('Buscar','Buscar'),SearchIcon],['explore',tr('Explorar','Explorar'),Compass],['saved',tr('Gardados','Guardados'),Bookmark]].map(([screen,label,Icon]:any)=><button key={screen} className={(screen===activeTab(route.screen,route.tab)?'active':'')} onClick={()=>{markTabChange();whenSettled(()=>nav.selectTab(screen))}} aria-current={screen===activeTab(route.screen,route.tab)?'page':undefined}><span><MaterialIcon name={screen==='home'?'search':screen==='explore'?'explore':'bookmarks'}/></span>{label}</button>)}</nav>}</div>
}
function Explore({navigate}:{navigate:(r:Route)=>void}){return <><TabRootBar title={tr('Explorar','Explorar')}/><div className="content explore"><Destination icon={<MaterialIcon name="newspaper" size={28}/>} title={tr('Hemeroteca','Hemeroteca')} description={tr('Periódicos e revistas por título, ano e número.','Periódicos y revistas por título, año y número.')} onClick={()=>navigate({screen:'hemeroteca'})}/><DayPicker onPick={date=>navigate({screen:'day',date})}/><Destination icon={<MaterialIcon name="collections_bookmark" size={28}/>} title={tr('Coleccións','Colecciones')} description={tr('Libros, mapas, fotos, programas de festas.','Libros, mapas, fotos, programas de fiestas.')} onClick={()=>navigate({screen:'collections'})}/><Destination icon={<MaterialIcon name="sell" size={28}/>} title={tr('Índices do catálogo','Índices del catálogo')} description={tr('Materias, autores e lugares.','Materias, autores y lugares.')} onClick={()=>navigate({screen:'data'})}/></div></>}
function StorageSafety(){const [persistent,setPersistent]=useState<boolean|null>(null),[message,setMessage]=useState('');useEffect(()=>{void navigator.storage?.persisted?.().then(setPersistent)},[]);return <section className="content small storage-safety"><h2>{tr('Almacenamento neste navegador','Almacenamiento en este navegador')}</h2><p className="muted">{persistent?tr('O navegador concedeu almacenamento persistente.','El navegador ha concedido almacenamiento persistente.'):tr('O navegador pode liberar datos do sitio se precisa espazo.','El navegador puede liberar datos del sitio si necesita espacio.')} {tr('Borrar os datos do sitio ou desinstalar o navegador pode eliminar o teu arquivo. Conserva unha copia ZIP fóra da aplicación.','Borrar los datos del sitio o desinstalar el navegador puede eliminar tu archivo. Conserva una copia ZIP fuera de la aplicación.')}</p>{persistent===false&&navigator.storage?.persist&&<button className="button secondary" onClick={async()=>{try{const granted=await navigator.storage.persist();setPersistent(granted);setMessage(granted?tr('Almacenamento persistente concedido.','Almacenamiento persistente concedido.'):tr('O navegador non o concedeu. O teu arquivo segue dispoñible; garda unha copia ZIP.','El navegador no lo ha concedido. Tu archivo sigue disponible; guarda una copia ZIP.'))}catch{setMessage(tr('Non se puido consultar o permiso. Garda unha copia ZIP.','No se pudo consultar el permiso. Guarda una copia ZIP.'))}}}>{tr('Solicitar almacenamento persistente','Solicitar almacenamiento persistente')}</button>}{message&&<p role="status">{message}</p>}</section>}
