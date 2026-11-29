// Screens as physical panels (Apple, "Designing Fluid Interfaces"; Pedro's reference video, 29 nov 2026).
// The screen that leaves and the one that arrives are two panels side by side on one strip: going
// forward the strip moves left, going back it moves right, and between tabs it moves towards the tab
// that was chosen. They move on one critically damped spring, so the motion starts at once and
// settles without a bounce. The arriving screen is the real one and takes taps from the first frame;
// the leaving one is a copy that cannot be touched (never lock out input).
// Back can also be dragged: the screen follows the finger 1:1 with the one underneath alongside, and on
// release it goes where the flick was heading, at the finger's speed.
import {project,rubberband,springFrames} from './spring';
import {keyboardInput} from './layers';

const SPRING={damping:1,response:.3};
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const offsetOf=(el:Element)=>new DOMMatrixReadOnly(getComputedStyle(el).transform).m41;
const strip=(values:number[],shift=0)=>values.map(x=>({transform:`translateX(${x+shift}px)`}));

/** A screen as it was left: an inert copy, kept so Back can be dragged over it. */
interface Panel{box:HTMLElement;scroll:number;top:number;reading:boolean}
const panels=new Map<number,Panel>();
let flight:{animations:Animation[];ghost?:HTMLElement}={animations:[]};
let quietUntil=0;

/** A copy of the screen where it stands now, in a box the size of the window, scrolled as it was. */
function copyOf(main:HTMLElement):Panel{
 const box=document.createElement('div'),view=document.createElement('div'),copy=main.cloneNode(true) as HTMLElement,top=main.getBoundingClientRect().top+scrollY;
 copy.removeAttribute('id');copy.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'));
 copy.style.transform='';copy.style.opacity='';copy.style.visibility='';
 box.className='screen-panel';box.setAttribute('aria-hidden','true');box.inert=true;
 view.className='screen-panel-view';view.style.paddingTop=`${top}px`;view.append(copy);box.append(view);
 // The page's own ground goes with it, so nothing shows through while it moves.
 const ground=[document.body,document.documentElement].map(el=>getComputedStyle(el).backgroundColor).find(c=>c&&c!=='transparent'&&c!=='rgba(0, 0, 0, 0)');
 if(ground)box.style.background=ground;
 return {box,scroll:scrollY,top,reading:!!document.querySelector('.app.reading')};
}
function place(panel:Panel,main:HTMLElement,x:number){
 const r=main.getBoundingClientRect();
 panel.box.style.left=`${r.left-offsetOf(main)}px`;panel.box.style.width=`${r.width}px`;panel.box.style.transform=`translateX(${x}px)`;
 (main.parentElement??document.body).append(panel.box);(panel.box.firstElementChild as HTMLElement).scrollTop=panel.scroll;
}
function land(){flight.animations.forEach(a=>a.cancel());flight.ghost?.remove();flight={animations:[]}}

// The phone may already have shown its own back animation (Chrome's back gesture, Safari's edge swipe):
// then the screen just appears where it already is.
addEventListener('popstate',e=>{if((e as PopStateEvent&{hasUAVisualTransition?:boolean}).hasUAVisualTransition)quietUntil=performance.now()+400},true);

/**
 * Moves from one screen to the next. `direction` is 1 when the new one comes from the right (forward,
 * or a tab further right) and -1 from the left; `index` is the history step being left, whose copy is
 * kept for dragging Back from the next step.
 */
export function slideScreens(apply:()=>void,{direction,leaving,arriving}:{direction:1|-1;leaving:number;arriving:number}){
 const main=document.getElementById('main');
 // Steps ahead of the one shown can no longer be dragged back to.
 for(const k of [...panels.keys()])if(k>=arriving)panels.delete(k);
 if(!main||typeof main.animate!=='function'){land();apply();return}
 const quiet=keyboardInput()||performance.now()<quietUntil,calm=reduced();
 // Interrupted halfway: the next move starts from where the screen is now.
 const x0=quiet||calm?0:offsetOf(main);
 land();
 const leftBehind=copyOf(main),barBefore=document.querySelector<HTMLElement>('.bottom-nav');
 if(direction>0)panels.set(leaving,leftBehind);
 apply();
 // Into the viewer, which has no bottom bar, the bar leaves with the screen it belongs to.
 const bar=document.querySelector<HTMLElement>('.bottom-nav');
 if(barBefore&&!bar){const copy=barBefore.cloneNode(true) as HTMLElement;copy.classList.add('screen-panel-bar');leftBehind.box.append(copy)}
 if(quiet){main.style.transform='';return}
 if(calm){
  // Reduced motion: nothing slides; the new screen comes in with a short fade.
  flight.animations=[main.animate([{opacity:0},{opacity:1}],{duration:150,easing:'linear'})];
  if(!barBefore&&bar)flight.animations.push(bar.animate([{opacity:0},{opacity:1}],{duration:150,easing:'linear'}));
  return;
 }
 const width=main.getBoundingClientRect().width||innerWidth;
 const {values,duration}=springFrames(x0+direction*width,0,0,SPRING);
 const ghost=leftBehind.box;place(leftBehind,main,x0);
 flight={ghost,animations:[main.animate(strip(values),{duration,easing:'linear'}),ghost.animate(strip(values,-direction*width),{duration,easing:'linear'})]};
 // Out of the viewer the bar arrives fixed to the screen it belongs to.
 if(!barBefore&&bar)flight.animations.push(bar.animate(strip(values),{duration,easing:'linear'}));
 flight.animations[0].finished.then(()=>{if(flight.ghost===ghost)land()},()=>{});
}

/** After a dragged Back has carried the previous screen in, the route change lands without moving. */
let dragged:{panel:Panel;timer:number}|undefined;
export function arriveDragged():boolean{
 if(!dragged)return false;
 const {panel,timer}=dragged;dragged=undefined;clearTimeout(timer);
 const main=document.getElementById('main');if(main){main.style.transform='';main.style.visibility=''}
 // The copy goes once the real screen has painted under it.
 requestAnimationFrame(()=>requestAnimationFrame(()=>panel.box.remove()));
 return true;
}

/**
 * Dragging Back across the screen, as on an iPhone. Only where Back stays inside the app, never in the
 * viewer (its own swipe turns pages), never from something that scrolls sideways or takes text, and
 * only when the screen underneath was seen on the way here.
 */
let installed=false;
export function installBackDrag({index,canGoBack,goBack}:{index:()=>number;canGoBack:()=>boolean;goBack:()=>void}){
 if(installed)return;installed=true;
 // Zoomed in with two fingers, a sideways drag moves the page again, never Back.
 const zoomed=()=>(visualViewport?.scale??1)>1.01;
 const mark=()=>{if(zoomed())document.documentElement.dataset.zoomed='';else delete document.documentElement.dataset.zoomed};
 visualViewport?.addEventListener('resize',mark);
 let g:{id:number;x:number;y:number;claimed:boolean;panel:Panel;main:HTMLElement;width:number;samples:{x:number;t:number}[];slop:number}|null=null;
 const sideways=(el:Element|null)=>{for(let n=el;n&&n.id!=='main';n=n.parentElement){const s=getComputedStyle(n);if(/(auto|scroll)/.test(s.overflowX)&&n.scrollWidth>n.clientWidth+1)return true}return false};
 const position=(x:number)=>{if(!g)return;const raw=x-g.x-g.slop,at=raw<0?-rubberband(-raw,g.width):raw;
  g.main.style.transform=`translateX(${at}px)`;g.panel.box.style.transform=`translateX(${at-g.width}px)`};
 addEventListener('pointerdown',e=>{
  if(g||e.pointerType!=='touch'||!e.isPrimary||dragged||zoomed())return;
  const main=document.getElementById('main'),target=e.target as Element;
  if(!main||!main.contains(target)||document.querySelector('.app.reading')||!canGoBack())return;
  if(target.closest('input,textarea,select,[contenteditable="true"],[data-no-back-drag]')||sideways(target))return;
  const panel=panels.get(index()-1);if(!panel||panel.reading)return;
  g={id:e.pointerId,x:e.clientX,y:e.clientY,claimed:false,panel,main,width:main.getBoundingClientRect().width||innerWidth,samples:[{x:e.clientX,t:performance.now()}],slop:0};
 },true);
 addEventListener('pointermove',e=>{
  if(!g||e.pointerId!==g.id)return;
  const dx=e.clientX-g.x,dy=e.clientY-g.y,t=performance.now();
  g.samples=[...g.samples.filter(p=>t-p.t<100),{x:e.clientX,t}];
  if(!g.claimed){
   // A few pixels before deciding: vertical wins the page's scroll, sideways to the right is Back.
   if(Math.abs(dy)>10&&Math.abs(dy)>Math.abs(dx)){g=null;return}
   if(dx<10||dx<Math.abs(dy)*1.5)return;
   land();g.claimed=true;g.slop=dx;
   try{(e.target as Element).setPointerCapture?.(e.pointerId)}catch{}
   place(g.panel,g.main,-g.width);getSelection()?.removeAllRanges();
  }
  position(e.clientX);
 },true);
 const release=(e:PointerEvent)=>{
  if(!g||e.pointerId!==g.id)return;
  const drag=g;g=null;if(!drag.claimed)return;
  // The tap that ends a drag is not a tap.
  const swallow=(ev:Event)=>{ev.stopPropagation();ev.preventDefault()};addEventListener('click',swallow,{capture:true,once:true});setTimeout(()=>removeEventListener('click',swallow,true),400);
  const now=performance.now(),recent=drag.samples.filter(p=>now-p.t<100),a=recent[0],b=drag.samples[drag.samples.length-1];
  const velocity=e.type==='pointercancel'||!a||b.t<=a.t?0:(b.x-a.x)/(b.t-a.t);
  const at=offsetOf(drag.main),go=e.type!=='pointercancel'&&at+project(velocity)>drag.width/2&&velocity>-.05;
  const to=go?drag.width:0;
  const finish=()=>{
   if(go){drag.main.style.transform=`translateX(${drag.width}px)`;drag.main.style.visibility='hidden';drag.panel.box.style.transform='';
    dragged={panel:drag.panel,timer:window.setTimeout(()=>{if(dragged?.panel===drag.panel){dragged=undefined;drag.main.style.transform='';drag.main.style.visibility='';drag.panel.box.remove()}},1500)};goBack()}
   else{drag.main.style.transform='';drag.panel.box.remove()}};
  if(reduced()){finish();return}
  // The last pixel of the spring is not worth waiting for: the real screen takes over there.
  const all=springFrames(at,to,velocity,SPRING).values,cut=all.findIndex((x,i)=>i>2&&Math.abs(x-to)<1.5);
  const values=cut>0?[...all.slice(0,cut),to]:all,duration=Math.round((values.length-1)*1000/60);
  drag.main.style.transform=`translateX(${to}px)`;drag.panel.box.style.transform=`translateX(${to-drag.width}px)`;
  const moving=drag.main.animate(strip(values),{duration,easing:'linear'});drag.panel.box.animate(strip(values,-drag.width),{duration,easing:'linear'});
  moving.finished.then(finish,finish);
 };
 addEventListener('pointerup',release,true);addEventListener('pointercancel',release,true);
}

/**
 * What arrives after a wait (results, issues, a list from Galiciana) settles into place instead of
 * appearing at once: the rows that can be seen rise 12 px and fade in, one after another with gaps that
 * shrink (40, 30, 20… ms) so they read as one wave, over by about 400 ms. Only after a wait, that is when
 * the waiting rows (ListSkeleton) go: what is already there, or comes from memory, is simply there.
 */
const RISE='linear(0,.083,.247,.418,.567,.687,.778,.845,.893,.927,.951,.967,.978,.985,.99,1)',GAPS=[0,40,70,90,105,115,125,135];
export function watchArrivals(main:HTMLElement){
 const waited=(n:Node)=>n instanceof Element&&(n.matches('.list-skeleton')||!!n.querySelector('.list-skeleton'));
 const observer=new MutationObserver(records=>{
  if(!records.some(r=>[...r.removedNodes].some(waited))||keyboardInput())return;
  const rows:HTMLElement[]=[];
  for(const r of records)for(const n of r.addedNodes){
   if(!(n instanceof HTMLElement)||!n.isConnected||waited(n))continue;
   // A long list arrives row by row; anything smaller, as one piece.
   const kids=[...n.children].filter((c):c is HTMLElement=>c instanceof HTMLElement);
   if(kids.length>2&&!n.matches('article,li,button,a,section.work')&&n.getBoundingClientRect().height>innerHeight*.4)rows.push(...kids);else rows.push(n);
  }
  const seen=rows.filter(el=>{const b=el.getBoundingClientRect();return b.height>0&&b.bottom>0&&b.top<innerHeight}).slice(0,GAPS.length);
  const calm=reduced();
  seen.forEach((el,i)=>{
   const frames=calm?[{opacity:0},{opacity:1}]:[{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}];
   try{el.animate(frames,{duration:calm?150:260,delay:calm?0:GAPS[i],easing:calm?'linear':RISE,fill:'backwards'})}
   catch{el.animate(frames,{duration:calm?150:260,delay:calm?0:GAPS[i],easing:'cubic-bezier(.23,1,.32,1)',fill:'backwards'})}
  });
 });
 observer.observe(main,{childList:true,subtree:true});
 return()=>observer.disconnect();
}
