import {copyReference,reference} from './citation'
import {EASE,motionDuration} from './motion';
import {fullscreenSupported,enterFullscreen,exitFullscreen} from './Fullscreen'
import {ViewerPosition} from './ViewerPosition';
import {keyboardInput} from './layers';
import {holdBackground,tryAgain} from './network';
import {project,rubberband,springFrames} from './spring';
import {tr} from './i18n';
import {Info} from 'lucide-react';
import {Suspense,lazy,useMemo,useEffect,useLayoutEffect,useRef,useState} from 'react';
import type React from 'react';
import type {Hit} from './types';
import {api,BASE,errorText,keyOf,original,thumb} from './api';
import {Status,ShellIcon,MaterialIcon,actionsHintDone,whenSettled} from './components';
import {store,hitKey,type ArchiveSnapshot} from './storage';
import {NoteEditor} from './NoteEditor';
import {FolderSheet,Snackbar,BottomSheet,AlertDialog,savedIn,pageSavedText} from './FolderSheet';
import {imageBytes,jpegDownload,fragmentJpeg,fragmentName,pdfDownload} from './downloads';

import {CROP_GUTTER} from './viewerGeometry';
import type {CropNorm} from './CropFrame';
import type {PinchPreview} from './pinchPreview';
import {anchoredScroll, imageAnchor, clampZoom} from './viewerGeometry';
import {hintedPages} from './pageHints';
import {DocumentSearch,SearchBack} from './DocumentSearch';
import {pageKey,cachedPage,cachedThumbnail,rememberThumbnail,rememberRatio,ratioHint,forgetPage,loadPage,preloadPage,readingDirection,setReadingDirection,TOO_LARGE,type PageImage} from './pageImages';
import {publicationIdentity,longDate} from './publication';
import {cachedWork,knownLabel,rememberWork,pageName,pageNumber,printedLabel,workAhead,workForSearch} from './works';
import {todayLine,todayLineVisible} from './OnThisDay';
import {loadMarks,loadText,NO_MARKS,type Page} from './pageData';
import {adminKey,cachedRecos,draftFor,recoKey,type Zone} from './recoData';
import {Loupe} from './Loupe';
import {noteVisit} from './readingHistory';
/* Overdrive A loads on first use: it is not part of opening a page. */
import type {PdfText} from './PdfReader';
const PdfReader=lazy(()=>import('./PdfReader'));
const Clipping=lazy(()=>import('./Clipping').then(m=>({default:m.Clipping})));
import {GuideCard,ZoneDrawLayer,ZoneMarks,ZonePanel,addToRecoFolder,saveZones,zoneTarget} from './Recomendacions';

// A zoom chosen by a tap or a match moves the page in one continuous motion from where it was
// to where it lands (FLIP on transform), never in a single frame. Size and scroll are already
// final underneath, so a finger landing mid-way just finishes it; no motion with the keyboard
// or with reduced motion.
// `gentle` is the guided arrival at a recommendation's zone: a critically-damped spring with a
// 400 ms response lets the eye follow the page without the old 900 ms wait. Its settle time adapts to distance.
function settleZoom(element:HTMLElement,before:DOMRect,gentle=false){
  if(keyboardInput()||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const after=element.getBoundingClientRect();if(!after.width)return;
  const s=before.width/after.width,dx=before.left-after.left,dy=before.top-after.top;
  if(Math.abs(s-1)<.01&&Math.abs(dx)<1&&Math.abs(dy)<1)return;
  element.getAnimations({subtree:true}).forEach(a=>a.cancel());
  // The page's contents move, never its box: a scaled box shrinks what the viewer can scroll, the
  // browser clamps the scroll, and the page dropped ~90 px before growing (30 nov).
  for(const child of Array.from(element.children)){
   // The marks are an <svg>, which has no offsetLeft: its origin is measured from its box, or it scaled about its own centre and slid off the page.
   const origin=child instanceof HTMLElement?`${-child.offsetLeft}px ${-child.offsetTop}px`:(box=>`${after.left+element.clientLeft-box.left}px ${after.top+element.clientTop-box.top}px`)(child.getBoundingClientRect());
   if(gentle){
    const travel=Math.max(1,Math.abs(dx),Math.abs(dy),Math.abs((s-1)*after.width),Math.abs((s-1)*after.height));
    const {values,duration}=springFrames(0,travel,0,{damping:1,response:.4});
    child.animate(values.map(value=>{const p=Math.max(0,Math.min(1,value/travel)),left=1-p;return {transformOrigin:origin,transform:`translate(${dx*left}px,${dy*left}px) scale(${1+(s-1)*left})`}}),{duration,easing:'linear'});
   }else child.animate([{transformOrigin:origin,transform:`translate(${dx}px,${dy}px) scale(${s})`},{transformOrigin:origin,transform:'none'}],{duration:300,easing:'cubic-bezier(.32,.72,0,1)'});
  }
}
/** The address of this page in the app itself: whoever receives it opens GdPeto on the same page. */
function appLink(){const route=new URLSearchParams(location.hash.slice(1));route.delete('quiet');return location.origin+location.pathname+'#'+route}
/** Audit 9 dec: the screen reader hears where the hit is, not only «1 de 4»: thirds of the page, as a reader would point. */
function whereOnPage(b?:{left:number;top:number;width:number;height:number},size?:[number,number]){
 if(!b||!size||!size[0]||!size[1])return '';
 const cy=(b.top+b.height/2)/size[1],cx=(b.left+b.width/2)/size[0];
 const v=cy<1/3?['arriba','arriba']:cy<2/3?['no medio','en el medio']:['abaixo','abajo'],h=cx<1/3?['á esquerda','a la izquierda']:cx<2/3?['no centro','en el centro']:['á dereita','a la derecha'];
 return tr(`${v[0]}, ${h[0]}`,`${v[1]}, ${h[1]}`);
}
/**
 * While the results are on screen, only the first document's page index is asked for.
 * A plate, or the marks of a page nobody has opened, takes the line from the miniatures
 * and from the page that is actually opened. That page starts in the tap, once.
 */
/** Starts the first document's page index; returns it while it is still on its way, so Results can hold that number's place. */
export function readAhead(hits:Hit[]):Promise<unknown>|undefined{
 if(holdBackground()||!hits[0])return;
 if(cachedWork(hits[0].path)?.pages?.length)return;
 return workForSearch(hits[0].path).catch(()=>{});
}
/** The result under the finger: its page, its index and its marks, started in the tap and shared with the viewer. */
export function primeOpen(hit:Hit,query:string){
 if(holdBackground())return;
 void workForSearch(hit.path).catch(()=>{});
 if(query.trim())loadMarks(hit.path,hit.position,hit.imageId||undefined,query).catch(()=>{});
 if(hit.imageId)preloadPage(hit.path,hit.position,hit.imageId).catch(()=>{});
}
const Passages=lazy(()=>import('./Passages'))
export default function Viewer({onMedia,onDay,archiveRef,hit,onBack,onChange,quiet=false,onQuiet=()=>{},guide,onShowFolder}:{onMedia:(kind:string)=>void;onDay:(date:string)=>void;archiveRef:React.RefObject<ArchiveSnapshot|undefined>;onShowFolder?:(folder:string)=>void;hit:Hit;onBack:()=>void;onChange:(hit:Hit)=>void;quiet?:boolean;onQuiet?:(quiet:boolean)=>void;guide?:string}){
 // The page the viewer was opened on, with the extracts its result showed; another document starts again.
 const origin=useRef({path:hit.path,position:hit.position,imageId:hit.imageId,snippets:hit.snippets});
 if(origin.current.path!==hit.path)origin.current={path:hit.path,position:hit.position,imageId:hit.imageId,snippets:hit.snippets};
 const isOrigin=(position:number,id?:string|null)=>id&&origin.current.imageId?id===origin.current.imageId:position===origin.current.position;
 const [CropFrame,setFrame]=useState<typeof import('./CropFrame').CropFrame>()
 const [kit,setKit]=useState(false),[manual,setManual]=useState(''),[fit,setFit]=useState(0)
 const [clip,setClip]=useState<{blob:Blob;from:DOMRect|null}|null>(null),[cropping,setCropping]=useState(false),[crop,setCrop]=useState<CropNorm|null>(null),[retryCrop,setRetryCrop]=useState(false);const [work,setWork]=useState<any>(),[pageData,setPage]=useState<(Page&{identity:string})>(),[error,setError]=useState(''),[loading,setLoading]=useState(true),[slow,setSlow]=useState(false),[query,setQuery]=useState(hit.savedQuery||''),[applied,setApplied]=useState(hit.offerQuery?'':hit.savedQuery||''),[editor,setEditor]=useState<'document'|'page'>(),[actions,setActions]=useState(false),[note,setNote]=useState(false),[folders,setFolders]=useState<Hit|null>(null),[text,setText]=useState(false),[info,setInfo]=useState(false),[help,setHelp]=useState(false),[download,setDownload]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[offer,setOffer]=useState(false),[goTo,setGoTo]=useState(false),[retryDownload,setRetryDownload]=useState<'JPEG'|'PDF'>(),[goText,setGoText]=useState(''),[snackId,setSnackId]=useState(0),[zoom,setZoom]=useState(1),[natural,setNatural]=useState<[number,number]>(()=>ratioHint(hit.path,hit.imageId||undefined)||[1,1]),[selected,setSelected]=useState(0),[marks,setMarks]=useState(true),[snapshot,setSnapshot]=useState<ArchiveSnapshot>(),[workRetry,setWorkRetry]=useState(0),[workError,setWorkError]=useState(''),[pageError,setPageError]=useState(''),[imageError,setImageError]=useState('');
 const viewport=useRef<HTMLDivElement>(null),cropBarRef=useRef<HTMLDivElement>(null),pointers=useRef(new Map<number,{x:number;y:number}>()),gesture=useRef<{x:number;y:number;left:number;top:number;distance?:number;zoom:number;anchor?:{x:number;y:number};viewLeft?:number;viewTop?:number;moved?:boolean;multi?:boolean}>({x:0,y:0,left:0,top:0,zoom:1});
 // The zoom a pinch is at right now; it reaches state when the pinch ends.
 const zoomLive=useRef(1);
 const pinchPreview=useRef<PinchPreview|null>(null),pinchPreviewApi=useRef<typeof import('./pinchPreview')|null>(null);
 useEffect(()=>{let live=true;void import('./pinchPreview').then(api=>{if(live)pinchPreviewApi.current=api});return()=>{live=false;pinchPreviewApi.current=null}},[]);
 // A zoom animates once React has laid out the new zoom (its frame padding changes with it): measuring before that made the page drop ~90 px first, then jump (30 nov).
 const pendingSettle=useRef<{before:DOMRect;place:()=>void;gentle?:boolean}|null>(null);
 useLayoutEffect(()=>{const p=pendingSettle.current;if(!p)return;pendingSettle.current=null;const el=viewport.current?.querySelector<HTMLElement>('.facsimile');if(!el)return;p.place();settleZoom(el,p.before,p.gentle)},[zoom]);useEffect(()=>{zoomLive.current=zoom},[zoom]);
 useEffect(()=>{setCropping(false);setCrop(null)},[hit.path,hit.position,hit.imageId]);
 const searching=!!editor
 const [documentSeed,seedDocument]=useState(hit.savedQuery)
 const [searchDetails,setSearchDetails]=useState(false);
 useEffect(()=>setSearchDetails(false),[hit.path,hit.position,applied]);
 const [seek,setSeek]=useState<number>()
 const [dismissedOffer,dismissOffer]=useState(false)
 const desk=tr('Mesa de traballo','Mesa de trabajo'),drawHint=tr('Arrastra no texto','Arrastra sobre el texto')
 function closeSearch(){
  setEditor(undefined)
  requestAnimationFrame(()=>{const target=editor==='document'?headerRef.current?.querySelector<HTMLElement>('.doc-lens'):bottomRef.current?.querySelector<HTMLElement>('.match-query,.page-find')
   target?.focus({preventScroll:true})})
 }
 function findDocument(){
  if(editor==='document'){closeSearch();return}
  dismissZoomHint();seedDocument(prev=>prev||applied)
  setEditor('document')
 }
 function findHere(){dismissZoomHint();setQuery(applied);setEditor('page')}
 function applyLocal(value:string){
  setSeek(undefined);setQuery(value);setApplied(value);setMarks(true);setSelected(0);dismissOffer(true)
 }
 function chooseResult(position:number,value:string){
  applyLocal(value);setSeek(position);closeSearch()
  if(position!==hit.position)turnTo(position,0,0,value)
  else void store.rememberReading({...hit,savedQuery:value})
 }
 useEffect(()=>{
  if(!searching)return
  const exit=(e:KeyboardEvent)=>{
   if(e.key==='Escape'&&!e.isComposing&&!document.querySelector('[role=dialog],[role=alertdialog]')){e.preventDefault();closeSearch()}
  }
  window.addEventListener('keydown',exit)
  return ()=>window.removeEventListener('keydown',exit)
 },[editor])
 // 13 dec F9: with a keyboard, ←/→ and Re Pág/Av Pág turn the page and «/» opens document search. Never while
 // typing, inside a sheet or dialog, or zoomed in (there the arrows scroll the page); like every keyboard turn, without motion.
 const keyTurn=useRef<(e:KeyboardEvent)=>void>(()=>{});
 keyTurn.current=e=>{
  if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return;
  const t=e.target as HTMLElement|null;if(t?.closest('input,textarea,select,[contenteditable],[role=dialog],[role=alertdialog],.m3-sheet'))return;
  if(actions||kit||manual||goTo||clip||cropping||marking||personal||text||document.querySelector('.m3-sheet,[role=dialog],[role=alertdialog]'))return;
  if(e.key==='?'){e.preventDefault();window.dispatchEvent(new Event('gdpeto-open-shortcuts'));return}
  if(e.key==='s'||e.key==='S'){e.preventDefault();if(!saving)void toggleSaved();return}
  if(e.key==='f'||e.key==='F'){if(fullscreenSupported()||document.fullscreenElement){e.preventDefault();void(document.fullscreenElement?exitFullscreen():enterFullscreen())}return}
  if(pdfOnly)return;
  if(e.key==='t'||e.key==='T'){e.preventDefault();setText(true);return}
  if(e.key==='n'||e.key==='N'){if(count>1){e.preventDefault();goMatch(true)}return}
  if(e.key==='p'||e.key==='P'){if(count>1){e.preventDefault();goMatch(false)}return}
  const i=pages.findIndex((p:any)=>p.position===hit.position);
  if(e.key==='/'){e.preventDefault();findDocument();return}
  if(searching||zoom>1.02)return;
  if(e.key==='ArrowRight'||e.key==='PageDown'){if(canQueue(1)){e.preventDefault();setQueued(1)}else if(i>=0&&i<pages.length-1){e.preventDefault();void turnTo(pages[i+1].position)}}
  else if(e.key==='ArrowLeft'||e.key==='PageUp'){if(canQueue(-1)){e.preventDefault();setQueued(-1)}else if(i>0){e.preventDefault();void turnTo(pages[i-1].position)}}
 };
 useEffect(()=>{const on=(e:KeyboardEvent)=>keyTurn.current(e);window.addEventListener('keydown',on);return()=>window.removeEventListener('keydown',on)},[]);
 useEffect(()=>{if(!cropping)return;const onKey=(e:KeyboardEvent)=>{if(e.key!=='Escape'||busy)return;e.preventDefault();setCropping(false);setCrop(null)};window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey)},[cropping,busy]);
 const [viewportSize,setViewportSize]=useState<[number,number]>([0,0]),measured=useRef<[number,number]>([0,0]),keyboardHold=useRef(false);
 // The page rests in a fixed frame: centred on the screen and clear of the title bar, as
 // in Android. Showing or hiding the controls never resizes it, so the page never jumps.
 /** The issue's date sits at the end of a long title, where the ellipsis hides it; the page is already in the footer. */
 const issueDate=longDate(publicationIdentity(hit.title||'',hit.parentTitle).date);/* 9 dec: the one date form of Gardados, «15 de xuño de 1930» */
 const [personal,setPersonal]=useState(false),[marksHidden,setMarksHidden]=useState(false),[inkSession,setInkSession]=useState(false),[passagesLoading,setPassagesLoading]=useState(false);
 const [pdfReady,setPdfReady]=useState(false)
 const headerRef=useRef<HTMLElement>(null),[framePad,setFramePad]=useState(64),bottomRef=useRef<HTMLDivElement>(null),[bottomBar,setBottomBar]=useState(0);
 // 15 dec (layout-shift test): read before the first paint too, or the first frame fits the page as if there were no bar and it shrinks ~97 px a moment later.
 const barRead=useRef(false);useLayoutEffect(()=>{if(barRead.current)return;const h=bottomRef.current?.offsetHeight;if(h){barRead.current=true;setBottomBar(b=>Math.max(b,h))}});
 useEffect(()=>{const bar=bottomRef.current;if(!bar)return;const observer=new ResizeObserver(()=>{if(bar.offsetHeight)setBottomBar(h=>Math.max(h,bar.offsetHeight))/* opening the search form hides the bar for a moment; the frame must not follow it */});observer.observe(bar);return()=>observer.disconnect()},[]);
 useEffect(()=>{const header=headerRef.current;if(!header)return;const observer=new ResizeObserver(()=>{if(header.offsetHeight)setFramePad(header.offsetHeight)});observer.observe(header);return()=>observer.disconnect()},[]);
 const tapTimer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
 useEffect(()=>()=>clearTimeout(tapTimer.current),[]);
 /* fix-layout-shift 13 dec: measured before the first paint, so the page is drawn at its fitted size from the start instead of filling the stage for a frame and then shrinking. */useLayoutEffect(()=>{const area=viewport.current;if(!area)return;let previous:[number,number]=[area.clientWidth,area.clientHeight];measured.current=previous;setViewportSize(previous);const observer=new ResizeObserver(()=>{previous=measured.current;const next:[number,number]=[area.clientWidth,area.clientHeight];if(next[0]===previous[0]&&next[1]===previous[1])return;/* 15 dec: while typing a search the keyboard only covers the page: the frame keeps its size, so the page neither shrinks nor jumps back */if(keyboardHold.current&&next[0]===previous[0]&&next[1]<previous[1])return;measured.current=next;const image=area.querySelector<HTMLElement>('.facsimile');const anchor=previous[0]&&previous[1]&&image?.offsetWidth&&image?.offsetHeight?[(area.scrollLeft+previous[0]/2-image.offsetLeft)/image.offsetWidth,(area.scrollTop+previous[1]/2-image.offsetTop)/image.offsetHeight]:null;previous=next;setViewportSize(next);if(anchor)requestAnimationFrame(()=>{const current=area.querySelector<HTMLElement>('.facsimile');if(current)area.scrollTo(current.offsetLeft+anchor[0]*current.offsetWidth-next[0]/2,current.offsetTop+anchor[1]*current.offsetHeight-next[1]/2)})});observer.observe(area);return()=>observer.disconnect()},[]);
 // On a wide screen the page has room to spare across, so it also keeps clear of the bar
 // below; on a phone it stays centred and the bar may lie over its foot, as in Android.
 const wide=viewportSize[0]>=900&&viewportSize[0]>viewportSize[1];
 // 20 dec: the page never changes height or size for anything. The Subliñador and the saved passages do not reserve room under the page.
 const frameBottom=wide?Math.max(framePad,bottomBar):framePad;
 const frameHeight=Math.max(1,viewportSize[1]-framePad-frameBottom);
 // Until its dimensions are known, the silhouette uses the previous page's proportion.
 const ratio=natural[0]>1?natural[0]/natural[1]:1/1.45;
 // 14 dec: while cropping, the page steps in from the sides, so the frame's handles never sit in the system's edge-swipe zone.
 const fitWidth=viewportSize[0]&&viewportSize[1]?Math.min(viewportSize[0]-(cropping?CROP_GUTTER*2:0),frameHeight*ratio):viewportSize[0];
 const [tooLarge,setTooLarge]=useState(false),[imageRetry,setImageRetry]=useState(0),[marksRetry,setMarksRetry]=useState(0);
 const [saving,setSaving]=useState(false),[saveError,setSaveError]=useState('');
 const pages=work?.path===hit.path?work.pages||[]:[];
 // 17 dec (critique F1): the number printed on an image, the one a researcher cites.
 const folios=useMemo(()=>new Map<number,string|undefined>(pages.map((p:{position:number;label?:string})=>[p.position,printedLabel(p.label)])),[pages])
 const printedOf=(image:number)=>folios.has(image)?folios.get(image):knownLabel(hit.path,image);
 // 15 dec: while the page index is on its way nobody knows yet where the work ends, so nothing may say it ends here.
 // The bar stays, the arrows stay live and a turn asked for meanwhile is kept and made as soon as the index arrives.
 const indexPending=work?.path!==hit.path&&!workError,[queued,setQueued]=useState(0);
 const canQueue=(step:number)=>indexPending&&(step>0||hit.position>1);
 // A work Galiciana keeps as one PDF has no page image to draw, and one without recognised text has nothing to ask for.
 // A disc or a film has the shape of a one-page work, but it is heard or watched: its place is a record, not this screen.
 const media:string|undefined=work?.path===hit.path&&work.media||undefined;
 useEffect(()=>{if(media)onMedia(media)},[media]);
 const pdfOnly=work?.path===hit.path?!!work.pdf:!!hit.pdfPage,noText=work?.path===hit.path&&work.hasText===false;
 useEffect(()=>{if(work?.path===hit.path&&pdfOnly&&!hit.pdfPage)onChange({...hit,position:1,pdfPage:1,label:undefined,imageId:pages[0]?.imageId,provisional:false})},[pdfOnly,hit.pdfPage]);
 // ViewerScreen: the image a result names is the page the user asked for. When the page index
 // gives it another number, the number is corrected, never the image (433 → 435).
 const seedPage=hit.imageId?pages.find((p:any)=>p.imageId===hit.imageId):undefined;
 const imageId=seedPage?hit.imageId:pages.find((p:any)=>p.position===hit.position)?.imageId||hit.imageId;
 useEffect(()=>{if(!media&&seedPage&&(seedPage.position!==hit.position||hit.provisional||(!hit.label&&!!printedLabel(seedPage.label)))){if(isOrigin(hit.position,hit.imageId))origin.current.position=seedPage.position;onChange({...hit,position:seedPage.position,label:seedPage.label??hit.label??null,provisional:false,savedQuery:applied||(hit.offerQuery?hit.savedQuery:'')})}},[seedPage?.position,seedPage?.label,hit.provisional,hit.label]);
 // The page image comes decoded from memory when it was read ahead or seen a moment ago;
 // otherwise it is downloaded once and kept, so turning back is instant.
 const currentKey=pageKey(hit.path,hit.position,imageId);
 // The page is drawn only once decoded: no broken image, no alt text, no marks over a hole.
 const [shown,setShown]=useState<{key:string;page:PageImage}>();
 const displayed=shown?.key===currentKey?shown.page:cachedPage(currentKey);
 useLayoutEffect(()=>{if(displayed){rememberRatio('work:'+hit.path,displayed.width,displayed.height);setNatural(n=>n[0]===displayed.width&&n[1]===displayed.height?n:[displayed.width,displayed.height])}},[displayed]);
 useEffect(()=>{
  setImageError('');setTooLarge(false);
  if(pdfOnly||media)return;
  const controller=new AbortController(), {signal}=controller;
  let timer:ReturnType<typeof setTimeout>|undefined;
  const open=async(retry:boolean)=>{
   try{
    const page=await loadPage(hit.path,hit.position,imageId,signal);
    if(!signal.aborted)setShown({key:currentKey,page});
   }catch(e){
    if(signal.aborted)return;
    if((e as Error)?.message===TOO_LARGE){
     setImageError(tr('Non se puido cargar a páxina a tamaño completo.','No se pudo cargar la página a tamaño completo.'));
     setTooLarge(true);
    }else if(retry){
     timer=setTimeout(()=>void open(false),700);
    }else{
     setImageError(tr('Non se puido abrir a páxina.','No se pudo abrir la página.')+' '+tryAgain());
    }
   }
  };
  void open(true);
  return()=>{clearTimeout(timer);controller.abort()};
 },[currentKey,imageRetry,pdfOnly,media]);
 const imageSource=displayed?.url;
 // Ready means this very source has loaded. A flag reset by an effect lost the race with a
 // page already in memory, whose load event came first: the sheet then waited forever.
 const imgRef=useRef<HTMLImageElement>(null),[readySrc,setReadySrc]=useState('');
 const imgReady=!!imageSource&&readySrc===imageSource;
 const [waitingImage,setWaitingImage]=useState(false);
 useEffect(()=>{
  setWaitingImage(false);
  if(imgReady||imageError||pdfOnly)return;
  const timer=setTimeout(()=>setWaitingImage(true),4000);
  return()=>clearTimeout(timer);
 },[currentKey,imgReady,imageError,pdfOnly]);
 // Prefer a miniature already drawn during this visit. Only the opening page or a failed full image requests a fallback.
 const openedId=useRef(hit.imageId),openedPos=useRef(hit.position);
 const standinRef=useRef<HTMLImageElement>(null),[failedMini,setFailedMini]=useState<string>(),[readyMini,setReadyMini]=useState<string>();
 const isOpened=openedId.current?imageId===openedId.current:hit.position===openedPos.current;
 const miniature=!pdfOnly?cachedThumbnail(imageId):undefined;
 const miniUrl=!miniature&&(isOpened||imageError)&&!pdfOnly&&imageId?thumb({imageId}):undefined;
 const standinSrc=miniUrl!==failedMini?miniUrl:undefined;
 const standinOn=!!standinSrc&&readyMini===standinSrc;
 // The list already has this miniature. Resetting a flag in an effect lost that load, and the bars covered it.
 useLayoutEffect(()=>{const img=standinRef.current;if(img?.complete&&img.naturalWidth>0)setReadyMini(standinSrc)},[standinSrc]);
 // «Recomendacións da casa»: the guide shows on the recommended page only, and once closed stays closed.
 const [reco]=useState(()=>guide?cachedRecos()?.items.find(r=>recoKey(r)===guide):undefined);
 const recoHere=!!reco&&reco.path===hit.path&&hit.position===(reco.whole?1:reco.position);
 const [guideOpen,setGuideOpen]=useState(true),[zoneIndex,setZoneIndex]=useState(0),guided=useRef(false);
 // The admin marks zones on their own phone (⋮ › Sinalar), before publishing.
 const [marking,setMarking]=useState(false),[draftZones,setDraftZones]=useState<Zone[]>([]),[draftWhole,setDraftWhole]=useState(false),[draftSel,setDraftSel]=useState(0),[markError,setMarkError]=useState(''),[markSaving,setMarkSaving]=useState(false);
 // A tap on the page while the admin's comment shows takes it away, words and line (30 nov).
 function startMarking(){const d=draftFor(hitKey(hit));setDraftZones(d?.zones??[]);setDraftWhole(!!d?.whole);setDraftSel(0);setMarkError('');setActions(false);setMarking(true)}
 async function finishMarking(){setMarkSaving(true);setMarkError('');try{await saveZones(fullHit,draftZones,draftWhole,imgRef.current);await addToRecoFolder(fullHit);setMarking(false);notify(tr('Zonas gardadas. Publícanse desde Axustes.','Zonas guardadas. Se publican desde Ajustes.'))}catch(e){setMarkError(e instanceof Error&&e.message==='quota'?tr('Non queda sitio neste navegador para gardar as zonas.','No queda sitio en este navegador para guardar las zonas.'):errorText(e))}finally{setMarkSaving(false)}}
 // A wait the eye saw (>120 ms) ends with the stand-in fading over the page; a fast one just shows it.
 const shownAt=useRef(0),[leaving,setLeaving]=useState('');
 useEffect(()=>{shownAt.current=performance.now()},[imageSource]);
 useLayoutEffect(()=>{const img=imgRef.current;if(img&&imageSource&&img.getAttribute('src')===imageSource&&img.complete&&img.naturalWidth>0){setNatural([img.naturalWidth,img.naturalHeight]);setReadySrc(imageSource)}},[imageSource]);
 // «Tal día como hoxe», and only that door: the subtitle says the morning until this cover is sharp.
 // The clock starts at the open and is not restarted when the address arrives. Under 120 ms, the line never shows.
 const toldMorning=useRef(false),waitStart=useRef(0);
 const [morningOn,setMorningOn]=useState(false);
 useEffect(()=>{
  const morning=hit.fromToday;
  const door=!!morning&&morning.path===hit.path&&(morning.imageId??'')===(hit.imageId??'');
  if(!door||toldMorning.current){setMorningOn(false);return}
  if(pdfOnly){toldMorning.current=true;setMorningOn(false);return}
  if(imageError){waitStart.current=0;setMorningOn(false);return}
  if(!waitStart.current)waitStart.current=performance.now();
  const elapsed=performance.now()-waitStart.current;
  if(imgReady){toldMorning.current=true;setMorningOn(false);return}
  if(todayLineVisible({door:true,ready:false,elapsed,told:false,failed:false})){setMorningOn(true);return}
  setMorningOn(false);
  const t=window.setTimeout(()=>setMorningOn(true),120-elapsed);
  return()=>clearTimeout(t);
 },[hit.path,hit.imageId,hit.fromToday,imgReady,imageError,pdfOnly]);
 const pageContext=JSON.stringify([hit.path,hit.position,imageId||'',applied,marksRetry,noText,pdfOnly]);
 const page=pageData?.identity===pageContext?pageData:undefined;
 useEffect(()=>{
  let revision=0;
  const refresh=async()=>{
   const request=++revision;
   try {
    const next=await store.snapshot();
    if(request===revision){archiveRef.current=next;setSnapshot(next)}
   } catch(e){if(request===revision)setError(errorText(e))}
  };
  void refresh();
  const unsubscribe=store.subscribe(()=>void refresh());
  return ()=>{revision++;unsubscribe()};
 },[archiveRef]);
 useEffect(()=>{const controller=new AbortController();const known=cachedWork(hit.path);setWork((previous:any)=>previous?.path===hit.path?previous:known?{...known,path:hit.path}:undefined);setWorkError('');if(known)return()=>controller.abort();// ViewerScreen: Galiciana sometimes fails the first request of a session, so the page
 // index is asked again twice (after 0.7 s and 1.4 s) before giving up.
 void (async()=>{for(let attempt=0;;attempt++){try{const w=await ((attempt===0&&workAhead.get(hit.path))||api('work?path='+hit.path,undefined,controller.signal));if(!Array.isArray(w.pages)||!w.pages.length)throw Error('No page index');return w}catch(e){if(controller.signal.aborted||attempt>=2)throw e;await new Promise(r=>setTimeout(r,700*(attempt+1)))}}})().then(w=>{if(controller.signal.aborted)return;rememberWork(hit.path,w);void store.settleWork(hit.path,w.pages).catch(()=>{});setWork({...w,path:hit.path})}).catch(()=>{if(!controller.signal.aborted)setWorkError(tr('Non se puido consultar o índice de páxinas. Podes seguir lendo esta imaxe. Téntao de novo para recuperar a navegación.','No se pudo consultar el índice de páginas. Puedes seguir leyendo esta imagen. Reintenta para recuperar la navegación.'))});return()=>controller.abort()},[hit.path,workRetry]);
 useEffect(()=>{setZoom(1);setSelected(0);setPage(undefined);{const hint=displayed?[displayed.width,displayed.height] as [number,number]:ratioHint(hit.path,imageId||undefined);if(hint)setNatural(hint)};viewport.current?.scrollTo(0,0);void store.rememberReading(hit).catch(e=>setError(errorText(e)))},[hit.path,hit.position,hit.pdfPage]);
 useEffect(()=>{if(!media&&!hit.imageId&&imageId){const settled={...hit,imageId};void store.rememberReading(settled).catch(()=>{});onChange(settled)}},[hit.path,hit.position,hit.imageId,imageId,media]);
 // Only a search needs the words of the page; the text itself is asked for when it is opened.
 useEffect(()=>{setPageError('');if(!applied.trim()||noText||pdfOnly){setPage({...NO_MARKS,identity:pageContext});setLoading(false);return}const controller=new AbortController();setLoading(true);void loadMarks(hit.path,hit.position,imageId,applied,controller.signal).then(p=>{if(!controller.signal.aborted){setPage({...p,identity:pageContext});setSelected(0)}}).catch(()=>{if(!controller.signal.aborted)setPageError(tr('Non se puido consultar o texto nin as posicións desta páxina. A imaxe segue dispoñible; podes tentar de novo a consulta.','No se pudo consultar el texto ni las posiciones de esta página. La imagen sigue disponible; puedes reintentar la consulta.'))}).finally(()=>{if(!controller.signal.aborted)setLoading(false)});return()=>controller.abort()},[pageContext]);
 const [ocr,setOcr]=useState<{identity:string;text?:string;failed?:boolean}>(),[ocrRetry,setOcrRetry]=useState(0),[copyState,setCopyState]=useState<'idle'|'done'|'failed'>('idle');
 const [pdfText,setPdfText]=useState<PdfText>();
 const ocrIdentity=JSON.stringify([hit.path,hit.position,imageId||'']),ocrNow=ocr?.identity===ocrIdentity?ocr:undefined;
 const textNow=pdfOnly?(pdfText?.page===(hit.pdfPage??1)?pdfText:undefined):ocrNow;
 useEffect(()=>{setCopyState('idle')},[text,textNow?.text]);
 async function copyPageText(){if(!textNow?.text)return;try{await navigator.clipboard.writeText(textNow.text);setCopyState('done')}catch{setCopyState('failed')}}
 useEffect(()=>{if(!text||pdfOnly)return;if(noText){setOcr({identity:ocrIdentity,text:''});return}if(ocrNow&&!ocrNow.failed)return;setOcr(undefined);const controller=new AbortController();loadText(hit.path,hit.position,imageId,controller.signal).then(value=>{if(!controller.signal.aborted)setOcr({identity:ocrIdentity,text:value})}).catch(()=>{if(!controller.signal.aborted)setOcr({identity:ocrIdentity,failed:true})});return()=>controller.abort()},[text,ocrIdentity,ocrRetry,noText,pdfOnly]);
 // The kept turn is made once the index is here, from the page now open; anything else the reader starts forgets it, and so does a failed index.
 const [turnNotice,setTurnNotice]=useState('');
 useEffect(()=>{
  if(!turnNotice)return;
  const timer=setTimeout(()=>setTurnNotice(''),3200);
  return ()=>clearTimeout(timer);
 },[turnNotice]);
 useEffect(()=>{
  if(!queued)return;
  setTurnNotice('');
  if(workError||cropping||marking||personal||searching||zoom>1.02){
   setQueued(0);
   setTurnNotice(tr('Cancelouse o cambio de páxina.','Se canceló el cambio de página.'));
   return;
  }
  if(indexPending)return;
  const target=index>=0?pages[index+queued]:undefined;
  setQueued(0);
  if(target)void turnTo(target.position);
  else setTurnNotice(tr('Non hai máis páxinas nesa dirección.','No hay más páginas en esa dirección.'));
 },[queued,indexPending,workError,cropping,marking,personal,searching,zoom]);
 // Only one announcement above the controls. Pending turns take precedence over the zoom hint.
 const turnStatus=queued>0?tr('Seguinte páxina pendente do índice…','Página siguiente pendiente del índice…')
  :queued<0?tr('Páxina anterior pendente do índice…','Página anterior pendiente del índice…'):turnNotice;
 useEffect(()=>{setQueued(0);setTurnNotice('')},[hit.path]);
 // 15 dec: the search on the page lives while you type. It opens with the keyboard and closes when the
 // keyboard goes (Back, its arrow, a tap on the page), not only with «Buscar»: left open it hid the capsule and nothing closed it.
 useEffect(()=>{keyboardHold.current=searching;const area=viewport.current;if(!searching&&area){const now:[number,number]=[area.clientWidth,area.clientHeight];if(now[0]!==measured.current[0]||now[1]!==measured.current[1]){measured.current=now;setViewportSize(now)}}
  const vv=window.visualViewport;if(!searching||!vv)return;const base=vv.height;let opened=false;
  const positionEditor=()=>bottomRef.current?.style.setProperty('--keyboard-gap',Math.max(0,innerHeight-vv.height-vv.offsetTop)+'px')
  const onResize=()=>{positionEditor();if(vv.height<base-120)opened=true;else if(editor==='page'&&opened&&vv.height>base-60)closeSearch()};
  positionEditor()
  vv.addEventListener('resize',onResize);vv.addEventListener('scroll',positionEditor)
  return ()=>{vv.removeEventListener('resize',onResize);vv.removeEventListener('scroll',positionEditor);bottomRef.current?.style.removeProperty('--keyboard-gap')}},[editor]);
 const retryFailed=()=>{if(workError)setWorkRetry(n=>n+1);if(pageError)setMarksRetry(n=>n+1);if(imageError){forgetPage(currentKey);setShown(undefined);setImageRetry(n=>n+1)}};
 const fromSearch=useRef(hit.savedQuery)
 const knownPages=useMemo(()=>new Set(hintedPages(hit.path,applied,pages)),[hit.path,applied,pages])
 const onMatch=(isOrigin(hit.position,imageId)&&applied===(fromSearch.current||''))||
  !!page?.matchCount||!!page?.alto.matches.length||knownPages.has(hit.position);
 const fullHit={...hit,...(pdfOnly?{pdfPage:hit.pdfPage??1}:{}),imageId,snippets:isOrigin(hit.position,imageId)?origin.current.snippets:[],savedQuery:onMatch?applied||(!dismissedOffer&&hit.offerQuery?hit.savedQuery:''):''};
 const historyLabel=pdfOnly?undefined:printedOf(hit.position)??printedLabel(hit.label);
 useEffect(()=>{noteVisit({...fullHit,label:historyLabel})},[hit.path,hit.position,fullHit.pdfPage,imageId,historyLabel]);
 // While Galiciana is slow (5–8 s a page), «Localizando…» says so after 4 s, and the nearest
 // pages' thumbnails come first: a page still loading shows its own miniature, not grey bars.
 useEffect(()=>{if(!loading){setSlow(false);return}const t=setTimeout(()=>setSlow(true),4000);return()=>clearTimeout(t)},[loading]);
 // Wait for the visible image, then prepare only the next page in the reading direction.
 // A jump stops what was being read ahead for the page left behind: nothing new starts for it.
 useEffect(()=>{
  if(!imgReady||!pages.length||pdfOnly)return;
  const allowed=()=>!document.hidden&&!holdBackground()&&
   !['slow-2g','2g','3g'].includes((navigator as Navigator & {connection?:{effectiveType?:string}}).connection?.effectiveType??'');
  if(!allowed())return;
  const next=pages.find((p:{position:number})=>p.position===hit.position+readingDirection);
  if(!next?.imageId)return;
  let left=false;
  const timer=setTimeout(async()=>{
   if(!allowed())return;
   try{
    await preloadPage(hit.path,next.position,next.imageId!,'ahead');
    if(!left&&allowed()&&applied.trim()&&!noText)await loadMarks(hit.path,next.position,next.imageId,applied);
   }catch{ /* The active page has its own retry path. */ }
  },120);
  return()=>{left=true;clearTimeout(timer)};
 },[imgReady,currentKey,hit.position,pages.length,pdfOnly,applied,noText]);
 // Turning a page is one continuous movement: the page follows the finger, and on release
 // it carries on out while the next one comes in attached to it, even if it is still loading.
 const reduceMotion=typeof matchMedia!=='undefined'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 // While the finger is down the page moves by direct style writes, never by a re-render.
 const [dragSide,setDragSide]=useState(0),dragSideRef=useRef(0),dragRef=useRef(0),peek=useRef<HTMLDivElement|null>(null),swiping=useRef(false),swipeBase=useRef(0);
 const [turn,setTurn]=useState<{id:number;dir:number;from:number;page:PageImage;width:number;velocity:number}|null>(null),turnId=useRef(0),leavingPage=useRef<HTMLDivElement>(null),track=useRef<{x:number;t:number}[]>([]);
 const setDragX=(x:number)=>{dragRef.current=x;const side=x?(x<0?1:-1):0;if(viewport.current)viewport.current.style.transform=x?`translateX(${x}px)`:'';if(peek.current&&side)peek.current.style.transform=`translateX(${x+side*viewportSize[0]}px)`;if(dragSideRef.current!==side){dragSideRef.current=side;setDragSide(side)}};
 /** Stops a spring-back where it is and returns that offset, so a finger can take over from there. */
 const catchPage=()=>{const el=viewport.current;if(!el)return 0;const live=new DOMMatrixReadOnly(getComputedStyle(el).transform).m41;
  el.getAnimations().forEach(a=>{if(!(a instanceof CSSAnimation)&&!(a instanceof CSSTransition))a.cancel()});peek.current?.getAnimations().forEach(a=>a.cancel());el.style.transform=live?`translateX(${live}px)`:'';return live};
 const canTurn=(step:number)=>index>=0&&!!pages[index+step];
 const pageWidth=(w:number,h:number)=>viewportSize[0]?Math.min(viewportSize[0],frameHeight*w/Math.max(1,h)):0;
 useLayoutEffect(()=>{const el=viewport.current,old=leavingPage.current;if(!turn||!el||!old)return;
  const {values,duration}=springFrames(turn.from,-turn.dir*viewportSize[0],turn.velocity,{damping:1,response:.25});
  const outgoing=old.animate(values.map(x=>({transform:`translateX(${x}px)`})),{duration,easing:'linear',fill:'both'});
  const incoming=el.animate(values.map(x=>({transform:`translateX(${x+turn.dir*viewportSize[0]}px)`})),{duration,easing:'linear',fill:'both'});
  incoming.onfinish=()=>setTurn(t=>t?.id===turn.id?null:t);
  return()=>{incoming.cancel();outgoing.cancel()}
 },[turn]);
 function turnTo(target:number|undefined,from=0,velocity=0,term=applied){
  if(target===undefined||target===hit.position)return;
  if(!searching)setSeek(undefined);
  const p=pages.find((x:any)=>x.position===target);if(!p)return;
  const dir=target>hit.position?1:-1,live=catchPage();setReadingDirection(dir);
  if(reduceMotion||keyboardInput()||!displayed||zoomLive.current>1.02){setTurn(null);setDragX(0);change(target,term);return}
  // A turn can be interrupted: the next one starts from where the arriving page is right now.
  setTurn({id:++turnId.current,dir,from:turn?live:from,page:displayed,width:pageWidth(displayed.width,displayed.height),velocity});setDragX(0);change(target,term);
 }const matches=page?.alto?.matches||[],count=matches.length;const savedRow=snapshot?.hits.find(h=>keyOf(h)===keyOf(fullHit)),saved=!!savedRow,inFolders=!!snapshot?.folderMap[keyOf(fullHit)]?.length,savedNote=!!savedRow?.note;const index=pages.findIndex((p:any)=>p.position===hit.position);
 function editPassages(start:boolean){
  setPassagesLoading(start)
  if(start){setInkSession(true);setActions(false);setEditor(undefined);dismissZoomHint();setGuideOpen(false);guideTimer.current()}
  setPersonal(start)
 }
 function change(position:number,term=applied){setPersonal(false);setInkSession(false);setPassagesLoading(false);const p=pages.find((p:any)=>p.position===position);if(p)onChange({...hit,passages:undefined,imageId:p.imageId,position,label:p.label??null,provisional:false,snippets:isOrigin(position,p.imageId)?origin.current.snippets:[],savedQuery:term||(!dismissedOffer&&hit.offerQuery?hit.savedQuery:'')})}
 // ViewerGeometry.focusPageMatch: same fit/zoom rule; browser scroll limits constrain offsets.
 function goMatch(forward:boolean){focusMatch(forward?selected+1:selected-1)}
 useEffect(()=>{
  if(seek===undefined||seek!==hit.position||!imgReady||!page||loading)return
  setSeek(undefined)
  if(count)focusMatch(0)
 },[seek,hit.position,imgReady,page,loading,count])
 function focusMatch(n:number){if(!count)return;const next=(n+count)%count;setSelected(next);const box=matches[next].boxes[0],area=viewport.current,size=page?.alto.pageSize;if(!box||!area||!size||natural[0]<=1)return;const fit=Math.min(area.clientWidth/natural[0],area.clientHeight/natural[1]),widthAtFit=box.width*natural[0]*fit/Math.max(1,size[0]);const targetZoom=Math.min(8,Math.max(zoom,Math.max(2,Math.min(5,area.clientWidth*.65/Math.max(1,widthAtFit)))));const element=area.querySelector<HTMLElement>('.facsimile');if(!element||!fitWidth){setZoom(targetZoom);return}const before=element.getBoundingClientRect();element.parentElement?.classList.toggle('zoomed',targetZoom>1.02);element.style.width=`${fitWidth*clampZoom(targetZoom)}px`;const place=()=>{const scale=element.offsetWidth/size[0];area.scrollTo({left:element.offsetLeft+(box.left+box.width/2)*scale-area.clientWidth/2,top:element.offsetTop+(box.top+box.height/2)*scale-area.clientHeight/2,behavior:'auto'})};place();zoomLive.current=clampZoom(targetZoom);if(clampZoom(targetZoom)===zoom)settleZoom(element,before);else{pendingSettle.current={before,place};setZoom(targetZoom)}}
 // A recommended zone: it fills about two thirds of the width, a little above the middle, so the
 // card below never covers it. The same motion as going to a match.
 function focusZone(n:number,passage?:import('./types').Passage){const z=passage??reco?.zones[n];const area=viewport.current,element=area?.querySelector<HTMLElement>('.facsimile');if(!z||!area||!element||!fitWidth||natural[0]<=1)return;if(!passage)setZoneIndex(n);else dismissZoomHint();const targetZoom=clampZoom(passage?Math.min(1.9,passage.w ? .82/passage.w : 1.65):zoneTarget(z as Zone,{width:area.clientWidth,height:area.clientHeight},natural));const before=element.getBoundingClientRect();element.parentElement?.classList.toggle('zoomed',targetZoom>1.02);element.style.width=`${fitWidth*targetZoom}px`;const place=()=>{area.scrollTo({left:element.offsetLeft+(z.x+z.w/2)*element.offsetWidth-area.clientWidth/2,top:element.offsetTop+(passage?z.y*element.offsetHeight-area.clientHeight*.23:(z.y+z.h/2)*element.offsetHeight-area.clientHeight*.4),behavior:'auto'})};place();zoomLive.current=targetZoom;if(targetZoom===zoom)settleZoom(element,before,true);else{pendingSettle.current={before,place,gentle:true};setZoom(targetZoom)}}
 // The whole page first for a moment, so the reader sees where the fragment sits, then the glide in.
 // Nothing waits on it: a finger on the page before then keeps the page as it is.
 const focusLatest=useRef(focusZone);focusLatest.current=focusZone;const guideTimer=useRef<()=>void>(()=>{});useEffect(()=>()=>guideTimer.current(),[]);
 useEffect(()=>{if(!recoHere||guided.current||!imgReady||!fitWidth||natural[0]<=1)return;guided.current=true;if(!reco!.zones.length)return;const area=viewport.current;let timer=0;const stop=()=>{clearTimeout(timer);area?.removeEventListener('pointerdown',stop)};timer=window.setTimeout(()=>{area?.removeEventListener('pointerdown',stop);focusLatest.current(0)},550);area?.addEventListener('pointerdown',stop);guideTimer.current=stop},[recoHere,imgReady,fitWidth,natural[0]]);
 // OCR arriving or changing never takes control of the reader's zoom/position.
 function commitPinchPreview(){
  const preview=pinchPreview.current;if(!preview)return;
  pinchPreview.current=null;
  pinchPreviewApi.current?.finish(preview,(value,anchor,point)=>applyZoom(value,anchor,point,false));
 }
 function applyZoom(value:number,anchor:{x:number;y:number},point:{x:number;y:number},commit=true){
  const area=viewport.current,element=area?.querySelector<HTMLElement>('.facsimile');if(!area||!element||!fitWidth)return;
  const next=clampZoom(value),width=fitWidth*next,height=width*natural[1]/natural[0];
  const viewportSize={width:area.clientWidth,height:area.clientHeight};
  // The new alignment is needed to capture the image origin; the new width is needed for the real scroll range.
  // Both measurements happen only at the end of a pinch, never while the fingers are moving.
  element.parentElement?.classList.toggle('zoomed',next>1.02);
  const origin={x:element.offsetLeft,y:element.offsetTop};
  element.style.width=`${width}px`;
  const extent={width:area.scrollWidth,height:area.scrollHeight};
  const scroll=anchoredScroll(anchor,point,viewportSize,{width,height},origin,extent);
  area.scrollTo(scroll.x,scroll.y);zoomLive.current=next;if(commit)setZoom(next);
 }
 function zoomTo(value:number,client?:{x:number;y:number}){
  if(!imgReady)return;dismissZoomHint();
  const area=viewport.current,element=area?.querySelector<HTMLElement>('.facsimile');if(!area||!element)return;
  const rect=area.getBoundingClientRect(),image=element.getBoundingClientRect();
  if(!rect.width||!rect.height||!image.width||!image.height)return;
  const point=client?{x:client.x-rect.left,y:client.y-rect.top}:{x:area.clientWidth/2,y:area.clientHeight/2};
  const anchor=imageAnchor({x:rect.left+point.x,y:rect.top+point.y},image);if(clampZoom(value)===zoom){applyZoom(value,anchor,point);return}pendingSettle.current={before:image,place:()=>applyZoom(value,anchor,point,false)};applyZoom(value,anchor,point);
 }
 // The sheet hides the reader from interaction and layout. Apply a menu zoom once its close has settled.
 const menuZoom=useRef<{value:number;key:string}|null>(null);
 function zoomFromMenu(value:number){menuZoom.current={value,key:hitKey(fullHit)};setActions(false)}
 useEffect(()=>{
  if(actions||!menuZoom.current)return;
  const pending=menuZoom.current;menuZoom.current=null;
  let frame=0,cancelled=false;
  const timer=window.setTimeout(()=>whenSettled(()=>{if(!cancelled&&pending.key===hitKey(fullHit))frame=requestAnimationFrame(()=>zoomTo(pending.value))}),0);
  return()=>{cancelled=true;clearTimeout(timer);cancelAnimationFrame(frame)};
 },[actions,hit.path,hit.position,hit.pdfPage]);
 const loupeTimer=useRef<ReturnType<typeof setTimeout>>(undefined),loupeOn=useRef(false),loupeFrame=useRef(0),loupeMove=useRef<((x:number,y:number)=>void)|null>(null),[loupe,setLoupe]=useState<{x:number;y:number;src:string;marks:string;box:DOMRect}|null>(null),pinchPending=useRef<(()=>void)|null>(null),pinchFrame=useRef(0),holdStill=useRef(false),/** The finger landed on the strip of the phone's own Back gesture: it never drags or turns the page. */fromEdge=useRef(false);
 function flushPinch(){cancelAnimationFrame(pinchFrame.current);pinchFrame.current=0;const run=pinchPending.current;pinchPending.current=null;run?.()}
 useEffect(()=>()=>cancelAnimationFrame(pinchFrame.current),[]);
 function startGesture(area:HTMLDivElement){
  flushPinch();
  const values=[...pointers.current.values()],first=values[0];if(!first)return;
  const previous=gesture.current,element=area.querySelector<HTMLElement>('.facsimile');element?.getAnimations({subtree:true}).forEach(a=>a.finish());
  if(values.length>=2&&(swiping.current||turn)){swiping.current=false;catchPage();setTurn(null);setDragX(0)}
  const midpoint=values.length>=2?{x:(values[0].x+values[1].x)/2,y:(values[0].y+values[1].y)/2}:first,view=area.getBoundingClientRect(),currentZoom=clampZoom(element&&fitWidth?element.offsetWidth/fitWidth:zoom),anchor=element?imageAnchor(midpoint,element.getBoundingClientRect()):undefined;
  gesture.current={x:first.x,y:first.y,left:area.scrollLeft,top:area.scrollTop,zoom:currentZoom,distance:values.length>=2?Math.hypot(values[0].x-values[1].x,values[0].y-values[1].y):undefined,anchor,viewLeft:view.left,viewTop:view.top,moved:values.length>=2||previous.moved,multi:values.length>=2||previous.multi};
  if(values.length>=2&&anchor&&pinchPreviewApi.current)pinchPreview.current=pinchPreviewApi.current.begin(area,midpoint,anchor,currentZoom,cropping?document.querySelector<HTMLElement>('.crop-layer'):null)??null;
 }
 function settlePage(velocity:number){
  if(reduceMotion){setDragX(0);return}
  const el=viewport.current,from=dragRef.current,other=peek.current,offset=dragSideRef.current*viewportSize[0];
  if(!el||!from){setDragX(0);return}
  const {values,duration}=springFrames(from,0,velocity);
  const animation=el.animate(values.map(x=>({transform:`translateX(${x}px)`})),{duration,easing:'linear',fill:'both'});
  const neighbour=other?.animate(values.map(x=>({transform:`translateX(${x+offset}px)`})),{duration,easing:'linear',fill:'both'});
  animation.onfinish=()=>{setDragX(0);animation.cancel();neighbour?.cancel()};
 }
 function endPointer(area:HTMLDivElement,id:number,cancelled=false){clearTimeout(loupeTimer.current);if(loupeOn.current){pointers.current.delete(id);area.releasePointerCapture?.(id);if(!pointers.current.size){loupeOn.current=false;cancelAnimationFrame(loupeFrame.current);setLoupe(null);gesture.current={x:0,y:0,left:0,top:0,zoom:1}}return}
  flushPinch();
  if(holdStill.current){const g=gesture.current,point=pointers.current.get(id);if(!point)return;const tap=!cancelled&&!fromEdge.current&&pointers.current.size===1&&!g.moved&&Math.hypot(point.x-g.x,point.y-g.y)<6;pointers.current.delete(id);if(tap){clearTimeout(tapTimer.current);tapTimer.current=setTimeout(()=>onQuiet(!quiet),300)}if(!pointers.current.size){holdStill.current=false;gesture.current={x:0,y:0,left:0,top:0,zoom:1}}return}
  const g=gesture.current,point=pointers.current.get(id);if(!point)return;
  // Android ViewerScreen: a turn needs a fifth of the width and a mostly horizontal drag.
  // A quick flick turns too: what counts is where its momentum would carry the page (Apple).
  const dx=point.x-g.x,dy=point.y-g.y,now=performance.now(),samples=track.current.filter(p=>now-p.t<100)/* a finger that stopped before lifting throws nothing */,a=samples[0],b=samples[samples.length-1],vx=a&&b&&b.t>a.t?(b.x-a.x)/(b.t-a.t):0,thrown=dx+project(vx);track.current=[];
  const side=dx<0?1:-1,far=!cancelled&&Math.abs(dx)>Math.abs(dy)*1.5&&(Math.abs(dx)>area.clientWidth*.22||(Math.sign(thrown)===Math.sign(dx)&&Math.abs(thrown)>area.clientWidth/2)),turns=far&&canTurn(side);
  if(swiping.current&&pointers.current.size===1){swiping.current=false;pointers.current.delete(id);gesture.current={x:0,y:0,left:0,top:0,zoom:1};
   if(turns)turnTo(pages[index+side]?.position,dragRef.current,vx);else{if(far&&canQueue(side))setQueued(side);settlePage(vx)}return}
  // An enlarged page stays at the edge reached by the finger. It never turns there.
  if(pointers.current.size===1&&dragRef.current&&!turn)settlePage(0);
  // A finger that lands on the edge is going Back: it is not a tap on the page.
  if(!cancelled&&!fromEdge.current&&pointers.current.size===1&&!g.moved&&Math.hypot(point.x-g.x,point.y-g.y)<6){clearTimeout(tapTimer.current);tapTimer.current=setTimeout(()=>onQuiet(!quiet),300)}
  pointers.current.delete(id);
  if(pointers.current.size<2)commitPinchPreview();
  // The pinch settles into state once, when it ends.
  if(pointers.current.size<2&&zoomLive.current!==zoom)setZoom(zoomLive.current);
  if(pointers.current.size)startGesture(area);else gesture.current={x:0,y:0,left:0,top:0,zoom:1};
 }
 const [undo,setUndo]=useState(false),[show,setShow]=useState(''),[askRemove,setAskRemove]=useState<Hit|null>(null),snackTarget=useRef<Hit|null>(null),snackFromNote=useRef(false);
 // ViewerScreen.toggleFavorite: saving is one act and filing stays one tap away in the
 // snackbar («Páxina gardada · Organizar»); removing is one tap and reversible («Desfacer»).
 async function toggleSaved(fromSheet=false){
  if(saving)return;setSaving(true);setSaveError('');actionsHintDone();
  // 6 dec: a page with a note asks first (the note goes with it); a fresh save offers the cartafol you were just in.
  try{const snap=await store.snapshot(),key=hitKey(fullHit),note=snap.notes[key]??'',savedPage=snap.hits.find(h=>hitKey(h)===key);
   if(savedPage&&note.trim()){if(fromSheet)setActions(false);setAskRemove({...savedPage,note});return}
   const added=await store.toggleSaved(fullHit);
   if(added){if(fromSheet)setActions(false);notify(pageSavedText(),{organize:true,page:fullHit})}else notify(tr('Páxina quitada de Gardados','Página quitada de Guardados'),{undo:true,page:savedPage??fullHit})
  }catch(e){if(fromSheet)setSaveError(errorText(e));else setError(errorText(e))}finally{setSaving(false)}}
 function notify(text:string,options:{undo?:boolean;organize?:boolean;show?:string;page?:Hit;note?:boolean}={}){snackTarget.current=options.page??null;snackFromNote.current=!!options.note;setMessage(text);setUndo(!!options.undo);setOffer(!!options.organize);setShow(options.show&&onShowFolder?options.show:'');setSnackId(n=>n+1)}
 function startCrop(){
  const img=cropImage.current,view=pdfOnly?document.querySelector('.pdf-reader-pages'):viewport.current;
  if(!img||!view||!(pdfOnly?pdfReady:imgReady&&!imageError))return;
  const ir=img.getBoundingClientRect(),vr=view.getBoundingClientRect();
  const headerBottom=headerRef.current?.getBoundingClientRect().bottom??vr.top;
  const barTop=pdfOnly?vr.bottom:bottomRef.current?.getBoundingClientRect().top??vr.bottom;
  const left=Math.max(ir.left,vr.left),topEdge=Math.max(ir.top,headerBottom),right=Math.min(ir.right,vr.right),bottomEdge=Math.min(ir.bottom,barTop);
  const w=Math.max(0,right-left),h=Math.max(0,bottomEdge-topEdge);
  const next=w<1||h<1||ir.width<1||ir.height<1?{x:0,y:0,w:1,h:1}:{x:(left-ir.left)/ir.width,y:(topEdge-ir.top)/ir.height,w:Math.min(1,w/ir.width),h:Math.min(1,h/ir.height)};
  next.x=Math.max(0,Math.min(1-next.w,next.x));next.y=Math.max(0,Math.min(1-next.h,next.y));
  setActions(false);setEditor(undefined);if(quiet)onQuiet(false);setRetryCrop(false);setCrop(next);setCropping(true);
 }
 useEffect(()=>{
  if(CropFrame||(!kit&&!cropping))return
  let active=true
  import('./CropFrame').then(m=>{if(active)setFrame(()=>m.CropFrame)}).catch(()=>{
   if(active&&cropping){setCropping(false);setCrop(null);notify(tr('Non se puido abrir o recorte.','No se pudo abrir el recorte.')+' '+tryAgain())}
  })
  return ()=>{active=false}
 },[kit,cropping,CropFrame])
 const cropCaption=useRef(true),cropLink=useRef(false)
 const cropImage=pdfOnly?{current:document.querySelector<HTMLCanvasElement>('.pdf-paper canvas')}:imgRef;
 const fragmentIdentity=publicationIdentity(hit.title||'',hit.parentTitle);
 const fragmentTitle=fragmentIdentity.shortTitle||'Documento';
 const fragmentMeta=[issueDate,fragmentIdentity.issue,pageName(fullHit)].filter(Boolean).join(' · ');
 const fragmentCite=[fragmentTitle,fragmentMeta].filter(Boolean).join(' · ');
 async function runFragment(caption=cropCaption.current,link=cropLink.current){
  cropLink.current=link;
  cropCaption.current=caption;
  const img=cropImage.current;
  if(busy||!crop||!img)return;
  const box=img.getBoundingClientRect();
  const naturalAspect=img instanceof HTMLCanvasElement?img.width/img.height:img.naturalWidth/img.naturalHeight,shownAspect=box.width/box.height;
  if(!box.width||!box.height||Math.abs(naturalAspect-shownAspect)/naturalAspect>0.02){
   setRetryCrop(true);notify(tr('Non se puido recortar: a imaxe en pantalla non coincide co orixinal.','No se pudo recortar: la imagen en pantalla no coincide con el original.'));return;
  }
  const title=fragmentTitle;
  const meta=fragmentMeta;
  setBusy(true);setError('');setRetryCrop(false);setUndo(false);setOffer(false);setRetryDownload(undefined);
  setMessage(tr('Preparando o recorte…','Preparando el recorte…'));setSnackId(n=>n+1);
  let bitmap:ImageBitmap|undefined;
  try{
   if(img instanceof HTMLCanvasElement)bitmap=await createImageBitmap(img)
   else{
   const src=img.currentSrc||img.src;
   const same=src.startsWith('blob:')||src.startsWith(location.origin);
   const response=same?await fetch(src):undefined;
   if(response&&!response.ok)throw Error(tr('Non se puido ler a imaxe da páxina.','No se pudo leer la imagen de la página.'));
   const bytes=response?new Uint8Array(await response.arrayBuffer()):await imageBytes(fullHit);
   bitmap=await createImageBitmap(new Blob([bytes as BlobPart]));
   }
   const decoded=bitmap.width/bitmap.height;
   if(Math.abs(naturalAspect-decoded)/naturalAspect>0.02)throw Error(tr('Non se puido recortar: a imaxe en pantalla non coincide co orixinal.','No se pudo recortar: la imagen en pantalla no coincide con el original.'));
   const blob=await fragmentJpeg(bitmap,{width:bitmap.width,height:bitmap.height},{x:crop.x*bitmap.width,y:crop.y*bitmap.height,width:crop.w*bitmap.width,height:crop.h*bitmap.height},title,meta,caption,link?original(fullHit):'');
   // Overdrive A: the cut lifts off the page as a clipping, from where the frame was.
   const from=document.querySelector('.crop-frame')?.getBoundingClientRect()??null;
   setCropping(false);setCrop(null);setMessage('');setClip({blob,from});
  }catch(e){setRetryCrop(true);notify(tr(`Non se puido recortar o fragmento. ${errorText(e)}`,`No se pudo recortar el fragmento. ${errorText(e)}`))}
  finally{bitmap?.close();setBusy(false)}
 }
 async function runDownload(kind:'JPEG'|'PDF',target:Hit=fullHit){setBusy(true);setError('');setMessage(tr(`Descargando a páxina ${target.pdfPage??target.position}…`,`Descargando la página ${target.pdfPage??target.position}…`));setUndo(false);setOffer(false);setRetryDownload(undefined);setSnackId(n=>n+1);try{if(kind==='JPEG')await jpegDownload(target);else await pdfDownload([target]);notify(tr(`Páxina ${target.pdfPage??target.position} gardada nas descargas do navegador`,`Página ${target.pdfPage??target.position} guardada en las descargas del navegador`))}catch(e){notify(tr(`Non se puido descargar a páxina. ${errorText(e)}`,`No se pudo descargar la página. ${errorText(e)}`),{page:target});setRetryDownload(kind)}finally{setBusy(false)}}
 const retryHere=!loading&&!noText&&!!page&&!count&&(page.alto.status==='UNAVAILABLE'||!!page.ocrFailed);
 const searchStatus=!applied||loading||count||!page?null:noText?tr('Esta páxina non ten texto recoñecido dispoñible.','Esta página no tiene texto reconocido disponible.'):page?.alto.status==='UNAVAILABLE'?tr('Non se puideron consultar as posicións das palabras. Podes tentalo de novo ou ler o texto.','No se pudieron consultar las posiciones de las palabras. Puedes reintentar o leer el texto.'):page?.alto.status==='INVALID'?tr('As posicións desta páxina non permiten un marcado fiable. Podes consultar o texto.','Las posiciones de esta página no permiten un marcado fiable. Puedes consultar el texto.'):page?.ocrFailed?tr('Non se puido consultar o texto desta páxina. Podes tentalo de novo.','No se pudo consultar el texto de esta página. Puedes reintentar.'):page?.matchCount?tr('Hai coincidencias no texto, pero non se localizaron sobre a imaxe. O texto e as súas posicións poden diferir.','Hay coincidencias en el texto, pero no se han localizado sobre la imagen. El texto y sus posiciones pueden diferir.'):page?.alto.status==='EMPTY'?tr('Esta páxina non ten palabras con posicións dispoñibles.','Esta página no tiene palabras con posiciones disponibles.'):null;
 const actionIcon=(name:string,filled=true)=><MaterialIcon name={name} filled={filled}/>;
 // Pinch zoom is the phone's way, as in Android; only a mouse gets the zoom buttons.
 const fineMouse=typeof matchMedia!=='undefined'&&matchMedia('(pointer: fine)').matches;
 const [zoomHint,setZoomHint]=useState(()=>{try{return localStorage.getItem('gdp_zoom_hint')!=='1'}catch{return false}});
 const dismissZoomHint=()=>setZoomHint(shown=>{if(!shown)return shown;try{localStorage.setItem('gdp_zoom_hint','1')}catch{}return false});
 const zoomHintPage=useRef(hit.position),zoomHintShown=useRef(false);
 useEffect(()=>{if(imgReady&&zoomHint)zoomHintShown.current=true},[imgReady,zoomHint]);
 // Shown once and briefly: it leaves on its own after five seconds.
 useEffect(()=>{if(!(imgReady&&zoomHint))return;const t=setTimeout(dismissZoomHint,5000);return()=>clearTimeout(t)},[imgReady,zoomHint]);
 useEffect(()=>{if(zoomHintPage.current===hit.position)return;zoomHintPage.current=hit.position;if(zoomHintShown.current)dismissZoomHint()},[hit.position]);
 const folio=printedOf(hit.position)??printedLabel(hit.label)
 const capsulePrinted=folio!==String(hit.position)?folio:undefined;
 const pageTotal=pages.length||'…';
 const printedDescription=capsulePrinted?tr(`Páxina ${capsulePrinted} segundo Galiciana, imaxe ${hit.position} de ${pageTotal}`,`Página ${capsulePrinted} según Galiciana, imagen ${hit.position} de ${pageTotal}`):undefined;
 const capsuleText=capsulePrinted
  ?tr(`Páx. ${capsulePrinted} · ${hit.position}/${pageTotal}`,`Pág. ${capsulePrinted} · ${hit.position}/${pageTotal}`)
  :tr(`Páx. ${hit.position} / ${pageTotal}`,`Pág. ${hit.position} / ${pageTotal}`);
 // 17 dec (critique F1): «Ir á páxina» takes the printed number when the work has it; otherwise the image's.
 const printedHit=goText?pages.find((p:any)=>printedLabel(p.label)===goText)?.position:undefined,wanted=printedHit??Number(goText),goValid=!!goText&&Number.isInteger(wanted)&&wanted>=1&&wanted<=pages.length,anyPrinted=pages.some((p:any)=>printedLabel(p.label)&&printedLabel(p.label)!==String(p.position));
 const cropPinch=useRef<{distance:number;zoom:number;anchor:{x:number;y:number};viewLeft:number;viewTop:number}|null>(null);
 function cropFocus(){
  const area=viewport.current,img=imgRef.current;
  if(!area||!img||!crop)return;
  const view=area.getBoundingClientRect(),shown=img.getBoundingClientRect();
  const anchor={x:crop.x+crop.w/2,y:crop.y+crop.h/2};
  const cx=shown.left+anchor.x*shown.width,cy=shown.top+anchor.y*shown.height;
  const top=(headerRef.current?.getBoundingClientRect().bottom??view.top)+8;
  const bottom=(cropBarRef.current?.getBoundingClientRect().top??view.bottom)-8;
  const left=view.left+24,right=view.right-24;
  return {anchor,point:{x:Math.min(right,Math.max(left,cx))-view.left,y:Math.min(bottom,Math.max(top,cy))-view.top}};
 }
 function onCropPinch(gesture:{phase:'start'|'move'|'end';distance:number;x:number;y:number}){
  const area=viewport.current,img=imgRef.current;if(!area||!img||!fitWidth)return;
  const view=area.getBoundingClientRect();
  if(gesture.phase==='start'){
   const image=img.getBoundingClientRect();cropPinch.current={distance:Math.max(1,gesture.distance),zoom:zoomLive.current,anchor:imageAnchor({x:gesture.x,y:gesture.y},image),viewLeft:view.left,viewTop:view.top};
   if(pinchPreviewApi.current)pinchPreview.current=pinchPreviewApi.current.begin(area,{x:gesture.x,y:gesture.y},cropPinch.current.anchor,zoomLive.current,document.querySelector<HTMLElement>('.crop-layer'))??null;
   return;
  }
  if(gesture.phase==='end'){cropPinch.current=null;commitPinchPreview();if(zoomLive.current!==zoom)setZoom(zoomLive.current);return}
  const g=cropPinch.current;if(!g)return;
  const next=g.zoom*gesture.distance/g.distance,point={x:gesture.x-g.viewLeft,y:gesture.y-g.viewTop};
  if(pinchPreview.current)pinchPreviewApi.current?.update(pinchPreview.current,next,point);else applyZoom(next,g.anchor,point,false);
 }
 function onCropZoomAt(){const focus=cropFocus();if(focus)applyZoom(zoomLive.current>1?1:2.5,focus.anchor,focus.point)}
 function onCropWheel(_x:number,_y:number,deltaY:number){const focus=cropFocus();if(focus)applyZoom(zoom*Math.exp(-deltaY*.01),focus.anchor,focus.point)}
 /** Where a finger lands on the page. The leaving page of a turn hands its touches here too (see turn-layer). */
 function pointerDown(area:HTMLDivElement,e:{pointerId:number;clientX:number;clientY:number;pointerType:string}){if(cropping)return;clearTimeout(tapTimer.current);area.setPointerCapture(e.pointerId);if(!pointers.current.size){holdStill.current=!imgReady;fromEdge.current=e.pointerType==='touch'&&(e.clientX<=CROP_GUTTER||e.clientX>=innerWidth-CROP_GUTTER)}if(holdStill.current){pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});gesture.current={x:e.clientX,y:e.clientY,left:area.scrollLeft,top:area.scrollTop,zoom:zoomLive.current,moved:false};return}if(!pointers.current.size){track.current=[{x:e.clientX,t:performance.now()}];if(!turn&&dragRef.current)setDragX(catchPage())}pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});startGesture(area);
  // Overdrive C (12 dec): a finger held still on the page for 450 ms brings up a reading loupe over it.
  clearTimeout(loupeTimer.current);if(e.pointerType==='touch'&&pointers.current.size===1&&imgReady){const id=e.pointerId;loupeTimer.current=setTimeout(()=>{const g=gesture.current,pt=pointers.current.get(id),img=imgRef.current;if(!pt||!img||pointers.current.size!==1||g.moved||swiping.current)return;loupeOn.current=true;navigator.vibrate?.(6);setLoupe({x:pt.x,y:pt.y,src:img.currentSrc||img.src,marks:img.parentElement?.querySelector('.ocr-overlay')?.outerHTML??'',box:img.getBoundingClientRect()})},450)}}
 const kitName=tr('Estoxo','Estuche'),penName=tr('Subliñador','Subrayador')
 const sourceHit={...fullHit,label:pdfOnly?fullHit.label:printedOf(hit.position)??printedLabel(hit.label)}
 const canInk=pdfOnly?pdfReady:imgReady&&!imageError
 const hasInk=!!savedRow?.passages?.length
 function clearKitHandoff(){document.querySelectorAll('[data-kit-handoff]').forEach(el=>el.remove())}
 function kitHandoff(button:HTMLElement){
  if(keyboardInput()||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  let copy:HTMLElement|undefined;
  try{
   const scrim=button.closest<HTMLElement>('.m3-sheet-scrim');if(!scrim)return;
   const sheet=scrim.querySelector<HTMLElement>('.m3-sheet'),veil=scrim.querySelector<HTMLElement>('.m3-sheet-veil');
   copy=scrim.cloneNode(true) as HTMLElement;copy.dataset.kitHandoff='';copy.setAttribute('aria-hidden','true');copy.setAttribute('inert','');
   copy.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'));
   const copySheet=copy.querySelector<HTMLElement>('.m3-sheet'),copyVeil=copy.querySelector<HTMLElement>('.m3-sheet-veil');
   if(copySheet&&sheet){const style=getComputedStyle(sheet);Object.assign(copySheet.style,{animation:'none',transition:'none',transform:style.transform,opacity:style.opacity})}
   if(copyVeil&&veil){Object.assign(copyVeil.style,{animation:'none',transition:'none',opacity:getComputedStyle(veil).opacity})}
   Object.assign(copy.style,{pointerEvents:'none',zIndex:'79'});scrim.parentElement?.append(copy);
   const ghost=copy;copy.animate([{opacity:1},{opacity:0}],{duration:motionDuration('--motion-handoff',220),easing:EASE.out,fill:'forwards'}).finished.then(()=>ghost.remove(),()=>ghost.remove());
  }catch{copy?.remove()}
 }
 function highlight(){setKit(false);editPassages(true)}
 function copySource(){setKit(false);setActions(false);void copyReference(sourceHit,notify,setManual)}
 async function copyText(value:string){
  try{await navigator.clipboard.writeText(value);notify(tr('Ligazón copiada','Enlace copiado'))}catch{setManual(value)}
 }
 const pageIcon=<svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M11 21H4V3H14L19 8V10M13 3V9H19 M18 15a4 4 0 1 1-8 0 4 4 0 1 1 8 0M17 18L21 22"/></svg>
 const localButton=!applied&&<button className="icon-button page-find" disabled={personal} aria-label={tr('Buscar na páxina','Buscar en la página')} onClick={findHere}>{pageIcon}</button>
 const tools=<div className="research-tools">
 <button className={'icon-button pen'+(hasInk&&!personal?' ink':'')+(passagesLoading?' passage-loading-button':'')} disabled={!canInk} onClick={()=>personal?editPassages(false):highlight()} aria-pressed={personal} aria-label={passagesLoading?tr('Abrindo o Subliñador…','Abriendo el Subrayador…'):penName} aria-busy={passagesLoading||undefined} title={penName}>{actionIcon('edit',false)}{!pdfOnly&&<span>{penName}</span>}{passagesLoading&&<span className="m3-linear-progress passage-load-progress" aria-hidden="true"/>}</button>
 <button className="icon-button open-kit" disabled={personal} aria-haspopup="dialog" aria-expanded={kit} aria-label={kitName} title={kitName} onClick={()=>{clearKitHandoff();setKit(true);dismissZoomHint()}}>
 <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><rect x="2.5" y="6" width="19" height="13" rx="3"/><path d="M3 11h18m-12 0v3M8 6V5q0-2 2-2h4q2 0 2 2v1"/></svg>{!pdfOnly&&<span>{kitName}</span>}
 </button></div>
 function cropZone(z:import('./types').Passage){startCrop();setCrop({...z})}
 return <div className={'viewer native-viewer '+(quiet?'quiet':'')+(cropping?' cropping':'')+(clip?' clipping':'')+(personal?' drawing':'')} style={{'--frame-pad':`${framePad}px`,'--frame-bottom':`${frameBottom}px`,'--guide-height':`${bottomBar}px`} as React.CSSProperties}>
 <div className="viewer-viewport" aria-hidden={pdfOnly||undefined} inert={pdfOnly||undefined} ref={viewport} style={{touchAction:imgReady?undefined:'none'}} tabIndex={0} onContextMenu={e=>{/* audit 12 dec: Chrome on Android opens its image menu on a held finger, just as the loupe comes up; a mouse keeps its menu */const kind=(e.nativeEvent as PointerEvent).pointerType;if(kind==='touch'||(!kind&&loupeOn.current))e.preventDefault()}} role="group" aria-label={fineMouse?tr('Imaxe dixitalizada. Usa os controis de zoom ou arrastra para desprazarte.','Imagen digitalizada. Usa los controles de zoom o arrastra para desplazarte.'):tr('Imaxe dixitalizada. Pellizca ou toca dúas veces para achegar; arrastra para desprazarte.','Imagen digitalizada. Pellizca o toca dos veces para acercar; arrastra para desplazarte.')} onKeyDown={e=>{if(cropping){if(e.key==='Escape'){e.preventDefault();setCropping(false);setCrop(null)}else if(e.key==='+'||e.key==='='){e.preventDefault();zoomTo(zoom*1.3)}else if(e.key==='-'){e.preventDefault();zoomTo(zoom/1.3)}return}if(e.key==='Enter'){e.preventDefault();onQuiet(!quiet)}if(e.key==='+'){e.preventDefault();zoomTo(zoom*1.3)}if(e.key==='-'){e.preventDefault();zoomTo(zoom/1.3)}}} onWheel={e=>{if(e.ctrlKey){e.preventDefault();zoomTo(zoom*Math.exp(-e.deltaY*.01),{x:e.clientX,y:e.clientY});return}if(cropping)return}} onPointerDown={e=>{if(!personal)pointerDown(e.currentTarget,e)}} onPointerMove={e=>{
  if(loupeOn.current){const x=e.clientX,y=e.clientY;cancelAnimationFrame(loupeFrame.current);/* audit 12 dec: only the lens follows the finger; the viewer is not drawn again on every frame */loupeFrame.current=requestAnimationFrame(()=>loupeMove.current?.(x,y));return}
  if(cropping)return;
  if(!pointers.current.has(e.pointerId))return;
  pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(holdStill.current){const g=gesture.current,dx=e.clientX-g.x,dy=e.clientY-g.y;if(Math.hypot(dx,dy)>=6)g.moved=true;
   // 14 dec: right after a turn the arriving page is still loading, and a swipe then was lost. Turning needs no
   // image (the next page comes in attached even while it loads), so a clearly horizontal drag becomes a swipe; pan, pinch and the loupe still wait for the image.
   if(pointers.current.size!==1||fromEdge.current||zoomLive.current>1.02||Math.abs(dx)<=8||Math.abs(dx)<=Math.abs(dy))return;
   holdStill.current=false;track.current=[{x:g.x,t:performance.now()}]}
  const values=[...pointers.current.values()],g=gesture.current,area=e.currentTarget;
  if(values.length>=2&&g.distance&&g.anchor&&imgReady){dismissZoomHint();
   const distance=Math.hypot(values[0].x-values[1].x,values[0].y-values[1].y);
   // Preview with a compositor transform. The page's real layout and scroll range update once on release.
   const next=g.zoom*distance/g.distance,anchor=g.anchor,point={x:(values[0].x+values[1].x)/2-(g.viewLeft??area.getBoundingClientRect().left),y:(values[0].y+values[1].y)/2-(g.viewTop??area.getBoundingClientRect().top)};
   pinchPending.current=()=>{if(pinchPreview.current)pinchPreviewApi.current?.update(pinchPreview.current,next,point);else applyZoom(next,anchor,point,false)};if(!pinchFrame.current)pinchFrame.current=requestAnimationFrame(flushPinch);
  }else if(values.length===1){const dx=e.clientX-g.x,dy=e.clientY-g.y;if(Math.hypot(dx,dy)>=6)g.moved=true;
   if(zoomLive.current<=1.02&&(swiping.current||(!fromEdge.current&&Math.abs(dx)>8&&Math.abs(dx)>Math.abs(dy)))){if(!swiping.current){swipeBase.current=catchPage();setTurn(null)}swiping.current=true;const now=performance.now();track.current=[...track.current.filter(p=>now-p.t<100),{x:e.clientX,t:now}];const side=dx<0?1:-1,x=swipeBase.current+(canTurn(side)||canQueue(side)?dx:Math.sign(dx)*rubberband(Math.abs(dx),area.clientWidth));
   // The finger produces this motion, so it follows even with reduced motion; only the release is instant.
   setDragX(x);return}
   area.scrollLeft=g.left-dx;area.scrollTop=g.top-dy;
 }}} onPointerUp={e=>endPointer(e.currentTarget,e.pointerId)} onPointerCancel={e=>endPointer(e.currentTarget,e.pointerId,true)} onLostPointerCapture={e=>endPointer(e.currentTarget,e.pointerId,true)} onDoubleClick={e=>{if(cropping)return;clearTimeout(tapTimer.current);zoomTo(zoom>1?1:2.5,{x:e.clientX,y:e.clientY})}}><div className={'facsimile-stage'+(recoHere&&zoom>1?' guided':'')+(zoom>1.02?' zoomed':'')} style={searching&&viewportSize[1]?{minHeight:`${viewportSize[1]}px`}:undefined}><div className="facsimile" role="img" aria-label={`${printedDescription??pageName(fullHit)} · ${hit.title}`} aria-busy={!imgReady&&!imageError&&!pdfOnly} style={{width:fitWidth?`${fitWidth*zoom}px`:`${zoom*100}%`,aspectRatio:natural[0]>1?`${natural[0]}/${natural[1]}`:'1/1.45'}}>{imageSource&&<img ref={imgRef} referrerPolicy="no-referrer" src={imageSource} alt="" className={imgReady?'ready':''} draggable={false} onLoad={e=>{const img=e.currentTarget;setImageError('');setNatural([img.naturalWidth,img.naturalHeight]);const loaded=img.getAttribute('src')||'';if(imageId&&performance.now()-shownAt.current>120&&!matchMedia('(prefers-reduced-motion: reduce)').matches){setLeaving(loaded);setTimeout(()=>setLeaving(l=>l===loaded?'':l),180)}setReadySrc(loaded)}} onError={()=>setImageError(tr('Non se puido abrir a páxina. Comproba a conexión e téntao de novo.','No se pudo abrir la página. Comprueba la conexión y vuelve a intentarlo.'))}/>}{miniature&&(!imgReady||(!!leaving&&leaving===imageSource))&&<Miniature raster={miniature} className={'page-standin'+(imgReady?' leaving':'')}/>}{standinSrc&&(!imgReady||(!!leaving&&leaving===imageSource))&&<img ref={standinRef} className={'page-standin'+(imgReady?' leaving':'')} src={standinSrc} alt="" draggable={false} aria-hidden="true" onLoad={e=>{rememberThumbnail(e.currentTarget);setReadyMini(standinSrc)}} onError={()=>setFailedMini(standinSrc)}/>}{(!imgReady||(!!leaving&&leaving===imageSource))&&!imageError&&!pdfOnly&&!miniature&&!(standinSrc&&standinOn)&&<div className={'page-skeleton'+(imgReady?' leaving':'')} aria-hidden="true"></div>}{imgReady&&!cropping&&marks&&count>0&&<svg viewBox={`0 0 ${page!.alto.pageSize[0]} ${page!.alto.pageSize[1]}`} preserveAspectRatio="none" className="ocr-overlay" aria-hidden="true">{matches.map((match,i)=>({match,i})).sort((a,b)=>Number(a.i===selected)-Number(b.i===selected)).flatMap(({match,i})=>match.boxes.map((b,j)=><rect key={`${i}-${j}`} x={b.left} y={b.top} width={b.width} height={b.height} rx={2*page!.alto.pageSize[0]/Math.max(1,fitWidth*zoom)} className={i===selected?'match active':'match'}/>))}{(()=>{const b=matches[selected]?.boxes[0];if(!b)return null;const unit=page!.alto.pageSize[0]/Math.max(1,fitWidth*zoom),r=Math.max(b.width,b.height)/2+10*unit,cx=b.left+b.width/2,cy=b.top+b.height/2;return <g key={`locator-${hit.position}-${selected}`} className="locator" style={{'--grow':`${(r+44*unit)/r}`} as React.CSSProperties}><circle className="locator-pulse" cx={cx} cy={cy} r={r}/>{zoom<1.6&&<circle className="locator-ring" cx={cx} cy={cy} r={r}/>}</g>})()}</svg>}{imgReady&&!cropping&&(marking?!draftWhole:recoHere&&guideOpen)&&<ZoneMarks zones={marking?draftZones:reco!.zones.slice(0,1)} active={marking?draftSel:zoneIndex} size={natural} screen={fitWidth*zoom} editing={marking}/>}{imgReady&&!cropping&&marking&&!draftWhole&&<ZoneDrawLayer zones={draftZones} selected={draftSel} onChange={setDraftZones} onSelect={setDraftSel}/>}</div></div></div>
 <ViewerPosition viewport={viewport}/>
 {!turn&&dragSide!==0&&(()=>{
  const side=dragSide;
  if(!canTurn(side)&&!canQueue(side))return null;
  const p=pages[index+side], full=p&&cachedPage(pageKey(hit.path,p.position,p.imageId));
  const mini=p&&cachedThumbnail(p.imageId), preview=full??mini;
  const w=preview?pageWidth(preview.width,preview.height):pageWidth(natural[0],natural[1]);
  return <div ref={el=>{peek.current=el;if(el)el.style.transform=`translateX(${dragRef.current+side*viewportSize[0]}px)`}} className="turn-layer" aria-hidden="true">
   {full?<img src={full.url} alt="" style={{width:w}}/>:mini?<Miniature raster={mini} width={w}/>:<div className="blank-sheet" style={{width:w,aspectRatio:`${natural[0]}/${natural[1]}`}}><div className="page-skeleton"/></div>}
  </div>})()}
 {turn&&<div ref={leavingPage} className="turn-layer leaving" aria-hidden="true" onPointerDown={e=>{/* 14 dec: just after a turn the arriving page is still sliding in, and a finger that landed beside it fell on .viewer and the browser cancelled the swipe. This layer covers the screen while the turn runs and passes the touch to the page. */const area=viewport.current;if(area)pointerDown(area,e)}}><img src={turn.page.url} alt="" style={{width:turn.width}}/></div>}
 <div className="viewer-top">
 {loupe&&<Loupe {...loupe} move={loupeMove}/>}<header className="viewer-header" inert={personal||undefined} ref={headerRef}><div className="viewer-heading"><h1 className="viewer-title"><button className="source-title" onClick={()=>{setInfo(true);setHelp(false);setActions(true)}} aria-haspopup="dialog" title={tr('Datos da publicación','Datos de la publicación')}><strong title={hit.title}>{/* 9 dec: a newspaper issue is named as everywhere else, by its short title; the date is the line below and the full title is in «Datos da publicación». */(()=>{const id=publicationIdentity(hit.title||'',hit.parentTitle);return id.date||id.issue?id.shortTitle:null})()??/* What is said below is not repeated: «Num. s.n.» (no number) goes, and the date when the line under says it. */(hit.title||'Documento').replace(/\s*·\s*N[uú]m\.?\s*s\.\s*n\.(?=\s*(?:·|$))/iu,'').replace(issueDate?/\s*·\s*\d{1,2}\/\d{1,2}\/\d{4}$/:/$^/,'')}</strong></button></h1>{hit.fromToday?.exact&&hit.fromToday.path===hit.path&&(hit.fromToday.covers??0)>1?
 <button className="viewer-covers" onClick={()=>onDay(hit.fromToday!.issue)}>{hit.fromToday.issue.split('-').reverse().join('/')} · {hit.fromToday.covers} portadas ›</button>:
 <span>{morningOn&&hit.fromToday?todayLine(hit.fromToday):<>{pdfOnly?`${tr('PDF · Páxina','PDF · Página')} ${hit.pdfPage??1}`:issueDate||<>{pageName(hit)}{pages.length?` de ${pages.length}`:''}</>}{saved&&<span className="viewer-saved-state">{savedNote?tr(' · Gardada con nota',' · Guardada con nota'):tr(' · Gardada',' · Guardada')}</span>}</>}</span>}</div>{/* audit (0.6.70): after the title in the tab order, first on screen */}<button className="icon-button viewer-back" onClick={cropping?()=>{setCropping(false);setCrop(null)}:searching?closeSearch:onBack} aria-label={cropping?tr('Cancelar o recorte','Cancelar el recorte'):'Volver'}>{actionIcon('arrow_back')}</button><button className="icon-button viewer-vieira viewer-aside" disabled={saving} onClick={()=>void toggleSaved()} aria-pressed={!!saved} aria-label={saved?tr('Quitar de Gardados','Quitar de Guardados'):tr('Gardar páxina','Guardar página')} title={saved?tr('Gardada · tocar para quitar','Guardada · tocar para quitar'):tr('Gardar páxina','Guardar página')}><ShellIcon key={hit.position} size={24} selected={!!saved}/></button>{!pdfOnly&&<button className="icon-button viewer-aside doc-lens" onClick={findDocument} aria-expanded={editor==='document'} aria-label={editor==='document'?tr('Pechar busca no documento','Cerrar búsqueda en el documento'):tr('Buscar no documento','Buscar en el documento')}>{actionIcon('search')}</button>}<button className="icon-button viewer-aside" onClick={()=>{setInfo(false);setHelp(false);setActions(true)}} aria-label={tr('Accións desta páxina','Acciones de esta página')}>{actionIcon('more_vert')}</button></header>
 {searching&&<SearchBack close={closeSearch}/>}
 {!pdfOnly&&<DocumentSearch key={hit.path} path={hit.path} pages={pages} current={hit.position} labelOf={printedOf} initial={documentSeed||''} open={editor==='document'} noText={noText} choose={chooseResult}/>}
 {waitingImage&&!imgReady&&!imageError&&!pdfOnly&&!workError&&!pageError&&<div className="viewer-image-wait small muted" role="status">{tr('Cargando a páxina a tamaño completo…','Cargando la página a tamaño completo…')}</div>}
 <Status error={workError||pageError||(tooLarge?'':imageError)} retry={retryFailed} remote saved={saved?{line:savedNote&&inFolders?tr('Esta páxina vese cando volva a rede. A túa nota e os teus cartafoles están a salvo.','Esta página se ve cuando vuelva la red. Tu nota y tus carpetas están a salvo.'):savedNote?tr('Esta páxina vese cando volva a rede. A túa nota está a salvo.','Esta página se ve cuando vuelva la red. Tu nota está a salvo.'):inFolders?tr('Esta páxina vese cando volva a rede. Os teus cartafoles están a salvo.','Esta página se ve cuando vuelva la red. Tus carpetas están a salvo.'):tr('Esta páxina vese cando volva a rede. Segue nos teus Gardados.','Esta página se ve cuando vuelva la red. Sigue en tus Guardados.'),note:savedNote?()=>setNote(true):undefined}:undefined}/>{tooLarge&&imageError&&<div className="error remote-error viewer-too-large" role="alert"><p>{imageError}</p><div className="row"><button className="button secondary" onClick={retryFailed}>{'Reintentar'}</button><a className="button secondary" href={original(fullHit)} target="_blank" rel="noopener noreferrer">{'Abrir en Galiciana'}<MaterialIcon name="open_in_new" size={18}/></a></div></div>}<Status error={error}/>{(loading||!imgReady||indexPending)&&!imageError&&!pdfOnly&&<div className="m3-linear-progress viewer-progress" role="progressbar" aria-label={!imgReady?tr('Cargando a páxina','Cargando la página'):indexPending?tr('Cargando o índice de páxinas','Cargando el índice de páginas'):tr('Buscando coincidencias','Buscando coincidencias')}/>}</div>
 {pdfOnly&&<Suspense fallback={<p className="pdf-loading" role="status">{tr('Abrindo o PDF…','Abriendo el PDF…')}</p>}><PdfReader key={hit.path} path={hit.path} imageId={pages[0]?.imageId||hit.imageId||undefined} page={hit.pdfPage??1} onReady={setPdfReady} onPassagesReady={setPassagesLoading} tools={tools} fit={fit} crop={cropZone} marked={savedRow??fullHit} marksHidden={marksHidden} onNotice={()=>setMessage('')} editing={personal} onEdit={editPassages} onPageChange={pdfPage=>{setPassagesLoading(false);setPdfText(undefined);onChange({...fullHit,passages:undefined,pdfPage})}} turnBlocked={saving} textOpen={text} textRetry={ocrRetry} onText={setPdfText} saved={saved} onNote={savedNote?()=>setNote(true):undefined}/></Suspense>}
 {quiet&&turnStatus&&<p className="turn-quiet" role="status">{turnStatus}</p>}
 {quiet&&<button className="restore-controls" onClick={()=>{onQuiet(false);/* 14 dec (full screen): the button goes with full screen; with the keyboard the focus stays on the page being read, not lost on the body */if(keyboardInput())viewport.current?.focus({preventScroll:true})}} aria-label={tr('Mostrar controis de lectura','Mostrar controles de lectura')}>{actionIcon('fullscreen_exit')}</button>}
 <div className="viewer-bottom" ref={bottomRef}>{turnStatus&&!quiet&&<p className="viewer-zoom-hint" role="status">{turnStatus}</p>}{!turnStatus&&zoomHint&&imgReady&&!fineMouse&&!quiet&&!pdfOnly&&<p className="viewer-zoom-hint" role="status">{tr('Belisca ou toca dúas veces para ler de preto.','Pellizca o toca dos veces para leer de cerca.')}</p>}{marking?<ZonePanel note={snapshot?.notes?.[keyOf(hit)]||''} zones={draftZones} selected={draftSel} whole={draftWhole} onChange={setDraftZones} onSelect={setDraftSel} onWhole={setDraftWhole} onCancel={()=>setMarking(false)} onSave={()=>void finishMarking()} saving={markSaving} error={markError}/>:<>
 {imgReady&&!pdfOnly&&(!cropping||personal)&&!searching&&viewport.current&&(personal||hasInk||inkSession)?<Suspense fallback={null}><Passages key={keyOf(fullHit)} onNotice={()=>setMessage('')} crop={cropZone} page={savedRow??fullHit} area={viewport.current} edit={personal} hidden={marksHidden} onEdit={editPassages} onReady={setPassagesLoading}/></Suspense>:null}
 {editor==='page'&&<div className="viewer-search local-search"><form className="viewer-query-form" onSubmit={e=>{e.preventDefault();if(query.trim()){applyLocal(query.trim());closeSearch();void store.rememberReading({...hit,savedQuery:query.trim()})}}}><div className="viewer-query-field"><input autoFocus className="field" enterKeyHint="search" autoComplete="off" spellCheck={false} aria-label={tr('Buscar nesta páxina','Buscar en esta página')} placeholder={tr('Buscar nesta páxina','Buscar en esta página')} value={query} onChange={e=>setQuery(e.target.value)}/>{(query||applied)&&<button type="button" className="icon-button" onClick={e=>{/* 14 dec: one ×, one meaning. It clears the words and the marks together and leaves the field ready for another search; there is no second «Quitar» to keep in step. */applyLocal('');(e.currentTarget.parentElement?.querySelector('input') as HTMLInputElement|null)?.focus()}} aria-label={applied?tr('Quitar a busca e as coincidencias','Quitar la búsqueda y las coincidencias'):tr('Borrar o texto de busca','Borrar texto de búsqueda')}>{actionIcon('close')}</button>}</div><button className="button tonal" type="submit" disabled={!query.trim()||loading}>{'Buscar'}</button></form></div>}
 {recoHere&&guideOpen&&!searching&&!!reco!.zones[zoneIndex]?.text&&<GuideCard reco={reco!} zone={zoneIndex} onClose={()=>setGuideOpen(false)}/>}
 {!searching&&applied&&!pdfOnly&&<><div className="viewer-matchbar" inert={personal||undefined} role="group" aria-label={tr('Buscar nesta páxina','Buscar en esta página')}><button className="match-query" title={applied} onClick={searchStatus?()=>setSearchDetails(true):findHere}>{pageIcon}<span>{applied}</span><small aria-live="polite">{/* hitLabel in ViewerScreen.kt; shown short, read in full */loading?<><span className="m3-linear-progress match-loading" aria-hidden="true"/><span className="sr-only">{slow?tr('Agardando…','Esperando…'):tr('Buscando nesta páxina','Buscando en esta página')}</span></>:count?<><span aria-hidden="true">{`${selected+1}/${count}`}</span><span className="sr-only">{(()=>{const w=whereOnPage(matches[selected]?.boxes[0],page?.alto.pageSize);return tr(`${selected+1} de ${count} nesta páxina${w?`, ${w}`:''}`,`${selected+1} de ${count} en esta página${w?`, ${w}`:''}`)})()}</span></>:searchStatus?<><span className="match-info" aria-hidden="true"><Info size={18}/></span><span className="sr-only">{searchStatus}</span></>:page&&!pageError?<><span aria-hidden="true">0/0</span><span className="sr-only">{tr('Sen coincidencias nesta páxina','Sin coincidencias en esta página')}</span></>:null}</small><span className="sr-only">{searchStatus?tr('. Ver detalles','. Ver detalles'):tr('. Editar busca','. Editar búsqueda')}</span></button>{/* 14 dec: the steps never come and go; with nothing to step to they wait, disabled, in their place. */(()=>{const can=count>1;return <><button className="icon-button match-step" disabled={!can} onClick={()=>goMatch(false)} aria-label={'Coincidencia anterior'}>{actionIcon('expand_less')}</button><button className="icon-button match-step" disabled={!can} onClick={()=>goMatch(true)} aria-label={tr('Seguinte coincidencia','Siguiente coincidencia')}>{actionIcon('expand_more')}</button></>})()}</div>{searchDetails&&searchStatus&&<AlertDialog title={tr('Busca nesta páxina','Búsqueda en esta página')} text={searchStatus} dismiss={tr('Pechar','Cerrar')} confirm={retryHere?'Reintentar':tr('Editar busca','Editar búsqueda')} onCancel={()=>setSearchDetails(false)} onConfirm={()=>{setSearchDetails(false);if(retryHere)setMarksRetry(n=>n+1);else findHere()}} extra={retryHere?<button type="button" className="m3-text-button" onClick={()=>{setSearchDetails(false);findHere()}}>{tr('Editar busca','Editar búsqueda')}</button>:undefined}/>}</>}
 {!searching&&!pdfOnly&&!applied&&!dismissedOffer&&hit.offerQuery&&hit.savedQuery&&!noText&&<div className="match-scope"><span className="match-scope-note">{hit.savedQuery}</span><button type="button" className="text-button" onClick={()=>{applyLocal(hit.savedQuery!)}}>Localizar</button></div>}{/* iPhone captures (12 dec): a one-page document without a search has nothing to turn or count: no «1 / 1» capsule. */!searching&&!pdfOnly&&(pages.length!==1)&&<footer className="viewer-footer" aria-label={desk}><div className="desk-nav"><span className={'desk-name'+(personal?' drawing-hint':'')} aria-hidden={personal||undefined}>{personal?drawHint:desk}</span><button className={'icon-button'+(queued<0?' queued':'')} onClick={()=>{if(canQueue(-1))setQueued(-1);else void turnTo(pages[index-1]?.position)}} disabled={personal||(indexPending?!canQueue(-1):index<=0)} aria-label={'Anterior'}>{actionIcon('chevron_left')}</button><button type="button" className={'text-button viewer-page-count'+(indexPending?' pending':'')} disabled={personal||pages.length<=1} title={pages.length>1?tr('Ir á páxina','Ir a la página'):undefined} style={pages.length>1?{textDecoration:'underline',textDecorationColor:'var(--outline)',textUnderlineOffset:'4px'}:undefined} onClick={()=>{setGoText('');setGoTo(true)}} aria-label={capsulePrinted?tr(`${capsuleText}, ir á páxina`,`${capsuleText}, ir a la página`):tr(`Imaxe ${hit.position} de ${pageTotal}, ir á páxina`,`Imagen ${hit.position} de ${pageTotal}, ir a la página`)}
 aria-description={printedDescription}>{folio||tr(`Imaxe ${hit.position}`,`Imagen ${hit.position}`)}</button><button className={'icon-button'+(queued>0?' queued':'')} disabled={personal||(indexPending?false:index<0||index>=pages.length-1)} onClick={()=>{if(canQueue(1))setQueued(1);else void turnTo(pages[index+1]?.position)}} aria-label={tr('Seguinte','Siguiente')}>{actionIcon('chevron_right')}</button></div>{localButton}{tools}</footer>}
 {!searching&&!pdfOnly&&pages.length===1&&<div className="single-tools"><span className={'desk-name'+(personal?' drawing-hint':'')} aria-hidden={personal||undefined}>{personal?drawHint:desk}</span>{localButton}{tools}</div>}</>}</div>
 {kit&&<BottomSheet label={kitName} onClose={()=>setKit(false)}>{close=><div className="estoxo">
 <div className="estoxo-head"><h2>{kitName}</h2><button className="icon-button" aria-label={tr('Pechar','Cerrar')} onClick={close}>{actionIcon('close')}</button></div>
 <div className="estoxo-grid">
 <button className={'viewer-action-tile'+(hasInk?' ink':'')} disabled={!canInk} onClick={highlight}>{actionIcon('edit',false)}<span>{penName}</span></button>
 <button type="button" className={'viewer-action-tile'+(savedNote?' on':'')} onClick={e=>{kitHandoff(e.currentTarget);setKit(false);setNote(true)}} aria-label={'Nota de referencia'}>{/* 13 dec F13: the same Nota icon as in the results. */actionIcon('notes',false)}<span>{'Nota'}</span></button><button type="button" className={'viewer-action-tile'+(inFolders?' on':'')} onClick={e=>{kitHandoff(e.currentTarget);setKit(false);setFolders(fullHit)}} aria-label={inFolders?tr('Cartafol: organizar (xa está nun cartafol)','Carpeta: organizar (ya está en una carpeta)'):tr('Cartafol: organizar en cartafoles','Carpeta: organizar en carpetas')}>{actionIcon('folder',inFolders)/* 9 dec: the state is the filled folder too, not only the tile colour */}<span>{tr('Cartafol','Carpeta')}</span></button>
 <button className="viewer-action-tile" aria-label="Recortar fragmento" disabled={!canInk} onClick={()=>{setKit(false);startCrop()}}>{actionIcon('crop')}<span>Recortar</span></button>
 <button className="viewer-action-tile" onClick={copySource}>{actionIcon('content_copy')}<span>Copiar referencia</span></button>
 <button className="viewer-action-tile" onClick={e=>{kitHandoff(e.currentTarget);setKit(false);setText(true)}}>{actionIcon('text_snippet')}<span>{tr('Ler texto','Leer texto')}</span></button>
 <button className="viewer-action-tile" disabled={busy||!canInk} aria-label={tr('Descargar páxina','Descargar página')} onClick={()=>{setKit(false);if(pdfOnly)void runDownload('PDF');else setDownload(true)}}>{actionIcon('download')}<span>Descargar</span></button>
 <button type="button" className="viewer-action-tile" onClick={()=>{setKit(false);if(!navigator.share){void copyText(appLink());return}void navigator.share({title:`${hit.title}, ${pageName({...fullHit,label:pdfOnly?fullHit.label:printedOf(hit.position)??printedLabel(hit.label)})}`,text:reference(sourceHit),url:appLink()}).catch(error=>{if(error?.name==='AbortError')return;void Promise.resolve().then(()=>navigator.clipboard.writeText(`${reference(sourceHit)}\n${appLink()}`)).then(()=>notify(tr('Non se puido compartir. Ligazón e referencia copiadas.','No se pudo compartir. Enlace y referencia copiados.'))).catch(()=>notify(tr('Non se puido compartir. Podes copiar a referencia desde a nota.','No se pudo compartir. Puedes copiar la referencia desde la nota.')))})}} aria-label={tr('Compartir páxina','Compartir página')} aria-description={typeof navigator.share!=='function'?tr('Copia a ligazón','Copia el enlace'):undefined}>{actionIcon('share')}<span>{'Compartir'}</span></button>
 <button className="viewer-action-tile" disabled={!canInk} onClick={()=>{setKit(false);if(pdfOnly)setFit(n=>n+1);else zoomTo(1)}}>{actionIcon('crop_free',false)}<span>{tr('Axustar','Ajustar')}</span></button>
 {hasInk?<button type="button" className={'viewer-action-tile'+(marksHidden?'':' on')} aria-pressed={!marksHidden} onClick={()=>{setKit(false);setMarksHidden(v=>!v)}} aria-label={tr('Amosar os meus subliñados','Mostrar mis subrayados')}>{actionIcon('visibility',!marksHidden)}<span>{marksHidden?tr('Subliñados ocultos','Subrayados ocultos'):tr('Subliñados á vista','Subrayados a la vista')}</span></button>:null}
 </div>
 {!canInk&&<p role="status">{tr('As ferramentas de imaxe precisan que cargue a páxina.','Las herramientas de imagen necesitan que cargue la página.')}</p>}
 </div>}</BottomSheet>}
 {manual&&<BottomSheet label="Copiar" onClose={()=>setManual('')}>{close=><div className="research-quote"><label>{tr('Selecciona o texto para copialo','Selecciona el texto para copiarlo')}<textarea readOnly rows={6} value={manual} onFocus={e=>e.target.select()}/></label><button className="text-button" onClick={close}>{tr('Pechar','Cerrar')}</button></div>}</BottomSheet>}
 {actions&&<BottomSheet label={tr('Lectura e fonte','Lectura y fuente')} onClose={()=>setActions(false)}>{close=><div className="viewer-actions">
 <div className="estoxo-head"><h2 className="viewer-actions-title">{tr('Lectura e fonte','Lectura y fuente')}</h2><button type="button" className="icon-button" aria-label={tr('Pechar','Cerrar')} onClick={close}>{actionIcon('close')}</button></div><Status error={saveError}/>
 {!pdfOnly&&<div className="viewer-quick-zoom" role="group" aria-label={tr('Ampliación','Ampliación')}><button className="icon-button" onClick={()=>zoomFromMenu(zoom/1.3)} disabled={zoom<=1} aria-label={tr('Afastar','Alejar')}>{actionIcon('zoom_out')}</button><button className="text-button" onClick={()=>zoomFromMenu(1)}>{tr('Axustar','Ajustar')}</button><button className="icon-button" onClick={()=>zoomFromMenu(zoom*1.3)} disabled={zoom>=8} aria-label={tr('Achegar','Acercar')}>{actionIcon('zoom_in')}</button><span>{Math.round(zoom*100)} %</span></div>}
 {pdfOnly&&<a className="viewer-action-tile" href={pdfUrl(pages[0]?.imageId||hit.imageId||undefined,hit.path)+(hit.pdfPage&&hit.pdfPage>1?`#page=${hit.pdfPage}`:'')} target="_blank" rel="noopener noreferrer" aria-label={tr('Abrir o PDF en Galiciana','Abrir el PDF en Galiciana')}>{actionIcon('open_in_new')}<span>{tr('Abrir PDF orixinal','Abrir PDF original')}</span></a>}
 {(fullscreenSupported()||document.fullscreenElement)&&<button className="destination" onClick={()=>{setActions(false);void(document.fullscreenElement?exitFullscreen():enterFullscreen())}}><span className="viewer-action-icon">{actionIcon(document.fullscreenElement?'fullscreen_exit':'fullscreen')}</span><span><strong>{document.fullscreenElement?tr('Saír de pantalla completa','Salir de pantalla completa'):'Pantalla completa'}</strong></span></button>}
 {adminKey()&&!pdfOnly&&<button className="destination" onClick={startMarking}><span className="viewer-action-icon">{actionIcon('crop_free',false)}</span><span><strong>{tr('Sinalar para Recomendacións','Señalar para Recomendaciones')}</strong><small>{tr('Marca zonas e comentarios. Só no modo admin.','Marca zonas y comentarios. Solo en modo admin.')}</small></span></button>}{count>0&&<label className="destination viewer-switch-row"><span className="viewer-action-icon">{actionIcon('visibility')}</span><span><strong>{tr('Amosar coincidencias','Mostrar coincidencias')}</strong><small>{tr('Apágao para ler o orixinal limpo; a busca segue aí','Apágalo para leer el original limpio; la búsqueda sigue ahí')}</small></span><input type="checkbox" role="switch" className="m3-switch" checked={marks} onChange={e=>setMarks(e.target.checked)}/></label>}{recoHere&&!!reco?.zones[zoneIndex]?.text&&<button className="destination" onClick={()=>{setGuideOpen(!guideOpen);setActions(false)}}><span className="viewer-action-icon">{actionIcon('notes')}</span><span><strong>{guideOpen?tr('Ocultar comentario','Ocultar comentario'):tr('Mostrar comentario','Mostrar comentario')}</strong></span></button>}<button className="destination" onClick={()=>setInfo(!info)} aria-expanded={info}><span className="viewer-action-icon">{actionIcon('info')}</span><span><strong>{tr('Datos da publicación','Datos de la publicación')}</strong><small>{info?'Ocultar información':tr('Título, páxina e fonte','Título, página y fuente')}</small></span></button><div className={'viewer-bibliography-wrap'+(info?' open':'')}><div><div className="viewer-bibliography"><p>{hit.title||tr('Título non dispoñible','Título no disponible')}</p><p>{tr('Numeración segundo Galiciana','Numeración según Galiciana')}: {pageName(sourceHit)}{(()=>{const label=pages.find((p:any)=>p.position===hit.position)?.label;return label&&!printedLabel(label)&&!/^P[áa][gx]\.?\s*\d+$/.test(label.trim())?` · ${label.trim().replace(/^\[(.*)\]$/,'$1')}`:''})()}</p><p>{tr('Fonte: Galiciana · Biblioteca Dixital de Galicia','Fuente: Galiciana · Biblioteca Dixital de Galicia')}</p><button className="text-button" onClick={copySource}>Copiar referencia</button></div></div></div>{!pdfOnly&&<a className="destination" href={original(fullHit)} target="_blank" rel="noopener noreferrer"><span className="viewer-action-icon">{actionIcon('open_in_new')}</span><span><strong>{tr('Abrir orixinal en Galiciana','Abrir original en Galiciana')}</strong><small>{tr('Ábrese no navegador','Se abre en el navegador')}</small></span></a>}{/* 20 dec: the gestures left Axustes and live here, where the page is read; the loupe goes first, the one a reader would not guess. */}{!pdfOnly&&<><button className="destination viewer-help-toggle" onClick={()=>setHelp(!help)} aria-expanded={help} aria-controls="viewer-help"><span className="viewer-action-icon">{actionIcon('help_outline',false)}</span><span><strong>{tr('Axuda','Ayuda')}</strong><small>{fineMouse?tr('Achegar e pasar de páxina','Acercar y pasar de página'):tr('Lupa de lectura, achegar e pasar de páxina','Lupa de lectura, acercar y pasar de página')}</small></span></button><div className={'viewer-bibliography-wrap'+(help?' open':'')} id="viewer-help"><div><dl className="viewer-help">{!fineMouse&&<><dt>{'Lupa de lectura'}</dt><dd>{tr('Mantén o dedo quedo sobre a páxina: unha lupa amplía o que tes debaixo e vai co dedo. Ao levantalo, desaparece.','Mantén el dedo quieto sobre la página: una lupa amplía lo que tienes debajo y sigue al dedo. Al levantarlo, desaparece.')}</dd></>}<dt>{tr('Achegar','Acercar')}</dt><dd>{fineMouse?tr('Ctrl e a roda do rato, ou as teclas + e −.','Ctrl y la rueda del ratón, o las teclas + y −.'):tr('Belisca ou toca dúas veces a páxina.','Pellizca o toca dos veces la página.')}</dd><dt>{tr('Pasar de páxina','Pasar de página')}</dt><dd>{fineMouse?tr('Frechas ← e →, co zoom no mínimo.','Flechas ← y →, con el zoom al mínimo.'):tr('Desliza o dedo cara aos lados, co zoom no mínimo.','Desliza el dedo hacia los lados, con el zoom al mínimo.')}</dd></dl></div></div></>}{!pdfOnly&&<details className="viewer-browser-controls folds"><summary>{tr('Outros controis de lectura','Otros controles de lectura')}<MaterialIcon name="expand_more"/></summary><div className="fold"><div><button className="text-button" onClick={()=>{setActions(false);onQuiet(true)}}>{tr('Lectura sen controis','Lectura sin controles')}</button><label>{tr('Ir á páxina','Ir a página')}<select value={hit.position} onChange={e=>{change(+e.target.value);setActions(false)}}>{pages.length?pages.map((p:any)=><option key={p.position} value={p.position}>{p.position} / {pages.length}</option>):<option>{hit.position}</option>}</select></label></div></div></details>}</div>}</BottomSheet>}
 {askRemove!==null&&<AlertDialog title={tr('Quitar a páxina e a súa nota?','¿Quitar la página y su nota?')} text={tr('A nota é parte da páxina: bórrase con ela.','La nota es parte de la página: se borra con ella.')} confirm={tr('Quitar as dúas','Quitar las dos')} danger onConfirm={()=>{const removed=askRemove;setAskRemove(null);void store.removeSaved([hitKey(removed)],true).then(()=>notify(tr('Páxina e nota quitadas','Página y nota quitadas'),{undo:true,page:removed})).catch(e=>setError(errorText(e)))}} onCancel={()=>setAskRemove(null)}/>}{note&&<NoteEditor hit={fullHit} onClose={()=>setNote(false)} onSaved={h=>{setNote(false);/* 14 dec: the Nota done first still leads to the cartafoles in one tap, as the vieira does. */notify(h.note?tr('Nota gardada','Nota guardada'):'Nota eliminada',{organize:true,page:h,note:true})}}/>}{folders&&<FolderSheet hit={folders} onClose={()=>setFolders(null)} onConfirmed={async f=>{await store.restoreSaved([folders]);actionsHintDone();notify(savedIn(f),{show:f.length===1?f[0]:undefined})}}/>}
 {text&&<BottomSheet label={tr(`Texto da páxina ${pageNumber(hit)}`,`Texto de la página ${pageNumber(hit)}`)} onClose={()=>setText(false)} tall>{close=><div className="viewer-text-sheet"><div className="viewer-text-head"><div><h2>{tr(`Texto da páxina ${pageNumber(hit)}`,`Texto de la página ${pageNumber(hit)}`)}</h2><p>{hit.title||'Documento'}</p></div><button type="button" className="icon-button" aria-label={tr('Pechar texto','Cerrar texto')} onClick={close}><MaterialIcon name="close"/></button></div>{!!textNow?.text&&<div className="viewer-text-copy"><button type="button" className="text-button" onClick={()=>void copyPageText()}><MaterialIcon name="content_copy" size={18}/>{'Copiar texto'}</button><span className="small muted" role="status">{copyState==='done'?'Texto copiado':copyState==='failed'?tr('Non se puido copiar. Podes seleccionar o texto.','No se pudo copiar. Puedes seleccionar el texto.'):' '}</span></div>}<hr/>{!textNow?<><div className="m3-linear-progress"/><p className="viewer-text-status">{tr('Cargando o texto…','Cargando texto…')}</p></>:textNow.failed?<><p className="viewer-text-status" role="alert">{tr('Non se puido cargar o texto desta páxina. Comproba a conexión e téntao de novo.','No se pudo cargar el texto de esta página. Comprueba la conexión y vuelve a intentarlo.')}</p><button type="button" className="m3-text-button" onClick={()=>setOcrRetry(n=>n+1)}>Reintentar</button></>:<>{!!textNow.text&&!pdfOnly&&<p className="small muted ocr-note">{tr('Texto recoñecido automaticamente: pode ter erros. Compara co orixinal antes de citalo.','Texto reconocido automáticamente: puede tener errores. Compáralo con el original antes de citarlo.')}</p>}<p className="ocr-text" lang={textNow.text?'':undefined}>{textNow.text||(pdfOnly?tr('Esta páxina do PDF non contén texto seleccionable.','Esta página del PDF no contiene texto seleccionable.'):tr('Esta páxina non ten texto recoñecido dispoñible.','Esta página no tiene texto reconocido disponible.'))}</p></>}</div>}</BottomSheet>}
 {download&&<AlertDialog title={tr(`Descargar a páxina ${hit.position}`,`Descargar página ${hit.position}`)} text={tr('Elixe JPEG ou PDF para esta páxina. O PDF inclúe o texto OCR dispoñible para buscar ou copiar; a súa selección non segue a posición das palabras na imaxe.','Elige JPEG o PDF para esta página. El PDF incluye el texto OCR disponible para buscar o copiar; su selección no sigue la posición de las palabras en la imagen.')} confirm="PDF" onConfirm={()=>{setDownload(false);void runDownload('PDF')}} onCancel={()=>setDownload(false)} extra={<button type="button" className="m3-text-button" disabled={!imageId} onClick={()=>{setDownload(false);void runDownload('JPEG')}}>JPEG</button>}/>}
 {goTo&&<AlertDialog title={tr('Ir á páxina','Ir a la página')} confirm="Ir" confirmDisabled={!goValid} onConfirm={()=>{if(goValid){setGoTo(false);void turnTo(wanted)}}} onCancel={()=>setGoTo(false)}><label className={'m3-outlined-field'+(goText&&!goValid?' error':'')}><span>{anyPrinted?tr('Número de páxina','Número de página'):tr(`Número de páxina (1–${pages.length})`,`Número de página (1–${pages.length})`)}</span><input inputMode="numeric" enterKeyHint="go" autoComplete="off" value={goText} onChange={e=>setGoText(e.target.value.replace(/\D/g,'').slice(0,5))} onKeyDown={e=>{if(e.key==='Enter'&&goValid){setGoTo(false);void turnTo(wanted)}}}/></label>{anyPrinted&&<p className="m3-field-help" aria-live="polite">{goValid?tr(`Imaxe ${wanted} de ${pages.length}`,`Imagen ${wanted} de ${pages.length}`):tr(`Páxina impresa ou imaxe, de 1 a ${pages.length}`,`Página impresa o imagen, de 1 a ${pages.length}`)}</p>}</AlertDialog>}
 {clip&&<Suspense fallback={null}><Clipping blob={clip.blob} from={clip.from} name={fragmentName(fullHit)} cite={fragmentCite} onClose={()=>setClip(null)} onSaved={t=>notify(t)}/></Suspense>}{cropping&&crop&&CropFrame&&<CropFrame imageRef={cropImage} top={framePad} norm={crop} busy={busy} barRef={cropBarRef} cite={fragmentCite} onChange={setCrop} onCancel={()=>{setCropping(false);setCrop(null)}} onDownload={(caption,link)=>void runFragment(caption,link)} onPinch={pdfOnly?undefined:onCropPinch} onZoomAt={pdfOnly?undefined:onCropZoomAt} onWheelZoom={pdfOnly?undefined:onCropWheel}/>}{message&&<Snackbar key={snackId} message={message} long={undo} action={undo?tr('Desfacer','Deshacer'):show?'Ver':offer?'Organizar':retryDownload||retryCrop?'Reintentar':undefined} indefinite={busy} onAction={()=>{const target=snackTarget.current;if(undo&&target){void store.restoreSaved([target]).catch(e=>setError(errorText(e)))}else if(show)onShowFolder?.(show);else if(offer&&target)setFolders(target);else if(retryDownload)void runDownload(retryDownload,target??fullHit);else if(retryCrop)void runFragment()}} onDismiss={()=>{snackTarget.current=null;setMessage('');setUndo(false);setOffer(false);setRetryDownload(undefined);setRetryCrop(false)}} bottom={cropping?Math.max(0,innerHeight-(cropBarRef.current?.getBoundingClientRect().top??innerHeight)-4):quiet?0:Math.max(0,innerHeight-((pdfOnly?document.querySelector('.pdf-reader-controls'):bottomRef.current)?.getBoundingClientRect().top??innerHeight)-4)}/>}
 </div>
}
const pdfUrl=(imageId:string|undefined,path:string)=>imageId?`${BASE}/es/catalogo_imagenes/imagen_id.do?idImagen=${imageId}`:`${BASE}/es/catalogo_imagenes/grupo.do?path=${path}`;

function Miniature({raster,width,className}:{raster:HTMLCanvasElement;width?:number;className?:string}){
 const ref=useRef<HTMLCanvasElement>(null);
 useLayoutEffect(()=>{ref.current?.getContext('2d')?.drawImage(raster,0,0)},[raster]);
 return <canvas aria-hidden="true" ref={ref} width={raster.width} height={raster.height} style={{width}} className={className}/>;
}
