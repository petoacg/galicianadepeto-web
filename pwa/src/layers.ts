import {useEffect,useLayoutEffect,useRef,type RefObject} from 'react';
import {EASE,motionDuration,reducedMotion} from './motion';
/**
 * Everything that opens on top of a screen (sheets, dialogs, menus, the note) shares this stack:
 * only the top one answers Escape and keeps Tab, what is behind cannot be reached, and on closing
 * the focus goes back to where it was, as Android's windows do.
 */
interface Layer{el:HTMLElement;key?:(e:KeyboardEvent)=>void;back:HTMLElement[]}
const layers:Layer[]=[];
const held=new WeakMap<Element,number>();
/** inert on everything beside the layer and beside its ancestors; counted, so layers may overlap. */
function hideOthers(el:HTMLElement){
 const mine:Element[]=[];
 for(let node:HTMLElement=el;node.parentElement&&node!==document.body;node=node.parentElement)
  for(const other of node.parentElement.children){
   if(other===node||!(other instanceof HTMLElement)||/^(SCRIPT|STYLE|LINK)$/.test(other.tagName))continue;
   const n=held.get(other)??0;if(!n&&other.inert)continue;
   held.set(other,n+1);other.inert=true;mine.push(other);
  }
 return()=>{for(const other of mine){const n=(held.get(other)??1)-1;held.set(other,n);if(!n)(other as HTMLElement).inert=false}};
}
export const focusables=(el:HTMLElement)=>Array.from(el.querySelectorAll<HTMLElement>('button,input,select,textarea,a[href],details>summary:first-child,[tabindex="0"]')).filter(x=>{const closed=x.closest('details:not([open])');return !(x as HTMLButtonElement).disabled&&!x.closest('[inert]')&&(!closed||x===closed.firstElementChild)&&x.getClientRects().length>0});
/** Focus is nowhere useful: on the page itself or on something that is no longer there. */
// Safari does not focus a button when it is clicked or tapped, so the layer it opens would not know
// where to send the focus back. The last control pressed stands in for it (still focused or not).
let pressed:HTMLElement|null=null,pressedAt=0,closed:HTMLElement|undefined,closedAt=0;
const recent=(el:HTMLElement|null|undefined,at:number)=>el?.isConnected&&performance.now()-at<1000?el:null;
const opener=()=>{const a=document.activeElement as HTMLElement|null;return a&&a!==document.body&&a.id!=='main'?a:recent(pressed,pressedAt)};
export const focusLost=()=>{const a=document.activeElement;return !a||a===document.body||a.id==='main'||!!a.closest('.kept-search.away')};
/** The element the user was on before opening what is on top, if anything is. */
// A menu item that changes screen closes its menu first: the menu's opener is still the origin.
/** The control that opened the layer around el, while that layer is still there (also while it leaves). */
export const layerOpener=(el:HTMLElement|null)=>layers.find(l=>l.el===el)?.back[0]??null;
export const originElement=()=>(layers[0]?.back[0]??recent(closed,closedAt)??opener()) as HTMLElement|null;
function trap(el:HTMLElement,e:KeyboardEvent){
 const list=focusables(el),at=list.indexOf(document.activeElement as HTMLElement);
 if(!list.length){e.preventDefault();el.focus();return}
 if(e.shiftKey?at<=0:at===list.length-1||(at<0&&!el.contains(document.activeElement))){e.preventDefault();list[e.shiftKey?list.length-1:0].focus()}
}
if(typeof document!=='undefined')document.addEventListener('keydown',e=>{layers[layers.length-1]?.key?.(e)},true);
export interface LayerOptions{
 /** Where the focus goes on opening; the layer itself when it returns nothing. */
 first?:(el:HTMLElement)=>HTMLElement|null|undefined;
 /** A native <dialog> keeps Tab, Escape and the page behind by itself. */
 native?:boolean;
 /** Keys of its own, before Escape and Tab. Returns true when it has dealt with the key. */
 keys?:(e:KeyboardEvent,el:HTMLElement)=>boolean;
 /** On its way out: the page behind takes taps again at once, not when the exit has finished (15 dec). */
 leaving?:boolean;
}
export function useLayer(ref:RefObject<HTMLElement|null>,onEscape:()=>void,options:LayerOptions={}){
 const now=useRef({onEscape,options});now.current={onEscape,options};
 const release=useRef<(()=>void)|undefined>(undefined);
 useEffect(()=>{
  const el=ref.current;if(!el)return;
  const active=opener(),owner=layers.find(l=>l.el.contains(active));
  const layer:Layer={el,back:[...(active&&active!==document.body?[active]:[]),...(owner?.back??[])]};
  const {native,first}=now.current.options;
  if(!native)layer.key=e=>{
   if(e.isComposing||now.current.options.keys?.(e,el))return;
   if(e.key==='Escape'){e.preventDefault();e.stopPropagation();now.current.onEscape()}
   else if(e.key==='Tab')trap(el,e);
  };
  layers.push(layer);
  release.current=native?undefined:hideOthers(el);
  if(!native)(first?.(el)??el).focus({preventScroll:true});
  return()=>{
   layers.splice(layers.indexOf(layer),1);release.current?.();release.current=undefined;closed=layer.back[0];closedAt=performance.now();
   if(!focusLost())return;
   (layer.back.find(x=>x.isConnected&&!x.closest('[inert]'))??document.getElementById('main'))?.focus({preventScroll:true});
  };
 },[]);
 // Turned back while leaving (its opener tapped again): the page behind is held again.
 useEffect(()=>{const el=ref.current;if(options.leaving){release.current?.();release.current=undefined}else if(!release.current&&el&&!options.native&&layers.some(l=>l.el===el))release.current=hideOthers(el)},[options.leaving]);
}
/** The page behind does not scroll while something covers it. */
let locks=0,overflow='';
export function useScrollLock(){useEffect(()=>{if(!locks++){overflow=document.body.style.overflow;document.body.style.overflow='hidden'}return()=>{if(!--locks)document.body.style.overflow=overflow}},[])}

/**
 * How each surface goes: back the way it came, faster and simpler. Closing is never delayed: a still copy, out of
 * reach of taps and Tab, leaves over the next frames while the real one goes at once, so focus, history and the
 * layer stack move exactly as before. The copy starts from where the surface was, also halfway through its entrance.
 * With reduced motion it only fades; with the keyboard there is no copy.
 */
const EXITS={
 menu:{token:'--motion-menu-exit',ms:170,to:'scale(.96)',part:''},
 dialog:{token:'--motion-dialog-exit',ms:200,to:'translateY(12px) scale(.97)',part:'.m3-dialog,.modal'},
 clip:{token:'--motion-dialog-exit',ms:200,to:'',part:''},
 notice:{token:'--motion-notice-exit',ms:180,to:'translateY(50%)',part:''},
 bar:{token:'--motion-notice-exit',ms:180,to:'translateY(100%)',part:''},
};
/** Where the copies of what leaves go: beside the screens, never inside the one that is moving, or they would move with it. */
const stage=()=>document.querySelector('.app')??document.body;
export function useExit(ref:RefObject<HTMLElement|null>,kind:keyof typeof EXITS){
 useLayoutEffect(()=>()=>{const el=ref.current;if(!el?.isConnected||typeof el.animate!=='function'||keyboardInput()||systemMoved())return;
  const {token,ms,to,part}=EXITS[kind],inner=part?el.querySelector<HTMLElement>(part):null,moving=inner??el;
  const live=(n:HTMLElement)=>{const s=getComputedStyle(n);return {opacity:s.opacity,transform:s.transform}};
  const whole=live(el),piece=live(moving);
  el.style.transition='none';el.style.transform='none';
  const r=el.getBoundingClientRect();if(!r.width||!r.height)return;
  const copy=el.cloneNode(true) as HTMLElement;copy.removeAttribute('id');copy.setAttribute('aria-hidden','true');copy.setAttribute('tabindex','-1');copy.querySelectorAll('button,input,textarea,select,a,[tabindex]').forEach(n=>n.setAttribute('tabindex','-1'));
  Object.assign(copy.style,{position:'fixed',left:`${r.left}px`,top:`${r.top}px`,right:'auto',bottom:'auto',width:`${r.width}px`,height:`${r.height}px`,margin:'0',maxWidth:'none',pointerEvents:'none',zIndex:'200',animation:'none',transition:'none'});
  const copied=part?copy.querySelector<HTMLElement>(part)??copy:copy;
  // Inside the copy the surface would enter again (@starting-style) while it is leaving.
  if(copied!==copy)Object.assign(copied.style,{transition:'none',opacity:piece.opacity});
  stage().append(copy);
  // Another aviso takes its place at once: two would be read one over the other.
  if(kind==='notice')queueMicrotask(()=>{if(document.querySelector('#main .m3-snackbar'))copy.remove()});
  const all=[el,...el.querySelectorAll('*')],same=[copy,...copy.querySelectorAll('*')];all.forEach((n,i)=>{if(n.scrollTop&&same[i])same[i].scrollTop=n.scrollTop});
  const duration=motionDuration(token,ms);
  if(to&&!reducedMotion())copied.animate([{transform:piece.transform},{transform:to}],{duration,easing:EASE.out,fill:'forwards'});
  // It goes back behind the navigation, not over it.
  if(kind==='bar'&&!reducedMotion())copy.animate([{clipPath:'inset(-4px 0 0)'},{clipPath:'inset(-4px 0 100%)'}],{duration,easing:EASE.out,fill:'forwards'});
  copy.animate([{opacity:whole.opacity},{opacity:0}],{duration,easing:'linear',fill:'forwards'}).finished.finally(()=>copy.remove()).catch(()=>{})},[]);
}

/** Which input moved the interface last. What the keyboard opens or turns appears at once: keyboard
 * actions repeat, and motion on them reads as delay. Typing in a field does not count, so the
 * phone keyboard's Enter in the search box keeps the usual motion; Escape always counts. */
export function trackInputModality(){const root=document.documentElement;
 document.addEventListener('keydown',e=>{if(['Shift','Control','Alt','Meta','CapsLock'].includes(e.key))return;const t=e.target as Element|null;if(e.key!=='Escape'&&t?.closest?.('input,textarea,select,[contenteditable="true"]'))return;root.dataset.input='keyboard'},true);
 document.addEventListener('pointerdown',e=>{delete root.dataset.input;pressed=(e.target as Element|null)?.closest?.<HTMLElement>('button,a[href],[tabindex]')??null;pressedAt=performance.now()},true)}
/** The phone has just moved the screens itself (its Back gesture slides them under the finger): moving them again would show it twice. */
let movedBySystem=false;
if(typeof window!=='undefined')window.addEventListener('popstate',e=>{movedBySystem=(e as PopStateEvent&{hasUAVisualTransition?:boolean}).hasUAVisualTransition===true;if(movedBySystem)setTimeout(()=>{movedBySystem=false},100)},true);
export const systemMoved=()=>movedBySystem;
export const keyboardInput=()=>typeof document!=='undefined'&&document.documentElement.dataset.input==='keyboard';
