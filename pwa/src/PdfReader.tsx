import Passages from './Passages'
import type {Hit,Passage} from './types'
import {useEffect,useRef,useState} from 'react';
import {getDocument,GlobalWorkerOptions,version,type PDFDocumentLoadingTask,type PDFDocumentProxy,type RenderTask} from 'pdfjs-dist/legacy/build/pdf.mjs';
import {BASE} from './api';
import {MaterialIcon,whenSettled} from './components';
import {AlertDialog} from './FolderSheet';
import {tr} from './i18n';

const assetRoot=()=>new URL(`./assets/pdf-${version}/`,document.baseURI).href;
const galleryUrl=(id:string)=>`${BASE}/es/catalogo_imagenes/imagen_id.do?idImagen=${id}`;
function workerSettings(){
 const root=assetRoot();GlobalWorkerOptions.workerSrc=root+'pdf.worker.min.mjs';
 return {cMapUrl:root+'cmaps/',standardFontDataUrl:root+'standard_fonts/',wasmUrl:root+'wasm/',useWorkerFetch:true,enableXfa:false};
}
/** Exporting a saved PDF page uses the same renderer, only on explicit request. */
export async function renderPdfJpeg(bytes:Uint8Array,page:number):Promise<Uint8Array>{
 const task=getDocument({...workerSettings(),data:bytes});
 task.onPassword=()=>{void task.destroy().catch(()=>{})};
 try{
  const pdf=await task.promise,sheet=await pdf.getPage(page),base=sheet.getViewport({scale:1});
  const scale=Math.min(2,4096/base.width,4096/base.height,Math.sqrt(6_000_000/(base.width*base.height)));
  const frame=sheet.getViewport({scale}),surface=document.createElement('canvas');
  surface.width=Math.max(1,Math.floor(frame.width));surface.height=Math.max(1,Math.floor(frame.height));
  await sheet.render({canvas:surface,viewport:frame,background:'#fff'}).promise;
  const blob=await new Promise<Blob>((resolve,reject)=>surface.toBlob(value=>value?resolve(value):reject(Error(tr('Non se puido converter a JPEG.','No se pudo convertir a JPEG.'))),'image/jpeg',.95));
  return new Uint8Array(await blob.arrayBuffer());
 }finally{await task.destroy().catch(()=>{})}
}


/** A PDF uses its own page numbers. They are never recorded as facsimile image IDs. */
export type PdfText={page:number;text?:string;failed?:boolean};
export default function PdfReader({tools,fit,crop,onReady,onPassagesReady,marked,auto,editing,onEdit,path,imageId,page:requested,onPageChange,turnBlocked,textOpen,textRetry,onText,saved,onNote}: {tools:React.ReactNode;fit:number;crop:(z:Passage)=>void;onReady:(v:boolean)=>void;onPassagesReady?:(ready:boolean)=>void;marked?:Hit;auto:boolean;editing:boolean;onEdit:(v:boolean)=>void;path:string;imageId?:string;page:number;onPageChange:(page:number)=>void;turnBlocked:boolean;textOpen:boolean;textRetry:number;onText:(result:PdfText|undefined)=>void;saved?:boolean;onNote?:()=>void}){
 const canvas=useRef<HTMLCanvasElement>(null), viewport=useRef<HTMLDivElement>(null);
 const [pdf,setPdf]=useState<PDFDocumentProxy>(),[zoom,setZoom]=useState(1),[width,setWidth]=useState(0);
 useEffect(()=>{if(fit)setZoom(1)},[fit])
 const [goTo,setGoTo]=useState(false),[goText,setGoText]=useState('');
 const jumpAfterClose=useRef<number|undefined>(undefined);
 const [failed,setFailed]=useState(false),[drawing,setDrawing]=useState(true),[attempt,setAttempt]=useState(0);
 useEffect(()=>{onReady(!drawing&&!failed);return()=>onReady(false)},[drawing,failed,onReady])
 const target=useRef<Passage|undefined>(undefined)
 function focus(p?:Passage){
  target.current=p
  const next=p?Math.min(1.9,p.w ? .82/p.w : 1.65):1
  if(next===zoom)place()
  else setZoom(next)
  if(!p)viewport.current?.scrollTo(0,0)
 }
 function place(){
  const p=target.current,el=canvas.current,area=viewport.current
  if(!p||!el||!area)return
  target.current=undefined
  area.scrollTo((p.x+p.w/2)*el.offsetWidth-area.clientWidth/2+12,p.y*el.offsetHeight-area.clientHeight*.23+12)
 }
 const canRead=!!imageId&&/^\d{1,12}$/.test(imageId);
 const url=canRead?galleryUrl(imageId):`${BASE}/es/catalogo_imagenes/grupo.do?path=${encodeURIComponent(path)}`;
 const page=pdf?Math.min(requested,pdf.numPages):requested;
 const pageLabel=tr(`Páxina ${page} de ${pdf?.numPages??'…'}`,`Página ${page} de ${pdf?.numPages??'…'}`);
 const wanted=Number(goText),goValid=!!pdf&&/^\d+$/.test(goText)&&wanted>=1&&wanted<=pdf.numPages;
 useEffect(()=>{if(pdf&&page!==requested)onPageChange(page)},[pdf,page,requested,onPageChange]);

 useEffect(()=>{
  const area=viewport.current;
  if(!area)return;
  const measure=()=>setWidth(Math.min(760,Math.max(1,area.clientWidth-24)));
  measure();
  const observer=new ResizeObserver(measure);observer.observe(area);
  return()=>observer.disconnect();
 },[]);

 useEffect(()=>{
  if(!canRead){setFailed(true);return}
  const controller=new AbortController();let task:PDFDocumentLoadingTask|undefined;
  const settings=workerSettings();
  const open=async()=>{
   const load=(source:{url:string}|{data:ArrayBuffer})=>{
    controller.signal.throwIfAborted();
    task=getDocument({...settings,...source});
    task.onPassword=()=>{void task?.destroy().catch(()=>{})};
    return task.promise;
   };
   let document:PDFDocumentProxy;
   try{document=await load({url})}
   catch{
    const source=task;task=undefined;
    await source?.destroy().catch(()=>{});
    controller.signal.throwIfAborted();
    const response=await fetch('/api/pdf?imageId='+encodeURIComponent(imageId),{signal:controller.signal});
    if(!response.ok)throw Error('PDF unavailable');
    document=await load({data:await response.arrayBuffer()});
   }
   if(!controller.signal.aborted)setPdf(document);
  };
  void open().catch(()=>{if(!controller.signal.aborted)setFailed(true)});
  return()=>{controller.abort();void task?.destroy().catch(()=>{})};
 },[attempt,canRead,imageId,url]);

 useEffect(()=>{
  if(!pdf||!width)return;
  let active=true,render:RenderTask|undefined;
  const draw=async()=>{
   const sheet=await pdf.getPage(page),surface=canvas.current;
   if(!active||!surface)return;
   const frame=sheet.getViewport({scale:width*zoom/sheet.getViewport({scale:1}).width});
   const ratio=Math.min(window.devicePixelRatio||1,4096/frame.width,4096/frame.height,Math.sqrt(6_000_000/(frame.width*frame.height)));
   surface.width=Math.max(1,Math.floor(frame.width*ratio));surface.height=Math.max(1,Math.floor(frame.height*ratio));
   surface.style.width=frame.width+'px';surface.style.height=frame.height+'px';
   render=sheet.render({canvas:surface,viewport:frame,transform:[ratio,0,0,ratio,0,0],background:'#fff'});
   await render.promise;
   if(active){setDrawing(false);place()}
  };
  void draw().catch(()=>{if(active)setFailed(true)});
  return()=>{active=false;render?.cancel()};
 },[pdf,page,width,zoom]);

 function turn(next:number){
  if(turnBlocked||!pdf||next<1||next>pdf.numPages||next===page)return;
  viewport.current?.scrollTo(0,0);setDrawing(true);onPageChange(next);
 }
 useEffect(()=>{
  if(!textOpen)return;
  if(failed){onText({page,failed:true});return}
  if(!pdf)return;
  let active=true;onText(undefined);
  void pdf.getPage(page).then(sheet=>sheet.getTextContent()).then(content=>{
   if(!active)return;
   const text=content.items.map(item=>'str' in item?item.str+(item.hasEOL?'\n':' '):'').join('').trim();
   onText({page,text});
  }).catch(()=>{if(active)onText({page,failed:true})});
  return()=>{active=false};
 },[pdf,page,textOpen,textRetry,failed,onText]);
 useEffect(()=>{
  if(goTo||jumpAfterClose.current===undefined)return;
  const next=jumpAfterClose.current;jumpAfterClose.current=undefined;
  const timer=window.setTimeout(()=>whenSettled(()=>turn(next)),0);
  return()=>clearTimeout(timer);
 },[goTo]);
 function retry(){setFailed(false);setDrawing(true);setPdf(undefined);setAttempt(n=>n+1)}
 return <section className="pdf-reader" aria-label={'Documento PDF'}>
  <div ref={viewport} className="pdf-reader-pages" aria-busy={!failed&&drawing}>
   <div className="pdf-paper"><canvas ref={canvas} hidden={failed||drawing} role="img" aria-label={pageLabel}/></div>
   {failed?<div className="pdf-reader-notice pdf-error" role="alert">
    <p>{tr('Non se puido abrir o PDF aquí.','No se pudo abrir el PDF aquí.')}</p>
    {saved&&<p className="muted">{onNote?tr('A túa nota segue gardada. Podes ver a páxina cando volva a rede.','Tu nota sigue guardada. Puedes ver la página cuando vuelva la red.'):tr('Esta páxina segue nos teus Gardados.','Esta página sigue en tus Guardados.')}</p>}
    {onNote&&<button type="button" className="button tonal" onClick={onNote}>{tr('Ver a nota','Ver la nota')}</button>}
    {canRead&&<button type="button" className="text-button" onClick={retry}>{'Reintentar'}</button>}
    <a className="text-button" href={url+(canRead&&page>1?`#page=${page}`:'')} target="_blank" rel="noopener noreferrer">{tr('Abrir o PDF en Galiciana','Abrir el PDF en Galiciana')}</a>
   </div>:drawing&&<p className="pdf-reader-notice" role="status">{tr('Abrindo o PDF…','Abriendo el PDF…')}</p>}
  </div>
  {marked&&viewport.current&&!drawing&&!failed&&(editing||marked.passages?.length)?<Passages crop={crop} onReady={onPassagesReady} read={async z=>{
    if(!pdf)throw Error('PDF')
    const sheet=await pdf.getPage(page),v=sheet.getViewport({scale:1})
    const parts=await sheet.getTextContent()
    const ctx=document.createElement('canvas').getContext('2d')
    const words:string[]=[]
    let approximate=false,positioned=false
    for(const item of parts.items){
     if(!('str' in item)||!item.str.trim()||!item.width||!item.height)continue
     const [a,b,,,x,y]=item.transform,length=Math.hypot(a,b)
     if(!length||item.dir==='ttb')continue
     positioned=true
     // Map the baseline and its normal through the rotated PDF viewport.
     const at=(ratio:number)=>{
      const along=item.width*ratio/length,up=item.height/(2*length)
      const [px,py]=v.convertToViewportPoint(x+a*along-b*up,y+b*along+a*up)
      return px/v.width>=z.x&&px/v.width<=z.x+z.w&&py/v.height>=z.y&&py/v.height<=z.y+z.h
     }
     if(at(0)&&at(1)){words.push(item.str.trim());continue}
     // Embedded glyph advances aren't exposed. Approximate relative widths and require review.
     if(ctx)ctx.font='100px '+(parts.styles[item.fontName]?.fontFamily||'sans-serif')
     const measure=(s:string)=>ctx?.measureText(s).width||s.length
     const tokens=(item.str.match(/\S+|\s+/gu)||[]).map(text=>({text,width:measure(text)}))
     const total=tokens.reduce((sum,t)=>sum+t.width,0)
     let offset=0
     for(const {text,width} of tokens){
      const center=(offset+width/2)/total
      offset+=width
      if(!text.trim())continue
      if(!at(item.dir==='rtl'?1-center:center))continue
      approximate=true
      words.push(text)
     }
    }
    return {text:words.join(' '),approximate,missing:!positioned}
   }} key={page} page={marked} area={viewport.current} edit={editing} auto={auto} onEdit={onEdit} focus={focus}/>:null}
  {pdf&&!failed&&!editing&&<div className="pdf-reader-controls">
   <div className="pdf-page-controls"><button type="button" className="icon-button" disabled={turnBlocked||page===1} onClick={()=>turn(page-1)} aria-label={tr('Páxina anterior','Página anterior')}><MaterialIcon name="chevron_left"/></button>
   <button type="button" className="text-button pdf-page-count" disabled={turnBlocked} aria-label={`${tr('Ir á páxina','Ir a la página')} · ${pageLabel}`} onClick={()=>{setGoText(String(page));setGoTo(true)}}><span aria-hidden="true">{tr(`Páx. ${page} / ${pdf.numPages}`,`Pág. ${page} / ${pdf.numPages}`)}</span><span className="sr-only" role="status">{pageLabel}</span></button>
   <button type="button" className="icon-button" disabled={turnBlocked||page===pdf.numPages} onClick={()=>turn(page+1)} aria-label={tr('Páxina seguinte','Página siguiente')}><MaterialIcon name="chevron_right"/></button>
   </div>{tools}<div className="pdf-zoom-controls"><button type="button" className="icon-button" disabled={zoom<=1} onClick={()=>setZoom(n=>Math.max(1,n-.5))} aria-label={'Reducir'}><MaterialIcon name="zoom_out"/></button>
   <button type="button" className="icon-button" disabled={zoom>=3} onClick={()=>setZoom(n=>Math.min(3,n+.5))} aria-label={'Ampliar'}><MaterialIcon name="zoom_in"/></button>
  </div></div>}
  {goTo&&<AlertDialog title={tr('Ir á páxina','Ir a la página')} confirm="Ir" confirmDisabled={!goValid} onCancel={()=>setGoTo(false)} onConfirm={()=>{if(goValid){jumpAfterClose.current=wanted;setGoTo(false)}}}>
   <label className={'m3-outlined-field'+(goText&&!goValid?' error':'')}><span>{tr('Páxina do PDF','Página del PDF')}</span><input type="text" inputMode="numeric" value={goText} onChange={e=>setGoText(e.target.value)} aria-invalid={!!goText&&!goValid}/></label>
   <p className="small muted">{tr(`De 1 a ${pdf?.numPages}`,`De 1 a ${pdf?.numPages}`)}</p>
  </AlertDialog>}
 </section>;
}
