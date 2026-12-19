import {tr} from './i18n';
import {useEffect,useLayoutEffect,useRef,useState,type ReactNode} from 'react';
import {store} from './storage';
import {hitKey} from './keys';
import type {Hit} from './types';
import {MaterialIcon,ShellIcon,Thumbnail,useBackDismiss} from './components';
import {errorText,thumb} from './api';
import {project,rubberband,springFrames} from './spring';
import {focusables,useFadeOut,useLayer,useScrollLock,keyboardInput,layerOpener} from './layers';

import {ARCHIVADOR,same,leafOf,depthOf,treeOrder,childName,recentFolder,childrenOf,within,parentOf} from './folders';
import {pageName} from './works';
import {publicationIdentity} from './publication';
import {NoteEditor} from './NoteEditor';
/** The iOS drawer curve: fast from the first frame, long gentle finish. Matches app.css. */
const motionDuration=(token:string,fallback:number)=>{const value=parseFloat(getComputedStyle(document.documentElement).getPropertyValue(token));return Number.isFinite(value)?value:fallback};

/**
 * Material 3 ModalBottomSheet as Android draws it: scrim at 32 %, surface #15222D with 28 dp
 * top corners, a 32 × 4 drag handle in a 48 dp strip, slides up from the bottom edge and
 * back down on dismissal (scrim tap, Escape, or a downward drag or flick on the handle or on
 * content scrolled to the top).
 */
export function BottomSheet({label,onClose,onReopen,beforeClose,children,tall=false,fixed=false}:{label:string;onClose:()=>void;onReopen?:()=>void;beforeClose?:()=>boolean|Promise<boolean>;children:(close:()=>void)=>ReactNode;tall?:boolean;/** One height whatever the list holds: the sheet never climbs as cartafoles are added; its list scrolls inside (14 dec). */fixed?:boolean}){
 const [leaving,setLeaving]=useState(false),[flung,setFlung]=useState(false),sheet=useRef<HTMLElement>(null),body=useRef<HTMLDivElement>(null),veil=useRef<HTMLDivElement>(null);
 const drag=useRef<{y:number;y0:number;dy:number;samples:{y:number;t:number}[]}|null>(null);
 const suppressCloseClick=useRef(false);
 const suppressClickTimer=useRef<number|undefined>(undefined);
 const closeRef=useRef(onClose);closeRef.current=onClose;
 const timer=useRef<number|undefined>(undefined),preparing=useRef(false),mounted=useRef(true);
 // A pending write must complete before a sheet can leave.
 function requestClose(commit:()=>void,restore?:()=>void){
  if(preparing.current)return;
  preparing.current=true;let result:boolean|Promise<boolean>;
  try{result=beforeClose?.()??true}catch{preparing.current=false;restore?.();return}
  if(typeof result==='boolean'){preparing.current=false;if(result)commit();else restore?.();return}
  restore?.();body.current?.setAttribute('inert','');
  void result.then(ok=>{if(!mounted.current)return;body.current?.removeAttribute('inert');preparing.current=false;if(ok)commit();else body.current?.querySelector<HTMLElement>('input:not([type=checkbox])')?.focus()}).catch(()=>{if(!mounted.current)return;body.current?.removeAttribute('inert');preparing.current=false});
 }
 const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 // The sheet starts with a CSS transition, so the finger can catch its live position and velocity.
 useLayoutEffect(()=>{const el=sheet.current,v=veil.current;if(!el||!v||reduced()||keyboardInput())return;el.dataset.entering='';v.dataset.entering='';el.getBoundingClientRect();const frame=requestAnimationFrame(()=>{delete el.dataset.entering;delete v.dataset.entering});return()=>cancelAnimationFrame(frame)},[]);
 // Closed while it is still moving: reverse from its live position, preserving the transition's velocity.
 const close=()=>{if(suppressCloseClick.current){suppressCloseClick.current=false;clearTimeout(suppressClickTimer.current);suppressClickTimer.current=undefined;return}if(leaving||preparing.current)return;requestClose(closeReady)};
 const closeReady=()=>{const el=sheet.current,entry=el&&!reduced()&&!keyboardInput()?el.getAnimations().find(a=>a.playState==='running'&&(a as CSSTransition).transitionProperty==='transform'):undefined;
  if(el&&entry){const v=speedOf(el,entry);freeze();const ms=fall(v);timer.current=window.setTimeout(()=>closeRef.current(),ms);return}
  const ms=reduced()||keyboardInput()?0:motionDuration('--motion-sheet-exit',220);if(ms)leave(ms,'var(--ease-drawer)');else setLeaving(true);timer.current=window.setTimeout(()=>closeRef.current(),ms)};
 /** How fast the entrance is moving the sheet right now, in px/ms (negative: rising). */
 function speedOf(el:HTMLElement,a:Animation){const t=Number(a.currentTime)||0;if(t<2)return 0;const y=()=>new DOMMatrixReadOnly(getComputedStyle(el).transform).m42;
  const dt=Math.min(8,t);a.currentTime=t-dt;const y0=y();a.currentTime=t;return (y()-y0)/dt}
 /** Leaves on a spring from where the sheet is, at the speed it has; gone as soon as it is out of sight. Returns its time in ms. */
 function fall(velocity:number){const el=sheet.current,v=veil.current;if(!el)return 0;const h=el.offsetHeight||1,from=offset();
  const {values}=springFrames(from,h*1.2,velocity,{response:.28}),cut=values.findIndex(y=>y>=h),path=cut>0?[...values.slice(0,cut),h]:values,ms=Math.round((path.length-1)*1000/60);
  el.style.transition='none';el.style.transform='translateY(100%)';el.animate(path.map(y=>({transform:`translateY(${y}px)`})),{duration:ms,easing:'linear'});
  if(v){v.style.transition='none';v.style.opacity='0';v.animate(path.map(y=>({opacity:Math.max(0,Math.min(1,1-y/h))})),{duration:ms,easing:'linear'})}
  setFlung(true);setLeaving(true);return ms}
 /** Stops the entrance (sheet and veil) where it is, so a finger or a close can take over from there. */
 function freeze(){const el=sheet.current,v=veil.current;if(!el)return;
  const now=getComputedStyle(el).transform,shade=v?getComputedStyle(v).opacity:'1';
  el.getAnimations().forEach(a=>a.cancel());v?.getAnimations().forEach(a=>a.cancel());
  el.style.transition='none';el.style.transform=now==='none'?'':now;if(v){v.style.transition='none';v.style.opacity=shade}el.getBoundingClientRect()}
 /** Leaves from wherever the sheet is now, in ms milliseconds, with the veil fading in step. A fling
  * goes at an even pace, the finger's (its time is the way left at that speed); a close starts at
  * full speed and eases out, so it never seems to hesitate. */
 function leave(ms:number,easing='linear'){const el=sheet.current,v=veil.current;if(!el)return;const t=`${ms}ms ${easing}`;
  el.style.transition='transform '+t;el.style.transform='translateY(100%)';if(v){v.style.transition='opacity '+t;v.style.opacity='0'}setFlung(true);setLeaving(true)}
 const offset=()=>{const m=sheet.current&&new DOMMatrixReadOnly(getComputedStyle(sheet.current).transform);return m?m.m42:0};
 const shade=(dy:number)=>{const v=veil.current,h=sheet.current?.offsetHeight||1;if(v)v.style.opacity=String(Math.max(0,Math.min(1,1-dy/h)))};
 // 15 dec (interrupt test): tapping the control that opened it while the sheet goes down brings it back up from
 // where it is, at the speed it was falling, instead of the tap being lost and the sheet ending closed.
 function rise(){const el=sheet.current,v=veil.current;if(!el)return;const a=el.getAnimations()[0],speed=a?speedOf(el,a):0,from=offset(),h=el.offsetHeight||1;
  freeze();el.style.animation='none';el.style.transition='';el.style.transform='';if(v){v.style.animation='none';v.style.transition='';v.style.opacity=''}
  if(!reduced()){const {values,duration}=springFrames(from,0,speed);el.animate(values.map(y=>({transform:`translateY(${y}px)`})),{duration,easing:'linear'});
   v?.animate(values.map(y=>({opacity:Math.max(0,Math.min(1,1-y/h))})),{duration,easing:'linear'})}
  setFlung(false);setLeaving(false)}
 useEffect(()=>{if(!leaving)return;const back=layerOpener(sheet.current);if(!back)return;
  const again=(e:Event)=>{if(!(e.target instanceof Node)||!back.contains(e.target))return;e.preventDefault();e.stopPropagation();clearTimeout(timer.current);onReopen?.();rise()};
  document.addEventListener('click',again,true);return()=>document.removeEventListener('click',again,true)},[leaving]);
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;clearTimeout(timer.current);clearTimeout(suppressClickTimer.current)}},[]);
 const closeNow=useRef(close);closeNow.current=close;
 useBackDismiss(()=>closeNow.current());
 useLayer(sheet,()=>closeNow.current(),{leaving});useScrollLock();
 // While the finger is down the sheet is the finger. On release it closes if the flick would carry it
 // far enough (see release), and it leaves or returns from where it was let go, at the finger's speed.
 const begin=(y:number)=>{if(preparing.current)return;if(leaving){clearTimeout(timer.current);timer.current=undefined;setLeaving(false);setFlung(false)}freeze();const from=Math.max(0,offset());suppressCloseClick.current=false;clearTimeout(suppressClickTimer.current);drag.current={y:y-from,y0:y,dy:from,samples:[{y,t:performance.now()}]};shade(from)};
 const follow=(y:number)=>{const d=drag.current,el=sheet.current;if(!d||!el)return;const raw=y-d.y;d.dy=Math.max(0,raw);if(Math.abs(y-d.y0)>6){suppressCloseClick.current=true;clearTimeout(suppressClickTimer.current);suppressClickTimer.current=window.setTimeout(()=>{suppressCloseClick.current=false},400)}const t=performance.now();d.samples=[...d.samples.filter(p=>t-p.t<100),{y,t}];
  // Upwards there is nothing further: it gives a little, less the more you pull, instead of a hard stop.
  el.style.transform=`translateY(${raw<0?-rubberband(-raw,el.offsetHeight):raw}px)`;shade(d.dy)};
 const release=(cancelled=false)=>{const d=drag.current,el=sheet.current;drag.current=null;if(!d||!el)return;
  // Only the last 100 ms count: a finger that stopped before lifting throws nothing.
  const now=performance.now(),recent=d.samples.filter(p=>now-p.t<100),first=recent[0],last=d.samples[d.samples.length-1],velocity=first&&recent.length>1&&last.t>first.t?(last.y-first.y)/(last.t-first.t):0;
  // A sheet caught while rising and let go without moving settles open.
  // It closes when the flick would carry it past half its height, or 180 px on a tall sheet (Apple's
  // momentum projection; a slow drag stops where the finger stops).
  const away=!cancelled&&d.dy>0&&last.y-d.y0>4&&d.dy+project(Math.max(0,velocity))>Math.min(el.offsetHeight/2,180);
  const v=veil.current;
  if(reduced()){el.style.transition='';el.style.transform='';if(v){v.style.transition='';v.style.opacity=''}if(away)requestClose(closeReady);return}
  // A flick leaves at the finger's speed: the time is what is left of the way at that speed (120–250 ms).
  if(away){const ms=Math.round(Math.max(120,Math.min(250,velocity>0?(el.offsetHeight-d.dy)/velocity:200)));requestClose(()=>{if(beforeClose)freeze();leave(ms);timer.current=window.setTimeout(()=>closeRef.current(),ms)},rise);return}
  // It returns on a spring that starts at the finger's speed, so letting go has no seam.
  const h=el.offsetHeight||1,{values,duration}=springFrames(offset(),0,velocity);
  el.style.transition='';el.style.transform='';el.animate(values.map(y=>({transform:`translateY(${y}px)`})),{duration,easing:'linear'});
  if(v){v.style.transition='';v.style.opacity='';v.animate(values.map(y=>({opacity:Math.max(0,Math.min(1,1-y/h))})),{duration,easing:'linear'})}
 };
 const releaseRef=useRef(release);releaseRef.current=release;
 // Android drags the sheet from its content too, once that content is scrolled to the top.
 useEffect(()=>{const area=body.current;if(!area)return;let start:{x:number;y:number;top:boolean}|null=null,dragging=false;
  const down=(e:TouchEvent)=>{if(e.touches.length!==1){if(dragging)releaseRef.current(true);start=null;dragging=false;return}if((e.target as Element).closest('button,a,input,select,textarea,[contenteditable="true"],[data-vaul-no-drag]'))return;const t=e.touches[0];start={x:t.clientX,y:t.clientY,top:area.scrollTop<=0};dragging=false};
  const move=(e:TouchEvent)=>{if(!start||!start.top||e.touches.length!==1)return;const t=e.touches[0],dy=t.clientY-start.y,dx=t.clientX-start.x;
   if(!dragging){if(dy>8&&dy>Math.abs(dx)&&area.scrollTop<=0){dragging=true;begin(start.y)}else if(Math.abs(dx)>8||dy<-8){start=null;return}else return}
   e.preventDefault();follow(t.clientY)};
  const up=(e:TouchEvent)=>{if(dragging)releaseRef.current(e.type==='touchcancel');dragging=false;start=null};
  area.addEventListener('touchstart',down,{passive:true});area.addEventListener('touchmove',move,{passive:false});area.addEventListener('touchend',up);area.addEventListener('touchcancel',up);
  return()=>{area.removeEventListener('touchstart',down);area.removeEventListener('touchmove',move);area.removeEventListener('touchend',up);area.removeEventListener('touchcancel',up)}},[]);
 return <div className={'m3-sheet-scrim'+(leaving?' leaving':'')+(flung?' flung':'')} onClick={e=>{if(e.target===e.currentTarget||e.target===veil.current)close()}}>
  <div className="m3-sheet-veil" ref={veil} aria-hidden="true"/>
  <section ref={sheet} className={'m3-sheet'+(tall?' tall':'')+(fixed?' fixed':'')+(leaving?' leaving':'')+(flung?' flung':'')} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1}>
   <div className="m3-sheet-handle" onPointerDown={e=>{begin(e.clientY);e.currentTarget.setPointerCapture(e.pointerId)}} onPointerMove={e=>follow(e.clientY)} onPointerUp={()=>release()} onPointerCancel={()=>release(true)}>
    <button type="button" aria-label={tr('Pechar folla','Cerrar hoja')} onClick={close}><span/></button>
   </div>
   <div className="m3-sheet-body" ref={body}>{children(close)}</div>
  </section>
 </div>
}

/** M3 AlertDialog: surfaceContainerHigh, 28 dp corners, title 24, text 14, text buttons at the end. */
export function AlertDialog({title,text,confirm,danger,onConfirm,onCancel,children,confirmDisabled,extra,stacked=false,dismiss}:{dismiss?:string;stacked?:boolean;title:string;text?:string;confirm:string;danger?:boolean;onConfirm:()=>void;onCancel:()=>void;children?:ReactNode;confirmDisabled?:boolean;extra?:ReactNode}){
 const box=useRef<HTMLElement>(null),scrim=useRef<HTMLDivElement>(null);
 const cancel=useRef(onCancel);cancel.current=onCancel;
 useFadeOut(scrim,140);
 useBackDismiss(()=>cancel.current());
 // Opened by touch, the dialog itself takes the focus, so no button looks pressed; from the keyboard, the first button (30 nov).
 // 17 dec (critique F5): a dialog with a field is there to write in it, so the field takes the focus and the keyboard comes up at once.
 useLayer(box,()=>cancel.current(),{first:el=>el.querySelector<HTMLElement>('input:not([type=checkbox]):not([type=radio]),textarea')??(keyboardInput()?focusables(el)[0]:el)});
 return <div className="m3-dialog-scrim" ref={scrim} onClick={e=>{if(e.target===e.currentTarget)onCancel()}}>
  <section ref={box} className="m3-dialog" role="alertdialog" aria-modal="true" aria-label={title} tabIndex={-1}>
   <h2>{title}</h2>{text&&<p>{text}</p>}{children}
   <div className={'m3-dialog-actions'+(stacked?' stacked':'')}><button type="button" className="m3-text-button" onClick={onCancel}>{dismiss??tr('Cancelar','Cancelar')}</button>{extra}<button type="button" className={'m3-text-button'+(danger?' danger':'')} disabled={confirmDisabled} onClick={onConfirm}>{confirm}</button></div>
  </section>
 </div>
}

/**
 * FolderPickSheet.kt: «Gardar en», every folder with a checkbox (Arquivador xeral first and
 * ticked when the page has no folder), a bin beside the others, «Novo cartafol» with its own
 * field and «Engadir», and «Feito», which is the only moment anything is stored.
 */
/**
 * «Gardar en» (rebuilt, 29 nov): the general folder first and set apart, as the main drawer
 * everything goes to; below it the folders as a tree, indented by level, ✓ on the right; last a
 * «Novo cartafol» row that turns into its own field. A new folder can go inside the one chosen in
 * «Dentro de». Deleting folders is Gardados' job, so no trash cans here. Feito also creates a
 * folder whose name is still in the field: tapping it must never lose what was typed.
 */
/**
 * The cartafoles as Gardados shows them (14 dec, Pedro: «cambiar completamente el concepto como se hizo en
 * la pestaña Gardados»): one rounded block, each cartafol with the newest page it holds as its cover and the
 * amber folder as a stamp, its count below the name, and its subcartafoles folded behind a 48 dp toggle on the
 * trailing side. «Gardar en» and «Mover a…» share it, so the two sheets read like the shelf they file into.
 */
type Shelf={hits:Hit[];folderMap:Record<string,string[]>};
function shelfCover(shelf:Shelf,name:string){let best:Hit|undefined,at=-Infinity;shelf.hits.forEach((h,i)=>{const t=h.savedAt??-i;if(t>at&&(shelf.folderMap[hitKey(h)]??[]).some(n=>within(n,name))){best=h;at=t}});return best}
function shelfCount(shelf:Shelf,folders:string[],name:string){const pages=shelf.hits.filter(h=>(shelf.folderMap[hitKey(h)]??[]).some(n=>same(n,name))).length,subs=childrenOf(folders,name).length;
 return [pages?`${pages} ${pages===1?tr('páxina','página'):tr('páxinas','páginas')}`:'',subs?`${subs} ${subs===1?tr('cartafol','carpeta'):tr('cartafoles','carpetas')}`:''].filter(Boolean).join('\u00a0· ')||tr('Baleiro','Vacía')}
function FolderCover({hit,icon='folder'}:{hit?:Hit;icon?:string}){return <span className={'archive-shelf-cover'+(hit?'':' empty')} aria-hidden="true">{hit&&<Thumbnail src={thumb(hit)}/>}<MaterialIcon name={icon} filled={icon==='folder'} size={hit?16:24}/></span>}
/** Which branches start open: the ones that lead to what matters here (a ticked cartafol, where a folder now lives), never more. */
const ancestorsOf=(names:string[])=>{const open=new Set<string>();for(const n of names)for(let p=parentOf(n);p;p=parentOf(p))open.add(p.toLocaleLowerCase());return [...open]};
function ShelfTree({folders,level,depth,show,open,onToggle,row,end}:{folders:string[];level:string;depth:number;show:(n:string)=>boolean;open:string[];onToggle:(n:string)=>void;row:(n:string,depth:number)=>ReactNode;/** After the toggle, so every tick lines up in one column. */end?:(n:string)=>ReactNode}){
 return <>{childrenOf(folders,level).filter(show).map(n=>{const kids=childrenOf(folders,n).filter(show),isOpen=kids.length>0&&open.includes(n.toLocaleLowerCase()),label=leafOf(n);
  return <div key={n} className="shelf-node" role="group" aria-label={label}><div className="shelf-row" style={{'--depth':depth} as React.CSSProperties}>{row(n,depth)}
   {kids.length>0&&<button type="button" className="archive-tree-toggle" aria-expanded={isOpen} aria-label={isOpen?tr(`Pregar «${label}»`,`Plegar «${label}»`):tr(`Despregar «${label}»`,`Desplegar «${label}»`)} onClick={()=>onToggle(n)}><MaterialIcon name="expand_more" size={24}/></button>}{end?.(n)}</div>
   {isOpen&&<ShelfTree folders={folders} level={n} depth={depth+1} show={show} open={open} onToggle={onToggle} row={row} end={end}/>}</div>})}</>}
const toggled=(list:string[],n:string)=>{const k=n.toLocaleLowerCase();return list.includes(k)?list.filter(x=>x!==k):[...list,k]};

/** 9 dec: what «Feito» did, said once it is done: «Gardada en «Seoane»», or in how many cartafoles. */
export function savedIn(folders:string[]):string{return folders.length===1?tr(`Gardada en «${leafOf(folders[0])}»`,`Guardada en «${leafOf(folders[0])}»`):folders.length?tr(`Gardada en ${folders.length} cartafoles`,`Guardada en ${folders.length} carpetas`):tr('Páxina gardada','Página guardada')}
/** (0.6.70): the very first page saved on this device is greeted once, and told where it went; after that, the usual words. */
export function pageSavedText():string{const k='gdpeto-primeira-gardada';try{if(!localStorage.getItem(k)){localStorage.setItem(k,'1');return tr('A túa primeira páxina. Está en Gardados','Tu primera página. Está en Guardados')}}catch{/* private mode: the usual words */}return tr('Páxina gardada','Página guardada')}
/** With `hits` (F8, 12 dec) it files a whole selection at once: the folders ticked are added to every page and nothing is taken away. */
export function FolderSheet({hit,hits,onClose,onConfirmed}:{hit?:Hit;hits?:Hit[];onClose:()=>void;onConfirmed?:(folders:string[])=>void|Promise<void>}){
 const many=hits??[],bulk=!hit;
 const [folders,setFolders]=useState<string[]>([]),[selected,setSelected]=useState<string[]>([]),[draft,setDraft]=useState(''),[adding,setAdding]=useState(false),[parent,setParent]=useState(''),[error,setError]=useState(''),[fresh,setFresh]=useState(''),[picking,setPicking]=useState(false),[shelf,setShelf]=useState<Shelf>({hits:[],folderMap:{}}),[open,setOpen]=useState<string[]>([]);
 const [note,setNote]=useState<string|null>(null),[writing,setWriting]=useState(false),[savingFolder,setSavingFolder]=useState(false);
 const field=useRef<HTMLInputElement>(null),addForm=useRef<HTMLFormElement>(null);
 // With the keyboard up the sheet is shorter: keep the new folder's «Crear» in sight (Pedro's video, 30 nov).
 useEffect(()=>{if(!adding)return;const show=()=>addForm.current?.scrollIntoView({block:'end'});const vv=window.visualViewport;vv?.addEventListener('resize',show);const t=setTimeout(show,350);return()=>{vv?.removeEventListener('resize',show);clearTimeout(t)}},[adding]);
 useEffect(()=>{let alive=true;void store.snapshot().then(s=>{if(!alive)return;const list=treeOrder(s.folders);setFolders(list);setShelf({hits:s.hits,folderMap:s.folderMap});let now:string[]=[];if(hit){now=(s.folderMap[hitKey(hit)]??[]).filter(n=>!same(n,ARCHIVADOR));setSelected(now);latest.current=now;committed.current=now;setNote(Object.hasOwn(s.notes,hitKey(hit))?s.notes[hitKey(hit)]:hit.note??'')}
  // Open only the branches that lead to a ticked cartafol or to the one in use: nothing chosen is ever folded out of sight.
  setOpen(ancestorsOf([...now,recentFolder(list)].filter(Boolean)))}).catch(e=>setError(errorText(e)));return()=>{alive=false}},[]);
 // The field opens with the cursor in it; closing it (Crear or Cancelar) gives focus back to
 // «Novo cartafol», so the keyboard never falls out of the sheet.
 const newButton=useRef<HTMLButtonElement>(null),wasAdding=useRef(false);
 useEffect(()=>{if(adding)field.current?.focus();else if(wasAdding.current)newButton.current?.focus();wasAdding.current=adding},[adding]);
 const on=(name:string)=>selected.some(n=>same(n,name));
 // F3 (0.6.70, Pedro: «Marcas al momento»): every tick is stored as it is made, like Gmail's
 // labels. Nothing waits for a button, so closing the sheet never loses a choice.
 const latest=useRef<string[]>([]),committed=useRef<string[]>([]),changed=useRef(false),queue=useRef<Promise<void>>(Promise.resolve()),queued=useRef(0),sequence=useRef(0),queueFailed=useRef(false);
 const refreshShelf=async()=>{
  const snapshot=await store.snapshot();
  // The pending page will be saved when the sheet closes; include its persisted assignment in the live count.
  const current=hit&&!snapshot.hits.some(h=>hitKey(h)===hitKey(hit))&&snapshot.folderMap[hitKey(hit)]?.length?[...snapshot.hits,hit]:snapshot.hits;
  setShelf({hits:current,folderMap:snapshot.folderMap});
 };
 const apply=(next:string[],name:string,added:boolean)=>{setSelected(next);latest.current=next;const seq=++sequence.current;queued.current++;
  queue.current=queue.current.then(async()=>{
   if(hit){await store.setFolders(hit,[ARCHIVADOR,...next.filter(n=>!same(n,ARCHIVADOR))]);committed.current=next}
   else if(added){await store.addToFolder(many.map(hitKey),name);committed.current=[...committed.current.filter(n=>!same(n,name)),name]}
   else {await store.removeFromFolder(many.map(hitKey),name);committed.current=committed.current.filter(n=>!same(n,name))}
   changed.current=true;await refreshShelf();
  }).catch(e=>{queueFailed.current=true;setError(errorText(e))}).finally(()=>{queued.current--;if(seq===sequence.current){latest.current=committed.current;setSelected(committed.current)}})};
 const toggle=(name:string)=>on(name)?apply(selected.filter(n=>!same(n,name)),name,false):apply([...selected,name],name,true);
 const target=childName(parent,draft),clash=!!draft.trim()&&folders.some(n=>same(n,target));
 const addJob=useRef<Promise<boolean>|null>(null);
 function add(){if(!draft.trim()||clash||addJob.current)return;
  setSavingFolder(true);const job=(async()=>{try{await store.createFolder(target);const s=await store.snapshot();setFolders(treeOrder(s.folders));setFresh(target);if(parent)setOpen(o=>[...new Set([...o,...ancestorsOf([target])])]);if(!latest.current.some(n=>same(n,target)))apply([...latest.current,target],target,true);setDraft('');setAdding(false);setParent('');setPicking(false);return true}catch(e){setError(errorText(e));return false}finally{setSavingFolder(false)}})();
  addJob.current=job;void job.finally(()=>{if(addJob.current===job)addJob.current=null});
 }
 // A name still in the field when the sheet goes is what the person meant: it is created and the page filed there, never dropped.
 const pending=useRef({adding,draft,clash,target});pending.current={adding,draft,clash,target};
 const savePending=():boolean|Promise<boolean>=>{const p=pending.current;
  if((!p.adding||!p.draft.trim())&&!changed.current&&!queued.current&&!queueFailed.current&&!addJob.current)return true;
  return (async()=>{try{
   const job=addJob.current;if(job&&!await job)return false;
   await queue.current;
   // A failed toggle stays visible as an error; do not announce it as saved.
   if(queueFailed.current){queueFailed.current=false;return false}
   if(!job&&p.adding&&p.draft.trim()){
    const name=p.target;
    // createFolder is idempotent even if filing failed after creation.
    if(!p.clash)await store.createFolder(name);
    if(!latest.current.some(n=>same(n,name))){const next=[...latest.current,name];
     if(hit)await store.setFolders(hit,[ARCHIVADOR,...next.filter(n=>!same(n,ARCHIVADOR))]);
     else await store.addToFolder(many.map(hitKey),name);
     latest.current=next;committed.current=next;changed.current=true;
    }
   }
   if(changed.current)await onConfirmed?.(latest.current.filter(n=>!same(n,ARCHIVADOR)));
   changed.current=false;setError('');return true;
  }catch(e){setError(errorText(e));return false}})();
 };
 const finish=()=>onClose();
 // Ticks folded away inside a closed branch are said on the branch, so a choice is never hidden.
 const inside=(name:string)=>selected.filter(n=>!same(n,name)&&within(n,name)).length;
 const current=recentFolder(folders);
 // Encode the whole path injectively: punctuation and spaces can be distinct
 // folder names and must not make one label toggle another folder's checkbox.
 const checkId=(n:string,tone='')=>'fs'+(tone?'-current':'')+'-'+Array.from(n.toLocaleLowerCase(),c=>c.codePointAt(0)!.toString(16)).join('_');
 const pick=(n:string,tone='')=>{const id=checkId(n,tone),more=open.includes(n.toLocaleLowerCase())?0:inside(n);
  return <label className={'shelf-pick'+tone+(fresh&&same(n,fresh)?' fresh':'')} htmlFor={id}><FolderCover hit={shelfCover(shelf,n)}/><span className="shelf-name"><span>{leafOf(n)}</span><small>{tone?tr('Cartafol actual','Carpeta actual'):more?tr(`${more} marcado${more>1?'s':''} dentro`,`${more} marcada${more>1?'s':''} dentro`):shelfCount(shelf,folders,n)}</small></span>
  </label>};
 const tick=(n:string,tone='')=><input id={checkId(n,tone)} type="checkbox" className="m3-checkbox shelf-tick" aria-label={tone?tr(`${leafOf(n)} (cartafol actual)`,`${leafOf(n)} (carpeta actual)`):undefined} checked={on(n)} onChange={()=>toggle(n)}/>;
 const pages=hit?[hit]:many.slice(0,3);
 // 14 dec (Pedro: «hacer una nota de referencia también significa organizar»): one page is organised in one place, its Nota and its cartafoles together.
 const title=hit?tr('Organizar','Organizar'):tr('Gardar en','Guardar en');
 return <><BottomSheet label={title} onClose={finish} beforeClose={savePending} fixed>{close=><>
  {/* The page itself heads the sheet, as a clipping on the shelf: what is being filed, and that it is already in «Todo o gardado». «Feito» closes it where the thumb is, as the handle does. */}
  <div className="shelf-sheet-head">
   <span className={'shelf-clip'+(pages.length>1?' many':'')} aria-hidden="true">{pages.map(h=><Thumbnail key={hitKey(h)} src={thumb(h)}/>)}</span>
   <span className="shelf-name"><strong>{title}</strong>{/* 15 dec (worst-case test): the short title and the date, not Galiciana's whole title: 200 characters filled half the sheet at 320 px. The title keeps two lines at most (the whole one in the tooltip); the date and the page always show, on their own line. */}{hit?(()=>{const id=publicationIdentity(hit.title,hit.parentTitle);return <><small title={hit.parentTitle||hit.title}>{id.shortTitle||hit.title}</small><small className="shelf-sheet-page">{[id.dateLabel,pageName(hit)].filter(Boolean).join(' · ')}</small></>})():<small>{tr(`${many.length} páxinas`,`${many.length} páginas`)}</small>}</span>
   <button type="button" className="text-button shelf-done" onClick={close}>{tr('Feito','Hecho')}</button>
  </div>
  {hit&&note!==null&&<button type="button" className={'shelf-note'+(note?' filled':'')} onClick={()=>setWriting(true)}><MaterialIcon name="notes" size={20}/><span className="shelf-name"><span>{tr('Nota de referencia','Nota de referencia')}</span><small>{note||tr('Engade o achado, nomes ou unha pista para seguir','Añade el hallazgo, nombres o una pista para seguir')}</small></span><span className="shelf-note-action">{note?tr('Editar','Editar'):tr('Engadir','Añadir')}</span></button>}
  <div className="shelf-always">{/* 17 dec (critique F12): the outline vieira, as on the tab and the shelf; not an archive box */}<ShellIcon size={20} selected={false} still/><span className="shelf-name"><span>{tr('Todo o gardado','Todo lo guardado')}</span><small>{bulk?tr('Cada cartafol que marques recibe as páxinas ao momento.','Cada carpeta que marques recibe las páginas al momento.'):tr('Sempre está aquí. Cada cambio gárdase ao momento.','Siempre está aquí. Cada cambio se guarda al momento.')}</small></span><MaterialIcon name="check" size={20}/></div>
  {/* 14 dec (Pedro, «Engadir a Conde»): the cartafol you are working in (open now or in the last half hour) leads, one tap away. */}
  {current&&<div className="shelf-current shelf-row">{pick(current,' current')}{tick(current,' current')}</div>}
  <div className="archive-shelf-head shelf-sheet-section"><h3>{tr('Cartafoles','Carpetas')}</h3>{!adding&&<button type="button" ref={newButton} className="text-button" aria-label={tr('Novo cartafol','Nueva carpeta')} onClick={()=>setAdding(true)}><MaterialIcon name="create_new_folder" size={20}/>{tr('Novo','Nueva')}</button>}</div>
  {adding&&<form ref={addForm} className="folder-sheet-add" onSubmit={e=>{e.preventDefault();void add()}}>
   <label className={'m3-outlined-field'+(draft?' filled':'')+(clash?' error':'')}><span>{tr('Nome do cartafol','Nombre de la carpeta')}</span><input ref={field} disabled={savingFolder} value={draft} onChange={e=>setDraft(e.target.value)} enterKeyHint="done" autoComplete="off" name="search-cartafol" autoCapitalize="sentences" maxLength={60}/></label>
   <p className="m3-field-error folder-field-error" aria-live="polite">{clash?tr('Xa existe un cartafol con ese nome aquí.','Ya existe una carpeta con ese nombre aquí.'):''}</p>
   {folders.length>0&&<div className="folder-sheet-parent"><button type="button" className="folder-sheet-parent-toggle" disabled={savingFolder} aria-expanded={picking} onClick={()=>setPicking(!picking)}><span>{tr('Dentro de','Dentro de')}</span><strong>{parent?leafOf(parent):tr('Ningún (primeiro nivel)','Ninguna (primer nivel)')}</strong><MaterialIcon name={picking?'expand_less':'expand_more'} size={20}/></button>
    {picking&&<div className="folder-sheet-parent-list" role="radiogroup" aria-label={tr('Dentro de','Dentro de')}>{['',...folders].map(n=><button type="button" role="radio" aria-checked={same(n,parent)} key={n||'-'} className="folder-sheet-parent-option" disabled={savingFolder} style={{'--level':n?depthOf(n)+1:0} as React.CSSProperties} onClick={()=>{setParent(n);setPicking(false)}}><span>{n?leafOf(n):tr('Ningún (primeiro nivel)','Ninguna (primer nivel)')}</span>{same(n,parent)&&<MaterialIcon name="check" size={20}/>}</button>)}</div>}
   </div>}
   <div className="folder-sheet-add-actions"><button type="button" className="m3-text-button" disabled={savingFolder} onClick={()=>{setAdding(false);setDraft('');setParent('');setPicking(false)}}>{tr('Cancelar','Cancelar')}</button><button type="submit" className="m3-text-button" disabled={savingFolder||!draft.trim()||clash}>{tr('Crear','Crear')}</button></div>
  </form>}
  {folders.length?<div className="shelf-sheet-group"><ShelfTree folders={folders} level="" depth={0} show={n=>!(current&&same(n,current)&&!childrenOf(folders,n).length)/* a leaf cartafol already shown above is not repeated */} open={open} onToggle={n=>setOpen(o=>toggled(o,n))} row={n=>pick(n)} end={n=>tick(n)}/></div>
   :!adding&&<p className="shelf-empty">{tr('Aínda non tes cartafoles. Con «Novo» fas o primeiro e a páxina entra nel.','Aún no tienes carpetas. Con «Nueva» haces la primera y la página entra en ella.')}</p>}
  {error&&<p className="folder-sheet-error" role="alert">{error}</p>}
 </>}</BottomSheet>
 {writing&&hit&&<NoteEditor hit={{...hit,note:note??''}} onClose={()=>setWriting(false)} onSaved={h=>{setNote(h.note??'');setWriting(false);void refreshShelf().catch(e=>setError(errorText(e)))}}/>}</>
}

/**
 * «Mover a…» (14 dec, Pedro's video: the menu ran off the top of the screen, covered the rows it was moving
 * and made the list jump): a sheet like «Gardar en». It says what moves and where it is now; «Primeiro nivel»
 * leads when the cartafol is inside another; the rest is the shelf, its branches folded, the one it lives in
 * marked «Está aquí» and not tappable. One tap on a destination moves it and closes the sheet.
 */
export function MoveSheet({name,folders,shelf,onMove,onClose}:{name:string;folders:string[];shelf:Shelf;onMove:(target:string)=>void;onClose:()=>void}){
 const home=parentOf(name),[open,setOpen]=useState<string[]>(()=>home?[...ancestorsOf([home]),home.toLocaleLowerCase()]:[]),chosen=useRef<string|null>(null);
 const list=treeOrder(folders),show=(n:string)=>!within(n,name);
 const dest=(n:string,close:()=>void)=>{const here=same(n,home);return <button type="button" className="shelf-pick" disabled={here} onClick={()=>{chosen.current=n;close()}}><FolderCover hit={shelfCover(shelf,n)}/><span className="shelf-name"><span>{leafOf(n)}</span><small>{here?tr('Está aquí','Está aquí'):shelfCount(shelf,list,n)}</small></span>{here&&<MaterialIcon name="check" size={20}/>}</button>};
 return <BottomSheet label={tr(`Mover «${leafOf(name)}»`,`Mover «${leafOf(name)}»`)} fixed onReopen={()=>{chosen.current=null}} onClose={()=>{const t=chosen.current;onClose();if(t!==null)onMove(t)}}>{close=><>
  <div className="shelf-sheet-head"><FolderCover hit={shelfCover(shelf,name)}/><span className="shelf-name"><strong>{tr(`Mover «${leafOf(name)}»`,`Mover «${leafOf(name)}»`)}</strong><small>{home?tr(`Agora en «${leafOf(home)}». Toca onde queres levalo.`,`Ahora en «${leafOf(home)}». Toca dónde quieres llevarla.`):tr('Agora no primeiro nivel. Toca o cartafol onde queres metelo.','Ahora en el primer nivel. Toca la carpeta donde quieres meterla.')}</small></span><button type="button" className="text-button shelf-done" onClick={()=>{chosen.current=null;close()}}>{tr('Cancelar','Cancelar')}</button></div>
  <div className="shelf-sheet-group">
   {home&&<div className="shelf-node"><div className="shelf-row" style={{'--depth':0} as React.CSSProperties}><button type="button" className="shelf-pick" onClick={()=>{chosen.current='';close()}}><FolderCover icon="vertical_align_top"/><span className="shelf-name"><span>{tr('Primeiro nivel','Primer nivel')}</span><small>{tr('Fóra de calquera cartafol','Fuera de cualquier carpeta')}</small></span></button></div></div>}
   <ShelfTree folders={list} level="" depth={0} show={show} open={open} onToggle={n=>setOpen(o=>toggled(o,n))} row={n=>dest(n,close)}/>
  </div>
 </>}</BottomSheet>
}

/**
 * M3 Snackbar as the app shows it: inverse surface #E5EDF3, text #15222D 14 sp, action in
 * #12476D, 4 dp corners, 48 dp tall, 12 dp from the sides and from whatever it sits on.
 * Short lasts 4 s and Long 10 s, as SnackbarDuration.
 */
export function Snackbar({message,mark,action,onAction,onDismiss,long=false,bottom=0,indefinite=false}:{mark?:()=>void;message:string;action?:string;onAction?:()=>void;onDismiss:()=>void;long?:boolean;bottom?:number;indefinite?:boolean}){
 const dismiss=useRef(onDismiss),bar=useRef<HTMLDivElement>(null),shown=useRef(message);dismiss.current=onDismiss;
 useFadeOut(bar,75);
 // The first show enters from @starting-style. A later message keeps this node, and a
 // transition only replays if we snap to the start with the transition turned off.
 useLayoutEffect(()=>{
  const el=bar.current;if(!el||shown.current===message)return;
  shown.current=message;
  el.setAttribute('data-enter','');
  void el.offsetWidth;
  el.removeAttribute('data-enter');
 },[message]);
 // From the keyboard the action is the way out (14 dec audit): «Desfacer» takes the focus, and the clock waits while the focus is on the aviso.
 useEffect(()=>{if(action&&keyboardInput())bar.current?.querySelector('button')?.focus()},[message,action]);
 // The clock only runs while the page is seen: a snackbar never runs out behind another app.
 useEffect(()=>{if(indefinite)return;let left=long?10000:4000,start=0,t=0;const el=bar.current;
  const run=()=>{if(document.hidden||el?.contains(document.activeElement))return;start=Date.now();t=window.setTimeout(()=>dismiss.current(),left)};
  const pause=()=>{if(!t)return;clearTimeout(t);t=0;left=Math.max(0,left-(Date.now()-start))};
  const onVis=()=>{if(document.hidden)pause();else if(!t)run()};
  const onIn=()=>pause(),onOut=()=>{if(!t&&!document.hidden)run()};
  run();document.addEventListener('visibilitychange',onVis);el?.addEventListener('focusin',onIn);el?.addEventListener('focusout',onOut);
  return()=>{clearTimeout(t);document.removeEventListener('visibilitychange',onVis);el?.removeEventListener('focusin',onIn);el?.removeEventListener('focusout',onOut)}},[message,long,indefinite]);
 return <div className="m3-snackbar" ref={bar} role="status" style={{bottom:bottom+12}}><span>{message}</span>{mark&&<button onClick={()=>{mark();dismiss.current()}}>{tr('Subliñador','Subrayador')}</button>}{action&&<button type="button" onClick={()=>{onAction?.();dismiss.current()}}>{action}</button>}</div>
}

/** A notice a screen keeps in state: its text and, when it can be taken back, what «Desfacer» does. */
export type Notice={text:string;long:boolean;undo?:()=>void}
/** The snackbar of a screen's `notice`: «Desfacer» when it has an undo, and it clears itself on any answer. Gardados and Historial share it. */
export function NoticeSnackbar({notice,onClose}:{notice:Notice|null;onClose:()=>void}){
 const bottom=useSnackbarBottom();
 return notice?<Snackbar message={notice.text} long={notice.long} bottom={bottom} action={notice.undo?tr('Desfacer','Deshacer'):undefined} onAction={()=>{notice.undo?.();onClose()}} onDismiss={onClose}/>:null
}
/** Phone: sit 12 px above the bottom bar. Wide screen: that bar is a rail on the left, so the aviso stays at the bottom edge. */
export function useSnackbarBottom(){
 const [bottom,setBottom]=useState(0);
 useLayoutEffect(()=>{
  const measure=()=>{
   const nav=document.querySelector<HTMLElement>('.bottom-nav');
   if(!nav){setBottom(0);return}
   setBottom(nav.offsetHeight>nav.offsetWidth?0:nav.offsetHeight);
  };
  measure();
  const nav=document.querySelector<HTMLElement>('.bottom-nav');
  if(!nav)return;
  const observer=new ResizeObserver(measure);
  observer.observe(nav);
  window.addEventListener('resize',measure);
  return()=>{observer.disconnect();window.removeEventListener('resize',measure)};
 },[]);
 return bottom;
}
