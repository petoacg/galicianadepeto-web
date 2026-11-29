// Screens as layers (Apple, "Designing Fluid Interfaces"; Pedro's reference video, 29 nov 2026).
// Within a tab a new screen is laid over the one before, as on an iPhone: it comes from the right with
// a shadow on its edge while the one underneath draws back by a third of its travel and dims. Back takes
// the top one off the same way. Everything moves on one critically damped spring and as one gesture:
// the shadow and the dimming are part of the same move, not steps after it. The arriving screen is the
// real one and takes taps from the first frame; the leaving one is a copy that cannot be touched.
// Back can also be dragged: the top screen follows the finger 1:1 and the one below comes back with it;
// on release it goes where the flick was heading, at the finger's speed.
import {project,rubberband,springFrames} from './spring';
import {keyboardInput} from './layers';

const SPRING={damping:1,response:.32},BEHIND=.3;
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const offsetOf=(el:Element)=>new DOMMatrixReadOnly(getComputedStyle(el).transform).m41;
const moves=(xs:number[])=>xs.map(x=>({transform:`translateX(${x}px)`}));
const fades=(os:number[])=>os.map(o=>({opacity:o}));

/** A screen as it was left: an inert copy, kept so Back can be dragged over it. */
interface Panel{box:HTMLElement;scroll:number;top:number;reading:boolean}
const panels=new Map<string,Panel>();
const keyOf=(tab:string,index:number)=>`${tab}:${index}`;
let flight:{animations:Animation[];parts:HTMLElement[];main?:HTMLElement}={animations:[],parts:[]};
let quietUntil=0;

function groundColour(){return [document.body,document.documentElement].map(el=>getComputedStyle(el).backgroundColor).find(c=>c&&c!=='transparent'&&c!=='rgba(0, 0, 0, 0)')}
/** A copy of the screen where it stands now, in a box the size of the window, scrolled as it was. */
function copyOf(main:HTMLElement):Panel{
 const box=document.createElement('div'),view=document.createElement('div'),copy=main.cloneNode(true) as HTMLElement,top=main.getBoundingClientRect().top+scrollY;
 copy.removeAttribute('id');copy.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'));
 // Its pictures are the ones already on screen: drawn in the first frame, not lazily (they flashed empty).
 copy.querySelectorAll('img').forEach(img=>{img.loading='eager';img.decoding='sync'});
 copy.classList.remove('screen-lift');copy.style.transform='';copy.style.opacity='';copy.style.visibility='';
 box.className='screen-panel';box.setAttribute('aria-hidden','true');box.inert=true;
 view.className='screen-panel-view';view.style.paddingTop=`${top}px`;view.append(copy);box.append(view);
 // The page's own ground goes with it, so nothing shows through while it moves.
 const ground=groundColour();if(ground)box.style.background=ground;
 return {box,scroll:scrollY,top,reading:!!document.querySelector('.app.reading')};
}
function place(panel:Panel,main:HTMLElement,x:number,z=12){
 const r=main.getBoundingClientRect();
 panel.box.style.left=`${r.left-offsetOf(main)}px`;panel.box.style.width=`${r.width}px`;panel.box.style.transform=`translateX(${x}px)`;panel.box.style.zIndex=String(z);
 (main.parentElement??document.body).append(panel.box);(panel.box.firstElementChild as HTMLElement).scrollTop=panel.scroll;
}
/** The shade that falls on a screen while another lies over it. */
function shadeOf(box:HTMLElement){let d=box.querySelector<HTMLElement>(':scope>.screen-dim');if(!d){d=document.createElement('div');d.className='screen-dim';box.append(d)}d.style.opacity='0';return d}
/** Under the real screen while it lies on top: its ground and the shadow on its left edge. */
function liftUp(main:HTMLElement){
 const r=main.getBoundingClientRect(),ground=document.createElement('div');
 ground.className='screen-ground';ground.setAttribute('aria-hidden','true');ground.style.left=`${r.left-offsetOf(main)}px`;ground.style.width=`${r.width}px`;
 const colour=groundColour();if(colour)ground.style.background=colour;
 main.classList.add('screen-lift');(main.parentElement??document.body).append(ground);return ground;
}
function land(){
 document.querySelectorAll<HTMLElement>('#main img.thumbnail').forEach(t=>{if(t.style.visibility==='hidden')t.style.visibility=''});
 flight.animations.forEach(a=>a.cancel());flight.parts.forEach(el=>el.remove());flight.main?.classList.remove('screen-lift');
 flight={animations:[],parts:[]};
}

// The phone may already have shown its own back animation (Chrome's back gesture, Safari's edge swipe):
// then the screen just appears where it already is.
addEventListener('popstate',e=>{if((e as PopStateEvent&{hasUAVisualTransition?:boolean}).hasUAVisualTransition)quietUntil=performance.now()+400},true);

/**
 * Moves from one screen to the next within a tab. `direction` is 1 when a screen is laid on top
 * (forward) and -1 when the top one is taken off (back); `leaving` is the history step being left,
 * whose copy is kept for dragging Back from the next step.
 */
export function slideScreens(apply:()=>void,{direction,leaving,arriving,tab}:{direction:1|-1;leaving:number;arriving:number;tab:string}){
 const main=document.getElementById('main');
 // Steps ahead of the one shown can no longer be dragged back to.
 for(const k of [...panels.keys()]){const [t,i]=k.split(':');if(t===tab&&Number(i)>=arriving)panels.delete(k)}
 if(!main||typeof main.animate!=='function'){land();apply();return}
 const quiet=keyboardInput()||performance.now()<quietUntil,calm=reduced();
 const width=main.getBoundingClientRect().width||innerWidth;
 // Interrupted halfway: the screen being taken off starts from where it is now.
 const x0=quiet||calm?0:offsetOf(main);
 land();
 if(underneath?.box.isConnected){underneath.box.remove();main.classList.remove('screen-lift');main.querySelector<HTMLElement>('.viewer-viewport')?.style.removeProperty('background');main.querySelector<HTMLElement>('.viewer')?.style.removeProperty('background')}underneath=undefined;
 const leftBehind=copyOf(main),barBefore=document.querySelector<HTMLElement>('.bottom-nav');
 if(direction>0)panels.set(keyOf(tab,leaving),leftBehind);
 apply();
 const bar=document.querySelector<HTMLElement>('.bottom-nav');
 // Into the viewer, which has no bottom bar, the bar goes with the screen it belongs to.
 if(barBefore&&!bar){const copy=barBefore.cloneNode(true) as HTMLElement;copy.classList.add('screen-panel-bar');leftBehind.box.append(copy)}
 if(quiet){main.style.transform='';return}
 if(calm){
  // Reduced motion: nothing slides; the new screen comes in with a short fade.
  flight.animations=[main.animate([{opacity:0},{opacity:1}],{duration:150,easing:'linear'})];
  if(!barBefore&&bar)flight.animations.push(bar.animate([{opacity:0},{opacity:1}],{duration:150,easing:'linear'}));
  return;
 }
 const ghost=leftBehind.box,opts={duration:0,easing:'linear'};
 if(direction>0){
  // Laid on top: the new screen travels the whole width, the one below a third of it, into the shade.
  const {values,duration}=springFrames(width,0,0,SPRING);opts.duration=duration;
  const left=values.map(v=>v/width);
  place(leftBehind,main,0);const shade=shadeOf(ghost),ground=liftUp(main);
  flight={main,parts:[ghost,ground],animations:[
   main.animate(moves(values),opts),ground.animate(moves(values),opts),
   ghost.animate(moves(left.map(q=>-BEHIND*width*(1-q))),opts),shade.animate(fades(left.map(q=>1-q)),opts)]};
  if(!barBefore&&bar)flight.animations.push(bar.animate(moves(values),opts));
 }else{
  // Taken off: the copy of the top screen leaves to the right with its shadow; the one below comes
  // forward out of the shade. A Back that interrupts a push starts from where the push had got to.
  const from=Math.min(Math.max(x0,0),width);
  const {values,duration}=springFrames(width-from,0,0,SPRING);opts.duration=duration;
  const left=values.map(v=>v/width);
  // Out of the viewer the bar belongs to the screen underneath, so the copy lies over it too.
  place(leftBehind,main,from,!barBefore&&bar?21:12);ghost.classList.add('screen-top');
  const shade=document.createElement('div');shade.className='screen-dim screen-dim-fixed';shade.style.zIndex=!barBefore&&bar?'21':'11';
  const r=main.getBoundingClientRect();shade.style.left=`${r.left-offsetOf(main)}px`;shade.style.width=`${r.width}px`;
  (main.parentElement??document.body).insertBefore(shade,ghost);
  flight={main:undefined,parts:[ghost,shade],animations:[
   ghost.animate(moves(left.map(q=>width*(1-q))),opts),main.animate(moves(left.map(q=>-BEHIND*width*q)),opts),shade.animate(fades(left),opts)]};
  if(!barBefore&&bar)flight.animations.push(bar.animate(moves(left.map(q=>-BEHIND*width*q)),opts));
 }
 const mine=flight;
 mine.animations[0].finished.then(()=>{if(flight===mine)land()},()=>{});
}

/**
 * Into the reader from a thumbnail, as a photo opens on an iPhone: the page grows out of the thumbnail
 * that was pressed into its place on the screen while the reader's dark ground comes up around it.
 * The thumbnail stands in for the page until the real scan has loaded, and then gives way to it. Back,
 * on the same page, shrinks it into its thumbnail again. Anywhere else the screens move as layers.
 */
let pressed:{src:string;from:DOMRect;t:number;aspect:number}|undefined,opened:{src:string;path:string;position:number}|undefined,stand:HTMLElement|undefined;
let underneath:Panel|undefined;
addEventListener('click',e=>{
 const at=e.target instanceof Element?e.target:null,holder=at?.closest('[data-zoom-source]')??(at?.closest('img.thumbnail')?at.closest('img.thumbnail'):at?.closest('article,li,button,a'));
 const img=holder?.matches('img.thumbnail')?holder as HTMLImageElement:holder?.querySelector<HTMLImageElement>('img.thumbnail');
 pressed=img&&img.complete&&img.naturalWidth?{src:img.getAttribute('src')??img.src,from:img.getBoundingClientRect(),t:performance.now(),aspect:img.naturalHeight/img.naturalWidth}:undefined;
},true);
const rectOf=(el:Element)=>el.getBoundingClientRect();
const visible=(r:DOMRect)=>r.width>8&&r.height>8&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth;
/** A copy of a picture over everything, standing at `to`; the transform says where it is drawn. */
function standIn(src:string,to:DOMRect){
 // Decoded at once: the picture is already in the browser, and an async one left a dark box
 // for the first frame of the move.
 const img=document.createElement('img');img.decoding='sync';img.src=src;img.alt='';img.className='zoom-stand-in';img.setAttribute('aria-hidden','true');
 Object.assign(img.style,{left:`${to.left}px`,top:`${to.top}px`,width:`${to.width}px`,height:`${to.height}px`});
 document.body.append(img);return img;
}
const between=(from:DOMRect,to:DOMRect,q:number)=>`translate(${(from.left-to.left)*q}px,${(from.top-to.top)*q}px) scale(${1+(from.width/to.width-1)*q},${1+(from.height/to.height-1)*q})`;
function dropStandIn(){stand?.remove();stand=undefined}
export function zoomIntoViewer(apply:()=>void,{hit,leaving,tab}:{hit:{path:string;position:number};leaving:number;tab:string}):boolean{
 const main=document.getElementById('main'),press=pressed&&performance.now()-pressed.t<1500?pressed:undefined;pressed=undefined;
 if(!main||!press||typeof main.animate!=='function'||keyboardInput()||reduced()||performance.now()<quietUntil)return false;
 const from=press.from;if(!visible(from))return false;
 land();dropStandIn();
 const under=copyOf(main),src=press.src,bar=document.querySelector<HTMLElement>('.bottom-nav');
 // The thumbnail has left the list: its place in the copy stays empty while the page is out.
 under.box.querySelectorAll<HTMLImageElement>('img.thumbnail').forEach(t=>{if(t.getAttribute('src')===src&&Math.abs(rectOf(t).top-from.top)<1)t.style.visibility='hidden'});
 if(bar){const copy=bar.cloneNode(true) as HTMLElement;copy.classList.add('screen-panel-bar');under.box.append(copy)}
 panels.set(keyOf(tab,leaving),under);underneath=under;opened={src,path:String(hit.path),position:Number(hit.position)};
 apply();
 place(under,main,0,12);main.classList.add('screen-lift');
 // Where the page will stand: the reader fits it to the width and centres it; before its size is known
 // the picture's own shape says how tall it will be (not the card's: a card crops it, and the page
 // landed taller than the copy and jumped when the scan took over).
 const face=main.querySelector('.facsimile'),area=main.querySelector('.viewer-viewport'),room=area?rectOf(area):new DOMRect(0,0,innerWidth,innerHeight);
 let to=face?rectOf(face):undefined;
 if(!to||!visible(to)||to.width>room.width+1||to.height>room.height*1.5){const k=press.aspect||from.height/from.width,w=Math.min(room.width,room.height/k),h=w*k;to=new DOMRect(room.left+(room.width-w)/2,room.top+Math.max(0,(room.height-h)/2),w,h)}
 const piece=standIn(src,to);stand=piece;
 const {values,duration}=springFrames(1000,0,0,SPRING),q=values.map(v=>v/1000);
 flight={main,parts:[under.box],animations:[
  piece.animate(q.map(p=>({transform:between(from,to!,p)})),{duration,easing:'linear',fill:'both'}),
  // The ground comes up with the first part of the move and covers the list's bars; the reader's own
  // bars come in after it, so the two headers are never seen through each other (choreograph).
  main.animate([{opacity:0},{opacity:1}],{duration:Math.round(duration*.4),easing:'cubic-bezier(.23,1,.32,1)'}),
  ...[...main.querySelectorAll<HTMLElement>('.viewer-top,.viewer-bottom')].map(bar=>bar.animate([{opacity:0},{opacity:1}],{duration:Math.round(duration*.4),delay:Math.round(duration*.45),easing:'cubic-bezier(.23,1,.32,1)',fill:'backwards'}))]};
 const mine=flight;
 // Landed, the thumbnail goes under the reader's bars: it keeps the page's place without hiding them.
 mine.animations[0].finished.then(()=>{if(flight!==mine)return;land();const room=main.querySelector('.native-viewer');if(stand===piece&&room){piece.style.zIndex='4';room.prepend(piece)}},()=>{});
 // It gives way to the scan as soon as the scan is there, moving onto it if the scan stands a little
 // elsewhere; until then it is the page (Galiciana can take several seconds). A touch, an error or
 // leaving the reader also take it away.
 const started=performance.now(),giveWay=()=>{
  if(stand!==piece)return;
  const real=document.querySelector<HTMLImageElement>('#main .facsimile img.ready'),failed=document.querySelector('#main .native-viewer .error');
  if(!real&&!failed&&performance.now()-started<20000&&document.querySelector('.app.reading')){requestAnimationFrame(giveWay);return}
  const settle=()=>{if(stand!==piece)return;const at=real?rectOf(real):undefined,here=rectOf(piece),move=at&&visible(at)&&Math.abs(at.top-here.top)+Math.abs(at.width-here.width)>2;
   piece.animate(move?[{transform:'none',opacity:1},{transform:between(at!,here,1),opacity:0}]:[{opacity:1},{opacity:0}],{duration:move?200:150,easing:'cubic-bezier(.23,1,.32,1)',fill:'forwards'}).finished.then(()=>{if(stand===piece)dropStandIn()},()=>{})};
  if(mine.animations[0].playState==='running')mine.animations[0].finished.then(settle,settle);else settle();
 };
 requestAnimationFrame(giveWay);
 addEventListener('pointerdown',()=>{if(stand===piece)dropStandIn()},{capture:true,once:true});
 return true;
}
/** Back out of the reader on the page that was opened: it shrinks into its thumbnail. */
export function zoomOutOfViewer(apply:()=>void,hit:{path:string;position:number;imageId?:string|null}):boolean{
 const main=document.getElementById('main'),was=opened;
 if(!main||!was||was.path!==String(hit.path)||!(hit.imageId?new RegExp(`[=/]${hit.imageId}(\\D|$)`).test(was.src):was.position===Number(hit.position))||typeof main.animate!=='function'||keyboardInput()||reduced()||performance.now()<quietUntil)return false;
 const face=main.querySelector<HTMLElement>('.facsimile'),scan=face?.querySelector<HTMLImageElement>('img.ready');
 if(!face)return false;
 const from=rectOf(face);
 // Zoomed far in, the page is no longer a thing that can go back into a thumbnail.
 if(!visible(from)||from.width>innerWidth*1.2||from.height>innerHeight*1.6)return false;
 land();dropStandIn();opened=undefined;
 const top=copyOf(main);underneath?.box.remove();underneath=undefined;main.classList.remove('screen-lift');
 main.querySelector<HTMLElement>('.viewer-viewport')?.style.removeProperty('background');main.querySelector<HTMLElement>('.viewer')?.style.removeProperty('background');top.box.querySelectorAll<HTMLElement>('.facsimile,.turn-layer').forEach(el=>el.style.visibility='hidden');
 apply();
 const target=[...main.querySelectorAll<HTMLImageElement>('img.thumbnail')].find(t=>t.getAttribute('src')===was.src&&visible(rectOf(t)));
 place(top,main,0,22);
 const {values,duration}=springFrames(1000,0,0,SPRING),q=values.map(v=>v/1000),opts={duration,easing:'linear',fill:'both' as FillMode};
 const animations=[top.box.animate([{opacity:1},{opacity:0}],{duration:Math.round(duration*.6),easing:'cubic-bezier(.23,1,.32,1)',fill:'forwards'})];
 // The reader's bars leave first and fast, so they are never seen through the list's own bars
 // (two headers, two bottom bars at once); then the dark ground thins out while the page shrinks.
 top.box.querySelectorAll<HTMLElement>('.viewer-top,.viewer-bottom').forEach(bar=>animations.push(bar.animate([{opacity:1},{opacity:0}],{duration:90,easing:'cubic-bezier(.23,1,.32,1)',fill:'forwards'})));
 const parts:HTMLElement[]=[top.box];
 if(target){
  const to=rectOf(target),piece=standIn(scan?.currentSrc||was.src,to);piece.style.zIndex='23';parts.push(piece);
  target.style.visibility='hidden';
  animations.unshift(piece.animate(q.map(p=>({transform:between(from,to,p)})),opts));
  animations[0].finished.finally(()=>{target.style.visibility=''}).catch(()=>{});
 }
 flight={parts,animations};
 const mine=flight;
 animations[0].finished.then(()=>{if(flight===mine)land()},()=>{});
 return true;
}

/** After a dragged Back has carried the previous screen in, the route change lands without moving. */
let dragged:{panel:Panel;timer:number}|undefined;
export function arriveDragged():boolean{
 if(!dragged)return false;
 const {panel,timer}=dragged;dragged=undefined;clearTimeout(timer);
 const main=document.getElementById('main');if(main){main.style.transform='';main.style.visibility='';main.classList.remove('screen-lift')}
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
export function installBackDrag({index,tab,canGoBack,goBack}:{index:()=>number;tab:()=>string;canGoBack:()=>boolean;goBack:()=>void}){
 if(installed)return;installed=true;
 // Zoomed in with two fingers, a sideways drag moves the page again, never Back.
 const zoomed=()=>(visualViewport?.scale??1)>1.01;
 const mark=()=>{if(zoomed())document.documentElement.dataset.zoomed='';else delete document.documentElement.dataset.zoomed};
 visualViewport?.addEventListener('resize',mark);
 let g:{id:number;x:number;y:number;claimed:boolean;panel:Panel;main:HTMLElement;width:number;samples:{x:number;t:number}[];slop:number;ground?:HTMLElement;shade?:HTMLElement}|null=null;
 const sideways=(el:Element|null)=>{for(let n=el;n&&n.id!=='main';n=n.parentElement){const s=getComputedStyle(n);if(/(auto|scroll)/.test(s.overflowX)&&n.scrollWidth>n.clientWidth+1)return true}return false};
 const show=(drag:NonNullable<typeof g>,at:number)=>{const q=Math.min(Math.max(at/drag.width,0),1);
  drag.main.style.transform=`translateX(${at}px)`;if(drag.ground)drag.ground.style.transform=`translateX(${at}px)`;
  drag.panel.box.style.transform=`translateX(${-BEHIND*drag.width*(1-q)}px)`;if(drag.shade)drag.shade.style.opacity=String(1-q)};
 const position=(x:number)=>{if(!g)return;const raw=x-g.x-g.slop;show(g,raw<0?-rubberband(-raw,g.width):raw)};
 addEventListener('pointerdown',e=>{
  if(g||e.pointerType!=='touch'||!e.isPrimary||dragged||zoomed())return;
  const main=document.getElementById('main'),target=e.target as Element;
  if(!main||!main.contains(target)||document.querySelector('.app.reading')||!canGoBack())return;
  if(target.closest('input,textarea,select,[contenteditable="true"],[data-no-back-drag]')||sideways(target))return;
  const panel=panels.get(keyOf(tab(),index()-1));if(!panel||panel.reading)return;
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
   place(g.panel,g.main,-BEHIND*g.width);g.panel.box.classList.remove('screen-top');g.shade=shadeOf(g.panel.box);g.ground=liftUp(g.main);getSelection()?.removeAllRanges();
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
   drag.ground?.remove();drag.shade?.remove();
   if(go){show(drag,drag.width);drag.main.style.visibility='hidden';drag.panel.box.style.transform='';
    dragged={panel:drag.panel,timer:window.setTimeout(()=>{if(dragged?.panel===drag.panel){dragged=undefined;drag.main.style.transform='';drag.main.style.visibility='';drag.main.classList.remove('screen-lift');drag.panel.box.remove()}},1500)};goBack()}
   else{drag.main.style.transform='';drag.main.classList.remove('screen-lift');drag.panel.box.remove()}};
  if(reduced()){finish();return}
  // The last pixel of the spring is not worth waiting for: the real screen takes over there.
  const all=springFrames(at,to,velocity,SPRING).values,cut=all.findIndex((x,i)=>i>2&&Math.abs(x-to)<1.5);
  const values=cut>0?[...all.slice(0,cut),to]:all,duration=Math.round((values.length-1)*1000/60),opts={duration,easing:'linear'};
  const q=values.map(x=>Math.min(Math.max(x/drag.width,0),1));
  show(drag,to);
  const moving=drag.main.animate(moves(values),opts);
  drag.ground?.animate(moves(values),opts);drag.panel.box.animate(moves(q.map(p=>-BEHIND*drag.width*(1-p))),opts);drag.shade?.animate(fades(q.map(p=>1-p)),opts);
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

/**
 * While the reader's page is pulled down to close, the screen it was opened from shows through under
 * it, as a photo pulled down on an iPhone shows the album: the dark room fades as the page comes away
 * (`q` from 0 to 1). Only when the reader was opened from a thumbnail, whose screen was kept.
 * `q` below 0 puts everything back.
 */
export function showUnderneath(q:number){
 const main=document.getElementById('main'),area=main?.querySelector<HTMLElement>('.viewer-viewport');
 if(!main||!area||!underneath||!document.querySelector('.app.reading'))return;
 const room=area.closest<HTMLElement>('.viewer');
 if(q<0){underneath.box.getAnimations().forEach(a=>a.cancel());underneath.box.remove();area.style.removeProperty('background');room?.style.removeProperty('background');main.classList.remove('screen-lift');return}
 if(!underneath.box.isConnected){underneath.box.getAnimations().forEach(a=>a.cancel());place(underneath,main,0,12);underneath.box.classList.remove('screen-top');main.classList.add('screen-lift')}
 const p=Math.min(Math.max(q,0),1);
 underneath.box.style.opacity=String(p);area.style.background=`rgba(28,26,23,${1-p})`;if(room)room.style.background='transparent';
}
