import {keyboardInput} from './layers';
import {holdBackground} from './network';
import {project,rubberband,springFrames} from './spring';
import {tr} from './i18n';
import {Suspense,lazy,useEffect,useLayoutEffect,useRef,useState} from 'react';
import type React from 'react';
import type {Hit} from './types';
import {api,BASE,errorText,keyOf,original,thumb} from './api';
import {Status,ShellIcon,MaterialIcon,actionsHintDone,whenSettled} from './components';
import {store,hitKey,type ArchiveSnapshot} from './storage';
import {NoteEditor} from './NoteEditor';
import {FolderSheet,Snackbar,BottomSheet,AlertDialog,savedIn,pageSavedText} from './FolderSheet';
import {imageBytes,jpegDownload,fragmentJpeg,fragmentName,pdfDownload} from './downloads';

import {CROP_GUTTER,CropFrame,type CropNorm} from './CropFrame';
import {anchoredScroll, imageAnchor, clampZoom} from './viewerGeometry';
import {hintedPages,scanOrder,adjacentMatchPage} from './pageHints';
import {pageKey,cachedPage,rememberRatio,ratioHint,forgetPage,loadPage,preloadPage,readingDirection,setReadingDirection,TOO_LARGE,type PageImage} from './pageImages';
import {publicationIdentity,longDate} from './publication';
import {cachedWork,knownLabel,rememberWork,pageName,pageNumber,printedLabel,workAhead,workForSearch} from './works';
import {todayLine,todayLineVisible} from './OnThisDay';
import {countInText,loadMarks,loadText,NO_MARKS,type Page} from './pageData';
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
// `gentle` is the guided arrival at a recommendation's zone: slower and eased at both ends, so the
// eye follows the page there instead of being thrown at it (Pedro, 30 nov: «demasiado rápido»).
function settleZoom(element:HTMLElement,before:DOMRect,gentle=false){
  if(keyboardInput()||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const after=element.getBoundingClientRect();if(!after.width)return;
  const s=before.width/after.width,dx=before.left-after.left,dy=before.top-after.top;
  if(Math.abs(s-1)<.01&&Math.abs(dx)<1&&Math.abs(dy)<1)return;
  element.getAnimations({subtree:true}).forEach(a=>a.cancel());
  // The page's contents move, never its box: a scaled box shrinks what the viewer can scroll, the
  // browser clamps the scroll, and the page dropped ~90 px before growing (Pedro's video, 30 nov).
  for(const child of Array.from(element.children) as HTMLElement[]){
   const origin=`${-child.offsetLeft}px ${-child.offsetTop}px`;
   child.animate([{transformOrigin:origin,transform:`translate(${dx}px,${dy}px) scale(${s})`},{transformOrigin:origin,transform:'none'}],gentle?{duration:900,easing:'cubic-bezier(.45,0,.2,1)'}:{duration:300,easing:'cubic-bezier(.32,.72,0,1)'});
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
export default function Viewer({hit,onBack,onChange,quiet=false,onQuiet=()=>{},guide,onShowFolder}:{onShowFolder?:(folder:string)=>void;hit:Hit;onBack:()=>void;onChange:(hit:Hit)=>void;quiet?:boolean;onQuiet?:(quiet:boolean)=>void;guide?:string}){
 // The page the viewer was opened on, with the extracts its result showed; another document starts again.
 const origin=useRef({path:hit.path,position:hit.position,imageId:hit.imageId,snippets:hit.snippets});
 if(origin.current.path!==hit.path)origin.current={path:hit.path,position:hit.position,imageId:hit.imageId,snippets:hit.snippets};
 const isOrigin=(position:number,id?:string|null)=>id&&origin.current.imageId?id===origin.current.imageId:position===origin.current.position;
 const [clip,setClip]=useState<{blob:Blob;from:DOMRect|null}|null>(null),[cropping,setCropping]=useState(false),[crop,setCrop]=useState<CropNorm|null>(null),[retryCrop,setRetryCrop]=useState(false);const [work,setWork]=useState<any>(),[pageData,setPage]=useState<(Page&{identity:string})>(),[error,setError]=useState(''),[loading,setLoading]=useState(true),[slow,setSlow]=useState(false),[query,setQuery]=useState(hit.savedQuery||''),[applied,setApplied]=useState(hit.offerQuery?'':hit.savedQuery||''),[searching,setSearching]=useState(false),[actions,setActions]=useState(false),[note,setNote]=useState<Hit|false>(false),[noteAnchor,setNoteAnchor]=useState<CropNorm|null>(null),[comparePicker,setComparePicker]=useState(false),[comparison,setComparison]=useState<Hit[]|null>(()=>{try{const value=JSON.parse(sessionStorage.getItem('gdp-compare-pages')||'null');return Array.isArray(value)&&value.length===2?value:null}catch{return null}}),[folders,setFolders]=useState<Hit|null>(null),[text,setText]=useState(false),[info,setInfo]=useState(false),[download,setDownload]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[offer,setOffer]=useState(false),[goTo,setGoTo]=useState(false),[retryDownload,setRetryDownload]=useState<'JPEG'|'PDF'>(),[goText,setGoText]=useState(''),[snackId,setSnackId]=useState(0),[zoom,setZoom]=useState(1),[natural,setNatural]=useState<[number,number]>(()=>ratioHint(hit.path,hit.imageId||undefined)||[1,1]),[selected,setSelected]=useState(0),[marks,setMarks]=useState(true),[snapshot,setSnapshot]=useState<ArchiveSnapshot>(),[workRetry,setWorkRetry]=useState(0),[workError,setWorkError]=useState(''),[pageError,setPageError]=useState(''),[imageError,setImageError]=useState('');
 const viewport=useRef<HTMLDivElement>(null),cropBarRef=useRef<HTMLDivElement>(null),pointers=useRef(new Map<number,{x:number;y:number}>()),gesture=useRef<{x:number;y:number;left:number;top:number;distance?:number;zoom:number;anchor?:{x:number;y:number};moved?:boolean;multi?:boolean}>({x:0,y:0,left:0,top:0,zoom:1});
 const readingSaveTimer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined),readingRestoreKey=useRef('');
 // The zoom a pinch is at right now; it reaches state when the pinch ends.
 const zoomLive=useRef(1);
 // A zoom animates once React has laid out the new zoom (its frame padding changes with it): measuring before that made the page drop ~90 px first, then jump (Pedro's video, 30 nov).
 const pendingSettle=useRef<{before:DOMRect;place:()=>void;gentle?:boolean}|null>(null);
 useLayoutEffect(()=>{const p=pendingSettle.current;if(!p)return;pendingSettle.current=null;const el=viewport.current?.querySelector<HTMLElement>('.facsimile');if(!el)return;p.place();settleZoom(el,p.before,p.gentle)},[zoom]);useEffect(()=>{zoomLive.current=zoom},[zoom]);
 useEffect(()=>{setCropping(false);setCrop(null)},[hit.path,hit.position,hit.imageId]);
 // 13 dec F9: with a keyboard, ←/→ and Re Pág/Av Pág turn the page and «/» opens find-in-page. Never while
 // typing, inside a sheet or dialog, or zoomed in (there the arrows scroll the page); like every keyboard turn, without motion.
 const keyTurn=useRef<(e:KeyboardEvent)=>void>(()=>{});
 keyTurn.current=e=>{
  if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return;
  const t=e.target as HTMLElement|null;if(t?.closest('input,textarea,select,[contenteditable],[role=dialog],[role=alertdialog],.m3-sheet'))return;
  if(actions||goTo||clip||cropping||marking||text||document.querySelector('.m3-sheet,[role=dialog],[role=alertdialog]'))return;
  if(pdfOnly)return;
  const i=pages.findIndex((p:any)=>p.position===hit.position);
  if(e.key==='/'){e.preventDefault();setSearching(true);return}
  if(zoom>1.02)return;
  if(e.key==='ArrowRight'||e.key==='PageDown'){if(canQueue(1)){e.preventDefault();setQueued(1)}else if(i>=0&&i<pages.length-1){e.preventDefault();void turnTo(pages[i+1].position)}}
  else if(e.key==='ArrowLeft'||e.key==='PageUp'){if(canQueue(-1)){e.preventDefault();setQueued(-1)}else if(i>0){e.preventDefault();void turnTo(pages[i-1].position)}}
 };
 useEffect(()=>{const on=(e:KeyboardEvent)=>keyTurn.current(e);window.addEventListener('keydown',on);return()=>window.removeEventListener('keydown',on)},[]);
 useEffect(()=>{if(!cropping)return;const onKey=(e:KeyboardEvent)=>{if(e.key!=='Escape')return;e.preventDefault();setCropping(false);setCrop(null)};window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey)},[cropping]);
 const [viewportSize,setViewportSize]=useState<[number,number]>([0,0]),measured=useRef<[number,number]>([0,0]),keyboardHold=useRef(false);
 // The page rests in a fixed frame: centred on the screen and clear of the title bar, as
 // in Android. Showing or hiding the controls never resizes it, so the page never jumps.
 /** The issue's date sits at the end of a long title, where the ellipsis hides it; the page is already in the footer. */
 const issueDate=longDate(publicationIdentity(hit.title||'',hit.parentTitle).date);/* 9 dec: the one date form of Gardados, «15 de xuño de 1930» */
 const headerRef=useRef<HTMLElement>(null),[framePad,setFramePad]=useState(64),bottomRef=useRef<HTMLDivElement>(null),[bottomBar,setBottomBar]=useState(0);
 // 15 dec (layout-shift test): read before the first paint too, or the first frame fits the page as if there were no bar and it shrinks ~97 px a moment later.
 const barRead=useRef(false);useLayoutEffect(()=>{if(barRead.current)return;const h=bottomRef.current?.offsetHeight;if(h){barRead.current=true;setBottomBar(b=>Math.max(b,h))}});
 useEffect(()=>{const bar=bottomRef.current;if(!bar)return;const observer=new ResizeObserver(()=>{if(bar.offsetHeight)setBottomBar(h=>Math.max(h,bar.offsetHeight))/* opening the search form hides the bar for a moment; the frame must not follow it */});observer.observe(bar);return()=>observer.disconnect()},[]);
 useEffect(()=>{const header=headerRef.current;if(!header)return;const observer=new ResizeObserver(()=>{if(header.offsetHeight)setFramePad(header.offsetHeight)});observer.observe(header);return()=>observer.disconnect()},[]);
 const tapTimer=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
 useEffect(()=>()=>clearTimeout(tapTimer.current),[]);
 /* fix-layout-shift 13 dec: measured before the first paint, so the page is drawn at its fitted size from the start instead of filling the stage for a frame and then shrinking. */useLayoutEffect(()=>{const area=viewport.current;if(!area)return;let previous:[number,number]=[area.clientWidth,area.clientHeight];measured.current=previous;setViewportSize(previous);const observer=new ResizeObserver(()=>{previous=measured.current;const next:[number,number]=[area.clientWidth,area.clientHeight];if(next[0]===previous[0]&&next[1]===previous[1])return;/* 15 dec (Pedro, vídeo): while typing a search the keyboard only covers the page: the frame keeps its size, so the page neither shrinks nor jumps back */if(keyboardHold.current&&next[0]===previous[0]&&next[1]<previous[1])return;measured.current=next;const image=area.querySelector<HTMLElement>('.facsimile');const anchor=previous[0]&&previous[1]&&image?.offsetWidth&&image?.offsetHeight?[(area.scrollLeft+previous[0]/2-image.offsetLeft)/image.offsetWidth,(area.scrollTop+previous[1]/2-image.offsetTop)/image.offsetHeight]:null;previous=next;setViewportSize(next);if(anchor)requestAnimationFrame(()=>{const current=area.querySelector<HTMLElement>('.facsimile');if(current)area.scrollTo(current.offsetLeft+anchor[0]*current.offsetWidth-next[0]/2,current.offsetTop+anchor[1]*current.offsetHeight-next[1]/2)})});observer.observe(area);return()=>observer.disconnect()},[]);
 // On a wide screen the page has room to spare across, so it also keeps clear of the bar
 // below; on a phone it stays centred and the bar may lie over its foot, as in Android.
 const wide=viewportSize[0]>=900&&viewportSize[0]>viewportSize[1];
 const frameBottom=wide?Math.max(framePad,bottomBar):framePad;
 const frameHeight=Math.max(1,viewportSize[1]-framePad-frameBottom);
 // Until its dimensions are known, the silhouette uses the previous page's proportion.
 const ratio=natural[0]>1?natural[0]/natural[1]:1/1.45;
 // 14 dec (Pedro): while cropping, the page steps in from the sides, so the frame's handles never sit in the system's edge-swipe zone.
 const fitWidth=viewportSize[0]&&viewportSize[1]?Math.min(viewportSize[0]-(cropping?CROP_GUTTER*2:0),frameHeight*ratio):viewportSize[0];
 const [tooLarge,setTooLarge]=useState(false),[imageRetry,setImageRetry]=useState(0),[marksRetry,setMarksRetry]=useState(0);
 const [saving,setSaving]=useState(false),[saveError,setSaveError]=useState('');
 const pages=work?.path===hit.path?work.pages||[]:[];
 // 17 dec (critique F1, Pedro: «Páx. 9 · 11/85» and «Número impreso»): the number printed on an image, the one a researcher cites.
 const printedOf=(image:number)=>printedLabel(pages.find((p:any)=>p.position===image)?.label)??knownLabel(hit.path,image);
 // 15 dec (Pedro, vídeo): while the page index is on its way nobody knows yet where the work ends, so nothing may say it ends here.
 // The bar stays, the arrows stay live and a turn asked for meanwhile is kept and made as soon as the index arrives.
 const indexPending=work?.path!==hit.path&&!workError,[queued,setQueued]=useState(0);
 const canQueue=(step:number)=>indexPending&&(step>0||hit.position>1);
 // A work Galiciana keeps as one PDF has no page image to draw, and one without recognised text has nothing to ask for.
 const pdfOnly=work?.path===hit.path?!!work.pdf:!!hit.pdfPage,noText=work?.path===hit.path&&work.hasText===false;
 useEffect(()=>{if(work?.path===hit.path&&pdfOnly&&!hit.pdfPage)onChange({...hit,position:1,pdfPage:1,label:undefined,imageId:pages[0]?.imageId,provisional:false})},[pdfOnly,hit.pdfPage]);
 // ViewerScreen: the image a result names is the page the user asked for. When the page index
 // gives it another number, the number is corrected, never the image (433 → 435).
 const seedPage=hit.imageId?pages.find((p:any)=>p.imageId===hit.imageId):undefined;
 const imageId=seedPage?hit.imageId:pages.find((p:any)=>p.position===hit.position)?.imageId||hit.imageId;
 useEffect(()=>{if(seedPage&&(seedPage.position!==hit.position||hit.provisional||(!hit.label&&!!printedLabel(seedPage.label)))){if(isOrigin(hit.position,hit.imageId))origin.current.position=seedPage.position;onChange({...hit,position:seedPage.position,label:seedPage.label??hit.label??null,provisional:false,savedQuery:applied||(hit.offerQuery?hit.savedQuery:'')})}},[seedPage?.position,seedPage?.label,hit.provisional,hit.label]);
 // The page image comes decoded from memory when it was read ahead or seen a moment ago;
 // otherwise it is downloaded once and kept, so turning back is instant.
 const currentKey=pageKey(hit.path,hit.position,imageId);
 // The page is drawn only once decoded: no broken image, no alt text, no marks over a hole.
 const [shown,setShown]=useState<{key:string;page:PageImage}>();
 const displayed=shown?.key===currentKey?shown.page:cachedPage(currentKey);
 useLayoutEffect(()=>{if(displayed){rememberRatio('work:'+hit.path,displayed.width,displayed.height);setNatural(n=>n[0]===displayed.width&&n[1]===displayed.height?n:[displayed.width,displayed.height])}},[displayed]);
 useEffect(()=>{
  setImageError('');setTooLarge(false);
  if(pdfOnly)return;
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
     setImageError(tr('Non se puido abrir a páxina. Comproba a conexión e téntao de novo.','No se pudo abrir la página. Comprueba la conexión y vuelve a intentarlo.'));
    }
   }
  };
  void open(true);
  return()=>{clearTimeout(timer);controller.abort()};
 },[currentKey,imageRetry,pdfOnly]);
 const imageSource=displayed?.url;
 useEffect(()=>{const key=pageKey(hit.path,hit.position,imageId);if(!imageSource||readingRestoreKey.current===key)return;let live=true;readingRestoreKey.current=key;void store.readingPosition(hit).then(position=>{if(!live||!position)return;setZoom(position.zoom);requestAnimationFrame(()=>requestAnimationFrame(()=>{if(!live)return;const area=viewport.current;if(area)area.scrollTo({left:position.x*Math.max(0,area.scrollWidth-area.clientWidth),top:position.y*Math.max(0,area.scrollHeight-area.clientHeight),behavior:'auto'})}))}).catch(()=>{});return()=>{live=false}},[hit.path,hit.position,hit.pdfPage,imageId,imageSource]);
 useEffect(()=>{const area=viewport.current;if(!area)return;const save=()=>{clearTimeout(readingSaveTimer.current);readingSaveTimer.current=setTimeout(()=>{const x=Math.max(0,area.scrollWidth-area.clientWidth),y=Math.max(0,area.scrollHeight-area.clientHeight);void store.saveReadingPosition(hit,{zoom:zoomLive.current,x:x?area.scrollLeft/x:0,y:y?area.scrollTop/y:0}).catch(()=>{})},500)};area.addEventListener('scroll',save,{passive:true});save();return()=>{area.removeEventListener('scroll',save);clearTimeout(readingSaveTimer.current)}},[hit.path,hit.position,hit.pdfPage,zoom]);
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
 // Opening a page happens many times a day, so the wait does not move. The miniature already
 // on screen fills this page's frame, uncropped, until the plate replaces it. A later page
 // never shows one: the bars, or the plate if it is already here.
 const openedId=useRef(hit.imageId),openedPos=useRef(hit.position);
 const standinRef=useRef<HTMLImageElement>(null),[standinFailed,setStandinFailed]=useState(false),[standinOn,setStandinOn]=useState(false);
 const isOpened=openedId.current?imageId===openedId.current:hit.position===openedPos.current;
 const standinSrc=(isOpened||!!imageError)&&!pdfOnly&&imageId&&!standinFailed?thumb({imageId}):undefined;
 // The list already has this miniature. Resetting a flag in an effect lost that load, and the bars covered it.
 useLayoutEffect(()=>{const img=standinRef.current;if(img?.complete&&img.naturalWidth>0)setStandinOn(true)},[standinSrc]);
 // «Recomendacións da casa»: the guide shows on the recommended page only, and once closed stays closed.
 const [reco]=useState(()=>guide?cachedRecos()?.items.find(r=>recoKey(r)===guide):undefined);
 const recoHere=!!reco&&reco.path===hit.path&&hit.position===(reco.whole?1:reco.position);
 const [guideOpen,setGuideOpen]=useState(true),[zoneIndex,setZoneIndex]=useState(0),guided=useRef(false);
 // The admin marks zones on their own phone (⋮ › Sinalar), before publishing.
 const [marking,setMarking]=useState(false),[draftZones,setDraftZones]=useState<Zone[]>([]),[draftWhole,setDraftWhole]=useState(false),[draftSel,setDraftSel]=useState(0),[markError,setMarkError]=useState(''),[markSaving,setMarkSaving]=useState(false);
 // A tap on the page while the admin's comment shows takes it away, words and line (Pedro, 30 nov).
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
 useEffect(()=>{const update=()=>store.snapshot().then(setSnapshot).catch(e=>setError(errorText(e)));void update();return store.subscribe(()=>void update())},[]);
 useEffect(()=>{const controller=new AbortController();const known=cachedWork(hit.path);setWork((previous:any)=>previous?.path===hit.path?previous:known?{...known,path:hit.path}:undefined);setWorkError('');if(known)return()=>controller.abort();// ViewerScreen: Galiciana sometimes fails the first request of a session, so the page
 // index is asked again twice (after 0.7 s and 1.4 s) before giving up.
 void (async()=>{for(let attempt=0;;attempt++){try{const w=await ((attempt===0&&workAhead.get(hit.path))||api('work?path='+hit.path,undefined,controller.signal));if(!Array.isArray(w.pages)||!w.pages.length)throw Error('No page index');return w}catch(e){if(controller.signal.aborted||attempt>=2)throw e;await new Promise(r=>setTimeout(r,700*(attempt+1)))}}})().then(w=>{if(controller.signal.aborted)return;rememberWork(hit.path,w);void store.settleWork(hit.path,w.pages).catch(()=>{});setWork({...w,path:hit.path})}).catch(()=>{if(!controller.signal.aborted)setWorkError(tr('Non se puido consultar o índice de páxinas. Podes seguir lendo esta imaxe. Téntao de novo para recuperar a navegación.','No se pudo consultar el índice de páginas. Puedes seguir leyendo esta imagen. Reintenta para recuperar la navegación.'))});return()=>controller.abort()},[hit.path,workRetry]);
 useEffect(()=>{setZoom(1);setSelected(0);setPage(undefined);{const hint=displayed?[displayed.width,displayed.height] as [number,number]:ratioHint(hit.path,imageId||undefined);if(hint)setNatural(hint)};viewport.current?.scrollTo(0,0);void store.rememberReading(hit).catch(e=>setError(errorText(e)))},[hit.path,hit.position,hit.pdfPage]);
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
 useEffect(()=>{if(!queued)return;if(workError||cropping||marking||searching||zoom>1.02){setQueued(0);return}if(indexPending)return;const target=index>=0?pages[index+queued]:undefined;setQueued(0);if(target)turnTo(target.position)},[queued,indexPending,workError,cropping,marking,searching,zoom]);
 useEffect(()=>{setQueued(0)},[hit.path]);
 // 15 dec (Pedro, vídeo): the search on the page lives while you type. It opens with the keyboard and closes when the
 // keyboard goes (Back, its arrow, a tap on the page), not only with «Buscar»: left open it hid the capsule and nothing closed it.
 useEffect(()=>{keyboardHold.current=searching;const area=viewport.current;if(!searching&&area){const now:[number,number]=[area.clientWidth,area.clientHeight];if(now[0]!==measured.current[0]||now[1]!==measured.current[1]){measured.current=now;setViewportSize(now)}}
  const vv=window.visualViewport;if(!searching||!vv)return;const base=vv.height;let opened=false;
  const onResize=()=>{if(vv.height<base-120)opened=true;else if(opened&&vv.height>base-60)setSearching(false)};
  vv.addEventListener('resize',onResize);return()=>vv.removeEventListener('resize',onResize)},[searching]);
 const retryFailed=()=>{if(workError)setWorkRetry(n=>n+1);if(pageError)setMarksRetry(n=>n+1);if(imageError){forgetPage(currentKey);setShown(undefined);setImageRetry(n=>n+1)}};
 // Pages with matches come first from the search results, which already named them:
 // entering downloads nothing but the open page. Reading the rest of the document is the
 // reader's choice, two pages at a time.
 const [matchPages,setMatchPages]=useState<Map<number,number>>(()=>new Map()),[scanRequest,setScanRequest]=useState(0),[scan,setScan]=useState({checked:0,toCheck:0,failed:0});
 useEffect(()=>{setScanRequest(0);setScan({checked:0,toCheck:0,failed:0});setMatchPages(new Map(hintedPages(hit.path,applied,pages).map(p=>[p,0])))},[hit.path,applied]);
 // Once the index is here, each chip moves to where its result's image really is.
 useEffect(()=>{if(!pages.length)return;const fixed=hintedPages(hit.path,applied,pages);if(!fixed.length)return;setMatchPages(m=>{const out=new Map<number,number>(fixed.map(p=>[p,m.get(p)||0]));for(const [k,v] of m)if(v>0)out.set(k,v);return out})},[pages.length]);
 useEffect(()=>{
  if(!scanRequest||!applied.trim()||!pages.length)return;
  const controller=new AbortController(),order=scanOrder(hit.position,pages.length);
  let next=0,checked=0,failed=0;setScan({checked:0,toCheck:order.length,failed:0});
  const worker=async()=>{while(next<order.length&&!controller.signal.aborted){const pos=order[next++],id=pages.find((p:any)=>p.position===pos)?.imageId;
   try{const r=await countInText(hit.path,pos,id,applied,controller.signal);if(controller.signal.aborted)return;if(r>0)setMatchPages(m=>new Map(m).set(pos,r))}catch{if(controller.signal.aborted)return;failed++}
   checked++;setScan({checked,toCheck:order.length,failed})}};
  void Promise.all([worker(),worker()]);return()=>controller.abort()},[scanRequest]);
 // 13 dec F2: a page turned to keeps neither the extracts of the result it was opened from nor, unless
// the term is known to be on it, the search: Gardados said «Atopada buscando…» on pages without it.
 const onMatch=isOrigin(hit.position,imageId)||matchPages.has(hit.position)||(page?.alto?.matches?.length??0)>0;
 const fullHit={...hit,...(pdfOnly?{pdfPage:hit.pdfPage??1}:{}),imageId,snippets:isOrigin(hit.position,imageId)?origin.current.snippets:[],savedQuery:onMatch?applied||(hit.offerQuery?hit.savedQuery:''):''};
 const historyLabel=pdfOnly?undefined:printedOf(hit.position)??printedLabel(hit.label);
 useEffect(()=>{noteVisit({...fullHit,label:historyLabel})},[hit.path,hit.position,fullHit.pdfPage,imageId,historyLabel]);
 // While Galiciana is slow (5–8 s a page), «Localizando…» says so after 4 s, and the nearest
 // pages' thumbnails come first: a page still loading shows its own miniature, not grey bars.
 useEffect(()=>{if(!loading){setSlow(false);return}const t=setTimeout(()=>setSlow(true),4000);return()=>clearTimeout(t)},[loading]);
 // The page asked for opens on its own; once it is on screen, and after a pause for its
 // marks, its two neighbours are read ahead, first the one in the reading direction.
 // A jump stops what was being read ahead for the page left behind: nothing new starts for it.
 useEffect(()=>{if(!displayed||!pages.length)return;let left=false;const timer=setTimeout(()=>{void(async()=>{for(const step of [readingDirection,-readingDirection]){if(left)return;const p=pages.find((x:any)=>x.position===hit.position+step);if(p?.imageId)try{await preloadPage(hit.path,p.position,p.imageId)}catch{/* read ahead is a bonus */}if(!left&&p&&step===readingDirection&&applied.trim()&&!noText)try{await loadMarks(hit.path,p.position,p.imageId,applied)}catch{/* idem */}}})()},800);return()=>{left=true;clearTimeout(timer)}},[displayed?.url,pages.length,applied,noText]);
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
 function turnTo(target:number|undefined,from=0,velocity=0){
  if(target===undefined||target===hit.position)return;
  const p=pages.find((x:any)=>x.position===target);if(!p)return;
  const dir=target>hit.position?1:-1,live=catchPage();setReadingDirection(dir);
  if(reduceMotion||keyboardInput()||!displayed||zoomLive.current>1.02){setTurn(null);setDragX(0);change(target);return}
  // A turn can be interrupted: the next one starts from where the arriving page is right now.
  setTurn({id:++turnId.current,dir,from:turn?live:from,page:displayed,width:pageWidth(displayed.width,displayed.height),velocity});setDragX(0);change(target);
 }const matches=page?.alto?.matches||[],count=matches.length;const saved=snapshot?.hits.some(h=>keyOf(h)===keyOf(fullHit)),inFolders=!!snapshot?.folderMap[keyOf(fullHit)]?.length,savedNote=!!(snapshot?.hits.find(h=>keyOf(h)===keyOf(fullHit)) as any)?.note;const index=pages.findIndex((p:any)=>p.position===hit.position);
 function change(position:number){const p=pages.find((p:any)=>p.position===position);if(p)onChange({...hit,imageId:p.imageId,position,label:p.label??null,provisional:false,snippets:isOrigin(position,p.imageId)?origin.current.snippets:[],savedQuery:applied||(hit.offerQuery?hit.savedQuery:'')})}
 // ViewerGeometry.focusPageMatch: same fit/zoom rule; browser scroll limits constrain offsets.
 function goMatch(forward:boolean){const keys=[...matchPages.keys()],others=keys.filter(p=>p!==hit.position),atEnd=forward?selected>=count-1:selected<=0;
  if((!count||atEnd)&&others.length){const target=adjacentMatchPage(keys,hit.position,forward);if(target!==undefined){turnTo(target);return}}
  focusMatch(forward?selected+1:selected-1)}
 function focusMatch(n:number){if(!count)return;const next=(n+count)%count;setSelected(next);const box=matches[next].boxes[0],area=viewport.current,size=page?.alto.pageSize;if(!box||!area||!size||natural[0]<=1)return;const fit=Math.min(area.clientWidth/natural[0],area.clientHeight/natural[1]),widthAtFit=box.width*natural[0]*fit/Math.max(1,size[0]);const targetZoom=Math.min(8,Math.max(zoom,Math.max(2,Math.min(5,area.clientWidth*.65/Math.max(1,widthAtFit)))));const element=area.querySelector<HTMLElement>('.facsimile');if(!element||!fitWidth){setZoom(targetZoom);return}const before=element.getBoundingClientRect();element.parentElement?.classList.toggle('zoomed',targetZoom>1.02);element.style.width=`${fitWidth*clampZoom(targetZoom)}px`;const place=()=>{const scale=element.offsetWidth/size[0];area.scrollTo({left:element.offsetLeft+(box.left+box.width/2)*scale-area.clientWidth/2,top:element.offsetTop+(box.top+box.height/2)*scale-area.clientHeight/2,behavior:'auto'})};place();zoomLive.current=clampZoom(targetZoom);if(clampZoom(targetZoom)===zoom)settleZoom(element,before);else{pendingSettle.current={before,place};setZoom(targetZoom)}}
 // A recommended zone: it fills about two thirds of the width, a little above the middle, so the
 // card below never covers it. The same motion as going to a match.
 function focusZone(n:number){const z=reco?.zones[n];const area=viewport.current,element=area?.querySelector<HTMLElement>('.facsimile');if(!z||!area||!element||!fitWidth||natural[0]<=1)return;setZoneIndex(n);const targetZoom=clampZoom(zoneTarget(z,{width:area.clientWidth,height:area.clientHeight},natural));const before=element.getBoundingClientRect();element.parentElement?.classList.toggle('zoomed',targetZoom>1.02);element.style.width=`${fitWidth*targetZoom}px`;const place=()=>{area.scrollTo({left:element.offsetLeft+(z.x+z.w/2)*element.offsetWidth-area.clientWidth/2,top:element.offsetTop+(z.y+z.h/2)*element.offsetHeight-area.clientHeight*.4,behavior:'auto'})};place();zoomLive.current=targetZoom;if(targetZoom===zoom)settleZoom(element,before,true);else{pendingSettle.current={before,place,gentle:true};setZoom(targetZoom)}}
 // The whole page first for a moment, so the reader sees where the fragment sits, then the glide in.
 // Nothing waits on it: a finger on the page before then keeps the page as it is.
 const focusLatest=useRef(focusZone);focusLatest.current=focusZone;const guideTimer=useRef<()=>void>(()=>{});useEffect(()=>()=>guideTimer.current(),[]);
 useEffect(()=>{if(!recoHere||guided.current||!imgReady||!fitWidth||natural[0]<=1)return;guided.current=true;if(!reco!.zones.length)return;const area=viewport.current;let timer=0;const stop=()=>{clearTimeout(timer);area?.removeEventListener('pointerdown',stop)};timer=window.setTimeout(()=>{area?.removeEventListener('pointerdown',stop);focusLatest.current(0)},550);area?.addEventListener('pointerdown',stop);guideTimer.current=stop},[recoHere,imgReady,fitWidth,natural[0]]);
 // OCR arriving or changing never takes control of the reader's zoom/position.
 function applyZoom(value:number,anchor:{x:number;y:number},point:{x:number;y:number},commit=true){
  const area=viewport.current,element=area?.querySelector<HTMLElement>('.facsimile');if(!area||!element||!fitWidth)return;
  const next=clampZoom(value),width=fitWidth*next,height=width*natural[1]/natural[0];
  // Apply size and scroll together, before paint; React retains the same width on render.
  element.parentElement?.classList.toggle('zoomed',next>1.02);
  element.style.width=`${width}px`;
  const scroll=anchoredScroll(anchor,point,{width:area.clientWidth,height:area.clientHeight},{width,height},{x:element.offsetLeft,y:element.offsetTop},{width:area.scrollWidth,height:area.scrollHeight});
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
 const comparisonIndex=comparison?.findIndex(page=>hitKey(page)===hitKey(fullHit))??-1;
 function selectComparePage(page:Hit){const pair=[fullHit,page];try{sessionStorage.setItem('gdp-compare-pages',JSON.stringify(pair))}catch{}setComparison(pair);setComparePicker(false);onChange(page)}
 function stopComparing(){try{sessionStorage.removeItem('gdp-compare-pages')}catch{}setComparison(null)}
 useEffect(()=>{if(comparison&&comparisonIndex<0)stopComparing()},[comparison,comparisonIndex]);
 function focusSavedAnchor(){const a=hit.anchor,area=viewport.current,image=area?.querySelector<HTMLElement>('.facsimile');if(!a||!area||!image)return;setActions(false);const box=image.getBoundingClientRect();zoomTo(Math.max(zoom,2.4),{x:box.left+(a.x+a.w/2)*box.width,y:box.top+(a.y+a.h/2)*box.height})}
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
 const loupeTimer=useRef<ReturnType<typeof setTimeout>>(undefined),loupeOn=useRef(false),loupeFrame=useRef(0),loupeMove=useRef<((x:number,y:number)=>void)|null>(null),[loupe,setLoupe]=useState<{x:number;y:number;src:string;marks:string;box:DOMRect}|null>(null),pinchPending=useRef<(()=>void)|null>(null),pinchFrame=useRef(0),holdStill=useRef(false);
 function flushPinch(){cancelAnimationFrame(pinchFrame.current);pinchFrame.current=0;const run=pinchPending.current;pinchPending.current=null;run?.()}
 useEffect(()=>()=>cancelAnimationFrame(pinchFrame.current),[]);
 function startGesture(area:HTMLDivElement){
  flushPinch();
  const values=[...pointers.current.values()],first=values[0];if(!first)return;
  const previous=gesture.current,element=area.querySelector<HTMLElement>('.facsimile');element?.getAnimations({subtree:true}).forEach(a=>a.finish());
  if(values.length>=2&&(swiping.current||turn)){swiping.current=false;catchPage();setTurn(null);setDragX(0)}
  const midpoint=values.length>=2?{x:(values[0].x+values[1].x)/2,y:(values[0].y+values[1].y)/2}:first;
  gesture.current={x:first.x,y:first.y,left:area.scrollLeft,top:area.scrollTop,zoom:clampZoom(element&&fitWidth?element.offsetWidth/fitWidth:zoom),distance:values.length>=2?Math.hypot(values[0].x-values[1].x,values[0].y-values[1].y):undefined,anchor:element?imageAnchor(midpoint,element.getBoundingClientRect()):undefined,moved:values.length>=2||previous.moved,multi:values.length>=2||previous.multi};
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
  if(holdStill.current){const g=gesture.current,point=pointers.current.get(id);if(!point)return;const tap=!cancelled&&pointers.current.size===1&&!g.moved&&Math.hypot(point.x-g.x,point.y-g.y)<6;pointers.current.delete(id);if(tap){clearTimeout(tapTimer.current);tapTimer.current=setTimeout(()=>onQuiet(!quiet),300)}if(!pointers.current.size){holdStill.current=false;gesture.current={x:0,y:0,left:0,top:0,zoom:1}}return}
  const g=gesture.current,point=pointers.current.get(id);if(!point)return;
  // Android ViewerScreen: a turn needs a fifth of the width and a mostly horizontal drag.
  // A quick flick turns too: what counts is where its momentum would carry the page (Apple).
  const dx=point.x-g.x,dy=point.y-g.y,now=performance.now(),samples=track.current.filter(p=>now-p.t<100)/* a finger that stopped before lifting throws nothing */,a=samples[0],b=samples[samples.length-1],vx=a&&b&&b.t>a.t?(b.x-a.x)/(b.t-a.t):0,thrown=dx+project(vx);track.current=[];
  const side=dx<0?1:-1,far=!cancelled&&Math.abs(dx)>Math.abs(dy)*1.5&&(Math.abs(dx)>area.clientWidth*.22||(Math.sign(thrown)===Math.sign(dx)&&Math.abs(thrown)>area.clientWidth/2)),turns=far&&canTurn(side);
  if(swiping.current&&pointers.current.size===1){swiping.current=false;pointers.current.delete(id);gesture.current={x:0,y:0,left:0,top:0,zoom:1};
   if(turns)turnTo(pages[index+side]?.position,dragRef.current,vx);else{if(far&&canQueue(side))setQueued(side);settlePage(vx)}return}
  // An enlarged page stays at the edge reached by the finger. It never turns there.
  if(pointers.current.size===1&&dragRef.current&&!turn)settlePage(0);
  if(!cancelled&&pointers.current.size===1&&!g.moved&&Math.hypot(point.x-g.x,point.y-g.y)<6){clearTimeout(tapTimer.current);tapTimer.current=setTimeout(()=>onQuiet(!quiet),300)}
  pointers.current.delete(id);
  // The pinch settles into state once, when it ends.
  if(pointers.current.size<2&&zoomLive.current!==zoom)setZoom(zoomLive.current);
  if(pointers.current.size)startGesture(area);else gesture.current={x:0,y:0,left:0,top:0,zoom:1};
 }
 const [undo,setUndo]=useState(false),[show,setShow]=useState(''),[askRemove,setAskRemove]=useState<Hit|null>(null),snackTarget=useRef<Hit|null>(null);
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
 function notify(text:string,options:{undo?:boolean;organize?:boolean;show?:string;page?:Hit}={}){snackTarget.current=options.page??null;setMessage(text);setUndo(!!options.undo);setOffer(!!options.organize);setShow(options.show&&onShowFolder?options.show:'');setSnackId(n=>n+1)}
 function startCrop(){
  const img=imgRef.current,view=viewport.current;
  if(!img||!view||!imgReady||pdfOnly||imageError||!img.naturalWidth)return;
  const ir=img.getBoundingClientRect(),vr=view.getBoundingClientRect();
  const headerBottom=headerRef.current?.getBoundingClientRect().bottom??vr.top;
  const barTop=bottomRef.current?.getBoundingClientRect().top??vr.bottom;
  const left=Math.max(ir.left,vr.left),topEdge=Math.max(ir.top,headerBottom),right=Math.min(ir.right,vr.right),bottomEdge=Math.min(ir.bottom,barTop);
  const w=Math.max(0,right-left),h=Math.max(0,bottomEdge-topEdge);
  const next=w<1||h<1||ir.width<1||ir.height<1?{x:0,y:0,w:1,h:1}:{x:(left-ir.left)/ir.width,y:(topEdge-ir.top)/ir.height,w:Math.min(1,w/ir.width),h:Math.min(1,h/ir.height)};
  next.x=Math.max(0,Math.min(1-next.w,next.x));next.y=Math.max(0,Math.min(1-next.h,next.y));
  setActions(false);setSearching(false);if(quiet)onQuiet(false);setRetryCrop(false);setCrop(next);setCropping(true);
 }
 const cropCaption=useRef(true);
 const fragmentIdentity=publicationIdentity(hit.title||'',hit.parentTitle);
 const fragmentTitle=fragmentIdentity.shortTitle||'Documento';
 const fragmentMeta=[issueDate,fragmentIdentity.issue,pageName(hit)].filter(Boolean).join(' · ');
 const fragmentCite=[fragmentTitle,fragmentMeta].filter(Boolean).join(' · ');
 async function runFragment(caption=cropCaption.current){
  cropCaption.current=caption;
  const img=imgRef.current;
  if(busy||!crop||!img||!img.naturalWidth||!img.naturalHeight)return;
  const box=img.getBoundingClientRect();
  const naturalAspect=img.naturalWidth/img.naturalHeight,shownAspect=box.width/box.height;
  if(!box.width||!box.height||Math.abs(naturalAspect-shownAspect)/naturalAspect>0.02){
   setRetryCrop(true);notify(tr('Non se puido recortar: a imaxe en pantalla non coincide co orixinal.','No se pudo recortar: la imagen en pantalla no coincide con el original.'));return;
  }
  const title=fragmentTitle;
  const meta=fragmentMeta;
  setBusy(true);setError('');setRetryCrop(false);setUndo(false);setOffer(false);setRetryDownload(undefined);
  setMessage(tr('Gardando o fragmento…','Guardando el fragmento…'));setSnackId(n=>n+1);
  let bitmap:ImageBitmap|undefined;
  try{
   const src=img.currentSrc||img.src;
   const same=src.startsWith('blob:')||src.startsWith(location.origin);
   const response=same?await fetch(src):undefined;
   if(response&&!response.ok)throw Error(tr('Non se puido ler a imaxe da páxina.','No se pudo leer la imagen de la página.'));
   const bytes=response?new Uint8Array(await response.arrayBuffer()):await imageBytes(fullHit);
   bitmap=await createImageBitmap(new Blob([bytes as BlobPart]));
   const decoded=bitmap.width/bitmap.height;
   if(Math.abs(naturalAspect-decoded)/naturalAspect>0.02)throw Error(tr('Non se puido recortar: a imaxe en pantalla non coincide co orixinal.','No se pudo recortar: la imagen en pantalla no coincide con el original.'));
   const blob=await fragmentJpeg(bitmap,{width:bitmap.width,height:bitmap.height},{x:crop.x*bitmap.width,y:crop.y*bitmap.height,width:crop.w*bitmap.width,height:crop.h*bitmap.height},title,meta,caption);
   // Overdrive A: the cut lifts off the page as a clipping, from where the frame was.
   const from=document.querySelector('.crop-frame')?.getBoundingClientRect()??null;
   setCropping(false);setCrop(null);setMessage('');setClip({blob,from});
  }catch(e){setRetryCrop(true);notify(tr(`Non se puido recortar o fragmento. ${errorText(e)}`,`No se pudo recortar el fragmento. ${errorText(e)}`))}
  finally{bitmap?.close();setBusy(false)}
 }
 async function runDownload(kind:'JPEG'|'PDF',target:Hit=fullHit){setBusy(true);setError('');setMessage(tr(`Gardando a páxina ${target.pdfPage??target.position}…`,`Guardando página ${target.pdfPage??target.position}…`));setUndo(false);setOffer(false);setRetryDownload(undefined);setSnackId(n=>n+1);try{if(kind==='JPEG')await jpegDownload(target);else await pdfDownload([target]);notify(tr(`Páxina ${target.pdfPage??target.position} gardada nas descargas do navegador`,`Página ${target.pdfPage??target.position} guardada en las descargas del navegador`))}catch(e){notify(tr(`Non se puido descargar a páxina. ${errorText(e)}`,`No se pudo descargar la página. ${errorText(e)}`),{page:target});setRetryDownload(kind)}finally{setBusy(false)}}
 const retryHere=!loading&&!noText&&!!page&&!count&&(page.alto.status==='UNAVAILABLE'||!!page.ocrFailed),failedHere=retryHere&&!page?.matchCount;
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
 const capsulePrinted=(l=>l&&l!==String(hit.position)?l:undefined)(printedOf(hit.position));
 const pageTotal=pages.length||'…';
 const capsuleText=capsulePrinted
  ?tr(`Páx. ${capsulePrinted} · ${hit.position}/${pageTotal}`,`Pág. ${capsulePrinted} · ${hit.position}/${pageTotal}`)
  :tr(`Páx. ${hit.position} / ${pageTotal}`,`Pág. ${hit.position} / ${pageTotal}`);
 // 17 dec (critique F1): «Ir á páxina» takes the printed number when the work has it; otherwise the image's.
 const printedHit=goText?pages.find((p:any)=>printedLabel(p.label)===goText)?.position:undefined,wanted=printedHit??Number(goText),goValid=!!goText&&Number.isInteger(wanted)&&wanted>=1&&wanted<=pages.length,anyPrinted=pages.some((p:any)=>printedLabel(p.label)&&printedLabel(p.label)!==String(p.position));
 const cropPinch=useRef<{distance:number;zoom:number;anchor:{x:number;y:number}}|null>(null);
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
   cropPinch.current={distance:Math.max(1,gesture.distance),zoom:zoomLive.current,anchor:imageAnchor({x:gesture.x,y:gesture.y},img.getBoundingClientRect())};
   return;
  }
  if(gesture.phase==='end'){cropPinch.current=null;if(zoomLive.current!==zoom)setZoom(zoomLive.current);return}
  const g=cropPinch.current;if(!g)return;
  applyZoom(g.zoom*gesture.distance/g.distance,g.anchor,{x:gesture.x-view.left,y:gesture.y-view.top},false);
 }
 function onCropZoomAt(){const focus=cropFocus();if(focus)applyZoom(zoomLive.current>1?1:2.5,focus.anchor,focus.point)}
 function onCropWheel(_x:number,_y:number,deltaY:number){const focus=cropFocus();if(focus)applyZoom(zoom*Math.exp(-deltaY*.01),focus.anchor,focus.point)}
 /** Where a finger lands on the page. The leaving page of a turn hands its touches here too (see turn-layer). */
 function pointerDown(area:HTMLDivElement,e:{pointerId:number;clientX:number;clientY:number;pointerType:string}){if(cropping)return;clearTimeout(tapTimer.current);area.setPointerCapture(e.pointerId);if(!pointers.current.size)holdStill.current=!imgReady;if(holdStill.current){pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});gesture.current={x:e.clientX,y:e.clientY,left:area.scrollLeft,top:area.scrollTop,zoom:zoomLive.current,moved:false};return}if(!pointers.current.size){track.current=[{x:e.clientX,t:performance.now()}];if(!turn&&dragRef.current)setDragX(catchPage())}pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});startGesture(area);
  // Overdrive C (12 dec, Pedro): a finger held still on the page for 450 ms brings up a reading loupe over it.
  clearTimeout(loupeTimer.current);if(e.pointerType==='touch'&&pointers.current.size===1&&imgReady){const id=e.pointerId;loupeTimer.current=setTimeout(()=>{const g=gesture.current,pt=pointers.current.get(id),img=imgRef.current;if(!pt||!img||pointers.current.size!==1||g.moved||swiping.current)return;loupeOn.current=true;navigator.vibrate?.(6);setLoupe({x:pt.x,y:pt.y,src:img.currentSrc||img.src,marks:img.parentElement?.querySelector('.ocr-overlay')?.outerHTML??'',box:img.getBoundingClientRect()})},450)}}
 return <div className={'viewer native-viewer '+(quiet?'quiet':'')+(cropping?' cropping':'')} style={{'--frame-pad':`${framePad}px`,'--frame-bottom':`${frameBottom}px`,'--guide-height':`${bottomBar}px`} as React.CSSProperties}>
 <div className="viewer-viewport" aria-hidden={pdfOnly||undefined} inert={pdfOnly||undefined} ref={viewport} style={{touchAction:imgReady?undefined:'none'}} tabIndex={0} onContextMenu={e=>{/* audit 12 dec: Chrome on Android opens its image menu on a held finger, just as the loupe comes up; a mouse keeps its menu */const kind=(e.nativeEvent as PointerEvent).pointerType;if(kind==='touch'||(!kind&&loupeOn.current))e.preventDefault()}} role="group" aria-label={fineMouse?tr('Imaxe dixitalizada. Usa os controis de zoom ou arrastra para desprazarte.','Imagen digitalizada. Usa los controles de zoom o arrastra para desplazarte.'):tr('Imaxe dixitalizada. Pellizca ou toca dúas veces para achegar; arrastra para desprazarte.','Imagen digitalizada. Pellizca o toca dos veces para acercar; arrastra para desplazarte.')} onKeyDown={e=>{if(cropping){if(e.key==='Escape'){e.preventDefault();setCropping(false);setCrop(null)}else if(e.key==='+'||e.key==='='){e.preventDefault();zoomTo(zoom*1.3)}else if(e.key==='-'){e.preventDefault();zoomTo(zoom/1.3)}return}if(e.key==='Enter'){e.preventDefault();onQuiet(!quiet)}if(e.key==='+'){e.preventDefault();zoomTo(zoom*1.3)}if(e.key==='-'){e.preventDefault();zoomTo(zoom/1.3)}}} onWheel={e=>{if(e.ctrlKey){e.preventDefault();zoomTo(zoom*Math.exp(-e.deltaY*.01),{x:e.clientX,y:e.clientY});return}if(cropping)return}} onPointerDown={e=>pointerDown(e.currentTarget,e)} onPointerMove={e=>{
  if(loupeOn.current){const x=e.clientX,y=e.clientY;cancelAnimationFrame(loupeFrame.current);/* audit 12 dec: only the lens follows the finger; the viewer is not drawn again on every frame */loupeFrame.current=requestAnimationFrame(()=>loupeMove.current?.(x,y));return}
  if(cropping)return;
  if(!pointers.current.has(e.pointerId))return;
  pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(holdStill.current){const g=gesture.current,dx=e.clientX-g.x,dy=e.clientY-g.y;if(Math.hypot(dx,dy)>=6)g.moved=true;
   // 14 dec (Pedro, «1»): right after a turn the arriving page is still loading, and a swipe then was lost. Turning needs no
   // image (the next page comes in attached even while it loads), so a clearly horizontal drag becomes a swipe; pan, pinch and the loupe still wait for the image.
   if(pointers.current.size!==1||zoomLive.current>1.02||Math.abs(dx)<=8||Math.abs(dx)<=Math.abs(dy))return;
   holdStill.current=false;track.current=[{x:g.x,t:performance.now()}]}
  const values=[...pointers.current.values()],g=gesture.current,area=e.currentTarget;
  if(values.length>=2&&g.distance&&g.anchor&&imgReady){dismissZoomHint();
   const rect=area.getBoundingClientRect(),distance=Math.hypot(values[0].x-values[1].x,values[0].y-values[1].y);
   // At most one resize per frame, whatever the touch rate: each one re-lays-out the page.
   const next=g.zoom*distance/g.distance,anchor=g.anchor,point={x:(values[0].x+values[1].x)/2-rect.left,y:(values[0].y+values[1].y)/2-rect.top};
   pinchPending.current=()=>applyZoom(next,anchor,point,false);if(!pinchFrame.current)pinchFrame.current=requestAnimationFrame(flushPinch);
  }else if(values.length===1){const dx=e.clientX-g.x,dy=e.clientY-g.y;if(Math.hypot(dx,dy)>=6)g.moved=true;
   if(zoomLive.current<=1.02&&(swiping.current||(Math.abs(dx)>8&&Math.abs(dx)>Math.abs(dy)))){if(!swiping.current){swipeBase.current=catchPage();setTurn(null)}swiping.current=true;const now=performance.now();track.current=[...track.current.filter(p=>now-p.t<100),{x:e.clientX,t:now}];const side=dx<0?1:-1,x=swipeBase.current+(canTurn(side)||canQueue(side)?dx:Math.sign(dx)*rubberband(Math.abs(dx),area.clientWidth));
   // The finger produces this motion, so it follows even with reduced motion; only the release is instant.
   setDragX(x);return}
   area.scrollLeft=g.left-dx;area.scrollTop=g.top-dy;
 }}} onPointerUp={e=>endPointer(e.currentTarget,e.pointerId)} onPointerCancel={e=>endPointer(e.currentTarget,e.pointerId,true)} onLostPointerCapture={e=>endPointer(e.currentTarget,e.pointerId,true)} onDoubleClick={e=>{if(cropping)return;clearTimeout(tapTimer.current);zoomTo(zoom>1?1:2.5,{x:e.clientX,y:e.clientY})}}><div className={'facsimile-stage'+(recoHere&&zoom>1?' guided':'')+(zoom>1.02?' zoomed':'')} style={searching&&viewportSize[1]?{minHeight:`${viewportSize[1]}px`}:undefined}><div className="facsimile" role="img" aria-label={tr(`Páxina ${hit.position} de ${hit.title}`,`Página ${hit.position} de ${hit.title}`)} aria-busy={!imgReady&&!imageError&&!pdfOnly} style={{width:fitWidth?`${fitWidth*zoom}px`:`${zoom*100}%`,aspectRatio:natural[0]>1?`${natural[0]}/${natural[1]}`:'1/1.45'}}>{imageSource&&<img ref={imgRef} referrerPolicy="no-referrer" src={imageSource} alt="" className={imgReady?'ready':''} draggable={false} onLoad={e=>{const img=e.currentTarget;setImageError('');setNatural([img.naturalWidth,img.naturalHeight]);const loaded=img.getAttribute('src')||'';if(imageId&&performance.now()-shownAt.current>120&&!matchMedia('(prefers-reduced-motion: reduce)').matches){setLeaving(loaded);setTimeout(()=>setLeaving(l=>l===loaded?'':l),180)}setReadySrc(loaded)}} onError={()=>setImageError(tr('Non se puido abrir a páxina. Comproba a conexión e téntao de novo.','No se pudo abrir la página. Comprueba la conexión y vuelve a intentarlo.'))}/>}{standinSrc&&(!imgReady||(!!leaving&&leaving===imageSource))&&<img ref={standinRef} className={'page-standin'+(imgReady?' leaving':'')} src={standinSrc} alt="" draggable={false} aria-hidden="true" onLoad={()=>setStandinOn(true)} onError={()=>setStandinFailed(true)}/>}{(!imgReady||(!!leaving&&leaving===imageSource))&&!imageError&&!pdfOnly&&!(standinSrc&&standinOn)&&<div className={'page-skeleton'+(imgReady?' leaving':'')} aria-hidden="true"></div>}{imgReady&&!cropping&&marks&&count>0&&<svg viewBox={`0 0 ${page!.alto.pageSize[0]} ${page!.alto.pageSize[1]}`} preserveAspectRatio="none" className="ocr-overlay" aria-hidden="true">{matches.map((match,i)=>({match,i})).sort((a,b)=>Number(a.i===selected)-Number(b.i===selected)).flatMap(({match,i})=>match.boxes.map((b,j)=><rect key={`${i}-${j}`} x={b.left} y={b.top} width={b.width} height={b.height} rx={2*page!.alto.pageSize[0]/Math.max(1,fitWidth*zoom)} className={i===selected?'match active':'match'}/>))}{(()=>{const b=matches[selected]?.boxes[0];if(!b)return null;const unit=page!.alto.pageSize[0]/Math.max(1,fitWidth*zoom),r=Math.max(b.width,b.height)/2+10*unit,cx=b.left+b.width/2,cy=b.top+b.height/2;return <g key={`locator-${hit.position}-${selected}`} className="locator" style={{'--grow':`${(r+44*unit)/r}`} as React.CSSProperties}><circle className="locator-pulse" cx={cx} cy={cy} r={r}/>{zoom<1.6&&<circle className="locator-ring" cx={cx} cy={cy} r={r}/>}</g>})()}</svg>}{imgReady&&!cropping&&(marking?!draftWhole:recoHere&&guideOpen)&&<ZoneMarks zones={marking?draftZones:reco!.zones.slice(0,1)} active={marking?draftSel:zoneIndex} size={natural} screen={fitWidth*zoom} editing={marking}/>}{imgReady&&!cropping&&marking&&!draftWhole&&<ZoneDrawLayer zones={draftZones} selected={draftSel} onChange={setDraftZones} onSelect={setDraftSel}/>}</div></div></div>
 {!turn&&dragSide!==0&&(()=>{const side=dragSide;if(!canTurn(side)&&!canQueue(side))return null;const p=pages[index+side],copy=p&&cachedPage(pageKey(hit.path,p.position,p.imageId)),w=copy?pageWidth(copy.width,copy.height):pageWidth(natural[0],natural[1]);
  return <div ref={el=>{peek.current=el;if(el)el.style.transform=`translateX(${dragRef.current+side*viewportSize[0]}px)`}} className="turn-layer" aria-hidden="true">{copy?<img src={copy.url} alt="" style={{width:w}}/>:<div className="blank-sheet" style={{width:w,aspectRatio:`${natural[0]}/${natural[1]}`}}><div className="page-skeleton"/></div>}</div>})()}
 {turn&&<div ref={leavingPage} className="turn-layer leaving" aria-hidden="true" onPointerDown={e=>{/* 14 dec (Pedro, «1»): just after a turn the arriving page is still sliding in, and a finger that landed beside it fell on .viewer and the browser cancelled the swipe. This layer covers the screen while the turn runs and passes the touch to the page. */const area=viewport.current;if(area)pointerDown(area,e)}}><img src={turn.page.url} alt="" style={{width:turn.width}}/></div>}
 <div className="viewer-top">
 {loupe&&<Loupe {...loupe} move={loupeMove}/>}<header className="viewer-header" ref={headerRef}><div className="viewer-heading"><h1 className="viewer-title"><strong title={hit.title}>{/* 9 dec: a newspaper issue is named as everywhere else, by its short title; the date is the line below and the full title is in «Datos da publicación». */(()=>{const id=publicationIdentity(hit.title||'',hit.parentTitle);return id.date||id.issue?id.shortTitle:null})()??/* What is said below is not repeated: «Num. s.n.» (no number) goes, and the date when the line under says it. */(hit.title||'Documento').replace(/\s*·\s*N[uú]m\.?\s*s\.\s*n\.(?=\s*(?:·|$))/iu,'').replace(issueDate?/\s*·\s*\d{1,2}\/\d{1,2}\/\d{4}$/:/$^/,'')}</strong></h1><span>{morningOn&&hit.fromToday?todayLine(hit.fromToday):<>{pdfOnly?`${tr('PDF · Páxina','PDF · Página')} ${hit.pdfPage??1}`:issueDate||<>{pageName(hit)}{pages.length?` de ${pages.length}`:''}</>}{saved?(savedNote?tr(' · Gardada con nota',' · Guardada con nota'):tr(' · Gardada',' · Guardada')):''}</>}</span></div>{/* audit (0.6.70): after the title in the tab order, first on screen */}<button className="icon-button viewer-back" onClick={cropping?()=>{setCropping(false);setCrop(null)}:onBack} aria-label={cropping?tr('Cancelar o recorte','Cancelar el recorte'):'Volver'}>{actionIcon('arrow_back')}</button><button className="icon-button viewer-vieira viewer-aside" disabled={saving} onClick={()=>void toggleSaved()} aria-pressed={!!saved} aria-label={saved?tr('Quitar de Gardados','Quitar de Guardados'):tr('Gardar páxina','Guardar página')} title={saved?tr('Gardada · tocar para quitar','Guardada · tocar para quitar'):tr('Gardar páxina','Guardar página')}><ShellIcon size={24} selected={!!saved}/></button>{!pdfOnly&&<button className="icon-button viewer-aside" onClick={()=>setSearching(!searching)} aria-expanded={searching} aria-label={searching?tr('Pregar a busca na páxina','Plegar búsqueda en la página'):tr('Buscar na páxina','Buscar en la página')}>{actionIcon('search')}</button>}<button className="icon-button viewer-aside" onClick={()=>setActions(true)} aria-label={tr('Accións desta páxina','Acciones de esta página')}>{actionIcon('more_vert')}</button></header>
 {comparison&&comparisonIndex>=0&&<div className="viewer-compare-bar" role="region" aria-label={tr('Comparar páxinas','Comparar páginas')}><span>{tr(`Comparando ${comparisonIndex+1} de 2`,`Comparando ${comparisonIndex+1} de 2`)} · {pageName(fullHit)}</span><button type="button" className="text-button" onClick={()=>onChange(comparison[1-comparisonIndex])}>{tr('Ver a outra','Ver la otra')}</button><button type="button" className="text-button" onClick={stopComparing}>{tr('Rematar','Terminar')}</button></div>}
 {searching&&<div className="viewer-search" onKeyDown={e=>{if(e.key==='Escape'&&!e.nativeEvent.isComposing){e.preventDefault();setSearching(false);requestAnimationFrame(()=>(headerRef.current?.querySelector<HTMLElement>('[aria-expanded]')??bottomRef.current?.querySelector<HTMLElement>('.match-query'))?.focus())}}}><form className="viewer-query-form" onSubmit={e=>{e.preventDefault();if(query.trim()){setApplied(query);setSearching(false);setMarks(true);void store.rememberReading({...hit,savedQuery:query})}}}><div className="viewer-query-field"><input autoFocus className="field" enterKeyHint="search" autoComplete="off" spellCheck={false} aria-label={tr('Buscar nesta páxina','Buscar en esta página')} placeholder={tr('Buscar nesta páxina','Buscar en esta página')} value={query} onChange={e=>setQuery(e.target.value)}/>{(query||applied)&&<button type="button" className="icon-button" onClick={e=>{/* 14 dec (Pedro): one ×, one meaning. It clears the words and the marks together and leaves the field ready for another search; there is no second «Quitar» to keep in step. */setQuery('');setApplied('');setSelected(0);(e.currentTarget.parentElement?.querySelector('input') as HTMLInputElement|null)?.focus()}} aria-label={applied?tr('Quitar a busca e as marcas','Quitar la búsqueda y las marcas'):tr('Borrar o texto de busca','Borrar texto de búsqueda')}>{actionIcon('close')}</button>}</div><button className="button tonal" type="submit" disabled={!query.trim()||loading}>{'Buscar'}</button></form></div>}
 {waitingImage&&!imgReady&&!imageError&&!pdfOnly&&!workError&&!pageError&&<div className="viewer-image-wait small muted" role="status">{tr('Cargando a páxina a tamaño completo…','Cargando la página a tamaño completo…')}</div>}
 <Status error={workError||pageError||(tooLarge?'':imageError)} retry={retryFailed} remote saved={saved?{line:savedNote&&inFolders?tr('Esta páxina vese cando volva a rede. A túa nota e os teus cartafoles están a salvo.','Esta página se ve cuando vuelva la red. Tu nota y tus carpetas están a salvo.'):savedNote?tr('Esta páxina vese cando volva a rede. A túa nota está a salvo.','Esta página se ve cuando vuelva la red. Tu nota está a salvo.'):inFolders?tr('Esta páxina vese cando volva a rede. Os teus cartafoles están a salvo.','Esta página se ve cuando vuelva la red. Tus carpetas están a salvo.'):tr('Esta páxina vese cando volva a rede. Segue nos teus Gardados.','Esta página se ve cuando vuelva la red. Sigue en tus Guardados.'),note:savedNote?()=>setNote(fullHit):undefined}:undefined}/>{tooLarge&&imageError&&<div className="error remote-error viewer-too-large" role="alert"><p>{imageError}</p><div className="row"><button className="button tonal" onClick={retryFailed}>{'Reintentar'}</button><a className="button secondary" href={original(fullHit)} target="_blank" rel="noopener noreferrer">{'Abrir en Galiciana'}</a></div></div>}<Status error={error}/>{(loading||!imgReady||indexPending)&&!imageError&&!pdfOnly&&<div className="m3-linear-progress viewer-progress" role="progressbar" aria-label={tr('Cargando a páxina','Cargando la página')}/>}</div>
 {pdfOnly&&<Suspense fallback={<p className="pdf-loading" role="status">{tr('Abrindo o PDF…','Abriendo el PDF…')}</p>}><PdfReader key={hit.path} path={hit.path} imageId={pages[0]?.imageId||hit.imageId||undefined} page={hit.pdfPage??1} onPageChange={pdfPage=>{setPdfText(undefined);onChange({...fullHit,pdfPage})}} turnBlocked={saving} textOpen={text} textRetry={ocrRetry} onText={setPdfText} saved={saved} onNote={savedNote?()=>setNote(fullHit):undefined}/></Suspense>}
 {quiet&&<button className="restore-controls" onClick={()=>{onQuiet(false);/* 14 dec (full screen): the button goes with full screen; with the keyboard the focus stays on the page being read, not lost on the body */if(keyboardInput())viewport.current?.focus({preventScroll:true})}} aria-label={tr('Mostrar controis de lectura','Mostrar controles de lectura')}>{actionIcon('fullscreen_exit')}</button>}
 <div className="viewer-bottom" ref={bottomRef}>{zoomHint&&imgReady&&!fineMouse&&!quiet&&!pdfOnly&&<p className="viewer-zoom-hint" role="status">{tr('Belisca ou toca dúas veces para ler de preto.','Pellizca o toca dos veces para leer de cerca.')}</p>}{marking?<ZonePanel note={snapshot?.notes?.[keyOf(hit)]||''} zones={draftZones} selected={draftSel} whole={draftWhole} onChange={setDraftZones} onSelect={setDraftSel} onWhole={setDraftWhole} onCancel={()=>setMarking(false)} onSave={()=>void finishMarking()} saving={markSaving} error={markError}/>:<>{recoHere&&guideOpen&&!searching&&!!reco!.zones[zoneIndex]?.text&&<GuideCard reco={reco!} zone={zoneIndex} onClose={()=>setGuideOpen(false)}/>}{!searching&&applied&&!pdfOnly&&<><div className="viewer-matchbar"><button className="match-query" title={applied} onClick={()=>setSearching(true)}>{actionIcon('search',false)}<span>{applied}</span><small aria-live="polite">{/* 15 dec (layout-shift test): the pill no longer narrows and widens on every turn («Localizando…» ↔ «1/2»): its width is that of «Localizando…» at least */}<span className="match-sizer" aria-hidden="true">Localizando…</span>{/* hitLabel in ViewerScreen.kt; shown short, read in full */count?<><span aria-hidden="true">{`${selected+1}/${count}`}</span><span className="sr-only">{(()=>{const w=whereOnPage(matches[selected]?.boxes[0],page?.alto.pageSize);return tr(`${selected+1} de ${count} nesta páxina${w?`, ${w}`:''}`,`${selected+1} de ${count} en esta página${w?`, ${w}`:''}`)})()}</span></>:loading?<span>{slow?tr('Agardando a Galiciana…','Esperando a Galiciana…'):'Localizando…'}</span>:null}</small><span className="sr-only">{tr('. Editar busca','. Editar búsqueda')}</span></button>{/* 14 dec (Pedro): the steps never come and go; with nothing to step to they wait, disabled, in their place. */(()=>{const can=count>0||[...matchPages.keys()].some(p=>p!==hit.position);return <><button className="icon-button match-step" disabled={!can} onClick={()=>goMatch(false)} aria-label={'Coincidencia anterior'}>{actionIcon('expand_less')}</button><button className="icon-button match-step" disabled={!can} onClick={()=>goMatch(true)} aria-label={tr('Seguinte coincidencia','Siguiente coincidencia')}>{actionIcon('expand_more')}</button></>})()}</div>{/* 13 dec F3: the retry sits with the message that offers it, whatever the step buttons show. */searchStatus&&<p className="viewer-search-status">{searchStatus}{retryHere&&<> <button type="button" className="text-button inline-retry" onClick={()=>setMarksRetry(n=>n+1)}>{'Reintentar'}</button></>}</p>}</>}{!searching&&!pdfOnly&&applied&&!noText&&<MatchPagesRow labelOf={printedOf} part="scope" here={count} status={count||loading?'':page?.matchCount?tr(`${page.matchCount} no texto, sen marcas`,`${page.matchCount} en el texto, sin marcas`):failedHere?tr('Esta páxina, sen comprobar','Esta página, sin comprobar'):[...matchPages.keys()].some(p=>p!==hit.position)?tr('Non está nesta páxina','No está en esta página'):tr('Non se atopou nesta páxina','No se encontró en esta página')} pages={matchPages} current={hit.position} scanned={scanRequest>0} state={scan} pageCount={pages.length} onOpen={p=>void turnTo(p)} onScanAll={()=>setScanRequest(n=>n+1)}/>}{!searching&&!pdfOnly&&!applied&&hit.offerQuery&&hit.savedQuery&&!noText&&<div className="match-scope"><span className="match-scope-note">{tr(`Atopada buscando «${hit.savedQuery}»`,`Encontrada buscando «${hit.savedQuery}»`)}</span><button type="button" className="text-button" onClick={()=>{setQuery(hit.savedQuery!);setApplied(hit.savedQuery!);setMarks(true)}}>{'Marcar'}</button></div>}{/* iPhone captures (12 dec): a one-page document without a search has nothing to turn or count: no «1 / 1» capsule. */!searching&&!pdfOnly&&(pages.length!==1||!!applied)&&<footer className="viewer-footer"><button className={'icon-button'+(queued<0?' queued':'')} onClick={()=>{if(canQueue(-1))setQueued(-1);else void turnTo(pages[index-1]?.position)}} disabled={indexPending?!canQueue(-1):index<=0} aria-label={'Anterior'}>{actionIcon('chevron_left')}</button><button type="button" className={'text-button viewer-page-count'+(indexPending?' pending':'')} disabled={pages.length<=1} onClick={()=>{setGoText('');setGoTo(true)}} aria-label={tr(`${capsuleText}, ir á páxina`,`${capsuleText}, ir a la página`)}
 aria-description={capsulePrinted?tr(`Páxina impresa ${capsulePrinted}, imaxe ${hit.position} de ${pageTotal}`,`Página impresa ${capsulePrinted}, imagen ${hit.position} de ${pageTotal}`):undefined}>{capsuleText}</button><button className={'icon-button'+(queued>0?' queued':'')} disabled={indexPending?false:index<0||index>=pages.length-1} onClick={()=>{if(canQueue(1))setQueued(1);else void turnTo(pages[index+1]?.position)}} aria-label={tr('Seguinte','Siguiente')}>{actionIcon('chevron_right')}</button></footer>}</>}</div>
 {actions&&<BottomSheet label={pageName(hit)} onClose={()=>setActions(false)}>{()=><div className="viewer-actions"><h2 className="viewer-actions-title">{pageName(hit)}</h2><p className="viewer-action-publication">{hit.title||'Documento'}</p><Status error={saveError}/><div className="viewer-action-tiles"><button type="button" className="viewer-action-tile" onClick={()=>{setActions(false);setComparePicker(true)}} aria-label={tr('Comparar con outra páxina gardada','Comparar con otra página guardada')}>{actionIcon('compare_arrows')}<span>{tr('Comparar','Comparar')}</span></button><button type="button" className="viewer-action-tile" onClick={()=>{setActions(false);setNoteAnchor(null);setNote(fullHit)}} aria-label={'Nota de referencia'}>{/* 13 dec F13: the same Nota icon as in the results. */actionIcon('notes',false)}<span>{'Nota'}</span></button><button type="button" className={'viewer-action-tile'+(inFolders?' on':'')} onClick={()=>{setActions(false);setFolders(fullHit)}} aria-label={inFolders?tr('Cartafol: organizar (xa está nun cartafol)','Carpeta: organizar (ya está en una carpeta)'):tr('Cartafol: organizar en cartafoles','Carpeta: organizar en carpetas')}>{actionIcon('folder',inFolders)/* 9 dec: the state is the filled folder too, not only the tile colour */}<span>{tr('Cartafol','Carpeta')}</span></button>{pdfOnly?<a className="viewer-action-tile" href={pdfUrl(pages[0]?.imageId||hit.imageId||undefined,hit.path)+(hit.pdfPage&&hit.pdfPage>1?`#page=${hit.pdfPage}`:'')} target="_blank" rel="noopener noreferrer" aria-label={tr('Abrir o PDF en Galiciana','Abrir el PDF en Galiciana')}>{actionIcon('open_in_new')}<span>{tr('Abrir PDF orixinal','Abrir PDF original')}</span></a>:<button type="button" className="viewer-action-tile" onClick={()=>{setActions(false);setDownload(true)}} aria-label={tr('Descargar páxina','Descargar página')}>{actionIcon('download')}<span>{'Descargar'}</span></button>}{typeof navigator.share==='function'&&<button type="button" className="viewer-action-tile" onClick={()=>{setActions(false);void navigator.share({title:`${hit.title}, ${pdfOnly?pageName(fullHit):`páx. ${hit.position}`}`,text:tr(`En Galiciana: ${original(fullHit)}`,`En Galiciana: ${original(fullHit)}`),url:appLink()}).catch(()=>{/* closed without sharing */})}} aria-label={tr('Compartir páxina','Compartir página')}>{actionIcon('share')}<span>{'Compartir'}</span></button>}</div>{!pdfOnly&&<><h3>{/* 13 dec F13: Recortar (and the admin's zones) had no group of their own. */tr('Imaxe','Imagen')}</h3><button type="button" className="destination" disabled={!imgReady||!!imageError} onClick={startCrop}><span className="viewer-action-icon">{actionIcon('crop')}</span><span><strong>{'Recortar fragmento'}</strong><small>{tr('O anaco que elixas, con referencia ou sen ela','El trozo que elijas, con referencia o sin ella')}</small></span></button></>}{hit.anchor&&<button className="destination" onClick={focusSavedAnchor}><span className="viewer-action-icon">{actionIcon('location_on')}</span><span><strong>{tr('Ver o fragmento marcado','Ver el fragmento guardado')}</strong><small>{tr('Volver ao punto exacto desta páxina','Volver al punto exacto de esta página')}</small></span></button>}{adminKey()&&!pdfOnly&&<button className="destination" onClick={startMarking}><span className="viewer-action-icon">{actionIcon('crop_free',false)}</span><span><strong>{tr('Sinalar para Recomendacións','Señalar para Recomendaciones')}</strong><small>{tr('Marca zonas e comentarios. Só no modo admin.','Marca zonas y comentarios. Solo en modo admin.')}</small></span></button>}<h3>{'Lectura'}</h3>{<button className="destination" onClick={()=>{setActions(false);setText(true)}}><span className="viewer-action-icon">{actionIcon('text_snippet')}</span><span><strong>{tr('Ler e copiar texto','Leer y copiar texto')}</strong><small>{pdfOnly?tr('Texto dispoñible nesta páxina do PDF','Texto disponible en esta página del PDF'):noText?tr('Esta obra non ten texto recoñecido','Esta obra no tiene texto reconocido'):tr('Texto recoñecido desta páxina','Texto reconocido de esta página')}</small></span></button>}{count>0&&<label className="destination viewer-switch-row"><span className="viewer-action-icon">{actionIcon('visibility')}</span><span><strong>{tr('Marcar as coincidencias','Marcar las coincidencias')}</strong><small>{tr('Apágao para ler o orixinal limpo; a busca segue aí','Apágalo para leer el original limpio; la búsqueda sigue ahí')}</small></span><input type="checkbox" role="switch" className="m3-switch" checked={marks} onChange={e=>setMarks(e.target.checked)}/></label>}<h3>{tr('Fonte','Fuente')}</h3><button className="destination" onClick={()=>setInfo(!info)} aria-expanded={info}><span className="viewer-action-icon">{actionIcon('info')}</span><span><strong>{tr('Datos da publicación','Datos de la publicación')}</strong><small>{info?'Ocultar información':tr('Título, páxina e fonte','Título, página y fuente')}</small></span></button><div className={'viewer-bibliography-wrap'+(info?' open':'')}><div><div className="viewer-bibliography"><p>{hit.title||tr('Título non dispoñible','Título no disponible')}</p><p>{pageName(hit)}{(()=>{const label=pages.find((p:any)=>p.position===hit.position)?.label;return label&&!printedLabel(label)&&!/^P[áa][gx]\.?\s*\d+$/.test(label.trim())?` · ${label.trim().replace(/^\[(.*)\]$/,'$1')}`:''})()}</p><p>{tr('Fonte: Galiciana · Biblioteca Dixital de Galicia','Fuente: Galiciana · Biblioteca Dixital de Galicia')}</p></div></div></div><a className="destination" href={original(fullHit)} target="_blank" rel="noopener noreferrer"><span className="viewer-action-icon">{actionIcon('open_in_new')}</span><span><strong>{tr('Abrir orixinal en Galiciana','Abrir original en Galiciana')}</strong><small>{tr('Ábrese no navegador','Se abre en el navegador')}</small></span></a>{!pdfOnly&&<details className="viewer-browser-controls"><summary>{tr('Controis de ampliación','Controles de ampliación')}</summary><div className="row"><button className="icon-button" onClick={()=>zoomFromMenu(zoom/1.3)} disabled={zoom<=1} aria-label={tr('Afastar','Alejar')}>{actionIcon('zoom_out')}</button><button className="text-button" onClick={()=>zoomFromMenu(1)}>{tr('Axustar','Ajustar')}</button><button className="icon-button" onClick={()=>zoomFromMenu(zoom*1.3)} disabled={zoom>=8} aria-label={tr('Achegar','Acercar')}>{actionIcon('zoom_in')}</button><span>{Math.round(zoom*100)} %</span></div>{fineMouse&&<><button className="text-button" onClick={()=>{setActions(false);onQuiet(true)}}>{tr('Lectura sen controis','Lectura sin controles')}</button><label>{tr('Ir á páxina','Ir a página')}<select value={hit.position} onChange={e=>{change(+e.target.value);setActions(false)}}>{pages.length?pages.map((p:any)=><option key={p.position} value={p.position}>{p.position} / {pages.length}</option>):<option>{hit.position}</option>}</select></label></>}</details>}</div>}</BottomSheet>}
 {askRemove!==null&&<AlertDialog title={tr('Quitar a páxina e a súa nota?','¿Quitar la página y su nota?')} text={tr('A nota é parte da páxina: bórrase con ela.','La nota es parte de la página: se borra con ella.')} confirm={tr('Quitar as dúas','Quitar las dos')} danger onConfirm={()=>{const removed=askRemove;setAskRemove(null);void store.removeSaved([hitKey(removed)],true).then(()=>notify(tr('Páxina e nota quitadas','Página y nota quitadas'),{undo:true,page:removed})).catch(e=>setError(errorText(e)))}} onCancel={()=>setAskRemove(null)}/>}{note&&<NoteEditor hit={noteAnchor?{...fullHit,anchor:noteAnchor}:fullHit} onClose={()=>{setNote(false);setNoteAnchor(null)}} onSaved={h=>{setNote(false);setNoteAnchor(null);/* 14 dec (Pedro): the Nota done first still leads to the cartafoles in one tap, as the vieira does. */notify(h.note?tr('Nota gardada','Nota guardada'):'Nota eliminada',{organize:true,page:h})}}/>}{comparePicker&&<BottomSheet label={tr('Elixe unha páxina gardada','Elige una página guardada')} onClose={()=>setComparePicker(false)}>{()=><div className="viewer-compare-picker"><h2>{tr('Comparar páxinas','Comparar páginas')}</h2><p>{tr('Elixe unha páxina gardada. Verás unha soa imaxe cada vez e poderás alternar entre as dúas.','Elige una página guardada. Verás una sola imagen cada vez y podrás alternar entre las dos.')}</p>{(snapshot?.hits||[]).filter(page=>hitKey(page)!==hitKey(fullHit)).map(page=><button type="button" className="destination" key={hitKey(page)} onClick={()=>selectComparePage(page)}><span><strong>{page.title}</strong><small>{pageName(page)}</small></span>{actionIcon('chevron_right')}</button>)}</div>}</BottomSheet>}{folders&&<FolderSheet hit={folders} onClose={()=>setFolders(null)} onConfirmed={async f=>{await store.restoreSaved([folders]);actionsHintDone();notify(savedIn(f),{show:f.length===1?f[0]:undefined})}}/>}
 {text&&<BottomSheet label={tr(`Texto da páxina ${pageNumber(hit)}`,`Texto de la página ${pageNumber(hit)}`)} onClose={()=>setText(false)} tall>{close=><div className="viewer-text-sheet"><div className="viewer-text-head"><div><h2>{tr(`Texto da páxina ${pageNumber(hit)}`,`Texto de la página ${pageNumber(hit)}`)}</h2><p>{hit.title||'Documento'}</p></div><button type="button" className="icon-button" aria-label={tr('Pechar texto','Cerrar texto')} onClick={close}><MaterialIcon name="close"/></button></div>{!!textNow?.text&&<div className="viewer-text-copy"><button type="button" className="text-button" onClick={()=>void copyPageText()}><MaterialIcon name="content_copy" size={18}/>{'Copiar texto'}</button><span className="small muted" role="status">{copyState==='done'?'Texto copiado':copyState==='failed'?tr('Non se puido copiar. Podes seleccionar o texto.','No se pudo copiar. Puedes seleccionar el texto.'):' '}</span></div>}<hr/>{!textNow?<><div className="m3-linear-progress"/><p className="viewer-text-status">{tr('Cargando o texto…','Cargando texto…')}</p></>:textNow.failed?<><p className="viewer-text-status" role="alert">{tr('Non se puido cargar o texto desta páxina. Comproba a conexión e téntao de novo.','No se pudo cargar el texto de esta página. Comprueba la conexión y vuelve a intentarlo.')}</p><button type="button" className="m3-text-button" onClick={()=>setOcrRetry(n=>n+1)}>Reintentar</button></>:<p className="ocr-text" lang={textNow.text?'':undefined}>{textNow.text||(pdfOnly?tr('Esta páxina do PDF non contén texto seleccionable.','Esta página del PDF no contiene texto seleccionable.'):tr('Esta páxina non ten texto recoñecido dispoñible.','Esta página no tiene texto reconocido disponible.'))}</p>}</div>}</BottomSheet>}
 {download&&<AlertDialog title={tr(`Descargar a páxina ${hit.position}`,`Descargar página ${hit.position}`)} text={tr('Elixe JPEG ou PDF para esta páxina. O PDF inclúe o texto OCR dispoñible para buscar ou copiar; a súa selección non segue a posición das palabras na imaxe.','Elige JPEG o PDF para esta página. El PDF incluye el texto OCR disponible para buscar o copiar; su selección no sigue la posición de las palabras en la imagen.')} confirm="PDF" onConfirm={()=>{setDownload(false);void runDownload('PDF')}} onCancel={()=>setDownload(false)} extra={<button type="button" className="m3-text-button" disabled={!imageId} onClick={()=>{setDownload(false);void runDownload('JPEG')}}>JPEG</button>}/>}
 {goTo&&<AlertDialog title={tr('Ir á páxina','Ir a la página')} confirm="Ir" confirmDisabled={!goValid} onConfirm={()=>{if(goValid){setGoTo(false);void turnTo(wanted)}}} onCancel={()=>setGoTo(false)}><label className={'m3-outlined-field'+(goText&&!goValid?' error':'')}><span>{anyPrinted?tr('Número de páxina','Número de página'):tr(`Número de páxina (1–${pages.length})`,`Número de página (1–${pages.length})`)}</span><input inputMode="numeric" enterKeyHint="go" autoComplete="off" value={goText} onChange={e=>setGoText(e.target.value.replace(/\D/g,'').slice(0,5))} onKeyDown={e=>{if(e.key==='Enter'&&goValid){setGoTo(false);void turnTo(wanted)}}}/></label>{anyPrinted&&<p className="m3-field-help" aria-live="polite">{goValid?tr(`Imaxe ${wanted} de ${pages.length}`,`Imagen ${wanted} de ${pages.length}`):tr(`Páxina impresa ou imaxe, de 1 a ${pages.length}`,`Página impresa o imagen, de 1 a ${pages.length}`)}</p>}</AlertDialog>}
 {clip&&<Suspense fallback={null}><Clipping blob={clip.blob} from={clip.from} name={fragmentName(fullHit)} cite={fragmentCite} onClose={()=>setClip(null)} onSaved={t=>notify(t)}/></Suspense>}{cropping&&crop&&<CropFrame imageRef={imgRef} top={framePad} norm={crop} busy={busy} barRef={cropBarRef} cite={fragmentCite} onChange={setCrop} onCancel={()=>{setCropping(false);setCrop(null)}} onDownload={withCaption=>void runFragment(withCaption)} onSaveReference={region=>{setCropping(false);setCrop(null);setNoteAnchor(region);setNote(fullHit)}} onPinch={onCropPinch} onZoomAt={onCropZoomAt} onWheelZoom={onCropWheel}/>}{message&&<Snackbar key={snackId} message={message} long={undo} action={undo?tr('Desfacer','Deshacer'):show?'Ver':offer?'Organizar':retryDownload||retryCrop?'Reintentar':undefined} indefinite={busy} onAction={()=>{const target=snackTarget.current;if(undo&&target){void store.restoreSaved([target]).catch(e=>setError(errorText(e)))}else if(show)onShowFolder?.(show);else if(offer&&target)setFolders(target);else if(retryDownload)void runDownload(retryDownload,target??fullHit);else if(retryCrop)void runFragment()}} onDismiss={()=>{snackTarget.current=null;setMessage('');setUndo(false);setOffer(false);setRetryDownload(undefined);setRetryCrop(false)}} bottom={cropping?Math.max(0,innerHeight-(cropBarRef.current?.getBoundingClientRect().top??innerHeight)-4):quiet?0:Math.max(0,innerHeight-(bottomRef.current?.getBoundingClientRect().top??innerHeight)-4)}/>}
 </div>
}
/** Split in two: the page chips sit in the footer between the arrows; what was checked and «Revisar todo»
 * get their own line above it, so neither has to squeeze into the space between the arrows. */
function MatchPagesRow({part='scope',status='',pages,current,scanned,state,pageCount,onOpen,onScanAll,labelOf=()=>undefined}:{labelOf?:(image:number)=>string|undefined;part:'chips'|'scope';here?:number;status?:string;pages:Map<number,number>;current:number;scanned:boolean;state:{checked:number;toCheck:number;failed:number};pageCount:number;onOpen:(page:number)=>void;onScanAll:()=>void}){
 const scanning=scanned&&state.checked<state.toCheck,keys=[...pages.keys()].sort((a,b)=>a-b),onlyHere=keys.every(k=>k===current);
 const chips=keys.length>0&&!(onlyHere&&!scanning);
 // break-ui 9 dec: at 320 px (or 4-digit pages at 412) the strip shrank to a sliver of one chip under «Revisar todo».
 // When not even one whole chip fits, the strip steps aside (kept as the same empty spacer used when there are no chips);
 // «Revisar todo» stays, and once it has run it leaves the strip its room.
 const strip=useRef<HTMLDivElement>(null);
 useLayoutEffect(()=>{const el=strip.current;if(!el)return;const check=()=>{const chip=el.querySelector<HTMLElement>('.match-page-chip');const cs=getComputedStyle(el);const room=el.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight);el.toggleAttribute('data-cramped',!!chip&&chip.offsetWidth>room+0.5)};check();/* 13 dec F4: the current page's chip is never left out of sight at the strip's edge. */const sel=el.querySelector<HTMLElement>('.match-page-chip.selected');if(sel){const a=el.getBoundingClientRect(),b=sel.getBoundingClientRect();if(b.left<a.left||b.right>a.right)el.scrollLeft+=b.left-a.left-(a.width-b.width)/2}const ro=new ResizeObserver(check);ro.observe(el);return()=>ro.disconnect()},[chips,keys.join(),part,current]);
 // (6 dec, 2nd): the chips own the footer line; «Revisar todo» closes the chip strip, or stands alone when there are no chips.
 const scanBtn=!scanned&&pageCount>1?<button type="button" className="text-button match-scan" onClick={onScanAll}>{tr(`Buscar nas ${pageCount} páxinas`,`Buscar en las ${pageCount} páginas`)}</button>:null;
 // 14 dec (Pedro: «afianzar y delimitar de forma fija todo»): the footer is only ‹ Páx. › and never changes; the pages with
 // matches live here, in the search's own line, where the note would be, with the same one action at the end.
 if(chips)return <div className="match-scope with-chips"><div ref={strip} className="match-pages" role="group" aria-label={tr('Páxinas con coincidencias','Páginas con coincidencias')}>{keys.map(p=>{const n=pages.get(p)||0,here=p===current;return <button key={p} type="button" className={'match-page-chip'+(here?' selected':'')} aria-current={here?'page':undefined}
    aria-label={(l=>{const name=l&&l!==String(p)?tr(`Páxina ${l} (imaxe ${p})`,`Página ${l} (imagen ${p})`):tr(`Páxina ${p}`,`Página ${p}`);return n===0?name:n===1?tr(`${name}, 1 coincidencia`,`${name}, 1 coincidencia`):tr(`${name}, ${n} coincidencias`,`${name}, ${n} coincidencias`)})(labelOf(p))} onClick={()=>{if(!here)onOpen(p)}}>{/* 17 dec (critique F1): the printed number, as Resultados lists them */labelOf(p)??p}</button>})}</div>{scanBtn}{scanned&&!scanning&&state.failed>0&&<button type="button" className="text-button" onClick={onScanAll}>{state.failed===1?tr('1 sen revisar · Reintentar','1 sin revisar · Reintentar'):tr(`${state.failed} sen revisar · Reintentar`,`${state.failed} sin revisar · Reintentar`)}</button>}</div>;
 if(part==='chips')return chips?<><div ref={strip} className="match-pages" role="group" aria-label={tr('Páxinas con coincidencias','Páginas con coincidencias')}>{keys.map(p=>{const n=pages.get(p)||0,here=p===current;return <button key={p} type="button" className={'match-page-chip'+(here?' selected':'')} aria-current={here?'page':undefined}
    aria-label={(l=>{const name=l&&l!==String(p)?tr(`Páxina ${l} (imaxe ${p})`,`Página ${l} (imagen ${p})`):tr(`Páxina ${p}`,`Página ${p}`);return n===0?name:n===1?tr(`${name}, 1 coincidencia`,`${name}, 1 coincidencia`):tr(`${name}, ${n} coincidencias`,`${name}, ${n} coincidencias`)})(labelOf(p))} onClick={()=>{if(!here)onOpen(p)}}>{/* 17 dec (critique F1): the printed number, as Resultados lists them */labelOf(p)??p}</button>})}</div>{scanBtn}</>:<><div className="match-pages" aria-hidden="true"/>{scanBtn}</>;
 const note=status||(keys.length>0&&onlyHere&&!scanning?(scanned?tr('Só nesta páxina','Solo en esta página'):tr('Nos resultados, só esta páxina','En los resultados, solo esta página'))
  :keys.length===0?(scanning?tr(`Buscando noutras páxinas… ${state.checked} de ${state.toCheck}`,`Buscando en otras páginas… ${state.checked} de ${state.toCheck}`):!scanned?tr('Outras páxinas sen revisar','Otras páginas sin revisar'):state.failed===state.toCheck?tr('Non se puideron revisar as outras páxinas','No se pudieron revisar las otras páginas'):tr('Non aparece no texto doutras páxinas','No aparece en el texto de otras páginas'))
  :scanning?tr(`Revisando ${state.checked} de ${state.toCheck}`,`Revisando ${state.checked} de ${state.toCheck}`)
  :scanned&&state.failed===0&&state.toCheck<pageCount-1?tr(`Revisadas ${state.toCheck+1} de ${pageCount}`,`Revisadas ${state.toCheck+1} de ${pageCount}`)
  :!scanned?tr('Páxinas dos resultados','Páginas de los resultados')
  // F3 (12 dec): a finished scan says what it found; the band never stays empty.
  :tr(`Aparece en ${keys.length} de ${pageCount} páxinas`,`Aparece en ${keys.length} de ${pageCount} páginas`));
 const retry=scanned&&!scanning&&state.failed>0;
 // F2 (0.6.70): the capsule shows a bare "2/5"; this line says where those marks are.
 // 13 dec night F10: «2 nesta páxina» repeated the field's «1/2» (whose spoken name already says «1 de 2 nesta páxina»); the line now speaks only of the other pages.
 const text=note;
 // fix-layout-shift 13 dec: while the count is on its way the band keeps its room, so the capsule does not grow under the finger.
 if(!text&&!scanBtn&&!retry)return <div className="match-scope" aria-hidden="true"/>;
 return <div className="match-scope">
  {text&&<span className="match-scope-note" title={text} aria-live="polite">{text===tr('Outras páxinas sen revisar','Otras páginas sin revisar')?<><span aria-hidden="true">{tr('Sen revisar','Sin revisar')}</span><span className="sr-only">{text}</span></>:text}</span>}
  {scanBtn}
  {retry&&<button type="button" className="text-button" onClick={onScanAll}>{state.failed===1?tr('1 sen revisar · Reintentar','1 sin revisar · Reintentar'):tr(`${state.failed} sen revisar · Reintentar`,`${state.failed} sin revisar · Reintentar`)}</button>}
 </div>;
}
const pdfUrl=(imageId:string|undefined,path:string)=>imageId?`${BASE}/es/catalogo_imagenes/imagen_id.do?idImagen=${imageId}`:`${BASE}/es/catalogo_imagenes/grupo.do?path=${path}`;
