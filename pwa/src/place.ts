import {originElement} from './layers';

/**
 * Where a list was left, by what was on screen and not by pixels: rows off screen have an estimated height until they
 * are drawn (content-visibility), so the same scrollY is another row once the list is built again.
 * Rows say who they are with `data-place`. Each entry is [row, distance from the top of the window].
 */
export type Place=[string,number][];

const BAR=56,KEPT=6;
/** Resultados stays built, hidden, under the viewer: its rows are not on screen. */
const onScreen=(row:HTMLElement)=>!row.closest('.kept-search.away');
const rows=()=>Array.from(document.querySelectorAll<HTMLElement>('#main [data-place]')).filter(onScreen);
/** Position in the page itself: the arrival moves #main with a transform, which must not count. */
function pageTop(el:HTMLElement){let y=0;for(let n:Element|null=el;n instanceof HTMLElement;n=n.offsetParent)y+=n.offsetTop;return y}

/** The row of the control just pressed first, and the visible ones after it in case that one is gone or moved. */
export function capturePlace():Place{
 const pressed=originElement()?.closest<HTMLElement>('[data-place]'),out:Place=[];
 let near=false;
 for(const row of rows()){
  const {top,bottom}=row.getBoundingClientRect();
  if(bottom<=BAR||top>=innerHeight){if(near)break;continue}
  near=true;
  const entry:[string,number]=[row.dataset.place!,Math.round(pageTop(row)-scrollY)];
  if(row===pressed)out.unshift(entry);else out.push(entry);
 }
 return out.slice(0,KEPT);
}

/** The page can be thousands of pixels tall: its arrival grows from the middle of what is on screen, or a long list would slide. */
export function growFromView(){
 const main=document.getElementById('main');
 if(main)main.style.transformOrigin=`50% ${Math.round(scrollY+innerHeight/2-main.offsetTop)}px`;
}

/** What the history entry on screen remembers. */
export function savedPlace():Place{
 const place=(history.state as {gdpetoPlace?:unknown}|null)?.gdpetoPlace;
 return Array.isArray(place)?place as Place:[];
}

/** Puts the first remembered row still in the list where it was; false when none is there yet. */
function putBack(place:Place):boolean{
 for(const [key,offset] of place){
  const row=Array.from(document.querySelectorAll<HTMLElement>(`#main [data-place="${CSS.escape(key)}"]`)).find(onScreen);if(!row)continue;
  const y=Math.max(0,pageTop(row)-offset);
  if(Math.abs(scrollY-y)>=1){window.scrollTo(0,y);growFromView()}
  return true;
 }
 return false;
}

/**
 * Back to a screen puts it where it was, before the first frame. Heights keep settling as rows and covers are drawn, so the
 * place is held for a moment (2.5 s at most); a touch, wheel or key from the person ends that at once.
 */
export function restorePlace(target:number,place:Place):(()=>void)|undefined{
 window.scrollTo(0,target);
 if(!target)return;// the top is the top, whatever came in above since
 let byRow=putBack(place);
 if(!place.length&&Math.abs(scrollY-target)<2)return;
 let done=false;const main=document.querySelector('main')??document.body,ends=['wheel','touchstart','pointerdown','keydown'] as const;
 const hold=()=>{if(done)return;if(putBack(place)){byRow=true;return}if(byRow)return;window.scrollTo(0,target);if(!place.length&&Math.abs(scrollY-target)<2)stop()};
 const size=new ResizeObserver(hold),content=new MutationObserver(hold);
 const stop=()=>{if(done)return;done=true;size.disconnect();content.disconnect();clearTimeout(limit);for(const k of ends)removeEventListener(k,stop)};
 const limit=setTimeout(stop,2500);
 size.observe(main);if(place.length)content.observe(main,{childList:true,subtree:true});
 for(const k of ends)addEventListener(k,stop,{passive:true});
 return stop;
}
