import {useEffect,useRef,useState} from 'react';
import {getDocument,GlobalWorkerOptions,version,type PDFDocumentLoadingTask,type PDFDocumentProxy,type RenderTask} from 'pdfjs-dist/legacy/build/pdf.mjs';
import {BASE} from './api';
import {MaterialIcon} from './components';
import {tr} from './i18n';

const assetRoot=()=>new URL(`./assets/pdf-${version}/`,document.baseURI).href;
const galleryUrl=(id:string)=>`${BASE}/es/catalogo_imagenes/imagen_id.do?idImagen=${id}`;

/** A PDF uses its own page numbers. They are never recorded as facsimile image IDs. */
export default function PdfReader({path,imageId}:{path:string;imageId?:string}){
 const canvas=useRef<HTMLCanvasElement>(null), viewport=useRef<HTMLDivElement>(null);
 const [pdf,setPdf]=useState<PDFDocumentProxy>(),[page,setPage]=useState(1),[zoom,setZoom]=useState(1),[width,setWidth]=useState(0);
 const [failed,setFailed]=useState(false),[drawing,setDrawing]=useState(true),[attempt,setAttempt]=useState(0);
 const canRead=!!imageId&&/^\d{1,12}$/.test(imageId);
 const url=canRead?galleryUrl(imageId):`${BASE}/es/catalogo_imagenes/grupo.do?path=${encodeURIComponent(path)}`;
 const pageLabel=tr(`Páxina ${page} de ${pdf?.numPages??1}`,`Página ${page} de ${pdf?.numPages??1}`);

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
  const root=assetRoot();
  GlobalWorkerOptions.workerSrc=root+'pdf.worker.min.mjs';
  const open=async()=>{
   const settings={cMapUrl:root+'cmaps/',standardFontDataUrl:root+'standard_fonts/',wasmUrl:root+'wasm/',useWorkerFetch:true,enableXfa:false};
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
   if(active)setDrawing(false);
  };
  void draw().catch(()=>{if(active)setFailed(true)});
  return()=>{active=false;render?.cancel()};
 },[pdf,page,width,zoom]);

 function turn(next:number){
  if(!pdf||next<1||next>pdf.numPages||next===page)return;
  viewport.current?.scrollTo(0,0);setDrawing(true);setPage(next);
 }
 function retry(){setFailed(false);setDrawing(true);setPdf(undefined);setAttempt(n=>n+1)}
 return <section className="pdf-reader" aria-label={tr('Documento PDF','Documento PDF')}>
  <div ref={viewport} className="pdf-reader-pages" aria-busy={!failed&&drawing}>
   <canvas ref={canvas} hidden={failed||drawing} role="img" aria-label={pageLabel}/>
   {failed?<div className="pdf-reader-notice" role="status">
    <p>{tr('Non se puido abrir o PDF aquí.','No se pudo abrir el PDF aquí.')}</p>
    {canRead&&<button type="button" className="text-button" onClick={retry}>{tr('Reintentar','Reintentar')}</button>}
    <a className="text-button" href={url} target="_blank" rel="noopener noreferrer">{tr('Abrir o PDF en Galiciana','Abrir el PDF en Galiciana')}</a>
   </div>:drawing&&<p className="pdf-reader-notice" role="status">{tr('Abrindo o PDF…','Abriendo el PDF…')}</p>}
  </div>
  {pdf&&!failed&&<div className="pdf-reader-controls">
   <button type="button" className="icon-button" disabled={page===1} onClick={()=>turn(page-1)} aria-label={tr('Páxina anterior','Página anterior')}><MaterialIcon name="chevron_left"/></button>
   <span role="status">{pageLabel}</span>
   <button type="button" className="icon-button" disabled={page===pdf.numPages} onClick={()=>turn(page+1)} aria-label={tr('Páxina seguinte','Página siguiente')}><MaterialIcon name="chevron_right"/></button>
   <button type="button" className="icon-button" disabled={zoom<=1} onClick={()=>setZoom(n=>Math.max(1,n-.5))} aria-label={tr('Reducir','Reducir')}><MaterialIcon name="zoom_out"/></button>
   <button type="button" className="icon-button" disabled={zoom>=3} onClick={()=>setZoom(n=>Math.min(3,n+.5))} aria-label={tr('Ampliar','Ampliar')}><MaterialIcon name="zoom_in"/></button>
  </div>}
 </section>;
}
