import {CROP_GUTTER} from './viewerGeometry'
import {useBackDismiss} from './components'
import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import type React from 'react';
import {tr} from './i18n';
import {project,springFrames} from './spring';

export interface CropNorm {x:number;y:number;w:number;h:number}
export interface CropPinch {phase:'start'|'move'|'end';distance:number;x:number;y:number}
type Handle='nw'|'ne'|'sw'|'se'|'n'|'e'|'s'|'w';

const clamp=(value:number,min:number,max:number)=>Math.min(max,Math.max(min,value));
type Look={transform:string;width:string;height:string;clipPath?:string};
/** Frame and veil drawn with transform and clip-path: dragging the frame never asks the page for a new layout. Its size only changes while an edge is pulled. */
function cropLook(place:{x:number;y:number;w:number;h:number},norm:CropNorm):{frame:Look;dim:Look}{
 const left=place.x+norm.x*place.w,top=place.y+norm.y*place.h,width=norm.w*place.w,height=norm.h*place.h;
 // The veil overlaps the page by a pixel on every side, so its edges never leave a bright hairline of paper uncovered.
 const x=place.x-1,y=place.y-1;
 const l=left-x,t=top-y,r=l+width,b=t+height;
 return {
  frame:{transform:`translate(${left}px,${top}px)`,width:`${width}px`,height:`${height}px`},
  dim:{transform:`translate(${x}px,${y}px)`,width:`${place.w+2}px`,height:`${place.h+2}px`,clipPath:`polygon(evenodd,0 0,100% 0,100% 100%,0 100%,0 0,${l}px ${t}px,${r}px ${t}px,${r}px ${b}px,${l}px ${b}px,${l}px ${t}px)`},
 };
}
/** Only what changed: moving the frame leaves width and height untouched. */
function write(el:HTMLElement|null,look:Look){
 if(!el)return;
 for(const key of ['transform','width','height','clipPath'] as const){const value=look[key];if(value!==undefined&&el.style[key]!==value)el.style[key]=value}
}
/** The rectangle the reader adjusts. The caption is not drawn here; it is added under the file. */
export function CropFrame({imageRef,top,norm,busy,barRef,cite,onChange,onCancel,onDownload,onPinch,onZoomAt,onWheelZoom}:{
 imageRef:React.RefObject<HTMLImageElement|HTMLCanvasElement|null>
 top:number
 norm:CropNorm
 busy:boolean
 barRef:React.RefObject<HTMLDivElement|null>
 cite:string
 onChange:(next:CropNorm)=>void
 onCancel:()=>void
 onDownload:(caption:boolean,link:boolean)=>void
 onPinch?:(gesture:CropPinch)=>void
 onZoomAt?:(x:number,y:number)=>void
 onWheelZoom?:(x:number,y:number,deltaY:number)=>void
}){
 const layer=useRef<HTMLDivElement>(null),frameRef=useRef<HTMLDivElement>(null),dimRef=useRef<HTMLDivElement>(null),liveNorm=useRef(norm),drag=useRef<{handle?:Handle;pointer:number;x:number;y:number;lastX:number;lastY:number;imageLeft:number;imageTop:number;start:CropNorm}|null>(null);
 useBackDismiss(()=>{if(!busy)onCancel()})
 const points=useRef(new Map<number,{x:number;y:number}>()),pinching=useRef(false);
 const pan=useRef<{pointer:number;x:number;y:number;left:number;top:number;samples:{x:number;y:number;t:number}[]}|null>(null);
 const coast=useRef(0);
 const edgePan=useRef(0);
 const placed=useRef(false);
 const [caption,setCaption]=useState(true),[link,setLink]=useState(false);
 const [stepsOpen,setStepsOpen]=useState(false),[side,setSide]=useState<'n'|'e'|'s'|'w'>('n');
 const [announcement,setAnnouncement]=useState('');
 useLayoutEffect(()=>{if(!drag.current)liveNorm.current=norm},[norm]);
 function paint(next:CropNorm){
  const band=layer.current?.getBoundingClientRect(),shown=imageRef.current?.getBoundingClientRect();
  if(!band||!shown||!shown.width||!shown.height)return;
  const look=cropLook({x:shown.left-band.left,y:shown.top-band.top,w:shown.width,h:shown.height},next);
  write(frameRef.current,look.frame);write(dimRef.current,look.dim);
 }
 useLayoutEffect(()=>{
  const img=imageRef.current,view=img?.closest('.viewer-viewport,.pdf-reader-pages');
  if(!img)return;
  const refresh=()=>paint(liveNorm.current);
  const observer=new ResizeObserver(refresh);
  observer.observe(img);
  view?.addEventListener('scroll',refresh,{passive:true});
  window.addEventListener('resize',refresh);
  refresh();
  return()=>{observer.disconnect();view?.removeEventListener('scroll',refresh);window.removeEventListener('resize',refresh)};
 },[imageRef]);
 // The frame is placed from the layer's own box, which only exists after the first paint: draw once more then,
 // also when nothing else in the viewer changes (opening the crop straight from a cita).
 const [,setLaid]=useState(false);useLayoutEffect(()=>setLaid(true),[]);
 const img=imageRef.current,box=layer.current?.getBoundingClientRect(),image=img?.getBoundingClientRect();
 const place=box&&image&&image.width>0&&image.height>0?{
  x:image.left-box.left,y:image.top-box.top,w:image.width,h:image.height,
 }:{x:0,y:0,w:0,h:0};
 const look=cropLook(place,norm);
 function limits(){
  const current=imageRef.current,shown=current?.getBoundingClientRect();
  if(!current||!shown||!shown.width||!shown.height)return {minW:1,minH:1};
  return {
   minW:Math.min(1,Math.max(64/shown.width,32/Math.max(1,(current instanceof HTMLCanvasElement?current.width:current.naturalWidth)))),
   minH:Math.min(1,Math.max(64/shown.height,32/Math.max(1,(current instanceof HTMLCanvasElement?current.height:current.naturalHeight)))),
  };
 }
 /** The frame may sit under the card. The page is what moves it back into the hand. */
 function fit(next:CropNorm,activeHandle=drag.current?.handle):CropNorm{
  const {minW,minH}=limits();
  let {x,y,w,h}=next;
  w=clamp(w,Math.min(minW,1),1);
  h=clamp(h,Math.min(minH,1),1);
  x=clamp(x,0,1-w);
  // At fit size the handles stay away from the system's back-swipe edge. Once
  // enlarged, a selection can span more than one screen and the paper can pan.
  const seen=imageRef.current?.getBoundingClientRect(),band=layer.current?.getBoundingClientRect();
  const zoomed=!!imageRef.current?.closest('.facsimile-stage.zoomed');
  if(seen?.width&&band&&!zoomed){const lo=Math.max(0,(band.left+CROP_GUTTER-seen.left)/seen.width),hi=Math.min(1,(band.right-CROP_GUTTER-seen.left)/seen.width);
   if(hi-lo>=Math.min(minW,1)){if(activeHandle){const l=Math.max(x,lo),r=Math.min(x+w,hi);if(r-l>=Math.min(minW,1)){x=l;w=r-l}}else{w=Math.min(w,hi-lo);x=clamp(x,lo,hi-w)}}}
  // The layer ends where the system bar begins. The edge may sit under the card; it may not sit in that bar.
  const shown=imageRef.current?.getBoundingClientRect(),layerBox=layer.current?.getBoundingClientRect();
  const maxBottom=shown?.height&&layerBox?clamp((layerBox.bottom-shown.top)/shown.height,0,1):1;
  if(!zoomed&&y+h>maxBottom){
   const handle=activeHandle;
   if(handle==='s'||handle==='se'||handle==='sw')h=Math.max(Math.min(minH,1),Math.min(h,maxBottom-y));
   if(y+h>maxBottom)y=Math.max(0,maxBottom-h);
  }
  y=clamp(y,0,1-h);
  return {x,y,w,h};
 }
 function same(a:CropNorm,b:CropNorm){
  return Math.abs(a.x-b.x)<0.001&&Math.abs(a.y-b.y)<0.001&&Math.abs(a.w-b.w)<0.001&&Math.abs(a.h-b.h)<0.001;
 }
 function apply(next:CropNorm,activeHandle?:Handle){
  const fitted=fit(next,activeHandle);
  if(!same(fitted,liveNorm.current)){liveNorm.current=fitted;paint(fitted)}
 }
 /** A tap or key press moves one edge in image coordinates, independently of zoom. */
 function stepEdge(edge:'n'|'e'|'s'|'w',outward:boolean,large=false){
  if(busy)return;
  const d=(outward?1:-1)*(large?.05:.02);
  const next={...norm};
  if(edge==='n'){next.y-=d;next.h+=d}
  if(edge==='s')next.h+=d;
  if(edge==='w'){next.x-=d;next.w+=d}
  if(edge==='e')next.w+=d;
  const fitted=fit(next,edge);
  if(!same(fitted,liveNorm.current)){liveNorm.current=fitted;paint(fitted);onChange(fitted)}
  const name={n:tr('Bordo superior','Borde superior'),e:tr('Bordo dereito','Borde derecho'),s:tr('Bordo inferior','Borde inferior'),w:tr('Bordo esquerdo','Borde izquierdo')}[edge];
  const value=edge==='n'?fitted.y:edge==='e'?fitted.x+fitted.w:edge==='s'?fitted.y+fitted.h:fitted.x;
  setAnnouncement(`${name}: ${Math.round(value*100)} %`);
 }
 function handleKey(e:React.KeyboardEvent<HTMLButtonElement>,handle:Handle){
  const edge=e.key==='ArrowUp'&&handle.includes('n')?'n':e.key==='ArrowDown'&&handle.includes('s')?'s':e.key==='ArrowLeft'&&handle.includes('w')?'w':e.key==='ArrowRight'&&handle.includes('e')?'e':
   e.key==='ArrowDown'&&handle==='n'?'n':e.key==='ArrowUp'&&handle==='s'?'s':e.key==='ArrowRight'&&handle==='w'?'w':e.key==='ArrowLeft'&&handle==='e'?'e':null;
  if(!edge)return;
  e.preventDefault();
  const outward=e.key==='ArrowUp'&&edge==='n'||e.key==='ArrowDown'&&edge==='s'||e.key==='ArrowLeft'&&edge==='w'||e.key==='ArrowRight'&&edge==='e';
  stepEdge(edge,outward,e.shiftKey);
 }
 /** The card floats on top. The page scrolls behind it, the same way it scrolls while reading. */
 useLayoutEffect(()=>{
  const bar=barRef.current,viewer=bar?.closest('.native-viewer') as HTMLElement|null;
  if(!bar||!viewer)return;
  const apply=()=>{
   const gap=viewer.getBoundingClientRect().bottom-bar.getBoundingClientRect().top+8;
   viewer.style.setProperty('--crop-clearance',`${Math.max(0,Math.round(gap))}px`);
  };
  apply();
  const observer=new ResizeObserver(apply);
  observer.observe(bar);
  return()=>{observer.disconnect();viewer.style.removeProperty('--crop-clearance')};
 },[barRef,caption]);
 /** Once, so the frame opens in the clear. After that the card never pulls it back. */
 useLayoutEffect(()=>{
  if(placed.current||drag.current)return;
  const shown=imageRef.current?.getBoundingClientRect(),bar=barRef.current?.getBoundingClientRect(),layerBox=layer.current?.getBoundingClientRect();
  if(!shown?.width||!shown.height||!bar||!layerBox)return;
  const openTop=Math.max(shown.top,layerBox.top+8),openBottom=Math.min(shown.bottom,bar.top-20);
  if(openBottom-openTop<64){placed.current=true;return}
  const topEdge=shown.top+norm.y*shown.height,bottomEdge=topEdge+norm.h*shown.height;
  placed.current=true;
  if(topEdge>=openTop-1&&bottomEdge<=openBottom+1){const sideways=fit(norm);if(!same(sideways,norm))onChange(sideways);return}
  const y=clamp((openTop-shown.top)/shown.height,0,1);
  const h=clamp((openBottom-openTop)/shown.height,0.05,1-y);
  onChange(fit({...norm,y,h}));
 });
 function move(e:Pick<React.PointerEvent,'pointerId'|'clientX'|'clientY'>){
  const gesture=drag.current,shown=imageRef.current?.getBoundingClientRect();
  if(!gesture||gesture.pointer!==e.pointerId||!shown?.width||!shown.height)return;
  gesture.lastX=e.clientX;gesture.lastY=e.clientY;
  const dx=(e.clientX-gesture.x+gesture.imageLeft-shown.left)/shown.width;
  const dy=(e.clientY-gesture.y+gesture.imageTop-shown.top)/shown.height;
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
  if(!edgePan.current)edgePan.current=requestAnimationFrame(panAtEdge);
 }
 function stopEdgePan(){cancelAnimationFrame(edgePan.current);edgePan.current=0}
 function panAtEdge(){
  edgePan.current=0;
  const g=drag.current,view=page(),bounds=layer.current?.getBoundingClientRect();
  if(!g?.handle||!view||!bounds)return;
  const h=g.handle,margin=40,left=bounds.left+CROP_GUTTER,right=bounds.right-CROP_GUTTER;
  const bottom=Math.min(bounds.bottom,barRef.current?.getBoundingClientRect().top??bounds.bottom)-8;
  const top=bounds.top+8;
  const vx=h.includes('e')&&g.lastX-g.x>6?Math.max(0,g.lastX-(right-margin))*.22:h.includes('w')&&g.lastX-g.x< -6?-Math.max(0,left+margin-g.lastX)*.22:0;
  const vy=h.includes('s')&&g.lastY-g.y>6?Math.max(0,g.lastY-(bottom-margin))*.22:h.includes('n')&&g.lastY-g.y< -6?-Math.max(0,top+margin-g.lastY)*.22:0;
  const beforeX=view.scrollLeft,beforeY=view.scrollTop;
  view.scrollLeft+=clamp(vx,-12,12);view.scrollTop+=clamp(vy,-12,12);
  if(view.scrollLeft!==beforeX||view.scrollTop!==beforeY){
   move({pointerId:g.pointer,clientX:g.lastX,clientY:g.lastY});
  }
 }
 function page(){return layer.current?.closest('.native-viewer')?.querySelector<HTMLElement>('.viewer-viewport')??null}
 function stopCoast(){cancelAnimationFrame(coast.current);coast.current=0}
 useEffect(()=>()=>{cancelAnimationFrame(coast.current);cancelAnimationFrame(edgePan.current)},[]);
 /** One finger on the paper. The page is the finger; the card does not get a say. */
 function startPan(e:React.PointerEvent){
  const view=page();if(!view)return;
  stopCoast();
  layer.current?.setPointerCapture(e.pointerId);
  pan.current={pointer:e.pointerId,x:e.clientX,y:e.clientY,left:view.scrollLeft,top:view.scrollTop,samples:[{x:e.clientX,y:e.clientY,t:performance.now()}]};
 }
 function movePan(e:React.PointerEvent){
  const gesture=pan.current,view=page();
  if(!gesture||gesture.pointer!==e.pointerId||!view)return;
  const now=performance.now();
  gesture.samples=[...gesture.samples.filter(sample=>now-sample.t<100),{x:e.clientX,y:e.clientY,t:now}];
  view.scrollLeft=gesture.left-(e.clientX-gesture.x);
  view.scrollTop=gesture.top-(e.clientY-gesture.y);
 }
 function endPan(e:React.PointerEvent,cancelled:boolean){
  const gesture=pan.current;if(!gesture||gesture.pointer!==e.pointerId)return;
  pan.current=null;
  const view=page();if(!view||cancelled)return;
  if(Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)<6)return;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const now=performance.now(),recent=gesture.samples.filter(sample=>now-sample.t<100);
  const a=recent[0],b=recent[recent.length-1];
  if(!a||!b||b.t<=a.t)return;
  const vx=(b.x-a.x)/(b.t-a.t),vy=(b.y-a.y)/(b.t-a.t);
  const maxLeft=Math.max(0,view.scrollWidth-view.clientWidth),maxTop=Math.max(0,view.scrollHeight-view.clientHeight);
  const toLeft=clamp(view.scrollLeft+project(-vx),0,maxLeft),toTop=clamp(view.scrollTop+project(-vy),0,maxTop);
  if(Math.abs(toLeft-view.scrollLeft)<1&&Math.abs(toTop-view.scrollTop)<1)return;
  const alongX=springFrames(view.scrollLeft,toLeft,-vx,{damping:1,response:.3});
  const alongY=springFrames(view.scrollTop,toTop,-vy,{damping:1,response:.3});
  const frames=Math.max(alongX.values.length,alongY.values.length),duration=Math.max(alongX.duration,alongY.duration);
  const started=performance.now();
  const step=(time:number)=>{
   const at=duration<=0?1:Math.min(1,(time-started)/duration),index=Math.min(frames-1,Math.round(at*(frames-1)));
   view.scrollLeft=alongX.values[Math.min(index,alongX.values.length-1)];
   view.scrollTop=alongY.values[Math.min(index,alongY.values.length-1)];
   coast.current=at<1?requestAnimationFrame(step):0;
  };
  coast.current=requestAnimationFrame(step);
 }
 function onFrame(target:EventTarget|null){return target instanceof Element&&!!target.closest('.crop-frame,.crop-handle')}
 function fingers(){
  const all=[...points.current.values()];
  if(all.length<2)return;
  const [a,b]=all;
  return {distance:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),x:(a.x+b.x)/2,y:(a.y+b.y)/2};
 }
 function watch(e:React.PointerEvent){
  if(e.type==='pointerdown'){
   points.current.set(e.pointerId,{x:e.clientX,y:e.clientY});
   if(points.current.size===2){
    drag.current=null;stopEdgePan();pan.current=null;stopCoast();pinching.current=true;
    const host=layer.current;if(host)for(const id of points.current.keys())host.setPointerCapture(id);
    const pair=fingers();if(pair)onPinch?.({phase:'start',...pair});
   }else if(!busy&&!onFrame(e.target)){
    startPan(e);
   }
   return;
  }
  if(e.type==='pointermove'&&points.current.has(e.pointerId)){
   points.current.set(e.pointerId,{x:e.clientX,y:e.clientY});
   if(pinching.current){const pair=fingers();if(pair)onPinch?.({phase:'move',...pair});return}
   if(drag.current?.pointer===e.pointerId)move(e);
   else if(pan.current?.pointer===e.pointerId)movePan(e);
   return;
  }
  if(e.type==='pointerup'||e.type==='pointercancel'){
   const was=pinching.current,cancelled=e.type==='pointercancel';
   points.current.delete(e.pointerId);
   if(was&&points.current.size<2){
    pinching.current=false;onPinch?.({phase:'end',distance:0,x:e.clientX,y:e.clientY});
    const left=[...points.current][0],view=page();
    if(left&&view&&!onFrame(e.target))pan.current={pointer:left[0],x:left[1].x,y:left[1].y,left:view.scrollLeft,top:view.scrollTop,samples:[{x:left[1].x,y:left[1].y,t:performance.now()}]};
   }
   if(drag.current?.pointer===e.pointerId){onChange(liveNorm.current);drag.current=null;stopEdgePan()}
   endPan(e,cancelled);
  }
 }
 function begin(e:React.PointerEvent,handle?:Handle){
  if(busy||drag.current||points.current.size>=2)return;
  e.stopPropagation();e.preventDefault();
  stopCoast();pan.current=null;
  e.currentTarget.setPointerCapture(e.pointerId);
  const shown=imageRef.current?.getBoundingClientRect();
  liveNorm.current=norm;
  drag.current={handle,pointer:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,imageLeft:shown?.left??0,imageTop:shown?.top??0,start:norm};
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
 const shortcuts:Record<Handle,string>={n:'ArrowUp ArrowDown',e:'ArrowLeft ArrowRight',s:'ArrowUp ArrowDown',w:'ArrowLeft ArrowRight',nw:'ArrowUp ArrowLeft',ne:'ArrowUp ArrowRight',sw:'ArrowDown ArrowLeft',se:'ArrowDown ArrowRight'};
 return <>
  <div className="crop-layer" ref={layer} style={{top}} onPointerDownCapture={watch} onPointerMoveCapture={watch} onPointerUpCapture={watch} onPointerCancelCapture={watch} onDoubleClick={e=>{if(busy||(e.target as HTMLElement).closest('.crop-frame'))return;onZoomAt?.(e.clientX,e.clientY)}} onWheel={e=>{const view=page();if(e.ctrlKey){e.preventDefault();onWheelZoom?.(e.clientX,e.clientY,e.deltaY);return}if(!view)return;e.preventDefault();stopCoast();view.scrollLeft+=e.deltaX;view.scrollTop+=e.deltaY}}>
   {place.w>0&&<>
    <div className="crop-dim" ref={dimRef} style={look.dim}/>
    <div className="crop-frame" ref={frameRef} role="group" aria-label={tr('Fragmento a recortar. Un dedo move o recadro; as asas axustan; dous dedos achegan e moven a páxina.','Fragmento a recortar. Un dedo mueve el recuadro; las asas ajustan; dos dedos acercan y mueven la página.')} style={look.frame} onPointerDown={e=>begin(e)}>
     {[...edges,...corners].map(handle=><button key={handle.id} type="button" className={'crop-handle '+handle.id} aria-label={handle.label} aria-keyshortcuts={shortcuts[handle.id]} onKeyDown={e=>handleKey(e,handle.id)} onPointerDown={e=>begin(e,handle.id)}/>)}
    </div>
   </>}
  </div>
  <div className="crop-bar" ref={barRef}>
   <label className="crop-ref"><span>{tr('Incluír referencia','Incluir referencia')}</span><input type="checkbox" className="m3-switch" role="switch" checked={caption} disabled={busy} onChange={e=>setCaption(e.target.checked)}/></label>
    {caption&&<label className="crop-ref"><span>{tr('Engadir ligazón','Añadir enlace')}</span><input type="checkbox" className="m3-switch" role="switch" checked={link} disabled={busy} onChange={e=>setLink(e.target.checked)}/></label>}
   {caption&&cite&&<p className="crop-cite">{cite}</p>}
   <button type="button" className="crop-steps-toggle text-button" aria-expanded={stepsOpen} aria-controls="crop-steps" disabled={busy} onClick={()=>setStepsOpen(open=>!open)}>{tr('Axustar bordos','Ajustar bordes')}</button>
   <div className="crop-steps" id="crop-steps" hidden={!stepsOpen} role="group" aria-label={tr('Axuste dos bordos do recorte','Ajuste de los bordes del recorte')}>
    <select value={side} aria-label={tr('Bordo que queres axustar','Borde que quieres ajustar')} disabled={busy} onChange={e=>setSide(e.target.value as typeof side)}>
     {edges.map(edge=><option key={edge.id} value={edge.id}>{edge.label}</option>)}
    </select>
    <button type="button" disabled={busy} aria-label={tr('Reducir polo bordo escollido','Reducir por el borde elegido')} onClick={()=>stepEdge(side,false)}>−</button>
    <button type="button" disabled={busy} aria-label={tr('Ampliar polo bordo escollido','Ampliar por el borde elegido')} onClick={()=>stepEdge(side,true)}>+</button>
   </div>
   <span className="sr-only" role="status" aria-live="polite">{announcement}</span>
   <button type="button" className="text-button" onClick={onCancel}>{tr('Cancelar','Cancelar')}</button>
   <button type="button" className="m3-filled-button inline" disabled={busy} aria-busy={busy} onClick={()=>onDownload(caption,caption&&link)}>{tr('Recortar','Recortar')}</button>
  </div>
 </>;
}
