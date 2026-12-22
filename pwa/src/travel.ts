import {flushSync} from 'react-dom';
import type {Hit,Route} from './types';
import {keyboardInput,systemMoved} from './layers';
import {EASE,motionDuration,reducedMotion} from './motion';
import {placeKey} from './navigation';
import {pageCopy} from './pageCopy';
import {growFromView} from './place';

/**
 * How one screen gives way to another. There is one model, the same the phone uses for its own Back gesture: screens
 * are sheets on a table. Going in, the new one slides over the old one, which gives way a little and darkens; going
 * back, the one on top slides off and the one below was there all along. Tabs are siblings: one fades over the other.
 * A cover that opens its page is carried from where it was touched. Nothing ever passes through an empty screen.
 *
 * The old screen starts moving in the frame of the tap, as a still copy, while the next one is built. The next step
 * takes over from wherever things are. Keyboard: at once. Reduced motion: a short fade. Back by gesture: the phone has
 * already moved the screens, so nothing moves twice.
 */
let pendingRoute=0,lastIndex=0,lastScreen='',lastPlace='',arriving:Animation[]=[],viaTab=false;
/** The screen the app opened on counts as the last one, so a link straight into the viewer does not treat its first page turn as a change of screen. */
export const startedOn=(route:Route)=>{if(!lastScreen){lastScreen=route.screen;lastPlace=placeKey(route)}};
/** The bottom bar asks for the next change: tabs are siblings, so they do not slide. */
export const markTabChange=()=>{viaTab=true;setTimeout(()=>{viaTab=false},400)};
/** How far the sheet below gives way, and how dark it gets. */
const GIVE=-.25,SHADE=.55;

// Reuse any decoded card cover (Hoxe, Recomendacións, Search, Gardados) for shared flight into the viewer and back.
let coverKey='',clickedCover='';
if(typeof document!=='undefined'){
 document.addEventListener('click',e=>{
  const el=e.target instanceof Element?e.target.closest('[data-cover]'):null;
  clickedCover=el?(el.getAttribute('data-cover')||''):'';
 },true);
}
/** The key of the work whose record is open: its cover goes back to the same card. */
let recordKey='';
const cardImage=(key:string)=>document.querySelector<HTMLImageElement>(`#main [data-cover="${CSS.escape(key)}"] img`);
/** Which cover this step carries: its key, the class of the big one, and whether it opens or returns. */
function carried(next:Route,back:boolean,from:string){
 const hit=next.screen==='viewer'&&!back?next.hit as Hit:undefined,ficha=!back&&next.screen==='record';
 const leaving=back&&(from==='viewer'||from==='record'&&next.screen==='collections');
 const key=hit?(hit.fromToday?.path||clickedCover):ficha?clickedCover:leaving?(from==='viewer'?coverKey:recordKey):'';
 if(hit){coverKey=key;clickedCover=''}
 else if(ficha){recordKey=key;clickedCover=''}
 else if(leaving){if(from==='viewer')coverKey='';else recordKey=''}
 return key?{key,opening:!!hit||ficha,page:hit||from==='viewer'?'.facsimile':'.record-cover'}:undefined;
}
interface Flight{source:HTMLElement;held?:HTMLElement;fly:()=>boolean;drop:()=>void}
function flight(cover:NonNullable<ReturnType<typeof carried>>):Flight|undefined{
 const {key,opening,page}=cover,source=opening?cardImage(key):document.querySelector<HTMLElement>('#main '+page);
 if(!source)return;
 const start=source.getBoundingClientRect(),picture=opening?source as HTMLImageElement:undefined;
 if(!start.width||start.width>innerWidth+1||start.bottom<0||start.top>innerHeight||start.right<0||start.left>innerWidth||picture&&!picture.naturalWidth)return;
 const fragment=opening&&!!source.closest('.house-rec-image.fragment'),place=`object-fit:cover;object-position:${fragment?'center':'top'};border-radius:6px`;
 const made=(img:HTMLImageElement,box:DOMRect,z:number)=>{
  const ghost=img.cloneNode() as HTMLImageElement;
  ghost.removeAttribute('id');ghost.className='cover-flight';ghost.alt='';ghost.loading='eager';
  ghost.style.cssText=`position:fixed;pointer-events:none;z-index:${z};transform-origin:0 0;left:${box.x}px;top:${box.y}px;width:${box.width}px;height:${box.height}px;${place}`;
  document.body.append(ghost);return ghost;
 };
 const flight:Flight={source,fly:()=>{
  const target=opening?document.querySelector<HTMLElement>('#main '+page):cardImage(key),to=target?.getBoundingClientRect(),img=picture??target as HTMLImageElement|null;
  if(!target||!img?.naturalWidth||!to?.width||to.bottom<0||to.top>innerHeight||to.right<0||to.left>innerWidth){flight.drop();return false}
  flight.drop();
  const ghost=made(img,to,30),duration=motionDuration('--motion-viewer-arrival',420),small=opening?start:to,big=opening?to:start;
  // A card may show only the top of its page (Gardado hai pouco, Continuar lendo): the paper keeps its proportions
  // and uncovers the rest on the way, instead of stretching.
  const cut=!fragment&&Math.abs(small.width/small.height/(big.width/big.height)-1)>.12;
  let from:Keyframe,end:Keyframe={transform:'none'};
  if(cut){
   const k=Math.max(small.width/big.width,small.height/big.height),x=(1-small.width/(big.width*k))*50,y=(1-small.height/(big.height*k))*100;
   const window={transform:`translate(${small.x-big.x-big.width*k*x/100}px,${small.y-big.y}px) scale(${k})`,clipPath:`inset(0 ${x}% ${y}% ${x}% round ${6/k}px)`},whole={transform:'none',clipPath:'inset(0 0 0 0 round 6px)'};
   Object.assign(ghost.style,{left:`${big.x}px`,top:`${big.y}px`,width:`${big.width}px`,height:`${big.height}px`});
   [from,end]=opening?[window,whole]:[whole,window];
  }else{
   ghost.style.boxShadow='0 12px 32px rgba(0,0,0,.32)';
   from={transform:`translate(${start.x-to.x}px,${start.y-to.y}px) scale(${start.width/to.width},${start.height/to.height})`};
  }
  const travel=ghost.animate([from,end],{duration,easing:EASE.move,fill:'forwards'});
  // It is handed over once it has landed: the page is already whole underneath, so nothing darkens.
  const settle=ghost.animate([{opacity:1},{opacity:0}],{duration:120,delay:duration,easing:'linear',fill:'forwards'});
  const hidden=target.animate([{opacity:0},{opacity:0}],{duration:Math.round(duration*.94)});
  settle.onfinish=settle.oncancel=travel.oncancel=()=>ghost.remove();
  arriving.push(travel,settle,hidden);
  return true;
 },drop:()=>{flight.held?.remove();flight.held=undefined}};
 // While the viewer is being built, the cover stays where the finger left it, above everything.
 if(picture)flight.held=made(picture,start,30);
 return flight;
}

/** What is on the table during a step: the copy of the screen that goes and the shade over the one below. */
let copy:HTMLElement|undefined,shade:HTMLElement|undefined;
/** A step has been asked for and its screen is not there yet. */
let waiting=false;
/** The bars of the viewer, and what is fixed to the window inside a screen. */
const BARS='.viewer-top,.viewer-bottom',FIXED='.m3-snackbar,.pick-bar,.back-to-top';
const shiftOf=(el:HTMLElement)=>new DOMMatrixReadOnly(getComputedStyle(el).transform).m41;
function clear(){
 arriving.forEach(a=>a.cancel());arriving=[];waiting=false;
 copy?.remove();shade?.remove();copy=shade=undefined;
 const main=document.getElementById('main');
 main?.classList.remove('arriving');main?.style.removeProperty('pointer-events');
}
const run=(el:HTMLElement,frames:Keyframe[],duration:number,easing:string,fill:FillMode='none')=>{const a=el.animate(frames,{duration,easing,fill});arriving.push(a);return a};
const x=(px:number)=>`translateX(${px}px)`;

export function withTransition(next:Route,apply:()=>void){
 const index=Number((history.state as {gdpetoIndex?:number}|null)?.gdpetoIndex??0),place=placeKey(next),changed=place!==lastPlace;
 const main=document.getElementById('main');
 // A newer step replaces one still waiting to be drawn (see below) and gives the taps back.
 if(!changed){lastIndex=index;pendingRoute++;main?.style.removeProperty('pointer-events');if(waiting)clear();apply();return}
 const back=index<lastIndex,from=lastScreen,tab=viaTab;viaTab=false;
 lastIndex=index;lastScreen=next.screen;lastPlace=place;
 const token=++pendingRoute;
 const cover=carried(next,back&&!tab,from),reduce=reducedMotion();
 if(!main||keyboardInput()||systemMoved()||typeof main.animate!=='function'){clear();apply();return}
 if(reduce){
  const bar=!document.querySelector('.app>.bottom-nav');
  clear();flushSync(apply);
  run(main,[{opacity:.84},{opacity:1}],140,'linear');
  const nav=bar&&document.querySelector<HTMLElement>('.app>.bottom-nav');if(nav)run(nav,[{opacity:0},{opacity:1}],140,'linear');
  return;
 }
 // Where things are now, in case this step interrupts another one.
 const moving=!!copy&&!waiting,at=moving||waiting?shiftOf(main):0,below=moving&&!tab?shiftOf(copy!):undefined,dark=shade?Number(getComputedStyle(shade).opacity):0;
 const flying=cover&&!tab?flight(cover):undefined,width=innerWidth,leavesBar=next.screen==='viewer',nowBar=document.querySelector<HTMLElement>('.app>.bottom-nav'),hadBar=!!nowBar;
 const route=motionDuration('--motion-route',380),slides=!tab&&!flying;
 // With a cover going in, the old screen only dims a little under it; coming back, the page stays whole and its bars go first.
 const leave=(el:HTMLElement)=>tab||flying&&!back?run(el,[{opacity:1},{opacity:.8}],140,EASE.hold,'forwards'):slides?run(el,[{transform:x(at)},{transform:x(back?at+24:width*GIVE)}],back?140:route,back?EASE.hold:EASE.move,'forwards'):undefined;
 let old:HTMLElement,veil:HTMLElement;
 // The copy stands for the old screen while the real one becomes the next.
 const swap=()=>{
  old=pageCopy(main,{bar:leavesBar,without:flying?.source});
  clear();
  copy=old;shade=veil=document.createElement('div');veil.className='page-shade';
  copy.dataset.over=hadBar?'page':'bar';
  document.body.append(veil,copy);
  pageCopy.settle(copy);
 };
 // Making the copy takes a slow phone a few frames, so the real screen itself starts to leave in the frame of the tap
 // and the copy goes on from there. Not when it is halfway through another step, nor when something fixed to the
 // window would lose its place in a screen that moves: then the copy comes first.
 let first:Animation|undefined;
 if(moving||scrollY>0&&main.querySelector(FIXED)){
  swap();leave(old!);
  // Only the copy is seen meanwhile.
  arriving.push(main.animate([{opacity:0},{opacity:0}],{duration:1,fill:'forwards'}));
 }else{clear();first=leave(main);if(flying&&back)for(const bar of main.querySelectorAll<HTMLElement>(BARS))run(bar,[{opacity:1},{opacity:0}],140,EASE.out,'forwards');if(leavesBar&&nowBar&&slides)leave(nowBar)}
 // The real screen takes no taps while the next one is built, so a double tap cannot open two steps.
 waiting=true;main.style.pointerEvents='none';
 requestAnimationFrame(()=>setTimeout(()=>{
  if(token!==pendingRoute){flying?.drop();return}
  waiting=false;
  if(!copy){const time=first?.currentTime;swap();const goes=leave(old);if(goes&&time!=null)goes.currentTime=time}
  else arriving.pop()!.cancel();
  try{flushSync(apply)}catch(e){clear();flying?.drop();throw e}
  main.style.removeProperty('pointer-events');main.classList.add('arriving');
  if(tab)settleTab(main,old);
  else if(flying?.fly())settleCover(main,old,veil,back);
  else{
   // The cover had nowhere to land (its card is no longer in sight): a step like any other.
   const seen=getComputedStyle(old),shown=pageCopy.source(old);if(shown)shown.style.visibility='';
   const now=shiftOf(old);
   if(back){
    old.dataset.top='true';
    run(main,[{transform:x(below??width*GIVE)},{transform:'none'}],route,EASE.move);
    run(veil,[{opacity:dark||SHADE},{opacity:0}],route,EASE.move,'forwards');
    done(run(old,[{transform:x(now)},{transform:x(width)}],route,EASE.move,'forwards'),old);
   }else{
    if(!slides)run(old,[{transform:seen.transform},{transform:x(width*GIVE)}],route,EASE.move,'forwards');
    run(veil,[{opacity:0},{opacity:SHADE}],route,EASE.move,'forwards');
    done(run(main,[{transform:x(width)},{transform:'none'}],route,EASE.move),old);
   }
  }
  // The bar belongs to the screens below: the viewer leaves it behind and uncovers it. Only a step forward out of the viewer brings it.
  const nav=!hadBar&&!back&&document.querySelector<HTMLElement>('.app>.bottom-nav');
  if(nav)run(nav,[{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],route,EASE.move);
 },0));
}
/** The table is cleared when the last piece lands, unless a newer step has taken it. */
function done(a:Animation,mine:HTMLElement){a.onfinish=()=>{if(copy!==mine)return;copy.remove();shade?.remove();copy=shade=undefined;document.getElementById('main')?.classList.remove('arriving')}}
function settleTab(main:HTMLElement,old:HTMLElement){
 const ms=motionDuration('--motion-route-tab',280);
 old.dataset.top='true';growFromView();
 run(main,[{transform:'translateY(10px) scale(.992)'},{transform:'none'}],ms,EASE.out);
 done(run(old,[{opacity:getComputedStyle(old).opacity},{opacity:0}],motionDuration('--motion-leave',160),'linear','forwards'),old);
}
/** The cover leads; its two screens only change places under it. */
function settleCover(main:HTMLElement,old:HTMLElement,veil:HTMLElement,back:boolean){
 const ms=motionDuration('--motion-viewer-arrival',420);
 if(back){
  old.dataset.top='true';
  run(veil,[{opacity:SHADE},{opacity:0}],ms,EASE.move,'forwards');
  done(run(old,[{opacity:1},{opacity:0}],Math.round(ms*.6),EASE.out,'forwards'),old);
 }else done(run(main,[{opacity:0},{opacity:1}],Math.round(ms*.6),EASE.out),old);
}
