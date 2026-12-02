import {useLayoutEffect,useRef,useState} from 'react';
import type React from 'react';
import {tr} from './i18n';

export interface CropNorm {x:number;y:number;w:number;h:number}
export interface CropPinch {phase:'start'|'move'|'end';distance:number;x:number;y:number}
type Handle='nw'|'ne'|'sw'|'se'|'n'|'e'|'s'|'w';

const clamp=(value:number,min:number,max:number)=>Math.min(max,Math.max(min,value));
/** Clear of the system back gesture. The rectangle never sits in that strip. */
const EDGE=24;

/** The rectangle the reader adjusts. The caption is not drawn here; it is added under the file. */
export function CropFrame({imageRef,top,norm,busy,barRef,onChange,onCancel,onDownload,onPinch,onZoomAt,onWheelZoom}:{
 imageRef:React.RefObject<HTMLImageElement|null>
 top:number
 norm:CropNorm
 busy:boolean
 barRef:React.RefObject<HTMLDivElement|null>
 onChange:(next:CropNorm)=>void
 onCancel:()=>void
 onDownload:(caption:boolean)=>void
 onPinch?:(gesture:CropPinch)=>void
 onZoomAt?:(x:number,y:number)=>void
 onWheelZoom?:(x:number,y:number,deltaY:number)=>void
}){
 const layer=useRef<HTMLDivElement>(null),drag=useRef<{handle?:Handle;pointer:number;x:number;y:number;start:CropNorm}|null>(null);
 const points=useRef(new Map<number,{x:number;y:number}>()),pinching=useRef(false);
 const pan=useRef<{x:number;y:number;left:number;top:number}|null>(null);
 const anchor=useRef<{left:number;top:number;width:number;height:number}|null>(null);
 const [caption,setCaption]=useState(true);
 const [,setTick]=useState(0);
 useLayoutEffect(()=>{
  const img=imageRef.current,view=img?.closest('.viewer-viewport');
  if(!img)return;
  const bump=()=>setTick(n=>n+1);
  const observer=new ResizeObserver(bump);
  observer.observe(img);
  view?.addEventListener('scroll',bump,{passive:true});
  window.addEventListener('resize',bump);
  return()=>{observer.disconnect();view?.removeEventListener('scroll',bump);window.removeEventListener('resize',bump)};
 },[imageRef]);
 const img=imageRef.current,box=layer.current?.getBoundingClientRect(),image=img?.getBoundingClientRect();
 const place=box&&image&&image.width>0&&image.height>0?{
  x:image.left-box.left,y:image.top-box.top,w:image.width,h:image.height,
 }:{x:0,y:0,w:0,h:0};
 const frame={x:place.x+norm.x*place.w,y:place.y+norm.y*place.h,w:norm.w*place.w,h:norm.h*place.h};
 function limits(){
  const current=imageRef.current,shown=current?.getBoundingClientRect();
  if(!current||!shown||!shown.width||!shown.height)return {minW:1,minH:1};
  return {
   minW:Math.min(1,Math.max(64/shown.width,32/Math.max(1,current.naturalWidth))),
   minH:Math.min(1,Math.max(64/shown.height,32/Math.max(1,current.naturalHeight))),
  };
 }
 /** Where a handle can be grabbed: below the header, above the bar, clear of the back gesture. */
 function reach(){
  const shown=imageRef.current?.getBoundingClientRect(),bar=barRef.current?.getBoundingClientRect();
  const view=imageRef.current?.closest('.viewer-viewport')?.getBoundingClientRect();
  const layerBox=layer.current?.getBoundingClientRect();
  if(!shown?.width||!shown?.height||!view)return null;
  const top=Math.max(shown.top,(layerBox?.top??view.top)+8);
  const bottom=Math.min(shown.bottom,(bar?.top??view.bottom)-8);
  const left=Math.max(shown.left,view.left+EDGE),right=Math.min(shown.right,view.right-EDGE);
  if(right-left<16||bottom-top<16)return null;
  return {left,top,right,bottom};
 }
 function room(){
  const shown=imageRef.current?.getBoundingClientRect(),area=reach();
  if(!shown?.width||!shown?.height||!area)return {x0:0,x1:1,y0:0,y1:1};
  return {
   x0:clamp((area.left-shown.left)/shown.width,0,1),
   x1:clamp((area.right-shown.left)/shown.width,0,1),
   y0:clamp((area.top-shown.top)/shown.height,0,1),
   y1:clamp((area.bottom-shown.top)/shown.height,0,1),
  };
 }
 function fit(next:CropNorm):CropNorm{
  const {minW,minH}=limits();
  const box=room();
  let {x,y,w,h}=next;
  const spanW=box.x1-box.x0,spanH=box.y1-box.y0;
  const left=spanW>=minW?box.x0:0,right=spanW>=minW?box.x1:1;
  const topEdge=spanH>=minH?box.y0:0,bottomEdge=spanH>=minH?box.y1:1;
  w=clamp(w,Math.min(minW,right-left),Math.max(minW,right-left));
  h=clamp(h,Math.min(minH,bottomEdge-topEdge),Math.max(minH,bottomEdge-topEdge));
  x=clamp(x,left,Math.max(left,right-w));
  y=clamp(y,topEdge,Math.max(topEdge,bottomEdge-h));
  return {x,y,w,h};
 }
 function same(a:CropNorm,b:CropNorm){
  return Math.abs(a.x-b.x)<0.001&&Math.abs(a.y-b.y)<0.001&&Math.abs(a.w-b.w)<0.001&&Math.abs(a.h-b.h)<0.001;
 }
 function screenOf(next:CropNorm,shown:DOMRect){
  return {left:shown.left+next.x*shown.width,top:shown.top+next.y*shown.height,width:next.w*shown.width,height:next.h*shown.height};
 }
 /** Keeps the frame on the screen. Zoom and pan move the page underneath; they do not carry the handles away. */
 function park(box:{left:number;top:number;width:number;height:number}){
  const area=reach();
  if(!area)return box;
  let {left,top,width,height}=box;
  const maxW=area.right-area.left,maxH=area.bottom-area.top;
  if(width>maxW){left=area.left;width=maxW}
  if(height>maxH){top=area.top;height=maxH}
  if(left<area.left)left=area.left;
  if(top<area.top)top=area.top;
  if(left+width>area.right)left=Math.max(area.left,area.right-width);
  if(top+height>area.bottom)top=Math.max(area.top,area.bottom-height);
  return {left,top,width,height};
 }
 function apply(next:CropNorm){
  const fitted=fit(next);
  const shown=imageRef.current?.getBoundingClientRect();
  if(shown?.width)anchor.current=screenOf(fitted,shown);
  if(!same(fitted,norm))onChange(fitted);
 }
 useLayoutEffect(()=>{
  const shown=imageRef.current?.getBoundingClientRect();
  if(!shown?.width||drag.current)return;
  if(!anchor.current)anchor.current=screenOf(norm,shown);
  const parked=park(anchor.current);
  const next=fit({x:(parked.left-shown.left)/shown.width,y:(parked.top-shown.top)/shown.height,w:parked.width/shown.width,h:parked.height/shown.height});
  anchor.current=screenOf(next,shown);
  if(!same(next,norm))onChange(next);
 });
 function move(e:React.PointerEvent){
  const gesture=drag.current,shown=imageRef.current?.getBoundingClientRect();
  if(!gesture||gesture.pointer!==e.pointerId||!shown?.width||!shown.height)return;
  const dx=(e.clientX-gesture.x)/shown.width,dy=(e.clientY-gesture.y)/shown.height;
  const {minW,minH}=limits();
  const start=gesture.start;
  if(!gesture.handle){
   apply({x:clamp(start.x+dx,0,1-start.w),y:clamp(start.y+dy,0,1-start.h),w:start.w,h:start.h});
   return;
  }
  const right=start.x+start.w,bottom=start.y+start.h;
  const handle=gesture.handle;
  if(handle==='n'){
   const y=clamp(start.y+dy,0,bottom-minH);
   apply({x:start.x,y,w:start.w,h:bottom-y});
  }else if(handle==='s'){
   const edge=clamp(bottom+dy,start.y+minH,1);
   apply({x:start.x,y:start.y,w:start.w,h:edge-start.y});
  }else if(handle==='w'){
   const x=clamp(start.x+dx,0,right-minW);
   apply({x,y:start.y,w:right-x,h:start.h});
  }else if(handle==='e'){
   const edge=clamp(right+dx,start.x+minW,1);
   apply({x:start.x,y:start.y,w:edge-start.x,h:start.h});
  }else if(handle==='nw'){
   const x=clamp(start.x+dx,0,right-minW),y=clamp(start.y+dy,0,bottom-minH);
   apply({x,y,w:right-x,h:bottom-y});
  }else if(handle==='ne'){
   const y=clamp(start.y+dy,0,bottom-minH),edge=clamp(right+dx,start.x+minW,1);
   apply({x:start.x,y,w:edge-start.x,h:bottom-y});
  }else if(handle==='sw'){
   const x=clamp(start.x+dx,0,right-minW),edge=clamp(bottom+dy,start.y+minH,1);
   apply({x,y:start.y,w:right-x,h:edge-start.y});
  }else{
   const edgeX=clamp(right+dx,start.x+minW,1),edgeY=clamp(bottom+dy,start.y+minH,1);
   apply({x:start.x,y:start.y,w:edgeX-start.x,h:edgeY-start.y});
  }
 }
 function end(e:React.PointerEvent){if(drag.current?.pointer===e.pointerId)drag.current=null}
 function fingers(){
  const all=[...points.current.values()];
  if(all.length<2)return;
  const [a,b]=all;
  return {distance:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),x:(a.x+b.x)/2,y:(a.y+b.y)/2};
 }
 function watch(e:React.PointerEvent){
  const view=()=>imageRef.current?.closest('.viewer-viewport') as HTMLElement|null;
  if(e.type==='pointerdown'){
   points.current.set(e.pointerId,{x:e.clientX,y:e.clientY});
   if(points.current.size===2){
    drag.current=null;pan.current=null;pinching.current=true;
    const host=layer.current;if(host)for(const id of points.current.keys())host.setPointerCapture(id);
    const pair=fingers();if(pair)onPinch?.({phase:'start',...pair});
   }else{
    const host=view();
    if(host)pan.current={x:e.clientX,y:e.clientY,left:host.scrollLeft,top:host.scrollTop};
   }
   return;
  }
  if(e.type==='pointermove'&&points.current.has(e.pointerId)){
   points.current.set(e.pointerId,{x:e.clientX,y:e.clientY});
   if(pinching.current){const pair=fingers();if(pair)onPinch?.({phase:'move',...pair});return}
   if(drag.current||!pan.current)return;
   const host=view();
   if(!host||host.scrollWidth<=host.clientWidth+1&&host.scrollHeight<=host.clientHeight+1)return;
   host.scrollLeft=pan.current.left-(e.clientX-pan.current.x);
   host.scrollTop=pan.current.top-(e.clientY-pan.current.y);
   return;
  }
  if(e.type==='pointerup'||e.type==='pointercancel'){
   const was=pinching.current;
   points.current.delete(e.pointerId);
   if(was&&points.current.size<2){pinching.current=false;onPinch?.({phase:'end',distance:0,x:e.clientX,y:e.clientY});}
   if(!points.current.size)pan.current=null;
   if(drag.current?.pointer===e.pointerId)drag.current=null;
  }
 }
 function begin(e:React.PointerEvent,handle?:Handle){
  if(busy||drag.current||points.current.size>=2)return;
  e.stopPropagation();e.preventDefault();
  e.currentTarget.setPointerCapture(e.pointerId);
  drag.current={handle,pointer:e.pointerId,x:e.clientX,y:e.clientY,start:norm};
 }
 const edges:{id:Handle;label:string}[]=[
  {id:'n',label:tr('Bordo superior','Borde superior')},
  {id:'e',label:tr('Bordo dereito','Borde derecho')},
  {id:'s',label:tr('Bordo inferior','Borde inferior')},
  {id:'w',label:tr('Bordo esquerdo','Borde izquierdo')},
 ];
 const corners:{id:Handle;label:string}[]=[
  {id:'nw',label:tr('Esquina superior esquerda','Esquina superior izquierda')},
  {id:'ne',label:tr('Esquina superior dereita','Esquina superior derecha')},
  {id:'sw',label:tr('Esquina inferior esquerda','Esquina inferior izquierda')},
  {id:'se',label:tr('Esquina inferior dereita','Esquina inferior derecha')},
 ];
 return <>
  <div className="crop-layer" ref={layer} style={{top}} onPointerDownCapture={watch} onPointerMoveCapture={watch} onPointerUpCapture={watch} onPointerCancelCapture={watch} onDoubleClick={e=>{if(busy||(e.target as HTMLElement).closest('.crop-frame'))return;onZoomAt?.(e.clientX,e.clientY)}} onWheel={e=>{if(!e.ctrlKey)return;e.preventDefault();onWheelZoom?.(e.clientX,e.clientY,e.deltaY)}}>
   {place.w>0&&<>
    <div className="crop-dim" style={{left:place.x,top:place.y,width:place.w,height:Math.max(0,frame.y-place.y)}}/>
    <div className="crop-dim" style={{left:place.x,top:frame.y+frame.h,width:place.w,height:Math.max(0,place.y+place.h-(frame.y+frame.h))}}/>
    <div className="crop-dim" style={{left:place.x,top:frame.y,width:Math.max(0,frame.x-place.x),height:frame.h}}/>
    <div className="crop-dim" style={{left:frame.x+frame.w,top:frame.y,width:Math.max(0,place.x+place.w-(frame.x+frame.w)),height:frame.h}}/>
    <div className="crop-frame" role="group" aria-label={tr('Fragmento a recortar. Pellizca para achegar.','Fragmento a recortar. Pellizca para acercar.')} style={{left:frame.x,top:frame.y,width:frame.w,height:frame.h}} onPointerDown={e=>begin(e)} onPointerMove={move} onPointerUp={end} onPointerCancel={end}>
     {[...edges,...corners].map(handle=><button key={handle.id} type="button" className={'crop-handle '+handle.id} aria-label={handle.label} onPointerDown={e=>begin(e,handle.id)} onPointerMove={move} onPointerUp={end} onPointerCancel={end}/>)}
    </div>
   </>}
  </div>
  <div className="crop-bar" ref={barRef}>
   <div className="crop-ref" role="group" aria-label={tr('Referencia no ficheiro','Referencia en el archivo')}>
    <button type="button" aria-pressed={caption} disabled={busy} onClick={()=>setCaption(true)}>{tr('Con referencia','Con referencia')}</button>
    <button type="button" aria-pressed={!caption} disabled={busy} onClick={()=>setCaption(false)}>{tr('Sen referencia','Sin referencia')}</button>
   </div>
   <button type="button" className="text-button" onClick={onCancel}>{tr('Cancelar','Cancelar')}</button>
   <button type="button" className="m3-filled-button" disabled={busy} aria-busy={busy} onClick={()=>onDownload(caption)}>{tr('Recortar e descargar','Recortar y descargar')}</button>
  </div>
 </>;
}
