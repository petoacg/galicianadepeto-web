/** Android makes a first inward edge swipe reveal the system bars in immersive Chrome.
 * The touch can still end in the document after the browser cancelled its pointer stream.
 * Observe that completed gesture without cancelling system input or changing touch-action.
 */
export function observeFullscreenBack(wanted:()=>boolean) {
 if(!/Android.*Chrome\//.test(navigator.userAgent))return;
 type Edge={id:number;x:number;y:number;side:1|-1;dx:number;dy:number;at:number;entry:string;cancelled:boolean;cancelAt:number;reader:boolean};
 let edge:Edge|undefined,timer=0,listeners:AbortController|undefined;
 const entry=()=>{
  const state=history.state,route=state?.route,hit=route?.hit;
  // The page index can add bibliographic labels while the same image is being read.
  const step=route?.screen==='viewer'?`viewer|${hit?.path}|${hit?.imageId??hit?.position}|${hit?.pdfPage}`:location.href;
  return `${step}|${state?.gdpetoIndex}|${!!state?.gdpOverlay}`;
 };
 const reset=()=>{edge=undefined;clearTimeout(timer)};
 const canBack=()=>Number(history.state?.gdpetoIndex)>0||!!history.state?.gdpOverlay;
 const horizontal=(g:Edge,distance:number)=>g.dx>=distance&&g.dx>Math.abs(g.dy)*1.6&&performance.now()-g.at<1200;
 const move=(g:Edge,p:Touch)=>{g.dx=(p.clientX-g.x)*g.side;g.dy=p.clientY-g.y};
 const go=(g:Edge)=>{
  // The actual history may already have moved (for example a menu closed). Consume at most one step.
  clearTimeout(timer);
  timer=window.setTimeout(()=>{if(wanted()&&!document.hidden&&canBack()&&entry()===g.entry)history.back()},32);
 };
 const start=(event:TouchEvent)=>{
  edge=undefined;
  if(!wanted()||!document.fullscreenElement||document.hidden||event.touches.length!==1||!canBack())return;
  if(document.activeElement?.matches('input:not([type=checkbox]),textarea,[contenteditable=true]'))return;
  const p=event.touches[0],x=p.clientX,side=x<=12?1:x>=innerWidth-12?-1:0;
  if(!side)return;
  const target=event.target as Element|null;
  const reader=!!target?.closest('.viewer-viewport,.turn-layer.leaving,.pdf-reader-pages')&&!target?.closest('.cropping');
  edge={id:p.identifier,x,y:p.clientY,side,dx:0,dy:0,at:performance.now(),entry:entry(),cancelled:false,cancelAt:0,reader};
 };
 const pointing=(event:TouchEvent)=>{
  if(!edge)return;
  if(event.touches.length!==1){edge=undefined;return}
  const p=event.touches[0];if(p.identifier===edge.id)move(edge,p);
 };
 const pointerCancelled=(event:PointerEvent)=>{if(edge&&event.pointerType==='touch')edge.cancelled=true};
 const end=(event:TouchEvent)=>{
  const g=edge;edge=undefined;
  if(!g||(!g.cancelled&&!g.reader)||event.touches.length!==0)return;
  const p=event.changedTouches[0];if(!p||p.identifier!==g.id)return;
  move(g,p);if(horizontal(g,48))go(g);
 };
 const cancelled=(event:TouchEvent)=>{
  if(!edge)return;
  const p=event.changedTouches[0];if(!p||p.identifier!==edge.id){edge=undefined;return}
  move(edge,p);edge.cancelAt=performance.now();
 };
 const fullscreenChanged=()=>{
  if(document.fullscreenElement){
   if(!listeners){
    listeners=new AbortController();
    const passive={capture:true,passive:true,signal:listeners.signal};
    document.addEventListener('touchstart',start,passive);
    document.addEventListener('touchmove',pointing,passive);
    document.addEventListener('touchend',end,passive);
    document.addEventListener('touchcancel',cancelled,passive);
    document.addEventListener('pointercancel',pointerCancelled,passive);
   }
   return;
  }
  listeners?.abort();listeners=undefined;
  const g=edge;edge=undefined;
  // A second quick swipe can be consumed entirely by Android. Only associate the exit with Back
  // if the inward edge touch was actually cancelled just before that exit. Other exits keep the route.
  if(wanted()&&g?.cancelled&&g.cancelAt&&performance.now()-g.cancelAt<400&&horizontal(g,6))go(g);
 };
 document.addEventListener('fullscreenchange',fullscreenChanged);
 document.addEventListener('visibilitychange',reset);
 window.addEventListener('blur',reset);
 if(document.fullscreenElement)fullscreenChanged();
 // The facsimile owns its pointer stream even when the OS briefly reveals the bars. Reserve only
 // that confirmed inward edge motion; its ordinary pan, pinch and page turns remain available.
 return (x:number,y:number)=>!!edge?.reader&&(x-edge.x)*edge.side>8&&(x-edge.x)*edge.side>Math.abs(y-edge.y)*1.6;
}

